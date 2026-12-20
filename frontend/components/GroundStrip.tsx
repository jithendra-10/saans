"use client";

import { useEffect, useRef } from "react";
import { aqiStyle } from "@/lib/aqi";
import { aqiLabel, clockLabel, hourOf } from "@/lib/format";
import type { Activity, BestWindow, GroundOk, HourAhead, IsoTime, Recommendation } from "@/lib/types";
import { AqiScale } from "./AqiScale";
import { useLang } from "./LangProvider";

/** Practice slots are daylight only (PRD §8.5): a slot starts at 6 am or later and ends by 9 pm. */
const FIRST_HOUR = 6;
const LAST_START_HOUR = 20;

function inWindow(hour: IsoTime, win: Pick<BestWindow, "start" | "end"> | null): boolean {
  return win !== null && hour >= win.start && hour < win.end;
}

/**
 * The signature view: grounds × daylight hours. Each square is one hour, coloured by expected AQI.
 * A ground whose data is weak (low confidence: its stations are far away or old) is hatched along its
 * whole row; the recommended slot is outlined in clay.
 * A real table, so screen readers can read it row by row. On phones the table turns sideways (hours down,
 * grounds across) so the squares stay big enough to carry their AQI number.
 */
export function GroundStrip({
  grounds,
  activity,
  limit,
  recommendation,
  generatedAt,
  nameOf,
}: {
  grounds: GroundOk[];
  activity: Activity;
  /** Above this AQI the chosen activity should stay indoors: those hours are faded. */
  limit: number;
  recommendation: Recommendation | null;
  generatedAt: IsoTime;
  nameOf: (name: string) => string;
}) {
  const { t, lang } = useLang();
  const who = t.fitWho[activity];
  const scroller = useRef<HTMLDivElement>(null);
  const recCell = useRef<HTMLTableCellElement>(null);

  const hours: IsoTime[] = (grounds[0]?.hours ?? [])
    .map((h) => h.hour)
    .filter((h) => hourOf(h) >= FIRST_HOUR && hourOf(h) <= LAST_START_HOUR);
  const days: { date: string; count: number }[] = [];
  for (const h of hours) {
    const date = h.slice(0, 10);
    const last = days[days.length - 1];
    if (last?.date === date) last.count += 1;
    else days.push({ date, count: 1 });
  }

  // Bring the recommended slot into view on narrow screens, without moving the page.
  useEffect(() => {
    const box = scroller.current;
    const cell = recCell.current;
    if (box && cell) box.scrollLeft = Math.max(0, cell.offsetLeft - box.clientWidth / 2);
  }, [recommendation, hours.length]);

  if (hours.length === 0) return null;
  const dayName = (date: string) => (date === generatedAt.slice(0, 10) ? t.today : t.tomorrow);

  return (
    <section aria-labelledby="strip-heading" className="rounded-2xl bg-surface p-4 shadow-card ring-1 ring-line sm:p-5">
      <h3 id="strip-heading" className="font-semibold">
        {t.stripTitle}
      </h3>
      <p className="mt-1 hidden text-sm leading-relaxed text-muted sm:block">{t.stripCaption}</p>
      <p className="mt-1 text-sm leading-relaxed text-muted sm:hidden">{t.stripCaptionMobile}</p>

      <PhoneStrip
        grounds={grounds}
        hours={hours}
        recommendation={recommendation}
        dayName={dayName}
        nameOf={nameOf}
        limit={limit}
        who={who}
      />

      <div ref={scroller} className="-mx-1 mt-4 hidden overflow-x-auto pb-2 sm:block">
        <table className="w-max border-separate border-spacing-[3px] font-mono text-[11px]">
          <caption className="sr-only">{t.stripTableLabel}</caption>
          <thead>
            <tr>
              <td className="sticky left-0 z-10 bg-surface" />
              {days.map((d) => (
                <th
                  key={d.date}
                  scope="colgroup"
                  colSpan={d.count}
                  className="border-l-2 border-ink/15 pl-1.5 text-left font-sans text-xs font-semibold text-ink"
                >
                  {dayName(d.date)}
                </th>
              ))}
            </tr>
            <tr>
              <td className="sticky left-0 z-10 bg-surface" />
              {hours.map((h) => (
                <th key={h} scope="col" className="h-5 w-7 text-center font-medium text-muted">
                  <span aria-hidden={hourOf(h) % 2 !== 0}>
                    {hourOf(h) % 2 === 0 ? clockLabel(h, "en").replace(" ", "") : ""}
                  </span>
                  <span className="sr-only">{hourOf(h) % 2 === 0 ? "" : clockLabel(h, lang)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grounds.map((g) => {
              const byHour = new Map<IsoTime, HourAhead>(g.hours.map((h) => [h.hour, h]));
              const isRec = recommendation?.ground === g.name;
              const guess = g.now.confidence === "low";
              return (
                <tr key={g.name}>
                  <th
                    scope="row"
                    className="sticky left-0 z-10 max-w-28 bg-surface pr-2 text-left font-sans text-sm font-semibold leading-tight text-ink"
                  >
                    <span className="line-clamp-2">{nameOf(g.name)}</span>
                  </th>
                  {hours.map((hour, i) => {
                    const h = byHour.get(hour);
                    if (!h) return <td key={hour} className="h-10 w-7 rounded-[3px] bg-line" />;
                    const s = aqiStyle(h.category);
                    const rec = isRec && recommendation !== null && inWindow(hour, recommendation);
                    const best = !rec && inWindow(hour, g.best_window);
                    const firstRec = rec && (i === 0 || !inWindow(hours[i - 1], recommendation));
                    const tooBad = h.aqi > limit;
                    const label = `${clockLabel(hour, lang)}: ${aqiLabel(h.aqi)} ${t.category[h.category] ?? h.category}${
                      guess ? `, ${t.legendGuess}` : ""
                    }${tooBad ? `, ${t.tooBadFor(who)}` : ""}${rec ? `, ${t.legendPlay}` : best ? `, ${t.legendBest}` : ""}`;
                    return (
                      <td
                        key={hour}
                        ref={firstRec ? recCell : undefined}
                        title={label}
                        className={`relative h-10 w-7 overflow-hidden rounded-[3px] p-0 ${s.bg} ${
                          rec ? "outline-[3px] outline-offset-[1px] outline-clay outline" : ""
                        } ${tooBad ? "opacity-30" : ""}`}
                      >
                        {guess && <span aria-hidden className="guess-hatch absolute inset-0" />}
                        {best && (
                          <span aria-hidden className="absolute inset-x-1 bottom-1 h-[3px] rounded-full bg-ink/70" />
                        )}
                        <span className="sr-only">{label}</span>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted">
        <li className="flex items-center gap-2">
          <span
            aria-hidden
            className="inline-block h-4 w-3 rounded-[2px] bg-aqi-moderate outline-2 outline-offset-1 outline-clay outline"
          />
          {t.legendPlay}
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="relative inline-block h-4 w-3 overflow-hidden rounded-[2px] bg-aqi-moderate">
            <span className="guess-hatch absolute inset-0" />
          </span>
          {t.legendGuess}
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="relative inline-block h-4 w-3 rounded-[2px] bg-aqi-moderate">
            <span className="absolute inset-x-0.5 bottom-0.5 h-[2px] rounded-full bg-ink/70" />
          </span>
          {t.legendBest}
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="inline-block h-4 w-3 rounded-[2px] bg-aqi-poor opacity-30" />
          {t.legendTooBad(who)}
        </li>
      </ul>
      {/* Wide screens show the key in the side panel (ReadingGuide). */}
      <AqiScale className="lg:hidden" />
    </section>
  );
}

/** Phones: hours down the side, grounds across the top, the AQI number in every square. */
function PhoneStrip({
  grounds,
  hours,
  recommendation,
  dayName,
  nameOf,
  limit,
  who,
}: {
  grounds: GroundOk[];
  hours: IsoTime[];
  recommendation: Recommendation | null;
  dayName: (date: string) => string;
  nameOf: (name: string) => string;
  limit: number;
  who: string;
}) {
  const { t, lang } = useLang();
  const byGround = grounds.map((g) => new Map<IsoTime, HourAhead>(g.hours.map((h) => [h.hour, h])));
  return (
    <table className="mt-4 w-full table-fixed border-separate border-spacing-[3px] sm:hidden">
      <caption className="sr-only">{t.stripTableLabel}</caption>
      <thead>
        <tr>
          <td className="w-14" />
          {grounds.map((g) => (
            <th key={g.name} scope="col" className="pb-1 align-bottom text-xs font-semibold leading-tight text-ink">
              <span className="line-clamp-2 break-words">{nameOf(g.name)}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {hours.map((hour, i) => {
          const date = hour.slice(0, 10);
          const newDay = i === 0 || hours[i - 1].slice(0, 10) !== date;
          return [
            newDay && (
              <tr key={`day-${date}`}>
                <th
                  colSpan={grounds.length + 1}
                  scope="colgroup"
                  className="pt-2 text-left text-xs font-semibold text-ink"
                >
                  {dayName(date)}
                </th>
              </tr>
            ),
            <tr key={hour}>
              <th scope="row" className="pr-1 text-left font-mono text-[11px] font-medium text-muted">
                {clockLabel(hour, lang)}
              </th>
              {grounds.map((g, gi) => {
                const h = byGround[gi].get(hour);
                if (!h) return <td key={g.name} className="h-9 rounded-[4px] bg-line" />;
                const st = aqiStyle(h.category);
                const guess = g.now.confidence === "low";
                const rec = recommendation?.ground === g.name && inWindow(hour, recommendation);
                const best = !rec && inWindow(hour, g.best_window);
                const tooBad = h.aqi > limit;
                const label = `${nameOf(g.name)}, ${clockLabel(hour, lang)}: ${aqiLabel(h.aqi)} ${t.category[h.category] ?? h.category}${
                  guess ? `, ${t.legendGuess}` : ""
                }${tooBad ? `, ${t.tooBadFor(who)}` : ""}${rec ? `, ${t.legendPlay}` : best ? `, ${t.legendBest}` : ""}`;
                return (
                  <td
                    key={g.name}
                    className={`relative h-9 overflow-hidden rounded-[4px] p-0 text-center ${st.bg} ${
                      rec ? "outline-[3px] outline-offset-[1px] outline-clay outline" : ""
                    } ${tooBad ? "opacity-30" : ""}`}
                  >
                    {guess && <span aria-hidden className="guess-hatch absolute inset-0" />}
                    {best && (
                      <span aria-hidden className="absolute inset-x-2 bottom-0.5 h-[3px] rounded-full bg-ink/70" />
                    )}
                    <span aria-hidden className={`relative font-mono text-xs font-semibold tabular-nums ${st.fg}`}>
                      {aqiLabel(h.aqi)}
                    </span>
                    <span className="sr-only">{label}</span>
                  </td>
                );
              })}
            </tr>,
          ];
        })}
      </tbody>
    </table>
  );
}
