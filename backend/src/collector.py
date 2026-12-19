"""Hourly collector: save the raw CPCB snapshot to S3, one item per station-hour to DynamoDB,
and latest.json (newest reading per station) for the API.

CPCB only publishes the current hour, so this is how Saans builds its own history. When OPENAQ_API_KEY is
set, stations the data.gov.in feed is missing or behind on are filled from OpenAQ (see openaq.py); an OpenAQ
failure never stops the run.
Writes are idempotent (same station + hour overwrites), so re-runs and retries are safe.
"""
import gzip
import json
import os
from datetime import datetime, timezone
from decimal import Decimal

import boto3

import openaq
from cpcb import fetch_records, group_readings, merge_latest

TABLE = os.environ["TABLE"]
BUCKET = os.environ["BUCKET"]
API_KEY = os.environ["CPCB_API_KEY"]
OPENAQ_KEY = os.environ.get("OPENAQ_API_KEY", "").strip()
OPENAQ_HOURS = "openaq/hours.json"  # our last 24 h of OpenAQ readings per station (not under raw/: replay reads that)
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
    if reading.get("source"):
        item["source"] = reading["source"]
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


def load_json(key: str, default: object) -> object:
    try:
        return json.loads(s3.get_object(Bucket=BUCKET, Key=key)["Body"].read())
    except s3.exceptions.NoSuchKey:
        return default


def openaq_fill(latest: list[dict], run_at: datetime) -> tuple[list[dict], list[dict]]:
    """Fetch OpenAQ, keep our 24 h store and a raw copy in S3, and fill the gaps in latest."""
    get = openaq.getter(OPENAQ_KEY)
    monitors = openaq.fetch_monitors(get)
    recent = openaq.fetch_latest(get, monitors, run_at)
    s3.put_object(Bucket=BUCKET, Key=run_at.strftime("openaq/raw/%Y/%m/%d/%H%M.json.gz"),
                  Body=gzip.compress(json.dumps(recent).encode()),
                  ContentType="application/json", ContentEncoding="gzip")
    store = openaq.update_hours(load_json(OPENAQ_HOURS, {}), monitors, recent, run_at)
    s3.put_object(Bucket=BUCKET, Key=OPENAQ_HOURS, Body=json.dumps(store).encode(), ContentType="application/json")
    print(json.dumps({"openaq_monitors": len(monitors), "openaq_readings": len(recent), "openaq_stations": len(store)}))
    return openaq.fill_gaps(latest, store, run_at)


def handler(event: dict, context: object) -> dict:
    run_at = datetime.now(timezone.utc)
    records = fetch_records(API_KEY, STATES)

    key = run_at.strftime("raw/%Y/%m/%d/%H%M.json.gz")
    s3.put_object(Bucket=BUCKET, Key=key, Body=gzip.compress(json.dumps(records).encode()),
                  ContentType="application/json", ContentEncoding="gzip")

    readings = group_readings(records)
    # One small file with every station's newest reading: the API reads this instead of scanning DynamoDB.
    latest = merge_latest(previous_latest(), readings, run_at)
    from_openaq: list[dict] = []
    if OPENAQ_KEY:
        try:
            latest, from_openaq = openaq_fill(latest, run_at)
        except Exception as err:  # OpenAQ is a fallback: never lose the CPCB run over it
            print(f"openaq skipped: {err!r}")

    with table.batch_writer(overwrite_by_pkeys=["pk", "sk"]) as batch:
        for reading in readings + from_openaq:
            batch.put_item(Item=to_item(reading))

    if latest:
        s3.put_object(Bucket=BUCKET, Key="latest.json", ContentType="application/json",
                      Body=json.dumps({"generated_at": run_at.isoformat(), "stations": latest}).encode())

    summary = {"records": len(records), "station_hours": len(readings), "latest_stations": len(latest),
               "from_openaq": len(from_openaq),
               "hours": sorted({r["observed_at"] for r in readings}), "raw": key}
    print(json.dumps(summary))
    return summary
