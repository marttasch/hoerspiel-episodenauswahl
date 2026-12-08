"""Render text logos for series without an official logo file.

Writes public/series/<id>/logo-on-dark.png and logo-on-light.png from a
free display font (committed in scraper/fonts/, licences next to them):

    wickie     Luckiest Guy (Apache 2.0)  – chunky cartoon letters, amber with
                                          a dark outline like the cover lettering
    hedda-hex  Griffy (OFL)               – witchy hand lettering, "Hedda" lila,
                                          "Hex" cyan with dark outline (cover look)

Fünf Freunde gets its official lettering instead (mask keyed from three
1500 px covers, scraper/logos/fuenf-freunde-lettering.png) – white on dark,
dark ink on light.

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


# Keyed lettering mask (L = coverage), committed. Made once from the 1500 px
# play-europa covers of Folge 171–173 (same lettering position on all three):
# per-pixel minimum of min(R, G, B) over the covers keeps only the white
# lettering (the varying artwork underneath drops out), then a ramp
# 150 → 225 gives the alpha, cropped above the episode subtitle.
FF_LETTERING = os.path.join(ROOT, "scraper", "logos", "fuenf-freunde-lettering.png")


def fuenf_freunde():
    mask = Image.open(FF_LETTERING).convert("L")
    out = os.path.join(ROOT, "public", "series", "fuenf-freunde")
    for theme, colour in (("dark", (255, 255, 255)), ("light", INK)):
        im = Image.new("RGBA", mask.size, (*colour, 0))
        im.putalpha(mask)
        path = os.path.join(out, f"logo-on-{theme}.png")
        im.save(path, optimize=True)
        print(path)


if __name__ == "__main__":
    main()
