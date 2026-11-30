# Release and launch checklist

## Release path

1. Open a pull request into `main`. `Offline tests` must pass before merging.
   This checks syntax and offline regressions, not production Firebase or layout.
2. For UI changes, check all nine languages, both themes and phone/desktop
   layouts with `dev/ui-preview.html`. Keep asset versions and service-worker
   cache versions aligned. Test an existing browser session after an update.
3. For networking, authentication or database-rule changes, run the authorized
   live security test locally and test real isolated browser clients. Never run
   production tests automatically for untrusted pull requests.
4. Squash merge, then deploy that SHA to the existing Cloudflare Worker and verify
   its production version. Check the public home page, guides, privacy page,
   operator hostname and required assets. Pages is a separate legacy publication,
   not the current production host; report its status separately.
5. For gameplay changes, verify room creation, invite/join, role delivery,
   voting, quest resolution and reconnect using temporary test rooms only.
   Clean up those rooms and clients when finished.

## Repository controls

- Keep `main` protected: pull requests, the `Offline tests` status check and
  resolved review conversations are required; force pushes and deletion are off.
- A second review is not required for this single-maintainer project. Apply the
  protection to administrators too; change a rule deliberately if emergency
  maintenance requires an exception.
- Keep secret scanning, push protection and private vulnerability reporting on.
- Keep Actions permissions read-only by default, with PR approval disabled.
  Allow GitHub-owned actions only and pin workflow actions to reviewed commits.
- Pages publishes the Actions artifact from `main`; only `main` should be allowed to deploy to the
  `github-pages` environment. Delete merged work branches automatically.
- Source code and documentation are under the MIT License; images are excluded
  (see `LICENSE`, `NOTICE` and `site/assets/LICENSE.md`). Do not silently change the licence,
  its scope or repository visibility.

## Rollback

If a release breaks room creation, joining, role delivery or game progression,
stop further releases and revert the offending change through a pull request.
The revert must pass `Offline tests` and be followed by a successful Pages
deployment. For UI or script rollbacks, ship a fresh cache/asset version rather
than assuming existing browsers have discarded the broken release. Verify both
a fresh browser and an existing session; a revert cannot repair a damaged room
or necessarily restore compatibility with an in-progress game.

A suspected data exposure is a separate incident. Follow
[EMERGENCY.md](EMERGENCY.md). The emergency deny-all rules are a standby file,
not the normal production configuration.

## Before broader promotion

- **Hosting:** GitHub Pages publishes the packaged `dist/` artifact and serves
  the production domain. The separate Workers main build also succeeds. Branch
  previews use the dedicated `wrangler preview` command. The older
  `versions upload` branch command failed the Worker identity check; no guard
  was disabled. See the [preview operations record](CLOUDFLARE_PREVIEW.md).
  Static previews are not accepted as working Firebase staging.
- **Domain:** the site uses `playavalonnow.com` as the only game/promotion URL; www redirects to apex and the
  previous `avalon.lorrainewong.dev` entry only serves permanent 301; its backend origin authorizations were retired. The
  [cutover record](DOMAIN_CUTOVER_V30.md) distinguishes prepared source from
  actual DNS/HTTPS/backend verification; do not infer success from the source
  CNAME. The `lorrainewong.dev` apex stays reserved for the owner's portfolio.
  Browser identities/keys do not migrate across origins; use new rooms.
- **Capacity:** the Firebase project stays on Spark. Review Authentication and
  Realtime Database usage in the Firebase console before inviting a large group.
  This project has no measured concurrent-player capacity or production load
  test; passing multiplayer tests does not establish one. Quota exhaustion may
  interrupt games. Do not enable Blaze or introduce paid monitoring implicitly.
- **Abuse:** the v26 Enterprise App Check client is registered and deployed;
  production token exchange succeeds. Realtime Database enforcement is enabled
  and valid/missing-token behavior and five-client gameplay passed; see
  [launch readiness](LAUNCH_READINESS.md). Authentication remains in monitoring. Referrer restrictions and
  attestation complement database ownership rules; they are not complete rate
  limiting. A private Git repository would not hide deployed browser code.
- **Retention:** room expiry is cleaned up by a reconnecting host, not a
  guaranteed scheduled server deletion. Anonymous Auth account retention is
  also a separate Firebase setting, not covered by the room cleanup. Do not
  promise automatic deletion on a deadline.
- **Rights:** the maintainer confirms site images were generated with GPT and
  development primarily uses Claude Code and OpenAI Codex. Code and
  documentation are MIT-licensed; images are not licensed for reuse. Do not
  describe the whole project as open source. Review
  [third-party notices](../policies/THIRD_PARTY_NOTICES.md) when updating bundled libraries.
- **Playtesting:** Quest 4 and host reconnect have automated coverage; the
  [playtest record](../game/PLAYTEST.md) still identifies gaps in real-browser coverage.
  New translations also need native-speaker review. These are not claims of
  completed manual tests.
- **Account security:** verify GitHub two-factor authentication/passkeys and
  recovery methods in the owner's account settings. Repository API access did
  not reveal the current 2FA state; do not mark it verified.
- **Operations:** public static checks run after Pages publication and daily through GitHub Actions;
  see [public-site monitoring](PUBLIC_SITE_MONITOR.md) for retry behavior, notification settings and limitations.
  There is no continuous external uptime/error monitoring or guaranteed response time. Watch Pages deployments and Firebase usage during
  initial invitations; keep an offline copy of the emergency guide and rules.
  The private vulnerability report is the supported security contact channel.

See [launch readiness](LAUNCH_READINESS.md) for the dated checks and remaining
external setup. The purchased domain is not evidence that DNS/TLS or Firebase
origin configuration is complete.

## Classified-source release path (v26)

Run `node tests/run-all.mjs`, then `node scripts/prepare-site.mjs`. The pinned
Pages workflow uploads only `dist/` after its checks and deploys only main to
the protected `github-pages` environment. No dependency installation is needed
for preparation; do not point either host at the repository root now.

Workers remains a separate existing static deployment. Its production build
command is `node scripts/prepare-site.mjs`, then
`npx --yes wrangler@4.162.0 deploy --config config/wrangler.jsonc`.
Branch builds run the same preparation and use
`npx --yes wrangler@4.162.0 preview --config config/wrangler.jsonc`.
A successful Preview deployment proves publication, not live Firebase availability
from a preview origin. Do not widen origins to make previews multiplayer.

The confirmed support URL is <https://ko-fi.com/lorrainewong>. The new domain,
certificate, client attestation and backend enforcement are reported separately
in [launch readiness](LAUNCH_READINESS.md). Runtime/PWA version is v50. The [27 November audit](AUDIT_2026-11-27.md) records the focused room entry, guide ordering, write acknowledgement/atomic role updates and private Lancelot deck. For earlier releases see the [desktop banner update](BANNER_V38.md), [localized sharing update](SHARING_V37.md), [growth audit](GROWTH_AUDIT_2026-11-16.md) and [public-site monitoring](PUBLIC_SITE_MONITOR.md). Named localized content routes, legacy-link
compatibility and the owner-reviewed public-page changes are described in
[the v27 review record](PUBLIC_PAGE_REVIEW.md).


## v28 guide, layout and language update

The owner authorised publication on 2026-11-15. The release adds Japanese and
Korean, concise shared public/room guides with expanded role/module cards and
tables, a common page width, consistent room typography, the intermediate-width
side menu, and incremental rendering to avoid sync-driven DOM replacement.
See [the v28 review record](PUBLIC_PAGE_REVIEW_V28.md). Verify the merged SHA and
live assets after deployment; the review record's local checks do not by
themselves prove production publication.


## v44 publication checks

The owner authorized push and publication on 27 November 2026. Preserve the
protected PR → Offline tests → squash merge → Pages verification path. The
optional analytics adapter remains disabled; no provider, DNS, Firebase rule,
App Check enforcement or billing changes are part of this release.

New clients advertise private-Lancelot-deck support in their own seat. A client
refreshing a legacy room merges that capability without replacing its action.
The new host checks it before transferring a private deck; an older target is
asked to refresh rather than inheriting state its engine cannot advance.

## v50 private operations and first-party reporting

The owner authorized publication on 29 November 2026. This release introduces
a private, Google-authenticated read-only operations dashboard, first-party
visit/click counters, public game summaries, connection health and country-only
reporting. The nine-language privacy notice describes this collection.

Aggregate database reads require both an administrator claim and an exact
server-side owner UID. The private publication path is injected through the
repository build secret and is absent from public navigation and precaching.
Never include it or the owner identity in a public release record.

Pages remains the primary static host. The existing Cloudflare Worker serves
only the exact `/api/region` route on the confirmed game domain; this does not
migrate hosting or expand Firebase origins. Google sign-in is enabled in the
existing project; the owner identity must be linked after its first real sign-in.
Normal database rules are published separately from Pages. Keep Spark and
existing App Check enforcement unchanged.

Pre-publication checks: the offline suite, dashboard's 36 locale/theme/viewport
cases, local traffic integration and actual rules emulator passed. Those checks
use simulated data/services. Production App Check, owner sign-in, live temporary
security checks, Pages and the separate Worker deployment must be verified
during rollout; local checks are not evidence of production activation.

See [monitoring operations](MONITORING.md) for definitions, partial-coverage
indicators, custom date ranges, country limitations and access revocation.

## 29 November 2026 primary-host recovery

The Cloudflare deployment already existed before this incident. A separate v50
Pages publication succeeded, while a follow-up checkout was cancelled with
`owner marked spammy` and the main domain returned 404. These observations do
not establish that the GitHub restriction caused the production outage. The v50
Worker config declared only `/api/region`, omitting the main-site catch-all. The
recovery reconciled that incomplete routing and the observed apex proxy settings
on the existing Worker, using the already merged v50 runtime. Do not describe
this as the site's first use of Cloudflare or a confirmed Pages-caused outage.

The recovery configuration keeps workers.dev and previews enabled and maps
`playavalonnow.com/*` to the existing `avalon` Worker. Apex A/AAAA records must
be proxied for this route to run. Their existing origin IPs can remain intact.
The Worker serves packaged static assets; `/api/region` runs its country-only
handler first. Firebase identities, normal rules, administrator binding, Spark
and App Check remain unchanged.

Before subsequent automated builds, reconcile this configuration through the
protected PR process after GitHub restores access, and provide the private
publication variable in the Cloudflare build environment. The old API-only
route configuration would remove full-site routing on redeployment. The
unmerged cross-origin country proposal is unnecessary once primary traffic
runs through the Worker. Do not publish that proposal as a recovery step.

Recovery verification: the eight existing apex A/AAAA records were changed
to Proxied through the owner's authenticated DNS interface, without changing
their origin addresses or other records. Cloudflare DNS, Google DNS and the
network resolver return Cloudflare addresses for both address families. With
those public DNS answers, HTTPS home and the private operator login return 200,
`/api/region` returns country-only no-store JSON, and `/admin/` returns 404.
The v50 Worker deployment is `98d11680-d09e-4238-84b6-b5187f4d110d`.
Local macOS resolver caching can temporarily retain the previous Pages IPs.
The unproxied www alias and former GitHub Pages alias remain separate recovery
items; do not report their redirects as verified by the apex checks.

## v53 operator hostname and reporting recovery

The owner requested that the browser stay at `maskman.playavalonnow.com`, rather
than following the initial shortcut. Worker-first root and console-asset routes
now internally serve the existing private publication path using the runtime
secret. Operator responses are no-store/noindex and HTTP upgrades to HTTPS.
The initial shortcut redirect is disabled only after deployment is verified.

The exact confirmed operator origin is added to the browser App Check allowlist,
Firebase authorized domains and browser-key referrers. The registered reCAPTCHA
parent domain already covers the subdomain; keep its threshold and enforcement.
Administrator claims and the server-side owner UID remain unchanged. Ensure the
private path is supplied both to static builds and the Worker runtime.

The release also replaces the theme glyph with sun/moon actions, uses the live
PNG mark in both READMEs, records actual Cloudflare hosting in all privacy
translations, retries transient host reports with a bounded queue, and provides
a pure recovery helper for surviving public game snapshots. Recovery never
guesses end times, countries or overwritten games, and never edits game rooms.

Local validation includes the Node 24 offline suite, 36 dashboard locale/theme/
viewport cases, host-routing guards and failed-final-snapshot retry coverage.
Live new-host sign-in, telemetry and rendered README checks follow publication.


## v54 monitoring reliability and canonical-host follow-up

Production remains the existing Cloudflare Worker. Preserve its catch-all route,
operator custom domain, build private-path variable and runtime secret. The
GitHub account restriction prevents Actions and Git-based automatic builds;
manual publication must not falsely mark CI as passed or assume the PR #45
one-time exception applies to later releases.

The owner retired `avalon.lorrainewong.dev`: its CNAME was removed and its old
redirect disabled. Both other TXT records in that zone were retained. The www
alias has a dedicated exact-host 308 edge rule preserving path/query, and its
existing CNAME is proxied; primary routing and mail records are unchanged.

Dashboard history refreshes every minute while visible, and when returning to
the tab. It refreshes the loaded page depth atomically, pauses for unapplied date
inputs/open details and retains prior data with a warning on temporary read
failure. Permission denial still clears sensitive data. Host reports preserve
only public summary fields in a bounded tab-session outbox, revalidated against
the live host before replay; traffic reports use bounded retry and online wakeup.
Neither provides server-side exactly-once reporting or restores absent history.

## v55 operator loading and interaction polish

Operator authentication progress now appears inside the sign-in card as a quiet
status row with a small gold progress indicator. Loading, warning and error
states have distinct semantic colors; only errors use the error treatment.
History status remains aligned with dashboard content. Busy sign-in controls
expose `aria-busy`, and reduced-motion preferences stop the indicator animation.

Primary buttons retain a gold surface and dark text on hover/press in both
themes. Secondary controls, navigation, icon buttons and text actions use the
shared navy/slate surfaces and gold accent, with visible keyboard focus. The
change is scoped to the operator UI; Google-hosted account-picker styling is
outside this application. Runtime/cache version is v55.

## v56 data quality and operations insights

**Publish the normal database rules before the site.** The v56 client sends a
new `invite` traffic source, an optional `internal` flag and page-error counts.
Under the v55 rules those writes are rejected, so invite-arrival sessions would
lose their visit records until the rules are live. The rules only add fields and
one path, so publishing them first is safe for v55 clients. Keep Spark and the
existing App Check settings unchanged; the emergency rules stay on standby.

The privacy notice (all nine languages) now discloses page-error counts.
Checks before publication: offline suite, dashboard and traffic browser suites,
and the rules emulator (`tests/emulator/monitor.cjs`, including the new error
and owner-flag cases). Runtime/cache version is v56. See MONITORING.md.

### v56 rollout record (29 November 2026)

- The owner published the normal database rules from the v56 branch in the
  Firebase console before the site. Verified read-only from the operator
  session: the owner account can list `monitor/errors`, and existing monitor
  reads are unchanged. The rules in `main` now match the published rules.
- PR #48 was merged (`fe89a8b`). Pages packaging and deployment succeeded, but
  the post-deploy check failed 66/70. Plain HTTP returned 200 (the owner then
  enabled HTTPS redirection in Cloudflare; every path now returns 301), and
  `/dev/*.html` returned the Worker's same-page 307. PR #49 lets the check follow
  only that same-page hop.
- Production check after both fixes: `node scripts/check-public-site.mjs`
  PASS 70/70 at v56. The operator entry serves v56 assets.
- Not yet observed: real page-error counts, invite arrivals and owner-marked
  browsers. These appear as traffic arrives.

## v57 lobby, table and end-screen clarity

The host now confirms before starting when any seated player's presence is
offline, because roles are dealt to every seat and the game would wait at that
player's turn. The lobby's ready banner shows how many seated players are
offline. Once enough players have joined, the host's start button becomes the
gold primary action, the invite actions become secondary, and leaving the room
is a quieter outline button set apart from start (below it on phones). Guests
keep their existing lobby controls.

On narrow tables the quest-track labels use at least 11px text without
mid-word wrapping, switching to a compact quest number or Fail-card count
(full text stays in the token title). Seat names get a width based on the
player count and edge distance instead of a fixed 18% of the table. The end
screen shows the winner once in the result panel, followed by the
assassination detail; the table centre keeps only the final score.

Runtime/cache version is v57. No database rule change is needed; v56's rules
must already be live.

## v58 public copy refresh

- Privacy (all nine languages): a plain-language "At a glance" summary under the
  last-updated line; the additional disclosures now have their own headings
  (operations monitoring, visit statistics, page errors, country and region)
  and sit before the final contact/updates section. One shared composer,
  `AvalonPrivacyPage` in `site/language/policy-copy.js`, is used by the static
  page, the runtime page and the in-game notice. The summary is excluded from the
  contents list. Disclosed processing is unchanged.
- How to Play (nine languages): a "Tips for your first game" section before the
  FAQ, rendered from `extra.tips` into the `guide:tips` slot. English wording now
  uses "three Quests" consistently (guide and in-game role text).
- About (nine languages): a short highlights list under the introduction and a
  collapsed "Recent updates" detail. The page keeps one support section, as
  recorded in PUBLIC_PAGE_REVIEW.md.
- README (English and Chinese): current v58 screenshots in `docs/screenshots/`,
  a highlights line; a stale robots comment was removed, and the Chinese folder
  notes moved under Local development.
- Public contact: the owner set up `hello@playavalonnow.com` (Cloudflare Email
  Routing, forwarded to the owner's mailbox) and approved it on 29 November 2026.
  It appears on About, at the end of Privacy and Terms in all nine languages, and
  in both READMEs. Terms are dated 29 November 2026 for this contact change only.
  Security reports stay on GitHub private vulnerability reporting.
- Terms text is otherwise unchanged. Policies outside English/Simplified Chinese still keep
  their earlier structure; native-speaker review remains advisable.
Runtime/cache version is v58.

## v59 public-page consistency and private action reliability (local, not deployed)

- Public documents share a 16px reading scale and constrained prose. Privacy and
  Terms use the same static/runtime policy composer: the summary precedes the
  contents, desktop contents sit beside the text, and mobile contents collapse.
  Keyboard selection closes mobile contents, focuses the target heading and
  preserves direct section links after reload. Static contents work without JS.
- All nine guide sources explain goals and the game loop before player setup,
  with navigation in matching reading order. Existing URLs and section IDs stay.
- About in all nine languages places the independently maintained, unauthorised
  fan-project notice near the introduction, gives highlights and contact their
  own headings, and places optional support after credits and updates.
  Both READMEs surface the same project status before the screenshots.
- Privacy summaries distinguish player registration from random Firebase
  identifiers, and describe usage/error statistics as first-party statistics
  with identifiers. Collection, providers, retention and opt-out behavior are
  unchanged; this is a wording clarification, not a compliance certification.
- Loyalty inspection results now commit atomically with the next phase.
  Successful recruitment commits the recipient payload, recoverable host master
  and public phase together. Failed encryption/writes leave the master unchanged.
  The existing private-update mechanism also preserves simultaneous Lancelot
  changes. No database schema or rule change is needed.
- Validation: offline suite; focused failure/retry cases for Lady, Cleric,
  Trickster, recruitment and combined Lancelot changes; 144 browser layout
  checks (nine languages, two themes, 320px and 1280px, four public page types);
  keyboard contents, hash reload and the simulated render-stability page.
  Evidence: test-results/public-v59-20261129/.

These are local/simulated checks. Live Firebase, a new production deployment
and real-device testing have not been performed for v59. Follow the protected
release path above before publication. Runtime/cache version is v59.

## v60 editorial layouts for About, Privacy and Terms (local, not deployed)

- The three page types share a document header and a dedicated, scoped
  `public-pages.css`. About uses a project column and a compact contact/support
  sidebar, numbered highlights and consistent secondary disclosures. Repetitive
  support copy is shortened in all nine translations; payment and free-play
  disclosures remain available.
- Privacy and Terms use a narrow left contents rail and a constrained reading
  column. Each section groups its heading and paragraphs semantically. Contents
  collapse on phones/tablets and highlight the current section while scrolling.
  Existing numbered anchors, keyboard focus and deep-link reload behavior remain.
- Every original privacy/terms paragraph is preserved. The static publication
  test compares those paragraphs in all nine languages to prevent a visual
  reorganisation from silently removing factual disclosures.
- Validation: the full offline suite and 216 browser layout checks (three page
  types, nine languages, both themes, 320/390/768/1280px), plus keyboard
  disclosures, active sections, heading focus and section-link reloads.
  Evidence: `test-results/public-v60-20261129/`.

v60 includes the earlier unpublished v59 fixes. It adds no database or
collection behavior change. Production deployment and live Firebase validation
have not been performed. Runtime/cache version is v60; publish via the existing
protected release path.

## v61 About presentation (local, not deployed)

Remove the About updates section and its copy from all nine language bundles.
Project credits are a normal visible section with a heading and paragraphs.
The concise README now links to eight translations under `docs/readme/`, leaving
only the English entry at the repository root. All versions use the selected
five-player promotional poster and keep real game screenshots in a disclosure.
The packaging map preserves the former published Chinese README URL.
Local validation: offline suite and 36 About browser cases covering nine
languages, both themes and 320/1280px widths. Evidence is in
`test-results/about-v61-20261129/`. Runtime/cache version is v61.


## v62 public contact and original-game attribution (local, not deployed)

- Remove the additional screenshots disclosure from all nine README versions;
  retain the selected promotional poster and existing screenshot files.
- Add decorative envelope icons beside the public email on About, Privacy and
  Terms in all nine languages, including static publication without JavaScript.
- Credit Don Eskridge and Indie Boards & Cards in About and every README,
  with a verified official original-game product link. About offers a clear
  contact route for rights-holder content requests. Support copy describes
  maintenance funding and makes clear it grants no rights to the original game.
- Rules coverage describes selected unofficial adaptations and distinguishes
  source references from permission. Gameplay and expansion availability are
  unchanged; no authorisation or endorsement has been obtained by these edits.
- Validation: all offline checks, `git diff --check`, and 108 local browser cases
  (nine languages, two themes, 320/1280px, About/Privacy/Terms), plus static email
  links/icons with JavaScript disabled. No production Firebase requests were made.
  Browser screenshots: `test-results/contact-v62-20261129/`.

Runtime/cache version is v62. These changes are not deployed.

## v63 brand name, play expectation and sharing card

The owner authorized publication on 29 November 2026. Prose, titles, structured
data, invitations and READMEs use the PlayAvalonNow name; the header, footer and
loading-screen wordmark keep the original lettering at the owner's request.
The home page, lobby and invitation text now state that players talk at one
table or on their own call while the site deals roles and runs votes and Quests.
About adds a licensing/collaboration contact line. NOTICE states that the
PlayAvalonNow name, marks and domain are not MIT-licensed. The footer and
mobile menu no longer link GitHub; About, Privacy and Terms still do. The sharing
card is cropped from the README five-player poster. The operator source table
adds each source's same-session room-creation rate. No database rules, Firebase,
App Check, DNS or billing changes are part of this release. Runtime/cache version is v63.

## v64 creator credits, crawler-readable homepage and image descriptions

Every public page footer now carries a static, nine-language credit: game design
by Don Eskridge, published by Indie Boards & Cards, and PlayAvalonNow is an
unofficial fan project not affiliated with or endorsed by them. Named pages get it
from `AvalonShell.footer`; the homepage footer is injected at packaging time; the
legacy guide/policy sources carry it in their own footers. The homepage adds a
static English introduction, three steps, player counts, a short FAQ and the
disclaimer, readable without JavaScript. An early `.js` class hides that block
before first paint, so players still see only the v35 loading screen and the game
removes it on first render. The block uses the guide-page look (static brand header
without JS-only controls, cards, FAQ details); `<html>` defaults to the light theme
and the saved/system theme is now applied in `<head>`. The homepage now has one H1
and one main landmark.
Role, module and brand-mark images have localized descriptive alt text. Game
rules, engine, Firebase rules and the operator console logic are unchanged.
URLs, sitemap entries and hreflang families are unchanged. Not deployed.
Runtime/cache version is v64.

## v65 single Invite entry

The lobby room card now has one gold Invite button instead of Share, Copy link
and QR. It opens the existing invite sheet (title "Invite players"), which shows
the QR code with a "Scan to join this room" caption, the room code, Share and
Copy invite link. Share uses native sharing where available; otherwise it copies
the same localized title, description and link, so a pasted invitation (for
example in WhatsApp) keeps its description. Copy invite link copies only the
link. The manual link field now appears only after a copy fails. Closing the
sheet returns focus to Invite. Tapping the room code still copies the code. On phones the room code and Invite
sit side by side, and the "send the link" hint is now shown below them.
The host's Start game and Leave room buttons are now the same size: side by side
in equal columns on wider screens, stacked full width at 600px and below. New
labels are bundled in all nine languages. In the guide's "This game's roles" tab every
role card has the same height and its portrait fills the card. The
remove-player confirmation shows the avatar and name without a background box.
Game rules, engine, Firebase rules,
analytics event names and URLs are unchanged. Not deployed. Runtime/cache
version is v65.

## v66 operator dashboard: tables by room

The private dashboard groups games into tables by room (rematches together) with a
per-table time axis, game list and on-demand phase timelines. The overview leads
with tables played, players, visitors and seated visits, each with a trend line, a
per-room funnel and plain-language observations. Visits merge rotated anonymous IDs
within one tab; sources show joins; create/join paths are shown step by step.
Owner rooms are excluded from live counts and alerts, and quiet rooms are labelled
broken up, empty or possibly interrupted. Historical game details use participant
records. Phone layout: pinned section tabs, compact date controls, bottom-sheet
details. A time-zone choice (Malaysia or this device) moves dates and reporting
days; tables and live rooms are paged. A stylesheet comment that disabled several dashboard styles is fixed. New
labels in all nine languages.
Lobbies now expire by tier: 6 hours while only the host has been there (refreshed
while the host is present), 24 hours once someone joined or after a rematch; games in
progress keep 72 hours and finished games 24 hours. The privacy policy in all nine
languages states the tiers (last updated 30 November 2026). Firebase rules, reporters
and URLs are unchanged. The dashboard's minute refresh reads only the last day of
records and does a full reload every 30 minutes. Browser checks run with Playwright
outside the checkout: admin (36 cases), layout (126 cases), forms, traffic and the
five-browser multiplayer flow, which now also asserts the 6-hour and 24-hour lobby
tiers. Runtime/cache version is v66.

## v67 growth page and country coverage

The private dashboard adds a Growth & retention page: new players (no game in the
previous equally long window), returning players, an invite factor (invite-link seats
÷ rooms created) and P50/P75/P90 lobby waits for new rooms; a per-visit journey from
arrival to rematch; new-player retention by first game day (next day, 3 and 7 days,
incomplete periods shown as —); source-to-finished-game conversion; and a start-hour ×
country heatmap. Funnels mark their largest drop, the live strip counts countries, and
more than 20% unknown country raises an observation and an explanation on the
country page. The phase timeline is a single time axis coloured by phase with
rejected proposals marked, a per-quest table and the raw records folded below.
Dashboard scrollbars are hidden until an area scrolls or is pointed at. New labels in
all nine languages. Quest results are not recorded; that would need a rules change.
Public runtime: the country lookup waits 3 seconds instead of 1.5, and a failed or
unknown result is retried after 30 seconds instead of being reused for five minutes.
Collection scope, DNT/GPC handling and Firebase rules are unchanged. Browser checks
with Playwright were not run in this checkout. Runtime/cache version is v67.

## v68 dashboard chart fixes

Chart tooltips inside the table/room detail dialog now appear above it instead of
behind the modal layer. Table time-axis row numbers stay visible while a row is
hovered. Every quest in the phase track gets a boundary line, with its label
shortened to the bare number when quests sit close together. Proposal segments use
a colour distinct from the background in both themes, and the hovered phase is
outlined. Runtime/cache version is v68.

## v69 quest results

The host's public game summary now carries `results` (one `S`/`F` per resolved
quest, in order, at most five) and `fails` (the public fail-card count per resolved
quest, one digit each) on `monitor/rooms` and `monitor/games`. Team members and
every other quest detail stay out. The rules accept both fields only as optional,
well-formed strings of equal length, so older clients keep working. **Deploy the
rules before the client**: the previous rules reject unknown fields, and a client
that sends them would have every summary write refused. The dashboard shows ✓/✗
per quest in the game list and phase timeline and a per-quest fail rate under
game analysis. Only games started after release have results. Runtime/cache
version is v69.
