"""HTTP API (API Gateway HTTP API, payload v2): GET /estimate and GET /stations.

Both read latest.json from S3 (written by the collector every hour), cached for 5 minutes in a warm
Lambda. /estimate also asks Open-Meteo (free, no key, CC BY 4.0) for the hourly PM forecast at the point,
cached for 30 minutes per ~10 km grid cell; if that fails, the estimate falls back to a fixed winter pattern.
The maths lives in estimate.py.
"""
import json
import os
import time
import urllib.parse
import urllib.request
from datetime import datetime

import boto3

from cpcb import IST
from estimate import NoStations, estimate, stations_list

BUCKET = os.environ["BUCKET"]
CACHE_SECONDS = 300

s3 = boto3.client("s3")
_cache: dict = {"at": 0.0, "stations": []}

OPEN_METEO = "https://air-quality-api.open-meteo.com/v1/air-quality"
FORECAST_SECONDS = 1800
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
        return respond(404, {"error": "not found"})
    except NoStations as err:
        return respond(404, {"error": str(err)})
    except ValueError as err:
        return respond(400, {"error": str(err)})
