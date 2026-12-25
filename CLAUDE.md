# mingyaucare

## Crew & Me（`starlux/`，2026-12-24 以前叫「老大航班」）

這是 YOKA 自用的星宇航空航班 PWA，用來看 Sophie 的飛班。名稱只用英文（YOKA 選的）。

- **網址**：GitHub Pages `https://yoka0727.github.io/mingyaucare/starlux/`
- **分支**：
  - main：上線版。
  - `claude/awesome-hawking-g7ttoa`：開發版。
  - `flight-data`：航班資料，由排程自動覆蓋，不要手動改。
- **溝通**：一律用繁體中文回覆。不確定的事要先跟 YOKA 確認，不要猜。
- **上線流程**：
  1. 先在開發分支改好。
  2. 測試過就直接上線，再傳截圖說明改了什麼（YOKA 2026-12-22：「做好直接上線就好」）。會刪資料、要花錢或不確定意思的，還是先問。
  3. 上線時把那次的 commit cherry-pick 到 main。
- **API Key**：不要在聊天裡索取，也不要寫進程式碼。

### 航班資料來源

1. **桃園機場開放資料**（主要）：昨天、今天、明天的實際班次，免費、不用 Key。
   - `scripts/fetch-tpe-flights.mjs` 整理，`.github/workflows/tpe-flights.yml` 執行，結果放在 `flight-data` 分支的 `tpe-flights.json`。
   - 每 10 分鐘更新靠 `flight-tick.yml` 接力（等 10 分鐘 → 觸發更新 → 預約下一次），等待時間設在 GitHub 的 Settings → Environments → `flight-timer`。GitHub 內建排程 2026-12 常晚 9～17 小時，只當備援。接力斷掉時，手動執行一次 `flight-tick.yml` 就會恢復。
   - 只有桃園這一端的時間。外站時間用飛行時間（`scripts/jx-block-times.json`）換算；桃園端時刻和冬季班表相同時就是表定值，不同時標「約」。
   - `jx-block-times.json` 的冬季值來自定期航班第二版（data.gov.tw/dataset/177643，下載網址國外連不上，要請 YOKA 用台灣網路下載）。**2027 年 3 月底換夏季班表後要更新。**
   - `history` 累積約五週，用同一個星期幾的紀錄找出固定規律，推估後天以後的班次，畫面標「推估」。那個星期幾還沒有紀錄時，只列出每天都飛的班。
   - 2、3 開頭的四位數班號（如 JX3031）只出現過一天的，當成臨時改號，推估時換回原班號（`regular()`）。
   - 共掛班號（別家飛、星宇掛名）會排除。
2. **飛機即時座標**（Sophie 卡片的進度條）：`scripts/fetch-positions.mjs` 查 adsb.lol，備援 adsb.fi，放在 `flight-data` 分支的 `positions.json`。
   - 呼號是 SJX 加三位數以上的班號：JX9 → SJX009。
   - 越南、婆羅洲上空和外海沒有接收站，會用最後座標往後推算。
   - 這兩個服務都沒開放網頁直接讀取，所以由排程代抓。需註明出處；adsb.fi 限個人非商業使用。

### 畫面規則

- 粗框（`--line`）只給 Sophie 的登機票和信封，其他用細線（`--soft`、`--btn`、`--dash`）。
- 手寫字只用在「Sophie's flight」標題，打字機字只用在登機票，時間和班號一律用 `--num`（程式裡用 `tmHtml()`）。
- 字最小 12px；淺色底上的文字用 `--muted`、`--copper-t`、`--gold-t`，對比要 4.5 以上。按鈕可按高度至少 44px。
- 航班狀態：桃園機場只知道「已起飛」，過了預計抵達時間寫「應已抵達」，回程落地才寫「已回台」。

- 有飛班的日子主圖縮成橫幅（`body.duty`），點橫幅看大圖；倒數放在信封最上面。
- 會變的天空與落地慶祝在 `starlux/fx.js`（只管畫面），她在哪裡、幾點、天氣由 `index.html` 的 `herNow()`、`renderSky()` 決定。天色靠 `sky-mask.png` 疊在 `crew2.jpg` 上，**換主圖時遮罩和 `fx.js` 裡 Sophie 的輪廓（`HER`）要一起重做**。
- 動畫由「設定 → 動畫效果」決定（`settings.anim`，預設開），**不看手機的「減少動態效果」**（YOKA 2026-12-24 要求）。關掉時 `<html>` 有 `still`，新動畫的停用規則寫在 `.still` 底下。
- 合照 `couple.jpg` 是 YOKA 用 GPT 畫的（2026-12-24），**不要自己用程式畫人像**。留言板兩個頭像 `ava-y.jpg`、`ava-s.jpg` 是從同一張圖各自去背做的，臉要在正中間（眼睛約在 52% 高、嘴巴約 69%）。換圖時三張一起重做，並更新 `index.html` 和 `sw.js` 的版號。
- App 圖示是 `crew-me-180.png`、`crew-me-512.png`（`crew2.jpg` 的完整縮圖，不裁切）。換圖示要用新檔名，並更新 `index.html`、`manifest.json` 的版號；iPhone 要刪掉重新加入主畫面才會變，**刪掉圖示會清掉手機裡的資料**，要先備份或連動。
- 落地慶祝只在機場公布已抵達（或座標已在桃園地面）時放，不用時間猜；每班自動放一次，記在 `jx.cheer`。

### 兩支手機連動（`starlux/sync.js`）

- YOKA 和 Sophie 共同編輯同一份月曆（Sophie 同意，2026-12-24）。只同步飛班、休假、待命和留言，其他設定不傳。
- 用 YOKA 的 Firebase 免費方案（Firestore）。內容在手機上加密（AES-GCM）才上傳，鑰匙只在配對碼裡。**專案 ID 和配對碼都不寫進程式碼，配對碼不要在聊天裡索取。**
- 安全規則在 `starlux/firestore.rules`，要貼到 Firebase 控制台發布才有效；改了檔案要請 YOKA 重貼。
- 每天各記一個最後修改時間，同一天後改的算數。`bk`（回台日）是自動算的，不算改動。
- 手機標記或留言整個不見時，改從雲端拿回，不會當成全部刪除。
- 加密用的 `laoda-flights`、`jx.` 開頭的存檔名稱都不要跟著改名，改了兩支手機會連不上、資料會不見。
- 平常每 30 秒只問雲端版本（`head`），有變才下載；開著留言板時每 8 秒問一次。
- 留言板（`msgDlg`，程式在 `msgCard`／`msgDraw`／`openMsg`）：留言存在 `jx.msg`，和月曆放在同一份加密內容裡，所以不用改安全規則。每則有自己的編號和時間，刪除會留記號（`d`）；最多約 300 則，超過拿掉最舊的（`trim`）。每支手機第一次用時選自己是 YOKA 還是 Sophie。**App 關著時不會跳通知。**

### 程式重點

- `starlux/sw.js` 讓 App 沒網路也能開。網頁和 `.js` 先抓最新的，連不上才用上次存的，所以平常改版不用動它。
- Sophie 的標記存在手機（`localStorage` 的 `jx.settings`）；只有開啟「兩支手機連動」才會加密後上傳。備份檔還原時要檢查格式。
- 回程可以自己選，存在 `her[日期].ret`；沒選就自動判斷：過夜班選落地滿 10 小時後最早的一班。公開資料沒有組員班表，一天有兩班以上回台北的航點（成田、曼谷等）不一定選對，哪一天回來也只是推測。
- 手動編輯班表：月曆「編輯班表」→ 點日期（`edDlg`，程式在 `edLoad`／`edInfo`／`edRet`／`edSave`）。班號查得到就自動帶航點和時間；查不到可以自己填，時間存在 `her[日期].t`，**機場公布後以機場資料為準**。
- 整月填：月曆「整月填」（`moDlg`，程式在 `moTrip`／`moShow`／`moCommit`）。還沒儲存的放在 `mo.d`，沒改的日子完全不動；一次存檔只同步一次。查不到的班號留著不存，用「自己填」開單日視窗。
- `makeRow()` 是一班去程配回程，`findOut()` 只找某天的某一班；月曆用這兩個，不要每天都跑整張 `buildBoard()`。

FlightAware AeroAPI（2026-12-22）和 AirLabs（2026-12-25，YOKA 說用不到了）都已放棄，機場資料免費又完整，現在整個 App 不需要任何 Key。

## 插圖

- 畫風一律照 `starlux/art/STYLE.md`。
- 城市主題清單在 `starlux/art/CITIES.md`。
- 新圖主題不能和已用元素重複；畫完要更新清單的狀態欄。
