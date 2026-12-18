/**
 * Formatting helpers. All API times are ISO 8601 in IST ("…+05:30"), so the
 * clock hour is read straight from the string: no time-zone maths needed.
 */
import type { IsoTime } from "./types";

/** Hour of day (0–23) of an IST timestamp. */
export function hourOf(iso: IsoTime): number {
  return Number(iso.slice(11, 13));
}

/** "2 pm", "12 am". */
export function clockLabel(iso: IsoTime): string {
  const h = hourOf(iso);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12} ${h < 12 ? "am" : "pm"}`;
}

/** "2 pm – 4 pm". */
export function windowLabel(start: IsoTime, end: IsoTime): string {
  return `${clockLabel(start)} – ${clockLabel(end)}`;
}

/** "16:40" from an IST timestamp. */
export function timeLabel(iso: IsoTime): string {
  return iso.slice(11, 16);
}

/** "18 Dec" from an IST timestamp. */
export function dayLabel(iso: IsoTime): string {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${Number(iso.slice(8, 10))} ${months[Number(iso.slice(5, 7)) - 1]}`;
}

/** "just now", "1 h ago", "3 h ago". */
export function ageLabel(hours: number): string {
  const h = Math.round(hours);
  return h <= 0 ? "this hour" : `${h} h ago`;
}

/** AQI is always a whole number (no false precision). */
export function aqiLabel(aqi: number): string {
  return String(Math.round(aqi));
}

/** Concentrations: whole µg/m³, or a dash when the sensor did not report. */
export function pmLabel(value: number | null): string {
  return value === null ? "–" : String(Math.round(value));
}

/** Distances: one decimal under 10 km, whole km above. */
export function kmLabel(km: number): string {
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
}
