/**
 * UI strings in English and Hindi (PRD S2). A plain dictionary: no translation API, no i18n library.
 * Text that comes from the API (verdict text, confidence reason, station names) stays as sent;
 * the Hindi verdict is rebuilt from the structured fields instead.
 */
import type { Activity, Confidence, Fit, VerdictLevel } from "./types";

export type Lang = "en" | "hi";

const en = {
  tagline: "Clean-air slots for winter practice, and how far to trust them.",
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
  forecastNote:
    "The forecast for the rest of today follows the usual winter pattern for this area, so treat it as a guide.",
  forecastNoteOpenMeteo:
    "The hours ahead follow the Open-Meteo air-quality forecast, matched to what nearby stations measured. Treat it as a guide.",
  noWindow: "No clean daylight window in the next 24 hours.",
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
  flag: {
    stale: "Old data",
    stuck: "Stuck sensor",
    far: "Far away",
    patchy: "Reports on and off",
    openaq: "Via OpenAQ",
  } as Record<string, string>,
  unitsNote: "PM2.5 and PM10 are CPCB's AQI sub-indices (24-hour average), not µg/m³.",
  evidence: "Evidence",
  noEvidence: "No station details came with this estimate.",

  mapLabel: "Map of the air-quality stations behind this answer",
  mapLegendStation: "Station, coloured by its AQI",
  mapLegendWeak: "Dashed: the nearest reading is far away or old",
  mapFarTag: (km: number, hours: number) =>
    hours >= 2 ? `nearest station ${km} km · ${hours} h old` : `nearest station ${km} km away`,
  mapTapHint: "Tap the map to check any spot.",
  mapPicked: "Spot on the map",
  mapPickedN: (n: number) => `Map spot ${n}`,
  mapAddHint: "Tap the map to add a ground there.",
  mapLegendOld: "Faded: reading more than 2 hours old",
  stationPopup: (aqi: number, cat: string) => `AQI ${aqi} · ${cat}`,
  stationReported: (clock: string, age: string) => `Reported ${clock} (${age})`,
  viaOpenAq: "Via OpenAQ: the data.gov.in feed is behind for this station",
  netStatus: (fresh: number, total: number, via: number) =>
    `${fresh} of ${total} stations reported in the last 2 hours` + (via ? ` (${via} via OpenAQ)` : ""),
  netUpdated: (clock: string) => `newest reading ${clock}`,
  netLoading: "Checking the station network…",
  netLow: "The CPCB feed is thin right now, so more answers are guesses.",
  replayPick: "Replay a recorded hour",
  replayPickThin: "See a recorded hour with the full feed",
  replayLive: "Live",
  replayBadge: "Recorded",
  replayTitle: (when: string) => `Replay: ${when}`,
  replayBody:
    "Every answer below is what Saans worked out from the readings it had collected by then. Station ages and the network line count from that hour.",
  replayHindsight:
    "The forecast for the hours after it comes from today's copy of the model, so it knows what happened next.",
  replayBack: "Back to live",
  guideTitle: "How to read this",
  guideConfidence: "How sure we are",
  guideHigh: "Several nearby stations reported in the last 2 hours and agree.",
  guideMedium: "Stations disagree, or the closest one is a few km away.",
  guideLow: "A guess: the nearest usable reading is far away or old. Shown hatched.",

  errCoverageTitle: "No air-quality stations near this spot",
  errCoverageBody:
    "No CPCB station within 75 km has reported in the last 24 hours, so we can't make an honest estimate here. Try a place in a nearby city, or one of the places above.",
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

  planTab: "Plan practice",
  spotTab: "Check one spot",
  planTitle: "Which ground, and when?",
  planLead:
    "Pick the grounds your team can use. We compare their air over the next 24 hours, recommend one slot, and show how far to trust each ground.",
  groundsLegend: (n: number, max: number) => `Grounds (${n} of ${max})`,
  addWhereIAm: "Add where I am",
  whereIAm: "Where I am",
  pickTwoGrounds: "Pick at least two grounds to compare.",
  comparingGrounds: "Comparing grounds…",
  practiseAt: "Practise at",
  expected: "expected",
  recHindi: (ground: string, w: string, cat: string, aqi: number) => `${ground}, ${w}: expected ${cat} (${aqi}).`,
  guessNote: "This pick rests on weak data. Read the ground cards before you book it.",
  noRecommendation:
    "None of these grounds has a clean daylight slot in the next 24 hours. Consider practising indoors.",
  stripTitle: "Next 24 hours, daylight",
  stripCaption:
    "One square per hour, coloured by expected AQI. A hatched row is a guess: that ground's nearest stations are far away or their readings are old.",
  stripTableLabel: "Expected AQI per hour at each ground",
  today: "Today",
  tomorrow: "Tomorrow",
  legendPlay: "Recommended slot",
  legendGuess: "Guess (weak data)",
  legendBest: "Best slot at that ground",
  legendTooBad: (who: string) => `Faded: too polluted for ${who}`,
  tooBadFor: (who: string) => `too polluted for ${who}`,
  fitWho: { walk: "a walk", sport: "sport", children: "children", sensitive: "sensitive people" } as Record<
    Activity,
    string
  >,
  fit: {
    walk: {
      go: "Fine for a walk.",
      caution: "Keep the walk short, or wear a mask.",
      stay_in: "Too polluted for a walk: stay in if you can.",
    },
    sport: {
      go: "Fine for full practice.",
      caution: "Keep practice light and short: skip sprints and long drills.",
      stay_in: "Too polluted for hard exercise: practise indoors.",
    },
    children: {
      go: "Fine for children to play outside.",
      caution: "Keep children's play short and gentle.",
      stay_in: "Too polluted for children: keep them indoors.",
    },
    sensitive: {
      go: "Fine for people with asthma, heart or lung conditions.",
      caution: "Only a short, easy outing, with an inhaler or medicine at hand.",
      stay_in: "Too polluted for people with asthma, heart or lung conditions: stay indoors.",
    },
  } as Record<Activity, Record<Fit, string>>,
  stripCaptionMobile:
    "One row per hour, with the expected AQI in each square. A hatched column is a guess: that ground's nearest stations are far away or their readings are old.",
  scaleTitle: "What the colours mean (India's National AQI)",
  scaleMeaning: {
    Good: "Little or no risk",
    Satisfactory: "Minor breathing discomfort for sensitive people",
    Moderate: "Discomfort for people with asthma, lung or heart disease",
    Poor: "Breathing discomfort for most people on long exposure",
    "Very Poor": "Breathing illness on long exposure",
    Severe: "Affects healthy people; serious for those with illness",
  } as Record<string, string>,
  cardsTitle: "Each ground, and the stations behind it",
  rowNowShort: "Now",
  rowBestShort: "Best",
  stationsBehind: (n: number) => `${n} ${n === 1 ? "station" : "stations"} behind this`,
  lastReported: (clock: string, age: string) => `Last reported ${clock} (${age})`,
  reportedOf: (r: number, c: number) => `Reported ${r} of the last ${c} hours`,
  noHistoryYet: "No reporting history yet",
  groundErrorTitle: "No usable station near this ground",
  recommended: "Recommended",
  aboutData: "About the data",
  aboutBefore: "Readings come from the Central Pollution Control Board (CPCB) real-time air-quality feed, published on",
  aboutAfter:
    "under the Government Open Data License – India. Saans estimates air quality for your spot by blending nearby stations by distance and freshness. The headline number is an estimated AQI based on PM2.5 and PM10 only, using India's National AQI scale; the official AQI uses at least three pollutants. The hourly forecast comes from Open-Meteo (CAMS data, CC BY 4.0). When the data.gov.in feed is behind, a station's reading comes from OpenAQ (openaq.org, CC BY 4.0) and is marked “Via OpenAQ”.",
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
  tagline: "सर्दियों के धुएँ में खेलने का साफ़ समय, और उस पर कितना भरोसा करें।",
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
  forecastNoteOpenMeteo:
    "आगे के घंटे Open-Meteo के एयर-क्वालिटी पूर्वानुमान पर आधारित हैं, आस-पास के स्टेशनों की माप से मिलाकर। इसे मोटा अंदाज़ा मानें।",
  noWindow: "अगले 24 घंटे में दिन में कोई साफ़ समय नहीं।",
  noHistory: "इस जगह का अभी घंटेवार इतिहास नहीं है।",
  timelineSummary: (from, to, low, high, w) =>
    `${from} से ${to} तक हर घंटे का AQI: सबसे कम ${low}, सबसे ज़्यादा ${high}। आज का सबसे अच्छा समय ${w}।`,
  kind: { observed: "मापा गया", forecast: "पूर्वानुमान" },

  showEvidence: "सबूत देखें",
  stationsUsed: (n) => `(${n} स्टेशन इस्तेमाल हुए)`,
  evidenceIntro: "हमारा अनुमान इन स्टेशनों को मिलाकर बनता है। पास के और ताज़ा स्टेशन ज़्यादा गिने जाते हैं; पुराने या अटके हुए कम।",
  reported: "रिपोर्ट",
  countedFor: (pct) => `${pct}% गिना गया`,
  flag: { stale: "पुराना डेटा", stuck: "अटका सेंसर", far: "दूर", patchy: "रुक-रुक कर रिपोर्ट", openaq: "OpenAQ से" },
  unitsNote: "PM2.5 और PM10, CPCB के AQI सब-इंडेक्स हैं (24 घंटे का औसत), µg/m³ नहीं।",
  evidence: "सबूत",
  noEvidence: "इस अनुमान के साथ स्टेशनों की जानकारी नहीं आई।",

  mapLabel: "इस जवाब के पीछे के हवा-जाँच स्टेशनों का नक्शा",
  mapLegendStation: "स्टेशन, अपने AQI के रंग में",
  mapLegendWeak: "धारीदार: सबसे पास की रीडिंग दूर या पुरानी है",
  mapFarTag: (km, hours) => (hours >= 2 ? `पास का स्टेशन ${km} किमी · ${hours} घंटे पुराना` : `पास का स्टेशन ${km} किमी दूर`),
  mapTapHint: "किसी भी जगह को देखने के लिए नक्शे पर टैप करें।",
  mapPicked: "नक्शे पर चुनी जगह",
  mapPickedN: (n: number) => `नक्शे की जगह ${n}`,
  mapAddHint: "मैदान जोड़ने के लिए नक्शे पर टैप करें।",
  mapLegendOld: "हल्का: 2 घंटे से पुरानी रीडिंग",
  stationPopup: (aqi: number, cat: string) => `AQI ${aqi} · ${cat}`,
  stationReported: (clock: string, age: string) => `रीडिंग ${clock} (${age})`,
  viaOpenAq: "OpenAQ से: इस स्टेशन के लिए data.gov.in फ़ीड पीछे है",
  netStatus: (fresh: number, total: number, via: number) =>
    `पिछले 2 घंटों में ${total} में से ${fresh} स्टेशनों की रीडिंग आई` + (via ? ` (${via} OpenAQ से)` : ""),
  netUpdated: (clock: string) => `सबसे नई रीडिंग ${clock}`,
  netLoading: "स्टेशनों की जाँच हो रही है…",
  netLow: "अभी CPCB से कम रीडिंग आ रही हैं, इसलिए ज़्यादा जवाब अंदाज़े हैं।",
  replayPick: "रिकॉर्ड किया हुआ घंटा दोबारा देखें",
  replayPickThin: "पूरी फ़ीड वाला रिकॉर्ड किया हुआ घंटा देखें",
  replayLive: "लाइव",
  replayBadge: "रिकॉर्डेड",
  replayTitle: (when: string) => `दोबारा देखें: ${when}`,
  replayBody:
    "नीचे हर जवाब वही है जो Saans ने उस समय तक जमा की गई रीडिंग से निकाला था। स्टेशन की रीडिंग कितनी पुरानी है, यह उसी घंटे से गिना गया है।",
  replayHindsight: "उसके बाद के घंटों का अनुमान मॉडल की आज की कॉपी से है, इसलिए उसे पता है कि आगे क्या हुआ।",
  replayBack: "लाइव पर वापस",
  guideTitle: "इसे कैसे पढ़ें",
  guideConfidence: "हमें कितना भरोसा है",
  guideHigh: "पास के कई स्टेशनों ने पिछले 2 घंटे में रीडिंग दी और वे मेल खाती हैं।",
  guideMedium: "स्टेशन मेल नहीं खाते, या सबसे पास वाला कुछ किमी दूर है।",
  guideLow: "अंदाज़ा: सबसे पास की रीडिंग दूर या पुरानी है। धारीदार दिखाया गया।",

  errCoverageTitle: "इस जगह के पास कोई एयर-क्वालिटी स्टेशन नहीं",
  errCoverageBody:
    "75 km के अंदर किसी CPCB स्टेशन ने पिछले 24 घंटे में रिपोर्ट नहीं किया, इसलिए यहाँ ईमानदार अनुमान नहीं बन सकता। पास के किसी शहर या ऊपर की किसी जगह को आज़माएँ।",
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

  planTab: "अभ्यास की योजना",
  spotTab: "एक जगह देखें",
  planTitle: "कौन-सा मैदान, और कब?",
  planLead:
    "जिन मैदानों पर आपकी टीम खेल सकती है, उन्हें चुनें। हम अगले 24 घंटे की हवा की तुलना करके एक समय सुझाते हैं, और बताते हैं कि हर मैदान के अनुमान पर कितना भरोसा करें।",
  groundsLegend: (n, max) => `मैदान (${max} में से ${n})`,
  addWhereIAm: "मेरी जगह जोड़ें",
  whereIAm: "मेरी जगह",
  pickTwoGrounds: "तुलना के लिए कम से कम दो मैदान चुनें।",
  comparingGrounds: "मैदानों की तुलना हो रही है…",
  practiseAt: "यहाँ अभ्यास करें",
  expected: "अनुमान",
  recHindi: (ground, w, cat, aqi) => `${ground}, ${w}: अनुमान ${cat} (${aqi})।`,
  guessNote: "यह सुझाव कमज़ोर डेटा पर टिका है। मैदान बुक करने से पहले नीचे के कार्ड पढ़ें।",
  noRecommendation: "अगले 24 घंटे में इनमें से किसी मैदान पर दिन में साफ़ समय नहीं है। अंदर अभ्यास करने पर विचार करें।",
  stripTitle: "अगले 24 घंटे, दिन के समय",
  stripCaption:
    "हर घंटे का एक खाना, अनुमानित AQI के रंग में। धारीदार पंक्ति अंदाज़ा है: उस मैदान के पास के स्टेशन दूर हैं या उनकी रीडिंग पुरानी है।",
  stripTableLabel: "हर मैदान पर हर घंटे का अनुमानित AQI",
  today: "आज",
  tomorrow: "कल",
  legendPlay: "सुझाया गया समय",
  legendGuess: "अंदाज़ा (कमज़ोर डेटा)",
  legendBest: "उस मैदान का सबसे अच्छा समय",
  legendTooBad: (who: string) => `फीका: ${who} के लिए बहुत प्रदूषित`,
  tooBadFor: (who: string) => `${who} के लिए बहुत प्रदूषित`,
  fitWho: { walk: "सैर", sport: "खेल", children: "बच्चों", sensitive: "संवेदनशील लोगों" },
  fit: {
    walk: {
      go: "सैर के लिए ठीक है।",
      caution: "सैर छोटी रखें, या मास्क पहनें।",
      stay_in: "सैर के लिए बहुत प्रदूषित: हो सके तो घर में रहें।",
    },
    sport: {
      go: "पूरी प्रैक्टिस के लिए ठीक है।",
      caution: "प्रैक्टिस हल्की और छोटी रखें: तेज़ दौड़ और लंबे ड्रिल न करें।",
      stay_in: "कड़ी कसरत के लिए बहुत प्रदूषित: अंदर प्रैक्टिस करें।",
    },
    children: {
      go: "बच्चों के बाहर खेलने के लिए ठीक है।",
      caution: "बच्चों का खेल छोटा और हल्का रखें।",
      stay_in: "बच्चों के लिए बहुत प्रदूषित: उन्हें अंदर रखें।",
    },
    sensitive: {
      go: "अस्थमा, दिल या फेफड़ों की बीमारी वालों के लिए ठीक है।",
      caution: "सिर्फ़ छोटी, आसान सैर, इनहेलर या दवा साथ रखें।",
      stay_in: "अस्थमा, दिल या फेफड़ों की बीमारी वालों के लिए बहुत प्रदूषित: अंदर रहें।",
    },
  },
  stripCaptionMobile:
    "हर घंटे की एक पंक्ति, हर खाने में अनुमानित AQI। धारीदार कॉलम अंदाज़ा है: उस मैदान के पास के स्टेशन दूर हैं या उनकी रीडिंग पुरानी है।",
  scaleTitle: "रंगों का मतलब (भारत का राष्ट्रीय AQI)",
  scaleMeaning: {
    Good: "बहुत कम या कोई खतरा नहीं",
    Satisfactory: "संवेदनशील लोगों को साँस में हल्की तकलीफ़",
    Moderate: "दमा, फेफड़े या दिल के रोगियों को तकलीफ़",
    Poor: "ज़्यादा देर रहने पर ज़्यादातर लोगों को साँस में तकलीफ़",
    "Very Poor": "ज़्यादा देर रहने पर साँस की बीमारी",
    Severe: "स्वस्थ लोगों पर भी असर; बीमारों के लिए गंभीर",
  },
  cardsTitle: "हर मैदान, और उसके पीछे के स्टेशन",
  rowNowShort: "अभी",
  rowBestShort: "सबसे अच्छा",
  stationsBehind: (n) => `इसके पीछे ${n} स्टेशन`,
  lastReported: (clock, age) => `आख़िरी रिपोर्ट ${clock} (${age})`,
  reportedOf: (r, c) => `पिछले ${c} घंटों में ${r} बार रिपोर्ट किया`,
  noHistoryYet: "अभी रिपोर्ट का इतिहास नहीं है",
  groundErrorTitle: "इस मैदान के पास कोई काम का स्टेशन नहीं",
  recommended: "सुझाया गया",
  aboutData: "डेटा के बारे में",
  aboutBefore: "रीडिंग केंद्रीय प्रदूषण नियंत्रण बोर्ड (CPCB) की रियल-टाइम एयर-क्वालिटी फ़ीड से आती हैं, जो",
  aboutAfter:
    "पर Government Open Data License – India के तहत प्रकाशित है। साँस आस-पास के स्टेशनों को दूरी और ताज़गी के हिसाब से मिलाकर आपकी जगह का अनुमान लगाता है। मुख्य संख्या सिर्फ़ PM2.5 और PM10 पर आधारित अनुमानित AQI है (भारत का राष्ट्रीय AQI पैमाना); आधिकारिक AQI में कम से कम तीन प्रदूषक होते हैं। घंटेवार पूर्वानुमान Open-Meteo से आता है (CAMS डेटा, CC BY 4.0)। जब data.gov.in फ़ीड पीछे हो, तब स्टेशन की रीडिंग OpenAQ (openaq.org, CC BY 4.0) से आती है और उस पर “OpenAQ से” लिखा होता है।",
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
