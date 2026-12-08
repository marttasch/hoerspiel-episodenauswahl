# Data pipeline

Scrapes episode lists from the publishers' websites and builds the app's data.

```
scrape.py → scraper/raw/<series>.json → catalog.py (fills gaps) → build.py → public/series/<series>/episodes.json
                                                                           public/series/<series>/covers/<id>.webp
```

## Sources

Each series has a `source` in `config.py`, one module per website layout in
`sources/`:

| Source | Sites | What it gets |
|---|---|---|
| `ddf-site` | dreifragezeichen.de, dreifragezeichen-kids.de | everything (list cards + detail page) |
| `tkkg-site` | tkkg.de | list modals (title, number, description, links/smart link) + detail page (date); smart links (`*.lnk.to`) resolved into per-platform links. Lists only Folge 100+ |
| `play-europa` | play-europa.de product lists | list: number, title, description, cover; detail page: "Jetzt anhören" smart link (`EUROPA.lnk.to`) resolved into per-platform links, page used as "Mehr Infos". No date or age there |
| `kassettenkiste` | kassettenkiste.de series pages | list rows (cover, "NN: Titel") + detail page: Erschienen (DD.MM.YYYY), Spotify/Deezer/Amazon Music links. No description or age; the amzn.to/audible buttons are identical series-level placeholders on every page and are dropped |

Kassettenkiste keeps its unnumbered Sonderfolgen on a separate page
(`specials_url` in config.py), which the source scrapes before the regular
list: the incremental scrape stops early at known episodes, and a new special
must not be missed because of that.

A series can have `extra_sources` (more lists, each a dict merged over the
series config): TKKG takes Folge 100+ from tkkg.de and the Retro-Archiv
(Folge 1–99) from play-europa.de.

`catalog.py` then completes series with a `catalog` entry (Deezer/Apple artist
ids) from the public Deezer and iTunes APIs: missing dates and links of
website entries, and numbers the website doesn't list as entries of their own
(`episode_source: "catalog"`, no description). Website values always win; the
earliest catalog date is used (later ones are re-releases). Albums matching
`CATALOG_EXCLUDE_PATTERNS` (film tie-ins, boxes, …) are ignored for number
matching, plus a series' own `catalog.exclude_patterns` (Wickie: "(CGI)",
"Seemannslieder", …). A series can also set `catalog.dates: false` when the
services only carry junk dates (Wickie: uniform 2015 re-releases); links are
still filled. Entries still without a date (specials, Adventskalender) get the
earliest date of a catalog album whose title contains theirs. Website numbers
missing from the artist lists (Apple's lookup returns at most 200 albums) are
searched on Apple by title. Catalog-only
numbers more than 3 above the website's highest, and ones not released yet
(pre-orders), are not added.

Resolved smart links are cleaned of tracking and affiliate parameters
(`clean_link` in `sources/common.py`, only `list=` is kept).

## Setup

```bash
pip install -r scraper/requirements.txt
```

## Commands

```bash
python scraper/scrape.py --series all     # fetch new episodes (incremental)
python scraper/scrape.py --series ddf --full --out /tmp/raw   # full re-scrape elsewhere
python scraper/catalog.py --series all    # fill dates/links/missing episodes from Deezer + Apple
python scraper/build.py --series all      # raw → episodes.json + WebP covers
python scraper/validate.py                # consistency checks (exit 1 on errors)
python scraper/logos.py                   # light/dark logo variants (sources: scraper/logos/, one-off)
python scraper/asterix_logo.py            # Asterix lettering → logo variants + blurred backdrop image
```

`build.py` only creates covers that don't exist yet. Originals come from
`scraper/cache/originals/` (not in git), the legacy `public/assets/` folder, or
the publisher's CDN (`--no-download` disables downloading).

## Episode format

`public/series/<series>/episodes.json`:

```json
{
  "series": "ddf",
  "episodes": [
    {
      "id": "ddf-001",
      "number": 1,
      "type": "regular",
      "title": "und der Super-Papagei",
      "date": "1979-10-12",
      "age": null,
      "description": "…",
      "cover": "covers/ddf-001.webp",
      "links": { "spotify": "https://…" },
      "pageLink": "https://dreifragezeichen.de/…"
    }
  ]
}
```

- `id` is stable: `<series>-<number>` for regular episodes, `<series>-<type>-<title-slug>` otherwise.
- `type`: `regular`, `special` or `box`. Only `regular` episodes are picked at random by default.
- `number` is `null` for specials and boxes.
- `date` is `null` when no source has it (validate warns); the app then sorts it as newest and shows no year.
- `cover` is relative to the series folder.

## Adding a series

1. Add it to `SERIES` in `config.py` (`source`, URLs, `title_prefixes`, optionally `catalog`).
2. If its website is built differently, add a module to `sources/` (interface in `sources/__init__.py`).
3. Run scrape, catalog, build and validate; add spot checks to `validate.py`.

## Corrections

Entries the website mislabels are fixed in `config.py`: title patterns for
boxes and specials (global, plus `special_title_patterns` per series, e.g.
TKKG's Adventskalender numbered like episodes), and `OVERRIDES` per series and
episode number.

Specials that are not shown (format variants such as Dolby Atmos, readings,
planetarium versions, Hörspiele zum Kinofilm) are listed in
`EXCLUDE_TITLE_PATTERNS` / `EXCLUDE_DESCRIPTION_PATTERNS`. They stay in the
raw data; only the build leaves them out. A series can also have its own
`exclude_title_patterns`, which drop regular episodes too (Wickie: the CGI
remake is numbered like the classic series).

## Manual entries

Episodes the websites don't list can be added by hand in
`scraper/manual/<series>.json`: a list of entries in the raw format. A manual
entry replaces a scraped regular episode with the same number or the same
page (`episode_key`; Asterix' unnumbered special has no number to match).

```json
[
  {
    "episode_label": "Folge 82",
    "episode_number": "82",
    "episode_title": "Das Konfetti-Komplott",
    "episode_date": "DD.MM.YYYY",
    "episode_age": "",
    "episode_image": "https://… (cover image URL)",
    "episode_links": {},
    "episode_Pagelink": "",
    "episode_description": "…"
  }
]
```

A series no website lists at all (Minions & Gru) is manual-only: `raw/<series>.json`
is an empty list, every entry lives in `manual/<series>.json` (with
`episode_image_name`, since catalog cover URLs all end in the same file name).
`scrape.py` skips series without a `list_url`; dates/links/covers were taken from
the Deezer/Apple APIs and the label pages instead of `catalog.py`.

Manual entries can also replace scraped episodes whose data is unusable: Wickie's
15 classics are listed on play-europa but without date or description (and the
catalog dates are 2015 re-releases), so `manual/wickie.json` replaces all 15 with
hand-written summaries; titles, links, covers and "Mehr
Infos" pages were copied from the 2026-12 scrape. All 15 carry `date: null`
(decision 2026-12-07): the fontana LP years of Folgen 1–6 were dropped again —
a year-only fact would have shown up as a made-up "01.01.1974" in the Folge
meta line.

## Known gaps

As of 2026-12-06. Most are gaps in the sources themselves; check again after a
re-scrape and add manual entries where a source turns up.

| Series | Gap | Why |
|---|---|---|
| Die drei ??? | Folge 82 missing | not listed on dreifragezeichen.de |
| Die drei ??? | one description starts with "Inhalt:" | fixed by build.py, applies at the next DDF build |
| Die drei ??? Kids | Folgen 54 and 84 missing | not listed on dreifragezeichen-kids.de |
| TKKG | Folgen 19, 20, 37 missing | not re-released in the Retro-Archiv, on no service |
| TKKG | Folgen 222, 223, 234: no description | not on tkkg.de, added from the catalog |
| TKKG | Folge 244 missing | pre-order (release 22.01.2027), added automatically once released |
| TKKG | Folgen 14, 96: only Apple + Deezer | their play-europa detail pages are gone (404), no smart link |
| TKKG | Folgen 164, 208: tkkg.de detail page loops | date filled from the catalog |
| Die drei !!! | Folgen 82, 84, 85, 87, 89: no description | not on play-europa, added from the catalog |
| Die drei !!! | no Spotify for Folgen 48, 50, 79 (+ the catalog ones) | not in Europa's smart link |
| Die drei !!! | "Die Pony-Verschwörung" (special): no date | on no service |
| Die drei !!! | Adventskalender "Die Marzipan-Mission" (2021) and "Geheimnisse zur Weihnachtszeit" (2022) missing | on Deezer/Apple but not on play-europa (catalog adds numbered albums only) |
| Die drei !!! | Adventskalender "Das Weihnachtsrätsel" (website: 2017) dated 2016 | both services list 04.11.2016 |
| Fünf Freunde | Folge 10 "im Nebel": no date | on no service |
| Fünf Freunde | Folgen 49, 51, 81, 136, 151, 153 and the 3er-Box: no description | not on play-europa or without text there |
| Fünf Freunde | no Spotify for Folgen 51, 81, 136, 151, 153, 160 | not in Europa's smart link / catalog-only |
| Hedda Hex | no Spotify for Folge 5 | smart link only points to the artist |
| Hedda Hex | Folgen 21, 27: only Apple + Deezer | no "Jetzt anhören" smart link on play-europa |
| Wickie | all 15: no date | CD-only compilations of TV episodes without documented release dates; the fontana LP years of Folgen 1–6 were removed again (decision 2026-12-07, a year-only fact showed up as "01.01.1974") |
| Wickie | no age ratings | no source has them |
| Wickie | Apple lists the CGI remakes without the "(CGI)" suffix ("Folge N: …") | harmless while the play-europa smart links cover all platforms (they win) and catalog dates are off; watch it if a link ever has to be filled from the catalog |
| Minions & Gru | Folge 7 "Minions & Monster": no Spotify or YouTube Music link | Edel Kids release without a resolvable smart link; no direct album URLs found (add once discoverable) |
| Minions & Gru | entries not verifiable against any episode list | no website lists them; dates/links/covers taken once from Deezer/Apple + the label pages (Karussell, Edel Kids) |
| Asterix | Folge 41 "Asterix in Lusitanien": no Amazon Music link | kassettenkiste carries only generic placeholders there (dropped by the source), and the catalogs fill Deezer/Apple links only |
| Asterix | titles/dates/links frozen in `manual/asterix.json` | the 42 descriptions are hand-written (German Wikipedia album plots), so the manual entries replace all scraped ones (Wickie pattern); re-scrapes update only `raw/` until the file is refreshed |
| Asterix | `age` always null | no source has age ratings for the series |
| Asterix | album articles must be matched by title, never by navbox position | Wikipedia's Asterix navbox is ordered by French numbering, which differs from the German/Hörspiel order for bands 2–7 (German: 2 Kleopatra, 5 Goldene Sichel, 7 Goten) |
