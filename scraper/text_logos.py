"""Render text logos for series without an official logo file.

Writes public/series/<id>/logo-on-dark.png and logo-on-light.png from a
free display font (committed in scraper/fonts/, licences next to them):

    wickie     Luckiest Guy (Apache 2.0)  – chunky cartoon letters, amber with
                                          a dark outline like the cover lettering
    hedda-hex  Griffy (OFL)               – witchy hand lettering, "Hedda" lila,
                                          "Hex" cyan with dark outline (cover look)

Fünf Freunde gets its official lettering instead: keyed out of play-europa's
series tile (scraper/logos/fuenf-freunde-kachel.jpg, white on green, 300 px),
upscaled 4x – white on dark, dark ink on light.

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
OUTLINE = 9  # stroke width of outlined logos at SIZE

# Per series: font + the parts of the text with their colour per theme.
LOGOS = {
    "wickie": {
        "font": "LuckiestGuy-Regular.ttf",
        # Amber of the cover lettering (#D16F02), a touch brighter.
        "parts": [("Wickie", {"dark": (232, 130, 12), "light": (232, 130, 12)})],
        "outline": (42, 22, 6),
    },
    "hedda-hex": {
        "font": "Griffy-Regular.ttf",
        "parts": [
            ("Hedda ", {"dark": (176, 92, 214), "light": (123, 46, 158)}),
            ("Hex", {"dark": (95, 208, 220), "light": (95, 208, 220)}),
        ],
        "outline": (36, 26, 48),
    },
}


def render(font, parts, theme, outline=None):
    full = "".join(text for text, _ in parts)
    stroke = OUTLINE if outline else 0
    pad = PAD + stroke
    probe = ImageDraw.Draw(Image.new("RGBA", (1, 1)))
    l, t, r, b = probe.textbbox((0, 0), full, font=font)
    im = Image.new("RGBA", (r - l + 2 * pad, b - t + 2 * pad), (0, 0, 0, 0))
    draw = ImageDraw.Draw(im)
    x = pad - l
    for text, colours in parts:
        draw.text(
            (x, pad - t),
            text,
            font=font,
            fill=(*colours[theme], 255),
            stroke_width=stroke,
            stroke_fill=(*outline, 255) if outline else None,
        )
        x += draw.textlength(text, font=font)
    return im.crop(im.getbbox())


def main():
    for series, spec in LOGOS.items():
        font = ImageFont.truetype(os.path.join(FONTS, spec["font"]), SIZE)
        out = os.path.join(ROOT, "public", "series", series)
        for theme in ("dark", "light"):
            path = os.path.join(out, f"logo-on-{theme}.png")
            render(font, spec["parts"], theme, spec.get("outline")).save(path, optimize=True)
            print(path)
    fuenf_freunde()


FF_TILE = os.path.join(ROOT, "scraper", "logos", "fuenf-freunde-kachel.jpg")
FF_BOX = (4, 70, 296, 166)  # lettering incl. "Enid Blyton" and the TM mark
FF_SCALE = 4
# The tile's green has blue <= 71, the white lettering ~255: the blue channel
# gives the coverage (anti-aliased edges keep partial alpha).
FF_BG_BLUE, FF_FULL_BLUE = 80, 235


def fuenf_freunde():
    src = Image.open(FF_TILE).convert("RGB").crop(FF_BOX)
    src = src.resize((src.width * FF_SCALE, src.height * FF_SCALE), Image.LANCZOS)
    out = os.path.join(ROOT, "public", "series", "fuenf-freunde")
    for theme, colour in (("dark", (255, 255, 255)), ("light", INK)):
        im = Image.new("RGBA", src.size)
        src_px, px = src.load(), im.load()
        for y in range(src.height):
            for x in range(src.width):
                b = src_px[x, y][2]
                a = max(0.0, min(1.0, (b - FF_BG_BLUE) / (FF_FULL_BLUE - FF_BG_BLUE)))
                if a:
                    px[x, y] = (*colour, round(a * 255))
        path = os.path.join(out, f"logo-on-{theme}.png")
        im.crop(im.getbbox()).save(path, optimize=True)
        print(path)


if __name__ == "__main__":
    main()
