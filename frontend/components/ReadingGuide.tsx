import type { Confidence } from "@/lib/types";
import { AqiScale } from "./AqiScale";
import { ConfidenceBadge } from "./ConfidenceBadge";
import { useLang } from "./LangProvider";

/**
 * Wide screens only: the key to every colour and badge on the page, kept beside the results
 * (in the sticky controls column) so it is in view while scrolling.
 */
export function ReadingGuide() {
  const { t } = useLang();
  const levels: { level: Confidence; text: string }[] = [
    { level: "high", text: t.guideHigh },
    { level: "medium", text: t.guideMedium },
    { level: "low", text: t.guideLow },
  ];
  return (
    <aside aria-labelledby="guide-heading" className="hidden rounded-2xl bg-surface p-4 ring-1 ring-line lg:block">
      <h2 id="guide-heading" className="text-sm font-semibold text-ink">
        {t.guideTitle}
      </h2>
      <h3 className="mt-3 text-xs font-semibold text-ink">{t.guideConfidence}</h3>
      <ul className="mt-2 grid gap-2">
        {levels.map((l) => (
          <li key={l.level} className="grid grid-cols-[5.5rem_1fr] items-start gap-2 text-xs leading-snug text-muted">
            <span>
              <ConfidenceBadge level={l.level} compact />
            </span>
            <span className="text-pretty">{l.text}</span>
          </li>
        ))}
      </ul>
      <AqiScale compact />
    </aside>
  );
}
