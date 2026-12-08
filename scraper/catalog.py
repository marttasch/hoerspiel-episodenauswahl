"""Complete scraped raw data with the Deezer and Apple Music catalogs.

For series with a `catalog` entry in config.py (artist ids per service):
  - episodes from the website get a missing release date and Deezer/Apple
    links (website values always win),
  - numbers the website doesn't list are added as entries of their own
    (`episode_source: "catalog"`: title, date, cover, links, no description).

Both are public APIs without keys. Albums are matched by number
("Folge 12: …", "143/und die …"); ones matching CATALOG_EXCLUDE_PATTERNS
(film tie-ins, boxes, …) are ignored. With several candidates for a date the
earliest wins (re-releases come later). Catalog entries are rebuilt on every
run, so it is safe to run again after scrape.py.

Usage:
    python scraper/catalog.py --series tkkg
    python scraper/catalog.py --series all
"""

import argparse
import json
import os
import re
import sys
import time
from datetime import date

import requests

from config import CATALOG_EXCLUDE_PATTERNS, SERIES

HERE = os.path.dirname(os.path.abspath(__file__))
HEADERS = {"User-Agent": "hoerspiel-episodenauswahl-scraper"}
# Catalog-only numbers further above the website's highest are not added: the
# services file other series' albums under an artist now and then
# (Hedda Hex "Folge 44: Der rostrote Ritter"). A few ahead are fine: new
# episodes may appear in the catalog before the website lists them.
MAX_AHEAD = 3
NUMBERED = re.compile(r"^(?:Folge\s*)?(\d{1,3})\s*[/:\-–.]\s*(.+)$")
# Apple's lookup returns at most 200 albums per artist.
APPLE_LIMIT = 200


def strip_prefixes(title, prefixes):
    for prefix in prefixes:
        if title.startswith(prefix):
            title = re.sub(r"^[\s\-–:,]+", "", title[len(prefix):])
    return title


def parse_album(title, prefixes, excludes=()):
    """(number, episode title) of a catalog album, or None."""
    title = strip_prefixes(" ".join(title.split()), prefixes)
    if any(re.search(p, title, re.I) for p in [*CATALOG_EXCLUDE_PATTERNS, *excludes]):
        return None
    match = NUMBERED.match(title)
    if not match:
        return None
    return int(match.group(1)), match.group(2).strip()


def deezer_albums(session, artist_id):
    url, albums = f"https://api.deezer.com/artist/{artist_id}/albums?limit=100", []
    while url:
        data = session.get(url, headers=HEADERS, timeout=30).json()
        albums += data.get("data", [])
        url = data.get("next")
        time.sleep(0.2)
    return [
        {"title": a["title"], "date": a.get("release_date"), "link": a["link"], "cover": a.get("cover_xl"), "service": "deezer"}
        for a in albums
    ]


def apple_albums(session, artist_id):
    params = {"id": artist_id, "entity": "album", "country": "de", "limit": APPLE_LIMIT}
    results = session.get("https://itunes.apple.com/lookup", params=params, headers=HEADERS, timeout=30).json()["results"]
    albums = [r for r in results if r.get("wrapperType") == "collection"]
    if len(albums) >= APPLE_LIMIT:
        print(f"  apple artist {artist_id}: {len(albums)} albums, list may be cut off (missing numbers are searched)", file=sys.stderr)
    return [apple_album(r) for r in albums]


def apple_album(r):
    return {
        "title": r["collectionName"],
        "date": (r.get("releaseDate") or "")[:10] or None,
        "link": r["collectionViewUrl"].split("?")[0],
        "cover": (r.get("artworkUrl100") or "").replace("100x100bb", "600x600bb") or None,
        "service": "apple",
    }


def apple_search(session, term, artist_ids):
    """Albums of the given artists found by an iTunes search (for albums the
    capped artist lookup leaves out)."""
    params = {"term": term, "entity": "album", "country": "de", "limit": 25}
    results = session.get("https://itunes.apple.com/search", params=params, headers=HEADERS, timeout=30).json()["results"]
    time.sleep(0.5)
    return [apple_album(r) for r in results if r.get("artistId") in artist_ids]


def normalize(title):
    """Lower-case letters and digits only, for title matching."""
    return re.sub(r"[^a-z0-9äöüß]+", " ", title.lower()).strip()


def build_catalog(session, cfg):
    """(number → {title, date, links, cover}, all albums) from all configured artists."""
    catalog, albums = {}, []
    sources = [(deezer_albums, i) for i in cfg["catalog"].get("deezer", [])] + [
        (apple_albums, i) for i in cfg["catalog"].get("apple", [])
    ]
    for fetch_albums, artist_id in sources:
        for album in fetch_albums(session, artist_id):
            albums.append(album)
            add_album(catalog, album, cfg)
    return catalog, albums


def add_album(catalog, album, cfg):
    """Add a numbered album to the catalog (number → title, date, links, cover)."""
    excludes = cfg.get("catalog", {}).get("exclude_patterns", [])
    parsed = parse_album(album["title"], cfg["title_prefixes"], excludes)
    if not parsed:
        return None
    number, title = parsed
    entry = catalog.setdefault(number, {"title": title, "date": None, "links": {}, "cover": None})
    entry["links"].setdefault(album["service"], album["link"])
    if album["date"] and (entry["date"] is None or album["date"] < entry["date"]):
        entry["date"] = album["date"]
    # Prefer Apple's cover (600 px, same artwork as the CD); Deezer's as fallback.
    if album["cover"] and (entry["cover"] is None or album["service"] == "apple"):
        entry["cover"] = album["cover"]
    return number


def date_by_title(title, albums):
    """Earliest release date of the albums whose title contains this one
    (specials and Adventskalender have no number to match by)."""
    wanted = normalize(re.sub(r"\(.*?\)", "", title))
    if len(wanted) < 8:
        return None
    dates = [a["date"] for a in albums if a["date"] and re.search(rf"\b{re.escape(wanted)}\b", normalize(a["title"]))]
    return min(dates, default=None)


def german_date(iso):
    return date.fromisoformat(iso).strftime("%d.%m.%Y") if iso else ""


def enrich(series_id, raw_dir):
    cfg = SERIES[series_id]
    if "catalog" not in cfg:
        print(f"[{series_id}] no catalog configured, skipped")
        return
    path = os.path.join(raw_dir, f"{series_id}.json")
    with open(path, encoding="utf-8") as f:
        raw = json.load(f)
    site = [e for e in raw if e.get("episode_source") != "catalog"]

    session = requests.Session()
    catalog, albums = build_catalog(session, cfg)
    # Website numbers the artist lists don't have (Apple's lookup is capped at
    # 200 albums): search Apple by title.
    apple_ids = cfg["catalog"].get("apple", [])
    for e in site:
        number = e.get("episode_number") or ""
        if apple_ids and number.isdigit() and int(number) not in catalog:
            title = strip_prefixes(e["episode_title"], cfg["title_prefixes"])
            for album in apple_search(session, f"{cfg['name']} {title}", apple_ids):
                if add_album(catalog, album, cfg) == int(number):
                    print(f"[{series_id}] found by search: Folge {number} {album['title']}")
    print(f"[{series_id}] catalog: {len(catalog)} numbered albums")
    # A series can disable catalog dates (Wickie: only uniform 2015
    # re-release and placeholder dates there); links are still filled.
    fill_dates = cfg["catalog"].get("dates", True)

    site_numbers, dated, linked = set(), 0, 0
    for e in site:
        number = int(e["episode_number"]) if (e.get("episode_number") or "").isdigit() else None
        if number is None or number not in catalog:
            continue
        site_numbers.add(number)
        found = catalog[number]
        if fill_dates and not e.get("episode_date") and found["date"]:
            e["episode_date"] = german_date(found["date"])
            dated += 1
        merged = {**found["links"], **e.get("episode_links", {})}
        if merged != e.get("episode_links", {}):
            e["episode_links"] = dict(sorted(merged.items()))
            linked += 1

    by_title = 0
    if fill_dates:
        for e in site:
            if not e.get("episode_date"):
                found = date_by_title(e["episode_title"], albums)
                if found:
                    e["episode_date"] = german_date(found)
                    by_title += 1
        if by_title:
            print(f"[{series_id}] {by_title} dates found by title")

    listed = {int(e["episode_number"]) for e in site if (e.get("episode_number") or "").isdigit()}
    added = []
    limit = max(listed, default=0) + MAX_AHEAD
    too_far = sorted(n for n in set(catalog) - listed if n > limit)
    # Pre-orders: not released yet, so not added (they come back once out).
    today = date.today().isoformat()
    upcoming = sorted(n for n in set(catalog) - listed if n <= limit and (catalog[n]["date"] or "") > today)
    for number in sorted(n for n in set(catalog) - listed if n <= limit and n not in upcoming):
        found = catalog[number]
        added.append({
            "episode_source": "catalog",
            "episode_key": f"catalog|{number}",
            "episode_label": f"Folge {number}",
            "episode_number": str(number),
            "episode_title": found["title"],
            "episode_age": "",
            "episode_date": german_date(found["date"]),
            "episode_image": found["cover"] or "",
            # Catalog cover URLs all end in the same file name.
            "episode_image_name": f"catalog-{number}.jpg",
            "episode_links": dict(sorted(found["links"].items())),
            "episode_Pagelink": cfg.get("page_url", ""),
            "episode_description": "",
        })

    result = site + added
    result.sort(key=lambda e: (int(e["episode_number"]) if (e.get("episode_number") or "").isdigit() else 10**6, (e.get("episode_date") or "")[-4:]))
    with open(path, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=4, ensure_ascii=False)
        f.write("\n")
    undated = sum(1 for e in result if not e.get("episode_date"))
    not_in_catalog = sorted(listed - set(catalog))
    print(f"[{series_id}] website entries: {dated} dates and {linked} link sets filled; {len(added)} episodes added from the catalog; {undated} without date")
    if upcoming:
        print(f"[{series_id}] not released yet (not added): {upcoming}")
    if too_far:
        print(f"[{series_id}] catalog numbers far above the website's (not added): {too_far}")
    if not_in_catalog:
        print(f"[{series_id}] website numbers not in the catalog: {not_in_catalog}")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--series", default="all")
    parser.add_argument("--raw", default=os.path.join(HERE, "raw"), help="folder with the raw JSON files")
    args = parser.parse_args()
    ids = list(SERIES) if args.series == "all" else [args.series]
    for series_id in ids:
        enrich(series_id, args.raw)


if __name__ == "__main__":
    main()
