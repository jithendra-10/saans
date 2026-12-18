"""HTTP API (API Gateway HTTP API, payload v2): GET /estimate, GET /compare and GET /stations.

Both read latest.json from S3 (written by the collector every hour), cached for 5 minutes in a warm
Lambda. /estimate also asks Open-Meteo (free, no key, CC BY 4.0) for the hourly PM forecast at the point,
cached for 30 minutes per ~10 km grid cell; if that fails, the estimate falls back to a fixed winter pattern.
/compare (pick the best ground and time) also reads each nearby station's last 24 h from DynamoDB to show
how reliably it has been reporting. The maths lives in estimate.py and compare.py.
"""
import json
import os
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta

import boto3
from boto3.dynamodb.conditions import Key

from compare import compare, parse_grounds
from cpcb import IST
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
_forecasts: dict[tuple[float, float], tuple[float, dict | None]] = {}


def latest_stations() -> list[dict]:
    if time.time() - _cache["at"] > CACHE_SECONDS:
        body = s3.get_object(Bucket=BUCKET, Key="latest.json")["Body"].read()
        _cache.update(at=time.time(), stations=json.loads(body)["stations"])
    return _cache["stations"]


def open_meteo_forecast(lat: float, lon: float) -> dict[datetime, dict[str, float | None]] | None:
    """Hourly PM2.5/PM10 (µg/m³) for yesterday to tomorrow, keyed by IST hour. None if unavailable."""
    cell = (round(lat, 1), round(lon, 1))
    cached = _forecasts.get(cell)
    if cached and time.time() - cached[0] < FORECAST_SECONDS:
        return cached[1]
    query = urllib.parse.urlencode({"latitude": cell[0], "longitude": cell[1], "hourly": "pm2_5,pm10",
                                    "timezone": "Asia/Kolkata", "past_days": 1, "forecast_days": 3})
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


def station_hours(station: str, since: str) -> list[str]:
    """The hours (sort keys) a station reported since `since`, from DynamoDB."""
    resp = table.query(KeyConditionExpression=Key("pk").eq(f"STATION#{station}") & Key("sk").gt(since),
                       ProjectionExpression="sk")
    return [item["sk"] for item in resp["Items"]]


def reporting_history(stations: list[dict], grounds: list[dict], now: datetime) -> tuple[dict[str, list[str]], int]:
    """Last-24 h reporting hours for the stations near each ground, plus how many hours we collected."""
    names: set[str] = set()
    for g in grounds:
        near = candidates(stations, g["lat"], g["lon"], now) or candidates(stations, g["lat"], g["lon"], now, far=True)
        names.update(c["station"]["station"] for c in near[:HISTORY_STATIONS_PER_GROUND])
    since = (now - timedelta(hours=24)).isoformat(timespec="seconds")
    with ThreadPoolExecutor(max_workers=8) as pool:
        hours = dict(zip(names, pool.map(lambda n: station_hours(n, since), names)))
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
    now = datetime.now(IST)

    if method != "GET":
        return respond(405, {"error": "method not allowed"})
    try:
        if path == "/stations":
            return respond(200, stations_list(latest_stations(), now), max_age=300)
        if path == "/estimate":
            try:
                lat, lon = float(q["lat"]), float(q["lon"])
            except (KeyError, ValueError):
                return respond(400, {"error": "lat and lon are required numbers"})
            stations = latest_stations()
            forecast = open_meteo_forecast(lat, lon) if -90 <= lat <= 90 and -180 <= lon <= 180 else None
            result = estimate(stations, lat, lon, now, q.get("activity", "walk"), forecast=forecast)
            return respond(200, result, max_age=60)
        if path == "/compare":
            grounds = parse_grounds(q.get("grounds", ""))
            stations = latest_stations()
            with ThreadPoolExecutor(max_workers=MAX_FORECAST_THREADS) as pool:
                forecasts = list(pool.map(lambda g: open_meteo_forecast(g["lat"], g["lon"]), grounds))
            history, checked = reporting_history(stations, grounds, now)
            result = compare(stations, grounds, now, q.get("activity", "sport"), forecasts, history, checked)
            return respond(200, result, max_age=60)
        return respond(404, {"error": "not found"})
    except NoStations as err:
        return respond(404, {"error": str(err)})
    except ValueError as err:
        return respond(400, {"error": str(err)})
