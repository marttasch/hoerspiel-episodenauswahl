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
