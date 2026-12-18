/** A spot the user wants an answer for. */
export interface Place {
  name: string;
  lat: number;
  lon: number;
}

/** Demo places (PRD M9): reliable spots for the demo. */
export const DEMO_PLACES: Place[] = [
  { name: "Connaught Place", lat: 28.6315, lon: 77.2167 },
  { name: "Anand Vihar", lat: 28.6469, lon: 77.3152 },
  { name: "Dwarka", lat: 28.5921, lon: 77.046 },
  { name: "Noida Sec 62", lat: 28.627, lon: 77.3727 },
  { name: "Gurugram Cyber City", lat: 28.495, lon: 77.089 },
  { name: "Lucknow Hazratganj", lat: 26.85, lon: 80.9462 },
];

/** Name stored for a spot from browser geolocation; shown translated via placeLabel. */
export const MY_LOCATION = "Your location";

/** The name to show for a place in the current language. */
export function placeLabel(p: Place, yourLocation: string): string {
  return p.name === MY_LOCATION ? yourLocation : p.name;
}

export function samePlace(a: Place, b: Place): boolean {
  return Math.abs(a.lat - b.lat) < 1e-6 && Math.abs(a.lon - b.lon) < 1e-6;
}
