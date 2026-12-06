"""Make light/dark-mode logo variants from a series' source logo.

The source logos are light (white) lettering, either on black (ddf) or on
transparency (ddf-kids). This writes, per series:
  public/series/<id>/logo-on-dark.png   white lettering, transparent background
  public/series/<id>/logo-on-light.png  dark lettering, transparent background
Coloured parts (the red and blue question marks) keep their colour.

Usage:
    python scraper/logos.py
"""

import os

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOURCES = {
    "ddf": "public/assets/ddf/logo.png",
    "ddf-kids": "public/assets/ddf-kids/logo.png",
    # Official logo from tkkg.de (/tkkg_relaunch/img/tkkg-logo.png).
    "tkkg": "scraper/logos/tkkg.png",
    # Cut from play-europa.de's series header (pe-header-drei-ausrufezeichen.png).
    # Its dark purple "!" would count as a half-transparent edge with FULL.
    "drei-ausrufezeichen": ("scraper/logos/drei-ausrufezeichen.png", 80),
}
DARK_INK = (22, 23, 28)  # light-mode text colour of the app
MAX_WIDTH = 800
FULL = 200  # brightness from which a pixel counts as fully covered


def variants(src, full=FULL):
    im = Image.open(src).convert("RGBA")
    if im.width > MAX_WIDTH:
        im = im.resize((MAX_WIDTH, round(im.height * MAX_WIDTH / im.width)), Image.LANCZOS)
    on_dark = Image.new("RGBA", im.size)
    on_light = Image.new("RGBA", im.size)
    src_px, dark_px, light_px = im.load(), on_dark.load(), on_light.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = src_px[x, y]
            # Black background becomes transparent. Pixels at least as bright as
            # FULL keep their exact colour; darker ones are anti-aliased edges
            # against black and get partial alpha instead.
            m = max(r, g, b)
            if m == 0 or a == 0:
                continue
            if m >= full:
                coverage, rgb = 1.0, (r, g, b)
            else:
                coverage = m / full
                rgb = tuple(min(255, round(c / coverage)) for c in (r, g, b))
            alpha = round(coverage * a)
            dark_px[x, y] = (*rgb, alpha)
            is_grey = max(rgb) - min(rgb) < 40
            light_px[x, y] = ((*DARK_INK, alpha) if is_grey else (*rgb, alpha))
    return on_dark.crop(on_dark.getbbox()), on_light.crop(on_light.getbbox())


def main():
    for series_id, source in SOURCES.items():
        rel, full = source if isinstance(source, tuple) else (source, FULL)
        src = os.path.join(ROOT, rel)
        if not os.path.exists(src):
            # The ddf/ddf-kids sources were in the legacy public/assets/ (removed);
            # their generated variants are committed.
            print(f"[{series_id}] source {rel} missing, skipped")
            continue
        on_dark, on_light = variants(src, full)
        out = os.path.join(ROOT, "public", "series", series_id)
        os.makedirs(out, exist_ok=True)
        on_dark.save(os.path.join(out, "logo-on-dark.png"), optimize=True)
        on_light.save(os.path.join(out, "logo-on-light.png"), optimize=True)
        print(f"[{series_id}] {on_dark.size[0]}x{on_dark.size[1]} -> {out}")


if __name__ == "__main__":
    main()
