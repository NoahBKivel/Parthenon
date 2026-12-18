# Contributing to The Parthenon

This is the contributor guide for the browser prototype. It explains how the code is split up so several people can work on different parts at the same time.

Git setup is left to you. The project has no repository yet. A suggested workflow once it is on git: one branch per area (for example `plinko-...`, `market-...`), merged through pull requests.

## Running

Open `index.html` directly from disk (double-click). There is no build step. The scripts are plain `<script>` tags, not ES modules, so it works on `file://`.

## Folder layout

```
index.html          page shell and the list of <script> tags (load order matters)
CONTRIBUTING.md     this guide
README.md           what the game contains and how to play
core/               shared core that everyone builds on
  registry.js         where screens, games, activities and hub hotspots register themselves
  state.js            GameState: player, drachma, inventory, cosmetics, quests, market rules, saving
  app.js              app shell: top bar, navigation, modals, toasts, sound, shared UI helpers
  boot.js             starts the app after everything has registered (last script)
data/               content, separate from logic: items and prices, NPCs, quests, Plinko tables, limits
art/art.js          character art (generated citizen images in assets/chars/) and layered attire, item icons, coins
hub/                the Agora hub: scene.js draws the map, hub.js is the hub screen
games/tents.js      the Gambling Tents lobby (cards come from registered games)
games/plinko/       Plinko
activities/         daily.js, oracle-stones.js, lyre.js, quests.js, exploring.js
shop/               Zeus's Zany Accessories
profile/            Player Account
market/             Agora Market
server/             placeholder for the future online server (no server yet)
css/, assets/       styling, fonts, character images
screenshots*/       captures from earlier playthroughs
```

Each area lives in its own folder, so work on Plinko, the shop, the market and so on rarely touches the same files.

## Script load order

`index.html` loads scripts in this order: `data/*`, `core/registry.js`, `core/state.js`, `art/art.js`, `hub/scene.js`, then every module (hub, games, activities, shop, profile, market), then `core/app.js`, and `core/boot.js` last. A new module's `<script>` goes with the other modules, before `core/app.js`.

There are three globals:
- `window.ParthenonData`: content from `data/`
- `window.GameState`: the core state and economy actions
- `window.Parthenon`: the registry

## The core owns the economy

Screens, games and activities never change drachma, inventory or equipment directly, and never write the save. They call a `GameState` action, and the core checks the request and applies it. Every action returns `{ ok: true, ... }` or `{ ok: false, error: "..." }`. Later these same actions can be sent to a server, so the screens should not need to change.

Actions other code may call:

| Area | Actions |
| --- | --- |
| Player | `setName(name)`, `resetAll()` |
| Cosmetics | `buyFromShop(itemId)`, `equip(itemId)`, `unequip(slot)` |
| Casino | `plinkoDrop(bet, risk)` places the bet and decides and settles the drop |
| Daily gift | `claimDaily()` |
| Side games | `startSideGame("memory" or "lyre")`, `finishMemory(moves)`, `finishLyre(perfects, goods)` |
| Exploring | `findHidden(spot)`, `findOstrakon(spot)` |
| Quests | `claimQuest()`, `skipQuest()` |
| Market | `listItem(itemId, price)`, `cancelListing(id)`, `buyListing(id)`, `respondOffer(id, accept)`, `marketTick(force)` |

Read-only helpers: `getState()` (a copy), `item(id)`, `items`, `slots`, `npcs`, `owned(id)`, `availableCount(id)`, `dailyStatus()`, `sideStatus()`, `exploreStatus()`, `questStatus()`, `listings()`, `offers()`, `vipLevel()`, `xpForLevel(level)`, `plinko` (rows, tables, bet limits), `subscribe(fn)`, `takeEvents()`.

If you need a new way to change money or items, add a new action to `core/state.js` rather than changing state from a screen.

## Registration

Modules register themselves with `window.Parthenon` when their script loads. The top bar, the hub hotspots and the Gambling Tents are built from what was registered.

| Call | Purpose |
| --- | --- |
| `Parthenon.registerScreen({ id, name, render, nav, tents })` | A full screen. `render(stage, app)` draws into the stage and may return a cleanup function. |
| `Parthenon.registerGame({ id, name, render, nav, tents })` | A casino game: a screen that also gets a card in the Gambling Tents. |
| `Parthenon.registerActivity({ id, name, open, nav })` | A popup or activity that is not a full screen. `open(app)` opens it. |
| `Parthenon.registerHotspot({ id, label, x, y, w, h, order, opens })` | A clickable area on the hub map (1600x900 coordinates). `opens` is a screen or activity id. Use `onClick(app)` instead for custom behaviour. |
| `Parthenon.registerHubLayer(fn)` | Draws on top of the hub map. `fn(stage, app)` runs whenever the hub overlay refreshes. |
| `Parthenon.registerComingSoon({ id, name, order, art })` | A "Coming soon" card in the Gambling Tents. |
| `Parthenon.registerBackgroundTask(fn)` | Called every 20 seconds while the game is open. |

Optional fields:
- `nav: { label, order }` adds a top-bar button. For an activity, the button opens the hub and then the activity.
- `tents: { order, featured, description, art }`, where `art()` returns an SVG string for the card.
- A screen may also define `onStateChange(stage, app)` (called when the state changes) and `onBackgroundTick(stage, app)` (called every 20 seconds while that screen is open).

The `app` object passed to screens and activities has the shared UI helpers: `app.go(id)`, `app.openActivity(id)`, `app.toast(html, kind, ms)`, `app.sfx(kind)`, `app.levelUpNotice()`, `app.openModal(title, html, opts)`, `app.closeModal()`, `app.setModalCleanup(fn)`, `app.refresh()`, `app.current()`, `app.fmt(n)`, `app.esc(text)`.

A screen id can be opened with `app.go(id)`, a `data-nav="id"` button, or the URL hash `#id`.

## How to add things

**A casino game** (for example Slots):
1. Create `games/slots/slots.js`, following `games/plinko/plinko.js`.
2. Register it: `Parthenon.registerGame({ id: "slots", name: "Slots", render: render, tents: { order: 2, description: "...", art: cardArt } })`. Optionally add `nav` or a hub hotspot.
3. Add `<script src="games/slots/slots.js"></script>` in `index.html` before `core/app.js`.
4. If it replaces a coming-soon card, remove that `registerComingSoon` line in `games/tents.js`.
5. Put its payout tables in `data/`, and add the action that decides the outcome and settles bets to `core/state.js`, the way `plinkoDrop` works. Those two steps touch shared files, so they need review.

**A screen:** create its folder and file, call `Parthenon.registerScreen({ id, name, render, nav })`, and add its script tag.

**An activity:** create `activities/<name>.js`, call `Parthenon.registerActivity({ id, name, open })`, add a hotspot if it should be reachable from the map, and add its script tag. Rewards go through a `GameState` action.

**An item:** add an entry to `data/items.js` with a new unique `id`, `slot`, `name`, `rarity`, `value` (market value) and `shop` (shop price, or `null` if the shop doesn't sell it). If it needs new artwork, that goes in `art/art.js` (and `assets/chars/` for character images). A new quest goes in `data/quests.js`. A quest `type` that the core doesn't already count also needs a case in `core/state.js`.

## Review

`core/` and `data/` are shared by everyone, so changes there should be reviewed before merging. The same goes for `index.html` (script list) and `art/`. Changes inside your own game, screen or activity folder normally don't affect anyone else.
