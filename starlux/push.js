// 留言通知：對方留言時，這支手機跳出「Sophie 留了一句話給你」，App 關著也會跳。
// 網頁不能直接把通知交給 Apple 或 Google，要經過一個小轉送站（scripts/push-relay.mjs）。通知先用收件手機的鑰匙加密，
// 轉送站看不到內容；上面也只寫誰留了話，不寫留言本身，鎖定畫面不會被別人看到。
// 每支手機的收件地址（rec）只放在兩支手機連動的加密內容裡，只有這兩支手機知道。
// 畫面和什麼時候寄，在 index.html「留言通知」那一段。
window.CrewPush = (() => {
const RELAY = 'https://crew-me-push.crew-me-relay.workers.dev/';   // 轉送站網址，空的時候整個功能不會出現
const APP = 'https://yoka0727.github.io/mingyaucare/starlux/';
const te = new TextEncoder(), P256 = {namedCurve:'P-256'};
const b64 = u => { let s = ''; for (const c of u) s += String.fromCharCode(c); return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); };
const un64 = s => Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')), c => c.charCodeAt(0));
const join = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a){ o.set(x, i); i += x.length; } return o; };
const TO = /^https:\/\/(?:[a-z0-9-]+\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)\/[\x21-\x7e]{1,900}$/;

/* ---------- 收件地址：{i:手機編號, w:誰的, t:時間, e:網址, k、a:加密用, p、v:寄件要用的一對鑰匙}；關掉通知的是 {i, w, t, d:1} ---------- */
function clean(r){
  if (!r || !/^[\w-]{8,24}$/.test(r.i) || (r.w !== 'Y' && r.w !== 'S') || !(r.t > 0)) return null;
  if (r.d) return {i:r.i, w:r.w, t:+r.t, d:1};
  return TO.test(r.e) && /^[\w-]{87}$/.test(r.k) && /^[\w-]{22}$/.test(r.a) && /^[\w-]{87}$/.test(r.p) && /^[\w-]{43}$/.test(r.v) ? {i:r.i, w:r.w, t:+r.t, e:r.e, k:r.k, a:r.a, p:r.p, v:r.v} : null;
}
// ok：可以開；denied：手機設定裡關掉了；home：要從主畫面的圖示打開；old：iPhone 太舊；no：這個瀏覽器沒有
function can(){
  if (!RELAY) return '';
  if ('PushManager' in window && 'Notification' in window && 'serviceWorker' in navigator) return Notification.permission === 'denied' ? 'denied' : 'ok';
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return !ios ? 'no' : navigator.standalone ? 'old' : 'home';
}
const reg = () => Promise.race([navigator.serviceWorker.ready, new Promise((ok, no) => setTimeout(() => no(new Error('sw')), 8000))]);
async function ask(){ return Notification.permission === 'granted' ? 'granted' : Notification.requestPermission(); }   // 要在手指按下去的當下呼叫，iPhone 才會跳出詢問
async function make(i, w){   // 申請一個新的收件地址
  const pm = (await reg()).pushManager, old = await pm.getSubscription(); if (old) await old.unsubscribe().catch(() => {});
  const kp = await crypto.subtle.generateKey({name:'ECDSA', ...P256}, true, ['sign','verify']), j = await crypto.subtle.exportKey('jwk', kp.privateKey), pub = join([4], un64(j.x), un64(j.y));
  const s = (await pm.subscribe({userVisibleOnly:true, applicationServerKey:pub})).toJSON(), fix = x => b64(un64(x));
  const r = clean({i, w, t:Date.now(), e:s.endpoint, k:fix(s.keys.p256dh), a:fix(s.keys.auth), p:b64(pub), v:j.d}); if (!r) throw new Error('endpoint');
  return r;
}
async function drop(){ try { const s = await (await reg()).pushManager.getSubscription(); if (s) await s.unsubscribe(); } catch(e){} }
async function alive(r){ const s = await (await reg()).pushManager.getSubscription(); return !!s && s.endpoint === r.e; }

/* ---------- 加密（RFC 8291，aes128gcm）和寄件證明（VAPID） ---------- */
async function hkdf(salt, key, info, n){
  const k = await crypto.subtle.importKey('raw', key, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF', hash:'SHA-256', salt, info}, k, n*8));
}
async function seal(r, text){
  const ua = un64(r.k), salt = crypto.getRandomValues(new Uint8Array(16));
  const kp = await crypto.subtle.generateKey({name:'ECDH', ...P256}, true, ['deriveBits']), as = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
  const dh = new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH', public:await crypto.subtle.importKey('raw', ua, {name:'ECDH', ...P256}, false, [])}, kp.privateKey, 256));
  const ikm = await hkdf(un64(r.a), dh, join(te.encode('WebPush: info\0'), ua, as), 32);
  const cek = await crypto.subtle.importKey('raw', await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const iv = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const ct = new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM', iv}, cek, join(te.encode(text), [2])));
  return join(salt, [0, 0, 16, 0, 65], as, ct);
}
// 同一個地址的證明可以用 12 小時，Apple 規定一小時內不能換太多次，所以存起來重複用
async function proof(r, store){
  const all = store.get('vapid', {}), old = all[r.i], now = Date.now()/1000;
  if (old && old.p === r.p && old.x - now > 3600 && old.x - now < 86400) return old.h;
  const x = Math.floor(now + 12*3600), part = o => b64(te.encode(JSON.stringify(o)));
  const key = await crypto.subtle.importKey('jwk', {kty:'EC', crv:'P-256', x:b64(un64(r.p).slice(1, 33)), y:b64(un64(r.p).slice(33)), d:r.v}, {name:'ECDSA', ...P256}, false, ['sign']);
  const t = part({typ:'JWT', alg:'ES256'}) + '.' + part({aud:new URL(r.e).origin, exp:x, sub:APP});
  const h = `vapid t=${t}.${b64(new Uint8Array(await crypto.subtle.sign({name:'ECDSA', hash:'SHA-256'}, key, te.encode(t))))}, k=${r.p}`;
  all[r.i] = {p:r.p, x, h}; store.set('vapid', all);
  return h;
}
// 寄出去。回傳對方的代碼：201 是收下了，404、410 是這個地址已經失效，0 是沒送到
async function send(r, title, body, store){
  const text = JSON.stringify({web_push:8030, notification:{title, body, lang:'zh-Hant', silent:false, navigate:APP + 'index.html#msg'}});   // iOS 18.4 起系統照這個格式直接顯示，舊的由 sw.js 顯示
  const pack = JSON.stringify({u:r.e, a:await proof(r, store), b:b64(await seal(r, text))});
  for (let i = 0; ; i++){
    try { const j = await (await fetch(RELAY, {method:'POST', keepalive:true, headers:{'Content-Type':'text/plain'}, body:pack})).json(); if (j.s < 500 && j.s !== 0 || i) return {s:j.s, r:String(j.r || '').slice(0, 120)}; }
    catch(e){ if (i) return {s:0, r:'net'}; }
    await new Promise(ok => setTimeout(ok, 1500));
  }
}
return {can, clean, ask, make, drop, alive, send, seal, proof};
})();
