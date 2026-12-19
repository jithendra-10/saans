from datetime import timedelta

import pytest

from compare import compare, parse_grounds
from test_estimate import NOW, st

# Ground A: two stations next door that agree. Ground B (100 km away): its only station is 20 km off and 5 h old.
STATIONS = [
    st("Next door 1", 28.6320, 77.2170, (100, 140, 180)),
    st("Next door 2", 28.6400, 77.2200, (100, 145, 185)),
    st("Distant and old", 29.68, 77.21, (90, 120, 160), hours_old=5),
]
GROUNDS = [{"name": "Ground A", "lat": 28.6315, "lon": 77.2167}, {"name": "Ground B", "lat": 29.50, "lon": 77.21}]


def run(grounds=GROUNDS, history=None, checked=4):
    return compare(STATIONS, grounds, NOW, "sport", [None] * len(grounds), history or {}, checked)


def test_parse_grounds():
    g = parse_grounds("28.69,77.21,North Campus|28.545,77.192")
    assert g == [{"name": "North Campus", "lat": 28.69, "lon": 77.21}, {"name": "Ground 2", "lat": 28.545, "lon": 77.192}]
    for bad in ("28.6,77.2", "abc,77|1,2", "1|2,3", "|".join(["1,2"] * 6)):
        with pytest.raises(ValueError):
            parse_grounds(bad)


def test_well_measured_ground_beats_one_that_only_looks_cleaner():
    out = run()
    a, b = out["grounds"]
    assert a["now"]["confidence"] == "high" and b["now"]["confidence"] == "low"
    assert b["best_window"]["aqi"] < a["best_window"]["aqi"]  # B looks cleaner...
    rec = out["recommendation"]
    assert rec["ground"] == "Ground A"  # ...but A is the one we can vouch for
    assert "Ground B may look cleaner" in rec["text"] and "we trust it less" in rec["text"]
    assert "less: we're guessing" not in rec["text"]


def test_station_reporting_history_and_last_reported():
    hist = {"Next door 1": ["h1", "h2", "h3", "h4"], "Next door 2": ["h4"]}
    a = run(history=hist)["grounds"][0]
    by = {s["station"]: s for s in a["stations"]}
    assert by["Next door 1"]["reported_hours"] == 4 and by["Next door 1"]["checked_hours"] == 4
    assert "patchy" in by["Next door 2"]["flags"] and "patchy" not in by["Next door 1"]["flags"]
    assert by["Next door 1"]["last_reported"] == (NOW - timedelta(hours=1)).replace(minute=0).isoformat()
    b = run(history=hist)["grounds"][1]
    assert b["stations"][0]["reported_hours"] is None  # no history read for it
    assert "stale" in b["stations"][0]["flags"]


def test_ground_out_of_coverage_is_reported_not_fatal():
    out = run(GROUNDS + [{"name": "Mumbai", "lat": 19.07, "lon": 72.88}])
    assert out["grounds"][2]["error"].startswith("no station has reported")
    assert out["recommendation"]["ground"] == "Ground A"


def test_bad_activity():
    with pytest.raises(ValueError):
        compare(STATIONS, GROUNDS, NOW, "swim", [None, None], {}, 0)


def test_low_confidence_winner_is_flagged_with_a_sure_alternative():
    stations = STATIONS[:2] + [st("Distant and old", 29.68, 77.21, (20, 40, 60), hours_old=5)]  # B now far cleaner
    out = compare(stations, GROUNDS, NOW, "sport", [None, None], {}, 4)
    rec = out["recommendation"]
    assert rec["ground"] == "Ground B" and rec["confidence"] == "low"
    assert "This is a guess" in rec["text"] and "For a sure answer, Ground A" in rec["text"]
    assert "guess: we're guessing" not in rec["text"].lower()


def test_each_ground_has_the_next_24_hours():
    a = run()["grounds"][0]
    assert len(a["hours"]) == 24
    assert a["hours"][0]["hour"] == (NOW.replace(minute=0) + timedelta(hours=1)).isoformat()
    assert {"hour", "aqi", "category", "confidence"} == set(a["hours"][0])


def test_fit_follows_each_activity_limits():
    from compare import fit
    assert [fit(160, a) for a in ("walk", "sport", "children", "sensitive")] == ["go", "caution", "caution", "stay_in"]
    assert fit(90, "sensitive") == "go" and fit(250, "walk") == "caution" and fit(320, "walk") == "stay_in"


def test_activity_changes_limits_and_fit():
    out = {a: compare(STATIONS, GROUNDS, NOW, a, [None, None], {}, 4) for a in ("walk", "sensitive")}
    assert out["walk"]["limits"] == {"go": 200, "ok": 300}
    assert out["sensitive"]["limits"] == {"go": 100, "ok": 150}
    aqi = out["walk"]["recommendation"]["aqi"]
    from compare import fit
    assert out["walk"]["recommendation"]["fit"] == fit(aqi, "walk")
    assert out["sensitive"]["recommendation"]["fit"] == fit(aqi, "sensitive")
