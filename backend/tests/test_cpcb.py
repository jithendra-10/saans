from urllib.parse import parse_qs, urlparse

from cpcb import fetch_records, group_readings, parse_time, to_number


def rec(station: str, pollutant: str, avg: str, hour: str = "18-12-2026 15:00:00") -> dict:
    return {"station": station, "city": "Delhi", "state": "Delhi", "last_update": hour,
            "latitude": "28.53", "longitude": "77.27", "pollutant_id": pollutant,
            "min_value": "10", "avg_value": avg, "max_value": "400"}


def test_parse_time_is_ist():
    assert parse_time("18-12-2026 15:00:00") == "2026-12-18T15:00:00+05:30"


def test_to_number_handles_na():
    assert to_number("299") == 299.0
    assert to_number("NA") is None
    assert to_number(None) is None


def test_group_readings_merges_pollutants_and_drops_empty():
    readings = group_readings([
        rec("Okhla", "PM2.5", "299"),
        rec("Okhla", "NO2", "57"),
        rec("Okhla", "PM2.5", "250", hour="18-12-2026 14:00:00"),
        rec("Rohini", "PM10", "NA"),  # only an NA reading: no usable data
        rec("", "PM10", "100"),
        {**rec("Bad", "PM10", "100"), "last_update": "garbage"},
    ])
    by_key = {(r["station"], r["observed_at"]): r for r in readings}
    assert set(by_key) == {("Okhla", "2026-12-18T15:00:00+05:30"), ("Okhla", "2026-12-18T14:00:00+05:30")}
    now = by_key[("Okhla", "2026-12-18T15:00:00+05:30")]
    assert set(now["pollutants"]) == {"PM2.5", "NO2"}
    assert now["pollutants"]["PM2.5"] == {"min": 10.0, "avg": 299.0, "max": 400.0}
    assert now["lat"] == 28.53


def test_fetch_records_follows_total_with_small_pages():
    data = [rec(f"S{i}", "PM10", "100") for i in range(23)]
    calls = []

    def fake_get(url: str) -> dict:
        q = parse_qs(urlparse(url).query)
        calls.append(q)
        offset = int(q["offset"][0])
        return {"total": len(data), "records": data[offset:offset + 10]}  # key capped at 10 per page

    out = fetch_records("k", ["Delhi"], get=fake_get)
    assert len(out) == 23
    assert [int(c["offset"][0]) for c in calls] == [0, 10, 20]
    assert calls[0]["filters[state]"] == ["Delhi"]


def test_fetch_records_keeps_partial_data_when_a_later_page_fails():
    def flaky_get(url: str) -> dict:
        if "offset=0" in url:
            return {"total": 30, "records": [rec("S1", "PM10", "100")] * 10}
        raise OSError("429")

    assert len(fetch_records("k", ["Delhi"], get=flaky_get)) == 10


def test_fetch_records_stops_on_empty_page():
    out = fetch_records("k", [], get=lambda url: {"total": 50, "records": []})
    assert out == []


def test_merge_latest_keeps_stations_a_partial_run_missed():
    from datetime import datetime
    from cpcb import IST, merge_latest

    def r(name, at):
        return {"station": name, "observed_at": at, "lat": 28.6, "lon": 77.2, "pollutants": {"PM2.5": {"avg": 100}}}

    now = datetime(2026, 12, 18, 20, 45, tzinfo=IST)
    previous = [r("A", "2026-12-18T19:00:00+05:30"), r("B", "2026-12-18T19:00:00+05:30"),
                r("Old", "2026-12-16T10:00:00+05:30")]
    run = [r("A", "2026-12-18T20:00:00+05:30")]  # the fetch stopped before B
    merged = {m["station"]: m["observed_at"] for m in merge_latest(previous, run, now)}
    assert merged == {"A": "2026-12-18T20:00:00+05:30", "B": "2026-12-18T19:00:00+05:30"}
