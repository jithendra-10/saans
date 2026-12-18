import type { Confidence } from "@/lib/types";

const STYLE: Record<Confidence, { label: string; cls: string; bars: number }> = {
  high: { label: "High confidence", cls: "border-emerald-700 text-emerald-800 bg-emerald-50", bars: 3 },
  medium: { label: "Medium confidence", cls: "border-amber-700 text-amber-900 bg-amber-50", bars: 2 },
  low: { label: "Low confidence", cls: "border-slate-500 text-slate-700 bg-slate-100", bars: 1 },
};

/** Confidence level as text plus a three-bar meter. */
export function ConfidenceBadge({ level, compact = false }: { level: Confidence; compact?: boolean }) {
  const s = STYLE[level];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm font-medium ${s.cls}`}
    >
      <span aria-hidden className="flex items-end gap-0.5">
        {[1, 2, 3].map((i) => (
          <span
            key={i}
            className={`w-1 rounded-sm ${i <= s.bars ? "bg-current" : "bg-current opacity-20"}`}
            style={{ height: `${4 + i * 3}px` }}
          />
        ))}
      </span>
      {compact ? level[0].toUpperCase() + level.slice(1) : s.label}
    </span>
  );
}
