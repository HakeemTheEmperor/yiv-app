#!/usr/bin/env python3
"""Generate the YIV icon PNG set — the oxblood framed-"Y" tile (decisions/0022,
docs/brand.md; vector source public/yiv-icon.svg).

Pillow-drawn rather than rasterised from the SVG so it has no native-rasteriser
or font dependency: the "Y" is a constructed stroked path (not a Fraunces
glyph), matching the committed yiv-icon.svg. Each size is drawn on the 64-unit
brand grid at 4x supersample and downscaled (LANCZOS) for clean edges. Corners
drop at <=20px (Y only), per the spec.

One-off authoring step; outputs are committed to public/. Run:  python scripts/build-icons.py
(needs Pillow; not part of `npm run build`.)
"""
from pathlib import Path
from PIL import Image, ImageDraw

OX = (138, 36, 50)     # oxblood #8a2432 — the tile
PAPER = (244, 233, 223)  # paper #f4e9df — the Y and the corners
SS = 4                 # supersample factor
GRID = 64              # brand viewBox

PUBLIC = Path(__file__).resolve().parent.parent / "public"

# Y as three round-capped strokes on the 64 grid (apex at 32,33).
Y_STROKES = [((19, 16.5), (32, 33)), ((45, 16.5), (32, 33)), ((32, 33), (32, 47.5))]
Y_WIDTH = 5.5
Y_WIDTH_BIG = 6.5  # heavier when the corners are dropped (16px, Y fills more)

# Eight crop-corner strokes (arm 7) as (x0,y0,x1,y1) on the 64 grid.
CORNERS = [
    (12, 12, 19, 12), (12, 12, 12, 19),
    (52, 12, 45, 12), (52, 12, 52, 19),
    (12, 52, 19, 52), (12, 52, 12, 45),
    (52, 52, 45, 52), (52, 52, 52, 45),
]
CORNER_WIDTH = 2.5


def draw_tile(size: int, corners: bool) -> Image.Image:
    px = size * SS
    scale = px / GRID
    img = Image.new("RGBA", (px, px), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    radius = 14 * scale
    d.rounded_rectangle([0, 0, px - 1, px - 1], radius=radius, fill=OX)

    if corners:
        w = max(1, round(CORNER_WIDTH * scale))
        for x0, y0, x1, y1 in CORNERS:
            d.line([x0 * scale, y0 * scale, x1 * scale, y1 * scale], fill=PAPER, width=w)

    yw = (Y_WIDTH if corners else Y_WIDTH_BIG) * scale
    # Nudge/scale the Y up a touch when it stands alone (no corners).
    cx, cy, k = (32, 32, 1.0) if corners else (32, 33, 1.18)
    for (ax, ay), (bx, by) in Y_STROKES:
        p0 = ((ax - 32) * k + cx, (ay - 33) * k + cy)
        p1 = ((bx - 32) * k + cx, (by - 33) * k + cy)
        seg = [p0[0] * scale, p0[1] * scale, p1[0] * scale, p1[1] * scale]
        d.line(seg, fill=PAPER, width=round(yw))
        # round caps/joins: dab a circle at each endpoint
        r = yw / 2
        for ex, ey in (p0, p1):
            d.ellipse(
                [ex * scale - r, ey * scale - r, ex * scale + r, ey * scale + r],
                fill=PAPER,
            )

    return img.resize((size, size), Image.LANCZOS)


def main() -> None:
    PUBLIC.mkdir(exist_ok=True)
    jobs = [
        ("apple-touch-icon.png", 180, True),
        ("icon-512.png", 512, True),
        ("icon-192.png", 192, True),
        ("favicon-32.png", 32, True),
        ("favicon-16.png", 16, False),  # Y only
    ]
    for name, size, corners in jobs:
        draw_tile(size, corners).save(PUBLIC / name)
        print(f"wrote public/{name} ({size}px, corners={corners})")


if __name__ == "__main__":
    main()
