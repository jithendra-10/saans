/**
 * Mock API responses, used while NEXT_PUBLIC_API_URL is not set.
 * Three realistic scenarios (PRD §12 success criteria):
 *  - central Delhi: high confidence, stations agree
 *  - east Delhi / NCR: medium confidence, the nearest station is stuck at Severe (the demo moment)
 *  - rural Uttar Pradesh: low confidence, the nearest fresh station is far away
 * Values are made up but follow the NAQI scale and the rules in PRD §8.
 */
import { ACTIVITY_LIMITS, fitFor } from "./activity";
import type { Place } from "./places";
import type {
  Activity,
  CompareResponse,
  GroundResult,
  HourAhead,
  Recommendation,
  AqiCategory,
  BestWindow,
  Confidence,
  EstimateResponse,
  EvidenceStation,
  NearestStation,
  StationReading,
  TimelineHour,
  Verdict,
  VerdictLevel,
} from "./types";

const GENERATED_AT = "2026-12-18T09:40:00+05:30";
const NOW_HOUR = 9; // 18 Dec, 09:00 IST (a morning check)

/** NAQI category for an AQI value (PRD §8.1). */
export function categoryFor(aqi: number): AqiCategory {
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Satisfactory";
  if (aqi <= 200) return "Moderate";
  if (aqi <= 300) return "Poor";
  if (aqi <= 400) return "Very Poor";
  return "Severe";
}

/** Default North-India winter pattern (PRD §8.5): cleanest 13:00–17:00, worst 22:00–08:00. */
const WINTER_PATTERN = [
  1.18, 1.2, 1.22, 1.22, 1.2, 1.18, 1.16, 1.14, 1.1, 1.0, 0.92, 0.84, 0.78, 0.72, 0.68, 0.68, 0.72, 0.8, 0.9, 1.0, 1.06,
  1.1, 1.14, 1.16,
];

function hourIso(day: number, hour: number): string {
  return `2026-12-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:00:00+05:30`;
}

function buildTimeline(nowAqi: number, past: Confidence, wobble: number): TimelineHour[] {
  const base = nowAqi / WINTER_PATTERN[NOW_HOUR];
  const out: TimelineHour[] = [];
  // Last 24 hours: 17 Dec 10:00 … 18 Dec 09:00 (observed).
  for (let i = 23; i >= 0; i--) {
    const h = (NOW_HOUR - i + 24) % 24;
    const day = NOW_HOUR - i < 0 ? 17 : 18;
    const noise = Math.round(Math.sin((h + 1) * 1.7) * wobble);
    const aqi = i === 0 ? nowAqi : Math.max(20, Math.round(base * WINTER_PATTERN[h]) + noise);
    out.push({ hour: hourIso(day, h), aqi, category: categoryFor(aqi), kind: "observed", confidence: past });
  }
  // Rest of today: 10:00 … 23:00 (forecast, never above medium confidence).
  for (let h = NOW_HOUR + 1; h <= 23; h++) {
    const aqi = Math.round(base * WINTER_PATTERN[h]);
    const confidence: Confidence = h - NOW_HOUR <= 2 && past !== "low" ? "medium" : "low";
    out.push({ hour: hourIso(18, h), aqi, category: categoryFor(aqi), kind: "forecast", confidence });
  }
  return out;
}

/** Best 2-hour block between now and 21:00. The forecast confidence is never higher than medium. */
function bestWindow(timeline: TimelineHour[], past: Confidence): BestWindow {
  const today = timeline.filter((t) => {
    const h = Number(t.hour.slice(11, 13));
    return t.hour.startsWith("2026-12-18") && h >= NOW_HOUR && h < 21;
  });
  let bestIdx = 0;
  let bestAvg = Infinity;
  for (let i = 0; i + 1 < today.length; i++) {
    const avg = (today[i].aqi + today[i + 1].aqi) / 2;
    if (avg < bestAvg) {
      bestAvg = avg;
      bestIdx = i;
    }
  }
  const startHour = Number(today[bestIdx].hour.slice(11, 13));
  const aqi = Math.round(bestAvg);
  return {
    start: hourIso(18, startHour),
    end: hourIso(18, startHour + 2),
    aqi,
    category: categoryFor(aqi),
    confidence: past === "high" ? "medium" : past,
  };
}

/** AQI each activity can tolerate (PRD §8.5): [go up to, short or masked up to]. */
const THRESHOLDS: Record<Activity, [number, number]> = {
  walk: [200, 300],
  sport: [100, 200],
  children: [100, 200],
  sensitive: [100, 150],
};

function clock(hour: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12} ${hour < 12 ? "am" : "pm"}`;
}

function verdictFor(activity: Activity, nowAqi: number, nowCat: AqiCategory, win: BestWindow): Verdict {
  const [go, caution] = THRESHOLDS[activity];
  const start = clock(Number(win.start.slice(11, 13)));
  const end = clock(Number(win.end.slice(11, 13)));
  let level: VerdictLevel;
  let text: string;
  // Same order as the backend (PRD §9): go, caution, wait, stay_in.
  if (nowAqi <= go) {
    level = "go";
    text = `Good time to go out now. It's ${nowCat}.`;
  } else if (nowAqi <= caution) {
    level = "caution";
    text = `You can go now, but keep it short or wear a mask. It's ${nowCat}.${
      win.aqi <= go ? ` Better between ${start}–${end}.` : ""
    }`;
  } else if (win.aqi <= caution) {
    level = "wait";
    text = `Wait until ${start}–${end}, and keep it short. Right now it's ${nowCat}.`;
  } else {
    level = "stay_in";
    text = `Stay in today. Even the best time (${start}–${end}) is ${win.category}.`;
  }
  return { activity, level, text };
}

interface Scenario {
  name: string;
  center: { lat: number; lon: number };
  pm25: number;
  pm10: number;
  aqi: number;
  dominant: string;
  confidence: Confidence;
  confidence_reason: string;
  evidence: Omit<EvidenceStation, "observed_at">[];
  nearest: NearestStation;
  wobble: number;
}

const SCENARIOS: Scenario[] = [
  {
    name: "central-delhi-high",
    center: { lat: 28.6315, lon: 77.2167 },
    pm25: 168.2,
    pm10: 262.0,
    aqi: 330,
    dominant: "PM2.5",
    confidence: "high",
    confidence_reason: "3 stations within 4 km reported in the last hour and agree",
    evidence: [
      {
        station: "Mandir Marg, New Delhi - DPCC",
        distance_km: 1.6,
        age_hours: 0,
        pm25: 172.0,
        pm10: 268.0,
        weight: 0.46,
        flags: [],
      },
      {
        station: "Pusa, Delhi - DPCC",
        distance_km: 3.1,
        age_hours: 0,
        pm25: 160.5,
        pm10: 251.0,
        weight: 0.27,
        flags: [],
      },
      {
        station: "ITO, Delhi - CPCB",
        distance_km: 3.4,
        age_hours: 1,
        pm25: 176.0,
        pm10: 280.0,
        weight: 0.2,
        flags: [],
      },
      {
        station: "Lodhi Road, Delhi - IMD",
        distance_km: 5.2,
        age_hours: 2,
        pm25: 151.0,
        pm10: 233.0,
        weight: 0.07,
        flags: ["stale"],
      },
    ],
    nearest: {
      station: "Mandir Marg, New Delhi - DPCC",
      distance_km: 1.6,
      aqi: 338,
      category: "Very Poor",
      age_hours: 0,
    },
    wobble: 8,
  },
  {
    name: "east-ncr-medium",
    center: { lat: 28.6469, lon: 77.3152 },
    pm25: 112.6,
    pm10: 241.0,
    aqi: 271,
    dominant: "PM2.5",
    confidence: "medium",
    confidence_reason:
      "2 stations within 6 km agree; the closest one is stuck at the same value for 9 hours, so it counts for less",
    evidence: [
      {
        station: "Anand Vihar, Delhi - DPCC",
        distance_km: 0.9,
        age_hours: 3,
        pm25: 412.0,
        pm10: 610.0,
        weight: 0.12,
        flags: ["stale", "stuck"],
      },
      {
        station: "Vivek Vihar, Delhi - DPCC",
        distance_km: 3.8,
        age_hours: 0,
        pm25: 104.0,
        pm10: 228.0,
        weight: 0.5,
        flags: [],
      },
      {
        station: "Patparganj, Delhi - DPCC",
        distance_km: 5.6,
        age_hours: 1,
        pm25: 98.5,
        pm10: 219.0,
        weight: 0.3,
        flags: [],
      },
      {
        station: "Sector - 62, Noida - IMD",
        distance_km: 9.7,
        age_hours: 2,
        pm25: 120.0,
        pm10: 255.0,
        weight: 0.08,
        flags: ["stale"],
      },
    ],
    nearest: { station: "Anand Vihar, Delhi - DPCC", distance_km: 0.9, aqi: 437, category: "Severe", age_hours: 3 },
    wobble: 14,
  },
  {
    name: "rural-up-low",
    center: { lat: 26.85, lon: 80.95 },
    pm25: 95.0,
    pm10: 182.0,
    aqi: 215,
    dominant: "PM2.5",
    confidence: "low",
    confidence_reason: "We're guessing: the nearest fresh station is 14 km away and the others are over 2 hours old",
    evidence: [
      {
        station: "Gomti Nagar, Lucknow - UPPCB",
        distance_km: 14.2,
        age_hours: 1,
        pm25: 101.0,
        pm10: 190.0,
        weight: 0.58,
        flags: [],
      },
      {
        station: "Talkatora, Lucknow - UPPCB",
        distance_km: 18.9,
        age_hours: 3,
        pm25: 88.0,
        pm10: 172.0,
        weight: 0.29,
        flags: ["stale"],
      },
      {
        station: "Kukrail Picnic Spot, Lucknow - UPPCB",
        distance_km: 22.4,
        age_hours: 3,
        pm25: null,
        pm10: 165.0,
        weight: 0.13,
        flags: ["stale"],
      },
    ],
    nearest: { station: "Gomti Nagar, Lucknow - UPPCB", distance_km: 14.2, aqi: 236, category: "Poor", age_hours: 1 },
    wobble: 20,
  },
];

function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(s));
}

/** Mock of GET /estimate. Returns null for points outside the mock coverage (the API's 404). */
export function mockEstimate(lat: number, lon: number, activity: Activity): EstimateResponse | null {
  const here = { lat, lon };
  const ranked = SCENARIOS.map((s) => ({ s, d: distanceKm(here, s.center) })).sort((a, b) => a.d - b.d);
  const { s, d } = ranked[0];
  if (d > 60) return null;
  const timeline = buildTimeline(s.aqi, s.confidence, s.wobble);
  const win = bestWindow(timeline, s.confidence);
  const category = categoryFor(s.aqi);
  return {
    location: { lat, lon },
    generated_at: GENERATED_AT,
    forecast_source: "winter-pattern",
    now: {
      hour: hourIso(18, NOW_HOUR),
      pm25: s.pm25,
      pm10: s.pm10,
      aqi: s.aqi,
      category,
      dominant: s.dominant,
      confidence: s.confidence,
      confidence_reason: s.confidence_reason,
      evidence: s.evidence.map((e) => ({ ...e, observed_at: hourIso(18, NOW_HOUR - e.age_hours) })),
    },
    nearest_station: s.nearest,
    timeline,
    best_window: win,
    verdict: verdictFor(activity, s.aqi, category, win),
  };
}

/** Mock of GET /stations. */
export const MOCK_STATIONS: StationReading[] = [
  {
    station: "Mandir Marg, New Delhi - DPCC",
    city: "Delhi",
    state: "Delhi",
    lat: 28.6364,
    lon: 77.2011,
    observed_at: "2026-12-18T09:00:00+05:30",
    age_hours: 0,
    aqi: 338,
    category: "Very Poor",
    pm25: 172.0,
    pm10: 268.0,
  },
  {
    station: "Pusa, Delhi - DPCC",
    city: "Delhi",
    state: "Delhi",
    lat: 28.6396,
    lon: 77.1463,
    observed_at: "2026-12-18T09:00:00+05:30",
    age_hours: 0,
    aqi: 314,
    category: "Very Poor",
    pm25: 160.5,
    pm10: 251.0,
  },
  {
    station: "ITO, Delhi - CPCB",
    city: "Delhi",
    state: "Delhi",
    lat: 28.6286,
    lon: 77.2411,
    observed_at: "2026-12-18T08:00:00+05:30",
    age_hours: 1,
    aqi: 346,
    category: "Very Poor",
    pm25: 176.0,
    pm10: 280.0,
  },
  {
    station: "Lodhi Road, Delhi - IMD",
    city: "Delhi",
    state: "Delhi",
    lat: 28.5918,
    lon: 77.2273,
    observed_at: "2026-12-18T07:00:00+05:30",
    age_hours: 2,
    aqi: 284,
    category: "Poor",
    pm25: 151.0,
    pm10: 233.0,
  },
  {
    station: "Anand Vihar, Delhi - DPCC",
    city: "Delhi",
    state: "Delhi",
    lat: 28.6508,
    lon: 77.3152,
    observed_at: "2026-12-18T06:00:00+05:30",
    age_hours: 3,
    aqi: 437,
    category: "Severe",
    pm25: 412.0,
    pm10: 610.0,
  },
  {
    station: "Vivek Vihar, Delhi - DPCC",
    city: "Delhi",
    state: "Delhi",
    lat: 28.6723,
    lon: 77.3152,
    observed_at: "2026-12-18T09:00:00+05:30",
    age_hours: 0,
    aqi: 247,
    category: "Poor",
    pm25: 104.0,
    pm10: 228.0,
  },
  {
    station: "Patparganj, Delhi - DPCC",
    city: "Delhi",
    state: "Delhi",
    lat: 28.6238,
    lon: 77.2872,
    observed_at: "2026-12-18T08:00:00+05:30",
    age_hours: 1,
    aqi: 229,
    category: "Poor",
    pm25: 98.5,
    pm10: 219.0,
  },
  {
    station: "Dwarka-Sector 8, Delhi - DPCC",
    city: "Delhi",
    state: "Delhi",
    lat: 28.571,
    lon: 77.0719,
    observed_at: "2026-12-18T09:00:00+05:30",
    age_hours: 0,
    aqi: 302,
    category: "Very Poor",
    pm25: 126.0,
    pm10: 240.0,
  },
  {
    station: "Sector - 62, Noida - IMD",
    city: "Noida",
    state: "Uttar Pradesh",
    lat: 28.6245,
    lon: 77.3577,
    observed_at: "2026-12-18T07:00:00+05:30",
    age_hours: 2,
    aqi: 266,
    category: "Poor",
    pm25: 120.0,
    pm10: 255.0,
  },
  {
    station: "Sector-51, Gurugram - HSPCB",
    city: "Gurugram",
    state: "Haryana",
    lat: 28.4229,
    lon: 77.0715,
    observed_at: "2026-12-18T09:00:00+05:30",
    age_hours: 0,
    aqi: 251,
    category: "Poor",
    pm25: 108.0,
    pm10: 210.0,
  },
  {
    station: "Gomti Nagar, Lucknow - UPPCB",
    city: "Lucknow",
    state: "Uttar Pradesh",
    lat: 26.8606,
    lon: 81.0033,
    observed_at: "2026-12-18T08:00:00+05:30",
    age_hours: 1,
    aqi: 236,
    category: "Poor",
    pm25: 101.0,
    pm10: 190.0,
  },
  {
    station: "Talkatora, Lucknow - UPPCB",
    city: "Lucknow",
    state: "Uttar Pradesh",
    lat: 26.8331,
    lon: 80.8919,
    observed_at: "2026-12-18T06:00:00+05:30",
    age_hours: 3,
    aqi: 194,
    category: "Moderate",
    pm25: 88.0,
    pm10: 172.0,
  },
];

const PENALTY: Record<Confidence, number> = { high: 1, medium: 1.15, low: 1.35 };

/** Mock of GET /compare: one mock estimate per ground, the next 24 hours from the winter pattern. */
export function mockCompare(grounds: Place[], activity: Activity): CompareResponse {
  const results: GroundResult[] = grounds.map((g) => {
    const est = mockEstimate(g.lat, g.lon, activity);
    if (!est) {
      return { ...g, error: "no station has reported within 75 km in the last 24 hours" };
    }
    const base = est.now.aqi / WINTER_PATTERN[NOW_HOUR];
    const hours: HourAhead[] = Array.from({ length: 24 }, (_, i) => {
      const h = (NOW_HOUR + 1 + i) % 24;
      const day = NOW_HOUR + 1 + i >= 24 ? 19 : 18;
      const aqi = Math.round(base * WINTER_PATTERN[h]);
      const confidence: Confidence = est.now.confidence === "low" || i >= 12 ? "low" : "medium";
      return { hour: hourIso(day, h), aqi, category: categoryFor(aqi), confidence };
    });
    return {
      ...g,
      error: null,
      now: {
        aqi: est.now.aqi,
        category: est.now.category,
        confidence: est.now.confidence,
        confidence_reason: est.now.confidence_reason,
      },
      best_window: est.best_window,
      hours,
      verdict: est.verdict,
      forecast_source: est.forecast_source,
      nearest_station: est.nearest_station,
      stations: est.now.evidence.map((e) => ({
        station: e.station,
        distance_km: e.distance_km,
        age_hours: e.age_hours,
        last_reported: e.observed_at,
        reported_hours: e.flags.includes("stale") ? 2 : 5,
        checked_hours: 5,
        weight: e.weight,
        flags: e.flags,
      })),
    };
  });
  const options = results.filter(
    (r): r is Extract<GroundResult, { error: null }> => r.error === null && r.best_window !== null,
  );
  let recommendation: Recommendation | null = null;
  if (options.length > 0) {
    const pick = options.reduce((a, b) =>
      (b.best_window?.aqi ?? 999) * PENALTY[b.now.confidence] < (a.best_window?.aqi ?? 999) * PENALTY[a.now.confidence]
        ? b
        : a,
    );
    const w = pick.best_window as BestWindow;
    recommendation = {
      ground: pick.name,
      start: w.start,
      end: w.end,
      aqi: w.aqi,
      category: w.category,
      confidence: w.confidence,
      fit: fitFor(w.aqi, ACTIVITY_LIMITS[activity]),
      text: `Practise at ${pick.name}, ${clock(Number(w.start.slice(11, 13)))}–${clock(Number(w.end.slice(11, 13)))}: expected ${w.category} (${w.aqi}).`,
    };
  }
  return { activity, limits: ACTIVITY_LIMITS[activity], generated_at: GENERATED_AT, recommendation, grounds: results };
}
