<p align="center"><img src="https://playavalonnow.com/assets/brand-mark-dark.png" width="64" height="64" alt="Play Avalon Now"></p>
<h1 align="center">Play Avalon Now</h1>
<p align="center"><sub>от <a href="https://github.com/zerovora-studio">Zerovora Studio</a></sub></p>
<p align="center"><a href="../../README.md">English</a> · <a href="zh-CN.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ru.md"><strong>Русский</strong></a> · <a href="es.md">Español</a> · <a href="pt.md">Português</a> · <a href="vi.md">Tiếng Việt</a> · <a href="ja.md">日本語</a> · <a href="ko.md">한국어</a></p>
<p align="center">Неофициальная браузерная адаптация <em>The Resistance: Avalon</em> для <strong>5–10 игроков</strong>. Создайте приватную комнату, пригласите друзей и играйте в социальную дедукцию со скрытыми ролями. Бесплатно, без рекламы, регистрации игрока и скачивания.</p>
<p align="center"><a href="https://playavalonnow.com/"><img alt="Play online" src="https://img.shields.io/badge/play-playavalonnow.com-2563eb"></a> <img alt="Players: 5–10" src="https://img.shields.io/badge/players-5%E2%80%9310-0f766e"> <a href="../../LICENSE"><img alt="License: AGPL-3.0" src="https://img.shields.io/badge/license-AGPL--3.0-1e3a8a"></a></p>
<p align="center"><a href="https://playavalonnow.com/?lang=ru">Играть</a> · <a href="https://playavalonnow.com/how-to-play/ru/">Как играть</a> · <a href="../README.md">Документация</a> · <a href="https://playavalonnow.com/about/ru/">О проекте</a></p>
<p align="center"><sub>Независимый фанатский проект, не разрешённый и не одобренный авторами или издателями оригинала. Поддержите официальную настольную игру.</sub></p>

<p align="center"><a href="https://playavalonnow.com/?lang=ru"><img src="../screenshots/avalon-poster-five-players-editorial.png" width="960" alt="Промопостер Play Avalon Now: пять игроков со скрытыми ролями и картами голосования за команду."></a></p>

## Возможности

- Выбор команды, голосование, тайные карты квестов, покушение и реванши.
- 17 типов персонажей, готовые наборы ролей и модули, включая Владычицу Озера и Экскалибур.
- Телефон и компьютер, светлая и тёмная темы.
- Шифрование ролей и действий, локальные заметки, переподключение и явная передача хоста.
- Двухминутная тренировочная партия, необязательный вход через Google для истории партий и профиля, возврат на своё место с другого устройства.

## Игра с друзьями

1. Введите ник и создайте комнату.
2. Отправьте друзьям ссылку, код комнаты или QR-код.
3. Выберите набор ролей и начинайте, когда присоединятся 5–10 игроков.

Обсуждайте игру за одним столом или в своём голосовом звонке. Каждому игроку нужен отдельный приватный экран браузера.

## Локальная разработка

Нужны **Node.js 24** и **Python 3**. Обычные HTML, CSS и JavaScript: без фреймворка и установки пакетов для работы сайта. Браузер хоста выполняет игровую логику, Firebase передаёт состояние.

```sh
git clone https://github.com/zerovora-studio/avalon.git
cd avalon
node scripts/prepare-site.mjs
python3 -m http.server 4173 --directory dist
```

Для разработки используйте [офлайн-просмотр интерфейса](http://localhost:4173/dev/ui-preview.html?state=home&lang=ru) с имитацией игроков. Обычная главная страница подключается к настроенному рабочему Firebase.

Офлайн-проверки: `node tests/run-all.mjs`. Подробности: [разработка](../development/DEVELOPMENT.md) и [архитектура](../development/ARCHITECTURE.md).

`site/` — сайт; `scripts/` — упаковка; `tests/` и `dev/` — офлайн-проверки и просмотр; `firebase/` — правила базы данных.

## Языки и участие

Интерфейс, правила и README доступны на девяти языках по ссылкам вверху. Подробная документация разработчика в основном на английском и упрощённом китайском.

Приветствуются воспроизводимые отчёты об ошибках, небольшие целевые PR и улучшения перевода. Укажите шаги воспроизведения; для текста — язык и предлагаемый вариант.

[Участие](../../CONTRIBUTING.md) · [Локализация](../development/LOCALIZATION.md) · [Поддерживаемые правила](../game/BIG_BOX_RULES.md) · [Документация](../README.md)

## Проект и лицензии

Код и документация: [AGPL-3.0](../../LICENSE). Изображения [исключены из этой лицензии](../../site/assets/LICENSE.md); см. [NOTICE](../../NOTICE). Права на оригинальную игру и лицензии сторонних компонентов рассматриваются отдельно.

Оригинальная настольная игра The Resistance: Avalon создана Don Eskridge и издана Indie Boards & Cards. [Официальная настольная игра](https://indieboardsandcards.com/our-games/the-resistance-avalon/).

Шифрование ролей предполагает доверие браузеру хоста. Модель угроз и закрытые отчёты об уязвимостях описаны в [политике безопасности](../../.github/SECURITY.md).

Проект создан и поддерживается Zerovora Studio, чтобы упростить организацию игр с друзьями. Разработка ведётся преимущественно с Claude Code и OpenAI Codex; изображения созданы с GPT. Официальные иллюстрации карт не используются; применение ИИ не означает одобрения его поставщиками.

[Связь](mailto:hello@playavalonnow.com) · [О проекте и поддержке](https://playavalonnow.com/about/ru/)

© 2026 [Zerovora Studio](https://github.com/zerovora-studio)
