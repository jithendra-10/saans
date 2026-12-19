"""Pick the best ground and time for an activity: the /compare response.

The campus cricket captain's question: "which ground, and when?" Each ground gets its own estimate
(estimate.py). The recommendation is the ground and 2-hour window with the lowest expected AQI after a
penalty for weaker evidence, so a ground that only *looks* cleaner because its one reading is distant or
hours old doesn't win by default. Station reporting history (how many of the recent hours each station
actually reported) comes from DynamoDB via the caller.

No AWS imports here.
"""
from datetime import datetime
from typing import Any

from estimate import ACTIVITIES, NoStations, Station, category, estimate, window_label

MAX_GROUNDS = 5
# How much worse we assume the air could be when the evidence is weaker (multiplies the expected AQI).
CONFIDENCE_PENALTY = {"high": 1.0, "medium": 1.15, "low": 1.35}

Forecast = dict[datetime, dict[str, float | None]]


def parse_grounds(raw: str) -> list[dict]:
    """`lat,lon,Name|lat,lon,Name` -> [{name, lat, lon}]. The name is optional."""
    grounds = []
    for i, part in enumerate(p for p in raw.split("|") if p.strip()):
        bits = [b.strip() for b in part.split(",", 2)]
        if len(bits) < 2:
            raise ValueError("each ground needs lat,lon (and optionally a name)")
        lat, lon = float(bits[0]), float(bits[1])
        name = bits[2] if len(bits) == 3 and bits[2] else f"Ground {i + 1}"
        grounds.append({"name": name[:60], "lat": lat, "lon": lon})
    if not 2 <= len(grounds) <= MAX_GROUNDS:
        raise ValueError(f"give between 2 and {MAX_GROUNDS} grounds")
    return grounds


def reporting(history: dict[str, list[str]], station: str, checked_hours: int) -> dict:
    """How many of the hours we collected in the last 24 h this station reported."""
    hours = history.get(station)
    if hours is None or not checked_hours:
        return {"reported_hours": None, "checked_hours": checked_hours}
    return {"reported_hours": min(len(set(hours)), checked_hours), "checked_hours": checked_hours}


def ground_result(ground: dict, stations: list[Station], now: datetime, activity: str,
                  forecast: Forecast | None, history: dict[str, list[str]], checked_hours: int) -> dict:
    base = {"name": ground["name"], "lat": ground["lat"], "lon": ground["lon"]}
    try:
        r = estimate(stations, ground["lat"], ground["lon"], now, activity, forecast=forecast, ahead_hours=24)
    except NoStations as err:
        return {**base, "error": str(err)}
    stations_out = []
    for e in r["now"]["evidence"]:
        rep = reporting(history, e["station"], checked_hours)
        flags = list(e["flags"])
        if rep["reported_hours"] is not None and rep["reported_hours"] < rep["checked_hours"] / 2:
            flags.append("patchy")
        stations_out.append({
            "station": e["station"], "distance_km": e["distance_km"], "age_hours": e["age_hours"],
            "last_reported": e["observed_at"], "source": e["source"], **rep, "weight": e["weight"], "flags": flags,
        })
    return {
        **base, "error": None,
        "now": {k: r["now"][k] for k in ("aqi", "category", "confidence", "confidence_reason")},
        "best_window": r["best_window"],
        "hours": r["ahead"],
        "verdict": r["verdict"],
        "forecast_source": r["forecast_source"],
        "nearest_station": r["nearest_station"],
        "stations": stations_out,
    }


def adjusted(g: dict) -> float:
    w = g["best_window"]
    return w["aqi"] * CONFIDENCE_PENALTY[g["now"]["confidence"]]


def recommend(results: list[dict], activity: str, now: datetime) -> dict | None:
    options = [g for g in results if not g["error"] and g["best_window"]]
    if not options:
        return None
    pick = min(options, key=lambda g: (adjusted(g), g["best_window"]["start"]))
    w = pick["best_window"]
    start, end = datetime.fromisoformat(w["start"]), datetime.fromisoformat(w["end"])
    text = f"Practise at {pick['name']}, {window_label(start, end, now)}: expected {w['category']} ({w['aqi']})."

    looks_cleaner = [g for g in options if g is not pick and g["best_window"]["aqi"] < w["aqi"]]
    if looks_cleaner:
        other = min(looks_cleaner, key=lambda g: g["best_window"]["aqi"])
        reason = other["now"]["confidence_reason"].removeprefix("We're guessing: ")
        text += (f" {other['name']} may look cleaner ({other['best_window']['aqi']}), but we trust it less: "
                 f"{reason[0].lower()}{reason[1:]}.")
    if pick["now"]["confidence"] == "low":
        reason = pick["now"]["confidence_reason"]
        reason = reason.removeprefix("We're guessing: ").removeprefix("we're guessing: ")
        text += f" This is a guess: {reason[0].lower()}{reason[1:]}."
        sure = [g for g in options if g is not pick and g["now"]["confidence"] == "high"]
        if sure:
            safe = min(sure, key=lambda g: g["best_window"]["aqi"])
            sw = safe["best_window"]
            s_start, s_end = datetime.fromisoformat(sw["start"]), datetime.fromisoformat(sw["end"])
            text += (f" For a sure answer, {safe['name']} ({window_label(s_start, s_end, now)}) is well measured"
                     f" and expected {sw['category']} ({sw['aqi']}).")
    return {"ground": pick["name"], "start": w["start"], "end": w["end"], "aqi": w["aqi"],
            "category": category(w["aqi"]), "confidence": w["confidence"], "text": text,
            "fit": fit(w["aqi"], activity)}


def fit(aqi: float, activity: str) -> str:
    """Whether this activity suits the air: go, caution (short, easy, or masked) or stay_in."""
    go_max, ok_max = ACTIVITIES[activity]
    return "go" if aqi <= go_max else "caution" if aqi <= ok_max else "stay_in"


def compare(stations: list[Station], grounds: list[dict], now: datetime, activity: str,
            forecasts: list[Forecast | None], history: dict[str, list[str]], checked_hours: int) -> dict[str, Any]:
    """The /compare response (PRD §9)."""
    if activity not in ACTIVITIES:
        raise ValueError(f"activity must be one of {', '.join(ACTIVITIES)}")
    for g in grounds:
        if not (-90 <= g["lat"] <= 90 and -180 <= g["lon"] <= 180):
            raise ValueError("lat/lon out of range")
    results = [ground_result(g, stations, now, activity, f, history, checked_hours)
               for g, f in zip(grounds, forecasts)]
    return {
        "activity": activity,
        "limits": {"go": ACTIVITIES[activity][0], "ok": ACTIVITIES[activity][1]},
        "generated_at": now.isoformat(timespec="seconds"),
        "recommendation": recommend(results, activity, now),
        "grounds": results,
    }
