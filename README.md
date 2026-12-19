# Saans <img src="frontend/public/logo.svg" alt="" width="40" align="right">

**Which ground, and when? Clean-air slots for winter practice, and how far to trust them.**

Live: **https://saans.amplify.app** · Built for AWS Winter Hacks 2026 (idea: *Clear Air Window*)

Every winter, smog across North India turns a simple question into guesswork: *when can we go outside?* A college captain has to pick a ground and a practice slot, a school has to decide about outdoor PE, a family wants a safe time for an elderly parent's walk. Most air-quality apps show one number from "the nearest station". That station may be 40 km away and five hours old, and the app doesn't say so.

Saans compares the air at the places you can actually use over the next 24 hours and recommends one place and one slot. It is honest about how far to trust each answer: which stations it used, how far away they are, and when each one last reported.

**Docs:** [PRD](docs/PRD.md) · [Architecture and workflows](docs/architecture.md) · [Progress log](docs/PROGRESS.md) · [Frontend guide](dundi.md)

## What it does

**Plan practice** (for a captain, coach or PE teacher)
- Pick up to five grounds (or add "where I am") and who is going out: walk, sport, children, or sensitive people (asthma, elderly, heart).
- Get one recommendation, such as *practise at JNU, 2 pm–4 pm, expected Satisfactory (83)*, with a confidence level and a plain reason.
- A 24-hour daylight grid compares every ground hour by hour. A colour key under it explains India's National AQI bands and what each band means for health. On phones the grid turns sideways and shows the AQI number in every square.
- One card per ground lists the stations behind its answer: distance, AQI, **when each station last reported**, and how often it reported in the last 24 hours. Stuck or patchy stations are flagged.
- A map shows each ground and the stations it relies on. A dashed line marks a ground whose nearest reading is far away or old, and readings older than 2 hours are drawn faded. Tap a station to see its AQI, PM2.5/PM10 and when it last reported; tap anywhere else to add that spot as a ground.
- The header shows how many stations reported in the last hour, so a thin CPCB feed is visible before you read any answer.

**Check one spot** (anyone)
- Use your location, tap the map, or pick a place.
- Get a verdict for your activity (go now, wait until a time, or avoid), the best window today, an hourly timeline, the nearest station and the evidence.

**Honest by design**
- Confidence is *high* only when several nearby stations reported in the last two hours and agree. It is *medium* when they disagree or are farther away, and *low* (shown as a hatched "guess") when the nearest usable reading is far or old.
- When the CPCB feed has an outage, the app keeps the last good reading for each station (up to 48 hours) and says how old it is, instead of failing.
- **Replay a recorded hour.** Chips in the header (or `?replay=2026-12-18T17:00`) show the whole app as it answered at an hour with the full feed, rebuilt from our own hourly snapshots. A "Recorded" banner says so, and that the forecast for the hours after it comes from today's copy of the model, so it includes hindsight.
- English and Hindi (हिंदी) throughout. Installable as an app on Android and iOS (PWA).

## Architecture

![Saans architecture on AWS](docs/architecture.svg)

Everything runs in one AWS SAM stack in `ap-southeast-2` (Sydney). It is pay-per-use, with no servers to manage.

| Step | What happens | AWS service |
|---|---|---|
| A | A schedule fires every hour at :45 IST | Amazon EventBridge Scheduler |
| B | The collector fetches the latest CPCB readings for all of India (~570 stations) | AWS Lambda (Python 3.12) |
| C | Raw snapshots and `latest.json` go to S3, and one item per station-hour goes to DynamoDB. That builds our own history, because CPCB only publishes the current hour | Amazon S3, Amazon DynamoDB |
| 1 | The browser loads the Next.js app | AWS Amplify Hosting |
| 2 | Map tiles load through a browser key that can only read tiles and only works from our pages | Amazon Location Service |
| 3–4 | The app calls `GET /estimate`, `GET /compare` or `GET /stations` (each takes `?at=` to replay a recorded hour listed by `GET /replays`) | Amazon API Gateway (HTTP API), AWS Lambda |
| 5 | The API function reads `latest.json` and each nearby station's last 24 hours | Amazon S3, Amazon DynamoDB |
| 6 | It shapes the next 24 hours with the Open-Meteo air-quality forecast (cached 30 minutes) | public API |
| — | Logs from both functions | Amazon CloudWatch |

**How an estimate works** (`backend/src/estimate.py`):
1. Find stations near the point and weight them by distance and freshness.
2. Compute the PM-based AQI the way CPCB does: the higher of the PM2.5 and PM10 sub-indices.
3. Scale the Open-Meteo hourly forecast to match what the stations measure now.
4. Pick the best window for the activity, and attach a confidence level with a plain-language reason.

`/compare` runs this for every ground, adds each station's reporting history from DynamoDB, and recommends one ground and slot.

**Replay** (`?at=`): instead of `latest.json`, the API merges the last two raw snapshots saved before that hour (the same way the collector builds `latest.json`), reads reporting history only up to that hour, and asks Open-Meteo for that day. Only the hours listed in `REPLAYS` (`backend/src/api.py`) are accepted.

## Repository

```
backend/
  template.yaml      every AWS resource (SAM): S3, DynamoDB, 2 Lambdas, schedule, HTTP API, Location key
  src/collector.py   hourly CPCB fetch → S3 + DynamoDB (keeps stations a partial run missed)
  src/cpcb.py        CPCB API client and parsing
  src/estimate.py    estimate engine: AQI, confidence, evidence, timeline, best window
  src/compare.py     compare grounds and station reporting history
  src/api.py         HTTP routes
  tests/             pytest
frontend/
  app/               Next.js App Router: page, layout, manifest, icons
  components/        PracticePlanner, GroundStrip, AqiScale, GroundCard, AirMap, VerdictCard, Timeline…
  lib/               API client, types, AQI colours, English and Hindi strings
docs/                PRD, architecture, progress log, architecture diagram
```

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
`CpcbStates=ALL` (the default) collects all of India; pass for example `CpcbStates=Delhi` to narrow it. `MapReferers` sets which sites may use the map key. The stack outputs `ApiUrl` and `MapKeyName`; get the key's value with `aws location describe-key --key-name <MapKeyName>`.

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
- Air-quality forecast: [Open-Meteo](https://open-meteo.com/) Air Quality API (CC BY 4.0), based on CAMS data from the Copernicus Atmosphere Monitoring Service (ECMWF).
- AQI bands and health meanings: CPCB National Air Quality Index.
- Map tiles: [Amazon Location Service](https://aws.amazon.com/location/) (© AWS, HERE).
- Open-source libraries: [Next.js](https://nextjs.org) (MIT), [React](https://react.dev) (MIT), [Tailwind CSS](https://tailwindcss.com) (MIT), [TypeScript](https://www.typescriptlang.org) (Apache-2.0), [MapLibre GL JS](https://maplibre.org) (BSD-3-Clause).
- Fonts: [Big Shoulders](https://fonts.google.com/specimen/Big+Shoulders), [Noto Sans, Noto Sans Devanagari and Noto Sans Mono](https://fonts.google.com/noto) (SIL Open Font License).
- The architecture diagram is our own drawing in the style of the AWS architecture icons.

## Built with

- AWS Lambda, Amazon EventBridge Scheduler, Amazon DynamoDB, Amazon S3, Amazon API Gateway, AWS SAM, AWS Amplify Hosting, Amazon Location Service, Amazon CloudWatch
- Next.js, React, TypeScript, Tailwind CSS, MapLibre GL JS
- AI coding tools: Claude Code (Anthropic)

## Team

Jithendra (backend, AWS) and Dundi Naga Sree Kakarala (frontend).

## License

MIT
