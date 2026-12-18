"""Saans estimate engine: air quality at any point, with confidence, evidence and the best time to go out.

What CPCB gives us (checked against stored hours on 18 Dec 2026): for each station and pollutant, the
AQI **sub-index** (0-500 scale, not µg/m³) as a 24-hour rolling average, plus the 24-hour min and max.
So:
- "AQI now" for a station is its PM2.5/PM10 sub-index (the higher one), which is how CPCB computes it.
- The hour-by-hour shape is modelled: each station's own 24 h min..max spread, laid on a typical North
  India winter daily pattern (cleanest mid-afternoon, worst late night). It is labelled as an estimate.

No AWS imports here: everything is a pure function of (stations, place, time), unit-tested.
"""
import math
from datetime import datetime, timedelta
from typing import Any

Station = dict[str, Any]

RADIUS_KM = 25.0
PM = ("PM2.5", "PM10")
ACTIVITIES = {  # (go if AQI <=, short/masked if <=, else stay in): CPCB health advice per NAQI band
    "walk": (200, 300),
    "sport": (100, 200),
    "children": (100, 200),
    "sensitive": (100, 150),
}
CATEGORIES = [(50, "Good"), (100, "Satisfactory"), (200, "Moderate"), (300, "Poor"), (400, "Very Poor")]
# Typical winter daily pattern for PM in North India, 0 = cleanest hour, 1 = worst (index = hour, IST).
WINTER_SHAPE = [0.95, 0.95, 0.92, 0.90, 0.88, 0.88, 0.90, 0.92, 0.90, 0.80, 0.65, 0.50,
                0.38, 0.28, 0.20, 0.18, 0.25, 0.40, 0.60, 0.78, 0.90, 1.00, 1.00, 0.98]
DAYLIGHT = (6, 21)  # a "go out" window must start at or after 6 am and end by 9 pm


class NoStations(Exception):
    """No station with usable data near the point."""


# ---------- small helpers ----------

def category(aqi: float) -> str:
    for upper, name in CATEGORIES:
        if aqi <= upper:
            return name
    return "Severe"


def category_index(aqi: float) -> int:
    return next((i for i, (upper, _) in enumerate(CATEGORIES) if aqi <= upper), len(CATEGORIES))


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def age_hours(station: Station, now: datetime) -> float:
    return max(0.0, (now - datetime.fromisoformat(station["observed_at"])).total_seconds() / 3600)


def freshness(age: float) -> float:
    """CPCB publishes about 30 min after the hour, so up to 2 h old counts as fresh."""
    if age <= 2:
        return 1.0
    if age <= 4:
        return 0.6
    if age <= 6:
        return 0.3
    return 0.0


def pm_values(station: Station) -> dict[str, dict[str, float]]:
    """PM2.5/PM10 {min, avg, max} sub-indices the station reported."""
    out = {}
    for pid in PM:
        vals = station.get("pollutants", {}).get(pid)
        if vals and vals.get("avg") is not None:
            avg = float(vals["avg"])
            out[pid] = {"avg": avg, "min": float(vals.get("min", avg)), "max": float(vals.get("max", avg))}
    return out


def station_aqi(station: Station) -> tuple[float, str] | None:
    pm = pm_values(station)
    if not pm:
        return None
    dominant = max(pm, key=lambda k: pm[k]["avg"])
    return pm[dominant]["avg"], dominant


def is_stuck(station: Station) -> bool:
    """A sensor whose 24 h min and max are equal has not changed all day."""
    return any(v["max"] - v["min"] < 1 for v in pm_values(station).values())


def daily_profile(vals: dict[str, float]) -> list[float]:
    """24 hourly values (by hour of day) with the station's own 24 h average and min..max spread."""
    spread = vals["max"] - vals["min"]
    mean_shape = sum(WINTER_SHAPE) / 24
    return [min(vals["max"], max(vals["min"], vals["avg"] + (s - mean_shape) * spread)) for s in WINTER_SHAPE]


def station_profile(station: Station) -> list[float]:
    """Hourly PM-based AQI for the station: the higher of the PM2.5 and PM10 profiles."""
    profiles = [daily_profile(v) for v in pm_values(station).values()]
    return [max(p[h] for p in profiles) for h in range(24)]


def hour_label(t: datetime) -> str:
    h = t.hour % 12 or 12
    return f"{h} {'am' if t.hour < 12 else 'pm'}"


def window_label(start: datetime, end: datetime, now: datetime) -> str:
    label = f"{hour_label(start)}–{hour_label(end)}"
    return label + (" tomorrow" if start.date() > now.date() else "")


# ---------- the estimate ----------

def candidates(stations: list[Station], lat: float, lon: float, now: datetime) -> list[dict]:
    """Stations within 25 km with PM data, nearest first, with their raw weights."""
    out = []
    for st in stations:
        aqi = station_aqi(st)
        if aqi is None:
            continue
        d = haversine_km(lat, lon, st["lat"], st["lon"])
        if d > RADIUS_KM:
            continue
        age = age_hours(st, now)
        stuck = is_stuck(st)
        fresh = freshness(age)
        weight = fresh / max(d, 1.0) ** 2 * (0.1 if stuck else 1.0)  # a station speaks for ~1 km around it
        out.append({"station": st, "distance_km": d, "age": age, "aqi": aqi[0], "dominant": aqi[1],
                    "stuck": stuck, "weight": weight})
    return sorted(out, key=lambda c: c["distance_km"])


def confidence(used: list[dict]) -> tuple[str, str]:
    fresh = [c for c in used if c["age"] <= 2]
    close = [c for c in fresh if c["distance_km"] <= 5 and not c["stuck"]]
    stuck_note = ""
    if used and used[0]["stuck"]:
        stuck_note = "; the closest one hasn't changed in 24 hours, so it counts for less"
    if len(close) >= 2:
        cats = sorted(category_index(c["aqi"]) for c in close)
        middle = cats[len(cats) // 2]
        agree = sum(1 for k in cats if abs(k - middle) <= 1)  # within one AQI band of the middle station
        far = max(c["distance_km"] for c in close)
        if agree == len(close):
            return "high", f"{len(close)} stations within {far:.0f} km reported in the last 2 hours and agree{stuck_note}"
        if agree / len(close) >= 0.75:
            return "high", f"{agree} of {len(close)} stations within {far:.0f} km reported in the last 2 hours and agree{stuck_note}"
        lo, hi = min(c["aqi"] for c in close), max(c["aqi"] for c in close)
        return "medium", f"{len(close)} stations within {far:.0f} km disagree ({lo:.0f} to {hi:.0f}){stuck_note}"
    near = [c for c in fresh if c["distance_km"] <= 10]
    if near:
        return "medium", f"the closest up-to-date station is {near[0]['distance_km']:.1f} km away{stuck_note}"
    if fresh:
        return "low", f"we're guessing: the nearest up-to-date station is {fresh[0]['distance_km']:.0f} km away"
    return "low", "we're guessing: every nearby station is more than 2 hours old"


def best_window(expected: dict[datetime, float], now_hour: datetime) -> tuple[datetime, datetime, float] | None:
    """The cleanest 2-hour block in daylight within the next 24 hours (earliest wins a tie)."""
    best = None
    for i in range(1, 25):
        start = now_hour + timedelta(hours=i)
        end = start + timedelta(hours=2)
        if start.hour < DAYLIGHT[0] or not (start.hour + 2 <= DAYLIGHT[1]):
            continue
        mean = (expected[start] + expected[start + timedelta(hours=1)]) / 2
        if best is None or mean < best[2] - 0.5:
            best = (start, end, mean)
    return best


def verdict(activity: str, now_aqi: float, window: tuple[datetime, datetime, float] | None,
            now: datetime) -> dict:
    go_max, ok_max = ACTIVITIES[activity]
    cat = category(now_aqi)
    when = window_label(window[0], window[1], now) if window else ""
    if now_aqi <= go_max:
        return {"activity": activity, "level": "go", "text": f"Good time to go out now. It's {cat}."}
    if now_aqi <= ok_max:
        better = f" Better between {when}." if window and window[2] <= go_max else ""
        return {"activity": activity, "level": "caution",
                "text": f"You can go now, but keep it short or wear a mask. It's {cat}.{better}"}
    if window and window[2] <= ok_max:
        return {"activity": activity, "level": "wait",
                "text": f"Wait until {when}. Right now it's {cat}."}
    tail = f" Even the best time ({when}) is {category(window[2])}." if window else ""
    return {"activity": activity, "level": "stay_in", "text": f"Stay in if you can. Right now it's {cat}.{tail}"}


def estimate(stations: list[Station], lat: float, lon: float, now: datetime, activity: str = "walk") -> dict:
    """The /estimate response (PRD §9) for a point and an activity."""
    if not (-90 <= lat <= 90 and -180 <= lon <= 180):
        raise ValueError("lat/lon out of range")
    if activity not in ACTIVITIES:
        raise ValueError(f"activity must be one of {', '.join(ACTIVITIES)}")

    nearby = candidates(stations, lat, lon, now)
    used = [c for c in nearby if c["weight"] > 0]
    if not used:
        raise NoStations("no stations within 25 km")

    total = sum(c["weight"] for c in used)
    share = {id(c): c["weight"] / total for c in used}

    def blend(fn) -> float:
        return sum(share[id(c)] * fn(c) for c in used)

    def blend_pm(pid: str) -> float | None:
        has = [c for c in used if pid in pm_values(c["station"])]
        w = sum(share[id(c)] for c in has)
        return sum(share[id(c)] * pm_values(c["station"])[pid]["avg"] for c in has) / w if w else None

    profiles = {id(c): station_profile(c["station"]) for c in used}
    now_hour = now.replace(minute=0, second=0, microsecond=0)
    first, last = now_hour - timedelta(hours=23), now_hour + timedelta(hours=26)
    expected = {}
    t = first
    while t <= last:
        expected[t] = blend(lambda c, h=t.hour: profiles[id(c)][h])
        t += timedelta(hours=1)

    level, reason = confidence(used)
    now_aqi = expected[now_hour]
    window = best_window(expected, now_hour)
    pm25, pm10 = blend_pm("PM2.5"), blend_pm("PM10")
    nearest = nearby[0]
    end_of_today = now_hour.replace(hour=23)

    def hour_conf(t: datetime) -> str:
        if t <= now_hour:
            return level
        return "low" if t > now_hour + timedelta(hours=6) or level == "low" else "medium"

    def r1(x: float | None) -> float | None:
        return None if x is None else round(x, 1)

    return {
        "location": {"lat": round(lat, 4), "lon": round(lon, 4)},
        "generated_at": now.isoformat(timespec="seconds"),
        "now": {
            "hour": now_hour.isoformat(),
            "pm25": r1(pm25), "pm10": r1(pm10),
            "aqi": round(now_aqi), "category": category(now_aqi),
            "dominant": "PM2.5" if (pm25 or 0) >= (pm10 or 0) else "PM10",
            "confidence": level, "confidence_reason": reason[0].upper() + reason[1:],
            "evidence": [{
                "station": c["station"]["station"],
                "distance_km": round(c["distance_km"], 1),
                "age_hours": round(c["age"]),
                "pm25": r1(pm_values(c["station"]).get("PM2.5", {}).get("avg")),
                "pm10": r1(pm_values(c["station"]).get("PM10", {}).get("avg")),
                "weight": round(share[id(c)], 2),
                "flags": (["stale"] if c["age"] > 2 else []) + (["stuck"] if c["stuck"] else []),
            } for c in used[:8]],
        },
        "nearest_station": {
            "station": nearest["station"]["station"],
            "distance_km": round(nearest["distance_km"], 1),
            "aqi": round(nearest["aqi"]), "category": category(nearest["aqi"]),
            "age_hours": round(nearest["age"]),
        },
        "timeline": [{
            "hour": t.isoformat(), "aqi": round(v), "category": category(v),
            "kind": "observed" if t <= now_hour else "forecast", "confidence": hour_conf(t),
        } for t, v in expected.items() if t <= max(end_of_today, now_hour + timedelta(hours=6))],
        "best_window": None if window is None else {
            "start": window[0].isoformat(), "end": window[1].isoformat(),
            "aqi": round(window[2]), "category": category(window[2]),
            "confidence": "low" if level == "low" else "medium",
        },
        "verdict": verdict(activity, now_aqi, window, now),
    }


def stations_list(stations: list[Station], now: datetime) -> list[dict]:
    """The /stations response: newest reading per station, for the map."""
    out = []
    for st in stations:
        aqi = station_aqi(st)
        if aqi is None:
            continue
        pm = pm_values(st)
        out.append({
            "station": st["station"], "city": st.get("city", ""), "state": st.get("state", ""),
            "lat": st["lat"], "lon": st["lon"], "observed_at": st["observed_at"],
            "age_hours": round(age_hours(st, now)),
            "aqi": round(aqi[0]), "category": category(aqi[0]),
            "pm25": pm.get("PM2.5", {}).get("avg"), "pm10": pm.get("PM10", {}).get("avg"),
        })
    return out
