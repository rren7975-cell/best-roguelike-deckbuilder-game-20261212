# Salt & Sigils — Chart the Drowned Coast

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/rren7975-cell/best-roguelike-deckbuilder-game-20261212/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/rren7975-cell/best-roguelike-deckbuilder-game-20261212/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

A roguelike deckbuilder about storm-cartographers. Sail a branching sea-chart of
15 rows to the Hollow Lighthouse, fighting reef-spirits and tide-wraiths with a
deck of wind, tide and ink sigils. Every enemy telegraphs its intent, so every
turn is a planning puzzle: block the big hit, race the buff, or set up the combo
that ends it.

## Play

Serve the repo root and open the game (no build, no dependencies, works offline):

```sh
python3 -m http.server
# then open http://localhost:8000/game/
```

Pick a captain, optionally type a seed (the same seed always replays the same
voyage), and set sail. Click a glowing chart node to travel. In battle, click a
card then click its target — or press `1`–`9` to select and `E` to end the turn.
`?` opens help, `M` mutes, `Esc` pauses. Your run auto-saves; Continue Voyage
resumes it.

## What's inside

- **3 captains** with different 10-card starting decks and passives: Mara the
  Tidecaller (Tide combos), Ivo the Inkwarden (Ink marks), Sef the Stormherald
  (multi-hit Strength).
- **48 cards** (40 draftable: 14 common / 16 uncommon / 10 rare), attacks, skills
  and powers, costs 0–3, every card upgradeable (+). Keywords: Block, Vulnerable,
  Weak, Strength, Dexterity, Brine (poison), Ink, Tide, Exhaust, Ethereal, Retain.
- **Combat**: draw 5, 3 energy orbs, draw/discard/exhaust piles you can inspect,
  deck view, targeting arrow, floating damage numbers, status chips, and big
  intent badges (attack ×N / defend / buff / debuff / summon / charge) shown
  before enemies act.
- **14 enemy types** with distinct intent patterns, **3 elites**, and a
  **two-phase boss** — the Hollow Lighthouse turns its light red at half HP.
  Packs of 1–3 scale with the floor.
- **Branching chart**: 15 rows + boss room; battle, elite, harbour rest (heal or
  upgrade), chandler (buy cards/relics/potions, remove a card), strange-water
  events with real choices, and sunken caches. Sailed lanes stay inked gold.
- **Rewards**: gold + draft 1 of 3 cards (or skip); elites drop relics.
  **16 relics** with real hooks, **6 potions** on a 3-slot belt, gold economy.
- **Run structure**: persistent HP, death/victory screens with stats and score,
  enterable seed, localStorage save/continue, deterministic seeded RNG.
- **Feel**: card hover/selection lift, enemy shake + particles, turn banners,
  synthesized WebAudio SFX and sea ambience (no audio files), keyword tooltips,
  first-battle hints, pause and help overlays.

## Structure

One job per file under `game/src/`:

| File | Job |
| --- | --- |
| `config.js` | tuning knobs + keyword glossary |
| `rng.js` | seeded mulberry32 randomness |
| `cards.js` / `heroes.js` / `enemies.js` / `relics.js` | content as data |
| `map.js` | branching chart generation |
| `state.js` | run state, node entry, rewards, shop, events, save |
| `combat.js` | battle rules (DOM-free, headless-testable) |
| `art.js` | all SVG drawing: icons, card motifs, enemies, captains |
| `render.js` | screens, battle view, floating feedback |
| `input.js` | mouse/keyboard, targeting arrow |
| `audio.js` | synthesized sound |
| `shots.js` | deterministic screenshot scenes (`?shot=cover\|map\|reward\|boss`) |
| `main.js` | boot + stage scaling |

`main.ts` hands the entry in: it copies `game/` and `screenshots/` to `/output`
(or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via the vendored library.

## Tests

```sh
node tests/sim.mjs
```

Content counts, map-reaches-boss across 300 seeds, and 200 full AI-played runs
(win and death both reachable, no stuck states).

## License

MIT — see [LICENSE](LICENSE).
