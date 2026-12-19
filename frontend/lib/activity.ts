import type { Activity, ActivityLimits, Fit } from "./types";

/** Same limits as ACTIVITIES in backend/src/estimate.py: a fallback for answers cached before the API sent them. */
export const ACTIVITY_LIMITS: Record<Activity, ActivityLimits> = {
  walk: { go: 200, ok: 300 },
  sport: { go: 100, ok: 200 },
  children: { go: 100, ok: 200 },
  sensitive: { go: 100, ok: 150 },
};

/** Whether an AQI suits an activity: fine, short and easy, or stay in. */
export function fitFor(aqi: number, limits: ActivityLimits): Fit {
  return aqi <= limits.go ? "go" : aqi <= limits.ok ? "caution" : "stay_in";
}
