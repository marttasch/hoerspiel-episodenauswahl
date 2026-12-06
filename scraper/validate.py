"""Check the built data in public/series/<series>/ for consistency.

Errors (exit code 1): bad ids, duplicate ids or numbers, missing covers,
invalid types or dates, failed spot checks.
Warnings: gaps in regular episode numbers, missing descriptions or links.

Usage:
    python scraper/validate.py
"""

import json
import os
import re
import sys

from config import SERIES

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TYPES = {"regular", "special", "box"}
SPOT_CHECKS = {
    "ddf": {1: "Super-Papagei", 6: "sprechende Totenkopf", 47: "giftige Gockel", 235: "und das Fantasmofon"},
    "ddf-kids": {1: "Panik im Paradies", 2: "Radio Rocky Beach"},
    "wickie": {1: "Falle", 7: "Olympiade", 15: "goldene Schwert"},
    "asterix": {1: "Gallier", 5: "goldene Sichel", 39: "Greif", 41: "Lusitanien"},
}


def validate(series_id):
    errors, warnings = [], []
    base = os.path.join(ROOT, "public", "series", series_id)
    if not os.path.isfile(os.path.join(base, "episodes.json")):
        print(f"[{series_id}] no episodes.json yet, skipped")
        return True
    with open(os.path.join(base, "episodes.json"), encoding="utf-8") as f:
        data = json.load(f)
    if data.get("series") != series_id:
        errors.append(f"'series' is {data.get('series')!r}")
    episodes = data["episodes"]

    ids, numbers = set(), {}
    for e in episodes:
        if not re.fullmatch(rf"{re.escape(series_id)}-[a-z0-9-]+", e["id"]):
            errors.append(f"bad id {e['id']!r}")
        if e["id"] in ids:
            errors.append(f"duplicate id {e['id']}")
        ids.add(e["id"])
        if e["type"] not in TYPES:
            errors.append(f"{e['id']}: bad type {e['type']!r}")
        if e["type"] == "regular":
            if not isinstance(e["number"], int):
                errors.append(f"{e['id']}: regular episode without number")
            elif e["number"] in numbers:
                errors.append(f"{e['id']}: number {e['number']} also used by {numbers[e['number']]}")
            else:
                numbers[e["number"]] = e["id"]
        if e["date"] is None:
            warnings.append(f"{e['id']}: no date")
        elif not re.fullmatch(r"\d{4}-\d{2}-\d{2}", e["date"]):
            errors.append(f"{e['id']}: bad date {e['date']!r}")
        if not e["cover"]:
            errors.append(f"{e['id']}: no cover")
        elif not os.path.isfile(os.path.join(base, e["cover"])):
            errors.append(f"{e['id']}: cover file missing ({e['cover']})")
        if e["title"].startswith("Die drei ???"):
            errors.append(f"{e['id']}: title still starts with the series name ({e['title']!r})")
        if not e["description"]:
            warnings.append(f"{e['id']}: no description")
        if not e["links"]:
            warnings.append(f"{e['id']}: no streaming links")

    if numbers:
        gaps = sorted(set(range(1, max(numbers) + 1)) - set(numbers))
        if gaps:
            warnings.append(f"missing regular numbers: {gaps}")

    for number, fragment in SPOT_CHECKS.get(series_id, {}).items():
        ep = next((e for e in episodes if e["number"] == number), None)
        if ep is None or fragment not in ep["title"]:
            errors.append(f"spot check: Folge {number} should contain {fragment!r}, got {ep and ep['title']!r}")

    counts = {t: sum(1 for e in episodes if e["type"] == t) for t in sorted(TYPES)}
    print(f"[{series_id}] {len(episodes)} entries {counts}: {len(errors)} errors, {len(warnings)} warnings")
    for w in warnings:
        print(f"  warning: {w}")
    for e in errors:
        print(f"  ERROR: {e}")
    return not errors


def main():
    ok = all([validate(series_id) for series_id in SERIES])
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
