"""Scrape episode lists from the publishers' websites into scraper/raw/<series>.json.

Based on web-scraping/webscrape_ddf.py from dreiFragezeichen_episodePicker.
The raw format is unchanged from that script (episode_number, episode_title,
episode_date, ...), plus `episode_label` (the website's label, e.g.
"Folge 82" or "Special"), so older raw files keep working.

Usage:
    python scraper/scrape.py --series ddf            # incremental: stop at known episodes
    python scraper/scrape.py --series ddf --full     # re-scrape everything
    python scraper/scrape.py --series all --out /tmp/test-raw
"""

import argparse
import json
import os
import re
import sys
import time

import requests
from bs4 import BeautifulSoup

from config import SERIES

HERE = os.path.dirname(os.path.abspath(__file__))
HEADERS = {"User-Agent": "hoerspiel-episodenauswahl-scraper"}
LINK_KEYS = ["spotify", "apple", "amazon", "youtube", "deezer", "horspielplayer"]


def fetch(session, url, delay):
    time.sleep(delay)
    response = session.get(url, headers=HEADERS, timeout=30)
    response.raise_for_status()
    return BeautifulSoup(response.text, "html.parser")


def parse_card(card, root_url):
    """Extract one episode card from a list page. Returns a raw dict, or None."""
    label = card.find("span", class_="d-block").get_text(strip=True)
    title = " ".join(card.find("h3", class_="card-title").get_text().split())

    meta = card.find("div", class_="card-expander-content-title").find_all("span", class_="d-inline")
    age = "".join(ch for ch in meta[1].get_text() if ch.isdigit()) if len(meta) > 1 else ""
    date_match = re.search(r"\d{2}\.\d{2}\.\d{4}", meta[2].get_text()) if len(meta) > 2 else None

    image = card.find("img", class_="product-thumb")["src"]
    if not image.startswith("http"):
        image = "https:" + image

    links = {}
    social = card.find("div", class_="social-row")
    for a in social.find_all("a") if social else []:
        href = a.get("href") or ""
        for key in LINK_KEYS:
            if key in href and key not in links:
                links[key] = href
                break

    page_href = card.find("div", class_="card-expander-content").find("a").get("href")
    number_match = re.search(r"Folge\s+(\d+)", label)

    return {
        "episode_label": label,
        "episode_number": number_match.group(1) if number_match else "",
        "episode_title": title,
        "episode_age": age,
        "episode_date": date_match.group() if date_match else "",
        "episode_image": image,
        "episode_links": dict(sorted(links.items())),
        "episode_Pagelink": root_url + page_href if page_href.startswith("/") else page_href,
    }


def key_of(entry):
    return (entry.get("episode_number", "").split("_")[0], entry["episode_title"], entry["episode_date"])


def scrape(series_id, out_dir, full, delay):
    cfg = SERIES[series_id]
    out_path = os.path.join(out_dir, f"{series_id}.json")
    existing = []
    if os.path.exists(out_path) and os.path.getsize(out_path) > 0:
        with open(out_path, encoding="utf-8") as f:
            existing = json.load(f)
    # With --full everything is fetched again; known entries are only used to keep
    # episodes that the website no longer lists.
    known = set() if full else {key_of(e) for e in existing}
    print(f"[{series_id}] {len(existing)} known episodes")

    session = requests.Session()
    first = fetch(session, cfg["list_url"], 0)
    pages = int(first.find("ul", class_="pagination").find_all("li")[-2].get_text(strip=True))
    print(f"[{series_id}] {pages} list pages")

    new, skipped, warnings, known_hits = [], [], [], 0
    for page in range(1, pages + 1):
        soup = first if page == 1 else fetch(session, f"{cfg['list_url']}?page={page}", delay)
        print(f"[{series_id}] page {page}/{pages}")
        for card in soup.find_all("div", class_="card-expandable"):
            try:
                entry = parse_card(card, cfg["root_url"])
            except Exception as exc:  # keep going; report what failed
                skipped.append(f"page {page}: {exc}")
                continue
            if key_of(entry) in known:
                known_hits += 1
                continue
            entry["on_page"] = page
            entry["episode_description"] = ""
            try:
                detail = fetch(session, entry["episode_Pagelink"], delay)
                # List cards shorten long titles with "...". The detail page's og:title has
                # the full one ("Die drei ??? - und der giftige Gockel | Physical CD Audio drama").
                # (Its <h1> is only "Die drei ???, Folge 47" for regular episodes.)
                og = detail.find("meta", attrs={"property": "og:title"})
                og_title = " ".join(og["content"].split()).rsplit(" | ", 1)[0] if og and og.get("content") else ""
                if og_title:
                    entry["episode_title"] = og_title
                info = detail.find("div", id="info-inhalt")
                if info and info.find("p"):
                    entry["episode_description"] = info.find("p").get_text().strip()
            except Exception as exc:
                warnings.append(f"detail page failed for {entry['episode_label']} {entry['episode_title']}: {exc}")
            print(f"  + {entry['episode_label']}: {entry['episode_title']}")
            new.append(entry)
        if not full and known_hits >= 3:
            print(f"[{series_id}] reached known episodes, stopping")
            break

    if full:
        # Keep episodes we already had but the website no longer lists (e.g. Folge 180).
        # Matched by page link, since titles may have been completed from the detail page.
        scraped_links = {e["episode_Pagelink"] for e in new}
        kept = [e for e in existing if e.get("episode_Pagelink") not in scraped_links]
        for e in kept:
            warnings.append(f"no longer listed on the website, kept: {e.get('episode_number')} {e['episode_title']}")
        result = kept + new
    else:
        result = existing + new
    result.sort(key=lambda e: (int(e["episode_number"].split("_")[0]) if e.get("episode_number") else 10**6, e["episode_date"][-4:]))
    os.makedirs(out_dir, exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=4, ensure_ascii=False)
        f.write("\n")
    print(f"[{series_id}] {len(new)} new, {len(result)} total -> {out_path}")
    for s in skipped:
        print(f"[{series_id}] could not parse card: {s}", file=sys.stderr)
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
        scrape(series_id, args.out, args.full, args.delay)


if __name__ == "__main__":
    main()
