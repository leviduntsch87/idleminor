/* Idle Minor — procedural cartoon art: miners, rocks, bosses, mole, pickaxes.
   All characters are drawn around their feet at (0,0), ~100 units tall, facing +x. */
(function (G) {
  'use strict';
  const OUT = '#1a1220';
  const TAU = Math.PI * 2;
  const { ease, lerp, shade, rgba, clamp } = G;

  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function fillStroke(c, fill, lw) { c.fillStyle = fill; c.fill(); c.lineWidth = lw || 2.6; c.strokeStyle = OUT; c.stroke(); }
  function circle(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); }
  function ellipse(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); }

  // --------------------------------------------------------------- poses
  // f = "forwardness" of an arm: 0 = hanging down, PI/2 = straight forward, PI = straight up.
  function pose(tool, p, t) {
    const o = { front: 0.35, back: 0.25, lean: 0, mouth: 0, squash: 0, holding: true, glow: 0 };
    if (tool === 'pickaxe' || tool === 'staff') {
      const up = tool === 'staff' ? 2.7 : 3.45, hit = tool === 'staff' ? 1.55 : 1.0, imp = tool === 'staff' ? 0.7 : 0.74;
      if (p < imp - 0.12) { const k = ease.inOutSine(p / (imp - 0.12)); o.front = lerp(0.85, up, k); o.lean = -0.09 * k; o.squash = -0.04 * k; }
      else if (p < imp) { const k = ease.inCubic((p - (imp - 0.12)) / 0.12); o.front = lerp(up, hit, k); o.lean = lerp(-0.09, 0.12, k); }
      else { const k = (p - imp) / (1 - imp); o.front = lerp(hit, 0.85, ease.outCubic(k)) + Math.sin(k * 9) * 0.06 * (1 - k); o.lean = lerp(0.12, 0, k); o.squash = 0.07 * (1 - k); o.mouth = k < 0.4 ? 1 : 0; }
      o.back = o.front - 0.15;
      if (tool === 'staff') o.glow = p > 0.45 && p < 0.75 ? (p - 0.45) / 0.3 : 0;
    } else if (tool === 'dynamite') {
      if (p < 0.42) { const k = ease.inOutSine(p / 0.42); o.front = lerp(0.6, 3.6, k); o.lean = -0.1 * k; }
      else if (p < 0.54) { const k = ease.inCubic((p - 0.42) / 0.12); o.front = lerp(3.6, 1.3, k); o.lean = lerp(-0.1, 0.12, k); }
      else { const k = (p - 0.54) / 0.46; o.front = lerp(1.3, 0.6, ease.outCubic(k)); o.lean = 0.12 * (1 - k); o.mouth = k < 0.5 ? 2 : 0; }
      o.holding = p < 0.52 || p > 0.8;
      o.back = 0.35 + Math.sin(t * 3) * 0.05;
    } else if (tool === 'drill') {
      o.front = 1.45 + Math.sin(t * 60) * 0.025; o.back = 1.3 + Math.sin(t * 60 + 1) * 0.025; o.lean = 0.06; o.mouth = (Math.sin(t * 2) > 0.6) ? 1 : 0;
    } else if (tool === 'laser') {
      o.front = 1.5 + Math.sin(t * 40) * 0.01; o.back = 1.35; o.lean = 0.03;
    } else if (tool === 'void') {
      o.front = 2.0 + Math.sin(t * 2) * 0.1; o.back = 2.25 + Math.sin(t * 2 + 1) * 0.1; o.glow = 0.5 + 0.5 * Math.sin(p * TAU);
    }
    return o;
  }

  // --------------------------------------------------------------- tools (drawn in arm space: arm points +y)
  function drawPickaxeTool(c, tier) {
    const T = G.PICK_TIERS[tier || 0];
    c.save();
    rr(c, -3, 10, 6, 46, 3); fillStroke(c, T.handle, 2.2);
    c.beginPath();
    c.moveTo(-3, 50); c.quadraticCurveTo(-14, 44, -24, 48); c.lineTo(-20, 55); c.quadraticCurveTo(-10, 53, 0, 58);
    c.quadraticCurveTo(12, 53, 24, 57); c.lineTo(26, 50); c.quadraticCurveTo(12, 45, 3, 50); c.closePath();
    fillStroke(c, T.head, 2.4);
    c.beginPath(); c.moveTo(-16, 48); c.quadraticCurveTo(-8, 46, 0, 50); c.strokeStyle = rgba('#ffffff', 0.55); c.lineWidth = 2; c.stroke();
    if (tier >= 5) { c.globalCompositeOperation = 'lighter'; circle(c, 0, 52, 10); c.fillStyle = rgba(T.head, 0.35); c.fill(); }
    c.restore();
  }
  function drawStaff(c, glow) {
    rr(c, -2.5, -6, 5, 64, 2.5); fillStroke(c, '#6b4a2b', 2.2);
    circle(c, 0, 62, 7.5); fillStroke(c, '#c77dff', 2.2);
    if (glow > 0) {
      c.save(); c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(0, 62, 2, 0, 62, 26);
      g.addColorStop(0, rgba('#e9c2ff', 0.9 * glow)); g.addColorStop(1, rgba('#c77dff', 0));
      c.fillStyle = g; circle(c, 0, 62, 26); c.fill(); c.restore();
    }
  }
  function drawDynamite(c, t) {
    rr(c, -5, 14, 10, 22, 3); fillStroke(c, '#e2412f', 2.2);
    c.fillStyle = '#ffd9a8'; c.fillRect(-5, 22, 10, 3);
    c.beginPath(); c.moveTo(0, 36); c.quadraticCurveTo(5, 41, 2, 45); c.strokeStyle = '#3a2a1a'; c.lineWidth = 2; c.stroke();
    drawSpark(c, 2, 46, t);
  }
  function drawSpark(c, x, y, t) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const a = t * 20 + i * 1.3, r = 3 + (Math.sin(t * 37 + i) + 1) * 2.5;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      c.strokeStyle = i % 2 ? '#ffe066' : '#ff8a3d'; c.lineWidth = 1.6; c.stroke();
    }
    circle(c, x, y, 2.5); c.fillStyle = '#fff6c2'; c.fill();
    c.restore();
  }
  function drawDrill(c, t) {
    // drawn in body space, pointing +x from hands
    c.save();
    rr(c, -6, -10, 30, 20, 6); fillStroke(c, '#f39c12', 2.4);
    c.fillStyle = shade('#f39c12', -0.25); c.fillRect(0, 4, 18, 3);
    rr(c, -10, 4, 10, 16, 3); fillStroke(c, '#555', 2);
    c.beginPath(); c.moveTo(24, -8); c.lineTo(50, 0); c.lineTo(24, 8); c.closePath(); fillStroke(c, '#cfd8e0', 2.4);
    c.save(); c.clip();
    c.strokeStyle = '#7f8c96'; c.lineWidth = 2.5;
    const off = (t * 90) % 8;
    for (let x = 18 + off; x < 54; x += 8) { c.beginPath(); c.moveTo(x, -10); c.lineTo(x - 5, 10); c.stroke(); }
    c.restore();
    c.restore();
  }
  function drawLaser(c, t) {
    c.save();
    rr(c, -4, -9, 34, 15, 5); fillStroke(c, '#eef2f7', 2.4);
    rr(c, 26, -6, 12, 9, 2); fillStroke(c, '#9fb3c8', 2);
    rr(c, 2, 4, 8, 13, 3); fillStroke(c, '#8a96a3', 2);
    circle(c, 10, -2, 3.2); c.fillStyle = (Math.sin(t * 8) > 0) ? '#36d6ff' : '#1b6f8a'; c.fill();
    c.restore();
  }

  // --------------------------------------------------------------- limbs
  function arm(c, sx, sy, f, color, skin, len, toolFn) {
    c.save();
    c.translate(sx, sy);
    c.rotate(-f);
    rr(c, -5.5, -3, 11, len + 3, 5.5); fillStroke(c, color, 2.4);
    if (toolFn) toolFn(c);
    circle(c, 0, len + 2, 6); fillStroke(c, skin, 2.2);
    c.restore();
  }

  // --------------------------------------------------------------- humanoid
  function drawHuman(c, m, o) {
    const L = m.look, t = o.t, P = pose(m.tool, o.phase, t);
    const walking = o.walk !== null && o.walk !== undefined;
    const bob = walking ? Math.abs(Math.sin(o.walk * Math.PI * 2)) * -3 : Math.sin(t * 3 + o.seed) * 1.2;
    const legA = walking ? Math.sin(o.walk * TAU) * 0.55 : 0;
    const hood = L.helmet === 'hood';
    const hover = hood ? -10 + Math.sin(t * 2 + o.seed) * 4 : 0;

    c.save();
    c.translate(0, hover);
    // legs
    if (!hood) {
      [[-7, legA], [7, -legA]].forEach(([x, a], i) => {
        c.save(); c.translate(x, -22); c.rotate(a);
        rr(c, -5, 0, 10, 18, 4); fillStroke(c, i ? L.pants : shade(L.pants, -0.15), 2.4);
        rr(c, -6, 14, 14, 8, 4); fillStroke(c, '#3a2a22', 2.2);
        c.restore();
      });
    }
    c.translate(0, bob);
    c.translate(0, -24);
    c.rotate(P.lean);
    c.scale(1 - P.squash * 0.5, 1 + P.squash);
    c.translate(0, 24);

    const skin = L.skin, shirt = L.shirt;
    const toolTier = o.tier || 0;
    const frontTool = cc => {
      if (m.tool === 'pickaxe') drawPickaxeTool(cc, m.id === 'pip' ? toolTier : 3);
      else if (m.tool === 'staff') drawStaff(cc, P.glow);
      else if (m.tool === 'dynamite' && P.holding) drawDynamite(cc, t);
    };
    // back arm
    if (m.tool !== 'drill' && m.tool !== 'laser') arm(c, -2, -46, P.back, shade(shirt, -0.25), shade(skin, -0.15), 20);
    // body
    if (hood) {
      c.beginPath(); c.moveTo(-18, -50); c.quadraticCurveTo(-24, -10, -16, 0); c.lineTo(18, 0); c.quadraticCurveTo(24, -10, 18, -50); c.closePath();
      fillStroke(c, shirt, 2.6);
      c.save(); c.clip();
      c.strokeStyle = rgba(L.hair, 0.6); c.lineWidth = 2;
      for (let i = 0; i < 4; i++) { const y = -8 - i * 4 + Math.sin(t * 3 + i) * 2; c.beginPath(); c.moveTo(-20, y); c.quadraticCurveTo(0, y - 6, 20, y); c.stroke(); }
      c.restore();
    } else {
      rr(c, -16, -54, 32, 36, 11); fillStroke(c, shirt, 2.6);
      if (L.helmet !== 'wizard' && L.helmet !== 'astro') {
        // overalls
        c.save(); rr(c, -16, -54, 32, 36, 11); c.clip();
        c.fillStyle = L.pants; c.fillRect(-16, -34, 32, 20);
        rr(c, -9, -46, 18, 14, 3); c.fill();
        c.fillStyle = shade(L.pants, -0.2); c.fillRect(-11, -54, 4, 10); c.fillRect(7, -54, 4, 10);
        c.restore();
        circle(c, -7, -42, 1.8); c.fillStyle = '#ffd23f'; c.fill(); circle(c, 7, -42, 1.8); c.fill();
      } else if (L.helmet === 'wizard') {
        c.save(); rr(c, -16, -54, 32, 36, 11); c.clip();
        c.fillStyle = shade(shirt, -0.2); c.fillRect(-16, -30, 32, 4);
        c.fillStyle = '#ffd23f'; c.fillRect(-16, -31, 32, 2);
        c.restore();
      } else {
        // astro suit details
        rr(c, -8, -48, 16, 12, 3); fillStroke(c, '#c9d3df', 2);
        circle(c, -3, -42, 2); c.fillStyle = '#ff5e5e'; c.fill(); circle(c, 3, -42, 2); c.fillStyle = '#5eff9a'; c.fill();
      }
    }
    // head
    const hx = 3, hy = -72;
    if (hood) {
      c.beginPath(); c.moveTo(hx - 22, hy + 22); c.quadraticCurveTo(hx - 26, hy - 30, hx + 4, hy - 30); c.quadraticCurveTo(hx + 30, hy - 26, hx + 24, hy + 22); c.closePath();
      fillStroke(c, shade(shirt, 0.1), 2.6);
      ellipse(c, hx + 4, hy + 2, 15, 17); c.fillStyle = '#0c0614'; c.fill();
      // glowing eyes
      c.save(); c.globalCompositeOperation = 'lighter';
      const bl = o.blink ? 0.15 : 1;
      [[hx - 1, hy], [hx + 10, hy]].forEach(([x, y]) => { ellipse(c, x, y, 3.5, 4 * bl); c.fillStyle = L.hair; c.fill(); ellipse(c, x, y, 7, 7 * bl); c.fillStyle = rgba(L.hair, 0.25); c.fill(); });
      c.restore();
    } else {
      // hair back tuft
      if (L.helmet !== 'astro') { ellipse(c, hx - 14, hy + 4, 7, 9); fillStroke(c, L.hair, 2.2); }
      circle(c, hx, hy, 20); fillStroke(c, skin, 2.6);
      // ear
      ellipse(c, hx - 9, hy + 2, 4, 5.5); fillStroke(c, shade(skin, -0.08), 2);
      if (L.beard) {
        c.beginPath(); c.moveTo(hx - 6, hy + 2); c.quadraticCurveTo(hx - 8, hy + 30, hx + 10, hy + 28);
        c.quadraticCurveTo(hx + 24, hy + 22, hx + 20, hy + 2); c.quadraticCurveTo(hx + 8, hy + 10, hx - 6, hy + 2); c.closePath();
        fillStroke(c, L.hair, 2.4);
      }
      // face
      const bl = o.blink ? 0.12 : 1;
      [[hx + 6, hy - 2], [hx + 15, hy - 2]].forEach(([x, y]) => {
        ellipse(c, x, y, 4.2, 5.2 * bl); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = OUT; c.stroke();
        if (bl > 0.5) { circle(c, x + 1.4, y + 0.5, 2.5); c.fillStyle = OUT; c.fill(); circle(c, x + 2.2, y - 0.6, 0.9); c.fillStyle = '#fff'; c.fill(); }
      });
      if (L.goggles) { /* goggles drawn on helmet below */ }
      ellipse(c, hx + 2, hy + 6, 3.5, 2.2); c.fillStyle = rgba('#ff6b6b', 0.45); c.fill();
      ellipse(c, hx + 19, hy + 6, 2.5, 2); c.fill();
      if (!L.beard) {
        if (P.mouth === 1) { ellipse(c, hx + 13, hy + 9, 2.6, 3.2); c.fillStyle = '#5a1f2a'; c.fill(); }
        else if (P.mouth === 2) { c.beginPath(); c.arc(hx + 13, hy + 7, 4.5, 0.1, Math.PI - 0.1); c.fillStyle = '#5a1f2a'; c.fill(); }
        else { c.beginPath(); c.arc(hx + 13, hy + 6, 3.5, 0.3, Math.PI - 0.3); c.strokeStyle = OUT; c.lineWidth = 1.8; c.stroke(); }
      } else {
        ellipse(c, hx + 7, hy + 6, 7, 3); fillStroke(c, shade(L.hair, 0.1), 1.8); // moustache
      }
      // headwear
      if (L.helmet === 'wizard') {
        c.beginPath(); c.moveTo(hx - 24, hy - 10); c.quadraticCurveTo(hx, hy - 20, hx + 26, hy - 10);
        c.lineTo(hx + 12, hy - 18); c.quadraticCurveTo(hx + 2, hy - 46, hx - 18, hy - 58); c.quadraticCurveTo(hx - 6, hy - 36, hx - 12, hy - 18); c.closePath();
        fillStroke(c, L.shirt, 2.6);
        c.fillStyle = '#ffd23f';
        star(c, hx - 2, hy - 28, 4); star(c, hx + 8, hy - 18, 2.5);
      } else if (L.helmet === 'astro') {
        c.save(); circle(c, hx + 1, hy - 1, 27); c.fillStyle = rgba('#bfe9ff', 0.22); c.fill(); c.lineWidth = 2.6; c.strokeStyle = OUT; c.stroke();
        c.beginPath(); c.arc(hx + 1, hy - 1, 22, -2.6, -1.6); c.strokeStyle = rgba('#ffffff', 0.7); c.lineWidth = 3; c.stroke();
        c.beginPath(); c.moveTo(hx - 10, hy - 26); c.lineTo(hx - 14, hy - 40); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
        circle(c, hx - 14, hy - 41, 3); c.fillStyle = (Math.sin(t * 5) > 0) ? '#ff5e5e' : '#7a2a2a'; c.fill();
        c.restore();
      } else {
        // hard hat
        c.beginPath(); c.arc(hx + 1, hy - 6, 21.5, Math.PI, 0); c.closePath(); fillStroke(c, L.helmet, 2.6);
        rr(c, hx - 23, hy - 9, 48, 6, 3); fillStroke(c, shade(L.helmet, -0.15), 2.2);
        c.beginPath(); c.arc(hx + 1, hy - 6, 15, -2.6, -1.9); c.strokeStyle = rgba('#ffffff', 0.55); c.lineWidth = 3; c.stroke();
        if (L.goggles) {
          rr(c, hx - 4, hy - 20, 26, 9, 4); fillStroke(c, '#3a3a3a', 2);
          circle(c, hx + 3, hy - 15.5, 3.5); c.fillStyle = '#8ee8ff'; c.fill(); circle(c, hx + 14, hy - 15.5, 3.5); c.fill();
        } else {
          // lamp
          rr(c, hx + 14, hy - 22, 9, 11, 3); fillStroke(c, '#555', 2);
          circle(c, hx + 22, hy - 16.5, 4.2); c.fillStyle = '#fff6b0'; c.fill();
        }
      }
    }
    // front arm + tool
    if (m.tool === 'drill') {
      c.save(); c.translate(8 + Math.sin(t * 60) * 0.8, -36); drawDrill(c, t); c.restore();
      arm(c, -2, -46, 1.35, shirt, skin, 16);
      arm(c, 6, -46, 1.5, shade(shirt, 0.05), skin, 14);
    } else if (m.tool === 'laser') {
      c.save(); c.translate(10, -42); drawLaser(c, t); c.restore();
      arm(c, 2, -46, 1.45, shirt, skin, 14);
    } else if (m.tool === 'void') {
      arm(c, 4, -46, P.front, shirt, skin, 20);
      // orb between hands
      const ox = 26, oy = -58 + Math.sin(t * 2) * 3;
      c.save(); c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(ox, oy, 1, ox, oy, 18 + P.glow * 8);
      g.addColorStop(0, rgba('#ffffff', 0.9)); g.addColorStop(0.35, rgba('#ff4fd8', 0.6)); g.addColorStop(1, rgba('#7b2cff', 0));
      c.fillStyle = g; circle(c, ox, oy, 26); c.fill(); c.restore();
      circle(c, ox, oy, 6); c.fillStyle = '#1a0628'; c.fill();
    } else {
      arm(c, 3, -46, P.front, shirt, skin, 20, frontTool);
    }
    c.restore();
  }

  function star(c, x, y, r) {
    c.beginPath();
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr2 = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
    c.closePath(); c.fill();
  }

  // --------------------------------------------------------------- mole
  function drawMole(c, m, o, golden) {
    const t = o.t, p = o.phase;
    const fur = golden ? '#ffcf3f' : m.look.fur, nose = golden ? '#ff8fa3' : m.look.nose;
    const dig = Math.sin(p * TAU * 2);
    const walking = o.walk !== null && o.walk !== undefined;
    const bob = walking ? Math.abs(Math.sin(o.walk * TAU)) * -3 : Math.abs(dig) * -2;
    c.save(); c.translate(0, bob);
    // feet
    ellipse(c, -12, -3, 8, 4); fillStroke(c, '#f2a7b4', 2); ellipse(c, 8, -3, 8, 4); fillStroke(c, '#f2a7b4', 2);
    // back claw
    c.save(); c.translate(10, -22); c.rotate(-0.6 - dig * 0.7);
    ellipse(c, 12, 0, 11, 7); fillStroke(c, shade('#f2a7b4', -0.1), 2.2); c.restore();
    // body
    ellipse(c, -2, -24, 26, 22); fillStroke(c, fur, 2.6);
    ellipse(c, 6, -18, 14, 12); c.fillStyle = shade(fur, 0.18); c.fill();
    // head
    ellipse(c, 16, -34, 16, 14); fillStroke(c, fur, 2.6);
    ellipse(c, 33, -32, 7, 6); fillStroke(c, nose, 2.2);
    circle(c, 34, -34, 1.6); c.fillStyle = '#fff'; c.fill();
    // whiskers
    c.strokeStyle = OUT; c.lineWidth = 1.2;
    [[-4, 0], [0, 3], [4, 6]].forEach(([dy]) => { c.beginPath(); c.moveTo(28, -30 + dy / 2); c.lineTo(40, -27 + dy); c.stroke(); });
    // happy closed eyes
    c.lineWidth = 2; c.beginPath(); c.arc(18, -38, 3, Math.PI + 0.3, -0.3); c.stroke();
    c.beginPath(); c.arc(25, -38, 2.5, Math.PI + 0.3, -0.3); c.stroke();
    ellipse(c, 14, -31, 3, 2); c.fillStyle = rgba('#ff6b6b', 0.5); c.fill();
    // tiny helmet
    if (!golden) {
      c.beginPath(); c.arc(14, -44, 12, Math.PI, 0); c.closePath(); fillStroke(c, '#ffcc33', 2.2);
      rr(c, 0, -46, 28, 4, 2); fillStroke(c, '#e0a920', 1.8);
      circle(c, 22, -51, 3); c.fillStyle = '#fff6b0'; c.fill();
    } else {
      c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) { const a = t * 2 + i * 1.57; c.fillStyle = rgba('#fff3a0', 0.8); star(c, Math.cos(a) * 30, -28 + Math.sin(a) * 24, 3 + Math.sin(t * 6 + i)); }
      c.restore();
    }
    // front claw
    c.save(); c.translate(14, -18); c.rotate(-0.4 + dig * 0.8);
    ellipse(c, 12, 0, 12, 8); fillStroke(c, '#f2a7b4', 2.2);
    c.strokeStyle = OUT; c.lineWidth = 1.5;
    for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(20, i * 4); c.lineTo(26, i * 5); c.stroke(); }
    c.restore();
    c.restore();
  }

  // --------------------------------------------------------------- robot
  function drawRobot(c, m, o) {
    const t = o.t, p = o.phase, L = m.look;
    const walking = o.walk !== null && o.walk !== undefined;
    let ext = 0;
    if (p > 0.4 && p < 0.55) ext = ease.outCubic((p - 0.4) / 0.15);
    else if (p >= 0.55 && p < 0.8) ext = 1 - ease.inOutSine((p - 0.55) / 0.25);
    const bob = Math.sin(t * 6) * 0.8;
    // treads
    rr(c, -22, -16, 44, 16, 8); fillStroke(c, '#3b3f46', 2.4);
    const spin = (walking ? o.walk * 6 : t * 0.5);
    [-13, 0, 13].forEach(x => { circle(c, x, -8, 5); fillStroke(c, '#7d8590', 1.8); c.beginPath(); c.moveTo(x, -8); c.lineTo(x + Math.cos(spin * 3) * 4, -8 + Math.sin(spin * 3) * 4); c.stroke(); });
    c.save(); c.translate(0, bob);
    // body
    rr(c, -20, -58, 40, 42, 8); fillStroke(c, L.metal, 2.6);
    rr(c, -12, -48, 24, 16, 4); fillStroke(c, shade(L.metal, -0.3), 2);
    for (let i = 0; i < 3; i++) { rr(c, -9 + i * 7, -44, 5, 8, 1.5); c.fillStyle = (Math.floor(t * 4) + i) % 3 === 0 ? L.accent : '#25404f'; c.fill(); }
    [[-16, -54], [16, -54], [-16, -20], [16, -20]].forEach(([x, y]) => { circle(c, x, y, 1.8); c.fillStyle = shade(L.metal, -0.35); c.fill(); });
    // back arm
    rr(c, -26, -50, 8, 24, 4); fillStroke(c, shade(L.metal, -0.2), 2.2);
    // head
    c.save(); c.translate(2, -62); c.rotate(Math.sin(t * 1.3) * 0.05);
    c.beginPath(); c.moveTo(0, -16); c.lineTo(-4, -30); c.strokeStyle = OUT; c.lineWidth = 2.2; c.stroke();
    circle(c, -4, -32, 4); c.fillStyle = Math.sin(t * 6) > 0 ? '#ff5e5e' : '#6b2222'; c.fill(); c.lineWidth = 2; c.stroke();
    rr(c, -16, -18, 34, 22, 7); fillStroke(c, L.metal, 2.6);
    rr(c, -11, -14, 26, 13, 5); c.fillStyle = '#0f2633'; c.fill();
    const bl = o.blink ? 0.2 : 1;
    c.save(); c.globalCompositeOperation = 'lighter';
    [-4, 8].forEach(x => { rr(c, x - 3, -10 + (1 - bl) * 3, 6, 6 * bl, 2); c.fillStyle = L.accent; c.fill(); });
    c.restore();
    c.restore();
    // piston arm
    const len = 8 + ext * 34;
    c.save(); c.translate(14, -40);
    rr(c, 0, -6, 16, 12, 3); fillStroke(c, shade(L.metal, -0.15), 2.2);
    c.fillStyle = '#d6dde4'; c.fillRect(14, -3, len, 6); c.strokeStyle = OUT; c.lineWidth = 2; c.strokeRect(14, -3, len, 6);
    rr(c, 12 + len, -10, 14, 20, 4); fillStroke(c, L.accent, 2.4);
    c.restore();
    c.restore();
  }

  // --------------------------------------------------------------- golem
  function drawGolem(c, m, o) {
    const t = o.t, p = o.phase, L = m.look;
    let a; // arm forwardness
    if (p < 0.7) a = lerp(0.6, 3.1, ease.inOutSine(p / 0.7));
    else if (p < 0.8) a = lerp(3.1, 0.9, ease.inCubic((p - 0.7) / 0.1));
    else a = lerp(0.9, 0.6, (p - 0.8) / 0.2);
    const squash = p > 0.8 && p < 0.95 ? 0.08 * (1 - (p - 0.8) / 0.15) : 0;
    const walking = o.walk !== null && o.walk !== undefined;
    const legA = walking ? Math.sin(o.walk * TAU) * 0.35 : 0;
    c.save(); c.scale(1.25, 1.25);
    // legs
    [[-12, legA], [12, -legA]].forEach(([x, la]) => { c.save(); c.translate(x, -20); c.rotate(la); rr(c, -9, 0, 18, 20, 6); fillStroke(c, shade(L.stone, -0.15), 2.6); c.restore(); });
    c.save(); c.translate(0, -20); c.scale(1 + squash, 1 - squash); c.translate(0, 20);
    // back fist
    fistArm(c, -10, -60, a - 0.1, shade(L.stone, -0.2));
    // body
    c.beginPath();
    const pts = [[-30, -20], [-34, -52], [-20, -76], [8, -80], [30, -66], [34, -36], [26, -16]];
    c.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(q => c.lineTo(q[0], q[1])); c.closePath();
    fillStroke(c, L.stone, 2.8);
    c.fillStyle = shade(L.stone, 0.15); c.beginPath(); c.moveTo(-20, -72); c.lineTo(6, -76); c.lineTo(-6, -60); c.closePath(); c.fill();
    // moss
    c.fillStyle = '#5c9e4a'; ellipse(c, -10, -76, 14, 5, -0.15); c.fill(); ellipse(c, 12, -77, 9, 4, 0.2); c.fill();
    // glowing cracks
    c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = rgba(L.glow, 0.7 + 0.3 * Math.sin(t * 3)); c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(-14, -30); c.lineTo(-6, -42); c.lineTo(-10, -52); c.moveTo(14, -28); c.lineTo(8, -38); c.stroke();
    // eyes
    const bl = o.blink ? 0.2 : 1;
    [[6, -62], [20, -62]].forEach(([x, y]) => { ellipse(c, x, y, 4, 4 * bl); c.fillStyle = L.glow; c.fill(); ellipse(c, x, y, 8, 8 * bl); c.fillStyle = rgba(L.glow, 0.25); c.fill(); });
    c.restore();
    // front fist
    fistArm(c, 10, -58, a, L.stone);
    c.restore();
    c.restore();
  }
  function fistArm(c, sx, sy, a, col) {
    c.save(); c.translate(sx, sy); c.rotate(-a);
    rr(c, -8, -4, 16, 30, 7); fillStroke(c, col, 2.6);
    rr(c, -13, 22, 26, 22, 8); fillStroke(c, shade(col, 0.08), 2.6);
    c.restore();
  }

  // --------------------------------------------------------------- dragon
  function drawDragon(c, m, o) {
    const t = o.t, p = o.phase, L = m.look;
    const flap = Math.sin(t * 9);
    const breath = p > 0.5 && p < 0.85;
    c.save();
    // tail
    c.beginPath(); c.moveTo(-14, -30); c.quadraticCurveTo(-40, -20 + Math.sin(t * 3) * 6, -46, -40 + Math.sin(t * 3 + 1) * 6);
    c.quadraticCurveTo(-38, -26, -12, -20); c.closePath(); fillStroke(c, L.scale, 2.4);
    c.beginPath(); c.moveTo(-46, -40 + Math.sin(t * 3 + 1) * 6); c.lineTo(-54, -46 + Math.sin(t * 3 + 1) * 6); c.lineTo(-44, -34 + Math.sin(t * 3 + 1) * 6); c.closePath(); fillStroke(c, L.belly, 2);
    // back wing
    wing(c, -6, -48, flap, shade(L.scale, -0.25));
    // body
    ellipse(c, 0, -32, 20, 18); fillStroke(c, L.scale, 2.6);
    ellipse(c, 5, -28, 11, 12); c.fillStyle = L.belly; c.fill();
    c.strokeStyle = rgba(OUT, 0.35); c.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-3, -36 + i * 7); c.lineTo(13, -36 + i * 7); c.stroke(); }
    // legs dangling
    ellipse(c, -6, -14, 5, 6); fillStroke(c, L.scale, 2); ellipse(c, 8, -14, 5, 6); fillStroke(c, L.scale, 2);
    // head
    c.save(); c.translate(14, -54); c.rotate(breath ? 0.15 : Math.sin(t * 2) * 0.06);
    c.beginPath(); c.moveTo(-6, -14); c.lineTo(-10, -26); c.lineTo(0, -14); c.closePath(); fillStroke(c, L.belly, 2);
    c.beginPath(); c.moveTo(4, -15); c.lineTo(4, -27); c.lineTo(10, -13); c.closePath(); fillStroke(c, L.belly, 2);
    ellipse(c, 2, 0, 16, 14); fillStroke(c, L.scale, 2.6);
    // snout
    c.beginPath(); c.moveTo(8, -6); c.quadraticCurveTo(28, -6, 28, 2); c.quadraticCurveTo(26, breath ? 14 : 9, 8, 9); c.closePath(); fillStroke(c, L.scale, 2.4);
    if (breath) { c.beginPath(); c.moveTo(12, 6); c.quadraticCurveTo(22, 14, 27, 6); c.fillStyle = '#5a1f2a'; c.fill(); }
    circle(c, 22, -2, 1.4); c.fillStyle = OUT; c.fill();
    const bl = o.blink ? 0.15 : 1;
    ellipse(c, 4, -4, 5, 6 * bl); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = OUT; c.stroke();
    if (bl > 0.5) { ellipse(c, 6, -3, 2.2, 3.6); c.fillStyle = OUT; c.fill(); circle(c, 6.6, -4.6, 0.9); c.fillStyle = '#fff'; c.fill(); }
    c.restore();
    // front wing
    wing(c, 2, -44, flap, L.scale);
    c.restore();
  }
  function wing(c, x, y, flap, col) {
    c.save(); c.translate(x, y); c.rotate(-0.4 + flap * 0.55);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-14, -34, -34, -30); c.quadraticCurveTo(-26, -22, -30, -14); c.quadraticCurveTo(-20, -12, -22, -4); c.quadraticCurveTo(-10, -6, 0, 0); c.closePath();
    fillStroke(c, col, 2.4); c.restore();
  }

  // --------------------------------------------------------------- dispatcher
  function drawMiner(c, m, o) {
    if (m.kind === 'mole') drawMole(c, m, o, false);
    else if (m.kind === 'robot') drawRobot(c, m, o);
    else if (m.kind === 'golem') drawGolem(c, m, o);
    else if (m.kind === 'dragon') drawDragon(c, m, o);
    else drawHuman(c, m, o);
  }

  // Lamp light cone (additive) — drawn by scene in a light pass
  function lampPos(m) {
    if (m.kind === 'human' && (m.look.helmet || '').charAt(0) === '#') return { x: 25, y: -88 };
    if (m.kind === 'mole') return { x: 22, y: -51 };
    return null;
  }

  // --------------------------------------------------------------- rocks
  const rockCache = new Map();
  function rockShape(seed) {
    if (rockCache.has(seed)) return rockCache.get(seed);
    const r = G.rng(seed);
    const n = 11 + Math.floor(r() * 4);
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + (r() - 0.5) * 0.25;
      let rad = 0.84 + r() * 0.2;
      let y = Math.sin(a) * rad;
      if (y > 0.62) y = 0.62 + (y - 0.62) * 0.3; // flat-ish bottom
      pts.push([Math.cos(a) * rad, y]);
    }
    const ores = [];
    const no = 5 + Math.floor(r() * 5);
    for (let i = 0; i < no; i++) {
      const a = r() * TAU, d = Math.sqrt(r()) * 0.62;
      const sides = 4 + Math.floor(r() * 3), size = 0.07 + r() * 0.08;
      const poly = [];
      for (let k = 0; k < sides; k++) { const aa = k / sides * TAU + r() * 0.5; poly.push([Math.cos(aa) * size * (0.7 + r() * 0.5), Math.sin(aa) * size * (0.7 + r() * 0.5)]); }
      ores.push({ x: Math.cos(a) * d, y: Math.sin(a) * d * 0.8, poly, c: r() < 0.72 ? 0 : 1, ph: r() * TAU });
    }
    const cracks = [];
    for (let i = 0; i < 6; i++) {
      const a = r() * TAU; let x = Math.cos(a) * 0.15, y = Math.sin(a) * 0.15; const seg = [[x, y]];
      let dir = a;
      for (let k = 0; k < 5; k++) { dir += (r() - 0.5) * 0.9; const l = 0.1 + r() * 0.1; x += Math.cos(dir) * l; y += Math.sin(dir) * l; seg.push([x, y]); }
      cracks.push(seg);
    }
    const facets = [];
    for (let i = 0; i < 4; i++) { const k = Math.floor(r() * n); facets.push([pts[k], [(r() - 0.5) * 0.5, (r() - 0.5) * 0.4]]); }
    const shape = { pts, ores, cracks, facets };
    rockCache.set(seed, shape);
    if (rockCache.size > 60) rockCache.delete(rockCache.keys().next().value);
    return shape;
  }

  function pathPts(c, pts, R) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0] * R, p[1] * R) : c.moveTo(p[0] * R, p[1] * R))); c.closePath(); }

  // o: { R, t, flash, dmg (0..1), biome, type, look:{x,y} (cursor rel), hurt }
  function drawRock(c, rock, o) {
    const R = o.R, b = o.biome, sh = rockShape(rock.seed), t = o.t;
    const boss = rock.type === 'boss' || rock.type === 'bigboss';
    const treasure = rock.type === 'treasure';
    const base = treasure ? '#8a5a2b' : boss ? shade(b.rock, -0.1) : b.rock;
    // glow for treasure / boss
    if (treasure || boss) {
      c.save(); c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(0, 0, R * 0.5, 0, 0, R * 1.6);
      g.addColorStop(0, rgba(treasure ? '#ffd23f' : b.accent, 0.25 + 0.08 * Math.sin(t * 3))); g.addColorStop(1, rgba(b.accent, 0));
      c.fillStyle = g; circle(c, 0, 0, R * 1.6); c.fill(); c.restore();
    }
    // body
    pathPts(c, sh.pts, R);
    const grad = c.createLinearGradient(-R * 0.6, -R * 0.8, R * 0.6, R * 0.8);
    grad.addColorStop(0, shade(base, 0.28)); grad.addColorStop(0.55, base); grad.addColorStop(1, shade(base, -0.35));
    c.fillStyle = grad; c.fill();
    c.lineWidth = Math.max(2.5, R * 0.035); c.strokeStyle = OUT; c.stroke();
    c.save(); pathPts(c, sh.pts, R); c.clip();
    // facets
    c.strokeStyle = rgba('#000000', 0.18); c.lineWidth = Math.max(1.5, R * 0.02);
    sh.facets.forEach(f => { c.beginPath(); c.moveTo(f[0][0] * R, f[0][1] * R); c.lineTo(f[1][0] * R, f[1][1] * R); c.stroke(); });
    // rim light
    c.beginPath(); c.arc(-R * 0.1, -R * 0.05, R * 0.95, -2.7, -1.4); c.strokeStyle = rgba('#ffffff', 0.22); c.lineWidth = R * 0.07; c.stroke();
    if (treasure) {
      c.fillStyle = '#ffd23f'; c.strokeStyle = OUT; c.lineWidth = Math.max(2, R * 0.03);
      [-0.45, 0.25].forEach(y => { c.fillRect(-R, y * R, R * 2, R * 0.12); c.strokeRect(-R, y * R, R * 2, R * 0.12); });
      rr(c, -R * 0.11, -R * 0.2, R * 0.22, R * 0.3, R * 0.05); c.fillStyle = '#ffd23f'; c.fill(); c.stroke();
      circle(c, 0, -R * 0.09, R * 0.04); c.fillStyle = OUT; c.fill();
    }
    // ores
    sh.ores.forEach(ore => {
      const col = treasure ? (ore.c ? '#ff5e5e' : '#ffd23f') : b.ore[ore.c];
      c.save(); c.translate(ore.x * R, ore.y * R);
      c.beginPath(); ore.poly.forEach((p, i) => (i ? c.lineTo(p[0] * R, p[1] * R) : c.moveTo(p[0] * R, p[1] * R))); c.closePath();
      c.fillStyle = col; c.fill(); c.lineWidth = Math.max(1.5, R * 0.018); c.strokeStyle = shade(col, -0.55); c.stroke();
      c.beginPath(); c.moveTo(ore.poly[0][0] * R * 0.5, ore.poly[0][1] * R * 0.5); c.lineTo(0, 0); c.strokeStyle = rgba('#ffffff', 0.6); c.stroke();
      const tw = Math.sin(t * 2.2 + ore.ph);
      if (tw > 0.85) { c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba('#ffffff', (tw - 0.85) * 5); star(c, ore.poly[0][0] * R * 0.6, ore.poly[0][1] * R * 0.6, R * 0.06); }
      c.restore();
    });
    // cracks reveal with damage
    if (o.dmg > 0.02) {
      c.strokeStyle = rgba('#120a12', 0.85); c.lineWidth = Math.max(1.8, R * 0.025); c.lineCap = 'round';
      const total = o.dmg * sh.cracks.length * 5;
      sh.cracks.forEach((seg, i) => {
        const avail = total - i * 5 * 0.6;
        if (avail <= 0) return;
        c.beginPath(); c.moveTo(seg[0][0] * R, seg[0][1] * R);
        for (let k = 1; k < seg.length && k <= avail; k++) c.lineTo(seg[k][0] * R, seg[k][1] * R);
        c.stroke();
      });
      if (o.dmg > 0.6 && boss) {
        c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = rgba(b.accent, (o.dmg - 0.6) * 1.5); c.lineWidth = Math.max(1, R * 0.012);
        sh.cracks.forEach(seg => { c.beginPath(); seg.forEach((p, k) => (k ? c.lineTo(p[0] * R, p[1] * R) : c.moveTo(p[0] * R, p[1] * R))); c.stroke(); });
        c.restore();
      }
    }
    c.restore();
    if (boss) drawBossFace(c, R, o, rock.type === 'bigboss');
    // hit flash
    if (o.flash > 0) {
      c.save(); pathPts(c, sh.pts, R); c.globalCompositeOperation = 'lighter'; c.fillStyle = rgba('#ffffff', o.flash * 0.45); c.fill(); c.restore();
    }
  }

  function drawBossFace(c, R, o, big) {
    const t = o.t, b = o.biome;
    const lx = clamp(o.look.x / (R * 3), -1, 1), ly = clamp(o.look.y / (R * 3), -1, 1);
    const hurt = o.hurt > 0;
    // crown spikes for big boss
    if (big) {
      c.save();
      for (let i = -2; i <= 2; i++) {
        const x = i * R * 0.22, h = R * (0.38 + (i === 0 ? 0.18 : 0) - Math.abs(i) * 0.04);
        c.beginPath(); c.moveTo(x - R * 0.1, -R * 0.78); c.lineTo(x, -R * 0.78 - h); c.lineTo(x + R * 0.1, -R * 0.78); c.closePath();
        c.fillStyle = i % 2 ? b.ore[1] : b.ore[0]; c.fill(); c.lineWidth = Math.max(2, R * 0.025); c.strokeStyle = OUT; c.stroke();
      }
      c.restore();
    }
    const ey = -R * 0.12, ex = R * 0.27, er = R * 0.15;
    [-1, 1].forEach(s => {
      const x = s * ex + lx * R * 0.04;
      ellipse(c, x, ey, er, er * (hurt ? 0.4 : 1.05)); c.fillStyle = '#fff8e8'; c.fill(); c.lineWidth = Math.max(2, R * 0.03); c.strokeStyle = OUT; c.stroke();
      if (!hurt) { circle(c, x + lx * er * 0.45, ey + ly * er * 0.45, er * 0.5); c.fillStyle = big ? '#c0182a' : OUT; c.fill(); circle(c, x + lx * er * 0.45 - er * 0.15, ey + ly * er * 0.45 - er * 0.18, er * 0.15); c.fillStyle = '#fff'; c.fill(); }
      // brows
      c.beginPath(); c.moveTo(x - s * er * 1.2, ey - er * 1.5 - (hurt ? 0 : Math.sin(t * 4) * R * 0.01)); c.lineTo(x + s * er * 0.9, ey - er * 0.85);
      c.lineWidth = Math.max(4, R * 0.075); c.lineCap = 'round'; c.strokeStyle = OUT; c.stroke();
    });
    // mouth
    const my = R * 0.32, mw = R * 0.34;
    c.beginPath(); c.moveTo(-mw, my + R * 0.04); c.quadraticCurveTo(0, my - R * (hurt ? 0.2 : 0.1), mw, my + R * 0.04);
    c.quadraticCurveTo(0, my + R * (hurt ? 0.22 : 0.12), -mw, my + R * 0.04); c.closePath();
    c.fillStyle = '#3a0d14'; c.fill(); c.lineWidth = Math.max(2, R * 0.03); c.strokeStyle = OUT; c.stroke();
    c.fillStyle = '#fff8e8';
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * mw * 0.35 - R * 0.04, my - R * 0.03); c.lineTo(i * mw * 0.35, my + R * 0.04); c.lineTo(i * mw * 0.35 + R * 0.04, my - R * 0.03); c.fill(); }
  }

  // --------------------------------------------------------------- pickaxe icon (UI)
  function drawPickIcon(c, tier, size) {
    c.save(); c.translate(size / 2, size / 2); c.scale(size / 80, size / 80); c.rotate(-0.75); c.translate(0, -32);
    drawPickaxeTool(c, tier); c.restore();
  }

  // portrait: draws miner in a square canvas
  function drawPortrait(canvas, mi, opts) {
    const m = G.MINERS[mi];
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || 56, h = canvas.clientHeight || 56;
    if (canvas.width !== w * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    const s = w / 120 * (m.kind === 'golem' ? 0.85 : m.kind === 'mole' ? 1.25 : 1.05);
    c.save();
    const yOff = m.kind === 'mole' ? 0.9 : m.kind === 'dragon' ? 0.95 : m.kind === 'golem' ? 1.0 : 1.05;
    c.translate(w * (m.kind === 'dragon' ? 0.52 : 0.44), h * yOff);
    c.scale(s, s);
    if (m.kind === 'human' && m.look.helmet === 'hood') c.translate(0, 12);
    drawMiner(c, m, { t: opts && opts.t || 0.5, phase: 0.2, blink: false, walk: null, seed: mi, tier: opts && opts.tier || 0 });
    c.restore();
    if (opts && opts.locked) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(10,8,16,0.88)'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; }
  }

  G.art = { drawMiner, drawMole, drawRock, drawPickIcon, drawPortrait, drawDynamite, drawSpark, lampPos, rockShape, star, rr, OUT, drawPickaxeTool };
})(globalThis.G = globalThis.G || {});
