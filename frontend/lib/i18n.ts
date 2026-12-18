/**
 * UI strings in English and Hindi (PRD S2). A plain dictionary: no translation API, no i18n library.
 * Text that comes from the API (verdict text, confidence reason, station names) stays as sent;
 * the Hindi verdict is rebuilt from the structured fields instead.
 */
import type { Activity, Confidence, VerdictLevel } from "./types";

export type Lang = "en" | "hi";

const en = {
  tagline: "Is the air safe to go out, right where you are?",
  demoData: "Demo data: not live readings",
  switchTo: "हिंदी",
  switchToLabel: "Switch to Hindi",

  where: "Where?",
  useMyLocation: "Use my location",
  findingYou: "Finding you…",
  orTryPlace: "Or try a place:",
  yourLocation: "Your location",
  geoDenied: "Location permission was denied. Pick a place below instead.",
  geoUnavailable: "Your location isn't available right now. Pick a place below instead.",
  geoTimeout: "Finding your location took too long. Try again, or pick a place below.",
  geoUnsupported: "This browser can't share your location. Pick a place below.",
  geoFailed: "Couldn't get your location. Pick a place below instead.",

  whoGoingOut: "Who is going out?",
  activity: {
    walk: ["Walk", "Healthy adult"],
    sport: ["Sport", "Run, cricket, gym"],
    children: ["Children", "Kids playing"],
    sensitive: ["Sensitive", "Asthma, elderly, heart"],
  } as Record<Activity, [string, string]>,

  forPlace: "For",
  updating: "Updating…",
  updated: (time: string, day: string) => `Updated ${time} IST, ${day}`,

  verdict: "Verdict",
  level: { go: "Go", caution: "Caution", wait: "Wait", stay_in: "Stay in" } as Record<VerdictLevel, string>,
  estimatedNow: "Estimated AQI now (PM-based)",
  forHour: (clock: string, dominant: string) => `For the ${clock} hour · mostly ${dominant}`,
  bestTimeToday: "Best time today",
  expectedAbout: "expected about",
  weAreGuessing: "We're guessing. ",
  confidence: { high: "High confidence", medium: "Medium confidence", low: "Low confidence" } as Record<
    Confidence,
    string
  >,
  confidenceShort: { high: "High", medium: "Medium", low: "Low" } as Record<Confidence, string>,

  comparedTitle: "Compared with a typical app",
  typicalShows: "A typical app shows",
  saansEstimate: "Saans estimate",
  away: (km: string) => `${km} away`,
  blends: (n: number) => `Blends ${n} ${n === 1 ? "station" : "stations"} by distance and freshness`,
  categoriesApart: (n: number) => (n === 1 ? "One category apart." : `${n} categories apart.`),
  nearestLooks: (worse: boolean, staleAge: string | null) =>
    `The nearest station ${worse ? "looks worse" : "looks better"} than the area as a whole${
      staleAge ? `, and its reading is ${staleAge}` : ""
    }. Open the evidence to see why.`,
  bothAgree: "Both agree on the category.",

  timelineTitle: "Last 24 hours and today",
  perHour: "Estimated AQI per hour",
  now: "Now",
  best: "Best",
  measured: "Measured",
  forecast: "Forecast",
  bestWindow: (w: string) => `Best window (${w})`,
  forecastNote: "The forecast for the rest of today follows the usual winter pattern for this area, so treat it as a guide.",
  noHistory: "No hourly history for this spot yet.",
  timelineSummary: (from: string, to: string, low: number, high: number, w: string) =>
    `Hourly AQI from ${from} to ${to}: lowest ${low}, highest ${high}. Best window today ${w}.`,
  kind: { observed: "measured", forecast: "forecast" },

  showEvidence: "Show evidence",
  stationsUsed: (n: number) => `(${n} ${n === 1 ? "station" : "stations"} used)`,
  evidenceIntro:
    "Our estimate blends these stations. Closer and fresher stations count for more; old or stuck ones count for less.",
  reported: "Reported",
  countedFor: (pct: number) => `Counted for ${pct}%`,
  flag: { stale: "Old data", stuck: "Stuck sensor" } as Record<string, string>,
  unitsNote: "PM2.5 and PM10 in µg/m³, as reported by CPCB.",
  evidence: "Evidence",
  noEvidence: "No station details came with this estimate.",

  compareTitle: "Compare places",
  compareHint: "(e.g. two cricket grounds)",
  pickPlaces: (n: number, max: number) => `Pick 2 or 3 places (${n}/${max} chosen)`,
  pickTwo: "Pick at least two places to compare.",
  comparing: "Comparing…",
  bestPick: "Best pick",
  bestPickLine: (place: string, w: string, aqi: number, cat: string) => [`Best pick: ${place}`, `, ${w} (about ${aqi}, ${cat}).`],
  rowNow: "Now",
  rowBestTime: "Best time",
  rowThen: "Then",
  rowVerdict: "Verdict",
  rowConfidence: "Confidence",
  noStations25: "No stations within 25 km",
  couldntLoad: "Couldn't load",

  mapSoon: "Map coming soon",
  mapLooking: (name: string, coords: string) =>
    `You're looking at ${name} (${coords}). Use your location or a place above for now.`,

  errCoverageTitle: "No air-quality stations near this spot",
  errCoverageBody:
    "There are no CPCB stations within 25 km, so we can't make an honest estimate here. Try a place in a nearby city, or one of the places above.",
  errNetworkTitle: "You seem to be offline",
  errNetworkBody: "We couldn't reach the Saans server. Check your connection and try again.",
  errBadTitle: "That spot didn't work",
  errBadBody: "The location or activity wasn't accepted. Pick a place above and try again.",
  errServerTitle: "Something went wrong on our side",
  errServerBody: "The server couldn't answer just now. Please try again in a moment.",
  tryAgain: "Try again",

  share: "Share today's verdict",
  shareMaking: "Making image…",
  shareSaved: "Image saved. Share it from your downloads.",
  shareFailed: "Couldn't make the image. Please try again.",
  shareHeadline: "When to go out today",
  shareNow: "Now",
  shareBest: "Best time today",
  shareFooter: "Not medical advice · Data: CPCB via data.gov.in",
  shareText: (place: string, verdict: string) => `Saans for ${place}: ${verdict}`,

  aboutData: "About the data",
  aboutBefore:
    "Readings come from the Central Pollution Control Board (CPCB) real-time air-quality feed, published on",
  aboutAfter:
    "under the Government Open Data License – India. Saans estimates air quality for your spot by blending nearby stations by distance and freshness. The headline number is an estimated AQI based on PM2.5 and PM10 only, using India's National AQI scale; the official AQI uses at least three pollutants.",
  notMedical: "Not medical advice.",
  notMedicalBody:
    "Saans gives general guidance based on India's official AQI categories. If you or someone you care for has a health condition, follow your doctor's advice.",

  category: {
    Good: "Good",
    Satisfactory: "Satisfactory",
    Moderate: "Moderate",
    Poor: "Poor",
    "Very Poor": "Very Poor",
    Severe: "Severe",
  } as Record<string, string>,
};

export type Dict = typeof en;

const hi: Dict = {
  tagline: "क्या आपकी जगह पर बाहर जाने लायक हवा है?",
  demoData: "डेमो डेटा: लाइव रीडिंग नहीं",
  switchTo: "English",
  switchToLabel: "Switch to English",

  where: "कहाँ?",
  useMyLocation: "मेरी लोकेशन लें",
  findingYou: "लोकेशन ढूँढ रहे हैं…",
  orTryPlace: "या कोई जगह चुनें:",
  yourLocation: "आपकी लोकेशन",
  geoDenied: "लोकेशन की अनुमति नहीं मिली। नीचे से कोई जगह चुनें।",
  geoUnavailable: "अभी आपकी लोकेशन नहीं मिल रही। नीचे से कोई जगह चुनें।",
  geoTimeout: "लोकेशन ढूँढने में बहुत देर लगी। फिर कोशिश करें या नीचे से जगह चुनें।",
  geoUnsupported: "यह ब्राउज़र लोकेशन नहीं दे सकता। नीचे से जगह चुनें।",
  geoFailed: "लोकेशन नहीं मिली। नीचे से कोई जगह चुनें।",

  whoGoingOut: "कौन बाहर जा रहा है?",
  activity: {
    walk: ["सैर", "स्वस्थ वयस्क"],
    sport: ["खेल", "दौड़, क्रिकेट, जिम"],
    children: ["बच्चे", "बच्चों का खेलना"],
    sensitive: ["संवेदनशील", "अस्थमा, बुज़ुर्ग, दिल"],
  },

  forPlace: "जगह:",
  updating: "अपडेट हो रहा है…",
  updated: (time, day) => `${day}, ${time} IST पर अपडेट`,

  verdict: "सलाह",
  level: { go: "जाइए", caution: "सावधानी", wait: "रुकिए", stay_in: "घर पर रहिए" },
  estimatedNow: "अभी अनुमानित AQI (PM पर आधारित)",
  forHour: (clock, dominant) => `${clock} का घंटा · मुख्य रूप से ${dominant}`,
  bestTimeToday: "आज का सबसे अच्छा समय",
  expectedAbout: "अनुमान लगभग",
  weAreGuessing: "यह अंदाज़ा है। ",
  confidence: { high: "भरोसा: ज़्यादा", medium: "भरोसा: मध्यम", low: "भरोसा: कम" },
  confidenceShort: { high: "ज़्यादा", medium: "मध्यम", low: "कम" },

  comparedTitle: "आम ऐप से तुलना",
  typicalShows: "आम ऐप दिखाता है",
  saansEstimate: "साँस का अनुमान",
  away: (km) => `${km} दूर`,
  blends: (n) => `${n} स्टेशनों को दूरी और ताज़गी के हिसाब से मिलाकर`,
  categoriesApart: (n) => `${n} श्रेणी का फ़र्क।`,
  nearestLooks: (worse, staleAge) =>
    `सबसे पास का स्टेशन पूरे इलाके से ${worse ? "ज़्यादा खराब" : "बेहतर"} दिखता है${
      staleAge ? `, और उसकी रीडिंग ${staleAge} की है` : ""
    }। वजह जानने के लिए सबूत खोलें।`,
  bothAgree: "दोनों की श्रेणी एक ही है।",

  timelineTitle: "पिछले 24 घंटे और आज",
  perHour: "हर घंटे का अनुमानित AQI",
  now: "अभी",
  best: "बेहतर",
  measured: "मापा गया",
  forecast: "पूर्वानुमान",
  bestWindow: (w) => `सबसे अच्छा समय (${w})`,
  forecastNote: "आज के बाकी समय का पूर्वानुमान इस इलाके के सर्दियों के आम पैटर्न पर आधारित है, इसे मोटा अंदाज़ा मानें।",
  noHistory: "इस जगह का अभी घंटेवार इतिहास नहीं है।",
  timelineSummary: (from, to, low, high, w) =>
    `${from} से ${to} तक हर घंटे का AQI: सबसे कम ${low}, सबसे ज़्यादा ${high}। आज का सबसे अच्छा समय ${w}।`,
  kind: { observed: "मापा गया", forecast: "पूर्वानुमान" },

  showEvidence: "सबूत देखें",
  stationsUsed: (n) => `(${n} स्टेशन इस्तेमाल हुए)`,
  evidenceIntro:
    "हमारा अनुमान इन स्टेशनों को मिलाकर बनता है। पास के और ताज़ा स्टेशन ज़्यादा गिने जाते हैं; पुराने या अटके हुए कम।",
  reported: "रिपोर्ट",
  countedFor: (pct) => `${pct}% गिना गया`,
  flag: { stale: "पुराना डेटा", stuck: "अटका सेंसर" },
  unitsNote: "PM2.5 और PM10 µg/m³ में, जैसा CPCB ने बताया।",
  evidence: "सबूत",
  noEvidence: "इस अनुमान के साथ स्टेशनों की जानकारी नहीं आई।",

  compareTitle: "जगहों की तुलना",
  compareHint: "(जैसे दो क्रिकेट मैदान)",
  pickPlaces: (n, max) => `2 या 3 जगहें चुनें (${n}/${max} चुनी गईं)`,
  pickTwo: "तुलना के लिए कम से कम दो जगहें चुनें।",
  comparing: "तुलना हो रही है…",
  bestPick: "सबसे अच्छी",
  bestPickLine: (place, w, aqi, cat) => [`सबसे अच्छी जगह: ${place}`, `, ${w} (लगभग ${aqi}, ${cat})।`],
  rowNow: "अभी",
  rowBestTime: "अच्छा समय",
  rowThen: "तब",
  rowVerdict: "सलाह",
  rowConfidence: "भरोसा",
  noStations25: "25 km में कोई स्टेशन नहीं",
  couldntLoad: "लोड नहीं हुआ",

  mapSoon: "नक्शा जल्द आएगा",
  mapLooking: (name, coords) => `आप ${name} (${coords}) देख रहे हैं। अभी के लिए अपनी लोकेशन या ऊपर से कोई जगह चुनें।`,

  errCoverageTitle: "इस जगह के पास कोई एयर-क्वालिटी स्टेशन नहीं",
  errCoverageBody:
    "25 km के अंदर कोई CPCB स्टेशन नहीं है, इसलिए यहाँ ईमानदार अनुमान नहीं बन सकता। पास के किसी शहर या ऊपर की किसी जगह को आज़माएँ।",
  errNetworkTitle: "लगता है आप ऑफ़लाइन हैं",
  errNetworkBody: "साँस सर्वर तक नहीं पहुँच पाए। कनेक्शन जाँचें और फिर कोशिश करें।",
  errBadTitle: "यह जगह नहीं चली",
  errBadBody: "लोकेशन या गतिविधि स्वीकार नहीं हुई। ऊपर से जगह चुनकर फिर कोशिश करें।",
  errServerTitle: "हमारी तरफ़ कुछ गड़बड़ हुई",
  errServerBody: "सर्वर अभी जवाब नहीं दे पाया। थोड़ी देर में फिर कोशिश करें।",
  tryAgain: "फिर कोशिश करें",

  share: "आज की सलाह शेयर करें",
  shareMaking: "इमेज बन रही है…",
  shareSaved: "इमेज सेव हो गई। डाउनलोड से शेयर करें।",
  shareFailed: "इमेज नहीं बन पाई। फिर कोशिश करें।",
  shareHeadline: "आज बाहर कब जाएँ",
  shareNow: "अभी",
  shareBest: "आज का सबसे अच्छा समय",
  shareFooter: "डॉक्टरी सलाह नहीं · डेटा: CPCB, data.gov.in",
  shareText: (place, verdict) => `${place} के लिए साँस: ${verdict}`,

  aboutData: "डेटा के बारे में",
  aboutBefore: "रीडिंग केंद्रीय प्रदूषण नियंत्रण बोर्ड (CPCB) की रियल-टाइम एयर-क्वालिटी फ़ीड से आती हैं, जो",
  aboutAfter:
    "पर Government Open Data License – India के तहत प्रकाशित है। साँस आस-पास के स्टेशनों को दूरी और ताज़गी के हिसाब से मिलाकर आपकी जगह का अनुमान लगाता है। मुख्य संख्या सिर्फ़ PM2.5 और PM10 पर आधारित अनुमानित AQI है (भारत का राष्ट्रीय AQI पैमाना); आधिकारिक AQI में कम से कम तीन प्रदूषक होते हैं।",
  notMedical: "यह डॉक्टरी सलाह नहीं है।",
  notMedicalBody:
    "साँस भारत की आधिकारिक AQI श्रेणियों के आधार पर आम सलाह देता है। अगर आपको या आपके किसी अपने को कोई बीमारी है, तो डॉक्टर की सलाह मानें।",

  category: {
    Good: "अच्छा",
    Satisfactory: "संतोषजनक",
    Moderate: "मध्यम",
    Poor: "खराब",
    "Very Poor": "बहुत खराब",
    Severe: "गंभीर",
  },
};

export const DICTS: Record<Lang, Dict> = { en, hi };
