<p align="center"><img src="https://playavalonnow.com/assets/brand-mark-dark.png" width="64" height="64" alt="Play Avalon Now"></p>
<h1 align="center">Play Avalon Now</h1>
<p align="center"><sub>制作： <a href="https://github.com/zerovora-studio">Zerovora Studio</a></sub></p>
<p align="center"><a href="../../README.md">English</a> · <a href="zh-CN.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt.md">Português</a> · <a href="vi.md">Tiếng Việt</a> · <a href="ja.md"><strong>日本語</strong></a> · <a href="ko.md">한국어</a></p>
<p align="center"><strong>5〜10人</strong>で遊べる、<em>The Resistance: Avalon</em>の非公式ブラウザ版です。プライベートルームを作り、友だちを招いて正体隠匿と推理を楽しめます。無料・広告なし。プレイヤー登録やダウンロードは不要です。</p>
<p align="center"><a href="https://playavalonnow.com/"><img alt="Play online" src="https://img.shields.io/badge/play-playavalonnow.com-2563eb"></a> <img alt="Players: 5–10" src="https://img.shields.io/badge/players-5%E2%80%9310-0f766e"> <a href="../../LICENSE"><img alt="License: AGPL-3.0" src="https://img.shields.io/badge/license-AGPL--3.0-1e3a8a"></a></p>
<p align="center"><a href="https://playavalonnow.com/?lang=ja">遊ぶ</a> · <a href="https://playavalonnow.com/how-to-play/ja/">遊び方</a> · <a href="../README.md">ドキュメント</a> · <a href="https://playavalonnow.com/about/ja/">プロジェクトについて</a></p>
<p align="center"><sub>独立して運営する非公式ファンプロジェクトです。原作のデザイナーや出版社の許諾・推薦は受けていません。正規のボードゲームを応援してください。</sub></p>

<p align="center"><a href="https://playavalonnow.com/?lang=ja"><img src="../screenshots/avalon-poster-five-players-editorial.png" width="960" alt="Play Avalon Nowの宣伝ビジュアル：役職を隠し、チーム投票のカードを選ぶ5人。"></a></p>

## 主な機能

- チーム提案、投票、秘密のクエストカード、暗殺、再戦までの一連の流れ。
- 17種類のキャラクター、役職プリセット、湖の乙女やエクスカリバーなどの追加モジュール。
- スマートフォンとPCに対応し、ライト／ダークテーマを用意。
- 役職と行動の暗号化、ローカル推理メモ、再接続、明示的なホスト引き継ぎ。
- 2 分で遊べる練習ゲーム、対戦履歴とプロフィールを残せる任意の Google ログイン、別の端末から自分の席に戻る機能。

## 友だちと遊ぶ

1. ニックネームを入力してルームを作成します。
2. 招待リンク、ルームコード、QRコードを共有します。
3. 役職のプリセットを選び、5〜10人が参加したら開始します。

同じテーブルを囲むか、自分たちの音声通話で話し合ってください。各プレイヤーに個別のブラウザ画面が必要です。

## ローカル開発

**Node.js 24**と**Python 3**が必要です。素のHTML・CSS・JavaScriptで動作し、フレームワークや実行用パッケージのインストールは不要です。ホストのブラウザがゲームを実行し、Firebaseが状態を中継します。

```sh
git clone https://github.com/zerovora-studio/avalon.git
cd avalon
node scripts/prepare-site.mjs
python3 -m http.server 4173 --directory dist
```

開発には模擬プレイヤーを使う[オフラインUIプレビュー](http://localhost:4173/dev/ui-preview.html?state=home&lang=ja)を利用してください。通常のトップページは設定済みの本番Firebaseに接続します。

オフライン検証は `node tests/run-all.mjs` で実行します。詳細は[開発ガイド](../development/DEVELOPMENT.md)と[アーキテクチャ](../development/ARCHITECTURE.md)を参照してください。

`site/` はサイト本体、`scripts/` は公開用ファイルの作成、`tests/` と `dev/` はオフライン検証とプレビュー、`firebase/` はデータベースルールです。

## 言語とコントリビューション

UI、遊び方、READMEは上部リンクの9言語に対応しています。詳細な開発ドキュメントは主に英語と簡体字中国語です。

再現できる不具合報告、目的を絞ったPR、翻訳改善を歓迎します。再現手順を添え、文言の提案では言語と修正文を示してください。

[貢献ガイド](../../CONTRIBUTING.md) · [ローカライズ](../development/LOCALIZATION.md) · [対応ルール](../game/BIG_BOX_RULES.md) · [ドキュメント一覧](../README.md)

## プロジェクトとライセンス

コードと文書は[AGPL-3.0](../../LICENSE)です。画像は[このライセンスの対象外](../../site/assets/LICENSE.md)で、詳細は[NOTICE](../../NOTICE)を参照してください。原作の権利と外部ライブラリのライセンスは別扱いです。

原作ボードゲーム「The Resistance: Avalon」はDon Eskridgeがデザインし、Indie Boards & Cardsが出版しています。 [原作ボードゲームの公式サイト](https://indieboardsandcards.com/our-games/the-resistance-avalon/)。

役職の暗号化は、ホストのブラウザを信頼する設計を前提とします。脅威モデルと非公開の脆弱性報告については[セキュリティポリシー](../../.github/SECURITY.md)を参照してください。

友だちとのゲームを手軽に企画できるよう、Zerovora Studioが制作・保守しています。開発には主にClaude CodeとOpenAI Codexを使用し、サイト画像はGPTで生成しました。公式カード画像は使っておらず、AIの利用は提供元の推薦を意味しません。

[連絡先](mailto:hello@playavalonnow.com) · [プロジェクトと支援](https://playavalonnow.com/about/ja/)

© 2026 [Zerovora Studio](https://github.com/zerovora-studio)
