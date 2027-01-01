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
from PIL import Image as _I
img={'board.webp':b64(Image.open(P+'board.webp').resize((960,1040),Image.LANCZOS),'WEBP',quality=82,method=6),'couple-big.webp':b64(Image.open(P+'couple-big.webp'),'WEBP',quality=84,method=6),'seal.jpg':raw('seal.jpg','jpeg'),'ava-y.jpg':b64(Image.open(P+'ava-y.jpg').resize((150,150),Image.LANCZOS),'JPEG',quality=86),'ava-s.jpg':b64(Image.open(P+'ava-s.jpg').resize((150,150),Image.LANCZOS),'JPEG',quality=86),'starlux-mark.png':raw('starlux-mark.png','png'),'starlux-logo.png':raw('starlux-logo.png','png'),'planeL.webp':raw('planeL.webp','webp'),'sophie-big.webp':raw('sophie-big.webp','webp'),'sophie-chibi.png':b64(Image.open(P+'sophie-chibi.png'),'WEBP',quality=90),'couple.jpg':b64(Image.open(P+'couple.jpg').resize((176,176),Image.LANCZOS),'JPEG',quality=86)}
css=css.replace('url(stars.webp)','url(%s)'%raw('stars.webp','webp')).replace('url(wax.svg)','url(%s)'%raw('wax.svg','svg+xml')).replace('url(kraft.webp)','url(%s)'%raw('kraft.webp','webp')).replace('url(wx.webp)','url(%s)'%raw('wx.webp','webp'))
css=css.replace('url(michroma.woff2)','url(data:font/woff2;base64,%s)'%base64.b64encode(open(P+'michroma.woff2','rb').read()).decode()); assert 'michroma.woff2' not in css
js=js.replace("url(art/${IMG[c]}.jpg)","url(${ART[IMG[c]]})")
js=js.replace('src="ava-${g[0]}.jpg"','src="${PIC[\'ava-\' + g[0] + \'.jpg\']}"')
for k,v in img.items(): js=js.replace(f'src="{k}"',f'src="${{PIC[\'{k}\']}}"') if k!='x' else js
# 只有樣板字串裡的才能代入；普通引號的先改成樣板字串
for z in ('big\" src=\"${PIC[\'sophie-big.webp\']}','big2\" src=\"${PIC[\'couple-big.webp\']}'): js=js.replace("'<img class=\"%s\">'"%z,"`<img class=\"%s\">`"%z)
a=js.index('const Q = '); b=js.index('\n',a); js=js[:a]+js[b+1:]
js=js.replace("const S = Q.get('s') || 'away', IMG","const IMG"); c=js.index("const mark = () =>"); body=js[:c]
ctl='''
const draw = () => { document.querySelector('[data-flip] span').textContent = Z.t === 'dark' ? '換淺色' : '換深色'; document.documentElement.dataset.theme = Z.t; document.body.dataset.v = Z.v; page(Z.s, Z.sp, Z.m); document.querySelectorAll('.nav button').forEach(b => b.classList.toggle('on', b.dataset.go === Z.v)); document.querySelectorAll('.try [data-k]').forEach(b => b.classList.toggle('on', Z[b.dataset.k] === b.dataset.x)); };
const pan = v => document.querySelector('.try').classList.toggle('on', v);
const go = f => { f(); document.startViewTransition ? document.startViewTransition(draw) : draw(); };
document.addEventListener('click', e => { const m = e.target.closest('[data-m]'); if (m){ if (m.dataset.m === '1'){ Z.m = 1; draw(); document.querySelector('.mb').classList.add('in'); } else { Z.m = 0; const o = document.querySelector('.mb'); o.classList.remove('in'); o.classList.add('bye'); setTimeout(() => o.remove(), 300); } return; }
  if (e.target.closest('[data-flip]')) return go(() => { Z.t = Z.t === 'dark' ? 'light' : 'dark'; }); if (e.target.closest('[data-pan]')) return pan(); pan(false);
  const g = e.target.closest('[data-go]'), k = e.target.closest('[data-k]'); if (g) go(() => { Z.v = g.dataset.go; scrollTo(0, 0); }); else if (k) go(() => { Z[k.dataset.k] = k.dataset.x; if (k.dataset.k === 's') Z.v = 'home'; Z.sp = 0; }); });
// 開場：約 2 秒，點一下可以跳過
let T; const open_ = () => { clearTimeout(T); Z.sp = 1; Z.v = 'home'; scrollTo(0, 0); draw(); const e = document.querySelector('.spl'); e.classList.add('play'); const end = () => { clearTimeout(T); Z.sp = 0; e.classList.remove('play'); e.classList.add('go'); setTimeout(() => e.remove(), 720); }; e.onclick = end; T = setTimeout(end, 1900); };
document.addEventListener('click', e => { if (e.target.closest('[data-open]')) open_(); }); open_();'''
import json
js='const ART = '+json.dumps(art)+', PIC = '+json.dumps(img)+";\nconst Z = {t:'dark', v:'home', s:'away', sp:1, m:0};\nfunction page(S, SP, MB){\n"+body+'\n}'+ctl
css+='''
.sw{position:absolute;z-index:11;left:178px;top:0;height:54px;display:flex;gap:2px;align-items:center}.sw button{height:54px;padding:5px 2px 0}.sw span{display:block;height:30px;line-height:29px;padding:0 7px;border-radius:15px;border:1px dashed var(--line);font-size:12px;letter-spacing:0;white-space:nowrap}
.try{position:absolute;top:54px;left:12px;right:12px;z-index:12;border-radius:16px;background:#2B2724;color:#F3E9DF;padding:10px;font-size:13px;display:none;gap:7px;grid-template-columns:repeat(3,1fr);box-shadow:0 14px 34px rgba(0,0,0,.4)}.try.on{display:grid}.try button{height:46px;border-radius:12px;background:#46403B;color:#F3E9DF;font-size:14px}.try .on{background:#F9C78B;color:#2B2724;font-weight:500}.scr{position:relative}
::view-transition-old(root),::view-transition-new(root){animation-duration:.45s}'''
tc='"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif'; css=css.replace('"PingFang TC","Noto Sans TC",sans-serif',tc)
html=f'''<!doctype html><html lang="zh-Hant" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=390,viewport-fit=cover"><title>Crew &amp; Me 試畫</title><link href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@300;400;500&display=swap" rel="stylesheet"><style>{css}</style></head><body data-v="home"><div class="sw"><button data-flip><span></span></button><button data-pan><span>換狀態</span></button></div><div class="try"><button data-k="s" data-x="pre">出發前</button><button data-k="s" data-x="away">在外站</button><button data-k="s" data-x="back">飛行中</button><button data-k="s" data-x="sby">待命</button><button data-k="s" data-x="off">休假</button><button data-open>重播開場</button></div><div class="scr" id="app"></div><script>{js}</script></body></html>'''
open('/tmp/claude-0/s/124383494099/scratchpad/給YOKA/Crew&Me_試畫_可切換.html','w').write(html); print(len(html)//1024,'KB')
