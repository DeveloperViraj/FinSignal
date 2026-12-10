"""Generate FinSignal's favicon and app icons.

The mark is the one `dashboard/src/components/ui/Logo.tsx` draws: three
ascending signal bars inside a rounded frame, on a 20-unit grid. This script
reproduces that geometry so the browser tab, the home-screen icon and the
link-preview card show the same mark as the product, and can be regenerated
instead of hand-edited.

    python scripts/brand_assets.py

Writes into dashboard/src/app/ (Next.js file-based metadata):
    icon.svg, favicon.ico, apple-icon.png

Needs Pillow. The link-preview cards are not made here: they are drawn from
code at build time (dashboard/src/app/opengraph-image.tsx), so their headline
and address cannot fall out of step with the site the way a committed PNG did.
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw

APP = Path(__file__).resolve().parent.parent / "dashboard" / "src" / "app"

BG = (10, 11, 13)          # --p-base, dark theme
ACCENT = (91, 154, 224)    # --accent
INK = (230, 232, 235)      # --ink
INK_MUTED = (163, 171, 182)
RULE = (30, 34, 40)

SS = 8  # supersampling factor for anti-aliasing

# Geometry of LogoMark, in its 20-unit grid: (x, y, w, h, rx, opacity)
FRAME = (0.75, 0.75, 18.5, 18.5, 4.25)
FRAME_STROKE = 1.5
BARS = ((4.75, 10.5, 2.5, 5.0, 0.75, 1.0), (8.75, 7.5, 2.5, 8.0, 0.75, 1.0), (12.75, 4.5, 2.5, 11.0, 0.75, 0.55))


def draw_mark(canvas: Image.Image, left: float, top: float, size: float, color=ACCENT) -> None:
    """Draw the mark with its 20-unit grid scaled to `size` pixels."""
    k = size / 20.0
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    x, y, w, h, rx = FRAME
    d.rounded_rectangle(
        [left + x * k, top + y * k, left + (x + w) * k, top + (y + h) * k],
        radius=rx * k, outline=color + (255,), width=max(1, round(FRAME_STROKE * k)),
    )
    for bx, by, bw, bh, brx, opacity in BARS:
        d.rounded_rectangle(
            [left + bx * k, top + by * k, left + (bx + bw) * k, top + (by + bh) * k],
            radius=brx * k, fill=color + (round(255 * opacity),),
        )
    canvas.alpha_composite(layer)


def tile(px: int, radius_ratio: float = 0.22, pad_ratio: float = 0.14) -> Image.Image:
    """A square icon: dark rounded tile, mark centred inside."""
    big = px * SS
    img = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, big - 1, big - 1], radius=big * radius_ratio, fill=BG + (255,))
    pad = big * pad_ratio
    draw_mark(img, pad, pad, big - 2 * pad)
    return img.resize((px, px), Image.LANCZOS)


def write_icons() -> None:
    sizes = (16, 32, 48)
    base = tile(256)
    base.save(APP / "favicon.ico", format="ICO", sizes=[(s, s) for s in sizes])
    tile(180, radius_ratio=0.0, pad_ratio=0.2).convert("RGB").save(APP / "apple-icon.png", optimize=True)

    k = 32 / 20.0
    pad = 32 * 0.14
    inner = 32 - 2 * pad
    k = inner / 20.0
    x, y, w, h, rx = FRAME
    bars = "".join(
        f'<rect x="{pad + bx * k:.3f}" y="{pad + by * k:.3f}" width="{bw * k:.3f}" height="{bh * k:.3f}" '
        f'rx="{brx * k:.3f}" fill="#5b9ae0"' + (f' opacity="{op}"' if op != 1.0 else "") + "/>"
        for bx, by, bw, bh, brx, op in BARS
    )
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32">'
        '<title>FinSignal</title>'
        '<rect width="32" height="32" rx="7" fill="#0a0b0d"/>'
        f'<rect x="{pad + x * k:.3f}" y="{pad + y * k:.3f}" width="{w * k:.3f}" height="{h * k:.3f}" rx="{rx * k:.3f}" '
        f'fill="none" stroke="#5b9ae0" stroke-width="{FRAME_STROKE * k:.3f}"/>'
        f"{bars}</svg>\n"
    )
    (APP / "icon.svg").write_text(svg)


def main() -> int:
    if not APP.is_dir():
        print(f"missing {APP}", file=sys.stderr)
        return 1
    write_icons()
    for name in ("icon.svg", "favicon.ico", "apple-icon.png"):
        print(f"{name:22} {(APP / name).stat().st_size:>8} bytes")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
