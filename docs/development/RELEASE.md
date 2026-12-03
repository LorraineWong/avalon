# Release checklist

Contributor-facing release steps. Production deployment is performed by the
maintainer.

## Before opening a pull request

1. Run `node tests/run-all.mjs` and `git diff --check`. `Offline tests` must
   pass before merging. This checks syntax and offline regressions, not live
   Firebase behaviour or layout.
2. For UI changes, check all nine languages, both themes and phone/desktop
   layouts with `dev/ui-preview.html`.
3. When runtime JS, CSS or assets change, keep every `?v=` asset query and the
   service-worker cache name (`avalon-shell-vN`) on the same new number.
   `release-version-test.mjs` enforces this. Documentation-only and CI-only
   changes do not need a version bump.
4. For networking, authentication or database-rule changes, describe the
   allowed and denied operations you expect. The maintainer runs the live
   permission checks; never point automated tests at production from a fork.
5. For gameplay changes, list the scenarios you exercised (room creation,
   invite/join, role delivery, voting, quest resolution, reconnect).

## Publication

`node scripts/prepare-site.mjs` copies an explicit source-to-URL allowlist into
`dist/`. Only that directory is deployed. Repository internals (tests, Firebase
rules, agent instructions, Git history) are never part of the website.

## Rollback

If a release breaks room creation, joining, role delivery or game progression,
revert the offending change through a pull request that passes
`Offline tests`. For UI or script rollbacks, ship a fresh asset/cache version
rather than assuming browsers discarded the broken release. A revert cannot
repair a damaged room or restore compatibility with an in-progress game.

## Rights

The project's own code and documentation are licensed under AGPL-3.0-or-later
(see `LICENSE` and `NOTICE`). Images, the Play Avalon Now name and brand marks are
excluded. Review [third-party notices](../policies/THIRD_PARTY_NOTICES.md) when
updating bundled libraries.

Security issues go through [private vulnerability reporting](../../.github/SECURITY.md),
not public issues.
