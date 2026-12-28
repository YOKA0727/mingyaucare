# 產生 starlux/wx.webp：12 個蠟筆風天氣圖示，每格 120px，排成 4×3。
# 畫法照 starlux/art/STYLE.md（斜向筆觸、紙張顆粒、同色系深一階的輪廓）。
# 要加圖示：在下面加一段、把名字接在 index.html 的 WX_ICONS 後面，超過 12 個要一起改格數。
# 用法：python3 scripts/make-wx-icons.py（需要 numpy、Pillow）
import math, pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
S=432; OUT=pathlib.Path(__file__).resolve().parent.parent/'starlux'/'wx.webp'
def blur(a,r): return np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)),float)/255
def norm(a): a=a-a.min(); return a/a.max()
def noise(r,seed): return norm(blur(np.random.default_rng(seed).random((S,S)),r))
def strokes(angle,seed,w=3.2,l=46):   # 沿著 angle 拉長的雜訊＝一筆一筆的蠟筆
    n=Image.fromarray((np.random.default_rng(seed).random((S*2,S*2))*255).astype('uint8')).resize((S*2,S*2))
    n=n.filter(ImageFilter.GaussianBlur(w)); a=np.asarray(n,float); k=np.zeros_like(a)
    for i in range(-l,l+1,3): k+=np.roll(a,i,axis=1)
    n=Image.fromarray((norm(k)*255).astype('uint8')).rotate(angle,resample=Image.BICUBIC); n=n.crop((S//2,S//2,S//2+S,S//2+S)); return norm(np.asarray(n,float))
PAPER=noise(1.5,3)*.6+noise(3.2,4)*.4
PAPER=norm(PAPER)
def mask(draw):
    im=Image.new('L',(S*2,S*2),0); draw(ImageDraw.Draw(im),2); return np.asarray(im.resize((S,S),Image.LANCZOS),float)/255
def rough(m,amp=4.2,seed=11):   # 邊緣微微抖動
    dx=(noise(7,seed)-.5)*2*amp*2; dy=(noise(7,seed+1)-.5)*2*amp*2; y,x=np.mgrid[0:S,0:S]
    return m[np.clip((y+dy).round().astype(int),0,S-1),np.clip((x+dx).round().astype(int),0,S-1)]
def erode(m,w): return (blur(m,w*.62)>.93).astype(float)
def smooth(a,lo,hi): t=np.clip((a-lo)/(hi-lo),0,1); return t*t*(3-2*t)
class Pic:
    def __init__(s): s.rgb=np.zeros((S,S,3)); s.a=np.zeros((S,S))
    def over(s,col,a):
        a=np.clip(a,0,1); na=a+s.a*(1-a); c=np.array(col,float)
        s.rgb=np.where(na[...,None]>1e-6,(c*a[...,None]+s.rgb*(s.a*(1-a))[...,None])/np.maximum(na,1e-6)[...,None],0); s.a=na
    def cut(s,m): s.a=s.a*(1-m)
    def fill(s,m,base,dark,edge,angle=38,seed=21,ew=11,cover=.5,halo=0):
        m=rough(m,seed=seed)
        if halo: s.cut(blur((blur(m,halo)>.08).astype(float),1.5))   # 疊在別的東西前面時留一圈紙白
        st=strokes(angle,seed); g=st*.62+PAPER*.38
        s.over((255,253,247),m*.92)                                  # 底下先鋪紙色，顆粒才會是白的
        s.over(base,m*smooth(g,.20,.20+cover*.62))
        s.over(dark,m*smooth(strokes(angle+4,seed+5)*.7+PAPER*.3,.56,.74)*.42)
        ring=np.clip(m-erode(m,ew),0,1); s.over(edge,blur(ring,.8)*smooth(PAPER*.75+st*.25,.16,.42))
    def line(s,m,col,seed=31):
        m=rough(m,seed=seed); s.over((255,253,247),m*.5); s.over(col,m*smooth(PAPER*.7+strokes(30,seed)*.3,.20,.46))
    def image(s): return Image.fromarray(np.dstack([s.rgb,s.a*255]).clip(0,255).astype('uint8'),'RGBA')
def cloud(cx,cy,w):
    k=w/300
    def d(g,z):
        for x,y,r in ((-92,26,58),(-26,-24,78),(62,-2,66),(108,34,48),(8,36,60)): g.ellipse([z*(cx+(x-r)*k),z*(cy+(y-r)*k),z*(cx+(x+r)*k),z*(cy+(y+r)*k)],fill=255)
        g.rounded_rectangle([z*(cx-148*k),z*(cy+8*k),z*(cx+154*k),z*(cy+88*k)],radius=z*40*k,fill=255)
    return mask(d)
def disc(cx,cy,r): return mask(lambda g,z: g.ellipse([z*(cx-r),z*(cy-r),z*(cx+r),z*(cy+r)],fill=255))
def segs(l,w):
    def d(g,z):
        for x1,y1,x2,y2 in l:
            g.line([z*x1,z*y1,z*x2,z*y2],fill=255,width=int(z*w))
            for x,y in ((x1,y1),(x2,y2)): g.ellipse([z*(x-w/2),z*(y-w/2),z*(x+w/2),z*(y+w/2)],fill=255)
    return mask(d)
def poly(p): return mask(lambda g,z: g.polygon([(z*x,z*y) for x,y in p],fill=255))
BLUE=((74,168,240),(34,132,220),(38,138,226)); GREY=((150,172,186),(112,138,156),(112,136,152)); SUN=((250,186,62),(240,146,44),(236,140,46)); MOON=((250,208,96),(236,176,60),(226,164,58))
def sun(p,cx,cy,r,rays=8,skip=(),seed=41):
    p.fill(disc(cx,cy,r),*SUN,seed=seed,ew=9); l=[]
    for i in range(rays):
        if i in skip: continue
        t=2*math.pi*i/rays-math.pi/2; l.append((cx+math.cos(t)*r*1.36,cy+math.sin(t)*r*1.36,cx+math.cos(t)*r*1.72,cy+math.sin(t)*r*1.72))
    p.line(segs(l,17),(248,178,54),seed+3)
def moon(p,cx,cy,r,seed=51,c=(.52,-.30,.86)): p.fill(np.clip(disc(cx,cy,r)-disc(cx+r*c[0],cy+r*c[1],r*c[2]),0,1),*MOON,seed=seed,ew=9)
def star(p,cx,cy,r,seed=61):
    pts=[]; 
    for i in range(64):
        t=2*math.pi*i/64; q=(abs(math.cos(t))**.58,abs(math.sin(t))**.58); k=r*(abs(math.cos(t))**.6+abs(math.sin(t))**.6)**(-1/.6); pts.append((cx+k*math.cos(t),cy+k*math.sin(t)))
    p.line(poly(pts),(250,200,60),seed)
def drops(p,l,seed=71,w=17): p.line(segs([(x,y,x-13,y+36) for x,y in l],w),(48,146,232),seed)
def flake(p,cx,cy,r,seed=81,w=13): p.line(segs([(cx-math.cos(t)*r,cy-math.sin(t)*r,cx+math.cos(t)*r,cy+math.sin(t)*r) for t in (math.pi/2,math.pi/6,-math.pi/6)],w),(92,176,236),seed)
ic={}
p=Pic(); sun(p,216,216,96); ic['sun']=p
p=Pic(); moon(p,206,222,136); star(p,318,128,44); star(p,352,236,28,63); ic['moon']=p
p=Pic(); sun(p,186,186,88,skip=(3,)); p.fill(cloud(280,300,216),*BLUE,seed=23,halo=8); ic['sun-cloud']=p
p=Pic(); sun(p,284,140,70,skip=(4,5)); p.fill(cloud(200,262,312),*BLUE,seed=24,halo=9); ic['cloud-sun']=p
p=Pic(); moon(p,286,146,98,51,(.74,-.46,.74)); p.fill(cloud(200,268,312),*BLUE,seed=25,halo=9); ic['cloud-moon']=p
p=Pic(); p.fill(cloud(262,164,226),*BLUE,seed=26); p.fill(cloud(196,254,320),*GREY,seed=27,halo=9); ic['cloud']=p
p=Pic(); p.fill(cloud(214,154,300),*GREY,seed=28); p.line(segs([(84,280,300,280),(140,330,350,330),(96,380,262,380)],19),(150,172,186),33); ic['fog']=p
p=Pic(); sun(p,298,122,62,skip=(4,5)); p.fill(cloud(204,212,306),*BLUE,seed=29,halo=9); drops(p,[(150,326),(226,340),(302,326)]); ic['shower']=p
p=Pic(); p.fill(cloud(214,176,322),*GREY,seed=30); drops(p,[(118,292),(186,302),(254,292),(322,302),(150,360),(218,368),(286,360)]); ic['rain']=p
p=Pic(); p.fill(cloud(214,170,316),*BLUE,seed=32); flake(p,122,322,32); flake(p,216,350,36,83); flake(p,312,322,32,85); ic['snow']=p
p=Pic(); p.fill(cloud(214,166,322),*GREY,seed=34); p.fill(poly([(232,236),(168,330),(214,330),(186,412),(276,300),(228,300),(262,236)]),(252,200,60),(240,160,44),(232,150,44),seed=35,ew=8,halo=7); drops(p,[(112,290),(326,290)],73); ic['storm']=p
p=Pic(); p.fill(mask(lambda g,z:(g.rounded_rectangle([z*176,z*60,z*256,z*300],radius=z*40,fill=255),g.ellipse([z*146,z*250,z*286,z*390],fill=255))),(242,150,130),(222,110,92),(204,96,82),seed=36); ic['temp']=p
C=120; sp=Image.new('RGBA',(C*4,C*3))
for i,p in enumerate(ic.values()): t=p.image().resize((C,C),Image.LANCZOS); sp.paste(t,((i%4)*C,(i//4)*C))
sp.save(OUT,'WEBP',quality=72,alpha_quality=80,method=6); print(OUT.name,sp.size,OUT.stat().st_size//1024,'KB',list(ic))
