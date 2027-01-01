"""把城市橫幅和國家插圖的正中央裁成小圖（starlux/art/orb-*.webp），給軌道、月曆、航班清單上的圓形星球用。
原圖一張 60～140KB，清單一次會用到三十幾張，改用小圖才不會慢。插圖有更換時重跑一次：python3 scripts/make-orbs.py"""
from pathlib import Path
from PIL import Image

ART = Path(__file__).resolve().parent.parent / 'starlux' / 'art'
SIZE = 264   # 最大用到 88px，iPhone 一點是 3 個像素
for src in sorted([*ART.glob('banner-*.jpg'), *ART.glob('country-*.jpg')]):
    im = Image.open(src).convert('RGB')
    w, h = im.size
    s = min(w, h)
    im = im.crop(((w - s)//2, (h - s)//2, (w + s)//2, (h + s)//2)).resize((SIZE, SIZE), Image.LANCZOS)
    im.save(ART / f"orb-{src.stem.split('-', 1)[1]}.webp", quality=84, method=6)
