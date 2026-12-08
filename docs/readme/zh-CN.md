<p align="center"><img src="https://playavalonnow.com/assets/brand-mark-dark.png" width="64" height="64" alt="Play Avalon Now"></p>
<h1 align="center">Play Avalon Now</h1>
<p align="center"><sub>出品： <a href="https://github.com/zerovora-studio">Zerovora Studio</a></sub></p>
<p align="center"><a href="../../README.md">English</a> · <a href="zh-CN.md"><strong>简体中文</strong></a> · <a href="zh-TW.md">繁體中文</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt.md">Português</a> · <a href="vi.md">Tiếng Việt</a> · <a href="ja.md">日本語</a> · <a href="ko.md">한국어</a></p>
<p align="center">面向 <strong>5–10 位玩家</strong>的《The Resistance: Avalon》非官方浏览器改编。创建私人房间，邀请朋友，一起进行隐藏身份与社交推理游戏。免费、无广告，无需注册玩家账号或下载。</p>
<p align="center"><a href="https://playavalonnow.com/"><img alt="Play online" src="https://img.shields.io/badge/play-playavalonnow.com-2563eb"></a> <img alt="Players: 5–10" src="https://img.shields.io/badge/players-5%E2%80%9310-0f766e"> <a href="../../LICENSE"><img alt="License: AGPL-3.0" src="https://img.shields.io/badge/license-AGPL--3.0-1e3a8a"></a></p>
<p align="center"><a href="https://playavalonnow.com/?lang=zh">开始游戏</a> · <a href="https://playavalonnow.com/how-to-play/zh-cn/">玩法指南</a> · <a href="../README.md">项目文档</a> · <a href="https://playavalonnow.com/about/zh-cn/">关于项目</a></p>
<p align="center"><sub>独立维护的非官方粉丝项目，未获原作设计者或出版商授权或认可。请支持正版桌游。</sub></p>

<p align="center"><a href="https://playavalonnow.com/?lang=zh"><img src="../screenshots/avalon-poster-five-players-editorial.png" width="960" alt="Play Avalon Now 宣传海报：五人围桌，隐藏身份并选择组队投票牌。"></a></p>

## 核心功能

- 完整流程：组队、投票、秘密任务、刺杀与再来一局。
- 17 种角色、推荐预设，以及湖中仙女、王者之剑等可选模块。
- 适配手机与电脑，支持浅色／深色主题。
- 身份与行动加密、本地推理笔记、断线重连及主动转移房主。
- 两分钟练习局、可选的 Google 登录（保存对局历史和个人资料），以及换设备后回到自己的座位。

## 和朋友一起玩

1. 输入昵称并创建房间。
2. 分享邀请链接、房间号或二维码。
3. 选择角色预设，5–10 人加入后开始游戏。

线下围桌讨论，远程配合自己的语音通话。每位玩家需要独立的浏览器画面。

## 本地开发

需要 **Node.js 24** 和 **Python 3**。使用原生 HTML、CSS 和 JavaScript，无需框架或运行时依赖安装。房主浏览器运行游戏逻辑，Firebase 负责同步状态。

```sh
git clone https://github.com/zerovora-studio/avalon.git
cd avalon
node scripts/prepare-site.mjs
python3 -m http.server 4173 --directory dist
```

通过[离线界面预览](http://localhost:4173/dev/ui-preview.html?state=home&lang=zh)使用模拟玩家开发。普通首页会连接已配置的线上 Firebase 后端。

运行 `node tests/run-all.mjs` 执行离线检查。配置与实现详见[开发指南](../development/DEVELOPMENT.md)和[架构说明](../development/ARCHITECTURE.md)。

`site/` 存放网站，`scripts/` 负责打包，`tests/` 与 `dev/` 提供离线检查和预览，`firebase/` 存放数据库规则。

## 多语言与贡献

界面、玩法指南与 README 均提供顶部链接中的九种语言。详细开发文档目前以英文和简体中文为主。

欢迎提交可复现的问题、范围明确的 PR 和翻译改进。问题报告请写明复现步骤；文案建议请注明语言并提供替换文本。

[贡献指南](../../CONTRIBUTING.md) · [本地化说明](../development/LOCALIZATION.md) · [规则支持范围](../game/BIG_BOX_RULES.md) · [文档索引](../README.md)

## 项目与许可

代码与文档采用 [AGPL-3.0](../../LICENSE)；图片[不在该许可范围内](../../site/assets/LICENSE.md)，详见 [NOTICE](../../NOTICE)。原作权利与第三方许可分别处理。

原作桌游《The Resistance: Avalon》由 Don Eskridge 设计，Indie Boards & Cards 出版。 [正版桌游官网](https://indieboardsandcards.com/our-games/the-resistance-avalon/)。

身份加密仍以房主浏览器可信为前提。威胁模型和私密漏洞报告方式见[安全政策](../../.github/SECURITY.md)。

由 Zerovora Studio 创建和维护，旨在让朋友间的游戏聚会更易组织。开发主要使用 Claude Code 与 OpenAI Codex，本站图片由 GPT 生成，不使用官方卡牌图片；使用 AI 工具不代表相关公司认可或背书。

[联系](mailto:hello@playavalonnow.com) · [关于与支持](https://playavalonnow.com/about/zh-cn/)

© 2026 [Zerovora Studio](https://github.com/zerovora-studio)
