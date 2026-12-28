// 從桃園國際機場的公開即時航班資料，整理出星宇航空（JX）昨天／今天／明天的所有班次，給 App 讀。
// 免費、不需要 API Key。由 GitHub Actions 定時執行（.github/workflows/tpe-flights.yml）。
//
// 資料來源：桃園國際機場即時航班（政府資料開放授權條款第 1 版）
//   https://data.gov.tw/dataset/26194
//
// 環境變數：
//   OUT        輸出檔（預設 tpe-flights.json）
//   PREV       上一次的輸出檔；用來累積 history（預設同 OUT，沒有就從頭開始）
//   LIVE_FILE  測試用：讀本機檔案，不連網
//   NOW        測試用：指定現在時間（ISO）

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

const LIVE_URL = 'https://www.taoyuan-airport.com/uploads/flightx/a_flight_v4.txt';
const OUT = process.env.OUT || 'tpe-flights.json';
const PREV = process.env.PREV || OUT;
const HISTORY_DAYS = 36;     // 保留約五週：用同一個星期幾的紀錄找出固定規律
const MIN_JX_ROWS = 20;      // 少於這個數字代表來源異常，不覆蓋舊資料

const now = process.env.NOW ? new Date(process.env.NOW) : new Date();
const block = JSON.parse(await readFile(new URL('./jx-block-times.json', import.meta.url), 'utf8'));

async function load() {
  if (process.env.LIVE_FILE) return { buf: await readFile(process.env.LIVE_FILE), modified: null };
  let err;
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(LIVE_URL, { signal: AbortSignal.timeout(40e3) });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return { buf: Buffer.from(await res.arrayBuffer()), modified: res.headers.get('last-modified') };
    } catch (e) { err = e; await new Promise(r => setTimeout(r, 5000)); }
  }
  throw new Error('抓不到桃園機場資料：' + err.message);
}

// 欄位：航廈,種類,航空公司代碼,航空公司中文,班次,機門,表訂日期,表訂時間,預計日期,預計時間,
//       往來地點,往來地點英文,往來地點中文,航班狀態,機型,其他航點×3,行李轉盤,報到櫃台
function parse(text) {
  return text.split(/\r?\n/).filter(l => l.trim()).map(l => l.split(',').map(c => c.trim()).map(c => c === '-' ? '' : c)).filter(c => c.length >= 20)
    .map(c => ({ term: c[0], kind: c[1], al: c[2], no: c[4], gate: c[5], d: c[6].replaceAll('/', '-'), t: c[7].slice(0, 5),
      ed: c[8].replaceAll('/', '-'), et: c[9].slice(0, 5), ap: c[10], name: c[12], status: c[13], ac: c[14], belt: c[18], counter: c[19] }));
}
function statusOf(s) {
  if (/CANCEL/i.test(s)) return 'cancelled';
  if (/DEPARTED/i.test(s)) return 'departed';
  if (/ARRIVED/i.test(s)) return 'arrived';
  if (/CHANGE|DELAY/i.test(s)) return 'changed';
  return 'scheduled';
}

const { buf, modified } = await load();
const rows = parse(new TextDecoder('big5').decode(buf));
const jxAll = rows.filter(r => r.al === 'JX' && /^[DA]$/.test(r.kind) && /^\d{4}-\d\d-\d\d$/.test(r.d) && /^\d\d:\d\d$/.test(r.t) && /^[A-Z]{3}$/.test(r.ap));
if (jxAll.length < MIN_JX_ROWS) { console.error(`星宇只有 ${jxAll.length} 筆，來源可能異常，不更新`); process.exit(1); }

let prev = null;
try { prev = JSON.parse(await readFile(PREV, 'utf8')); } catch { /* 第一次執行 */ }

// 共掛班號：星宇只掛名、實際由別家飛（例如 JX7301 = 阿提哈德 EY899）。
// 判斷：同時間、同航點、同登機門有別家航班，而且只有對方有機型。判斷過的班號會記住，因為明天的班次還沒有機型。
const codeshare = { ...(prev?.codeshare || {}) };
for (const r of jxAll) {
  if (r.ac) { delete codeshare['JX' + r.no]; continue; }
  const op = rows.find(o => o.al !== 'JX' && o.ac && o.kind === r.kind && o.d === r.d && o.t === r.t && o.ap === r.ap && o.gate && o.gate === r.gate);
  if (op) codeshare['JX' + r.no] = op.al + op.no;
}
const jx = jxAll.filter(r => !codeshare['JX' + r.no]);

// 回傳 [飛行分鐘, 是否為表定值]。桃園端時刻和冬季班表相同才算表定值，否則外站時間只是換算的約略值
function durOf(r) {
  const b = block.byFlight[r.kind]['JX' + r.no];
  if (b) return [b[0], b[1] === r.t && r.d <= block.exactUntil];
  return [block.byAirport[r.ap]?.[r.kind] ?? null, false];
}
const flights = jx.map(r => {
  const f = { k: r.kind, n: 'JX' + r.no, ap: r.ap, name: r.name, d: r.d, t: r.t, st: statusOf(r.status) };
  if (r.ed && r.et && (r.ed !== r.d || r.et !== r.t)) { f.ed = r.ed; f.et = r.et; }
  if (r.term) f.term = r.term;
  if (r.gate) f.gate = r.gate;
  if (r.ac) f.ac = r.ac;
  if (r.belt && r.kind === 'A') f.belt = r.belt;
  if (r.counter && r.kind === 'D') f.counter = r.counter;
  const [dur, exact] = durOf(r); if (dur) f.dur = dur; if (exact) f.x = 1;
  return f;
}).sort((a, b) => (a.d + a.t + a.n).localeCompare(b.d + b.t + b.n));

// 每個日期的表定班次累積起來，讓 App 推算三天以後的班次。格式：[班號, 航點, 表定時間, 飛行分鐘, 航廈, 飛行時間是否為表定值, 1＝取消（沒取消就沒有這一格）]
const history = { ...(prev?.history || {}) };
const days = [...new Set(flights.map(f => f.d))].sort();
for (const d of days) {
  const pick = k => flights.filter(f => f.d === d && f.k === k).map(f => [f.n, f.ap, f.t, f.dur ?? null, f.term ?? null, f.x ?? 0, ...(f.st === 'cancelled' ? [1] : [])]);
  const next = { D: pick('D'), A: pick('A') }, old = history[d];
  // 來源偶爾只給半天資料（例如剛換日），比之前少很多時保留舊的
  if (!old || next.D.length + next.A.length >= 0.8 * (old.D.length + old.A.length)) history[d] = next;
}
const cutoff = new Date(now.getTime() + 8 * 3600e3 - HISTORY_DAYS * 86400e3).toISOString().slice(0, 10);
for (const d of Object.keys(history)) if (d < cutoff) delete history[d];

const names = { ...(prev?.names || {}) };
for (const f of flights) names[f.ap] = f.name;

const result = {
  generatedAt: now.toISOString().replace(/\.\d{3}Z$/, 'Z'),
  sourceModified: modified ? new Date(modified).toISOString().replace(/\.\d{3}Z$/, 'Z') : null,
  source: '桃園國際機場即時航班（政府資料開放授權條款第1版）https://data.gov.tw/dataset/26194',
  days, flights: flights.map(({ name, ...f }) => f), history: Object.fromEntries(Object.entries(history).sort()), names, codeshare,
};
if (dirname(OUT) !== '.') await mkdir(dirname(OUT), { recursive: true });
await writeFile(OUT, JSON.stringify(result));
for (const d of days) console.log(d, '出發', flights.filter(f => f.d === d && f.k === 'D').length, '抵達', flights.filter(f => f.d === d && f.k === 'A').length);
const noDur = [...new Set(flights.filter(f => !f.dur).map(f => f.ap))];
console.log('航點', new Set(flights.map(f => f.ap)).size, '個；歷史', Object.keys(result.history).length, '天；共掛排除', JSON.stringify(codeshare));
if (noDur.length) console.log('注意：沒有飛行時間的航點（App 會用距離估算）：', noDur.join('、'));
