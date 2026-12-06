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

## 2026-12-06 — Search titles and descriptions (pending release)

- Update search titles and meta descriptions for the homepage, guide, About,
  privacy and terms in all nine languages (45 canonical pages).
- Remove automatically appended brand suffixes and keep the running game's
  browser title aligned with the localized homepage search title.
- Keep the existing Open Graph/Twitter copy in `social-copy.json`, independent
  of the approved search copy in `seo-copy.json`.
- Preserve all visible page content, layout, share cards, canonical URLs,
  language alternates, structured data and game behaviour. No new pages.
- Keep the batch's unreleased cache version 117. Do not push or deploy this item
  independently of the accumulated tuning batch.

Validation includes all 45 generated pages, reciprocal language links, sitemap
coverage and separate search/share metadata checks. Before/after comparisons
verify that canonical page HTML changes only in the title and search description.
The complete offline suite and a headless-browser check of all nine running
homepage titles passed. No production requests, indexing submissions, push or
deployment were performed for this item.

## Batch release authorization — 2026-12-06

The maintainer approved publishing the accumulated batch via a pull request,
merge and deployment. Final English search descriptions clarify role dealing
and receiving a secret role. Database rules must be published and verified before
the web client is released. The normal hold on individual tuning releases applies
again to future items unless the maintainer authorizes their release.
