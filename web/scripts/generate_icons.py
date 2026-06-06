from pathlib import Path

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1] / "assets"
PURPLE = (81, 70, 200, 255)
WHITE = (255, 255, 255, 255)


def generate(size: int, filename: str) -> None:
    image = Image.new("RGBA", (size, size), PURPLE)
    draw = ImageDraw.Draw(image)
    width = max(12, int(size * 0.075))
    center = size / 2
    top = size * 0.22
    branch_y = size * 0.48
    bottom = size * 0.78

    draw.line(
        [(size * 0.31, top), (center, branch_y), (size * 0.69, top)],
        fill=WHITE,
        width=width,
        joint="curve",
    )
    draw.line([(center, branch_y), (center, bottom)], fill=WHITE, width=width)
    draw.line(
        [(size * 0.31, size * 0.48), (size * 0.69, size * 0.48)],
        fill=WHITE,
        width=width,
    )
    draw.line(
        [(size * 0.31, size * 0.60), (size * 0.69, size * 0.60)],
        fill=WHITE,
        width=width,
    )
    image.save(ROOT / filename, optimize=True)


ROOT.mkdir(parents=True, exist_ok=True)
generate(192, "icon-192.png")
generate(512, "icon-512.png")
generate(180, "apple-touch-icon.png")
