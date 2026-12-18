"use client";

import { useEffect, useState } from "react";
import { ApiError, getEstimate } from "@/lib/api";
import { windowLabel } from "@/lib/format";
import { DEMO_PLACES, placeLabel, samePlace, type Place } from "@/lib/places";
import type { Activity, EstimateResponse } from "@/lib/types";
import { AqiBadge } from "./AqiBadge";
import { ConfidenceBadge } from "./ConfidenceBadge";
import { useLang } from "./LangProvider";

const MAX_PLACES = 3;

type Row = { place: Place; data?: EstimateResponse; error?: "coverage" | "failed" };

function placeKey(p: Place): string {
  return `${p.lat},${p.lon}`;
}

/**
 * Compare 2–3 places side by side (PRD S1, the cricket-captain story):
 * which spot is cleaner, and when.
 */
export function ComparePlaces({ current, activity }: { current: Place; activity: Activity }) {
  const { t, lang } = useLang();
  const options = DEMO_PLACES.some((p) => samePlace(p, current)) ? DEMO_PLACES : [current, ...DEMO_PLACES];
  const [selected, setSelected] = useState<Place[]>(() => [DEMO_PLACES[2], DEMO_PLACES[4]]);
  const [rows, setRows] = useState<{ key: string; rows: Row[] } | null>(null);
  // Only fetch once the section is opened, so the main answer isn't slowed down.
  const [open, setOpen] = useState(false);

  const key = `${selected.map(placeKey).join("|")}#${activity}`;
  const loading = open && selected.length >= 2 && rows?.key !== key;

  useEffect(() => {
    if (!open || selected.length < 2) return;
    const ctrl = new AbortController();
    Promise.allSettled(selected.map((p) => getEstimate(p.lat, p.lon, activity, ctrl.signal))).then((results) => {
      if (ctrl.signal.aborted) return;
      setRows({
        key,
        rows: results.map((r, i) =>
          r.status === "fulfilled"
            ? { place: selected[i], data: r.value }
            : {
                place: selected[i],
                error:
                  r.reason instanceof ApiError && r.reason.kind === "out_of_coverage" ? "coverage" : "failed",
              },
        ),
      });
    });
    return () => ctrl.abort();
  }, [open, selected, activity, key]);

  function toggle(p: Place) {
    setSelected((cur) => {
      if (cur.some((c) => samePlace(c, p))) return cur.filter((c) => !samePlace(c, p));
      if (cur.length >= MAX_PLACES) return cur;
      return [...cur, p];
    });
  }

  const ready = rows?.key === key ? rows.rows : [];
  const withData = ready.filter((r): r is Row & { data: EstimateResponse } => r.data !== undefined);
  const best = withData.reduce<(Row & { data: EstimateResponse }) | null>(
    (b, r) => (b === null || r.data.best_window.aqi < b.data.best_window.aqi ? r : b),
    null,
  );

  return (
    <details
      onToggle={(e) => setOpen(e.currentTarget.open)}
      className="group rounded-2xl bg-surface shadow-sm ring-1 ring-line">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 py-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden">
        <span>
          {t.compareTitle}
          <span className="ml-1 font-normal text-muted">{t.compareHint}</span>
        </span>
        <span aria-hidden className="text-muted transition-transform group-open:rotate-180">
          ▾
        </span>
      </summary>

      <div className="border-t border-line px-4 pb-4 pt-3">
        <fieldset>
          <legend className="mb-2 text-sm text-muted">
            {t.pickPlaces(selected.length, MAX_PLACES)}
          </legend>
          <div className="flex flex-wrap gap-2">
            {options.map((p) => {
              const on = selected.some((s) => samePlace(s, p));
              const full = !on && selected.length >= MAX_PLACES;
              return (
                <label
                  key={placeKey(p)}
                  className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand ${
                    on ? "border-brand bg-sky-50" : "border-line"
                  } ${full ? "cursor-not-allowed opacity-50" : ""}`}
                >
                  <input
                    type="checkbox"
                    checked={on}
                    disabled={full}
                    onChange={() => toggle(p)}
                    className="size-4 accent-brand"
                  />
                  {placeLabel(p, t.yourLocation)}
                </label>
              );
            })}
          </div>
        </fieldset>

        {selected.length < 2 ? (
          <p className="mt-4 text-sm text-muted">{t.pickTwo}</p>
        ) : (
          <div aria-busy={loading} className={`mt-4 transition-opacity ${loading ? "opacity-60" : ""}`}>
            {loading && ready.length === 0 && <p className="text-sm text-muted">{t.comparing}</p>}
            {best && withData.length >= 2 && (
              <p className="mb-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-950 ring-1 ring-emerald-600/30">
                {(() => {
                  const [lead, rest] = t.bestPickLine(
                    placeLabel(best.place, t.yourLocation),
                    windowLabel(best.data.best_window.start, best.data.best_window.end, lang),
                    Math.round(best.data.best_window.aqi),
                    t.category[best.data.best_window.category] ?? best.data.best_window.category,
                  );
                  return (
                    <>
                      <strong>{lead}</strong>
                      {rest}
                    </>
                  );
                })()}
              </p>
            )}
            <ul className="grid gap-3 sm:grid-cols-3">
              {ready.map((r) => {
                const isBest = best !== null && r === best && withData.length >= 2;
                return (
                  <li
                    key={placeKey(r.place)}
                    className={`rounded-xl border p-3 ${isBest ? "border-emerald-600 ring-1 ring-emerald-600" : "border-line"}`}
                  >
                    <p className="font-semibold leading-snug">
                      {placeLabel(r.place, t.yourLocation)}
                      {isBest && (
                        <span className="ml-1 text-xs font-semibold text-emerald-800">· {t.bestPick}</span>
                      )}
                    </p>
                    {r.data ? (
                      <dl className="mt-2 grid gap-2 text-sm">
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-muted">{t.rowNow}</dt>
                          <dd>
                            <AqiBadge aqi={r.data.now.aqi} category={r.data.now.category} size="sm" />
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-muted">{t.rowBestTime}</dt>
                          <dd className="font-medium">
                            {windowLabel(r.data.best_window.start, r.data.best_window.end, lang)}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-muted">{t.rowThen}</dt>
                          <dd>
                            <AqiBadge aqi={r.data.best_window.aqi} category={r.data.best_window.category} size="sm" />
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-muted">{t.rowVerdict}</dt>
                          <dd className="font-semibold">{t.level[r.data.verdict.level]}</dd>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-muted">{t.rowConfidence}</dt>
                          <dd>
                            <ConfidenceBadge level={r.data.now.confidence} compact />
                          </dd>
                        </div>
                      </dl>
                    ) : (
                      <p className="mt-2 text-sm text-muted">{r.error === "coverage" ? t.noStations25 : t.couldntLoad}</p>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </details>
  );
}
