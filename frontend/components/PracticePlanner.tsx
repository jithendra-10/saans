"use client";

import { useEffect, useState } from "react";
import { ApiError, getCompare } from "@/lib/api";
import { CAMPUS_GROUNDS, DEFAULT_GROUNDS, MAX_GROUNDS } from "@/lib/grounds";
import { windowLabel } from "@/lib/format";
import { MY_LOCATION, samePlace, type Place } from "@/lib/places";
import { ACTIVITY_LIMITS, fitFor } from "@/lib/activity";
import type { Activity, ActivityLimits, CompareResponse, Fit, GroundOk, Recommendation } from "@/lib/types";
import { ActivityPicker } from "./ActivityPicker";
import { AirMap } from "./AirMap";
import { AqiBadge } from "./AqiBadge";
import { ConfidenceBadge } from "./ConfidenceBadge";
import { ErrorState } from "./ErrorState";
import { GroundCard } from "./GroundCard";
import { GroundStrip } from "./GroundStrip";
import { useLang } from "./LangProvider";
import { ReadingGuide } from "./ReadingGuide";
import { ResultSkeleton } from "./Skeleton";

type Result =
  { key: string; data: CompareResponse; error?: undefined } | { key: string; data?: undefined; error: ApiError };

function placeKey(p: Place): string {
  return `${p.lat.toFixed(4)},${p.lon.toFixed(4)}`;
}

/**
 * The brief's question (PRD M10): which ground, and when? The captain picks grounds;
 * /compare recommends one slot and shows how far to trust each ground.
 */
export function PracticePlanner() {
  const { t } = useLang();
  const [activity, setActivity] = useState<Activity>("sport");
  const [selected, setSelected] = useState<Place[]>(DEFAULT_GROUNDS);
  const [mine, setMine] = useState<Place | null>(null);
  const [picked, setPicked] = useState<Place[]>([]);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [lastGood, setLastGood] = useState<CompareResponse | null>(null);

  const enough = selected.length >= 2;
  const key = `${selected.map(placeKey).join("|")}#${activity}#${attempt}`;
  const loading = enough && result?.key !== key;

  useEffect(() => {
    if (!enough) return;
    const ctrl = new AbortController();
    getCompare(selected, activity, ctrl.signal)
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
  }, [selected, activity, key, enough]);

  // Map spots are stored in English (the API echoes the name in its English text) and shown translated.
  const nameOf = (name: string) => {
    if (name === MY_LOCATION) return t.whereIAm;
    const spot = /^Map spot (\d+)$/.exec(name);
    return spot ? t.mapPickedN(Number(spot[1])) : name;
  };
  const options = [...CAMPUS_GROUNDS, ...(mine ? [mine] : []), ...picked];

  /** A tap on the map adds that spot as a ground (if there is room), so any field can be compared. */
  function addFromMap(lat: number, lon: number) {
    if (selected.length >= MAX_GROUNDS) return;
    const p: Place = {
      name: `Map spot ${picked.length + 1}`,
      lat: Number(lat.toFixed(4)),
      lon: Number(lon.toFixed(4)),
    };
    setPicked((cur) => [...cur, p]);
    setSelected((cur) => (cur.length >= MAX_GROUNDS ? cur : [...cur, p]));
  }

  function toggle(p: Place) {
    setSelected((cur) => {
      if (cur.some((c) => samePlace(c, p))) return cur.filter((c) => !samePlace(c, p));
      if (cur.length >= MAX_GROUNDS) return cur;
      return [...cur, p];
    });
  }

  function addWhereIAm() {
    if (!("geolocation" in navigator)) {
      setGeoError(t.geoUnsupported);
      return;
    }
    setLocating(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const p: Place = {
          name: MY_LOCATION,
          lat: Number(pos.coords.latitude.toFixed(4)),
          lon: Number(pos.coords.longitude.toFixed(4)),
        };
        setMine(p);
        setSelected((cur) => {
          const rest = cur.filter((c) => c.name !== MY_LOCATION);
          return rest.length >= MAX_GROUNDS ? rest : [...rest, p];
        });
      },
      (err) => {
        setLocating(false);
        setGeoError(err.code === err.PERMISSION_DENIED ? t.geoDenied : t.geoFailed);
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 5 * 60 * 1000 },
    );
  }

  const error = enough && !loading ? result?.error : undefined;
  const shown = !enough || error ? null : loading ? lastGood : (result?.data ?? null);
  const okGrounds = (shown?.grounds ?? []).filter((g): g is GroundOk => g.error === null);

  const grounds = shown?.grounds ?? [];
  // With an odd number of grounds the last card spans both columns, so no empty slot is left beside it.
  const paired = grounds.length % 2 === 1 ? grounds.slice(0, -1) : grounds;
  const last = grounds.length % 2 === 1 ? grounds[grounds.length - 1] : null;
  const card = (g: (typeof grounds)[number], wide = false) => (
    <GroundCard
      key={g.name + g.lat}
      wide={wide}
      ground={g}
      recommended={shown?.recommendation?.ground === g.name}
      generatedAt={shown?.generated_at ?? ""}
      nameOf={nameOf}
    />
  );

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start lg:gap-8">
      <div className="grid gap-5">
        <div className="grid gap-5 rounded-2xl bg-surface p-4 shadow-card ring-1 ring-line sm:p-5">
        <div>
          <h2 className="text-2xl font-bold leading-tight tracking-tight">{t.planTitle}</h2>
          <p className="mt-1 max-w-prose leading-relaxed text-muted">{t.planLead}</p>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">{t.groundsLegend(selected.length, MAX_GROUNDS)}</legend>
          <div className="flex flex-wrap gap-2">
            {options.map((p) => {
              const on = selected.some((s) => samePlace(s, p));
              const full = !on && selected.length >= MAX_GROUNDS;
              return (
                <label
                  key={placeKey(p)}
                  className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand ${
                    on ? "border-brand bg-brand-soft text-ink" : "border-line bg-surface hover:border-muted"
                  } ${full ? "cursor-not-allowed opacity-50" : ""}`}
                >
                  <input
                    type="checkbox"
                    checked={on}
                    disabled={full}
                    onChange={() => toggle(p)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden
                    className={`grid size-5 shrink-0 place-items-center rounded-full border transition-colors ${
                      on ? "border-brand bg-brand text-surface" : "border-muted/50 bg-surface"
                    }`}
                  >
                    {on && (
                      <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth={2.4}>
                        <path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </span>
                  {nameOf(p.name)}
                </label>
              );
            })}
            <button
              type="button"
              onClick={addWhereIAm}
              disabled={locating}
              className="min-h-11 rounded-full border border-dashed border-brand px-3.5 py-2 text-sm font-semibold text-brand hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60"
            >
              {locating ? t.findingYou : `+ ${t.addWhereIAm}`}
            </button>
          </div>
          {geoError && <p className="mt-2 text-sm text-muted">{geoError}</p>}
        </fieldset>

        <ActivityPicker value={activity} onChange={setActivity} />
        </div>
        <ReadingGuide />
      </div>

      <div aria-busy={loading} aria-live="polite" className="grid min-w-0 gap-4">
        {!enough && <p className="rounded-xl bg-surface p-4 text-muted ring-1 ring-line">{t.pickTwoGrounds}</p>}
        {error && <ErrorState error={error} onRetry={() => setAttempt((n) => n + 1)} />}
        {enough && !error && !shown && (
          <>
            <p className="sr-only">{t.comparingGrounds}</p>
            <ResultSkeleton />
          </>
        )}
        {shown && (
          <div className={`grid gap-4 transition-opacity ${loading ? "opacity-60" : ""}`}>
            <RecommendationCard
              rec={shown.recommendation}
              activity={shown.activity}
              limits={shown.limits ?? ACTIVITY_LIMITS[shown.activity]}
              generatedAt={shown.generated_at}
              nameOf={nameOf}
              key={shown.generated_at + (shown.recommendation?.ground ?? "")}
            />
            <AirMap
              spots={okGrounds.map((g) => ({
                label: nameOf(g.name),
                lat: g.lat,
                lon: g.lon,
                highlight: shown.recommendation?.ground === g.name,
                weak: g.now.confidence === "low",
                stations: g.stations,
              }))}
              onPick={selected.length < MAX_GROUNDS ? addFromMap : undefined}
              caption={selected.length < MAX_GROUNDS ? t.mapAddHint : undefined}
            />
            <GroundStrip
              grounds={okGrounds}
              activity={shown.activity}
              limit={(shown.limits ?? ACTIVITY_LIMITS[shown.activity]).ok}
              recommendation={shown.recommendation}
              generatedAt={shown.generated_at}
              nameOf={nameOf}
            />
            <section aria-labelledby="cards-heading" className="grid gap-3">
              <h3 id="cards-heading" className="font-semibold">
                {t.cardsTitle}
              </h3>
              {/* Two independent columns (not grid rows), so opening one card's station list never
                  leaves a gap beside or below the cards next to it. */}
              <div className="flex flex-col gap-3 sm:hidden">{grounds.map((g) => card(g))}</div>
              <div className="hidden gap-3 sm:grid">
                {paired.length > 0 && (
                  <div className="grid grid-cols-2 items-start gap-3">
                    {[0, 1].map((col) => (
                      <div key={col} className="flex flex-col gap-3">
                        {paired.filter((_, i) => i % 2 === col).map((g) => card(g))}
                      </div>
                    ))}
                  </div>
                )}
                {last && card(last, true)}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

/** How the slot suits the chosen activity: calm colours, with a mark so colour is not the only signal. */
const FIT_STYLE: Record<Fit, string> = {
  go: "bg-aqi-satisfactory/25 text-ink ring-1 ring-aqi-satisfactory/60",
  caution: "bg-clay-soft text-clay-ink ring-1 ring-clay/50",
  stay_in: "bg-aqi-poor/20 text-ink ring-1 ring-aqi-poor/60",
};
const FIT_MARK: Record<Fit, string> = { go: "✓", caution: "!", stay_in: "✕" };

/** The answer: one ground and one slot, in the display face, with the reasoning underneath. */
function RecommendationCard({
  rec,
  activity,
  limits,
  generatedAt,
  nameOf,
}: {
  rec: Recommendation | null;
  activity: Activity;
  limits: ActivityLimits;
  generatedAt: string;
  nameOf: (name: string) => string;
}) {
  const { t, lang } = useLang();
  if (!rec) {
    return (
      <section className="rise-in rounded-2xl bg-surface p-5 shadow-card ring-1 ring-line">
        <p className="text-lg leading-snug">{t.noRecommendation}</p>
      </section>
    );
  }
  const when = windowLabel(rec.start, rec.end, lang, generatedAt);
  const fit = rec.fit ?? fitFor(rec.aqi, limits);
  const cat = t.category[rec.category] ?? rec.category;
  return (
    <section
      aria-labelledby="rec-heading"
      className="rise-in overflow-hidden rounded-2xl bg-surface shadow-card ring-1 ring-line"
    >
      <div className="border-l-[6px] border-clay p-5">
        {/* Letter-spacing breaks up Devanagari conjuncts, so the spaced small caps are English only. */}
        <p className={`text-xs font-semibold text-clay-ink ${lang === "en" ? "uppercase tracking-[0.14em]" : ""}`}>
          {t.practiseAt}
        </p>
        <h3
          id="rec-heading"
          className="mt-1 font-display text-5xl font-extrabold uppercase leading-[0.95] tracking-tight text-ink sm:text-6xl"
        >
          {nameOf(rec.ground)}
        </h3>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xl font-semibold">{when}</span>
          <AqiBadge aqi={rec.aqi} category={rec.category} />
          <ConfidenceBadge level={rec.confidence} />
        </div>
        <p className="mt-3 max-w-prose leading-relaxed">
          {lang === "hi" ? t.recHindi(nameOf(rec.ground), when, cat, rec.aqi) : rec.text}
        </p>
        {rec.confidence === "low" && lang === "hi" && <p className="mt-2 text-sm text-muted">{t.guessNote}</p>}
        <p
          className={`mt-4 flex max-w-prose items-start gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold leading-snug ${FIT_STYLE[fit]}`}
        >
          <span aria-hidden className="mt-0.5 shrink-0 text-base leading-none">
            {FIT_MARK[fit]}
          </span>
          <span>
            <span className="sr-only">{t.activity[activity][0]}: </span>
            {t.fit[activity][fit]}
          </span>
        </p>
      </div>
    </section>
  );
}
