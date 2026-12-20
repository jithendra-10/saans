import type { BestWindow, ForecastSource, IsoTime, TimelineHour } from "@/lib/types";
import { aqiStyle } from "@/lib/aqi";
import { aqiLabel, clockLabel, dayLabel, hourOf, windowLabel } from "@/lib/format";
import { useLang } from "./LangProvider";

const SCALE_MAX = 500;

function inWindow(hour: IsoTime, win: BestWindow | null): boolean {
  // All times share the +05:30 offset, so ISO strings compare correctly as text.
  return win !== null && hour >= win.start && hour < win.end;
}

/**
 * The last 24 hours (observed, solid) and the rest of today (forecast, striped),
 * one bar per hour coloured by AQI category, with the best window highlighted.
 */
export function Timeline({
  timeline,
  bestWindow,
  nowHour,
  forecastSource,
}: {
  timeline: TimelineHour[];
  bestWindow: BestWindow | null;
  nowHour: IsoTime;
  forecastSource: ForecastSource;
}) {
  const { t, lang } = useLang();
  if (timeline.length === 0) {
    return (
      <section className="rounded-2xl bg-surface p-4 shadow-card ring-1 ring-line">
        <h2 className="font-semibold">{t.timelineTitle}</h2>
        <p className="mt-2 text-sm text-muted">{t.noHistory}</p>
      </section>
    );
  }

  const first = timeline[0].hour;
  const last = timeline[timeline.length - 1].hour;
  const peak = timeline.reduce((m, x) => Math.max(m, x.aqi), 0);
  const low = timeline.reduce((m, x) => Math.min(m, x.aqi), Infinity);
  const win = bestWindow ? windowLabel(bestWindow.start, bestWindow.end, lang, nowHour) : t.noWindow;
  const summary = t.timelineSummary(
    `${clockLabel(first, lang)} ${dayLabel(first, lang)}`,
    `${clockLabel(last, lang)} ${dayLabel(last, lang)}`,
    Math.round(low),
    Math.round(peak),
    win,
  );

  return (
    <section aria-labelledby="timeline-heading" className="rounded-2xl bg-surface p-4 shadow-card ring-1 ring-line">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="timeline-heading" className="font-semibold">
          {t.timelineTitle}
        </h2>
        <p className="text-sm text-muted">{t.perHour}</p>
      </div>

      <div role="img" aria-label={summary} className="mt-6">
        <div className="relative flex h-36 items-end gap-px">
          {timeline.map((h) => {
            const s = aqiStyle(h.category);
            const best = inWindow(h.hour, bestWindow);
            const isNow = h.hour === nowHour;
            const height = Math.max(4, (Math.min(h.aqi, SCALE_MAX) / SCALE_MAX) * 100);
            return (
              <div
                key={h.hour}
                className={`relative flex h-full flex-1 items-end ${best ? "bg-clay-soft shadow-[inset_0_2px_0_0_var(--color-clay)]" : ""}`}
                title={`${clockLabel(h.hour, lang)} ${dayLabel(h.hour, lang)}: ${aqiLabel(h.aqi)} ${
                  t.category[h.category] ?? h.category
                } (${t.kind[h.kind]}, ${t.confidence[h.confidence]})`}
              >
                <div
                  className={`w-full rounded-t-sm ${s.bg} ${
                    h.kind === "forecast" ? "forecast-stripes opacity-80 outline-1 -outline-offset-1 outline-dashed outline-slate-500/60" : ""
                  }`}
                  style={{ height: `${height}%` }}
                />
                {h.hour === bestWindow?.start && (
                  <span aria-hidden className="absolute -top-5 left-0 whitespace-nowrap text-xs font-semibold text-clay-ink">
                    {t.best}
                  </span>
                )}
                {isNow && (
                  <span aria-hidden className="absolute -top-5 left-1/2 -translate-x-1/2 text-xs font-semibold text-ink">
                    {t.now}
                  </span>
                )}
                {isNow && <span aria-hidden className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-ink/70" />}
              </div>
            );
          })}
        </div>

        <div aria-hidden className="relative mt-1 flex h-4 gap-px text-[10px] text-muted">
          {timeline.map((h) => {
            const hr = hourOf(h.hour);
            return (
              <div key={h.hour} className="relative flex-1">
                {hr % 6 === 0 && (
                  <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">
                    {hr === 0 ? dayLabel(h.hour, lang) : clockLabel(h.hour, lang)}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="inline-block size-3 rounded-sm bg-slate-500" /> {t.measured}
        </li>
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="forecast-stripes inline-block size-3 rounded-sm bg-slate-500 outline-1 -outline-offset-1 outline-dashed outline-slate-500/60"
          />
          {t.forecast}
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="inline-block size-3 rounded-sm bg-clay-soft ring-1 ring-clay" />{" "}
          {t.bestWindow(win)}
        </li>
      </ul>
      <p className="mt-2 text-xs text-muted">
        {forecastSource === "open-meteo" ? t.forecastNoteOpenMeteo : t.forecastNote}
      </p>
    </section>
  );
}
