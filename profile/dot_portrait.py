from PIL import Image, ImageOps
from pathlib import Path

source = Path("profile/data/avatar.img")
output = Path("profile/data/dot-portrait.svg")
if not source.exists():
    raise SystemExit("Avatar source image is missing")
image = Image.open(source).convert("RGB")
side = min(image.size)
left = (image.width - side) // 2
top = (image.height - side) // 2
image = image.crop((left, top, left + side, top + side)).resize((88, 88), Image.Resampling.LANCZOS)
dots = []
for y in range(88):
    for x in range(88):
        # Circular crop with enough margin for the decorative portrait frame.
        dx = (x + 0.5 - 44) / 44
        dy = (y + 0.5 - 44) / 44
        if dx * dx + dy * dy > 0.94:
            continue
        r, g, b = image.getpixel((x, y))
        # Subtle luminance-based dot sizing retains facial detail without looking noisy.
        luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
        radius = 1.15 + luminance * 0.55
        cx = 62 + (x + 0.5) * (260 / 88)
        cy = 55 + (y + 0.5) * (260 / 88)
        dots.append(f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{radius:.2f}" fill="rgb({r},{g},{b})"/>')
output.write_text('<g aria-label="Dot-matrix portrait">' + ''.join(dots) + '</g>', encoding="utf-8")
print(f"Generated dot portrait with {len(dots)} colour dots.")
