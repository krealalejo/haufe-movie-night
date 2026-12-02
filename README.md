# haufe-movie-night

[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=krealalejo_haufe-movie-night&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=krealalejo_haufe-movie-night) [![Coverage](https://sonarcloud.io/api/project_badges/measure?project=krealalejo_haufe-movie-night&metric=coverage)](https://sonarcloud.io/summary/new_code?id=krealalejo_haufe-movie-night)

Movie Night is one place to collect, share and decide on movies, built for a large desktop screen and low vision. Members search TMDB, keep several watchlists with mood tags and notes, invite friends to a list through a link, ask the "Tonight" picker for up to three suggestions filtered by mood and runtime, mark movies watched with a personal rating and share them to friend groups that each have their own feed. Movie details open as a full page or as a dialog over the current page, and show TMDB, IMDb, Rotten Tomatoes and Metacritic ratings plus where to stream in a configurable region. Movie cards have a quick add button that puts a movie on a list without leaving the page. Display settings offer text sizes from 100% to 200% and system, light, dark or high contrast themes, saved in the browser, and animations are turned off when the system asks for reduced motion.

**Stack:** React **19**, React Router **8**, Vite **8**, Tailwind CSS **4**, shadcn/ui on Base UI, GSAP **3**, Express **5**, MongoDB driver **7**, Zod **4**, TypeScript **6**, deployed as a Vercel SPA plus a single serverless API function.

---

## Prerequisites

- **Node.js 22+** (CI uses Node 24)
- **pnpm 12** (pinned in `packageManager`; enable it with `corepack enable`)
- **MongoDB** — a reachable instance or Atlas cluster
- **TMDB API read access token**; an **OMDb API key** is optional
- **Environment variables** — see [Configuration](#configuration).

---

## Quick Start

1. Copy `env.example` to `.env` and set the required variables (the dev API loads `.env`).
2. Install dependencies: `pnpm install`
3. Run the API and the web app together: `pnpm dev`
4. Access the app at `http://localhost:5173` (Vite proxies `/api` to the API on port `3001`).

---

## Commands

| Action | Command |
|--------|---------|
| Install dependencies | `pnpm install` |
| Run API + web (dev) | `pnpm dev` |
| Run API only | `pnpm dev:api` |
| Run web only | `pnpm dev:web` |
| Typecheck (web + server) | `pnpm typecheck` |
| Build for production | `pnpm build` |
| Preview the production build | `pnpm preview` |
| Lint | `pnpm lint` |
| Format / check formatting | `pnpm format` / `pnpm format:check` |
| Unit and integration tests | `pnpm test` |
| Tests in watch mode | `pnpm test:watch` |
| Tests with coverage | `pnpm test:coverage` |
| End-to-end tests (Playwright, manual only) | `pnpm test:e2e` |

### End-to-end tests

A small Playwright suite in `e2e/` is a starting point for browser tests. It covers the log in and register pages, the redirect to log in for member pages and the not found page. It only runs when started by hand: CI and git hooks never run it, and `pnpm test` does not pick it up.

1. Install the Chromium build Playwright uses (once per machine): `pnpm exec playwright install chromium`
2. Run the suite: `pnpm test:e2e`

Playwright starts the Vite dev server on `http://localhost:5173`, or reuses one that is already running. The tested pages do not need the API, MongoDB or `.env`. Settings live in `playwright.config.ts`. Results go to `test-results/`, and the HTML report goes to `playwright-report/` (open it with `pnpm exec playwright show-report`).

---

## Decisions & trade-offs

**What came first.** The brief describes a person, not a feature list, so I started from their problems: movie nights lost to scrolling and re-checking reviews, a list scattered across notes, chats and tabs, friend groups with different tastes, and poor eyesight. The core is the "Tonight" picker (mood + runtime, three ranked picks and a surprise), ratings from TMDB, IMDb, Rotten Tomatoes and Metacritic plus streaming availability on one page, shared lists, and groups with their own feed. Accessibility is treated as a requirement, not polish: 20px base font, text size up to 200%, a high-contrast theme, full keyboard navigation and axe checks in the tests.

**Architecture.**

- **Vite SPA + Express API in one Vercel project** instead of Next.js: the API stays explicit and portable off Vercel, and one deploy serves both.
- **MongoDB**: a list is one document with its items and members embedded, which matches how each screen reads it. Group shares live in their own collection so a feed can grow without bloating the group.
- **TMDB and OMDb are proxied by the API**, so keys never reach the browser. OMDb is optional and the app still works without it.
- **Username and password** (scrypt from `node:crypto`) with an opaque token and one active session per member. That's simpler than OAuth and enough for friends sharing lists.
- **Picker ranking is deterministic** (rating, then oldest added) so suggestions are predictable. Randomness lives only in "surprise me".

**Left out on purpose.** OAuth, password reset, real-time feed updates, recommendation engines, TV series, i18n and offline support. Each is a reasonable next step but not what the brief asks for.

**Time.** About 10 hours over three days, above the 4–8 hour estimate. The core was in place early. The extra time went to password login with rate limits, the catalogue landing page, account deletion, tests and CI with a SonarCloud quality gate.

**Known gaps.** Running locally needs a MongoDB instance and a TMDB token, as there is no Docker Compose setup yet. The deployed app is the quickest way to try it.

### How I used AI

I built this with an AI coding agent (Claude Code), working the way I do day to day: I write and approve a PRD per feature, the agent works on one branch per block, and I review and merge every pull request. The PRDs in [`docs/prd/`](docs/prd/) show the scope I set for each feature and what I kept out. [`docs/sessions/`](docs/sessions/) holds the handoff notes the agent writes when a session's context fills up. Together they show how I plan, scope and review AI-assisted work.

---

## Pages

| Path | Description | Access |
|------|-------------|--------|
| `/login` | Log in with username and password | Public |
| `/register` | Create an account | Public |
| `/` | Catalogue: popular movies grouped by genre | Member |
| `/search` | Search TMDB movies | Member |
| `/movies/:tmdbId` | Movie detail, ratings, streaming providers, add to a list | Member |
| `/lists` | Your watchlists | Member |
| `/lists/:id` | One watchlist: items, tags, watched history, share link | Member |
| `/join/list/:code` | Join a list from an invite link | Member |
| `/tonight` | "Tonight" picker by list, mood and max runtime | Member |
| `/tonight/surprise` | Data only: rerolls the surprise pick without reloading the page | Member |
| `/groups` | Your groups | Member |
| `/groups/:id` | Group members and feed of shared movies | Member |
| `/groups/:id/feed` | Data only: loads older feed entries (`?before=`) | Member |
| `/join/group/:code` | Join a group from an invite link | Member |
| `/account` | Display settings, log out and account deletion | Member |
| `*` | Not found | Public |

Invite links opened without a session go through log in / register and come back. Any page can open a movie in a dialog with the `?movie=<tmdbId>` query parameter.

## Endpoints

All endpoints live under `/api`. **Member** means `Authorization: Bearer <member token>`. A Postman collection is in `docs/postman/`.

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/health` | Health check | Public |
| POST | `/api/auth/register` | Register (rate limited per IP) | Public |
| POST | `/api/auth/login` | Log in and issue a member token (rate limited) | Public |
| GET | `/api/me` | Current member | Member |
| DELETE | `/api/me` | Delete the account and clean up lists, groups and shares | Member |
| GET | `/api/catalog` | Popular movies grouped by genre | Member |
| GET | `/api/movies/search` | Search TMDB | Member |
| GET | `/api/movies/:tmdbId` | Movie detail with ratings and watch providers | Member |
| GET | `/api/lists/invite/:inviteCode` | Preview a list invite | Public |
| GET | `/api/lists` | Member's lists | Member |
| POST | `/api/lists` | Create a list | Member |
| POST | `/api/lists/join` | Join a list with an invite code | Member |
| GET | `/api/lists/:listId` | List with items | Member |
| GET | `/api/lists/:listId/tonight` | "Tonight" suggestions and surprise pick | Member |
| POST | `/api/lists/:listId/items` | Add a movie | Member |
| PATCH | `/api/lists/:listId/items/:tmdbId` | Update tags or note | Member |
| DELETE | `/api/lists/:listId/items/:tmdbId` | Remove a movie | Member |
| POST | `/api/lists/:listId/items/:tmdbId/watched` | Mark watched with a 1–5 rating | Member |
| DELETE | `/api/lists/:listId/items/:tmdbId/watched` | Unmark watched | Member |
| GET | `/api/groups/invite/:inviteCode` | Preview a group invite | Public |
| GET | `/api/groups` | Member's groups | Member |
| POST | `/api/groups` | Create a group | Member |
| POST | `/api/groups/join` | Join a group with an invite code | Member |
| GET | `/api/groups/:groupId` | Group detail | Member |
| GET | `/api/groups/:groupId/feed` | Group feed | Member |
| POST | `/api/shares` | Share a watched movie to groups | Member |

---

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    SPA[React SPA<br/>React Router loaders/actions]
  end
  subgraph Vercel
    Static[Static assets<br/>dist/]
    Fn[Serverless function<br/>api/index.ts → Express app]
  end
  Mongo[(MongoDB)]
  TMDB[TMDB API]
  OMDb[OMDb API]

  SPA -->|GET /| Static
  SPA -->|/api/* + Bearer token| Fn
  Fn --> Mongo
  Fn --> TMDB
  Fn -.->|optional| OMDb
```

**Structure:** the SPA in `src/` loads and mutates data through React Router loaders and actions that call a typed client in `src/api/`. All `/api/*` requests hit one Express app (`server/app.ts`), exposed on Vercel by `api/index.ts` and run locally by `server/dev.ts`. Routers in `server/routes/` handle HTTP and validation (Zod schemas in `server/http/`), delegating to per-domain repositories (`members`, `lists`, `groups`, `memberships`) over MongoDB and to `server/movies/` for TMDB and OMDb, so API keys never reach the browser. Types shared by both sides live in `shared/types.ts`. Server tests run against an in-memory MongoDB.

### Source layout

```
haufe-movie-night/
├── api/index.ts            # Vercel serverless entry
├── server/
│   ├── app.ts              # Express app factory
│   ├── config.ts           # Env validation (Zod)
│   ├── deps.ts             # Wires config, DB and movie service
│   ├── dev.ts              # Local API server
│   ├── db/                 # Mongo client, collections, indexes
│   ├── http/               # Auth, errors, schemas, login attempts
│   ├── routes/             # members, movies, lists, groups
│   ├── members/ lists/ groups/ memberships/
│   ├── movies/             # TMDB + OMDb clients, movie service
│   └── test/               # Test app and in-memory Mongo setup
├── shared/types.ts         # Types shared by API and SPA
├── src/
│   ├── api/                # Fetch client and endpoints
│   ├── components/         # App shell, movie cards, ui/ primitives
│   ├── pages/              # One folder per route
│   ├── session/            # Auth pages, token store, route guard
│   ├── settings/           # Display settings
│   ├── hooks/ lib/
│   ├── router.tsx
│   └── main.tsx
├── e2e/                    # Playwright end-to-end specs (manual only)
├── docs/                   # PRDs, Postman collection
├── playwright.config.ts
├── vercel.json
└── vite.config.ts
```

---

## Configuration

| Variable | Purpose |
|----------|---------|
| `MONGODB_URI` | MongoDB connection string (required) |
| `MONGODB_DB` | Database name (default `movie-night`) |
| `TMDB_TOKEN` | TMDB API read access token (required) |
| `OMDB_API_KEY` | OMDb key for IMDb / Rotten Tomatoes / Metacritic ratings (optional) |
| `WATCH_REGION` | ISO 3166-1 region for streaming providers (default `ES`) |
| `API_PORT` | Local API port used by `pnpm dev:api` and the Vite proxy (default `3001`) |

---

## Deployment

Deployed on **Vercel** using `vercel.json`: Vercel runs `pnpm install --frozen-lockfile` and `pnpm build`, serves `dist/` as a single-page app, and rewrites `/api/*` to the serverless function in `api/index.ts`. Environment variables are set in the Vercel project settings. **GitHub Actions** (`.github/workflows/ci.yml`) runs typecheck, lint, format check, tests with coverage, a build and a SonarCloud scan with a quality gate on every push and pull request to `main`.
