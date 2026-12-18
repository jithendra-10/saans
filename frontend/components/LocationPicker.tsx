"use client";

import { useState } from "react";
import { DEMO_PLACES, samePlace, type Place } from "@/lib/places";

type GeoState = { status: "idle" } | { status: "locating" } | { status: "error"; message: string };

function geoErrorMessage(err: GeolocationPositionError): string {
  switch (err.code) {
    case err.PERMISSION_DENIED:
      return "Location permission was denied. Pick a place below instead.";
    case err.POSITION_UNAVAILABLE:
      return "Your location isn't available right now. Pick a place below instead.";
    case err.TIMEOUT:
      return "Finding your location took too long. Try again, or pick a place below.";
    default:
      return "Couldn't get your location. Pick a place below instead.";
  }
}

/** "Use my location" plus demo-place chips. */
export function LocationPicker({ value, onChange }: { value: Place; onChange: (p: Place) => void }) {
  const [geo, setGeo] = useState<GeoState>({ status: "idle" });

  function useMyLocation() {
    if (!("geolocation" in navigator)) {
      setGeo({ status: "error", message: "This browser can't share your location. Pick a place below." });
      return;
    }
    setGeo({ status: "locating" });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeo({ status: "idle" });
        onChange({
          name: "Your location",
          lat: Number(pos.coords.latitude.toFixed(4)),
          lon: Number(pos.coords.longitude.toFixed(4)),
        });
      },
      (err) => setGeo({ status: "error", message: geoErrorMessage(err) }),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 5 * 60 * 1000 },
    );
  }

  return (
    <section aria-labelledby="where-heading" className="min-w-0">
      <h2 id="where-heading" className="mb-2 text-sm font-semibold">
        Where?
      </h2>
      <button
        type="button"
        onClick={useMyLocation}
        disabled={geo.status === "locating"}
        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2 font-semibold text-white hover:bg-sky-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-70 sm:w-auto"
      >
        <span aria-hidden>◎</span>
        {geo.status === "locating" ? "Finding you…" : "Use my location"}
      </button>
      {geo.status === "error" && (
        <p role="alert" className="mt-2 text-sm text-red-800">
          {geo.message}
        </p>
      )}

      <p className="mb-1.5 mt-3 text-xs text-muted">Or try a place:</p>
      <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        {DEMO_PLACES.map((p) => {
          const active = samePlace(p, value);
          return (
            <li key={p.name} className="shrink-0">
              <button
                type="button"
                aria-pressed={active}
                onClick={() => onChange(p)}
                className={`min-h-11 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                  active ? "border-brand bg-brand text-white" : "border-line bg-surface hover:border-slate-400"
                }`}
              >
                {p.name}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
