import type { Activity } from "@/lib/types";
import { useLang } from "./LangProvider";

export const ACTIVITIES: { id: Activity; icon: string }[] = [
  { id: "walk", icon: "🚶" },
  { id: "sport", icon: "🏏" },
  { id: "children", icon: "🧒" },
  { id: "sensitive", icon: "🫁" },
];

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
                checked ? "border-brand bg-brand-soft" : "border-line bg-surface hover:border-slate-400"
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
              <span aria-hidden className="text-xl">
                {a.icon}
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
