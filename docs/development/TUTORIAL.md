# Onboarding practice

The homepage shows the secondary practice entry whenever there is no room hash;
invite links keep their one-step join. How-to-Play pages show the same lazy entry
below their introduction. Their entry links directly to `?practice=1` with the
selected language; Exit removes that one-shot parameter. Room-entry handlers are
unchanged.

Prepare and serve the site using the normal commands:

```sh
node scripts/prepare-site.mjs
cd dist
python3 -m http.server 4173
```

Open `http://localhost:4173/dev/ui-preview.html?state=home&lang=zh`
for a fully isolated homepage with a fake backend. Use the developer preview for
offline UI review.

## Counters

The existing first-party traffic collector counts three practice numbers, with no
player input, role, choice or step detail:

- `tutorial_open` (click): the entry card on the homepage or a guide.
- `tutorial_completed` (event): the first practice to reach the end screen in a
  page visit, reported through the controller's count-only `completed` callback.
- `tutorial_to_room` (event): a room created or joined after a completed practice
  in the same page visit, once.

The database rules accept these keys as optional so clients cached before the
release keep writing valid records. Deploy the rules before the client release:
the client writes every known key, and unknown keys are rejected. The private
dashboard shows them as a three-step guided-practice funnel.

## Components and state

`app.js` lazily imports `tutorial.js` after the first homepage render.
`tutorial-entry.js` and `tutorial-entry.css` supply the same card to the homepage
and the guide; the guide imports no game controller or Firebase code for it. That module imports
`tutorial-copy.js`, which selects static copy with the existing language setting.
The entry appears after the local role portraits have loaded, allowing the first
practice to work after disconnecting without a previous practice run.

The controller owns its game, seats, selection, private role data and player
perspective. Shared presentation helpers accept an explicit view context; their
default remains the real room. No live state is temporarily replaced. The
controller receives no room submission, persistence or network API; its only
outward signal is the count-only completion callback described above.

The practice uses `presetSettings('classic',5)`, `buildRoles`, `privateRoleData`,
`questChoices` and the five-player quest sizes. This project's classic five-player
setup contains Merlin, Percival, a Loyal Servant, the Assassin and Morgana. The
human starts as the Loyal Servant. Four fixed fictional players follow a script.
The first vote is pivotal; after rejection, the next leader proposes a new team
without the human. The remaining four scripted votes approve that replacement.
Evil team members contribute a Fail card; the result view receives aggregate
counts, never a per-player card map. A labelled time jump supplies the remaining
successful quests before switching explicitly to the Assassin's perspective.

The controller reuses the actual table, team selector, vote controls, quest
choices and confirmation, identity flip, vote result, quest result and end
reveal. Tutorial explanations and the active step share one existing `glass card` surface.
The guide remains the source for complete rules.

## Styles and mobile refinements

The practice uses existing theme variables, art, fonts and design-scale values.
No dependency or visual asset is added. Entry copy uses an approximate duration,
a guided-practice title and a solo-learning description. On phones the Play
marker shares the duration row so translated titles and descriptions get the
full remaining width without truncation or smaller text. The rules added in `style.css` cover:

- Explicitly hiding the flipped role-card back and its descendants. This prevents
  the back logo from appearing over the portrait in WebKit compositing.
- Keeping the revealed quest-card face visible under reduced motion.
- Replacing neutral avatars with existing role art only for public exact role
  reveals and ended games. Assassination candidates remain neutral.
- Showing the resolved assassination target and end roster as portrait/name/role
  groups. The roster becomes one column on narrow screens.
- A secondary homepage entry before the nickname, with the existing Loyal Servant and Assassin portraits
  and separate duration, title and action-summary hierarchy.
  The Create/Join tabs and primary room submit retain their normal styling.
- A compact practice toolbar and one current-step card, with a labelled progress
  indicator and meaningful phase heading. Duplicate nested headings are hidden.
- Reusing the table and actual controls within that card. On phones the selection
  table is followed by the submission controls, without returning up the page.
  Existing 16px card padding is cancelled around the table to preserve its width;
  selectable seats have an existing 44px minimum target.
- Existing 12px/16px spacing separates action groups. The final screen has only
  Home and Replay, while the guide remains a secondary link.
- A token-based confirmation surface using `--surface-inset`, `--ink` and
  `--border`, rather than applying the quest-card confirmation class to an
  assassination. It identifies the target and names the confirmation action.
- A labelled Assassin perspective and an expandable time-jump explanation.
  The original seat has the fixed name Alex. Morgan's view is marked Assassin,
  so the end roster never labels a second fictional player as You.

- The final Evil roster uses `--evil-wash` and `--evil-ink` in both themes,
  overriding the old purple fallback.
- Quest controls render only choices allowed by `questChoices`. A Loyal Servant
  sees one Success card; the classic Evil roles see Success and Fail. Special
  role restrictions still come from the same rule helper, and host-side card
  validation is unchanged.

- Pending confirmations lock table picking in both the tutorial and real game;
  Cancel and Escape restore it immediately, including after a live re-render.
  The tutorial also ignores stale selection events and repeated confirmation.
- Confirmation titles preserve authored letter case instead of inheriting the
  uppercase card-subheading treatment.
- The Assassin's existing private ally IDs are shown through shared neutral
  avatar chips, with reveal/hide controls. Practice shows them on the perspective
  switch. Real rooms keep them hidden until the player reveals role knowledge;
  public roles, Merlin and exceptional hidden allies are never inferred.

The shared entry selectors live in `tutorial-entry.css`; the game refinements
are grouped at the ends of `style.css` and `theme.css`. All layout numbers
reuse existing component values and breakpoints. The genuine room components
continue to supply identity art, vote and quest choices and result animations.

## Checks

`node tests/run-all.mjs` includes `tutorial-test.mjs`: locale/placeholder parity,
classic setup, rejection, waiting, legal quest choices, both finale outcomes,
cancel, replay, exit and live-state isolation.

The optional browser suite uses the same installed Playwright setup documented
in `tests/browser/README.md`:

```sh
node tests/browser/tutorial.cjs
```

It checks all nine languages, both themes and 320px/1440px layouts, plus offline
practice, reduced motion, keyboard operation and language switching. Screenshots
are written to the ignored local review directory or `TUTORIAL_SCREENSHOTS`.
All external requests are blocked and all rooms are synthetic. These checks do
not establish production multiplayer or physical-device behavior.

English and Simplified Chinese copy are the primary review versions. All 30 new
keys in Traditional Chinese, Russian, Spanish, Brazilian Portuguese, Vietnamese,
Japanese and Korean remain **pending human review**. Fixed player names are not
translated, and player-entered text never enters the translation system.
