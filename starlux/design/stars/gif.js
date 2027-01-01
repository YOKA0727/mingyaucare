// 開場 → 首頁 → 點信封 → 留言板：一格一格拍，再用 ffmpeg 組成動態圖
const {chromium} = require('playwright'); const fs = require('fs'); const {execFileSync} = require('child_process'); const G = __dirname + '/g/';
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({viewport:{width:390, height:844}, deviceScaleFactor:1})).newPage(); await p.goto('http://127.0.0.1:8771/index.html?t=dark&sp=1&m=1'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600);
  let n = 0; const l = [], shot = async d => { const f = `${G}${String(n++).padStart(3, '0')}.png`; await p.screenshot({path:f}); l.push([f, d]); };
  const run = async (end, step) => { await p.evaluate(() => document.getAnimations().forEach(a => a.pause())); for (let t = 0; t <= end; t += step){ await p.evaluate(t => document.getAnimations().forEach(a => a.currentTime = t), t); await shot(step/1000); } };
  await p.evaluate(() => { document.querySelector('.mb').style.display = 'none'; document.querySelector('.spl').classList.add('play'); }); await run(1700, 50); l[l.length - 1][1] = .5;
  await p.evaluate(() => { const e = document.querySelector('.spl'); e.classList.remove('play'); e.classList.add('go'); }); await run(700, 50);
  await p.evaluate(() => document.querySelector('.spl').remove()); await shot(2.1);
  await p.evaluate(() => { const c = document.createElement('i'); c.style.cssText = 'position:fixed;z-index:19;left:50%;top:668px;width:46px;height:46px;margin-left:-23px;border-radius:50%;background:rgba(121,68,37,.35);box-shadow:0 0 0 2px rgba(121,68,37,.5)'; document.body.append(c); }); await shot(.28);
  await p.evaluate(() => { const e = document.querySelector('.mb'); e.style.display = ''; e.classList.add('in'); }); await run(460, 46); await shot(2.6); await b.close();
  fs.writeFileSync(G + 'l.txt', l.map(([f, d]) => `file '${f}'\nduration ${d}`).join('\n') + `\nfile '${l[l.length - 1][0]}'\n`); const out = __dirname + '/../給YOKA/試畫2_開場動態.gif';
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', G + 'l.txt', '-filter_complex', 'fps=20,scale=320:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle', out]); console.log(n, '格', (fs.statSync(out).size/1e6).toFixed(1), 'MB'); })();
