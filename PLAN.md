# Deep Delve — Idle Mining Game: Design Plan

An original idle/clicker mining game with hand-animated (procedurally drawn) cartoon characters,
a descent through ten themed biomes, boss rocks, active abilities, upgrades, and a prestige loop.
Runs in any modern browser with no build step: open `index.html`.

---

## 1. Core fantasy & loop

You run a small mining crew digging ever deeper. **Tap the rock** to chip it, **hire miners** who swing
away on their own, **break rocks** to collect ore (gold), and **descend** depth by depth through
increasingly exotic biomes. Every 5th depth a **Boss Rock** with a face and a timer guards the way.
When progress slows, trigger a **Cave-In** (prestige) to earn **Relics** that make every future run faster.

```
tap / miners deal damage → rock breaks → ore chunks fly to the gold counter
      ↑                                                         ↓
 upgrades, abilities, relics  ←  spend gold / gems / relics  ←  descend, beat bosses
```

Session rhythm:
- **Seconds:** tapping, crits, combo meter, ore juice, damage numbers.
- **Minutes:** buying miner levels, milestones (×2 at levels 10/25/50/…), one-off upgrades, abilities.
- **Tens of minutes:** biome changes, bosses, golden mole events, achievements.
- **Hours / days:** prestige (Cave-In), relic tree, offline earnings.

## 2. Screen layout

Desktop (≥ 960px): two columns.

```
┌───────────────────────────────────────────────────────────────┬────────────────────────┐
│  GOLD 1.24M  (+3.4K/s)   GEMS 12   RELICS 0          ⚙ menu   │ [Miners][Upgrades][Gear]│
├───────────────────────────────────────────────────────────────┤ [Relics][Trophies][⋯]   │
│  ◀  DEPTH 23 · Crystal Grotto  ▶      Rock ●●●●○○○○○○  [Auto] │  Buy: x1 x10 x25 MAX    │
│                                                               │ ┌────────────────────┐  │
│     (animated canvas scene: parallax cave, stalactites,      │ │(portrait) Pip  Lv 34│ │
│      lamp-lit miners swinging around the big rock,            │ │ 1.2K DPS   [Hire 4K]│ │
│      ore chunks, particles, damage numbers, golden mole)      │ └────────────────────┘  │
│                                                               │   ... more miners ...   │
│   BOSS: Geode Guardian  ████████░░░░  0:21                    │                         │
│                                                               │                         │
│   [⚡ Power Strike] [💰 Gold Rush] [⚙ Overdrive] [🍀 Lucky] … │                         │
└───────────────────────────────────────────────────────────────┴────────────────────────┘
```

Mobile (< 960px): scene on top (≈ 55% height), tabbed panel below, top bar condensed.

Visual language: rounded cartoon UI (Fredoka font), chunky buttons with drop-shadow "press" states,
dark cave palette accented by each biome's colour, warm gold for currency, cyan for gems, violet for relics.

## 3. Characters (all drawn procedurally in canvas — no image assets)

Chibi proportions: big head, helmet with glowing lamp (casts a light cone), blinking eyes, squash & stretch.

| # | Miner | Kind | Animation |
|---|-------|------|-----------|
| 1 | Pip the Digger | human | wind-up → fast pickaxe strike, mouth pops "o" on impact |
| 2 | Brin the Driller | human (big beard) | vibrating drill, sparks stream |
| 3 | Tess the Demolitionist | human | tosses lit dynamite in an arc → explosion |
| 4 | Moss the Mole | animal | furious claw-digging, dirt spray |
| 5 | Bolt-9 | robot | piston arm punches, LED eyes, antenna blink |
| 6 | Sage the Geomancer | wizard | staff glows, magic bolts fly to rock |
| 7 | Grum the Golem | rock creature | huge slow two-fist slam, screen shake |
| 8 | Nova the Star Miner | astronaut | continuous laser beam |
| 9 | Ember the Drakeling | baby dragon | flaps, breathes fire bursts |
| 10 | Umbra the Void Walker | hooded mystic | portal rifts tear chunks out |

Plus: **Boss Rocks** (rocks with angry faces whose eyes follow the cursor), **Golden Mole** (peeks out of a hole,
click it for a reward), **Treasure Rocks** (gold-banded chests of ore).

Miners walk in when first hired, show a sparkle burst on milestones, and work at a speed that scales with Overdrive.
Panel portraits are rendered with the same drawing code, so the list matches the scene.

## 4. Progression content

### Biomes (10 depths each, then endless)
1. Mossy Quarry · 2. Copper Caverns · 3. Crystal Grotto · 4. Fungal Hollow · 5. Magma Depths ·
6. Frozen Abyss · 7. Sunken Ruins · 8. Amber Hive · 9. Starfall Chasm · 10. The Void Core · then *Endless Abyss* (cycling palettes, ever-growing HP).

Each biome has its own palette, background silhouettes, ambient particles (spores, embers, snow, sparkles…),
ore colours and a named boss.

### Depth structure
- Normal depth: break 10 rocks to descend.
- Every 5th depth: **mini-boss** (×8 HP, 30 s timer). Every 10th: **biome boss** (×14 HP, 30 s, gems on first kill).
- Fail a boss → drop back to farming the previous depth; "Fight Boss" button to retry.
- Navigate freely between depth 1 and max depth; **Auto-advance** toggle.

### Currencies
- **Gold** – from rocks; buys miners, pickaxe levels, upgrades.
- **Gems** – bosses, achievements, golden mole; buys time warps, boosts, permanent perks.
- **Relics** – from Cave-In (prestige); each unspent relic = +5 % damage & gold, and they buy permanent relic upgrades.

### Systems
- **Tap mining:** base tap damage from pickaxe level, crits (5 % base, ×5), **combo meter** (rapid taps up to +100 %).
- **Pickaxe (Gear):** levels raise tap damage; every 25 levels the pickaxe evolves (Wood → Stone → Copper → Iron →
  Gold → Crystal → Obsidian → Mythril → Starmetal → Voidglass), changing the visual cursor and the tool shown.
- **Miners:** cost ×1.075 per level, ×2 milestones at levels 10, 25, 50, 75, 100, 150, 200, 300, 400, 500.
- **Upgrades:** one-off purchases; per-miner ×2/×2/×3/×4 at levels 10/25/50/100, plus global upgrades
  (tap share of DPS, crit, gold, treasure chance, ability power).
- **Abilities (keys 1-5):** Power Strike, Gold Rush, Overdrive, Lucky Lamp, Earthquake — unlocked by depth, with cooldowns.
- **Golden Mole:** random event every ~2-4 min; rewards gold, gems or a 15 s ×7 Frenzy.
- **Achievements (Trophies):** ~45, each +2 % global damage, many give gems.
- **Cave-In (prestige):** available from depth 30; relics scale with max depth.
- **Relic upgrades:** tap power, miner power, gold, boss timer, cooldowns, offline gains, mole frequency,
  auto-tapper, crit chance, seed fund.
- **Gem shop:** time warps, ability refresh, summon mole, permanent Lantern of Fortune.
- **Offline earnings:** "Welcome back" modal with summary (50 % efficiency, up to 8 h, improvable).

### Quality-of-life & polish
- Buy amount x1 / x10 / x25 / MAX, affordability glow, "new" badges on tabs.
- Toast notifications, achievement pop-ups, biome title cards, boss intro banner.
- Contextual tutorial hints for the first minutes.
- Synthesised sound effects + generative ambient music per biome (WebAudio, no files), separate toggles.
- Settings: SFX, music, volume, particle quality, number notation (short / scientific), screen shake.
- Autosave every 15 s + on tab hide, export / import save string, hard reset with confirm.
- Stats page (play time, rocks, clicks, best DPS, …).
- Responsive layout, high-DPI canvas, keyboard shortcuts, reduced-motion friendly.

## 5. Architecture

Plain HTML/CSS/JS, no dependencies, classic scripts sharing a `G` namespace (works from `file://`).

| File | Responsibility |
|------|----------------|
| `index.html` | layout skeleton, overlays, modals |
| `css/style.css` | theme, layout, components, animations |
| `js/util.js` | number formatting, RNG, easing, event bus |
| `js/data.js` | all content: biomes, miners, upgrades, abilities, relics, achievements, gem shop |
| `js/core.js` | headless game state, formulas, actions, tick, save/load, offline progress |
| `js/audio.js` | WebAudio SFX and procedural music |
| `js/art.js` | drawing code for characters, rocks, bosses, mole, pickaxes |
| `js/scene.js` | canvas scene: background, layout, particles, animation, canvas input |
| `js/ui.js` | DOM panels, HUD, modals, toasts, tutorial |
| `js/main.js` | bootstrap and the main loop |
| `tools/sim.js` | headless balance simulator (Node) used to tune the curves |

The core emits events (`rockHit`, `rockBroken`, `bossStart`, `achievement`, …) that the scene, UI and audio
subscribe to, so game logic stays independent of presentation and can be simulated in Node.
