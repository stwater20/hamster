# 關燈以後：碳吉的七個夜晚 🐹🌙

結合像素角色與 3D 場景的免費倉鼠網頁遊戲，主角是布丁鼠碳吉。人一睡著，倉鼠就上班：塞頰囊、跑滾輪、爬書桌、騎掃地機器人，用七個晚上把掉下來的夜光星星還給天花板。也可以換你當那個人，接一隻倉鼠回家，陪牠過完一生。

**▶ 立即遊玩：<https://hamster.sectools.tw/>**　｜　🥜 [倉鼠照顧指南](https://hamster.sectools.tw/care/)　｜　📖 [攻略](https://hamster.sectools.tw/guide/)

🌏 [English](https://hamster.sectools.tw/en/) ・ [日本語](https://hamster.sectools.tw/ja/)

![關燈以後](og.jpg)

## 有什麼

- 七個晚上的主線與結局，看完可以自由探索
- 從水瓶左邊的小徑走到森林營地，靠近營火按 E 烤火、補滿體力
- 飼養模式：從接牠回家開始，上班、買飼料、看醫生、佈置房間，到最後的回憶錄
- 20 種房間升級，買了就會出現在房間裡
- 自動模式（碳吉自己玩）與電影模式（寬銀幕、運鏡、字幕）
- 冒險和飼養共用「成就手帳」，七夜、探索、收藏、陪伴共 20 枚像素徽章，含兩枚營地祕密成就。舊存檔能確認的成就會自動補發，重玩保留已解鎖徽章。
- 點頭像換裝，聖誕帽、墨鏡、小提燈直接可用。帶回首顆星、烤火、接倉鼠回家可以獲得星星眼鏡、嫩芽和小雛菊。
- 月光郵路共六封信。一周目的三封森林來信解鎖藍羽髮夾。二周目第一、三、五夜出現回信，集齊可拿流星棒。
- 一周目結局解鎖夜空毛色和二周目。二周目第一顆星解鎖月牙眼鏡，再次通關可拿星光皇冠。共 10 件裝扮。
- 可從結局或月光郵路開始二周目，保留寶貝、筆記、信件、裝扮、成就、存糧、飼養和房間進度。
- 12 件寶貝、18 條附出處的真實倉鼠筆記、8 種毛色、9 種拍照姿勢
- 鍵盤滑鼠、觸控、手把都能玩；繁體中文、English、日本語
- 免下載、免註冊、沒有廣告，進度只存在自己的瀏覽器
- 倉鼠照顧指南整理自 PDSA、RSPCA、Wood Green、默克獸醫手冊與研究論文，附籠子健檢

## 操作

| | 電腦 | 手機 | 手把 |
|---|---|---|---|
| 走路 | W A S D | 左邊拖曳 | 左搖桿 |
| 走到那裡 | 點地面 | 點地面 | |
| 快跑 | Shift | 推到底 | RT |
| 跳 | Space | 箭頭鈕 | A |
| 轉鏡頭 | 滑鼠拖曳 | 右邊拖曳 | 右搖桿 |
| 做提示的事 | E | 橘色大鈕 | X |
| 推空頰囊 | Q | 畫面按鈕 | B |
| 挖紙棉 | F | 畫面按鈕 | LB |
| 自動模式 | T | 右上角 | |
| 換裝 | G | 左上角頭像 | |
| 月光郵路 | L | 右上角選單 | |
| 成就手帳 | H | 右上角選單 | |
| 電影模式 | M | 右上角選單 | |

## 技術

原生 ES modules，沒有打包工具。畫面使用 [Three.js](https://threejs.org/) r187（放在 `vendor/`）。角色像素、木屋、草木和紙棉由程式繪製，光影與音效即時運算。選單與遊戲使用本機載入的 [俐方體 11](https://github.com/ACh-K/Cubic-11)，授權見 [SIL OFL 1.1](vendor/Cubic11.OFL.txt)。

| 檔案 | 內容 |
|---|---|
| `js/hamster.js` | 72 × 72 像素的八方向倉鼠、毛色、動作與頭像 |
| `js/camp.js` `js/timber.js` `js/woodland.js` | 林間營地、木屋、營火、風和植被 |
| `js/world.js` `js/bed.js` | 房間、籠子、可以挖的紙棉 |
| `js/game.js` | 七夜流程、移動、鏡頭、吵醒人的判定 |
| `js/life.js` `js/lifeui.js` | 飼養模式的規則與畫面 |
| `js/achievements.js` `js/stamps.js` | 解鎖判定、舊存檔補發與像素徽章 |
| `js/journey.js` `js/trail.js` `js/trailui.js` | 周目、信件與帶路 |
| `js/outfit.js` | 裝扮、拍照姿勢和解鎖條件 |
| `js/decor.js` | 房間升級 |
| `js/auto.js` `js/nav.js` | 自動模式：下一步要做什麼、怎麼走過去 |
| `js/film.js` | 電影模式的運鏡 |
| `js/post.js` | 景深、光暈、環境遮蔽、調色 |
| `js/audio.js` | 音效與搖籃曲（Web Audio） |
| `js/i18n.js` `js/words.js` | 遊戲內文字 |
| `tools/text.py` `tools/pixels.py` | 網頁文字與像素圖示 |

`index.html`、`care/`、`guide/`、`en/`、`ja/`、`404.html`、`sitemap.xml` 都由腳本產生，**不要直接改**。修改文字後執行：

```bash
python3 tools/build.py
```

本機測試：

```bash
node --test tools/*.test.mjs
python3 -m http.server 8000
```

## 授權

本專案採用 [MIT License](LICENSE)。第三方程式庫與字型保留各自授權，見 [Three.js](vendor/three.LICENSE.txt) 和 [俐方體 11](vendor/Cubic11.OFL.txt)。

## 贊助

喜歡的話，可以[請碳吉吃一粒瓜子](https://ko-fi.com/stwater20)，或看看[其他支持方式](https://sectools.tw/support)。
