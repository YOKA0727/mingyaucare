# 從主圖把 Sophie 一個人去背：用現成輪廓當範圍，再從外側沿著淺色背景往內收，碰到描邊就停
import re, numpy as np
from PIL import Image, ImageDraw, ImageFilter
A='/home/user/mingyaucare/starlux/'; im=Image.open(A+'crew2.jpg').convert('RGB'); S=im.size[0]
d=re.search(r'HER = "([^"]+)"',open(A+'fx.js').read()).group(1); tok=re.findall(r'[MLQZ]|-?\d+',d); pts=[]; i=0; cur=None; op=None
while i<len(tok):
    if tok[i] in 'MLQZ': op=tok[i]; i+=1
    if op=='Z': break
    if op in 'ML': cur=(int(tok[i]),int(tok[i+1])); pts.append(cur); i+=2; op='L' if op=='M' else op
    elif op=='Q':
        c=(int(tok[i]),int(tok[i+1])); e=(int(tok[i+2]),int(tok[i+3])); i+=4
        for t in np.linspace(0,1,14)[1:]: pts.append(((1-t)**2*cur[0]+2*t*(1-t)*c[0]+t*t*e[0],(1-t)**2*cur[1]+2*t*(1-t)*c[1]+t*t*e[1]))
        cur=e
m=Image.new('L',(S,S),0); ImageDraw.Draw(m).polygon(pts,fill=255); big=np.asarray(m.filter(ImageFilter.MaxFilter(23)))>0; core=np.asarray(m.filter(ImageFilter.MinFilter(25)))>0
a=np.asarray(im).astype(float); L=a@[.299,.587,.114]; mx,mn=a.max(2),a.min(2); sat=(mx-mn)/np.maximum(mx,1)
# 背景：很亮而且不太飽和（白、米色看板），或藍色雲、深藍地面
bg=((L>214)&(sat<.20))|((a[...,2]>a[...,0]+38)&(a[...,2]>a[...,1]+4))
out=~big; 
for _ in range(60):
    g=np.asarray(Image.fromarray((out*255).astype('uint8')).filter(ImageFilter.MaxFilter(3)))>0
    n=out|(g&bg&~core)
    if (n==out).all(): break
    out=n
k=Image.fromarray(((~out)*255).astype('uint8')).filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.1))
r=im.convert('RGBA'); r.putalpha(k); c=r.crop((590,140,975,1075)); c.save('d/p/sophie.png'); c.crop((0,0,385,640)).save('d/p/sophie-up.webp',quality=90); print(c.size)
o=Image.new('RGB',(385*3,640),(15,45,60)); o.paste(Image.new('RGB',(385,640),(255,248,242)),(385,0)); o.paste(Image.new('RGB',(385,640),(200,60,160)),(770,0)); u=c.crop((0,0,385,640))
for j in range(3): o.paste(u,(385*j,0),u)
o.save('d/p/cutchk.png')
# --- 第二步：清掉手臂、脖子之間殘留的背景，以及邊上的小碎點 ---
import itertools
al=np.asarray(c.getchannel('A')).astype(int); rgb=np.asarray(c.convert('RGB')).astype(float); LL=rgb@[.299,.587,.114]; sx=(rgb.max(2)-rgb.min(2))/np.maximum(rgb.max(2),1)
def lab(mask):   # 簡單的連通塊
    seen=np.zeros_like(mask); out=[]; H,W=mask.shape
    for y0,x0 in zip(*np.where(mask)):
        if seen[y0,x0]: continue
        st=[(y0,x0)]; seen[y0,x0]=True; px=[]
        while st:
            y,x=st.pop(); px.append((y,x))
            for a_,b_ in ((1,0),(-1,0),(0,1),(0,-1)):
                v,u=y+a_,x+b_
                if 0<=v<H and 0<=u<W and mask[v,u] and not seen[v,u]: seen[v,u]=True; st.append((v,u))
        out.append(px)
    return sorted(out,key=len,reverse=True)
body=lab(al>100); keep=np.zeros_like(al,bool); ys,xs=zip(*body[0]); keep[list(ys),list(xs)]=True; print('碎點',[len(q) for q in body[1:6]])
bgl=(LL>205)&(sx<.24)&keep
for q in lab(bgl)[:16]:
    y,x=np.array(q).T; print(len(q),'x',x.min(),x.max(),'y',y.min(),y.max(),'亮',round(LL[y,x].mean()),'飽和',round(float(sx[y,x].mean()),2))
np.save('d/p/keep.npy',keep); np.save('d/p/bgl.npy',bgl)
