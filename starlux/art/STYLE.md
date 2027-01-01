# Crew & Me：插畫風格指南

這份文件記錄 App 現有插畫的畫風。之後無論用 Codex、ChatGPT 或其他工具產圖，都照這份來，讓新圖和舊圖看起來是同一套。

城市清單和每個城市要畫什麼，見同資料夾的 `CITIES.md`。

---

## 1. 整體畫風

- **質感**：彩色鉛筆／蠟筆手繪，看得到斜向的筆觸紋理和紙張顆粒，不要用電腦平滑漸層。
- **線條**：深灰或深棕色的手繪輪廓線，略粗、帶一點抖動，像小朋友繪本，不要用向量的硬邊線。
- **上色**：平塗為主，顏色飽和但柔和。陰影只用同色系深一階的筆觸，不用寫實光影。
- **底色**：米白和紙色（約 `#FDFAF5`～`#FFFCF6`），帶淡淡紙紋。四周留一點白邊，不要滿版。
- **氣氛**：可愛、明亮、晴天、白天（極少數城市可以用黃昏）。
- **固定點綴元素**（每張都要有，讓整套統一）：
  - 上方 1–2 朵**藍色蠟筆雲**（亮藍、斜線筆觸）。
  - 2–3 顆**黃色四角星**（閃光）。
  - 底部是**淺藍水面**或**綠色草地／樹叢**當地平線。
  - 可以有小花（粉紅、紅）或熱帶植物點綴。

## 2. 構圖規格

| 用途 | 比例 | 產圖尺寸 | 存檔 | 檔名 |
|---|---|---|---|---|
| 城市橫幅（航班卡上方） | 3:2 橫式 | 1536×1024 | JPG 720×480，品質約 85 | `starlux/art/banner-<代碼>.jpg` |
| 國家／地區圖示 | 1:1 | 1024×1024 | JPG 256×256 | `starlux/art/country-<名稱>.jpg` |

- **城市橫幅**：一個主地標放中間，或略偏左。前景放 1 個小配角（交通工具、食物、植物、小人物），不要塞太多東西。
- **國家圖示**：單一主體置中，四周留白，縮小到 40px 也要認得出來。
- 郵票（Sophie 卡片右上角）會直接裁城市橫幅的中央正方形，所以**主地標要在畫面中央**，裁成正方形後還認得出來。

## 3. 禁止事項

- **不要出現任何文字、字母、數字、招牌字**（包括城市名稱）。
- **不要畫品牌 Logo、商標或角色 IP**：例如固力果跑跑人、熊本熊、迪士尼、航空公司 Logo。
- 不要畫寫實人臉。人物一律是遠景的小 Q 版人物。
- **每個城市的主地標不能和其他城市或國家圖示重複**，詳見 `CITIES.md` 的「已用元素」。

## 4. 色票（App 主色，插圖可以搭配）

| 名稱 | 色碼 | 用途 |
|---|---|---|
| 和紙白 | `#FFFCF6` | 背景 |
| 墨灰 | `#404B4E` | 線條、文字 |
| 星宇銅 | `#90664D` | 重點色 |
| 星宇金 | `#80724E` | 重點色 |
| 珊瑚粉 | `#F2A497` | 點綴 |
| 水色 | `#C3DCE4` | 水面、天空淡色 |
| 若竹綠 | `#C9D5AC` | 草地、植物淡色 |

插圖本身的藍天、綠樹、黃星可以比色票鮮豔一點（照現有的圖）。

## 5. 產圖 Prompt 範本

把 `{主題}` 換成 `CITIES.md` 裡該城市的內容。建議同時附上一張現有的橫幅當風格參考，例如 `banner-OSA.jpg` 或 `banner-SFO.jpg`。

**中文版**

```
請照我附上的參考圖畫風，畫一張新的城市插圖：
彩色鉛筆／蠟筆手繪質感、看得到斜向筆觸和紙紋，深灰色略粗的手繪輪廓線，平塗、可愛繪本風，米白和紙色背景，四周留白邊。
主題：{主題}
畫面固定元素：上方 1–2 朵藍色蠟筆雲、2–3 顆黃色四角星，底部是淺藍水面或綠色草地。
主地標放在畫面正中央（之後會裁成正方形郵票）。
晴朗白天。不要任何文字、字母、數字、招牌、Logo 或卡通角色。
橫式 3:2，1536×1024。
```

**English（給偏好英文的產圖工具）**

```
Children's picture-book illustration in colored pencil / crayon texture, visible diagonal pencil strokes and paper grain,
slightly thick wobbly dark-gray hand-drawn outlines, flat soft-saturated colors, cream washi-paper background (#FDFAF5) with a small white margin.
Subject: {subject}
Always include: 1–2 bright blue crayon clouds at the top, 2–3 small yellow four-pointed sparkle stars, light-blue water or green grass along the bottom.
Main landmark centered (it will be cropped to a square stamp). Sunny daytime.
No text, letters, numbers, signage, logos or cartoon characters. Landscape 3:2, 1536x1024.
```

## 6. Sophie 角色設定

Sophie 在 App 裡出現時要保持同一個樣子：

- **比例**：Q 版約 3 頭身，大頭、大眼睛、粉紅腮紅、開心張嘴笑。
- **頭髮**：深棕色，綁高丸子頭，有瀏海。
- **服裝**：
  - 灰色連身制服裙。
  - 米白色絲巾，帶橄欖綠和金色邊。
  - 胸前有金色翅膀徽章。
  - 掛識別證，戴金色手錶。
  - 黑色低跟鞋，鞋頭有金色星星。
- **線條和質感**：和城市插圖同一套彩色鉛筆風。
- **參考檔**：`starlux/sophie-chibi-*.png`（月曆裡的版本）、`starlux/crew2.jpg`（主視覺）。

## 7. 放進 App 的流程

1. 產好的圖先給 YOKA 看預覽，確認 OK 後再放進 repo。
2. 去掉文字和標籤，裁成規格尺寸，存成上面的檔名。
3. 在 `starlux/art.js` 的 `CITY_IMG` 加上「機場代碼 → 檔名代碼」，再跑一次 `python3 scripts/make-orbs.py`，做出軌道和月曆用的城市星球。
4. 更新 `CITIES.md` 的狀態欄。
5. 預覽 OK 才推到 main 上線。
