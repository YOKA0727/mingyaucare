// 兩支手機連動。只同步 Sophie 的飛班、休假、待命、留言板和留言通知的收件地址，內容先在手機上加密才上傳：
// 雲端（Google Firestore）只看得到密文、密文大小和更新時間，鑰匙只在配對碼裡，不會上傳。
// 每一天各記一個最後修改時間，兩邊都改過同一天時，後改的算數；改不同天則兩邊都留下。
// 畫面和設定的讀寫由 index.html 提供（host），這裡只管同步。
window.LaodaSync = (() => {
const API = 'https://firestore.googleapis.com/v1/projects/', DB = '/databases/(default)/documents';
const te = new TextEncoder(), td = new TextDecoder();
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); };
const un64 = s => Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')), c => c.charCodeAt(0));
const MSG_MAX = 300, MSG_BYTES = 90e3;   // 留言最多留這麼多，超過就捨去最舊的（兩支手機算法一樣，結果才會一致）
const FORM = 3;             // 內容多了新欄位就加 1：升級後第一次會完整下載一次，補回舊版看不懂而漏掉的（2：機場待命、3：通知的收件地址）
const SUB_MAX = 12;         // 收件地址最多留幾支手機的（含已經關掉的），舊的先拿掉
const TOMB = 180*86400e3;   // 刪除紀錄留半年，讓久沒開的手機也知道那天被清掉

let host = null, S = null, box = null, busy = null, again = false, later = 0, note = '';
// S：{pid, sec, days:{日期:{s:內容指紋, t:最後修改時間}}, ut:雲端版本, at:上次同步, dirty:有改動還沒上傳, err, trash:[要刪的舊文件], mn:上次同步時有幾則留言, f:哪一版的格式, re:要完整下載一次}
const save = () => host.store.set('sync', S);

/* ---------- 加密 ---------- */
async function keys(sec){
  if (box && box.sec === sec) return box;
  const k = await crypto.subtle.importKey('raw', un64(sec), 'HKDF', false, ['deriveBits','deriveKey']);
  const p = info => ({name:'HKDF', hash:'SHA-256', salt:te.encode('laoda-flights'), info:te.encode(info)});
  const id = b64(new Uint8Array(await crypto.subtle.deriveBits(p('id'), k, 256)));
  const key = await crypto.subtle.deriveKey(p('key'), k, {name:'AES-GCM', length:256}, false, ['encrypt','decrypt']);
  return box = {sec, id, key};
}
async function seal(b, obj){
  let s = JSON.stringify(obj); s += ' '.repeat(2048 - te.encode(s).length % 2048);   // 補到固定大小，密文長度看不出有幾班
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM', iv, additionalData:te.encode(b.id)}, b.key, te.encode(s)));
  const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); return b64(out);
}
async function unseal(b, c){
  const u = un64(c);
  return JSON.parse(td.decode(await crypto.subtle.decrypt({name:'AES-GCM', iv:u.subarray(0,12), additionalData:te.encode(b.id)}, b.key, u.subarray(12))));
}

/* ---------- 配對碼：LD1.專案.鑰匙.檢查碼 ---------- */
const PID = /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/;
const sum = async s => b64(new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(s)))).slice(0, 4);
const codeOf = async (pid, sec) => `LD1.${pid}.${sec}.${await sum(pid + sec)}`;
async function parseCode(text){
  const m = String(text).match(/LD1\.([a-z][a-z0-9-]{4,28}[a-z0-9])\.([\w-]{22})\.([\w-]{4})/);
  return m && await sum(m[1] + m[2]) === m[3] ? {pid:m[1], sec:m[2]} : null;
}

/* ---------- 雲端 ---------- */
const fail = (code, msg) => Object.assign(new Error(msg), {code, say:msg});
async function call(pid, path, body){
  let r;
  body = body && JSON.stringify(body);
  try { r = await fetch(API + pid + DB + path, {method: body ? 'POST' : 'GET', cache:'no-store', headers: body ? {'Content-Type':'application/json'} : {}, body, keepalive: !!body && body.length < 60000, signal: AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined}); }
  catch(e){ throw fail('net', '連不上網路，連上後會自動再試'); }
  if (r.ok) return r.json();
  let m = ''; try { m = (await r.json()).error || {}; m = (m.status || '') + ' ' + (m.message || ''); } catch(e){}
  if (r.status === 404 && /database/i.test(m) && /does not exist/i.test(m)) throw fail('nodb', '這個專案還沒建立 Firestore 資料庫');
  if (r.status === 404) return null;
  if (r.status === 409 || r.status === 412 || /FAILED_PRECONDITION|ALREADY_EXISTS|ABORTED/.test(m)) throw fail('conflict', '兩支手機同時在更新，稍後會再試');
  if (r.status === 429) throw fail('quota', '今天的免費額度用完了，明天會自動恢復');
  if (r.status === 403 && /insufficient permissions/i.test(m)) throw fail('rules', '安全規則還沒設定好，請確認規則已貼上並按「發布」');
  if (r.status === 403 && /has not been used|disabled/i.test(m)) throw fail('nodb', '這個專案還沒建立 Firestore 資料庫');
  if (r.status === 403 || r.status === 400) throw fail('pid', '找不到這個專案，請確認專案 ID');
  throw fail('srv', `雲端暫時有問題（${r.status}），稍後會再試`);
}
// 寫入都走 commit，附上「雲端必須還是哪個版本」，另一支手機剛改過就會被擋下來，先合併再傳
const commit = (pid, write) => call(pid, ':commit', {writes:[write]});
const nameOf = (pid, id) => `projects/${pid}${DB}/pair/${id}`;
const remove = (pid, id) => commit(pid, {delete:nameOf(pid, id)});
// 只問「現在是哪個版本」，不下載內容，沒有新東西時省流量
async function head(pid, b){ const j = await call(pid, '/pair/' + b.id + '?mask.fieldPaths=v'); return j && j.updateTime; }
async function pull(pid, b){
  const j = await call(pid, '/pair/' + b.id); if (!j) return null;
  let o; try { o = await unseal(b, j.fields.c.stringValue); } catch(e){ throw fail('key', '雲端資料解不開，配對碼可能不對'); }
  const days = {};
  for (const [k, v] of Object.entries(o && o.days || {})) if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(v) && v[0] >= 0) days[k] = {t:+v[0], rec:host.clean(v[1])};
  return {ut:j.updateTime, days, msgs:(Array.isArray(o && o.msgs) ? o.msgs : []).map(cleanMsg).filter(Boolean), subs:(Array.isArray(o && o.subs) ? o.subs : []).map(host.cleanSub).filter(Boolean)};
}
async function push(st, b){
  const days = {}; for (const [k, d] of Object.entries(st.days)) days[k] = [d.t, d.s ? host.read(k) : null];
  const msgs = host.msgs().map(cleanMsg).filter(Boolean);
  const subs = host.subs(), c = await seal(b, Object.assign({v:1, days, msgs}, subs.length ? {subs} : {}));
  const j = await commit(st.pid, {update:{name:nameOf(st.pid, b.id), fields:{c:{stringValue:c}}}, currentDocument: st.ut ? {updateTime:st.ut} : {exists:false}});
  if (!j) throw fail('conflict', '兩支手機同時在更新，稍後會再試');
  host.sent(new Set(msgs.map(m => m.i))); st.mn = msgs.length;
  return j.writeResults[0].updateTime;
}

/* ---------- 留言 ---------- */
// 每則留言有自己的編號，兩邊同時留也不會互蓋；刪除是記成「已刪除」（d），另一支手機才知道要拿掉
function cleanMsg(m){
  if (!m || !/^[\w-]{8,24}$/.test(m.i) || (m.w !== 'Y' && m.w !== 'S') || !(m.t > 0)) return null;
  return m.d ? {i:m.i, w:m.w, t:+m.t, d:1} : typeof m.x === 'string' && m.x.trim() ? {i:m.i, w:m.w, t:+m.t, x:m.x.slice(0, 300)} : null;
}
function trim(list){   // 依時間排好，只留最新的
  list.sort((a, b) => a.t - b.t || (a.i < b.i ? -1 : 1));
  let j = list.length, n = 0;
  while (j > 0 && list.length - j < MSG_MAX && (n += te.encode(list[j-1].x || '').length + 60) <= MSG_BYTES) j--;
  return list.slice(j);
}
function mergeMsgs(remote){
  const mine = host.msgs(), all = new Map(mine.map(m => [m.i, m])), there = new Map(remote.map(m => [m.i, m])), add = new Set(); let diff = false;
  for (const m of remote){ const o = all.get(m.i); if (o ? m.d && !o.d : true){ all.set(m.i, m); diff = true; if (!o && !m.d) add.add(m.i); } }
  const list = trim([...all.values()]);
  for (const m of list){ const r = there.get(m.i); if (!r || (m.d && !r.d)) S.dirty = true; else if (m.p){ delete m.p; diff = true; } }
  if (diff || list.length !== mine.length) host.setMsgs(list, list.filter(m => add.has(m.i)));
  S.mn = list.length;
}

// 留言通知的收件地址（push.js）：每支手機一筆，時間新的算數。還沒更新的手機上傳時會漏掉這一欄，發現少了就補回去
function mergeSubs(remote){
  const all = new Map(host.subs().map(r => [r.i, r])), there = new Map(remote.map(r => [r.i, r.t])); let diff = false;
  for (const r of remote){ const o = all.get(r.i); if (!o || r.t > o.t){ all.set(r.i, r); diff = true; } }
  const list = [...all.values()].sort((a, b) => b.t - a.t || (a.i < b.i ? -1 : 1)).slice(0, SUB_MAX);
  if (list.some(r => there.get(r.i) !== r.t)) S.dirty = true;
  if (diff) host.setSubs(list);
}

/* ---------- 記錄哪一天改過 ---------- */
// 內容指紋。bk（回台日）是手機自己算出來記著的，不算改動，免得兩支手機來回互傳。
// 新增欄位要像 m（時間是自己改的）、a（機場待命）這樣有值才加，不然舊紀錄會全部被當成剛改過。
// a 加在 o 的後面是「+」，比 "sby" 大：還沒更新的手機把它傳成普通待命時，同一個修改時間比大小，會留下機場待命
function print(r){ if (!r) return ''; const h = r.h, t = h && h.ret; return JSON.stringify([(r.o || '') + (r.a ? '+' : ''), h ? [h.f, h.dest, h.mode, h.t || '', +h.dur || 0, h.x ? 1 : 0, t ? [t.f, t.d, t.t] : 0, ...(h.m ? [1] : [])] : 0]); }
function stamp(t){
  let n = 0; const now = Date.now();
  for (const k of new Set([...host.keys(), ...Object.keys(S.days)])){
    const s = print(host.read(k)), d = S.days[k];
    if (d ? d.s === s : !s) continue;
    S.days[k] = {s, t: t ?? Math.max(now, d ? d.t + 1 : 0)}; n++;
  }
  if (n) S.dirty = true;
  return n;
}
function merge(remote){
  let n = 0; stamp();
  for (const [k, r] of Object.entries(remote)){
    const s = print(r.rec), d = S.days[k];
    if (d && (d.t > r.t || (d.t === r.t && d.s >= s))){ if (d.t > r.t || d.s !== s) S.dirty = true; else if (r.rec && r.rec.h && r.rec.h.bk) host.fill(k, r.rec.h.bk); continue; }
    if ((d ? d.s : '') !== s){ host.write(k, r.rec); n++; }
    S.days[k] = {s, t:r.t};
  }
  for (const k in S.days){
    if (!remote[k]) S.dirty = true;
    if (!S.days[k].s && Date.now() - S.days[k].t > TOMB) delete S.days[k];
  }
  return n;
}

/* ---------- 同步一次 ---------- */
async function once(){
  const b = await keys(S.sec), me = S;
  for (let i = 0; i < 5; i++){
    if (!S.dirty || !S.ut || S.re || i){
      if (!i && S.ut && !S.re){ const u = await head(S.pid, b); if (S !== me) return; if (u && u === S.ut) break; }
      const r = await pull(S.pid, b); if (S !== me) return;
      if (!r && S.ut){ S = {gone:Date.now()}; save(); return; }   // 另一支手機停止連動並刪了雲端資料：這支的標記都留著
      if (r && (r.ut !== S.ut || S.re)){ const n = merge(r.days); mergeMsgs(r.msgs); mergeSubs(r.subs); S.ut = r.ut; delete S.re; save(); if (n){ note = `另一支手機更新了 ${n} 天`; host.changed(n); } }
      if (r && !S.dirty) break;
    }
    S.dirty = false;
    try { const ut = await push(S, b); if (S !== me) return; S.ut = ut; break; }
    catch(e){ if (S === me) S.dirty = true; if (e.code !== 'conflict' || i === 4) throw e; await new Promise(r => setTimeout(r, 150 + Math.random()*500)); if (S !== me) return; }
  }
  for (const id of S.trash || []) await remove(S.pid, id);
  if (S === me){ delete S.trash; S.at = Date.now(); S.err = ''; save(); }
}
function run(){
  if (!S || !S.sec) return Promise.resolve();
  if (busy){ again = true; return busy; }
  const me = S;
  busy = once().catch(e => { if (S === me){ S.err = e.say || '同步沒有成功，稍後會再試'; save(); } })
    .then(() => { busy = null; host.status(); if (again || (S && S.sec && S.dirty && !S.err)){ again = false; return run(); } });
  host.status();
  return busy;
}
const newSec = () => b64(crypto.getRandomValues(new Uint8Array(16)));

return {
  init(h){
    host = Object.assign({msgs:() => [], setMsgs(){}, sent(){}, subs:() => [], setSubs(){}, cleanSub:() => null}, h);   // 網頁是舊版、還沒有留言板或通知時也能同步班表
    S = h.store.get('sync', null);
    setInterval(() => { if (document.visibilityState === 'visible') run(); }, 30e3);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' || (S && S.dirty)) run(); });
    addEventListener('online', run);
    if (S && S.sec){
      // 保險：標記整個不見（資料壞掉或被瀏覽器清掉）不當成「全部刪除」，改從雲端拿回來
      if (!host.keys().length && Object.values(S.days).some(d => d.s)) Object.assign(S, {days:{}, ut:'', dirty:false});
      else stamp();
      if (S.f !== FORM){ S.f = FORM; S.re = 1; }
      if (host.msgs().length < (S.mn || 0)) Object.assign(S, {ut:'', dirty:false});   // 留言不見了也一樣，先拿回來再說
      save(); run();
    }
  },
  touched(){ if (!S || !S.sec || !stamp()) return; save(); note = ''; clearTimeout(later); later = setTimeout(run, 250); host.status(); },
  poke(){ if (!S || !S.sec) return; S.dirty = true; save(); run(); },   // 收件地址改了，傳給另一支手機
  // 留言（回傳這則的編號）、刪除自己的留言：先放進手機，再上傳；沒網路就等連上再送
  say(x, w){
    if (!S || !S.sec) return '';
    const i = b64(crypto.getRandomValues(new Uint8Array(9))); host.setMsgs(trim([...host.msgs(), {i, w, x, t:Date.now(), p:1}]), []);
    S.dirty = true; save(); run(); return i;
  },
  unsay(i){
    if (!S || !S.sec) return false;
    host.setMsgs(host.msgs().map(m => m.i === i ? {i:m.i, w:m.w, t:m.t, d:1} : m), []);
    S.dirty = true; save(); run(); return true;
  },
  // 建立連動：成功才會記住
  async start(pid){
    if (!PID.test(pid)) throw fail('pid', '專案 ID 只有小寫英文、數字和「-」，請再確認');
    const st = {pid, sec:newSec(), days:{}, ut:'', dirty:true, f:FORM}, b = await keys(st.sec), old = S;
    S = st; stamp(Date.now());
    try { await pull(pid, b); st.ut = await push(st, b); } catch(e){ S = old; throw e; }
    st.dirty = false; st.at = Date.now(); save();
  },
  // 先看配對碼對不對、有幾天和這支手機不一樣，還不改任何東西
  async peek(text){
    const c = await parseCode(text); if (!c) throw fail('code', '配對碼不完整，請整段重新複製貼上');
    const r = await pull(c.pid, await keys(c.sec)); if (!r) throw fail('code', '這組配對碼已經失效，請對方重新傳一組');
    let same = 0; const diff = [], add = Object.keys(r.days).filter(k => r.days[k].rec);
    for (const k of add){ const l = print(host.read(k)); if (!l) continue; if (l === print(r.days[k].rec)) same++; else diff.push(k); }
    return {c, r, diff, add:add.length - same - diff.length, mine: host.keys().filter(k => !r.days[k] || !r.days[k].rec).length};
  },
  // 連上。keep：同一天不一樣時，用這支手機的（true）還是對方的（false）
  async join(p, keep){
    S = {pid:p.c.pid, sec:p.c.sec, days:{}, ut:'', dirty:false, f:FORM};
    const now = Date.now();
    for (const k of host.keys()){ const s = print(host.read(k)), r = p.r.days[k]; if (!s) continue; S.days[k] = {s, t: r && r.rec ? (print(r.rec) === s ? r.t : keep ? Math.max(now, r.t + 1) : 0) : Math.max(now, r ? r.t + 1 : 0)}; }
    const n = merge(p.r.days); mergeMsgs(p.r.msgs); mergeSubs(p.r.subs); S.ut = p.r.ut; save(); if (n) host.changed(n);
    note = ''; await run();
  },
  // 停止。wipe：連雲端的密文也刪掉（另一支手機也會停）
  async stop(wipe){
    if (busy) await busy; if (!S || !S.sec){ S = null; save(); return; }
    if (wipe){ const b = await keys(S.sec); await remove(S.pid, b.id); for (const id of S.trash || []) await remove(S.pid, id); }
    S = null; note = ''; save();
  },
  // 換一組配對碼：舊的立刻失效
  async rekey(){
    if (busy) await busy; await run(); if (!S || !S.sec) throw fail('gone', '連動已經停止'); if (S.err) throw fail('net', S.err);
    const old = (await keys(S.sec)).id, st = Object.assign({}, S, {sec:newSec(), ut:'', trash:[...(S.trash || []), old]});
    st.ut = await push(st, await keys(st.sec)); S = st; save(); await run();
    if (S.trash) throw fail('net', '新的配對碼好了，但舊的還沒刪掉，連上網路後會自動刪');
  },
  code: () => codeOf(S.pid, S.sec),
  run, state: () => S && Object.assign({on:!!S.sec, busy:!!busy, note}, S), clearGone(){ if (S && S.gone){ S = null; save(); } }
};
})();
