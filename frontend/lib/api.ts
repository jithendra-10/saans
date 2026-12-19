/**
 * API client for the Saans backend (PRD §9).
 * When NEXT_PUBLIC_API_URL is empty, answers come from lib/mock.ts instead.
 * During a replay (lib/replay.ts) every request asks for the recorded hour with `at=`.
 */
import { groundsParam } from "./grounds";
import { MOCK_STATIONS, mockCompare, mockEstimate } from "./mock";
import type { Place } from "./places";
import { replayAt } from "./replay";
import type { Activity, CompareResponse, EstimateResponse, Replay, StationsResponse } from "./types";

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

export const usingMock = API_URL === "";

export type ApiErrorKind = "out_of_coverage" | "bad_request" | "network" | "server";

export class ApiError extends Error {
  constructor(
    public readonly kind: ApiErrorKind,
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });
}

async function errorMessage(res: Response): Promise<string> {
  try {
    const body: unknown = await res.json();
    if (body && typeof body === "object") {
      for (const key of ["error", "message", "detail"]) {
        const v = (body as Record<string, unknown>)[key];
        if (typeof v === "string") return v;
      }
    }
  } catch {
    // Not JSON; fall through.
  }
  return res.statusText || `HTTP ${res.status}`;
}

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const at = replayAt();
  if (at) path += `${path.includes("?") ? "&" : "?"}at=${encodeURIComponent(at)}`;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { signal, headers: { Accept: "application/json" } });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ApiError("network", "Could not reach the Saans server. Check your connection.");
  }
  if (!res.ok) {
    const message = await errorMessage(res);
    if (res.status === 404) throw new ApiError("out_of_coverage", message, 404);
    if (res.status === 400) throw new ApiError("bad_request", message, 400);
    throw new ApiError("server", message, res.status);
  }
  return (await res.json()) as T;
}

/** GET /estimate?lat=&lon=&activity= */
export async function getEstimate(
  lat: number,
  lon: number,
  activity: Activity,
  signal?: AbortSignal,
): Promise<EstimateResponse> {
  if (usingMock) {
    await wait(450, signal);
    const res = mockEstimate(lat, lon, activity);
    if (!res) throw new ApiError("out_of_coverage", "no station has reported within 75 km in the last 24 hours", 404);
    return res;
  }
  const q = new URLSearchParams({
    lat: lat.toFixed(4),
    lon: lon.toFixed(4),
    activity,
  });
  return getJson<EstimateResponse>(`/estimate?${q.toString()}`, signal);
}

/** GET /compare?grounds=&activity=: the best ground and time (PRD §9). */
export async function getCompare(grounds: Place[], activity: Activity, signal?: AbortSignal): Promise<CompareResponse> {
  if (usingMock) {
    await wait(600, signal);
    return mockCompare(grounds, activity);
  }
  const q = new URLSearchParams({ grounds: groundsParam(grounds), activity });
  return getJson<CompareResponse>(`/compare?${q.toString()}`, signal);
}

/** GET /stations */
export async function getStations(signal?: AbortSignal): Promise<StationsResponse> {
  if (usingMock) {
    await wait(250, signal);
    return MOCK_STATIONS;
  }
  return getJson<StationsResponse>("/stations", signal);
}

/** GET /replays: the recorded hours a replay can show. None in demo mode. */
export async function getReplays(signal?: AbortSignal): Promise<Replay[]> {
  if (usingMock) return [];
  return fetch(`${API_URL}/replays`, { signal, headers: { Accept: "application/json" } }).then((r) =>
    r.ok ? (r.json() as Promise<Replay[]>) : [],
  );
}
