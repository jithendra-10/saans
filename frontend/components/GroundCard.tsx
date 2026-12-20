import { ageLabel, clockLabel, kmLabel, windowLabel } from "@/lib/format";
import type { GroundResult, IsoTime } from "@/lib/types";
import { AqiBadge } from "./AqiBadge";
import { ConfidenceBadge } from "./ConfidenceBadge";
import { useLang } from "./LangProvider";

const WEAK_FLAGS = new Set(["stale", "far", "patchy", "stuck"]);

/** One ground: how sure we are, now and best slot, and every station behind it with when it last reported. */
export function GroundCard({
  ground,
  recommended,
  generatedAt,
  nameOf,
  wide = false,
}: {
  /** Spans the full row: the reason and the numbers sit side by side. */
  wide?: boolean;
  ground: GroundResult;
  recommended: boolean;
  generatedAt: IsoTime;
  nameOf: (name: string) => string;
}) {
  const { t, lang } = useLang();
  const name = nameOf(ground.name);

  if (ground.error !== null) {
    return (
      <article className="rounded-2xl bg-surface p-4 shadow-card ring-1 ring-line">
        <h4 className="text-lg font-semibold">{name}</h4>
        <p className="mt-1 font-medium">{t.groundErrorTitle}</p>
        <p className="mt-1 text-sm text-muted">{ground.error}</p>
      </article>
    );
  }

  const win = ground.best_window;
  return (
    <article
      className={`rounded-2xl bg-surface p-4 shadow-card ring-1 ${recommended ? "ring-2 ring-clay" : "ring-line"}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h4 className="text-lg font-semibold leading-tight">
          {name}
          {recommended && (
            <span className="ml-2 inline-block rounded-full bg-clay-soft px-2 py-0.5 align-middle text-xs font-semibold text-clay-ink">
              {t.recommended}
            </span>
          )}
        </h4>
        <ConfidenceBadge level={ground.now.confidence} compact />
      </div>
      <div className={wide ? "md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] md:items-start md:gap-6" : ""}>
        <p className="mt-1 text-pretty text-sm leading-relaxed text-muted">{ground.now.confidence_reason}</p>

        <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-xs text-muted">{t.rowNowShort}</dt>
            <dd className="mt-1">
              <AqiBadge aqi={ground.now.aqi} category={ground.now.category} size="sm" />
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">{t.rowBestShort}</dt>
            <dd className="mt-1">
              {win ? (
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold">{windowLabel(win.start, win.end, lang, generatedAt)}</span>
                  <AqiBadge aqi={win.aqi} category={win.category} size="sm" />
                </span>
              ) : (
                <span className="text-muted">{t.noWindow}</span>
              )}
            </dd>
          </div>
        </dl>
      </div>

      <details className="group mt-3 border-t border-line pt-2">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-lg text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden">
          {t.stationsBehind(ground.stations.length)}
          <span aria-hidden className="text-muted transition-transform group-open:rotate-180">
            ▾
          </span>
        </summary>
        <ul className={`mt-1 grid gap-2 ${wide ? "md:grid-cols-2" : ""}`}>
          {ground.stations.map((s) => {
            const weak = s.flags.some((f) => WEAK_FLAGS.has(f));
            const chips = s.source === "openaq" ? [...s.flags, "openaq"] : s.flags;
            return (
              <li key={s.station} className="rounded-xl border border-line p-3 text-sm">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <p className={`font-semibold leading-snug ${weak ? "text-muted" : ""}`}>{s.station}</p>
                  <p className="font-mono text-xs text-muted">{t.away(kmLabel(s.distance_km))}</p>
                </div>
                <p className={`mt-1 ${weak ? "text-muted" : ""}`}>
                  {t.lastReported(clockLabel(s.last_reported, lang), ageLabel(s.age_hours, lang))}
                </p>
                <p className="text-muted">
                  {s.reported_hours === null ? t.noHistoryYet : t.reportedOf(s.reported_hours, s.checked_hours)}
                </p>
                {chips.length > 0 && (
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {chips.map((f) => (
                      <li
                        key={f}
                        className="rounded-full bg-canvas px-2 py-0.5 text-xs font-medium text-ink ring-1 ring-line"
                      >
                        {t.flag[f] ?? f}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </details>
    </article>
  );
}
