// Little particles: music notes, Zzz, hearts, stars, dust puffs.
// Buddy.fx.emit('heart', x, y, { vx, vy, life, size }) with screen coordinates.
(function (B) {
  const layer = () => document.getElementById('fx');
  const list = [];

  const TYPES = {
    note: { chars: ['♪', '♫', '♬'], color: '#2f8a4a', vy: -60, vx: [-25, 25], life: 1.8, size: 22, wobble: 1 },
    z: { chars: ['Z', 'z'], color: '#4a6fb5', vy: -35, vx: [10, 25], life: 2.4, size: 18, wobble: 0.6, grow: 1 },
    heart: { chars: ['❤'], color: '#e8435a', vy: -70, vx: [-30, 30], life: 1.4, size: 20, wobble: 1 },
    star: { chars: ['★', '✦'], color: '#f3c64b', vy: -120, vx: [-120, 120], life: 0.9, size: 16, grav: 300, spin: 1 },
    sparkle: { chars: ['✦', '✧'], color: '#ffe27a', vy: -30, vx: [-40, 40], life: 0.9, size: 14, spin: 1 },
    bang: { chars: ['!'], color: '#d62f3a', vy: -40, vx: [0, 0], life: 0.9, size: 30, bold: 1 },
    puff: { puff: true, vy: -20, vx: [-30, 30], life: 0.6, size: 10 },
    snow: { chars: ['❄'], color: '#cfe6ff', vy: -40, vx: [-60, 60], life: 1.2, size: 14, grav: 120, spin: 1 },
  };

  function emit(type, x, y, opts = {}) {
    const t = Object.assign({}, TYPES[type] || TYPES.sparkle, opts);
    const el = document.createElement('div');
    el.className = 'fx' + (t.puff ? ' puff' : '');
    const size = t.size * B.config.scale ** 0.5;
    if (t.puff) {
      el.style.width = el.style.height = size + 'px';
    } else {
      el.textContent = opts.text || B.pick(t.chars);
      el.style.color = t.color;
      el.style.fontSize = size + 'px';
      if (t.bold) el.style.fontWeight = '900';
    }
    layer().appendChild(el);
    const vx = Array.isArray(t.vx) ? B.rand(t.vx[0], t.vx[1]) : t.vx;
    list.push({ el, x, y, vx, vy: t.vy, life: t.life, age: 0, grav: t.grav || 0, wobble: t.wobble || 0,
      spin: t.spin ? B.rand(-360, 360) : 0, grow: t.grow, phase: Math.random() * 6, puff: t.puff });
    return el;
  }

  function update(dt) {
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.age += dt;
      if (p.age >= p.life) { p.el.remove(); list.splice(i, 1); continue; }
      p.vy += p.grav * dt;
      p.x += (p.vx + Math.sin(p.age * 6 + p.phase) * 30 * p.wobble) * dt;
      p.y += p.vy * dt;
      const k = p.age / p.life;
      const sc = p.puff ? 1 + k * 1.5 : p.grow ? 0.7 + k * 0.8 : 1;
      p.el.style.opacity = String(1 - k * k);
      p.el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%,-50%) scale(${sc}) rotate(${p.spin * p.age}deg)`;
    }
  }

  B.fx = { emit, update, TYPES };

  // ---------- Synthesized Web Audio SFX (zero external assets) ----------
  let audioCtx = null;
  function getCtx() {
    if (!B.config.soundEnabled || (B.config.soundVolume ?? 0.45) <= 0) return null;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try {
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    } catch {
      return null;
    }
  }
  const vol = () => B.clamp(Number(B.config.soundVolume ?? 0.45), 0, 1);

  function tone(ctx, freq, start, dur, { type = 'sine', gain = 0.2, freqEnd = null } = {}) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(gain * vol(), start + Math.min(0.015, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  function noise(ctx, start, dur, { filter = 'bandpass', freq = 1800, q = 1.2, gain = 0.18 } = {}) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = filter;
    f.frequency.setValueAtTime(freq, start);
    f.Q.setValueAtTime(q, start);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain * vol(), start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(f);
    f.connect(g);
    g.connect(ctx.destination);
    src.start(start);
    src.stop(start + dur + 0.02);
  }

  const sfx = {
    sleighBell() {
      const ctx = getCtx(); if (!ctx) return;
      const t = ctx.currentTime;
      [2637, 3136, 3520, 4186].forEach((hz, i) => tone(ctx, hz, t + i * 0.035, 0.24, { type: 'sine', gain: 0.09 }));
    },
    snowballSplat() {
      const ctx = getCtx(); if (!ctx) return;
      const t = ctx.currentTime;
      noise(ctx, t, 0.14, { filter: 'bandpass', freq: 1100, q: 0.9, gain: 0.24 });
      tone(ctx, 180, t, 0.11, { type: 'triangle', gain: 0.18, freqEnd: 55 });
    },
    hiccup() {
      const ctx = getCtx(); if (!ctx) return;
      const t = ctx.currentTime;
      tone(ctx, 360, t, 0.09, { type: 'sine', gain: 0.16, freqEnd: 780 });
    },
    stockingOpen() {
      const ctx = getCtx(); if (!ctx) return;
      const t = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((hz, i) => tone(ctx, hz, t + i * 0.075, 0.26, { type: 'triangle', gain: 0.14 }));
    },
    paperRustle() {
      const ctx = getCtx(); if (!ctx) return;
      const t = ctx.currentTime;
      noise(ctx, t, 0.08, { filter: 'highpass', freq: 2400, q: 0.8, gain: 0.16 });
      noise(ctx, t + 0.07, 0.1, { filter: 'bandpass', freq: 3200, q: 1.5, gain: 0.14 });
    },
    porridgeServe() {
      const ctx = getCtx(); if (!ctx) return;
      const t = ctx.currentTime;
      tone(ctx, 880, t, 0.12, { type: 'sine', gain: 0.12 });
      tone(ctx, 1174.66, t + 0.09, 0.22, { type: 'triangle', gain: 0.14 });
    },
    mischief() {
      const ctx = getCtx(); if (!ctx) return;
      const t = ctx.currentTime;
      tone(ctx, 540, t, 0.16, { type: 'triangle', gain: 0.14, freqEnd: 290 });
      tone(ctx, 720, t + 0.13, 0.09, { type: 'sine', gain: 0.11, freqEnd: 920 });
    },
    play(name) { if (typeof sfx[name] === 'function') sfx[name](); },
  };
  B.sfx = sfx;
})(window.Buddy);
