// Headless balance simulator: node tools/sim.js [minutes] [tapsPerSec] [runs]
// Plays greedily (best DPS-per-gold purchases, upgrades when affordable, abilities on cooldown)
// and prints when each depth milestone is reached, then prestiges and repeats.
global.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
require('../js/util.js');
require('../js/data.js');
require('../js/core.js');
const G = globalThis.G;
const core = G.core;

const MIN = +(process.argv[2] || 60);
const TPS = +(process.argv[3] || 4);
const RUNS = +(process.argv[4] || 1);
const dt = 0.1;

function step(S) {
  // buy upgrades
  for (const u of G.UPGRADES) if (core.upgradeAvailable(u) && S.gold >= u.cost) core.buyUpgrade(u.id);
  // greedy miner/pick
  for (let k = 0; k < 40; k++) {
    let best = null, bestEff = 0;
    G.MINERS.forEach((m, i) => {
      const cost = core.minerCost(i, 1);
      const l = S.miners[i];
      const gain = m.dps * G.C.minerGlobal * G.C.minerMultRaw[i] * ((l + 1) * core.levelMult(l + 1) - l * core.levelMult(l));
      const eff = gain / cost;
      if (eff > bestEff) { bestEff = eff; best = { kind: 'm', i, cost }; }
    });
    const pc = core.pickCost(1);
    const pgain = (core.pickBase(S.pickLevel + 1) - core.pickBase(S.pickLevel)) * TPS * 2.2 * G.C.tapBase / core.pickBase(S.pickLevel);
    if (pgain / pc > bestEff) best = { kind: 'p', cost: pc };
    if (!best || S.gold < best.cost) break;
    if (best.kind === 'm') core.buyMiner(best.i, 1); else core.buyPick(1);
  }
  for (const a of G.ABILITIES) core.useAbility(a.id);
  if (S.bossFailed && Math.random() < 0.01) { S.autoAdvance = true; core.changeDepth(S.maxDepth); }
  if (S.mole) core.catchMole();
}

core.reset();
let t = 0, tapAcc = 0;
const marks = [5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 120];
for (let run = 0; run < RUNS; run++) {
  const S = G.S;
  let seen = {};
  let lastDepthT = 0, stuck = 0, lastMax = 0;
  const start = t;
  while (t - start < MIN * 60) {
    core.tick(dt); t += dt;
    tapAcc += TPS * dt;
    while (tapAcc >= 1) { tapAcc--; core.tap(false); }
    if (Math.round(t * 10) % 5 === 0) step(G.S);
    if (G.S.maxDepth > lastMax) { lastMax = G.S.maxDepth; lastDepthT = t; }
    for (const m of marks) if (!seen[m] && G.S.maxDepth >= m) { seen[m] = 1;
      console.log(`run ${run} depth ${m} at ${((t - start) / 60).toFixed(1)} min  dps=${G.fmt(G.C.dps)} tap=${G.fmt(G.C.tap)} gold=${G.fmt(G.S.gold)} miners=${G.S.miners.join(',')} pick=${G.S.pickLevel}`); }
    // prestige when stuck for 8 minutes
    if (RUNS > 1 && t - lastDepthT > 480 && core.pendingRelics() > 0) break;
  }
  console.log(`run ${run} end: maxDepth=${G.S.runMaxDepth} time=${((t - start) / 60).toFixed(1)}min relics+${core.pendingRelics()} ach=${core.achCount()} gems=${G.S.gems}`);
  if (run < RUNS - 1) {
    const gain = core.prestige();
    // spend relics greedily on tap/miner/gold
    const budget = G.S.relics * 0.5;
    for (let k = 0; k < 200; k++) { if (G.S.relics < budget || !['r_miner', 'r_tap', 'r_gold', 'r_boss', 'r_auto'].some(id => core.buyRelic(id))) break; }
    console.log(`--- prestige +${gain} relics, holding ${G.S.relics}`);
  }
}
