# Saans: Progress

The running log of what's done, what's next and what's blocking us. Update it whenever something ships or a decision is made. Newest entries go first in the log.

**Deadline:** Sun 20 Dec 2026. Team target 21:00 IST; the form closes at midnight IST.
**Last updated:** Fri 18 Dec 2026, 16:45 IST

---

## Status at a glance

| # | Feature (PRD §6) | Status | Notes |
|---|---|---|---|
| M1 | Hourly collector, all of India | ✅ Live | 4,011 records and 573 stations per run, every hour at :45 IST |
| M2 | `latest.json` snapshot | ⏳ Next | Written by the collector |
| M3 | Estimate engine (IDW, NAQI, confidence, evidence) | ⏳ Next | `backend/src/estimate.py`, plus tests |
| M4 | 24 h timeline | ⏳ | Needs M3 and stored history |
| M5 | Best window and activity verdict | ⏳ | Default winter pattern until enough history exists |
| M6 | HTTP API `/estimate`, `/stations` | ⏳ | API Gateway HTTP API → Lambda |
| M7 | Web app (map, verdict, evidence, timeline) | ⏳ | Next.js on Amplify |
| M8 | "Nearest station" comparison | ⏳ | Part of M3/M7 |
| M9 | Demo places | ⏳ | |
| S1–S5 | Compare, Hindi, Open-Meteo, share, search | ⏳ | After the Must haves |
| — | Docs: PRD, architecture, progress | ✅ | `docs/` |
| — | Amplify app connected to GitHub | ⏳ | Needs the frontend first |
| — | Demo video and write-up | ⏳ | Sunday |

**History collected so far:** since Fri 18 Dec 15:00 IST (3 snapshots in S3 by 16:45). One more station-hour set arrives every hour.

## Frontend tasks (Dundi, see `dundi.md` §3)

- [x] 1. Scaffold `frontend/` (Next.js, TS, Tailwind, fonts, AQI colour tokens)
- [x] 2. Types + mock data + API client
- [x] 3. Verdict card
- [x] 4. Activity picker
- [x] 5. Evidence panel
- [x] 6. Timeline
- [x] 7. "Nearest station" comparison
- [x] 8. Location picking + demo places
- [ ] 9. Map (after the library is decided)
- [ ] 10. Amplify deployment (gate G3)
- [x] 11. Polish: loading, errors, empty states, data credit, disclaimer
- [x] 12. Compare places (Should)
- [x] 13. Hindi toggle (Should)
- [x] 14. Share card (Should)
- [ ] 15. Write-up + demo video (with Jithendra)

## Gates (cut scope rather than move these)

| Gate | Due | Status |
|---|---|---|
| G1: Collector live, docs written | Fri 18 Dec, 18:00 | ✅ |
| G2: `/estimate` API deployed and returning real answers | Fri 18 Dec, 23:59 | ⏳ |
| G3: Web app live on Amplify, end to end | Sat 19 Dec, 14:00 | ⏳ |
| G4: Feature freeze, full video dry run | Sat 19 Dec, 22:00 | ⏳ |
| G5: Video uploaded, repo public, write-up done | Sun 20 Dec, 19:00 | ⏳ |
| G6: Submitted | Sun 20 Dec, 21:00 | ⏳ |

## Next steps (in order)
1. Collector: also write `latest.json` to S3 (M2).
2. `estimate.py`: NAQI breakpoints, haversine, IDW weights, confidence, evidence, nearest-station comparison. Unit tests with real station coordinates (M3, M8).
3. Check whether CPCB `avg_value` is hourly or a 24 h rolling average, from stored history (PRD §7.3).
4. `api.py` + HTTP API in SAM: `/estimate`, `/stations`. Deploy and test with curl (M6).
5. Timeline and best window (M4, M5).
6. Frontend scaffold → Amplify (M7).

## Blockers and open decisions
| Item | Owner | Status |
|---|---|---|
| Map tiles: Leaflet + OpenStreetMap (free third-party) or Amazon Location Service (new AWS service) | Team | ❓ Needs a decision before M7 |
| Open-Meteo forecast for S3 (free, no key) | Team | ❓ Needs approval |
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

## Log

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
