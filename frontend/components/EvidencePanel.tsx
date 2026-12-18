import type { EvidenceStation } from "@/lib/types";
import { ageLabel, kmLabel, pmLabel } from "@/lib/format";

const FLAG_LABEL: Record<string, string> = {
  stale: "Old data",
  stuck: "Stuck sensor",
};

function isStale(s: EvidenceStation): boolean {
  return s.flags.includes("stale") || s.age_hours > 1;
}

/** The stations behind the estimate: distance, age, readings and how much each counted. */
export function EvidencePanel({ evidence }: { evidence: EvidenceStation[] }) {
  if (evidence.length === 0) {
    return (
      <section className="rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-line">
        <h2 className="font-semibold">Evidence</h2>
        <p className="mt-1 text-sm text-muted">No station details came with this estimate.</p>
      </section>
    );
  }
  const sorted = [...evidence].sort((a, b) => b.weight - a.weight);
  return (
    <details className="group rounded-2xl bg-surface shadow-sm ring-1 ring-line">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 py-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden">
        <span>
          Show evidence
          <span className="ml-1 font-normal text-muted">
            ({evidence.length} {evidence.length === 1 ? "station" : "stations"} used)
          </span>
        </span>
        <span aria-hidden className="text-muted transition-transform group-open:rotate-180">
          ▾
        </span>
      </summary>

      <div className="border-t border-line px-4 pb-4 pt-2">
        <p className="mb-3 text-sm text-muted">
          Our estimate blends these stations. Closer and fresher stations count for more; old or stuck
          ones count for less.
        </p>
        <ul className="grid gap-3">
          {sorted.map((s) => {
            const stale = isStale(s);
            const share = Math.round(s.weight * 100);
            return (
              <li key={s.station} className="rounded-xl border border-line p-3">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <p className="font-semibold leading-snug">{s.station}</p>
                  <p className="text-sm tabular-nums text-muted">{kmLabel(s.distance_km)} away</p>
                </div>

                <dl className="mt-2 grid grid-cols-3 gap-2 text-sm">
                  <div>
                    <dt className="text-xs text-muted">Reported</dt>
                    <dd className={stale ? "text-slate-400" : "font-medium"}>{ageLabel(s.age_hours)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">PM2.5</dt>
                    <dd className={`tabular-nums ${stale ? "text-slate-400" : "font-medium"}`}>
                      {pmLabel(s.pm25)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">PM10</dt>
                    <dd className={`tabular-nums ${stale ? "text-slate-400" : "font-medium"}`}>
                      {pmLabel(s.pm10)}
                    </dd>
                  </div>
                </dl>

                <div className="mt-2 flex items-center gap-2">
                  <span className="w-24 shrink-0 text-xs text-muted">Counted for {share}%</span>
                  <span
                    className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"
                    role="meter"
                    aria-label={`Weight share for ${s.station}`}
                    aria-valuenow={share}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <span className="block h-full rounded-full bg-brand" style={{ width: `${share}%` }} />
                  </span>
                </div>

                {s.flags.length > 0 && (
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {s.flags.map((f) => (
                      <li
                        key={f}
                        className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                      >
                        {FLAG_LABEL[f] ?? f}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-xs text-muted">PM2.5 and PM10 in µg/m³, as reported by CPCB.</p>
      </div>
    </details>
  );
}
