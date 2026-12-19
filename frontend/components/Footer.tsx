import { useLang } from "./LangProvider";

/** About the data, credits and the not-medical-advice note. */
export function Footer() {
  const { t } = useLang();
  return (
    <footer className="mx-auto w-full max-w-6xl px-4 pb-8 text-sm text-muted sm:px-6">
      <div className="grid gap-3 border-t border-line pt-5">
        <section aria-labelledby="about-data">
          <h2 id="about-data" className="font-semibold text-ink">
            {t.aboutData}
          </h2>
          <p className="mt-1 leading-relaxed">
            {t.aboutBefore}{" "}
            <a
              className="font-medium text-brand underline underline-offset-2"
              href="https://data.gov.in"
              target="_blank"
              rel="noopener noreferrer"
            >
              data.gov.in
            </a>{" "}
            {t.aboutAfter}
          </p>
        </section>
        <p className="rounded-lg bg-slate-100 p-3 leading-relaxed text-ink">
          <strong>{t.notMedical}</strong> {t.notMedicalBody}
        </p>
      </div>
    </footer>
  );
}
