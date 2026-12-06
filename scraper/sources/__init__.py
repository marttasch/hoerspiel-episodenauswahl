"""Website sources for scrape.py: one module per site layout.

Each module provides:
    pages(session, cfg, delay)       -> iterator of (page_number, page_count, soup)
    parse_list(soup, cfg)            -> list of raw entries (see scrape.py), each with
                                        a stable `episode_key`; an item that could not
                                        be parsed is an Exception in the list
    fill_detail(session, entry, cfg, delay) -> completes a new entry in place
                                        (detail page, link resolution); may raise
"""

from . import ddf_site, kassettenkiste, play_europa, tkkg_site

SOURCES = {
    "ddf-site": ddf_site,
    "tkkg-site": tkkg_site,
    "play-europa": play_europa,
    "kassettenkiste": kassettenkiste,
}
