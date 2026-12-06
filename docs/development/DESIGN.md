# Avalon UI / UX System

## Direction

The interface is a playable Arthurian social-deduction table, not a generic dark dashboard. The visual story is built around three materials: carved oak for the public table, parchment for readable information, and antique gold for decisive actions. Good and Evil are supporting semantic colors rather than the entire palette.

Source audited: <https://lorrainewong.github.io/avalon/> (desktop capture, 1440 px wide, 2026-11-12). The original interface used a cool blue glass system, Cinzel/Inter typography, emoji role markers, a two-column home form, a circular game table, and modal card flips. The game structure and interaction model are retained; the presentation layer is replaced.

## Themes and tokens

Every page supports a light and a dark theme. `site/assets/js/site-shell.js` sets `data-theme` on `<html>` before first paint: it follows the system preference until the player uses the theme toggle, then remembers the choice in `localStorage` (`lwav.theme`).

Colours are defined once as semantic tokens in `site/assets/css/theme.css`, which also maps the older variable names used in `site/assets/css/style.css` and `site/assets/css/landing.css` onto them. Components use tokens, not raw hex values. When adding a colour, define it for both themes and check text contrast in each.

| Token                        | Light                 | Dark                  | Usage                               |
| ---------------------------- | --------------------- | --------------------- | ----------------------------------- |
| `--page`                     | `#f6f3eb`             | `#18212b`             | page background                     |
| `--surface`                  | `#fffdf8`             | `#232f3c`             | cards and panels                    |
| `--surface-raised`           | `#eee9dd`             | `#2b3948`             | controls, raised elements           |
| `--ink`                      | `#293542`             | `#edf1f5`             | primary text                        |
| `--ink-muted`                | `#526170`             | `#bbc7d3`             | secondary text                      |
| `--accent`                   | `#78551d`             | `#e7c77f`             | primary action, focus, leader state |
| `--border`                   | `#d5cdbd`             | `#46576a`             | dividers and outlines               |
| `--good-ink` / `--good-wash` | `#235e78` / `#e4eff3` | `#9ed5ed` / `#203e4b` | Good alignment, success, approval   |
| `--evil-ink` / `--evil-wash` | `#963e36` / `#f7e7e1` | `#f3ae9d` / `#492f34` | Evil alignment, failure, rejection  |
| `--success`                  | `#35623e`             | `#b4d9b2`             | online / connected                  |

## Type, weight and radius scale

Literal values in the four stylesheets come from one scale, and `tests/design-scale-test.mjs` fails on anything else.

| Property     | Allowed values                                                              |
| ------------ | --------------------------------------------------------------------------- |
| Text size    | 10, 11, 12, 13, 14, 15, 16, 18, 20, 24, 28 px                               |
| Font weight  | 400, 500, 600, 700, 800                                                     |
| Corner radius | 2, 4, 6, 8, 12, 16 px, plus 999 px pills and 50% circles                    |

Body copy is 14–15 px, secondary copy 13 px, labels and captions 12 px and below. Section headings inside dialogs are 16 px / 600 and dialog titles 20 px / 600, both in the UI font. Sizes of 30 px and above are per-component display sizes (hero, wordmark, role reveal), and fluid `clamp()` sizes on the round table scale with their container; neither is part of the text scale. Controls use 6–8 px corners; cards, panels and sheets use 12 px; bottom sheets use 16 px on their top edge.

## Icons

Controls use one inline SVG line-icon set, defined as `ICONS` in `site/assets/js/app.js` and drawn with `currentColor`, so icons follow the theme and do not depend on how a platform renders emoji. Add new icons to that set.

## Typography

- Display: Cinzel, for the wordmark, phase titles, role names, and major labels.
- Story: Cormorant Garamond / Noto Serif SC, for lore and rules.
- UI: Inter / Noto Serif SC, for controls, status, codes, and compact data.

## Layout

- Home: a cinematic conflict panel with Merlin and Morgana framing a central oath and product promise; room actions follow immediately below.
- Lobby: room invitation first, players and role configuration second, rules last.
- Game: the shared round table remains the primary visual object; the current action and private role stay in the right rail on desktop and in a bottom action dock on mobile.
- Mobile: essential actions remain thumb-reachable. Decorative art is cropped rather than removed, so the world remains present without reducing legibility.

## Components

- Crest: gold shield with a `V` monogram, used for brand and concealed-card states.
- Primary button: gold metal, dark label, used only for the next decisive action.
- Alignment actions: moonsteel for success/approval and oxblood for failure/rejection.
- Role tile: portrait-led toggle with alignment rail and clear selected state.
- Role reveal: full-bleed portrait, bottom gradient, alignment and localized role name.
- Quest token: wax/metal medallion states for pending, current, success, and failure.
- Player seat: heraldic medallion, carved nameplate, leader/action/online badges.

## Character Art

Seventeen original, project-specific 3:4 portraits live in `site/assets/roles/`. They share painterly medieval realism, candlelight and moonlight, antique-gold detailing, and consistent Camelot architecture. Good roles lean toward ivory, blue steel, and forest green; Evil roles lean toward oxblood, blackened metal, and violet shadow.

The art is intentionally text-free so localization remains native HTML and accessible. WebP derivatives are 768 px wide and used in the UI; source PNGs are not required at runtime.

## Accessibility and Interaction

- Text remains HTML rather than baked into art.
- Focus, selected, success, and failure states use shape/border changes in addition to color.
- Existing `prefers-reduced-motion` support remains.
- Role portraits include localized alt text.
- Private information appears only through the existing reveal flow; the visual redesign does not change encryption or game-state behavior.

## Implementation Notes

The redesign is CSS and rendering-markup only. Firebase, ECDH/AES role encryption, room state, game rules, reconnect behavior, and game-state identifiers remain intact. The maintainer confirms that site images were generated with GPT; development primarily uses Claude Code and OpenAI Codex. No official board-game card artwork is used.

## Compact header controls

Language, display theme, online status and in-game privacy controls share a 40px height and 8px corner radius. On mobile the status is a 40px square with a visible dot and an accessible status label. Language uses a representative flag and the selected language’s abbreviation; other options show flags and native language names.

Long translated headings wrap inside their component. Russian and Vietnamese headings use the interface font for consistent character coverage. Changes to language or theme preserve the current form values and selected team.

Inside a room the bar keeps only what players use mid-game: Hide screen, the room code, the account entry (avatar only) and the menu. Language and theme move into the menu at every width, so the bar no longer crowds the room code.

Guide and policy pages carry the same account entry as a link to the home page's My space (`?view=account`). They do not load Firebase: `account.js` stores a small `lwav.account.badge` (signed-in flag and avatar file) that `site-shell.js` reads to choose between “Sign in” and the player's avatar.

## Guide section navigation

The guide uses a sticky, compact section rail with `aria-current="location"` and a separate Play action. On narrow screens the section links scroll horizontally while Play stays visible. All targets are at least 40px high, use the shared theme tokens, and have inset keyboard focus. Sections reserve space below the sticky bar when reached by an anchor link.

## Mobile site menu

At widths up to 600px, a 40px menu button opens a native modal dialog at the right edge. Theme switching moves into this drawer; language and connection status remain in the header. The dialog supports Escape, a labelled close control, backdrop dismissal and native focus containment. It lives outside the game render tree so live room updates do not remove it. In-room links open new tabs, preserving the current room.


## Focused room entry and guide density (v43)

The home entry is a single compact component at every viewport. Start with
visible Create room / Join tabs and show only the selected operation's fields.
Creation needs a nickname; joining needs nickname and room code. Keep one
primary submit button and one contextual hint. Do not simultaneously expand
two competing forms or detach a shared nickname into its own step/column.

Mode changes preserve entered nickname and code. Tabs expose selection and
support arrow keys plus Home/End. In joining mode Enter on nickname advances
to the code instead of accidentally creating a room. Invite links still enter
the target room directly. Both layouts keep the same operation order. At desktop
widths of 1000px and above, the artwork and operation panel sit side by side
within the shared page boundary, with aligned top and bottom edges. Smaller
layouts retain their artwork-then-form stack. Selected mode tabs use the shared
gold accent, a soft gold wash and a gold border; solid gold remains the primary
action. These semantic selection colors are defined for both themes.

Keep supporting invitation/voice instructions below the current action at the
13px caption scale. Player count, registration, device and language/download
facts stay within the hero. Do not put another centered paragraph or facts
strip between the banner and room controls. Use existing semantic surfaces,
colors, type and 44px-or-larger controls.

Guides put setup before promotional facts. On phones the section rail scrolls
within its own container, followed by a full-width play action; both use 44px
minimum targets. Avoid stacking the section links into two extra rows. Product
facts follow the numeric setup reference, so readers reach the table sooner.


## Shared control states

The final interaction section in `theme.css` defines pointer and keyboard states
for shared controls. Primary actions use a slight gold fill change and a stable
border; secondary actions use `--control-hover` and `--control-hover-border`.
Text actions use the accent wash. Hover and press do not move the control,
change its dimensions, or add a glow. Keyboard focus has a two-pixel accent
outline, independent of hover. Selected tabs and semantic Good/Evil, vote, Quest
and destructive actions retain their state colors. Disabled controls do not
react to pointer hover. Seat positioning transforms are excluded.

The account center is a full-page view selected by `?view=account`. Returning
to the game preserves the room hash and anonymous game identity. Guests see
sign-in information; Game History and Profile Settings panels require account
sign-in. Profile avatars use an allowlist of bundled portraits and are separate
from the player's secret role.

The home entry card starts with a choice: provider sign-in or "Continue as
guest". The guest choice lasts for the browser tab only. Guests then see the
nickname and room form with a compact sign-in rail; signed-in players see their
profile identity and play under the profile nickname, with "Change nickname" to
type another one for the next room. Invite links open the room directly and skip
this choice. The avatar picker is a modal dialog (a bottom sheet below 640px)
with explicit Cancel and Save avatar actions. Save status appears beside the
control that was used. After a game, the rating card comes first with Skip; the
optional save-game offer appears only after the rating is answered or skipped.


## Control variants and review requirements

Choose a control's purpose before styling it. Hover must not change the
control's purpose or introduce a container that is absent at rest.

| Purpose | Component | Pointer hover | Keyboard focus |
| --- | --- | --- | --- |
| Main action | `.btn.pri`, primary `.button` | Slight gold fill, stable border | Accent outline |
| Secondary action | `.btn`, `.button.alt` | Neutral wash, subtle border tint | Accent outline |
| Text navigation, including Back to game | `.text-navigation` without `.btn` | Text color only; transparent fill, no border, radius or shadow | Accent outline |
| Destructive action | `.btn.danger`, `.btn.leave-action` | Retain red semantics | Accent outline |
| Game choice | Vote and Quest variants | Retain Good/Evil colors and selection | Accent outline |
| Provider sign-in | `.account-google` | Retain provider colors and readable dark text | Accent outline |

Do not apply an unqualified `button:hover` treatment. Text-navigation controls
must not carry `.btn`; setting their resting border transparent is insufficient
because a generic button hover can bring it back. Never change padding, border
width, radius, position, transform or font weight on hover. A focus ring belongs
to `:focus-visible`, not pointer hover. Keep disabled controls inert and selected
controls visually distinct from an unselected control under the pointer.

Before accepting a shared interaction change, compare default, pointer hover,
keyboard focus, selected and disabled states in both themes. Include Back to
game, primary/secondary actions, provider sign-in, tabs and semantic game
choices. Check text contrast and unchanged bounding boxes, then inspect actual
screenshots; a passing selector or layout test alone is insufficient.


## Practice round consistency

Practice round reuses the room table, role artwork, vote and Quest controls.
Review shared room changes in practice as well as a multiplayer view, including
both themes and phone/desktop. Keep practice-only instructional cues separate
from shared presentation; do not maintain a second visual version of the table
or its controls. Practice must not create personal game-history records.

The homepage Banner wordmark `Play Avalon Now` keeps its established Cinzel display face. Limit this display-font exception to that wordmark; it must not change interface headings, form controls or body copy.

Profile Settings groups nickname, built-in avatar, saved language and optional
self-selected country/region. Keep Sign out separate from the two navigation
items. Match cards show room code, time, personal result and role, quest results
and public participant nicknames; expand for round details. Preserve open details
and unfinished form edits during asynchronous account updates.

Profile pictures fill their circular frame using a positioned image; align role
artwork to the top so small crops retain faces. History shows eight games per
page with numbered navigation and distinct current/disabled states. Gender and
birthday are optional private profile fields. Advanced guide roles are a static
section with a heading, matching the faction sections; do not add a disclosure.

## Room setup and equal-height panels (v110)

Recommended setups are cards in one grid: name, a four-dot difficulty scale and
the supported player range. Setups that need more players stay visible but
disabled with the required count; a final Custom card opens Advanced role setup.
Below the grid one note explains the selected setup; the current line-up merges
repeated roles (for example Loyal Servant ×3) and lists active modules once.

On desktop the lobby's player and role cards, and the room's table and action
column, share one height. Lobby actions sit at the bottom of the player card;
in the room the action card absorbs the spare height so the role bar and tools
align with the table. Practice round uses the same rules.

Visitors who arrive by invite link or QR code skip the home sign-in choice, so
the seat form offers a compact sign-in rail; signed-in visitors sit under their
profile nickname. Cloud failures in My space show one notice card with a
Reconnect action rather than a loose retry button. Round details group team
votes under each Quest with coloured result badges and approve/reject chips.

`/maintenance/` is a standalone, noindex holding page in nine languages and
both themes. It is not linked from the site and is inactive by default.

Underline tabs (the rules dialog) change only the text colour on hover and
preview a thin underline; they never show a filled box. Pill and toolbar tabs
keep a rounded neutral fill. Game History lists one game per row: a coloured
left edge for the result, one header line (result, role, room, time, players,
duration) and Quest dots on the right. The guide's Recommended setups section is
built from the game's own preset rules, so it always matches the lobby.
