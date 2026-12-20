import type { EstimateResponse, VerdictLevel } from "@/lib/types";
import { aqiStyle } from "@/lib/aqi";
import { aqiLabel, clockLabel, hindiVerdictText, windowLabel } from "@/lib/format";
import { AqiBadge } from "./AqiBadge";
import { ConfidenceBadge } from "./ConfidenceBadge";
import { useLang } from "./LangProvider";

const LEVEL: Record<VerdictLevel, { icon: string; cls: string }> = {
  go: { icon: "✓", cls: "bg-emerald-700 text-white" },
  caution: { icon: "!", cls: "bg-amber-500 text-amber-950" },
  wait: { icon: "◷", cls: "bg-sky-700 text-white" },
  stay_in: { icon: "✕", cls: "bg-red-800 text-white" },
};

/** The big answer: verdict, estimated AQI now, best window and confidence. */
export function VerdictCard({ data }: { data: EstimateResponse }) {
  const { verdict, now, best_window: win } = data;
  const { t, lang } = useLang();
  const lvl = LEVEL[verdict.level];
  const cat = (c: string) => t.category[c] ?? c;
  const text =
    lang === "hi" ? hindiVerdictText(verdict.level, now.category, win, cat, data.generated_at) : verdict.text;
  const nowStyle = aqiStyle(now.category);

  return (
    <section aria-labelledby="verdict-heading" className="overflow-hidden rounded-2xl bg-surface shadow-card ring-1 ring-line">
      <div className="flex items-start gap-3 p-4 sm:p-5">
        <span
          aria-hidden
          className={`grid size-12 shrink-0 place-items-center rounded-full text-2xl font-bold ${lvl.cls}`}
        >
          {lvl.icon}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold uppercase tracking-wide text-muted">{t.verdict}</p>
          <h2 id="verdict-heading" className="text-2xl font-bold leading-tight sm:text-3xl">
            {t.level[verdict.level]}
          </h2>
          <p className="mt-1 text-lg leading-snug">{text}</p>
        </div>
      </div>

      <div className="grid gap-px bg-line sm:grid-cols-2">
        <div className="bg-surface p-4 sm:p-5">
          <p className="text-sm text-muted">{t.estimatedNow}</p>
          <div className="mt-1 flex items-center gap-3">
            <span
              className={`grid h-16 min-w-20 place-items-center rounded-xl px-3 text-4xl font-bold tabular-nums ${nowStyle.bg} ${nowStyle.fg}`}
            >
              {aqiLabel(now.aqi)}
            </span>
            <div>
              <p className="text-xl font-semibold">{cat(now.category)}</p>
              <p className="text-sm text-muted">
                {t.forHour(clockLabel(now.hour, lang), now.dominant)}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-surface p-4 sm:p-5">
          <p className="text-sm text-muted">{t.bestTimeToday}</p>
          {win ? (
            <>
              <p className="mt-1 text-2xl font-bold">{windowLabel(win.start, win.end, lang, data.generated_at)}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="text-sm text-muted">{t.expectedAbout}</span>
                <AqiBadge aqi={win.aqi} category={win.category} size="sm" />
                <ConfidenceBadge level={win.confidence} compact />
              </div>
            </>
          ) : (
            <p className="mt-1 text-base text-muted">{t.noWindow}</p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2 border-t border-line p-4 sm:flex-row sm:items-start sm:p-5">
        <ConfidenceBadge level={now.confidence} />
        <p className="text-sm leading-relaxed text-ink">
          {now.confidence === "low" && <strong>{t.weAreGuessing}</strong>}
          {now.confidence_reason}
        </p>
      </div>
    </section>
  );
}
