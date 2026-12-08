"""Build the app's data from scraper/raw/<series>.json.

Writes public/series/<series>/episodes.json and covers as WebP
(public/series/<series>/covers/<id>.webp, max COVER_SIZE px).

Original cover images are looked up in this order:
  1. scraper/cache/originals/<series>/<file>   (download cache, not in git)
  2. public/assets/<series>/images/<file>       (legacy app assets)
  3. downloaded from the publisher's CDN        (skipped with --no-download)

Usage:
    python scraper/build.py --series all
    python scraper/build.py --series ddf --no-download
"""

import argparse
import json
import os
import re
import shutil
import sys
import time
import unicodedata
from datetime import datetime

import requests
from PIL import Image

from config import (
    BOX_TITLE_PATTERNS,
    EXCLUDE_DESCRIPTION_PATTERNS,
    EXCLUDE_TITLE_PATTERNS,
    OVERRIDES,
    SERIES,
    SPECIAL_TITLE_PATTERNS,
)

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
COVER_SIZE = 600
COVER_QUALITY = 80
HEADERS = {"User-Agent": "hoerspiel-episodenauswahl-scraper"}
TYPE_ORDER = {"regular": 0, "special": 1, "box": 2}


def slugify(text):
    text = text.replace("ß", "ss").replace("ä", "ae").replace("ö", "oe").replace("ü", "ue")
    text = text.replace("Ä", "ae").replace("Ö", "oe").replace("Ü", "ue")
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def clean_title(title, prefixes):
    """Strip the series name from the start of a title, also when the website
    repeats it ("Die drei ??? - Die drei ??? und das Fantasmofon")."""
    title = " ".join(title.split())
    stripped = True
    while stripped:
        stripped = False
        for prefix in prefixes:
            if title.startswith(prefix + " ") or title.startswith(prefix + ","):
                title = re.sub(r"^[-–:,]\s*", "", title[len(prefix) + 1:])
                stripped = True
                break
    return title


def detect_type(raw, series_id):
    number = raw.get("episode_number", "").split("_")[0]
    override = OVERRIDES.get(series_id, {}).get(number, {})
    if "type" in override:
        return override["type"]
    title = raw["episode_title"].lower()
    if any(re.search(p, title) for p in BOX_TITLE_PATTERNS):
        return "box"
    patterns = SPECIAL_TITLE_PATTERNS + SERIES[series_id].get("special_title_patterns", [])
    if any(re.search(p, title) for p in patterns):
        return "special"
    label = raw.get("episode_label")
    if label is not None and not label.startswith("Folge"):
        return "special"
    if not number:
        return "special"
    return "regular"


def is_excluded(raw, series_id, ep_type):
    """Should the build leave this entry out? The global patterns drop only
    specials and boxes - regular episodes are never excluded (decision
    2026-12-05) - while a series' own `exclude_title_patterns` drop every
    entry, regular ones included (Wickie: the CGI remake is numbered like the
    classic series)."""
    title = raw["episode_title"].lower()
    if any(re.search(p, title) for p in SERIES[series_id].get("exclude_title_patterns", [])):
        return True
    if ep_type == "regular":
        return False
    description = (raw.get("episode_description") or "")[:120].lower()
    return any(re.search(p, title) for p in EXCLUDE_TITLE_PATTERNS) or any(
        re.search(p, description) for p in EXCLUDE_DESCRIPTION_PATTERNS
    )


def load_raw(series_id):
    """Scraped entries plus manual entries (scraper/manual/<series>.json)."""
    with open(os.path.join(HERE, "raw", f"{series_id}.json"), encoding="utf-8") as f:
        raw_list = json.load(f)
    manual_path = os.path.join(HERE, "manual", f"{series_id}.json")
    if os.path.exists(manual_path):
        with open(manual_path, encoding="utf-8") as f:
            manual = json.load(f)
        numbers = {e["episode_number"] for e in manual if e.get("episode_number")}
        # Also matched by page: unnumbered specials have no number to match
        # (Asterix' "Der goldene Hinkelstein").
        keys = {e["episode_key"] for e in manual if e.get("episode_key")}
        # A manual entry replaces a scraped regular episode with the same
        # number or the same page.
        raw_list = [
            e
            for e in raw_list
            if e.get("episode_number", "").split("_")[0] not in numbers and e.get("episode_key") not in keys
        ] + manual
    return raw_list


def iso_date(value):
    try:
        return datetime.strptime(value, "%d.%m.%Y").date().isoformat()
    except (TypeError, ValueError):
        return None


def find_original(series_id, filename):
    for folder in (os.path.join(HERE, "cache", "originals", series_id), os.path.join(ROOT, "public", "assets", series_id, "images")):
        path = os.path.join(folder, filename)
        if os.path.isfile(path):
            return path
    return None


def download_original(series_id, url, filename):
    folder = os.path.join(HERE, "cache", "originals", series_id)
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, filename)
    time.sleep(0.5)
    with requests.get(url, headers=HEADERS, stream=True, timeout=30) as response:
        response.raise_for_status()
        with open(path, "wb") as f:
            shutil.copyfileobj(response.raw, f)
    return path


def make_cover(src, dest):
    with Image.open(src) as im:
        im = im.convert("RGB")
        im.thumbnail((COVER_SIZE, COVER_SIZE), Image.LANCZOS)
        im.save(dest, "WEBP", quality=COVER_QUALITY, method=6)


def ensure_cover(series_id, image_url, filename, dest, download):
    """Create the WebP cover at dest. Returns an error message, or None on success."""
    src = find_original(series_id, filename)
    if src is not None:
        try:
            make_cover(src, dest)
            return None
        except OSError as exc:
            if not download:
                return f"original cover {src} is unreadable ({exc}); run without --no-download to fetch it again"
    elif not download:
        return f"no local original cover ({filename}); run without --no-download"
    try:
        make_cover(download_original(series_id, image_url, filename), dest)
        return None
    except Exception as exc:
        return f"cover download failed ({filename}): {exc}"


def build(series_id, download):
    cfg = SERIES[series_id]
    if not os.path.isfile(os.path.join(HERE, "raw", f"{series_id}.json")):
        print(f"[{series_id}] no raw data yet (run scrape.py first), skipped")
        return True
    raw_list = load_raw(series_id)

    out_dir = os.path.join(ROOT, "public", "series", series_id)
    cover_dir = os.path.join(out_dir, "covers")
    os.makedirs(cover_dir, exist_ok=True)

    episodes, problems, used_ids, seen, excluded = [], [], set(), set(), 0
    for raw in raw_list:
        ep_type = detect_type(raw, series_id)
        if is_excluded(raw, series_id, ep_type):
            excluded += 1
            continue
        same = (raw["episode_title"], raw.get("episode_date"))
        if same in seen:  # listed twice on the website (same title and date)
            continue
        seen.add(same)
        number_text = raw.get("episode_number", "").split("_")[0]
        title = clean_title(raw["episode_title"], cfg["title_prefixes"])
        if ep_type == "regular":
            number = int(number_text)
            ep_id = f"{series_id}-{number:03d}"
        else:
            number = None
            ep_id = f"{series_id}-{ep_type}-{slugify(title)}"
        if ep_id in used_ids:
            problems.append(f"duplicate id {ep_id} ({raw['episode_title']})")
            continue
        used_ids.add(ep_id)

        image_url = raw["episode_image"] if raw["episode_image"].startswith("http") else "https:" + raw["episode_image"]
        # Catalog covers (Deezer/Apple) all end in the same file name; they bring their own.
        filename = raw.get("episode_image_name") or image_url.split("/")[-1].split("?")[0]
        cover_rel = f"covers/{ep_id}.webp"
        cover_abs = os.path.join(out_dir, cover_rel)
        if not os.path.isfile(cover_abs):
            error = ensure_cover(series_id, image_url, filename, cover_abs, download)
            if error:
                problems.append(f"{ep_id}: {error}")
                cover_rel = None

        age = raw.get("episode_age") or ""
        episodes.append({
            "id": ep_id,
            "number": number,
            "type": ep_type,
            "title": title,
            "date": iso_date(raw.get("episode_date")),
            "age": int(age) if age.isdigit() else None,
            # Some sites start the text with their "Inhalt" heading.
            "description": re.sub(r"^Inhalt:?\s+", "", " ".join((raw.get("episode_description") or "").split())),
            "cover": cover_rel,
            "links": raw.get("episode_links", {}),
            "pageLink": raw.get("episode_Pagelink"),
        })

    episodes.sort(key=lambda e: (TYPE_ORDER[e["type"]], e["number"] or 0, e["date"] or "", e["id"]))
    with open(os.path.join(out_dir, "episodes.json"), "w", encoding="utf-8") as f:
        json.dump({"series": series_id, "episodes": episodes}, f, indent=2, ensure_ascii=False)
        f.write("\n")

    counts = {t: sum(1 for e in episodes if e["type"] == t) for t in TYPE_ORDER}
    print(f"[{series_id}] {len(episodes)} entries {counts}, {excluded} excluded -> {out_dir}")
    for p in problems:
        print(f"[{series_id}] {p}", file=sys.stderr)
    return not problems


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--series", default="all")
    parser.add_argument("--no-download", action="store_true", help="never download covers")
    args = parser.parse_args()
    ids = list(SERIES) if args.series == "all" else [args.series]
    ok = all([build(series_id, not args.no_download) for series_id in ids])
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
