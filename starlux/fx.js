// 會變的天空（主圖跟著 Sophie 那邊的時間和天氣）＋落地慶祝。只負責畫面，時間與地點由 index.html 算好傳進來。
// 主圖 crew2.jpg 沒有改：天色用 sky-mask.png（只有天空的部分）疊上去。換主圖時要一起重做遮罩。
window.LaodaFx = (() => {
'use strict';
const INK = '#404B4E';
const svg = (w, h, body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${body}</svg>`)}")`;
// 蠟筆斜線
const HATCH = c => svg(34, 22, `<g stroke='${c}' stroke-width='2' stroke-linecap='round' fill='none'><path d='M2 9 L16 2 M10 20 L31 9 M24 3 L33 -1 M-2 22 L5 18'/></g>`);
const HER = "M690 176 Q728 150 775 156 Q836 172 852 236 L860 292 Q878 312 868 336 L897 352 L908 386 L926 408 L926 436 L936 480 L952 536 L938 556 L906 560 L880 542 L866 592 L882 660 L888 866 L834 876 L834 940 L808 1018 L804 1066 L700 1064 L700 1036 L722 1008 L714 940 L714 872 L664 852 L672 756 L690 676 L720 600 L704 552 L662 564 L618 552 L610 520 L638 460 L652 402 L680 372 L664 338 L644 290 L650 228Z";
const NOTHER = svg(1080, 1080, `<path fill-rule='evenodd' d='M0 0H1080V1080H0Z ${HER}'/>`);
const STAR = (x, y, s, c) => `<path transform='translate(${x} ${y}) scale(${s})' d='M0 -11 Q1.6 -1.6 11 0 Q1.6 1.6 0 11 Q-1.6 1.6 -11 0 Q-1.6 -1.6 0 -11Z' fill='${c}'/>`;
const DOT = (x, y, r) => `<circle cx='${x}' cy='${y}' r='${r}' fill='#FFF6D8'/>`;
const Y = '#FFE08A';
const STARS = [
  STAR(44,70,1.5,Y)+STAR(1040,48,1.1,Y)+STAR(792,58,1.3,Y)+STAR(40,520,1.2,Y)+STAR(985,470,1.1,Y)+DOT(690,150,4)+DOT(1050,560,4)+DOT(36,300,4)+DOT(350,30,4),
  STAR(356,120,1,Y)+STAR(1046,216,1.2,Y)+STAR(30,390,1,Y)+STAR(905,470,.9,Y)+STAR(980,660,1.1,Y)+DOT(90,160,4)+DOT(800,110,4)+DOT(1010,130,4)+DOT(46,660,4),
  STAR(36,190,1.1,Y)+STAR(668,24,1,Y)+STAR(900,330,1,Y)+STAR(1044,640,1.2,Y)+STAR(44,840,1,Y)+DOT(980,215,4)+DOT(60,450,4)+DOT(965,580,4)+DOT(720,96,4)+DOT(1046,900,4)
].map(s => `<svg class="sk-stars" viewBox="0 0 1080 1080">${s}</svg>`).join('');
const RAY = [...Array(10)].map((_, i) => `<path d="M0 -58 L0 -${i%2 ? 76 : 82}" transform="rotate(${i*36})"/>`).join('');
const SUN = `<svg viewBox="-90 -90 180 180"><g class="sk-ray" stroke="#F2B233" stroke-width="9" stroke-linecap="round">${RAY}</g><circle r="44" fill="#FBCB4B" stroke="#E79B25" stroke-width="5"/><path d="M-30 -8 L-6 -32 M-34 10 L14 -36 M-28 26 L30 -30 M-10 34 L36 -10 M10 36 L36 12" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".55"/></svg>`;
const MOON = `<svg viewBox="-60 -60 120 120"><path d="M14 -46 A47 47 0 1 0 46 20 A38 38 0 0 1 14 -46Z" fill="#FFE9A6" stroke="#E8C56A" stroke-width="4" stroke-linejoin="round"/><path d="M-34 -6 L-10 -30 M-36 12 L-4 -20 M-28 28 L0 0 M-10 38 L12 16" stroke="#fff" stroke-width="3.2" stroke-linecap="round" opacity=".6"/></svg>`;
const CLOUD = (a, b, c) => `<svg viewBox="0 0 150 80"><path d="M26 70 a21 21 0 0 1 2-42 a30 30 0 0 1 56-11 a26 26 0 0 1 38 20 a17 17 0 0 1 2 33Z" fill="${a}" stroke="${c}" stroke-width="3.5" stroke-linejoin="round"/><g stroke="${b}" stroke-width="4.5" stroke-linecap="round"><path d="M20 58 L46 28M34 68 L78 16M56 68 L98 20M78 68 L116 26M100 68 L130 38"/></g></svg>`;
const BOLT = `<svg viewBox="0 0 60 90"><path d="M34 3 L8 48 H27 L18 87 L53 34 H33 L46 3Z" fill="#FFD34D" stroke="#E79B25" stroke-width="4" stroke-linejoin="round"/></svg>`;
// 雨、雪：一小塊圖案重複鋪滿，整層往下移一格再回到原點，看起來就是一直下
const RAIN = svg(120, 150, `<g stroke='#5FA9D8' stroke-width='3.4' stroke-linecap='round'><path d='M20 12V38 M68 40V68 M104 8V30 M38 88V116 M90 100V128 M9 118V140'/></g><g stroke='#fff' stroke-width='1.6' stroke-linecap='round' opacity='.8'><path d='M24 14V34 M72 42V62 M94 102V122'/></g>`);
const flake = (x, y, r) => `<g transform='translate(${x} ${y})' stroke='#8FC6E6' stroke-width='${r > 6 ? 2.6 : 2}' stroke-linecap='round'><path d='M0 ${-r}V${r}M${-r*.87} ${-r/2}L${r*.87} ${r/2}M${-r*.87} ${r/2}L${r*.87} ${-r/2}'/></g>`;
const SNOW = svg(160, 160, flake(26,24,9)+flake(104,52,7)+flake(60,106,10)+flake(136,128,7)+`<g fill='#fff' stroke='#A9D3EA' stroke-width='1.6'><circle cx='78' cy='14' r='4'/><circle cx='14' cy='76' r='4'/><circle cx='120' cy='92' r='3.4'/><circle cx='24' cy='140' r='3.4'/><circle cx='150' cy='22' r='3.4'/></g>`);

const CSS = `
.sk{position:absolute;inset:0;pointer-events:none}
.sk>*{position:absolute;inset:0}
.sk-tint,.sk-far{-webkit-mask:url(sky-mask.png) 0 0/100% 100% no-repeat;mask:url(sky-mask.png) 0 0/100% 100% no-repeat}
.sk-tint{mix-blend-mode:multiply;background-image:var(--h),linear-gradient(var(--a),var(--b) 55%,var(--c));animation:skIn .9s ease-out}
.sk-tint{--h:${HATCH('rgba(255,255,255,.34)')}}.sk-tint.n{--h:${HATCH('rgba(255,255,255,.13)')}}
.sk-far{overflow:hidden;animation:skIn .9s ease-out}
.sk-near{overflow:hidden;-webkit-mask:${NOTHER} 0 0/100% 100% no-repeat;mask:${NOTHER} 0 0/100% 100% no-repeat}
.sk-far svg{position:absolute;display:block;height:auto}
.sk-far .sk-stars{inset:0;width:100%;height:100%;animation:skTw 3.2s ease-in-out infinite}
.sk-stars:nth-child(2){animation-delay:-1.1s!important}.sk-stars:nth-child(3){animation-delay:-2.2s!important}
.sk-orb{position:absolute;width:12.5%;left:87.4%;top:25.6%}.sk-orb svg{width:100%}
.sk-orb.low{top:36%;left:87%}
.sk-ray{animation:skSpin 26s linear infinite;transform-origin:0 0}
.sk-orb.moon{width:9.6%;left:88.8%;top:26%;animation:skRock 6s ease-in-out infinite}
.sk-cl{position:absolute;left:-26%;animation:skDrift var(--t) linear infinite;animation-delay:var(--d)}.sk-cl svg{width:100%}
.sk-shoot{position:absolute;left:104%;top:2%;width:15%;height:3px;border-radius:3px;background:linear-gradient(90deg,#FFF3C4,rgba(255,243,196,0));transform:rotate(-24deg);opacity:0;animation:skShoot 9s ease-in infinite 2.5s}
.sk-drops{position:absolute;left:-30%;right:-30%;top:-45%;bottom:-20%}
.sk-drops.r{background-image:${RAIN};background-size:80px 100px;opacity:.85;rotate:15deg;animation:skRain .62s linear infinite}   /* 整層斜 15 度，沿著斜的方向落下，循環才接得起來 */
.sk-drops.r2{background-size:56px 70px;opacity:.5;animation:skRain2 .56s linear infinite}
.sk-drops.s{background-image:${SNOW};background-size:110px 110px;animation:skSnow 7s linear infinite}
.sk-drops.s2{background-size:72px 72px;opacity:.75;animation:skSnow2 6.4s linear infinite}
.sk-fog{position:absolute;left:-60%;width:220%;height:19%;background:radial-gradient(ellipse 26% 50% at 28% 50%,rgba(255,255,255,.85),transparent),radial-gradient(ellipse 30% 46% at 62% 55%,rgba(250,251,251,.8),transparent),radial-gradient(ellipse 22% 40% at 45% 40%,rgba(255,255,255,.55),transparent);animation:skFog 15s ease-in-out infinite alternate}
.sk-bolt{position:absolute;width:6.5%;left:90%;top:28%;opacity:0;animation:skBolt 8s linear infinite}.sk-bolt svg{width:100%}
.sk-flash{background:#FFF9DC;opacity:0;animation:skFlash 8s linear infinite}
.sk-lab{position:absolute;left:10px;bottom:9px;z-index:2;background:rgba(255,252,246,.93);color:${INK};border-radius:999px;padding:4px 11px;font-size:13px;line-height:1.35;pointer-events:none;white-space:nowrap}
.sk.off *{animation-play-state:paused!important}
@keyframes skIn{from{opacity:0}}
@keyframes skTw{0%,100%{opacity:1}50%{opacity:.35}}
@keyframes skSpin{to{transform:rotate(360deg)}}
@keyframes skRock{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(6deg)}}
@keyframes skDrift{to{left:106%}}
@keyframes skShoot{0%,1%{opacity:0;transform:translate(0,0) rotate(-24deg)}2%{opacity:1}9%{opacity:0;transform:translate(-330px,150px) rotate(-24deg)}100%{opacity:0;transform:translate(-330px,150px) rotate(-24deg)}}
@keyframes skRain{to{transform:translate3d(0,100px,0)}}@keyframes skRain2{to{transform:translate3d(0,70px,0)}}
@keyframes skSnow{0%{transform:translate3d(0,0,0)}50%{transform:translate3d(12px,55px,0)}100%{transform:translate3d(0,110px,0)}}
@keyframes skSnow2{0%{transform:translate3d(8px,0,0)}50%{transform:translate3d(-6px,36px,0)}100%{transform:translate3d(8px,72px,0)}}
@keyframes skFog{from{transform:translateX(-8%)}to{transform:translateX(16%)}}
@keyframes skBolt{0%,2%{opacity:0}3%,7%{opacity:1}12%,100%{opacity:0}}
@keyframes skFlash{0%,2%{opacity:0}4%{opacity:.34}13%,100%{opacity:0}}
.cheer{position:fixed;inset:0;z-index:60;overflow:hidden;pointer-events:none;background:radial-gradient(circle at 50% 62%,rgba(255,252,246,.95) 0 34%,rgba(255,252,246,.66) 75%);animation:chIn .35s ease-out}
.cheer.bye{opacity:0;transition:opacity .5s}
.ch-p{position:absolute;top:-8%;left:var(--x);width:var(--s);animation:chFall var(--t) cubic-bezier(.3,.1,.6,1) var(--d) both}
.ch-p svg{display:block;width:100%;height:auto;animation:chSway 1.5s ease-in-out infinite alternate;animation-delay:var(--w)}
.ch-fly{position:absolute;top:calc(10% + env(safe-area-inset-top));left:0;display:flex;align-items:center;animation:chFly 5.4s linear .15s both}
.ch-fly>svg{width:104px;height:auto;flex:0 0 auto;margin-left:-2px;overflow:visible}
.ch-ban{background:#FFFCF6;border:2.5px solid ${INK};border-radius:8px;padding:5px 16px 3px;font:29px/1.15 "Gochi Hand","Huninn",cursive;color:#7A5440;white-space:nowrap;animation:chWave 1.1s ease-in-out infinite alternate}
.ch-rope{width:24px;border-top:2.5px solid ${INK}}
.ch-box{position:absolute;left:0;right:0;bottom:0;display:flex;flex-direction:column;align-items:center;animation:chPop .8s cubic-bezier(.2,1.5,.4,1) .35s both}
.ch-say{position:relative;background:#fff;border:3px solid ${INK};border-radius:22px;padding:13px 22px 12px;text-align:center;color:${INK};margin-bottom:16px;max-width:calc(100vw - 40px)}
.ch-say::after{content:'';position:absolute;left:50%;bottom:-12px;width:18px;height:18px;margin-left:-9px;background:#fff;border:solid ${INK};border-width:0 3px 3px 0;transform:rotate(45deg)}
.ch-say b{display:block;font-weight:400;font-size:25px;line-height:1.35}
.ch-say>span{display:block;line-height:1.5;font-size:15px;color:#566063;margin-top:3px}
.ch-girl{position:relative;height:min(42vh,370px);aspect-ratio:206/420;margin-bottom:-3vh;transform-origin:50% 100%;animation:csBob 2.2s ease-in-out infinite}
.ch-girl img{position:absolute;inset:0;width:100%;height:100%}
@keyframes chIn{from{opacity:0}}
@keyframes chFall{from{transform:translate3d(0,0,0) rotate(0)}to{transform:translate3d(var(--m),118vh,0) rotate(var(--r))}}
@keyframes chSway{from{transform:translateX(-9px) rotate(-14deg)}to{transform:translateX(9px) rotate(14deg)}}
@keyframes chFly{from{transform:translate3d(-105%,16px,0)}to{transform:translate3d(105vw,-22px,0)}}
@keyframes chWave{from{transform:skewY(-1.6deg)}to{transform:skewY(1.6deg)}}
@keyframes chPop{from{transform:translateY(75%)}}
.still .sk *,.still .sk-tint,.still .sk-far,.still .cheer,.still .cheer *{animation:none!important}.still .ch-p,.still .ch-fly,.still .sk-shoot,.still .sk-bolt{display:none!important}
`;
const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

/* ---------- 天空 ---------- */
// 太陽高度角（度）。用來判斷白天、清晨、傍晚、晚上，不必等天氣資料
function sun(lat, lon, ms){
  const R = Math.PI/180, d = ms/86400e3 - 10957.5, g = (357.529 + .98560028*d)*R, q = 280.459 + .98564736*d;
  const L = (q + 1.915*Math.sin(g) + .02*Math.sin(2*g))*R, e = 23.439*R, ra = Math.atan2(Math.cos(e)*Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e)*Math.sin(L));
  const ha = ((280.46062 + 360.98564737*d + lon)*R - ra), h = Math.atan2(Math.sin(ha), Math.cos(ha));
  return {alt: Math.asin(Math.sin(lat*R)*Math.sin(dec) + Math.cos(lat*R)*Math.cos(dec)*Math.cos(h))/R, am: h < 0};
}
const phaseOf = (lat, lon, ms) => { const s = sun(lat, lon, ms); return s.alt > 6 ? 'day' : s.alt < -6 ? 'night' : s.am ? 'dawn' : 'dusk'; };
const PHASE_ZH = {day:'白天', night:'晚上', dawn:'清晨', dusk:'傍晚'};
// WMO 天氣代碼 → 畫面種類
const wxKind = c => c == null ? '' : c >= 95 ? 'storm' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow' : c >= 51 && c <= 82 ? 'rain' : c === 45 || c === 48 ? 'fog' : c >= 2 ? 'cloud' : 'clear';
const TINT = {
  day:['#CFE9F7','#E6F4FA','#FFFDF6'], dawn:['#C9D9F0','#F8D3CF','#FFE7C2'], dusk:['#B7A6D4','#F2A898','#FFD59A'], night:['#26335F','#3B4A80','#5D6096'],
  day_g:['#B9C7D2','#CDD8DF','#E4E9EA'], dawn_g:['#A9B4C6','#C9BFC6','#DCD3C9'], dusk_g:['#8F8BA8','#B69A9F','#CDB39B'], night_g:['#1F2842','#313C5A','#4A506E'],
};
function sky(el, o){   // o：{phase, wx, air}
  const key = [o.phase, o.wx, o.air].join('|'); if (el.dataset.key === key) return; el.dataset.key = key;
  const grey = !o.air && /cloud|rain|snow|storm|fog/.test(o.wx), wet = o.wx === 'rain' || o.wx === 'storm', night = o.phase === 'night';
  const t = TINT[o.phase + (grey ? '_g' : '')];
  const cl = (w, top, t, d, dark) => `<div class="sk-cl" style="width:${w}%;top:${top}%;--t:${t}s;--d:${d}s">${dark ? CLOUD('#A9B6C1','#8393A1','#7C8A96') : CLOUD('#FFFFFF','#CDE6F3','#8DBAD2')}</div>`;
  let far = '';
  if (night && (!grey || o.air)) far += STARS + '<div class="sk-shoot"></div>';
  if (!grey && (night || o.air || o.wx === 'clear')) far += night ? `<div class="sk-orb moon">${MOON}</div>` : `<div class="sk-orb${o.phase === 'day' ? '' : ' low'}">${SUN}</div>`;
  if (o.air) far += cl(20, 1, 9, -2) + cl(15, 40, 7, -5) + cl(24, 60, 11, -8);
  else if (grey && o.wx !== 'fog') far += cl(24, 0, 44, -20, wet || o.wx === 'storm') + cl(18, 9, 58, -6, wet) + cl(20, 34, 50, -41, wet) + cl(22, 52, 62, -55, wet);
  if (o.wx === 'storm' && !o.air) far += `<div class="sk-bolt">${BOLT}</div>`;
  let near = '';
  if (!o.air){
    if (wet) near = '<div class="sk-drops r r2"></div><div class="sk-drops r"></div>';
    if (o.wx === 'snow') near = '<div class="sk-drops s s2"></div><div class="sk-drops s"></div>';
    if (o.wx === 'fog') near = [8,27,46,66].map((y, i) => `<div class="sk-fog" style="top:${y}%;animation-delay:-${i*4}s"></div>`).join('');
    if (o.wx === 'storm') near += '<div class="sk-flash" style="position:absolute;inset:0"></div>';
  }
  el.innerHTML = `<div class="sk-tint${night ? ' n' : ''}" style="--a:${t[0]};--b:${t[1]};--c:${t[2]}"></div><div class="sk-far">${far}</div><div class="sk-near">${near}</div>`;
}

/* ---------- 落地慶祝 ---------- */
const HEART = (a, b) => `<svg viewBox="0 0 40 38"><path d="M20 35 C4 24 1 15 4 9 C8 1 17 3 20 11 C24 2 34 2 37 10 C39 17 33 26 20 35Z" fill="${a}" stroke="${b}" stroke-width="2.4" stroke-linejoin="round"/><path d="M10 17 L18 8M13 23 L27 8M19 27 L32 12" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".6"/></svg>`;
const RIB = c => `<svg viewBox="0 0 16 44"><path d="M8 2 Q15 9 8 15 T8 28 T8 42" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/></svg>`;
const BIT = c => `<svg viewBox="0 0 24 24"><path d="M12 1 Q13.5 10.5 23 12 Q13.5 13.5 12 23 Q10.5 13.5 1 12 Q10.5 10.5 12 1Z" fill="${c}"/></svg>`;
const PIECES = [HEART('#F06A7F','#D94C63'), HEART('#F7A9A0','#E07F72'), RIB('#7CC3E8'), HEART('#E8697A','#C94A5E'), RIB('#F2B233'), BIT('#F7C61E'), HEART('#FBC4BD','#E8908A'), RIB('#A9BE72'), BIT('#C79A2B'), RIB('#F2A497')];
let box = null, tm = 0;
function bye(){ if (!box) return; const b = box; box = null; clearTimeout(tm); b.classList.add('bye'); setTimeout(() => b.remove(), 520); }
function cheer({title, line, plane}){
  if (box) return; const r = (a, b) => a + Math.random()*(b - a);
  box = document.createElement('div'); box.className = 'cheer'; box.setAttribute('role', 'status');
  const bits = [...Array(46)].map((_, i) => `<span class="ch-p" style="--x:${(i*61.8 % 100).toFixed(1)}%;--s:${/16 44/.test(PIECES[i%10]) ? r(10,14).toFixed(0) : r(18,36).toFixed(0)}px;--t:${r(3.4,5.4).toFixed(2)}s;--d:${(i/46*3.2).toFixed(2)}s;--w:-${r(0,1.5).toFixed(2)}s;--m:${r(-50,50).toFixed(0)}px;--r:${r(-200,200).toFixed(0)}deg">${PIECES[i%10]}</span>`).join('');
  box.innerHTML = `<div aria-hidden="true">${bits}</div><div class="ch-fly" aria-hidden="true"><span class="ch-ban">Welcome home, Sophie!</span><span class="ch-rope"></span>${plane}</div>
    <div class="ch-box"><div class="ch-say"><b>${title}</b><span>${line}</span></div><div class="ch-girl" aria-hidden="true"><img src="sophie-chibi-body.png?v=2" alt=""><img class="cs-hand" src="sophie-chibi-hand.png?v=2" alt=""><img class="cs-spark" src="sophie-chibi-spark.png?v=2" alt=""></div></div>`;
  document.body.appendChild(box);
  const b = box; setTimeout(() => { b.dataset.tap = 1; }, 900);
  tm = setTimeout(bye, 7600);
}
document.addEventListener('pointerdown', () => { if (box && box.dataset.tap) bye(); });   // 點一下就收起來（剛出現的一秒內不算，免得誤觸）
return {sky, cheer, phaseOf, PHASE_ZH, wxKind, sun};
})();
