"""Replay: answering as of a recorded hour from our own raw snapshots (api.stations_at, api.replay_time)."""
import gzip
import io
import json
import os
from datetime import datetime

import pytest

os.environ.setdefault("BUCKET", "test-bucket")
os.environ.setdefault("TABLE", "test-table")
os.environ.setdefault("AWS_DEFAULT_REGION", "ap-southeast-2")

import api  # noqa: E402
from cpcb import IST  # noqa: E402


def record(station: str, when: str, pm25: float) -> dict:
    """One raw CPCB record (one pollutant at one station and hour), as data.gov.in sends it."""
    return {"country": "India", "state": "Delhi", "city": "Delhi", "station": station,
            "last_update": when, "latitude": "28.6", "longitude": "77.2",
            "pollutant_id": "PM2.5", "min_value": str(pm25), "max_value": str(pm25), "avg_value": str(pm25)}


class FakeS3:
    def __init__(self, objects: dict[str, list[dict]]):
        self.objects = {k: gzip.compress(json.dumps(v).encode()) for k, v in objects.items()}
        self.reads: list[str] = []

    def list_objects_v2(self, Bucket: str, Prefix: str) -> dict:
        return {"Contents": [{"Key": k} for k in self.objects if k.startswith(Prefix)]}

    def get_object(self, Bucket: str, Key: str) -> dict:
        self.reads.append(Key)
        return {"Body": io.BytesIO(self.objects[Key])}


@pytest.fixture(autouse=True)
def clear_cache():
    api._replays.clear()
    yield
    api._replays.clear()


def test_replay_time_accepts_only_listed_hours():
    assert api.replay_time(None) is None
    assert api.replay_time("2026-12-18T17:00") == datetime(2026, 12, 18, 17, 0, tzinfo=IST)
    with pytest.raises(ValueError):
        api.replay_time("2026-12-18T05:00")


def test_stations_at_uses_the_last_snapshots_before_the_hour(monkeypatch):
    fake = FakeS3({
        # 16:45 IST run: A only. 17:45 IST run (after the replayed 17:00): must not be used.
        "raw/2026/12/18/1015.json.gz": [record("B", "18-12-2026 15:00:00", 80)],
        "raw/2026/12/18/1115.json.gz": [record("A", "18-12-2026 16:00:00", 120)],
        "raw/2026/12/18/1215.json.gz": [record("A", "18-12-2026 17:00:00", 300)],
    })
    monkeypatch.setattr(api, "s3", fake)
    at = datetime(2026, 12, 18, 17, 0, tzinfo=IST)

    stations = {s["station"]: s for s in api.stations_at(at)}

    assert set(stations) == {"A", "B"}  # B comes from the earlier snapshot, as the live merge would keep it
    assert stations["A"]["observed_at"].startswith("2026-12-18T16:00")
    assert "raw/2026/12/18/1215.json.gz" not in fake.reads


def test_stations_at_without_snapshots_says_so(monkeypatch):
    monkeypatch.setattr(api, "s3", FakeS3({}))
    with pytest.raises(api.NoStations):
        api.stations_at(datetime(2026, 12, 18, 17, 0, tzinfo=IST))
