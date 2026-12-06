"""tkkg.de: paginated product list (/produkte/hoerspiele?page=N). Every product
has a teaser (cover, link to the detail page) and an inline modal
(`#detail<id>`: title, "TKKG Hörspiel-Folge 239", description, streaming links
or a TKKG.lnk.to smart link). The release date is only on the detail page
("Veröffentlichkeitsdatum: 30.01.2026"); smart links are resolved there too.
"""

import re

from .common import HEADERS, collect_links, fetch, page_count, safe, text

BROWSER_HEADERS = {**HEADERS, "User-Agent": "Mozilla/5.0 (compatible; hoerspiel-episodenauswahl-scraper)"}


def pages(session, cfg, delay):
    first = fetch(session, cfg["list_url"], 0)
    count = page_count(first)
    for page in range(1, count + 1):
        yield page, count, first if page == 1 else fetch(session, f"{cfg['list_url']}?page={page}", delay)


def parse_modal(modal, soup, cfg):
    title = text(modal.find("h3"))
    label = text(modal.find("h4"))
    number = re.search(r"Folge\s+(\d+)", label)
    trigger = soup.select_one(f'a[data-modal="#{modal["id"]}"]')
    href = trigger.get("href") if trigger else ""
    page_link = cfg["root_url"] + href if href.startswith("/") else href
    image = ""
    for parent in trigger.parents if trigger else []:
        img = parent.find("img")
        if img and (img.get("src") or img.get("data-src")):
            image = img.get("src") or img.get("data-src")
            break
    heading = modal.find(lambda tag: tag.name == "h5" and text(tag) == "Inhalt")
    description = text(heading.find_next_sibling("p")) if heading else ""
    hrefs = [a["href"] for a in modal.find_all("a", href=True)]
    return {
        "episode_key": page_link or f"{label}|{title}",
        # "Folge 239" like on the DDF sites, so build.py detects regular episodes.
        "episode_label": f"Folge {number.group(1)}" if number else label,
        "episode_number": number.group(1) if number else "",
        "episode_title": title,
        "episode_age": "",
        "episode_date": "",
        "episode_image": image,
        "episode_links": collect_links(hrefs),
        "episode_smartlink": next((h for h in hrefs if ".lnk.to/" in h), ""),
        "episode_Pagelink": page_link,
        "episode_description": description,
    }


def parse_list(soup, cfg):
    return [safe(parse_modal, modal, soup, cfg) for modal in soup.select('div[id^="detail"]') if modal.find("h3")]


def fill_detail(session, entry, cfg, delay):
    if entry["episode_Pagelink"]:
        detail = fetch(session, entry["episode_Pagelink"], delay)
        date = re.search(r"Veröffentlich\w*:?\s*(\d{2}\.\d{2}\.\d{4})", detail.get_text(" "))
        if date:
            entry["episode_date"] = date.group(1)
    smartlink = entry.pop("episode_smartlink", "")
    if smartlink:
        # The smart link page lists the album on every service (partly in
        # attributes/scripts, so search the whole HTML for URLs).
        page = fetch(session, smartlink, delay, BROWSER_HEADERS)
        resolved = collect_links(re.findall(r"https://[^\"'\s<>\\]+", str(page)))
        entry["episode_links"] = dict(sorted({**resolved, **entry["episode_links"]}.items()))
