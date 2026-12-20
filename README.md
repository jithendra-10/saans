<p align="center">
  <img src="frontend/public/logo.svg" alt="Saans logo" width="96">
</p>

<h1 align="center">Saans</h1>

<p align="center"><b>Which ground, and when? Clean-air slots for winter practice, and how far to trust them.</b></p>

Live: **https://saans.amplify.app** · An hour with the full CPCB feed, replayed: **https://saans.amplify.app/?replay=2026-12-18T17:00** · Built for AWS Winter Hacks 2026 (idea: *Clear Air Window*)

Every winter, smog across North India turns a simple question into guesswork: *when can we go outside?* A college captain has to pick a ground and a practice slot, a school has to decide about outdoor PE, a family wants a safe time for an elderly parent's walk. Most air-quality apps show one number from "the nearest station". That station may be 40 km away and five hours old, and the app doesn't say so.

Saans compares the air at the places you can actually use over the next 24 hours and recommends one place and one slot. It is honest about how far to trust each answer: which stations it used, how far away they are, and when each one last reported.

## Screenshots

All screenshots show the recorded 9 pm hour on 18 Dec (`?replay=2026-12-18T21:00`), when all 544 stations had reported. Full-size images, including full-page captures, are in [`docs/screenshots/`](docs/screenshots/).

**Desktop**

| Plan practice: one ground, one slot | Check one spot: verdict, history and evidence |
|---|---|
| <img src="docs/screenshots/desktop-1-plan.png" alt="Plan practice on desktop: JNU recommended for 2 pm to 4 pm tomorrow, with the grounds map" width="440"> | <img src="docs/screenshots/desktop-3-spot.png" alt="Check one spot on desktop: Caution verdict for Connaught Place, AQI 270 Poor" width="440"> |

**Mobile (installable as an app from the browser)**

| Plan practice | Recommendation | Check one spot | Hindi |
|---|---|---|---|
| <img src="docs/screenshots/mobile-1-plan.png" alt="Plan practice on a phone" width="200"> | <img src="docs/screenshots/mobile-2-recommendation.png" alt="Recommended ground and slot on a phone" width="200"> | <img src="docs/screenshots/mobile-3-verdict.png" alt="Verdict for one spot on a phone" width="200"> | <img src="docs/screenshots/mobile-4-hindi.png" alt="The app in Hindi on a phone" width="200"> |

## Try it in two minutes

1. Open the [replay link](https://saans.amplify.app/?replay=2026-12-18T17:00) (Fri 18 Dec, 5 pm, when all ~545 stations were reporting). The **Recorded** banner says it is a replay. The **Live** chip in the header shows today's air.
2. **Plan practice** opens with three grounds. Read the recommendation: one ground, one slot, a confidence level and why. IIT Roorkee is hatched as a guess: its nearest up-to-date station is 44 km away.
3. Switch **Who is going out?** between Sport and Sensitive. The advice line changes, and the hours too polluted for that group fade in the 24-hour grid.
4. Open a ground card: every station behind the answer, how far, when it last reported and how often it reported in the last 24 hours.
5. Tap a station on the map for its reading and age; tap anywhere else to add that spot as a ground.
6. **Check one spot**: a verdict for one place, its best window and the evidence. Press **हिंदी** for Hindi.

## What it does

**Plan practice** (for a captain, coach or PE teacher)
- Pick up to five grounds (or add "where I am") and who is going out: walk, sport, children, or sensitive people (asthma, elderly, heart).
- Get one recommendation, such as *practise at JNU, 2 pm–4 pm, expected Satisfactory (83)*, with a confidence level and a plain reason, and a line on how that slot suits the group: fine, keep it short and easy, or stay indoors (CPCB's health advice for each AQI band). Hours too polluted for the chosen group fade in the grid.
- A 24-hour daylight grid compares every ground hour by hour. A colour key under it explains India's National AQI bands and what each band means for health. On phones the grid turns sideways and shows the AQI number in every square.
- One card per ground lists the stations behind its answer: distance, AQI, **when each station last reported**, and how often it reported in the last 24 hours. Stuck or patchy stations are flagged.
- A map shows each ground and the stations it relies on. A dashed line marks a ground whose nearest reading is far away or old, and readings older than 2 hours are drawn faded. Tap a station to see its AQI, PM2.5/PM10 and when it last reported; tap anywhere else to add that spot as a ground.
- The header shows how many stations reported in the last 2 hours (and how many of those came via OpenAQ), so a thin CPCB feed is visible before you read any answer.

**Check one spot** (anyone)
- Use your location, tap the map, or pick a place.
- Get a verdict for your activity (go now, wait until a time, or avoid), the best window today, an hourly timeline, the nearest station and the evidence.

**Honest by design**
- Confidence is *high* only when several nearby stations reported in the last two hours and agree. It is *medium* when they disagree or are farther away, and *low* (shown as a hatched "guess") when the nearest usable reading is far or old.
- When the CPCB feed has an outage, the app keeps the last good reading for each station (up to 48 hours) and says how old it is, instead of failing.
- When data.gov.in is behind for a station (its reading is over 2 hours old), the collector takes a newer reading for it from [OpenAQ](https://openaq.org), which republishes CPCB's monitors. Those readings say "Via OpenAQ". At the first run (Sat 19 Dec, 1 pm) this took the fresh stations from 8 to about 410.
- **Replay a recorded hour.** Chips in the header (or `?replay=2026-12-18T17:00`) show the whole app as it answered at an hour with the full feed, rebuilt from our own hourly snapshots. A "Recorded" banner says so, and that the forecast for the hours after it comes from today's copy of the model, so it includes hindsight.
- English and Hindi (हिंदी) throughout. Installable as an app on Android and iOS (PWA).

## Architecture

![Saans architecture on AWS](docs/architecture.svg)

*The diagram is animated: orange dots follow the hourly collection (A → B → C), teal dots follow one request from the browser (1 → 6). The OpenAQ fallback joins step B.*

Everything runs in one AWS SAM stack in `ap-southeast-2` (Sydney). It is pay-per-use, with no servers to manage.

| Step | What happens | AWS service | Where |
|---|---|---|---|
| A | A schedule fires every hour at :45 IST | Amazon EventBridge Scheduler | [`template.yaml`](backend/template.yaml) |
| B | The collector fetches the latest CPCB readings for all of India (~570 stations) | AWS Lambda (Python 3.12, arm64) | [`collector.py`](backend/src/collector.py), [`cpcb.py`](backend/src/cpcb.py) |
| B2 | Stations the CPCB feed is behind on are filled from OpenAQ's reference monitors (hourly PM2.5/PM10, converted to sub-indices; our own 24 h of them kept in S3) | AWS Lambda, Amazon S3, public API | [`openaq.py`](backend/src/openaq.py) |
| C | Raw snapshots and `latest.json` go to S3, and one item per station-hour goes to DynamoDB. That builds our own history, because CPCB only publishes the current hour | Amazon S3, Amazon DynamoDB | [`collector.py`](backend/src/collector.py) |
| 1 | The browser loads the Next.js app | AWS Amplify Hosting | [`frontend/`](frontend), [`amplify.yml`](amplify.yml) |
| 2 | Map tiles load through a browser key that can only read tiles and only works from our pages | Amazon Location Service | [`AirMap.tsx`](frontend/components/AirMap.tsx), [`template.yaml`](backend/template.yaml) |
| 3–4 | The app calls `GET /estimate`, `GET /compare` or `GET /stations` (each takes `?at=` to replay a recorded hour listed by `GET /replays`) | Amazon API Gateway (HTTP API), AWS Lambda | [`api.py`](backend/src/api.py), [`lib/api.ts`](frontend/lib/api.ts) |
| 5 | The API function reads `latest.json` and each nearby station's last 24 hours | Amazon S3, Amazon DynamoDB | [`api.py`](backend/src/api.py) |
| 6 | It shapes the next 24 hours with the Open-Meteo air-quality forecast (cached 30 minutes) | public API | [`estimate.py`](backend/src/estimate.py) |
| — | Logs from both functions | Amazon CloudWatch | |

AWS open source: [AWS SAM](https://github.com/aws/aws-sam-cli) builds and deploys the whole stack from one template.

**How an estimate works** (`backend/src/estimate.py`):
1. Find stations near the point and weight them by distance and freshness.
2. Compute the PM-based AQI the way CPCB does: the higher of the PM2.5 and PM10 sub-indices.
3. Scale the Open-Meteo hourly forecast to match what the stations measure now.
4. Pick the best window for the activity, and attach a confidence level with a plain-language reason.

`/compare` runs this for every ground, adds each station's reporting history from DynamoDB, and recommends one ground and slot.

**Replay** (`?at=`): instead of `latest.json`, the API merges the last two raw snapshots saved before that hour (the same way the collector builds `latest.json`), reads reporting history only up to that hour, and asks Open-Meteo for that day. Only the hours listed in `REPLAYS` (`backend/src/api.py`) are accepted.

## What is built, and what is not

| Part | State |
|---|---|
| Hourly collector, history in S3 and DynamoDB | Live since 18 Dec 2026, 16:45 IST |
| API (`/estimate`, `/compare`, `/stations`, `/replays`) | Live. 47 backend tests (`backend/tests`) |
| OpenAQ fallback for stations the CPCB feed is behind on | Live since 19 Dec 2026, 13:00 IST |
| Web app, English and Hindi, installable (PWA) | Live on Amplify Hosting. Checked at phone (360 px) and laptop (1280 px) widths |
| Replay of recorded hours | Live for two hours (Fri 18 Dec, 5 pm and 9 pm) |
| Alerts (SMS, email, push) | **Not built** |
| Accuracy check against later readings | **Not done**: we have about a day of our own history |

## Known limits

- **The AQI is PM-only.** CPCB's official AQI also uses gases (NO2, SO2, CO, O3, NH3). We use the higher of the PM2.5 and PM10 sub-indices, which in a North Indian winter is almost always the deciding one, but it can read lower than the official figure.
- **CPCB's PM values are 24-hour averages** reported each hour, so a sudden change shows up slowly.
- **The hours ahead are a forecast** (Open-Meteo, from CAMS), scaled to what nearby stations measure now. Without it, the app falls back to a typical winter day's shape and lowers its confidence.
- **A replay has hindsight** in the hours after the replayed time: the forecast comes from today's copy of the model. The banner says so.
- **The activity advice is general**, from CPCB's health advice per AQI band, not medical advice.
- **OpenAQ readings are hourly values**, while CPCB's are 24-hour averages. Until about a day of OpenAQ hours is stored for a station, its number is closer to "this hour" than to a 24-hour average, so the app anchors the forecast at the current hour for it.
- **When the CPCB feed goes thin** (it did from 22:00 IST on 18 Dec), answers fall back to older readings and are marked as guesses, and the header shows how many stations reported in the last 2 hours.

## Privacy

No accounts, no tracking and nothing stored about visitors. "Where I am" asks the browser for your location only when you press it; the coordinates go to our API to look up the air and are not saved. Grounds you add stay in the page; the only thing saved on your device is your language choice.

## Repository

```
backend/
  template.yaml      every AWS resource (SAM): S3, DynamoDB, 2 Lambdas, schedule, HTTP API, Location key
  src/collector.py   hourly CPCB fetch → S3 + DynamoDB (keeps stations a partial run missed)
  src/cpcb.py        CPCB API client and parsing
  src/openaq.py      OpenAQ fallback for stations the CPCB feed is behind on
  src/estimate.py    estimate engine: AQI, confidence, evidence, timeline, best window
  src/compare.py     compare grounds and station reporting history
  src/api.py         HTTP routes
  tests/             pytest
frontend/
  app/               Next.js App Router: page, layout, manifest, icons
  components/        PracticePlanner, GroundStrip, AqiScale, GroundCard, AirMap, VerdictCard, Timeline…
  lib/               API client, types, AQI colours, English and Hindi strings
docs/                PRD, architecture, progress log, architecture diagram, screenshots
```

| Document | What |
|---|---|
| [`docs/PRD.md`](docs/PRD.md) | The problem, who it is for, scope, the API contract |
| [`docs/architecture.md`](docs/architecture.md) | The parts, the data flow, the workflows |
| [`docs/architecture.svg`](docs/architecture.svg) | The diagram above |
| [`docs/PROGRESS.md`](docs/PROGRESS.md) | What shipped when, and the decisions behind it |
| [`docs/screenshots/`](docs/screenshots/) | Desktop and mobile screenshots for slides and the demo video |

## Run it yourself

Needs Node 22, Python 3.12, the AWS CLI and SAM CLI, and a free [data.gov.in](https://data.gov.in) API key.

**Backend**
```bash
cd backend
pip install -r requirements-dev.txt
python -m pytest tests -q
sam build
sam deploy --guided --parameter-overrides CpcbApiKey=<your key>
```
Add `OpenAqApiKey=<your key>` (free at [openaq.org](https://openaq.org)) to turn on the OpenAQ fallback; without it the collector uses data.gov.in only. `CpcbStates=ALL` (the default) collects all of India; pass for example `CpcbStates=Delhi` to narrow it. `MapReferers` sets which sites may use the map key. The stack outputs `ApiUrl` and `MapKeyName`; get the key's value with `aws location describe-key --key-name <MapKeyName>`.

**Frontend**
```bash
cd frontend
npm install
# .env.local (never committed):
#   NEXT_PUBLIC_API_URL=<ApiUrl output>
#   NEXT_PUBLIC_MAP_KEY=<map key value>
npm run dev
npm run lint && npm run build
```
On Amplify Hosting, set the app root to `frontend` and add the same two environment variables. The frontend needs no database or sign-in.

Never commit the data.gov.in key, the map key, API URLs or account IDs.

## Data and credits

- Air-quality readings: Central Pollution Control Board (CPCB), via [data.gov.in](https://data.gov.in), under the Government Open Data License – India.
- Readings for stations the data.gov.in feed is behind on: [OpenAQ](https://openaq.org) (CC BY 4.0), which republishes CPCB's monitors.
- Air-quality forecast: [Open-Meteo](https://open-meteo.com/) Air Quality API (CC BY 4.0), based on CAMS data from the Copernicus Atmosphere Monitoring Service (ECMWF).
- AQI bands and health meanings: CPCB National Air Quality Index.
- Map tiles: [Amazon Location Service](https://aws.amazon.com/location/) (© AWS, HERE).
- Open-source libraries: [Next.js](https://nextjs.org) (MIT), [React](https://react.dev) (MIT), [Tailwind CSS](https://tailwindcss.com) (MIT), [TypeScript](https://www.typescriptlang.org) (Apache-2.0), [MapLibre GL JS](https://maplibre.org) (BSD-3-Clause).
- Fonts: [Big Shoulders](https://fonts.google.com/specimen/Big+Shoulders), [Noto Sans, Noto Sans Devanagari and Noto Sans Mono](https://fonts.google.com/noto) (SIL Open Font License).
- Architecture diagram: our own layout using the official [AWS Architecture Icons](https://aws.amazon.com/architecture/icons/).

## Built with

- AWS Lambda, Amazon EventBridge Scheduler, Amazon DynamoDB, Amazon S3, Amazon API Gateway, AWS SAM, AWS Amplify Hosting, Amazon Location Service, Amazon CloudWatch
- Next.js, React, TypeScript, Tailwind CSS, MapLibre GL JS
- AI coding tools: Claude Code (Anthropic)

## Team

Jithendra (backend, AWS) and Dundi Naga Sree Kakarala (frontend).

## License

MIT
