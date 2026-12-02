# 交接单

> 给下一个接手的 AI 看。每次收工前都要更新整页，不要只往后面追加。
> 不能公开的注意事项写在私有仓库 `avalon-ops/docs/butter/STATUS.md`，这里只写一句"见私有 STATUS"。

- **更新时间**：2026-12-03
- **上一次用的 AI 工具**：Claude Code
- **正式网站版本**：v92（本地分支已是 v93，未上线）

## 上次停在哪
2026-12-03（Claude Code）：只读复盘后台的新对局，没有改数据库或玩家房间，结论见私有 STATUS 与 IDEAS。随后按负责人要求修了一个后台显示错误：因连续五次否决结束的对局，阶段时间线会少算最后一次否决。
- 计算挪到 `site/assets/js/admin-model.js` 的 `rejections`，由 `admin.js` 的 `timelineHTML` 调用；`tests/admin-model-test.mjs` 加了 5 种情况的测试。
- 全站版本号 v92 → v93。只影响后台，玩家页面没变。
- 离线测试 78 项通过；后台真浏览器检查（`tests/browser/admin.cjs`）通过；另用临时替换的演示数据确认五次否决显示 5 次、5 个红点。
- **还没开 PR、没上线**，提交在本地分支 `claude/match-review-dec03`。

v92 已上线（PR #84，负责人同意后合并）：改了九种语言首页在搜索结果里显示的标题和描述（title、description，以及分享卡片用的 og/twitter 同款文字）。负责人选定了方案，理由和对比见私有 STATUS / DECISIONS。
- 负责人要求标题第一个词放 Avalon，越南语标题也改成 Avalon 开头。
- 英文标题：`Avalon Online Free – Play The Resistance: Avalon with Friends`（英文不再带 "| PlayAvalonNow" 后缀，其他语言仍带）。
- 改动的文件：`site/index.html`、`site/language/locales.js`（各语言 `pageTitle`）、`site/language/seo-copy.json`（各语言 `home.description`）、`site/assets/js/app.js`（英文标签页标题）、`scripts/check-public-site.mjs`（每天的线上检查要对上新描述）、两个测试文件，以及全站版本号 v91 → v92。
- 首页结构化数据（WebSite）加了别名 `Play Avalon Now`。
- 离线测试 78 项全部通过；本地浏览器确认中文、英文标签页标题正确，首页正常显示。

## 做到一半的事
无。

## 下一步
1. 负责人会指定下一项；Claude Code 建议先起草推广帖子（争取外部链接），见私有 IDEAS。
2. 约 2026-12-30 复看搜索数据，见私有 STATUS。

## 注意事项
- Avalon 仓库是公开的。运营、安全、推广相关的内容只写进私有仓库。
- 线上安全测试会在正式数据库里建临时账号和房间，只能在负责人同意的会话里跑，详情见私有 STATUS。
- 仓库里有 10 张未提交的海报截图（`docs/screenshots/avalon-poster-*.png`），用途不明，**不要删也不要提交**，先问负责人。
- 本地 main 上原有 3 个 Codex 的交接记录提交（只改 HANDOFF/LOG），已随 PR #84 一起合并进 main。
