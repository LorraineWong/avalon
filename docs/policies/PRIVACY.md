# Privacy Notice

Last updated: 6 December 2026

Avalon Online is a free, unofficial fan project. Playing does not require an email address or an account; signing in with Google is optional.

## Data used to run a game

The site uses Firebase Anonymous Authentication and Realtime Database. It processes:

- a randomly generated anonymous Firebase user ID;
- the nickname a player chooses;
- room membership, connection presence, and public game state;
- encrypted role and action payloads needed for multiplayer play.

The browser stores the player's role-decryption private key, nickname, language preference, last room code, and private deduction notes in `localStorage`. Private notes are not uploaded to Firebase or shared with the host or other players. Anyone with access to the same device and browser may still see them. Players can clear notes for the current game from the notes panel or remove the site's browser data. Do not put sensitive information in notes or use it as a nickname.

A room nobody else has joined expires 6 hours after its host was last there; a lobby someone has joined, or one opened for a rematch, expires after 24 hours; a game in progress uses a 72-hour marker and a completed game a 24-hour marker. When the host reconnects to an expired room, the host client removes the room data. Old data may also be deleted during maintenance; expiry is not a guaranteed archival or deletion service.

The site does not contain advertising trackers and does not sell player data. Firebase and the web-font provider may process necessary network information, such as IP addresses, under their own privacy policies.

## Optional account and profile

Guests can play without signing in. If you choose to sign in with Google, Firebase Authentication processes your Google account identifier, name and email. Your email is never shown to other players, and signing in does not change your game seat or secret-role key.

- **What your account stores.** Profile: nickname, built-in avatar and language; country or region, gender and birthday only if you fill them in. Your location is never detected automatically, and these fields are not used for audience statistics. Game History: up to 50 completed games, with room code, date and duration, the nicknames used at the table, your own role and result, and each Quest's team and votes.
- **What is never stored.** Private notes, secret messages, other players' roles that were hidden from you, and other players' account identities.
- **Who can see it.** Your full profile and Game History: only you, while signed in. Other players see only the nickname you use in a room; your avatar does not reveal your role. The site operator can see a short member list to run the service: nickname, built-in avatar, language, country or region if set, when you joined and last signed in, how many times you signed in, and how many games you saved and won. It does not include your email, gender, birthday or the content of your games.
- **How games are added.** While you are signed in, games you finish are added to your Game History. As a guest, up to 50 completed games stay in this browser and are added to an account only when you choose to, for example with "Sign in & save this game".
- **Keeping and deleting.** Signing out does not delete saved records. Clearing this browser's site data removes guest records on this device. To access or delete your account data, use the contact details in this notice.

## Security and contact

Role and action payloads are encrypted in the browser, but the host browser remains trusted to run the game. Do not use the service for sensitive information.

Report privacy or security issues privately through the repository's **Security → Report a vulnerability** feature. Do not include another player's room data in a public issue.

## Services, storage and policy updates

Realtime Database is hosted in Asia Southeast (asia-southeast1). Fonts are served by Google Fonts (fonts.googleapis.com and fonts.gstatic.com). These providers may process IP addresses and necessary service data under their own policies.

The application code contains no analytics or advertising trackers and does not itself set cookies. Site preferences and notes use localStorage; Firebase may additionally use browser storage for authentication. This statement does not guarantee that hosting or third-party services never use cookies.

This policy may be updated; the last-updated date reflects changes. For private security reports use GitHub Security.

---

# 隐私说明

最后更新：2026 年 12 月 6 日

Avalon Online 是免费的非官方粉丝作品，不要求邮箱或账号；Google 登录是可选的。

网站使用 Firebase 匿名登录与 Realtime Database 来处理随机生成的匿名账号 ID、玩家昵称、房间成员与在线状态、公开游戏状态，以及多人游戏所需的加密身份和行动资料。

浏览器会在 `localStorage` 中保存身份解密私钥、昵称、语言偏好、上次房间号和私人推理笔记。私人笔记不会上传 Firebase，也不会分享给房主或其他玩家；但能使用同一设备和浏览器的人仍可能看到它们。玩家可以在笔记面板清空本局笔记，或清除网站的浏览器资料。请不要在昵称或笔记中填写敏感资料。

只有房主一人、无人加入的房间在房主最后一次在场 6 小时后过期；有人加入过或再来一局的大厅为 24 小时；进行中的游戏使用 72 小时标记，已结束的游戏使用 24 小时标记。房主再次连接到过期房间时，房主客户端会删除房间资料。维护期间也可能删除旧资料；有效期不构成保证归档或准时删除的服务。

网站不包含广告追踪器，也不会出售玩家资料。Firebase 与网页字体服务可能根据各自政策处理 IP 地址等必要网络资料。

## 可选账号与个人资料

游客无需登录即可游玩。如果你选择用 Google 登录，Firebase Authentication 会处理你的 Google 账号标识、姓名和邮箱。邮箱不会展示给其他玩家；登录也不会改变你的游戏座位或角色解密钥匙。

- **账号会保存什么。** 个人资料：昵称、内置头像和语言；国家或地区、性别和生日只在你填写后才保存。我们不会自动定位，也不会把这些字段用于群体统计。对局历史：最多 50 局已结束的对局，包括房号、日期和时长、同桌玩家当时的昵称、你自己的角色和胜负，以及每一轮任务的队伍和投票。
- **不会保存什么。** 私人笔记、秘密信息、对你隐藏的其他玩家身份，以及其他玩家的账号身份。
- **谁能看到。** 完整的个人资料和对局历史只有登录后的你自己能看到。其他玩家只看到你在房间里用的昵称；头像不会透露你的身份。为了运营服务，网站运营者可以看到一份简短的会员列表：昵称、内置头像、语言、国家或地区（若填写）、注册和最近登录时间、登录次数，以及保存的对局数和胜场；不包含邮箱、性别、生日或对局内容。
- **对局怎样加入账号。** 登录期间结束的对局会自动加入对局历史。以游客身份游玩时，最多 50 局已结束的对局保存在当前浏览器，只有你主动选择（例如点"登录并保存这局"）才会加入账号。
- **保留与删除。** 退出登录不会删除已保存的记录。清除本浏览器的网站数据会删除这台设备上的游客记录。如需查看或删除账号资料，请使用本说明中的联系方式。

身份和行动资料会在浏览器内加密，但房主浏览器仍是受信任的一方，负责推进游戏。请不要用本服务处理敏感资料。

如需报告隐私或安全问题，请使用 GitHub 仓库 **Security → Report a vulnerability** 的私密报告功能，不要在公开 Issue 中附上其他玩家的房间资料。

## 服务、存储与政策更新

Realtime Database 位于亚洲东南区（asia-southeast1）。字体由 Google Fonts（fonts.googleapis.com 与 fonts.gstatic.com）提供；服务商可能按其政策处理 IP 地址等必要服务资料。

应用代码不含分析统计或广告追踪，也不自行设置 Cookie。偏好和笔记使用 localStorage；Firebase 还可能使用浏览器存储保存登录状态。这不代表托管平台或第三方服务绝不使用 Cookie。

政策可能更新，变更以最后更新日期为准。私密安全报告请使用 GitHub Security。

## App Check and voluntary support / 防滥用检查与自愿支持

The game uses Firebase App Check with Google reCAPTCHA Enterprise to assess automated or abusive requests. Google may process IP addresses, browser and device signals, and cookies under its own policies. App Check complements authentication and database rules; it does not guarantee that every attack is blocked.

Voluntary support opens PayPal. PayPal, its payment providers and the creator may receive payment or contact details under their policies. This game website does not collect card details or store donor information in game rooms.

游戏使用 Firebase App Check 与 Google reCAPTCHA Enterprise 评估自动化或滥用请求。Google 可能按其政策处理 IP 地址、浏览器与设备信号，以及 Cookie。App Check 配合认证与数据库规则使用，不保证拦截所有攻击。

自愿支持会打开 PayPal。PayPal、支付服务商与创作者可能按其政策接收付款或联系资料。本游戏网站不收集银行卡资料，也不把赞助者信息存进游戏房间。

[Google Privacy](https://policies.google.com/privacy) · [Google Terms](https://policies.google.com/terms) · [PayPal Privacy](https://www.paypal.com/webapps/mpp/ua/privacy-full)

## Feedback / 反馈

If you send feedback through the form after a game or on the About page, we store your rating, the feedback type and the text you write, and, only if you fill them in, your name and email address. We also store the page language, site version, number of players, your anonymous account ID, the time, the device type you choose (phone, tablet or computer) and, only if you add one, a picture, which is made smaller before sending. Only the site maintainer can read feedback. Your email address is used only to reply to that feedback. Feedback text is not sent to translation services. Handled feedback is deleted, normally within 12 months; write to hello@playavalonnow.com to have it deleted sooner.

通过对局结束后的表单或“关于”页提交反馈时，我们会保存评分、反馈类型和你写的内容；称呼和邮箱只在你填写时保存。另会保存页面语言、网站版本、对局人数、匿名账号 ID、提交时间、你选的设备类型（手机、平板或电脑），以及你附上的图片（只有添加了才会保存，发送前会压缩）。只有网站维护者可以查看反馈。邮箱只用于回复这条反馈。反馈内容不会发送给翻译服务。处理完的反馈通常在 12 个月内删除；如需提前删除，请写信到 hello@playavalonnow.com。
