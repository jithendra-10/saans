import type { Confidence } from "@/lib/types";
import { useLang } from "./LangProvider";

const STYLE: Record<Confidence, { cls: string; bars: number }> = {
  high: { cls: "border-emerald-700 text-emerald-800 bg-emerald-50", bars: 3 },
  medium: { cls: "border-amber-700 text-amber-900 bg-amber-50", bars: 2 },
  low: { cls: "border-slate-500 text-slate-700 bg-slate-100", bars: 1 },
};

/** Confidence level as text plus a three-bar meter. */
export function ConfidenceBadge({ level, compact = false }: { level: Confidence; compact?: boolean }) {
  const { t } = useLang();
  const s = STYLE[level];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-sm font-medium ${s.cls}`}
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
      {compact ? t.confidenceShort[level] : t.confidence[level]}
    </span>
  );
}
