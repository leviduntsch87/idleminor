/* Idle Minor — synthesised sound effects and generative music (WebAudio, no files) */
(function (G) {
  'use strict';
  let ctx = null, master, sfxBus, musicBus, noiseBuf, delay, delayGain;
  const last = {};
  const A = { enabled: true, music: true, volume: 0.6 };

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = A.volume; master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = A.music ? 0.22 : 0; musicBus.connect(master);
    delay = ctx.createDelay(1.0); delay.delayTime.value = 0.375;
    delayGain = ctx.createGain(); delayGain.gain.value = 0.35;
    delay.connect(delayGain); delayGain.connect(delay); delayGain.connect(musicBus);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    startMusic();
  }

  function limit(name, ms) {
    const now = performance.now();
    if (last[name] && now - last[name] < ms) return false;
    last[name] = now; return true;
  }

  function env(g, t, a, peak, dcy) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dcy);
  }
  function tone(freq, type, dur, vol, opts) {
    if (!ctx || !A.enabled) return;
    opts = opts || {};
    const t = ctx.currentTime + (opts.when || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (opts.slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, opts.slide), t + dur);
    env(g, t, opts.attack || 0.005, vol, dur);
    o.connect(g); g.connect(opts.bus || sfxBus);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol, filterType, freq, opts) {
    if (!ctx || !A.enabled) return;
    opts = opts || {};
    const t = ctx.currentTime + (opts.when || 0);
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.setValueAtTime(freq, t);
    if (opts.sweep) f.frequency.exponentialRampToValueAtTime(opts.sweep, t + dur);
    f.Q.value = opts.q || 1;
    const g = ctx.createGain(); env(g, t, opts.attack || 0.003, vol, dur);
    s.connect(f); f.connect(g); g.connect(sfxBus);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }

  const sfx = {
    tap(crit) {
      if (!limit('tap', 30)) return;
      const p = G.rand(0.9, 1.15);
      noise(0.08, 0.35, 'bandpass', 2400 * p, { q: 2 });
      tone(880 * p, 'triangle', 0.09, 0.18, { slide: 620 * p });
      if (crit) { tone(1320, 'square', 0.12, 0.08, { slide: 1760 }); noise(0.15, 0.25, 'highpass', 4000); }
    },
    minerHit(kind) {
      if (!limit('miner', 70)) return;
      const p = G.rand(0.85, 1.2);
      if (kind === 'laser' || kind === 'void' || kind === 'staff') tone(520 * p, 'sine', 0.12, 0.05, { slide: 980 * p });
      else if (kind === 'fire') noise(0.18, 0.07, 'lowpass', 900);
      else { noise(0.05, 0.12, 'bandpass', 1800 * p, { q: 3 }); tone(660 * p, 'triangle', 0.05, 0.05, { slide: 500 }); }
    },
    drill() { if (!limit('drill', 160)) return; noise(0.16, 0.05, 'bandpass', 900, { q: 6, sweep: 1300 }); },
    explode(big) {
      if (!limit('boom', 80)) return;
      noise(big ? 0.9 : 0.5, big ? 0.7 : 0.45, 'lowpass', big ? 1200 : 1800, { sweep: 80 });
      tone(big ? 90 : 120, 'sine', big ? 0.6 : 0.35, 0.5, { slide: 35 });
    },
    break(type) {
      if (!limit('break', 60)) return;
      noise(0.35, 0.5, 'lowpass', 2600, { sweep: 300 });
      tone(160, 'triangle', 0.25, 0.3, { slide: 60 });
      if (type === 'treasure') [0, 0.07, 0.14, 0.21].forEach((w, i) => tone(1046 * Math.pow(1.26, i), 'triangle', 0.18, 0.12, { when: w }));
    },
    coin() {
      if (!limit('coin', 45)) return;
      const p = G.pick([1, 1.122, 1.26, 1.335]);
      tone(1318 * p, 'square', 0.06, 0.05); tone(1975 * p, 'square', 0.12, 0.05, { when: 0.055 });
    },
    gem() { [0, 0.06, 0.12].forEach((w, i) => tone(1568 * Math.pow(1.335, i), 'sine', 0.2, 0.12, { when: w })); },
    buy() { if (!limit('buy', 40)) return; tone(660, 'triangle', 0.08, 0.15); tone(990, 'triangle', 0.1, 0.12, { when: 0.05 }); },
    deny() { if (!limit('deny', 120)) return; tone(180, 'square', 0.12, 0.06, { slide: 140 }); },
    click() { if (!limit('click', 30)) return; tone(1200, 'sine', 0.03, 0.06); },
    milestone() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 'triangle', 0.22, 0.14, { when: i * 0.07 })); },
    levelDown() { tone(300, 'sawtooth', 0.4, 0.08, { slide: 120 }); },
    depth() { tone(392, 'triangle', 0.16, 0.12); tone(523, 'triangle', 0.22, 0.12, { when: 0.09 }); },
    biome() { [392, 494, 587, 784, 988].forEach((f, i) => tone(f, 'triangle', 0.35, 0.12, { when: i * 0.09 })); noise(1.2, 0.08, 'highpass', 6000, { attack: 0.3 }); },
    bossStart() { tone(110, 'sawtooth', 0.7, 0.18, { slide: 82 }); tone(116, 'sawtooth', 0.7, 0.14, { slide: 87 }); noise(0.6, 0.2, 'lowpass', 400); },
    bossWin() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 'square', 0.25, 0.08, { when: i * 0.08 })); this.explode(true); },
    bossFail() { [392, 330, 262, 196].forEach((f, i) => tone(f, 'triangle', 0.3, 0.14, { when: i * 0.14 })); },
    ability(id) {
      if (id === 'strike') { tone(220, 'sawtooth', 0.15, 0.2, { slide: 880 }); this.explode(true); }
      else if (id === 'rush') [784, 988, 1175, 1568].forEach((f, i) => tone(f, 'square', 0.15, 0.07, { when: i * 0.05 }));
      else if (id === 'overdrive') { tone(110, 'sawtooth', 0.6, 0.12, { slide: 440 }); noise(0.6, 0.1, 'bandpass', 600, { sweep: 3000, q: 4 }); }
      else if (id === 'lucky') [1046, 1318, 1568, 2093].forEach((f, i) => tone(f, 'sine', 0.3, 0.1, { when: i * 0.06 }));
      else if (id === 'quake') { noise(1.4, 0.4, 'lowpass', 200, { attack: 0.1 }); tone(55, 'sine', 1.4, 0.4); }
    },
    mole() { [880, 1175, 880, 1318].forEach((f, i) => tone(f, 'square', 0.07, 0.06, { when: i * 0.06 })); },
    moleCatch() { [659, 880, 1046, 1318, 1760].forEach((f, i) => tone(f, 'triangle', 0.15, 0.13, { when: i * 0.05 })); },
    achievement() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 'triangle', 0.3, 0.12, { when: i * 0.1 })); },
    prestige() { noise(2.2, 0.6, 'lowpass', 1500, { sweep: 60 }); tone(65, 'sine', 2, 0.5, { slide: 30 }); [262, 330, 392, 523, 659, 784].forEach((f, i) => tone(f, 'triangle', 0.6, 0.1, { when: 1.4 + i * 0.12 })); },
    walk() { if (!limit('walk', 180)) return; noise(0.04, 0.05, 'lowpass', 600); },
  };

  // ---------- generative music ----------
  const SCALES = [
    [0, 2, 4, 7, 9], [0, 3, 5, 7, 10], [0, 2, 4, 7, 11], [0, 3, 5, 6, 10], [0, 1, 5, 7, 8],
    [0, 2, 3, 7, 9], [0, 2, 5, 7, 9], [0, 4, 5, 7, 11], [0, 2, 4, 6, 9], [0, 1, 3, 6, 8],
  ];
  const ROOTS = [57, 55, 59, 54, 52, 56, 53, 58, 60, 50];
  let musicTimer = null, beat = 0;
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  function musicVoice(freq, t, dur, vol, type) {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = type; o.frequency.value = freq;
    f.type = 'lowpass'; f.frequency.value = 1400;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (type === 'sine' ? 0.6 : 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(musicBus); g.connect(delay);
    o.start(t); o.stop(t + dur + 0.1);
  }
  function startMusic() {
    if (musicTimer) return;
    musicTimer = setInterval(() => {
      if (!ctx || !A.music || ctx.state !== 'running') return;
      const bi = G.S ? G.core.biomeIndex(G.S.depth) % 10 : 0;
      const scale = SCALES[bi], root = ROOTS[bi];
      const t = ctx.currentTime + 0.05;
      const bar = Math.floor(beat / 8);
      if (beat % 16 === 0) { // pad chord
        const deg = [0, 3, 4, 2][bar / 2 % 4 | 0];
        [0, 2, 4].forEach(k => {
          const idx = deg + k;
          const n = root - 12 + scale[idx % 5] + 12 * Math.floor(idx / 5);
          musicVoice(midi(n), t, 7.5, 0.05, 'sine');
        });
      }
      if (Math.random() < (beat % 2 === 0 ? 0.55 : 0.25)) {
        const idx = G.randInt(0, 9);
        const n = root + 12 + scale[idx % 5] + 12 * Math.floor(idx / 5) - 12;
        musicVoice(midi(n), t, 0.9, 0.045, 'triangle');
      }
      if (beat % 8 === 0) musicVoice(midi(root - 24), t, 3.5, 0.06, 'sine');
      beat++;
    }, 250);
  }

  function setVolume(v) { A.volume = v; if (master) master.gain.value = v; }
  function setMusic(on) { A.music = on; if (musicBus) musicBus.gain.setTargetAtTime(on ? 0.22 : 0, ctx.currentTime, 0.3); }
  function setSfx(on) { A.enabled = on; }

  G.audio = { init, sfx, setVolume, setMusic, setSfx, A };
})(globalThis.G = globalThis.G || {});
