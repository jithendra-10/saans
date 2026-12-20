"use client";

import { useEffect, useState } from "react";
import { ApiError, getEstimate, usingMock } from "@/lib/api";
import { clockLabel, dayLabel, timeLabel } from "@/lib/format";
import type { Lang } from "@/lib/i18n";
import { replayHref, useReplayAt, useReplays } from "@/lib/replay";
import { networkStatus, useStations } from "@/lib/stations";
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
import { ReadingGuide } from "./ReadingGuide";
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
      <header className="header-band text-surface">
        <div className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6">
          <div className="flex items-start justify-between gap-3">
            <h1 className="flex items-center gap-3 font-display text-5xl font-extrabold uppercase leading-none tracking-tight">
              {/* eslint-disable-next-line @next/next/no-img-element -- a 1 KB SVG needs no image optimisation */}
              <img src="/logo.svg" alt="" width={48} height={48} className="size-12 shrink-0" />
              <span>
                Saans{" "}
                <span
                  lang="hi"
                  className="align-middle font-sans text-xl font-medium normal-case tracking-normal text-surface/70"
                >
                  साँस
                </span>
              </span>
            </h1>
            <LangToggle />
          </div>
          <div className="mt-3 flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
            <p className="max-w-xl text-pretty text-lg leading-snug text-surface/90">{t.tagline}</p>
            <div className="grid gap-2 lg:justify-items-end">
              <NetworkStatus />
              <ReplayPicker />
            </div>
          </div>
          {usingMock && (
            <p className="mt-2 inline-block rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
              {t.demoData}
            </p>
          )}
          {/* Tabs sit on the band's lower edge; the selected one is the page colour, so it opens into the page. */}
          <div role="tablist" aria-label="Saans" className="mt-5 flex gap-1">
            {tabs.map((x) => (
              <button
                key={x.id}
                id={`tab-${x.id}`}
                type="button"
                role="tab"
                aria-selected={tab === x.id}
                aria-controls={`panel-${x.id}`}
                onClick={() => setTab(x.id)}
                className={`min-h-11 rounded-t-xl px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-brand ${
                  tab === x.id ? "bg-canvas text-ink" : "text-surface/75 hover:bg-white/10 hover:text-surface"
                }`}
              >
                {x.label}
              </button>
            ))}
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-10 pt-6 sm:px-6">
        <ReplayBanner />
        <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`}>
          {tab === "plan" ? <PracticePlanner /> : <SpotScreen />}
        </div>
      </main>
      <Footer />
    </>
  );
}

/** How many stations reported in the last hour: the honest context for every answer below it. */
function NetworkStatus() {
  const { t, lang } = useLang();
  const stations = useStations();
  if (stations === null) return <p className="text-xs text-surface/70">{t.netLoading}</p>;
  if (stations.length === 0) return null;
  const { total, fresh, viaOpenAq, newest } = networkStatus(stations);
  const thin = fresh < total / 2;
  return (
    <div className="text-xs text-surface/80 lg:text-right" role="status">
      <p className="flex items-center gap-2 lg:justify-end">
        <span aria-hidden className={`size-2 shrink-0 rounded-full ${thin ? "bg-clay" : "bg-aqi-satisfactory"}`} />
        <span className="tabular-nums">
          {t.netStatus(fresh, total, viaOpenAq)}
          {newest && ` · ${t.netUpdated(clockLabel(newest, lang))}`}
        </span>
      </p>
      {thin && <p className="mt-0.5 text-surface/65">{t.netLow}</p>}
    </div>
  );
}

/** Live, or one of the recorded hours with a full feed. Links, so each choice is a fresh page for that hour. */
function ReplayPicker() {
  const { t, lang } = useLang();
  const replays = useReplays();
  const at = useReplayAt();
  const stations = useStations();
  if (replays.length === 0) return null;
  const thin =
    !at &&
    stations !== null &&
    stations.length > 0 &&
    (() => {
      const { fresh, total } = networkStatus(stations);
      return fresh < total / 2;
    })();
  const options = [{ id: null, label: t.replayLive }, ...replays];
  return (
    <nav aria-label={t.replayPick} className="flex flex-wrap items-center gap-1.5 text-xs lg:justify-end">
      <span className={thin ? "font-semibold text-surface" : "text-surface/70"}>
        {thin ? t.replayPickThin : t.replayPick}:
      </span>
      {options.map((o) => {
        const current = o.id === at;
        return (
          <a
            key={o.id ?? "live"}
            href={replayHref(o.id)}
            aria-current={current ? "page" : undefined}
            className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border px-2.5 font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-surface ${
              current
                ? "border-surface bg-surface text-ink"
                : "border-white/30 text-surface/85 hover:bg-white/10 hover:text-surface"
            }`}
          >
            {o.id === null && (
              <span
                aria-hidden
                className={`size-1.5 rounded-full ${current ? "bg-aqi-satisfactory" : "bg-surface/60"}`}
              />
            )}
            {o.id === null ? o.label : replayName(o.id, lang)}
          </a>
        );
      })}
    </nav>
  );
}

/** "18 Dec, 5 pm" / "18 दिस, शाम 5 बजे" for a replay id ("2026-12-18T17:00", IST). */
function replayName(id: string, lang: Lang): string {
  return `${dayLabel(id, lang)}, ${clockLabel(id, lang)}`;
}

/** Says plainly that the page shows a recorded hour, what that means, and how to get back. */
function ReplayBanner() {
  const { t, lang } = useLang();
  const at = useReplayAt();
  if (!at) return null;
  const label = replayName(at, lang);
  return (
    <section
      aria-label={t.replayBadge}
      className="mb-6 flex flex-col gap-3 rounded-xl border border-clay/40 bg-clay-soft px-4 py-3 text-clay-ink sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="grid gap-1">
        <p className="flex flex-wrap items-center gap-2">
          <span className="rounded bg-clay-ink px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-clay-soft">
            {t.replayBadge}
          </span>
          <span className="font-semibold">{t.replayTitle(label)}</span>
        </p>
        <p className="max-w-3xl text-pretty text-sm">
          {t.replayBody} {t.replayHindsight}
        </p>
      </div>
      <a
        href={replayHref(null)}
        className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg border border-clay-ink/30 bg-surface px-4 text-sm font-semibold text-clay-ink hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay-ink"
      >
        {t.replayBack}
      </a>
    </section>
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
      className="min-h-11 min-w-11 shrink-0 rounded-full border border-white/30 px-3.5 py-2 text-sm font-semibold text-surface hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-surface"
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
      <div className="grid gap-5">
        <div className="grid gap-5 rounded-2xl bg-surface p-4 shadow-card ring-1 ring-line sm:p-5">
          <LocationPicker value={place} onChange={setPlace} />
          <ActivityPicker value={activity} onChange={setActivity} />
        </div>
        <ReadingGuide />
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
