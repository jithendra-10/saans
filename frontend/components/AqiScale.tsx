import { AQI_CATEGORIES, AQI_STYLE } from "@/lib/aqi";
import { useLang } from "./LangProvider";

/** India's National AQI bands (CPCB). */
const RANGES: Record<(typeof AQI_CATEGORIES)[number], string> = {
  Good: "0–50",
  Satisfactory: "51–100",
  Moderate: "101–200",
  Poor: "201–300",
  "Very Poor": "301–400",
  Severe: "401–500",
};

/** What each colour means: the six NAQI bands with their AQI range and health meaning. */
export function AqiScale() {
  const { t } = useLang();
  return (
    <section aria-labelledby="aqi-scale-heading" className="mt-4 border-t border-line pt-3">
      <h4 id="aqi-scale-heading" className="text-xs font-semibold text-ink">
        {t.scaleTitle}
      </h4>
      <ul className="mt-2 grid grid-cols-1 gap-x-4 gap-y-2 min-[420px]:grid-cols-2 lg:grid-cols-3">
        {AQI_CATEGORIES.map((c) => (
          <li key={c} className="flex items-start gap-2 text-xs leading-snug">
            <span aria-hidden className={`mt-0.5 h-3.5 w-5 shrink-0 rounded-[3px] ${AQI_STYLE[c].bg}`} />
            <span>
              <span className="font-semibold text-ink">{t.category[c]}</span>{" "}
              <span className="font-mono text-muted">{RANGES[c]}</span>
              <span className="block text-muted">{t.scaleMeaning[c]}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
