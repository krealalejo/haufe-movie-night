---
slug: frontend
status: approved
owner: kevin
created: 2026-12-01
approved_by: kevin (2026-12-01)
---

# PRD — Movie Night frontend

## Mission

The API is live on Vercel. It covers identity, movie search with ratings and where to watch,
shared watchlists, the "Tonight" picker, groups with a feed, and account deletion. It has no
interface yet. This PRD covers the React app that makes it usable by the client: someone with
poor eyesight who prefers a laptop screen, who wants to stop losing movies across chats and
tabs, decide what to watch in minutes, and send favourites to the right group of friends.
Accessibility and readability are core requirements, not polish.

**Done when:** on the Vercel URL, with text size at 200% and using only the keyboard, a new user
picks a name, creates a list, opens the invite link in a second browser where a friend adds a
movie, gets a "Tonight" pick filtered by mood and runtime (with its ratings and where to watch
it), marks it watched with a rating, and shares it to a group, where the friend adds it to one
of their own lists from the feed.

---

## In Scope

### Foundation
- [ ] **API client** (`src/api/`): typed functions for every endpoint using `shared/types.ts`,
      bearer token from the session, a typed `ApiError` carrying the API's readable message.
- [ ] **Session**: the member and token kept in `localStorage`. With no session, every route
      redirects to Log in (`/login`, with a link to Register at `/register`) and then continues
      to where the user was going. That includes invite links. Too many failed attempts show the
      API's "try again in N minutes" message.
- [ ] **Display settings**, kept per browser: text size 100 / 125 / 150 / 175 / 200%; theme
      light / dark / high contrast, defaulting to the OS preference; respects
      `prefers-reduced-motion`.
- [ ] **App shell**: skip link, header with the app name, main navigation (Browse, Lists, Tonight, Search,
      Groups, Account) with the current page marked, a display settings control, a `main`
      landmark, page titles that update on every route, and focus moved to the page heading
      after navigation.
- [ ] **Status announcements**: one polite live region for confirmations ("Added to With Sam")
      and an alert role for errors; no browser `alert`/`confirm` dialogs.
- [ ] **Loading, empty and error states** on every screen that fetches data, with a retry
      action on errors.

### Screens
- [ ] **Browse** (`/`): popular movies by genre from `GET /api/catalog`; a "Genres" jump
      navigation to each row's heading; each row scrolls sideways with Previous / Next buttons
      and wraps into a grid on narrow screens and at text sizes of 150% and above.
- [ ] **Lists** (`/lists`): my lists with pending and watched counts; create a list.
- [ ] **List** (`/lists/:id`): members; copy the invite link; filter by mood tag; pending movies
      and a separate watched section; per movie: edit tags and note, mark watched with a 1–5
      rating (or undo), remove, and share to groups (once watched); "Add a movie" opens
      Search with this list preselected; "Pick for tonight" opens Tonight with this list.
- [ ] **Tonight** (`/tonight`): choose a list, a mood tag (from that list's tags) and a maximum
      runtime (90 / 120 / 150 min / any); show up to 3 picks as large cards with all ratings and
      where to watch, plus a "Surprise me" pick; say clearly when nothing matches.
- [ ] **Search** (`/search`): search box; results as cards with poster, year and rating; each
      opens the movie page.
- [ ] **Movie** (`/movies/:tmdbId`): poster, year, runtime, genres, synopsis, every rating,
      where to watch grouped as stream / rent / buy with the provider link and TMDB credit; an
      "Add to list" form (list, mood tags, note).
- [ ] **Groups** (`/groups`): my groups; create a group.
- [ ] **Group** (`/groups/:id`): members; copy the invite link; feed newest first with
      "Load older"; each share shows who shared it, the comment and rating, and has an
      "Add to my list" action.
- [ ] **Share dialog**: from a watched movie, pick one or more groups, add a comment and rating.
- [ ] **Join** (`/join/list/:code`, `/join/group/:code`): preview the name and member count,
      then join and go to it; show a clear message for invalid links.
- [ ] **Account** (`/account`): my name; "Log out" (clears the session on this browser);
      "Delete my account" with an in-page confirmation that says what will be removed.
- [ ] **Not found** page for unknown routes.

### Quality
- [ ] **Readable by default**: 20px base text, line length capped around 70 characters, WCAG
      2.2 AA contrast in every theme (AAA for body text in high contrast), targets at least
      44×44px, visible focus ring that never depends on colour alone.
- [ ] **Responsive**: built for laptop and desktop first; reflows down to 360px wide; usable at
      200% browser zoom without horizontal scrolling (WCAG 1.4.10 reflow).
- [ ] **UI built with Tailwind CSS v4 + shadcn/ui**: shadcn components (built on Base UI) are
      added with its CLI into `src/components/ui/` and adjusted for this app: larger sizes,
      stronger focus rings, a high-contrast theme. Used for Button, Input, Textarea, Label,
      Card, Badge, Dialog, AlertDialog, Select, RadioGroup (star rating), ToggleGroup (mood and
      runtime chips), DropdownMenu (display settings) and Sonner toasts (announcements).
- [ ] **Semantic HTML first**: native `a`, `form`, `label`, `fieldset`/`legend` around the
      components; ARIA only where neither HTML nor Base UI provide it.
- [ ] **Tests**: Vitest + Testing Library + user-event for every component, hook, loader,
      action and page,
      with the API mocked by stubbing `fetch`; an axe check for every page; the global
      coverage gate stays at 80% or more in every category.
- [ ] **Small backend fix**: trim whitespace in TMDB provider names (seen live: "Movistar Plus+
      Ficción Total ").
- [ ] **Bundle size**: every page and its loader/action load on demand through React Router
      `lazy`; React, React DOM and the router go to their own long-cached chunk; no chunk over
      Vite's 500 kB warning.

---

## Out of Scope

- Renaming or deleting lists and groups; leaving a list or group; removing other members.
- Editing a share or the feed after posting; comments or reactions on shares.
- Real-time updates (data refreshes on load and after the user's own actions).
- Offline support, PWA, service worker, push notifications.
- Translations (UI in English), avatars, profile pictures.
- Browser end-to-end tests (Playwright); visual regression tests.
- State or data libraries (Redux, Zustand, React Query, SWR); component libraries other
  than shadcn/ui (no MUI, Chakra, Mantine).
- Animations beyond short transitions that are off under reduced motion.
- A README (the owner will ask for it).
- Any API change except the provider-name trim above.

**Rule:** if something here turns out to be genuinely required, **stop and ask**.

---

## Architecture

**Approach:** React 19 with `react-router` (already installed) in data mode, styled with
Tailwind CSS v4 (Vite plugin, no config file) and components from shadcn/ui. shadcn copies its
components into the repo instead of installing a styled package, and they are built on Base UI
(the shadcn default since July 2026), so keyboard handling, focus trapping and ARIA come built
in while contrast and sizing stay fully under our control. Themes are CSS variables (light,
`.dark`, `.contrast`) as shadcn expects; text size scales the root font size, and since
Tailwind sizes are in `rem`, the whole UI scales with it.
Data loading uses React Router data mode (`createBrowserRouter`): each route has a `loader`
that fetches its data and, where it changes data, an `action` submitted through `<Form>` or
`useFetcher`. The router revalidates loaders after every action, which gives "refresh after
the user's own actions" without a cache library. Pending state comes from `useNavigation` /
`fetcher.state`; errors go to the route `errorElement`, whose retry revalidates. Contexts hold
only the session and the display settings. Rejected: a hand-written `useAsync` hook per page,
which duplicates what the router already does. Rejected: React Query, which would add caching
we don't need for a few screens. Rejected: MUI and similar kits, whose styles are harder to
bend to high contrast and large text. Rejected: Headless UI, which has fewer ready components
and would mean more hand-written UI code. Rejected: Radix primitives, still supported by
shadcn but no longer its default.

**Layout:**

| Path | Purpose |
|------|---------|
| `src/api/` | `client.ts` (fetch wrapper, `ApiError`), `endpoints.ts` (one typed function per endpoint) |
| `src/session/` | Session store (`useSyncExternalStore` over `localStorage`), Log in and Register screens, `requireSession` loader guard |
| `src/settings/` | Display settings context, settings control |
| `src/router.tsx` | `createBrowserRouter` route tree with loaders, actions and error elements |
| `src/hooks/` | `usePageTitle`, `useAnnouncer` |
| `src/components/ui/` | shadcn/ui components (generated by its CLI, then adjusted) |
| `src/components/` | App components: MovieCard, Ratings, Providers, TagInput, StarRating, CopyLink, states (Loading / Empty / Error) |
| `src/lib/utils.ts` | Re-exports `cn()` from shadcn's `cn` package |
| `src/styles/shadcn.css` | Vendored copy of `shadcn/tailwind.css` (variants and keyframes), so the CLI is not a dependency |
| `src/pages/` | One folder per screen, each with its tests |
| `src/index.css` | Tailwind import, theme variables for light / dark / high contrast, base styles |
| `components.json` | shadcn CLI config (Vite, `@/` alias) |
| `src/test/` | Render helper with router and contexts, fetch mock, axe helper |

**Data model:** none. **Contracts:** none; consumes `shared/types.ts` as is.

**Dependencies (need approval):**
- Runtime: `tailwindcss`, `@tailwindcss/vite`, `@base-ui/react`, `class-variance-authority`,
  `cn`, `lucide-react` (icons), `sonner` (toasts), `tw-animate-css` — the set
  shadcn/ui installs for the components listed above.
- Dev: `axe-core` (accessibility checks in tests).
- Tooling: the `shadcn` CLI run through `pnpm dlx` to add components; it is not a dependency.
- Config: a `@/` path alias in `tsconfig.json` and `vite.config.ts`, which shadcn requires.

**Coverage and Sonar for generated code:** the shadcn files in `src/components/ui/` are
vendored code. They stay in coverage and are exercised through the app components and pages
that use them. If a variant we never use pulls a file below the gate, that file is excluded
from coverage with the reason written in `vitest.config.ts` and `sonar-project.properties`,
instead of tests written only for coverage.

**Risk & rollback:** this is the largest block; each branch is a working app on its own and goes
through CI + Sonar + a Vercel preview before merging. Rollback is redeploying the previous
Vercel deployment or reverting the merge commit.

---

## Verification

| # | Check | How | Result |
|---|-------|-----|--------|
| 1 | Types, lint, format | `pnpm typecheck && pnpm lint && pnpm format:check` | |
| 2 | Tests and coverage ≥ 80% | `pnpm test:coverage` | |
| 3 | No axe violations | page tests include `expectNoAxeViolations` | |
| 4 | Keyboard + 200% text | manual run of the Done-when flow on the Vercel preview | |
| 5 | Reflow at 360px and 200% zoom | Chrome device toolbar on the preview | |
| 6 | Sonar quality gate | CI on every PR | |

---

## Branch plan (one block per PR, merged by the owner in order)

1. `feat/frontend-foundation`: Tailwind + shadcn/ui setup, API client, session + Welcome,
   display settings, app shell, themes, test helpers, Not found, Account.
2. `feat/movie-search-and-detail-ui`: Search, Movie page, Add to list form, provider-name trim.
3. `feat/watchlists-ui`: Lists, List page, item actions, Join list.
4. `feat/tonight-picker-ui`: Tonight page.
5. `feat/groups-and-sharing-ui`: Groups, Group feed, Share dialog, Join group, add from feed.
6. `feat/password-login`: register and log in with a password, login limits, Log in and
   Register screens replace Welcome.
7. `feat/catalogue-landing`: Browse page at `/`, Lists moved to `/lists`.

---

## Log

- `2026-12-01` — Drafted after the API was deployed and checked end to end on Vercel.
- `2026-12-01` — Owner chose Tailwind CSS v4 + shadcn/ui instead of hand-written CSS.
- `2026-12-01` — Approved. Owner chose React Router data mode (loaders and actions) over a
  `useAsync` hook, and Base UI over Radix as the shadcn primitives, after a check of current
  React practice.
- `2026-12-01` — Owner chose shadcn's `cn` package over `clsx` + `tailwind-merge`, vendoring
  `shadcn/tailwind.css` instead of depending on the CLI, and the system font stack over Inter.
- `2026-12-01` — Owner added route-level code splitting after the five blocks merged (initial
  JS 650 kB / 205 kB gzip). The display settings menu stays in the first load on purpose: it
  is the control a low-vision user needs first.
- `2026-12-01` — Owner replaced the display-name-only identity with username + password
  login, limited in MongoDB against brute force, in its own branch.
- `2026-12-01` — Owner made a Netflix-style catalogue of popular movies by genre the landing
  page, in its own branch; Lists moved to `/lists`.
