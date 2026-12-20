import type { ReactNode } from "react";
import type { Activity } from "@/lib/types";
import { useLang } from "./LangProvider";

export const ACTIVITIES: { id: Activity; icon: string }[] = [
  { id: "walk", icon: "🚶" },
  { id: "sport", icon: "🏏" },
  { id: "children", icon: "🧒" },
  { id: "sensitive", icon: "🫁" },
];

/** Line icons for the picker (24px grid, 2px stroke), so they match the rest of the UI on every phone. */
const ICON_PATHS: Record<Activity, ReactNode> = {
  walk: (
    <>
      <circle cx="12" cy="5" r="1.6" />
      <path d="M9 20l3-6 3 6M6 8l6 2 6-2M12 10v4" />
    </>
  ),
  sport: <path d="M22 12h-4l-3 9L9 3l-3 9H2" />,
  children: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 14s1.3 2 3.5 2 3.5-2 3.5-2M9 9.5h.01M15 9.5h.01" />
    </>
  ),
  sensitive: (
    <path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z" />
  ),
};

/** Who is going out. A radio group, so it works with the keyboard and screen readers. */
export function ActivityPicker({
  value,
  onChange,
}: {
  value: Activity;
  onChange: (a: Activity) => void;
}) {
  const { t } = useLang();
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-ink">{t.whoGoingOut}</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
        {ACTIVITIES.map((a) => {
          const checked = a.id === value;
          const [label, hint] = t.activity[a.id];
          return (
            <label
              key={a.id}
              className={`flex min-h-14 cursor-pointer items-center gap-2 rounded-xl border-2 px-3 py-2 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand ${
                checked ? "border-brand bg-brand-soft" : "border-line bg-surface hover:border-muted"
              }`}
            >
              <input
                type="radio"
                name="activity"
                value={a.id}
                checked={checked}
                onChange={() => onChange(a.id)}
                className="sr-only"
              />
              <span
                aria-hidden
                className={`grid size-9 shrink-0 place-items-center rounded-full transition-colors ${
                  checked ? "bg-brand text-surface" : "bg-brand-soft text-brand"
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="size-[18px]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {ICON_PATHS[a.id]}
                </svg>
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block font-semibold">{label}</span>
                <span className="block text-xs text-muted">{hint}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
