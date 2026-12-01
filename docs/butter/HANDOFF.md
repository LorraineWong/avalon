# 交接单

> 给下一个接手的 AI 看。每次收工前都要更新整页，不要只往后面追加。
> 不能公开的注意事项写在私有仓库 `avalon-ops/docs/butter/STATUS.md`，这里只写一句"见私有 STATUS"。

- **更新时间**：2026-12-01
- **上一次用的 AI 工具**：Claude Code

## 上次停在哪
1. Butter 管家**第一阶段**：管家文件已写好（分支 `butter/phase1-docs`，公开、私有仓库各一个），等负责人确认白话写得是否清楚。
2. 按体检结果做了几项优化，每项一个分支，都**等负责人批准再上线**：
   - `perf/defer-practice-portraits`（v85）：首页练习按钮改用小图，大图等玩家要练习时才下载
   - `feature/player-feedback`（v86，基于 v85 分支）：每页底部加"意见反馈"链接；更新 GitHub 问题表单
   - 私有仓库的运营修复和文档整理见私有 STATUS

## 做到一半的事
- **线上安全测试**（`tests/security-smoke-test.mjs`）：生产环境开了 App Check 后拿不到 token。
  尝试过用 Chrome 调试协议自动获取，被 Google 判为机器人（403），代码存在 `git stash` 里
  （分支 `test/live-smoke-app-check`）。等负责人选方案，见私有 STATUS。

## 下一步
1. 负责人确认第一阶段 → 合并。
2. 负责人批准 v85、v86 → 按 `docs/development/RELEASE.md` 依次合并（先 v85 再 v86）。
3. 第二阶段：做"体检""交接"等口令（Claude Code 的 Skill，就是一套预先写好的工作步骤）。

## 注意事项
- Avalon 仓库是公开的。运营、安全、推广相关的内容只写进私有仓库。
- v85 和 v86 两个分支是叠在一起的：v86 包含 v85 的改动，必须先合并 v85。
- 仓库里有 10 张未提交的海报截图（`docs/screenshots/avalon-poster-*.png`），用途不明，**不要删也不要提交**，先问负责人。
- 其他未完成的运营事项见私有 STATUS。
