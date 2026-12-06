"""Helpers shared by the website sources."""

import re
import time

from bs4 import BeautifulSoup

HEADERS = {"User-Agent": "hoerspiel-episodenauswahl-scraper"}

# Keys of Episode.links, matched against link URLs (first match wins).
LINK_PATTERNS = {
    "spotify": r"open\.spotify\.com/(?:intl-\w+/)?album/",
    "apple": r"music\.apple\.com/|itunes\.apple\.com/",
    "amazon": r"music\.amazon\.|amazon\.de/",
    "deezer": r"deezer\.com/(?:\w+/)?album/",
    "youtube": r"music\.youtube\.com/|youtube\.com/playlist",
    "horspielplayer": r"hoerspielplayer\.de/.+",
}


def fetch(session, url, delay, headers=None):
    time.sleep(delay)
    response = session.get(url, headers=headers or HEADERS, timeout=30)
    response.raise_for_status()
    return BeautifulSoup(response.text, "html.parser")


def platform_of(href):
    """Streaming platform key of a link, or None."""
    for key, pattern in LINK_PATTERNS.items():
        if re.search(pattern, href or ""):
            return key
    return None


def collect_links(hrefs):
    """Platform → first matching link, sorted by key."""
    links = {}
    for href in hrefs:
        key = platform_of(href)
        if key and key not in links:
            links[key] = href
    return dict(sorted(links.items()))


def page_count(soup):
    """Highest `page=N` linked on a list page (1 without pagination)."""
    return max([int(n) for n in re.findall(r"[?&]page=(\d+)", str(soup))] or [1])


def text(node):
    return " ".join(node.get_text(" ").split()) if node else ""


def safe(parse, *args):
    """Run a per-item parser; return the exception instead of raising, so one
    broken item doesn't lose the whole page."""
    try:
        return parse(*args)
    except Exception as exc:  # noqa: BLE001 - reported by scrape.py
        return exc
