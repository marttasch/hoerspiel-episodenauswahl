"""kassettenkiste.de series pages (/hoerspiele/<slug>?page=N): rows with cover
and "NN: Titel" linking to a detail page. The detail page carries "Erschienen"
(DD.MM.YYYY), Spieldauer, Label and provider buttons: a real Spotify embed,
Deezer and Amazon Music album links - plus Amazon (amzn.to) and audible
placeholders that are identical on every page of the series and are dropped.
Unnumbered extras live on a separate page (/sonderfolgen), same row layout.
The site has no episode descriptions.
"""

import re

from .common import clean_link, collect_links, fetch, page_count, safe, text

# Only links that point at a real album page are kept; everything else on a
# kassettenkiste detail page is a series-level placeholder (amzn.to, audible
# mlp, Amazon Music Unlimited landing page) or the Deezer homepage.
PROVIDER_PATTERNS = [
    (r"open\.spotify\.com/embed/album/", lambda href: href.replace("/embed/", "/")),
    (r"deezer\.com/\w+/album/", lambda href: href),
    (r"amazon\.de/dp/", lambda href: href),
]


def pages(session, cfg, delay):
    # Sonderfolgen first: the incremental scrape stops early at known regular
    # episodes, and a new special should never be missed because of that.
    if cfg.get("specials_url"):
        yield "Sonderfolgen", None, fetch(session, cfg["specials_url"], delay)
    first = fetch(session, cfg["list_url"], 0)
    count = page_count(first)
    for page in range(1, count + 1):
        yield page, count, first if page == 1 else fetch(session, f"{cfg['list_url']}?page={page}", delay)


def parse_row(row, cfg):
    label = text(row.find("h3"))
    number = re.match(r"(\d+)\s*:\s*(.+)$", label)
    img = row.select_one(".cover img")
    href = row.get("href", "")
    return {
        # The detail URL is the stable identity of an episode.
        "episode_key": href,
        "episode_label": f"Folge {number.group(1)}" if number else "Sonderfolge",
        "episode_number": number.group(1) if number else "",
        "episode_title": number.group(2) if number else label,
        "episode_age": "",
        "episode_date": "",
        "episode_image": (img.get("src", "") if img else ""),
        "episode_links": {},
        "episode_Pagelink": href,
        "episode_description": "",
    }


def parse_list(soup, cfg):
    return [safe(parse_row, row, cfg) for row in soup.select("ul.episodes a.row") if row.find("h3")]


def fill_detail(session, entry, cfg, delay):
    page = fetch(session, entry["episode_Pagelink"], delay)
    for fact in page.select("dl.facts div"):
        if text(fact.find("dt")) == "Erschienen":
            date = re.search(r"\d{2}\.\d{2}\.\d{4}", text(fact.find("dd")))
            if date:
                entry["episode_date"] = date.group()
    hrefs = []
    for a in page.select(".providers a[href]"):
        href = a["href"]
        for pattern, normalize in PROVIDER_PATTERNS:
            if re.search(pattern, href):
                hrefs.append(clean_link(normalize(href)))
                break
    entry["episode_links"] = collect_links(hrefs)
