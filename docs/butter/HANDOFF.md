# 交接单

> 给下一个接手的 AI 看。每次收工前都要更新整页，不要只往后面追加。
> 不能公开的注意事项写在私有仓库 `avalon-ops/docs/butter/STATUS.md`，这里只写一句"见私有 STATUS"。

- **更新时间**：2026-12-04
- **上一次用的 AI 工具**：Claude Code
- **正式网站版本**：v95（v96 在分支 `feedback-and-paypal` 上，**还没合并、还没上线**）

## 上次停在哪
2026-12-04（Claude Code）：在分支 `feedback-and-paypal` 做了两件负责人要的事，已在本地提交，还没推送、没开 PR、没合并：
- **玩家反馈**（v96）：对局结束后，坐在桌上的玩家看到星星评分卡片，点星星打开反馈表单（类型、留言、选填称呼和邮箱、可取消的设备类型）；"关于"页有"写反馈"按钮。后台新增"反馈消息"面板（数量、未处理、平均分、标已处理、删除，导航上有未读数）。评过分 7 天内不再问，可点"不再提醒"。
- 数据库规则新增 `feedback`、`feedbackGate`、`feedbackDone`。**上线顺序：先发数据库规则，再合并网页**；规则改动不碰房间规则，正在进行的对局不受影响。发布规则要负责人同意。
- 隐私政策九种语言加了"反馈"一节，写了"处理完的反馈通常 12 个月内删除"——这个保存期限要负责人确认。
- **收款**：Ko-fi 全部换成负责人提供的 `https://paypal.me/lorrainewongss`（支持页、隐私政策、条款、九种 README、GitHub 赞助按钮、后台点击统计、AGENTS.md 里的已批准链接）。PayPal 隐私政策链接用的是 `https://www.paypal.com/webapps/mpp/ua/privacy-full`，程序打不开（PayPal 挡机器），要人工点一下确认。
- 检查：离线测试 81 项通过；`tests/emulator/feedback.cjs` 在数据库模拟器里通过，原有房间、运营规则的模拟器测试也通过；开发预览里手机 375/320 宽、中/俄/英、深浅主题看过评分卡、表单和后台面板，没有溢出。真浏览器脚本：`admin.cjs`、`forms.cjs`、`traffic.cjs` 通过；`layout`、`entry-copy`、`tutorial`、`guide-tutorial`、`multiplayer` 失败，但换成线上 main 的代码也一样失败（本机 4173 端口同时有两个预览服务在跑，可能是原因），所以不是这次改坏的，也没能用它们验证这次改动。没在正式网站上提交过反馈。
- 负责人打开 EK76B 房间链接时看到已结束的对局（全部身份、"等待房主"）。原因：房间链接任何人都能看，对局结束后身份本来就公开；不在座位上的人是旁观者，但页面没写明，而且会被记成在线、让后台多算一人。已记进私有 IDEAS，等以后单独做。评分卡片已改成只给座位上的玩家看。

2026-12-03（Claude Code）续二：负责人收到 Search Console（谷歌搜索后台）邮件，说"Page with redirect（网页会跳转）"验证失败。查了后台和线上网站，**网站不用改，没改代码**：
- 列出的 6 个网址是 `http://` 和 `www` 写法的首页，以及旧地址 `/en/`、`/es/`、`/zh-cn/`。它们本来就该永久跳到正式地址，Google 每次都会看到跳转，所以这项验证永远不会"通过"，不是故障。以后不要再对这一项点"验证修复"。
- 站点地图（sitemap，给搜索引擎的网址清单）里 45 个网址线上全部能直接打开；页面里的链接也没有指向会跳转的地址。
- "Redirect error（跳转出错）"那 1 个是 `/how-to-play/`，Google 上次是 11-15 来的；现在它一步就跳到 `/how-to-play/en/`，验证已在进行，等结果就行。

2026-12-03（Claude Code）续：负责人想知道不同牌桌是不是同一批人，但不想记录昵称。后台的牌桌加了"同一批人"（v94）：
- 只用已经存的匿名浏览器 ID 比较，不收集新数据，不改数据库规则和隐私政策，玩家页面不变。
- 牌桌卡片原来显示"N 人打过其他桌"，负责人看不懂，v95 改成直接写桌号："同一批人：EK76B · 4 人"，最多列两桌，再多显示"等另外 N 桌"，窄屏会换行；牌桌详情列出和哪几桌有相同玩家、各几人，并说明换设备、清除网站数据或无痕窗口会算成另一个人。
- 计算在 `site/assets/js/admin-model.js` 的 `sharedPlayers`，测试在 `tests/admin-model-test.mjs`；文字在 `admin-copy.js`，九种语言都有。
- 离线测试 78 项通过；`tests/browser/admin.cjs` 通过；另在中、俄、越、英四种语言、手机和电脑宽度、深浅主题下看过，没有溢出。

2026-12-03（Claude Code）：只读复盘后台的新对局，没有改数据库或玩家房间，结论见私有 STATUS 与 IDEAS。随后按负责人要求修了一个后台显示错误：因连续五次否决结束的对局，阶段时间线会少算最后一次否决。
- 计算挪到 `site/assets/js/admin-model.js` 的 `rejections`，由 `admin.js` 的 `timelineHTML` 调用；`tests/admin-model-test.mjs` 加了 5 种情况的测试。
- 全站版本号 v92 → v93。只影响后台，玩家页面没变。
- 离线测试 78 项通过；后台真浏览器检查（`tests/browser/admin.cjs`）通过；另用临时替换的演示数据确认五次否决显示 5 次、5 个红点。
- v93 已上线（PR #86，负责人同意后合并）：线上缓存版本 `avalon-shell-v93`，合并后的测试、打包、Workers Builds 都成功；公开网站检查 78/78 通过，运营检查（游戏、后台入口、www 跳转、国家接口）全部通过。
- 没核对：真实后台里 EK76B 第 6 局是否显示 6 次否决（新标签页需要负责人本人重新登录 Google）。

v92 已上线（PR #84，负责人同意后合并）：改了九种语言首页在搜索结果里显示的标题和描述（title、description，以及分享卡片用的 og/twitter 同款文字）。负责人选定了方案，理由和对比见私有 STATUS / DECISIONS。
- 负责人要求标题第一个词放 Avalon，越南语标题也改成 Avalon 开头。
- 英文标题：`Avalon Online Free – Play The Resistance: Avalon with Friends`（英文不再带 "| PlayAvalonNow" 后缀，其他语言仍带）。
- 改动的文件：`site/index.html`、`site/language/locales.js`（各语言 `pageTitle`）、`site/language/seo-copy.json`（各语言 `home.description`）、`site/assets/js/app.js`（英文标签页标题）、`scripts/check-public-site.mjs`（每天的线上检查要对上新描述）、两个测试文件，以及全站版本号 v91 → v92。
- 首页结构化数据（WebSite）加了别名 `Play Avalon Now`。
- 离线测试 78 项全部通过；本地浏览器确认中文、英文标签页标题正确，首页正常显示。

## 做到一半的事
v96 分支 `feedback-and-paypal`：等负责人决定推送和开 PR；先发数据库规则再合并（负责人要在后台没人玩的时候合并）。本地 `main` 和线上 `main` 分叉：本地多出 3 个 Codex 的旧交接提交（内容已随 PR #84 合并），这次没有动，可以以后对齐。

## 下一步
1. 负责人确认后：推送分支、开 PR；负责人同意后发布数据库规则；后台没人玩时合并，上线后在正式网站提交一条测试反馈并在后台删掉。
2. 之后的候选（见私有 IDEAS）：旁观者提示、后台"规则"显示完整阵容、可选登录。
2. 约 2026-12-30 复看搜索数据，见私有 STATUS。

## 注意事项
- Avalon 仓库是公开的。运营、安全、推广相关的内容只写进私有仓库。
- 线上安全测试会在正式数据库里建临时账号和房间，只能在负责人同意的会话里跑，详情见私有 STATUS。
- 仓库里有 10 张未提交的海报截图（`docs/screenshots/avalon-poster-*.png`），用途不明，**不要删也不要提交**，先问负责人。
- 本地 main 上原有 3 个 Codex 的交接记录提交（只改 HANDOFF/LOG），已随 PR #84 一起合并进 main。
