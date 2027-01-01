// 讓 Crew & Me 一點就開，沒網路也能用。
// 網頁和程式：先給手機裡存好的，馬上有畫面；同時在背景比對網站上的版本，不一樣就整組換好，再通知畫面更新。平常改版不用改這個檔。
// 圖片、字型：先用存好的，背景更新。
// 航班資料、天氣、兩支手機連動都不經過這裡。
const CACHE = 'laoda-v1', PAGE = 'index.html';
const SHELL = [PAGE, 'art.js?v=7', 'manifest.json?v=7', 'fx.js?v=3', 'sync.js?v=4', 'push.js?v=1', 'michroma.woff2', 'stars.webp', 'kraft.webp', 'wx.webp', 'wax.svg', 'seal.jpg', 'board.webp', 'bunny.webp', 'couple-big.webp', 'sophie-big.webp', 'planeL.webp', 'planeR.webp',
  'ava-y.jpg', 'ava-s.jpg', 'starlux-mark.png', 'starlux-logo.png', 'art/orb-taiwan.webp', 'sophie-chibi-body.png?v=2', 'sophie-chibi-hand.png?v=2', 'sophie-chibi-spark.png?v=2'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, {cache:'no-cache'})).catch(() => {})))));
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('laoda-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

// 把網頁和它用到的程式一起抓回來比，有一個不同就整組換掉，不會變成新網頁配舊程式。
// wait：剛打開的舊版還在讀程式，等它讀完再換
let checking = null;
function check(wait){
  return checking || (checking = (async () => {
    const c = await caches.open(CACHE);
    const get = async u => { const r = await fetch(u, {cache:'no-cache'}); if (!r.ok) throw new Error(u); return {u, r, t: await r.clone().text()}; };
    const page = await get(PAGE); if (!page.t.includes('name="jx-app"')) throw new Error('抓到的不是這個 App');   // 例如機場 Wi-Fi 的登入頁
    const all = [page, ...await Promise.all([...page.t.matchAll(/<script src="([^"]+)"/g)].map(m => get(m[1])))];
    const kept = async u => { const r = await c.match(u); return r ? r.text() : null; };
    const old = await Promise.all(all.map(x => kept(x.u)));
    if (all.every((x, i) => x.t === old[i])) return false;
    await new Promise(ok => setTimeout(ok, wait));
    await Promise.all(all.map(x => c.put(x.u, x.r)));
    return old[0] != null && await kept(PAGE) === page.t;   // 第一次存不算改版；沒存成功也不要叫畫面更新
  })().finally(() => { checking = null; }));
}
const checkTell = async wait => { if (await check(wait).catch(() => false)) for (const w of await self.clients.matchAll({includeUncontrolled:true})) w.postMessage('new-version'); };
self.addEventListener('message', e => { if (e.data === 'check') e.waitUntil(checkTell(0)); });

async function open(e){
  const old = await (await caches.open(CACHE)).match(PAGE);
  e.waitUntil(checkTell(1200));
  return old || fetch(e.request);
}
async function script(req){
  const c = await caches.open(CACHE), old = await c.match(req.url);
  if (old) return old;
  try { const r = await fetch(req); if (r.ok) await c.put(req.url, r.clone()); return r; }
  catch(e){ return await c.match(req.url, {ignoreSearch:true}) || Response.error(); }
}
async function stored(e, req){
  const c = await caches.open(CACHE), old = await c.match(req);
  const net = fetch(req).then(async r => { if (r.ok || r.type === 'opaque') await c.put(req, r.clone()); return r; });
  if (!old) return net;
  e.waitUntil(net.catch(() => {}));
  return old;
}
// 留言通知（內容的格式在 push.js 的 send）：iOS 18.4 起系統會自己顯示，舊的 iPhone 和其他手機由這裡顯示。點了打開留言板
const wins = async () => (await self.clients.matchAll({type:'window', includeUncontrolled:true})).filter(w => w.url.startsWith(self.registration.scope));
self.addEventListener('push', e => {
  let n = {}; try { n = e.data.json().notification || {}; } catch(x){}
  e.waitUntil(Promise.all([self.registration.showNotification(n.title || 'Crew & Me', {body:n.body || '有新的留言', lang:'zh-Hant', icon:'crew-me-180.png'}), wins().then(l => l.forEach(w => w.postMessage('sync')))]));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(wins().then(async l => { if (l[0]) try { const w = await l[0].focus(); return w.postMessage('open-msg'); } catch(x){} return self.clients.openWindow('index.html#msg'); }));
});
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url), base = new URL('./', self.location).pathname;
  if (req.method !== 'GET') return;
  if (u.origin === self.location.origin){
    if (!u.pathname.startsWith(base)) return;
    if (req.mode === 'navigate'){ if (u.pathname === base || u.pathname === base + PAGE) e.respondWith(open(e)); }
    else if (u.pathname.endsWith('.js')) e.respondWith(script(req));
    else if (/\.(jpg|png|webp|svg|woff2|json)$/.test(u.pathname)) e.respondWith(stored(e, req));
  }
});
