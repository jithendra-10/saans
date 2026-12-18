import type { Place } from "@/lib/places";

/**
 * Map placeholder (Task 9).
 * The map library is not decided yet (Leaflet + OpenStreetMap vs Amazon Location Service, PRD §16).
 * When it is, this component will show the stations from GET /stations coloured by AQI and let
 * the user tap a spot, calling onPick. Until then it keeps its place in the layout.
 */
export function MapView({ value }: { value: Place; onPick?: (p: Place) => void }) {
  return (
    <section
      aria-label="Map (coming soon)"
      className="grid min-h-40 place-items-center rounded-2xl border-2 border-dashed border-line bg-surface p-4 text-center"
    >
      <div>
        <p className="font-semibold">Map coming soon</p>
        <p className="mt-1 text-sm text-muted">
          You&apos;re looking at {value.name} ({value.lat.toFixed(3)}, {value.lon.toFixed(3)}). Use your location or a
          place above for now.
        </p>
      </div>
    </section>
  );
}
