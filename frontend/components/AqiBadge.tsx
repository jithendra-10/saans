import { aqiStyle } from "@/lib/aqi";
import { aqiLabel } from "@/lib/format";
import { useLang } from "./LangProvider";

/** An AQI value with its category colour and name (never colour alone). */
export function AqiBadge({
  aqi,
  category,
  size = "md",
}: {
  aqi: number;
  category: string;
  size?: "sm" | "md";
}) {
  const { t } = useLang();
  const s = aqiStyle(category);
  const pad = size === "sm" ? "px-2 py-0.5 text-sm" : "px-3 py-1 text-base";
  return (
    <span className={`inline-flex items-baseline gap-1.5 rounded-full font-semibold ${pad} ${s.bg} ${s.fg}`}>
      <span className="tabular-nums">{aqiLabel(aqi)}</span>
      <span>{t.category[category] ?? category}</span>
    </span>
  );
}
