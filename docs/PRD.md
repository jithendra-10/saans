# Saans: Product Requirements Document

| | |
|---|---|
| **Product** | Saans (साँस, "breath") |
| **One line** | When is the air safe to go out, right where you are, and how sure are we? |
| **Event** | AWS Winter Hacks 2026 (WeMakeDevs × AWS), idea track **Clear Air Window** |
| **The brief** | *Help a campus cricket captain pick a time and ground for practice during a spell of winter smog. Compare nearby air-quality readings and show when each station last reported. Hard part: a useful comparison when one ground has a station next door and another has only a distant reading from hours ago.* Services: EventBridge, Lambda, DynamoDB, Amplify |
| **Team** | Jithendra Gudidha, Dundi Naga Sree Kakarala |
| **Deadline** | Sun 20 Dec 2026. Team target 21:00 IST; the submission form closes at midnight IST |
| **Region** | AWS `ap-southeast-2` (Sydney), the only Region the project account allows |
| **Status** | Collector live since Fri 18 Dec (see [PROGRESS.md](PROGRESS.md)) |
| **Owner of this doc** | Jithendra. This is the source of truth for scope, data contracts and the API |

---

## 1. The problem

Every winter, smog covers North India. In Delhi, PM2.5 routinely goes over 300 µg/m³, more than 5 times India's own 24-hour limit (60). Hundreds of millions of people live with it across the Indo-Gangetic plain.

Every morning, people make small decisions about it:

- Should I go for my morning walk now, or later?
- Can the kids play outside after school today?
- When should we hold cricket practice?
- Is it safe to take my father, who has asthma, to the park?

The tools they have today don't answer those questions well:

1. **They show the "nearest station".** That station may be 8 km away, while a closer one 2 km away in another direction says something quite different.
2. **They hide how old the number is.** CPCB stations often go quiet for hours. Most apps show a stale number as if it were current.
3. **They show a number, not a decision.** "AQI 287" doesn't say *when* today is best, or whether it's fine for a 20-minute walk but not for a child's football match.
4. **They are falsely precise.** There's no sign of how confident the number is, so people either ignore it or panic.

**Who has it:** about 30 million people in Delhi NCR alone. Add to that Lucknow, Kanpur, Patna, Ludhiana, and the rest of the plain. It hits hardest for the elderly, children, people with asthma or COPD, outdoor workers, and anyone who exercises outside.

## 2. What Saans does

You pick a spot, or let the browser find you, and pick an activity. Saans answers:

> **Go out between 2 pm and 4 pm today. Expected AQI around 180 (Moderate).**
> Right now it's about 290 (Poor). Confidence: **medium**. Two stations within 4 km agree, but the closest one last reported 3 hours ago.
> [Show evidence: the 4 stations used, distance, age, reading]

**For the brief's cricket captain** (our lead demo story), Saans compares the grounds and picks one, with the time:

> **Practise at JNU, 2 pm–4 pm tomorrow: expected Satisfactory (82).** (JNU vs DU North Campus vs Ashoka Sonipat, live on 18 Dec.)
>
> And when the cleanest-looking ground is only a guess: **"Practise at IIT Roorkee, 11 am–1 pm tomorrow: expected Satisfactory (66). This is a guess: the nearest up-to-date station is 44 km away. For a sure answer, IIT Delhi (2 pm–4 pm tomorrow) is well measured and expected Moderate (110)."**
> [Each ground: confidence, best window, and every station behind it, with when it last reported and how many of the last hours it reported]

### What makes it different (originality)

Air-quality apps exist, and an earlier tour winner (The Vayu Project) also worked on air quality. Saans stands out in four ways:

| Most AQI apps | Saans |
|---|---|
| Nearest station's number | **An estimate for your exact spot**, blending all nearby stations by distance and freshness |
| No sign of uncertainty | **Confidence (high / medium / low) with the evidence**: which stations, how far, how old, and whether they agree |
| A number | **A decision**: "go now / wait until 2 pm / stay in", for a specific activity and person |
| Stale data shown as current | **Freshness is visible.** Stale stations count for less, and when everything is stale we say "we're guessing" |
| Current hour only | **Our own history**: the collector has stored every station-hour since 18 Dec, which gives each place a daily pattern and a best window |

**Demo moment:** we put Saans side by side with the "nearest station" number for the same spot. That number says 410 (Severe) because its sensor is stuck. Saans says about 260, with medium confidence, and shows why.

## 3. Goals and non-goals

### Goals
1. A trustworthy estimate for any spot in India covered by CPCB stations, with honest confidence.
2. A clear, activity-specific answer to "when today?".
3. A live public link that judges can open, hosted on Amplify.
4. A 3-minute video that shows the product working **and** AWS doing the work.

### Non-goals (we will not build these)
- Our own sensors or hardware
- Training ML models (SageMaker) or any LLM features (Bedrock isn't available on our account)
- User accounts or login (no Cognito)
- Mobile apps (the web app must work well on a phone browser)
- Medical advice: Saans gives general guidance based on India's official AQI categories and says so
- Pollutants beyond PM2.5 and PM10 in the headline number (others appear only as extra evidence)

## 4. Users and scenarios

| Persona | Scenario | What they need from Saans |
|---|---|---|
| **Morning walker** (55, Delhi) | "Is 6:30 am OK, or should I go in the afternoon?" | A clear time window and a simple verdict |
| **Parent / PE teacher** | "Can the kids play outside after school?" | A stricter threshold for children, and an answer for 3–5 pm |
| **Campus cricket captain** (the official brief, **our lead story**) | "Which ground, and what time, for practice this week?" | Compare 2–5 grounds, one recommended ground and time, and when each station last reported |
| **Carer of someone with asthma** | "Is it safe to take Papa to the park?" | The strictest threshold, a big "stay in" when needed, and confidence shown clearly |

## 5. User stories

1. As a user, I can **pick a location** by tapping a map, using my current location, or choosing a saved example (demo places), so I get an answer for *my* spot.
2. As a user, I can **pick an activity**: a walk, a run or sport, children playing, or someone sensitive (asthma, elderly). The advice then matches the risk.
3. As a user, I see a **verdict**: *Go*, *Go, but keep it short / wear a mask*, or *Stay in*, with the estimated AQI and category now.
4. As a user, I see **the best window today**: the hours with the cleanest expected air, plus confidence.
5. As a user, I can **open the evidence**: the stations used, their distance, how old their data is, their reading, and how much each counted.
6. As a user, I see **a timeline for my spot**: the last 24 hours (estimated from real readings) and the rest of today (forecast), each hour coloured by AQI category.
7. As a **campus cricket captain**, I can **compare grounds** and get one recommended ground and time, see when each station last reported, and see why a ground that looks cleaner may not be trusted.
8. As a user, I'm **warned clearly** when data is thin or stale ("low confidence: the nearest fresh station is 14 km away").
9. *(Should)* As a user, I can switch the interface to **Hindi**.
10. *(Should)* As a user, I can **share** today's verdict as an image or link on WhatsApp.
11. *(Could)* As a user, I can **subscribe by email** to "tell me when the window opens".

## 6. Scope (MoSCoW)

### Must have (MVP, needed for the demo)
| # | Feature | Notes |
|---|---|---|
| M1 | Hourly collector, all of India | ✅ Done. 4,011 records and 573 stations per run |
| M2 | Latest snapshot `latest.json` written by the collector | For quick estimates without scanning DynamoDB |
| M3 | Estimate engine: PM2.5 and PM10 at a point → estimated AQI, category, confidence, evidence | Pure Python, unit-tested (§8) |
| M4 | Timeline: the last 24 h at a point, from stored history | Uses the same engine per hour |
| M5 | Best window today, plus a verdict per activity | Uses the daily pattern from history (§8.5) |
| M6 | HTTP API: `/estimate`, `/stations` | API Gateway HTTP API → Lambda |
| M7 | Web app: map, location, activity, verdict card, evidence, timeline | Next.js on Amplify Hosting |
| M8 | "Nearest station" comparison in the UI | Powers the demo moment |
| M9 | Demo places preloaded (Delhi ×3, Noida, Gurugram, Lucknow) | Reliable demo |
| M10 ✅ API | **Compare grounds** `/compare`: best ground and time, station last-reported times and reporting history from DynamoDB (§9) | The brief's main question; promoted from S1 on 18 Dec |

### Should have (if time allows, in this order)
| # | Feature |
|---|---|
| S1 | ~~Compare places~~ → now Must M10 |
| S2 | Hindi UI toggle |
| S3 ✅ | A better forecast using the Open-Meteo air-quality forecast (free, no key; approved 18 Dec), calibrated to the stations (§8.5) |
| S4 | Share card (image) |
| S5 | Place search by name (needs a geocoder; **needs approval**) |

### Could have
| # | Feature |
|---|---|
| C1 | Email alert when the window opens (SNS email subscription plus an hourly check) |
| C2 | Station health page: which stations are stuck or offline right now |

## 7. Data

### 7.1 Source
- **CPCB "Real time Air Quality Index from various locations"**, on data.gov.in. Resource ID `3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69`. Licence: Government Open Data License – India (credited in the README).
- Each record covers one station, one pollutant and one hour. Fields: `country, state, city, station, last_update ("dd-mm-yyyy HH:MM:SS", IST), latitude, longitude, pollutant_id (PM2.5, PM10, NO2, SO2, CO, OZONE, NH3), min_value, max_value, avg_value`. Values arrive as strings, and missing readings as `"NA"`.
- **What the values mean (checked on 18 Dec against stored hours):** each value is the pollutant's **AQI sub-index** (0–500 scale), **not** a concentration in µg/m³. `avg_value` is the **24-hour rolling average** of that sub-index, and `min_value` / `max_value` are its lowest and highest hourly values over the last 24 hours. Evidence: hour to hour, `max` stays fixed while `min` keeps falling, and every pollutant, CO included, sits on the 0–500 scale.
- The feed only holds the **current** hour. History exists only because we store it.
- Each team member gets a personal API key (free, 1,000 records per page). The key is kept in `.env` and the Lambda's environment, never in git.

### 7.2 What we store
| Store | Key | Content |
|---|---|---|
| S3 `saans-raw-<acct>` | `raw/YYYY/MM/DD/HHMM.json.gz` (run time, UTC) | The unmodified records from each run, for replay and audit |
| S3 | `latest.json` ✅ | `{generated_at, stations: [...]}`: the newest reading per station (all of India, about 570 stations, around 250 KB). The API reads only this file |
| DynamoDB `ReadingsTable` | `pk = STATION#<name>`, `sk = <observed_at ISO +05:30>` | station, city, state, lat, lon, observed_at, `pollutants {id: {min, avg, max}}` |

### 7.3 Data quality issues we must handle
- Stations that stop reporting: their `last_update` falls behind.
- **Stuck sensors**: a station whose 24 h `min` equals its `max` hasn't changed all day. It counts ×0.1.
- `NA` values, and stations that report only some pollutants.
- Duplicate or extra spaces in station names. We trim them and key on the name.
- ~~Open question: is `avg_value` hourly or a 24 h average?~~ **Settled:** it's a 24 h rolling average of the AQI sub-index (§7.1). We don't get true hourly values, so the hour-by-hour shape is modelled (§8.5).

## 8. How the estimate works

### 8.1 AQI scale
We use India's **National AQI (NAQI)** categories. CPCB already sends PM2.5 and PM10 as **sub-indices** on this scale (§7.1), so we don't convert from concentrations ourselves; the concentration columns are for reference only:

| Category | AQI | PM2.5 | PM10 | Colour |
|---|---|---|---|---|
| Good | 0–50 | 0–30 | 0–50 | dark green |
| Satisfactory | 51–100 | 31–60 | 51–100 | light green |
| Moderate | 101–200 | 61–90 | 101–250 | yellow |
| Poor | 201–300 | 91–120 | 251–350 | orange |
| Very Poor | 301–400 | 121–250 | 351–430 | red |
| Severe | 401–500 | 250+ | 430+ | maroon |

Our headline number is **"estimated AQI (PM-based)"**: the higher of the PM2.5 and PM10 sub-indices, as CPCB itself does. The official AQI needs at least 3 pollutants, so the label says so. In the API, `pm25` / `pm10` are these sub-indices (24 h averages), **not µg/m³**.

### 8.2 Estimate at a point (inverse-distance weighting)
For a point P and an hour H:
1. Take stations within **25 km** of P that have a PM2.5 or PM10 value up to 6 hours old. **If there are none**, don't refuse: take stations within **75 km** and up to **24 hours** old, give old ones a small freshness weight (0.1), and answer with **low** confidence and a reason ("the closest reading is 44 km away and 9 hours old"). That is the brief's hard case.
2. Weight each station: `w = 1 / max(d, 1 km)² × freshness`, where freshness is 1.0 up to 2 h old (CPCB publishes about 30 min after the hour), 0.6 up to 4 h and 0.3 up to 6 h. A stuck station (§7.3) gets ×0.1.
3. Estimate = Σ wᵢ·valueᵢ / Σ wᵢ, using each station's modelled value for that hour (§8.5). The headline AQI is the higher of the PM2.5 and PM10 results.
4. Return the stations used, with distance, age, value and weight share. This is the **evidence**.

### 8.3 Confidence
| Level | Rule (all conditions in the row) |
|---|---|
| **High** | ≥ 2 fresh (≤ 2 h), non-stuck stations within 5 km, **and** at least 75 % of them are within one AQI category of the middle one |
| **Medium** | ≥ 1 fresh station within 10 km, **or** high-level coverage but the stations disagree |
| **Low** | Everything else: the nearest fresh station is over 10 km away, or all data is over 2 h old. The reason starts with "we're guessing" |

The UI always gives the reason in plain words ("2 stations within 4 km agree; the closest reported 3 hours ago").

### 8.4 "Nearest station" comparison
This is the single nearest station's latest 24 h average AQI, without weighting, freshness or stuck checks: what a typical app shows. It sits next to our estimate, and we highlight cases where the two differ by a category or more.

### 8.5 Best window today
1. **Hourly shape from a forecast (S3 ✅):** CPCB gives each station's 24 h average, min and max (§7.1), but not hourly values. The API asks **Open-Meteo**'s air-quality forecast (CAMS model, free, no key, CC BY 4.0) for hourly PM2.5/PM10 at the point, from yesterday to tomorrow, converts it to sub-indices with the NAQI breakpoints, and **maps the forecast's last 24 h range onto the range the stations measured** (their blended hourly min..max). The forecast gives the shape (when it gets cleaner or worse); the stations give the level. The same mapping carries into the hours ahead. Forecasts are cached for 30 minutes per ~10 km cell.
   - **Fallback:** if Open-Meteo is unreachable or doesn't cover the hours, each station's min-to-max spread is laid on a typical **North India winter daily pattern** (cleanest around 14:00–16:00, worst around 21:00–23:00), centred on its 24 h average.
   - `forecast_source` in the response says which was used: `open-meteo` or `winter-pattern`.
2. **Timeline** = the blended modelled value per hour for the last 24 h (`kind: observed`, since it's built from the measured 24 h range) and the hours ahead (`kind: forecast`: confidence at most *medium*, and *low* beyond 12 hours with Open-Meteo or 6 hours with the fallback pattern).
3. **Best window** = the cleanest 2-hour block in daylight (starting at 06:00 or later, ending by 21:00) within the next 24 hours, so in the evening it is tomorrow's window. `best_window` can be `null` if there is none.
4. **Verdict per activity** (the AQI each activity can tolerate):

| Activity | Go | Short or masked | Stay in |
|---|---|---|---|
| Walk (healthy adult) | ≤ 200 | 201–300 | > 300 |
| Run / sport | ≤ 100 | 101–200 | > 200 |
| Children playing | ≤ 100 | 101–200 | > 200 |
| Sensitive (asthma, elderly, heart) | ≤ 100 | 101–150 | > 150 |

These follow the CPCB health advice for each NAQI category, and the UI notes that this is general guidance, not medical advice.

## 9. API contract

Base URL comes from the SAM output `ApiUrl`. It's set in the frontend as `NEXT_PUBLIC_API_URL` and is never committed.

### `GET /estimate?lat=28.61&lon=77.21&activity=walk`
`activity` is one of `walk | sport | children | sensitive`. Defaults to `walk`.

```json
{
  "location": {"lat": 28.61, "lon": 77.21},
  "generated_at": "2026-12-18T16:40:00+05:30",
  "forecast_source": "open-meteo",
  "now": {
    "hour": "2026-12-18T16:00:00+05:30",
    "pm25": 212.4, "pm10": 301.0,
    "aqi": 352, "category": "Very Poor", "dominant": "PM2.5",
    "confidence": "medium",
    "confidence_reason": "2 stations within 4 km agree; the closest reported 3 hours ago",
    "evidence": [
      {"station": "ITO, Delhi - CPCB", "distance_km": 1.8, "age_hours": 3,
       "pm25": 240.0, "pm10": 330.0, "weight": 0.41, "flags": ["stale"]}
    ]
  },
  "nearest_station": {"station": "ITO, Delhi - CPCB", "distance_km": 1.8, "aqi": 410,
                      "category": "Severe", "age_hours": 3},
  "timeline": [
    {"hour": "2026-12-17T17:00:00+05:30", "aqi": 298, "category": "Poor",
     "kind": "observed", "confidence": "high"},
    {"hour": "2026-12-18T18:00:00+05:30", "aqi": 330, "category": "Very Poor",
     "kind": "forecast", "confidence": "low"}
  ],
  "best_window": {"start": "2026-12-18T14:00:00+05:30", "end": "2026-12-18T16:00:00+05:30",
                  "aqi": 180, "category": "Moderate", "confidence": "medium"},
  "verdict": {"activity": "walk", "level": "wait",
              "text": "Go out between 2 pm and 4 pm. Right now it's Very Poor."}
}
```
`verdict.level` is one of `go | caution | wait | stay_in`:
- `go`: now ≤ the activity's "go" limit (§8.5).
- `caution`: now ≤ the "short or masked" limit; the text adds a better window if one is clean enough to "go".
- For `go` and `caution`, if the air is expected to pass that level's limit within the next 6 hours, the text warns: "Go before 8 pm: after that it turns Poor." (or "…it gets worse." when the category stays the same). The warning replaces the "better window" hint.
- `wait`: now is above the "short or masked" limit, but the best window isn't.
- `stay_in`: even the best window is above the "short or masked" limit.

`pm25` / `pm10` (in `now` and in `evidence`) are AQI sub-indices, not µg/m³, and can be `null` if no nearby station reported that pollutant. `best_window` can be `null`. `forecast_source` is `open-meteo` or `winter-pattern` (§8.5).

**Errors** always have the body `{"error": "<message>"}`:
- `400`: lat or lon missing or not numbers, out of range, or an unknown activity.
- `404`: `"no station has reported within 75 km in the last 24 hours"` when the point is out of coverage. A point with only distant or old readings gets a low-confidence answer instead (§8.2).

Each `evidence` item also has `observed_at` (when the station last reported), and `flags` can include `far` (more than 25 km away).

The response has `cache-control: public, max-age=60`.

### `GET /compare?grounds=28.688,77.21,DU North Campus|28.545,77.193,IIT Delhi&activity=sport`
**The brief's question: which ground, and when?** `grounds` is 2 to 5 entries separated by `|`, each `lat,lon,Name` (the name is optional, up to 60 characters; URL-encode the whole value). `activity` defaults to `sport`.

```json
{
  "activity": "sport",
  "generated_at": "2026-12-18T19:57:00+05:30",
  "recommendation": {
    "ground": "IIT Roorkee", "start": "2026-12-19T11:00:00+05:30", "end": "2026-12-19T13:00:00+05:30",
    "aqi": 66, "category": "Satisfactory", "confidence": "low",
    "text": "Practise at IIT Roorkee, 11 am–1 pm tomorrow: expected Satisfactory (66). This is a guess: the nearest up-to-date station is 44 km away. For a sure answer, IIT Delhi (2 pm–4 pm tomorrow) is well measured and expected Moderate (110)."
  },
  "grounds": [
    {
      "name": "IIT Delhi", "lat": 28.545, "lon": 77.193, "error": null,
      "now": {"aqi": 209, "category": "Poor", "confidence": "high",
              "confidence_reason": "5 stations within 2 km reported in the last 2 hours and agree"},
      "best_window": {"start": "…", "end": "…", "aqi": 110, "category": "Moderate", "confidence": "medium"},
      "hours": [{"hour": "2026-12-18T21:00:00+05:30", "aqi": 262, "category": "Poor", "confidence": "medium"}],
      "verdict": {"activity": "sport", "level": "stay_in", "text": "…"},
      "forecast_source": "open-meteo",
      "nearest_station": {"station": "IIT Delhi, Delhi - IITM", "distance_km": 0.3, "aqi": 233, "category": "Poor", "age_hours": 1},
      "stations": [
        {"station": "IIT Delhi, Delhi - IITM", "distance_km": 0.3, "age_hours": 1,
         "last_reported": "2026-12-18T19:00:00+05:30", "reported_hours": 4, "checked_hours": 5,
         "weight": 0.52, "flags": []}
      ]
    },
    {"name": "Somewhere remote", "lat": 19.07, "lon": 72.88,
     "error": "no station has reported within 75 km in the last 24 hours"}
  ]
}
```
- **How the pick works:** each ground's best window (§8.5) is multiplied by a penalty for weaker evidence (high ×1.0, medium ×1.15, low ×1.35), and the lowest wins. So a ground that only *looks* cleaner because its one reading is far away or hours old doesn't win by default. The text names that ground and why we trust it less. If the winner itself is low confidence, the text says "This is a guess: …" and names the best well-measured ground instead. If even the winner is above the activity's "short or masked" limit, it suggests practising indoors.
- **`stations`** are the stations behind each ground's estimate (up to 8), with **when each last reported** and **how reliably it has been reporting**: `reported_hours` of the `checked_hours` our collector ran in the last 24 h, read from **DynamoDB**. `reported_hours` is `null` if we have no history for it. `flags` can include `stale` (> 2 h old), `stuck`, `far` (> 25 km) and `patchy` (reported fewer than half the checked hours).
- **`hours`** are the next 24 hours for that ground (expected AQI per hour, with confidence), for a ground × hour view.
- A ground with no usable station has `error` set and the other fields left out; it never fails the whole request. `recommendation` is `null` if no ground has a window.
- Errors: `400` for a bad `grounds` value (fewer than 2, more than 5, or not numbers) or an unknown activity.

### `GET /stations`
The latest reading per station for the map: `[{station, city, state, lat, lon, observed_at, age_hours, aqi, category, pm25, pm10}]`. `aqi`, `pm25` and `pm10` are 24 h average sub-indices. It's read from `latest.json` and cached for 5 minutes (`max-age=300`).

## 10. Architecture (summary)

Full diagrams and flows are in [architecture.md](architecture.md).

| AWS service | Role in Saans |
|---|---|
| **EventBridge Scheduler** | Runs the collector every hour at :45 IST (about 30 min after CPCB publishes) |
| **Lambda** (Python 3.12, arm64) | `collector`: fetch, store, write `latest.json`. `api`: estimate, timeline, best window |
| **S3** | Raw snapshots (audit and replay) and `latest.json` |
| **DynamoDB** (on-demand) | Hourly history per station. `/compare` reads each nearby station's last 24 h to show how reliably it has been reporting |
| **API Gateway HTTP API** | Public JSON API with CORS |
| **Amplify Hosting** | The Next.js web app, deployed automatically from GitHub `main` |
| **CloudWatch Logs** | Run summaries and errors for every Lambda |
| **AWS SAM / CloudFormation** | All infrastructure as code (`backend/template.yaml`) |
| *SNS (Could, C1)* | Email alert when the window opens |

**Other tools:** Next.js (App Router, TypeScript, Tailwind) for the frontend. For the map we propose Leaflet with OpenStreetMap tiles (free, credited; **needs approval**). The alternative is Amazon Location Service, a new AWS service that also needs approval.

## 11. Non-functional requirements
- **Speed:** `/estimate` returns in under 800 ms warm. `/stations` returns in under 300 ms.
- **Cost:** under $2 for the whole event, inside the $120 credits and the $20 monthly limit. Expected: about 24 collector runs a day, a few thousand API calls, and a few MB of storage.
- **Reliability:** the collector is idempotent, so re-runs overwrite the same station-hour. A failed page keeps partial data. If a run is missed, the UI shows older data with lower confidence.
- **Security:** no secrets in git. The API key is a NoEcho SAM parameter. The S3 bucket blocks public access. Lambda roles are least-privilege (SAM policy templates).
- **Accessibility:** colour is never the only signal (the category text is always shown), good contrast, tap targets of at least 44 px, works on a 360 px wide phone.
- **Honesty:** every number shows its age and confidence, and the UI uses no wording that implies false precision.

## 12. Success criteria (for the demo)
1. Opening the Amplify link and tapping a Delhi spot shows a verdict, best window, evidence and a 24 h timeline within 2 seconds.
2. At least one demo spot where "nearest station" and Saans clearly differ, with the evidence explaining why.
3. Confidence is *high* in central Delhi and *low* in a rural spot, for clear, visible reasons.
4. Every AWS service in §10 is shown in the video (console or logs).
5. No errors in CloudWatch during a full demo run.

## 13. Judging criteria → how we address them
| Criterion (official) | Our answer |
|---|---|
| Idea and impact | A daily decision for hundreds of millions of people. It's honest about uncertainty, which no common app is |
| Built on AWS | A serverless pipeline: Scheduler → Lambda → S3/DynamoDB → API Gateway → Amplify. All in SAM and shown in the video |
| Design and usability | One question, one answer, evidence one tap away. Phone-first, with a Hindi option |
| Execution | Real, live government data since 18 Dec, unit-tested estimate engine, a public link |
| Demo video | Morning-walk story, the "nearest station lies" moment, then a quick AWS console tour |

## 14. Risks
| Risk | Likelihood | Mitigation |
|---|---|---|
| data.gov.in down or rate-limited | Medium | Retries with backoff; partial data kept; the UI shows age; raw snapshots let us replay |
| Too little history by Sunday for a daily pattern | High | Default winter pattern as a fallback; forecast labelled low or medium confidence; (S3) Open-Meteo |
| `avg_value` turns out to be a 24 h average | Medium | Check on Fri night; label the number accordingly; use hour-to-hour differences if needed |
| Free third-party services (OSM tiles, Open-Meteo) not approved | Low | A static station list without a map tile layer; pattern-only forecast |
| Amplify build problems | Low | Already tested create/delete on the account; same setup as Nuskha |
| The whole thing runs late | Medium | Cut scope in the order C → S; the video slot on Sunday afternoon is fixed |

## 15. Timeline
| When | Milestone |
|---|---|
| Fri 18 Dec, evening | ✅ Collector live. PRD and architecture done. `latest.json`, estimate engine and tests, `/estimate` and `/stations` API deployed |
| Sat 19 Dec, by 14:00 | Web app: map, verdict, evidence, timeline. **Deployed on Amplify** |
| Sat 19 Dec, by 22:00 | Best window and activities, demo places, compare (S1), polish. Full dry run of the video |
| Sun 20 Dec, by 15:00 | Hindi (S2) if time allows, bug fixes, README and write-up, make the repo public |
| Sun 20 Dec, by 19:00 | Video recorded and uploaded (unlisted) |
| Sun 20 Dec, by 21:00 | **Submitted** (the form closes at midnight) |

## 16. Open decisions
1. Map tiles: **Leaflet + OpenStreetMap** (free, third-party) or **Amazon Location Service** (a new AWS service)?
2. ~~Forecast: approve Open-Meteo for S3?~~ **Approved and live (18 Dec).**
3. Who records the video and the voice-over, and in which language?
4. When to make the repo public (it must be public at submission).
