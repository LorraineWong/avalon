# Architecture

Avalon Online serves a static game UI: one player's browser (the host) runs the game engine, and Firebase Realtime Database relays state between browsers. The existing Cloudflare Worker serves the production static assets and a country-only connection metadata endpoint. It never runs the game engine or stores game state. The private operator hostname uses an internal asset rewrite on that same Worker.

```text
Player browsers
  ├─ static UI + host-side game engine (site/assets/js/app.js)
  ├─ Firebase Anonymous Authentication
  ├─ per-player ECDH key pair in localStorage
  └─ encrypted role and action payloads
              │
              ▼
Firebase Realtime Database
  ├─ public game state
  ├─ player seats and presence
  └─ encrypted private payloads
```

## Files

| File                                                             | Used by                                                                                                           | Purpose                                                                                                                                        |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `site/index.html`                                                | game                                                                                                              | Document shell and metadata.                                                                                                                   |
| `site/assets/js/app.js`                                          | game                                                                                                              | Everything at runtime: i18n, rules, crypto, networking, host engine, rendering, events.                                                        |
| `site/language/locales.js`                                       | every page                                                                                                        | Static translations for the nine supported languages (`window.AvalonLocales`). See [LOCALIZATION.md](LOCALIZATION.md).                        |
| `site/assets/css/style.css`                                      | game                                                                                                              | Layout and components for the game.                                                                                                            |
| `site/assets/css/theme.css`                                      | every page                                                                                                        | Light and dark semantic colour tokens and theme overrides.                                                                                     |
| `site/assets/js/site-shell.js`, `site/assets/css/site-shell.css` | every page                                                                                                        | Shared header, footer, language and theme controls (`window.AvalonShell`).                                                                     |
| `site/assets/js/project.js`                                      | every page                                                                                                        | Nine-language project story, contact links and optional external support URL; no payment SDK or donor storage.                                |
| `site/assets/css/landing.css`, `site/assets/js/public-ui.js`     | guide pages (`en/`, `zh-cn/`, `zh-tw/`, `ru/`, `es/`, `pt/`, `vi/`), `privacy/`, `unofficial-notice/`, `support/` | Styles, navigation, and language preference for the static content pages.                                                                      |
| `site/pwa/service-worker.js`                                     | game                                                                                                              | Offline shell cache for the installable web app.                                                                                               |
| `firebase/database.rules.json`                                   | Firebase                                                                                                          | Realtime Database security rules. `emergency-deny-all.rules.json` is a standby file that blocks all client access during an incident. |
| `site/vendor/`                                                   | game                                                                                                              | Firebase compat SDK and QRCode.js.                                                                                                             |

`site/language/game-base.js` supplies the unchanged English/Chinese message and role dictionaries before the game loads. `site/assets/js/app.js` is organised in banner-commented sections, in this order: i18n, Rules, Utils, Crypto, Identity, Network, App state, Boot, Room actions, Host engine, Rendering, Overlays, Events.

## Database layout

Everything for a room lives under `rooms/<CODE>`. Each document is stored as a JSON string in a `j` field so arrays and nulls round-trip exactly.

| Path                  | Writer                        | Content                                                                                                      |
| --------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `game` → `{host, j}`  | host                          | Public game state. `host` is duplicated outside `j` so security rules can read it.                           |
| `seats/<uid>` → `{j}` | that player (host may remove) | `pid`, `nick`, `pub` (ECDH public key), `joined`, `act` (encrypted action), plus `reaction`, `draftTeam` and client `capabilities`. |
| `sec/<uid>` → `{j}`   | host                          | That player's role data, encrypted to their public key.                                                      |
| `sec/master` → `{j}`  | host                          | The full role and allegiance map, encrypted to the host's own public key.                                    |
| `sec/<other>` → `{j}` | host                          | Private results such as loyalty checks, encrypted to the viewer.                                             |
| `online/<uid>`        | that player                   | Server timestamp, removed by `onDisconnect`.                                                                 |

The rules accept writes to `seats`, `sec`, and `online` only while the room's `game` record exists, so a client cannot leave orphan data under an unused room code. Old-record cleanup remains possible without `game` for a player’s own seat/presence. Host-authorised seat/secret operations still depend on the host identity stored in `game`; there is no blanket permission for a host to delete every other player’s presence.

### Public game state

Fields in `game.j` that matter most:

- `status` — `lobby`, `play`, or `end`.
- `gid` — random id for the current game; a rematch gets a new one.
- `phase` and `step` — current phase and a unique string for the current decision (for example `<gid>:propose:0:1`).
- `order`, `pubs`, `nicks`, `n` — seating, public keys, and names frozen at game start.
- `q`, `att`, `leader`, `team`, `quests`, `rounds` — quest index, proposal attempt, and history.
- `settings`, `lady`, `lancelot`, `excaliburHolder`, `revealed`, `events` — optional modules and public events. `lancelot` contains drawn cards only; the future deck and its history offset live in the encrypted host master payload.
- `expires` — expiry marker: 6 hours for a lobby only its host has joined (refreshed while
  the host is there), 24 hours once anyone else joined or after a rematch, 72 hours for a
  game in progress and 24 hours after a game ends. `joined: 1` records that a second
  player sat down in this lobby.
- `roles`, `winner`, `reason` — filled in only when the game ends.

### Phases

```text
lobby ──start──▶ [loyalty] ─▶ propose ─▶ vote ─▶ quest ─▶ [excalibur] ─▶ [lady] ─┐
                                 ▲          │ rejected                            │
                                 └──────────┴─────────────────────────────────────┘
                         three successes ─▶ [recruit] ─▶ assassin ─▶ end
```

Phases in brackets occur only when the matching role or module is enabled. Three failed quests or five consecutive rejections go straight to `end`.

## How a turn works

1. A player decides (vote, quest card, pick). The client encrypts `{v}` to `game.hostPub` and writes it to its own seat as `act: {k: step, box}`.
2. The host's client sees the seat change, and `hostTick()` runs `computeNext()`. When every required action for the current `step` has arrived, the host decrypts them and publishes the next `game` document.
3. Every client re-renders from the new state. Stale actions are ignored because their `k` no longer matches `step`.

## Encryption

- Each browser generates an ECDH P-256 key pair bound to its anonymous Firebase uid. The private key stays in `localStorage`.
- To encrypt, the sender creates an ephemeral ECDH key pair, derives an AES-GCM 256 key against the recipient's public key, and stores `{e, iv, ct}`.
- At game start the host deals roles, encrypts one `sec/<uid>` per player plus `sec/master` to itself, then commits these payloads and the public game in one multi-path update. Switching-Lancelot draws also commit changed private roles, encrypted recovery data and public draw history together. The host master includes the future Lancelot deck when that variant is enabled, so refresh and explicit handoff preserve it without publishing future cards.

### Host handoff

The host re-encrypts the master role map to the successor's public key and commits `sec/master` together with the new `game.host` in one multi-path `update`, so a dropped connection cannot leave half a transfer. Clients advertise private-deck support in their seat; refreshed clients merge that marker into legacy seats. When a private Lancelot deck is active, the host asks an older successor to refresh before handoff. If the host disappears without handing off, nobody else holds the key; the original host must reopen the room link. In the lobby, a departing host simply passes `host` to the next player because no secrets exist yet.

## Browser storage

All keys are prefixed `lwav.`: the identity key pair, nickname, language, theme, last room, and per-game private state such as notes. Notes never leave the browser.

## Returning on a new device

A player's seat is bound to the browser's anonymous identity. If they reopen a game
in another browser, they appear as a visitor and can ask for an offline seat: their
new `seats/<uid>` record carries `claim: <old uid>`. Only the host can approve. The
host replaces the old id with the new one throughout the public game record and its
encrypted master payload, re-encrypts that seat's role (and any Cleric or Lady of
the Lake results, which the master payload keeps as `startChecks` and `views`) to
the new key, and removes the old seat in one atomic update. Between games, a seated
player can also take over as host after the host has been offline for 30 seconds.

## Room expiry

Expiry is enforced by the host client, not the database: when the host reconnects to a room whose `expires` has passed, it deletes the room. Rooms whose host never returns are removed later by scheduled cleanup.

## Publication and attestation

Source layout is described in [maintenance](MAINTENANCE.md).
`scripts/prepare-site.mjs` copies an explicit source-to-URL map into `dist/`;
GitHub Pages and Workers deploy that directory. There is no runtime build.

After Firebase initialization and before accessing Authentication or Realtime
Database, `site/assets/js/app-check.js` activates the Enterprise provider using
the public settings in `site/config/app-check.js`. Local fake-backend previews
do not request production attestation. No debug tokens are published.
Provider registration, client token validity and backend enforcement are
separate operational states; report each accurately.

## Private operations monitoring

`site/assets/js/monitor.js` reports allowlisted room/game/lobby summaries,
observed public phase changes, enabled public configurations and host error
counters under `monitor/`. No private payloads or player identities are copied.
Reports remain best-effort client observations, not trusted server analytics.
The operator UI uses a separate named Firebase app and Google sign-in. Rules
require both an admin claim and the single UID at `monitorAccess/owner` for
aggregate access. Hosts retain transactional access to their own reports.

The private operator route is supplied at packaging time via ignored local
configuration or `AVALON_MONITOR_PATH`. Its page and assets are omitted when the
path is unset. The service worker never embeds or caches this route. Synthetic
mode is restricted to loopback hosts. History is paginated with explicit
coverage. Operator enablement and access setup are maintained privately.

Public page/click statistics use `traffic.js`, shared public Firebase identifiers
in `site/config/firebase.js`, and owner-restricted `monitor/traffic` records.
The collector binds to the game's existing anonymous connection or initializes
the same default app on canonical public content pages, after App Check. It
excludes private/dev/redirect routes and respects DNT/GPC. Session-level counters
are allowlisted and never include raw page URLs, referrers or player input.
See [analytics](ANALYTICS.md) for what is collected.

The optional `worker/index.mjs` endpoint `/api/region` reads only Cloudflare's
`request.cf.country`, normalizes it to ISO alpha-2 (or `ZZ`), and returns no-store
JSON. Static assets stay asset-first; only that exact API route is worker-first.
GitHub Pages alone cannot execute this endpoint. Deployment must route the API
on the confirmed same origin before country data can be identified there. The
client never guesses geography from interface language or requests GPS/IP lookup.

Private country reporting has separate paths: `monitor/audience/<code>/<scope>/
<uid>` for each participant's current connection, and `monitor/participants/
<code>_<gid>_<uid>` for each participant's first known game origin. Players can
write/read only their own country entries; aggregate reads require the single
operator identity. Online distributions filter by current presence; game
distributions count seats, not distinct people. Old or unavailable reports
remain unknown. The same shared country-code allowlist is used by the Worker,
client and dashboard.

## Player feedback

`site/assets/js/feedback.js` (copy in `site/language/feedback-copy.js`) renders a
rating card below the game-over result for seated players and a feedback dialog
opened from it or from the About page. Nothing is written until the player
presses Send. One multi-path update writes `feedback/<push id>` and the sender's
`feedbackGate/<uid>` marker with the same server timestamp; the rules require
both, refuse edits after sending, accept only allowlisted fields and limit how
often one anonymous account can send. Name and email are optional; the device
field is the player's own choice of phone, tablet or desktop (pre-selected from
the screen size, and clearable). One optional picture is re-encoded in the
browser as a JPEG data URL under 190,000 characters and written in the same
update to `feedbackImage/<id>`; the record carries `image: true`, the rules only
accept the picture together with a new record that says so, and the dashboard
loads it only when the owner asks. It lives in the database rather than Cloud
Storage because Storage is not available on the free plan.

Only the owner identity (the same check as `monitor/`) can read `feedback` and
`feedbackImage`, mark items in `feedbackDone/<id>` or delete them, from the operator dashboard's
Feedback panel. Feedback text is shown as written and never translated. Content
pages reuse the traffic collector's anonymous connection via
`AvalonTraffic.connect()`; the game page reuses its own. `dev/ui-preview.html`
replaces the transport with an in-memory list (`window.__previewFeedback`).
`tests/emulator/feedback.cjs` checks the rules against the database emulator.
Publish the database rules before the client: without them, sending fails and
the dashboard reports the panel as unavailable.


## Page error diagnostics

Public-page error diagnostics in `monitor/errors` use only the page category,
an allowlisted site-script label, bounded line/column numbers and a standard
error-class label. A `diagnostic` label is part of the counter key so different
locations never merge. Legacy counter keys remain accepted and are shown as
having no recorded location; unavailable source information is shown as unknown.
Messages, raw stacks, URLs, query strings and player input are not stored.
The five-error limit per page load, privacy-signal opt-out and owner-only
dashboard reads still apply. Publish the updated database rules before the
client; existing historical counts cannot be retroactively located.

## Optional player accounts

`account-model.js` normalizes completed-game summaries and a profile with a nickname,
language, optional self-selected country/region, gender, birthday and an
allowlisted avatar. Birthdays use validated calendar dates and reject future
dates. History uses eight records per page within the existing 50-record limit.
`account.js` manages device storage and a separate
`avalon-player-account` Firebase app for Google sign-in. Signing in or out does
not replace the game's anonymous uid, seat or encryption key. Account copy is
shared across nine locales in `account-copy.js`; `account.css` uses the shared
theme tokens.

The account center uses a full-page `?view=account` view with browser history
navigation. It keeps the room connection and hash intact while hiding the game
view; returning does not reload or replace the game identity. Guests see only
sign-in information. Game History, Profile Settings and avatar selection
appear after account authentication. Avatar selection uses bundled role artwork
and does not change a player's game role. Private account views carry a temporary
`noindex` directive; database permissions remain the access boundary.

Older device records upload only after an explicit action: Game History lists
how many guest games on this device are not yet in the account and offers to add
them. The end-game save invitation signs in from the room without leaving it and
records an explicit intent for that game only; after sign-in and cloud access
are ready, it saves that one record. The home card asks for sign-in or guest play
first (`AvalonAccounts.home()` returns `gate`, `guest` or `signed`); the guest
choice is kept in `sessionStorage`. Normal sign-in does not import
older device history. A failed save offers an explicit retry. Future completed
games sync while signed in; history keeps the latest 50 records. Summaries
contain the room code, times, public game nicknames of participants, the player's
own role and public rounds, without other players' account identities, private
notes or hidden roles. Nicknames are snapshots; later profile edits do not rewrite
completed games. Profile nickname changes apply to the next room. Country is
optional and manually selected; no geolocation or audience aggregation runs. Cloud access requires owner-scoped
database permissions; unavailable access is shown as an error and never as a
successful save. The offline preview substitutes an in-memory transport.

`tests/account-model-test.mjs`, `tests/account-session-test.mjs` and `tests/account-home-test.mjs` run offline.
`tests/browser/accounts.cjs` checks the simulated interface and game identity
isolation. `tests/emulator/accounts.cjs` accepts an explicitly supplied rules
fixture and uses only a local database emulator. These do not verify live
Google sign-in or production permissions.

### Reconnection diagnostics

`monitor/health/<code>` is cumulative per room and independent of dashboard date
filters. Its reconnect total counts observed Firebase disconnected-to-connected
transitions after the first connection, reported only by the current host. Do
not divide this lifetime total by play time selected from a date range.

The optional `diagnostics` object covers complete disconnect/recovery pairs
observed by upgraded clients in the same room and browser identity. It contains
counts for `foreground` (visible throughout the observed interruption),
`background` (hidden at any observed point), `unknown` (visibility unavailable),
`returnedVisible` (visible at recovery), and `foregroundLong` (foreground for at
least 10 seconds), plus `totalSeconds` and `maxSeconds`. It contains no individual
event timestamps, identities, error text or browser fingerprints. All counters
remain bounded and room-cumulative; missing diagnostics mean unavailable, not
zero. Background involvement is an observation, not an established cause.
The dashboard flags long foreground interruptions using this measured count,
without estimating a per-hour rate. Incomplete or legacy events still contribute
to the reconnect total but are excluded from duration/visibility diagnostics.

Deploy the updated database rules before the upgraded client; old records and
older clients remain valid. Like the existing health counters, diagnostic writes
are best effort, and an older cached reporter can replace a room's record without
the optional diagnostics. The data cannot establish population-wide availability
or diagnose the underlying network cause.

### Search and link-preview copy

`site/language/seo-copy.json` owns localized search titles and meta descriptions
for the five public page families. Titles are complete strings; the build does
not append a brand suffix. The English homepage source and the locale registry's
`extra.pageTitle` agree with its search copy so the game cannot replace the title
with older wording after JavaScript starts.

`site/language/social-copy.json` independently preserves Open Graph and Twitter
link-preview titles/descriptions. Search-only edits must not alter these fields
or page bodies. The public-site checker validates each kind of metadata against
its own authored copy, alongside canonical URLs, language alternates and sitemap
coverage. Search engines may still choose their own title links and snippets.
