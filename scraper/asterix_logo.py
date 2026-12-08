"""Compose Asterix brand assets from the official lettering (public domain).

The official German "Asterix" lettering is public domain as a vector on
Wikimedia Commons (File:AsterixDeutsch.svg – the wordmark shapes without the
French accent). scraper/logos/asterix-lettering.png is its 1280 px render:
the letters in the plain logo red on transparency, plus a small ® mark.

From that one render this writes three committed files:

    public/series/asterix/backdrop.png    page background for Zufall/Folge:
                                          yellow letters + red asterisk on a
                                          black band, heavily blurred by the
                                          app (BackdropImage). NOT precached
                                          (vite.config.ts precaches logo-*).
    public/series/asterix/logo-on-dark.png   classic colourway: yellow
    public/series/asterix/logo-on-light.png  letters + red asterisk (dark) /
                                          official red lettering (light),
                                          transparent background.

The classic album look is yellow lettering with the red asterisk, on black;
the asterisk (the name-giving pun: astérisque) is drawn here – the vector
carries only the letters and the ® mark, which is cut away.

Usage:
    python scraper/asterix_logo.py
"""

import math
import os

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LETTERING = "scraper/logos/asterix-lettering.png"
OUT_DIR = os.path.join(ROOT, "public", "series", "asterix")

YELLOW = (255, 198, 30)  # Asterix yellow of the album covers (#FFC61E)
RED = (226, 0, 26)  # official logo red (#E2001A, fill of the PD vector)
# Black band around the lettering for the backdrop; the star gets the space
# the ® mark frees up at the top right.
BAND = (1500, 477)
ASTERISK_CENTER = (1352, 168)
ASTERISK_RADIUS = 124
ASTERISK_WIDTH = 46
# ® mark in the source render (isolated at the top right, no letters near).
REGISTERED_MARK = (1214, 68, 1264, 122)  # x0, y0, x1, y1


def lettering(src, colour):
    """All covered pixels recoloured, alpha (anti-aliased edges) kept, ® cut."""
    out = Image.new("RGBA", src.size)
    src_px, out_px = src.load(), out.load()
    x0, y0, x1, y1 = REGISTERED_MARK
    for y in range(src.height):
        for x in range(src.width):
            _, _, _, a = src_px[x, y]
            if a == 0 or x0 <= x < x1 and y0 <= y < y1:
                continue
            out_px[x, y] = (*colour, a)
    return out


def asterisk(canvas, colour):
    """6-armed star: three lines through the centre, rounded arm ends."""
    draw = ImageDraw.Draw(canvas)
    cx, cy = ASTERISK_CENTER
    ends = [
        (cx + ASTERISK_RADIUS * math.cos(math.radians(a)), cy + ASTERISK_RADIUS * math.sin(math.radians(a)))
        for a in range(0, 360, 60)
    ]
    for i in range(3):
        draw.line([ends[i], ends[i + 3]], fill=colour, width=ASTERISK_WIDTH)
    for x, y in ends:
        r = ASTERISK_WIDTH / 2
        draw.ellipse((x - r, y - r, x + r, y + r), fill=colour)


def logo(src, letter_colour, star_colour):
    """Transparent logo: recoloured lettering + asterisk, cropped tight."""
    canvas = Image.new("RGBA", BAND, (0, 0, 0, 0))
    letters = lettering(src, letter_colour)
    canvas.paste(letters, (0, 0), letters)
    if star_colour:
        asterisk(canvas, star_colour)
    return canvas.crop(canvas.getbbox())


def main():
    src = Image.open(os.path.join(ROOT, LETTERING)).convert("RGBA")
    os.makedirs(OUT_DIR, exist_ok=True)

    # Header logo: classic yellow letters + red asterisk on dark backgrounds,
    # the official red lettering on light ones.
    # Owner decision 2026-12-08: only the word, no asterisk.
    logo(src, YELLOW, None).save(os.path.join(OUT_DIR, "logo-on-dark.png"), optimize=True)
    logo(src, RED, None).save(os.path.join(OUT_DIR, "logo-on-light.png"), optimize=True)

    # Page backdrop: the same classic colourway on a black band.
    band = Image.new("RGB", BAND, (0, 0, 0))
    band.paste(lettering(src, YELLOW), (0, 0), lettering(src, YELLOW))
    asterisk(band, RED)
    band.save(os.path.join(OUT_DIR, "backdrop.png"), optimize=True)
    print(f"logo-on-dark, logo-on-light, backdrop ({BAND[0]}x{BAND[1]}) -> {OUT_DIR}")


if __name__ == "__main__":
    main()
