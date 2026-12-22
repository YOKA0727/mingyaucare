# mingyaucare

## 老大航班（`starlux/`）

這是 YOKA 自用的星宇航空航班 PWA，用來看 Sophie 的飛班。

- **網址**：GitHub Pages `https://yoka0727.github.io/mingyaucare/starlux/`
- **分支**：
  - main：上線版。
  - `claude/awesome-hawking-g7ttoa`：開發版，也放著還沒上線的 AeroAPI 資料來源。
- **溝通**：一律用繁體中文回覆。不確定的事要先跟 YOKA 確認，不要猜。
- **上線流程**：
  1. 先在開發分支改好。
  2. 給 YOKA 看預覽，他確認 OK 後才上線。
  3. 上線時只把那次的 commit cherry-pick 到 main，不要把 AeroAPI 的改動帶上 main。
- **API Key**：不要在聊天裡索取，也不要寫進程式碼。

### 航班資料來源

1. **桃園機場開放資料**（主要）：昨天、今天、明天的實際班次，免費、不用 Key。
   - `scripts/fetch-tpe-flights.mjs` 整理，`.github/workflows/tpe-flights.yml` 每 30 分鐘執行，結果放在 `flight-data` 分支的 `tpe-flights.json`。
   - 只有桃園這一端的時間。外站時間用飛行時間（`scripts/jx-block-times.json`）換算；桃園端時刻和冬季班表相同時就是表定值，不同時標「約」。
   - `jx-block-times.json` 的冬季值來自定期航班第二版（data.gov.tw/dataset/177643，下載網址國外連不上，要請 YOKA 用台灣網路下載）。**2027 年 3 月底換夏季班表後要更新。**
   - `history` 累積約五週，用同一個星期幾的紀錄找出固定規律，推估後天以後的班次，畫面標「推估」。
   - 共掛班號（別家飛、星宇掛名）會排除。
2. **AirLabs**（輔助）：後天以後的班表、外站時間。Key 只存在使用者手機。有些航線沒收錄。
3. **FlightAware AeroAPI**：抓取程式還在開發分支，App 沒有使用。

## 插圖

- 畫風一律照 `starlux/art/STYLE.md`。
- 城市主題清單在 `starlux/art/CITIES.md`。
- 新圖主題不能和已用元素重複；畫完要更新清單的狀態欄。
