import type { Activity } from "@/lib/types";

export const ACTIVITIES: { id: Activity; label: string; hint: string; icon: string }[] = [
  { id: "walk", label: "Walk", hint: "Healthy adult", icon: "🚶" },
  { id: "sport", label: "Sport", hint: "Run, cricket, gym", icon: "🏏" },
  { id: "children", label: "Children", hint: "Kids playing", icon: "🧒" },
  { id: "sensitive", label: "Sensitive", hint: "Asthma, elderly, heart", icon: "🫁" },
];

/** Who is going out. A radio group, so it works with the keyboard and screen readers. */
export function ActivityPicker({
  value,
  onChange,
}: {
  value: Activity;
  onChange: (a: Activity) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-ink">Who is going out?</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {ACTIVITIES.map((a) => {
          const checked = a.id === value;
          return (
            <label
              key={a.id}
              className={`flex min-h-14 cursor-pointer items-center gap-2 rounded-xl border-2 px-3 py-2 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand ${
                checked ? "border-brand bg-sky-50" : "border-line bg-surface hover:border-slate-400"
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
                <span className="block font-semibold">{a.label}</span>
                <span className="block text-xs text-muted">{a.hint}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
