# 關燈以後：碳吉的七個夜晚 🐹🌙

免費的 3D 倉鼠網頁遊戲，主角是布丁鼠碳吉。人一睡著，倉鼠就上班：塞頰囊、跑滾輪、爬書桌、騎掃地機器人，用七個晚上把掉下來的夜光星星還給天花板。也可以換你當那個人，接一隻倉鼠回家，陪牠過完一生。

**▶ 立即遊玩：<https://hamster.sectools.tw/>**　｜　🥜 [倉鼠照顧指南](https://hamster.sectools.tw/care/)　｜　📖 [攻略](https://hamster.sectools.tw/guide/)

🌏 [English](https://hamster.sectools.tw/en/) ・ [日本語](https://hamster.sectools.tw/ja/)

![關燈以後](og.jpg)

## 有什麼

- 七個晚上的主線與結局，看完可以自由探索
- 飼養模式：從接牠回家開始，上班、買飼料、看醫生、佈置房間，到最後的回憶錄
- 20 種房間升級，買了就會出現在房間裡
- 自動模式（碳吉自己玩）與電影模式（寬銀幕、運鏡、字幕）
- 12 件寶貝、18 條附出處的真實倉鼠筆記、8 種毛色、拍照模式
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
| 電影模式 | M | 右上角選單 | |

## 技術

原生 ES modules，沒有打包工具。畫面使用 [Three.js](https://threejs.org/) r187（放在 `vendor/`）。模型、毛髮、紙棉、材質和音樂都由程式即時產生，沒有外部素材。字型 Huninn 與 Zen Maru Gothic 由 Google Fonts 載入。

| 檔案 | 內容 |
|---|---|
| `js/hamster.js` | 倉鼠的身體、毛和動作 |
| `js/world.js` `js/bed.js` | 房間、籠子、可以挖的紙棉 |
| `js/game.js` | 七夜流程、移動、鏡頭、吵醒人的判定 |
| `js/life.js` `js/lifeui.js` | 飼養模式的規則與畫面 |
| `js/decor.js` | 房間升級 |
| `js/auto.js` `js/nav.js` | 自動模式：下一步要做什麼、怎麼走過去 |
| `js/film.js` | 電影模式的運鏡 |
| `js/post.js` | 景深、光暈、環境遮蔽、調色 |
| `js/audio.js` | 音效與搖籃曲（Web Audio） |
| `js/i18n.js` `js/words.js` | 遊戲內文字 |
| `tools/text.py` | 網頁文字 |

`index.html`、`care/`、`guide/`、`en/`、`ja/`、`404.html`、`sitemap.xml` 都由腳本產生，**不要直接改**。修改文字後執行：

```bash
python3 tools/build.py
```

本機測試：

```bash
python3 -m http.server 8000
```

## 贊助

遊戲全部免費。喜歡的話，可以[請碳吉吃一粒瓜子](https://ko-fi.com/stwater20)，或看看[其他支持方式](https://sectools.tw/support)。
