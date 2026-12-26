"""Turns the webapp's fonts into the ones of the screen (lib/ui/src/Fonts.cpp).

    pip install fonttools brotli pillow
    python tools/fonts.py          # after npm install in webapp/

The format is VLW, from Processing, which LovyanGFX draws with smooth edges.
"""
import io
import struct
import unicodedata
from pathlib import Path

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
MODULES = ROOT / "webapp/node_modules"
OUTPUT = ROOT / "microcontroller/lib/ui/src/Fonts.cpp"

CAPRASIMO = [MODULES / f"@fontsource/caprasimo/files/caprasimo-{part}-400-normal.woff2" for part in ("latin", "latin-ext")]
OUTFIT = [MODULES / f"@fontsource-variable/outfit/files/outfit-{part}-wght-normal.woff2" for part in ("latin", "latin-ext")]

# name, files, size in pixels, weight
FONTS = [
    ("TITLE", CAPRASIMO, 27, None),
    ("HEADING", CAPRASIMO, 17, None),
    ("TEXT", OUTFIT, 17, 500),
    ("SMALL", OUTFIT, 14, 500),
]
CHARACTERS = [*range(0x21, 0x7F), *range(0xA1, 0x180), *map(ord, "ȘșȚț–—‘’‚“”„•…")]

# Letters that the font does not have are made with a plain one and its accent
ACCENTS = {"\u030c": "ˇ", "\u0301": "´", "\u0304": "ˉ", "\u030b": "˝", "\u0327": "¸", "\u0326": "¸", "\u0307": "¨", "\u030a": "˚"}
PLAIN = {"ł": "l", "Ł": "L", "đ": "d", "Đ": "D", "ħ": "h", "Ħ": "H", "ı": "i"}


class Face:
    def __init__(self, files, size, weight):
        self.parts = []
        for file in files:
            font = TTFont(file)
            font.flavor = None
            data = io.BytesIO()
            font.save(data)
            data.seek(0)
            drawn = ImageFont.truetype(data, size)
            if weight:
                drawn.set_variation_by_axes([weight])
            self.parts.append((set(font.getBestCmap()), drawn))

    def font_of(self, character):
        return next((font for characters, font in self.parts if ord(character) in characters), None)

    def draw(self, character):
        """Returns (image, left, top over the baseline, advance), or None if it cannot be drawn."""
        font = self.font_of(character)
        if font:
            left, top, right, bottom = font.getbbox(character, anchor="ls")
            image = Image.new("L", (max(right - left, 1), max(bottom - top, 1)))
            ImageDraw.Draw(image).text((-left, -top), character, 255, font, anchor="ls")
            return image, left, -top, round(font.getlength(character))
        plain, *marks = unicodedata.normalize("NFD", character)
        plain = PLAIN.get(plain, plain)
        base = self.draw(plain) if plain != character or marks else None
        mark = self.draw(ACCENTS[marks[0]]) if base and marks and marks[0] in ACCENTS else None
        return self.join(base, mark, below=marks[0] in "\u0327\u0326") if mark else base

    @staticmethod
    def join(base, mark, below):
        image, left, top, advance = base
        accent = mark[0]
        accent_top = mark[2] if below else max(mark[2], top + 1 + accent.height)
        accent_left = left + (image.width - accent.width) // 2
        x = min(left, accent_left)
        y = max(top, accent_top)
        width = max(left + image.width, accent_left + accent.width) - x
        height = y - min(top - image.height, accent_top - accent.height)
        joined = Image.new("L", (width, height))
        joined.paste(image, (left - x, y - top))
        joined.paste(accent, (accent_left - x, y - accent_top), accent)
        return joined, x, y, advance


def build(files, size, weight):
    face = Face(files, size, weight)
    ascent = face.draw("d")[2]
    image, _, top, _ = face.draw("p")
    header, bitmaps, count = b"", b"", 0
    for code in CHARACTERS:
        glyph = face.draw(chr(code))
        if not glyph:
            continue
        image, left, top, advance = glyph
        header += struct.pack(">7i", code, image.height, image.width, advance, top, left, 0)
        bitmaps += image.tobytes()
        count += 1
    descent = face.draw("p")[0].height - face.draw("p")[2]
    return struct.pack(">6i", count, 11, size, 0, ascent, descent) + header + bitmaps


def main():
    parts = ["// Made by tools/fonts.py. Caprasimo and Outfit, both under the SIL Open Font License 1.1.\n", '#include "Fonts.h"\n']
    for name, files, size, weight in FONTS:
        data = build(files, size, weight)
        print(name, len(data), "bytes")
        lines = [",".join(map(str, data[i:i + 32])) for i in range(0, len(data), 32)]
        parts.append(f"\nalignas(4) const uint8_t Fonts::{name}[{len(data)}] = {{\n" + ",\n".join(lines) + "};\n")
    OUTPUT.write_text("".join(parts))


main()
