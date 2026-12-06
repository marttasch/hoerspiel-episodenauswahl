"""play-europa.de product lists (/produktwelt/hoerspiele/produktliste/<slug>?page=N):
teasers with "Fünf Freunde - 173", title, description, cover and a link to
the detail page. The detail page has a "Jetzt anhören" smart link
(EUROPA.lnk.to/…), resolved into per-platform links; it has no release date,
catalog.py fills that from Deezer/Apple.
"""

import re
from urllib.parse import urljoin

from .common import fetch, page_count, resolve_smartlink, safe, text

SITE = "https://www.play-europa.de"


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
    detail = body.select_one("a.btn-next[href]")
    return {
        "episode_key": f"{label}|{title}",
        "episode_label": f"Folge {number.group(1)}" if number else "Special",
        "episode_number": number.group(1) if number else "",
        "episode_title": title,
        "episode_age": "",
        "episode_date": "",
        "episode_image": image if image.startswith("http") or not image else "https:" + image,
        "episode_links": {},
        # Series page as fallback when there is no detail page.
        "episode_Pagelink": urljoin(SITE, detail["href"]) if detail else cfg.get("page_url", ""),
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
    """Streaming links from the detail page's smart link."""
    if not entry["episode_Pagelink"] or entry["episode_Pagelink"] == cfg.get("page_url"):
        return
    try:
        page = fetch(session, entry["episode_Pagelink"], delay)
    except Exception:
        # Some teasers link to a deleted page: "Mehr Infos" opens the series page.
        entry["episode_Pagelink"] = cfg.get("page_url", "")
        raise
    smartlink = next((a["href"].strip() for a in page.find_all("a", href=True) if ".lnk.to/" in a["href"].lower()), "")
    if smartlink:
        entry["episode_links"] = dict(sorted({**resolve_smartlink(session, smartlink, delay), **entry["episode_links"]}.items()))
