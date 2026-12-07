# Optional browser checks

First run `node scripts/prepare-site.mjs`, then serve `dist/` on localhost:4173.
These checks use Chrome and Playwright as optional development tools. They are
not runtime dependencies and are not installed by the offline test runner.
If Playwright is installed outside this checkout, pass its module path:

```sh
PLAYWRIGHT_MODULE=/absolute/path/to/playwright node tests/browser/layout.cjs
PLAYWRIGHT_MODULE=/absolute/path/to/playwright node tests/browser/forms.cjs
PLAYWRIGHT_MODULE=/absolute/path/to/playwright node tests/browser/multiplayer.cjs
```

With a normal local Playwright installation, omit `PLAYWRIGHT_MODULE`.

- `layout.cjs`: nine languages, both themes, four home viewports and three
  guide viewports (126 cases), keyboard validation and disclosures, no-JS rules,
  static fallback routing and the existing render-stability page.
- `forms.cjs`: clipboard denial/manual selection in six short viewports and
  themes, 44px close targets, Escape, rename acknowledgement and focus stability.
- `multiplayer.cjs`: five isolated browser contexts with independent identities
  and storage, linked through an in-process shared Firebase stand-in. It covers
  creation, joining, dealing, host tab recovery, quests, assassination, rematch,
  invitations, switched Lancelots, host transfer and successor recovery.

The multiplayer fixture blocks service workers and external requests and
replaces Firebase before the game boots. It never reads or writes production
rooms. Animations/filters are disabled in that fixture to keep five simultaneous
headless renderers responsive. Overlays are dismissed by the fixture; decisions
use rendered controls. The fake backend does not enforce Firebase rules, real
network timing or server transaction retries. These results are browser behavior
coverage, not proof of production multiplayer or browser/device coverage.

These tests do not emulate a real iOS/Android software keyboard or the operating
system share sheet. Use physical devices for final native keyboard/share review.

- `home-static.cjs`: nine readable homepage languages, both themes and 320/1440px;
  JavaScript-disabled FAQ keyboard interactions and localized guide navigation,
  shared reading typography, plus create/join controls in the fake-backend preview.
  It emulates the Worker's language selection from local packaged files and blocks
  external requests. `AVALON_PREVIEW_URL` can override the local preview origin.

- `admin.cjs`: 36 language/theme/phone/desktop cases for the synthetic monitoring
  preview, room tables with table detail, phase rows and paging, recent-window auto-refresh, four navigation panes, mobile room cards, filtering, details/Escape,
  Firebase isolation, mocked administrator claims, 501-record pagination with
  timestamp ties, empty data, escaping and permission-error cleanup. Private URL
  comes from `AVALON_MONITOR_PATH` or ignored `.local/monitor-path.json`; demo
  parameters are verified to require sign-in on non-loopback origins. Uses no production data.

- `traffic.cjs`: serves all production-origin page/assets from local files with
  mocked Firebase services (no production requests). Verifies content-page views,
  navigation clicks, anchor exclusion, App Check before auth and DNT opt-out.
  Actual script errors and rejected promises verify source/line diagnostics
  without uploading raw errors. Set `PLAYWRIGHT_BROWSER=webkit` for WebKit.
  The admin check also covers the visits pane, chart keyboard tooltips and
  diagnostics collapsed by default.

- `public-fragments.cjs`: nine languages on a phone viewport, valid contact
  anchors and malformed percent escapes on About pages, with navigation still
  usable and no page errors. Uses local files and blocks external requests.
  Set `PLAYWRIGHT_BROWSER=webkit` for WebKit; defaults to Chrome.

The admin suite additionally verifies flag-prefixed languages, explicit
party-size labels, country summaries with unknown coverage, manual date apply
and preset restoration. Country and date calculation tests run offline by
default; `country-region-test.mjs` exercises the real Worker handler without
Cloudflare requests. The optional emulator suite also checks independent
per-player countries and prevents hosts from reading/spoofing another player's
country entry. `tests/emulator/rooms.cjs` checks room rules on the emulator:
the game-start update, fixed and seat-bound secret keys, payload size caps,
ownership and cleanup.

- `tutorial.cjs`: homepage onboarding practice (invite links show no entry), all nine languages, both themes,
  phone/desktop journeys, pivotal rejection and next leader, waiting outside the
  team, both assassination outcomes, replay/exit, offline practice from a fresh
  cache after loading the entry, reduced motion, keyboard and language switching.
  It uses only the fake-backend UI preview, blocks external requests, and writes
  screenshots to an ignored local directory (`TUTORIAL_SCREENSHOTS` overrides it).

- `guide-tutorial.cjs`: all nine guide languages, both themes and phone/desktop
  layouts; entry links preserve the
  language and start practice directly in a fake-backend homepage. Includes Exit,
  language switching and the preview link back to the guide.

- `entry-copy.cjs`: nine languages, both themes, 320/390/1440px, and homepage/guide
  entry cards (108 cases). Checks text/art/play separation, full text visibility,
  preserved type sizes, keyboard launch, and localized practice links.


- `accounts.cjs`: nine languages, both themes and 320/844/1440px full-page
  account views using the preview's in-memory transport. Checks guest play and
  authenticated feature gating, explicit device-history upload, profile-avatar
  changes, saved setups/preferences, end-game single-record save/dismissal,
  unavailable cloud access and recovery, browser back and
  forward, direct account entry and returning to a room without a reload or
  changes to its anonymous identity/key/hash. Does not sign in to real Google
  accounts or verify production database permissions.

- `account-details.cjs`: both themes, nine languages and 320/1440px for the
  account page in the offline preview: profile fields, avatar crops and
  Game History pagination (23 saved games). Blocks requests to other origins.

  Use `dev/ui-preview.html?state=home&lang=en&view=account` to inspect the
  sign-in page; `&account=records` supplies four clearly simulated records.

- `roundtable.cjs`: both tabletop illustrations, nine languages, 320px and desktop,
  five and ten seats, keyboard nomination, selected names and badges, incomplete
  proposals and vote, Quest, assassination and result states in the offline room preview.
