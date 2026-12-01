# Deep Delve — Ideas for future updates

Ordered roughly by how much they'd add relative to effort.

## Depth & progression
1. **Miner Gear / Equipment slots.** Rocks occasionally drop helmets, gloves and boots with random stats
   (+% damage to one miner, crit, gold). Gear is visible on the characters, so the crew visibly changes as you play.
2. **Second prestige layer: "Tectonic Shift".** Reset relics for Core Shards, which unlock new miner classes,
   biome modifiers and automation such as auto-buy miners and auto-fight bosses.
3. **Biome-specific mechanics.** Magma rocks that heat up and must be cooled, ice rocks that slow taps until cracked,
   void rocks that teleport around, fungal rocks that spawn mini-rocks.
4. **Skill tree per miner.** At level 100, a miner picks a specialization branch, for example Pip becomes
   "Speed Digger" or "Critical Specialist".
5. **Depth skipping.** When your DPS massively out-scales a depth, skip several depths at once with a "drill-down" animation.
6. **Challenges.** Runs with restrictions, such as "no taps", "only 3 miners" or "bosses have 15s", that award unique relics.

## Engagement & events
7. **Daily expedition / login streak.** A short daily goal with a gem reward and a calendar of streak bonuses.
8. **Quests board.** Rotating objectives ("break 50 treasure rocks", "beat a boss with under 5s left") for gems.
9. **Mine cart minigame.** A random event: ride the cart along a rail, tap to jump gaps and collect ore.
10. **Seasonal biomes.** Halloween pumpkin caverns, a winter festival with presents, and similar.
11. **More random events.** A cave troll that steals gold unless clicked, a gem geyser, a lost miner to rescue
    who joins temporarily.

## Presentation polish
12. **Sprite caching.** Pre-render miner animation frames to offscreen canvases so phones can run more particles.
13. **Character reactions.** Miners cheer when a boss breaks, cower when one appears, and fall asleep if you go idle.
14. **Photo mode / share card.** Capture the current scene with your depth and stats as a shareable image.
15. **Cosmetic skins.** Gem-purchased outfits (pirate Pip, golden Bolt-9) and pickaxe trails.
16. **Accessibility.** Colour-blind palettes, larger text option, full keyboard navigation of panels.
17. **Localisation.** Extract strings and add translations.

## Tech
18. **PWA / offline install.** A manifest plus service worker so the game installs to the home screen and works offline.
19. **Cloud save.** Optional account sync across devices.
20. **Leaderboards.** Deepest depth, fastest depth-50 run, most relics.
21. **Automated tests.** Unit tests for the core formulas and a Playwright smoke test in CI.
22. **Balance dashboard.** Extend `tools/sim.js` to output charts of time-to-depth per run, for tuning new content.
