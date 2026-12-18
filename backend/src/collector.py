"""Hourly collector: save the raw CPCB snapshot to S3, one item per station-hour to DynamoDB,
and latest.json (newest reading per station) for the API.

CPCB only publishes the current hour, so this is how Saans builds its own history.
Writes are idempotent (same station + hour overwrites), so re-runs and retries are safe.
"""
import gzip
import json
import os
from datetime import datetime, timezone
from decimal import Decimal

import boto3

from cpcb import fetch_records, group_readings, merge_latest

TABLE = os.environ["TABLE"]
BUCKET = os.environ["BUCKET"]
API_KEY = os.environ["CPCB_API_KEY"]
STATES = [s.strip() for s in os.environ.get("CPCB_STATES", "ALL").split(",") if s.strip() and s.strip().upper() != "ALL"]  # [] = all India

s3 = boto3.client("s3")
table = boto3.resource("dynamodb").Table(TABLE)


def to_item(reading: dict) -> dict:
    """DynamoDB wants Decimal, not float; drop empty values."""
    pollutants = {
        pid: {k: Decimal(str(v)) for k, v in vals.items() if v is not None}
        for pid, vals in reading["pollutants"].items()
    }
    item = {
        "pk": f"STATION#{reading['station']}",
        "sk": reading["observed_at"],
        "station": reading["station"],
        "city": reading["city"],
        "state": reading["state"],
        "observed_at": reading["observed_at"],
        "pollutants": pollutants,
    }
    for k in ("lat", "lon"):
        if reading[k] is not None:
            item[k] = Decimal(str(reading[k]))
    return item


def previous_latest() -> list[dict]:
    """The stations in the current latest.json, or [] on the first run."""
    try:
        return json.loads(s3.get_object(Bucket=BUCKET, Key="latest.json")["Body"].read())["stations"]
    except Exception as err:  # first run, or unreadable: carry on with this run's readings alone
        print(f"no previous latest.json: {err!r}")
        return []


def handler(event: dict, context: object) -> dict:
    run_at = datetime.now(timezone.utc)
    records = fetch_records(API_KEY, STATES)

    key = run_at.strftime("raw/%Y/%m/%d/%H%M.json.gz")
    s3.put_object(Bucket=BUCKET, Key=key, Body=gzip.compress(json.dumps(records).encode()),
                  ContentType="application/json", ContentEncoding="gzip")

    readings = group_readings(records)
    with table.batch_writer(overwrite_by_pkeys=["pk", "sk"]) as batch:
        for reading in readings:
            batch.put_item(Item=to_item(reading))

    # One small file with every station's newest reading: the API reads this instead of scanning DynamoDB.
    latest = merge_latest(previous_latest(), readings, run_at)
    if latest:
        s3.put_object(Bucket=BUCKET, Key="latest.json", ContentType="application/json",
                      Body=json.dumps({"generated_at": run_at.isoformat(), "stations": latest}).encode())

    summary = {"records": len(records), "station_hours": len(readings), "latest_stations": len(latest),
               "hours": sorted({r["observed_at"] for r in readings}), "raw": key}
    print(json.dumps(summary))
    return summary
