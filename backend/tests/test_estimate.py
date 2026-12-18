from datetime import datetime, timedelta

import pytest

from cpcb import IST, latest_by_station
from estimate import (NoStations, category, daily_profile, estimate, haversine_km, is_stuck,
                      stations_list, sub_index, verdict)

NOW = datetime(2026, 12, 18, 9, 40, tzinfo=IST)
CP = (28.6315, 77.2167)  # Connaught Place, Delhi


def st(name: str, lat: float, lon: float, pm25: tuple[float, float, float] | None,
       pm10: tuple[float, float, float] | None = None, hours_old: int = 1) -> dict:
    pollutants = {}
    for pid, v in (("PM2.5", pm25), ("PM10", pm10)):
        if v:
            pollutants[pid] = {"min": v[0], "avg": v[1], "max": v[2]}
    observed = (NOW - timedelta(hours=hours_old)).replace(minute=0)
    return {"station": name, "city": "Delhi", "state": "Delhi", "lat": lat, "lon": lon,
            "observed_at": observed.isoformat(), "pollutants": pollutants}


def central_delhi() -> list[dict]:
    return [
        st("Mandir Marg", 28.6364, 77.2011, (180, 330, 380), (120, 200, 260)),
        st("ITO", 28.6286, 77.2410, (170, 320, 370), (110, 190, 250)),
        st("Pusa", 28.6396, 77.1463, (160, 300, 360)),
        st("Far away Jaipur", 26.91, 75.79, (50, 90, 120)),
    ]


def test_category_bands():
    assert [category(x) for x in (50, 51, 100, 101, 200, 201, 300, 301, 400, 401)] == [
        "Good", "Satisfactory", "Satisfactory", "Moderate", "Moderate", "Poor", "Poor",
        "Very Poor", "Very Poor", "Severe"]


def test_haversine_delhi_to_noida_is_about_15_km():
    assert 13 < haversine_km(*CP, 28.6270, 77.3727) < 17


def test_daily_profile_stays_within_min_max_and_is_cleanest_mid_afternoon():
    p = daily_profile({"min": 100, "avg": 250, "max": 350})
    assert all(100 <= v <= 350 for v in p)
    assert min(range(24), key=lambda h: p[h]) in (14, 15)
    assert max(range(24), key=lambda h: p[h]) in (21, 22)


def test_stuck_sensor_detected():
    assert is_stuck(st("Stuck", 28.6, 77.2, (437, 437, 437)))
    assert not is_stuck(st("Fine", 28.6, 77.2, (100, 200, 300)))


def test_estimate_central_delhi_is_high_confidence_with_evidence():
    out = estimate(central_delhi(), *CP, NOW, "walk")
    now = out["now"]
    assert now["confidence"] == "high"
    assert now["category"] in ("Poor", "Very Poor")
    assert {e["station"] for e in now["evidence"]} == {"Mandir Marg", "ITO", "Pusa"}  # Jaipur too far
    assert abs(sum(e["weight"] for e in now["evidence"]) - 1) < 0.02
    assert out["nearest_station"]["station"] == "Mandir Marg"
    assert out["timeline"][0]["kind"] == "observed" and out["timeline"][-1]["kind"] == "forecast"
    assert set(out) == {"location", "generated_at", "forecast_source", "now", "nearest_station", "timeline",
                        "best_window", "verdict"}
    assert out["forecast_source"] == "winter-pattern"  # no forecast passed


def test_best_window_is_in_daylight_and_cleaner_than_now():
    out = estimate(central_delhi(), *CP, NOW, "walk")
    start = datetime.fromisoformat(out["best_window"]["start"])
    end = datetime.fromisoformat(out["best_window"]["end"])
    assert 6 <= start.hour and end.hour <= 21 and end - start == timedelta(hours=2)
    assert out["best_window"]["aqi"] < out["now"]["aqi"]
    assert 12 <= start.hour <= 16


def test_stuck_nearby_station_counts_for_less_and_is_flagged():
    stations = central_delhi() + [st("Stuck next door", 28.6320, 77.2170, (437, 437, 437))]
    out = estimate(stations, *CP, NOW)
    ev = {e["station"]: e for e in out["now"]["evidence"]}
    assert "stuck" in ev["Stuck next door"]["flags"]
    assert out["nearest_station"]["aqi"] == 437  # a typical app would show this
    assert out["now"]["aqi"] < 400  # we don't


def test_one_outlier_among_many_still_high_but_a_real_split_is_medium():
    near = [st(f"S{i}", 28.6315 + i * 0.005, 77.2167, (150, 250, 300)) for i in range(4)]
    outlier = st("Odd", 28.6315, 77.2267, (20, 40, 60))
    assert estimate(near + [outlier], *CP, NOW)["now"]["confidence"] == "high"
    split = near[:2] + [st(f"Clean{i}", 28.6315, 77.2200 + i * 0.01, (20, 40, 60)) for i in range(2)]
    assert estimate(split, *CP, NOW)["now"]["confidence"] == "medium"


def test_low_confidence_when_only_stale_or_far_stations():
    stations = [st("Old", 28.70, 77.10, (100, 200, 300), hours_old=5)]
    out = estimate(stations, *CP, NOW)
    assert out["now"]["confidence"] == "low"
    assert "stale" in out["now"]["evidence"][0]["flags"]


def test_distant_or_old_reading_still_answers_with_low_confidence():
    far = [st("40 km away", 28.99, 77.21, (100, 200, 300))]
    out = estimate(far, *CP, NOW)
    assert out["now"]["confidence"] == "low" and "far" in out["now"]["evidence"][0]["flags"]
    old = [st("Very old", 28.63, 77.21, (100, 200, 300), hours_old=9)]
    out = estimate(old, *CP, NOW)
    assert out["now"]["confidence"] == "low"
    assert "10 hours old" in out["now"]["confidence_reason"]  # observed at :00, so 9 h 40 min


def test_no_stations_raises():
    with pytest.raises(NoStations):
        estimate(central_delhi(), 19.07, 72.88, NOW)  # Mumbai: nothing within 75 km
    with pytest.raises(NoStations):
        estimate([st("Two days old", 28.63, 77.21, (100, 200, 300), hours_old=48)], *CP, NOW)


def test_bad_input_raises_value_error():
    with pytest.raises(ValueError):
        estimate(central_delhi(), 95, 77, NOW)
    with pytest.raises(ValueError):
        estimate(central_delhi(), *CP, NOW, "swimming")


def test_verdict_levels():
    win = (NOW.replace(hour=14, minute=0), NOW.replace(hour=16, minute=0), 180.0)
    assert verdict("walk", 150, win, NOW)["level"] == "go"
    assert verdict("walk", 250, win, NOW)["level"] == "caution"
    assert verdict("walk", 350, win, NOW)["level"] == "wait"
    assert verdict("sensitive", 350, win, NOW)["level"] == "stay_in"
    assert "2 pm–4 pm" in verdict("walk", 350, win, NOW)["text"]


def test_stations_list_and_latest_by_station():
    readings = [
        {**st("A", 28.6, 77.2, (100, 200, 300)), "observed_at": "2026-12-18T07:00:00+05:30", "lat": 28.6, "lon": 77.2},
        {**st("A", 28.6, 77.2, (100, 210, 300)), "observed_at": "2026-12-18T08:00:00+05:30", "lat": 28.6, "lon": 77.2},
        {**st("B", 28.7, 77.1, None, (50, 80, 90))},
        {**st("No coords", 0, 0, (1, 2, 3)), "lat": None, "lon": None},
    ]
    latest = latest_by_station(readings)
    assert [r["station"] for r in latest] == ["A", "B"]
    assert latest[0]["observed_at"].startswith("2026-12-18T08")
    rows = stations_list(latest, NOW)
    assert rows[0]["aqi"] == 210 and rows[0]["category"] == "Poor"
    assert rows[1]["pm25"] is None and rows[1]["category"] == "Satisfactory"


def om_forecast(base: float, cleanest_hour: int) -> dict:
    """A fake Open-Meteo forecast covering 2 days around NOW: PM2.5 dips at `cleanest_hour`."""
    start = NOW.replace(hour=0, minute=0) - timedelta(days=1)
    out = {}
    for i in range(72):
        t = start + timedelta(hours=i)
        dip = 0.4 if t.hour in (cleanest_hour, cleanest_hour + 1) else 1.0
        out[t] = {"pm25": base * dip, "pm10": base * dip}
    return out


def test_sub_index_matches_naqi_bands():
    assert sub_index("pm25", 30) == 50 and sub_index("pm25", 60) == 100 and sub_index("pm25", 90) == 200
    assert sub_index("pm25", 250) == 400 and sub_index("pm25", 1000) == 500
    assert sub_index("pm10", 100) == 100 and sub_index("pm10", 350) == 300


def test_open_meteo_shape_is_calibrated_to_station_level():
    out = estimate(central_delhi(), *CP, NOW, "walk", forecast=om_forecast(70, cleanest_hour=11))
    assert out["forecast_source"] == "open-meteo"
    past = [t["aqi"] for t in out["timeline"] if t["kind"] == "observed"]
    assert 170 <= min(past) <= 185 and 365 <= max(past) <= 380  # the stations' measured 24 h range, not raw CAMS
    assert datetime.fromisoformat(out["best_window"]["start"]).hour == 11  # the forecast's dip, not 2 pm


def test_falls_back_to_pattern_when_forecast_is_missing_or_implausible():
    partial = dict(list(om_forecast(70, 11).items())[:30])  # doesn't cover the next hours
    assert estimate(central_delhi(), *CP, NOW, forecast=partial)["forecast_source"] == "winter-pattern"
    flat = {t: {"pm25": None, "pm10": None} for t in om_forecast(70, 11)}  # no values at all
    assert estimate(central_delhi(), *CP, NOW, forecast=flat)["forecast_source"] == "winter-pattern"


def test_verdict_warns_when_air_turns_bad_soon():
    hour = NOW.replace(minute=0)
    rising = {hour + timedelta(hours=i): 150 + 40 * i for i in range(8)}  # 190 at +1 h, 230 at +2 h
    v = verdict("walk", 150, None, NOW, rising)
    assert v["level"] == "go" and "Go before 11 am: after that it turns Poor." in v["text"]
    v = verdict("walk", 250, None, NOW, rising)  # 310 at +4 h
    assert v["level"] == "caution" and "Go before 1 pm: after that it turns Very Poor." in v["text"]
    v = verdict("sensitive", 120, None, NOW, {hour + timedelta(hours=i): 120 + 20 * i for i in range(8)})
    assert v["level"] == "caution" and "Go before 11 am: after that it gets worse." in v["text"]  # 160: still Moderate
    flat = {hour + timedelta(hours=i): 150 for i in range(8)}
    assert "Go before" not in verdict("walk", 150, None, NOW, flat)["text"]
    late = {hour + timedelta(hours=i): 150 + (200 if i > 6 else 0) for i in range(10)}  # beyond 6 h: no warning
    assert "Go before" not in verdict("walk", 150, None, NOW, late)["text"]
