"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { getReplays } from "./api";
import type { Replay } from "./types";

/**
 * Replay: see Saans as it answered at a recorded hour, from the backend's own hourly records.
 * The hour lives in the address (?replay=2026-12-18T17:00), so a replay can be shared and survives a reload.
 * Switching hours is a full page load, so every cached answer belongs to one hour.
 */
const PARAM = "replay";
const ID = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

/** The replayed hour's id, or null when live. Only meaningful in the browser. */
export function replayAt(): string | null {
  if (typeof window === "undefined") return null;
  const id = new URLSearchParams(window.location.search).get(PARAM);
  return id && ID.test(id) ? id : null;
}

/** The address of a recorded hour, or of the live app for null. */
export function replayHref(id: string | null): string {
  return id ? `?${PARAM}=${id}` : typeof window === "undefined" ? "/" : window.location.pathname;
}

const noSubscribe = () => () => {};

/** replayAt() for rendering: null on the server and during hydration, so the first paint matches. */
export function useReplayAt(): string | null {
  return useSyncExternalStore(noSubscribe, replayAt, () => null);
}

let replaysOnce: Promise<Replay[]> | null = null;

/** The recorded hours the backend offers, fetched once per page; [] while loading or if the request fails. */
export function useReplays(): Replay[] {
  const [replays, setReplays] = useState<Replay[]>([]);
  useEffect(() => {
    replaysOnce ??= getReplays().catch(() => {
      replaysOnce = null;
      return [];
    });
    let live = true;
    replaysOnce.then((r) => live && setReplays(r));
    return () => {
      live = false;
    };
  }, []);
  return replays;
}
