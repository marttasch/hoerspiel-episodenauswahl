"""Per-series configuration for the scraper and the build step.

To add a series: add an entry here (and, if its website differs, a source
module in sources/). The `id` must match the app's series id (src/config/series).

Keys: `source` (website layout, default "ddf-site"), `list_url`, `root_url`,
`page_url` (play-europa: series page, used as "Mehr Infos"), `title_prefixes`,
`catalog` (Deezer/Apple artist ids for catalog.py: fills missing dates, links
and episodes).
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
    "tkkg": {
        "name": "TKKG",
        "source": "tkkg-site",
        "root_url": "https://www.tkkg.de",
        "list_url": "https://www.tkkg.de/produkte/hoerspiele",
        "title_prefixes": ["TKKG"],
        # tkkg.de numbers these like episodes (sharing a number with the real
        # Folge): Adventskalender, the re-recording of Folge 1, the live album.
        "special_title_patterns": [r"adventskalender", r"\(neuaufnahme\)", r"live-album", r"^die weihnachtsgeiseln$"],
        # tkkg.de only lists Folge 100+; 1–99 are the "TKKG Retro-Archiv" (on
        # play-europa.de, and its own artist on Deezer/Apple).
        "extra_sources": [
            {
                "source": "play-europa",
                "list_url": "https://www.play-europa.de/produktwelt/hoerspiele/produktliste/tkkg-retro-archiv",
                "page_url": "https://www.tkkg.de/produkte/retro-archiv",
            }
        ],
        "catalog": {"deezer": [373844, 54161672], "apple": [191548811, 1442197513]},
    },
    "drei-ausrufezeichen": {
        "name": "Die drei !!!",
        "source": "play-europa",
        "list_url": "https://www.play-europa.de/produktwelt/hoerspiele/produktliste/die-drei-6",
        "page_url": "https://www.play-europa.de/produktwelt/hoerspiele/die-drei-ausrufezeichen",
        "title_prefixes": ["Die drei !!!"],
        # Adventskalender are numbered by year on the website ("Folge 2013").
        "special_title_patterns": [r"adventskalender"],
        "catalog": {"deezer": [6047276], "apple": [329049924]},
    },
    "fuenf-freunde": {
        "name": "Fünf Freunde",
        "source": "play-europa",
        "list_url": "https://www.play-europa.de/produktwelt/hoerspiele/produktliste/fuenf-freunde",
        "page_url": "https://www.play-europa.de/produktwelt/hoerspiele/fuenf-freunde",
        "title_prefixes": ["Fünf Freunde"],
        "catalog": {"deezer": [316920], "apple": [216347875]},
    },
    "hedda-hex": {
        "name": "Hedda Hex",
        "source": "play-europa",
        "list_url": "https://www.play-europa.de/produktwelt/hoerspiele/produktliste/hedda-hex",
        "page_url": "https://www.play-europa.de/produktwelt/hoerspiele/hedda-hex",
        "title_prefixes": ["Hedda Hex"],
        "catalog": {"deezer": [109225042], "apple": [1534558064]},
    },
    "wickie": {
        "name": "Wickie und die starken Männer",
        "source": "play-europa",
        "list_url": "https://www.play-europa.de/produktwelt/hoerspiele/produktliste/wickie",
        # The trailing dash is correct (the URL without it is a 404).
        "page_url": "https://www.play-europa.de/produktwelt/hoerspiele/wickie-",
        "title_prefixes": ["Wickie und die starken Männer", "Wickie"],
        # Only the classic 1974–79 Hörspiele: play-europa (and Deezer/Apple)
        # also list the CGI remake with the same numbers 1–12, its titles end
        # in "(CGI)". "Seemannslieder" is a music album. These patterns drop
        # regular episodes too (unlike the global excludes).
        "exclude_title_patterns": [r"\(\s*cgi\s*\)$", r"seemannslieder"],
        "catalog": {
            "deezer": [78315],
            "apple": [26247225],
            # Deezer only has uniform 2015 re-release dates and Apple placeholder
            # junk (1974-01-01, 2012-01-01): dates come from the original
            # fontana LPs instead (scraper/manual/wickie.json, per volume).
            "dates": False,
            # Same filter for the catalogs, plus the junk releases a rapper
            # filed under the same "Wickie" artist page ("Start from the Day
            # One", "New Way", ...): they are unnumbered, this is belt and braces.
            "exclude_patterns": [r"\(\s*cgi\s*\)$", r"seemannslieder", r"start from the day", r"\bnew way\b"],
        },
    },
    "asterix": {
        "name": "Asterix",
        "source": "kassettenkiste",
        "root_url": "https://kassettenkiste.de",
        "list_url": "https://kassettenkiste.de/hoerspiele/asterix",
        # The unnumbered Sonderfolge ("Der goldene Hinkelstein") has its own page.
        "specials_url": "https://kassettenkiste.de/hoerspiele/asterix/sonderfolgen",
        # Titles are the real album titles and may start with "Asterix"
        # ("Asterix und Kleopatra") - nothing to strip.
        "title_prefixes": [],
        "catalog": {"deezer": [64859], "apple": [29282350]},
    },
    "minions-gru": {
        "name": "Minions & Gru",
        # Not an Europa series and no website lists these as episodes: all 7
        # Original-Hörspiele zum Kinofilm live in scraper/manual/minions-gru.json
        # (numbered by release). Dates, links and covers come from the Deezer and
        # Apple APIs and the label pages (Karussell, Edel Kids); catalog.py cannot
        # enrich them (unnumbered album titles, "Kinofilm" is excluded globally
        # for number matching), so no `catalog` entry.
        "title_prefixes": [],
    },
}

# Catalog albums (Deezer/Apple) that are not episodes, although they carry a
# number ("1 - Das Original-Hörspiel zum Kinofilm"). Case-insensitive.
CATALOG_EXCLUDE_PATTERNS = [r"kinofilm", r"soundtrack", r"titelsong", r"adventskalender", r"\bbox\b", r"hörbuch"]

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
    r"hörspiel zum (kino-?)?film",
    r"\(ep\)$",  # music EPs, e.g. Die drei !!! "California (EP)"
]
EXCLUDE_DESCRIPTION_PATTERNS = [r"hörspiel zum (\w+ )*(drei \?\?\? )?kino-?film"]

# Manual corrections, keyed by series id, then by the scraped episode number.
# "type" overrides the detected type.
OVERRIDES = {
    "ddf": {
        # Listed as "Folge 500" on the website.
        "500": {"type": "special"},
    },
    "drei-ausrufezeichen": {
        # "Das Original Hörspiel zum Kinofilm", listed as Folge 500.
        "500": {"type": "special"},
    },
    "tkkg": {
        # "Jede Legende hat ihren Anfang (Hörspiel zum Kinofilm)", listed as
        # Folge 500: as a special it is left out by EXCLUDE_TITLE_PATTERNS.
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
