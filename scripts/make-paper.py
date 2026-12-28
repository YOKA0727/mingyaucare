# 產生 starlux/paper.webp（頁面、登機票、視窗的紙）和 starlux/kraft.webp（信封的紙），四邊接得起來。
# 平均顏色和 index.html 的 --paper、--copper-s 差不多，牛皮紙調亮一點點，紙紋最暗的地方字也看得清楚（對比 4.5）。
# 用法：python3 scripts/make-paper.py（需要 numpy、Pillow）
import pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT=pathlib.Path(__file__).resolve().parent.parent/'starlux'
def band(n,lo,hi,seed):   # 週期性雜訊，左右上下接得起來
    f=np.fft.fft2(np.random.default_rng(seed).standard_normal((n,n))); k=np.fft.fftfreq(n)*n; r=np.hypot(*np.meshgrid(k,k)); f*=np.exp(-((r-(lo+hi)/2)/((hi-lo)/2))**2); a=np.fft.ifft2(f).real; return a/a.std()
def light(h): g=(np.roll(h,1,0)-h)+(np.roll(h,1,1)-h); return g/g.std()   # 左上打光的凹凸
def tile(n,base,amt,parts,fibers=0,seed=5,mott=0):
    h=sum(w*band(n,lo,hi,seed+i) for i,(lo,hi,w) in enumerate(parts)); s=light(h)*amt
    if mott: s=s+band(n,2,7,seed+9)*mott
    im=np.array(base,float)[None,None]+s[...,None]*np.array([1,1.02,1.06])
    if fibers:
        L=Image.new('L',(n*3,n*3),0); d=ImageDraw.Draw(L); rg=np.random.default_rng(seed+20)
        for _ in range(fibers):
            x,y=rg.random(2)*n+n; t=rg.random()*np.pi; l=rg.uniform(7,24); b=rg.uniform(-.5,.5); v=int(rg.uniform(60,170)); p=[(x+np.cos(t+b*u)*l*u,y+np.sin(t+b*u)*l*u) for u in np.linspace(0,1,7)]
            for ox in (-n,0,n):
                for oy in (-n,0,n): d.line([(a+ox,c+oy) for a,c in p],fill=v,width=1)
        F=np.asarray(L.crop((n,n,2*n,2*n)).filter(ImageFilter.GaussianBlur(.6)),float)/255; sg=np.where(band(n,3,9,seed+30)>0,1,-1); im=im-(F*sg*17)[...,None]*np.array([.8,1,1.15])
    return Image.fromarray(im.clip(0,255).astype('uint8'))
def save(im,name,q): im.save(OUT/name,'WEBP',quality=q,method=6); print(name,im.size,(OUT/name).stat().st_size//1024,'KB')
save(tile(400,(253,250,243),4.6,[(22,60,1.0),(60,140,.6)],0,5,.15),'paper.webp',86)
save(tile(400,(238,220,206),5.2,[(22,60,1.0),(60,150,.7)],210,40,.35),'kraft.webp',84)
