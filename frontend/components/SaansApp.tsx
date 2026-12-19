"use client";

import { useEffect, useState } from "react";
import { ApiError, getEstimate, usingMock } from "@/lib/api";
import { dayLabel, timeLabel } from "@/lib/format";
import { DEMO_PLACES, placeLabel, type Place } from "@/lib/places";
import type { Activity, EstimateResponse } from "@/lib/types";
import { ActivityPicker } from "./ActivityPicker";
import { ErrorState } from "./ErrorState";
import { Footer } from "./Footer";
import { LangProvider, useLang } from "./LangProvider";
import { EvidencePanel } from "./EvidencePanel";
import { LocationPicker } from "./LocationPicker";
import { AirMap } from "./AirMap";
import { NearestStationCard } from "./NearestStationCard";
import { PracticePlanner } from "./PracticePlanner";
import { ShareButton } from "./ShareButton";
import { ResultSkeleton } from "./Skeleton";
import { Timeline } from "./Timeline";
import { VerdictCard } from "./VerdictCard";

const DEFAULT_PLACE: Place = DEMO_PLACES[0];

/** The answer for one request, tagged with the request it belongs to. */
type Result =
  { key: string; data: EstimateResponse; error?: undefined } | { key: string; data?: undefined; error: ApiError };

type Tab = "plan" | "spot";

export function SaansApp() {
  return (
    <LangProvider>
      <AppShell />
    </LangProvider>
  );
}

/** Header, the two tabs (plan practice / check one spot) and the footer. */
function AppShell() {
  const { t } = useLang();
  const [tab, setTab] = useState<Tab>("plan");
  const tabs: { id: Tab; label: string }[] = [
    { id: "plan", label: t.planTab },
    { id: "spot", label: t.spotTab },
  ];
  return (
    <>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-10 pt-6 sm:px-6">
        <header className="mb-6">
          <div className="flex items-start justify-between gap-3">
            <h1 className="flex items-center gap-3 font-display text-5xl font-extrabold uppercase leading-none tracking-tight text-ink">
              {/* eslint-disable-next-line @next/next/no-img-element -- a 1 KB SVG needs no image optimisation */}
              <img src="/logo.svg" alt="" width={48} height={48} className="size-12 shrink-0" />
              <span>
                Saans{" "}
                <span
                  lang="hi"
                  className="align-middle font-sans text-xl font-medium normal-case tracking-normal text-muted"
                >
                  साँस
                </span>
              </span>
            </h1>
            <LangToggle />
          </div>
          <p className="mt-2 text-muted">{t.tagline}</p>
          {usingMock && (
            <p className="mt-2 inline-block rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
              {t.demoData}
            </p>
          )}
          <div
            role="tablist"
            aria-label="Saans"
            className="mt-5 grid max-w-md grid-cols-2 rounded-xl bg-surface p-1 ring-1 ring-line"
          >
            {tabs.map((x) => (
              <button
                key={x.id}
                id={`tab-${x.id}`}
                type="button"
                role="tab"
                aria-selected={tab === x.id}
                aria-controls={`panel-${x.id}`}
                onClick={() => setTab(x.id)}
                className={`min-h-11 rounded-lg px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                  tab === x.id ? "bg-ink text-surface" : "text-muted hover:text-ink"
                }`}
              >
                {x.label}
              </button>
            ))}
          </div>
        </header>
        <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`}>
          {tab === "plan" ? <PracticePlanner /> : <SpotScreen />}
        </div>
      </main>
      <Footer />
    </>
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

function SpotScreen() {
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
    <div className="grid gap-5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start lg:gap-8">
      <div className="grid gap-5 lg:sticky lg:top-6 [@media(max-height:760px)]:static">
        <LocationPicker value={place} onChange={setPlace} />
        <ActivityPicker value={activity} onChange={setActivity} />
      </div>
      <div className="min-w-0">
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
              <Timeline
                timeline={shown.timeline}
                bestWindow={shown.best_window}
                nowHour={shown.now.hour}
                forecastSource={shown.forecast_source}
              />
              <EvidencePanel evidence={shown.now.evidence} />
            </div>
          )}
          <AirMap
            spots={[
              {
                label: placeLabel(place, t.yourLocation),
                lat: place.lat,
                lon: place.lon,
                highlight: true,
                // While a new place loads, `shown` is still the old place's answer: don't draw its stations here.
                weak: !loading && shown?.now.confidence === "low",
                stations: loading ? [] : (shown?.now.evidence ?? []),
              },
            ]}
            onPick={(lat, lon) => setPlace({ name: t.mapPicked, lat, lon })}
            caption={t.mapTapHint}
          />
        </div>
      </div>
    </div>
  );
}
