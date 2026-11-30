# Private operations dashboard

This dashboard is read-only. It shares Avalon's theme, typography and UI tokens,
but its route and application assets are packaged under a private path. The
public navigation, sitemap and service worker never contain that path.

## Private path and deployment

Run `node scripts/create-monitor-path.mjs` once locally. This creates a random
128-bit path in `.local/monitor-path.json`, ignored by Git. The command preserves
an existing path; it does not silently rotate it. Use `--show` to view it locally.
After `node scripts/prepare-site.mjs`, open that path on the local preview server.
Add `?demo=1&lang=zh` for synthetic data. **Demo mode only runs on loopback hosts**;
on a public origin the same parameter still requires sign-in.

For GitHub Pages, set the repository Actions secret `AVALON_MONITOR_PATH` to the
same path. The packaging step reads it without embedding it in workflows, source,
sitemaps or logs. For the separate Cloudflare build, supply the same environment
variable in its existing build environment. If no local configuration or variable
is supplied, packaging publishes **no operator page or operator-specific assets**.
Set the variable to `off` to explicitly omit the operator UI, including locally.
`/admin/` is no longer published, and does not redirect to the private path.

A hidden URL reduces discovery; it is not an authentication secret or a promise
of invisibility. Hosting artifacts, browser history or a shared link may expose
it. Do not share the URL in public issues. No standalone private deployment,
edge access product, new origin or billing change is configured by this feature.

## Restrict access to the owner

1. Review the monitoring disclosures in `site/language/policy-copy.js`.
2. Enable Google sign-in in the existing Firebase project if needed, using only
   confirmed existing origins. Keep App Check and Spark settings unchanged.
3. Sign in once at the private path to create the separate operator identity.
4. From a trusted environment using application-default credentials and the
   Firebase Admin SDK, select the **exact owner's UID**, preserve other claims,
   grant `admin: true`, and store that UID at `monitorAccess/owner`:

   ```js
   const user = await auth.getUser(ownerUid);
   await auth.setCustomUserClaims(ownerUid, {...user.customClaims, admin: true});
   await database.ref('monitorAccess/owner').set(ownerUid);
   ```

   Never identify the owner from a display name alone. The browser cannot read
   or write this owner setting. An admin claim on a different account does not
   grant dashboard access. An unset owner denies aggregate access to everyone.
5. Follow the release procedure to publish normal database rules and the site;
   do not deploy the emergency rules. Sign out/in to refresh claims, then test
   both the designated account and another signed-in account. Test gameplay in
   temporary rooms only and clean them up. Local previews and the emulator do
   not prove production Google-provider, App Check or identity configuration.

The named Firebase app uses session persistence, leaving the game's anonymous
identity separate. No service-account key, owner email or owner UID is shipped
in browser code. To revoke access, remove the owner setting and revoke the claim
from trusted tooling. Revocation is enforced by database rules, not a hidden UI.
No publishing, provider change, owner selection or claim grant happens merely
by adding these files.

## Collection and metric definitions

- `monitor/rooms/<code>`: up to 100 recently updated compact room summaries for
  the live view. The dashboard subscribes to those rooms' presence and host ID
  in memory only. Active means unexpired with at least one online identity.
  Anonymous browser identities are deduplicated, not interpreted as real people.
- `monitor/games/<code>_<gid>`: start/end summaries. Completed records are immutable
  to game clients. Public enabled rule/module flags and client version are saved;
  no player identities, names, roles assigned to players, actions or keys are saved.
- `monitor/lobbies/<code>_<lobbyStarted>`: one waiting lobby per initial creation
  or rematch. Stores first observed readiness, start/end milestones, peak seats
  and the previous game ID for an observed rematch. The existing room creation
  time stays intact; rematches get a new lobby timestamp. A legacy client without
  that timestamp falls back to room creation and may merge its old rematches.
- `monitor/timeline/<code>/<gid>/<step>`: immutable observed public phase, server
  timestamp, quest index and attempt. Read only on opening details, latest 200
  events at most. Does not contain votes, quest cards, team members or private
  identities. Observation time can lag the real event. Host refresh/offline time
  and older clients can leave gaps.
- `monitor/health/<code>`: cumulative host-client read/write failure and reconnect
  counts, latest reporting version/time. No raw errors, stack traces, IPs,
  fingerprints, URLs or player IDs. No health report means unknown coverage,
  not proof that all clients are healthy. Counts cover up to 100 recent reporting
  rooms, outside the history date filter. Host versions use listed live rooms.

History is queried over today / 7 / 30 calendar days in `Asia/Kuala_Lumpur`,
500 records per page. Use **Load more history** to fetch older pages of both games
and lobbies. Shared timestamps use the record key as a cursor tie-breaker. Until
all pages are loaded, every figure is explicitly a partial count. “All reported
records loaded” means the query range is exhausted, not that client reporting
was infallible. Visible dashboards refresh the same loaded history depth every minute and on
return to the tab. Date drafts and open details pause automatic refresh. Manual
Refresh remains available. Temporary refresh failures retain the prior data and
show a warning; revoked permissions clear it.

Start/completion charts group games by **start day**; completed bars show the
completed subset of that day's starts. Completion ratios include still-running
games in their denominator. The funnel is a separate cohort of lobbies **created
in the selected period**, including rematches. “Ready” is the first observation
of at least five seats, not proof that a valid role configuration was available.
Wait and game duration medians exclude missing timestamps. Good win rate uses
known completed results and displays its denominator. Module rows overlap and
are descriptive samples, not evidence that a module causes a particular win rate.

Rematch ratio links completed games in the selected start cohort to an observed
successor lobby by room and previous game ID. It is incomplete at history-window
edges and while additional lobby pages remain unloaded; it is not user retention.

“Possibly interrupted” means unended, no listed presence and no summary update
for 30 minutes. Long phase duration (20 minutes), host absence and old summaries
are attention signals, not confirmed faults or abandonment. Dashboard connection
state is shown separately. There is no automatic game mutation or intervention.

## Trust, retention and verification

All telemetry is best-effort and host-reported. A host can falsify reports;
network failures, closed tabs and legacy clients can omit them. No server event
processor or historical backfill is introduced. Collection failure never blocks
gameplay. Preserved milestones and deterministic event keys reduce duplicates.

Room expiry does not delete monitoring history. Review Spark usage and remove
old game/lobby/timeline/health records with trusted maintenance tooling according
to an owner-selected retention policy. Remove obsolete room summaries separately;
do not delete live player rooms. No scheduled cloud function or paid dependency
is introduced. The service worker only handles known public navigation/assets;
the private page and its assets bypass it. Monitoring data is not written to
localStorage; only the existing theme preference is stored there.

Game summaries also carry `results` (`S`/`F` per resolved quest) and `fails` (public fail-card counts, one digit per quest) from v69; both are optional in the rules and must have equal length.

Run `node tests/run-all.mjs` for dependency-free offline tests. Optional browser
checks use `tests/browser/admin.cjs` with the configured local path and Playwright;
see the browser test README. Real database rules checks use
`tests/emulator/monitor.cjs` against a local `demo-avalon-monitor` emulator on 9009,
with `MONITOR_TEST_MODULES` pointing to optional Firebase test SDKs. They exercise
actual shipped reporting, server timestamps, owner restrictions, pagination
bounds, validation, host handoff and immutable results/timeline events. They do
not access production.

## Visits and clicks

`site/assets/js/traffic.js` reports first-party traffic only on the two existing
allowed production hosts, for the game home and canonical guide/about/privacy/
terms pages. Localhost, development pages, private operator routes and legacy
redirect pages are excluded. Do Not Track or Global Privacy Control disables
this collector. No GA, ad SDK, new analytics account, billing upgrade or new
authorized origin is introduced.

On the game home it binds to the existing anonymous Firebase connection. Public
content pages load the same vendored SDKs and App Check dynamically before using
Firebase Authentication/Database. The default Auth instance preserves the
browser's existing anonymous identity; it never uses the named operator app.
Public content stays functional if authentication, App Check or collection fails.

`monitor/traffic/<uid>_<day>_<sid>` stores daily counters per anonymous identity
and tab session. It includes a UID to enforce write ownership, random 24-hex tab
ID, page/category counters, entry language, coarse source category and broad
viewport size. It excludes raw URLs, query strings, hashes, raw referrers, search
terms, IPs, user agents, text input, private actions and assigned roles. Other
visitors cannot read these records. Only the designated owner can list a bounded
page of records; each writer can transact its own record. Counts are nondecreasing integers, capped at 10,000 per counter/session/day;
unknown fields are rejected. These are client reports and can be falsified.

The tab ID lives in sessionStorage and rotates after 30 minutes without a
recorded page/click/action. Blocked storage falls back to an in-memory ID for
that page. Firebase's own authentication persistence is separate. Records remain
until maintenance deletion. Page views count public document loads, refreshes
and BFCache restorations; SPA game phases are not page views. A session is a tab
activity interval, **not a unique person**. Cross-day records for the same
identity and tab ID are deduplicated in session totals.

Predefined navigation/button clicks are separate from successful game events
(room creation/join, start, completion, rematch and invite shared). Keyboard paths
that do not activate a button can produce a successful event without a click.
In-page guide anchors are not counted as opening another guide. Source groups
are direct, internal, search, social and other; the original referring URL is
never uploaded. Screen groups describe viewport size, not detected hardware.

History refresh/pagination now includes visits, games and lobbies, up to 500
records per collection per page. Coverage reflects **all three** collections.
The traffic pane shows views, sessions, engaged-session share, and the subset of
home-view sessions that reported room creation. Click rankings show total clicks
and unique triggering sessions with a session denominator. This is descriptive
within the loaded reporting window, not causal attribution or exact visitors.

Reporting is best-effort, batched and never blocks navigation. Offline pages,
script blockers, privacy settings and rapid exits can drop reports. There is no
historical backfill or bounce/time-on-page claim. Collection starts after this
site and the corresponding rules are deployed. Review the updated nine-language
privacy disclosures before release. The private path and owner setup remain as
described above.

## Country/region reporting and date filters

The language picker uses the same flag prefixes as the player UI. These flags
indicate language choices only. The operator UI no longer shows website version
distribution; its runtime version fields remain internal diagnostic metadata.
Party-size reporting shows explicit 5–10-player game labels, game counts and
shares. It does not present seat sizes as concurrent-player numbers.

Quick presets and custom start/end dates share the Malaysia calendar. Custom
ends include the full selected day, capped at now for today. Apply updates all
history collections together; editing dates does not silently apply them.
Refresh keeps the applied custom interval, or updates a still-active quick
preset to the current calendar day. Reversed, invalid or future dates are
rejected without discarding the existing report. Requests are bounded to 500
records per collection per page, with a ten-year UI range guard; longer chart
intervals aggregate into labeled multi-day buckets. Live presence is independent
of historical date filters.

### Endpoint and activation

`config/wrangler.jsonc` now references `worker/index.mjs` with the existing assets
bound as `ASSETS`. Only `/api/region` runs the Worker first; normal static URLs
retain asset-first serving and the existing 404 behavior. The endpoint accepts
GET/HEAD, rejects cross-origin Origin headers, and returns only `{country,source}`
from **trusted `request.cf.country`**, never a client-supplied header, query,
interface language, raw IP, city or coordinates. Responses are `private, no-store`.
The Worker does not log or persist requests or add a database/service binding.

The client requests only the confirmed same-origin path in `site/config/region.js`,
with credentials omitted, no referrer, no caching and a 3-second timeout. A known
country is shared in memory for five minutes; a failed or unknown lookup is retried
after 30 seconds, so a later report can upgrade an unknown record. DNT/GPC, development/preview hosts, missing
metadata and failures return `ZZ`; game/network operations never await geography.

The production game and this same-origin API now run on the existing Cloudflare
Worker. Keep the main catch-all route, proxied primary DNS, exact operator custom
domain and both build/runtime private-path settings during future deployments.
The earlier API-only route configuration is obsolete. GitHub Pages remains a
separate legacy publication and cannot execute this endpoint.

Verify a real same-origin request yields country-only JSON with no-store headers,
then test the authorized/unauthorized Firebase reads and temporary players from
different connections. The documented local checks and Worker dry-run are not
proof of production route activation or geolocation accuracy.

### Separate attribution and coverage

- Visit sessions carry their first identified `country`. Cross-day session totals
  use the first known country among loaded records. The country view separately
  lists sessions, page views and clicks; it does not infer nationality.
- Each seated browser reports **its own** country under `monitor/audience` for
  the current lobby/game. A host never assigns its country to all participants.
  Live country counts use only currently connected IDs and deduplicate IDs
  appearing transiently in multiple rooms. Departed lobby records are ignored.
- Each actual game participant also reports under `monitor/participants`, indexed
  by game `started` timestamp. A known first-game country cannot be changed by
  the client; `ZZ` may be upgraded when lookup later succeeds. The game-country
  report joins these records to the loaded games and counts **player-seats**.
  The same player in two games counts twice. Missing/legacy/unreported seats stay
  unknown. Opening a game detail also reads at most ten country-only audience
  records; it never reads private roles or actions.
- All four history collections (visits, games, lobbies, participant origins)
  contribute to partial-coverage status and pagination. Record counts are not
  counts of identified people. Known coverage and unknown rows stay visible.

These remain client-reported analytics, not verified identity/location evidence.
VPNs, proxies, connection changes, old clients, opt-outs and unavailable routes
can change coverage or apparent country. No historical country backfill is
possible from previously stored interface language. Region metadata is limited
to a country code linked to the existing anonymous identity/session/game IDs;
only the designated operator can read aggregate countries.

Review the updated nine-language privacy notice before release. Country audience
and participant records remain until trusted maintenance deletion, separately
from room expiry; include them when pruning old traffic/game history.

References: [Cloudflare request metadata](https://developers.cloudflare.com/workers/runtime-apis/request/)
and [selective Worker-first asset routing](https://developers.cloudflare.com/workers/static-assets/binding/).

## Operator hostname (v53)

The owner selected `maskman.playavalonnow.com`. It is attached to the existing
Worker as a managed custom domain. v53 serves the operator document at its root
through an internal asset rewrite, so the browser address stays on this hostname.
The runtime secret `AVALON_MONITOR_PATH` must match the private publication path;
missing configuration fails closed. Shared styles, fonts and vendored SDKs retain
their existing asset URLs. Operator responses are no-store and noindex, robots
disallows crawling, HTTP upgrades to HTTPS, and unknown operator paths return 404.

The initial `Private operations shortcut` Single Redirect must be disabled when
v53 is activated; keeping it enabled would redirect before the Worker runs. Keep
the disabled rule available as a rollback entry. The existing primary private
link remains usable, and only the confirmed operator hostname is added to Firebase
authorized domains, the browser key referrers and the client App Check allowlist.
The reCAPTCHA parent-domain registration already covers this subdomain. No App
Check enforcement, score threshold, administrator binding or billing is changed.
Keep the custom domain and Worker-first path configuration when redeploying.

## Surviving historical records and delivery retries

Client reports start only when a reporting-capable host is running. Old tabs can
continue playing without telemetry after publication. A trusted maintenance pass
can recover a surviving latest-game snapshot with `recoverGameSummary` from
`scripts/recover-monitor-records.mjs`. It accepts only validated public game
metadata, retains actual start times, marks unknown client version as `0`, and
leaves absent end times at `0`. Expiry is never treated as an observed end time.
Recovered records do not invent participant countries, lobby milestones, phase
observations or earlier games already overwritten by rematches. Recovery writes
are insert-only with an ETag check and are verified after writing.

Host telemetry retries failed summaries up to three times even without another
room event, and drops stale queued work when host ownership changes. Reporting
remains best effort; no loaded report means unknown collection coverage, not
proof that no one played. Refresh pre-reporting clients when practical.


## v54 delivery recovery

Pending public host summaries are stored in a bounded (40 items, at most 24 hours)
`sessionStorage` outbox for the current tab. Raw room snapshots, player names,
roles, actions and keys are never persisted there. Replay starts only after a
fresh snapshot confirms the same authenticated host for that room; expired or
transferred work is discarded. Successful items are removed. Storage refusal
falls back to memory. Closing the tab, old clients and unavailable services can
still cause missing reports; this is not a server event log.

Visit/click batches retry at most three times with backoff; returning online can
resume a deferred in-memory batch. These reports remain best effort, not an
exactly-once billing or verified visitor system. No missing country or historical
end time is inferred. Retention and external alerting require an explicitly
selected policy/channel; do not silently delete history or add paid services.


The owner selected retaining all monitoring history on 29 November 2026; there
is no automatic deletion job. Hourly Codex checks were configured for the public
game, operator entry/assets, www redirect and country API. The read-only probe is
`node scripts/check-operations.mjs`. It retries transient failures up to three
times and needs no credentials or player data. Codex scheduling depends on the
client being able to run; this is not an independent always-on uptime service.
The owner paused these hourly checks on 29 November 2026. Run the probe on
demand, and after each release run `node scripts/check-public-site.mjs`.


## v56 data-quality labels and owner opt-out

The dashboard no longer lets recovered or legacy records contradict the funnel.
Games in the period whose lobby record was never loaded (no lobby with the same
room code and game ID) are excluded from the funnel and counted in a note below
it. Recovered records (client version `0`) carry a "Recovered" label in recent
games. A finished game without a valid end time shows "Not recorded" instead of
a dash, and the median-duration card states how many were left out. Durations are
never inferred. For new reports, the host client records the server time as the
end time when a finished game has no valid end time from its own clock.

The owner can stop their own browsers from reporting visits and clicks by opening
`https://playavalonnow.com/?internal=on` once in each browser (links are in the
"Visits and clicks" pane). This stores `lwav.internal=1` in that origin's
`localStorage` and removes the parameter from the address bar. `?internal=off`
removes the mark. Marked browsers send no traffic records at all; nothing about
the mark is uploaded. Game summaries are still reported, because the owner may host
real games. The mark is lost when site data is cleared, and private windows need
it again. Existing records from before the mark are not changed.

### More v56 views

- **Period comparison.** History loads the selected period plus the same number
  of days before it. Overview and visit cards show the change against that
  previous window only when nothing is left unloaded; a previous value of zero
  is labelled instead of shown as an infinite rise.
- **Owner-hosted games.** A host browser marked with `?internal=on` adds
  `internal: true` to its room, lobby and game summaries. These are excluded
  from every figure and counted in the coverage line. Unmarked hosts never send
  the field.
- **Lobbies that never started.** Lobbies in the period with no start and no
  update for 30 minutes, grouped by peak seated count (5 = five or more).
- **Where unfinished games stopped.** Game summaries now also update when the
  public phase changes. Games idle for two hours are grouped by their last
  phase. Summaries from older clients hold only their first observed phase.
- **Visitors and returns.** Distinct anonymous browsers in the period, and those
  seen on two or more days. Cleared site data or another device counts as new.
- **Interface language.** Version distribution stays out of the operator UI;
  versions appear only as a column of the page-error table, to identify a faulty release.
- **Invite source.** A first visit whose address carries a room code in the hash
  is classified as `invite` (same-site navigation stays `internal`).
- **Page errors** (`monitor/errors/<uid>_<day>_<version>_<kind>_<screen>`).
  Public pages count unhandled script errors from same-origin files and
  unhandled promise rejections, at most five per page load, honouring Do Not
  Track/GPC and the owner mark. Only the anonymous ID, day, asset version, kind,
  screen size and count are stored. No message, stack, URL or input is kept.
  Rules allow own-record increments of at most five and owner-only list reads.
  Until these rules are published, the dashboard shows that error counts are
  unavailable instead of failing.
- Live rooms hide the date controls, and alerts are merged per room. Ratios over
  fewer than ten items are dimmed and labelled as a small sample.


## v66 tables by room and decision views

The operator dashboard now reads the existing records differently; no reporter,
Firebase rule or stored field changed.

- **Tables.** Games with the same room code and room creation time form one
  table, so rematches stay together. A table shows its games, distinct players,
  play time, average game, the break between games, good/evil results as a dot
  strip and its rule set. Opening it shows a time axis of every game and a row per
  game (start, duration, quests reached, result, break); each row can load that
  game's public phase timeline once. Table origins count distinct players from
  `monitor/participants`; seats nobody reported stay unknown. A historical game's
  detail now uses its participant records instead of the room's current audience.
- **Overview.** Figures are tables played (with games per table), players (distinct
  reported anonymous IDs plus each table's unreported seats) and seats, visitors,
  and the share of visits that created or joined a room. Each figure has a
  seven-day line. When the previous window has no data the card says so instead of
  "previous 0".
- **Room funnel.** Each room code in the period counts once: created, a second
  player joined (peak ≥ 2), five seated, started, finished, played twice or more.
  Rematch lobbies no longer count as new rooms. Lobbies without a recorded peak are
  treated as one player unless they reached five.
- **Worth noticing.** Short sentences built only from loaded figures: rooms where
  the host stayed alone, games per table, invites shared and invite-link joins,
  join submissions and seated visits, and hosts reconnecting five or more times per
  hour of play (health counts are cumulative per room, divided by the table's span).
- **Visits.** A tab session (`sid`) counts once even when its anonymous ID rotated,
  and browsers sharing a tab session count as one browser. Sources show joins as
  well as room creations. Create and join paths show visits reaching each step;
  invite links can join without the first two steps.
- **Live rooms and alerts.** Rooms from the owner's marked browser are hidden from
  live counts, the room list (with a note of how many) and alerts. A quiet lobby
  after finished games is "Table broke up", a quiet lobby that never had a second
  player is "Empty room", and only an unfinished game nobody is connected to stays
  "Possibly interrupted". Alerts list possible interruptions, hosts offline, stalled
  phases and lobbies where players left before starting.
- **Layout.** Date fields appear only for a custom range; the toolbar states that
  times are Malaysia time (UTC+8). On phones the section tabs stay pinned while
  scrolling and details open as a bottom sheet. A broken stylesheet comment that had
  disabled the country-label, origin-badge and party-size styles is fixed.

- **Time zone.** A toolbar choice switches dates, times and reporting days between
  Malaysia time (default) and this device's zone; the choice is kept in
  `localStorage` (`lwav.opsZone`). Games and lobbies use their exact timestamps.
  Visit records are stored per Malaysia day, so in another zone each record moves to
  the day of its `firstAt` (its first activity that Malaysia day) and the query reads
  one extra day either side. Page-error counts keep their Malaysia day. Daylight
  saving and half-hour offsets are handled; an unknown zone falls back to Malaysia.
- **Live rooms in use.** The live list shows waiting, playing, possibly interrupted
  and left-before-starting rooms by default; broken-up tables and empty rooms fold into
  one line with a "Show all" action, and stay reachable under All rooms until their
  expiry marker passes. Each row
  shows when the room expires. The game itself does not delete rooms on a schedule:
  an expired room is removed when its host opens it again, or by maintenance.
- **Lobby expiry tiers (game change).** A new room's lobby expires 6 hours after its
  host was last there; the host client slides the marker while it is open and rewrites
  it only when it drifts 15 minutes from its tier, at most once a minute. Once anyone
  else sits down (or after a rematch) the lobby carries `joined: 1` and 24 hours. A
  started game keeps 72 hours and a finished game 24 hours. Lobbies opened by older
  clients keep 72 hours until a current host returns. Rules are unchanged; deletion
  still happens when the host reopens an expired room, or by maintenance.
- **Lighter automatic refresh.** The minute refresh no longer re-downloads every loaded
  page. Within the same reporting days it re-reads only records from the last day (two
  days for day-keyed visit and error records), capped at 500 per collection, and merges
  them into what is loaded. A full reload still runs every 30 minutes, when the day
  changes, on Refresh, or when the range or time zone changes. Hidden tabs do not
  refresh. Records deleted by maintenance disappear at the next full reload.
- **Paging.** Tables show 12 per page and live rooms 20 per page, with previous/next
  controls; filters return to the first page. Loading older history beyond 500
  records per collection still uses "Load more history".
- **Detail polish.** Long labels wrap inside cards in all nine languages, table cards
  put games and players first with play time below, and on phones a table's game
  list becomes labelled cards.

Owner visits recorded before a browser was marked with `?internal=on` remain in the
history; they cannot be identified afterwards and still count as visitors.
