import numpy as np
from PIL import Image, ImageFilter
O='/tmp/claude-0/s/124383494099/scratchpad/d/p/'; c=Image.open(O+'sophie.png'); keep=np.load(O+'keep.npy'); rgb=np.asarray(c.convert('RGB')).astype(float); L=rgb@[.299,.587,.114]; s=(rgb.max(2)-rgb.min(2))/np.maximum(rgb.max(2),1)
def grow(seed,ok):
    q=np.zeros_like(ok); q[seed[1],seed[0]]=ok[seed[1],seed[0]]
    while True:
        n=q.copy(); n[1:]|=q[:-1]; n[:-1]|=q[1:]; n[:,1:]|=q[:,:-1]; n[:,:-1]|=q[:,1:]; n&=ok
        if (n==q).all(): return q
        q=n
from PIL import ImageDraw
rm=np.zeros_like(keep)
# 兩手和脖子之間、左袖上方、右腰外側：用手描的範圍，再只取接近白或米色的點
for poly,lo,sat in ((((114,256),(132,268),(150,275),(176,279),(168,296),(150,304),(124,312),(104,330),(88,342),(90,300),(126,296),(148,286),(142,278),(118,272)),214,.17),(((222,232),(252,230),(260,262),(232,268),(222,262)),214,.15),(((228,276),(262,280),(292,290),(292,312),(262,300),(236,296)),214,.15),(((254,395),(276,395),(276,482),(262,478),(252,452)),222,.12)):
    m=Image.new('L',(keep.shape[1],keep.shape[0]),0); ImageDraw.Draw(m).polygon(poly,fill=255); p=np.asarray(m)>0; q=p&(L>lo)&(s<sat)&keep; rm|=q; print('清',q.sum(),'/',p.sum())
rm=np.asarray(Image.fromarray((rm*255).astype('uint8')).filter(ImageFilter.MaxFilter(3)))>0
k=keep&~rm; k[375:402,:24]=False; k[420:440,30:45]=False; k[578:606,55:95]=False
al=Image.fromarray((k*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.0)); a=np.minimum(np.asarray(al),np.asarray(c.getchannel('A'))); c.putalpha(Image.fromarray(a.astype('uint8'))); c.save(O+'sophie2.png')
c.crop((0,0,385,760)).save(O+'../proto/sophie-big.webp',quality=90,method=6)
o=Image.new('RGB',(1155,760),(15,45,60)); o.paste(Image.new('RGB',(385,760),(247,232,219)),(385,0)); o.paste(Image.new('RGB',(385,760),(200,60,160)),(770,0))
for j in range(3): o.paste(c.crop((0,0,385,760)),(385*j,0),c.crop((0,0,385,760)))
o.save(O+'cutchk.png')
