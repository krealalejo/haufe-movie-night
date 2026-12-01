---
slug: redesign-modal-responsive
status: approved
owner: kevin
created: 2026-12-01
approved_by: kevin (2026-12-01)
---

# PRD — Finish the redesign, movie modal, quick add and mobile layout

## Mission

`docs/prd/design-system.md` restyled Browse, Search, Tonight and the app shell. The movie page,
List, Group, Lists, Groups, Log in / Register, Join, Account and Not found still use the old
shadcn layout with the new colours, and a movie without a poster shows an empty grey box outside
Browse. Opening a movie leaves the page the user was on. The app is built for a laptop and gets
cramped on a phone.

**Done when:** every page matches the design system in Night, Matinee and High contrast at 100%
and 200% text; opening a movie from any card shows it in a dialog over the current page; any
movie card can add the movie to one of my lists in two clicks; and every page works at 375px wide
without horizontal page scroll, while `pnpm typecheck`, `pnpm lint`, `pnpm format:check` and
`pnpm test` (axe included) pass.

---

## In Scope

- [x] **Movie dialog.** In-app movie links keep `href="/movies/:id"` (new tab, copy link and
      direct visits still open the full page) but a plain click adds `?movie=:id` to the current
      URL and opens the detail in a dialog over the page. Back, Escape and the close button close
      it; focus returns to the link that opened it. Route loaders do not re-run when only `movie`
      changes. The dialog loads the movie route's loader with a fetcher and its "Add to a list"
      form posts to the movie route's action.
- [x] **Movie detail layout** (shared by page and dialog): poster (or `Poster` fallback) beside
      title, one meta line (year · runtime · genres), rating tiles, provider chips grouped by
      kind, and the add form in a card.
- [x] **Quick add** on `PosterCard` (Browse) and `MovieCard` (Search, Browse grid): a 44px "+"
      button labelled "Add {title} to a list" opens a menu of my lists (loaded on open); choosing
      one adds the movie with no tags or note and toasts "Added {title} to {list}". With no lists
      the menu offers "Create a list".
- [x] **Poster fallback**: the letter fits inside the poster at every size; the scrim band is
      removed. Used by list items and group shares too (no more grey box).
- [x] **Restyle** List (`ListItemCard`, members), Group (`ShareCard`, members), Lists and Groups
      cards, Log in / Register, Join, Account and Not found with the design system's cards,
      eyebrows, meta lines, pills and empty states.
- [x] **Mobile**: on narrow screens the main navigation is one horizontally scrollable row under
      the logo; page padding, cards, forms and dialog go full width; action rows wrap; the movie
      dialog fills the screen below `sm`.
- [x] Tests for the dialog (open, close with back / Escape, add from dialog), quick add and the
      changed markup.

## Out of Scope

- New API endpoints or data.
- Changing copy beyond the quick add strings and the add toast (which now names the movie).
- Restyling shadcn primitives beyond what the layouts need.

## Architecture

- `src/components/MovieLink.tsx`: a `Link` that intercepts unmodified primary clicks and pushes
  `?movie=` with `preventScrollReset` and `state.movieModal = true`.
- `src/components/MovieDialog.tsx`, rendered by `AppShell`, reads `?movie=`, calls
  `fetcher.load('/movies/:id')`, and renders `MovieDetail` from `src/pages/movie/MovieDetail.tsx`.
  Closing goes back when the dialog pushed the entry, otherwise replaces the URL without `movie`.
- `src/router.tsx` wraps every route's `shouldRevalidate` with `ignoreMovieParam`, which skips
  revalidation when the only change between URLs is the `movie` search param.
- `AddToListForm` takes an `action` prop; the quick add menu submits to the same movie action
  with `intent=quick-add`.

## Log

- 2026-12-01 — Written from kevin's request (design review of the remaining pages, quick add,
  movie as a modal, mobile friendly).
- 2026-12-01 — Implemented. Layouts that put a column beside the content (List, Group, movie
  detail) use container queries instead of viewport breakpoints, so at 150–200% text they fall
  back to one column. Verified with Playwright at 1440px and 390px in Night, Matinee and High
  contrast, and at 200% text.
