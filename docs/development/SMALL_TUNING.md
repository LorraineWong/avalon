# Small tuning batch

Working branch: `codex/small-tuning`.

Keep incremental changes and local commits on this branch. Do not merge, push or
deploy individual items. Review and publish the accumulated batch together when
the maintainer requests it.

## 2026-12-06 — Reconnection reporting (pending release)

- Label reconnections as cumulative host reports and remove per-hour estimates
  derived from a mismatched date range.
- Add bounded room-level visibility and duration diagnostics for fully observed
  disconnect/recovery pairs. Exclude initial connections, duplicate callbacks and
  interrupted room/identity transitions from measured samples.
- Preserve unavailable diagnostics for older reports; flag observed foreground
  interruptions lasting at least 10 seconds without claiming a network cause.
- Update the nine-language privacy disclosure and prepare cache version 117.
- Release dependency: deploy `firebase/database.rules.json` before client assets.
  No production deployment or production database test is part of this batch.

Verification: complete offline suite, Firebase Database emulator allow/deny
checks, and private dashboard browser checks in Chinese/English, both themes,
and 320px/1440px layouts. These checks do not establish live network stability.
