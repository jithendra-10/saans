# Saans: Architecture and workflows

This document covers how Saans is built and how its parts work together. For *what* we build and *why*, see [PRD.md](PRD.md). For where things stand, see [PROGRESS.md](PROGRESS.md).

Status key: ✅ live · 🚧 in progress · ⏳ planned

---

## 1. System overview

```mermaid
flowchart LR
    subgraph Source["Government open data"]
        CPCB["CPCB real-time AQI<br/>data.gov.in API<br/>(about 570 stations, hourly)"]
    end

    OM["Open-Meteo air-quality forecast<br/>(CAMS, free, no key) ✅"]

    subgraph AWS["AWS · ap-southeast-2 (Sydney) · one SAM stack: saans"]
        SCHED["EventBridge Scheduler<br/>cron(15 * * * ? *) = :45 IST ✅"]
        COL["Lambda: collector<br/>Python 3.12, arm64 ✅"]
        S3[("S3 saans-raw-&lt;acct&gt;<br/>raw/…/HHMM.json.gz ✅<br/>latest.json ✅")]
        DDB[("DynamoDB ReadingsTable<br/>STATION#name / observed_at ✅")]
        API["API Gateway HTTP API<br/>GET /estimate · /compare · /stations ✅"]
        EST["Lambda: api<br/>estimate · timeline · best window ✅"]
        CW["CloudWatch Logs ✅"]
        AMP["Amplify Hosting<br/>Next.js web app ⏳"]
    end

    USER(("Person on a phone<br/>or laptop"))
    GH["GitHub<br/>jithendra-10/saans"]

    SCHED --> COL
    COL -- "5 paged calls" --> CPCB
    COL --> S3
    COL --> DDB
    COL -.-> CW
    USER --> AMP
    AMP -- "fetch JSON" --> API --> EST
    EST -- "latest.json" --> S3
    EST -- "/compare: last 24 h per station" --> DDB
    EST -- "hourly shape, cached 30 min" --> OM
    EST -.-> CW
    GH -- "push to main = auto build" --> AMP
```

**Why this shape:**
- **Fully serverless and pay-per-use.** Nothing runs between hourly jobs and user requests, so the whole event costs cents.
- **Collection is separate from serving.** A slow or failing data.gov.in never slows down the app, because the app reads what we have already stored.
- **Raw snapshots in S3** mean any parsing bug can be fixed and the data replayed without losing history.
- **One SAM template** (`backend/template.yaml`) defines everything. You can redeploy, or recreate in another account, with one command.

## 2. AWS services and why each one

| Service | What it does here | Why this choice | Cost (event total) |
|---|---|---|---|
| **EventBridge Scheduler** | Triggers the collector every hour | Native cron for Lambda, no server needed; retries built in | $0 (free tier) |
| **Lambda** | `collector` (fetch and store); `api` (estimate engine) | Runs only when needed; Python is right for the maths; arm64 is cheaper | about $0 |
| **S3** | Raw hourly snapshots; `latest.json` for fast reads | Cheap, durable, easy to replay; one object read per request | under $0.05 |
| **DynamoDB** (on-demand) | History: one item per station-hour | Key-value by station plus a time range fits "last 24 h near me"; no capacity planning | under $0.50 |
| **API Gateway HTTP API** | Public HTTPS endpoints with CORS | Cheapest API Gateway type; direct Lambda integration | about $0 |
| **Amplify Hosting** | Builds and hosts the Next.js frontend | A live public link for judges; auto-deploys from GitHub | about $0.10 |
| **CloudWatch Logs** | Logs from both Lambdas | Debugging, and visible proof in the video | about $0 |
| **CloudFormation / SAM** | Infrastructure as code | Repeatable deploys; the judges can read the template | free |
| *SNS (Could)* | Email alert when the window opens | Simplest notification; email needs no sandbox exit | about $0 |

Every one of these services passed a real create → use → delete test on our account on 18 Dec 2026. That check came from the lesson of Bedrock, which was blocked on this account.

**Not used, on purpose:** Bedrock (blocked on the account, and not needed), SageMaker (nothing to train), Cognito (no accounts in the MVP), Step Functions (each job is a single Lambda), VPC/EC2 (no servers).

## 3. Workflow A: hourly collection ✅

```mermaid
sequenceDiagram
    autonumber
    participant S as EventBridge Scheduler
    participant L as Lambda collector
    participant G as data.gov.in (CPCB)
    participant B as S3
    participant D as DynamoDB

    S->>L: invoke at :45 IST
    loop every page (1,000 records) until total reached
        L->>G: GET /resource/3b01…?api-key&limit=1000&offset=n
        alt 429 or network error
            L->>L: back off (15 s × attempt for 429), retry up to 4×
        end
        G-->>L: records[], total
    end
    Note over L: a later page fails → keep the pages we already have
    L->>B: put raw/YYYY/MM/DD/HHMM.json.gz (unmodified records)
    L->>L: group by station + hour, parse "NA", IST timestamps → ISO
    L->>D: batch write, one item per station-hour (overwrite = idempotent)
    L->>B: put latest.json (latest reading per station)
    L-->>S: summary {records, station_hours, hours}
```

**A typical run today:** 4,011 records, 573 station-hours, 5 API calls, a few seconds.

## 4. Workflow B: a person asks "when should I go out?" ✅

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant W as Web app (Amplify)
    participant A as API Gateway
    participant E as Lambda api
    participant B as S3 latest.json

    U->>W: tap a spot on the map, pick "Morning walk"
    W->>A: GET /estimate?lat&lon&activity=walk
    A->>E: invoke
    E->>B: get latest.json (cached in the warm Lambda for 5 min)
    E->>E: stations within 25 km → weights (distance², freshness, stuck flag)
    E->>E: Open-Meteo hourly forecast, mapped onto the stations' measured 24 h min..max (fallback: winter pattern)
    E->>E: blend per hour → timeline; cleanest daylight 2 h → best window
    E->>E: confidence + reason; verdict for the activity; nearest-station comparison
    E-->>W: JSON (PRD §9)
    W-->>U: verdict card · best window · evidence · 24 h timeline
```

### Workflow C: the cricket captain compares grounds ✅

```mermaid
sequenceDiagram
    autonumber
    actor C as Captain
    participant W as Web app (Amplify)
    participant A as API Gateway
    participant E as Lambda api
    participant B as S3 latest.json
    participant O as Open-Meteo
    participant D as DynamoDB

    C->>W: pick 2–5 grounds, activity = sport
    W->>A: GET /compare?grounds=lat,lon,Name|…
    A->>E: invoke
    E->>B: latest.json (cached 5 min)
    par per ground
        E->>O: hourly forecast (cached 30 min)
    and per nearby station
        E->>D: query last 24 h (reporting history)
    end
    E->>E: estimate per ground → best window × confidence penalty → one ground + time
    E-->>W: recommendation + per-ground evidence (last reported, reported x of y hours)
    W-->>C: "Practise at JNU, 2–4 pm" · or "IIT Roorkee looks cleanest, but it's a guess (44 km); IIT Delhi is the sure answer"
```

## 5. The estimate engine

```mermaid
flowchart TD
    P["Point P (lat, lon), hour H"] --> N["Stations within 25 km with PM2.5/PM10<br/>up to 6 h old"]
    N --> Q{Any found?}
    Q -- no --> F{"Any within 75 km,<br/>up to 24 h old?"}
    F -- no --> X["404: no station within 75 km / 24 h"]
    F -- "yes: freshness 0.1, confidence low" --> W
    Q -- yes --> W["Weight = 1/max(d, 1 km)² × freshness (1.0 ≤2h / 0.6 ≤4h / 0.3 ≤6h)<br/>× 0.1 if the sensor is stuck"]
    W --> E["Weighted average of each station's modelled hourly value"]
    E --> I["CPCB sub-indices (PM2.5, PM10) → AQI = max<br/>category from the NAQI bands"]
    E --> C{"Confidence"}
    C -- "≥ 2 fresh within 5 km, ≥ 75 % agree" --> H[High]
    C -- "≥ 1 fresh within 10 km, or they disagree" --> M[Medium]
    C -- otherwise --> L["Low: 'we're guessing'"]
    I --> O["Estimate + evidence list"]
    H --> O
    M --> O
    L --> O
```

It lives in `backend/src/estimate.py`. This is pure Python with no AWS imports, unit-tested like `cpcb.py`. It covers the NAQI breakpoints, distance (haversine), weighting, confidence, the daily pattern and the best window.

## 6. Data model

### DynamoDB `ReadingsTable` ✅
| Attribute | Example | Notes |
|---|---|---|
| `pk` (hash) | `STATION#Okhla Phase-2, Delhi - DPCC` | One partition per station |
| `sk` (range) | `2026-12-18T15:00:00+05:30` | Observation hour in IST, so it sorts by time |
| `station, city, state` | | As CPCB names them |
| `lat, lon` | `28.530785, 77.271255` | Decimal |
| `observed_at` | same as `sk` | |
| `pollutants` | `{"PM2.5": {"min": 123, "avg": 299, "max": 358}, "NO2": {…}}` | Only pollutants with a numeric avg |

**Access patterns:**
1. The history of one station for a time range: `Query pk = STATION#x AND sk BETWEEN t1 AND t2`.
2. The latest for all stations: read `latest.json` from S3, not DynamoDB, which avoids scans.
3. **Reporting history for `/compare`:** for the stations near each ground (up to 8 per ground), query `pk = STATION#<name>`, `sk > now − 24 h`, projecting only `sk`. This gives "reported 4 of the last 5 hours" per station. Queries run in parallel.

### S3 `saans-raw-<acct>` (private, public access blocked) ✅
| Key | Content |
|---|---|
| `raw/YYYY/MM/DD/HHMM.json.gz` | The CPCB records from one run, unmodified (UTC run time) |
| `latest.json` | `{generated_at, stations: [{station, city, state, lat, lon, observed_at, pollutants}]}` |

## 7. Repository layout

```
saans/
├── backend/
│   ├── template.yaml        all AWS resources (SAM)
│   ├── samconfig.toml       local only (gitignored): stack saans, region ap-southeast-2
│   ├── src/
│   │   ├── cpcb.py          fetch + parse CPCB (no AWS imports, tested) ✅
│   │   ├── collector.py     hourly Lambda handler ✅
│   │   ├── estimate.py      estimate engine (no AWS imports, tested) ✅
│   │   └── api.py           HTTP API Lambda handler ✅
│   └── tests/               pytest
├── frontend/                Next.js app (App Router, TS, Tailwind) ✅ on mock data
├── docs/                    PRD, architecture (this file), progress
├── .env                     local secrets (gitignored): CPCB_API_KEY
├── amplify.yml              Amplify build settings ⏳
├── CLAUDE.md, README.md, LICENSE (MIT)
```

## 8. Workflow C: how we build and ship

```mermaid
flowchart LR
    A["Change code"] --> B["pytest (backend)<br/>npm run lint + build (frontend)"]
    B --> C["git commit (small, descriptive)<br/>git push origin main"]
    C --> D{"What changed?"}
    D -- backend --> E["sam build + sam deploy<br/>(PowerShell, key from .env)"]
    D -- frontend --> F["Amplify auto-builds main<br/>→ live link updates"]
    E --> G["Check: invoke / curl the API,<br/>CloudWatch logs clean"]
    F --> G
    G --> H["Update docs/PROGRESS.md"]
```

**Commands:**
```powershell
# backend (PowerShell, from backend/)
python -m pytest tests -q
sam build
sam deploy --parameter-overrides "CpcbApiKey=<from .env>" "CpcbStates=ALL"
aws lambda invoke --function-name <CollectorFunctionName> out.json   # run the collector now
sam logs --stack-name saans --tail                                   # follow the logs
```

**Rules:**
- Commit small and often; the repo history is checked against event dates.
- Never commit the API key, account IDs or API URLs.
- Credit open-source libraries and data sources in the README.
- Keep the README "Built with" section, which discloses AI tools.

## 9. Security

| Concern | How it's handled |
|---|---|
| API key | `.env` (gitignored) → SAM `NoEcho` parameter → Lambda environment variable. Never in git or logs |
| S3 | All four public-access blocks on; only the collector role can write |
| IAM | SAM policy templates scoped to the one table and bucket (least privilege) |
| Public API | Read-only GET endpoints with no user data; CORS open, since the data is public |
| Personal data | None stored. The user's location stays in the request only and isn't logged beyond rounded coordinates |
| Account | Region-locked to Sydney by the organization's policy; $20 monthly spend limit; budget alarm |

## 10. Operations and checks

| Question | Where to look |
|---|---|
| Did the last hourly run work? | CloudWatch Logs `/aws/lambda/saans-CollectorFunction-*`, which logs a summary line per run |
| How much history do we have? | DynamoDB item count, or the number of S3 `raw/` objects |
| Is a station stuck or stale? | Compare `observed_at` and values over the last few hours (C2 will add a page) |
| What does it cost? | Billing → Cost Explorer, filtered to ap-southeast-2. The budget alarm emails at $20 |

## 11. What the demo video shows (AWS part, about 30 s)

1. The architecture diagram (§1).
2. EventBridge Scheduler: the hourly schedule.
3. A collector run in CloudWatch Logs: `{"records": 4011, "station_hours": 573}`.
4. The DynamoDB items for one station across several hours.
5. An S3 raw snapshot.
6. The API Gateway route, then the live Amplify link.
