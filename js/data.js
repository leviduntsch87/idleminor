/* Deep Delve — game content definitions */
(function (G) {
  'use strict';

  // ---------- Biomes ----------
  // particle: dust | spores | sparkle | embers | snow | bubbles | pollen | stars | void | glow
  G.BIOMES = [
    { name: 'Mossy Quarry', sky: ['#2b3a2e', '#141c16'], walls: ['#3d5240', '#2c3d2f', '#1e2b20'], rock: '#7d7a70', ore: ['#c9a66b', '#8fbf6a'], accent: '#9be36b', particle: 'dust', deco: 'moss', boss: ['Grumbling Boulder', 'Mossback Matriarch'] },
    { name: 'Copper Caverns', sky: ['#3b2a22', '#1a110d'], walls: ['#5a3b2b', '#432b1f', '#2c1c14'], rock: '#7a5a48', ore: ['#e8894a', '#4fd1b5'], accent: '#ff9d5c', particle: 'dust', deco: 'beams', boss: ['Verdigris Knuckle', 'The Copper Tyrant'] },
    { name: 'Crystal Grotto', sky: ['#1f2347', '#0d0f24'], walls: ['#2f3570', '#232857', '#171a3c'], rock: '#5d6292', ore: ['#8ee8ff', '#e08cff'], accent: '#8ee8ff', particle: 'sparkle', deco: 'crystals', boss: ['Prism Sentinel', 'Geode Guardian'] },
    { name: 'Fungal Hollow', sky: ['#2c1e3a', '#120c19'], walls: ['#4a2f5c', '#372346', '#241730'], rock: '#6d5a72', ore: ['#c3f56a', '#ff7ac2'], accent: '#c3f56a', particle: 'spores', deco: 'mushrooms', boss: ['Sporecap Brute', 'Mycelium Monarch'] },
    { name: 'Magma Depths', sky: ['#4a1a12', '#1a0806'], walls: ['#5c2416', '#431a10', '#2b0f09'], rock: '#4a3532', ore: ['#ff6a2b', '#ffd23f'], accent: '#ff7a2b', particle: 'embers', deco: 'lava', boss: ['Cinder Fist', 'Molten Colossus'] },
    { name: 'Frozen Abyss', sky: ['#1d3346', '#0a1520'], walls: ['#36586f', '#284457', '#1a2e3d'], rock: '#8aa3b5', ore: ['#bff3ff', '#6ab0ff'], accent: '#bff3ff', particle: 'snow', deco: 'icicles', boss: ['Frostbite Lump', 'The Glacial Warden'] },
    { name: 'Sunken Ruins', sky: ['#14343a', '#071619'], walls: ['#1f4d52', '#173b3f', '#0f292c'], rock: '#5d7470', ore: ['#5ff2c8', '#f2d35f'], accent: '#5ff2c8', particle: 'bubbles', deco: 'pillars', boss: ['Barnacled Idol', 'The Drowned Keeper'] },
    { name: 'Amber Hive', sky: ['#4a3410', '#1c1205'], walls: ['#6b4a14', '#52380f', '#38260a'], rock: '#8a6a3a', ore: ['#ffb31f', '#ff5e3a'], accent: '#ffc53d', particle: 'pollen', deco: 'honeycomb', boss: ['Waxen Hulk', 'The Amber Queen'] },
    { name: 'Starfall Chasm', sky: ['#121a3d', '#05070f'], walls: ['#25306b', '#1b2351', '#111737'], rock: '#3c4270', ore: ['#fff27a', '#7af0ff'], accent: '#fff27a', particle: 'stars', deco: 'meteors', boss: ['Comet Shard', 'The Fallen Star'] },
    { name: 'The Void Core', sky: ['#1e0d2e', '#050208'], walls: ['#341a4d', '#26123a', '#180b26'], rock: '#2e2240', ore: ['#c77dff', '#ff4fd8'], accent: '#c77dff', particle: 'void', deco: 'rifts', boss: ['Hollow Echo', 'The Heart of Nothing'] },
  ];
  G.DEPTHS_PER_BIOME = 10;
  G.ROCKS_PER_DEPTH = 10;

  // ---------- Miners ----------
  G.MINERS = [
    { id: 'pip', name: 'Pip', title: 'the Digger', kind: 'human', tool: 'pickaxe', cost: 10, dps: 1.6, speed: 1.0,
      look: { skin: '#f2c39b', shirt: '#4a90d9', pants: '#3b4a6b', helmet: '#ffcc33', hair: '#6b3e1f', beard: false },
      blurb: 'Eager first hire. Swings a trusty pickaxe all day long.' },
    { id: 'brin', name: 'Brin', title: 'the Driller', kind: 'human', tool: 'drill', cost: 110, dps: 9, speed: 0,
      look: { skin: '#e0a47a', shirt: '#d9534a', pants: '#4b3a2a', helmet: '#f39c12', hair: '#c0612b', beard: true },
      blurb: 'Bushy beard, bigger drill. Never stops grinding.' },
    { id: 'tess', name: 'Tess', title: 'the Demolitionist', kind: 'human', tool: 'dynamite', cost: 1200, dps: 62, speed: 0.55,
      look: { skin: '#9c6644', shirt: '#2fa36b', pants: '#2b3b30', helmet: '#e74c3c', hair: '#1d1d1d', beard: false, goggles: true },
      blurb: 'Fire in the hole! Lobs dynamite with a grin.' },
    { id: 'moss', name: 'Moss', title: 'the Mole', kind: 'mole', tool: 'claws', cost: 14000, dps: 420, speed: 2.6,
      look: { fur: '#6b4b3a', nose: '#ff8fa3' },
      blurb: 'A very good mole. Claws like shovels.' },
    { id: 'bolt', name: 'Bolt-9', title: 'the Robot', kind: 'robot', tool: 'piston', cost: 190000, dps: 3300, speed: 1.4,
      look: { metal: '#9fb3c8', accent: '#36d6ff' },
      blurb: 'Automated excavation unit. Beep boop, rock go poof.' },
    { id: 'sage', name: 'Sage', title: 'the Geomancer', kind: 'human', tool: 'staff', cost: 3e6, dps: 27000, speed: 0.8,
      look: { skin: '#f5d0b0', shirt: '#6a4bc4', pants: '#3a2a6b', helmet: 'wizard', hair: '#e8e8e8', beard: true },
      blurb: 'Speaks to stones. Stones listen, then shatter.' },
    { id: 'grum', name: 'Grum', title: 'the Golem', kind: 'golem', tool: 'fists', cost: 5.5e7, dps: 230000, speed: 0.45,
      look: { stone: '#8c8577', glow: '#7dffb0' },
      blurb: 'Fifteen tonnes of polite, punching boulder.' },
    { id: 'nova', name: 'Nova', title: 'the Star Miner', kind: 'human', tool: 'laser', cost: 1.1e9, dps: 2.1e6, speed: 0,
      look: { skin: '#c68863', shirt: '#eef2f7', pants: '#c9d3df', helmet: 'astro', hair: '#2d1b10', beard: false },
      blurb: 'Fell from orbit, stayed for the minerals.' },
    { id: 'ember', name: 'Ember', title: 'the Drakeling', kind: 'dragon', tool: 'fire', cost: 2.6e10, dps: 2.1e7, speed: 0.7,
      look: { scale: '#e0533c', belly: '#ffd27a' },
      blurb: 'Tiny dragon, enormous appetite for gemstones.' },
    { id: 'umbra', name: 'Umbra', title: 'the Void Walker', kind: 'human', tool: 'void', cost: 8.5e11, dps: 2.5e8, speed: 0.6,
      look: { skin: '#b9a6d9', shirt: '#2a1640', pants: '#1a0e29', helmet: 'hood', hair: '#c77dff', beard: false },
      blurb: 'Pulls rock into places that are not places.' },
  ];
  G.MINER_COST_GROWTH = 1.08;
  G.MILESTONES = [10, 25, 50, 75, 100, 150, 200, 250, 300, 400, 500, 600, 800, 1000];

  // ---------- Pickaxe tiers (every 25 levels) ----------
  G.PICK_TIERS = [
    { name: 'Wooden Pick', head: '#a07a4f', handle: '#6b4a2b' },
    { name: 'Stone Pick', head: '#9a9a9a', handle: '#6b4a2b' },
    { name: 'Copper Pick', head: '#e8894a', handle: '#5b3a22' },
    { name: 'Iron Pick', head: '#d6dde4', handle: '#4b3424' },
    { name: 'Golden Pick', head: '#ffd23f', handle: '#4b3424' },
    { name: 'Crystal Pick', head: '#8ee8ff', handle: '#3c4270' },
    { name: 'Obsidian Pick', head: '#3d2b5c', handle: '#1c1c1c' },
    { name: 'Mythril Pick', head: '#7dffb0', handle: '#2e4a3c' },
    { name: 'Starmetal Pick', head: '#fff27a', handle: '#25306b' },
    { name: 'Voidglass Pick', head: '#c77dff', handle: '#180b26' },
  ];
  G.PICK_COST_BASE = 10;
  G.PICK_COST_GROWTH = 1.1;

  // ---------- Upgrades (one-off, gold) ----------
  // effect types: minerMult{miner,mult} | allMiners{mult} | tapMult{mult} | tapShare{pct} | crit{chance} | critMult{add}
  //               gold{mult} | treasure{mult} | ability{id,mult} | combo{max}
  const U = [];
  const minerUpgradeNames = {
    pip: ['Sharpened Pick', 'Steel-Toe Boots', 'Pip\'s Lucky Hat', 'Legendary Swing'],
    brin: ['Diamond Bit', 'Beard Oil', 'Turbo Gearbox', 'Earth Corer'],
    tess: ['Longer Fuses', 'Shaped Charges', 'Crate of TNT', 'Big Badda Boom'],
    moss: ['Claw Polish', 'Worm Snacks', 'Burrow Instinct', 'Mole Royalty'],
    bolt: ['Firmware v2', 'Hydraulic Piston', 'Overclocked Core', 'Bolt-10 Chassis'],
    sage: ['Runed Staff', 'Earthsong', 'Ley Line Tap', 'Archgeomancy'],
    grum: ['Granite Knuckles', 'Moss Massage', 'Tectonic Slam', 'Mountain Heart'],
    nova: ['Focusing Lens', 'Zero-G Boots', 'Orbital Uplink', 'Supernova Beam'],
    ember: ['Spicy Coal', 'Hoard Instinct', 'Inferno Breath', 'Elder Wings'],
    umbra: ['Whispering Hood', 'Rift Anchor', 'Null Lattice', 'Event Horizon'],
  };
  const reqLv = [10, 25, 50, 100], mults = [2, 2, 3, 4], costMul = [12, 90, 1800, 2.2e5];
  G.MINERS.forEach((m, i) => {
    minerUpgradeNames[m.id].forEach((nm, k) => {
      U.push({ id: m.id + '_u' + k, name: nm, cost: m.cost * costMul[k], req: { miner: i, level: reqLv[k] },
        effect: { type: 'minerMult', miner: i, mult: mults[k] }, desc: m.name + ' deals ×' + mults[k] + ' damage' });
    });
  });
  const globals = [
    { id: 'g_boots', name: 'Sturdy Boots', cost: 2500, req: { depth: 6 }, effect: { type: 'allMiners', mult: 1.5 }, desc: 'All miners deal ×1.5 damage' },
    { id: 'g_teamwork', name: 'Teamwork', cost: 6000, req: { depth: 8 }, effect: { type: 'tapShare', pct: 0.01 }, desc: 'Taps also deal 1% of your miner DPS' },
    { id: 'g_lamp', name: 'Brighter Lamps', cost: 15000, req: { depth: 11 }, effect: { type: 'crit', chance: 0.05 }, desc: '+5% critical tap chance' },
    { id: 'g_carts', name: 'Steel Minecarts', cost: 60000, req: { depth: 14 }, effect: { type: 'gold', mult: 1.5 }, desc: 'Gold from rocks ×1.5' },
    { id: 'g_grip', name: 'Leather Grips', cost: 2.5e5, req: { depth: 17 }, effect: { type: 'tapMult', mult: 2 }, desc: 'Tap damage ×2' },
    { id: 'g_maps', name: 'Prospector Maps', cost: 1e6, req: { depth: 20 }, effect: { type: 'treasure', mult: 2 }, desc: 'Treasure rocks appear twice as often' },
    { id: 'g_teamwork2', name: 'Shared Rhythm', cost: 4e6, req: { depth: 23 }, effect: { type: 'tapShare', pct: 0.02 }, desc: 'Taps deal +2% of miner DPS' },
    { id: 'g_rations', name: 'Hearty Rations', cost: 2e7, req: { depth: 26 }, effect: { type: 'allMiners', mult: 2 }, desc: 'All miners deal ×2 damage' },
    { id: 'g_tnt', name: 'Pocket Dynamite', cost: 8e7, req: { depth: 29 }, effect: { type: 'ability', id: 'strike', mult: 2 }, desc: 'Power Strike damage ×2' },
    { id: 'g_critmult', name: 'Weak-Point Charts', cost: 4e8, req: { depth: 32 }, effect: { type: 'critMult', add: 5 }, desc: 'Critical taps deal +5× damage' },
    { id: 'g_combo', name: 'Rhythm Gloves', cost: 2e9, req: { depth: 36 }, effect: { type: 'combo', max: 50 }, desc: 'Combo meter cap +50%' },
    { id: 'g_gold2', name: 'Ore Refinery', cost: 1.5e10, req: { depth: 40 }, effect: { type: 'gold', mult: 2 }, desc: 'Gold from rocks ×2' },
    { id: 'g_union', name: 'Miners\' Union', cost: 1.2e11, req: { depth: 45 }, effect: { type: 'allMiners', mult: 2 }, desc: 'All miners deal ×2 damage' },
    { id: 'g_teamwork3', name: 'Hive Mind', cost: 1.5e12, req: { depth: 50 }, effect: { type: 'tapShare', pct: 0.03 }, desc: 'Taps deal +3% of miner DPS' },
    { id: 'g_lamp2', name: 'Sunstone Lamps', cost: 2e13, req: { depth: 55 }, effect: { type: 'crit', chance: 0.05 }, desc: '+5% critical tap chance' },
    { id: 'g_gold3', name: 'Gem Polishers', cost: 3e14, req: { depth: 60 }, effect: { type: 'gold', mult: 2 }, desc: 'Gold from rocks ×2' },
    { id: 'g_deep', name: 'Deep Core Rigs', cost: 5e15, req: { depth: 66 }, effect: { type: 'allMiners', mult: 3 }, desc: 'All miners deal ×3 damage' },
    { id: 'g_grip2', name: 'Titan Gauntlets', cost: 8e16, req: { depth: 72 }, effect: { type: 'tapMult', mult: 3 }, desc: 'Tap damage ×3' },
    { id: 'g_gold4', name: 'Philosopher\'s Cart', cost: 1.5e18, req: { depth: 80 }, effect: { type: 'gold', mult: 3 }, desc: 'Gold from rocks ×3' },
    { id: 'g_final', name: 'Heart of the Mountain', cost: 4e19, req: { depth: 90 }, effect: { type: 'allMiners', mult: 5 }, desc: 'All miners deal ×5 damage' },
  ];
  G.UPGRADES = U.concat(globals);

  // ---------- Abilities ----------
  G.ABILITIES = [
    { id: 'strike', name: 'Power Strike', key: '1', unlock: 3, cd: 45, dur: 0, color: '#ffb02e', icon: 'strike', desc: 'Slam the rock for 40 seconds of miner damage + 40 taps.' },
    { id: 'rush', name: 'Gold Rush', key: '2', unlock: 7, cd: 150, dur: 20, color: '#ffd23f', icon: 'coin', desc: '×3 gold from rocks for 20s.' },
    { id: 'overdrive', name: 'Overdrive', key: '3', unlock: 12, cd: 210, dur: 20, color: '#36d6ff', icon: 'gear', desc: 'Miners work ×2.5 as hard for 20s.' },
    { id: 'lucky', name: 'Lucky Lamp', key: '4', unlock: 18, cd: 270, dur: 15, color: '#7dffb0', icon: 'clover', desc: 'Every tap is a critical hit for 15s.' },
    { id: 'quake', name: 'Earthquake', key: '5', unlock: 28, cd: 480, dur: 12, color: '#c77dff', icon: 'quake', desc: 'The ground shakes: 25 auto-taps per second for 12s.' },
  ];

  // ---------- Relic upgrades (prestige shop) ----------
  G.RELICS = [
    { id: 'r_tap', name: 'Ancestral Pick', icon: '⛏', max: 0, cost: l => Math.ceil(2 * Math.pow(1.45, l)), desc: l => '×' + G.fmt(Math.pow(1.3, l), 2) + ' tap damage', per: '×1.3 tap damage (compounding)' },
    { id: 'r_miner', name: 'Guild Charter', icon: '👷', max: 0, cost: l => Math.ceil(2 * Math.pow(1.45, l)), desc: l => '×' + G.fmt(Math.pow(1.25, l), 2) + ' miner damage', per: '×1.25 miner damage (compounding)' },
    { id: 'r_gold', name: 'Midas Ore', icon: '💰', max: 0, cost: l => Math.ceil(3 * Math.pow(1.5, l)), desc: l => '×' + G.fmt(Math.pow(1.2, l), 2) + ' gold', per: '×1.2 gold (compounding)' },
    { id: 'r_seed', name: 'Seed Fund', icon: '🌱', max: 10, cost: l => Math.ceil(3 * Math.pow(1.8, l)), desc: l => 'Start runs with ' + G.fmt(l === 0 ? 0 : 50 * Math.pow(12, l)) + ' gold', per: 'more starting gold' },
    { id: 'r_boss', name: 'Patience Stone', icon: '⏳', max: 10, cost: l => Math.ceil(2 * Math.pow(1.6, l)), desc: l => '+' + (l * 3) + 's boss timer', per: '+3s boss timer' },
    { id: 'r_cd', name: 'Time Crystal', icon: '🔮', max: 10, cost: l => Math.ceil(3 * Math.pow(1.7, l)), desc: l => '-' + (l * 5) + '% ability cooldowns', per: '-5% cooldowns' },
    { id: 'r_offline', name: 'Dream Lantern', icon: '🏮', max: 10, cost: l => Math.ceil(2 * Math.pow(1.6, l)), desc: l => (50 + l * 10) + '% offline rate, ' + (8 + l * 2) + 'h cap', per: '+10% offline, +2h cap' },
    { id: 'r_mole', name: 'Mole Whistle', icon: '🐹', max: 10, cost: l => Math.ceil(2 * Math.pow(1.6, l)), desc: l => '+' + (l * 15) + '% golden mole frequency', per: '+15% mole frequency' },
    { id: 'r_auto', name: 'Clockwork Tapper', icon: '⚙', max: 10, cost: l => Math.ceil(4 * Math.pow(1.9, l)), desc: l => l + ' auto-taps per second', per: '+1 auto-tap/s' },
    { id: 'r_crit', name: 'Keen Eye', icon: '👁', max: 15, cost: l => Math.ceil(2 * Math.pow(1.5, l)), desc: l => '+' + l + '% crit chance', per: '+1% crit chance' },
  ];
  G.RELIC_BONUS = 0.05; // per unspent relic

  // ---------- Gem shop ----------
  G.GEMSHOP = [
    { id: 'warp1', name: 'Time Warp (30 min)', cost: 10, desc: 'Instantly collect 30 minutes of miner earnings.', kind: 'warp', hours: 0.5 },
    { id: 'warp4', name: 'Time Warp (4 hours)', cost: 50, desc: 'Instantly collect 4 hours of miner earnings.', kind: 'warp', hours: 4 },
    { id: 'refresh', name: 'Fresh Batteries', cost: 5, desc: 'Reset all ability cooldowns.', kind: 'refresh' },
    { id: 'mole', name: 'Mole Bait', cost: 6, desc: 'A Golden Mole appears right now.', kind: 'mole' },
    { id: 'lantern', name: 'Lantern of Fortune', cost: 120, desc: 'Permanent ×2 gold. Survives Cave-Ins.', kind: 'perm', once: true },
    { id: 'helmet', name: 'Golden Helmets', cost: 200, desc: 'Permanent ×2 miner damage. Survives Cave-Ins.', kind: 'perm', once: true },
  ];

  // ---------- Achievements ----------
  const A = [];
  const tiers = (id, name, stat, vals, fmtLabel, gems) => vals.forEach((v, i) => A.push({
    id: id + i, name: name[i] || name[name.length - 1] + ' ' + (i + 1), stat, target: v, desc: fmtLabel(v), gems: gems[i] || 0 }));
  tiers('rocks', ['Pebble Popper', 'Rock Breaker', 'Boulder Basher', 'Mountain Mover', 'Continental Drift'], 'rocksBroken', [10, 100, 1000, 10000, 100000], v => 'Break ' + G.fmt(v) + ' rocks', [1, 2, 5, 10, 20]);
  tiers('clicks', ['Tapper', 'Rapid Tapper', 'Finger of Steel', 'Unstoppable Digit'], 'clicks', [100, 1000, 10000, 50000], v => 'Tap ' + G.fmt(v) + ' times', [1, 3, 5, 10]);
  tiers('depth', ['Getting Dirty', 'Spelunker', 'Deep Diver', 'Core Seeker', 'Abyss Walker', 'Beyond the Core', 'Endless'], 'maxDepth', [10, 20, 30, 50, 75, 100, 150], v => 'Reach depth ' + v, [2, 3, 5, 8, 12, 20, 30]);
  tiers('gold', ['Pocket Change', 'Small Fortune', 'Tycoon', 'Magnate', 'Dragon Hoard', 'Galactic Treasury'], 'totalGold', [1e3, 1e6, 1e9, 1e12, 1e15, 1e20], v => 'Earn ' + G.fmt(v) + ' gold in total', [1, 2, 4, 8, 12, 20]);
  tiers('boss', ['Boss Buster', 'Guardian Breaker', 'Titan Slayer'], 'bossesDefeated', [1, 10, 50], v => 'Defeat ' + v + ' boss rock' + (v > 1 ? 's' : ''), [2, 5, 10]);
  tiers('mole', ['Mole Spotter', 'Mole Wrangler', 'Mole Whisperer'], 'molesCaught', [1, 10, 50], v => 'Catch ' + v + ' golden mole' + (v > 1 ? 's' : ''), [2, 5, 10]);
  tiers('crit', ['Lucky Hit', 'Weak Spot', 'Surgical'], 'crits', [50, 1000, 10000], v => 'Land ' + G.fmt(v) + ' critical taps', [1, 3, 6]);
  tiers('prestige', ['Cave-In!', 'Collapse Veteran', 'Seismic Legend'], 'prestiges', [1, 5, 15], v => 'Cave-In ' + v + ' time' + (v > 1 ? 's' : ''), [5, 10, 25]);
  tiers('abil', ['Hands-On', 'Ability Addict'], 'abilitiesUsed', [10, 200], v => 'Use abilities ' + v + ' times', [2, 5]);
  tiers('treasure', ['Treasure Hunter', 'Chest Collector'], 'treasures', [5, 100], v => 'Crack ' + v + ' treasure rocks', [2, 6]);
  tiers('combo', ['In the Groove'], 'maxCombo', [100], v => 'Reach a full combo meter', [3]);
  tiers('hired', ['Full Crew'], 'minersHired', [10], v => 'Hire all ten miners', [10]);
  tiers('lvl', ['Seasoned', 'Veteran', 'Living Legend'], 'maxMinerLevel', [50, 100, 250], v => 'Get any miner to level ' + v, [2, 5, 10]);
  tiers('dps', ['Rumble', 'Tremor', 'Earthshaker', 'Cataclysm'], 'bestDps', [1e3, 1e6, 1e9, 1e12], v => 'Reach ' + G.fmt(v) + ' miner DPS', [1, 3, 6, 10]);
  tiers('time', ['Settling In', 'Regular', 'Lifer'], 'playTime', [600, 3600, 36000], v => 'Play for ' + G.fmtTime(v), [1, 3, 8]);
  G.ACHIEVEMENTS = A;
  G.ACH_BONUS = 0.02;

  // ---------- Tutorial ----------
  G.TUTORIAL = [
    { id: 'tap', text: 'Tap the rock to mine it!', until: s => s.stats.clicks >= 6 },
    { id: 'hire', text: 'You found gold! Hire <b>Pip</b> in the Miners panel →', until: s => s.miners[0] > 0, when: s => s.gold >= 10 || s.miners[0] > 0 },
    { id: 'progress', text: 'Break 10 rocks to dig to the next depth.', until: s => s.maxDepth >= 2 },
    { id: 'levels', text: 'Level miners up — every <b>10, 25, 50…</b> levels doubles their power.', until: s => s.miners[0] >= 10 || s.maxDepth >= 6 },
    { id: 'boss', text: 'Depth 5 holds a <b>Boss Rock</b>. Break it before the timer runs out!', until: s => s.maxDepth >= 6, when: s => s.maxDepth >= 4 },
    { id: 'ability', text: 'Abilities unlocked! Press <b>1</b> or click the button for a Power Strike.', until: s => s.stats.abilitiesUsed >= 1, when: s => s.maxDepth >= 3 },
  ];
})(globalThis.G = globalThis.G || {});
