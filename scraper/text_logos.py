"""Render text logos for series without an official logo file.

Writes public/series/<id>/logo-on-dark.png and logo-on-light.png from a
free display font (committed in scraper/fonts/, licences next to them):

    wickie     Luckiest Guy (Apache 2.0)  – chunky cartoon letters, nordic blue
    hedda-hex  Griffy (OFL)               – witchy hand lettering, "Hex" in magenta

The logos serve the header, the Serien card and (unblurred) the Zufall/Folge
backdrop (`backdrop: { type: 'logo' }`).

Usage:
    python scraper/text_logos.py
"""

import os

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTS = os.path.join(ROOT, "scraper", "fonts")
SIZE = 220  # font size in px; the result is ~800 px wide at most
PAD = 12
WHITE = (245, 245, 240)
INK = (22, 23, 28)  # light-mode text colour of the app

# Per series: font + the parts of the text with their colour per theme.
LOGOS = {
    "wickie": {
        "font": "LuckiestGuy-Regular.ttf",
        "parts": [("Wickie", {"dark": (79, 168, 201), "light": (15, 95, 122)})],
    },
    "hedda-hex": {
        "font": "Griffy-Regular.ttf",
        "parts": [
            ("Hedda ", {"dark": WHITE, "light": INK}),
            ("Hex", {"dark": (226, 64, 160), "light": (176, 35, 122)}),
        ],
    },
}


def render(font, parts, theme):
    full = "".join(text for text, _ in parts)
    probe = ImageDraw.Draw(Image.new("RGBA", (1, 1)))
    l, t, r, b = probe.textbbox((0, 0), full, font=font)
    im = Image.new("RGBA", (r - l + 2 * PAD, b - t + 2 * PAD), (0, 0, 0, 0))
    draw = ImageDraw.Draw(im)
    x = PAD - l
    for text, colours in parts:
        draw.text((x, PAD - t), text, font=font, fill=(*colours[theme], 255))
        x += draw.textlength(text, font=font)
    return im.crop(im.getbbox())


def main():
    for series, spec in LOGOS.items():
        font = ImageFont.truetype(os.path.join(FONTS, spec["font"]), SIZE)
        out = os.path.join(ROOT, "public", "series", series)
        for theme in ("dark", "light"):
            path = os.path.join(out, f"logo-on-{theme}.png")
            render(font, spec["parts"], theme).save(path, optimize=True)
            print(path)


if __name__ == "__main__":
    main()
