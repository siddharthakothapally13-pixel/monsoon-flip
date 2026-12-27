"""Rebuild Meter, the pixel typeface used in the game and demo."""

from argparse import ArgumentParser
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

DEFAULT_OUTPUT = Path(__file__).resolve().parents[1] / "assets" / "meter.ttf"

# Each byte represents one row from top to bottom. A set bit draws a pixel.
MASKS = {
    'A': "0e11111f111111",
    'B': "1e11111e11111e",
    'C': "0f10101010100f",
    'D': "1e11111111111e",
    'E': "1f10101e10101f",
    'F': "1f10101e101010",
    'G': "0f10101711110f",
    'H': "1111111f111111",
    'I': "07020202020207",
    'J': "1f02020202120c",
    'K': "11121418141211",
    'L': "1010101010101f",
    'M': "111b1515111111",
    'N': "11191515131111",
    'O': "0e11111111110e",
    'P': "1e11111e101010",
    'Q': "0e11111115120d",
    'R': "1e11111e141211",
    'S': "0f10100e01011e",
    'T': "1f040404040404",
    'U': "1111111111110e",
    'V': "11111111110a04",
    'W': "1111111515150a",
    'X': "11110a040a1111",
    'Y': "11110a04040404",
    'Z': "1f01020408101f",
    '0': "0e11111319110e",
    '1': "040c040404040e",
    '2': "1e01010e10101f",
    '3': "1e01010e01011e",
    '4': "02060a121f0202",
    '5': "1f10101e01011e",
    '6': "0e10101e11110e",
    '7': "1f010204080808",
    '8': "0e11110e11110e",
    '9': "0e11110f01010e",
    '.': "00000000000303",
    '/': "01010204081010",
    ':': "00030300030300",
    '-': "0000000f000000",
    '+': "0004041f040400",
    '!': "01010101010001",
    '?': "0e110102040004",
    ' ': "00000000000000",
    '·': "00000303000000",
    "'": "01010000000000",
    '%': "19190204081313",
    ',': "00000000030302",
    '&': "0c12140c15120d",
}


def draw_glyph(mask):
    rows = bytes.fromhex(mask)
    width = max(rows).bit_length() or 2
    pen = TTGlyphPen(None)
    for row_number, row in enumerate(rows):
        y = 600 - row_number * 100
        bits = format(row, f"0{width}b")
        # Merge adjacent pixels in each row into one rectangular contour.
        i = 0
        while i < width:
            if bits[i] == "0":
                i += 1
                continue
            left = i * 105
            while i < width and bits[i] == "1":
                i += 1
            right = i * 105 + 26
            pen.moveTo((left, y))
            pen.lineTo((left, y + 113))
            pen.lineTo((right, y + 113))
            pen.lineTo((right, y))
            pen.closePath()
    return pen.glyph(), (width * 105 + 130, 0)


def build(output):
    builder = FontBuilder(1000, isTTF=True)
    glyphs = {".notdef": TTGlyphPen(None).glyph()}
    metrics = {".notdef": (500, 0)}
    cmap = {}
    for character, mask in MASKS.items():
        name = f"uni{ord(character):04X}"
        cmap[ord(character)] = name
        glyphs[name], metrics[name] = draw_glyph(mask)

    builder.setupGlyphOrder(list(glyphs))
    builder.setupCharacterMap(cmap)
    builder.setupGlyf(glyphs)
    builder.setupHorizontalMetrics(metrics)
    builder.setupHorizontalHeader(ascent=850, descent=-150)
    builder.setupNameTable({
        "familyName": "Meter",
        "styleName": "Regular",
        "uniqueFontIdentifier": "Meter Arcade Regular 1",
        "fullName": "Meter Regular",
        "psName": "Meter-Regular",
    })
    builder.setupOS2(
        sTypoAscender=850, sTypoDescender=-150, usWinAscent=850, usWinDescent=150
    )
    builder.setupPost()
    builder.save(str(output))


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("output", nargs="?", type=Path, default=DEFAULT_OUTPUT)
    build(parser.parse_args().output)
