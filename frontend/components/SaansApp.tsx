"use client";

import { useEffect, useState } from "react";
import { ApiError, getEstimate, usingMock } from "@/lib/api";
import { dayLabel, timeLabel } from "@/lib/format";
import { DEMO_PLACES, placeLabel, type Place } from "@/lib/places";
import type { Activity, EstimateResponse } from "@/lib/types";
import { ActivityPicker } from "./ActivityPicker";
import { ComparePlaces } from "./ComparePlaces";
import { ErrorState } from "./ErrorState";
import { Footer } from "./Footer";
import { LangProvider, useLang } from "./LangProvider";
import { EvidencePanel } from "./EvidencePanel";
import { LocationPicker } from "./LocationPicker";
import { MapView } from "./Map";
import { NearestStationCard } from "./NearestStationCard";
import { ShareButton } from "./ShareButton";
import { ResultSkeleton } from "./Skeleton";
import { Timeline } from "./Timeline";
import { VerdictCard } from "./VerdictCard";

const DEFAULT_PLACE: Place = DEMO_PLACES[0];

/** The answer for one request, tagged with the request it belongs to. */
type Result =
  | { key: string; data: EstimateResponse; error?: undefined }
  | { key: string; data?: undefined; error: ApiError };

export function SaansApp() {
  return (
    <LangProvider>
      <SaansScreen />
    </LangProvider>
  );
}

function LangToggle() {
  const { lang, t, setLang } = useLang();
  return (
    <button
      type="button"
      onClick={() => setLang(lang === "en" ? "hi" : "en")}
      aria-label={t.switchToLabel}
      lang={lang === "en" ? "hi" : "en"}
      className="min-h-11 min-w-11 shrink-0 rounded-full border border-line bg-surface px-3.5 py-2 text-sm font-semibold text-brand hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      {t.switchTo}
    </button>
  );
}

function SaansScreen() {
  const { t, lang } = useLang();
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
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-2xl font-bold text-brand">
              Saans{" "}
              <span lang="hi" className="font-medium text-muted">
                साँस
              </span>
            </h1>
            <LangToggle />
          </div>
          <p className="text-muted">{t.tagline}</p>
          {usingMock && (
            <p className="mt-2 inline-block rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
              {t.demoData}
            </p>
          )}
        </header>

        <div className="mb-5 grid gap-5">
          <LocationPicker value={place} onChange={setPlace} />
          <ActivityPicker value={activity} onChange={setActivity} />
        </div>

        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 text-sm text-muted">
          <p>
            {t.forPlace} <span className="font-semibold text-ink">{placeLabel(place, t.yourLocation)}</span>{" "}
            <span className="tabular-nums">
              ({place.lat.toFixed(3)}, {place.lon.toFixed(3)})
            </span>
          </p>
          <p aria-live="polite">
            {loading
              ? t.updating
              : shown
                ? t.updated(timeLabel(shown.generated_at), dayLabel(shown.generated_at, lang))
                : ""}
          </p>
        </div>

        <div aria-busy={loading} className="grid gap-4">
          {error && <ErrorState error={error} onRetry={() => setAttempt((n) => n + 1)} />}
          {!error && !shown && <ResultSkeleton />}
          {shown && (
            <div className={`grid gap-4 transition-opacity ${loading ? "opacity-60" : ""}`}>
              <VerdictCard data={shown} />
              <ShareButton data={shown} place={place} />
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
