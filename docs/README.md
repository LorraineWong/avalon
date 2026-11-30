# Project documentation

## Start here

- [Project README](../README.md) — concise overview, play links and developer quick start in nine languages; choose a language at the top.
- [Contributing](../CONTRIBUTING.md) — setup, formatting and pull requests.
- [Shared AI instructions](../AGENTS.md) — maintenance rules used by Codex and Claude Code.

## Development and design

- [Architecture](development/ARCHITECTURE.md) — browser/host model, data paths, encryption and phases.
- [Development guide](development/DEVELOPMENT.md) — preview, configuration, checks and deployment.
- [Repository maintenance](development/MAINTENANCE.md) — file responsibilities, sources of truth and staged refactoring.
- [Localization](development/LOCALIZATION.md) — nine languages, translation edits and verification.
- [Design system](development/DESIGN.md) — visual system, components, mobile controls and theme rules.

## Game rules and verification

- [Supported rules](game/BIG_BOX_RULES.md) — characters, modules and known boundaries.
- [Test guide](../tests/README.md) — offline, browser and live-test distinctions.
- [Coverage record](game/PLAYTEST.md) — scenarios, methods, recorded passes and remaining gaps.

## Release

- [Release checklist](development/RELEASE.md) — checks, asset versions, publication and rollback.

## Privacy, rights and security

- [Privacy notice](policies/PRIVACY.md) — English and Simplified Chinese data-handling reference.
- [Security policy](../.github/SECURITY.md) — trust boundaries and private vulnerability reporting.
- [Licence scope](../NOTICE) — AGPL-3.0 code/docs, excluded images and separate game rights.
- [Image licence](../site/assets/LICENSE.md) — images and screenshots are excluded from the code licence.
- [Third-party notices](policies/THIRD_PARTY_NOTICES.md) — bundled libraries and upstream licence copies.

Repository documents are physically grouped by purpose. Static publication
keeps the existing `/docs/NAME.md` URLs, while guide sources in
`site/language/` retain their published language routes. The publication map is
in `scripts/site-layout.mjs`.
