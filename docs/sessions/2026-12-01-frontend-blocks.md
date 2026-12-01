# Session 2026-12-01 — Movie Night frontend

## Mission

Build the React frontend described in `docs/prd/frontend.md` (approved), one branch per block,
merged by the owner in order. Accessibility and readability for a low-vision laptop user are core
requirements.

## Done

- Block 1 `feat/frontend-foundation` — merged (PR #9). API client, session store, Welcome,
  display settings, app shell, Account, Not found, route error page, test helpers.
- Block 2 `feat/movie-search-and-detail-ui` — merged (PR #10). Search, Movie page, Add to list
  form, MovieCard / Ratings / Providers / TagInput, shadcn Select + Textarea, provider-name trim.
- Block 3 `feat/watchlists-ui` — merged (PR #11). Lists, List page with item actions, Join list,
  StarRating, CopyLink, shadcn RadioGroup.
- Block 4 `feat/tonight-picker-ui` — merged (PR #12). Tonight page, TonightCard, shadcn
  ToggleGroup, `src/lib/tags.ts`, Providers `headingLevel` / `movieTitle`, "Pick for tonight".

## In progress

- Block 5 and code splitting merged (PR #13, #14).
- `feat/password-login` from `main` `207b0c9`, not pushed: `438e200` PRD, `dafd107` API
  (register/login, scrypt, `authAttempts` TTL limits, `trust proxy`), `4b6bdb0` web (Log in /
  Register replace Welcome, Account "Log out").
- `feat/catalogue-landing` from `main` `207b0c9`, not pushed: `5792f0e` PRD, `53c0d52` API
  (`GET /api/catalog`), `5ce8061` web (Browse at `/`, Lists at `/lists`).
- The two branches conflict only in `docs/prd/frontend.md` (branch plan item 6 and the log);
  merged together they pass 316 tests.

## Next steps

1. Owner approves pushing both branches; owner opens the PRs.
2. Whichever merges second: rebase it and resolve `docs/prd/frontend.md` (renumber to 7).
3. Manual check on Vercel: login limit, catalogue rows at 100% and grid at 150%+.

## Decisions made

- React Router data mode: loaders + actions, `useFetcher` for in-page mutations; no `useAsync`,
  no React Query. Pending UI from `useNavigation` / `fetcher.state`.
- shadcn/ui on Base UI (not Radix); `cn` package (not clsx + tailwind-merge);
  `src/styles/shadcn.css` vendored copy of `shadcn/tailwind.css` (no `shadcn` runtime dep);
  system font stack; `next-themes` replaced by our display settings context.
- Session is a `useSyncExternalStore` store (`src/session/store.ts`), guarded by the
  `requireSession` loader (`src/session/guard.ts`), not a React context.
- Each block adds only its own nav item. `/` is now the Lists page (`end` NavLink).
- Item modes (view / edit / watch) are inline in the card, not a Dialog; focus moves to the
  first field on open and back to the opening button (`data-opens`) on close.
- Tonight: filters are a GET form (`list`, `tag`, `runtime`, `any` = no filter); the loader
  fetches movie details per pick with `Promise.allSettled` (a failed detail shows a fallback);
  "Surprise me" reveals the server's random pick, "again" revalidates. Changing the list hides the
  mood chips until submitted (no auto-submit on change).
- Tag filter is links with `?tag=` (`aria-current="true"`), filtered client-side.
- Sonar: `src/styles/shadcn.css` excluded and issues in `src/components/ui/**` ignored
  (`sonar-project.properties`, reason written there). Coverage still measured.
- Block 5: shared `CreateByNameForm` + `createByName` (Lists and Groups), `MembersSection`
  (List and Group), `JoinPage` with an `InviteKind` (list and group join pages are thin
  wrappers), `plural` in `src/lib/format.ts`. Older feed pages load through a loader-only route
  `groups/:id/feed` (`shouldRevalidate: () => false`), appended client-side and de-duplicated
  by id; focus moves to the first new share, or to the feed heading when none are left.
- Share dialog loads groups lazily with `fetcher.load('/groups')` when it opens (not in
  `listLoader`), so the list page makes no extra request. Groups are native checkboxes in a
  fieldset (no shadcn Checkbox). Empty selection returns "Pick at least one group." from
  `listAction` intent `share`.
- Commits: no AI attribution trailers (global rule overrides the system reminder).

## Gotchas

- Global secret scan flags `password: '<12+ chars>'` in staged diffs; keep such strings in
  named constants (no `SKIP_SECRET_SCAN`).
- `git rm` stages immediately: it lands in the next commit even with `git add <other dir>`.

- After `shadcn add`, in the new `src/components/ui/*.tsx` files: replace
  `focus-visible:ring-3 focus-visible:ring-ring/50` with
  `focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring`, drop
  `outline-none` from inputs/triggers, `text-sm`→`text-base`, `text-xs`→`text-sm`, remove
  `md:text-sm`, import `cn` from `@/lib/utils` (CLI writes `"cn"`), and give menu/select items
  `min-h-11` plus `focus:outline-2 focus:-outline-offset-2 focus:outline-ring`. Delete any
  generated component that ends up unused (coverage).
- zsh does not word-split `$VAR`; pass file lists literally.
- `rtk git commit` swallows the exit code: a commit blocked by the pre-commit test hook looks
  successful and its files fall into the next commit. Use plain `git commit` and check output.
- The pre-commit hook tests the working tree, not the commit. Verify each commit in a temporary
  worktree (`git worktree add --detach <scratchpad>/wt <sha>`, symlink `node_modules`, run
  typecheck, lint, format:check, `vitest run --coverage`), then `git worktree remove --force`.
- `rm -rf` is blocked by the guard hook; delete files explicitly.
- axe `landmark-unique`: several cards with "Ratings" / "Stream" regions collide; name them per
  movie with `aria-label` (an sr-only span inside the heading loses its leading space in the
  computed name).
- user-event `setup()` installs its own `navigator.clipboard`; read it with
  `navigator.clipboard.readText()` or spy on it after `renderApp`, never stub before.
- Tests: wait for `document.title` with `waitFor` (set in an effect); Sonner keeps toasts in a
  global store, cleared in `src/test/setup.ts`; after a fetcher action the router revalidates, so
  the last recorded request is a GET, not the POST.
- Base UI menu radio items keep the menu open after selection.
- ESLint `react-hooks/set-state-in-effect`: reset state during render by comparing against the
  last handled result (see `src/pages/movie/AddToListForm.tsx`).
- The SonarQube MCP connector answers "Not authorized"; read PR results from the public API
  `https://sonarcloud.io/api/qualitygates/project_status?projectKey=krealalejo_haufe-movie-night&pullRequest=<n>`
  and `/api/issues/search?componentKeys=...&pullRequest=<n>&resolved=false`.
- `pnpm dev` writes to the database in `.env.local` (possibly Atlas): do not create test data
  without asking.

## Open questions

- The display settings menu (Base UI Menu + Floating UI, ~40 kB gzip) stays in the first load
  on purpose; lazy-loading it would need a placeholder trigger. Revisit only if asked.
