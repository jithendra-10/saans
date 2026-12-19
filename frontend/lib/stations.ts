"use client";

import { useEffect, useState } from "react";
import { getStations } from "./api";
import type { StationsResponse } from "./types";

let stationsOnce: Promise<StationsResponse> | null = null;

/** Every station's latest reading, fetched once per page and shared by the map and the header. */
export function allStations(): Promise<StationsResponse> {
  stationsOnce ??= getStations().catch((e) => {
    stationsOnce = null;
    throw e;
  });
  return stationsOnce;
}

/** The latest readings, or null while loading; [] if the request failed. */
export function useStations(): StationsResponse | null {
  const [stations, setStations] = useState<StationsResponse | null>(null);
  useEffect(() => {
    allStations().then(setStations, () => setStations([]));
  }, []);
  return stations;
}

/** How fresh the network is: how many stations reported in the last hour, and the newest reading. */
export function networkStatus(stations: StationsResponse): {
  total: number;
  fresh: number;
  viaOpenAq: number;
  newest: string | null;
} {
  let newest: string | null = null;
  let fresh = 0;
  let viaOpenAq = 0;
  for (const s of stations) {
    // Up to 2 hours old counts as fresh, the same rule the confidence levels use.
    if (s.age_hours <= 2) {
      fresh += 1;
      if (s.source === "openaq") viaOpenAq += 1;
    }
    if (!newest || s.observed_at > newest) newest = s.observed_at;
  }
  return { total: stations.length, fresh, viaOpenAq, newest };
}
