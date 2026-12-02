---
slug: ui-motion-polish
status: done
owner: kevin
created: 2026-12-01
approved_by: kevin (2026-12-01)
---

# PRD — UI polish and motion

## Mission

The design system is applied everywhere, but the app still feels static and form-like: pages
pop in with no transition, loading is a line of text, every page heading shows a thick focus box
after navigating, the mobile navigation is a sideways-scrolling row at the top, and the Tonight
"Surprise me" moment, the app's most fun interaction, has no drama. This PRD adds a motion layer
with GSAP and a handful of layout touches so the app feels modern and easier to use, without
losing any of the low-vision accessibility the frontend PRD requires.

**Done when:** navigating between pages animates the content in, Browse rows and list cards
stagger in, "Surprise me" plays a shuffle-and-reveal, loading shows skeletons, below `md` the
main navigation is a bottom tab bar with icons, and with `prefers-reduced-motion: reduce` none
of it moves, while `pnpm typecheck`, `pnpm lint`, `pnpm format:check` and `pnpm test` (axe
included) pass.

---

## In Scope

- [x] Dependencies: `gsap` and `@gsap/react` (`useGSAP`). Nothing else.
- [x] `src/lib/motion.ts`: registers `useGSAP`, exposes a `reducedMotion()` check and shared
      durations/eases; every animation goes through `gsap.matchMedia` so reduced motion skips it.
- [x] **Page enter**: `AppShell` fades and lifts the outlet content in (≈250 ms) on every
      pathname change. The `?movie=` dialog does not trigger it.
- [x] **Staggered entrance** for Browse poster rows, Lists / Groups cards, Search results and
      list items (short stagger, once per load, not on revalidation).
- [x] **Animated nav indicator**: the current-page pill slides between nav items instead of
      jumping (one absolutely positioned pill moved with GSAP).
- [x] **Header**: translucent background with backdrop blur and a hairline that appears only
      once the page is scrolled.
- [x] **Mobile bottom tab bar** below `md`: the six nav items as icon + label tabs (lucide
      icons), fixed to the bottom with safe-area padding, 44px+ targets; the top header keeps
      only the logo. Main content gets bottom padding so nothing is hidden behind the bar.
- [x] **Heading focus**: the `tabIndex={-1}` page heading that receives focus after navigation
      no longer draws the 3px outline (it is not interactive; focus still moves there for screen
      readers). Interactive elements keep their outline.
- [x] **Skeletons**: `LoadingState` becomes a shimmer skeleton (poster row / card shapes) with
      the same `output` label for screen readers; the shimmer is static under reduced motion.
- [x] **Surprise me**: on click, posters of the candidates shuffle through the card for ~1 s,
      then the pick lands with a small scale-and-glow; the live region announces the pick only
      after the reveal, as today.
- [x] **Browse row controls**: "Previous" / "Next" become 44px round icon buttons with the same
      accessible names; posters get a subtle scale on hover/focus in addition to the lift.
- [x] **Lists / Groups cards**: counts shown as small stat chips ("2 to watch", "1 watched")
      instead of a wrapping sentence; the whole card hovers as one.
- [x] **Quick add / watched feedback**: the "+" button morphs to a check for 1.5 s after a
      successful quick add; marking a movie watched plays a short pop on the card.
- [x] Tests for the bottom tab bar, the heading focus style, the skeleton label and the
      surprise reveal announcing after the animation (GSAP runs with reduced motion in jsdom, so
      tests do not wait on timelines).

---

## Out of Scope

- Any other dependency (no Motion/Framer, Lenis, Lottie, GSAP club plugins beyond what is in
  the free `gsap` package).
- Route-level code changes, new API endpoints or data, new pages.
- Copy changes beyond the stat chips and the tab bar labels (same words as the current nav).
- A Browse hero/featured banner, theme changes, new colours or fonts.
- Restyling shadcn primitives (dialog, select, menu, toasts) beyond the animations above.
- Scroll-triggered parallax or any animation that runs continuously.

---

## Architecture

**Approach:** GSAP through `@gsap/react`'s `useGSAP` hook, scoped to a container ref so
animations clean up on unmount, and wrapped in `gsap.matchMedia('(prefers-reduced-motion:
no-preference)')` so the existing global reduced-motion rule and GSAP agree. GSAP only sets
`opacity`/`transform` from a starting state back to the CSS state, so if JS fails the page is
already in its final, visible state. Rejected alternative: Motion (framer-motion) — more
idiomatic for React layout animations, but the request names GSAP and its timelines suit the
Surprise reveal better.

**Touches:**

| Path | Change |
|---|---|
| `package.json`, `pnpm-lock.yaml` | add `gsap`, `@gsap/react` |
| `src/lib/motion.ts` (new) | registration, reduced-motion helpers, durations |
| `src/components/AppShell.tsx` | page enter, nav indicator, blurred header, bottom tab bar |
| `src/components/PageHeading.tsx` | no outline on programmatic focus |
| `src/components/states.tsx` | skeleton `LoadingState` |
| `src/components/QuickAdd.tsx` | success check morph |
| `src/components/CollectionCard.tsx` | stat chips, stagger target |
| `src/pages/catalog/CatalogPage.tsx` | icon row controls, poster hover, stagger |
| `src/pages/search/SearchPage.tsx`, `src/pages/list/ListPage.tsx`, `ListItemCard.tsx` | stagger, watched pop |
| `src/pages/tonight/TonightPage.tsx` | surprise shuffle timeline |
| tests next to each changed component | updated markup and new cases |

**Risk:** animations hiding content if a timeline is interrupted (mitigated: `from` tweens with
`clearProps`, cleanup via `useGSAP`); the bottom bar covering content at 200% text (verified
with Playwright); bundle size (`gsap` core ≈ 25 kB gzip, loaded with the shell).

**Rollback:** revert the branch; no data or API changes.

---

## Verification

- `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`.
- `pnpm dev:web` with mocked `/api` responses (no writes to the `.env.local` database), checked
  with Playwright at 1440px and 390px, in Night, Matinee and High contrast, at 100% and 200%
  text, and with reduced motion emulated.

## Log

- 2026-12-01 — Draft written from kevin's request (UI feels dated, add GSAP-style animations).
- 2026-12-01 — Approved by kevin. Implemented on `feat/ui-motion-polish`. Reduced motion is checked
  with a `motionAllowed()` helper in each animation instead of `gsap.matchMedia`, so jsdom (no
  `matchMedia`) skips every timeline. The watched pop is the entrance a card plays when it appears
  in the Watched section. Lists and Groups cards put the meta row under the avatar and title so the
  stat chips do not wrap one per line. The six tabs fit at 375px; at 320px or at large text the bar
  scrolls sideways. Found, not fixed (out of scope): the Account page cards overflow at 375px with
  200% text.
