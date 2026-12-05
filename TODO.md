# TODO – Rebuild Hörspiel-Episodenauswahl

Status tracking across sessions. Each phase is done on its own branch off `main` and merged only after approval. Nothing is pushed without asking.

Rollback point: tag `legacy-v1` (the app before the rebuild).

## Phase 0 – Setup (`chore/project-setup`)
- [x] Tag current main as `legacy-v1`
- [x] Add TODO.md (this file)
- [x] Add workflow rules to CLAUDE.md
- [x] `npm install` locally (needed for build/lint of the legacy app)

## Phase 1 – Mockups (no branch)
- [x] 3 visual directions (A Kinosaal, B Fallakte, C Kassettendeck)
- [x] Publish as a private page; user picked A
- [x] Record the chosen direction under "Decisions"
- [x] Work out A: Zufall, Durchsuchen, Folge, Favoriten, Serien – dark, light, Kids variant
- [x] Active bottom tab highlighted with a tinted background pill
- [x] Signature ideas (Kassettenregal, Sendersuchlauf, Große Fragezeichen); user picked 2+3 combined
- [x] User approves the combined Zufall screen (slim dial, big series symbol, grain, square buttons)
- [x] Roll the combined look out to Suchen, Folge, Favoriten, Serien (dark + light) – canvas page "Final"
- [ ] Tweak accent colours: DDF light-mode red not liked yet (currently #D7191F in both modes); Kids #0A6FC2

Design canvas (private): https://claude.ai/artifact/SXwWJr9Q8w4wsBxs8xHVGv

## Phase 2 – Data pipeline (`feat/data-pipeline`)
- [ ] Copy scraper from github.com/marttasch/dreiFragezeichen_episodePicker into `scraper/`
- [ ] Generalize: one config per series (URLs, selectors)
- [ ] New JSON schema per series: stable `id`, real `number`, `type` (Folge/Special/Box), ISO `date`, `age`, `links`, `cover`, `description`
- [ ] Cover resize script → WebP ~600 px
- [ ] Regenerate ddf + ddf-kids
- [ ] Series logos in light + dark variants (current DDF logo has a black background, Kids logo is white-only)
- [ ] Validation script (unique ids, covers exist, Folge 1 = "…und der Super-Papagei")

## Phase 3 – New app scaffold (`feat/rebuild-scaffold`)
- [ ] Replace `src/` with React + TS + Vite + Tailwind + shadcn/ui + Motion + Zustand
- [ ] Series config: accent colour per mode (`accent: { dark, light }`)
- [ ] Series config: signature symbol per series (e.g. "???" for DDF), used as the big background glyph
- [ ] Routes: `/:series`, `/:series/folge/:id`, `/:series/suche`, `/:series/favoriten`
- [ ] Series registry (config per series), store keyed per series
- [ ] `404.html` fallback for deep links on GitHub Pages
- [ ] Real favicon + PWA icons
- [ ] ESLint configured, Vitest set up

## Phase 4 – Screens (one branch each, built to the chosen mockup)
- [ ] `feat/random` – random pick with shuffle animation; pick survives tab changes; closing doesn't reroll
- [ ] `feat/browse-search` – grid/list, search by title, number, year (tab label "Suchen")
- [ ] `feat/episode-detail` – shareable URL, streaming links from series config (incl. Deezer), favorites
- [ ] `feat/series-picker` – per-series accent colour

## Phase 5 – PWA & polish (`feat/pwa`)
- [ ] Runtime cache for covers (offline)
- [ ] Accessibility pass (focus, headings, no nested buttons)
- [ ] Lighthouse check

## Phase 6 – Release prep
- [ ] Update README
- [ ] Daily scraper GitHub Action (`.github/workflows/update-data.yml`, commits to main → deploys)
- [ ] **Ask before pushing** – the first push deploys the rebuild

## Later
- [ ] Heard tracking (mark episodes as heard, random skips them)
- [ ] Random filters (favorites only, number range/era, exclude specials)
- [ ] New series (TKKG, Asterix, …) – ask for data source per series
- [ ] Retire the old repo (dreiFragezeichen_episodePicker)

## Decisions
- 2026-12-05: Rebuild instead of patching; known bugs are fixed by the rebuild.
- 2026-12-05: Stack React + TS + Vite + Tailwind + shadcn/ui (Radix) + Motion + Zustand + vite-plugin-pwa.
- 2026-12-05: Hosting stays GitHub Pages (custom domain, `deploy.yml`).
- 2026-12-05: UI German only.
- 2026-12-05: Scraper moves into this repo, plus a daily Action that commits data.
- 2026-12-05: Covers as resized WebP copies in the repo.
- 2026-12-05: v1 features: random, browse + search, shareable episode links, favorites.
- 2026-12-05: Favorites start fresh (no migration of old favorites).
- 2026-12-05: New series decided later.
- 2026-12-05: Design direction A "Kinosaal" (cover-focused, Space Grotesk headings + Inter body).
- 2026-12-05: Dark + light mode: follows the system by default, manual switch (System / Hell / Dunkel) on the Serien tab.
- 2026-12-05: Per-series look = accent colour + series logo; layout and fonts stay the same. Claude proposes colours, user approves.
- 2026-12-05: Each series has separate accent colours for dark and light mode. Active bottom tab gets a tinted background.
- 2026-12-05: Signature look = ideas 2+3: random pick as a slim radio dial (Sendersuchlauf) + big series symbol, film grain, tilted cover, giant episode number. Buttons square and uppercase Space Grotesk to match.
