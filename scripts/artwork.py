"""Generate install icons and the social card. Requires Pillow and resvg-py."""
from io import BytesIO
from pathlib import Path
from xml.etree import ElementTree

from PIL import Image, ImageDraw, ImageFont
from resvg_py import svg_to_bytes

root = Path(__file__).resolve().parents[1] / "public"
source = (root / "icons" / "icon.svg").read_text(encoding="utf-8")
tile = ElementTree.fromstring(source).find("*[@id='tile']")
assert tile is not None
tile_color = tile.attrib["fill"]

# Home screens apply their own masks over the full-bleed tile.
for size, name in [(192, "icon-192.png"), (512, "icon-512.png"), (180, "apple-touch.png")]:
    png = svg_to_bytes(svg_string=source, width=size, height=size, background=tile_color)
    (root / "icons" / name).write_bytes(png)

card = Image.new("RGB", (1200, 630), "#f8f5fe")
demo = Image.open(root / "images/iris-original.webp").convert("RGB").resize((655, 437))
card.paste(demo, (540, 96))
with Image.open(BytesIO(svg_to_bytes(svg_string=source, width=52, height=52))) as icon:
    card.paste(icon, (62, 91), icon)
draw = ImageDraw.Draw(card)
def font(size, bold=False):
    candidates = ["segoeuib.ttf", "DejaVuSans-Bold.ttf"] if bold else ["segoeui.ttf", "DejaVuSans.ttf"]
    for name in candidates:
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            pass
    return ImageFont.load_default(size)
draw.text((127, 98), "DuxImage", font=font(36, True), fill="#211a2d")
draw.multiline_text((62, 221), "Powerful\nimage tools.", font=font(68, True), fill="#211a2d", spacing=-3)
draw.text((65, 407), "Completely free.", font=font(45, True), fill="#6a3acd")
draw.text((65, 499), "image.stackdux.com", font=font(24), fill="#61596e")
card.save(root / "images" / "social.png", optimize=True)
