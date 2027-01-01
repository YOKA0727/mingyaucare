# 新版試畫用的素材：星空（只有星點的透明圖，兩種底色共用）、主圖裡的手繪飛機、Sophie 去背清乾淨
import numpy as np, math
from PIL import Image, ImageDraw, ImageFilter, ImageChops
A='/home/user/mingyaucare/starlux/'; O='d/p/'
# 1. 星空：亮度用冪次分布，銀河帶較密；大星是四角星（和商標裡那顆同一種）
rng=np.random.default_rng(1966); W,H=1170,1560; s=Image.new('L',(W*2,H*2),0); d=ImageDraw.Draw(s)
def band(x,y): return math.exp(-(((y-(H*.62-x*.52))/170)**2))
n=0
while n<1250:
    x,y=rng.random()*W,rng.random()*H
    if rng.random()>.22+.78*band(x,y): continue
    if x<800 and 190<y<800 and rng.random()<.86: continue   # 字的那一塊留乾淨
    m=rng.pareto(2.2)+.35; r=min(.55+m*.42,2.3); a=int(min(255,70+m*85)); d.ellipse([(x-r)*2,(y-r)*2,(x+r)*2,(y+r)*2],fill=a); n+=1
def spark(x,y,R,a):
    p=[]
    for i in range(64):
        t=i/64*2*math.pi; c,q=math.cos(t),math.sin(t); k=R*(abs(c)**.38*0+1)/( (abs(c)**.55+abs(q)**.55)**(1/.55)); p.append(((x+c*k)*2,(y+q*k)*2))
    d.polygon(p,fill=a)
for x,y,R,a in [(960,262,30,240),(838,405,14,180),(1090,640,19,205),(1120,1010,9,150),(1040,120,11,150),(655,905,8,130)]: spark(x,y,R,a)
s=s.resize((W,H),Image.LANCZOS); g=s.filter(ImageFilter.GaussianBlur(5)); al=ImageChops.add(s,g.point(lambda v:int(v*.55)))
im=Image.new('RGBA',(W,H),(255,255,255,0)); im.putalpha(al); im.save(O+'stars.webp',quality=82,method=6)
# 2. 手繪飛機：主圖天空裡的那架
src=Image.open(A+'crew2.jpg').convert('RGB'); m=Image.open(A+'sky-mask.png').getchannel('A').resize(src.size,Image.LANCZOS)
fg=np.asarray(ImageChops.invert(m))>110; h,w=fg.shape
def comp(seed,fg):   # 從一點往外長，只留相連的那一塊
    q=np.zeros_like(fg); q[seed[1],seed[0]]=True
    while True:
        n=q.copy(); n[1:]|=q[:-1]; n[:-1]|=q[1:]; n[:,1:]|=q[:,:-1]; n[:,:-1]|=q[:,1:]; n&=fg
        if (n==q).all(): return q
        q=n
box=fg.copy(); box[:,:360]=0; box[:,665:]=0; box[195:]=0
import itertools
best=None
for sx,sy in itertools.product(range(440,600,20),range(70,150,10)):
    if fg[sy,sx]:
        q=comp((sx,sy),box)
        if best is None or q.sum()>best.sum(): best=q
        if q.sum()>9000: break
pl=best; ys,xs=np.where(pl); print('飛機',xs.min(),xs.max(),ys.min(),ys.max(),pl.sum())
k=Image.fromarray((pl*255).astype('uint8')).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.8)); k=ImageChops.multiply(k,ImageChops.invert(m))
p=src.convert('RGBA'); p.putalpha(k); b=(xs.min()-4,ys.min()-4,xs.max()+5,ys.max()+5); p=p.crop(b); p=p.rotate(-17,Image.BICUBIC,expand=True); p=p.crop(p.getbbox()); p.save(O+'plane.webp',quality=92); print('plane',p.size)
