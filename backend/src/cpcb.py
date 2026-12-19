"""CPCB real-time air quality feed (data.gov.in): page through it and group records by station.

No AWS imports here, so it is unit-tested without mocks.
"""
import json
import time
import urllib.error
import urllib.parse
import urllib.request
from collections.abc import Callable
from datetime import datetime, timedelta, timezone
from typing import Any

IST = timezone(timedelta(hours=5, minutes=30))
RESOURCE = "3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69"  # "Real time Air Quality Index from various locations"
API = f"https://api.data.gov.in/resource/{RESOURCE}"

Record = dict[str, Any]


def get_json(url: str, attempts: int = 4) -> dict:
    """GET a JSON document, backing off on errors; a 429 (rate limit) waits longer."""
    req = urllib.request.Request(url, headers={"User-Agent": "saans-collector/0.1"})
    for attempt in range(attempts):
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                return json.load(resp)
        except Exception as err:
            if attempt == attempts - 1:
                raise
            rate_limited = isinstance(err, urllib.error.HTTPError) and err.code == 429
            time.sleep((15 if rate_limited else 2) * (attempt + 1))
    raise RuntimeError("unreachable")


def fetch_records(api_key: str, states: list[str], get: Callable[[str], dict] = get_json) -> list[Record]:
    """Every record for the given states (all of India when states is empty).

    The page size is whatever the key allows (the public sample key gets 10), so we follow `total`.
    If a later page keeps failing, we keep what we already have: a partial hour beats none.
    """
    records: list[Record] = []
    for state in states or [""]:
        offset = 0
        while True:
            params = {"api-key": api_key, "format": "json", "limit": 1000, "offset": offset}
            if state:
                params["filters[state]"] = state
            try:
                page = get(API + "?" + urllib.parse.urlencode(params))
            except Exception as err:
                if not records:
                    raise
                print(f"stopped early at {state or 'India'} offset {offset}: {err}")
                return records
            batch = page.get("records") or []
            records.extend(batch)
            offset += len(batch)
            if not batch or offset >= int(page.get("total") or 0):
                break
    return records


def parse_time(value: str) -> str:
    """'18-12-2026 15:00:00' (IST) -> '2026-12-18T15:00:00+05:30'."""
    return datetime.strptime(value.strip(), "%d-%m-%Y %H:%M:%S").replace(tzinfo=IST).isoformat()


def to_number(value: Any) -> float | None:
    """CPCB sends numbers as strings and 'NA' when a sensor has no reading."""
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def group_readings(records: list[Record]) -> list[dict]:
    """One reading per station and observation hour, with every pollutant it reported."""
    readings: dict[tuple[str, str], dict] = {}
    for r in records:
        try:
            observed_at = parse_time(r["last_update"])
        except (KeyError, ValueError):
            continue
        key = (r.get("station", "").strip(), observed_at)
        if not key[0]:
            continue
        reading = readings.setdefault(key, {
            "station": key[0],
            "city": r.get("city", ""),
            "state": r.get("state", ""),
            "lat": to_number(r.get("latitude")),
            "lon": to_number(r.get("longitude")),
            "observed_at": observed_at,
            "pollutants": {},
        })
        values = {k: to_number(r.get(f"{k}_value")) for k in ("min", "avg", "max")}
        if r.get("pollutant_id") and values["avg"] is not None:
            reading["pollutants"][r["pollutant_id"]] = values
    return [r for r in readings.values() if r["pollutants"]]


def latest_by_station(readings: list[dict]) -> list[dict]:
    """The newest reading per station (a run can hold an older hour for a station that went quiet)."""
    latest: dict[str, dict] = {}
    for r in readings:
        if r["lat"] is None or r["lon"] is None:
            continue
        current = latest.get(r["station"])
        newer = current is None or r["observed_at"] > current["observed_at"]
        same_hour_from_cpcb = (current is not None and r["observed_at"] == current["observed_at"]
                               and current.get("source") == "openaq" and r.get("source") != "openaq")
        if newer or same_hour_from_cpcb:
            latest[r["station"]] = r
    return sorted(latest.values(), key=lambda r: r["station"])


KEEP_PREVIOUS_HOURS = 48


def merge_latest(previous: list[dict], readings: list[dict], now: datetime) -> list[dict]:
    """latest.json for this run: this run's newest readings, plus stations from the previous file that this
    run didn't bring (a partial fetch, or a station that skipped an hour), unless they are over 48 h old.
    Without this, one partial fetch would drop the missing stations for a whole hour."""
    # observed_at strings are IST ("…+05:30"), so compare against an IST string.
    cutoff = (now.astimezone(IST) - timedelta(hours=KEEP_PREVIOUS_HOURS)).isoformat()
    kept = [r for r in previous if r.get("observed_at", "") >= cutoff]
    return latest_by_station(kept + readings)
