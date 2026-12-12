# roguelike-deckbuilder-20261212

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Alhazard29/roguelike-deckbuilder-20261212/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Alhazard29/roguelike-deckbuilder-20261212/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Emberfall** is a complete roguelike deckbuilder in the browser: climb a branching 15-floor map of fights, elites, rests, shops and events, draft one of three cards after every fight from a 38-card pool, read each enemy's telegraphed intent, and face the Ashen Sovereign. Seeded runs, relics, upgrades, an autoplay demo bot, and original inline-SVG art — no build step, no network, no dependencies.

## Run it

```sh
python3 -m http.server 8080 -d game
# then open http://localhost:8080
# hand in / verify the dossier instead:
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How to play

- **Map:** click a glowing room. Every road ends at the boss on floor 15; rest on floor 14.
- **Combat:** you have 3 energy a turn. Click a card (or press 1–9); if two foes stand, click the target. Enemy intent bubbles show exactly what lands next. Block expires after the enemy phase; poison ticks before an enemy acts. Enter ends the turn, D shows your deck.
- **Deckbuilding:** draft 1 of 3 cards after fights (skipping keeps the deck lean), buy and remove cards at shops, heal or upgrade at rest sites, and collect relics from elites.
- **Seed:** the title screen takes a seed — the same seed always builds the same map and shuffles. The autoplay demo plays a whole run by itself.

## Layout

- `game/` — the static game (`index.html`, `style.css`, ES modules under `game/src/`: cards, enemies, combat engine, run/map, bot, render, art, audio)
- `screenshots/` — four renders of the game (elite fight, map, card draft, shop)
- `main.ts` — copies `game/` and `screenshots/` to the output directory and writes `dossier.json` via `vendor/makefun-game.ts`

---

<sub>Entered on [make.fun](https://make.fun/?ref=4zhb3zrh&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
