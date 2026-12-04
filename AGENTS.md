# Avalon Online maintenance

## Project rules

Read [CONTRIBUTING.md](CONTRIBUTING.md), [architecture](docs/development/ARCHITECTURE.md) and
[maintenance notes](docs/development/MAINTENANCE.md) before changing this repository.
If a private `../avalon-ops` checkout exists, also read and follow its `AGENTS.md`.

- Start with `git status`, fetch the remote, and inspect incoming commits.
  Preserve existing work. Use the current suitable checkout rather than moving
  another checkout's branch or deleting unrelated worktrees.
- This is a static HTML/CSS/JS site with no compilation or runtime package
  installation. Source lives in `site/`; run `node scripts/prepare-site.mjs`
  before serving `dist/`. `scripts/site-layout.mjs` preserves public URLs. Keep public paths stable. Do not add a framework just to format
  or organise files.
- Keep nine languages and both themes consistent. Player text must never be
  sent to translation services. Use `dev/ui-preview.html` for offline UI work.
- Run `node tests/run-all.mjs`. The default suite must stay offline and require
  no secrets. UI changes also need relevant real-browser layout and interaction
  checks; the VM tests cannot verify layout.
- `--live` creates temporary production Firebase users/rooms. Use it only within
  an authorised session, clean up, and never modify real players' rooms.
- Normal rules are `firebase/database.rules.json`; `firebase/emergency-deny-all.rules.json`
  is standby, not a deployment default. Do not change billing, backend
  protection settings or allowed origins implicitly.
- This repository and the website are public. Do not add operational runbooks,
  capacity or quota figures, protection settings or their gaps, owner identity
  details, the private operator path, growth/SEO strategy, image-generation
  prompts or absolute local paths here; they belong in the private operations
  repository. Describe changes in PRs and commits without those details.
- A domain is not confirmed until the owner supplies it. Do not infer one from
  examples, browsing history or another deployment.
- Keep asset query versions and the service-worker cache version aligned when
  changing runtime JS/CSS/assets. Formatting-only HTML and documentation do not
  need a runtime version bump. Never reformat vendored code or upstream licences.
- Code/docs use AGPL-3.0-or-later; images, the name and brand marks are excluded
  under `NOTICE` and `site/assets/LICENSE.md`. Preserve the fan-project notice and
  creation credits. Do not silently change licensing or change payment links
  without the owner’s supplied URL. The approved link is `https://paypal.me/lorrainewongss` (supplied by the owner on 4 December 2026).
- Merge/publish only when the active session authorises it, after required
  checks. Follow [RELEASE.md](docs/development/RELEASE.md). Clean up only the completed task's
  branch; retain `main`. Distinguish GitHub Pages checks from separate Cloudflare checks; inspect the
  current deployment results before attributing a failure.
- Never print authentication tokens or Firebase CLI login JSON, commit secrets,
  or put service-account credentials in browser code or public CI.
