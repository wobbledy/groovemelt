"""Draws the icon: a record melting off the turntable. Needs playwright for the PNGs."""
import math
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).parents[1]
STOPS = [(244, 189, 66), (255, 122, 60), (240, 62, 140), (150, 92, 240), (40, 200, 170)]


def color(part):
    spot = part * (len(STOPS) - 1)
    i = min(len(STOPS) - 2, int(spot))
    return "#%02x%02x%02x" % tuple(round(a + (b - a) * (spot - i)) for a, b in zip(STOPS[i], STOPS[i + 1]))


def sag(angle, r):  # the lower half runs down in three drips
    down = max(0, math.sin(angle))
    return down ** 2 * (r / 180) ** 3 * (34 + 46 * math.cos(angle * 6 + 0.35) ** 2 * (1 if abs(math.cos(angle)) < 0.75 else 0.3))


def ring(r, bend=0.0, twist=0.0):
    points = []
    for n in range(180):
        a = n / 180 * math.tau
        s = r + bend * math.sin(a * 6 + twist)
        points.append(f"{256 + s * math.cos(a):.1f} {226 + s * math.sin(a) + sag(a, s):.1f}")
    return "M" + "L".join(points) + "Z"


count = 11
grooves = "".join(
    f'<path d="{ring(92 + i * 8, 5 * math.sin(math.pi * i / (count - 1)), i * 0.42)}" stroke="{color(i / (count - 1))}"/>' for i in range(count))
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#07130f"/>'
       f'<path d="{ring(186)}" fill="#020605"/><g fill="none" stroke-width="4.5">{grooves}</g>'
       f'<path d="{ring(74)}" fill="#f5ebd3"/><path d="M182 226a74 74 0 0 1 148 0z" fill="#ff6a52"/><circle cx="256" cy="228" r="11" fill="#07130f"/></svg>')
static = ROOT / "groovemelt/static"
(static / "icon.svg").write_text(svg)
with sync_playwright() as p:
    page = p.chromium.launch().new_page()
    for size in (192, 512):
        page.set_viewport_size({"width": size, "height": size})
        page.set_content(f'<body style="margin:0">{svg}')
        page.screenshot(path=static / f"icon-{size}.png")
Image.open(static / "icon-512.png").save(ROOT / "packaging/icon.ico", sizes=[(s, s) for s in (16, 24, 32, 48, 64, 128, 256)])
