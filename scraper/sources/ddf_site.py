"""dreifragezeichen.de / dreifragezeichen-kids.de: expandable cards on paginated
list pages; full title and description on the detail page.

Moved unchanged from scrape.py (originally web-scraping/webscrape_ddf.py from
dreiFragezeichen_episodePicker), so existing raw data keeps matching.
"""

import re

from .common import fetch, safe

LINK_KEYS = ["spotify", "apple", "amazon", "youtube", "deezer", "horspielplayer"]


def pages(session, cfg, delay):
    first = fetch(session, cfg["list_url"], 0)
    count = int(first.find("ul", class_="pagination").find_all("li")[-2].get_text(strip=True))
    for page in range(1, count + 1):
        yield page, count, first if page == 1 else fetch(session, f"{cfg['list_url']}?page={page}", delay)


def parse_card(card, root_url):
    label = card.find("span", class_="d-block").get_text(strip=True)
    title = " ".join(card.find("h3", class_="card-title").get_text().split())

    meta = card.find("div", class_="card-expander-content-title").find_all("span", class_="d-inline")
    age = "".join(ch for ch in meta[1].get_text() if ch.isdigit()) if len(meta) > 1 else ""
    date_match = re.search(r"\d{2}\.\d{2}\.\d{4}", meta[2].get_text()) if len(meta) > 2 else None

    image = card.find("img", class_="product-thumb")["src"]
    if not image.startswith("http"):
        image = "https:" + image

    links = {}
    social = card.find("div", class_="social-row")
    for a in social.find_all("a") if social else []:
        href = a.get("href") or ""
        for key in LINK_KEYS:
            if key in href and key not in links:
                links[key] = href
                break

    page_href = card.find("div", class_="card-expander-content").find("a").get("href")
    number_match = re.search(r"Folge\s+(\d+)", label)
    page_link = root_url + page_href if page_href.startswith("/") else page_href

    return {
        "episode_key": page_link,
        "episode_label": label,
        "episode_number": number_match.group(1) if number_match else "",
        "episode_title": title,
        "episode_age": age,
        "episode_date": date_match.group() if date_match else "",
        "episode_image": image,
        "episode_links": dict(sorted(links.items())),
        "episode_Pagelink": page_link,
        "episode_description": "",
    }


def parse_list(soup, cfg):
    return [safe(parse_card, card, cfg["root_url"]) for card in soup.find_all("div", class_="card-expandable")]


def fill_detail(session, entry, cfg, delay):
    detail = fetch(session, entry["episode_Pagelink"], delay)
    # List cards shorten long titles with "...". The detail page's og:title has
    # the full one ("Die drei ??? - und der giftige Gockel | Physical CD Audio drama").
    # (Its <h1> is only "Die drei ???, Folge 47" for regular episodes.)
    og = detail.find("meta", attrs={"property": "og:title"})
    og_title = " ".join(og["content"].split()).rsplit(" | ", 1)[0] if og and og.get("content") else ""
    if og_title:
        entry["episode_title"] = og_title
    info = detail.find("div", id="info-inhalt")
    if info and info.find("p"):
        entry["episode_description"] = info.find("p").get_text().strip()
