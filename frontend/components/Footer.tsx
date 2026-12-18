/** About the data, credits and the not-medical-advice note. */
export function Footer() {
  return (
    <footer className="mx-auto w-full max-w-3xl px-4 pb-8 text-sm text-muted">
      <div className="grid gap-3 border-t border-line pt-5">
        <section aria-labelledby="about-data">
          <h2 id="about-data" className="font-semibold text-ink">
            About the data
          </h2>
          <p className="mt-1 leading-relaxed">
            Readings come from the Central Pollution Control Board (CPCB) real-time air-quality feed, published on{" "}
            <a
              className="font-medium text-brand underline underline-offset-2"
              href="https://data.gov.in"
              target="_blank"
              rel="noopener noreferrer"
            >
              data.gov.in
            </a>{" "}
            under the Government Open Data License – India. Saans estimates air quality for your spot by blending nearby
            stations by distance and freshness. The headline number is an estimated AQI based on PM2.5 and PM10 only,
            using India&apos;s National AQI scale; the official AQI uses at least three pollutants.
          </p>
        </section>
        <p className="rounded-lg bg-slate-100 p-3 leading-relaxed text-ink">
          <strong>Not medical advice.</strong> Saans gives general guidance based on India&apos;s official AQI
          categories. If you or someone you care for has a health condition, follow your doctor&apos;s advice.
        </p>
      </div>
    </footer>
  );
}
