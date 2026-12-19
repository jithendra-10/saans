from datetime import datetime

from cpcb import IST, merge_latest
from estimate import is_stuck
from openaq import fetch_latest, fetch_monitors, fill_gaps, normal, to_reading, update_hours

NOW = datetime(2026, 12, 19, 12, 50, tzinfo=IST)


def loc(i, name, monitor=True, lat=28.56, lon=77.18):
    return {"id": i, "name": name, "isMonitor": monitor, "coordinates": {"latitude": lat, "longitude": lon}}


def fake_get(pages):
    calls = []

    def get(path):
        calls.append(path)
        for prefix, body in pages.items():
            if path.startswith(prefix):
                return body
        return {"results": []}
    return get, calls


def test_monitors_skip_low_cost_sensors():
    get, _ = fake_get({"/locations": {"results": [loc(1, "R K Puram, Delhi - DPCC"), loc(2, "GK1", monitor=False)]}})
    assert list(fetch_monitors(get)) == [1]


def test_latest_keeps_only_our_monitors_in_ist():
    monitors = {1: {"name": "R K Puram, Delhi - DPCC", "lat": 28.56, "lon": 77.18}}
    rows = [{"locationsId": 1, "value": 90.0, "datetime": {"utc": "2026-12-19T06:30:00Z"}},
            {"locationsId": 99, "value": 20.0, "datetime": {"utc": "2026-12-19T06:30:00Z"}}]
    get, calls = fake_get({"/parameters/2/latest": {"results": rows}})
    out = fetch_latest(get, monitors, NOW)
    assert out == [{"location": 1, "pollutant": "PM2.5", "hour": "2026-12-19T12:00:00+05:30", "value": 90.0}]
    assert "datetime_min=2026-12-19T04%3A20%3A00Z" in calls[0]


def test_hours_become_sub_indices_and_old_hours_drop():
    monitors = {1: {"name": "A", "lat": 28.5, "lon": 77.1}}
    store = {"A": {"lat": 28.5, "lon": 77.1, "hours": {"2026-12-18T10:00:00+05:30": {"PM2.5": 300.0}}}}
    store = update_hours(store, monitors, [
        {"location": 1, "pollutant": "PM2.5", "hour": "2026-12-19T12:00:00+05:30", "value": 90.0},
        {"location": 1, "pollutant": "PM10", "hour": "2026-12-19T12:00:00+05:30", "value": 100.0}], NOW)
    assert store["A"]["hours"] == {"2026-12-19T12:00:00+05:30": {"PM2.5": 200.0, "PM10": 100.0}}
    r = to_reading("A", store["A"])
    assert r["pollutants"]["PM2.5"] == {"min": 200.0, "avg": 200.0, "max": 200.0}
    assert r["source"] == "openaq" and r["hours"] == 1 and r["observed_at"] == "2026-12-19T12:00:00+05:30"


def test_a_new_openaq_reading_is_not_called_stuck():
    entry = {"lat": 28.5, "lon": 77.1, "hours": {"2026-12-19T12:00:00+05:30": {"PM2.5": 200.0}}}
    assert not is_stuck(to_reading("A", entry))


def cpcb(name, hour, lat=28.56, lon=77.18):
    return {"station": name, "city": "Delhi", "state": "Delhi", "lat": lat, "lon": lon, "observed_at": hour,
            "pollutants": {"PM2.5": {"min": 100.0, "avg": 150.0, "max": 250.0}}}


def store_for(name, hour="2026-12-19T12:00:00+05:30", lat=28.56, lon=77.18):
    return {name: {"lat": lat, "lon": lon, "hours": {hour: {"PM2.5": 200.0}}}}


def test_stale_cpcb_station_is_filled_under_its_own_name():
    latest = [cpcb("Badarpur, Delhi-DPCC", "2026-12-19T06:00:00+05:30")]
    out, used = fill_gaps(latest, store_for("Badarpur, Delhi - DPCC"), NOW)
    assert len(out) == 1 and out[0]["station"] == "Badarpur, Delhi-DPCC" and out[0]["source"] == "openaq"
    assert out[0]["city"] == "Delhi" and used == [out[0]]


def test_fresh_cpcb_reading_always_stays():
    latest = [cpcb("A", "2026-12-19T11:00:00+05:30")]
    out, used = fill_gaps(latest, store_for("A"), NOW)
    assert out[0].get("source") is None and used == []


def test_matches_by_place_when_names_differ_and_adds_far_monitors():
    latest = [cpcb("Anand Vihar, Delhi - DPCC", "2026-12-19T05:00:00+05:30", lat=28.6468, lon=77.3160)]
    store = {**store_for("Anand Vihar - CAAQM", lat=28.6470, lon=77.3162), **store_for("Shillong", lat=25.57, lon=91.88)}
    out, used = fill_gaps(latest, store, NOW)
    assert sorted(r["station"] for r in out) == ["Anand Vihar, Delhi - DPCC", "Shillong"]
    assert len(used) == 2


def test_cpcb_wins_a_tie_with_a_carried_over_openaq_reading():
    previous = [{**cpcb("A", "2026-12-19T12:00:00+05:30"), "source": "openaq", "hours": 3}]
    merged = merge_latest(previous, [cpcb("A", "2026-12-19T12:00:00+05:30")], NOW)
    assert merged[0].get("source") is None


def test_normal_ignores_spacing_and_punctuation():
    assert normal("15th Mile-Nongthymmai, Byrnihat -Meghalaya PCB") == normal("15th Mile-Nongthymmai, Byrnihat - Meghalaya PCB")


def test_current_hour_openaq_reading_anchors_the_forecast_at_now():
    from datetime import timedelta
    from estimate import estimate
    now = datetime(2026, 12, 19, 13, 5, tzinfo=IST)
    station = {"station": "A", "lat": 28.56, "lon": 77.18, "observed_at": "2026-12-19T13:00:00+05:30",
               "source": "openaq", "hours": 2,
               "pollutants": {"PM2.5": {"min": 190.0, "avg": 197.0, "max": 204.0}}}
    hour0 = now.replace(minute=0) - timedelta(hours=30)
    # a forecast whose midday is well below its daily mean (40 µg/m³ now, 120 at night)
    forecast = {hour0 + timedelta(hours=i): {"pm25": 40.0 if 9 <= (hour0 + timedelta(hours=i)).hour <= 16 else 120.0,
                                             "pm10": None} for i in range(70)}
    r = estimate([station], 28.56, 77.18, now, "sport", forecast=forecast)
    assert r["forecast_source"] == "open-meteo"
    assert r["now"]["aqi"] == 197  # the measured hour, not pulled down by the forecast's midday dip
    assert next(t for t in r["timeline"] if t["hour"].startswith("2026-12-19T22"))["aqi"] > 197
