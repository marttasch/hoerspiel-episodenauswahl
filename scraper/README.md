# Data pipeline

Scrapes episode lists from the publishers' websites and builds the app's data.

```
scraper/raw/<series>.json  →  build.py  →  public/series/<series>/episodes.json
   (scrape.py writes)                     public/series/<series>/covers/<id>.webp
```

## Setup

```bash
pip install -r scraper/requirements.txt
```

## Commands

```bash
python scraper/scrape.py --series all     # fetch new episodes (incremental)
python scraper/scrape.py --series ddf --full --out /tmp/raw   # full re-scrape elsewhere
python scraper/build.py --series all      # raw → episodes.json + WebP covers
python scraper/validate.py                # consistency checks (exit 1 on errors)
python scraper/logos.py                   # light/dark logo variants (one-off)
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

1. Add it to `SERIES` in `config.py`.
2. If its website is built differently, adapt `parse_card` in `scrape.py`.
3. Run scrape, build and validate; add spot checks to `validate.py`.

## Corrections

Entries the website mislabels are fixed in `config.py`: title patterns for
boxes and specials, and `OVERRIDES` per series and episode number.

Specials that are not shown (format variants such as Dolby Atmos, readings,
planetarium versions, Hörspiele zum Kinofilm) are listed in
`EXCLUDE_TITLE_PATTERNS` / `EXCLUDE_DESCRIPTION_PATTERNS`. They stay in the
raw data; only the build leaves them out.

## Manual entries

Episodes the websites don't list can be added by hand in
`scraper/manual/<series>.json`: a list of entries in the raw format. A manual
entry replaces a scraped regular episode with the same number.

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

Known gaps (2026-12-05): DDF Folge 82; Kids Folgen 54 and 84.
