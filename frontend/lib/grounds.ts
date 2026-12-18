import type { Place } from "./places";

/**
 * Campus grounds for the practice planner (PRD M9, M10). Chosen on 18 Dec against live CPCB data:
 * JNU, IIT Delhi and DU North Campus have a station within 500 m; Ashoka (Sonipat) has two about 10 km away
 * that disagree; IIT Roorkee's nearest station is 44 km away (the brief's "only a distant reading" case).
 */
export const CAMPUS_GROUNDS: Place[] = [
  { name: "IIT Delhi", lat: 28.545, lon: 77.1926 },
  { name: "IIT Roorkee", lat: 29.8649, lon: 77.8966 },
  { name: "JNU", lat: 28.5402, lon: 77.1662 },
  { name: "DU North Campus", lat: 28.688, lon: 77.21 },
  { name: "Jamia Millia", lat: 28.5616, lon: 77.2803 },
  { name: "Ashoka, Sonipat", lat: 28.946, lon: 77.102 },
];

/** The comparison the app opens with: one ground with a station next door, one with only a distant reading. */
export const DEFAULT_GROUNDS: Place[] = [CAMPUS_GROUNDS[0], CAMPUS_GROUNDS[1], CAMPUS_GROUNDS[2]];

export const MAX_GROUNDS = 5;

/** The /compare `grounds` value: `lat,lon,Name|lat,lon,Name`. Names lose any `|` or `,` they contain. */
export function groundsParam(grounds: Place[]): string {
  return grounds
    .map((g) => `${g.lat.toFixed(4)},${g.lon.toFixed(4)},${g.name.replace(/[|,]/g, " ").slice(0, 60)}`)
    .join("|");
}
