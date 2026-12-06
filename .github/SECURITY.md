# Security policy

## Report privately

Use [GitHub private vulnerability reporting](https://github.com/LorraineWong/avalon/security/advisories/new). Include reproduction steps, affected version, browser and impact. Do not publish secrets or other players’ room data.

## Trust boundary

Firebase Anonymous Authentication identifies clients. Players who choose to sign in with Google use a separate Firebase app for their profile and Game History only; it never holds seat keys or hidden roles. Database rules restrict host writes and player-owned seats. Browser ECDH P-256 and AES-GCM encrypt roles and actions. The host browser remains trusted; compromised hosts, modified clients and malicious hosting-origin code are outside this protection. Host handoff requires explicit re-encryption; unexpected takeover is unsupported.

## Configuration

The Firebase web API key and reCAPTCHA site key are public client identifiers, not authorization secrets. Authentication and database rules enforce access. Production configuration is maintained and verified by the maintainer; repository text is not evidence of current deployed settings.

## Incident response

The maintainer keeps a private incident procedure. `firebase/emergency-deny-all.rules.json` is a standby file that stops all client database access without deleting rooms; normal operation uses `firebase/database.rules.json`.

## Scope

In scope: database-rule bypasses, reading another player's role or actions, cross-site scripting, and leaks of private data. Out of scope: a modified host client seeing the table it hosts, volumetric denial of service, and automated scanner reports without a demonstrated impact.

## Checks

`node tests/run-all.mjs` runs offline checks. `node tests/run-all.mjs --live` also creates temporary Firebase test users and a room, verifies allowed/denied operations and cleans them up. Run live checks only against an authorized project.

---

# 安全政策

## 私密报告

请使用 [GitHub 私密漏洞报告](https://github.com/LorraineWong/avalon/security/advisories/new)，提供复现步骤、版本、浏览器与影响。不要公开密钥或其他玩家的房间资料。

## 信任边界

Firebase 匿名认证识别客户端，数据库规则限制房主写入及玩家自己的座位。浏览器使用 ECDH P-256 与 AES-GCM 加密身份和行动。房主浏览器仍受信任；被入侵的房主、主动修改的客户端和托管源恶意代码不在保护范围内。转移房主需要明确重新加密，不支持意外自动接管。

## 配置

Firebase 网页 API Key 与 reCAPTCHA site key 是公开标识，不是授权秘密。权限由认证与数据库规则控制。生产配置由维护者管理和核验，仓库文字不证明当前线上设置。

## 应急处理

维护者保留私下的应急流程。`firebase/emergency-deny-all.rules.json` 是备用文件，发布后会停止所有客户端的数据库访问但不删除房间；正常运行使用 `firebase/database.rules.json`。

## 范围

属于范围：绕过数据库规则、读取他人身份或行动、跨站脚本、私人资料泄露。不属于范围：被修改的房主客户端看到自己主持的牌桌、流量型拒绝服务、没有实际影响的自动扫描报告。

## 检查

`node tests/run-all.mjs` 仅运行离线检查。加上 `--live` 会创建临时 Firebase 测试用户和房间、验证访问规则并清理数据。仅在获授权的项目运行线上测试。
