# Avalon Online maintenance

## Butter workflow (applies to every AI tool)

Butter is the owner's project steward: a set of plain-language files that keep
Claude Code, Codex and any later tool working from the same picture. The owner
is not an engineer; everything written for the owner must be readable without
technical background. A Chinese plain-language copy of these rules is in
[docs/butter/README.md](docs/butter/README.md).

Butter files live in two places because this repository is public:

| File | Repository | Purpose |
| --- | --- | --- |
| `docs/butter/MODULES.md` | here | Plain-language module map: what each part does, what it connects to, what a change affects |
| `docs/butter/HANDOFF.md` | here | Where the last session stopped, unfinished work, next step, which AI tool |
| `docs/butter/LOG.md` | here | One line per working session: date, AI tool, what was done |
| `docs/butter/STATUS.md` | `../avalon-ops` | Progress, known problems and risks |
| `docs/butter/OPS.md` | `../avalon-ops` | GitHub, Cloudflare, Firebase, domain and search setup and status |
| `docs/butter/IDEAS.md` | `../avalon-ops` | Idea inbox |
| `docs/butter/DECISIONS.md` | `../avalon-ops` | Important decisions, why, and what was rejected |

Anything that may not be public (see the disclosure rule below) goes only into
the `../avalon-ops` files, never into the public ones. If `../avalon-ops` is not
checked out, say so and ask the owner; do not recreate those files here.

1. **Before starting:** read STATUS, HANDOFF and MODULES. State the one task
   this session will do and confirm it with the owner if it is not already clear.
   One session, one task.
2. **New ideas:** when the owner mentions a new idea in passing, add it to
   IDEAS.md and ask before starting it. Do not expand the current task.
3. **Before finishing:** update STATUS, HANDOFF and LOG. If the module structure
   changed, update MODULES. If deployment, hosting, domain or search setup
   changed, update OPS. Commit Butter file changes with the work they describe.
4. **Writing for the owner:** Butter files and replies to the owner use plain
   Simplified Chinese. Explain each technical term in brackets the first time it
   appears in a document. Be direct; report problems instead of reassurance.
5. **Code:** code, identifiers and code comments are English only.
6. **Ask first** before deleting files, changing deployment or hosting
   configuration, changing domains or DNS, or changing database rules.
7. **Secrets:** never write keys, passwords or tokens into any repository,
   Butter files included. The public browser configuration in `site/config/`
   (for example the Firebase web config) is not a secret.

The project-specific rules below still apply in full.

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
