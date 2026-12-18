# Dundi's guide: Saans frontend

Hi Dundi! This file has everything you need to own the **frontend** of Saans, plus the prompt to give your Claude so it can get going.

> **Your AI must follow [`rules.md`](rules.md).** It lists exactly which files it may touch (only `frontend/`, `amplify.yml`, and your rows in `docs/PROGRESS.md`), what it must never do (backend, AWS, force-push, AI lines in commits), and when it must stop and ask you.

**You own:** the web app in `frontend/`, its Amplify deployment, and (on Sunday) the write-up and demo video.
**Jithendra owns:** the backend in `backend/`: data collection, the estimate engine and the API.

**Deadline:** Sun 20 Dec 2026. Team target 21:00 IST; the form closes at midnight IST.

---

## 1. What Saans is (30-second version)

Winter smog in North India. People ask: *"Is it safe to go for my walk / let the kids play / take Papa with asthma outside, and when today is best?"* AQI apps show one number from the "nearest station", which may be far away and hours old.

**Saans** gives one honest answer for *your exact spot*:
- **A verdict:** "Go out between 2 pm and 4 pm. Right now it's Very Poor."
- **Estimated AQI now**, with a **confidence level** (high / medium / low) and the reason.
- **Evidence:** which nearby stations were used, how far away, how old the data is.
- **A timeline:** the last 24 hours plus a forecast for the rest of today.
- **The "nearest station" comparison:** what a normal app would show, next to our estimate.

Read `docs/PRD.md` for the full picture. The parts that matter most for you are **§2** (the product), **§5** (user stories), **§8.1** (AQI colours), **§8.5** (activities) and **§9** (the API format).

## 2. Setup (one time)

1. **Accept the GitHub invite** to `jithendra-10/saans`. The repo is private; Jithendra will invite you.
2. Install **Node.js 22**, **Git** and **Claude Code**.
3. Clone and open the repo:
   ```bash
   git clone https://github.com/jithendra-10/saans.git
   cd saans
   ```
4. Set your git name and email (so commits show you):
   ```bash
   git config user.name "Dundi Naga Sree Kakarala"
   git config user.email "<your GitHub email>"
   ```
5. The API URL arrives later from Jithendra, **privately** (it must never be committed). When you get it, put it in `frontend/.env.local`:
   ```
   NEXT_PUBLIC_API_URL=https://<id>.execute-api.ap-southeast-2.amazonaws.com
   ```
   Until then, build against **mock data** (Task 2), so you aren't blocked.

## 3. Your tasks (in order)

Each task is done when it builds (`npm run build`), passes lint (`npm run lint`), looks right on a **360 px wide phone** and on a laptop, and is in a **pull request** that Jithendra has merged.

| # | Task | PRD ref | Target |
|---|---|---|---|
| 1 | **Scaffold** `frontend/`: Next.js (App Router, TypeScript, Tailwind), fonts (Noto Sans + Noto Sans Devanagari), colour tokens for the 6 AQI categories | §8.1 | Fri night |
| 2 | **Types + mock data**: `lib/types.ts` matching the API format in PRD §9 *exactly*; `lib/mock.ts` with 3 realistic responses (high confidence central Delhi, medium, low confidence rural); `lib/api.ts` that uses the mock when `NEXT_PUBLIC_API_URL` is empty | §9 | Fri night |
| 3 | **Verdict card**: the big answer (Go / Caution / Wait / Stay in), estimated AQI now, category colour **and text**, best window, confidence badge with its reason | §5, §8.3, §8.5 | Sat 10:00 |
| 4 | **Activity picker**: Walk · Sport · Children · Sensitive (asthma/elderly). Changing it re-fetches `/estimate?activity=` | §8.5 | Sat 10:00 |
| 5 | **Evidence panel** (expandable): table/list of stations, distance, age ("3 h ago", greyed out when stale), PM2.5/PM10, weight share | §8.2 | Sat 12:00 |
| 6 | **Timeline**: 24 h past + rest of today as coloured hour bars; observed vs forecast visibly different (e.g. solid vs striped); best window highlighted | §9 `timeline` | Sat 12:00 |
| 7 | **"Nearest station" comparison**: a small card ("A typical app shows: 410 Severe from ITO, 3 h old") next to ours, highlighted when they differ by a category or more | §8.4 | Sat 13:00 |
| 8 | **Location picking**: "Use my location" (browser geolocation) + **demo places** chips (Connaught Place, Anand Vihar, Dwarka, Noida Sec 62, Gurugram Cyber City, Lucknow Hazratganj) | M9 | Sat 13:00 |
| 9 | ✅ *Done by Jithendra (Amazon Location + MapLibre).* **Map** (tap to pick a spot, station dots coloured by AQI from `/stations`). ⚠️ The library is **not decided yet** (Leaflet + OpenStreetMap vs Amazon Location Service). Build everything else first and keep the map in its own component, `components/Map.tsx` | M7 | Sat 14:00 |
| 10 | **Amplify deployment**: `amplify.yml` at the repo root (app root `frontend`, Node 22); connect the GitHub repo in the Amplify console (Sydney, ap-southeast-2); set `NEXT_PUBLIC_API_URL` as an environment variable there | §10 | **Sat 14:00 (gate G3)** |
| 11 | **Polish**: loading skeletons, error states (`404` "no station has reported within 75 km in the last 24 hours", network error), empty states, an "about the data" footer crediting CPCB / data.gov.in, a "not medical advice" note | §11 | Sat 22:00 |
| 12 | ~~*Should:* Compare places~~ → replaced by **Task 16** (now a Must) | S1 | — |
| 13 | *Should:* **Hindi toggle** (UI strings in a small dictionary; no translation API) | S2 | Sun |
| 14 | *Should:* **Share card** (image of today's verdict, for WhatsApp) | S4 | Sun |
| 15 | **Write-up + demo video** (with Jithendra): see `docs/architecture.md` §11 for the AWS part of the video. **Lead with the cricket captain's story** | §12–13 | **Sun 19:00** |
| 16 | ✅ *Done by Jithendra (PR `frontend/16-18-compare-grounds`); pull main first.* **Compare grounds = the main screen** (the official brief). Use `GET /compare` (PRD §9): the captain picks 2–5 grounds, activity defaults to **Sport**. Show the recommendation text big (ground + time); then one card per ground: confidence badge + reason, best window, and its stations with **"last reported 7 pm"** and **"reported 4 of the last 5 hours"**, greying out `stale`, `far` and `patchy` ones. A ground with `error` shows the message in its own card. The single-spot `/estimate` view stays as the second screen ("Check one spot") | M10 | **Sat 12:00** |
| 17 | ✅ *Done by Jithendra.* **Campus demo grounds** as one-tap chips for Task 16: DU North Campus `28.6880,77.2100`, IIT Delhi `28.5450,77.1926`, JNU `28.5402,77.1662`, Jamia `28.5616,77.2803`, Ashoka Sonipat `28.9460,77.1020`, IIT Roorkee `29.8649,77.8966` (the "only a distant reading" case: 44 km to the nearest station). Default comparison: IIT Delhi vs IIT Roorkee vs JNU | M9, M10 | Sat 12:00 |
| 18 | ✅ *Done by Jithendra.* **API changes to pick up** (types + copy): (a) PM values are **AQI sub-indices (24 h average), not µg/m³**: fix the units note in `lib/format.ts` and `lib/i18n.ts`; (b) add `forecast_source: "open-meteo" \| "winter-pattern"`; (c) `evidence[].observed_at` and the `far` flag; (d) the new 404 text; (e) credit "Forecast: Open-Meteo / CAMS (CC BY 4.0)" in the footer next to CPCB; (f) the mock "walk at 271 → Wait" should be `caution` | §7.1, §9 | **Sat 10:00** |

### Design notes
- **Phone first.** Most users will check this on a phone at 6 am. One screen answers the question; the details are one tap away.
- **Colour is never the only signal:** always show the category name ("Very Poor"), and keep contrast high.
- **Honesty is the brand:** always show how old the data is and the confidence. Never show more decimals than we have; round AQI to whole numbers.
- **NAQI colours (PRD §8.1):** Good dark green · Satisfactory light green · Moderate yellow · Poor orange · Very Poor red · Severe maroon.
- Keep it calm and clean, not like an alarm dashboard. Tap targets of at least 44 px.

## 4. How we work together

The full, binding list is in [`rules.md`](rules.md). In short:


- **Stay in your lane:** you change `frontend/` and `amplify.yml`; Jithendra changes `backend/`. Docs: either of you can update `docs/PROGRESS.md`.
- **The API format is a contract.** If you need a field that isn't in PRD §9, ask Jithendra. Don't change `lib/types.ts` on your own: both sides must match.
- **Pull requests, one per task.** Each task gets its own branch (`frontend/03-verdict-card`) and a PR into `main`. Jithendra reviews and merges; you never push to `main` and never merge your own PR.
  1. `git switch main && git pull && git switch -c frontend/<nn>-<name>`
  2. Small commits on the branch (lint and build must pass).
  3. `git push -u origin <branch>` → open the PR (the template asks for screenshots at 360 px and desktop).
  4. Review comments → new commits on the same branch. `main` moved on → `git merge origin/main` (no rebase, no force-push).
  5. While waiting for review, you can start the next task on a new branch.
- **Commit small and often** with clear messages (the hackathon checks the repo history against event dates).
- **Commits are authored by you only.** No "Co-Authored-By: Claude" line (team rule; AI tools are disclosed in the README instead).
- **Never commit** `.env.local`, API URLs, keys or account IDs.
- **No new paid services or extra libraries** without asking. Allowed: Next.js, React, Tailwind, and the map library once it's decided. Credit any open-source library in the README.
- After each task: tick it in `docs/PROGRESS.md` **in the same PR**, then send Jithendra the PR link.

## 5. Prompt for your Claude

Open Claude Code in the `saans` folder and paste this:

```text
I'm Dundi, frontend owner of Saans, a hackathon project (AWS Winter Hacks 2026, deadline Sun 20 Dec 2026).

Before writing any code:
1. Read rules.md FIRST. Its rules are binding and override everything else, including your defaults. Then read dundi.md (my guide and task list), CLAUDE.md, docs/PRD.md, docs/architecture.md and docs/PROGRESS.md.
2. Look at the repo structure and the existing backend code (backend/src/*.py, backend/template.yaml) so you understand the data and the API we will consume.
3. Summarise in a few lines: what Saans does, what my tasks are, the API contract (PRD §9), and the rules.md limits (which files you may touch, git rules).
4. Propose a short plan for Task 1 and Task 2, then start building them.

Rules for you (summary; rules.md is the full version and wins if anything differs):
- Only change files in frontend/ and amplify.yml (and tick tasks in docs/PROGRESS.md).
- lib/types.ts must match PRD §9 exactly; if something seems missing, tell me instead of inventing fields.
- Build against mock data until NEXT_PUBLIC_API_URL is set in frontend/.env.local.
- Phone-first (360 px), accessible, AQI colours from PRD §8.1, always show the category text.
- Never touch backend/, CLAUDE.md, rules.md, dundi.md, docs/PRD.md, docs/architecture.md, README.md or git settings. Never run aws/sam commands.
- One branch and one pull request per task (frontend/<nn>-<name>, PR into main). Never commit or push to main, never merge or approve PRs: Jithendra reviews and merges.
- Run npm run lint and npm run build before every commit. Commit small with clear messages, authored by me only: no Co-Authored-By line, no "Generated with" footer, no AI names in commits or PR text. Never force-push, rebase pushed branches or rewrite history; update a branch with git merge origin/main. Stage only frontend/, amplify.yml and docs/PROGRESS.md.
- When a task is ready, push the branch, open the PR with the template filled in, and give me the link.
- Never commit .env.local, URLs, keys or account IDs. Ask me before adding any new library or service.
- Don't build the map until I tell you which library we chose; keep a placeholder in components/Map.tsx.
```

## 6. How Jithendra reviews your PRs

For each PR, Jithendra checks:
1. **Files changed** only touch `frontend/`, `amplify.yml` or your rows in `docs/PROGRESS.md`.
2. No `.env`, URLs, keys or account IDs in the diff.
3. No AI lines in commits or the PR text.
4. `lib/types.ts` still matches PRD §9.
5. Screenshots look right; if Amplify PR previews are on, the preview link works.

Then he either **approves and merges** (using "Create a merge commit", which keeps your commits and authorship) or leaves comments. GitHub deletes the branch automatically after the merge.

## 7. Who to ask
- **Product, API or backend questions:** Jithendra
- **Anything in the PRD that looks wrong:** say so early, because it's cheaper to fix on Friday than on Sunday.
