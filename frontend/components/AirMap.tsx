"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import type { GeoJSONSource, Map as MlMap, MapMouseEvent, Marker, Popup } from "maplibre-gl";
import { clockLabel, ageLabel } from "@/lib/format";
import { useStations } from "@/lib/stations";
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

function aqiColor(category: string): string {
  const token = category.toLowerCase().replace(/\s+/g, "-");
  return getComputedStyle(document.documentElement).getPropertyValue(`--color-aqi-${token}`).trim() || "#9aa5a0";
}

const emptyFc = { type: "FeatureCollection" as const, features: [] };

interface StationProps {
  station: string;
  city: string;
  aqi: number;
  category: string;
  observed_at: string;
  age_hours: number;
  source: string;
  pm25: number;
  pm10: number;
}

type Strings = { t: ReturnType<typeof useLang>["t"]; lang: ReturnType<typeof useLang>["lang"] };

/** The popup for a tapped station: name, AQI, when it last reported. Built with textContent only. */
function stationCard(p: StationProps, { t, lang }: Strings): HTMLElement {
  const el = (tag: string, cls: string, text?: string) => {
    const n = document.createElement(tag);
    n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const root = el("div", "font-sans text-ink");
  root.append(el("p", "pr-4 text-sm font-semibold leading-snug", p.station));
  if (p.city) root.append(el("p", "text-xs text-muted", p.city));
  const chip = el(
    "span",
    "mt-2 inline-block rounded-full px-2 py-0.5 text-xs font-semibold",
    t.stationPopup(Math.round(p.aqi), t.category[p.category] ?? p.category),
  );
  chip.style.background = aqiColor(p.category);
  chip.style.color =
    getComputedStyle(document.documentElement)
      .getPropertyValue(`--color-aqi-${p.category.toLowerCase().replace(/\s+/g, "-")}-fg`)
      .trim() || "#17352b";
  root.append(chip);
  root.append(
    el(
      "p",
      `mt-2 text-xs ${p.age_hours > 2 ? "font-semibold text-clay-ink" : "text-muted"}`,
      t.stationReported(clockLabel(p.observed_at, lang), ageLabel(p.age_hours, lang)),
    ),
  );
  if (p.source === "openaq") root.append(el("p", "text-xs text-muted", t.viaOpenAq));
  const pm = [p.pm25 >= 0 ? `PM2.5 ${Math.round(p.pm25)}` : "", p.pm10 >= 0 ? `PM10 ${Math.round(p.pm10)}` : ""]
    .filter(Boolean)
    .join(" · ");
  if (pm) root.append(el("p", "font-mono text-[11px] text-muted", pm));
  return root;
}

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
  const popup = useRef<Popup | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const stations = useStations();
  // The popup is built outside React, so it reads the current strings through a ref.
  const strings = useRef({ t, lang });

  useEffect(() => {
    pick.current = onPick;
  }, [onPick]);

  useEffect(() => {
    strings.current = { t, lang };
  }, [t, lang]);

  // Create the map once.
  useEffect(() => {
    if (!MAP_KEY || !box.current) return;
    let gone = false;
    import("maplibre-gl").then(
      ({ Map: MapCtor, NavigationControl, AttributionControl, Popup: PopupCtor, setWorkerUrl }) => {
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
              // Readings older than 2 hours are faded, so stale stations read as weaker evidence at a glance.
              "circle-opacity": [
                "case",
                ["get", "old"],
                ["case", ["get", "used"], 0.55, 0.3],
                ["case", ["get", "used"], 1, 0.75],
              ],
              "circle-stroke-opacity": ["case", ["get", "old"], 0.5, 1],
            },
          });
          m.on("mouseenter", "stations", () => (m.getCanvas().style.cursor = "pointer"));
          m.on("mouseleave", "stations", () => (m.getCanvas().style.cursor = pick.current ? "crosshair" : ""));
          m.on("click", (e: MapMouseEvent) => {
            // A tap near a station opens its details (8 px of slack for fingers); anywhere else picks a spot.
            const r = 8;
            const hit = m.queryRenderedFeatures(
              [
                [e.point.x - r, e.point.y - r],
                [e.point.x + r, e.point.y + r],
              ],
              { layers: ["stations"] },
            )[0];
            if (hit && hit.geometry.type === "Point") {
              popup.current?.remove();
              popup.current = new PopupCtor({ closeButton: true, maxWidth: "260px", offset: 10 })
                .setLngLat(hit.geometry.coordinates as [number, number])
                .setDOMContent(stationCard(hit.properties as StationProps, strings.current))
                .addTo(m);
              return;
            }
            pick.current?.(e.lngLat.lat, e.lngLat.lng);
          });
          setReady(true);
        });
        map.current = m;
      },
      () => setFailed(true),
    );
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
            geometry: {
              type: "LineString",
              coordinates: [
                [s.lon, s.lat],
                [st.lon, st.lat],
              ],
            },
          });
        }
      }
      (m.getSource("links") as GeoJSONSource).setData({ type: "FeatureCollection", features: links });
      (m.getSource("stations") as GeoJSONSource).setData({
        type: "FeatureCollection",
        features: stations.map((st) => ({
          type: "Feature",
          properties: {
            color: aqiColor(st.category),
            used: used.has(st.station),
            old: st.age_hours > 2,
            station: st.station,
            city: st.city,
            aqi: st.aqi,
            category: st.category,
            observed_at: st.observed_at,
            age_hours: st.age_hours,
            source: st.source ?? "cpcb",
            pm25: st.pm25 ?? -1,
            pm10: st.pm10 ?? -1,
          },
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
          tag.className =
            "pointer-events-none whitespace-nowrap rounded bg-clay-soft px-1.5 py-0.5 text-[11px] font-medium text-clay-ink ring-1 ring-clay/40";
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
          <span aria-hidden className="size-2.5 rounded-full bg-aqi-moderate opacity-35 ring-1 ring-white" />
          {t.mapLegendOld}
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
