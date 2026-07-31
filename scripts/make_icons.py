# -*- coding: utf-8 -*-
"""Generate PWA app icons (180/192/512 px) with a simple wafuu (和風) design:
indigo rounded background, vermillion sun circle, cream "あ" glyph."""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(__file__), "..")
OUT_DIR = os.path.join(ROOT, "assets", "icons")
os.makedirs(OUT_DIR, exist_ok=True)

INDIGO = (43, 58, 85, 255)
VERMILLION = (201, 67, 43, 255)
CREAM = (247, 242, 233, 255)

FONT_CANDIDATES = [
    r"C:\Windows\Fonts\YuGothB.ttc",
    r"C:\Windows\Fonts\msgothic.ttc",
    r"C:\Windows\Fonts\GOTHICB.TTF",
]

def get_font(size):
    for path in FONT_CANDIDATES:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size, index=0)
            except Exception:
                continue
    return ImageFont.load_default()

def make_icon(size, maskable=False):
    scale = 4  # supersample for smoother edges
    S = size * scale
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # 圓角背景
    radius = int(S * (0.5 if maskable else 0.22))
    draw.rounded_rectangle([0, 0, S, S], radius=radius, fill=INDIGO)

    # 朱紅圓（旭日意象）
    circle_r = S * 0.30
    cx, cy = S * 0.5, S * 0.44
    draw.ellipse([cx - circle_r, cy - circle_r, cx + circle_r, cy + circle_r], fill=VERMILLION)

    # 假名 "あ"
    font = get_font(int(S * 0.34))
    text = "あ"
    bbox = draw.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    tx = (S - tw) / 2 - bbox[0]
    ty = S * 0.56 - th / 2 - bbox[1]
    draw.text((tx, ty), text, font=font, fill=CREAM)

    img = img.resize((size, size), Image.LANCZOS)
    return img

for size in [180, 192, 512]:
    icon = make_icon(size)
    icon.save(os.path.join(OUT_DIR, f"icon-{size}.png"))
    print(f"saved icon-{size}.png")

# maskable icon (Android adaptive icon safe-zone friendly: content within center ~80%)
maskable = make_icon(512, maskable=True)
maskable.save(os.path.join(OUT_DIR, "icon-512-maskable.png"))
print("saved icon-512-maskable.png")
