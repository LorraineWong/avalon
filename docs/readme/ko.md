<p align="center"><img src="https://playavalonnow.com/assets/brand-mark-dark.png" width="64" height="64" alt="Play Avalon Now"></p>
<h1 align="center">Play Avalon Now</h1>
<p align="center"><sub>제작: <a href="https://github.com/zerovora-studio">Zerovora Studio</a></sub></p>
<p align="center"><a href="../../README.md">English</a> · <a href="zh-CN.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt.md">Português</a> · <a href="vi.md">Tiếng Việt</a> · <a href="ja.md">日本語</a> · <a href="ko.md"><strong>한국어</strong></a></p>
<p align="center"><strong>5–10명</strong>이 즐기는 <em>The Resistance: Avalon</em>의 비공식 브라우저 버전입니다. 비공개 방을 만들고 친구를 초대해 숨겨진 역할을 추리하세요. 무료이며 광고, 플레이어 가입, 다운로드가 필요 없습니다.</p>
<p align="center"><a href="https://playavalonnow.com/"><img alt="Play online" src="https://img.shields.io/badge/play-playavalonnow.com-2563eb"></a> <img alt="Players: 5–10" src="https://img.shields.io/badge/players-5%E2%80%9310-0f766e"> <a href="../../LICENSE"><img alt="License: AGPL-3.0" src="https://img.shields.io/badge/license-AGPL--3.0-1e3a8a"></a></p>
<p align="center"><a href="https://playavalonnow.com/?lang=ko">플레이</a> · <a href="https://playavalonnow.com/how-to-play/ko/">게임 방법</a> · <a href="../README.md">문서</a> · <a href="https://playavalonnow.com/about/ko/">프로젝트 소개</a></p>
<p align="center"><sub>독립 운영하는 비공식 팬 프로젝트로, 원작 디자이너나 출판사의 허가 또는 승인을 받지 않았습니다. 정식 보드게임을 응원해 주세요.</sub></p>

<p align="center"><a href="https://playavalonnow.com/?lang=ko"><img src="../screenshots/avalon-poster-five-players-editorial.png" width="960" alt="Play Avalon Now 홍보 이미지: 역할을 숨기고 팀 투표 카드를 고르는 다섯 명의 플레이어."></a></p>

## 주요 기능

- 팀 제안, 투표, 비밀 퀘스트 카드, 암살, 재경기까지 이어지는 게임 흐름.
- 17종 캐릭터, 역할 프리셋, 호수의 여인과 엑스칼리버 등 선택 모듈.
- 휴대전화와 데스크톱 레이아웃, 밝은 테마와 어두운 테마.
- 역할 및 행동 암호화, 로컬 추리 메모, 재접속, 명시적인 방장 인계.
- 2분 연습 게임, 게임 기록과 프로필을 남기는 선택형 Google 로그인, 다른 기기에서 내 자리로 돌아오기.

## 친구와 플레이

1. 닉네임을 입력하고 방을 만드세요.
2. 초대 링크, 방 코드 또는 QR 코드를 공유하세요.
3. 역할 프리셋을 고르고 5–10명이 참가하면 시작하세요.

같은 테이블에서 이야기하거나 별도의 음성 통화를 이용하세요. 각 플레이어에게 개인 브라우저 화면이 필요합니다.

## 로컬 개발

**Node.js 24**와 **Python 3**가 필요합니다. 순수 HTML, CSS, JavaScript를 사용하며 프레임워크나 실행용 패키지 설치가 필요 없습니다. 방장 브라우저가 게임을 실행하고 Firebase가 상태를 전달합니다.

```sh
git clone https://github.com/zerovora-studio/avalon.git
cd avalon
node scripts/prepare-site.mjs
python3 -m http.server 4173 --directory dist
```

개발 시 모의 플레이어가 있는 [오프라인 UI 미리보기](http://localhost:4173/dev/ui-preview.html?state=home&lang=ko)를 사용하세요. 일반 홈 화면은 설정된 운영 Firebase 백엔드에 연결됩니다.

`node tests/run-all.mjs`로 오프라인 검사를 실행하세요. 자세한 내용은 [개발 가이드](../development/DEVELOPMENT.md)와 [아키텍처](../development/ARCHITECTURE.md)를 참고하세요.

`site/`는 웹사이트, `scripts/`는 배포 파일 구성, `tests/`와 `dev/`는 오프라인 검사 및 미리보기, `firebase/`는 데이터베이스 규칙입니다.

## 언어와 기여

인터페이스, 게임 가이드, README는 상단 링크의 9개 언어를 제공합니다. 상세 개발 문서는 주로 영어와 중국어 간체입니다.

재현 가능한 버그 보고, 범위가 명확한 PR, 번역 개선을 환영합니다. 재현 단계를 적고, 문구 제안에는 언어와 수정안을 함께 알려 주세요.

[기여 가이드](../../CONTRIBUTING.md) · [현지화](../development/LOCALIZATION.md) · [지원 규칙](../game/BIG_BOX_RULES.md) · [문서 목록](../README.md)

## 프로젝트와 라이선스

코드와 문서는 [AGPL-3.0](../../LICENSE)입니다. 이미지는 [해당 라이선스에서 제외](../../site/assets/LICENSE.md)되며 [NOTICE](../../NOTICE)를 참고하세요. 원작의 권리와 외부 라이브러리 라이선스는 별도로 적용됩니다.

원작 보드게임 The Resistance: Avalon은 Don Eskridge가 디자인하고 Indie Boards & Cards가 출판했습니다. [원작 보드게임 공식 사이트](https://indieboardsandcards.com/our-games/the-resistance-avalon/).

역할을 암호화하더라도 방장 브라우저를 신뢰하는 설계입니다. 위협 모델과 비공개 취약점 보고는 [보안 정책](../../.github/SECURITY.md)을 참고하세요.

친구들과 더 쉽게 게임을 준비하도록 Zerovora Studio가 제작하고 유지보수합니다. 개발에는 주로 Claude Code와 OpenAI Codex를 사용했으며 사이트 이미지는 GPT로 생성했습니다. 공식 카드 이미지는 사용하지 않고, AI 도구 사용이 제공사의 승인을 뜻하지 않습니다.

[연락처](mailto:hello@playavalonnow.com) · [소개 및 후원](https://playavalonnow.com/about/ko/)

© 2026 [Zerovora Studio](https://github.com/zerovora-studio)
