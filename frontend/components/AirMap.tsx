"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import type { GeoJSONSource, Map as MlMap, Marker } from "maplibre-gl";
import { getStations } from "@/lib/api";
import type { StationsResponse } from "@/lib/types";
import { useLang } from "./LangProvider";

/**
 * Amazon Location Service map (Task 9). The key is a browser key: it can only read map tiles and
 * only from our own pages (see MapKey in backend/template.yaml). Without it the map is left out.
 */
const MAP_KEY = process.env.NEXT_PUBLIC_MAP_KEY ?? "";
const STYLE_URL = `https://maps.geo.ap-southeast-2.amazonaws.com/v2/styles/Monochrome/descriptor?key=${MAP_KEY}&color-scheme=Light`;

/** A ground or spot on the map, with the stations its estimate leans on. */
export interface MapSpot {
  label: string;
  lat: number;
  lon: number;
  /** The recommended ground, or the spot being checked. */
  highlight?: boolean;
  /** Low confidence: its stations are far away or old. Drawn with dashed lines and a distance tag. */
  weak?: boolean;
  stations: { station: string; distance_km: number; age_hours: number }[];
}

let stationsOnce: Promise<StationsResponse> | null = null;
function allStations(): Promise<StationsResponse> {
  stationsOnce ??= getStations().catch((e) => {
    stationsOnce = null;
    throw e;
  });
  return stationsOnce;
}

function aqiColor(category: string): string {
  const token = category.toLowerCase().replace(/\s+/g, "-");
  return getComputedStyle(document.documentElement).getPropertyValue(`--color-aqi-${token}`).trim() || "#9aa5a0";
}

const emptyFc = { type: "FeatureCollection" as const, features: [] };

export function AirMap({
  spots,
  onPick,
  caption,
}: {
  spots: MapSpot[];
  onPick?: (lat: number, lon: number) => void;
  caption?: string;
}) {
  const { t, lang } = useLang();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);
  const markers = useRef<Marker[]>([]);
  const pick = useRef(onPick);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [stations, setStations] = useState<StationsResponse | null>(null);

  useEffect(() => {
    pick.current = onPick;
  }, [onPick]);

  useEffect(() => {
    allStations().then(setStations, () => setStations([]));
  }, []);

  // Create the map once.
  useEffect(() => {
    if (!MAP_KEY || !box.current) return;
    let gone = false;
    import("maplibre-gl").then(({ Map: MapCtor, NavigationControl, AttributionControl, setWorkerUrl }) => {
      if (gone || !box.current) return;
      setWorkerUrl("/maplibre-gl-worker.mjs"); // copied by scripts/copy-map-worker.mjs
      const m = new MapCtor({
        container: box.current,
        style: STYLE_URL,
        center: [77.2, 28.6],
        zoom: 8,
        attributionControl: false,
        cooperativeGestures: true,
        dragRotate: false,
        pitchWithRotate: false,
      });
      m.addControl(new AttributionControl({ compact: true }));
      m.addControl(new NavigationControl({ showCompass: false }), "top-right");
      m.on("error", (e) => {
        if (!m.isStyleLoaded() && String(e.error?.message ?? "").match(/40[13]|Failed to fetch/)) setFailed(true);
      });
      m.on("load", () => {
        m.addSource("links", { type: "geojson", data: emptyFc });
        m.addSource("stations", { type: "geojson", data: emptyFc });
        const line = { "line-color": "#17352b", "line-width": 1.5, "line-opacity": 0.55 };
        m.addLayer({ id: "links", type: "line", source: "links", filter: ["!", ["get", "weak"]], paint: line });
        m.addLayer({
          id: "links-weak",
          type: "line",
          source: "links",
          filter: ["get", "weak"],
          paint: { ...line, "line-color": "#5e4319", "line-opacity": 0.9, "line-dasharray": [2, 2] },
        });
        m.addLayer({
          id: "stations",
          type: "circle",
          source: "stations",
          paint: {
            "circle-radius": ["case", ["get", "used"], 6, 4],
            "circle-color": ["get", "color"],
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": ["case", ["get", "used"], 2, 1],
            "circle-opacity": ["case", ["get", "used"], 1, 0.7],
          },
        });
        m.on("click", (e) => pick.current?.(e.lngLat.lat, e.lngLat.lng));
        setReady(true);
      });
      map.current = m;
    }, () => setFailed(true));
    return () => {
      gone = true;
      markers.current.forEach((mk) => mk.remove());
      markers.current = [];
      map.current?.remove();
      map.current = null;
      setReady(false);
    };
  }, []);

  useEffect(() => {
    if (map.current) map.current.getCanvas().style.cursor = onPick ? "crosshair" : "";
  }, [onPick, ready]);

  // Draw the spots, their stations and the lines between them.
  const spotsKey = JSON.stringify(spots);
  useEffect(() => {
    const m = map.current;
    if (!m || !ready || !stations) return;
    let cancelled = false;
    import("maplibre-gl").then(({ Marker: MarkerCtor, LngLatBounds }) => {
      if (cancelled) return;
      const byName = new Map(stations.map((s) => [s.station, s]));
      const used = new Set(spots.flatMap((s) => s.stations.map((x) => x.station)));
      const links: GeoJSON.Feature[] = [];
      const bounds = new LngLatBounds();
      for (const s of spots) {
        bounds.extend([s.lon, s.lat]);
        for (const x of s.stations) {
          const st = byName.get(x.station);
          if (!st) continue;
          bounds.extend([st.lon, st.lat]);
          links.push({
            type: "Feature",
            properties: { weak: !!s.weak },
            geometry: { type: "LineString", coordinates: [[s.lon, s.lat], [st.lon, st.lat]] },
          });
        }
      }
      (m.getSource("links") as GeoJSONSource).setData({ type: "FeatureCollection", features: links });
      (m.getSource("stations") as GeoJSONSource).setData({
        type: "FeatureCollection",
        features: stations.map((st) => ({
          type: "Feature",
          properties: { color: aqiColor(st.category), used: used.has(st.station) },
          geometry: { type: "Point", coordinates: [st.lon, st.lat] },
        })),
      });

      markers.current.forEach((mk) => mk.remove());
      markers.current = [];
      for (const s of spots) {
        const pin = document.createElement("div");
        pin.className = `pointer-events-none whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold shadow-md ring-2 ring-white ${
          s.highlight ? "bg-clay text-white" : "bg-ink text-surface"
        }`;
        pin.textContent = s.label;
        // The highlighted spot is labelled above its dot, the others to the right, so close grounds don't stack.
        if (s.highlight) pin.style.zIndex = "2";
        const pinAt = s.highlight
          ? { anchor: "bottom" as const, offset: [0, -8] as [number, number] }
          : { anchor: "left" as const, offset: [10, 0] as [number, number] };
        markers.current.push(new MarkerCtor({ element: pin, ...pinAt }).setLngLat([s.lon, s.lat]).addTo(m));
        const dot = document.createElement("div");
        dot.className = `pointer-events-none h-3 w-3 rounded-full ring-2 ring-white ${s.highlight ? "bg-clay" : "bg-ink"}`;
        markers.current.push(new MarkerCtor({ element: dot }).setLngLat([s.lon, s.lat]).addTo(m));
        // The brief's hard case: say how far and how old the nearest reading is, right under the spot.
        const near = s.weak ? s.stations.find((x) => byName.has(x.station)) : undefined;
        if (near) {
          const tag = document.createElement("div");
          tag.className = "pointer-events-none whitespace-nowrap rounded bg-clay-soft px-1.5 py-0.5 text-[11px] font-medium text-clay-ink ring-1 ring-clay/40";
          tag.textContent = t.mapFarTag(Math.round(near.distance_km), Math.round(near.age_hours));
          markers.current.push(
            new MarkerCtor({ element: tag, anchor: "top", offset: [0, 10] }).setLngLat([s.lon, s.lat]).addTo(m),
          );
        }
      }
      if (!bounds.isEmpty()) {
        m.fitBounds(bounds, { padding: 48, maxZoom: 12, animate: false });
      }
    });
    return () => {
      cancelled = true;
    };
    // spotsKey stands in for spots; lang re-labels the tags.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spotsKey, stations, ready, lang]);

  if (!MAP_KEY || failed) {
    return null;
  }

  return (
    <section aria-label={t.mapLabel} className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
      <div ref={box} className="h-72 w-full bg-canvas sm:h-96" />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-aqi-moderate ring-1 ring-white" />
          {t.mapLegendStation}
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="w-5 border-t-2 border-dashed border-clay-ink" />
          {t.mapLegendWeak}
        </span>
        {caption && <span className="basis-full">{caption}</span>}
      </div>
    </section>
  );
}
