"""HTTP API (API Gateway HTTP API, payload v2): GET /estimate, GET /compare and GET /stations.

Both read latest.json from S3 (written by the collector every hour), cached for 5 minutes in a warm
Lambda. /estimate also asks Open-Meteo (free, no key, CC BY 4.0) for the hourly PM forecast at the point,
cached for 30 minutes per ~10 km grid cell; if that fails, the estimate falls back to a fixed winter pattern.
/compare (pick the best ground and time) also reads each nearby station's last 24 h from DynamoDB to show
how reliably it has been reporting. The maths lives in estimate.py and compare.py.

Replay (?at=<id> on every route, ids from GET /replays): answer as Saans would have at a recorded hour,
from our own hourly raw CPCB snapshots in S3 and the DynamoDB history up to that hour. Only the hours in
REPLAYS are accepted. The Open-Meteo hours after the replayed time come from today's archive, so they
include hindsight; the app says so.
"""
import gzip
import json
import os
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

import boto3
from boto3.dynamodb.conditions import Key

from compare import compare, parse_grounds
from cpcb import IST, group_readings, merge_latest
from estimate import NoStations, candidates, estimate, stations_list

BUCKET = os.environ["BUCKET"]
TABLE = os.environ["TABLE"]
CACHE_SECONDS = 300
HISTORY_STATIONS_PER_GROUND = 8

s3 = boto3.client("s3")
table = boto3.resource("dynamodb").Table(TABLE)
_cache: dict = {"at": 0.0, "stations": []}

OPEN_METEO = "https://air-quality-api.open-meteo.com/v1/air-quality"
FORECAST_SECONDS = 1800
MAX_FORECAST_THREADS = 5
_forecasts: dict[tuple, tuple[float, dict | None]] = {}

# Recorded hours with a full CPCB feed (about 570 stations), for the demo and for days the feed is thin.
REPLAYS = [
    {"id": "2026-12-18T17:00", "label": "Fri 18 Dec, 5 pm"},
    {"id": "2026-12-18T21:00", "label": "Fri 18 Dec, 9 pm"},
]
REPLAY_IDS = {r["id"] for r in REPLAYS}
_replays: dict[str, list[dict]] = {}


def replay_time(at: str | None) -> datetime | None:
    """The IST time for a replay id, or None for live. Unknown ids are an error, not a silent live answer."""
    if not at:
        return None
    if at not in REPLAY_IDS:
        raise ValueError(f"unknown replay: {at}")
    return datetime.fromisoformat(at).replace(tzinfo=IST)


def snapshot_readings(key: str) -> list[dict]:
    body = s3.get_object(Bucket=BUCKET, Key=key)["Body"].read()
    try:
        body = gzip.decompress(body)
    except OSError:  # S3 may already have removed the gzip content-encoding
        pass
    return group_readings(json.loads(body))


def stations_at(at: datetime) -> list[dict]:
    """Every station's newest reading as of `at`, from the last two raw snapshots saved before it."""
    cache_key = at.isoformat()
    if cache_key not in _replays:
        utc = at.astimezone(timezone.utc)
        keys: list[str] = []
        for day in (utc - timedelta(days=1), utc):
            resp = s3.list_objects_v2(Bucket=BUCKET, Prefix=day.strftime("raw/%Y/%m/%d/"))
            keys += [o["Key"] for o in resp.get("Contents", [])]
        before = sorted(k for k in keys if k <= utc.strftime("raw/%Y/%m/%d/%H%M.json.gz"))[-2:]
        if not before:
            raise NoStations("no recorded readings for that hour")
        previous = snapshot_readings(before[0]) if len(before) == 2 else []
        _replays[cache_key] = merge_latest(previous, snapshot_readings(before[-1]), at)
    return _replays[cache_key]


def stations_for(at: datetime | None) -> list[dict]:
    return latest_stations() if at is None else stations_at(at)


def latest_stations() -> list[dict]:
    if time.time() - _cache["at"] > CACHE_SECONDS:
        body = s3.get_object(Bucket=BUCKET, Key="latest.json")["Body"].read()
        _cache.update(at=time.time(), stations=json.loads(body)["stations"])
    return _cache["stations"]


def open_meteo_forecast(lat: float, lon: float, at: datetime | None = None) -> dict[datetime, dict[str, float | None]] | None:
    """Hourly PM2.5/PM10 (µg/m³) for the day before to two days after (now, or the replayed hour),
    keyed by IST hour. None if unavailable."""
    cell = (round(lat, 1), round(lon, 1), at.date().isoformat() if at else "live")
    cached = _forecasts.get(cell)
    if cached and time.time() - cached[0] < FORECAST_SECONDS:
        return cached[1]
    span = ({"start_date": (at - timedelta(days=1)).date().isoformat(),
             "end_date": (at + timedelta(days=2)).date().isoformat()} if at else {"past_days": 1, "forecast_days": 3})
    query = urllib.parse.urlencode({"latitude": cell[0], "longitude": cell[1], "hourly": "pm2_5,pm10",
                                    "timezone": "Asia/Kolkata", **span})
    try:
        with urllib.request.urlopen(f"{OPEN_METEO}?{query}", timeout=4) as r:
            hourly = json.load(r)["hourly"]
        forecast = {datetime.fromisoformat(t).replace(tzinfo=IST): {"pm25": a, "pm10": b}
                    for t, a, b in zip(hourly["time"], hourly["pm2_5"], hourly["pm10"])}
    except Exception as err:  # network, HTTP or format problem: fall back to the winter pattern
        print(f"open-meteo unavailable for {cell}: {err!r}")
        forecast = None
    if len(_forecasts) > 500:
        _forecasts.clear()
    _forecasts[cell] = (time.time(), forecast)
    return forecast


def station_hours(station: str, since: str, until: str) -> list[str]:
    """The hours (sort keys) a station reported after `since`, up to `until`, from DynamoDB."""
    resp = table.query(KeyConditionExpression=Key("pk").eq(f"STATION#{station}") & Key("sk").between(since, until),
                       ProjectionExpression="sk")
    return [item["sk"] for item in resp["Items"]]


def reporting_history(stations: list[dict], grounds: list[dict], now: datetime) -> tuple[dict[str, list[str]], int]:
    """Last-24 h reporting hours for the stations near each ground, plus how many hours we collected."""
    names: set[str] = set()
    for g in grounds:
        near = candidates(stations, g["lat"], g["lon"], now) or candidates(stations, g["lat"], g["lon"], now, far=True)
        names.update(c["station"]["station"] for c in near[:HISTORY_STATIONS_PER_GROUND])
    since = (now - timedelta(hours=24)).isoformat(timespec="seconds")
    until = now.isoformat(timespec="seconds")
    with ThreadPoolExecutor(max_workers=8) as pool:
        hours = dict(zip(names, pool.map(lambda n: station_hours(n, since, until), names)))
    hours = {n: [h for h in hs if h > since] for n, hs in hours.items()}  # between() is inclusive
    checked = len({h for hs in hours.values() for h in hs})  # hours our collector covered (we started 18 Dec)
    return hours, min(checked, 24)


def respond(status: int, body: object, max_age: int = 0) -> dict:
    headers = {"content-type": "application/json"}
    if max_age:
        headers["cache-control"] = f"public, max-age={max_age}"
    return {"statusCode": status, "headers": headers, "body": json.dumps(body, ensure_ascii=False)}


def handler(event: dict, context: object) -> dict:
    method = event.get("requestContext", {}).get("http", {}).get("method", "GET")
    path = event.get("rawPath", "")
    q = event.get("queryStringParameters") or {}
    if method != "GET":
        return respond(405, {"error": "method not allowed"})
    try:
        if path == "/replays":
            return respond(200, REPLAYS, max_age=300)
        at = replay_time(q.get("at"))
        now = at or datetime.now(IST)
        # A replayed hour never changes, but the response shape can: cache it for 10 minutes.
        live_age = lambda seconds: 600 if at else seconds  # noqa: E731
        if path == "/stations":
            return respond(200, stations_list(stations_for(at), now), max_age=live_age(300))
        if path == "/estimate":
            try:
                lat, lon = float(q["lat"]), float(q["lon"])
            except (KeyError, ValueError):
                return respond(400, {"error": "lat and lon are required numbers"})
            stations = stations_for(at)
            forecast = open_meteo_forecast(lat, lon, at) if -90 <= lat <= 90 and -180 <= lon <= 180 else None
            result = estimate(stations, lat, lon, now, q.get("activity", "walk"), forecast=forecast)
            return respond(200, result, max_age=live_age(60))
        if path == "/compare":
            grounds = parse_grounds(q.get("grounds", ""))
            stations = stations_for(at)
            with ThreadPoolExecutor(max_workers=MAX_FORECAST_THREADS) as pool:
                forecasts = list(pool.map(lambda g: open_meteo_forecast(g["lat"], g["lon"], at), grounds))
            history, checked = reporting_history(stations, grounds, now)
            result = compare(stations, grounds, now, q.get("activity", "sport"), forecasts, history, checked)
            return respond(200, result, max_age=live_age(60))
        return respond(404, {"error": "not found"})
    except NoStations as err:
        return respond(404, {"error": str(err)})
    except ValueError as err:
        return respond(400, {"error": str(err)})
