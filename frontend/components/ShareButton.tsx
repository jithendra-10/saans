"use client";

import { useState } from "react";
import { usingMock } from "@/lib/api";
import { dayLabel, hindiVerdictText, timeLabel, windowLabel } from "@/lib/format";
import { placeLabel, type Place } from "@/lib/places";
import { drawShareCard } from "@/lib/shareImage";
import type { EstimateResponse } from "@/lib/types";
import { useLang } from "./LangProvider";

type Status = "idle" | "making" | "saved" | "failed";

function token(category: string): string {
  return category.toLowerCase().replace(/\s+/g, "-");
}

/** Shares today's verdict as an image (WhatsApp etc. via the Web Share API), or downloads it. */
export function ShareButton({ data, place }: { data: EstimateResponse; place: Place }) {
  const { t, lang } = useLang();
  const [status, setStatus] = useState<Status>("idle");

  async function share() {
    setStatus("making");
    const cat = (c: string) => t.category[c] ?? c;
    const name = placeLabel(place, t.yourLocation);
    const win = data.best_window;
    const verdictText =
      lang === "hi"
        ? hindiVerdictText(data.verdict.level, data.now.category, data.best_window, cat, data.generated_at)
        : data.verdict.text;
    try {
      const blob = await drawShareCard({
        place: name,
        headline: t.shareHeadline,
        levelLabel: t.level[data.verdict.level],
        verdictText,
        nowLabel: t.shareNow,
        aqi: data.now.aqi,
        category: cat(data.now.category),
        categoryToken: token(data.now.category),
        bestLabel: t.shareBest,
        bestWindow: win ? windowLabel(win.start, win.end, lang, data.generated_at) : t.noWindow,
        bestAqi: win ? win.aqi : null,
        bestCategory: win ? cat(win.category) : "",
        bestToken: win ? token(win.category) : null,
        confidence: t.confidence[data.now.confidence],
        updated: t.updated(timeLabel(data.generated_at), dayLabel(data.generated_at, lang)),
        footer: usingMock ? `${t.demoData} · ${t.shareFooter}` : t.shareFooter,
      });
      const file = new File([blob], "saans-today.png", { type: "image/png" });
      const text = t.shareText(name, verdictText);
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], text });
          setStatus("idle");
          return;
        } catch (e) {
          if (e instanceof DOMException && e.name === "AbortError") {
            setStatus("idle");
            return;
          }
          // Sharing failed for another reason: fall back to a download.
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setStatus("saved");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={share}
        disabled={status === "making"}
        className="flex min-h-11 items-center gap-2 rounded-xl border-2 border-emerald-700 bg-surface px-4 py-2 font-semibold text-emerald-800 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-70"
      >
        <span aria-hidden>↗</span>
        {status === "making" ? t.shareMaking : t.share}
      </button>
      <p aria-live="polite" className="text-sm text-muted">
        {status === "saved" ? t.shareSaved : status === "failed" ? t.shareFailed : ""}
      </p>
    </div>
  );
}
