/**
 * The Saans API contract, mirrored from docs/PRD.md §9.
 * Do not add, rename or remove fields here without agreeing it with the backend owner:
 * both sides must match.
 */

export type Activity = "walk" | "sport" | "children" | "sensitive";

export type Confidence = "high" | "medium" | "low";

export type AqiCategory = "Good" | "Satisfactory" | "Moderate" | "Poor" | "Very Poor" | "Severe";

export type VerdictLevel = "go" | "caution" | "wait" | "stay_in";

/** ISO 8601 timestamp in IST, e.g. "2026-12-18T16:00:00+05:30". */
export type IsoTime = string;

export interface Location {
  lat: number;
  lon: number;
}

export type ReadingSource = "cpcb" | "openaq";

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
  /** When the station last reported (IST). */
  observed_at: IsoTime;
  /** Where the reading came from: CPCB's feed on data.gov.in, or OpenAQ when that feed is behind. */
  source?: ReadingSource;
  /** "stale" (> 2 h old), "stuck", "far" (> 25 km). */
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
export type ForecastSource = "open-meteo" | "winter-pattern";

export interface EstimateResponse {
  location: Location;
  generated_at: IsoTime;
  /** Where the hourly shape came from (PRD §8.5). */
  forecast_source: ForecastSource;
  now: NowEstimate;
  nearest_station: NearestStation;
  timeline: TimelineHour[];
  /** null when no daylight window is left in the next 24 hours. */
  best_window: BestWindow | null;
  verdict: Verdict;
}

/** One hour ahead for a ground in GET /compare. */
export interface HourAhead {
  hour: IsoTime;
  aqi: number;
  category: AqiCategory;
  confidence: Confidence;
}

/** A station behind a ground's estimate, with its reporting record (GET /compare). */
export interface GroundStation {
  station: string;
  distance_km: number;
  age_hours: number;
  last_reported: IsoTime;
  source?: ReadingSource;
  /** Hours this station reported out of the hours we collected in the last 24 h; null if unknown. */
  reported_hours: number | null;
  checked_hours: number;
  weight: number;
  /** "stale", "stuck", "far", "patchy". */
  flags: string[];
}

export interface GroundOk {
  name: string;
  lat: number;
  lon: number;
  error: null;
  now: Pick<NowEstimate, "aqi" | "category" | "confidence" | "confidence_reason">;
  best_window: BestWindow | null;
  hours: HourAhead[];
  verdict: Verdict;
  forecast_source: ForecastSource;
  nearest_station: NearestStation;
  stations: GroundStation[];
}

export interface GroundError {
  name: string;
  lat: number;
  lon: number;
  error: string;
}

export type GroundResult = GroundOk | GroundError;

export interface Recommendation {
  ground: string;
  start: IsoTime;
  end: IsoTime;
  aqi: number;
  category: AqiCategory;
  confidence: Confidence;
  text: string;
  /** Whether the chosen activity suits this slot: fine, keep it short and easy, or stay in. */
  fit: Fit;
}

export type Fit = "go" | "caution" | "stay_in";

/** The chosen activity's AQI limits: fine up to `go`, short and easy up to `ok`, above that stay in. */
export interface ActivityLimits {
  go: number;
  ok: number;
}

/** GET /compare?grounds=lat,lon,Name|…&activity= */
export interface CompareResponse {
  activity: Activity;
  limits: ActivityLimits;
  generated_at: IsoTime;
  recommendation: Recommendation | null;
  grounds: GroundResult[];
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
  source?: ReadingSource;
  aqi: number;
  category: AqiCategory;
  pm25: number | null;
  pm10: number | null;
}

export type StationsResponse = StationReading[];

/** GET /replays: a recorded hour with a full CPCB feed that the app can replay. */
export interface Replay {
  id: string; // "2026-12-18T17:00" (IST), passed back as ?at=
  label: string; // "Fri 18 Dec, 5 pm"
}
