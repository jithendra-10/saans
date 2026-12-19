# Saans: Progress

The running log of what's done, what's next and what's blocking us. Update it whenever something ships or a decision is made. Newest entries go first in the log.

**Deadline:** Sun 20 Dec 2026. Team target 21:00 IST; the form closes at midnight IST.
**Last updated:** Fri 18 Dec 2026, 20:25 IST

---

## Status at a glance

| # | Feature (PRD §6) | Status | Notes |
|---|---|---|---|
| M1 | Hourly collector, all of India | ✅ Live | 4,011 records and 573 stations per run, every hour at :45 IST |
| M2 | `latest.json` snapshot | ✅ Live | Written by the collector every hour (about 570 stations) |
| M3 | Estimate engine (IDW, NAQI, confidence, evidence) | ✅ Live | `backend/src/estimate.py`, 18 unit tests (30 backend tests in all, incl. 6 for `compare.py`) |
| M4 | 24 h timeline | ✅ Live | Modelled hourly from each station's 24 h min/avg/max + winter daily pattern (PRD §8.5) |
| M5 | Best window and activity verdict | ✅ Live | Cleanest 2 h daylight block in the next 24 h; verdict per activity |
| M6 | HTTP API `/estimate`, `/stations` | ✅ Live | API Gateway HTTP API → Lambda; URL is the SAM output `ApiUrl` (not in git) |
| M7 | Web app (map, verdict, evidence, timeline) | 🚧 | Live on Amplify with the live API (PRs #1, #2); map still to do |
| M8 | "Nearest station" comparison | ✅ | API `nearest_station` + frontend card |
| M9 | Demo places | ✅ | 6 places in the frontend, all return live answers; campus grounds for the brief added to Dundi's Task 17 |
| M10 | Compare grounds (the brief's main question) | ✅ API · ⏳ UI | `GET /compare`: one ground + time, last-reported times and reporting history from DynamoDB; UI is Dundi's Task 16 |
| S3 | Open-Meteo forecast for the hourly shape | ✅ Live | Calibrated to each spot's measured 24 h range; winter pattern as fallback |
| S1, S2, S4, S5 | Compare, Hindi, share, search | 🚧 | Frontend built on mock data |
| — | Docs: PRD, architecture, progress | ✅ | `docs/` |
| — | Amplify app connected to GitHub | ✅ | Live at https://saans.amplify.app, builds from `main`, `NEXT_PUBLIC_API_URL` set in the console |
| — | Demo video and write-up | ⏳ | Sunday |

**History collected so far:** since Fri 18 Dec 15:00 IST (3 snapshots in S3 by 16:45). One more station-hour set arrives every hour.

## Frontend tasks (Dundi)

- [x] 1. Scaffold `frontend/` (Next.js, TS, Tailwind, fonts, AQI colour tokens)
- [x] 2. Types + mock data + API client
- [x] 3. Verdict card
- [x] 4. Activity picker
- [x] 5. Evidence panel
- [x] 6. Timeline
- [x] 7. "Nearest station" comparison
- [x] 8. Location picking + demo places
- [x] 9. Map: Amazon Location Service tiles with MapLibre; grounds, their stations, dashed lines for far or old readings; tap to pick a spot (Jithendra)
- [x] 10. Amplify deployment (gate G3) (Jithendra, Fri 18 Dec 21:05)
- [x] 11. Polish: loading, errors, empty states, data credit, disclaimer
- [x] 12. Compare places (Should) → superseded by 16
- [x] 13. Hindi toggle (Should)
- [x] 14. Share card (Should)
- [ ] 15. Write-up + demo video (with Jithendra), leading with the cricket captain
- [x] 16. Compare grounds as the main screen (`/compare`) (Jithendra, PR `frontend/16-18-compare-grounds`)
- [x] 17. Campus demo grounds (Jithendra)
- [x] 18. Pick up API changes: units = sub-indices, `forecast_source`, `observed_at`/`far`, 404 text, Open-Meteo credit (Jithendra)

## Gates (cut scope rather than move these)

| Gate | Due | Status |
|---|---|---|
| G1: Collector live, docs written | Fri 18 Dec, 18:00 | ✅ |
| G2: `/estimate` API deployed and returning real answers | Fri 18 Dec, 23:59 | ✅ 18:12 |
| G3: Web app live on Amplify, end to end | Sat 19 Dec, 14:00 | ✅ Fri 18 Dec, 21:05 |
| G4: Feature freeze, full video dry run | Sat 19 Dec, 22:00 | ⏳ |
| G5: Video uploaded, repo public, write-up done | Sun 20 Dec, 19:00 | ⏳ |
| G6: Submitted | Sun 20 Dec, 21:00 | ⏳ |

## Next steps (in order)
1. **Jithendra:** merge the `frontend/16-18-compare-grounds` PR (Tasks 16–18 and a visual refresh). **Dundi:** pull main before starting anything new; set `NEXT_PUBLIC_API_URL` in `frontend/.env.local` (URL shared privately).
2. **Jithendra:** add `NEXT_PUBLIC_MAP_KEY` in the Amplify console (value from `aws location describe-key --key-name saans-map`), then redeploy.
3. **Both:** record the demo video on https://saans.amplify.app (kept on purpose: the URL itself shows it runs on Amplify).

## Blockers and open decisions
| Item | Owner | Status |
|---|---|---|
| Map tiles: Leaflet + OpenStreetMap (free third-party) or Amazon Location Service (new AWS service) | Team | ❓ Needs a decision before M7 |
| Open-Meteo forecast for S3 (free, no key) | Jithendra | ✅ Approved 18 Dec, live |
| Who records the video and voice-over | Team | ❓ |
| Make the repo public | Jithendra | Before submission |
| Nuskha (parked): Bedrock still blocked; AWS Support case open | Jithendra | Not blocking Saans |

## Decisions log
| Date | Decision | Why |
|---|---|---|
| Fri 18 Dec | Switched from Nuskha (Andaaz Se) to Saans (Clear Air Window) | Bedrock "Operation not allowed" on the account for over 26 hours; Saans needs no Bedrock and affects far more people |
| Fri 18 Dec | Tested every planned service with a real create/use/delete before committing | Avoid another Bedrock-style surprise |
| Fri 18 Dec | Store our own history (DynamoDB + raw S3) from day one | CPCB only publishes the current hour; the best-window feature needs a pattern |
| Fri 18 Dec | Collect all of India, not only Delhi NCR | A personal key pages 1,000 records, so 5 calls cover the country |
| Fri 18 Dec | Hourly run at :45 IST | CPCB publishes each hour about 30 minutes later |
| Fri 18 Dec | Headline number = "estimated AQI (PM-based)" | The official AQI needs ≥ 3 pollutants; PM drives winter smog; honest label |
| Fri 18 Dec | Commits are authored by the team only; AI tools are disclosed in the README | Team preference; the rules require AI disclosure in the write-up |
| Fri 18 Dec | Treat CPCB values as 24 h rolling AQI sub-indices; model the hourly shape from each station's min/avg/max + a winter pattern | Stored hours show max fixed and min falling hour to hour, and all pollutants (CO too) sit on the 0–500 scale |
| Fri 18 Dec | Open-Meteo gives the hourly shape; the stations' measured 24 h min..max give the level | Scaling only the average stretched Lucknow to 38–222 when the stations measured about 107–222; CAMS levels are off for India, its timing is useful |
| Fri 18 Dec | Checked the official site: the six ideas are suggestions ("try one of these or bring a winter idea of your own"), and each idea's stack is "an AWS stack to start with", not a limit. Public APIs are allowed with credit. Judged on idea and impact, built on AWS, design and usability, execution, and the demo video (AWS must be shown in the video) | Confirms S3, API Gateway and Open-Meteo are fine; keeps us on Clear Air Window because it scores on impact |
| Fri 18 Dec | Re-centred on the official brief: the cricket captain picks a **ground and a time**; `/compare` is a Must (M10) | Checked our build against the brief: the hard part was covered, but "pick a ground" was only a Should and DynamoDB was write-only |
| Fri 18 Dec | `/compare` reads each nearby station's last 24 h from DynamoDB | Shows how reliably a station reports ("4 of the last 5 hours"), and puts DynamoDB on the request path, as the brief lists it |
| Fri 18 Dec | Distant or old readings get a low-confidence answer (75 km / 24 h), not a 404 | The brief's hard case is exactly "only a distant reading from hours ago" |
| Fri 18 Dec | Pick = best window × confidence penalty (1.0 / 1.15 / 1.35) | A ground that only looks cleaner because its evidence is weak shouldn't win by default |
| Fri 18 Dec | API reads only `latest.json` for `/estimate` (no DynamoDB on that path) | Everything the estimate needs is in the latest snapshot; faster and cheaper |
| Fri 18 Dec | Stuck sensors (24 h min = max) count ×0.1; each station speaks for ≥ 1 km | A stuck sensor next door otherwise dominates the blend |
| Fri 18 Dec | High confidence when ≥ 75 % of nearby fresh stations are within one AQI band of the middle one | One outlier among 9 stations shouldn't make the answer "medium" |

## Log

### Fri 18 Dec 2026 (fixes, logo, install)
- **22:00:** Code review fixes: ground cards no longer stretch when a neighbour's station list opens; the spot map no longer draws the previous spot's stations while loading; the collector merges into the previous `latest.json`, so a partial CPCB fetch can't drop stations. Logo: a clay cricket ball rising above three bands of winter haze. Installable: web app manifest, icons (192, 512, maskable), iPhone home-screen icon. No service worker on purpose: offline air data would mislead.

### Fri 18 Dec 2026 (map)
- **21:25:** Map decided: Amazon Location Service (one more AWS service in the demo) with MapLibre GL JS (BSD-3). SAM adds `MapKey`, a browser key limited to reading map tiles from `saans.amplify.app` and localhost (other sites get 403). The map shows each ground, the stations behind it coloured by AQI, and dashed lines plus "nearest station 44 km away" for weak-data grounds; on Check one spot, tapping the map picks a spot.

### Fri 18 Dec 2026 (deploy)
- **21:05:** Amplify app `saans` connected to GitHub (`main`, app root `frontend`); live at https://saans.amplify.app on real CPCB data. Gate G3 met a day early. Browser location works.

### Fri 18 Dec 2026 (frontend, Jithendra)
- **20:20:** Tasks 16–18 on branch `frontend/16-18-compare-grounds`: "Plan practice" is now the main tab (recommendation, ground × hour grid with weak-data rows hatched, ground cards with each station's last report and reporting record); "Check one spot" is the second tab. New look: haze/pitch-green/clay palette, Big Shoulders display face. Checked live at 360 px and desktop, English and Hindi.

### Fri 18 Dec 2026 (backend API)
- **19:55:** `GET /compare` live: picks the ground and time for the captain, with each station's last report and reporting history from DynamoDB. Distant/old readings now answer with low confidence instead of 404. Checked with real campuses: JNU, IIT Delhi, DU North Campus (stations next door, high), Ashoka Sonipat (10 km, medium), IIT Roorkee (44 km, low). 30 backend tests.
- **18:40:** The verdict warns when the air is about to turn bad ("Go before 8 pm: after that it turns Poor."), looking 6 hours ahead. 23 backend tests.
- **18:27:** Open-Meteo forecast live in `/estimate` (`forecast_source` field added). The response is about 1.6–2.8 s on a cold cell, cached 30 min. 22 backend tests.
- **18:12:** `/estimate` and `/stations` live on API Gateway (Sydney). Checked against live data for all 6 demo places: CP high confidence (9 stations agree), Gurugram/Lucknow medium, out-of-range points 404. `/stations` returns about 550 stations; CORS open; cold start about 1.2 s.
- **18:10:** Estimate engine (`estimate.py`) with 13 tests (19 backend tests in all); collector writes `latest.json`.
- **18:05:** Found that CPCB values are 24 h rolling AQI sub-indices (not µg/m³): updated the PRD and the model.
- **18:03:** Merged PR #1 (Dundi, frontend tasks 1–14 on mock data) after review; deleted the task branches; credited the frontend libraries in the README.

### Fri 18 Dec 2026 (frontend)
- Frontend tasks 1–8 and 11–14 built against mock data on local branches `frontend/01-…` to `frontend/14-…` (stacked, one per task). Task 9 is a placeholder until the map library is chosen; Task 10 has `amplify.yml`, the Amplify console connection is still to do.

### Fri 18 Dec 2026
- **16:45:** Wrote the PRD, architecture and workflows, and this progress log.
- **16:37:** Personal data.gov.in key in use. The collector now covers all of India: 4,011 records and 573 stations in 5 calls. The default `CpcbStates` is now `ALL`.
- **16:21:** First live run with the public sample key: 42 Delhi stations saved before CPCB rate-limited it (429). Added a longer backoff on 429 and kept partial data.
- **16:10:** Created the repo (private, `jithendra-10/saans`) and the SAM stack `saans` in ap-southeast-2: S3 raw bucket, DynamoDB table, collector Lambda, hourly EventBridge schedule.
- **15:30:** Checked that the CPCB API is live (readings from 15:00 IST with coordinates) and tested paging (limit and offset, following `total`).
- **15:15:** Tested every AWS service Saans needs with a real create → use → delete in Sydney: Amplify, DynamoDB, EventBridge, Scheduler, SNS, Lambda, CloudWatch Logs. All passed.
- **15:00:** Chose the Clear Air Window idea, framed for everyone (Saans), over Shaadi Seating and the others: mass impact, real free government data, and an honest-confidence angle that makes it stand out.

### 19 Dec, morning: layout, legend, logo, README
- Ground cards sit in two independent columns, so opening one card's station list no longer leaves a gap beside the next card.
- Wide screens: controls in a sticky left column, results on the right (page up to 1152 px instead of 768 px).
- 24-hour grid: a colour key for the six National AQI bands with ranges and health meaning (English and Hindi). On phones the grid turns sideways (hours down, grounds across) with the AQI number in every square.
- Logo redrawn as a sun rising above haze (no cricket seam), since Saans is for any outdoor activity.
- README rewritten with an AWS architecture diagram (`docs/architecture.svg`).
- 03:45–07:45 IST: the CPCB feed returned only 10–43 stations an hour (upstream outage). The collector kept the last good reading per station, so the app showed old-data warnings instead of failing.

### 19 Dec, mid-morning: fuller layout, live status, map taps
- Header is a dark band with a live line: how many stations reported in the last hour and the newest reading, with a warning when the CPCB feed is thin.
- Wide screens: the empty space under the controls now holds "How to read this" (what High/Medium/Low confidence mean, and the AQI colour key).
- With an odd number of grounds the last card spans both columns, with its reason and numbers side by side.
- Map: tap a station for its AQI, PM2.5/PM10 and when it last reported; readings older than 2 hours are faded; in Plan practice, tap anywhere to add that spot as a ground.

### 19 Dec, late morning: replay a recorded hour
- The CPCB feed was still down (0–6 of 543 stations an hour since about 22:00 IST on 18 Dec), so the demo could not rely on the live feed.
- Backend: every route takes `?at=` for a listed recorded hour (`GET /replays`): Fri 18 Dec 5 pm and 9 pm, both with ~545 fresh stations. Answers are rebuilt from our own raw S3 snapshots and DynamoDB history up to that hour. Tests: 35 passed.
- Frontend: header chips switch between Live and the recorded hours (bolder when the live feed is thin); a "Recorded" banner explains what a replay shows, including that later forecast hours carry hindsight; "Back to live". The hour is in the address, so a replay link can be shared.
- At Fri 5 pm the brief's hard case shows clearly: JNU and IIT Delhi are well measured (5 stations within 2–5 km), while IIT Roorkee is a low-confidence guess from a station 44 km away.

### 19 Dec, midday: "Who is going out?" now changes the answer
- Bug: in Plan practice the four choices gave the same screen. The slot is the cleanest two hours whatever the activity, and the activity only added a sentence when even that slot was too polluted.
- The recommendation now says how the slot suits the group (fine; keep it short and easy; stay indoors) from CPCB's health advice per AQI band, and the 24-hour grid fades the hours too polluted for that group (at the 9 pm replay: 2 hours for a walk, 27 for sensitive people). English and Hindi.
- Replayed answers are cached for 10 minutes instead of a day, and the app falls back to its own copy of the limits if an older cached answer lacks them.
- README: a "Try it in two minutes" walkthrough, the replay link at the top, a "Where" column in the AWS table, "What is built, and what is not", "Known limits", "Privacy" and a documents table. Team and coding-assistant notes (`dundi.md`, `rules.md`, `CLAUDE.md`, `AGENTS.md`, the PR template) are no longer tracked.

### 19 Dec, early afternoon: OpenAQ fills the gaps in the CPCB feed
- The data.gov.in feed was still thin (8 of 543 stations fresh at about 1 pm), while OpenAQ, which republishes CPCB's monitors, had 100+ fresh ones.
- The collector now also fetches OpenAQ's recent PM2.5/PM10 for India's reference monitors (14 calls, about 17 s), converts them to sub-indices, keeps our own 24 hours of them per station (`openaq/hours.json` in S3) and uses an OpenAQ reading only where the station's CPCB reading is over 2 hours old. A fresh CPCB reading always wins. Monitors we don't have are added.
- OpenAQ values are hourly, not 24-hour averages, so until a station has about a day of them the estimate anchors the forecast at the current hour (otherwise JNU read 81 instead of the measured ~197).
- First live run (13:00 IST): 26 station-hours from data.gov.in, 402 stations filled from OpenAQ; fresh stations 8 → 412; JNU and IIT Delhi back to high confidence. Replays still read only the CPCB snapshots. The key is a SAM parameter (`OpenAqApiKey`, NoEcho). Tests: 47 passed.
- App: readings from OpenAQ say "Via OpenAQ" on ground cards, in the evidence list and on the map; OpenAQ is credited in the footer and README.
- Header: counts stations that reported in the last 2 hours (the same rule as the confidence levels) and says how many came via OpenAQ, e.g. "412 of 571 stations reported in the last 2 hours (386 via OpenAQ)". It counted only the last hour before, which OpenAQ's hourly readings miss by minutes.
