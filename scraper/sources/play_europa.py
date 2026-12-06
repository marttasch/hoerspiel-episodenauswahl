"""play-europa.de product lists (/produktwelt/hoerspiele/produktliste/<slug>?page=N):
teasers with "Fünf Freunde - 173", title, description and cover. The detail
pages there are broken (redirect loop), so there is no date, age or streaming
link; catalog.py fills date and links from Deezer/Apple.
"""

import re

from .common import fetch, page_count, safe, text


def pages(session, cfg, delay):
    first = fetch(session, cfg["list_url"], 0)
    count = page_count(first)
    for page in range(1, count + 1):
        yield page, count, first if page == 1 else fetch(session, f"{cfg['list_url']}?page={page}", delay)


def parse_teaser(teaser, cfg):
    body = teaser.select_one(".news-teaser-body")
    label = text(body.find("h4"))
    title = text(body.find("h5"))
    number = re.search(r"-\s*(\d+)\s*$", label)
    img = teaser.select_one(".news-teaser-hero img")
    image = img.get("src", "") if img else ""
    return {
        "episode_key": f"{label}|{title}",
        "episode_label": f"Folge {number.group(1)}" if number else "Special",
        "episode_number": number.group(1) if number else "",
        "episode_title": title,
        "episode_age": "",
        "episode_date": "",
        "episode_image": image if image.startswith("http") or not image else "https:" + image,
        "episode_links": {},
        # Detail pages are broken; "Mehr Infos" opens the series page instead.
        "episode_Pagelink": cfg.get("page_url", ""),
        "episode_description": " ".join(filter(None, (paragraph_text(p) for p in body.find_all("p")))),
    }


def paragraph_text(p):
    """Double episodes start each story's paragraph with its title underlined
    ("<u>Das Recycling-Theater</u><br>Als die …"): keep it as "Titel: …"."""
    heading = p.find("u")
    if heading and text(heading) and text(p).startswith(text(heading)):
        title = text(heading)
        heading.extract()
        rest = text(p)
        return f"{title}: {rest}" if rest else title
    return text(p)


def parse_list(soup, cfg):
    return [safe(parse_teaser, t, cfg) for t in soup.select(".news-teaser") if t.select_one(".news-teaser-body h5")]


def fill_detail(session, entry, cfg, delay):
    """Nothing to add: everything the site has is in the list."""
