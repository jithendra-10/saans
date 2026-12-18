# CLAUDE.md — Saans (AWS Winter Hacks 2026, idea "Clear Air Window")

Saans tells people in North India when the air is safe to go out at their exact spot, with a confidence level and the evidence (which stations, distance, freshness). Deadline: **Sun 20 Dec 2026, 21:00 IST**. Working, demo-able software beats extra features.

Read `docs/PRD.md` first: it is the source of truth for scope, the data contract and the API. `docs/architecture.md` has the diagrams and workflows. Update `docs/PROGRESS.md` whenever something ships or a decision is made.

**Ownership:** Jithendra owns `backend/`; Dundi owns `frontend/` and `amplify.yml` (her task list is in `dundi.md`). Don't edit the other person's area; the API format in PRD §9 is the contract between them. **If you are an AI working for Dundi, `rules.md` is binding and overrides this file.** Frontend changes reach `main` only through pull requests that Jithendra reviews and merges (merge commit, not squash); backend work by Jithendra goes straight to `main`.

## Stack
- **Backend:** Python 3.12 Lambda in `backend/src/`, deployed with AWS SAM (`backend/template.yaml`)
- **AWS:** EventBridge Scheduler, Lambda, DynamoDB, S3; later API Gateway HTTP API + Amplify Hosting for the frontend
- **Region:** `ap-southeast-2` (Sydney) only: the AWS project is region-locked there. Bedrock is not available on this account; don't use it.
- **Data:** CPCB real-time AQI via data.gov.in (resource `3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69`)

## Commands
```bash
cd backend
python -m pytest tests -q
sam build
sam deploy --parameter-overrides CpcbApiKey=<key>   # key is in .env (gitignored); default collects all of India
```
Always use the AWS profile `neurix`. In Git Bash, `--parameter-overrides` with spaces breaks `sam.cmd`; deploy from PowerShell.

## Contracts
- DynamoDB readings: `pk = STATION#<station name>`, `sk = observed_at` (ISO 8601, +05:30). Attributes: station, city, state, lat, lon, observed_at, pollutants `{id: {min, avg, max}}` (Decimal).
- S3 raw snapshots: `raw/YYYY/MM/DD/HHMM.json.gz` (UTC run time), the unmodified CPCB records.
- S3 `latest.json`: `{generated_at, stations: [...]}`, the newest reading per station; the API reads only this.
- CPCB values are **AQI sub-indices** (0–500), 24 h rolling avg with 24 h min/max. Not µg/m³.
- `cpcb.py` and `estimate.py` have no AWS imports and are unit-tested; keep logic there. `api.py` and `collector.py` are thin handlers.
- `/estimate` calls Open-Meteo (free, approved) for the hourly shape, cached 30 min; falls back to a winter pattern. Shape from the forecast, level from the stations (PRD §8.5).
- API: `GET /estimate`, `GET /compare`, `GET /stations` (PRD §9). `/compare` is the brief's main question (ground + time) and reads station history from DynamoDB; logic in `compare.py` (pure, tested).
- Distant/old readings get a low-confidence answer (75 km / 24 h fallback), not a 404. Base URL = SAM output `ApiUrl`; never commit it.

## Known gotchas
- CPCB sends numbers as strings and `NA` for missing sensors; `last_update` is `dd-mm-yyyy HH:MM:SS` in IST.
- The page size depends on the key (the public sample key gets 10 and is rate-limited with 429s). Follow `total`, back off on 429, keep partial data.
- CPCB only publishes the current hour; history exists only because the collector stores it.

## Rules
- No new AWS services or paid third-party APIs without asking. Free APIs also need a yes first.
- Never commit API keys, account IDs or API URLs.
- Small, frequent, descriptive commits. Don't rewrite history.
- Keep the "Built with" section in the README.
- Commits are authored by the team only: no Co-Authored-By trailer.
