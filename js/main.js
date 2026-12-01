/* Idle Minor — bootstrap and main loop */
(function (G) {
  'use strict';
  const core = G.core;

  function boot() {
    const away = core.load();
    G.audio.setSfx(G.S.settings.sfx); G.audio.setMusic(G.S.settings.music); G.audio.setVolume(G.S.settings.volume);
    G.settingsNotation = G.S.settings.notation;
    G.scene.init(document.getElementById('game'));
    G.ui.init();
    document.querySelectorAll('#buybar button').forEach(b => b.classList.toggle('active', String(G.S.buyAmount) === b.dataset.amt));
    G.ui.titleCard();
    if (away) {
      const o = core.offlineEarnings(away);
      if (o) setTimeout(() => G.ui.showOffline(o), 400);
    }

    // keyboard
    window.addEventListener('keydown', e => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      const ab = G.ABILITIES.find(a => a.key === e.key);
      if (ab) { G.audio.init(); if (!core.useAbility(ab.id)) G.audio.sfx.deny(); return; }
      if (e.code === 'Space') { e.preventDefault(); if (e.repeat) return; G.audio.init(); core.tap(false); }
      else if (e.key === 'ArrowLeft') { G.S.autoAdvance = false; core.changeDepth(G.S.depth - 1); }
      else if (e.key === 'ArrowRight') core.changeDepth(G.S.depth + 1);
      else if (e.key === 'Escape') { const m = document.querySelector('.modal-back'); if (m && !m.querySelector('.offline-gold')) m.remove(); }
    });
    // unlock audio on first gesture anywhere
    window.addEventListener('pointerdown', () => G.audio.init(), { once: true });

    // autosave
    setInterval(() => core.save(), 15000);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { core.save(); hiddenAt = performance.now(); }
      else if (hiddenAt) {
        const away2 = (performance.now() - hiddenAt) / 1000; hiddenAt = 0;
        // background tabs throttle timers: grant offline earnings for long absences
        if (away2 > 60) { const o = core.offlineEarnings(away2); if (o) G.ui.showOffline(o); }
      }
    });
    window.addEventListener('beforeunload', () => core.save());

    requestAnimationFrame(loop);
  }

  let last = performance.now(), hiddenAt = 0;
  function loop(now) {
    let dt = (now - last) / 1000; last = now;
    if (dt > 0.25) dt = 0.25; // big gaps are handled as offline time
    // fixed-ish logic steps for stability
    let rem = dt;
    while (rem > 0) { const step = Math.min(rem, 1 / 30); core.tick(step); rem -= step; }
    G.scene.frame(dt);
    G.ui.tick(dt);
    requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(globalThis.G = globalThis.G || {});
