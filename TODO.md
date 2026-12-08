# TODO – Rebuild Hörspiel Suchlauf (formerly Hörspiel-Episodenauswahl)

Status tracking across sessions. Each phase is done on its own branch off `main` and merged only after approval. Nothing is pushed without asking.

Rollback point: tag `legacy-v1` (the app before the rebuild).

## ▶ Next session (handover 2026-12-07, review round 1)

State: `main` = live site with 6 series, 5 local commits ahead of origin (TODO merge `5cb0028`; `chore/todo-more-series` is merged, branch deletable). `chore/todo-handover` (`e2ce168`, night handover) is superseded by this section — deletable. Nothing pushed.

Review round 1 done (owner checked on his phone, decisions recorded below under "Review fixes"). All work is stacked; after approval merge `--no-ff` in this order:

1. `feat/series-minions-gru` → 2. `feat/series-wickie` → 3. `feat/series-asterix` (tip `edb3bd4` already includes the approved Fünf Freunde outline merge) → 4. `fix/series-card-collage` → 5. `fix/drei-ausrufezeichen-backdrop` → 6. `fix/wickie-no-dates` → 7. `feat/fuenf-freunde-accent` → 8. `feat/asterix-look` (current tip)
9. Independent, off `main`: `chore/ddf-strip-inhalt` (data-only, one line: ddf-115 loses "Inhalt: "). When merging it, drop the now-stale "Inhalt:" row in `scraper/README.md` → "Known gaps".
10. Push after approval (deploys the 9-series Serien picker with the new looks).

Screenshots: `~/Schreibtisch/suchlauf-review/` (night shots) + `~/Schreibtisch/suchlauf-review/review1|review2/` (round-1 fixes; originals in `/tmp/opencode/review1|2/`, scratch scripts outside those). Phone checks: dev server on the stack tip, `npm run dev -- --host 0.0.0.0 --port 3000` → `http://192.168.0.188:3000`.

Flags from round 1 still to confirm:
- Backdrop glyph-fit removed the "bleed off the right edge" look for **all** series (DDF ~20% smaller, ends at the edge) — inherent to "every glyph must be visible".
- Asterix light-mode backdrop scrim 70% (warm-grey wash; 60% more poster, 85% more subtle) + header logo on-light in official red (alternative: dark ink + red asterisk).
- Asterix group `klassiker` (proposed, unconfirmed).
- Minions Folge 7 without Spotify/YouTube links (data gap, tracked in Known gaps).

Still open afterwards: data gaps of all series (`scraper/README.md` → "Known gaps"), Phase 5 (PWA & polish), "Later" ideas.

Scraper tips: play-europa smart links (`*.lnk.to`) rate-limit after ~80 requests in a row → use `--delay 1.0`; full scrapes go to a scratch folder (`--out`), then `catalog.py --raw`, copy into `scraper/raw/`, `build.py`, `validate.py`. Screenshots: headless Chromium (playwright-core) against the LAN dev server (`npx vite --host 0.0.0.0 --port 3001`). New source: kassettenkiste.de (Asterix) – small hobby site, use `--delay 1.0`.

## Review fixes (2026-12-07, stacked branches off `feat/series-asterix`)
- [x] `fix/series-card-collage` – Serien poster cards: `collageEpisodes` now cycles covers through all 15 slots when a series has fewer regular covers (Minions & Gru has 7), so the tilted collage fills the card background. Series with enough covers pick exactly the same covers as before (verified pixel-identical DDF card). Screenshots: `/tmp/opencode/review1/collage/` (minions before/after, ddf after control).
- [x] `fix/drei-ausrufezeichen-backdrop` – `SymbolBackdrop` glyphs were anchored 70px past the app column, clipping the last glyph away (only two "!" of Die drei !!! visible on Folge; TKKG's "T" was fully cut). The glyph row now sits inside the column and is scaled down around its right edge (measured, re-fit after font load/resize) so every symbol fits: "!!!", "???", TKKG, M&G, HEX, W, 5, * all fully visible on Zufall + Folge at 360/412/1000px (54 page checks). Single-glyph symbols keep their size, wide ones shrink to fit. Screenshots: `/tmp/opencode/review1/backdrop/` (three-! Folge before/after + Zufall, DDF + TKKG after).
- [x] `fix/wickie-no-dates` – Wickie: all 15 episodes get `date: null` (owner decision 2026-12-07): the fontana years (`YYYY-01-01`) went away — a year-only fact showed up as a made-up "01.01.1974" in the Folge meta line. `scraper/manual/wickie.json` cleared, rebuilt (`build.py --series wickie`), validate shows the expected 15 "no date" warnings (tracked, fine). Meta line shows "FOLGE N" only, no year anywhere. Kids group confirmed, unchanged.
- [x] `feat/fuenf-freunde-accent` – Fünf Freunde accent → old sepia/amber (owner decision 2026-12-07, was lime/green): dark `#D9A24B` (bright amber, dark ink via `--on-accent`), light `#87571F` (sepia brown). Aged-paper, vintage case-file feel for the detective series; clearly browner than TKKG's gold `#FED915`, no clash with Hedda's magenta. Wordmark highlight "Fünf" follows the accent automatically (verified). Screenshots (dark + light): `/tmp/opencode/review2/fuenf-freunde/` (`zufall-*`, `serien-*` incl. card close-ups).
- [x] `feat/asterix-look` – Asterix look (owner decisions 2026-12-07, stacked on the accent branch):
  - **Accent** → gaulish forest green (was the third yellow): dark `#3E9B4F` (lively, dark ink via `--on-accent`), light `#2E6B3E`. Distinct from Wickie's nordic blue; the yellow lives on in the backdrop and header logo. Covered by `onAccentFor` tests.
  - **Backdrop** – new config option `backdrop: { type: 'image', src }` on `SeriesConfig` (`src/types/Series.ts`): when set, Zufall + Folge show the image blurred + scrimmed instead of the giant glyph (`SeriesBackdrop` picks, new `BackdropImage`). All other series unchanged (DDF control screenshot). For Asterix: the official German lettering as a public-domain vector (Wikimedia Commons `File:AsterixDeutsch.svg`, render committed as `scraper/logos/asterix-lettering.png`) — recoloured to the album yellow `#FFC61E`, ® mark cut away, red asterisk `#E2001A` drawn after the X, on a black band (`scraper/asterix_logo.py` → `public/series/asterix/backdrop.png`, 1500×477, ~50 KB, **not precached** — vite precaches only `series/*/logo-*.png`). Rendered blurred (64 px) + scrim (`bg-bg/70` light / `45` dark), `object-right` so the X + asterisk stay in view; text contrast checked (dark ≥ 10:1, light ≥ 5:1).
  - **Header/Serien logo** – the same lettering now also serves as the header `logo` (was a wordmark fully in accent): `logo-on-dark.png` = yellow letters + red asterisk, `logo-on-light.png` = the official red lettering (on-light alternative not taken: dark ink + red asterisk, like logos.py treats coloured logos). Precached like the other series' logos. Flagged for review.
  - Screenshots (dark + light): `/tmp/opencode/review2/asterix/` (`zufall-*`, `folge-1-*`, `serien-*` incl. card close-ups, `ddf-zufall-control-*`).

- [x] `feat/text-logos` (stacked on `feat/asterix-look`, owner request 2026-12-08): Asterix logo = word only (asterisk removed in `scraper/asterix_logo.py`). New backdrop mode `backdrop: { type: 'logo' }`: the theme's logo unblurred at the top of Zufall/Folge (faded 40–45%). Wickie (Luckiest Guy, Apache 2.0) + Hedda Hex (Griffy, OFL) get own text logos (`scraper/text_logos.py`, fonts + licences in `scraper/fonts/`), used for header, Serien card and backdrop. `public/series/asterix/backdrop.png` is now unused (delete? ask owner).
  - Round 2 (owner, 2026-12-08): Wickie logo + accent → cover amber (`#E8820C` dark / `#A35400` light, dark outline on the logo; close to Fünf Freunde's `#D9A24B` — flag). Hedda Hex logo: "Hedda" lila + "Hex" cyan with dark outline like the cover (accent stays magenta). Fünf Freunde: official "Enid Blyton / Fünf Freunde" lettering keyed out of play-europa's 300 px series tile (`scraper/logos/fuenf-freunde-kachel.jpg`, 4x upscaled, slightly soft) as header/Serien logo; backdrop stays the "5".
  - Round 3 (owner, 2026-12-08): Fünf Freunde accent → sea teal (`#35B5A8` dark / `#1F6F68` light; amber was too close to Wickie). Sharper Fünf Freunde logo: lettering mask keyed from the 1500 px covers of Folge 171–173 (per-pixel min, `scraper/logos/fuenf-freunde-lettering.png`, replaces the 300 px tile). Hedda Hex accent → logo lila (`#B05CD6` dark, dark ink / `#7B2E9E` light; near Die drei !!!'s purple — flag).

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
- [x] Copy scraper from github.com/marttasch/dreiFragezeichen_episodePicker into `scraper/` (original kept in git history, commit 8e2db00)
- [x] Generalize: one config per series (`scraper/config.py`)
- [x] New JSON schema per series (`public/series/<id>/episodes.json`): stable `id`, real `number`, `type` (regular/special/box), ISO `date`, `age`, `links`, `cover`, `description`, `pageLink`
- [x] Cover resize → WebP 600 px (72 MB → ~16 MB)
- [x] Regenerate ddf + ddf-kids from the old repo's JSON (offline)
- [x] Series logos in light + dark variants (`logo-on-dark.png`, `logo-on-light.png`)
- [x] Validation script (`scraper/validate.py`)
- [x] Full test scrape of both websites; scraper fixed (full titles via og:title, 404s no longer abort, episodes dropped from the website are kept)
- [x] Specials: only real Hörspiel specials kept (format variants, readings, planetarium, cinema tie-ins excluded)
- [x] Manual-entry mechanism (`scraper/manual/<series>.json`)
- [x] Missing covers fetched; all entries have covers
- Result: DDF 240 regular (1–241), 26 specials, 5 boxes; Kids 102 regular, 12 specials

## Phase 3 – New app scaffold (`feat/rebuild-scaffold`)
- [x] Replace `src/` with React + TS + Vite + Tailwind + shadcn/ui + Motion + Zustand (legacy `src/`, `public/data`, `public/assets` removed)
- [x] Series config: accent colour per mode (`accent: { dark, light }`)
- [x] Series config: signature symbol per series (e.g. "???" for DDF), used as the big background glyph
- [x] Routes: `/`, `/serien`, `/:series`, `/:series/suchen`, `/:series/favoriten`, `/:series/folge/:number`, `/:series/special/:slug`
- [x] Series registry (config per series), store keyed per series
- [x] `404.html` fallback for deep links on GitHub Pages
- [x] Real favicon + PWA icons
- [x] ESLint configured, Vitest set up
- [x] Theme (System / Hell / Dunkel), design tokens, fonts, grain, bottom tab bar in final look
- Screens are placeholders (heading + episode count / plain lists) until phase 4

## Phase 4 – Screens (one branch each, built to the chosen mockup)
- [x] `feat/random` – random pick with shuffle animation; pick survives tab changes; closing doesn't reroll
  - Store version 2: `picked` and `pickHistory` (last 10 per series) persisted, v1 migrated
  - Scan = one smooth move to the target, slight overshoot, fine-tune before stopping; 1.5–2.2 s by distance (Motion); reduced motion jumps; auto-scan on first open or when the saved pick is gone
  - Heart (favourite) button top right, 48 px, accent colour, pop on add; no series-switch button in the header
  - Confirmed: 3-digit numbers may overlap the cover; short platform labels (icons maybe later); big "???" in logo colours
- [x] `feat/random-description` – Zufall shows the episode description below the streaming links (6 lines + "Mehr lesen", `Description` takes `lines`) (user)
- [x] `feat/episode-nav-bottom` – Folge: ‹ prev · Offizielle Seite · next › row pinned above the tab bar (sticky, glass + hairline) (user)
- [x] `feat/random-share` – Zufall: share button next to the heart (shares `/<series>/folge/<n>`), "Offizielle Seite" link below the description, bigger series logo (max 180×44 px); SUCHLAUF STARTEN button uses a radio icon (`RadioIcon`, 28 px) (user)
- [x] `feat/episode-scroll-description` – Folge uses the Zufall layout: description below the streaming links in the same scroll field, nav row on the tab bar; "Mehr lesen" toggle removed everywhere (user)
- [x] Zufall description: no collapse toggle; whole text in a scroll field between streaming links and tab bar (page sized to the viewport) (user)
- [x] `feat/random-more-info` – official page link moved to the end of the Zufall description as "Mehr Infos" (hidden by the clamp until "Mehr lesen"); tab renamed ZUFALL → SUCHLAUF with the radio icon; Mehr Infos in text colour + external-link icon; "Mehr lesen" restyled: fading cut-off text, centred label + chevron between hairlines (user)
- [x] `fix/doubled-title-prefix` – Folge 235 title ("Die drei ??? - Die drei ??? und das Fantasmofon"); validate.py flags titles starting with the series name
- [x] `feat/browse-search` – Suchen
  - Type filter ALLE · FOLGEN · SPECIALS (specials incl. boxes; hidden when a series has none), no era chips
  - Sort newest first (default) / oldest first via toggle; search matches title, number, year (accents/case ignored, every word must match)
  - 2-column cover grid with "FOLGE 47 · 1989" labels (year added on request), heading + search field pinned while scrolling (user); state in the URL (`?q=&typ=&sort=`), scroll position restored when going back (`ScrollRestoration`)
- [x] `feat/episode-detail` – Folge
  - Tilted cover + giant number and big series symbol backdrop, all like Zufall (user); label `FOLGE 47 · 24.11.1989 · AB 8` (age omitted when unknown)
  - Header: back (history back inside the app, else Suchen), share (system share sheet, else copy link), heart (`FavoriteButton`, shared with Zufall)
  - Description cut to 8 lines with "Mehr lesen" (only when longer); streaming links; ‹ prev · Offizielle Seite · next › by number (gaps skipped, none for specials)
- [x] `feat/favorites` – Favoriten
  - List as in the mockup (64 px cover, `FOLGE 147 · 2011`, title, filled heart to remove), last added first, ids missing from the data skipped
  - Removing shows "Folge 147 entfernt · RÜCKGÄNGIG" for 5 s; undo puts it back at its old position (`restoreFavorite`, no store version bump)
  - Empty state: hint + ZUM SUCHLAUF / FOLGEN DURCHSUCHEN (button renamed from ZUM ZUFALL, user)
  - Rows: opacity fade, ease-in-out, never clipped. Remove: fade out (0.35 s), then the gap closes; undo: gap opens, then fade in (Motion, reduced motion: instant) (user)
  - Episodes opened from Favoriten keep the FAVORITEN tab active, also on prev/next (router state `from: 'favoriten'`) (user)
- [x] `feat/series-picker` – Serien
  - Poster cards: tilted cover collage (15 regular covers spread over the numbering, newest first) behind a dark scrim, logo, name, "240 Folgen · 31 Specials" from the loaded data (user picked collage)
  - Active series: accent bar at the card bottom + "AKTIV" tag only, no coloured border (user)
  - Darstellung pinned to the bottom of the page, above it a subtle hairline divider (user)
  - `loadEpisodes`/`useEpisodes` option `keepIfNotCurrent`, so the picker loads every series' data

## Phase 4b – UI round 2 (user feedback 2026-12-06, plan: stacked branches, merged together)
- [x] `feat/compact-episode` – Zufall + Folge share `EpisodeHero` (cover, number, meta, title); `--cover` 132–188px, title 26px max 2 lines; Zufall tuner + scan button in one compact row (button: radio icon + 2-line "SUCHLAUF STARTEN"). Description at 412×780: 113 → 252px
- [x] `feat/streaming-icons` – streaming links as icon + label chips (h-9), one horizontally scrollable row, right edge fades while more are hidden; brand glyphs from Simple Icons (CC0, `src/components/icons/platforms.tsx`), Amazon Music (not in Simple Icons) = music note, Hörspielplayer = headphones
- [x] `feat/random-back` – ‹ button ("Vorherige Folge") left of the dial steps back through the stored picks (store action `stepBackPick`, no version bump); needle sweeps back like a scan
- [x] `feat/more-info-in-description` – "Mehr Infos" centred below the description (inside the scroll field) on Zufall + Folge; Folge bottom row prev/next only
- [x] `feat/favorites-rows` – 96px covers + 2-line description (aria-hidden, not part of the link name) in Favoriten rows
- [x] `feat/list-headers` – `--page-top` = just below the status bar on every page; `PageHeading` has a 48px top row (level with the Zufall/Folge logo row) holding the series logo (`SeriesLogo`) on Suchen/Favoriten or the text eyebrow on Serien/404; heading 34px
- [x] `feat/cover-crossfade` – new cover fades in on top of the old one once loaded (0.45 s, Motion `AnimatePresence`), old one dropped afterwards; no more flicker on Suchlauf and prev/next
- [x] `fix/cover-number-z` – giant number + FOLGE label above the covers again (`z-[2]`; covers use z 0/1 for the cross-fade) (user)
- [x] `feat/dial-drag` – tune by hand: drag or tap the dial (needle + number follow live), on release it settles on the nearest episode (`nearestByNumber`, gaps skipped) and is stored like a pick (history, back button). Dial is a `role="slider"`: ←/→ neighbour episode, PageUp/Down ±10, Home/End (user)
- [x] `fix/dial-needle-overlap` – the needle layer (full dial width, shifted right) covered the scan button once the needle was past the middle: taps on SUCHLAUF tuned the dial to the last episode. Needle layer is `pointer-events-none` now (user)
- [x] `feat/hero-size` – `--cover: clamp(132px, 100dvh - 530px, 228px)`: cover grows back up to 228px as long as the description keeps ~150 CSS px (measured 412×640…915)
- [x] `feat/favorites-bigger` – Favoriten cards: 128px cover, 19px Space Grotesk title, 3-line description, heart in the top-right corner
- [x] `feat/app-icon-name` – new app icon "Suchlauf" (red retro radio, wide tuning scale + red needle, speaker + knob; picked from 5 concepts + 3 variants, user); app renamed "Hörspiel Suchlauf" (short name "Suchlauf"); localStorage key unchanged
- [x] `fix/favorites-sticky-header` – Favoriten header pinned like Suchen (shared `StickyPageHeader`: sentinel + sticky header covering <main>'s top padding, hairline when stuck) (user)

## Phase 4c – More series (plan agreed 2026-12-06)
Sources: own series site where usable (tkkg.de), else play-europa.de product lists (number, title, description, cover; detail pages there are broken) enriched via Deezer + Apple APIs (date, links). TKKG short links (lnk.to) resolved into per-platform links.
- [x] `feat/series-groups` – `SeriesConfig.group` (`klassiker` | `kids`), Serien shows a section per group (Klassiker: DDF, TKKG, Die drei !!!, Fünf Freunde; Kids: DDF Kids, Hedda Hex, Wickie); `Episode.date` may be `null` (sorted newest, no year shown, validate warns)
- [x] `feat/scraper-sources` – scraper split into sources (`sources/ddf_site.py` unchanged DDF code, `tkkg_site.py`, `play_europa.py`), `catalog.py` fills dates/links/missing numbers from Deezer + Apple (artist ids in config; TKKG 1–99 = "TKKG Retro-Archiv" artist); configs for tkkg, drei-ausrufezeichen, fuenf-freunde, hedda-hex, wickie (classic). DDF incremental scrape output byte-identical
- [x] `feat/series-hedda-hex` – Hedda Hex (Kids, 31 episodes, accent magenta `#C02C86`/`#B0237A`, symbol HEX); optional `logo` (wordmark fallback in `SeriesLogo`), `symbolColors` (DDF logo colours vs. accent backdrop); catalog skips numbers more than `MAX_AHEAD` (3) above the site's highest (Deezer files a foreign "Folge 44" under Hedda Hex); play-europa keeps double-episode titles ("Titel: …")
- [x] `feat/series-group-headings` – Serien group headings more present (15px label, accent tick, hairline)
- [x] `feat/play-europa-smartlinks` – play-europa detail pages work again: "Jetzt anhören" smart link resolved (Spotify, Amazon, YouTube Music …), detail page = "Mehr Infos"; smart link resolving shared in `common.py` (also TKKG), tracking/affiliate params stripped. Hedda Hex rebuilt (Spotify 28/31: Folge 5 links only the artist, 21 and 27 have no smart link)
- [x] `feat/series-tkkg` – TKKG (Klassiker; official logo from tkkg.de in `scraper/logos/`; accent yellow `#FED915` dark / navy `#0A2D73` light, `--on-accent` automatic; symbol TKKG). Data: tkkg.de (100+) + play-europa Retro-Archiv (1–99) via new `extra_sources`; Adventskalender, Neuaufnahme, Live-Album = specials (`special_title_patterns`); 500 Kinofilm excluded. Gaps: 19, 20, 37
- [x] `feat/series-drei-ausrufezeichen` – Die drei !!! (Klassiker, 100 regular + 12 specials; logo cut from play-europa's header, `logos.py` threshold per source; accent purple `#9D6FD6` dark / `#582885` light; symbol !!!). Year-numbered Adventskalender = specials, Kinofilm (500) and "California (EP)" excluded; catalog finds dates of specials by title; 82, 84, 85, 87, 89 from the catalog (not on play-europa, no description)
- [x] `feat/series-fuenf-freunde` – Fünf Freunde (Klassiker, 173 regular + 1 special + 1 box; wordmark with "Fünf" in accent via `wordmarkHighlight`; accent lime `#9CCB2C` dark / green `#3D7A16` light; symbol 5, a single glyph is filled). Catalog searches Apple by title for numbers the capped artist lookup misses (Folge 8); "Hörspiel zum Film" excluded; smart link hrefs trimmed; build strips a leading "Inhalt" from descriptions. Gaps: Folge 10 without date; 49, 51, 81, 136, 151, 153 without description
- [x] `feat/series-minions-gru` – Minions & Gru (Kids, 7 regular 2010–2026, accent minion yellow `#FFE23E` dark / ochre `#9A7B00` light, symbol `M&G`, wordmark with "Minions" in accent). Entries by hand in `scraper/manual/` (no website lists these releases): dates/links/covers from the Deezer + Apple APIs and the label pages (Karussell product page = "Mehr Infos", Edel Kids for "Minions & Monster"); catalog.py can't enrich them (album titles are unnumbered and "Kinofilm" is globally excluded from number matching), so the manual entries carry everything. Descriptions condensed from the label blurbs (Karussell/Universal, RTL+), which do exist after all – nothing invented beyond them. Titles use the official film style (en-dash); Folge 5 is the release title "Minions 2 – Auf der Suche nach dem Mini-Boss" (TODO shorthand was "Minions 2"). Age 6 everywhere (label "ab 06 Jahren", films FSK 6). Gaps: no Spotify/YouTube for Folge 7 "Minions & Monster" (Edel Kids release, no smart link, direct album URLs not found)
- [x] `feat/series-wickie` – Wickie (Kids, 15 regular, 0 specials): only the classic 1974–79 TV-Szenen-Hörspiele; play-europa lists the CGI remake with the same numbers 1–12 (its titles end in "(CGI)") → new per-series `exclude_title_patterns` in config.py, which also drop regular episodes (verified standalone: 12 CGI + Kinofilm excluded, exactly 15 classics remain; all 15 classic smart links are `EUROPA.lnk.to/cwickie<N>LW`). Catalog dates disabled (`catalog.dates: false`: Deezer has uniform 2015 re-release dates, Apple placeholder junk); dates by hand in `scraper/manual/wickie.json` ~~(Folgen 1–6 original fontana LP years, CD content = LP content exactly, hoerspielforscher.de: 1974–1976; Folgen 7–15 `null`)~~ — **removed again** (`fix/wickie-no-dates`, decision 2026-12-07: all 15 `date: null`, a year-only fact showed up as a made-up "01.01.1974" in the meta line). Descriptions (none on play-europa): 15 hand-written summaries from the TV episode guide (rogersandega.lima-city.de/wickie.html), CD contents verified via the Deezer tracklists. Accent nordic sea blue `#4FA8C9` dark (dark ink via `--on-accent`) / deep teal `#0F5F7A` light, from the classic cover art; symbol `W` (single filled glyph), wordmark with "W" in accent. Flagged decisions for review (screenshots in `/tmp/opencode/wickie/`):
  - **Group `kids`** as planned in Phase 4c, but the classic series is from the 1970s → maybe `klassiker` instead
  - **Name "Wickie"** (not "Wickie und die starken Männer"): the 26 px header wordmark and the truncating Serien card can't take 29 characters; Minions & Gru set the short-name precedent
  - ~~**Dates `YYYY-01-01`**~~ → resolved 2026-12-07: no dates, all 15 `date: null` (`fix/wickie-no-dates`)
  - Accent/symbol are proposals (alternative: viking rust red); no clean logo exists (play-europa has only CGI-era character art)
  - Gaps: no dates anywhere (by decision), no age ratings (no source has them), links are Spotify/Apple/Amazon/Deezer/YouTube only (no Hörspielplayer)
- [x] `feat/series-asterix` – Asterix (Klassiker, 41 regular + 1 special): kassettenkiste.de as the first non-publisher source (`sources/kassettenkiste.py`: list rows + detail pages with "Erschienen" dates and provider links; the amzn.to/audible buttons are identical series-level placeholders on every page and are dropped; the Sonderfolgen page is scraped first, so incremental runs never stop before reaching a new special). Numbering = German Ehapa album order 1:1, no gaps; dates are the 1997–99 CD re-releases (kassettenkiste). Catalog (Deezer 64859, Apple 29282350) fills the Apple links everywhere and Folge 41's Deezer link (kassettenkiste lists only placeholders there, and its generic Deezer/Amazon-Music-landing links are dropped by the source). Descriptions: 42 hand-written summaries from the German Wikipedia album articles ("Handlung" sections), matched by title — the navbox is ordered by FRENCH numbering, which differs from the German/Hörspiel order for bands 2–7; they live in `manual/asterix.json` together with the scraped data (Wickie pattern), which also fixes "Die weisse Iris" → "Die weiße Iris" and adds the special's Apple link (unnumbered, so the catalog can't). The unnumbered special "Der goldene Hinkelstein" becomes `type: special` via its "Sonderfolge" label (route `/asterix/special/der-goldene-hinkelstein`); manual entries now also replace scraped ones by page (`episode_key` in build.py), since specials have no number to match. Asterix yellow accent, `*` symbol, wordmark fully in accent, group klassiker. Flagged decisions for review (screenshots in `/tmp/opencode/asterix/`):
  - **Group `klassiker`**: proposal (1969-era classics between TKKG and Fünf Freunde); kassettenkiste itself files the series under "Abenteuer", so `kids` would also be defensible
  - **Accent yellow is the third yellow** (TKKG gold, Minions yellow; TKKG sits in the same Klassiker section); alternatives: gaulish red (taken by DDF), Asterix orange
  - **Symbol `*`** (Astérix ← astérisque, the name-giving pun; single filled glyph in the backdrop); alternatives: "AX", a bitmap logo if a clean source turns up (kassettenkiste has only cover art)
  - **Wordmark fully in accent** (the name in Asterix yellow like the album lettering); every other series highlights only a part of the name
  - Gaps: Folge 41 without Amazon Music (placeholder on kassettenkiste, no catalog source for Amazon links), `age` always null (no source has ratings), no YouTube Music anywhere
- [ ] More series (requested 2026-12-06, researched the same day):
  - [x] "Minions & Gru": the 7 Original-Hörspiele zum Kinofilm in release order: Ich – Einfach unverbesserlich 1–4 (2010, 2013, 2017, 2024), Minions (2015), Minions 2 (2022), Minions & Monster (2026). Not a Europa series, no website with an episode list: entries by hand in `scraper/manual/`, dates/links/covers from Deezer + Apple (artists "Minions", "Ich - Einfach unverbesserlich"; filter "Original-Hörspiel zum Kinofilm"), description = a short summary of the film's premise written by hand, nothing invented beyond the film's known plot (decision 2026-12-06; no source has texts). Group probably Kids
  - Open design decisions of `feat/series-minions-gru` (review via the screenshots in `/tmp/opencode/minions-gru/`):
    - Group `kids` is a proposal (TODO said "probably Kids")
    - Accent/symbol/wordmark are proposals: minion yellow + `M&G` glyph + "Minions" highlighted; alternatives: minion-overalls blue, a filled "G", or a real bitmap logo if a clean source turns up (wordmark fallback for now)
    - Yellow is close to TKKG's gold (different groups, but the cards sit side by side on Serien)
  - School of Talents: dropped (decision 2026-12-06) – an audiobook (one reader, Hörbuch Hamburg), not a Hörspiel
  - Ghostsitter: dropped (decision 2026-12-06) – Audible Original, Folgen 1–18 only on Audible
- Known data gaps of all series: `scraper/README.md` → "Known gaps"

## Phase 5 – PWA & polish (`feat/pwa`)
- [ ] Runtime cache for covers (offline)
- [ ] Accessibility pass (focus, headings, no nested buttons)
- [ ] Lighthouse check

## Phase 6 – Release prep
- [ ] Update README
- [ ] Daily scraper GitHub Action (`.github/workflows/update-data.yml`, commits to main → deploys)
- [x] **Ask before pushing** – the first push deploys the rebuild (pushed 2026-12-05, deploy ok; git auth via `gh auth setup-git`)
- [x] Service worker: `skipWaiting` + `clientsClaim` + `cleanupOutdatedCaches`, so the new worker replaces the legacy app's worker right away (old app kept showing after the first deploy)
- [x] `chore/deploy-actions` – deploy workflow actions on current majors (all Node 24): checkout v7, setup-node v7, configure-pages v6, upload-pages-artifact v5, deploy-pages v5
- [x] Mobile feedback (`feat/rebuild-scaffold`, 2026-12-06): app fills the viewport (100dvh), only `<main>` scrolls, tab bar fixed; Folge pinned to the top (no extra top spacing, more room for the description); tab bar hidden until a series is chosen.
- [x] Mobile feedback 2 (2026-12-06): Zufall pinned to the top, page never scrolls, only the description; Suchen header pinned from the start at the Favoriten heading height (grid no longer visible above/behind it). Not yet checked on a phone.
- [x] `fix/android-feedback` (2026-12-06, Android PWA): Suchen header now really sticks at the very top (sticky offsets count from inside `<main>`'s padding → `top: -var(--page-top)`); streaming buttons always one row (5–6 links in Kids wrapped to two rows), "Hörspiel-player" may hyphenate; cover/number on Zufall + Folge scale with viewport height (`--cover`: 228px → min 168px, later 140px), Kids description at 384×780 went from ~41px to ~121px.
- [x] `feat/random-dial-above-button` (2026-12-06): Zufall laid out like Folge (cover → date + title → streaming links → description), dial + SUCHLAUF STARTEN pinned to the bottom of the screen (user)
- [x] `fix/random-bottom-panel` (2026-12-06): on short screens the tuner/button were pushed under the tab bar (description can't shrink below its padding). Episode part now in its own `flex-1 min-h-0 overflow-hidden` wrapper, panel always visible; `--cover` minimum 168 → 140px. Checked headless at 412×560…860.

## Later
- [ ] Heard tracking (mark episodes as heard, random skips them)
- [ ] Random filters (favorites only, number range/era, exclude specials)
- [ ] New series (TKKG, Asterix, …) – ask for data source per series
- [ ] Fill gaps via manual entries once data is available: DDF Folge 82 ("Das Konfetti-Komplott", not on the publisher site), Kids Folge 54 ("Zombie-Alarm"? listed as special on the website – kept as special) and Kids Folge 84 (unknown)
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
- 2026-12-05: Specials and Steelbook boxes are kept, marked as `special`/`box`; only `regular` episodes are drawn at random by default.
- 2026-12-05: New data lives in `public/series/<id>/`; legacy `public/data` and `public/assets` stay until phase 3 replaces the app.
- 2026-12-05: "Zombie-Alarm" stays a special as the website lists it; gaps DDF 82 and Kids 54/84 stay open until data is provided.
- 2026-12-05: Phase 3: delete legacy files (old src, public/data, public/assets; recoverable via tag legacy-v1); first visit starts on the series picker; episode URLs `/ddf/folge/47`, specials/boxes `/ddf/special/<slug>`.
- 2026-12-05: Phase 3: new localStorage key `hoerspiel-episodenauswahl` (version 1); episode data and random picks are in-memory only, keyed per series.
- 2026-12-05: Rebuild is live (first push of main).
- 2026-12-05: Deploy workflow on Node 22 (React Router 8, Vitest need it).
- 2026-12-05: Phase 3 choices confirmed: tabs greyed out until a series is chosen; SUCHEN active on episode pages; `/ddf/folge/047` also opens Folge 47; shortName "Die drei ???" / "Kids".
- 2026-12-05: Series picker counts come from the loaded data, never fixed counts in the config.
- 2026-12-05: Zufall: auto-pick on first open (scan animation runs once); pick is saved across reloads (store version 2); cover/title not tappable; a new scan avoids the last 10 picks of that series.
- 2026-12-05: Zufall built (`feat/random`): store version 2 persists `picked` + `pickHistory`; streaming buttons show only platforms the episode links to.
- 2026-12-05: Suchen: type filter only (Alle/Folgen/Specials), newest first + switchable, search on title/number/year (not description), 2-column grid, pinned heading + search field (user).
- 2026-12-05: Folge: cover like Zufall (tilted + big number), collapsed description with "Mehr lesen", prev/next by number, age in the label line (user).
- 2026-12-05: Serien: poster cards with a cover collage, active = bottom accent bar + AKTIV tag, Darstellung at the bottom behind a hairline (user).
- 2026-12-05: Favoriten: list layout, last added first, remove with 5 s undo, empty state with hint + buttons (user).
- 2026-12-05: Zufall header: heart button top right (user); scan goes directly to the target with a small wobble instead of the end-to-end sweep (user).
- 2026-12-07: Fünf Freunde accent = old sepia/amber, not green (owner): dark `#D9A24B`, light `#87571F`.
- 2026-12-07: Asterix accent = gaulish forest green (owner): dark `#3E9B4F`, light `#2E6B3E`; the "*" backdrop is replaced by the official lettering as a blurred image (new `backdrop: { type: 'image' }` series option).
