"""Generate raster install icons and the social card from the DuxImage artwork."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[1] / "public"
icon = Image.new("RGBA", (512, 512), "#7040dc")
draw = ImageDraw.Draw(icon)
draw.rounded_rectangle((206, 141, 360, 307), radius=22, outline="white", width=21)
draw.line([(158, 210), (158, 337), (180, 361), (310, 361)], fill="white", width=21, joint="curve")
draw.line([(211, 281), (255, 229), (282, 259), (310, 226), (353, 265)], fill="white", width=17, joint="curve")
draw.ellipse((297, 183, 321, 207), fill="white")
for size, name in [(192, "icon-192.png"), (512, "icon-512.png"), (180, "apple-touch.png")]:
    icon.resize((size, size), Image.Resampling.LANCZOS).save(root / "icons" / name)

card = Image.new("RGB", (1200, 630), "#f8f5fe")
demo = Image.open(root / "images/iris-original.webp").convert("RGB").resize((655, 437))
card.paste(demo, (540, 96))
card.paste(icon.resize((52, 52), Image.Resampling.LANCZOS), (62, 91))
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
