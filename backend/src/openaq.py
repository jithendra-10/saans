"""OpenAQ fallback: fresher readings for stations the CPCB feed on data.gov.in is missing.

OpenAQ (https://openaq.org, data CC BY 4.0) republishes CPCB's monitors, and keeps getting them when the
data.gov.in feed goes thin (on 19 Dec it had 100 fresh CPCB stations while data.gov.in had 8).

Its values are hourly concentrations (µg/m³); CPCB's are 24-hour rolling AQI sub-indices with a 24 h
min and max. So each OpenAQ hour becomes an NAQI sub-index, we keep our own last 24 hours of them per
station, and min/avg/max over those hours gives a reading shaped like CPCB's. A reading built from fewer
than STEADY_HOURS hours carries `hours` so the estimate doesn't mistake its narrow range for a stuck sensor.

No AWS imports here.
"""
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from collections.abc import Callable
from datetime import datetime, timedelta, timezone

from cpcb import IST
from estimate import haversine_km, sub_index

API = "https://api.openaq.org/v3"
INDIA = 9
PARAMETERS = {2: ("pm25", "PM2.5"), 1: ("pm10", "PM10")}  # OpenAQ parameter id -> (sub_index name, CPCB id)
LOOKBACK_HOURS = 3  # only ask for readings this recent
KEEP_HOURS = 24
MAX_PAGES = 30
MATCH_KM = 1.0  # an OpenAQ monitor this close to one of our stations is that station
STALE_HOURS = 2  # a CPCB reading older than this is replaced by a newer OpenAQ one

Get = Callable[[str], dict]


def getter(api_key: str) -> Get:
    """A GET-JSON function with the key header, backing off on errors (longer on a 429)."""
    def get(path: str) -> dict:
        req = urllib.request.Request(API + path, headers={"X-API-Key": api_key, "User-Agent": "saans-collector/0.1"})
        for attempt in range(4):
            try:
                with urllib.request.urlopen(req, timeout=30) as resp:
                    return json.load(resp)
            except Exception as err:
                if attempt == 3:
                    raise
                rate_limited = isinstance(err, urllib.error.HTTPError) and err.code == 429
                time.sleep((20 if rate_limited else 2) * (attempt + 1))
        raise RuntimeError("unreachable")
    return get


def fetch_monitors(get: Get) -> dict[int, dict]:
    """India's reference monitors (not low-cost sensors): location id -> name and coordinates."""
    out: dict[int, dict] = {}
    for page in range(1, MAX_PAGES + 1):
        res = get(f"/locations?countries_id={INDIA}&limit=1000&page={page}").get("results") or []
        for loc in res:
            coords = loc.get("coordinates") or {}
            if loc.get("isMonitor") and coords.get("latitude") is not None and coords.get("longitude") is not None:
                out[loc["id"]] = {"name": loc["name"].strip(), "lat": coords["latitude"], "lon": coords["longitude"]}
        if len(res) < 1000:
            break
    return out


def fetch_latest(get: Get, monitors: dict[int, dict], now: datetime) -> list[dict]:
    """Recent PM readings for our monitors: [{location, pollutant, hour (IST iso), value µg/m³}].

    OpenAQ's latest endpoint ignores the country filter, so we page through every recent reading
    worldwide and keep India's monitors.
    """
    since = (now - timedelta(hours=LOOKBACK_HOURS)).astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    out = []
    for pid, (_, cpcb_id) in PARAMETERS.items():
        for page in range(1, MAX_PAGES + 1):
            query = urllib.parse.urlencode({"datetime_min": since, "limit": 1000, "page": page})
            res = get(f"/parameters/{pid}/latest?{query}").get("results") or []
            for r in res:
                value = r.get("value")
                if r.get("locationsId") in monitors and value is not None and 0 <= value < 2000:
                    hour = datetime.fromisoformat(r["datetime"]["utc"].replace("Z", "+00:00")).astimezone(IST)
                    out.append({"location": r["locationsId"], "pollutant": cpcb_id,
                                "hour": hour.isoformat(timespec="seconds"), "value": float(value)})
            if len(res) < 1000:
                break
    return out


def update_hours(store: dict, monitors: dict[int, dict], latest: list[dict], now: datetime) -> dict:
    """Add these readings (as sub-indices) to the per-station hourly store and drop hours over 24 h old.

    store = {station name: {"lat", "lon", "hours": {hour iso: {"PM2.5": sub-index, "PM10": sub-index}}}}
    """
    for r in latest:
        m = monitors[r["location"]]
        entry = store.setdefault(m["name"], {"lat": m["lat"], "lon": m["lon"], "hours": {}})
        name = next(n for n, cpcb_id in PARAMETERS.values() if cpcb_id == r["pollutant"])
        entry["hours"].setdefault(r["hour"], {})[r["pollutant"]] = round(sub_index(name, r["value"]), 1)
    cutoff = (now - timedelta(hours=KEEP_HOURS)).astimezone(IST).isoformat(timespec="seconds")
    for entry in store.values():
        entry["hours"] = {h: v for h, v in entry["hours"].items() if h > cutoff}
    return {name: e for name, e in store.items() if e["hours"]}


def to_reading(name: str, entry: dict) -> dict:
    """A reading shaped like cpcb.group_readings' output, from our stored OpenAQ hours."""
    pollutants = {}
    for _, pid in PARAMETERS.values():
        vals = [v[pid] for v in entry["hours"].values() if pid in v]
        if vals:
            pollutants[pid] = {"min": min(vals), "avg": round(sum(vals) / len(vals), 1), "max": max(vals)}
    return {"station": name, "city": "", "state": "", "lat": entry["lat"], "lon": entry["lon"],
            "observed_at": max(entry["hours"]), "pollutants": pollutants,
            "source": "openaq", "hours": len(entry["hours"])}


def normal(name: str) -> str:
    """'Badarpur, Delhi-DPCC' and 'Badarpur, Delhi - DPCC' are the same station."""
    return re.sub(r"[^a-z0-9]", "", name.lower())


def fill_gaps(latest: list[dict], store: dict, now: datetime) -> tuple[list[dict], list[dict]]:
    """Where a station's CPCB reading is over STALE_HOURS old and OpenAQ has a newer one, use OpenAQ's; add
    OpenAQ monitors that are none of our stations. Returns (new latest, the OpenAQ readings used).
    A fresh CPCB reading always stays: OpenAQ is only the fallback."""
    stale = (now - timedelta(hours=STALE_HOURS)).astimezone(IST).isoformat(timespec="seconds")
    by_name = {normal(s["station"]): i for i, s in enumerate(latest)}
    out, used = list(latest), []
    for name, entry in sorted(store.items()):
        reading = to_reading(name, entry)
        if not reading["pollutants"]:
            continue
        i = by_name.get(normal(name))
        if i is None:  # same place under another spelling?
            near = [(haversine_km(entry["lat"], entry["lon"], s["lat"], s["lon"]), j) for j, s in enumerate(latest)
                    if s.get("lat") is not None and s.get("lon") is not None]
            close = min(near, default=None)
            i = close[1] if close and close[0] <= MATCH_KM else None
        if i is None:
            out.append(reading)
            used.append(reading)
            continue
        ours = out[i]
        if ours.get("source") != "openaq" and ours["observed_at"] >= stale:
            continue
        if reading["observed_at"] > ours["observed_at"] or ours.get("source") == "openaq":
            reading.update(station=ours["station"], city=ours.get("city", ""), state=ours.get("state", ""),
                           lat=ours["lat"], lon=ours["lon"])
            out[i] = reading
            used.append(reading)
    return sorted(out, key=lambda r: r["station"]), used
