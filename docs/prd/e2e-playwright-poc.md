---
slug: e2e-playwright-poc
status: done
owner: kevin
created: 2026-12-02
approved_by: kevin (2026-12-02)
---

# PRD — Playwright e2e proof of concept

## Mission

The app has unit and integration tests (Vitest) but nothing that drives a real browser. This
PRD adds a small Playwright setup as a proof of concept, covering a few public pages, so a
fuller e2e suite can be grown on top of it later. The suite runs only when started by hand: no
CI job, no git hook and no other automation executes it.

**Done when:** `pnpm test:e2e` starts the Vite dev server, runs the specs in `e2e/` in
Chromium and passes, while `pnpm test` still runs only the Vitest suites and CI is unchanged.

---

## In Scope

- [x] Dev dependency `@playwright/test`. Nothing else.
- [x] `playwright.config.ts`: specs in `e2e/`, Chromium only, `webServer` runs `pnpm dev:web`
      on `http://localhost:5173` and reuses one already running.
- [x] `e2e/auth.spec.ts`: the login page renders, empty submit shows the field errors, the link
      switches to the register page, and opening a member page without a session redirects to
      `/login?next=…`.
- [x] `e2e/not-found.spec.ts`: an unknown public path shows the 404 page and its link.
- [x] `package.json` script `test:e2e` (`playwright test`).
- [x] `.gitignore`, ESLint and Prettier ignore Playwright output folders.
- [x] README: e2e command, one-off browser install, and a note that e2e runs only by hand.

---

## Out of Scope

- Any CI job, GitHub Actions step, git hook or Vercel step that runs e2e.
- Pages that need a session or the API (catalogue, lists, groups, Tonight, account).
- A running API, MongoDB or TMDB during e2e; seeding test data.
- Browsers other than Chromium, visual snapshots, accessibility scans in e2e.
- Extra scripts (`test:e2e:ui`, `test:e2e:headed`) and changes to Vitest or Sonar config.
- Refactoring app code to make it easier to test.

**Rule:** if something here turns out to be genuinely required, **stop and ask**.

---

## Architecture

**Approach:** Playwright starts only the Vite dev server and tests pages that render without
the API, so a run needs no `.env`, database or TMDB token. The rejected alternative was booting
the full stack (`pnpm dev`) against a test database: closer to production, but it needs secrets
and data and is too heavy for a proof of concept.

**Touches:**

| Path | Change |
|------|--------|
| `package.json`, `pnpm-lock.yaml` | `@playwright/test` dev dependency, `test:e2e` script |
| `playwright.config.ts` | New Playwright config |
| `e2e/auth.spec.ts`, `e2e/not-found.spec.ts` | New specs |
| `.gitignore`, `.prettierignore`, `eslint.config.js` | Ignore `test-results/`, `playwright-report/`, `blob-report/` |
| `README.md` | Commands table and a short e2e section |

**Data model:** none. **Contracts:** none.

**Dependencies:** `@playwright/test` (dev). Chromium is downloaded locally with
`pnpm exec playwright install chromium`.

**Risk & rollback:** Vitest only includes `src/**/*.test.*` and `server/**/*.test.ts`, so
`e2e/*.spec.ts` is never picked up by `pnpm test` or CI. CI still lints and format-checks the
new files (static only, nothing runs). Rollback: revert the branch.

---

## Verification

| # | Check | How | Result |
|---|-------|-----|--------|
| 1 | e2e passes | `pnpm test:e2e` | 5 passed |
| 2 | Vitest does not pick up e2e | `vitest list --filesOnly` | 46 files, none in `e2e/` |
| 3 | Static checks | ESLint + Prettier on touched files, `tsc` on `e2e/`, `pnpm typecheck` | pass |
| 4 | CI untouched | `git diff main -- .github` is empty | empty |

---

## Log

- `2026-12-02` — PRD drafted and approved.
- `2026-12-02` — Pinned `@playwright/test` to 1.65.1: 1.65.2 is younger than pnpm's minimum release age and installing it added `minimumReleaseAgeExclude` entries, which would bypass that policy.
- `2026-12-02` — Observed, not fixed (out of scope): opening `/lists` without a session still fires `GET /api/lists`, because React Router runs the child loader in parallel with the `requireSession` redirect.
