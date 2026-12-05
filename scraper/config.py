"""Per-series configuration for the scraper and the build step.

To add a series: add an entry here (and, if its website differs, a matching
scraper). The `id` must match the app's series id (src/config/series).
"""

SERIES = {
    "ddf": {
        "name": "Die drei ???",
        "root_url": "https://dreifragezeichen.de",
        "list_url": "https://dreifragezeichen.de/produktwelt/hoerspiele",
        # Removed from the start of scraped titles ("Die drei ??? und das Fantasmofon").
        "title_prefixes": ["Die drei ???"],
    },
    "ddf-kids": {
        "name": "Die drei ??? Kids",
        "root_url": "https://www.dreifragezeichen-kids.de",
        "list_url": "https://www.dreifragezeichen-kids.de/produktwelt/hoerspiele",
        "title_prefixes": ["Die drei ??? Kids", "Die drei ???"],
    },
}

# Entries the website lists as a "Folge" but which are not regular episodes.
# Matched against the scraped title (case-insensitive regular expressions).
BOX_TITLE_PATTERNS = [r"\bsteelbook\b", r"\bbox\b"]
SPECIAL_TITLE_PATTERNS = [r"\bmini-fall\b"]

# Specials that are not shown in the app (decision 2026-12-05: only real Hörspiel
# specials). Matched against the scraped title, and EXCLUDE_DESCRIPTION_PATTERNS
# against the start of the description. Regular episodes are never excluded.
EXCLUDE_TITLE_PATTERNS = [
    r"dolby atmos",
    r"360 reality audio",
    r"kopfhörer[- ]hörspiel",
    r"\bliest\b",  # readings, e.g. "Uve Teschner liest ..."
    r"planetarium",
    r"hörspiel zum kino-?film",
]
EXCLUDE_DESCRIPTION_PATTERNS = [r"hörspiel zum (\w+ )*(drei \?\?\? )?kino-?film"]

# Manual corrections, keyed by series id, then by the scraped episode number.
# "type" overrides the detected type.
OVERRIDES = {
    "ddf": {
        # Listed as "Folge 500" on the website.
        "500": {"type": "special"},
    },
}

# Human-readable names of streaming platforms found in episode links.
PLATFORMS = {
    "spotify": "Spotify",
    "apple": "Apple Music",
    "amazon": "Amazon Music",
    "deezer": "Deezer",
    "youtube": "YouTube Music",
    "horspielplayer": "Hörspielplayer",
}
