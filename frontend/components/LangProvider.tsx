"use client";

import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { DICTS, type Dict, type Lang } from "@/lib/i18n";

const STORAGE_KEY = "saans-lang";
const listeners = new Set<() => void>();

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readLang(): Lang {
  return window.localStorage.getItem(STORAGE_KEY) === "hi" ? "hi" : "en";
}

function writeLang(l: Lang): void {
  window.localStorage.setItem(STORAGE_KEY, l);
  listeners.forEach((fn) => fn());
}

const LangContext = createContext<{ lang: Lang; t: Dict; setLang: (l: Lang) => void }>({
  lang: "en",
  t: DICTS.en,
  setLang: () => {},
});

/** Holds the UI language (English or Hindi) and remembers the choice in this browser. */
export function LangProvider({ children }: { children: ReactNode }) {
  // The server always renders English; the browser switches to a saved choice after hydration.
  const lang = useSyncExternalStore(subscribe, readLang, () => "en" as Lang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return <LangContext.Provider value={{ lang, t: DICTS[lang], setLang: writeLang }}>{children}</LangContext.Provider>;
}

export function useLang() {
  return useContext(LangContext);
}
