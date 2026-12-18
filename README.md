# Saans

**When is the air safe to go out, right where you are?**

Every winter morning across North India people decide whether to go for the morning walk, send kids to outdoor PE or take an elderly parent with asthma outside. Air-quality apps show one number from "the nearest station", which may be kilometres away and hours old. Saans gives one honest answer for *your* spot: the best window today, how sure it is, and why (which stations, how far, how fresh).

Built for AWS Winter Hacks 2026 (idea: *Clear Air Window*).

**Docs:** [PRD](docs/PRD.md) · [Architecture and workflows](docs/architecture.md) · [Progress](docs/PROGRESS.md) · [Frontend guide (Dundi)](dundi.md)

## Status

- [x] Hourly collector: CPCB real-time readings → S3 (raw) + DynamoDB (one item per station-hour), so we build our own history (CPCB only publishes the current hour).
- [x] Estimate API for any location: AQI with confidence and evidence, 24 h timeline, best window and a verdict per activity (`GET /estimate`, `GET /stations`)
- [x] Compare grounds for the cricket captain: one recommended ground and time, when each station last reported and how reliably (from DynamoDB) (`GET /compare`)
- [x] Web app (Next.js) on mock data
- [x] Web app on live data, on Amplify: **https://saans.amplify.app** (map still to come)

## Architecture

```
EventBridge Scheduler (hourly, :45 IST)
  → Lambda collector (Python 3.12)
      → data.gov.in CPCB "Real time Air Quality Index" API
      → S3  raw/YYYY/MM/DD/HHMM.json.gz
      → DynamoDB  pk = STATION#<name>, sk = <observed_at ISO, IST>
      → S3  latest.json (newest reading per station)

Browser (Next.js web app)
  → API Gateway HTTP API  GET /estimate?lat&lon&activity · GET /compare?grounds · GET /stations
      → Lambda api (Python 3.12): reads latest.json, runs the estimate engine
          → Open-Meteo air-quality forecast (hourly shape; cached 30 min)
          → DynamoDB: each nearby station's last 24 h (/compare)
```

Full diagrams: [docs/architecture.md](docs/architecture.md).

Region: `ap-southeast-2` (Sydney).

## Setup

Needs AWS CLI, SAM CLI, Python 3.12, and a free data.gov.in API key.

```bash
cd backend
pip install -r requirements-dev.txt
python -m pytest tests -q
sam build
sam deploy --parameter-overrides CpcbApiKey=<your key>   # collects all of India; CpcbStates=ALL by default; pass e.g. CpcbStates=Delhi to narrow it
```

`samconfig.toml` is gitignored; it sets stack name `saans` and region `ap-southeast-2`. Never commit the API key.

## Data and credits

- Air-quality readings: Central Pollution Control Board (CPCB), via [data.gov.in](https://data.gov.in), under the Government Open Data License – India.
- Map tiles: [Amazon Location Service](https://aws.amazon.com/location/) (© AWS, HERE).
- Air-quality forecast: [Open-Meteo](https://open-meteo.com/) Air Quality API (CC BY 4.0), based on CAMS data from the Copernicus Atmosphere Monitoring Service (ECMWF).
- Open-source libraries: [Next.js](https://nextjs.org) (MIT), [React](https://react.dev) (MIT), [Tailwind CSS](https://tailwindcss.com) (MIT), [TypeScript](https://www.typescriptlang.org) (Apache-2.0), [MapLibre GL JS](https://maplibre.org) (BSD-3-Clause); fonts: [Noto Sans and Noto Sans Devanagari](https://fonts.google.com/noto) (SIL Open Font License).

## Built with

- AWS Lambda, EventBridge Scheduler, DynamoDB, S3, AWS SAM; Amplify Hosting; Amazon Location Service (map tiles, through a browser key that only reads tiles and only works from our pages)
- Next.js, React, TypeScript, Tailwind CSS
- AI coding tools: Claude Code (Anthropic)

## License

MIT
