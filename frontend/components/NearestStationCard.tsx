import type { NearestStation, NowEstimate } from "@/lib/types";
import { categoryRank } from "@/lib/aqi";
import { ageLabel, kmLabel } from "@/lib/format";
import { AqiBadge } from "./AqiBadge";

/**
 * What a typical app shows (the single nearest station, no weighting or freshness check)
 * next to our estimate. Highlighted when the two differ by a category or more (PRD §8.4).
 */
export function NearestStationCard({ nearest, now }: { nearest: NearestStation; now: NowEstimate }) {
  const gap = categoryRank(nearest.category) - categoryRank(now.category);
  const differs = Math.abs(gap) >= 1;
  const stale = nearest.age_hours > 1;

  return (
    <section
      aria-labelledby="nearest-heading"
      className={`rounded-2xl p-4 shadow-sm ring-1 ${differs ? "bg-amber-50 ring-amber-400" : "bg-surface ring-line"}`}
    >
      <h2 id="nearest-heading" className="font-semibold">
        Compared with a typical app
      </h2>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-line bg-surface p-3">
          <p className="text-xs text-muted">A typical app shows</p>
          <div className="mt-1">
            <AqiBadge aqi={nearest.aqi} category={nearest.category} size="sm" />
          </div>
          <p className="mt-1 text-xs leading-snug text-muted">
            {nearest.station}, {kmLabel(nearest.distance_km)} away,{" "}
            <span className={stale ? "font-semibold text-ink" : ""}>{ageLabel(nearest.age_hours)}</span>
          </p>
        </div>
        <div className="rounded-xl border border-line bg-surface p-3">
          <p className="text-xs text-muted">Saans estimate</p>
          <div className="mt-1">
            <AqiBadge aqi={now.aqi} category={now.category} size="sm" />
          </div>
          <p className="mt-1 text-xs leading-snug text-muted">
            Blends {now.evidence.length} {now.evidence.length === 1 ? "station" : "stations"} by distance and
            freshness
          </p>
        </div>
      </div>

      {differs ? (
        <p className="mt-3 text-sm">
          <strong>
            {Math.abs(gap) === 1 ? "One category" : `${Math.abs(gap)} categories`} apart.
          </strong>{" "}
          The nearest station {gap > 0 ? "looks worse" : "looks better"} than the area as a whole
          {stale ? `, and its reading is ${ageLabel(nearest.age_hours)}` : ""}. Open the evidence to see why.
        </p>
      ) : (
        <p className="mt-3 text-sm text-muted">Both agree on the category.</p>
      )}
    </section>
  );
}
