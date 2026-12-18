/** The six NAQI categories (PRD §8.1), in order from cleanest to worst. */
export const AQI_CATEGORIES = [
  "Good",
  "Satisfactory",
  "Moderate",
  "Poor",
  "Very Poor",
  "Severe",
] as const;

export type AqiCategoryName = (typeof AQI_CATEGORIES)[number];

/** Tailwind classes for the background and readable text of each category. */
export const AQI_STYLE: Record<AqiCategoryName, { bg: string; fg: string; border: string }> = {
  Good: { bg: "bg-aqi-good", fg: "text-aqi-good-fg", border: "border-aqi-good" },
  Satisfactory: {
    bg: "bg-aqi-satisfactory",
    fg: "text-aqi-satisfactory-fg",
    border: "border-aqi-satisfactory",
  },
  Moderate: { bg: "bg-aqi-moderate", fg: "text-aqi-moderate-fg", border: "border-aqi-moderate" },
  Poor: { bg: "bg-aqi-poor", fg: "text-aqi-poor-fg", border: "border-aqi-poor" },
  "Very Poor": {
    bg: "bg-aqi-very-poor",
    fg: "text-aqi-very-poor-fg",
    border: "border-aqi-very-poor",
  },
  Severe: { bg: "bg-aqi-severe", fg: "text-aqi-severe-fg", border: "border-aqi-severe" },
};

/** Position of a category on the scale (0 = Good … 5 = Severe), or -1 if unknown. */
export function categoryRank(category: string): number {
  return AQI_CATEGORIES.indexOf(category as AqiCategoryName);
}

export function isAqiCategory(value: string): value is AqiCategoryName {
  return categoryRank(value) >= 0;
}

/** Style for any category string; unknown values fall back to a neutral grey. */
export function aqiStyle(category: string): { bg: string; fg: string; border: string } {
  return isAqiCategory(category)
    ? AQI_STYLE[category]
    : { bg: "bg-gray-300", fg: "text-ink", border: "border-gray-300" };
}
