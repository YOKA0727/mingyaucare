# 看板主圖去掉天空；地板往下多延伸一點，才能蓋住弧形的地平線
from PIL import Image, ImageChops
A='/home/user/mingyaucare/starlux/'; P='/tmp/claude-0/s/124383494099/scratchpad/d/proto/'
im=Image.open(A+'crew2.jpg').convert('RGB'); W,H=im.size; m=Image.open(A+'sky-mask.png').getchannel('A').resize((W,H),Image.LANCZOS); r=im.convert('RGBA'); r.putalpha(ImageChops.invert(m))
E=90; o=Image.new('RGBA',(W,H+E),(0,0,0,0)); o.paste(r,(0,0))
# 取左半邊沒有鞋子的地板，左右翻一次補滿
s=r.crop((int(W*.078),H-62,int(W*.56),H-6)); w=s.width; y=H-4
while y<H+E:
    f=s if (y//56)%2 else s.transpose(Image.FLIP_TOP_BOTTOM); o.paste(f,(int(W*.078),y)); o.paste(f.transpose(Image.FLIP_LEFT_RIGHT),(int(W*.078)+w-1,y)); y+=s.height-1
e=r.getchannel('A').crop((0,H-40,W,H-39)).resize((W,E+4)); b=o.crop((0,H-4,W,H+E)); b.putalpha(ImageChops.multiply(b.getchannel('A'),e)); o.paste(b,(0,H-4)); o.paste(r.crop((0,0,W,H-4)),(0,0))
o.save(P+'board.webp',quality=86,method=6); import os; print(o.size,os.path.getsize(P+'board.webp')//1024,'KB')
