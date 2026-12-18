"use client";

import { useEffect, useState } from "react";
import { ApiError, getEstimate, usingMock } from "@/lib/api";
import { dayLabel, timeLabel } from "@/lib/format";
import { DEMO_PLACES, type Place } from "@/lib/places";
import type { Activity, EstimateResponse } from "@/lib/types";
import { ActivityPicker } from "./ActivityPicker";
import { ComparePlaces } from "./ComparePlaces";
import { ErrorState } from "./ErrorState";
import { Footer } from "./Footer";
import { EvidencePanel } from "./EvidencePanel";
import { LocationPicker } from "./LocationPicker";
import { MapView } from "./Map";
import { NearestStationCard } from "./NearestStationCard";
import { ResultSkeleton } from "./Skeleton";
import { Timeline } from "./Timeline";
import { VerdictCard } from "./VerdictCard";

const DEFAULT_PLACE: Place = DEMO_PLACES[0];

/** The answer for one request, tagged with the request it belongs to. */
type Result =
  | { key: string; data: EstimateResponse; error?: undefined }
  | { key: string; data?: undefined; error: ApiError };

export function SaansApp() {
  const [place, setPlace] = useState<Place>(DEFAULT_PLACE);
  const [activity, setActivity] = useState<Activity>("walk");
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [lastGood, setLastGood] = useState<EstimateResponse | null>(null);

  const key = `${place.lat},${place.lon},${activity},${attempt}`;
  const loading = result?.key !== key;

  useEffect(() => {
    const ctrl = new AbortController();
    getEstimate(place.lat, place.lon, activity, ctrl.signal)
      .then((data) => {
        setResult({ key, data });
        setLastGood(data);
      })
      .catch((e: unknown) => {
        if (ctrl.signal.aborted) return;
        setResult({
          key,
          error: e instanceof ApiError ? e : new ApiError("server", "Something went wrong."),
        });
      });
    return () => ctrl.abort();
  }, [place, activity, key]);

  const error = !loading ? result?.error : undefined;
  // While a new request is on its way, keep showing the last answer, dimmed.
  const shown = error ? null : loading ? lastGood : (result?.data ?? null);

  return (
    <>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-8 pt-5">
        <header className="mb-4">
          <h1 className="text-2xl font-bold text-brand">
            Saans{" "}
            <span lang="hi" className="font-medium text-muted">
              साँस
            </span>
          </h1>
          <p className="text-muted">Is the air safe to go out, right where you are?</p>
          {usingMock && (
            <p className="mt-2 inline-block rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
              Demo data: not live readings
            </p>
          )}
        </header>

        <div className="mb-5 grid gap-5">
          <LocationPicker value={place} onChange={setPlace} />
          <ActivityPicker value={activity} onChange={setActivity} />
        </div>

        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 text-sm text-muted">
          <p>
            For <span className="font-semibold text-ink">{place.name}</span>{" "}
            <span className="tabular-nums">
              ({place.lat.toFixed(3)}, {place.lon.toFixed(3)})
            </span>
          </p>
          <p aria-live="polite">
            {loading
              ? "Updating…"
              : shown
                ? `Updated ${timeLabel(shown.generated_at)} IST, ${dayLabel(shown.generated_at)}`
                : ""}
          </p>
        </div>

        <div aria-busy={loading} className="grid gap-4">
          {error && <ErrorState error={error} onRetry={() => setAttempt((n) => n + 1)} />}
          {!error && !shown && <ResultSkeleton />}
          {shown && (
            <div className={`grid gap-4 transition-opacity ${loading ? "opacity-60" : ""}`}>
              <VerdictCard data={shown} />
              <NearestStationCard nearest={shown.nearest_station} now={shown.now} />
              <Timeline timeline={shown.timeline} bestWindow={shown.best_window} nowHour={shown.now.hour} />
              <EvidencePanel evidence={shown.now.evidence} />
            </div>
          )}
          <ComparePlaces current={place} activity={activity} />
          <MapView value={place} onPick={setPlace} />
        </div>
      </main>
      <Footer />
    </>
  );
}
