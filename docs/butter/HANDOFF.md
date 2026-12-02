# 交接单

> 给下一个接手的 AI 看。每次收工前都要更新整页，不要只往后面追加。
> 不能公开的注意事项写在私有仓库 `avalon-ops/docs/butter/STATUS.md`，这里只写一句"见私有 STATUS"。

- **更新时间**：2026-12-02
- **上一次用的 AI 工具**：Claude Code
- **正式网站版本**：v91（v92 在分支 `claude/home-search-titles`，PR 等负责人同意后合并）

## 上次停在哪
v92：改了九种语言首页在搜索结果里显示的标题和描述（title、description，以及分享卡片用的 og/twitter 同款文字）。负责人选定了方案，理由和对比见私有 STATUS / DECISIONS。
- 英文标题：`Avalon Online Free – Play The Resistance: Avalon with Friends`（英文不再带 "| PlayAvalonNow" 后缀，其他语言仍带）。
- 改动的文件：`site/index.html`、`site/language/locales.js`（各语言 `pageTitle`）、`site/language/seo-copy.json`（各语言 `home.description`）、`site/assets/js/app.js`（英文标签页标题）、`scripts/check-public-site.mjs`（每天的线上检查要对上新描述）、两个测试文件，以及全站版本号 v91 → v92。
- 首页结构化数据（WebSite）加了别名 `Play Avalon Now`。
- 离线测试 78 项全部通过；本地浏览器确认中文、英文标签页标题正确，首页正常显示。

## 做到一半的事
- PR 还没合并。合并后每天的线上检查才会和新描述对上；合并前它会继续按旧描述检查（不受影响）。

## 下一步
1. 负责人同意后合并 PR，按 RELEASE.md 确认上线。
2. 约 2026-12-30 复看搜索数据，见私有 STATUS。

## 注意事项
- Avalon 仓库是公开的。运营、安全、推广相关的内容只写进私有仓库。
- 线上安全测试会在正式数据库里建临时账号和房间，只能在负责人同意的会话里跑，详情见私有 STATUS。
- 仓库里有 10 张未提交的海报截图（`docs/screenshots/avalon-poster-*.png`），用途不明，**不要删也不要提交**，先问负责人。
- 旧分支 `codex/session-handoff-dec01` 上有 Codex 只改文档的交接提交，还没合并，没有动它。
