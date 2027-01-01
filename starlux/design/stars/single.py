# 把試畫包成一個檔案：圖片、字型、樣式都放在裡面，打開就能切換
import re, io, base64, subprocess
from PIL import Image
P='/tmp/claude-0/s/124383494099/scratchpad/d/proto/'; css=open(P+'p.css').read(); js=open(P+'p.js').read()
def b64(im,fmt,**k):
    f=io.BytesIO(); im.save(f,fmt,**k); return 'data:image/%s;base64,%s'%(fmt.lower(),base64.b64encode(f.getvalue()).decode())
def raw(n,t): return 'data:image/%s;base64,%s'%(t,base64.b64encode(open(P+n,'rb').read()).decode())
art={}
for n in sorted(set(re.findall(r"'((?:banner|country)-\w+)'",js))):
    i=Image.open(P+f'art/{n}.jpg').convert('RGB'); m=min(i.size); i=i.crop(((i.width-m)//2,(i.height-m)//2,(i.width+m)//2,(i.height+m)//2)).resize((264,264),Image.LANCZOS); art[n]=b64(i,'JPEG',quality=84)
img={'starlux-mark.png':raw('starlux-mark.png','png'),'starlux-logo.png':raw('starlux-logo.png','png'),'planeL.webp':raw('planeL.webp','webp'),'sophie-big.webp':raw('sophie-big.webp','webp'),'sophie-chibi.png':b64(Image.open(P+'sophie-chibi.png'),'WEBP',quality=90),'couple.jpg':b64(Image.open(P+'couple.jpg').resize((176,176),Image.LANCZOS),'JPEG',quality=86)}
css=css.replace('url(stars.webp)','url(%s)'%raw('stars.webp','webp')).replace('url(wx.webp)','url(%s)'%raw('wx.webp','webp'))
ff=subprocess.run(['curl','-s','-m','20','-A','Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131 Safari/537.36','https://fonts.googleapis.com/css2?family=Michroma&display=swap'],capture_output=True,text=True).stdout
u=re.findall(r'/\* latin \*/.*?url\((https://[^)]+)\)',ff,re.S)[0]; w=subprocess.run(['curl','-s','-m','20',u],capture_output=True).stdout; print('字型',len(w))
css='@font-face{font-family:"Michroma";src:url(data:font/woff2;base64,%s) format("woff2")}\n'%base64.b64encode(w).decode()+css
js=js.replace("url(art/${IMG[c]}.jpg)","url(${ART[IMG[c]]})")
for k,v in img.items(): js=js.replace(f'src="{k}"',f'src="${{PIC[\'{k}\']}}"') if k!='x' else js
# 只有樣板字串裡的才能代入；普通引號的先改成樣板字串
js=js.replace("'<img class=\"big\" src=\"${PIC['sophie-big.webp']}\">'","`<img class=\"big\" src=\"${PIC['sophie-big.webp']}\">`")
a=js.index('const Q = '); b=js.index('\n',a); js=js[:a]+js[b+1:]
js=js.replace("const S = Q.get('s') || 'away', IMG","const IMG"); c=js.index("const mark = () =>"); body=js[:c]
ctl='''
const draw = () => { document.documentElement.dataset.theme = Z.t; document.body.dataset.v = Z.v; page(Z.s); document.querySelectorAll('.nav button').forEach(b => b.classList.toggle('on', b.dataset.go === Z.v)); document.querySelectorAll('.try button').forEach(b => b.classList.toggle('on', Z[b.dataset.k] === b.dataset.x)); };
const go = f => { f(); document.startViewTransition ? document.startViewTransition(draw) : draw(); };
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'), k = e.target.closest('[data-k]'); if (g) go(() => { Z.v = g.dataset.go; scrollTo(0, 0); }); else if (k) go(() => { Z[k.dataset.k] = k.dataset.x; if (k.dataset.k === 's') Z.v = 'home'; }); });
draw();'''
import json
js='const ART = '+json.dumps(art)+', PIC = '+json.dumps(img)+";\nconst Z = {t:'dark', v:'home', s:'away'};\nfunction page(S){\n"+body+'\n}'+ctl
css+='''
.try{position:sticky;top:0;z-index:20;background:#2B2724;color:#F3E9DF;padding:9px 12px 10px;font-size:13px;display:grid;gap:7px}.try div{display:flex;gap:6px}.try button{flex:1;height:44px;border-radius:12px;background:#46403B;color:#F3E9DF;font-size:14px}.try .on{background:#F9C78B;color:#2B2724;font-weight:500}.scr{position:relative}
::view-transition-old(root),::view-transition-new(root){animation-duration:.45s}'''
tc='"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif'; css=css.replace('"PingFang TC","Noto Sans TC",sans-serif',tc)
html=f'''<!doctype html><html lang="zh-Hant" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=390,viewport-fit=cover"><title>Crew &amp; Me 試畫</title><link href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@300;400;500&display=swap" rel="stylesheet"><style>{css}</style></head><body data-v="home"><div class="try"><div><button data-k="t" data-x="light">淺色</button><button data-k="t" data-x="dark">深色</button></div><div><button data-k="s" data-x="pre">出發前</button><button data-k="s" data-x="away">在外站</button><button data-k="s" data-x="back">飛行中</button><button data-k="s" data-x="off">休假</button></div></div><div class="scr" id="app"></div><script>{js}</script></body></html>'''
open('/tmp/claude-0/s/124383494099/scratchpad/給YOKA/Crew&Me_試畫_可切換.html','w').write(html); print(len(html)//1024,'KB')
