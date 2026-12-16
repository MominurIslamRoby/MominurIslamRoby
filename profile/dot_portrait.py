from PIL import Image, ImageOps
from pathlib import Path

source = Path("profile/data/avatar.img")
output = Path("profile/data/dot-portrait.svg")
if not source.exists():
    raise SystemExit("Avatar source image is missing")

# Recreate the reference's dense, square-grid halftone treatment.
# Darker image areas become larger, deeper crimson tiles; highlights fade
# into the warm ivory paper background.
image = Image.open(source).convert("RGB")
image = ImageOps.fit(image, (72, 72), method=Image.Resampling.LANCZOS, centering=(0.5, 0.42))
pixels = image.load()

width = height = 360
pitch = 4.6
tile = 3.55
margin = (width - 72 * pitch) / 2
background = "#F8F0ED"
dots = [
    f'<rect x="{x*pitch+margin+0.5:.2f}" y="{y*pitch+margin+0.5:.2f}" width="{tile:.2f}" height="{tile:.2f}" rx="1.05" fill="{background}"/>'
    for y in range(72) for x in range(72)
]
for y in range(72):
    for x in range(72):
        r, g, b = pixels[x, y]
        # Perceptual darkness, with a mild saturation contribution to retain hair/clothing edges.
        lum = (0.2126*r + 0.7152*g + 0.0722*b) / 255
        darkness = max(0.0, min(1.0, (0.88 - lum) / 0.78))
        darkness = darkness ** 0.82
        if darkness < 0.045:
            continue
        # A restrained crimson palette, like the supplied reference.
        if darkness > 0.72:
            color = "#990D25"
        elif darkness > 0.42:
            color = "#B91F35"
        elif darkness > 0.18:
            color = "#D85A68"
        else:
            color = "#E9A5A7"
        size = 1.15 + darkness * 2.35
        cx = x * pitch + margin + pitch / 2
        cy = y * pitch + margin + pitch / 2
        dots.append(
            f'<rect x="{cx-size/2:.2f}" y="{cy-size/2:.2f}" width="{size:.2f}" height="{size:.2f}" '
            f'rx="1.0" fill="{color}" opacity="{0.68+darkness*0.32:.2f}"/>'
        )

grid = []
for i in range(73):
    pos = margin + i * pitch
    grid.append(f'<path d="M{pos:.2f} {margin:.2f}V{margin+72*pitch:.2f} M{margin:.2f} {pos:.2f}H{margin+72*pitch:.2f}" stroke="#E9DAD6" stroke-width=".35" opacity=".55"/>')
svg = (
    f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">'
    f'<rect width="100%" height="100%" fill="{background}"/>'
    f'<g>{ "".join(grid) }</g>'
    f'<g aria-label="Crimson dot-matrix portrait">{ "".join(dots) }</g>'
    f'</svg>'
)
output.write_text(svg, encoding="utf-8")
print("Generated reference-style crimson halftone portrait on warm ivory grid.")
