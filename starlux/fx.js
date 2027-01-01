// 落地慶祝，和算太陽高度（判斷那邊是不是晚上）。只負責畫面，時間與地點由 index.html 算好傳進來。
window.LaodaFx = (() => {
'use strict';
const CSS = `
.cheer{position:fixed;inset:0;z-index:60;overflow:hidden;pointer-events:none;background:var(--sky),var(--bg);animation:chIn .35s ease-out}
.cheer .stars{bottom:0}
.cheer.bye{opacity:0;transition:opacity .5s}
.cheer .limb{top:calc(100% - 92px)}
.ch-p{position:absolute;top:-8%;left:var(--x);width:var(--s);animation:chFall var(--t) cubic-bezier(.3,.1,.6,1) var(--d) both}
.ch-p svg{display:block;width:100%;height:auto;animation:chSway 1.5s ease-in-out infinite alternate;animation-delay:var(--w)}
.ch-fly{position:absolute;top:calc(9% + env(safe-area-inset-top));left:0;display:flex;align-items:center;animation:chFly 5.6s linear .15s both}
.ch-fly img{width:92px;flex:none;margin-left:-6px}
.ch-ban{background:var(--pap);border:1px solid var(--pap-l);border-radius:6px;padding:8px 18px;font:400 17px/1.4 var(--num);color:var(--pap-g);white-space:nowrap;box-shadow:var(--pap-sh);animation:chWave 1.1s ease-in-out infinite alternate}
.ch-rope{width:26px;border-top:1.5px solid var(--gold)}
.ch-box{position:absolute;left:0;right:0;bottom:34px;display:flex;flex-direction:column;align-items:center;animation:chPop .8s cubic-bezier(.2,1.5,.4,1) .35s both}
.ch-say{position:relative;background:var(--pap);color:var(--pap-t);border-radius:16px;padding:16px 26px 14px;text-align:center;margin-bottom:18px;max-width:calc(100vw - 40px);box-shadow:var(--pap-sh)}
.ch-say::after{content:"";position:absolute;left:50%;bottom:-8px;width:18px;height:18px;margin-left:-9px;background:#F6E8D9;transform:rotate(45deg);border-radius:3px}[data-theme=light] .ch-say::after{background:#FFF8F0}
.ch-say b{display:block;font-weight:400;font-size:23px;line-height:1.45;letter-spacing:.06em}.ch-say .ht{color:var(--pap-g)}
.ch-say>span{display:block;line-height:1.7;font-size:14.5px;color:var(--pap-m);margin-top:3px}
.ch-girl{height:min(40vh,350px)}.ch-girl .cal-sophie{height:100%;animation-duration:2.2s}
@keyframes chIn{from{opacity:0}}
@keyframes chFall{from{transform:translate3d(0,0,0) rotate(0)}to{transform:translate3d(var(--m),118vh,0) rotate(var(--r))}}
@keyframes chSway{from{transform:translateX(-9px) rotate(-14deg)}to{transform:translateX(9px) rotate(14deg)}}
@keyframes chFly{from{transform:translate3d(-105%,16px,0)}to{transform:translate3d(105vw,-22px,0)}}
@keyframes chWave{from{transform:skewY(-1.4deg)}to{transform:skewY(1.4deg)}}
@keyframes chPop{from{transform:translateY(75%)}}
.still .ch-p,.still .ch-fly{display:none!important}
`;
const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

// 太陽高度角（度）。用來判斷白天、清晨、傍晚、晚上，不必等天氣資料
function sun(lat, lon, ms){
  const R = Math.PI/180, d = ms/86400e3 - 10957.5, g = (357.529 + .98560028*d)*R, q = 280.459 + .98564736*d;
  const L = (q + 1.915*Math.sin(g) + .02*Math.sin(2*g))*R, e = 23.439*R, ra = Math.atan2(Math.cos(e)*Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e)*Math.sin(L));
  const ha = ((280.46062 + 360.98564737*d + lon)*R - ra), h = Math.atan2(Math.sin(ha), Math.cos(ha));
  return {alt: Math.asin(Math.sin(lat*R)*Math.sin(dec) + Math.cos(lat*R)*Math.cos(dec)*Math.cos(h))/R, am: h < 0};
}
const phaseOf = (lat, lon, ms) => { const s = sun(lat, lon, ms); return s.alt > 6 ? 'day' : s.alt < -6 ? 'night' : s.am ? 'dawn' : 'dusk'; };

/* ---------- 落地慶祝：星空裡落下金色的星星、愛心、彩帶，飛機拉著布條飛過去 ---------- */
const HEART = c => `<svg viewBox="0 0 24 24"><path d="M12 20.6C5.2 15.8 2.6 12.2 2.6 8.7A4.9 4.9 0 0 1 12 6.8a4.9 4.9 0 0 1 9.4 1.9c0 3.5-2.6 7.1-9.4 11.9Z" fill="${c}"/></svg>`;
const RIB = c => `<svg viewBox="0 0 16 44"><path d="M8 2 Q15 9 8 15 T8 28 T8 42" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/></svg>`;
const STAR = c => `<svg viewBox="0 0 24 24"><path d="M12 1Q13.3 10.7 23 12 13.3 13.3 12 23 10.7 13.3 1 12 10.7 10.7 12 1Z" fill="${c}"/></svg>`;
const PIECES = [STAR('#F9C78B'), HEART('#D98F7C'), RIB('#E0AE7D'), STAR('#FFE7CF'), HEART('#F0B8A4'), STAR('#C98F62'), RIB('#8FB6C2'), HEART('#C4705C'), STAR('#F9C78B'), RIB('#F9C78B')];
let box = null, tm = 0;
function bye(){ if (!box) return; const b = box; box = null; clearTimeout(tm); b.classList.add('bye'); setTimeout(() => b.remove(), 520); }
function cheer({title, line}){
  if (box) return; const r = (a, b) => a + Math.random()*(b - a);
  box = document.createElement('div'); box.className = 'cheer'; box.setAttribute('role', 'status');
  const bits = [...Array(46)].map((_, i) => `<span class="ch-p" style="--x:${(i*61.8 % 100).toFixed(1)}%;--s:${/16 44/.test(PIECES[i%10]) ? r(9,13).toFixed(0) : r(12,26).toFixed(0)}px;--t:${r(3.4,5.4).toFixed(2)}s;--d:${(i/46*3.2).toFixed(2)}s;--w:-${r(0,1.5).toFixed(2)}s;--m:${r(-50,50).toFixed(0)}px;--r:${r(-200,200).toFixed(0)}deg">${PIECES[i%10]}</span>`).join('');
  box.innerHTML = `<div class="stars"></div><div class="limb"></div><div aria-hidden="true">${bits}</div><div class="ch-fly" aria-hidden="true"><span class="ch-ban">Welcome home, Sophie!</span><span class="ch-rope"></span><img src="planeR.webp" alt=""></div>
    <div class="ch-box"><div class="ch-say"><b>${title}</b><span>${line}</span></div><div class="ch-girl" aria-hidden="true"><span class="cal-sophie"><img src="sophie-chibi-body.png?v=2" alt=""><img class="cs-hand" src="sophie-chibi-hand.png?v=2" alt=""><img class="cs-spark" src="sophie-chibi-spark.png?v=2" alt=""></span></div></div>`;
  document.body.appendChild(box);
  const b = box; setTimeout(() => { b.dataset.tap = 1; }, 900);
  tm = setTimeout(bye, 7600);
}
document.addEventListener('pointerdown', () => { if (box && box.dataset.tap) bye(); });   // 點一下就收起來（剛出現的一秒內不算，免得誤觸）
return {cheer, phaseOf};
})();
