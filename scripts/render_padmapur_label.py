"""Render the print-style front label used as the bottle's GLB material."""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import math

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "bottles" / "padmapur-label.png"
W, H = 1200, 1600
PAPER = (246, 235, 209, 255)
MAROON = (91, 24, 33, 255)
INK = (72, 49, 34, 255)
GOLD = (157, 116, 48, 255)
GOLD_LIGHT = (192, 156, 83, 255)
RIVER = (81, 143, 150, 255)

image = Image.new("RGBA", (W, H), PAPER)
draw = ImageDraw.Draw(image)
nirmala = r"C:\Windows\Fonts\Nirmala.ttc"
georgia = r"C:\Windows\Fonts\georgia.ttf"
georgia_bold = r"C:\Windows\Fonts\georgiab.ttf"


def font(path, size, index=0):
    try:
        return ImageFont.truetype(path, size, index=index)
    except OSError:
        return ImageFont.truetype(georgia, size)


def centered(text, y, face, fill, stroke_width=0, stroke_fill=None):
    draw.text((W // 2, y), text, font=face, fill=fill, anchor="mm",
              stroke_width=stroke_width, stroke_fill=stroke_fill)


def lotus(cx, cy, scale=1):
    def path(points, color=GOLD, width=5):
        draw.line([(int(x * scale + cx), int(y * scale + cy)) for x, y in points], fill=color, width=max(1, int(width * scale)), joint="curve")
    path([(0, 15), (-5, -2), (0, -25), (5, -2), (0, 15)])
    path([(0, 13), (-22, 4), (-31, -12), (-14, -8), (0, 13)])
    path([(0, 13), (22, 4), (31, -12), (14, -8), (0, 13)])
    path([(-32, 15), (-16, 18), (0, 16), (16, 18), (32, 15)])


# Fine double-rule border and restrained corner ornaments.
for inset, width in ((38, 4), (52, 2)):
    draw.rounded_rectangle((inset, inset, W - inset, H - inset), radius=68, outline=GOLD if width == 4 else GOLD_LIGHT, width=width)
for x in (82, W - 82):
    for y in (88, H - 88):
        draw.ellipse((x - 5, y - 5, x + 5, y + 5), fill=GOLD)

lotus(W // 2, 122, 1.0)
centered("पद्मपुर", 235, font(nirmala, 106), MAROON)
centered("P A D M A P U R", 316, font(georgia, 27), INK)
draw.line((300, 360, 900, 360), fill=GOLD, width=3)
draw.polygon(((600, 351), (610, 360), (600, 369), (590, 360)), fill=GOLD)
centered("KUMBHA JAL", 415, font(georgia_bold, 58), INK)
centered("पवित्र गोदावरी का जल", 480, font(nirmala, 38), INK)

# Pale sky wash and a compact hand-drawn Nashik temple panorama.
draw.rounded_rectangle((112, 535, 1088, 1095), radius=28, fill=(231, 225, 201, 255))
draw.ellipse((455, 555, 745, 835), fill=(210, 219, 211, 255))
temple = (113, 76, 43, 255)
river_bg = (191, 216, 208, 255)
draw.rectangle((125, 895, 1075, 1030), fill=river_bg)


def temple_block(x, base, width, height, color=temple, tower=False):
    left, right = x - width // 2, x + width // 2
    roof_y = base - height
    draw.rectangle((left, roof_y + 60, right, base), outline=color, width=6)
    if tower:
        points = [(x, roof_y), (x - width // 3, roof_y + 54), (x - width // 2, roof_y + 88),
                  (x + width // 2, roof_y + 88), (x + width // 3, roof_y + 54), (x, roof_y)]
        draw.line(points, fill=color, width=7, joint="curve")
        draw.line((x, roof_y - 14, x, roof_y + 12), fill=color, width=5)
    else:
        draw.polygon(((left - 18, roof_y + 60), (x, roof_y + 10), (right + 18, roof_y + 60)), outline=color)
    for door_x in (x - width // 4, x + width // 4):
        draw.arc((door_x - 17, base - 70, door_x + 17, base), 180, 360, fill=color, width=5)
        draw.line((door_x - 17, base - 35, door_x - 17, base), fill=color, width=5)
        draw.line((door_x + 17, base - 35, door_x + 17, base), fill=color, width=5)


temple_block(245, 895, 190, 220, tower=True)
temple_block(468, 895, 175, 290, tower=True)
temple_block(690, 895, 190, 240, tower=True)
temple_block(935, 895, 205, 320, tower=True)
temple_block(350, 895, 105, 138, tower=False)
temple_block(800, 895, 105, 150, tower=False)
draw.line((130, 895, 1070, 895), fill=temple, width=8)
for y in (923, 952, 981):
    draw.line((145, y, 1055, y), fill=(139, 102, 62, 255), width=3)
for x in range(165, 1055, 61):
    draw.line((x, 895, x, 1000), fill=(155, 117, 71, 255), width=2)

# River bands with a little negative space between each stroke.
for row, color in enumerate((RIVER, (111, 169, 169, 255), GOLD_LIGHT)):
    y0 = 1000 + row * 18
    pts = [(x, y0 + int(12 * math.sin((x / W) * 9 * math.pi + row * .65))) for x in range(130, 1070, 12)]
    draw.line(pts, fill=color, width=5 if row < 2 else 3, joint="curve")

centered("नाशिक  ·  गोदावरी", 1150, font(nirmala, 34), INK)
centered("सिंहस्थ कुंभ २०२७", 1220, font(nirmala, 49), MAROON)
centered("SIMHASTHA 2027", 1280, font(georgia_bold, 24), GOLD)
draw.line((340, 1322, 860, 1322), fill=GOLD, width=3)
lotus(W // 2, 1370, .52)
centered("पर्वणी संग्रह  ·  500 ml", 1442, font(nirmala, 31), INK)

OUT.parent.mkdir(parents=True, exist_ok=True)
image.save(OUT, optimize=True)
print(f"Wrote {OUT}")
