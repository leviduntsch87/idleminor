# Idle Minor ⛏️

An idle mining game with hand-animated cartoon characters. Tap the rock, hire a crew of ten quirky miners,
dig through ten biomes, smash boss rocks before their timer runs out, and Cave-In for permanent Relics.

**Play:** open `index.html` in a browser. No build step and no dependencies. Everything, art and audio included,
is generated in code. To serve it locally instead:

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## Controls
- **Click / tap** anywhere in the mine to hit the rock (fast taps build the combo meter)
- **1–5**: abilities · **Space**: tap · **← / →**: change depth
- Hold a buy button to buy repeatedly

## Features
- 10 animated miners: digger, driller, demolitionist, mole, robot, geomancer, golem, astronaut, baby dragon, void walker. Each has its own attack animation and effects.
- 10 biomes with unique palettes, decorations, ambient particles and generative music, then an endless abyss
- Boss rocks every 5 depths with faces that follow your cursor, plus treasure rocks and golden moles
- Miner milestones, 60 upgrades, 10 evolving pickaxe tiers, 5 active abilities, combo and crit system
- Cave-In prestige with a 10-item relic shop, a gem shop, 50 trophies, offline earnings and a stats page
- Autosave, export/import, settings for sound, music, particles, notation and screen shake
- Responsive layout for desktop and phone

## Project layout
See [PLAN.md](PLAN.md) for the full design, and [IDEAS.md](IDEAS.md) for what could come next.

`tools/sim.js` is a headless balance simulator: `node tools/sim.js [minutes] [tapsPerSec] [runs]`.
