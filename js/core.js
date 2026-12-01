/* Deep Delve — headless game core: state, formulas, actions, tick, save/load */
(function (G) {
  'use strict';

  const SAVE_KEY = 'deepdelve_save_v1';
  const VERSION = 1;
  const RESPAWN_DELAY = 0.32;
  const BOSS_TIME = 30;

  function freshStats() {
    return { clicks: 0, rocksBroken: 0, totalGold: 0, bossesDefeated: 0, molesCaught: 0, crits: 0, prestiges: 0,
      abilitiesUsed: 0, treasures: 0, maxCombo: 0, minersHired: 0, maxMinerLevel: 0, bestDps: 0, playTime: 0,
      maxDepth: 1, gemsEarned: 0, relicsEarned: 0 };
  }

  function newState() {
    return {
      version: VERSION,
      gold: 0, gems: 0, relics: 0,
      depth: 1, maxDepth: 1, runMaxDepth: 1, kills: 0,
      rock: null, respawn: 0.2,
      bossTimer: 0, bossFailed: false, autoAdvance: true,
      pickLevel: 1,
      miners: G.MINERS.map(() => 0),
      upgrades: {}, relicUp: {}, gemPerm: {},
      abilities: {}, buffs: { frenzy: 0 },
      achievements: {},
      combo: 0, comboTimer: 0,
      mole: null, moleTimer: 75,
      stats: freshStats(),
      runStats: { time: 0, gold: 0 },
      settings: { sfx: true, music: true, volume: 0.6, particles: 'high', notation: 'short', shake: true },
      tutorial: {},
      buyAmount: 1,
      lastSave: Date.now(),
      created: Date.now(),
    };
  }

  let S = newState();
  const C = { dps: 0, tap: 0, minerDps: [], goldMult: 1, critChance: 0.05, critMult: 5, comboMax: 100, tapShare: 0, treasureChance: 0.04, globalMult: 1 };
  G.C = C;
  Object.defineProperty(G, 'S', { get: () => S, configurable: true });

  // ---------------- Formulas ----------------
  function biomeIndex(d) { return Math.floor((d - 1) / G.DEPTHS_PER_BIOME); }
  function biomeOf(d) { const i = biomeIndex(d); return G.BIOMES[i % G.BIOMES.length]; }
  function isBossDepth(d) { return d % 5 === 0; }
  function isBigBoss(d) { return d % 10 === 0; }
  function rockHP(d) {
    const x = d - 1;
    let hp = 10 * Math.pow(1.66, x) * (1 + 0.05 * x);
    if (d > 100) hp *= Math.pow(1.02, d - 100); // endless steepening
    return Math.ceil(hp);
  }
  function rockGold(d) { return Math.max(1, Math.ceil(rockHP(d) * 0.055 + 3)); }
  function bossHPMult(d) { return isBigBoss(d) ? 14 : 8; }
  function bossGoldMult(d) { return isBigBoss(d) ? 12 : 6; }
  function levelMult(lvl) { let m = 1; for (const t of G.MILESTONES) if (lvl >= t) m *= 2; else break; return m; }
  function nextMilestone(lvl) { for (const t of G.MILESTONES) if (lvl < t) return t; return null; }
  function minerCost(i, n) { return G.geoSum(G.MINERS[i].cost, G.MINER_COST_GROWTH, S.miners[i], n); }
  function minerMax(i, money) { return G.geoMax(G.MINERS[i].cost, G.MINER_COST_GROWTH, S.miners[i], money); }
  function pickCost(n) { return G.geoSum(G.PICK_COST_BASE, G.PICK_COST_GROWTH, S.pickLevel - 1, n); }
  function pickMax(money) { return G.geoMax(G.PICK_COST_BASE, G.PICK_COST_GROWTH, S.pickLevel - 1, money); }
  function pickBase(L) { return L * Math.pow(2, Math.floor(L / 25)) * (1 + 0.5 * Math.floor(L / 100)); }
  function pickTier(L) { return Math.min(G.PICK_TIERS.length - 1, Math.floor(L / 25)); }
  function relicLvl(id) { return S.relicUp[id] || 0; }
  function relicsForDepth(d) { return d < 30 ? 0 : Math.floor(Math.pow(d - 20, 1.5) / 5 * Math.pow(1.06, d - 30)); }
  function pendingRelics() { return Math.max(0, relicsForDepth(S.runMaxDepth)); }
  function bossTimeMax() { return BOSS_TIME + 3 * relicLvl('r_boss'); }
  function offlineRate() { return 0.5 + 0.1 * relicLvl('r_offline'); }
  function offlineCapH() { return 8 + 2 * relicLvl('r_offline'); }
  function cdMult() { return 1 - 0.05 * relicLvl('r_cd'); }
  function achCount() { return Object.keys(S.achievements).length; }

  function upgradeAvailable(u) {
    if (S.upgrades[u.id]) return false;
    if (u.req.miner !== undefined) return S.miners[u.req.miner] >= u.req.level;
    if (u.req.depth !== undefined) return S.maxDepth >= u.req.depth;
    return true;
  }

  // ---------------- Recalculate derived values ----------------
  function recalc() {
    const minerMult = G.MINERS.map(() => 1);
    let allMiners = 1, tapMult = 1, tapShare = 0, crit = 0.05, critMult = 5, gold = 1, treasure = 1, comboMax = 100;
    C.abilityMult = {};
    for (const u of G.UPGRADES) {
      if (!S.upgrades[u.id]) continue;
      const e = u.effect;
      if (e.type === 'minerMult') minerMult[e.miner] *= e.mult;
      else if (e.type === 'allMiners') allMiners *= e.mult;
      else if (e.type === 'tapMult') tapMult *= e.mult;
      else if (e.type === 'tapShare') tapShare += e.pct;
      else if (e.type === 'crit') crit += e.chance;
      else if (e.type === 'critMult') critMult += e.add;
      else if (e.type === 'gold') gold *= e.mult;
      else if (e.type === 'treasure') treasure *= e.mult;
      else if (e.type === 'combo') comboMax += e.max;
      else if (e.type === 'ability') C.abilityMult[e.id] = (C.abilityMult[e.id] || 1) * e.mult;
    }
    const relicBonus = 1 + S.relics * G.RELIC_BONUS;
    const achBonus = 1 + achCount() * G.ACH_BONUS;
    const global = relicBonus * achBonus;
    C.relicBonus = relicBonus; C.achBonus = achBonus; C.globalMult = global;
    const minerGlobal = global * allMiners * Math.pow(1.25, relicLvl('r_miner')) * (S.gemPerm.helmet ? 2 : 1);
    let dps = 0;
    C.minerDps = G.MINERS.map((m, i) => {
      const l = S.miners[i];
      if (!l) return 0;
      const v = m.dps * l * levelMult(l) * minerMult[i] * minerGlobal;
      dps += v; return v;
    });
    C.minerMultRaw = minerMult; C.minerGlobal = minerGlobal;
    C.dps = dps;
    C.tapShare = tapShare;
    C.tapBase = pickBase(S.pickLevel) * tapMult * global * Math.pow(1.3, relicLvl('r_tap'));
    C.tap = C.tapBase + tapShare * dps;
    C.critChance = Math.min(1, crit + 0.01 * relicLvl('r_crit'));
    C.critMult = critMult;
    C.goldMult = gold * global / achBonus * Math.pow(1.2, relicLvl('r_gold')) * (S.gemPerm.lantern ? 2 : 1); // achievements boost damage, not gold
    C.treasureChance = 0.04 * treasure;
    C.comboMax = comboMax;
    if (dps > S.stats.bestDps) S.stats.bestDps = dps;
  }

  // ---------------- Rocks ----------------
  function depthCleared(d) { return d < S.maxDepth; }
  function rocksNeeded(d) { return isBossDepth(d) ? 1 : G.ROCKS_PER_DEPTH; }

  function spawnRock() {
    const d = S.depth;
    const boss = isBossDepth(d) && !depthCleared(d);
    let type = 'normal';
    if (boss) type = isBigBoss(d) ? 'bigboss' : 'boss';
    else if (Math.random() < C.treasureChance) type = 'treasure';
    let hp = rockHP(d);
    if (boss) hp *= bossHPMult(d);
    if (type === 'treasure') hp *= 1.5;
    const b = biomeOf(d);
    S.rock = { hp, max: hp, type, seed: (Math.random() * 1e9) | 0,
      name: boss ? b.boss[isBigBoss(d) ? 1 : 0] : type === 'treasure' ? 'Treasure Rock' : null };
    if (boss) { S.bossTimer = bossTimeMax(); G.emit('bossStart', S.rock); }
    G.emit('rockSpawn', S.rock);
  }

  function damage(amount, src) {
    const r = S.rock;
    if (!r || S.respawn > 0) return 0;
    r.hp -= amount;
    if (r.hp <= 0) breakRock();
    return amount;
  }

  function breakRock() {
    const r = S.rock, d = S.depth;
    let g = rockGold(d);
    if (r.type === 'boss' || r.type === 'bigboss') g *= bossGoldMult(d);
    if (r.type === 'treasure') { g *= 10; S.stats.treasures++; }
    g *= C.goldMult * (abilityActive('rush') ? 3 : 1);
    gainGold(g);
    S.stats.rocksBroken++;
    let gems = 0;
    if (r.type === 'boss' || r.type === 'bigboss') {
      S.stats.bossesDefeated++;
      S.bossTimer = 0;
      if (d === S.maxDepth) { gems = r.type === 'bigboss' ? 3 + Math.floor(d / 20) : 1; }
      S.bossFailed = false;
    }
    if (r.type === 'treasure' && Math.random() < 0.25) gems += 1;
    if (gems) gainGems(gems);
    G.emit('rockBroken', { rock: r, gold: g, gems, depth: d });
    S.rock = null;
    S.respawn = RESPAWN_DELAY;
    // progression
    if (d === S.maxDepth) {
      S.kills++;
      if (S.kills >= rocksNeeded(d)) {
        S.maxDepth++;
        if (S.maxDepth > S.runMaxDepth) S.runMaxDepth = S.maxDepth;
        if (S.maxDepth > S.stats.maxDepth) S.stats.maxDepth = S.maxDepth;
        G.emit('depthUnlocked', S.maxDepth);
        if (S.autoAdvance) changeDepth(d + 1);
      }
    } else if (S.autoAdvance && d < S.maxDepth) {
      changeDepth(d + 1);
    }
  }

  function changeDepth(d) {
    d = G.clamp(d, 1, S.maxDepth);
    if (d === S.depth && S.rock) return;
    const prevBiome = biomeIndex(S.depth);
    S.depth = d;
    S.kills = 0;
    S.rock = null;
    S.bossTimer = 0;
    S.respawn = Math.max(S.respawn, RESPAWN_DELAY);
    G.emit('depthChange', { depth: d, biomeChanged: biomeIndex(d) !== prevBiome });
  }

  function gainGold(g) { S.gold += g; S.stats.totalGold += g; S.runStats.gold += g; }
  function gainGems(n) { S.gems += n; S.stats.gemsEarned += n; G.emit('gems', n); }

  // ---------------- Taps ----------------
  function tap(isAuto) {
    if (!S.rock || S.respawn > 0) return null;
    let dmg = C.tap;
    if (!isAuto) {
      S.stats.clicks++;
      S.combo = Math.min(C.comboMax, S.combo + 1);
      S.comboTimer = 1.1;
      if (S.combo > S.stats.maxCombo) S.stats.maxCombo = S.combo;
    }
    dmg *= 1 + S.combo / 100;
    const crit = abilityActive('lucky') || Math.random() < C.critChance;
    if (crit) { dmg *= C.critMult; S.stats.crits++; }
    const res = { dmg, crit, auto: !!isAuto, type: S.rock.type };
    G.emit('tap', res);
    damage(dmg, 'tap');
    return res;
  }

  // ---------------- Purchases ----------------
  function buyAmountFor(costFn, maxFn) {
    const a = S.buyAmount;
    if (a === 'max') { const n = maxFn(S.gold); return { n: Math.max(1, n), cost: costFn(Math.max(1, n)) }; }
    return { n: a, cost: costFn(a) };
  }
  function minerQuote(i) { return buyAmountFor(n => minerCost(i, n), m => minerMax(i, m)); }
  function pickQuote() { return buyAmountFor(n => pickCost(n), m => pickMax(m)); }

  function buyMiner(i, n) {
    if (n === undefined) n = minerQuote(i).n;
    const cost = minerCost(i, n);
    if (S.gold < cost || n <= 0) return false;
    const before = S.miners[i];
    S.gold -= cost;
    S.miners[i] += n;
    if (before === 0) { S.stats.minersHired = S.miners.filter(l => l > 0).length; }
    if (S.miners[i] > S.stats.maxMinerLevel) S.stats.maxMinerLevel = S.miners[i];
    const ms = G.MILESTONES.filter(t => before < t && S.miners[i] >= t);
    recalc();
    G.emit('minerBought', { i, before, after: S.miners[i], hired: before === 0, milestone: ms.length ? ms[ms.length - 1] : 0 });
    return true;
  }

  function buyPick(n) {
    if (n === undefined) n = pickQuote().n;
    const cost = pickCost(n);
    if (S.gold < cost || n <= 0) return false;
    const tierBefore = pickTier(S.pickLevel);
    S.gold -= cost;
    S.pickLevel += n;
    recalc();
    G.emit('pickBought', { level: S.pickLevel, newTier: pickTier(S.pickLevel) !== tierBefore });
    return true;
  }

  function buyUpgrade(id) {
    const u = G.UPGRADES.find(x => x.id === id);
    if (!u || !upgradeAvailable(u) || S.gold < u.cost) return false;
    S.gold -= u.cost;
    S.upgrades[id] = true;
    recalc();
    G.emit('upgradeBought', u);
    return true;
  }

  // ---------------- Abilities ----------------
  function abilityState(id) { return S.abilities[id] || (S.abilities[id] = { cd: 0, active: 0 }); }
  function abilityActive(id) { const a = S.abilities[id]; return !!(a && a.active > 0); }
  function abilityUnlocked(a) { return S.maxDepth >= a.unlock; }
  function useAbility(id) {
    const a = G.ABILITIES.find(x => x.id === id);
    const st = abilityState(id);
    if (!a || !abilityUnlocked(a) || st.cd > 0) return false;
    st.cd = a.cd * cdMult();
    st.active = a.dur;
    S.stats.abilitiesUsed++;
    if (id === 'strike') {
      const amt = (C.dps * 40 + C.tap * 40) * (C.abilityMult.strike || 1);
      G.emit('ability', { id, amount: amt });
      if (S.rock && S.respawn <= 0) damage(amt, 'ability');
    } else {
      G.emit('ability', { id });
    }
    return true;
  }

  // ---------------- Relics / prestige ----------------
  function buyRelic(id) {
    const r = G.RELICS.find(x => x.id === id);
    const l = relicLvl(id);
    if (!r || (r.max && l >= r.max)) return false;
    const c = r.cost(l);
    if (S.relics < c) return false;
    S.relics -= c;
    S.relicUp[id] = l + 1;
    recalc();
    G.emit('relicBought', r);
    return true;
  }

  function prestige() {
    const gain = pendingRelics();
    if (gain <= 0) return false;
    const keep = { gems: S.gems, relics: S.relics + gain, relicUp: S.relicUp, gemPerm: S.gemPerm, achievements: S.achievements,
      stats: S.stats, settings: S.settings, tutorial: S.tutorial, buyAmount: S.buyAmount, created: S.created };
    S = Object.assign(newState(), keep);
    S.stats.prestiges++;
    S.stats.relicsEarned += gain;
    S.gold = relicLvl('r_seed') ? 50 * Math.pow(12, relicLvl('r_seed')) : 0;
    S.moleTimer = 40;
    recalc();
    G.emit('prestige', gain);
    G.emit('depthChange', { depth: 1, biomeChanged: true });
    return gain;
  }

  // ---------------- Gem shop ----------------
  function idleGoldPerSec() {
    const d = S.depth;
    const hp = rockHP(d);
    const rps = Math.min(C.dps / hp, 1 / (RESPAWN_DELAY + 0.05));
    return rps * rockGold(d) * C.goldMult;
  }
  function buyGem(id) {
    const g = G.GEMSHOP.find(x => x.id === id);
    if (!g || S.gems < g.cost) return false;
    if (g.once && S.gemPerm[id]) return false;
    S.gems -= g.cost;
    if (g.kind === 'warp') { const amt = idleGoldPerSec() * g.hours * 3600; gainGold(amt); G.emit('warp', amt); }
    else if (g.kind === 'refresh') { for (const k in S.abilities) S.abilities[k].cd = 0; }
    else if (g.kind === 'mole') { spawnMole(); }
    else if (g.kind === 'perm') { S.gemPerm[id] = true; recalc(); }
    G.emit('gemBought', g);
    return true;
  }

  // ---------------- Golden mole ----------------
  function moleInterval() { return G.rand(110, 220) / (1 + 0.15 * relicLvl('r_mole')); }
  function spawnMole() { S.mole = { t: 9, x: G.rand(0.12, 0.88), id: Math.random() }; G.emit('moleSpawn', S.mole); }
  function catchMole() {
    if (!S.mole) return null;
    S.mole = null;
    S.stats.molesCaught++;
    S.moleTimer = moleInterval();
    const roll = Math.random();
    let reward;
    if (roll < 0.2) { const n = G.randInt(2, 4); gainGems(n); reward = { kind: 'gems', amount: n }; }
    else if (roll < 0.55) { S.buffs.frenzy = 15; reward = { kind: 'frenzy' }; }
    else {
      const amt = Math.max(idleGoldPerSec() * 90, rockGold(S.depth) * 25 * C.goldMult) * (abilityActive('rush') ? 3 : 1);
      gainGold(amt); reward = { kind: 'gold', amount: amt };
    }
    G.emit('moleCaught', reward);
    return reward;
  }

  // ---------------- Achievements ----------------
  function checkAchievements() {
    let changed = false;
    for (const a of G.ACHIEVEMENTS) {
      if (S.achievements[a.id]) continue;
      if ((S.stats[a.stat] || 0) >= a.target) {
        S.achievements[a.id] = Date.now();
        if (a.gems) gainGems(a.gems);
        changed = true;
        G.emit('achievement', a);
      }
    }
    if (changed) recalc();
  }

  // ---------------- Tick ----------------
  let achTimer = 0;
  function tick(dt) {
    S.stats.playTime += dt;
    S.runStats.time += dt;
    // buffs & abilities
    for (const id in S.abilities) {
      const a = S.abilities[id];
      if (a.cd > 0) a.cd = Math.max(0, a.cd - dt);
      if (a.active > 0) { a.active = Math.max(0, a.active - dt); if (a.active === 0) G.emit('abilityEnd', id); }
    }
    if (S.buffs.frenzy > 0) S.buffs.frenzy = Math.max(0, S.buffs.frenzy - dt);
    // combo decay
    if (S.comboTimer > 0) S.comboTimer -= dt;
    else if (S.combo > 0) S.combo = Math.max(0, S.combo - 40 * dt);
    // respawn
    if (!S.rock) {
      S.respawn -= dt;
      if (S.respawn <= 0) { S.respawn = 0; spawnRock(); }
    }
    // boss timer
    if (S.rock && (S.rock.type === 'boss' || S.rock.type === 'bigboss')) {
      S.bossTimer -= dt;
      if (S.bossTimer <= 0) {
        S.bossFailed = true;
        S.autoAdvance = false;
        G.emit('bossFail', S.rock);
        S.rock = null;
        changeDepth(S.depth - 1);
      }
    }
    // miner damage
    if (S.rock && S.respawn <= 0 && C.dps > 0) {
      damage(C.dps * dpsMult() * dt, 'miners');
    }
    // auto taps
    const autoRate = relicLvl('r_auto') + (abilityActive('quake') ? 25 : 0);
    if (autoRate > 0) {
      S._autoAcc = (S._autoAcc || 0) + autoRate * dt;
      let guard = 0;
      while (S._autoAcc >= 1 && guard++ < 10) { S._autoAcc -= 1; tap(true); }
      if (S._autoAcc > 1) S._autoAcc = 0;
    }
    // mole
    if (S.mole) { S.mole.t -= dt; if (S.mole.t <= 0) { S.mole = null; S.moleTimer = moleInterval(); G.emit('moleEscape'); } }
    else if (S.maxDepth >= 3) { S.moleTimer -= dt; if (S.moleTimer <= 0) spawnMole(); }
    // achievements
    achTimer -= dt;
    if (achTimer <= 0) { achTimer = 1; checkAchievements(); }
  }
  function dpsMult() { return (abilityActive('overdrive') ? 2.5 : 1) * (S.buffs.frenzy > 0 ? 7 : 1); }

  // ---------------- Save / load ----------------
  function serialize() {
    const copy = Object.assign({}, S, { lastSave: Date.now() });
    delete copy._autoAcc;
    return JSON.stringify(copy);
  }
  function save() {
    try { localStorage.setItem(SAVE_KEY, serialize()); S.lastSave = Date.now(); return true; } catch (e) { return false; }
  }
  function migrate(obj) {
    const base = newState();
    const out = Object.assign(base, obj);
    out.stats = Object.assign(freshStats(), obj.stats || {});
    out.settings = Object.assign(newState().settings, obj.settings || {});
    out.buffs = Object.assign({ frenzy: 0 }, obj.buffs || {});
    const m = G.MINERS.map((_, i) => (obj.miners && obj.miners[i]) || 0);
    out.miners = m;
    return out;
  }
  function load() {
    let raw = null;
    try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { raw = null; }
    if (!raw) { recalc(); return null; }
    try { S = migrate(JSON.parse(raw)); } catch (e) { S = newState(); }
    S.rock = null; S.respawn = 0.3; S.mole = null; S.bossTimer = 0;
    if (S.bossFailed === undefined) S.bossFailed = false;
    recalc();
    const away = (Date.now() - (S.lastSave || Date.now())) / 1000;
    return away;
  }
  function exportSave() { return btoa(unescape(encodeURIComponent(serialize()))); }
  function importSave(str) {
    try {
      const obj = JSON.parse(decodeURIComponent(escape(atob(str.trim()))));
      if (!obj || typeof obj !== 'object' || !obj.miners) return false;
      S = migrate(obj); S.rock = null; S.respawn = 0.3; S.mole = null;
      recalc(); save(); return true;
    } catch (e) { return false; }
  }
  function hardReset() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } S = newState(); recalc(); }

  function offlineEarnings(seconds) {
    if (seconds < 60 || C.dps <= 0) return null;
    const capped = Math.min(seconds, offlineCapH() * 3600);
    const gold = idleGoldPerSec() * capped * offlineRate();
    return { seconds, capped, gold, rate: offlineRate() };
  }
  function collectOffline(o, mult) { if (o) gainGold(o.gold * (mult || 1)); }

  function reset(state) { S = state || newState(); recalc(); }

  G.core = {
    newState, reset, recalc, tick, tap, damage, buyMiner, buyPick, buyUpgrade, useAbility, buyRelic, buyGem, prestige,
    changeDepth, catchMole, spawnMole, save, load, exportSave, importSave, hardReset, offlineEarnings, collectOffline,
    minerCost, minerQuote, pickQuote, pickCost, levelMult, nextMilestone, pickBase, pickTier, rockHP, rockGold,
    biomeOf, biomeIndex, isBossDepth, isBigBoss, upgradeAvailable, abilityActive, abilityUnlocked, abilityState,
    relicLvl, pendingRelics, relicsForDepth, bossTimeMax, depthCleared, rocksNeeded, idleGoldPerSec, dpsMult,
    offlineRate, offlineCapH, achCount, cdMult,
  };
})(globalThis.G = globalThis.G || {});
