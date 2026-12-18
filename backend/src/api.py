"""HTTP API (API Gateway HTTP API, payload v2): GET /estimate and GET /stations.

Both read latest.json from S3 (written by the collector every hour), cached for 5 minutes in a warm
Lambda. The maths lives in estimate.py.
"""
import json
import os
import time
from datetime import datetime

import boto3

from cpcb import IST
from estimate import NoStations, estimate, stations_list

BUCKET = os.environ["BUCKET"]
CACHE_SECONDS = 300

s3 = boto3.client("s3")
_cache: dict = {"at": 0.0, "stations": []}


def latest_stations() -> list[dict]:
    if time.time() - _cache["at"] > CACHE_SECONDS:
        body = s3.get_object(Bucket=BUCKET, Key="latest.json")["Body"].read()
        _cache.update(at=time.time(), stations=json.loads(body)["stations"])
    return _cache["stations"]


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
            result = estimate(latest_stations(), lat, lon, now, q.get("activity", "walk"))
            return respond(200, result, max_age=60)
        return respond(404, {"error": "not found"})
    except NoStations as err:
        return respond(404, {"error": str(err)})
    except ValueError as err:
        return respond(400, {"error": str(err)})
