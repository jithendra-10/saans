"use client";

import { useEffect, useState } from "react";
import { ApiError, getEstimate, usingMock } from "@/lib/api";
import type { Activity, EstimateResponse } from "@/lib/types";
import { VerdictCard } from "./VerdictCard";

type Place = { name: string; lat: number; lon: number };

const DEFAULT_PLACE: Place = { name: "Connaught Place, Delhi", lat: 28.6315, lon: 77.2167 };

type State =
  | { status: "loading" }
  | { status: "ready"; data: EstimateResponse }
  | { status: "error"; error: ApiError };

export function SaansApp() {
  const [place] = useState<Place>(DEFAULT_PLACE);
  const [activity] = useState<Activity>("walk");
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    const ctrl = new AbortController();
    getEstimate(place.lat, place.lon, activity, ctrl.signal)
      .then((data) => setState({ status: "ready", data }))
      .catch((e: unknown) => {
        if (ctrl.signal.aborted) return;
        setState({
          status: "error",
          error: e instanceof ApiError ? e : new ApiError("server", "Something went wrong."),
        });
      });
    return () => ctrl.abort();
  }, [place, activity]);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-10 pt-5">
      <header className="mb-4">
        <h1 className="text-2xl font-bold text-brand">
          Saans <span lang="hi" className="font-medium text-muted">साँस</span>
        </h1>
        <p className="text-muted">Is the air safe to go out, right where you are?</p>
        {usingMock && (
          <p className="mt-2 inline-block rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
            Demo data: not live readings
          </p>
        )}
      </header>

      <p className="mb-3 text-sm text-muted">
        For <span className="font-semibold text-ink">{place.name}</span>
      </p>

      {state.status === "loading" && <p className="text-muted">Loading…</p>}
      {state.status === "error" && <p role="alert">{state.error.message}</p>}
      {state.status === "ready" && <VerdictCard data={state.data} />}
    </main>
  );
}
