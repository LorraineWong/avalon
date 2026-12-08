<p align="center"><img src="https://playavalonnow.com/assets/brand-mark-dark.png" width="64" height="64" alt="Play Avalon Now"></p>
<h1 align="center">Play Avalon Now</h1>
<p align="center"><sub>出品： <a href="https://github.com/zerovora-studio">Zerovora Studio</a></sub></p>
<p align="center"><a href="../../README.md">English</a> · <a href="zh-CN.md">简体中文</a> · <a href="zh-TW.md"><strong>繁體中文</strong></a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt.md">Português</a> · <a href="vi.md">Tiếng Việt</a> · <a href="ja.md">日本語</a> · <a href="ko.md">한국어</a></p>
<p align="center">供 <strong>5–10 位玩家</strong>遊玩的《The Resistance: Avalon》非官方瀏覽器改編。建立私人房間、邀請朋友，一起進行隱藏身分與社交推理遊戲。免費、無廣告，無需註冊玩家帳號或下載。</p>
<p align="center"><a href="https://playavalonnow.com/"><img alt="Play online" src="https://img.shields.io/badge/play-playavalonnow.com-2563eb"></a> <img alt="Players: 5–10" src="https://img.shields.io/badge/players-5%E2%80%9310-0f766e"> <a href="../../LICENSE"><img alt="License: AGPL-3.0" src="https://img.shields.io/badge/license-AGPL--3.0-1e3a8a"></a></p>
<p align="center"><a href="https://playavalonnow.com/?lang=zh-TW">開始遊戲</a> · <a href="https://playavalonnow.com/how-to-play/zh-tw/">玩法指南</a> · <a href="../README.md">專案文件</a> · <a href="https://playavalonnow.com/about/zh-tw/">關於專案</a></p>
<p align="center"><sub>獨立維護的非官方粉絲專案，未獲原作設計者或出版商授權或認可。請支持正版桌遊。</sub></p>

<p align="center"><a href="https://playavalonnow.com/?lang=zh-TW"><img src="../screenshots/avalon-poster-five-players-editorial.png" width="960" alt="Play Avalon Now 宣傳海報：五人圍桌，隱藏身分並選擇組隊投票牌。"></a></p>

## 核心功能

- 完整流程：組隊、投票、秘密任務、刺殺與再來一局。
- 17 種角色、推薦預設，以及湖中仙女、王者之劍等選用模組。
- 適用手機與電腦，支援淺色／深色主題。
- 身分與行動加密、本機推理筆記、斷線重連及主動移交房主。
- 兩分鐘練習局、可選的 Google 登入（保存對局紀錄和個人資料），以及換裝置後回到自己的座位。

## 和朋友一起玩

1. 輸入暱稱並建立房間。
2. 分享邀請連結、房間代碼或 QR Code。
3. 選擇角色預設，5–10 人加入後開始遊戲。

線下圍桌討論，遠端搭配自己的語音通話。每位玩家需要獨立的瀏覽器畫面。

## 本機開發

需要 **Node.js 24** 與 **Python 3**。使用原生 HTML、CSS 和 JavaScript，無需框架或安裝執行階段相依套件。房主瀏覽器執行遊戲邏輯，Firebase 同步狀態。

```sh
git clone https://github.com/zerovora-studio/avalon.git
cd avalon
node scripts/prepare-site.mjs
python3 -m http.server 4173 --directory dist
```

使用[離線介面預覽](http://localhost:4173/dev/ui-preview.html?state=home&lang=zh-TW)搭配模擬玩家開發。一般首頁會連線至已設定的正式 Firebase 後端。

執行 `node tests/run-all.mjs` 進行離線檢查。設定與實作詳見[開發指南](../development/DEVELOPMENT.md)及[架構說明](../development/ARCHITECTURE.md)。

`site/` 存放網站，`scripts/` 負責打包，`tests/` 與 `dev/` 提供離線檢查及預覽，`firebase/` 存放資料庫規則。

## 多語言與貢獻

介面、玩法指南與 README 均提供頂部連結中的九種語言。詳細開發文件目前以英文與簡體中文為主。

歡迎提交可重現的問題、範圍明確的 PR 與翻譯改進。問題回報請附重現步驟；文案建議請註明語言並提供替換文字。

[貢獻指南](../../CONTRIBUTING.md) · [在地化說明](../development/LOCALIZATION.md) · [規則支援範圍](../game/BIG_BOX_RULES.md) · [文件索引](../README.md)

## 專案與授權

程式碼與文件採用 [AGPL-3.0](../../LICENSE)；圖片[不在該授權範圍內](../../site/assets/LICENSE.md)，詳見 [NOTICE](../../NOTICE)。原作權利與第三方授權分別處理。

原作桌遊《The Resistance: Avalon》由 Don Eskridge 設計，Indie Boards & Cards 出版。 [正版桌遊官網](https://indieboardsandcards.com/our-games/the-resistance-avalon/)。

身分加密仍以房主瀏覽器可信為前提。威脅模型與私密漏洞回報方式見[安全政策](../../.github/SECURITY.md)。

由 Zerovora Studio 建立和維護，讓朋友間的遊戲聚會更易組織。開發主要使用 Claude Code 與 OpenAI Codex，本站圖片由 GPT 產生，未使用官方卡牌圖片；使用 AI 工具不代表相關公司認可或背書。

[聯絡](mailto:hello@playavalonnow.com) · [關於與支持](https://playavalonnow.com/about/zh-tw/)

© 2026 [Zerovora Studio](https://github.com/zerovora-studio)
