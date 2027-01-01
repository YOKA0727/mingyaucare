#!/usr/bin/env python3
"""開場畫面的毛絨小兔子：一撮一撮毛畫出來的（色鉛筆筆觸，和其他插圖同一種手繪感）。
身體、頭、耳朵、手、腳分開存在同一張 starlux/bunny.webp 裡，跳的時候各自會甩；怎麼跳寫在 index.html 的樣式 .bun。
用法：python3 scripts/make-bunny.py [預覽圖.png]
"""
import sys, math, json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parent.parent / 'starlux' / 'bunny.webp'
W, H, S = 400, 470, 3                      # 設計尺寸、放大倍率
rng = np.random.default_rng(1966)
hexc = lambda h: np.array([int(h[i:i+2], 16) for i in (1, 3, 5)], float)
BEIGE = [hexc(c) for c in ('#9C7759', '#C9A582', '#E3CAAA', '#F4E3CB', '#FDF3E4')]     # 毛色由暗到亮
CREAM = [hexc(c) for c in ('#BD9C7E', '#E2CCB2', '#F5E8D6', '#FFF8EE', '#FFFDF9')]     # 肚子、嘴邊、腳、尾巴
PINK = [hexc(c) for c in ('#C98376', '#E2A597', '#F0C2B4', '#F8D8CC', '#FDEAE2')]      # 耳朵裡面
LINE = hexc('#7A5743')                     # 手繪輪廓線

def spline(p, n=26):                       # 通過每個點的平滑封閉曲線
    p = np.array(p, float); k = len(p); out = []
    for i in range(k):
        a, b, c, d = p[i-1], p[i], p[(i+1) % k], p[(i+2) % k]
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(.5*((2*b) + (c-a)*t + (2*a-5*b+4*c-d)*t*t + (3*b-a-3*c+d)*t**3))
    return np.array(out)
def oval(cx, cy, rx, ry, rot=0, n=120):
    t = np.linspace(0, 2*math.pi, n, endpoint=False); x, y = np.cos(t)*rx, np.sin(t)*ry; r = math.radians(rot)
    return np.stack([cx + x*math.cos(r) - y*math.sin(r), cy + x*math.sin(r) + y*math.cos(r)], 1)
def mask(poly):
    m = Image.new('L', (W*S, H*S), 0); ImageDraw.Draw(m).polygon([(x*S, y*S) for x, y in poly], fill=255); return m
blur = lambda m, r: np.asarray(m.filter(ImageFilter.GaussianBlur(r*S)), float)/255
def smooth(cell, amp):                     # 一塊一塊的亂流：毛才會一撮一撮，不會像掃把
    g = rng.normal(0, 1, (H//cell + 3, W//cell + 3)); im = Image.fromarray(g.astype('float32')).resize((W*S, H*S), Image.BICUBIC); return np.asarray(im)*amp
def ramp(r, t):                            # 亮度 0～1 → 顏色
    t = np.clip(t, 0, 1)*(len(r)-1); i = np.minimum(t.astype(int), len(r)-2); f = (t-i)[..., None]; a = np.array(r); return a[i]*(1-f) + a[i+1]*f

def fur(poly, col, fat, n, flow=90, out=.55, L=13, shade=None, line=1.0, puff=1.0, patch=None):
    """poly 形狀、col 毛色、fat 有多圓、n 幾撮毛、flow 毛往哪裡倒（度）、shade 額外的明暗、patch=(遮罩, 顏色) 換色的地方"""
    m = mask(poly); M = np.asarray(m, float)/255; h = blur(m, fat); gy, gx = np.gradient(h); k = fat*S*1.9
    nx, ny = -gx*k, -gy*k; nz = 1/np.sqrt(1 + nx**2 + ny**2); lit = (nx*-.40 + ny*-.62 + .78)*nz
    tone = np.clip(.16 + lit*.78, 0, 1)
    if shade is not None: tone = tone*shade
    c = ramp(col, tone)
    if patch is not None:
        for pm, pc in patch: w = pm[..., None]; c = c*(1-w) + ramp(pc, np.clip(tone+.05, 0, 1))*w
    im = Image.new('RGBA', (W*S, H*S), (0, 0, 0, 0)); im.paste(Image.fromarray(np.dstack([c, np.full(M.shape, 255.)]).clip(0, 255).astype('uint8'), 'RGBA'), (0, 0), m); d = ImageDraw.Draw(im)
    turn = smooth(34, .62) + smooth(13, .34); gl = np.hypot(gx, gy) + 1e-6
    ys, xs = np.where(M > .5); pick = rng.integers(0, len(ys), n); pick = pick[np.argsort(-ys[pick] + rng.normal(0, 14*S, n))]   # 下面的毛先畫，上面的蓋過去
    f0 = math.radians(flow)
    def tuft(x, y, a, ln, color, w):
        b = rng.normal(0, .30); p = [(x, y)]
        for s in (.5, 1): p.append((p[-1][0] + math.cos(a + b*s)*ln*S*.5, p[-1][1] + math.sin(a + b*s)*ln*S*.5))
        d.line(p, fill=tuple(int(v) for v in np.clip(color, 0, 255)) + (255,), width=max(1, round(w*S)), joint='curve')
    for i in pick:
        y, x = ys[i], xs[i]; e = min(1, gl[y, x]*fat*S*1.5)*out
        a = math.atan2(math.sin(f0)*(1-e) + (-gy[y, x]/gl[y, x])*e, math.cos(f0)*(1-e) + (-gx[y, x]/gl[y, x])*e) + turn[y, x]
        tuft(x, y, a, L*rng.uniform(.6, 1.25), c[y, x]*(1 + rng.normal(0, .052)) + rng.normal(0, 2.5), rng.uniform(.7, 1.5))
    # 邊緣：往外翹的短毛，再加一圈手繪的輪廓
    q = poly; t = np.roll(q, -1, 0) - np.roll(q, 1, 0); ln = np.hypot(t[:, 0], t[:, 1]); N = np.stack([t[:, 1], -t[:, 0]], 1)/ln[:, None]
    if (N[:, 0]*(q[:, 0]-q[:, 0].mean()) + N[:, 1]*(q[:, 1]-q[:, 1].mean())).sum() < 0: N = -N
    per = ln.sum()/2
    for _ in range(int(per*1.5*puff)):
        j = rng.integers(len(q)); x, y = q[j] - N[j]*rng.uniform(0, 7); a = math.atan2(N[j, 1]*.75 + math.sin(f0)*.6, N[j, 0]*.75 + math.cos(f0)*.6) + rng.normal(0, .5)
        Y, X = int(np.clip(y*S, 0, H*S-1)), int(np.clip(x*S, 0, W*S-1)); tuft(x*S, y*S, a, rng.uniform(6, 11), c[Y, X]*rng.uniform(.90, 1.04), rng.uniform(.8, 1.4))
    for _ in range(int(per*.95*line)):
        j = rng.integers(len(q)); x, y = q[j] + N[j]*rng.normal(1.5, 1.0); a = math.atan2(t[j, 1], t[j, 0]) + rng.normal(0, .13) + (math.pi if rng.random() < .5 else 0)
        k = rng.uniform(.55, .95); tuft(x*S, y*S, a, rng.uniform(5, 10), LINE*k + col[1]*(1-k), rng.uniform(.7, 1.25))
    return im
soft = lambda poly, r: blur(mask(poly), r)
flip = lambda im: im.transpose(Image.FLIP_LEFT_RIGHT)

def build():
    P = {}
    # 耳朵：從頭頂中間長出來、往外垂下；裡面是粉紅色
    ear = spline([(182, 92), (172, 62), (138, 50), (102, 72), (76, 122), (60, 180), (54, 232), (64, 268), (86, 266), (102, 228), (110, 180), (124, 136), (150, 112)])
    inner = spline([(140, 76), (112, 92), (92, 138), (78, 190), (72, 232), (78, 248), (90, 226), (98, 180), (110, 136), (132, 102)])
    P['ear'] = fur(ear, BEIGE, 17, 2600, flow=104, out=.35, patch=[(soft(inner, 4), PINK)])
    # 身體：西洋梨形，肚子顏色淺，尾巴從旁邊露出來
    yy = np.linspace(0, H, H*S)[:, None]*np.ones((1, W*S))
    body = spline([(200, 214), (158, 224), (130, 262), (115, 312), (122, 358), (156, 386), (200, 391), (244, 386), (278, 358), (285, 312), (270, 262), (242, 224)])
    tail = fur(oval(287, 356, 25, 23), CREAM, 12, 700, flow=20, out=.9, L=11)
    b = fur(body, BEIGE, 40, 5600, shade=np.clip((yy-214)/62, 0, 1)*.34 + .66, patch=[(soft(oval(200, 322, 52, 54), 11), CREAM)])
    tail.alpha_composite(b); P['body'] = tail
    P['arm'] = fur(spline([(150, 244), (128, 248), (106, 276), (90, 306), (91, 330), (111, 337), (130, 322), (146, 292), (158, 264)]), BEIGE, 14, 1300, flow=118, out=.4, patch=[(soft(oval(104, 325, 17, 14), 6), CREAM)])
    P['foot'] = fur(oval(153, 397, 44, 25, -5), BEIGE, 15, 1300, flow=100, out=.7, patch=[(soft(oval(149, 401, 27, 15, -5), 7), CREAM)])
    # 頭：臉頰鼓鼓的，五官放低才可愛
    head = spline([(200, 80), (246, 88), (280, 120), (294, 164), (284, 206), (248, 236), (200, 244), (152, 236), (116, 206), (106, 164), (120, 120), (154, 88)])
    hd = fur(head, BEIGE, 42, 6200, out=.62, patch=[(soft(oval(200, 206, 46, 27), 9), CREAM)])
    bl = Image.new('RGBA', hd.size, (0, 0, 0, 0)); d = ImageDraw.Draw(bl)          # 腮紅：斜的色鉛筆
    for sx in (-1, 1):
        for _ in range(150):
            r, a = abs(rng.normal(0, .48)), rng.uniform(0, 2*math.pi); x, y = 200 + sx*63 + math.cos(a)*r*19, 206 + math.sin(a)*r*13
            d.line([(x*S-4*S, y*S+3*S), (x*S+4*S, y*S-3*S)], fill=(229, 138, 126, 74), width=round(1.4*S))
    hd.alpha_composite(bl); d = ImageDraw.Draw(hd)
    def dot(x, y, rx, ry, c): d.ellipse([(x-rx)*S, (y-ry)*S, (x+rx)*S, (y+ry)*S], fill=c)
    for sx in (-1, 1):                     # 黑豆眼
        x = 200 + sx*42; dot(x, 178, 12.5, 13.5, (58, 40, 32, 255)); dot(x, 178.6, 11, 12, (34, 24, 22, 255)); dot(x-4, 172.5, 4.3, 4.8, (255, 255, 255, 255)); dot(x+4.4, 183.5, 2, 2.2, (150, 128, 118, 255))
    n = spline([(200, 190), (212, 189), (216, 195), (208, 204), (200, 208), (192, 204), (184, 195), (188, 189)])   # 粉紅鼻子
    d.polygon([(x*S, y*S) for x, y in n], fill=(216, 122, 116, 255)); q = (n - [200, 198])*.78 + [200, 197]; d.polygon([(x*S, y*S) for x, y in q], fill=(235, 152, 144, 255)); dot(195.5, 194, 3.6, 1.9, (252, 208, 200, 255))
    ink = (132, 92, 74, 255); d.line([(200*S, 208*S), (200*S, 215*S)], fill=ink, width=round(2.2*S))
    for sx in (-1, 1): d.line([((200 + sx*t*13)*S, (215 + math.sin(t*math.pi*.82)*6.5)*S) for t in np.linspace(0, 1, 12)], fill=ink, width=round(2.2*S), joint='curve')
    P['head'] = hd
    return P

def pose(P):                               # 拼起來站好的樣子（預覽用）
    im = Image.new('RGBA', (W*S, H*S), (0, 0, 0, 0))
    for k in ('foot', 'body', 'arm', 'head', 'ear'):
        im.alpha_composite(P[k])
        if k not in ('body', 'head'): im.alpha_composite(flip(P[k]))
    return im

PX = 62/W                                   # 一個設計單位等於畫面上幾 px（整隻寬 62px）
DPR = 3
PIVOT = {'ear': (176, 96), 'arm': (146, 262), 'foot': (166, 384), 'head': (200, 236), 'body': (200, 400)}   # 轉動的支點
def save(P):                               # 各部位裁下來排成一張，印出樣式裡要用的位置
    cut, k = {}, PX*DPR/S
    for n, im in P.items():
        q = im.resize((round(W*S*k), round(H*S*k)), Image.LANCZOS); b = q.getbbox(); b = (b[0]//DPR*DPR, b[1]//DPR*DPR, -(-b[2]//DPR)*DPR, -(-b[3]//DPR)*DPR); cut[n] = (q.crop(b), b)
    order, x, y, row, at, AW = sorted(cut, key=lambda n: -cut[n][0].height), 0, 0, 0, {}, 0
    for n in order:
        w, h = cut[n][0].size
        if x + w > 300: x, y, row = 0, y + row + DPR, 0
        at[n] = (x, y); x += w + DPR; row = max(row, h); AW = max(AW, x - DPR)
    at_h = y + row; A = Image.new('RGBA', (AW, at_h), (0, 0, 0, 0))
    for n in order: A.paste(cut[n][0], at[n])
    A.save(OUT, quality=80, method=6, alpha_quality=88); print(OUT.name, A.size, OUT.stat().st_size, 'bytes')
    print(f'.bun i{{position:absolute;background:url(bunny.webp) 0 0/{AW/DPR:g}px {at_h/DPR:g}px no-repeat}}')
    for n in ('foot', 'body', 'arm', 'head', 'ear'):
        (im, b), (ax, ay) = cut[n], at[n]; px, py = PIVOT[n]; f = lambda v: f'{v/DPR:g}px'
        print(f'.b-{n}{{left:{f(b[0])};top:{f(b[1])};width:{f(im.width)};height:{f(im.height)};background-position:-{f(ax)} -{f(ay)};transform-origin:{px*PX-b[0]/DPR:.1f}px {py*PX-b[1]/DPR:.1f}px}}')

if __name__ == '__main__':
    P = build(); save(P)
    if len(sys.argv) > 1:
        p = pose(P); w = Image.new('RGB', (W*S*2, H*S), (8, 32, 45)); w.paste((255, 248, 242), (W*S, 0, W*S*2, H*S)); w.paste(p, (0, 0), p); w.paste(p, (W*S, 0), p); w.resize((W*S, H*S//2), Image.LANCZOS).save(sys.argv[1])
