/* Idle Minor — canvas scene: backgrounds, actors, rock, particles, effects, input */
(function (G) {
  'use strict';
  const { rand, randInt, pick, clamp, lerp, ease, rgba, shade, mix } = G;
  const TAU = Math.PI * 2;
  const FONT = '"Fredoka", "Baloo 2", "Trebuchet MS", system-ui, sans-serif';

  let cv, c, W = 800, H = 500, dpr = 1;
  let groundY, R, cx, cy, k;
  let time = 0;
  const bg = { canvas: null, biome: -1, old: null, fade: 0, glows: [], vignette: null };
  const actors = [];
  const parts = [];
  const texts = [];
  const projs = [];
  const fx = { shake: 0, shakeX: 0, shakeY: 0, flash: 0, flashColor: '#fff', dip: 0, strike: null, quakePebble: 0, rushCoins: 0 };
  const rockFx = { punch: 0, flash: 0, wiggle: 0, spawn: 1, hurt: 0, drop: 0, lastFrac: 1, display: 1 };
  const pointer = { x: 0, y: 0, inside: false, down: 0, swing: 0, touch: false };
  let moleFx = null; // {x, t, state, life}
  let lowFx = false;

  const SLOTS = [
    { dx: -1.55, z: 1 }, { dx: 1.6, z: 1 }, { dx: -2.75, z: 0.5 }, { dx: -0.78, z: 1.4 }, { dx: 2.2, z: 0.55 },
    { dx: 3.15, z: 0.35 }, { dx: -3.65, z: 0.75 }, { dx: 3.9, z: 0.8 }, { dx: -2.05, z: 0.6, fly: 1.5 }, { dx: 2.05, z: 0.6, fly: 1.4 },
  ];
  const IMPACT = { pickaxe: [0.74], staff: [0.7], dynamite: [0.52], claws: [0.25, 0.75], piston: [0.52], fists: [0.8], fire: [0.5], void: [0.6] };

  // ------------------------------------------------------------------ setup
  function init(canvas) {
    cv = canvas; c = cv.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerleave', () => { pointer.inside = false; });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    bindEvents();
    syncActors(true);
  }

  function resize() {
    const r = cv.parentElement.getBoundingClientRect();
    W = Math.max(280, r.width); H = Math.max(240, r.height);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    const narrow = W < 640;
    groundY = H * (narrow ? 0.74 : 0.8);
    R = clamp(Math.min(W * (narrow ? 0.125 : 0.105), H * 0.19), 30, 105);
    cx = W * 0.5; cy = groundY - R * 0.66;
    k = R / 80;
    bg.biome = -1;
    bg.vignette = null;
    layoutActors();
  }

  function spread() { return Math.min(1, (W * 0.5 - 24 * k - 10) / (4.25 * R)); }

  function layoutActors() {
    const sp = spread();
    actors.forEach(a => {
      const s = SLOTS[a.i];
      a.tx = cx + s.dx * R * Math.max(sp, 0.55);
      a.z = s.z;
      a.scale = k * (0.62 + 0.38 * Math.min(1.1, s.z)) * (sp < 0.8 ? 0.85 : 1);
      a.ty = s.fly ? groundY - s.fly * R - R * 0.5 : groundY - (1 - Math.min(1, s.z)) * 0.32 * R + Math.max(0, s.z - 1) * 0.3 * R;
      if (!a.entering) { a.x = a.tx; a.y = a.ty; }
      a.facing = s.dx < 0 ? 1 : -1;
    });
  }

  function syncActors(instant) {
    const S = G.S;
    G.MINERS.forEach((m, i) => {
      const has = actors.find(a => a.i === i);
      if (S.miners[i] > 0 && !has) {
        const a = { i, m, phase: Math.random(), blink: rand(1, 4), blinking: 0, x: 0, y: 0, entering: !instant, walk: 0, sparkle: 0, contAcc: 0 };
        actors.push(a);
        layoutActors();
        if (!instant) { const s = SLOTS[i]; a.x = s.dx < 0 ? -60 : W + 60; a.y = a.ty; }
      } else if (S.miners[i] === 0 && has) {
        actors.splice(actors.indexOf(has), 1);
      }
    });
  }

  // ------------------------------------------------------------------ background
  function buildBg(bi) {
    const b = G.BIOMES[bi % G.BIOMES.length];
    const loop = Math.floor(bi / G.BIOMES.length);
    const cnv = document.createElement('canvas');
    cnv.width = Math.round(W * dpr); cnv.height = Math.round(H * dpr);
    const g = cnv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const r = G.rng(1000 + bi * 77);
    const glows = [];
    const hue = loop ? (loop * 47) % 360 : 0;
    // sky gradient
    const sg = g.createLinearGradient(0, 0, 0, H);
    sg.addColorStop(0, b.sky[1]); sg.addColorStop(0.45, b.sky[0]); sg.addColorStop(1, b.sky[1]);
    g.fillStyle = sg; g.fillRect(0, 0, W, H);
    // distant texture blobs
    for (let i = 0; i < 40; i++) {
      g.fillStyle = rgba(b.walls[2], 0.35 + r() * 0.35);
      g.beginPath(); g.ellipse(r() * W, r() * H * 0.8, 20 + r() * 90, 10 + r() * 50, r() * 3, 0, TAU); g.fill();
    }
    if (b.deco === 'meteors') { // starry gaps
      for (let i = 0; i < 90; i++) { g.fillStyle = rgba('#ffffff', 0.3 + r() * 0.7); g.fillRect(r() * W, r() * H * 0.6, 1.5, 1.5); }
    }
    // far pillars / columns
    for (let i = 0; i < 7; i++) {
      const x = r() * W, w = 30 + r() * 60;
      g.fillStyle = rgba(b.walls[2], 0.9);
      g.beginPath(); g.moveTo(x - w, H); g.lineTo(x - w * 0.6, H * 0.25 + r() * H * 0.2); g.lineTo(x + w * 0.4, H * 0.2 + r() * H * 0.2); g.lineTo(x + w, H); g.fill();
    }
    // ceiling with stalactites
    const ceil = (col, depth, spikes) => {
      g.fillStyle = col; g.beginPath(); g.moveTo(0, 0);
      let x = 0;
      while (x < W + 20) {
        const y = depth * (0.6 + r() * 0.6);
        g.lineTo(x, y);
        if (r() < spikes) { const sw = 8 + r() * 18, sl = depth * (1.2 + r() * 2.2); g.lineTo(x + sw * 0.5, y + sl); g.lineTo(x + sw, y); x += sw; }
        x += 14 + r() * 40;
      }
      g.lineTo(W, 0); g.closePath(); g.fill();
    };
    ceil(b.walls[2], H * 0.12, 0.35);
    ceil(b.walls[1], H * 0.08, 0.45);
    // side walls
    const side = (left, col, wmax) => {
      g.fillStyle = col; g.beginPath(); const x0 = left ? 0 : W; g.moveTo(x0, 0);
      for (let y = 0; y <= H; y += 20 + r() * 30) { const w = wmax * (0.4 + r() * 0.6); g.lineTo(left ? w : W - w, y); }
      g.lineTo(x0, H); g.closePath(); g.fill();
    };
    side(true, b.walls[1], W * 0.09); side(false, b.walls[1], W * 0.09);
    side(true, b.walls[0], W * 0.045); side(false, b.walls[0], W * 0.045);
    // floor
    const fg = g.createLinearGradient(0, groundY - 10, 0, H);
    fg.addColorStop(0, shade(b.walls[0], 0.12)); fg.addColorStop(0.15, b.walls[0]); fg.addColorStop(1, shade(b.walls[0], -0.55));
    g.fillStyle = fg; g.beginPath(); g.moveTo(0, groundY + 6);
    for (let x = 0; x <= W; x += 24) g.lineTo(x, groundY + Math.sin(x * 0.03) * 3 + (r() - 0.5) * 4);
    g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
    g.strokeStyle = rgba('#ffffff', 0.08); g.lineWidth = 2; g.stroke();
    // floor pebbles & strata
    for (let i = 0; i < 70; i++) {
      const x = r() * W, y = groundY + 8 + r() * (H - groundY);
      g.fillStyle = rgba(r() < 0.5 ? '#000000' : '#ffffff', 0.06 + r() * 0.08);
      g.beginPath(); g.ellipse(x, y, 2 + r() * 8, 1 + r() * 3, 0, 0, TAU); g.fill();
    }
    for (let i = 0; i < 6; i++) { const x = r() * W, y = groundY + 10 + r() * (H - groundY) * 0.8; g.fillStyle = rgba(b.ore[i % 2], 0.5); g.beginPath(); g.ellipse(x, y, 3, 2, 0, 0, TAU); g.fill(); }

    // ---- deco
    const accent = b.accent;
    const decoGlow = (x, y, rad, col, pulse) => glows.push({ x, y, r: rad, col, ph: r() * TAU, pulse: pulse || 1 });
    if (b.deco === 'moss') {
      for (let i = 0; i < 14; i++) { const x = r() * W; g.fillStyle = rgba('#5c9e4a', 0.8); g.beginPath(); g.ellipse(x, H * 0.09 + r() * 10, 20 + r() * 30, 7, 0, 0, TAU); g.fill();
        if (r() < 0.6) { g.strokeStyle = '#4d8a3e'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, H * 0.1); g.quadraticCurveTo(x + 8, H * 0.2, x - 4, H * (0.22 + r() * 0.15)); g.stroke(); } }
      for (let i = 0; i < 10; i++) { const x = r() * W; g.fillStyle = '#5c9e4a'; g.beginPath(); g.ellipse(x, groundY + 3, 14 + r() * 22, 5, 0, 0, TAU); g.fill(); }
      for (let i = 0; i < 6; i++) decoGlow(r() * W, H * (0.2 + r() * 0.5), 30, '#c8ff8a', 0.4);
    } else if (b.deco === 'beams') {
      [W * 0.14, W * 0.86].forEach(x => {
        g.fillStyle = '#6b4a2b'; g.strokeStyle = '#2b1a10'; g.lineWidth = 3;
        g.fillRect(x - 9, H * 0.1, 18, groundY - H * 0.1); g.strokeRect(x - 9, H * 0.1, 18, groundY - H * 0.1);
        g.fillRect(x - 50, H * 0.1, 100, 16); g.strokeRect(x - 50, H * 0.1, 100, 16);
        // lantern
        g.strokeStyle = '#2b1a10'; g.beginPath(); g.moveTo(x + 30, H * 0.1 + 16); g.lineTo(x + 30, H * 0.22); g.stroke();
        g.fillStyle = '#ffcf6b'; g.fillRect(x + 24, H * 0.22, 12, 16); g.strokeRect(x + 24, H * 0.22, 12, 16);
        decoGlow(x + 30, H * 0.22 + 8, 80, '#ffb347', 1);
      });
      // rails
      g.strokeStyle = '#3a2a22'; g.lineWidth = 3;
      for (let x = 0; x < W; x += 22) { g.beginPath(); g.moveTo(x, groundY + 22); g.lineTo(x + 10, groundY + 22); g.stroke(); }
      g.strokeStyle = '#8a8f96'; g.beginPath(); g.moveTo(0, groundY + 18); g.lineTo(W, groundY + 18); g.stroke();
    } else if (b.deco === 'crystals') {
      const cluster = (x, y, dir, sz) => {
        for (let i = 0; i < 4; i++) {
          const col = b.ore[i % 2], a = (r() - 0.5) * 0.9, h = sz * (0.6 + r() * 0.8), w = sz * 0.22;
          g.save(); g.translate(x + (r() - 0.5) * sz * 0.6, y); g.rotate(a + (dir < 0 ? Math.PI : 0));
          g.fillStyle = col; g.strokeStyle = shade(col, -0.5); g.lineWidth = 2;
          g.beginPath(); g.moveTo(-w, 0); g.lineTo(-w, -h * 0.75); g.lineTo(0, -h); g.lineTo(w, -h * 0.75); g.lineTo(w, 0); g.closePath(); g.fill(); g.stroke();
          g.fillStyle = rgba('#ffffff', 0.35); g.beginPath(); g.moveTo(-w * 0.4, 0); g.lineTo(-w * 0.4, -h * 0.7); g.lineTo(0, -h * 0.9); g.lineTo(0, 0); g.fill();
          g.restore();
        }
        decoGlow(x, y - dir * sz * 0.5, sz * 1.8, b.ore[0], 1);
      };
      for (let i = 0; i < 6; i++) cluster(r() * W, groundY + 4, 1, 22 + r() * 26);
      for (let i = 0; i < 5; i++) cluster(r() * W, H * 0.08, -1, 16 + r() * 18);
    } else if (b.deco === 'mushrooms') {
      for (let i = 0; i < 9; i++) {
        const x = r() * W, h = 20 + r() * 50, cw = 16 + r() * 26, col = b.ore[i % 2];
        g.fillStyle = '#e8dcc8'; g.strokeStyle = '#2b1a2a'; g.lineWidth = 2.5;
        g.fillRect(x - 5, groundY - h, 10, h); g.strokeRect(x - 5, groundY - h, 10, h);
        g.fillStyle = col; g.beginPath(); g.ellipse(x, groundY - h, cw, cw * 0.55, 0, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = rgba('#ffffff', 0.6); for (let k2 = 0; k2 < 3; k2++) { g.beginPath(); g.arc(x - cw * 0.5 + k2 * cw * 0.5, groundY - h - cw * 0.25, 3, 0, TAU); g.fill(); }
        decoGlow(x, groundY - h - cw * 0.2, cw * 2.4, col, 1);
      }
    } else if (b.deco === 'lava') {
      const ly = groundY + (H - groundY) * 0.45;
      g.fillStyle = '#ff5a1f'; g.beginPath(); g.moveTo(0, ly);
      for (let x = 0; x <= W; x += 30) g.lineTo(x, ly + Math.sin(x * 0.02) * 5);
      g.lineTo(W, H); g.lineTo(0, H); g.fill();
      g.fillStyle = '#ffd23f'; for (let i = 0; i < 20; i++) { g.beginPath(); g.ellipse(r() * W, ly + 8 + r() * (H - ly), 8 + r() * 20, 2, 0, 0, TAU); g.fill(); }
      for (let i = 0; i < 8; i++) decoGlow(r() * W, ly, 120, '#ff6a2b', 1);
      g.strokeStyle = '#ff7a2b'; g.lineWidth = 2;
      for (let i = 0; i < 10; i++) { let x = r() * W, y = r() * H * 0.6; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 4; s++) { x += (r() - 0.5) * 40; y += 10 + r() * 20; g.lineTo(x, y); } g.stroke(); decoGlow(x, y, 30, '#ff6a2b', 0.6); }
    } else if (b.deco === 'icicles') {
      for (let x = 10; x < W; x += 12 + r() * 30) { const l = 10 + r() * 45, w = 4 + r() * 6; g.fillStyle = rgba('#dff6ff', 0.85); g.beginPath(); g.moveTo(x - w, H * 0.07); g.lineTo(x, H * 0.07 + l); g.lineTo(x + w, H * 0.07); g.fill(); }
      g.fillStyle = '#eaf8ff'; g.beginPath(); g.moveTo(0, groundY + 4);
      for (let x = 0; x <= W; x += 20) g.lineTo(x, groundY - 2 + Math.sin(x * 0.05) * 3);
      g.lineTo(W, groundY + 10); g.lineTo(0, groundY + 10); g.fill();
      for (let i = 0; i < 5; i++) decoGlow(r() * W, H * 0.12, 60, '#bff3ff', 0.5);
    } else if (b.deco === 'pillars') {
      for (let i = 0; i < 4; i++) {
        const x = (i + 0.5) / 4 * W + (r() - 0.5) * 60, h = H * (0.25 + r() * 0.35);
        g.fillStyle = '#5d7470'; g.strokeStyle = '#0f292c'; g.lineWidth = 3;
        g.fillRect(x - 16, groundY - h, 32, h); g.strokeRect(x - 16, groundY - h, 32, h);
        g.fillRect(x - 22, groundY - h - 8, 44, 10); g.strokeRect(x - 22, groundY - h - 8, 44, 10);
        g.strokeStyle = rgba('#000000', 0.25); for (let s = -8; s <= 8; s += 8) { g.beginPath(); g.moveTo(x + s, groundY - h); g.lineTo(x + s, groundY); g.stroke(); }
        g.strokeStyle = '#2f8f6b'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 14, groundY - h + 10); g.quadraticCurveTo(x + 18, groundY - h * 0.5, x - 10, groundY); g.stroke();
      }
      for (let i = 0; i < 8; i++) { const x = r() * W; g.strokeStyle = '#2f8f6b'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, groundY); g.quadraticCurveTo(x + 15, groundY - 30, x - 5, groundY - 50 - r() * 30); g.stroke(); }
      for (let i = 0; i < 6; i++) decoGlow(r() * W, r() * H * 0.7, 50, '#5ff2c8', 0.6);
    } else if (b.deco === 'honeycomb') {
      g.strokeStyle = rgba('#ffc53d', 0.35); g.lineWidth = 2;
      const hs = 18;
      for (let y = 0; y < H * 0.7; y += hs * 1.5) for (let x = (y / (hs * 1.5)) % 2 ? hs * 0.87 : 0; x < W; x += hs * 1.73) {
        if (r() < 0.55) continue;
        g.beginPath(); for (let s = 0; s < 6; s++) { const a = s * Math.PI / 3 + Math.PI / 6; g.lineTo(x + Math.cos(a) * hs, y + Math.sin(a) * hs); } g.closePath();
        if (r() < 0.25) { g.fillStyle = rgba('#ffb31f', 0.35); g.fill(); }
        g.stroke();
      }
      for (let i = 0; i < 10; i++) { const x = r() * W, l = 10 + r() * 30; g.fillStyle = '#ffb31f'; g.beginPath(); g.moveTo(x - 4, H * 0.08); g.quadraticCurveTo(x, H * 0.08 + l * 2, x + 4, H * 0.08); g.fill(); decoGlow(x, H * 0.08 + l, 30, '#ffb31f', 0.5); }
    } else if (b.deco === 'meteors') {
      for (let i = 0; i < 5; i++) {
        const x = r() * W, y = groundY - 4, s = 10 + r() * 16;
        g.fillStyle = '#3c4270'; g.strokeStyle = '#111737'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(x, y, s * 1.3, s, 0, Math.PI, 0); g.fill(); g.stroke();
        g.fillStyle = '#fff27a'; g.beginPath(); g.ellipse(x, y - s * 0.4, s * 0.5, s * 0.3, 0, 0, TAU); g.fill();
        decoGlow(x, y - s * 0.4, s * 4, '#fff27a', 1);
      }
    } else if (b.deco === 'rifts') {
      for (let i = 0; i < 7; i++) {
        const x = r() * W, y = H * (0.15 + r() * 0.45), s = 8 + r() * 18;
        g.fillStyle = '#2e2240'; g.strokeStyle = '#0c0614'; g.lineWidth = 2.5;
        g.beginPath(); g.moveTo(x - s, y); g.lineTo(x - s * 0.4, y - s * 0.6); g.lineTo(x + s, y - s * 0.3); g.lineTo(x + s * 0.5, y + s * 0.8); g.closePath(); g.fill(); g.stroke();
      }
      g.strokeStyle = '#c77dff'; g.lineWidth = 2;
      for (let i = 0; i < 5; i++) { let x = r() * W, y = r() * H * 0.7; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 5; s++) { x += (r() - 0.5) * 30; y += 8 + r() * 16; g.lineTo(x, y); } g.stroke(); decoGlow(x, y, 50, '#c77dff', 1); }
    }
    if (hue) { g.globalCompositeOperation = 'hue'; g.fillStyle = 'hsl(' + hue + ',60%,40%)'; g.globalAlpha = 0.45; g.fillRect(0, 0, W, H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    return { canvas: cnv, glows };
  }

  function ensureBg() {
    const bi = G.core.biomeIndex(G.S.depth);
    if (bg.biome !== bi) {
      const nb = buildBg(bi);
      if (bg.canvas && bg.biome >= 0) { bg.old = bg.canvas; bg.fade = 1; }
      bg.canvas = nb.canvas; bg.glows = nb.glows; bg.biome = bi;
    }
    if (!bg.vignette) {
      const v = document.createElement('canvas'); v.width = cv.width; v.height = cv.height;
      const g = v.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const vg = g.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.3, W / 2, H * 0.55, Math.max(W, H) * 0.75);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.6)');
      g.fillStyle = vg; g.fillRect(0, 0, W, H);
      bg.vignette = v;
    }
  }

  // ------------------------------------------------------------------ particles
  function maxParts() { const p = G.S.settings.particles; return p === 'low' ? 140 : p === 'off' ? 30 : 700; }
  function addPart(p) {
    if (parts.length >= maxParts()) { if (p.important) parts.shift(); else return null; }
    p.life = p.life || 1; p.max = p.life; p.vx = p.vx || 0; p.vy = p.vy || 0; p.rot = p.rot || 0; p.vr = p.vr || 0;
    parts.push(p); return p;
  }
  function chips(x, y, n, col, power) {
    const b = biome();
    for (let i = 0; i < n; i++) {
      const a = rand(-Math.PI, 0) + rand(-0.4, 0.4), sp = rand(80, 260) * (power || 1);
      addPart({ type: 'chip', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 900, size: rand(2, 5) * k, col: col || pick([b.rock, shade(b.rock, 0.2), shade(b.rock, -0.2)]), life: rand(0.4, 0.8), rot: rand(0, 6), vr: rand(-12, 12), bounce: true });
    }
  }
  function dust(x, y, n, col, spd) {
    for (let i = 0; i < n; i++) {
      addPart({ type: 'dust', x: x + rand(-10, 10), y: y + rand(-6, 6), vx: rand(-1, 1) * (spd || 40), vy: rand(-50, -10), g: -10, size: rand(6, 16) * k, col: col || 'rgba(220,200,180,0.35)', life: rand(0.5, 1.1), grow: 1.6 });
    }
  }
  function sparks(x, y, n, col, spd) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), sp = rand(60, 260) * (spd || 1);
      addPart({ type: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 300, size: rand(1.5, 3) * k, col: col || '#ffd27a', life: rand(0.2, 0.5) });
    }
  }
  function ring(x, y, col, size, life) { addPart({ type: 'ring', x, y, size: size || R, col: col || '#fff', life: life || 0.45, important: true }); }
  function floatText(x, y, str, opts) {
    opts = opts || {};
    if (texts.length > 60) texts.shift();
    texts.push({ x, y, str, vy: opts.vy || -70, life: opts.life || 0.9, max: opts.life || 0.9, size: opts.size || 16, col: opts.col || '#fff', stroke: opts.stroke || '#1a1220', pop: 0, vx: opts.vx || rand(-15, 15) });
  }

  function biome() { return G.core.biomeOf(G.S.depth); }
  function rockSurface(fromX) {
    const side = fromX < cx ? -1 : 1;
    const a = side < 0 ? Math.PI + rand(-0.6, 0.4) : rand(-0.4, 0.6);
    return { x: cx + Math.cos(a) * R * 0.82, y: cy + Math.sin(a) * R * 0.55 };
  }

  // ------------------------------------------------------------------ events
  function bindEvents() {
    G.on('tap', res => {
      const p = res.auto || !pointer.recent ? { x: cx + rand(-0.6, 0.6) * R, y: cy + rand(-0.5, 0.4) * R } : { x: pointer.tx, y: pointer.ty };
      pointer.recent = false;
      rockFx.punch = res.crit ? 1 : 0.6; rockFx.flash = res.crit ? 1 : 0.5; rockFx.hurt = 0.12;
      chips(p.x, p.y, res.crit ? 9 : 4, null, res.crit ? 1.3 : 1);
      if (res.crit) { sparks(p.x, p.y, 10, '#ffe066', 1.3); ring(p.x, p.y, '#ffe066', R * 0.6, 0.3); shake(4); }
      const size = (res.crit ? 24 : res.auto ? 13 : 17) * clamp(k, 0.7, 1.2);
      floatText(p.x + rand(-8, 8), p.y - 10, (res.crit ? 'CRIT ' : '') + G.fmt(res.dmg), { size, col: res.crit ? '#ffcf3f' : res.auto ? '#d8c8ff' : '#ffffff', life: res.crit ? 1.1 : 0.8, vy: res.crit ? -95 : -70 });
      if (!res.auto) G.audio.sfx.tap(res.crit);
    });
    G.on('rockSpawn', rock => {
      rockFx.spawn = 0; rockFx.display = 1; rockFx.lastFrac = 1;
      rockFx.drop = (rock.type === 'boss' || rock.type === 'bigboss') ? 1 : 0;
      if (!rockFx.drop) dust(cx, groundY - 4, 6);
    });
    G.on('bossStart', () => { G.audio.sfx.bossStart(); });
    G.on('rockBroken', ev => {
      const b = biome(), boss = ev.rock.type === 'boss' || ev.rock.type === 'bigboss';
      const sh = G.art.rockShape(ev.rock.seed);
      // fragments
      const nFrag = boss ? 16 : 9;
      for (let i = 0; i < nFrag; i++) {
        const a = rand(0, TAU), sp = rand(120, 380) * (boss ? 1.4 : 1);
        const pts = []; const n = randInt(4, 6), s = rand(0.12, 0.28) * R;
        for (let j = 0; j < n; j++) { const aa = j / n * TAU + rand(-0.3, 0.3); pts.push([Math.cos(aa) * s * rand(0.6, 1), Math.sin(aa) * s * rand(0.6, 1)]); }
        addPart({ type: 'frag', x: cx + Math.cos(a) * R * 0.4, y: cy + Math.sin(a) * R * 0.3, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 200, g: 1100, pts, col: ev.rock.type === 'treasure' ? pick(['#8a5a2b', '#ffd23f']) : shade(b.rock, rand(-0.25, 0.2)), life: rand(0.7, 1.2), rot: rand(0, 6), vr: rand(-8, 8), bounce: true, important: true });
      }
      dust(cx, cy + R * 0.3, boss ? 18 : 9, null, 120);
      chips(cx, cy, boss ? 20 : 8, null, 1.4);
      // ore nuggets → fly to gold
      const nOre = clamp(Math.round(Math.log10(ev.gold + 1) * 1.6), 3, boss ? 18 : 11);
      for (let i = 0; i < nOre; i++) {
        const a = rand(-Math.PI * 0.9, -Math.PI * 0.1), sp = rand(150, 340);
        addPart({ type: 'ore', x: cx + rand(-0.3, 0.3) * R, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 1000, size: rand(4, 7) * k, col: ev.rock.type === 'treasure' ? '#ffd23f' : pick(b.ore.concat(['#ffd23f'])), life: 3, bounce: true, flyDelay: rand(0.45, 0.75), target: 'gold', important: true, value: ev.gold / nOre });
      }
      for (let i = 0; i < ev.gems; i++) {
        addPart({ type: 'gem', x: cx, y: cy - R * 0.2, vx: rand(-120, 120), vy: rand(-380, -260), g: 900, size: 8 * k, col: '#5ef0ff', life: 3.5, bounce: true, flyDelay: 0.9 + i * 0.1, target: 'gems', important: true });
      }
      floatText(cx, cy - R * 0.9, '+' + G.fmt(ev.gold), { size: (boss ? 30 : 22) * clamp(k, 0.75, 1.2), col: '#ffd23f', life: 1.3, vy: -55, vx: 0 });
      if (boss) {
        shake(14); fx.flash = 0.8; fx.flashColor = b.accent; ring(cx, cy, b.accent, R * 2.4, 0.7); ring(cx, cy, '#ffffff', R * 1.6, 0.5);
        for (let i = 0; i < 50; i++) addPart({ type: 'confetti', x: cx, y: cy - R * 0.5, vx: rand(-320, 320), vy: rand(-520, -180), g: 520, size: rand(4, 8), col: pick(['#ffd23f', '#5ef0ff', '#ff6b9a', '#7dffb0', b.accent]), life: rand(1.5, 2.4), rot: rand(0, 6), vr: rand(-10, 10), important: true });
        G.audio.sfx.bossWin();
      } else {
        shake(ev.rock.type === 'treasure' ? 6 : 2.5);
        G.audio.sfx.break(ev.rock.type);
      }
      if (ev.rock.type === 'treasure') { sparks(cx, cy, 24, '#ffd23f', 1.5); ring(cx, cy, '#ffd23f', R * 1.8, 0.6); }
    });
    G.on('bossFail', () => { G.audio.sfx.bossFail(); shake(6); dust(cx, cy, 14); });
    G.on('depthChange', ev => {
      fx.dip = 1;
      if (ev.biomeChanged) { /* bg crossfade handled by ensureBg */ }
      for (let i = 0; i < 14; i++) addPart({ type: 'dust', x: rand(0, W), y: rand(-20, H * 0.3), vx: rand(-10, 10), vy: rand(40, 120), g: 30, size: rand(6, 14) * k, col: 'rgba(220,200,180,0.25)', life: rand(0.8, 1.4), grow: 1.4 });
    });
    G.on('minerBought', ev => {
      syncActors(false);
      const a = actors.find(x => x.i === ev.i);
      if (ev.hired && a) { G.audio.sfx.milestone(); }
      if (ev.milestone && a) {
        a.sparkle = 1.2;
        floatText(a.x, a.y - 110 * a.scale, '×2 POWER!', { size: 20, col: '#7dffb0', life: 1.4, vy: -45, vx: 0 });
        sparks(a.x, a.y - 50 * a.scale, 24, '#7dffb0', 1.2); ring(a.x, a.y - 50 * a.scale, '#7dffb0', 70 * a.scale, 0.5);
        G.audio.sfx.milestone();
      } else if (a && !ev.hired) {
        sparks(a.x, a.y - 50 * a.scale, 5, '#ffe9a8', 0.6);
      }
    });
    G.on('ability', ev => {
      G.audio.sfx.ability(ev.id);
      if (ev.id === 'strike') { fx.strike = { t: 0 }; }
      else if (ev.id === 'rush') { fx.rushCoins = 1.4; fx.flash = 0.4; fx.flashColor = '#ffd23f'; }
      else if (ev.id === 'overdrive') { fx.flash = 0.35; fx.flashColor = '#36d6ff'; actors.forEach(a => { a.sparkle = 0.8; }); }
      else if (ev.id === 'lucky') { fx.flash = 0.35; fx.flashColor = '#7dffb0'; }
      else if (ev.id === 'quake') { shake(10); }
      if (ev.amount) floatText(cx, cy - R * 0.4, G.fmt(ev.amount), { size: 34 * clamp(k, 0.7, 1.2), col: '#ffb02e', life: 1.4, vy: -60, vx: 0 });
    });
    G.on('moleSpawn', m => { moleFx = { x: m.x, t: 0, state: 'up', id: m.id, hop: 0 }; G.audio.sfx.mole(); });
    G.on('moleEscape', () => { if (moleFx) moleFx.state = 'down'; });
    G.on('moleCaught', () => {
      if (moleFx) {
        const mx = W * moleFx.x, my = groundY + 8;
        sparks(mx, my - 30, 30, '#ffd23f', 1.4); ring(mx, my - 30, '#ffd23f', 80, 0.5);
        moleFx.state = 'caught'; moleFx.t = 0;
      }
      G.audio.sfx.moleCatch();
    });
    G.on('prestige', () => {
      fx.flash = 1; fx.flashColor = '#000'; shake(25);
      for (let i = 0; i < 40; i++) addPart({ type: 'frag', x: rand(0, W), y: rand(-200, 0), vx: rand(-30, 30), vy: rand(100, 300), g: 900, pts: [[-10, -8], [9, -10], [12, 6], [-6, 11]].map(p => [p[0] * rand(0.6, 2) * k, p[1] * rand(0.6, 2) * k]), col: shade(biome().rock, rand(-0.3, 0.1)), life: rand(1.2, 2), rot: rand(0, 6), vr: rand(-5, 5), bounce: true, important: true });
      actors.length = 0;
      G.audio.sfx.prestige();
    });
    G.on('gameLoaded', () => { actors.length = 0; syncActors(true); bg.biome = -1; });
  }

  function shake(n) { if (G.S.settings.shake) fx.shake = Math.max(fx.shake, n); }

  // ------------------------------------------------------------------ input
  function localPos(e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function onMove(e) { const p = localPos(e); pointer.x = p.x; pointer.y = p.y; pointer.inside = true; pointer.touch = e.pointerType === 'touch'; }
  function onDown(e) {
    e.preventDefault();
    G.audio.init();
    const p = localPos(e);
    pointer.x = p.x; pointer.y = p.y; pointer.inside = true; pointer.touch = e.pointerType === 'touch';
    pointer.swing = 1; pointer.sparked = false;
    // mole hit-test
    if (moleFx && moleFx.state === 'up' && G.S.mole) {
      const mx = W * moleFx.x, my = groundY - 20 * k;
      if (Math.hypot(p.x - mx, p.y - my) < 55 * k + 12) { G.core.catchMole(); return; }
    }
    const onRock = Math.hypot((p.x - cx) / 1.0, (p.y - cy) / 0.85) < R * 1.05;
    pointer.tx = onRock ? p.x : cx + clamp(p.x - cx, -R * 0.7, R * 0.7) * 0.8;
    pointer.ty = onRock ? p.y : cy + rand(-0.3, 0.3) * R;
    pointer.recent = true;
    if (!G.core.tap(false)) { pointer.recent = false; dust(p.x, p.y, 2); }
  }

  // ------------------------------------------------------------------ update
  function update(dt) {
    time += dt;
    const S = G.S;
    lowFx = S.settings.particles !== 'high';
    const animMult = G.core.dpsMult();
    // shake
    if (fx.shake > 0) { fx.shakeX = rand(-1, 1) * fx.shake; fx.shakeY = rand(-1, 1) * fx.shake; fx.shake *= Math.pow(0.0015, dt); if (fx.shake < 0.3) fx.shake = 0; } else { fx.shakeX = fx.shakeY = 0; }
    if (G.core.abilityActive('quake')) { fx.shakeX += rand(-3, 3); fx.shakeY += rand(-2, 2); fx.quakePebble -= dt; if (fx.quakePebble <= 0) { fx.quakePebble = 0.05; addPart({ type: 'chip', x: rand(0, W), y: rand(0, H * 0.1), vx: 0, vy: rand(0, 60), g: 900, size: rand(2, 5) * k, col: shade(biome().rock, -0.2), life: 1.2, rot: 0, vr: rand(-5, 5) }); } }
    fx.flash = Math.max(0, fx.flash - dt * 2.2);
    pointer.swing = Math.max(0, pointer.swing - dt * 4.5);
    fx.dip = Math.max(0, fx.dip - dt * 2.5);
    if (bg.fade > 0) bg.fade = Math.max(0, bg.fade - dt * 0.8);
    if (fx.rushCoins > 0) {
      fx.rushCoins -= dt;
      if (Math.random() < 0.6) addPart({ type: 'coin', x: rand(0, W), y: -10, vx: rand(-20, 20), vy: rand(80, 160), g: 400, size: rand(5, 8) * k, col: '#ffd23f', life: 1.6, rot: rand(0, 6), vr: rand(-8, 8) });
    }
    if (G.core.abilityActive('rush') && Math.random() < dt * 6) addPart({ type: 'coin', x: rand(0, W), y: -10, vx: rand(-20, 20), vy: rand(60, 120), g: 300, size: rand(4, 6) * k, col: '#ffd23f', life: 1.8, rot: rand(0, 6), vr: rand(-8, 8) });
    if (G.core.abilityActive('lucky') && Math.random() < dt * 12) addPart({ type: 'clover', x: cx + rand(-1.3, 1.3) * R, y: cy + rand(-1, 0.6) * R, vy: -30, size: rand(4, 7) * k, col: '#7dffb0', life: 0.9 });
    // rock fx
    rockFx.punch = Math.max(0, rockFx.punch - dt * 6);
    rockFx.flash = Math.max(0, rockFx.flash - dt * 7);
    rockFx.wiggle = Math.max(0, rockFx.wiggle - dt * 5);
    rockFx.hurt = Math.max(0, rockFx.hurt - dt);
    rockFx.spawn = Math.min(1, rockFx.spawn + dt / (rockFx.drop ? 0.6 : 0.3));
    if (S.rock) { const f = S.rock.hp / S.rock.max; rockFx.display = lerp(rockFx.display, f, 1 - Math.pow(0.0001, dt)); }
    if (rockFx.drop && rockFx.spawn >= 1 && rockFx.drop > 0) { rockFx.drop = 0; shake(10); dust(cx, groundY, 16, null, 140); ring(cx, groundY - 5, '#ffffff', R * 2, 0.4); }
    // strike
    if (fx.strike) { fx.strike.t += dt; if (fx.strike.t > 0.32 && !fx.strike.hit) { fx.strike.hit = true; shake(18); fx.flash = 0.9; fx.flashColor = '#ffffff'; chips(cx, cy - R * 0.5, 30, null, 1.8); sparks(cx, cy - R * 0.5, 30, '#ffb02e', 1.8); ring(cx, cy - R * 0.4, '#ffb02e', R * 2.5, 0.5); } if (fx.strike.t > 0.9) fx.strike = null; }

    // actors
    actors.forEach(a => {
      const m = a.m;
      if (a.entering) {
        const dir = Math.sign(a.tx - a.x), sp = 160 * k;
        a.x += dir * sp * dt; a.walk += dt * 2.2;
        if (Math.abs(a.tx - a.x) < sp * dt * 1.5) { a.x = a.tx; a.entering = false; dust(a.x, a.y, 5); }
        if (Math.random() < dt * 8) G.audio.sfx.walk();
        return;
      }
      a.x = lerp(a.x, a.tx, 1 - Math.pow(0.001, dt)); a.y = lerp(a.y, a.ty, 1 - Math.pow(0.001, dt));
      a.blink -= dt; if (a.blink <= 0) { a.blinking = 0.13; a.blink = rand(2, 5); }
      if (a.blinking > 0) a.blinking -= dt;
      if (a.sparkle > 0) { a.sparkle -= dt; if (Math.random() < 0.5) addPart({ type: 'spark', x: a.x + rand(-30, 30) * a.scale, y: a.y - rand(10, 100) * a.scale, vx: 0, vy: -40, g: 0, size: 2.5, col: '#7dffb0', life: 0.6 }); }
      if (!S.rock || S.respawn > 0) { a.phase += dt * 0.3; if (a.phase >= 1) a.phase -= 1; return; }
      const speed = m.speed || 0;
      if (speed > 0) {
        const prev = a.phase;
        a.phase += dt * speed * Math.min(animMult, 3);
        const imps = IMPACT[m.tool] || [];
        imps.forEach(ip => { if ((prev < ip && a.phase >= ip) || (a.phase >= 1 && ip > prev)) impact(a, ip); });
        if (a.phase >= 1) a.phase -= 1;
      } else {
        a.phase = (a.phase + dt) % 1;
        a.contAcc += dt * Math.min(animMult, 3);
        if (a.contAcc > 0.07) { a.contAcc = 0; continuous(a); }
      }
      // continuous damage numbers every ~0.6s
      a.numT = (a.numT || rand(0, 0.6)) - dt;
      if (a.numT <= 0 && speed === 0) {
        a.numT = 0.6;
        const sp = rockSurface(a.x);
        if (!lowFx) floatText(sp.x, sp.y - 6, G.fmt(G.C.minerDps[a.i] * 0.6 * animMult), { size: 12 * clamp(k, 0.75, 1.1), col: '#e2d6c8', life: 0.6, vy: -50 });
      }
    });

    // projectiles
    for (let i = projs.length - 1; i >= 0; i--) {
      const p = projs[i];
      p.t += dt / p.dur;
      if (p.kind === 'tnt') { p.x = lerp(p.x0, p.x1, p.t); p.y = lerp(p.y0, p.y1, p.t) - Math.sin(p.t * Math.PI) * p.arc; p.rot += dt * 12; }
      else if (p.kind === 'bolt') { const e = ease.inCubic(p.t); p.x = lerp(p.x0, p.x1, e) + Math.sin(p.t * 12) * 6; p.y = lerp(p.y0, p.y1, e) - Math.sin(p.t * Math.PI) * p.arc; if (!lowFx) addPart({ type: 'spark', x: p.x, y: p.y, vx: 0, vy: 0, g: 0, size: 3, col: '#e9c2ff', life: 0.3 }); }
      else if (p.kind === 'wave') { p.x = lerp(p.x0, p.x1, p.t); if (Math.random() < 0.6) dust(p.x, groundY - 2, 1, null, 20); }
      else if (p.kind === 'rift') { /* stationary */ }
      if (p.t >= 1) { projs.splice(i, 1); projHit(p); }
    }
    // particles
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      if (p.target && p.flyDelay !== undefined) {
        p.flyDelay -= dt;
        if (p.flyDelay <= 0) {
          const tg = G.ui.targetPos(p.target, cv);
          p.fly = (p.fly || 0) + dt * 2.6;
          const e = ease.inCubic(Math.min(1, p.fly));
          if (!p.fx0) { p.fx0 = p.x; p.fy0 = p.y; }
          p.x = lerp(p.fx0, tg.x, e); p.y = lerp(p.fy0, tg.y, e) - Math.sin(Math.min(1, p.fly) * Math.PI) * 60;
          if (p.fly >= 1) { parts.splice(i, 1); G.ui.bump(p.target); if (p.target === 'gold') G.audio.sfx.coin(); else G.audio.sfx.gem(); }
          continue;
        }
      }
      p.vy += (p.g || 0) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot += p.vr * dt;
      if (p.bounce && p.y > groundY + 4 && p.vy > 0) { p.y = groundY + 4; p.vy *= -0.38; p.vx *= 0.6; p.vr *= 0.5; if (Math.abs(p.vy) < 30) p.vy = 0; }
    }
    for (let i = texts.length - 1; i >= 0; i--) {
      const t = texts[i]; t.life -= dt; t.pop = Math.min(1, t.pop + dt * 8);
      t.y += t.vy * dt; t.vy *= Math.pow(0.15, dt); t.x += t.vx * dt;
      if (t.life <= 0) texts.splice(i, 1);
    }
    // ambient particles
    ambient(dt);
    // mole
    if (moleFx) {
      moleFx.t += dt;
      if (moleFx.state === 'up' && !S.mole) moleFx.state = 'down', moleFx.t = 0;
      if ((moleFx.state === 'down' && moleFx.t > 0.4) || (moleFx.state === 'caught' && moleFx.t > 0.6)) moleFx = null;
      else if (moleFx.state === 'up' && Math.random() < dt * 3) addPart({ type: 'spark', x: W * moleFx.x + rand(-30, 30), y: groundY - rand(0, 60) * k, vx: 0, vy: -30, g: 0, size: 2.5, col: '#ffe066', life: 0.7 });
    }
  }

  function ambient(dt) {
    const b = biome();
    const rate = lowFx ? 3 : 9;
    if (Math.random() > dt * rate) return;
    const t = b.particle;
    if (t === 'embers') addPart({ type: 'glowdot', x: rand(0, W), y: H + 5, vx: rand(-10, 10), vy: rand(-60, -30), g: 0, size: rand(1.5, 3), col: pick(['#ff7a2b', '#ffd23f']), life: rand(3, 6), wob: rand(0, 6) });
    else if (t === 'snow') addPart({ type: 'glowdot', x: rand(0, W), y: -5, vx: rand(-10, 10), vy: rand(15, 40), g: 0, size: rand(1.5, 3), col: '#eaf8ff', life: rand(6, 10), wob: rand(0, 6) });
    else if (t === 'bubbles') addPart({ type: 'bubble', x: rand(0, W), y: H + 5, vx: 0, vy: rand(-40, -20), g: 0, size: rand(2, 5), col: '#9ff2e0', life: rand(5, 9), wob: rand(0, 6) });
    else if (t === 'spores' || t === 'pollen') addPart({ type: 'glowdot', x: rand(0, W), y: rand(H * 0.2, H), vx: rand(-8, 8), vy: rand(-12, -4), g: 0, size: rand(1.5, 3), col: t === 'spores' ? pick(b.ore) : '#ffd36b', life: rand(4, 8), wob: rand(0, 6) });
    else if (t === 'sparkle' || t === 'stars') addPart({ type: 'twinkle', x: rand(0, W), y: rand(0, H * 0.75), vx: 0, vy: 0, g: 0, size: rand(2, 4), col: pick(b.ore.concat(['#ffffff'])), life: rand(0.8, 1.6) });
    else if (t === 'void') addPart({ type: 'glowdot', x: rand(0, W), y: rand(0, H), vx: (cx - rand(0, W)) * 0.05, vy: (cy - rand(0, H)) * 0.05, g: 0, size: rand(1.5, 3), col: pick(['#c77dff', '#ff4fd8']), life: rand(2, 4), wob: rand(0, 6) });
    else addPart({ type: 'glowdot', x: rand(0, W), y: rand(0, H * 0.8), vx: rand(-6, 6), vy: rand(2, 10), g: 0, size: rand(1, 2), col: 'rgba(230,220,200,0.6)', life: rand(4, 8), wob: rand(0, 6) });
  }

  function handPos(a) {
    const s = a.scale * a.facing;
    return { x: a.x + 40 * s, y: a.y - 50 * a.scale };
  }

  function impact(a, ip) {
    const m = a.m, sp = rockSurface(a.x);
    const perHit = G.C.minerDps[a.i] / (m.speed || 1) / (IMPACT[m.tool] || [1]).length * G.core.dpsMult();
    if (m.tool === 'dynamite') {
      const h = handPos(a);
      projs.push({ kind: 'tnt', x0: h.x, y0: a.y - 110 * a.scale, x1: cx + rand(-0.4, 0.2) * R * a.facing, y1: cy + rand(-0.3, 0.3) * R, arc: R * 1.2, t: 0, dur: 0.55, rot: 0, dmg: perHit, x: h.x, y: h.y });
      return;
    }
    if (m.tool === 'staff') {
      projs.push({ kind: 'bolt', x0: a.x + 30 * a.scale * a.facing, y0: a.y - 120 * a.scale, x1: sp.x, y1: sp.y, arc: 30, t: 0, dur: 0.4, dmg: perHit });
      return;
    }
    if (m.tool === 'fists') {
      shake(3); dust(a.x + 40 * a.scale * a.facing, a.y, 6, null, 80); ring(a.x + 40 * a.scale * a.facing, a.y, 'rgba(255,255,255,0.6)', 40 * a.scale, 0.35);
      projs.push({ kind: 'wave', x0: a.x + 40 * a.scale * a.facing, x1: cx - R * 0.8 * Math.sign(cx - a.x), y: groundY, t: 0, dur: 0.35, dmg: perHit, from: a.x });
      return;
    }
    if (m.tool === 'fire') {
      for (let i = 0; i < (lowFx ? 8 : 22); i++) {
        const mx = a.x + 40 * a.scale * a.facing, my = a.y - 56 * a.scale;
        const tx = sp.x - mx, ty = sp.y - my, d = Math.hypot(tx, ty);
        const spd = rand(320, 460);
        addPart({ type: 'fire', x: mx, y: my, vx: tx / d * spd + rand(-40, 40), vy: ty / d * spd + rand(-40, 40), g: -60, size: rand(5, 10) * k, col: pick(['#ffd23f', '#ff7a2b', '#ff4b2b']), life: rand(0.25, 0.45), delay: i * 0.012, grow: 1.8 });
      }
      setTimeout(() => hitRock(sp, perHit, '#ff7a2b'), 180);
      return;
    }
    if (m.tool === 'void') {
      projs.push({ kind: 'rift', x: sp.x + rand(-6, 6), y: sp.y + rand(-6, 6), t: 0, dur: 0.6, dmg: perHit });
      return;
    }
    hitRock(sp, perHit, m.tool === 'piston' ? '#9fe8ff' : null, m.tool === 'claws');
  }

  function hitRock(sp, dmg, sparkCol, dirt) {
    if (!G.S.rock) return;
    rockFx.wiggle = Math.max(rockFx.wiggle, 0.5);
    chips(sp.x, sp.y, dirt ? 4 : 3, dirt ? '#6b4b3a' : null, 0.8);
    if (sparkCol) sparks(sp.x, sp.y, 5, sparkCol, 0.8);
    if (!lowFx) floatText(sp.x + rand(-6, 6), sp.y - 8, G.fmt(dmg), { size: 12 * clamp(k, 0.75, 1.1), col: '#e2d6c8', life: 0.6, vy: -55 });
    G.audio.sfx.minerHit();
  }

  function projHit(p) {
    if (p.kind === 'tnt') {
      if (!G.S.rock) { dust(p.x1, p.y1, 4); return; }
      shake(4); rockFx.wiggle = 1; rockFx.flash = Math.max(rockFx.flash, 0.4);
      addPart({ type: 'boom', x: p.x1, y: p.y1, size: R * 0.75, life: 0.35, important: true });
      sparks(p.x1, p.y1, 14, '#ffb02e', 1.2); dust(p.x1, p.y1, 6, 'rgba(80,70,70,0.45)', 80); chips(p.x1, p.y1, 6, null, 1.1);
      if (!lowFx) floatText(p.x1, p.y1 - 12, G.fmt(p.dmg), { size: 14 * clamp(k, 0.75, 1.1), col: '#ffcf8a', life: 0.7 });
      G.audio.sfx.explode(false);
    } else if (p.kind === 'bolt') {
      sparks(p.x1, p.y1, 10, '#e9c2ff', 1); ring(p.x1, p.y1, '#c77dff', 30 * k, 0.3); hitRock({ x: p.x1, y: p.y1 }, p.dmg);
    } else if (p.kind === 'wave') {
      const sp = rockSurface(p.from); hitRock({ x: sp.x, y: groundY - R * 0.3 }, p.dmg); rockFx.wiggle = 1;
    } else if (p.kind === 'rift') {
      sparks(p.x, p.y, 8, '#ff4fd8', 0.7); hitRock({ x: p.x, y: p.y }, p.dmg, '#c77dff');
    }
  }

  function continuous(a) {
    const m = a.m;
    if (!G.S.rock) return;
    if (m.tool === 'drill') {
      const tip = { x: a.x + 60 * a.scale * a.facing, y: a.y - 36 * a.scale };
      sparks(tip.x, tip.y, lowFx ? 1 : 2, pick(['#ffd27a', '#ffffff']), 0.7);
      if (Math.random() < 0.4) chips(tip.x, tip.y, 1, null, 0.6);
      rockFx.wiggle = Math.max(rockFx.wiggle, 0.15);
      G.audio.sfx.drill();
    } else if (m.tool === 'laser') {
      const sp = rockSurface(a.x);
      sparks(sp.x, sp.y, lowFx ? 1 : 2, '#7af0ff', 0.6);
      a.beam = sp;
    }
  }

  // ------------------------------------------------------------------ draw
  function draw() {
    const S = G.S;
    ensureBg();
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    c.save();
    const dipY = Math.sin(fx.dip * Math.PI) * 10;
    c.translate(fx.shakeX, fx.shakeY + dipY);
    // background
    c.drawImage(bg.canvas, -12, -12, W + 24, H + 24);
    if (bg.old && bg.fade > 0) { c.globalAlpha = bg.fade; c.drawImage(bg.old, -12, -12, W + 24, H + 24); c.globalAlpha = 1; }
    // dynamic glows
    c.save(); c.globalCompositeOperation = 'lighter';
    bg.glows.forEach(g => {
      const a = (0.16 + 0.08 * Math.sin(time * 1.5 * g.pulse + g.ph)) * (1 - bg.fade);
      const gr = c.createRadialGradient(g.x, g.y, 0, g.x, g.y, g.r);
      gr.addColorStop(0, rgba(g.col, a)); gr.addColorStop(1, rgba(g.col, 0));
      c.fillStyle = gr; c.fillRect(g.x - g.r, g.y - g.r, g.r * 2, g.r * 2);
    });
    c.restore();

    // ambient particles behind
    drawParts(p => p.type === 'glowdot' || p.type === 'bubble' || p.type === 'twinkle');

    const sorted = actors.slice().sort((a, b) => a.z - b.z);
    const back = sorted.filter(a => a.z < 0.95 && !SLOTS[a.i].fly), front = sorted.filter(a => a.z >= 0.95 && !SLOTS[a.i].fly), fly = sorted.filter(a => SLOTS[a.i].fly);
    back.forEach(drawActor);
    // laser beams under rock edge
    actors.forEach(a => { if (a.m.tool === 'laser' && a.beam && S.rock && !a.entering) drawBeam(a); });
    drawRockLayer();
    front.forEach(drawActor);
    fly.forEach(drawActor);
    drawProjectiles();
    drawMole();
    drawParts(p => !(p.type === 'glowdot' || p.type === 'bubble' || p.type === 'twinkle'));
    // lamp light pass
    if (!lowFx) {
      c.save(); c.globalCompositeOperation = 'lighter';
      actors.forEach(a => {
        const lp = G.art.lampPos(a.m); if (!lp) return;
        const x = a.x + lp.x * a.scale * a.facing, y = a.y + lp.y * a.scale;
        const g = c.createRadialGradient(x, y, 0, x, y, 70 * a.scale);
        g.addColorStop(0, 'rgba(255,240,180,0.35)'); g.addColorStop(1, 'rgba(255,240,180,0)');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, 70 * a.scale, 0, TAU); c.fill();
        const cone = c.createLinearGradient(x, y, x + 160 * a.scale * a.facing, y + 60 * a.scale);
        cone.addColorStop(0, 'rgba(255,240,180,0.13)'); cone.addColorStop(1, 'rgba(255,240,180,0)');
        c.fillStyle = cone; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 170 * a.scale * a.facing, y - 30 * a.scale); c.lineTo(x + 150 * a.scale * a.facing, y + 110 * a.scale); c.closePath(); c.fill();
      });
      c.restore();
    }
    drawTexts();
    if (fx.strike) drawStrike();
    c.restore();
    // vignette + overlays (no shake)
    c.drawImage(bg.vignette, 0, 0, W, H);
    if (S.buffs.frenzy > 0) { c.fillStyle = rgba('#ff3b3b', 0.08 + 0.05 * Math.sin(time * 8)); c.fillRect(0, 0, W, H); }
    if (G.core.abilityActive('overdrive') && !lowFx) drawSpeedLines();
    if (fx.flash > 0) { c.fillStyle = rgba(fx.flashColor === '#000' ? '#000000' : fx.flashColor, fx.flash * 0.45); c.fillRect(0, 0, W, H); }
    drawCursor();
  }

  function drawActor(a) {
    c.save();
    c.translate(a.x, a.y);
    // shadow
    const fly = SLOTS[a.i].fly;
    c.fillStyle = 'rgba(0,0,0,0.3)';
    c.beginPath(); c.ellipse(0, fly ? (groundY - a.y) : 2, (a.m.kind === 'golem' ? 36 : 24) * a.scale, 6 * a.scale, 0, 0, TAU); c.fill();
    if (fly && a.m.kind === 'dragon') c.translate(0, Math.sin(time * 3 + a.i) * 6 * a.scale);
    c.scale(a.scale * a.facing, a.scale);
    G.art.drawMiner(c, a.m, { t: time + a.i * 0.37, phase: a.phase, blink: a.blinking > 0, walk: a.entering ? a.walk : null, seed: a.i, tier: G.core.pickTier(G.S.pickLevel) });
    c.restore();
    if (a.z < 0.7 && !fly) { /* depth haze */ }
  }

  function drawBeam(a) {
    const sx = a.x + 48 * a.scale * a.facing, sy = a.y - 44 * a.scale, b = a.beam;
    c.save(); c.globalCompositeOperation = 'lighter';
    c.strokeStyle = 'rgba(122,240,255,0.35)'; c.lineWidth = 9 * a.scale + Math.sin(time * 30) * 2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(sx, sy); c.lineTo(b.x, b.y); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 2.5 * a.scale; c.stroke();
    const g = c.createRadialGradient(b.x, b.y, 0, b.x, b.y, 22 * a.scale); g.addColorStop(0, 'rgba(180,250,255,0.8)'); g.addColorStop(1, 'rgba(122,240,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(b.x, b.y, 22 * a.scale, 0, TAU); c.fill();
    c.restore();
  }

  function drawRockLayer() {
    const S = G.S;
    if (!S.rock) return;
    const b = biome();
    let sc = 1, oy = 0;
    if (rockFx.drop) { const e = ease.outBack(rockFx.spawn); oy = -(1 - Math.min(1, rockFx.spawn * 1.3)) * H * 0.8; sc = lerp(0.9, 1, e); }
    else sc = ease.outBack(rockFx.spawn);
    const boss = S.rock.type === 'boss' || S.rock.type === 'bigboss';
    const Rr = R * (boss ? (S.rock.type === 'bigboss' ? 1.32 : 1.18) : 1);
    const punch = rockFx.punch * 0.06, wig = Math.sin(time * 60) * rockFx.wiggle * 2.5;
    // shadow
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(cx, groundY + 2, Rr * 0.95 * sc, Rr * 0.16, 0, 0, TAU); c.fill();
    c.save();
    c.translate(cx + wig, groundY - (Rr * 0.66) * sc + oy + (boss ? Math.sin(time * 2) * 2 : 0));
    c.scale(sc * (1 + punch), sc * (1 - punch * 0.7));
    G.art.drawRock(c, S.rock, { R: Rr, t: time, flash: rockFx.flash, dmg: 1 - rockFx.display, biome: b, look: { x: pointer.x - cx, y: pointer.y - cy }, hurt: rockFx.hurt });
    c.restore();
    // HP bar under rock (for normal rocks; boss uses HUD)
    if (!boss) {
      const bw = Math.max(70, R * 1.5), bh = 7, bx = cx - bw / 2, by = groundY + 16;
      c.fillStyle = 'rgba(0,0,0,0.55)'; G.art.rr(c, bx - 2, by - 2, bw + 4, bh + 4, 5); c.fill();
      const f = clamp(S.rock.hp / S.rock.max, 0, 1);
      c.fillStyle = S.rock.type === 'treasure' ? '#ffd23f' : b.accent; G.art.rr(c, bx, by, Math.max(bh, bw * f), bh, 3.5); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(bx + 3, by + 1, Math.max(0, bw * f - 6), 2);
    }
  }

  function drawProjectiles() {
    projs.forEach(p => {
      if (p.kind === 'tnt') {
        c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.scale(k * 0.9, k * 0.9); c.translate(0, -25);
        G.art.drawDynamite(c, time); c.restore();
      } else if (p.kind === 'bolt') {
        c.save(); c.globalCompositeOperation = 'lighter';
        const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, 16 * k); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.4, 'rgba(199,125,255,0.7)'); g.addColorStop(1, 'rgba(199,125,255,0)');
        c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, 16 * k, 0, TAU); c.fill(); c.restore();
      } else if (p.kind === 'wave') {
        c.save(); c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 3;
        c.beginPath(); c.ellipse(p.x, groundY, 18 * k, 6 * k, 0, Math.PI, 0); c.stroke(); c.restore();
      } else if (p.kind === 'rift') {
        const s = Math.sin(p.t * Math.PI);
        c.save(); c.translate(p.x, p.y);
        c.fillStyle = '#0c0614'; c.beginPath(); c.ellipse(0, 0, 18 * k * s, 7 * k * s, -0.5, 0, TAU); c.fill();
        c.globalCompositeOperation = 'lighter'; c.strokeStyle = rgba('#ff4fd8', 0.9 * s); c.lineWidth = 3; c.stroke();
        c.strokeStyle = rgba('#c77dff', 0.5 * s); c.lineWidth = 8; c.stroke();
        c.restore();
      }
    });
  }

  function drawMole() {
    if (!moleFx) return;
    const mx = W * moleFx.x, my = groundY + 6;
    let up = 1;
    if (moleFx.state === 'up') up = ease.outBack(Math.min(1, moleFx.t / 0.4));
    else if (moleFx.state === 'down') up = 1 - Math.min(1, moleFx.t / 0.4);
    else if (moleFx.state === 'caught') up = 1 + moleFx.t * 2;
    const s = k * 1.15;
    // hole
    c.fillStyle = '#120a08'; c.beginPath(); c.ellipse(mx, my, 34 * s, 9 * s, 0, 0, TAU); c.fill();
    c.fillStyle = '#4a3528'; c.beginPath(); c.ellipse(mx, my + 2, 38 * s, 7 * s, 0, 0, Math.PI); c.fill();
    c.save();
    c.beginPath(); c.rect(mx - 80 * s, my - 200 * s, 160 * s, 200 * s + (moleFx.state === 'caught' ? 200 : 0)); c.clip();
    c.translate(mx, my + (1 - Math.min(up, 1)) * 60 * s - (moleFx.state === 'caught' ? moleFx.t * 140 : 0) + Math.sin(time * 6) * 2);
    if (moleFx.state === 'caught') c.globalAlpha = Math.max(0, 1 - moleFx.t / 0.6);
    c.scale(s * (moleFx.x > 0.5 ? -1 : 1), s);
    c.translate(-6, 0);
    G.art.drawMole(c, G.MINERS[3], { t: time, phase: time * 0.6 % 1, walk: null }, true);
    c.restore();
    // timer ring + hint
    if (moleFx.state === 'up' && G.S.mole) {
      const f = G.S.mole.t / 9;
      c.strokeStyle = 'rgba(255,210,63,0.9)'; c.lineWidth = 3; c.beginPath(); c.arc(mx, my - 85 * s, 9, -Math.PI / 2, -Math.PI / 2 + TAU * f); c.stroke();
      c.font = '600 ' + Math.round(13 * clamp(k, 0.8, 1.2)) + 'px ' + FONT; c.textAlign = 'center';
      c.fillStyle = '#ffe9a8'; c.fillText('Catch me!', mx, my - 100 * s);
    }
  }

  function drawParts(filter) {
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (!filter(p)) continue;
      const lf = p.life / p.max;
      if (p.delay && p.max - p.life < p.delay) continue;
      switch (p.type) {
        case 'chip': case 'confetti': case 'coin':
          c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = Math.min(1, lf * 3);
          c.fillStyle = p.col;
          if (p.type === 'coin') { c.scale(Math.cos(p.rot * 2), 1); c.beginPath(); c.arc(0, 0, p.size, 0, TAU); c.fill(); c.strokeStyle = '#b8860b'; c.lineWidth = 1.5; c.stroke(); }
          else if (p.type === 'confetti') c.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
          else { c.beginPath(); c.moveTo(-p.size, -p.size * 0.6); c.lineTo(p.size * 0.8, -p.size); c.lineTo(p.size, p.size * 0.7); c.lineTo(-p.size * 0.6, p.size); c.closePath(); c.fill(); }
          c.restore(); break;
        case 'frag':
          c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = Math.min(1, lf * 3);
          c.beginPath(); p.pts.forEach((q, j) => (j ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath();
          c.fillStyle = p.col; c.fill(); c.lineWidth = 2; c.strokeStyle = G.art.OUT; c.stroke(); c.restore(); break;
        case 'ore': case 'gem':
          c.save(); c.translate(p.x, p.y);
          if (p.type === 'gem') {
            c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(94,240,255,0.25)'; c.beginPath(); c.arc(0, 0, p.size * 2, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over';
            c.fillStyle = p.col; c.beginPath(); c.moveTo(0, -p.size); c.lineTo(p.size * 0.8, -p.size * 0.2); c.lineTo(0, p.size); c.lineTo(-p.size * 0.8, -p.size * 0.2); c.closePath(); c.fill();
            c.strokeStyle = '#0a4f5c'; c.lineWidth = 1.5; c.stroke();
          } else {
            c.rotate(time * 3 + p.size); c.fillStyle = p.col; c.beginPath(); c.moveTo(-p.size, 0); c.lineTo(-p.size * 0.3, -p.size); c.lineTo(p.size, -p.size * 0.4); c.lineTo(p.size * 0.6, p.size * 0.8); c.lineTo(-p.size * 0.5, p.size * 0.7); c.closePath(); c.fill();
            c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(-p.size * 0.4, -p.size * 0.5, p.size * 0.4, p.size * 0.3);
          }
          c.restore(); break;
        case 'dust':
          c.globalAlpha = lf * 0.9; c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.size * (1 + (1 - lf) * (p.grow || 1)), 0, TAU); c.fill(); c.globalAlpha = 1; break;
        case 'fire':
          c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = lf; c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.size * (1 + (1 - lf) * p.grow), 0, TAU); c.fill(); c.restore(); break;
        case 'spark':
          c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = p.col; c.globalAlpha = lf; c.lineWidth = p.size; c.lineCap = 'round';
          c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); c.stroke(); c.restore(); break;
        case 'ring':
          c.save(); c.globalAlpha = lf; c.strokeStyle = p.col; c.lineWidth = 4 * lf + 1; c.beginPath(); c.arc(p.x, p.y, p.size * (1 - lf * 0.8), 0, TAU); c.stroke(); c.restore(); break;
        case 'boom': {
          const e = 1 - lf;
          c.save(); c.globalCompositeOperation = 'lighter';
          const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * (0.5 + e));
          g.addColorStop(0, rgba('#fff6c2', lf)); g.addColorStop(0.4, rgba('#ffb02e', lf * 0.8)); g.addColorStop(1, rgba('#ff4b2b', 0));
          c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, p.size * (0.5 + e), 0, TAU); c.fill(); c.restore(); break;
        }
        case 'glowdot': {
          const x = p.x + Math.sin(time * 1.5 + p.wob) * 8;
          c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, lf * 2, (1 - lf) * 4);
          c.fillStyle = p.col; c.beginPath(); c.arc(x, p.y, p.size, 0, TAU); c.fill();
          c.globalAlpha *= 0.3; c.beginPath(); c.arc(x, p.y, p.size * 3, 0, TAU); c.fill(); c.restore(); break;
        }
        case 'bubble': {
          const x = p.x + Math.sin(time * 2 + p.wob) * 6;
          c.globalAlpha = Math.min(1, lf * 2) * 0.7; c.strokeStyle = p.col; c.lineWidth = 1.2; c.beginPath(); c.arc(x, p.y, p.size, 0, TAU); c.stroke();
          c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(x - p.size * 0.4, p.y - p.size * 0.5, 1.5, 1.5); c.globalAlpha = 1; break;
        }
        case 'twinkle': case 'clover': {
          const s = Math.sin((1 - lf) * Math.PI);
          c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = s; c.fillStyle = p.col;
          if (p.type === 'clover') { p.y += p.vy * 0.016; [0, 1, 2, 3].forEach(q => { c.beginPath(); c.arc(p.x + Math.cos(q * 1.57) * p.size * 0.6, p.y + Math.sin(q * 1.57) * p.size * 0.6, p.size * 0.55, 0, TAU); c.fill(); }); }
          else G.art.star(c, p.x, p.y, p.size * (0.5 + s));
          c.restore(); break;
        }
      }
    }
  }

  function drawTexts() {
    c.textAlign = 'center'; c.textBaseline = 'middle';
    texts.forEach(t => {
      const lf = t.life / t.max;
      const sc = t.pop < 1 ? ease.outBack(t.pop) : 1;
      c.save(); c.translate(t.x, t.y); c.scale(sc, sc);
      c.globalAlpha = Math.min(1, lf * 2.5);
      c.font = '700 ' + Math.round(t.size) + 'px ' + FONT;
      c.lineWidth = Math.max(3, t.size * 0.22); c.strokeStyle = t.stroke; c.lineJoin = 'round';
      c.strokeText(t.str, 0, 0); c.fillStyle = t.col; c.fillText(t.str, 0, 0);
      c.restore();
    });
  }

  function drawStrike() {
    const t = fx.strike.t;
    const fall = clamp(t / 0.32, 0, 1);
    const ang = lerp(-1.9, 0.25, ease.inCubic(fall));
    c.save();
    c.translate(cx - R * 1.6, cy - R * 2.6);
    c.rotate(ang);
    c.scale(k * 3.2, k * 3.2);
    c.globalAlpha = t > 0.6 ? Math.max(0, 1 - (t - 0.6) / 0.3) : 1;
    c.translate(0, -10);
    G.art.drawPickaxeTool(c, Math.max(4, G.core.pickTier(G.S.pickLevel)));
    c.restore();
  }

  function drawSpeedLines() {
    c.save(); c.strokeStyle = 'rgba(54,214,255,0.18)'; c.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const y = (i * 53 + time * 900) % H, x = (i * 137) % W;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 40); c.stroke();
    }
    c.restore();
  }

  function drawCursor() {
    if (!pointer.inside || pointer.touch) return;
    // Classic upright pickaxe. Pivot = bottom of handle; the left point of the head is the hotspot.
    // On click it starts raised and chops down to rest, landing the point on the cursor.
    const s = 0.78, rest = -0.55;
    const sw = pointer.swing; // 1 → 0 after a click
    const lift = sw > 0.75 ? (1 - sw) / 0.25 : ease.inCubic(sw / 0.75); // quick raise, fast chop down
    const ang = rest + lift * 0.85;
    const tipX = -34, tipY = -40;
    const ca = Math.cos(rest), sa = Math.sin(rest);
    const ox = (tipX * ca - tipY * sa) * s, oy = (tipX * sa + tipY * ca) * s;
    c.save();
    c.translate(pointer.x - ox, pointer.y - oy);
    c.rotate(ang);
    c.scale(s, s);
    drawClassicPick(c);
    c.restore();
    if (sw > 0 && sw < 0.12 && !pointer.sparked) {
      pointer.sparked = true;
      for (let i = 0; i < 4; i++) addPart({ type: 'spark', x: pointer.x, y: pointer.y, vx: rand(-120, 120), vy: rand(-160, -40), g: 500, size: 2, col: '#fff1b8', life: 0.25 });
    }
  }

  function drawClassicPick(g) {
    const OUT = G.art.OUT;
    // handle
    g.save();
    G.art.rr(g, -3.8, -60, 7.6, 62, 3.5);
    const hg = g.createLinearGradient(-4, 0, 4, 0);
    hg.addColorStop(0, '#b07a45'); hg.addColorStop(0.5, '#8a5a2e'); hg.addColorStop(1, '#5e3a1c');
    g.fillStyle = hg; g.fill(); g.lineWidth = 2.6; g.strokeStyle = OUT; g.stroke();
    // grip wrap
    g.strokeStyle = '#3a2416'; g.lineWidth = 2;
    for (let y = -14; y <= -2; y += 4) { g.beginPath(); g.moveTo(-3.8, y + 1.5); g.lineTo(3.8, y - 1.5); g.stroke(); }
    // head (double-pointed crescent arching up)
    g.beginPath();
    g.moveTo(-34, -40);
    g.quadraticCurveTo(0, -82, 34, -40);
    g.quadraticCurveTo(0, -64, -34, -40);
    g.closePath();
    const ig = g.createLinearGradient(0, -66, 0, -48);
    ig.addColorStop(0, '#e9eef2'); ig.addColorStop(1, '#7b8691');
    g.fillStyle = ig; g.fill(); g.lineWidth = 2.8; g.lineJoin = 'round'; g.strokeStyle = OUT; g.stroke();
    // shine
    g.beginPath(); g.moveTo(-24, -47); g.quadraticCurveTo(-8, -62, 8, -60);
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 2; g.lineCap = 'round'; g.stroke();
    // collar
    G.art.rr(g, -6.5, -64, 13, 11, 2.5); g.fillStyle = '#5d6670'; g.fill(); g.lineWidth = 2.2; g.strokeStyle = OUT; g.stroke();
    g.restore();
  }

  function frame(dt) { update(dt); draw(); }
  function rockScreen() { return { x: cx, y: cy, R }; }

  G.scene = { init, frame, resize, syncActors, rockScreen, floatText: (...a) => floatText(...a), get W() { return W; }, get H() { return H; } };
})(globalThis.G = globalThis.G || {});
