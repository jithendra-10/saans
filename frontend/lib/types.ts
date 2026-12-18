/**
 * The Saans API contract, mirrored from docs/PRD.md §9.
 * Do not add, rename or remove fields here without agreeing it with the backend owner:
 * both sides must match.
 */

export type Activity = "walk" | "sport" | "children" | "sensitive";

export type Confidence = "high" | "medium" | "low";

export type AqiCategory =
  | "Good"
  | "Satisfactory"
  | "Moderate"
  | "Poor"
  | "Very Poor"
  | "Severe";

export type VerdictLevel = "go" | "caution" | "wait" | "stay_in";

/** ISO 8601 timestamp in IST, e.g. "2026-12-18T16:00:00+05:30". */
export type IsoTime = string;

export interface Location {
  lat: number;
  lon: number;
}

/** One station that fed the estimate (PRD §8.2 step 4). */
export interface EvidenceStation {
  station: string;
  distance_km: number;
  age_hours: number;
  /** null when the station did not report this pollutant (PRD §7.3). */
  pm25: number | null;
  pm10: number | null;
  /** Share of the total weight, 0–1. */
  weight: number;
  /** e.g. "stale", "stuck". */
  flags: string[];
}

export interface NowEstimate {
  hour: IsoTime;
  pm25: number | null;
  pm10: number | null;
  aqi: number;
  category: AqiCategory;
  dominant: string;
  confidence: Confidence;
  confidence_reason: string;
  evidence: EvidenceStation[];
}

export interface NearestStation {
  station: string;
  distance_km: number;
  aqi: number;
  category: AqiCategory;
  age_hours: number;
}

export interface TimelineHour {
  hour: IsoTime;
  aqi: number;
  category: AqiCategory;
  kind: "observed" | "forecast";
  confidence: Confidence;
}

export interface BestWindow {
  start: IsoTime;
  end: IsoTime;
  aqi: number;
  category: AqiCategory;
  confidence: Confidence;
}

export interface Verdict {
  activity: Activity;
  level: VerdictLevel;
  text: string;
}

/** GET /estimate?lat=&lon=&activity= */
export interface EstimateResponse {
  location: Location;
  generated_at: IsoTime;
  now: NowEstimate;
  nearest_station: NearestStation;
  timeline: TimelineHour[];
  best_window: BestWindow;
  verdict: Verdict;
}

/** One item of GET /stations. */
export interface StationReading {
  station: string;
  city: string;
  state: string;
  lat: number;
  lon: number;
  observed_at: IsoTime;
  age_hours: number;
  aqi: number;
  category: AqiCategory;
  pm25: number | null;
  pm10: number | null;
}

export type StationsResponse = StationReading[];
