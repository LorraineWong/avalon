# 交接单

> 给下一个接手的 AI 看。每次收工前都要更新整页，不要只往后面追加。
> 不能公开的注意事项写在私有仓库 `avalon-ops/docs/butter/STATUS.md`，这里只写一句"见私有 STATUS"。

- **更新时间**：2026-12-01
- **上一次用的 AI 工具**：Codex
- **正式网站版本**：v91

## 上次停在哪
Codex 按负责人指定顺序完成两种语言素材的合并精简，保留选定主图设计，核对连续页码、尺寸与文字边界，未修改网站。最新成果与素材使用方式见私有 STATUS 和 IDEAS。下述 Claude Code 的 v91 网站更新与交接保留。

v91 上线（PR #82）：整理"关于项目"页面（About 页）。负责人看过截图后同意上线。
- 删掉开头那条"基于《The Resistance: Avalon》的独立维护、非官方粉丝项目……"提示框（九种语言都删了）。非官方声明仍保留：页面底部"制作说明"里一句小字，加上全站页脚。
- "原作桌游由 Don Eskridge 设计……"那句从开头移到"制作说明"里。
- 统一字号：开头介绍 16px，主栏正文 15px，右栏 14px，小字 13px。以前开头介绍 14px、"制作说明"16px，看起来忽大忽小。
- 改动的文件：`site/assets/js/project.js`、`site/language/project-copy.js`、`site/assets/css/public-pages.css`、`tests/project-support-test.mjs`，以及全站版本号 v90 → v91。
- 离线测试全部通过；本地浏览器检查了九种语言、电脑和手机宽度、深色模式，没有溢出。

另外：旧分支 `codex/session-handoff-dec01` 上有 Codex 的 4 个只改文档的交接提交，还没合并进 main，这次没有动它。

## 做到一半的事
无。

## 下一步
1. 负责人会在新对话里指定下一项工作。
2. 开工前按 AGENTS.md 先读 STATUS、HANDOFF、MODULES。

## 注意事项
- Avalon 仓库是公开的。运营、安全、推广相关的内容只写进私有仓库。
- 线上安全测试会在正式数据库里建临时账号和房间（测完自动删除），只能在负责人同意的会话里跑。它需要负责人 Mac 上的调试通行证，详情见私有 STATUS。
- 仓库里有 10 张未提交的海报截图（`docs/screenshots/avalon-poster-*.png`），用途不明，**不要删也不要提交**，先问负责人。
