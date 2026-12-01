---
slug: design-system
status: approved
owner: kevin
created: 2026-12-01
approved_by: kevin (2026-12-01)
---

# PRD — Movie Night design system

## Mission

The app ships shadcn's greyscale palette and the system font. The published Movie Night design
system (artifact `MWnxz5C2qXN1GLrFfC7LaC`, `project/tokens.json` synced from `main@7cc290f`)
gives it a brand: the dark auditorium Night theme, marquee amber, curtain red, Bricolage
Grotesque headings and poster-led cards. This PRD applies that design to the existing tokens and
components without losing any of the accessibility the frontend PRD requires.

**Done when:** a first visit with no saved settings opens in Night, and Browse, Lists, Tonight,
Search and Account match the design system's cards in Night, Matinee and High contrast at 100% and
200% text, while `pnpm typecheck`, `pnpm lint` and `pnpm test` (axe included) pass.

---

## In Scope

- [ ] `src/index.css`: `:root` = Matinee, `.dark` = Night, `.contrast` = High contrast, values
      from `tokens.json`; same token names.
- [ ] New colour tokens `primary-ink`, `primary-soft`, `spotlight`, `spotlight-soft`,
      `destructive-soft`, `scrim` in every theme and as `--color-*` in `@theme`.
- [ ] Radii (`sm` 8, `md` 12, `lg` 20, `pill`), shadows (`card`, `lift`, `glow`, none in High
      contrast) and the 4px spacing scale in `@theme`.
- [ ] Night is the default: `DEFAULT_SETTINGS.theme = 'dark'`, and `<html class="dark">` in
      `index.html` so there is no light flash before React applies the settings.
- [ ] Fonts: Bricolage Grotesque 600–800 and Inter 400–700 from Google Fonts (`<link>` with
      preconnect in `index.html`); `--font-heading` and `--font-sans`; `h1`–`h3` use the heading
      face.
- [ ] `Button`: design sizes (44px default), variant colours from the card, new `accent` variant,
      glow on the primary hover. Used on "Surprise me".
- [ ] `Input`: 48px, `radius-sm`, 2px `input` border, `ring` on focus, `destructive` when invalid.
- [ ] `StarRating`: one row of five 44px star radios (native radios, each labelled "N stars"),
      filled up to the hovered or chosen value, value spelled out, "Clear rating" button replaces
      the "No rating" option.
- [ ] Shared poster fallback (`PosterArt`): first letter in the heading face on an amber, red,
      teal or night ground, used by MovieCard, PosterCard and TonightCard.
- [ ] `MovieCard`: card shadow, poster thumbnail, display-face title, facts on one meta line,
      rating badge on `primary-soft`.
- [ ] `PosterCard` (CatalogPage): no box, 2:3 poster with `radius-lg`, rating badge on the
      poster, 4px lift on hover and focus, whole card one stretched link.
- [ ] `NavBar` (AppShell): theme-following mark, "Movie Night" in the heading face, pill nav
      items with the current page filled `primary`. Skip link kept.
- [ ] `TonightCard`: eyebrow ("Tonight's pick" / "Surprise pick"), h1-sized title, tilted poster
      with `shadow-lift`, card `shadow-glow`, tag pills, note with amber rule.
- [ ] `EmptyState` (ticket art, centred) and `ErrorState` (destructive-soft panel).
- [ ] Remove the header "Display" menu (`DisplaySettingsMenu`, and `ui/dropdown-menu.tsx`, which only it
      used). Saved settings in `localStorage` still apply on load; the app no longer offers a
      control to change them. This supersedes the display-settings item of `docs/prd/frontend.md`.
- [ ] Tests updated for changed markup and added for the accent variant and clearing a rating.

---

## Out of Scope

- A `Tag` component and restyling the Browse genre chips, list tags, `TagInput`, `Ratings`,
  `Providers`, `CopyLink`, `MembersSection` and the shadcn dialogs, menus, selects and toasts
  beyond what the new tokens change on their own.
- A `display` hero line on Browse or Tonight.
- Changing the base text size (root stays `125% × text scale`) or any copy.
- New dependencies (fonts are a stylesheet link, not an npm package).

---

## Architecture

- Type tokens are written in `rem` as design px ÷ 16. The root stays at 125%, so every size is the
  design's × 1.25 at 100% (the app's existing low-vision baseline) and scales with the text-size
  setting up to 200%.
- Theme-dependent shadows live in the theme blocks as `--shadow-card-value` etc. and are mapped
  to `--shadow-card` in `@theme inline` (the theme namespace cannot reference itself).
- Spacing tokens equal Tailwind's default 0.25rem steps, so existing utilities are unchanged.
- `StarRating` moves from the Base UI RadioGroup to native radios in a `fieldset`; with nothing
  checked the form sends no `rating` and `parseRating` returns `null`, as "No rating" did. If
  `ui/radio-group.tsx` ends up unused, it is deleted (coverage).
- Motion only through Tailwind transitions; the existing `prefers-reduced-motion` rule removes
  them, and the Tonight poster tilt is `motion-safe:` only.

---

## Verification

- `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test` (axe checks included).
- `pnpm dev:web` (web only; the API dev server writes to the `.env.local` database) checked with
  Playwright in Night, Matinee and High contrast at 100% and 200%: focus outline visible, targets
  ≥ 44px, no horizontal page scroll.

## Log

- 2026-12-01 — Draft written from the design system artifact. Approved by kevin, who added the
  removal of the header "Display" button (removed entirely, not moved).
