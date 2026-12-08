"""Scrape episode lists from the publishers' websites into scraper/raw/<series>.json.

The website layout per series is `source` in config.py (modules in sources/);
`extra_sources` adds more lists (e.g. TKKG 1–99 from play-europa.de), each a
dict merged over the series config.
The raw format is the one of web-scraping/webscrape_ddf.py from
dreiFragezeichen_episodePicker (episode_number, episode_title, episode_date
dd.mm.yyyy, ...), plus `episode_label` (e.g. "Folge 82" or "Special") and
`episode_key` (stable identity), so older raw files keep working. Entries added
by catalog.py carry `episode_source: "catalog"`.

Usage:
    python scraper/scrape.py --series ddf            # incremental: stop at known episodes
    python scraper/scrape.py --series ddf --full     # re-scrape everything
    python scraper/scrape.py --series all --out /tmp/test-raw
"""

import argparse
import json
import os
import sys

import requests

from config import SERIES
from sources import SOURCES

HERE = os.path.dirname(os.path.abspath(__file__))


def key_of(entry):
    """Stable identity of a raw entry (older raw files have no episode_key: page link)."""
    return entry.get("episode_key") or entry.get("episode_Pagelink") or f"{entry.get('episode_label')}|{entry['episode_title']}"


def scrape_source(series_id, cfg, known, full, delay, skipped, warnings):
    """New entries from one source; stops early at known episodes unless full."""
    source = SOURCES[cfg.get("source", "ddf-site")]
    session = requests.Session()
    new, known_hits = [], 0
    for page, count, soup in source.pages(session, cfg, delay):
        print(f"[{series_id}] {cfg.get('source', 'ddf-site')} page {page}/{count}")
        for entry in source.parse_list(soup, cfg):
            if isinstance(entry, Exception):  # keep going; report what failed
                skipped.append(f"page {page}: {entry}")
                continue
            if key_of(entry) in known:
                known_hits += 1
                continue
            if any(key_of(entry) == key_of(e) for e in new):  # listed twice on the site
                continue
            entry["on_page"] = page
            try:
                source.fill_detail(session, entry, cfg, delay)
            except Exception as exc:
                warnings.append(f"detail failed for {entry['episode_label']} {entry['episode_title']}: {exc}")
            entry.pop("episode_smartlink", None)
            print(f"  + {entry['episode_label']}: {entry['episode_title']}")
            new.append(entry)
        if not full and known_hits >= 3:
            print(f"[{series_id}] reached known episodes, stopping")
            break
    return new


def scrape(series_id, out_dir, full, delay):
    cfg = SERIES[series_id]
    out_path = os.path.join(out_dir, f"{series_id}.json")
    existing = []
    if os.path.exists(out_path) and os.path.getsize(out_path) > 0:
        with open(out_path, encoding="utf-8") as f:
            existing = json.load(f)
    site_entries = [e for e in existing if e.get("episode_source") != "catalog"]
    # With --full everything is fetched again; known entries are only used to keep
    # episodes that the website no longer lists.
    known = set() if full else {key_of(e) for e in site_entries}
    print(f"[{series_id}] {len(site_entries)} known episodes ({cfg.get('source', 'ddf-site')})")

    new, skipped, warnings = [], [], []
    for source_cfg in [cfg] + [{**cfg, **extra} for extra in cfg.get("extra_sources", [])]:
        new += scrape_source(series_id, source_cfg, known, full, delay, skipped, warnings)

    catalog = [e for e in existing if e.get("episode_source") == "catalog"]
    if full:
        # Keep episodes we already had but the website no longer lists (e.g. Folge 180).
        scraped = {key_of(e) for e in new}
        kept = [e for e in site_entries if key_of(e) not in scraped]
        for e in kept:
            warnings.append(f"no longer listed on the website, kept: {e.get('episode_number')} {e['episode_title']}")
        result = kept + new + catalog
    else:
        result = existing + new
    result.sort(key=lambda e: (int(e["episode_number"].split("_")[0]) if e.get("episode_number") else 10**6, e["episode_date"][-4:]))
    os.makedirs(out_dir, exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=4, ensure_ascii=False)
        f.write("\n")
    print(f"[{series_id}] {len(new)} new, {len(result)} total -> {out_path}")
    for s in skipped:
        print(f"[{series_id}] could not parse item: {s}", file=sys.stderr)
    for w in warnings:
        print(f"[{series_id}] warning: {w}", file=sys.stderr)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--series", default="all", help="series id from config.py, or 'all'")
    parser.add_argument("--out", default=os.path.join(HERE, "raw"), help="output folder for raw JSON")
    parser.add_argument("--full", action="store_true", help="ignore existing raw data and scrape everything")
    parser.add_argument("--delay", type=float, default=1.0, help="seconds to wait between requests")
    args = parser.parse_args()
    sys.stdout.reconfigure(line_buffering=True)  # show progress live, also when redirected to a file

    ids = list(SERIES) if args.series == "all" else [args.series]
    for series_id in ids:
        cfg = SERIES[series_id]
        if not cfg.get("list_url"):
            # Manual-only series (no website with an episode list).
            print(f"[{series_id}] no website source, only manual entries, skipped")
            continue
        scrape(series_id, args.out, args.full, args.delay)


if __name__ == "__main__":
    main()
