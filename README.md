<p align="center"><img src="https://playavalonnow.com/assets/brand-mark-dark.png" width="64" height="64" alt="Play Avalon Now"></p>
<h1 align="center">Play Avalon Now</h1>
<p align="center"><sub>by <a href="https://github.com/zerovora-studio">Zerovora Studio</a></sub></p>
<p align="center"><a href="README.md"><strong>English</strong></a> · <a href="docs/readme/zh-CN.md">简体中文</a> · <a href="docs/readme/zh-TW.md">繁體中文</a> · <a href="docs/readme/ru.md">Русский</a> · <a href="docs/readme/es.md">Español</a> · <a href="docs/readme/pt.md">Português</a> · <a href="docs/readme/vi.md">Tiếng Việt</a> · <a href="docs/readme/ja.md">日本語</a> · <a href="docs/readme/ko.md">한국어</a></p>
<p align="center">An unofficial browser adaptation of <em>The Resistance: Avalon</em> for <strong>5–10 players</strong>. Create a private room, invite friends, and play a game of hidden roles and deduction. Free, with no ads, player registration or download.</p>
<p align="center"><a href="https://playavalonnow.com/"><img alt="Play online" src="https://img.shields.io/badge/play-playavalonnow.com-2563eb"></a> <img alt="Players: 5–10" src="https://img.shields.io/badge/players-5%E2%80%9310-0f766e"> <a href="LICENSE"><img alt="License: AGPL-3.0" src="https://img.shields.io/badge/license-AGPL--3.0-1e3a8a"></a></p>
<p align="center"><a href="https://playavalonnow.com/?lang=en">Play</a> · <a href="https://playavalonnow.com/how-to-play/en/">How to Play</a> · <a href="docs/README.md">Documentation</a> · <a href="https://playavalonnow.com/about/en/">About</a></p>
<p align="center"><sub>Independent fan project. Not authorised or endorsed by the original designers or publishers. Please support the official board game.</sub></p>

<p align="center"><a href="https://playavalonnow.com/?lang=en"><img src="docs/screenshots/avalon-poster-five-players-editorial.png" width="960" alt="Play Avalon Now promotional artwork: five players with hidden roles and team voting cards."></a></p>

## Features

- Team proposals, voting, secret Quest cards, assassination and rematches.
- 17 character types, role presets, and optional modules including Lady of the Lake and Excalibur.
- Phone and desktop layouts, light and dark themes.
- Encrypted roles and actions, local deduction notes, reconnect support and explicit host handoff.
- A two-minute practice game, optional Google sign-in to keep game history and a profile, and returning to your seat from another device.

## Play with friends

1. Enter a nickname and create a room.
2. Share the invite link, room code or QR code.
3. Choose a role preset and start once 5–10 players have joined.

Discuss around the same table or on your own voice call. Each player needs a private browser screen.

## Local development

Requires **Node.js 24** and **Python 3**. Plain HTML, CSS and JavaScript; no framework or runtime package installation. The host browser runs the game, while Firebase relays state.

```sh
git clone https://github.com/zerovora-studio/avalon.git
cd avalon
node scripts/prepare-site.mjs
python3 -m http.server 4173 --directory dist
```

Use the [offline UI preview](http://localhost:4173/dev/ui-preview.html?state=home&lang=en) with simulated players. The regular home page connects to the configured live Firebase backend.

Run offline checks with `node tests/run-all.mjs`. For setup and implementation details, see [Development](docs/development/DEVELOPMENT.md) and [Architecture](docs/development/ARCHITECTURE.md).

`site/` contains the website; `scripts/` packages it; `tests/` and `dev/` provide offline checks and previews; `firebase/` holds database rules.

## Languages and contributions

The interface, guides and README are available in the nine languages linked above. Detailed developer documentation is mainly in English and Simplified Chinese.

Bug reports, focused pull requests and translation improvements are welcome. Include reproduction steps; for wording changes, name the language and suggest a replacement.

[Contributing](CONTRIBUTING.md) · [Localization](docs/development/LOCALIZATION.md) · [Supported rules](docs/game/BIG_BOX_RULES.md) · [Documentation index](docs/README.md)

## Project and licensing

Code and documentation: [AGPL-3.0](LICENSE). Images are [excluded from that licence](site/assets/LICENSE.md); see [NOTICE](NOTICE). Original game rights and third-party licences remain separate.

Original board game: The Resistance: Avalon, designed by Don Eskridge and published by Indie Boards & Cards. [Official board game](https://indieboardsandcards.com/our-games/the-resistance-avalon/).

The host browser remains trusted despite role encryption. See the [security policy](.github/SECURITY.md) for the threat model and private vulnerability reporting.

Created and maintained by Zerovora Studio to make game nights easier to organise. Development primarily uses Claude Code and OpenAI Codex; site images were generated with GPT. No official card artwork is used, and AI-tool use implies no endorsement.

[Contact](mailto:hello@playavalonnow.com) · [About & support](https://playavalonnow.com/about/en/)

© 2026 [Zerovora Studio](https://github.com/zerovora-studio)
