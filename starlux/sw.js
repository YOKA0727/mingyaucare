// 讓 Crew & Me 沒網路時也能打開。
// 網頁和程式：先抓最新的，連不上或太慢才用上次存的，所以改版後重開就是新版，不用改這個檔。
// 圖片、字型：先用存好的，背景更新。
// 航班資料、天氣、兩支手機連動都不經過這裡。
const CACHE = 'laoda-v1', PAGE = 'index.html';
const SHELL = [PAGE, 'art.js?v=6', 'manifest.json?v=6', 'fx.js?v=2', 'sync.js?v=2', 'crew2.jpg', 'sky-mask.png', 'couple.jpg?v=3', 'ava-y.jpg', 'ava-s.jpg', 'starlux-mark.png', 'starlux-word.png', 'starlux-logo.png',
  'sophie-chibi-body.png?v=2', 'sophie-chibi-hand.png?v=2', 'sophie-chibi-spark.png?v=2'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, {cache:'no-cache'})).catch(() => {})))));
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('laoda-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

// 先抓網路，失敗或超過 3.5 秒就用存好的
async function fresh(e, url, key, opt){
  const c = await caches.open(CACHE);
  const net = fetch(url, {cache:'no-cache'}).then(async r => { if (r.ok) await c.put(key, r.clone()); return r; });
  e.waitUntil(net.catch(() => {}));
  const old = await c.match(key, opt);
  if (!old) return net;
  const r = await Promise.race([net.catch(() => null), new Promise(ok => setTimeout(ok, 3500))]);
  return r && r.ok ? r : old;
}
async function stored(e, req){
  const c = await caches.open(CACHE), old = await c.match(req);
  const net = fetch(req).then(async r => { if (r.ok || r.type === 'opaque') await c.put(req, r.clone()); return r; });
  if (!old) return net;
  e.waitUntil(net.catch(() => {}));
  return old;
}
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url), base = new URL('./', self.location).pathname;
  if (req.method !== 'GET') return;
  if (u.origin === self.location.origin){
    if (!u.pathname.startsWith(base)) return;
    if (req.mode === 'navigate'){ if (u.pathname === base || u.pathname === base + PAGE) e.respondWith(fresh(e, PAGE, PAGE)); }
    else if (u.pathname.endsWith('.js')) e.respondWith(fresh(e, req.url, req.url, {ignoreSearch:true}));
    else if (/\.(jpg|png|json)$/.test(u.pathname)) e.respondWith(stored(e, req));
  } else if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') e.respondWith(stored(e, req));
});
