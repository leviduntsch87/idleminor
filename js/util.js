/* Deep Delve — utilities: formatting, math, RNG, event bus */
(function (G) {
  'use strict';

  const SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc',
    'UDc', 'DDc', 'TDc', 'QaDc', 'QiDc', 'SxDc', 'SpDc', 'OcDc', 'NoDc', 'Vg'];

  G.settingsNotation = 'short';

  function fmt(n, decimals) {
    if (n === undefined || n === null || isNaN(n)) return '0';
    if (!isFinite(n)) return '∞';
    const neg = n < 0;
    n = Math.abs(n);
    let out;
    if (n < 1000) {
      if (decimals === undefined) decimals = n < 10 && n % 1 !== 0 ? 1 : 0;
      out = n.toFixed(decimals);
      if (out.indexOf('.') >= 0) out = out.replace(/\.0+$/, '');
    } else if (G.settingsNotation === 'sci' || n >= 1e66) {
      const e = Math.floor(Math.log10(n));
      const m = n / Math.pow(10, e);
      out = m.toFixed(2) + 'e' + e;
    } else {
      let tier = Math.floor(Math.log10(n) / 3);
      let scaled = n / Math.pow(1000, tier);
      if (scaled >= 999.995) { tier++; scaled /= 1000; }
      const d = scaled < 10 ? 2 : scaled < 100 ? 1 : 0;
      out = scaled.toFixed(d) + SUFFIXES[tier];
    }
    return (neg ? '-' : '') + out;
  }

  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600),
      m = Math.floor((sec % 3600) / 60), s = sec % 60;
    if (d > 0) return d + 'd ' + h + 'h';
    if (h > 0) return h + 'h ' + m + 'm';
    if (m > 0) return m + 'm ' + (s < 10 ? '0' : '') + s + 's';
    return s + 's';
  }

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = {
    outCubic: t => 1 - Math.pow(1 - t, 3),
    inCubic: t => t * t * t,
    outBack: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    inOutSine: t => -(Math.cos(Math.PI * t) - 1) / 2,
    outElastic: t => t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI) / 3) + 1,
  };

  // Seeded PRNG (mulberry32)
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];

  // Colour helpers
  function hexToRgb(hex) {
    hex = hex.replace('#', '');
    if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
    const v = parseInt(hex, 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }
  function rgba(hex, a) { const c = hexToRgb(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function shade(hex, amt) { // amt -1..1
    const c = hexToRgb(hex).map(v => clamp(Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt), 0, 255));
    return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  }
  function mix(h1, h2, t) {
    const a = hexToRgb(h1), b = hexToRgb(h2);
    return '#' + a.map((v, i) => Math.round(lerp(v, b[i], t)).toString(16).padStart(2, '0')).join('');
  }

  // Event bus
  const listeners = {};
  function on(name, fn) { (listeners[name] = listeners[name] || []).push(fn); }
  function emit(name, data) { const l = listeners[name]; if (l) for (let i = 0; i < l.length; i++) l[i](data); }

  // Sum of geometric series cost: base*r^l + ... for n levels
  function geoSum(base, r, l, n) { return base * Math.pow(r, l) * (Math.pow(r, n) - 1) / (r - 1); }
  // max affordable levels
  function geoMax(base, r, l, money) {
    const first = base * Math.pow(r, l);
    if (money < first) return 0;
    return Math.floor(Math.log(money * (r - 1) / first + 1) / Math.log(r));
  }

  Object.assign(G, { fmt, fmtTime, clamp, lerp, ease, rng, rand, randInt, pick, hexToRgb, rgba, shade, mix, on, emit, geoSum, geoMax });
})(globalThis.G = globalThis.G || {});
