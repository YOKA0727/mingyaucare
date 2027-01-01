import numpy as np
from PIL import Image, ImageDraw, ImageFilter
SRC='couple-original.webp'   # YOKA 用 GPT 畫的 1254×1254 原圖，沒有放進來
O='/tmp/claude-0/s/124383494099/scratchpad/d/p/'; im=Image.open(SRC).convert('RGB'); a=np.asarray(im).astype(float); H,W=a.shape[:2]; L=a@[.299,.587,.114]; s=(a.max(2)-a.min(2))/np.maximum(a.max(2),1); body=np.load(O+'cp_body.npy').copy()
K=1254/700
def poly(pts):
    m=Image.new('L',(W,H),0); ImageDraw.Draw(m).polygon([(x*K,y*K) for x,y in pts],fill=255); return np.asarray(m)>0
# 下巴和馬尾之間、馬尾和毛衣領之間、右邊髮絲外側（座標是 700 px 圖上的）
for pts,lo,sat in (([(244,396),(284,384),(318,360),(334,330),(342,296),(386,306),(388,478),(400,490),(384,504),(330,476),(256,424)],196,.15),([(444,392),(484,400),(498,420),(494,436),(470,444),(440,466),(446,430)],237,.07),([(548,160),(570,172),(600,220),(612,262),(612,380),(572,390),(576,330),(600,318),(604,262),(584,232),(560,190)],196,.13),([(338,148),(356,128),(366,124),(352,160),(350,190)],200,.14)):
    q=poly(pts)&(L>lo)&(s<sat)&body; body&=~q; print('清',q.sum())
k=Image.fromarray((body*255).astype('uint8')).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2)); r=im.convert('RGBA'); r.putalpha(k); r.save(O+'couple_cut.png')
c=r.crop((0,90,1254,1254)); c=c.resize((780,int(780*c.height/c.width)),Image.LANCZOS); c.save(O+'../proto/couple-big.webp',quality=90,method=6); print(c.size)
im.crop((84,70,1124,1110)).resize((240,240),Image.LANCZOS).save(O+'../proto/seal.jpg',quality=90)
t=r.resize((1000,1000),Image.LANCZOS); o=Image.new('RGB',(1560,560),(15,45,60)); o.paste(Image.new('RGB',(780,560),(200,60,160)),(780,0)); q=t.crop((200,130,980,690)); o.paste(q,(0,0),q); o.paste(q,(780,0),q); o.save(O+'cpchk.png')
