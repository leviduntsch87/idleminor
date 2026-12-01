/* Idle Minor — DOM user interface: HUD, panels, modals, toasts, tutorial */
(function (G) {
  'use strict';
  const $ = s => document.querySelector(s);
  const fmt = n => G.fmt(n);
  const core = () => G.core;
  const ICON = { coin: '<svg><use href="#i-coin"/></svg>', gem: '<svg><use href="#i-gem"/></svg>', relic: '<svg><use href="#i-relic"/></svg>' };
  const ABILITY_ICON = { strike: 'i-strike', coin: 'i-coin', gear: 'i-gearab', clover: 'i-clover', quake: 'i-quake' };

  let tab = 'miners';
  let tabSig = '';
  let seenAch = 0;
  const el = {};
  let uiTime = 0;

  // ------------------------------------------------------------------ helpers
  function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  function setText(node, txt) { if (node && node.textContent !== txt) node.textContent = txt; }
  function toggleClass(node, cls, on) { if (node && node.classList.contains(cls) !== !!on) node.classList.toggle(cls, !!on); }

  function holdable(btn, fn) {
    let timer = null, delay = 0;
    const stop = () => { clearTimeout(timer); timer = null; };
    const run = () => { if (!fn()) { stop(); return; } delay = Math.max(45, delay * 0.82); timer = setTimeout(run, delay); };
    btn.addEventListener('pointerdown', e => { if (e.button !== 0) return; G.audio.init(); delay = 330; fn(); timer = setTimeout(run, delay); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, stop));
  }

  // ------------------------------------------------------------------ init
  function init() {
    ['gold-val', 'gold-rate', 'gem-val', 'relic-val', 'depth-num', 'biome-name', 'depth-pips', 'depth-prev', 'depth-next', 'auto-btn', 'boss-btn',
      'boss-bar', 'boss-name', 'boss-time', 'boss-hp', 'boss-hp-text', 'boss-timer', 'buffs', 'combo', 'combo-val', 'combo-fill', 'hint',
      'abilities', 'tab-content', 'sum-dps', 'sum-tap', 'toasts', 'modal-root', 'title-card', 'tc-sub', 'tc-title', 'stage']
      .forEach(id => { el[id] = document.getElementById(id); });

    document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => { G.audio.init(); G.audio.sfx.click(); setTab(b.dataset.tab); }));
    document.querySelectorAll('#buybar button').forEach(b => b.addEventListener('click', () => {
      const v = b.dataset.amt; G.S.buyAmount = v === 'max' ? 'max' : +v;
      document.querySelectorAll('#buybar button').forEach(x => x.classList.toggle('active', x === b));
      G.audio.sfx.click(); refreshTab(true);
    }));
    el['depth-prev'].addEventListener('click', () => { G.audio.sfx.click(); G.S.autoAdvance = false; core().changeDepth(G.S.depth - 1); });
    el['depth-next'].addEventListener('click', () => { G.audio.sfx.click(); core().changeDepth(G.S.depth + 1); });
    el['auto-btn'].addEventListener('click', () => { G.audio.sfx.click(); G.S.autoAdvance = !G.S.autoAdvance; if (G.S.autoAdvance && G.S.bossFailed) { G.S.bossFailed = false; } });
    el['boss-btn'].addEventListener('click', () => { G.audio.init(); G.S.autoAdvance = true; G.S.bossFailed = false; core().changeDepth(G.S.maxDepth); });
    $('#btn-settings').addEventListener('click', () => { G.audio.init(); openSettings(); });
    $('#btn-stats').addEventListener('click', () => { G.audio.init(); openStats(); });

    // abilities bar
    G.ABILITIES.forEach(a => {
      const b = h(`<button class="ability" data-id="${a.id}" style="--c:${a.color}" data-tip="ab:${a.id}">
        <span class="key">${a.key}</span><svg><use href="#${ABILITY_ICON[a.icon]}"/></svg><div class="cd"></div><div class="cdt"></div><div class="act-bar"></div></button>`);
      b.addEventListener('click', () => { G.audio.init(); if (!core().useAbility(a.id)) G.audio.sfx.deny(); });
      el.abilities.appendChild(b);
    });
    // tooltip
    const tip = h('<div id="tooltip" hidden></div>'); document.body.appendChild(tip); el.tip = tip;
    document.addEventListener('pointerover', e => {
      const t = e.target.closest && e.target.closest('[data-tip]');
      if (!t || e.pointerType === 'touch') { tip.hidden = true; return; }
      tip.innerHTML = tipHtml(t.dataset.tip);
      tip.hidden = false;
      const r = t.getBoundingClientRect();
      const tr = tip.getBoundingClientRect();
      tip.style.left = G.clamp(r.left + r.width / 2 - tr.width / 2, 8, window.innerWidth - tr.width - 8) + 'px';
      tip.style.top = (r.top - tr.height - 10 < 8 ? r.bottom + 10 : r.top - tr.height - 10) + 'px';
    });

    bindEvents();
    seenAch = core().achCount();
    setTab('miners');
  }

  function tipHtml(key) {
    const [kind, id] = key.split(':');
    if (kind === 'ab') {
      const a = G.ABILITIES.find(x => x.id === id);
      const un = core().abilityUnlocked(a);
      return `<h4 style="color:${a.color}">${a.name} <span class="muted">[${a.key}]</span></h4>${a.desc}<br><span class="muted">${un ? 'Cooldown ' + G.fmtTime(a.cd * core().cdMult()) : 'Unlocks at depth ' + a.unlock}</span>`;
    }
    return '';
  }

  // ------------------------------------------------------------------ events → toasts
  function bindEvents() {
    G.on('achievement', a => {
      toast({ cls: 'ach', icon: '<svg><use href="#i-trophy"/></svg>', title: a.name, text: a.desc + (a.gems ? ` · +${a.gems} gems` : '') + ' · +2% dmg' });
      G.audio.sfx.achievement();
    });
    G.on('depthChange', ev => {
      if (ev.biomeChanged) { titleCard(); G.audio.sfx.biome(); }
      tabSig = '';
    });
    G.on('depthUnlocked', d => {
      G.audio.sfx.depth();
      if ((d - 1) % 10 === 0 && d > 1) {
        const bi = core().biomeIndex(d);
        toast({ cls: 'good', icon: '⛰', title: 'New biome discovered!', text: G.BIOMES[bi % G.BIOMES.length].name + (bi >= G.BIOMES.length ? ' (Abyss ' + Math.floor(bi / G.BIOMES.length) + ')' : '') });
      }
      const ab = G.ABILITIES.find(a => a.unlock === d);
      if (ab) toast({ cls: 'good', icon: `<svg style="color:${ab.color}"><use href="#${ABILITY_ICON[ab.icon]}"/></svg>`, title: 'Ability unlocked: ' + ab.name, text: 'Press ' + ab.key + ' to use it.' });
      if (d === 30) toast({ cls: 'good', icon: ICON.relic, title: 'Cave-In available!', text: 'Collapse the mine for permanent Relics.' });
      if (d === 3) toast({ cls: 'good', icon: '🐹', title: 'Golden Moles roam here', text: 'Click them when they pop up for rewards!' });
    });
    G.on('bossFail', r => toast({ cls: 'bad', icon: '<svg><use href="#i-skull"/></svg>', title: r.name + ' held firm!', text: 'Level up your crew, then hit “Fight Boss!”.' }));
    G.on('bossStart', r => { if (G.S.maxDepth === G.S.depth) toast({ cls: 'bad', icon: '<svg><use href="#i-skull"/></svg>', title: 'BOSS: ' + r.name, text: 'Break it within ' + core().bossTimeMax() + ' seconds!' }); });
    G.on('moleCaught', r => {
      if (r.kind === 'gems') toast({ cls: 'gem', icon: ICON.gem, title: 'Golden Mole!', text: 'It dropped ' + r.amount + ' gems.' });
      else if (r.kind === 'frenzy') toast({ cls: 'good', icon: '🔥', title: 'Golden Mole: FRENZY!', text: 'Miners deal ×7 damage for 15s.' });
      else toast({ cls: 'good', icon: ICON.coin, title: 'Golden Mole!', text: 'Found a stash of ' + fmt(r.amount) + ' gold.' });
    });
    G.on('upgradeBought', () => { G.audio.sfx.buy(); tabSig = ''; });
    G.on('minerBought', () => { G.audio.sfx.buy(); });
    G.on('pickBought', ev => { G.audio.sfx.buy(); if (ev.newTier) { const t = G.PICK_TIERS[core().pickTier(G.S.pickLevel)]; toast({ cls: 'good', icon: '<svg><use href="#i-pick"/></svg>', title: 'Pickaxe evolved!', text: 'Now wielding the ' + t.name + '.' }); G.audio.sfx.milestone(); tabSig = ''; } });
    G.on('relicBought', () => { G.audio.sfx.buy(); });
    G.on('gemBought', g => { G.audio.sfx.gem(); if (g.kind === 'perm') tabSig = ''; });
    G.on('warp', amt => toast({ cls: 'gem', icon: '⏩', title: 'Time Warp!', text: '+' + fmt(amt) + ' gold collected.' }));
    G.on('prestige', gain => { setTimeout(() => toast({ cls: 'good', icon: ICON.relic, title: 'The mine caved in!', text: '+' + fmt(gain) + ' relics. A fresh start, but stronger.' }), 900); tabSig = ''; });
    G.on('gems', n => { bump('gems'); });
  }

  // ------------------------------------------------------------------ toasts
  function toast(o) {
    const t = h(`<div class="toast ${o.cls || ''}"><div class="ti">${o.icon || ''}</div><div><b>${o.title}</b><small>${o.text || ''}</small></div></div>`);
    el.toasts.appendChild(t);
    while (el.toasts.children.length > 4) el.toasts.firstChild.remove();
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, o.time || 3800);
  }

  function titleCard() {
    const d = G.S.depth, bi = core().biomeIndex(d);
    const b = G.BIOMES[bi % G.BIOMES.length];
    const loop = Math.floor(bi / G.BIOMES.length);
    el['tc-sub'].textContent = loop ? 'Endless Abyss · Layer ' + (bi + 1) : 'Biome ' + (bi + 1) + ' of ' + G.BIOMES.length;
    el['tc-title'].textContent = b.name;
    el['tc-sub'].style.color = b.accent;
    const tc = el['title-card'];
    tc.hidden = true; void tc.offsetWidth; tc.hidden = false;
    tc.style.animation = 'none'; void tc.offsetWidth; tc.style.animation = '';
    clearTimeout(tc._t); tc._t = setTimeout(() => { tc.hidden = true; }, 3100);
  }

  // ------------------------------------------------------------------ fly targets
  function targetPos(name, canvas) {
    const node = document.getElementById(name === 'gold' ? 'res-gold' : name === 'gems' ? 'res-gems' : 'res-relics');
    const ic = node.querySelector('.ico') || node;
    const r = ic.getBoundingClientRect(), cr = canvas.getBoundingClientRect();
    return { x: r.left + r.width / 2 - cr.left, y: r.top + r.height / 2 - cr.top };
  }
  function bump(name) {
    const node = document.getElementById(name === 'gold' ? 'res-gold' : name === 'gems' ? 'res-gems' : 'res-relics');
    node.classList.add('bump'); clearTimeout(node._b); node._b = setTimeout(() => node.classList.remove('bump'), 90);
  }

  // ------------------------------------------------------------------ per-frame HUD
  function update(dt) {
    uiTime += dt;
    const S = G.S, C = G.C, c = core();
    G.settingsNotation = S.settings.notation;
    setText(el['gold-val'], fmt(S.gold));
    setText(el['gold-rate'], '+' + fmt(c.idleGoldPerSec() * (c.abilityActive('rush') ? 3 : 1) * c.dpsMult()) + '/s');
    setText(el['gem-val'], fmt(S.gems));
    setText(el['relic-val'], fmt(S.relics));
    setText(el['sum-dps'], fmt(C.dps * c.dpsMult()));
    setText(el['sum-tap'], fmt(C.tap));
    // depth bar
    const b = c.biomeOf(S.depth);
    setText(el['depth-num'], 'Depth ' + S.depth);
    setText(el['biome-name'], b.name);
    el['biome-name'].style.color = b.accent;
    document.documentElement.style.setProperty('--accent', b.accent);
    el['depth-prev'].disabled = S.depth <= 1;
    el['depth-next'].disabled = S.depth >= S.maxDepth;
    setText(el['auto-btn'], S.autoAdvance ? 'Auto ✓' : 'Auto ✗');
    toggleClass(el['auto-btn'], 'on', S.autoAdvance);
    const showBossBtn = S.depth < S.maxDepth && c.isBossDepth(S.maxDepth) && !c.depthCleared(S.maxDepth);
    el['boss-btn'].hidden = !showBossBtn;
    el['auto-btn'].hidden = showBossBtn;
    // pips
    const need = c.rocksNeeded(S.depth), cleared = c.depthCleared(S.depth);
    const pipSig = S.depth + ':' + (cleared ? 'c' : S.kills) + ':' + need;
    if (el['depth-pips']._sig !== pipSig) {
      el['depth-pips']._sig = pipSig;
      if (c.isBossDepth(S.depth) && !cleared) el['depth-pips'].innerHTML = `<span class="pip boss">${c.isBigBoss(S.depth) ? 'BIOME BOSS' : 'BOSS'}</span>`;
      else { let s = ''; for (let i = 0; i < need; i++) s += `<span class="pip ${cleared || i < S.kills ? 'on' : ''}"></span>`; el['depth-pips'].innerHTML = s; }
    }
    // boss bar
    const boss = S.rock && (S.rock.type === 'boss' || S.rock.type === 'bigboss');
    el['boss-bar'].hidden = !boss;
    if (boss) {
      setText(el['boss-name'], S.rock.name);
      setText(el['boss-time'], Math.max(0, S.bossTimer).toFixed(1) + 's');
      el['boss-hp'].style.width = (Math.max(0, S.rock.hp / S.rock.max) * 100).toFixed(1) + '%';
      setText(el['boss-hp-text'], fmt(Math.max(0, S.rock.hp)) + ' / ' + fmt(S.rock.max));
      el['boss-timer'].style.width = (Math.max(0, S.bossTimer / c.bossTimeMax()) * 100).toFixed(1) + '%';
    }
    // combo
    const showCombo = S.combo >= 5;
    el.combo.hidden = !showCombo;
    if (showCombo) {
      setText(el['combo-val'], '+' + Math.floor(S.combo) + '%');
      el['combo-fill'].style.width = (S.combo / C.comboMax * 100) + '%';
      toggleClass(el.combo, 'max', S.combo >= C.comboMax);
    }
    // buffs
    const buffs = [];
    G.ABILITIES.forEach(a => { const st = S.abilities[a.id]; if (st && st.active > 0) buffs.push({ c: a.color, icon: ABILITY_ICON[a.icon], name: a.name, t: st.active }); });
    if (S.buffs.frenzy > 0) buffs.push({ c: '#ff5e5e', icon: 'i-strike', name: 'Frenzy ×7', t: S.buffs.frenzy });
    const bsig = buffs.map(x => x.name).join();
    if (el.buffs._sig !== bsig) { el.buffs._sig = bsig; el.buffs.innerHTML = buffs.map(x => `<div class="buff" style="color:${x.c}"><svg><use href="#${x.icon}"/></svg><span>${x.name} <b></b></span></div>`).join(''); }
    [...el.buffs.children].forEach((n, i) => setText(n.querySelector('b'), Math.ceil(buffs[i].t) + 's'));
    // abilities
    [...el.abilities.children].forEach(btn => {
      const a = G.ABILITIES.find(x => x.id === btn.dataset.id);
      const un = c.abilityUnlocked(a), st = S.abilities[a.id] || { cd: 0, active: 0 };
      toggleClass(btn, 'locked', !un);
      toggleClass(btn, 'ready', un && st.cd <= 0);
      toggleClass(btn, 'active', st.active > 0);
      const cdf = un ? (st.cd > 0 ? st.cd / (a.cd * c.cdMult()) : 0) : 1;
      btn.querySelector('.cd').style.transform = 'scaleY(' + cdf.toFixed(3) + ')';
      setText(btn.querySelector('.cdt'), !un ? 'D' + a.unlock : st.active > 0 ? '' : st.cd > 0 ? G.fmtTime(st.cd) : '');
      btn.querySelector('.act-bar').style.width = st.active > 0 && a.dur ? (st.active / a.dur * 100) + '%' : '0';
    });
    // hint
    updateHint();
  }

  // ------------------------------------------------------------------ tutorial
  function updateHint() {
    const S = G.S;
    let show = null;
    for (const step of G.TUTORIAL) {
      if (S.tutorial[step.id]) continue;
      if (step.until(S)) { S.tutorial[step.id] = true; continue; }
      if (!step.when || step.when(S)) { show = step; break; }
    }
    const node = el.hint;
    if (!show) { node.hidden = true; return; }
    if (node._id !== show.id) { node._id = show.id; node.innerHTML = show.text; }
    node.hidden = false;
  }

  // ------------------------------------------------------------------ tabs
  function setTab(t) {
    tab = t; tabSig = '';
    document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === t));
    document.getElementById('buybar').style.display = (t === 'miners' || t === 'gear') ? '' : 'none';
    if (t === 'trophies') seenAch = core().achCount();
    el['tab-content'].scrollTop = 0;
    refreshTab(true);
  }

  function refreshTab(force) {
    const r = TABS[tab];
    const sig = r.sig();
    if (force || sig !== tabSig) { tabSig = sig; el['tab-content'].innerHTML = ''; r.build(el['tab-content']); }
    r.refresh(el['tab-content']);
  }

  function alerts() {
    const S = G.S, c = core();
    const set = (t, on) => toggleClass(document.querySelector(`.tab[data-tab="${t}"]`), 'alert', on && tab !== t);
    set('miners', G.MINERS.some((m, i) => (i === 0 || S.miners[i - 1] > 0) && S.gold >= c.minerCost(i, 1) && (S.miners[i] === 0)));
    set('upgrades', G.UPGRADES.some(u => c.upgradeAvailable(u) && S.gold >= u.cost));
    set('relics', (c.pendingRelics() > 0 && S.runMaxDepth >= 30 && S.stats.prestiges === 0) || G.RELICS.some(r => (!r.max || c.relicLvl(r.id) < r.max) && S.relics >= r.cost(c.relicLvl(r.id))));
    set('trophies', c.achCount() > seenAch);
    set('gems', S.gems >= 120 && !S.gemPerm.lantern);
  }

  function buyBtn(cls) { return `<button class="buy ${cls || ''}"><div class="top"></div><div class="cost">${cls === 'gem' ? ICON.gem : cls === 'relic' ? ICON.relic : ICON.coin}<span></span></div></button>`; }
  function setBuy(btn, ok, top, cost, kind) {
    btn.disabled = !ok;
    toggleClass(btn, 'ok', ok);
    if (kind) toggleClass(btn, kind, true);
    setText(btn.querySelector('.top'), top);
    setText(btn.querySelector('.cost span'), cost);
  }

  const TABS = {
    // ------------------------------------------------ miners
    miners: {
      sig() { const S = G.S; let n = 0; while (n < G.MINERS.length && S.miners[n] > 0) n++; return 'm' + n + ':' + core().pickTier(S.pickLevel); },
      build(root) {
        const S = G.S;
        let teaser = false;
        G.MINERS.forEach((m, i) => {
          const revealed = S.miners[i] > 0 || i === 0 || S.miners[i - 1] > 0;
          if (!revealed) { if (teaser) return; teaser = true; }
          const card = h(`<div class="card ${revealed ? '' : 'locked'}" data-i="${i}">
            <canvas class="portrait"></canvas>
            <div class="info">
              <div class="name">${revealed ? m.name : '???'} <small>${revealed ? m.title : 'Unknown miner'}</small><span class="lvl"></span></div>
              <div class="sub"></div>
              <div class="mbar"><i></i></div><div class="msub"></div>
            </div>${revealed ? buyBtn() : ''}</div>`);
          root.appendChild(card);
          G.art.drawPortrait(card.querySelector('canvas'), i, { locked: !revealed, tier: core().pickTier(S.pickLevel) });
          if (revealed) holdable(card.querySelector('.buy'), () => core().buyMiner(i));
        });
      },
      refresh(root) {
        const S = G.S, C = G.C, c = core();
        root.querySelectorAll('.card').forEach(card => {
          const i = +card.dataset.i, m = G.MINERS[i], lvl = S.miners[i];
          const btn = card.querySelector('.buy');
          if (!btn) { setText(card.querySelector('.sub'), 'Hire ' + G.MINERS[i - 1].name + ' to reveal'); return; }
          setText(card.querySelector('.lvl'), lvl ? 'Lv ' + lvl : 'Not hired');
          const sub = card.querySelector('.sub');
          if (lvl) {
            const share = C.dps > 0 ? Math.round(C.minerDps[i] / C.dps * 100) : 0;
            const html = `<b>${fmt(C.minerDps[i])}</b> DPS · ${share}% of crew`;
            if (sub._h !== html) { sub._h = html; sub.innerHTML = html; }
          } else {
            const html = m.blurb;
            if (sub._h !== html) { sub._h = html; sub.innerHTML = html; }
          }
          const nm = c.nextMilestone(lvl);
          const prevM = [0].concat(G.MILESTONES).filter(t => t <= lvl).pop();
          card.querySelector('.mbar i').style.width = nm ? ((lvl - prevM) / (nm - prevM) * 100) + '%' : '100%';
          setText(card.querySelector('.msub'), nm ? '×2 damage at Lv ' + nm : 'All milestones reached!');
          const q = c.minerQuote(i);
          const top = lvl === 0 ? 'Hire' : '+' + q.n + ' Lv';
          setBuy(btn, S.gold >= q.cost, top, fmt(q.cost));
          toggleClass(card, 'can', S.gold >= q.cost);
        });
        if (Math.floor(uiTime * 4) !== Math.floor((uiTime - 0.1) * 4)) {
          root.querySelectorAll('.card:not(.locked) canvas').forEach(cv => { const i = +cv.parentElement.dataset.i; if (S.miners[i] > 0) G.art.drawPortrait(cv, i, { t: uiTime + i, tier: c.pickTier(S.pickLevel) }); });
        }
      },
    },
    // ------------------------------------------------ upgrades
    upgrades: {
      sig() { const c = core(); return 'u' + G.UPGRADES.filter(u => c.upgradeAvailable(u)).map(u => u.id).join(','); },
      build(root) {
        const S = G.S, c = core();
        const avail = G.UPGRADES.filter(u => c.upgradeAvailable(u)).sort((a, b) => a.cost - b.cost);
        const bought = Object.keys(S.upgrades).length;
        const top = h(`<div class="section-title" style="display:flex;justify-content:space-between;align-items:center">Available <span>${bought} / ${G.UPGRADES.length} owned</span></div>`);
        root.appendChild(top);
        if (avail.length > 1) {
          const all = h(`<button class="btn gold" style="width:100%;margin-bottom:10px" id="buy-all-upg">Buy all affordable</button>`);
          all.addEventListener('click', () => { let n = 0; avail.forEach(u => { if (core().buyUpgrade(u.id)) n++; }); if (!n) G.audio.sfx.deny(); });
          root.appendChild(all);
        }
        if (!avail.length) root.appendChild(h('<div class="empty">No upgrades available right now.<br>Level up miners and dig deeper to unlock more.</div>'));
        avail.forEach(u => {
          const card = h(`<div class="card" data-id="${u.id}"><div class="upg-icon">${upgIcon(u)}</div><div class="info"><div class="name">${u.name}</div><div class="sub">${u.desc}</div></div>${buyBtn()}</div>`);
          root.appendChild(card);
          const cv = card.querySelector('canvas'); if (cv) G.art.drawPortrait(cv, u.effect.miner, { tier: c.pickTier(S.pickLevel) });
          card.querySelector('.buy').addEventListener('click', () => { if (!core().buyUpgrade(u.id)) G.audio.sfx.deny(); });
        });
        // teasers
        const locked = G.UPGRADES.filter(u => !S.upgrades[u.id] && !c.upgradeAvailable(u) && (u.req.depth !== undefined || S.miners[u.req.miner] > 0))
          .sort((a, b) => a.cost - b.cost).slice(0, 3);
        if (locked.length) {
          root.appendChild(h('<div class="section-title">Coming up</div>'));
          locked.forEach(u => {
            const req = u.req.depth !== undefined ? 'Reach depth ' + u.req.depth : G.MINERS[u.req.miner].name + ' Lv ' + u.req.level;
            root.appendChild(h(`<div class="card locked"><div class="upg-icon"><svg style="width:22px;height:22px;color:#6f6582"><use href="#i-lock"/></svg></div><div class="info"><div class="name">${u.name}</div><div class="sub">${u.desc} · <b>${req}</b></div></div></div>`));
          });
        }
      },
      refresh(root) {
        const S = G.S;
        root.querySelectorAll('.card[data-id]').forEach(card => {
          const u = G.UPGRADES.find(x => x.id === card.dataset.id);
          setBuy(card.querySelector('.buy'), S.gold >= u.cost, 'Buy', fmt(u.cost));
          toggleClass(card, 'can', S.gold >= u.cost);
        });
      },
    },
    // ------------------------------------------------ pickaxe
    gear: {
      sig() { return 'g' + core().pickTier(G.S.pickLevel); },
      build(root) {
        const S = G.S, c = core(), tier = c.pickTier(S.pickLevel);
        const card = h(`<div class="big-card"><div class="pick-hero"><canvas></canvas><div style="flex:1">
          <h3 id="pk-name">${G.PICK_TIERS[tier].name}</h3>
          <div class="sub" style="color:var(--muted);font-size:13.5px">Level <b id="pk-lvl"></b> · Tap damage <b id="pk-tap" style="color:var(--text)"></b></div>
          <div class="sub" style="color:var(--dim);font-size:12.5px;margin-top:3px" id="pk-next"></div>
          <div style="margin-top:10px">${buyBtn()}</div></div></div>
          <div class="stat-row">
            <div class="stat"><small>Crit chance</small><b id="pk-crit"></b></div>
            <div class="stat"><small>Crit damage</small><b id="pk-critm"></b></div>
          </div>
          <div class="stat-row" style="margin-top:0">
            <div class="stat"><small>Combo cap</small><b id="pk-combo"></b></div>
            <div class="stat"><small>Tap + miner DPS</small><b id="pk-share"></b></div>
          </div>
          <div class="tiers"></div></div>`);
        root.appendChild(card);
        G.art.drawPickIcon(prepCanvas(card.querySelector('.pick-hero canvas')), tier, 96);
        const tiers = card.querySelector('.tiers');
        G.PICK_TIERS.forEach((t, i) => {
          const d = h(`<div class="tier ${i > tier ? 'lock' : ''} ${i === tier ? 'cur' : ''}" title="${t.name} — level ${i * 25}"><canvas></canvas><small>Lv ${i * 25}</small></div>`);
          tiers.appendChild(d);
          G.art.drawPickIcon(prepCanvas(d.querySelector('canvas')), i, d.querySelector('canvas').clientWidth || 50);
        });
        holdable(card.querySelector('.buy'), () => core().buyPick());
        root.appendChild(h(`<p class="empty" style="padding:6px 10px;text-align:left">Every 25 levels your pickaxe evolves and its damage doubles. Tap fast to build the combo meter — it boosts tap damage up to +${G.C.comboMax}%.</p>`));
      },
      refresh(root) {
        const S = G.S, C = G.C, c = core();
        const q = c.pickQuote();
        setText(root.querySelector('#pk-lvl'), S.pickLevel);
        setText(root.querySelector('#pk-tap'), fmt(C.tap));
        const nextT = (c.pickTier(S.pickLevel) + 1) * 25;
        setText(root.querySelector('#pk-next'), nextT <= (G.PICK_TIERS.length - 1) * 25 ? 'Evolves at level ' + nextT : 'Fully evolved — still doubles every 25 levels');
        setText(root.querySelector('#pk-crit'), Math.round(C.critChance * 100) + '%');
        setText(root.querySelector('#pk-critm'), '×' + C.critMult);
        setText(root.querySelector('#pk-combo'), '+' + C.comboMax + '%');
        setText(root.querySelector('#pk-share'), Math.round(C.tapShare * 100) + '%');
        setBuy(root.querySelector('.buy'), S.gold >= q.cost, '+' + q.n + ' Lv', fmt(q.cost));
      },
    },
    // ------------------------------------------------ relics / prestige
    relics: {
      sig() { return 'r' + (G.S.runMaxDepth >= 30) + G.S.stats.prestiges; },
      build(root) {
        const card = h(`<div class="big-card">
          <h3>Cave-In</h3>
          <p>Collapse the mine to start again from depth 1. You keep <b>gems, relics, relic upgrades, trophies</b> and gem perks. Every unspent relic boosts damage and gold by <b>+5%</b>.</p>
          <div class="stat-row">
            <div class="stat"><small>Deepest this run</small><b id="pr-depth"></b></div>
            <div class="stat"><small>Relics gained</small><b id="pr-gain" style="color:var(--relic)"></b></div>
          </div>
          <p id="pr-next" style="font-size:12.5px"></p>
          <button class="big-btn" id="pr-btn"></button></div>`);
        root.appendChild(card);
        card.querySelector('#pr-btn').addEventListener('click', () => { if (core().pendingRelics() > 0) confirmPrestige(); else G.audio.sfx.deny(); });
        root.appendChild(h(`<div class="section-title" style="display:flex;justify-content:space-between">Relic upgrades <span id="pr-bonus" style="color:var(--relic)"></span></div>`));
        G.RELICS.forEach(r => {
          const c = h(`<div class="card" data-id="${r.id}"><div class="upg-icon">${r.icon}</div><div class="info"><div class="name">${r.name}<span class="lvl"></span></div><div class="sub"></div><div class="msub">${r.per}</div></div>${buyBtn('relic')}</div>`);
          root.appendChild(c);
          holdable(c.querySelector('.buy'), () => core().buyRelic(r.id));
        });
      },
      refresh(root) {
        const S = G.S, c = core();
        const gain = c.pendingRelics();
        setText(root.querySelector('#pr-depth'), String(S.runMaxDepth));
        setText(root.querySelector('#pr-gain'), '+' + fmt(gain));
        const nxt = S.runMaxDepth < 30 ? 'Reach depth 30 to unlock Cave-In.' : 'Next depth gives +' + fmt(c.relicsForDepth(S.runMaxDepth + 1) - gain) + ' more relics.';
        setText(root.querySelector('#pr-next'), nxt);
        const btn = root.querySelector('#pr-btn');
        toggleClass(btn, 'ok', gain > 0);
        setText(btn, gain > 0 ? 'Cave-In for ' + fmt(gain) + ' relics' : 'Locked until depth 30');
        setText(root.querySelector('#pr-bonus'), 'Holding: +' + fmt(S.relics * 5) + '% bonus');
        root.querySelectorAll('.card[data-id]').forEach(card => {
          const r = G.RELICS.find(x => x.id === card.dataset.id), l = c.relicLvl(r.id), max = r.max && l >= r.max;
          setText(card.querySelector('.lvl'), 'Lv ' + l + (r.max ? '/' + r.max : ''));
          setText(card.querySelector('.sub'), l ? r.desc(l) : 'Not owned');
          const btn2 = card.querySelector('.buy');
          if (max) { btn2.disabled = true; btn2.className = 'buy done'; setText(btn2.querySelector('.top'), 'MAX'); setText(btn2.querySelector('.cost span'), '—'); }
          else setBuy(btn2, S.relics >= r.cost(l), 'Upgrade', fmt(r.cost(l)), 'relic');
        });
      },
    },
    // ------------------------------------------------ gems
    gems: {
      sig() { return 'gm' + Object.keys(G.S.gemPerm).join(); },
      build(root) {
        root.appendChild(h(`<div class="big-card"><h3 style="color:var(--gem)">Gem Shop</h3><p>Gems drop from boss rocks, treasure rocks, golden moles and trophies.</p></div>`));
        G.GEMSHOP.forEach(g => {
          const owned = g.once && G.S.gemPerm[g.id];
          const card = h(`<div class="card" data-id="${g.id}"><div class="upg-icon">${{ warp: '⏩', refresh: '🔋', mole: '🐹', perm: g.id === 'lantern' ? '🏮' : '⛑' }[g.kind]}</div><div class="info"><div class="name">${g.name}</div><div class="sub">${g.desc}</div><div class="msub"></div></div>${owned ? '<button class="buy done"><div class="top">Owned</div><div class="cost">✓</div></button>' : buyBtn('gem')}</div>`);
          root.appendChild(card);
          if (!owned) card.querySelector('.buy').addEventListener('click', () => { G.audio.init(); if (!core().buyGem(g.id)) G.audio.sfx.deny(); });
        });
      },
      refresh(root) {
        const S = G.S, c = core();
        root.querySelectorAll('.card[data-id]').forEach(card => {
          const g = G.GEMSHOP.find(x => x.id === card.dataset.id);
          const btn = card.querySelector('.buy:not(.done)');
          if (btn) setBuy(btn, S.gems >= g.cost && !(g.kind === 'mole' && S.mole), 'Buy', fmt(g.cost), 'gem');
          if (g.kind === 'warp') setText(card.querySelector('.msub'), '≈ ' + fmt(c.idleGoldPerSec() * g.hours * 3600) + ' gold');
        });
      },
    },
    // ------------------------------------------------ trophies
    trophies: {
      sig() { return 't' + core().achCount(); },
      build(root) {
        const S = G.S, n = core().achCount();
        root.appendChild(h(`<div class="big-card"><h3>Trophies</h3><p><b style="color:var(--gold)">${n} / ${G.ACHIEVEMENTS.length}</b> unlocked · each trophy grants <b>+2%</b> damage (total <b>+${n * 2}%</b>).</p></div>`));
        const grid = h('<div class="ach-grid"></div>');
        G.ACHIEVEMENTS.forEach(a => {
          const got = !!S.achievements[a.id];
          const prog = Math.min(1, (S.stats[a.stat] || 0) / a.target);
          grid.appendChild(h(`<div class="ach ${got ? 'got' : ''}" title="${a.desc}"><div class="medal"><svg><use href="#i-trophy"/></svg></div><b>${a.name}</b>${a.desc}${a.gems ? ` <span style="color:var(--gem)">· ${a.gems}💎</span>` : ''}${got ? '' : `<div class="prog"><i style="width:${prog * 100}%"></i></div>`}</div>`));
        });
        root.appendChild(grid);
        seenAch = n;
      },
      refresh() {},
    },
  };

  function upgIcon(u) {
    const e = u.effect;
    if (e.type === 'minerMult') return '<canvas></canvas>';
    const map = { allMiners: ['i-people', '#7dffb0'], tapMult: ['i-pick', '#ffb02e'], tapShare: ['i-pick', '#36d6ff'], crit: ['i-clover', '#7dffb0'], critMult: ['i-strike', '#ff5e5e'], gold: ['i-coin', ''], treasure: ['i-coin', ''], ability: ['i-strike', '#ffb02e'], combo: ['i-quake', '#ff8a3d'] };
    const [ic, col] = map[e.type] || ['i-up', '#fff'];
    return `<svg style="width:26px;height:26px;color:${col}"><use href="#${ic}"/></svg>`;
  }
  function prepCanvas(cv) {
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth || 50, hh = cv.clientHeight || 50;
    cv.width = w * dpr; cv.height = hh * dpr;
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); return c;
  }

  // ------------------------------------------------------------------ modals
  function modal(html, onMount, opts) {
    const back = h(`<div class="modal-back"><div class="modal">${html}</div></div>`);
    el['modal-root'].appendChild(back);
    const close = () => { back.remove(); };
    if (!opts || !opts.noBackdropClose) back.addEventListener('pointerdown', e => { if (e.target === back) close(); });
    if (onMount) onMount(back.querySelector('.modal'), close);
    return close;
  }

  function showOffline(o) {
    const S = G.S;
    modal(`<div class="center"><h2>Welcome back!</h2>
      <p>You were away for <b>${G.fmtTime(o.seconds)}</b>${o.seconds > o.capped ? ` (capped at ${G.fmtTime(o.capped)})` : ''}.<br>Your crew kept digging at ${Math.round(o.rate * 100)}% efficiency.</p>
      <div class="offline-gold">${ICON.coin}<span>${fmt(o.gold)}</span></div>
      <div class="row"><button class="btn gold" data-a="1">Collect</button><button class="btn gem" data-a="2" ${S.gems < 8 ? 'disabled' : ''}>Double · 8 ${'💎'}</button></div></div>`,
    (m, close) => {
      m.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
        G.audio.init();
        const mult = +b.dataset.a;
        if (mult === 2) { if (S.gems < 8) return; S.gems -= 8; }
        core().collectOffline(o, mult);
        G.audio.sfx.coin(); bump('gold'); close();
      }));
    }, { noBackdropClose: true });
  }

  function confirmPrestige() {
    const gain = core().pendingRelics();
    modal(`<h2>Cave-In?</h2><p>The tunnels collapse and your crew starts over at depth 1 — but you dig out <b style="color:var(--relic)">${fmt(gain)} relics</b> (+${fmt(gain * 5)}% damage &amp; gold while unspent).</p>
      <div class="keep-list"><div><h4 style="color:var(--red)">Resets</h4><ul><li>Gold &amp; depth</li><li>Miner levels</li><li>Pickaxe level</li><li>Gold upgrades</li></ul></div>
      <div><h4 style="color:var(--green)">Keeps</h4><ul><li>Gems &amp; relics</li><li>Relic upgrades</li><li>Trophies &amp; stats</li><li>Gem perks</li></ul></div></div>
      <div class="row"><button class="btn" data-a="no">Not yet</button><button class="btn relic" data-a="yes">Collapse it!</button></div>`,
    (m, close) => {
      m.querySelector('[data-a=no]').addEventListener('click', close);
      m.querySelector('[data-a=yes]').addEventListener('click', () => { close(); core().prestige(); G.scene.syncActors(true); setTab('relics'); core().save(); });
    });
  }

  function openSettings() {
    const S = G.S, st = S.settings;
    const seg = (key, opts) => `<div class="seg" data-key="${key}">${opts.map(([v, l]) => `<button data-v="${v}" class="${st[key] === v ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    const tog = key => `<button class="toggle ${st[key] ? 'on' : ''}" data-key="${key}" aria-label="${key}"></button>`;
    modal(`<h2>Settings</h2>
      <div class="set-row"><span>Sound effects</span>${tog('sfx')}</div>
      <div class="set-row"><span>Music</span>${tog('music')}</div>
      <div class="set-row"><span>Volume</span><input type="range" min="0" max="1" step="0.05" value="${st.volume}" id="set-vol"></div>
      <div class="set-row"><span>Particles</span>${seg('particles', [['high', 'High'], ['low', 'Low'], ['off', 'Min']])}</div>
      <div class="set-row"><span>Numbers</span>${seg('notation', [['short', '1.5M'], ['sci', '1.5e6']])}</div>
      <div class="set-row"><span>Screen shake</span>${tog('shake')}</div>
      <div class="row"><button class="btn" id="set-save">Save now</button><button class="btn" id="set-export">Export</button><button class="btn" id="set-import">Import</button></div>
      <div id="set-io" hidden style="margin-top:12px"><textarea id="set-text" spellcheck="false"></textarea><div class="row" style="margin-top:8px"><button class="btn gold" id="set-load" hidden>Load this save</button></div></div>
      <div class="row"><button class="btn danger" id="set-reset">Hard reset</button><button class="btn gold" id="set-close">Done</button></div>
      <p style="font-size:12px;text-align:center;margin-bottom:0">Shortcuts: <b>1–5</b> abilities · <b>Space</b> tap · <b>←/→</b> change depth</p>`,
    (m, close) => {
      m.querySelectorAll('.toggle').forEach(b => b.addEventListener('click', () => {
        const k = b.dataset.key; st[k] = !st[k]; b.classList.toggle('on', st[k]); applySettings(); G.audio.sfx.click();
      }));
      m.querySelectorAll('.seg').forEach(sg => sg.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
        st[sg.dataset.key] = b.dataset.v; sg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); applySettings(); tabSig = ''; G.audio.sfx.click();
      })));
      m.querySelector('#set-vol').addEventListener('input', e => { st.volume = +e.target.value; applySettings(); });
      m.querySelector('#set-save').addEventListener('click', () => { core().save(); toast({ cls: 'good', icon: '💾', title: 'Game saved', text: '' , time: 1500 }); });
      m.querySelector('#set-export').addEventListener('click', () => {
        m.querySelector('#set-io').hidden = false; m.querySelector('#set-load').hidden = true;
        const ta = m.querySelector('#set-text'); ta.value = core().exportSave(); ta.select();
        try { navigator.clipboard.writeText(ta.value); toast({ cls: 'good', icon: '📋', title: 'Save copied to clipboard', time: 1800 }); } catch (e) { /* ignore */ }
      });
      m.querySelector('#set-import').addEventListener('click', () => { m.querySelector('#set-io').hidden = false; m.querySelector('#set-load').hidden = false; const ta = m.querySelector('#set-text'); ta.value = ''; ta.placeholder = 'Paste your save string here'; ta.focus(); });
      m.querySelector('#set-load').addEventListener('click', () => {
        if (core().importSave(m.querySelector('#set-text').value)) { close(); G.emit('gameLoaded'); tabSig = ''; applySettings(); toast({ cls: 'good', icon: '✔', title: 'Save loaded!' }); }
        else toast({ cls: 'bad', icon: '✖', title: 'That save string is not valid' });
      });
      m.querySelector('#set-reset').addEventListener('click', () => {
        close();
        modal(`<h2>Hard reset?</h2><p>This permanently erases <b>everything</b>: gold, relics, gems, trophies and stats. There is no undo.</p><div class="row"><button class="btn" data-a="no">Cancel</button><button class="btn danger" data-a="yes">Erase everything</button></div>`, (m2, close2) => {
          m2.querySelector('[data-a=no]').addEventListener('click', close2);
          m2.querySelector('[data-a=yes]').addEventListener('click', () => { close2(); core().hardReset(); G.emit('gameLoaded'); tabSig = ''; applySettings(); titleCard(); });
        });
      });
      m.querySelector('#set-close').addEventListener('click', close);
    });
  }

  function applySettings() {
    const st = G.S.settings;
    G.audio.setSfx(st.sfx); G.audio.setMusic(st.music); G.audio.setVolume(st.volume);
    G.settingsNotation = st.notation;
  }

  function openStats() {
    const S = G.S, st = S.stats, c = core();
    const rows = [
      ['Time played', G.fmtTime(st.playTime)], ['This run', G.fmtTime(S.runStats.time)], ['Deepest depth ever', st.maxDepth],
      ['Total gold mined', fmt(st.totalGold)], ['Rocks broken', fmt(st.rocksBroken)], ['Taps', fmt(st.clicks)], ['Critical taps', fmt(st.crits)],
      ['Bosses defeated', st.bossesDefeated], ['Treasure rocks', st.treasures], ['Golden moles caught', st.molesCaught],
      ['Abilities used', st.abilitiesUsed], ['Best miner DPS', fmt(st.bestDps)], ['Cave-ins', st.prestiges], ['Relics earned', fmt(st.relicsEarned)],
      ['Gems earned', fmt(st.gemsEarned)], ['Trophy bonus', '+' + c.achCount() * 2 + '%'], ['Relic bonus', '+' + fmt(S.relics * 5) + '%'],
    ];
    modal(`<h2>Statistics</h2><table class="stats-table">${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table><div class="row"><button class="btn gold">Close</button></div>`,
      (m, close) => m.querySelector('button').addEventListener('click', close));
  }

  let acc = 0;
  function tick(dt) {
    update(dt);
    acc += dt;
    if (acc >= 0.1) { acc = 0; refreshTab(false); alerts(); }
  }

  G.ui = { init, tick, toast, targetPos, bump, showOffline, titleCard, applySettings, setTab, refreshTab };
})(globalThis.G = globalThis.G || {});
