/**
 * Formatting helpers. All API times are ISO 8601 in IST ("…+05:30"), so the
 * clock hour is read straight from the string: no time-zone maths needed.
 */
import type { Lang } from "./i18n";
import type { AqiCategory, IsoTime, VerdictLevel } from "./types";

/** Hour of day (0–23) of an IST timestamp. */
export function hourOf(iso: IsoTime): number {
  return Number(iso.slice(11, 13));
}

/** "2 pm", "12 am"; in Hindi "दोपहर 2 बजे". */
export function clockLabel(iso: IsoTime, lang: Lang = "en"): string {
  const h = hourOf(iso);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  if (lang === "hi") {
    const part = h >= 4 && h < 12 ? "सुबह" : h >= 12 && h < 16 ? "दोपहर" : h >= 16 && h < 20 ? "शाम" : "रात";
    return `${part} ${h12} बजे`;
  }
  return `${h12} ${h < 12 ? "am" : "pm"}`;
}

/** "2 pm – 4 pm", plus "tomorrow" when the window starts on a later day than `ref` (the API's generated_at). */
export function windowLabel(start: IsoTime, end: IsoTime, lang: Lang = "en", ref?: IsoTime): string {
  const range = `${clockLabel(start, lang)} – ${clockLabel(end, lang)}`;
  if (!ref || start.slice(0, 10) <= ref.slice(0, 10)) return range;
  return lang === "hi" ? `कल ${range}` : `${range} tomorrow`;
}

/** "16:40" from an IST timestamp. */
export function timeLabel(iso: IsoTime): string {
  return iso.slice(11, 16);
}

/** "18 Dec" from an IST timestamp. */
export function dayLabel(iso: IsoTime, lang: Lang = "en"): string {
  const months =
    lang === "hi"
      ? ["जन", "फ़र", "मार्च", "अप्रै", "मई", "जून", "जुला", "अग", "सित", "अक्टू", "नव", "दिस"]
      : ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${Number(iso.slice(8, 10))} ${months[Number(iso.slice(5, 7)) - 1]}`;
}

/** "this hour", "3 h ago"; in Hindi "इसी घंटे", "3 घंटे पहले". */
export function ageLabel(hours: number, lang: Lang = "en"): string {
  const h = Math.round(hours);
  if (lang === "hi") return h <= 0 ? "इसी घंटे" : `${h} घंटे पहले`;
  return h <= 0 ? "this hour" : `${h} h ago`;
}

/** AQI is always a whole number (no false precision). */
export function aqiLabel(aqi: number): string {
  return String(Math.round(aqi));
}

/** PM sub-indices (CPCB's 24 h average, AQI scale): whole numbers, or a dash when the sensor did not report. */
export function pmLabel(value: number | null): string {
  return value === null ? "–" : String(Math.round(value));
}

/** Distances: one decimal under 10 km, whole km above. */
export function kmLabel(km: number): string {
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
}

/**
 * The verdict in Hindi, rebuilt from the structured API fields (the API's verdict.text is English).
 */
export function hindiVerdictText(
  level: VerdictLevel,
  nowCategory: string,
  win: { start: IsoTime; end: IsoTime; category: AqiCategory } | null,
  categoryName: (c: string) => string,
  ref?: IsoTime,
): string {
  const now = categoryName(nowCategory);
  if (!win) {
    return level === "go" ? `अभी जा सकते हैं। हवा अभी ${now} है।` : `हवा अभी ${now} है। आज दिन में कोई साफ़ समय नहीं दिख रहा।`;
  }
  const w = windowLabel(win.start, win.end, "hi", ref);
  switch (level) {
    case "go":
      return `अभी जा सकते हैं। हवा अभी ${now} है।`;
    case "caution":
      return `थोड़ी देर के लिए जाएँ या मास्क पहनें। हवा अभी ${now} है।`;
    case "wait":
      return `${w} के बीच बाहर जाएँ। अभी हवा ${now} है।`;
    case "stay_in":
      return `आज घर पर रहें। सबसे अच्छे समय (${w}) में भी हवा ${categoryName(win.category)} है।`;
  }
}
