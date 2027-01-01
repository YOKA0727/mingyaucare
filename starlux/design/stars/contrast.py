import json,re
from PIL import Image
D='/tmp/claude-0/s/124383494099/scratchpad/d/p/'; lin=lambda v:(v/12.92 if v<=.03928 else ((v+.055)/1.055)**2.4); lum=lambda c:sum(k*lin(x/255) for k,x in zip((.2126,.7152,.0722),c))
for i in range(14):
    j=json.load(open(D+f'ct{i}.json')); im=Image.open(D+f'ct{i}.png').convert('RGB'); bad=[]; mn=99
    for r in j['r']:
        if r['foil']: continue
        c=[float(x) for x in re.findall(r'[\d.]+',r['c'])][:3]; box=[max(0,int(r['x'])),max(0,int(r['y'])),min(390,int(r['x']+r['w'])+1),min(1060,int(r['y']+r['h'])+1)]
        if box[2]<=box[0] or box[3]<=box[1]: continue
        px=sorted(im.crop(box).getdata(),key=lum); w=99
        for q in (.1,.5,.9):
            b=px[int(len(px)*q)]; f=[r['op']*x+(1-r['op'])*y for x,y in zip(c,b)]; a,d=sorted((lum(f),lum(b))); w=min(w,(d+.05)/(a+.05))
        mn=min(mn,w)
        if w<4.5 and not(r['fs']>=24 and w>=3): bad.append((r['t'],round(w,2),r['fs']))
    print(j['t'],j['q'],'最低',round(mn,2),'不足',sorted(set(bad),key=lambda z:z[1])[:10], '最小字', min(r['fs'] for r in j['r']))
