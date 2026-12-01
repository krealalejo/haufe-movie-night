---
slug: movie-night
status: approved
owner: kevin
created: 2026-11-28
approved_by: kevin (2026-11-28)
---

# PRD — Movie Night

## Mission

The client keeps their "movies to watch" in their head, on sticky notes, in a chat with a
friend and in browser tabs. Every movie night ends with forty minutes of scrolling and
re-checking reviews instead of watching. They also want to share movies they liked with
different friend groups (sci-fi for office colleagues, silly comedy for high-school friends).
They see poorly and prefer a laptop screen to a phone. We give them one place to collect,
share and decide on movies, built for a large desktop screen and low vision.

**Done when:** a user opens the deployed Vercel URL, creates a list, invites a friend via link
who adds a movie, gets a "tonight" pick filtered by mood and runtime with ratings and
streaming availability shown, marks it watched and shares it to a group, all at 200% zoom
using only the keyboard.

---

## In Scope

- [ ] **Search** movies through a Node API that proxies TMDB (key never reaches the browser).
- [ ] **Movie detail**: poster, year, runtime, genres, synopsis, TMDB rating, IMDb / Rotten
      Tomatoes / Metacritic ratings (OMDb, optional key), and where to stream in a configurable
      region (TMDB watch providers, default `ES`). Replaces "double checking reviews online".
- [ ] **Watchlists**: create several lists ("With my partner", "Rewatch classics", ...). Add a
      movie with optional mood tags (`thriller`, `rewatch`, `light`, ...) and a note on who
      added it and why.
- [ ] **Collaborative lists**: share a list through an invite link; anyone with the link and a
      display name can add, tag and remove movies. Replaces the chat with the friend.
- [ ] **Catalogue**: the landing page after login shows popular TMDB movies grouped by genre
      (one row per genre, about 20 movies each, Netflix-style), served by `GET /api/catalog`.
      Genres that fail or come back empty are left out; the response is cached by the browser
      for an hour.
- [ ] **"Tonight" picker**: choose a list, a mood tag and a max runtime; get up to 3 ranked
      suggestions (by rating, then oldest added) plus a "surprise me" random pick.
- [ ] **Watched + rating**: mark a movie watched with a 1–5 personal rating; it leaves the
      pending view and stays in a "watched" history.
- [ ] **Groups (circles)**: create groups ("Office", "High school") joined by invite link. From
      a watched movie, share it to one or more groups with a short comment. Each group has a
      feed; one click adds a feed item to one of your lists.
- [ ] **Delete my account**: `DELETE /api/me` removes the member, takes them out of every
      list and group, deletes lists and groups left empty (with their shares) and the member's
      own shares; movies they added to lists that still have members are kept.
- [ ] **Identity**: register and log in with a username and a password (scrypt hash from
      `node:crypto`, no new dependency). The username is the display name, unique ignoring case.
      Logging in issues an opaque member token stored in `localStorage` and replaces the
      previous one (one active session per member). Invite links carry an unguessable code;
      opening one without a session goes through log in / register and back.
- [ ] **Login limits**: failed logins are counted in MongoDB (a TTL collection, no new
      dependency): 5 failures per IP and username and 30 per IP in 15 minutes, then `429` with
      `Retry-After`; a successful login clears that IP and username counter. Registration is
      capped at 10 per IP per hour. The client IP comes from `x-forwarded-for` (`trust proxy`).
- [ ] **Responsive**: usable from 360px phones to wide desktop screens; desktop is the
      primary target, layouts reflow with CSS grid/flex and container-friendly components.
- [ ] **Accessibility (core requirement, not polish)**: desktop-first layout, 20px base font,
      in-app text size control (100–200%) and high-contrast theme persisted per browser,
      WCAG 2.2 AA contrast, full keyboard navigation with visible focus, semantic landmarks
      and labels, `prefers-reduced-motion` respected, layout usable at 200% browser zoom.
- [ ] **Deploy**: one Vercel project serving the React build as static files and the Express
      API as a Vercel Function under `/api`; MongoDB Atlas (free M0 cluster, Vercel Marketplace integration).
- [ ] **Run locally with one command**: `npm run dev` (or `docker compose up` for the DB +
      app) documented in README.
- [ ] **Tests**: everything tested. Vitest + Supertest (against `mongodb-memory-server`) for API
      routes and domain logic; Vitest + Testing Library for components, hooks and pages; axe
      checks on main screens. **Coverage thresholds ≥ 80%** for lines, branches, functions and
      statements enforced in `vitest.config.ts`; lcov report for SonarQube.
- [ ] **SonarQube Cloud**: `sonar-project.properties` and a GitHub Actions workflow that runs
      tests with coverage and the Sonar scan on pushes to `main` and on pull requests
      (needs the `SONAR_TOKEN` repo secret, set by the owner).
- [ ] **Atomic commits** following Conventional Commits.

---

## Out of Scope

- Email login, OAuth, password reset, account recovery, changing the username or password.
- A native app or PWA/offline support.
- TV series; only movies.
- Push/email notifications, real-time updates (feeds refresh on load / on action).
- AI recommendations or "movies similar to" engines.
- Comments threads, likes, reactions on group feed items.
- Rate limiting beyond the login limits above, caching layer beyond HTTP cache headers on TMDB proxy responses.
- Admin roles, moderation, kicking members.
- Importing from Letterboxd/IMDb/other services.
- i18n (UI in English).
- README (owner will request it later).

**Rule:** if something here turns out to be genuinely required, **stop and ask**.

---

## Architecture

**Approach:** single repository, single Vercel project. Root is a Vite + React 19 + TypeScript
SPA; `server/` holds an Express app (TypeScript) with routes, validation and a repository
layer; `api/index.ts` exports that Express app as a Vercel Function, and `vercel.json`
rewrites `/api/*` to it and everything else to `index.html`. Locally, Express listens on a
port and Vite proxies `/api`. Rejected: Next.js (the challenge asks for React + Node; a
separate Express backend shows the API design explicitly and stays portable off Vercel).
Storage is MongoDB (owner's choice): a list is one document with its items and members
embedded, which matches how the UI reads it (one query per screen). Rejected: Postgres —
equally valid, but the aggregates here are small and read whole, so documents fit naturally.
The Mongo client is cached at module scope so warm function invocations reuse the connection.

**Layout:**

| Path | Purpose |
|------|---------|
| `src/` | React app: pages (Lists, List, Tonight, Groups, Group, Movie), components, API client, a11y settings context |
| `server/app.ts` | Express app factory (routes, JSON, error handler) |
| `server/routes/*` | `movies`, `lists`, `groups`, `me` |
| `server/services/tmdb.ts`, `omdb.ts` | External API clients |
| `server/domain/*` | Pure logic: picker ranking, invite codes |
| `server/db/*` | Mongo client (cached), index setup, repositories |
| `api/index.ts` | Vercel Function entry |
| `vercel.json` | Rewrites |
| `docker-compose.yml` | Local MongoDB |

**Data model (MongoDB collections):**
- `members { _id, name, usernameKey, passwordHash, tokenHash, createdAt }` — unique index on
  `tokenHash`, unique sparse index on `usernameKey` (members created before passwords have none).
- `authAttempts { _id: key, count, expiresAt }` — TTL index on `expiresAt`.
- `lists { _id, name, inviteCode, memberIds[], items[{ tmdbId, title, poster, year, runtime,
  rating, tags[], note, addedBy, addedAt, watchedAt?, myRating? }] }` — unique index on
  `inviteCode`, index on `memberIds`.
- `groups { _id, name, inviteCode, memberIds[] }` — same indexes as `lists`.
- `shares { _id, groupId, tmdbId, title, poster, comment, sharedBy, sharedAt }` — index on
  `{ groupId, sharedAt: -1 }`. Kept separate from `groups` so the feed can grow unbounded.
Indexes are created idempotently on startup by `server/db/indexes.ts`.

**Contracts:** REST JSON under `/api`, member token in `Authorization: Bearer`. Shapes
validated with zod and shared via `shared/types.ts`.

**Dependencies (need approval):** runtime — `react`, `react-dom`, `react-router`, `express`,
`mongodb` (official driver, no Mongoose: zod already validates input), `zod`. Dev — `vite`, `@vitejs/plugin-react`, `typescript`, `tsx`, `concurrently`,
`vitest`, `@testing-library/react`, `jsdom`, `supertest`, `vitest-axe`, `mongodb-memory-server`, `eslint`, `prettier`.
No UI kit: hand-written CSS with custom properties keeps contrast and sizing under control.

**External accounts the owner provides:** TMDB API read token (free), OMDb key (optional),
Vercel account linked to the GitHub repo, MongoDB Atlas cluster via Vercel Marketplace
(env var `MONGODB_URI`; Atlas network access must allow `0.0.0.0/0` for Vercel Functions). Secrets live
only in Vercel env vars and a git-ignored `.env.local`; `.env.example` lists names only.

**Risk & rollback:** TMDB/OMDb outages → API returns 502 and the UI shows a readable error;
lists still work from stored snapshot data. Cold function start + Atlas connection (~1s) on first request. Rollback =
redeploy previous Vercel deployment.

---

## Verification

| # | Check | How | Result |
|---|-------|-----|--------|
| 1 | Types and build | `npm run typecheck && npm run build` | |
| 2 | Unit + API tests | `npm test` | |
| 3 | A11y | axe tests pass; manual run at 200% zoom keyboard-only | |
| 4 | Local single command | fresh clone → `npm install && npm run dev` with `.env.local` | |
| 5 | Done-when flow | executed by hand on the Vercel URL (two browsers for invite) | |

---

## Commit plan (atomic, Conventional Commits)

1. `chore: scaffold vite react typescript app`
2. `chore: add express api with vercel function entry`
3. `feat(db): add mongodb client, indexes and repositories`
4. `feat(api): add member identity with bearer tokens`
5. `feat(api): proxy tmdb search and movie details`
6. `feat(api): add omdb ratings and watch providers`
7. `feat(api): add watchlists and invite links`
8. `feat(api): add tonight picker`
9. `feat(api): add groups and shared feed`
10. `feat(web): add accessible layout, theme and text size settings`
11. `feat(web): add movie search and detail`
12. `feat(web): add lists and invite flow`
13. `feat(web): add tonight picker page`
14. `feat(web): add groups and feed`
15. `test: add axe accessibility checks`

Each commit includes its own tests and builds on its own. Work happens on short-lived
branches (`chore/...`, `feat/...`) merged into `main` by the owner; Claude never commits to
or pushes `main` and never opens PRs.

---

## Log

- `2026-11-28` — Research: Vercel supports Express as a function alongside a Vite build;
  TMDB is free for
  non-commercial use with attribution and exposes watch providers per region.
- `2026-11-28` — Storage switched from Postgres to MongoDB at the owner's request. API tests run
  against `mongodb-memory-server`, so no external DB is needed to test.
- `2026-11-28` — Approved. Added: responsive layout, ≥80% coverage gate, SonarQube workflow.
  Removed: README (later). Branch-per-area workflow merged into `main` by the owner.
- `2026-12-01` — Added at the owner's request: delete-my-account endpoint, also used as the
  cleanup step of the Postman collection.
