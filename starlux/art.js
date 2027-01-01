/* 城市與國家插圖（art/ 裡的圖，畫風見 art/STYLE.md、主題清單見 art/CITIES.md）
   banner-XXX.jpg 城市橫幅、country-XXX.jpg 國家圖；orb-XXX.webp 是從它們正中央裁的圓形小圖，用 scripts/make-orbs.py 產生 */
window.LaodaArt = (() => {
'use strict';
const COUNTRY_IMG = { '台灣':'taiwan', '日本':'japan', '韓國':'korea', '港澳':'hkmo', '越南':'vietnam', '菲律賓':'philippines', '泰國':'thailand',
  '新加坡':'singapore', '馬來西亞':'malaysia', '印尼':'indonesia', '美國':'usa', '捷克':'czech' };
// 航點 → 城市插圖（檔名用圖上的城市簡稱）
const CITY_IMG = { NRT:'TYO', HND:'HND', KIX:'OSA', CTS:'SPK', OKA:'OKA', MMY:'MMY', SHI:'MMY', HKG:'HKG', MFM:'MFM', SGN:'SGN', HAN:'HAN', DAD:'DAD',
  BKK:'BKK', SIN:'SIN', KUL:'KUL', MNL:'MNL', LAX:'LAX', ONT:'ONT', SFO:'SFO', SEA:'SEA', PRG:'PRG',
  // 2026-12 新增（Codex 產圖，畫風見 art/STYLE.md）
  CEB:'CEB', CGK:'CGK', CNX:'CNX', CRK:'CRK', CXR:'CXR', NGO:'NGO',
  FUK:'FUK', HKD:'HKD', KMJ:'KMJ', SDJ:'SDJ', UKB:'UKB', DPS:'DPS', PQC:'PQC', PUS:'PUS', PHX:'PHX' };
// 沒有城市插圖的航點，用那個國家的圖
const country = c => COUNTRY_IMG[c] || 'other';
const banner = (code, c) => `<div class="banner"><img ${CITY_IMG[code] ? `src="art/banner-${CITY_IMG[code]}.jpg?v=2"` : `class="sq" src="art/country-${country(c)}.jpg"`} alt="" loading="lazy"></div>`;
const orb = (code, c) => `art/orb-${CITY_IMG[code] || country(c)}.webp`;
return { banner, orb };
})();
