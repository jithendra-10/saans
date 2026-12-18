import { AQI_CATEGORIES, AQI_STYLE } from "@/lib/aqi";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-8">
      <h1 className="text-3xl font-bold text-brand">Saans</h1>
      <p className="mt-2 text-muted">When is the air safe to go out, right where you are?</p>
      <ul className="mt-6 grid gap-2">
        {AQI_CATEGORIES.map((c) => (
          <li key={c} className={`rounded-lg px-4 py-3 font-semibold ${AQI_STYLE[c].bg} ${AQI_STYLE[c].fg}`}>
            {c}
          </li>
        ))}
      </ul>
      <p className="mt-6 font-sans text-lg" lang="hi">साँस</p>
    </main>
  );
}
