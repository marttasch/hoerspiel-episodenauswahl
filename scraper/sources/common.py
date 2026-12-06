"""Helpers shared by the website sources."""

import re
import time
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from bs4 import BeautifulSoup

HEADERS = {"User-Agent": "hoerspiel-episodenauswahl-scraper"}
# Smart link pages (*.lnk.to) only list the services for browser user agents.
BROWSER_HEADERS = {**HEADERS, "User-Agent": "Mozilla/5.0 (compatible; hoerspiel-episodenauswahl-scraper)"}
# Query parameters a link needs; everything else (tracking, affiliate tags
# such as Amazon's `tag=`, Spotify's `si=`) is dropped.
KEEP_PARAMS = {"list"}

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


def clean_link(href):
    """Link without tracking/affiliate query parameters."""
    parts = urlsplit(href)
    query = urlencode([(k, v) for k, v in parse_qsl(parts.query) if k in KEEP_PARAMS])
    return urlunsplit(parts._replace(query=query, fragment=""))


def resolve_smartlink(session, url, delay):
    """Platform → link from a smart link page (*.lnk.to). The services are
    partly in attributes/scripts, so the whole HTML is searched for URLs."""
    page = fetch(session, url, delay, BROWSER_HEADERS)
    return {k: clean_link(v) for k, v in collect_links(re.findall(r"https://[^\"'\s<>\\]+", str(page))).items()}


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
