// 查詢「現在應該在飛」的星宇班機座標，讓 App 算出真實飛行進度。免費、不需要 Key。
// 在 fetch-tpe-flights.mjs 之後執行（要讀它的輸出，才知道哪些班正在飛）。
//
// 來源：飛機自己廣播的 ADS-B 訊號，由志工接收站收集
//   主要：adsb.lol（ODbL 1.0，需註明出處）
//   備援：adsb.fi（個人非商業使用，每秒最多 1 次）
// 海面上沒有接收站時會查不到，這時保留最後一次的座標，由 App 往後推算。
//
// 環境變數：
//   FLIGHTS  tpe-flights.json 路徑
//   PREV     上一次的 positions.json（沒有就從頭開始）
//   OUT      輸出檔

import { readFile, writeFile } from 'node:fs/promises';

const FLIGHTS = process.env.FLIGHTS || 'tpe-flights.json';
const OUT = process.env.OUT || 'positions.json';
const PREV = process.env.PREV || OUT;
const MAX_FLIGHTS = 45;         // 一次最多查幾班，避免異常時狂打別人的服務
const KEEP_MS = 20 * 3600e3;    // 舊座標保留多久（最長的航線約 15 小時）
const sleep = ms => new Promise(r => setTimeout(r, ms));
const now = Date.now();

const tpeMs = (d, t) => Date.parse(`${d}T${t}:00+08:00`);
const { flights } = JSON.parse(await readFile(FLIGHTS, 'utf8'));
let prev = {};
try { prev = JSON.parse(await readFile(PREV, 'utf8')).flights || {}; } catch { /* 第一次執行 */ }

// 估計飛行時段：桃園這端用機場的預計／實際時間，另一端用飛行時間換算，前後各留緩衝
function window(f) {
  const at = tpeMs(f.ed || f.d, f.et || f.t), dur = (f.dur || 240) * 60e3;
  return f.k === 'D' ? [at - 10 * 60e3, at + dur + 60 * 60e3] : [at - dur - 40 * 60e3, at + 25 * 60e3];
}
const want = flights.filter(f => {
  if (f.st === 'cancelled' || (f.k === 'A' && f.st === 'arrived')) return false;
  const [a, b] = window(f);
  return now >= a && now <= b;
}).slice(0, MAX_FLIGHTS);

let lolDown = false;
async function query(base, callsign) {
  const res = await fetch(`${base}/v2/callsign/${callsign}`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(12e3) });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const list = (await res.json()).ac || [];
  return list.find(a => String(a.flight || '').trim() === callsign && typeof a.lat === 'number' && typeof a.lon === 'number') || null;
}
async function locate(callsign) {
  if (!lolDown) {
    try { const a = await query('https://api.adsb.lol', callsign); if (a) return a; }
    catch (e) { lolDown = true; console.log('adsb.lol 無法使用，改用 adsb.fi：', e.message); }
  }
  await sleep(1100);
  try { return await query('https://opendata.adsb.fi/api', callsign); } catch { return null; }
}

const out = {};
for (const [k, p] of Object.entries(prev)) if (now - p.t < KEEP_MS) out[k] = p;
let found = 0;
const missed = [];
for (const f of want) {
  const a = await locate('SJX' + f.n.slice(2).padStart(3, '0'));   // 呼號補到三位數：JX9 廣播的是 SJX009
  await sleep(300);
  const seen = a ? Date.now() - (a.seen_pos || 0) * 1000 : 0;
  if (!a || (a.seen_pos || 0) > 600) { missed.push(f.n); continue; }
  found++;
  out[`${f.n}|${f.k}|${f.d}`] = {
    lat: +a.lat.toFixed(3), lon: +a.lon.toFixed(3), t: Math.round(seen),
    alt: a.alt_baro === 'ground' ? 0 : Math.round(a.alt_baro ?? a.alt_geom ?? -1),   // 呎；0＝在地面，-1＝不明
    gs: Math.round(a.gs ?? 0),                                                         // 節
    ...(a.tas > 100 ? { tas: Math.round(a.tas) } : {}), ...(typeof a.track === 'number' ? { trk: Math.round(a.track) } : {}),   // 空速（節）、航向（度）：App 用來算風
    reg: a.r || null, ac: a.t || null,
  };
}
await writeFile(OUT, JSON.stringify({
  generatedAt: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
  source: '飛機位置：adsb.lol（ODbL 1.0）、adsb.fi',
  flights: out,
}));
console.log(`應在飛 ${want.length} 班，找到 ${found} 班；沒訊號：${missed.join('、') || '無'}`);
