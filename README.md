# The Parthenon - browser prototype

A cartoon Ancient Greek, Neopets-style browser game. You earn and spend **drachma**, a fake in-game currency. No real money is involved anywhere.

## How to run

**Easiest:** unzip and double-click `index.html`. It runs straight from the file system in Chrome, Edge, Firefox and Safari. There is no build step and no backend.

**Optional static server** (only if your browser restricts local files):

```bash
cd parthenon
python3 -m http.server 8000
# then open http://localhost:8000
```

Progress is saved in the browser's `localStorage` (key `parthenon.save.v1`). Use **Player Account > Reset progress** to start over. Each browser and each address (file vs. localhost) keeps its own save.

## What's in it

| Place | What you can do |
| --- | --- |
| **Agora hub** | A clickable cartoon map. Click the temple, stalls, tents, coin pile, amphora, Oracle Stones or lyre. The top bar also navigates. |
| **Gambling Tents** | **Plinko** (featured, fully playable). The Prize Wheel, Slots, Blackjack, Dice (Craps) and Poker are shown as **Coming soon**. |
| **Plinko** | Choose a bet (5-500), pick Low / Medium / High risk, and drop a golden ball. It bounces through 12 rows of pegs and lands in one of 13 multiplier slots. Payout = bet x multiplier, and the result banner shows the multiplier, the drachma returned and the net result. There's an optional auto-drop and a recent-drops history. |
| **Daily Gift** | Claim once per calendar day (the day is based on your local clock). A streak raises the gift from 150 up to 450 drachma. |
| **Oracle Stones** | A memory matching puzzle with 8 pairs. Fewer moves means a bigger reward. 3 games per day. |
| **Lyre of Apollo** | A timing game. Pluck (click or Space) when the marker crosses the golden center. 8 notes per round, 3 rounds per day. |
| **Quests** | Zeus and townsfolk give quests such as playing Plinko, finding 3 hidden ostraka on the map, finishing Oracle Stones, listing an item, or wearing a hat. Claim the reward, then get a new quest. |
| **Exploring** | 5 sparkles hidden around the hub each day give small amounts of drachma. The ostraka from the potter's quest also appear on the map. |
| **Zeus's Zany Accessories** | Buy hats, toga colors, belts and boots. Hover an item to try it on in the fitting mirror. |
| **Player Account** | The panel from the video: avatar, name (rename it), VIP level, drachma balance, and the cosmetics grid with owned, equipped and locked items. Click an owned item to wear it. It also shows level/XP, stats and a drachma ledger. |
| **Agora Market** | Browse other citizens' stalls and buy from them, run your own stall (list up to 6 spare items at your price, or take them back), and accept or decline trade offers. |

Levels go up with XP from playing. VIP level = 1 + floor((level - 1) / 2), up to 10.

There is no pet, and no hunger or mood to manage. There is no party lobby, portal, or racing.

## Plinko math

The landing slot follows a binomial distribution: each of the 12 peg rows sends the ball left or right with equal probability. Multipliers are highest at the edges and lowest in the middle.

| Risk | Multipliers (edge to center) | Average return |
| --- | --- | --- |
| Low | 5.6, 2.1, 1.4, 1.1, 1.0, 0.9, 0.7 | ~92.6% |
| Medium | 15, 5, 2.5, 1.4, 1.1, 0.7, 0.3 | ~87.2% |
| High | 58, 12, 4, 1.5, 0.6, 0.3, 0.2 | ~69.5% |

Every risk level returns less than 100% on average, so Plinko slowly removes drachma from the economy.

How a drop works: `GameState.plinkoDrop()` (in `core/state.js`, using the tables in `data/plinko.js`) decides the left/right result for each row and settles the bet and payout immediately. The canvas animation then replays exactly that path, with gravity, arcs off the pegs and a bounce in the slot. What you see always matches what was paid.

## What's simulated (and how to move it online)

- **All balances, items, listings and trades go through the core, `core/state.js` (`window.GameState`).** Screens and games never change money or items directly; they call core actions such as `plinkoDrop`, `buyFromShop`, `equip` or `claimDaily`, which check and apply the request. To go online, swap the bodies of those actions for server calls. The server must own balances, decide Plinko outcomes, and validate prices and trades. The screens can keep calling the same actions.
- **Other players are simulated locally.** Demosthenes, Calliope, Ariadne, Leonidas and Socrates are NPCs defined in `data/npcs.js`. Over time (about every 20 seconds while the game is open, and for time spent away) they restock stalls, buy your listings (more readily when priced at or below the item's value), and send trade offers. This runs in `marketTick()` in `core/state.js`.
- **Saves are local only** (`localStorage`). Nothing is shared between browsers or devices. Saves from the earlier version load unchanged.
- Daily limits and streaks use the local clock, so changing the system date can bypass them. A server clock would fix that.

## Files

```
index.html          page shell and script list
CONTRIBUTING.md     guide for developers: layout, core actions, registration, how to add things
core/registry.js    registration of screens, games, activities and hub hotspots
core/state.js       GameState: player, economy, inventory, cosmetics, quests, market rules, saving
core/app.js         app shell: top bar, navigation, modals, toasts, sound
core/boot.js        starts the app (loaded last)
data/               items and prices, NPCs and starting stalls, quests, exploring spots, Plinko tables, activity limits
art/art.js          character art (assets/chars/) with layered attire, item icons, coins
hub/scene.js        SVG hub map
hub/hub.js          hub screen, hotspots and hub layers
games/tents.js      Gambling Tents lobby
games/plinko/       Plinko board, animation, betting UI
activities/         daily gift, Oracle Stones, Lyre of Apollo, quests, exploring
shop/               Zeus's Zany Accessories
profile/            Player Account
market/             Agora Market
server/             placeholder for the future online server
css/style.css       styling
assets/             fonts and character images (assets/chars/)
screenshots*/       captures from earlier headless Chrome playthroughs
```
