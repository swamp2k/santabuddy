// Small winter events he does on his own now and then: wrapping presents (it
// doesn't always go well), a reindeer visit (sometimes it bolts; now and then
// it's the one with the red nose), a snowball ambush, a cookie heist, chasing
// his hat in the wind, a snow angel and the hiccups.
// At most one of these every 75 seconds. Each is a "scene", so the candles, the
// December story and lines from pcwatch wait until it's over.
// Testing: Buddy.do('wrap', { ok: false }), Buddy.do('reindeer', { bolt: true, rudolph: true }),
//          Buddy.do('snowball', { miss: true }), 'cookie', 'hat-chase', 'snow-angel', 'hiccups'
(function (B) {
  const say = (text, ms) => B.ui.say(B.phrase(text), ms);
  const sc = () => B.config.scale;
  const k = () => B.rig.px();
  const { clamp, lerp, ease, rand, pick } = B;
  const INK = '#3a2418';

  // ---------- shared bits ----------
  const GAP = 75000;
  let lastAt = -GAP;
  const ready = () => performance.now() - lastAt > GAP;
  const mark = () => { lastAt = performance.now(); };

  let lastMouse = -1e9;
  window.addEventListener('mousemove', () => { lastMouse = performance.now(); });

  /** A picture on the screen. behind = behind him. */
  function prop(html, behind = false) {
    const el = document.createElement('div');
    el.className = 'mischief';
    el.innerHTML = html;
    if (behind) document.body.insertBefore(el, document.getElementById('stage'));
    else document.body.appendChild(el);
    return el;
  }
  /** Place a prop: (x, y) is its bottom middle. */
  function place(el, x, y, w, h, rot = 0, flip = false) {
    el.style.width = w + 'px';
    el.style.height = h + 'px';
    el.style.transform = `translate(${x - w / 2}px, ${y - h}px) rotate(${rot}deg)${flip ? ' scaleX(-1)' : ''}`;
  }
  const css = document.createElement('style');
  css.textContent = `
    .mischief { position: fixed; left: 0; top: 0; z-index: 1; pointer-events: none; transform-origin: 50% 100%; }
    .mischief svg, .mischief img { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
    .mischief.fade { transition: opacity 1.2s; opacity: 0; }
    #red-glow { position: fixed; left: 0; right: 0; bottom: 0; height: 26vh; pointer-events: none; z-index: 0;
      background: linear-gradient(to top, rgba(255, 40, 40, .28), rgba(255, 40, 40, 0)); opacity: 0; transition: opacity 1.5s; }
    #red-glow.on { opacity: 1; animation: red-pulse 1.8s ease-in-out infinite alternate; }
    @keyframes red-pulse { from { filter: brightness(.8) } to { filter: brightness(1.25) } }
  `;
  document.head.appendChild(css);

  /** Screen point of a spot on him (512 canvas coordinates). */
  function onHim(S, cx, cy) {
    const F = B.rig.FEET;
    return { x: S.x + (cx - F.x) * k() * S.facing, y: S.y - (F.y - cy) * k() - (S.lastBob || 0) * 2 * k() };
  }
  const hand = (S) => onHim(S, B.rig.J.handR[0], B.rig.J.handR[1]);
  const mouth = (S) => onHim(S, B.rig.J.mouth[0], B.rig.J.mouth[1]);

  function confetti(x, y, n = 24) {
    const C = ['#d62f3a', '#f3c64b', '#2e7d4a', '#4a6fb5', '#ffffff'];
    for (let i = 0; i < n; i++) B.fx.emit('star', x, y, { chars: ['■', '●', '▲', '★'], color: pick(C), vy: -rand(150, 400), vx: [-240, 240], life: 1.4, grav: 520 });
  }
  function snowBurst(x, y, n = 12) {
    for (let i = 0; i < n; i++) B.fx.emit('snow', x, y, { vy: -rand(60, 260), vx: [-200, 200], grav: 500, life: 1.1, size: rand(10, 18) });
  }
  const text = (x, y, t, color = '#d62f3a', size = 18) => B.fx.emit('bang', x, y, { text: t, color, size });

  /** A scene action: not interrupted by candles/story/pcwatch, and counted for the 75 s gap. */
  function event(name, weight, def) {
    B.registerAction(name, Object.assign({}, def, {
      scene: true,
      random: () => (ready() ? weight() * (B.config.chatty > 0 ? 1 : 0.5) * (B.hunger ? B.hunger.mischiefMultiplier : 1) : 0),
      start(a, S) { mark(); a.d.props = []; if (B.daily) B.daily.recordMischief(); if (def.start) def.start(a, S); },
      end(a, S) {
        a.d.props.forEach((p) => p.remove());
        S.noWalls = false;
        if (def.end) def.end(a, S);
      },
    }));
  }

  // ======================= wrapping a present =======================
  const BOX = `<svg viewBox="0 0 100 80"><path d="M4 76 L96 76 L100 52 L0 52 Z" fill="#c8102e" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="20" cy="64" r="3" fill="#fff"/><circle cx="48" cy="70" r="3" fill="#fff"/><circle cx="78" cy="62" r="3" fill="#fff"/>
    <rect x="22" y="22" width="56" height="42" rx="3" fill="#c98f52" stroke="${INK}" stroke-width="4"/>
    <path d="M22 22 L12 12 M78 22 L88 10" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M30 34 h40" stroke="${INK}" stroke-opacity=".3" stroke-width="3"/></svg>`;
  const PRESENT = `<svg viewBox="0 0 100 80"><rect x="18" y="26" width="64" height="50" rx="4" fill="#2e7d4a" stroke="${INK}" stroke-width="4"/>
    <rect x="44" y="26" width="12" height="50" fill="#f3c64b" stroke="${INK}" stroke-width="3"/><rect x="18" y="44" width="64" height="11" fill="#f3c64b" stroke="${INK}" stroke-width="3"/>
    <path d="M50 26 C34 4 22 16 34 24 C40 28 48 27 50 26 C52 27 60 28 66 24 C78 16 66 4 50 26 Z" fill="#f3c64b" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/></svg>`;
  // wrapping paper all round his body, ribbon and all; only his face sticks out
  const WRAPPED = `<path d="M128 292 Q150 270 190 284 Q230 262 262 284 Q300 264 330 284 Q372 270 388 296 L398 470 Q352 492 300 474 Q256 494 210 474 Q160 494 116 470 Z"
      fill="#c8102e" stroke="#3b1416" stroke-width="6" stroke-linejoin="round"/>
    <g fill="#fff"><circle cx="170" cy="330" r="7"/><circle cx="240" cy="360" r="7"/><circle cx="320" cy="330" r="7"/><circle cx="190" cy="420" r="7"/><circle cx="290" cy="410" r="7"/><circle cx="350" cy="440" r="7"/><circle cx="150" cy="450" r="7"/></g>
    <path d="M118 380 Q260 340 396 392 M124 440 Q260 404 398 448 M220 282 Q236 380 214 478 M300 280 Q282 380 306 476" fill="none" stroke="#3b1416" stroke-width="20" stroke-linecap="round"/>
    <path d="M118 380 Q260 340 396 392 M124 440 Q260 404 398 448 M220 282 Q236 380 214 478 M300 280 Q282 380 306 476" fill="none" stroke="#f3c64b" stroke-width="12" stroke-linecap="round"/>
    <path d="M150 286 C110 240 84 278 120 296 C134 302 146 292 150 286 C156 296 174 306 186 296 C214 272 180 240 150 286 Z" fill="#f3c64b" stroke="#3b1416" stroke-width="5" stroke-linejoin="round"/>
    <circle cx="150" cy="288" r="9" fill="#e1a72c" stroke="#3b1416" stroke-width="4"/>`;
  let wrappedSvg = null;
  function wrapHim(on) {
    if (wrappedSvg) { wrappedSvg.remove(); wrappedSvg = null; }
    if (!on) return;
    const box = document.createElement('div');
    box.innerHTML = `<svg class="layer" viewBox="0 0 512 512">${WRAPPED}</svg>`;
    wrappedSvg = box.firstChild;
    B.rig.parts.mounts.bodyFront.appendChild(wrappedSvg);
  }

  event('wrap', () => 1.3, {
    start(a, S) {
      a.d.box = prop(BOX);
      a.d.props.push(a.d.box);
      a.d.ok = a.opts.ok ?? Math.random() < 0.45;
      S.facing = S.x < B.width() / 2 ? 1 : -1;
      say(pick(['Time to wrap a present!', 'Paper, scissors, ribbon... GO!', 'I\'m very good at wrapping.']), 1800);
    },
    update(a, dt, S, pose) {
      const bx = S.x + S.facing * 150 * k(), w = 130 * k();
      if (a.t < 3.4) {
        place(a.d.box, bx, B.ground(), w, w * 0.8);
        pose.sit = clamp(a.t * 3, 0, 1) * 0.6;
        pose.tilt = Math.sin(a.t * 18) * 3 * S.facing;
        pose.head = 12;
        pose.expr = 'focused';
        a.d.snip = (a.d.snip || 0) - dt;
        if (a.t > 0.5 && a.d.snip < 0) {
          a.d.snip = 0.55;
          if (B.sfx) B.sfx.paperRustle();
          text(bx + rand(-30, 30) * k(), B.ground() - w * 0.9, pick(['snip', 'scrunch', 'rrrip', 'tape!']), '#4a6fb5', 15);
        }
        return false;
      }
      if (a.d.ok) {
        if (!a.d.done) {
          a.d.done = true;
          a.d.box.innerHTML = PRESENT;
          B.fx.emit('puff', bx, B.ground() - 20);
          for (let i = 0; i < 6; i++) B.fx.emit('sparkle', bx + rand(-40, 40) * k(), B.ground() - rand(20, 90) * k());
          say(pick(['PERFECT! Look at that bow!', 'Best present ever. I\'m a genius.', 'That one is for Christmas Eve! Shhh!']), 2600);
        }
        pose.expr = 'happy';
        pose.bob = a.t < 5.6 ? Math.abs(Math.sin(a.t * 8)) * 6 : 0;
        if (a.t > 5.6) {
          // off it goes, to be hidden until Christmas
          const p = clamp((a.t - 5.6) / 0.9, 0, 1);
          const tx = B.width() + 100;
          place(a.d.box, lerp(bx, tx, p), B.ground() - Math.sin(p * Math.PI) * 220 * k(), w, w * 0.8, p * 300);
        } else place(a.d.box, bx, B.ground(), w, w * 0.8);
        return a.t > 6.8;
      }
      // it went wrong: he's wrapped up himself
      if (!a.d.done) {
        a.d.done = true;
        a.d.box.style.display = 'none';
        wrapHim(true);
        if (B.daily) B.daily.setWrapped(true);
        if (B.sfx) B.sfx.mischief();
        confetti(S.x, S.y - 150 * k(), 10);
        say('Oh no. Oh no no no.', 1800);
      }
      if (a.t < 10 && !a.d.helped) {
        pose.legL = pose.legR = 0;
        pose.expr = a.t < 5 ? 'surprised' : 'sad';
        if (!S.airborne && a.t > 4 && a.t < 9.4 && (a.d.hop = (a.d.hop || 0) - dt) < 0) {
          a.d.hop = 0.75;
          B.launch(S.facing * 140 * sc(), -360 * Math.sqrt(sc()));
        }
        if (!a.d.said && a.t > 5) { a.d.said = true; say(pick(['Mmmf! This is fine.', 'Help, {kid}! Click me, I\'m a present!', 'Don\'t open me until Christmas!']), 2600); }
        pose.tilt = S.airborne ? 0 : Math.sin(a.t * 7) * 4;
        return false;
      }
      if (!a.d.free) {
        a.d.free = true;
        wrapHim(false);
        if (B.daily) B.daily.setWrapped(false);
        if (B.sfx) B.sfx.paperRustle();
        confetti(S.x, S.y - 160 * k(), 30);
        B.fx.emit('bang', S.x, S.y - 300 * k());
        say(a.d.helped ? pick(['Phew! Thanks for unwrapping me, {kid}!', 'You saved me from the ribbon!']) : pick(['I meant to do that.', 'Ta-daa! A nisse!', 'Wrapping is hard.']), 2200);
        a.d.freeAt = a.t;
      }
      pose.expr = 'laugh';
      pose.bob = Math.abs(Math.sin(a.t * 9)) * 6;
      return a.t - (a.d.freeAt || 10) > 1.6;
    },
    onClick(a) {
      if (a.d.done && !a.d.ok && !a.d.free) { a.d.helped = true; return true; }
      return false;
    },
    end() { wrapHim(false); if (B.daily) B.daily.setWrapped(false); },
  });

  // ======================= the reindeer =======================
  // drawn facing right, 220 x 200, standing on y = 196
  function deerSvg(red) {
    const leg = (cls, x) => `<g class="${cls}" style="transform-origin:${x}px 118px"><rect x="${x - 6}" y="116" width="12" height="70" rx="5" fill="#9b6838" stroke="${INK}" stroke-width="4"/>
      <rect x="${x - 8}" y="182" width="16" height="12" rx="3" fill="#3a2418"/></g>`;
    return `<svg viewBox="0 0 220 200">
      <defs><radialGradient id="rn-glow"><stop offset="0" stop-color="#ff4040" stop-opacity=".9"/><stop offset="1" stop-color="#ff4040" stop-opacity="0"/></radialGradient></defs>
      ${leg('lb2', 70)}${leg('lf2', 152)}
      <ellipse cx="46" cy="94" rx="10" ry="8" fill="#fff7ea" stroke="${INK}" stroke-width="3.5"/>
      <ellipse cx="108" cy="108" rx="64" ry="34" fill="#b07a45" stroke="${INK}" stroke-width="4"/>
      <ellipse cx="110" cy="124" rx="40" ry="13" fill="#e8c9a0"/>
      ${leg('lb1', 60)}${leg('lf1', 140)}
      <path d="M140 96 Q150 60 168 44 L186 58 Q170 80 164 108 Z" fill="#b07a45" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M150 88 Q166 92 176 70" fill="none" stroke="#c8102e" stroke-width="9" stroke-linecap="round"/>
      <circle cx="164" cy="90" r="6" fill="#f3c64b" stroke="${INK}" stroke-width="2.5"/>
      <path d="M174 30 C170 16 164 8 156 2 M168 16 L158 16 M184 28 C188 12 194 6 202 0 M190 14 L200 16" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
      <path d="M174 30 C170 16 164 8 156 2 M168 16 L158 16 M184 28 C188 12 194 6 202 0 M190 14 L200 16" fill="none" stroke="#8a5a2e" stroke-width="4.5" stroke-linecap="round"/>
      <ellipse cx="164" cy="40" rx="11" ry="6" transform="rotate(-30 164 40)" fill="#b07a45" stroke="${INK}" stroke-width="3.5"/>
      <ellipse cx="184" cy="48" rx="23" ry="19" fill="#b07a45" stroke="${INK}" stroke-width="4"/>
      <ellipse cx="202" cy="58" rx="14" ry="11" fill="#e8c9a0" stroke="${INK}" stroke-width="4"/>
      ${red ? '<circle cx="214" cy="54" r="22" fill="url(#rn-glow)"/>' : ''}
      <circle cx="213" cy="54" r="${red ? 8 : 6}" fill="${red ? '#ff2b2b' : '#3a2418'}" stroke="${INK}" stroke-width="2.5"/>
      ${red ? '<circle cx="210" cy="51" r="2.5" fill="#fff" opacity=".85"/>' : ''}
      <path d="M200 66 q5 4 10 0" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="186" cy="44" r="6.5" fill="#2a1a12"/><circle cx="188.5" cy="41.5" r="2.2" fill="#fff"/>
      <ellipse cx="192" cy="57" rx="4" ry="2.5" fill="#f08a8a" opacity=".7"/>
    </svg>`;
  }
  const U = () => 1.75 * k(); // screen px per reindeer unit
  let deer = null;
  let glow = null;

  function makeDeer(red, x, dir) {
    if (deer) deer.el.remove(); // one reindeer at a time
    const el = prop(deerSvg(red), true);
    const legs = ['lf1', 'lf2', 'lb1', 'lb2'].map((c) => el.querySelector('.' + c));
    deer = { el, legs, x, dir, speed: 0, phase: 0, red, leaving: false, nod: 0 };
    return deer;
  }
  const deerPoint = (ux, uy) => ({ x: deer.x + (ux - 110) * U() * deer.dir, y: B.ground() - (196 - uy) * U() });
  function leaveDeer() {
    if (!deer || deer.leaving) return;
    deer.leaving = true;
    if (deer.speed === 0) { deer.dir = deer.x < B.width() / 2 ? -1 : 1; deer.speed = 240 * sc(); }
    if (glow) glow.classList.remove('on');
  }
  B.on('frame', (dt) => {
    if (!deer) return;
    deer.x += deer.dir * deer.speed * dt;
    deer.phase += dt * Math.max(6, deer.speed / 22);
    const amp = deer.speed > 400 ? 34 : deer.speed > 0 ? 16 : 0;
    deer.legs.forEach((l, i) => { l.style.transform = `rotate(${Math.sin(deer.phase + (i % 2 ? Math.PI : 0) + (i > 1 ? 0.8 : 0)) * amp}deg)`; });
    const bounce = deer.speed > 400 ? Math.abs(Math.sin(deer.phase)) * 14 * U() : 0;
    place(deer.el, deer.x, B.ground() - bounce, 220 * U(), 200 * U(), deer.nod, deer.dir < 0);
    if (deer.leaving && (deer.x < -300 * U() || deer.x > B.width() + 300 * U())) { deer.el.remove(); deer = null; }
  });

  const NAMES = ['Blitzen', 'Dancer', 'Comet', 'Cupid', 'Prancer'];
  event('reindeer', () => (deer ? 0 : 0.9), {
    start(a, S) {
      leaveDeer();
      a.d.red = a.opts.rudolph ?? Math.random() < 0.15;
      a.d.bolt = a.opts.bolt ?? Math.random() < 0.35;
      a.d.name = a.d.red ? 'Rudolph' : pick(NAMES);
      const fromLeft = S.x > B.width() / 2; // he walks in from the side with more room
      const dir = fromLeft ? 1 : -1;
      makeDeer(a.d.red, fromLeft ? -260 * U() : B.width() + 260 * U(), dir);
      deer.speed = 230 * sc();
      a.d.stopX = S.x - dir * 230 * U();
      a.d.phase = 'arrive';
      a.d.rope = prop('<div style="position:absolute;inset:0;border-radius:3px;background:#d9b37a;border:2px solid #3a2418"></div>');
      a.d.props.push(a.d.rope);
      a.d.rope.style.display = 'none';
      a.d.rope.style.transformOrigin = '0 50%';
      S.facing = -dir;
    },
    update(a, dt, S, pose) {
      if (!deer) return true;
      const dir = deer.dir;
      const P = a.d.phase;
      const t = (a.d.pt = (a.d.pt || 0) + dt);
      const go = (p) => { a.d.phase = p; a.d.pt = 0; };
      const rope = (on) => {
        a.d.rope.style.display = on ? 'block' : 'none';
        if (!on) return;
        const h = hand(S), c = deerPoint(160, 88);
        const len = Math.hypot(c.x - h.x, c.y - h.y);
        a.d.rope.style.width = len + 'px';
        a.d.rope.style.height = 5 * Math.sqrt(sc()) + 'px';
        a.d.rope.style.transform = `translate(${h.x}px, ${h.y}px) rotate(${Math.atan2(c.y - h.y, c.x - h.x)}rad)`;
      };
      deer.nod = 0;

      if (P === 'arrive') {
        S.facing = -dir;
        pose.expr = 'happy';
        if ((dir > 0 && deer.x >= a.d.stopX) || (dir < 0 && deer.x <= a.d.stopX)) {
          deer.x = a.d.stopX; deer.speed = 0;
          if (B.sfx) B.sfx.sleighBell();
          if (a.d.red) { glow = glow || document.body.insertBefore(Object.assign(document.createElement('div'), { id: 'red-glow' }), document.body.firstChild); glow.classList.add('on'); }
          say(a.d.red ? pick(['RUDOLPH?! Look at that nose!', 'Rudolph! Your nose is glowing, {kid}, look!']) : pick([`Hello, ${a.d.name}! Who's a good reindeer?`, `${a.d.name}! You came to visit!`]), 2600);
          go('brush');
        }
        return false;
      }
      if (P === 'brush') {
        S.facing = -dir;
        pose.tilt = -S.facing * (4 + Math.sin(t * 10) * 4);
        pose.head = 6;
        pose.expr = 'happy';
        a.d.sp = (a.d.sp || 0) - dt;
        if (a.d.sp < 0) { a.d.sp = 0.25; const b = deerPoint(rand(70, 140), rand(74, 86)); B.fx.emit('sparkle', b.x, b.y); }
        if (t > 3) { go('carrot'); a.d.carrot = prop('<svg viewBox="0 0 60 20"><path d="M2 10 L50 3 Q58 10 50 17 Z" fill="#f08a24" stroke="#3a2418" stroke-width="3" stroke-linejoin="round"/><path d="M50 6 l8 -5 M52 10 l9 0 M50 14 l8 5" stroke="#2e7d4a" stroke-width="3.5" stroke-linecap="round"/></svg>'); a.d.props.push(a.d.carrot); }
        return false;
      }
      if (P === 'carrot') {
        S.facing = -dir;
        const h = hand(S);
        const bite = t < 1.6 ? 1 : 0;
        a.d.carrot.style.display = bite ? 'block' : 'none';
        place(a.d.carrot, h.x - S.facing * 20 * k(), h.y + 20 * k(), 90 * k(), 30 * k(), 0, S.facing > 0 ? false : true);
        deer.nod = Math.sin(t * 9) * 3 * dir;
        if (!a.d.crunch && t > 0.8) { a.d.crunch = true; const m = deerPoint(204, 50); text(m.x, m.y - 30 * U(), 'CRUNCH', '#f08a24', 16); B.fx.emit('heart', m.x, m.y - 10); }
        if (!a.d.lick && t > 1.8) {
          a.d.lick = true;
          if (Math.random() < 0.5) { say(pick(['Eww! Reindeer slobber!', 'Hahaha, that tickles!']), 2000); const h2 = B.headPos(); B.fx.emit('heart', h2.x, h2.y - 40 * k()); }
        }
        pose.expr = t > 1.8 ? 'laugh' : 'happy';
        if (t > 3.2) go(a.d.bolt ? 'spook' : 'bye');
        return false;
      }
      if (P === 'spook') {
        const hd = deerPoint(186, 30);
        if (!a.d.spooked) { a.d.spooked = true; B.fx.emit('bang', hd.x, hd.y - 30); say('Uh oh. What did it see?', 1500); }
        deer.nod = -Math.sin(t * 30) * 3 * dir;
        pose.expr = 'surprised';
        rope(true);
        if (t > 1.2) { deer.speed = 950 * sc(); S.noWalls = true; go('drag'); say(pick(['WHOAAAA!', 'Stop! STOP! Whoa!']), 2200); }
        return false;
      }
      if (P === 'drag' || P === 'back') {
        // he hangs on to the rope and gets dragged along
        S.facing = dir;
        S.x = deer.x - dir * 270 * U();
        pose.tilt = dir * 32;
        pose.legL = Math.sin(t * 28) * 30;
        pose.legR = -pose.legL;
        pose.bob = Math.abs(Math.sin(t * 14)) * 10;
        pose.expr = 'laugh';
        a.d.dust = (a.d.dust || 0) - dt;
        if (a.d.dust < 0) { a.d.dust = 0.08; B.fx.emit('puff', S.x, B.ground() - 5, { vx: [-dir * 120, -dir * 40] }); }
        rope(true);
        const off = B.width() + 330 * U();
        if (P === 'drag' && (deer.x > off || deer.x < -330 * U())) {
          deer.x = dir > 0 ? -330 * U() : off; // round the world and back in from the other side
          go('back');
        }
        if (P === 'back' && t > 0.3 && (dir > 0 ? S.x > B.width() * 0.45 : S.x < B.width() * 0.55)) {
          rope(false);
          leaveDeer();
          S.noWalls = false;
          B.launch(dir * 800 * sc(), -700 * Math.sqrt(sc()));
          B.do('tumble');
          setTimeout(() => say(a.d.red ? 'Even with a nose like that... he doesn\'t look where he\'s going!' : 'I\'m fine! Totally fine!', 2600), 1600);
        }
        return false;
      }
      // the calm ending: off it trots
      if (!a.d.left) { a.d.left = true; deer.dir = -dir; deer.speed = 200 * sc(); deer.leaving = true; if (glow) glow.classList.remove('on'); say(`Bye bye, ${a.d.name}!`, 1800); }
      pose.head = Math.sin(t * 8) * 6;
      pose.bob = t < 1 ? Math.abs(Math.sin(t * 9)) * 5 : 0;
      pose.expr = 'happy';
      return t > 2;
    },
    end() { leaveDeer(); },
  });

  // ======================= snowball ambush =======================
  event('snowball', () => (performance.now() - lastMouse < 20000 ? 1.2 : 0), {
    start(a, S) {
      a.d.miss = a.opts.miss ?? Math.random() < 0.3;
      a.d.ball = prop('<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="#f4f9ff" stroke="#9db7d6" stroke-width="2.5"/><circle cx="7" cy="7" r="2" fill="#fff"/></svg>');
      a.d.props.push(a.d.ball);
      a.d.ball.style.display = 'none';
      a.d.ball.style.zIndex = 2;
    },
    update(a, dt, S, pose) {
      const M = B.state.mouse;
      const target = M.x > -1000 ? { x: M.x, y: M.y } : { x: B.width() / 2, y: B.ground() / 2 };
      const size = 30 * Math.sqrt(sc());
      if (a.t < 1.8) { // packs a snowball
        S.facing = Math.sign(target.x - S.x) || S.facing;
        pose.sit = 0.55; pose.head = 14; pose.tilt = Math.sin(a.t * 20) * 3; pose.expr = 'happy';
        if (Math.random() < dt * 8) B.fx.emit('snow', S.x + S.facing * 60 * k(), B.ground() - 10, { vy: -60, size: 10, life: 0.6 });
        if (!a.d.hehe && a.t > 0.6) { a.d.hehe = true; say('Hehehe...', 1200); }
        return false;
      }
      if (a.t < 2.4) { // winds up
        const h = hand(S);
        a.d.ball.style.display = 'block';
        place(a.d.ball, h.x - S.facing * 40 * k(), h.y - 70 * k(), size, size);
        pose.tilt = -S.facing * 10; pose.expr = 'focused';
        a.d.from = { x: h.x - S.facing * 40 * k(), y: h.y - 70 * k() };
        a.d.to = a.d.miss ? { x: S.x + S.facing * 60 * k(), y: 30 } : target;
        a.d.flight = clamp(Math.hypot(a.d.to.x - a.d.from.x, a.d.to.y - a.d.from.y) / 1300, 0.35, 0.9);
        return false;
      }
      const ft = a.t - 2.4;
      if (!a.d.landed) {
        pose.tilt = S.facing * 8; pose.expr = 'laugh';
        const p = Math.min(1, ft / a.d.flight);
        const x = lerp(a.d.from.x, a.d.to.x, p), y = lerp(a.d.from.y, a.d.to.y, p) - Math.sin(p * Math.PI) * (a.d.miss ? 40 : 140) * k();
        place(a.d.ball, x, y + size / 2, size, size, p * 500);
        if (p >= 1) {
          if (!a.d.miss) {
            a.d.landed = true; a.d.ball.style.display = 'none';
            if (B.sfx) B.sfx.snowballSplat();
            snowBurst(a.d.to.x, a.d.to.y); text(a.d.to.x, a.d.to.y - 20, 'SPLAT!', '#4a6fb5', 20);
            say(pick(['GOTCHA!', 'Bullseye!', 'Snowball fight! Hahaha!']), 1800);
          } else if (!a.d.falling) {
            a.d.falling = a.t; say('Oops...', 1200);
          }
        }
        if (a.d.falling) { // what goes up...
          const fp = Math.min(1, (a.t - a.d.falling - 0.4) / 0.5);
          const h = B.topPos();
          if (fp > 0) place(a.d.ball, h.x, lerp(30, h.y + 30 * k(), ease(fp)), size, size);
          pose.head = -14; pose.expr = 'surprised';
          if (fp >= 1) {
            a.d.landed = true; a.d.ball.style.display = 'none';
            if (B.sfx) B.sfx.snowballSplat();
            snowBurst(h.x, h.y + 30 * k(), 16); text(h.x, h.y - 10, 'BONK', '#4a6fb5', 18);
            S.squash = 0.8;
            say(pick(['...I meant to do that.', 'Snow in my hat. Great.']), 2200);
          }
        }
        return false;
      }
      pose.expr = a.d.miss ? 'dizzy' : 'laugh';
      pose.bob = a.d.miss ? 0 : Math.abs(Math.sin(a.t * 9)) * 6;
      return ft > (a.d.miss ? 4.5 : 3.5);
    },
  });

  // ======================= the cookie heist =======================
  const COOKIE = `<svg viewBox="0 0 100 92"><path d="M50 88 C10 60 -4 34 14 14 C28 0 44 6 50 20 C56 6 72 0 86 14 C104 34 90 60 50 88 Z" fill="#b8733a" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M18 28 l6 -6 l6 6 l6 -6 l6 6 M58 28 l6 -6 l6 6 l6 -6 l6 6 M30 56 l6 6 l6 -6 l6 6 l6 -6 l6 6 l6 -6" fill="none" stroke="#fff7ea" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="50" cy="42" r="6" fill="#d62f3a" stroke="${INK}" stroke-width="2"/><circle cx="34" cy="40" r="4" fill="#2e7d4a"/><circle cx="66" cy="40" r="4" fill="#2e7d4a"/></svg>`;
  event('cookie', () => 1, {
    start(a, S) {
      a.d.cookie = prop(COOKIE);
      a.d.props.push(a.d.cookie);
      a.d.size = 1;
      const room = S.x < B.width() / 2 ? 1 : -1;
      S.facing = room;
      a.d.tx = clamp(S.x + room * B.width() * rand(0.25, 0.4), B.margin() + 20, B.width() - B.margin() - 20);
      say(pick(['Shhh... nobody saw anything.', '*tiptoe tiptoe*']), 1600);
    },
    update(a, dt, S, pose) {
      const h = hand(S);
      const cw = 190 * k() * a.d.size;
      if (a.d.caught) { // the kid clicked him: whole cookie in at once
        const t = a.t - a.d.caught;
        pose.expr = t < 0.7 ? 'surprised' : 'happy';
        if (t < 0.7) { place(a.d.cookie, h.x, h.y + 40 * k(), cw, cw * 0.92); return false; }
        const m = mouth(S), p = clamp((t - 0.7) / 0.35, 0, 1);
        if (p < 1) place(a.d.cookie, lerp(h.x, m.x, p), lerp(h.y + 40 * k(), m.y + 30 * k(), p), cw * (1 - p), cw * 0.92 * (1 - p));
        else a.d.cookie.style.display = 'none';
        if (p >= 1) {
          pose.sx = 1.08; pose.head = Math.sin(t * 14) * 4;
          if (Math.random() < dt * 10) B.fx.emit('star', m.x, m.y, { chars: ['•', '·'], color: '#8a5a2e', vy: -40, vx: [-90, 90], grav: 400, life: 0.8, size: 14 });
          if (!a.d.mmf) { a.d.mmf = true; say(pick(['Mmmf! Wfat cookie?', 'Mmf mmf! (I have no cookie.)']), 2400); }
        }
        return t > 4;
      }
      if (Math.abs(a.d.tx - S.x) > 2) { // tiptoeing with a cookie bigger than his head
        S.x += Math.sign(a.d.tx - S.x) * Math.min(Math.abs(a.d.tx - S.x), 70 * sc() * dt);
        pose.legL = Math.sin(a.t * 12) * 14; pose.legR = -pose.legL;
        pose.bob = Math.abs(Math.sin(a.t * 12)) * 3;
        pose.sit = 0.22; pose.head = Math.sin(a.t * 2.5) * 10; pose.expr = 'happy';
        place(a.d.cookie, h.x, h.y + 40 * k(), cw, cw * 0.92);
        a.d.arrived = a.t;
        return false;
      }
      // got away with it: eats it in three bites
      const t = a.t - a.d.arrived;
      const bites = Math.min(3, Math.floor(t / 0.8));
      if (bites !== a.d.bites) { a.d.bites = bites; if (bites) { const m = mouth(S); text(m.x, m.y - 30 * k(), 'nom', '#8a5a2e', 15); } }
      a.d.size = 1 - bites * 0.3;
      pose.head = 8 + Math.sin(t * 12) * 3; pose.expr = 'happy';
      if (bites < 3) place(a.d.cookie, h.x, h.y + 40 * k(), cw, cw * 0.92);
      else a.d.cookie.style.display = 'none';
      if (bites === 3 && !a.d.burp) { a.d.burp = true; say(pick(['Nobody saw that.', 'What cookie?']), 2000); }
      return t > 4.2;
    },
    onClick(a) { if (!a.d.caught && a.d.cookie.style.display !== 'none') a.d.caught = a.t; return true; },
  });

  // ======================= chasing his hat =======================
  event('hat-chase', () => (B.outfit.hat && B.outfit.hat !== 'none' ? 0.8 : 0), {
    start(a, S) {
      const item = B.items.hat[B.outfit.hat];
      a.d.hats = [...B.rig.el.querySelectorAll('[data-slot="hat"]')];
      a.d.hats.forEach((h) => (h.style.visibility = 'hidden'));
      a.d.hat = prop(`<img src="${item.layer}" alt="" draggable="false">`);
      a.d.props.push(a.d.hat);
      a.d.hat.style.zIndex = 2;
      // a click on the hat gives it back
      a.d.btn = prop('');
      a.d.props.push(a.d.btn);
      a.d.btn.className = 'mischief ui';
      a.d.btn.style.cssText += ';pointer-events:auto;cursor:pointer;border-radius:50%;z-index:3';
      a.d.btn.addEventListener('mousedown', (e) => e.stopPropagation());
      a.d.btn.addEventListener('click', () => { B.interacted(); if (!a.d.back) { a.d.back = { t: a.t, from: Object.assign({}, a.d.pos) }; say('Thank you, {kid}!', 1800); B.fx.emit('heart', a.d.pos.x, a.d.pos.y); } });
      const J = B.rig.J;
      a.d.pos = onHim(S, J.headTop[0], J.headTop[1]);
      a.d.rot = 0; a.d.tries = 0;
      a.d.dir = S.x < B.width() / 2 ? 1 : -1;
      a.d.flyFrom = null;
      a.d.wait = 0.6;
      say('Whoa! The WIND!', 1600);
      for (let i = 0; i < 18; i++) setTimeout(() => B.fx.emit('snow', a.d.dir > 0 ? 0 : B.width(), rand(B.ground() * 0.5, B.ground()), { vx: [a.d.dir * 500, a.d.dir * 900], vy: rand(-30, 30), grav: 0, life: 2.5, size: rand(10, 16) }), i * 60);
    },
    update(a, dt, S, pose) {
      const J = B.rig.J;
      const hatAt = (x, y, rot) => {
        a.d.pos = { x, y }; a.d.rot = rot;
        const s = 512 * k();
        a.d.hat.style.width = a.d.hat.style.height = s + 'px';
        a.d.hat.style.transformOrigin = `${J.headTop[0] * k()}px ${J.headTop[1] * k()}px`;
        a.d.hat.style.transform = `translate(${x - J.headTop[0] * k()}px, ${y - J.headTop[1] * k()}px) rotate(${rot}deg)${S.facing < 0 ? ' scaleX(-1)' : ''}`;
        const r = 75 * k();
        a.d.btn.style.width = a.d.btn.style.height = 2 * r + 'px';
        a.d.btn.style.transform = `translate(${x - r}px, ${y - r + 30 * k()}px)`;
      };
      const rest = B.ground() - 90 * k();
      // back on his head (caught or handed back)
      if (a.d.back) {
        const p = clamp((a.t - a.d.back.t) / 0.6, 0, 1), head = onHim(S, J.headTop[0], J.headTop[1]);
        hatAt(lerp(a.d.back.from.x, head.x, p), lerp(a.d.back.from.y, head.y, p) - Math.sin(p * Math.PI) * 120 * k(), a.d.rot * (1 - p));
        pose.expr = 'happy';
        if (p >= 1) { a.d.hats.forEach((h) => (h.style.visibility = '')); a.d.hat.style.display = a.d.btn.style.display = 'none'; pose.bob = Math.abs(Math.sin(a.t * 9)) * 5; }
        return a.t - a.d.back.t > 2.2;
      }
      // the wind takes it to the next spot
      if (a.d.wait > 0) {
        a.d.wait -= dt;
        if (a.d.wait <= 0) {
          const from = a.d.pos;
          let tx = from.x + a.d.dir * B.width() * rand(0.18, 0.26);
          if (tx > B.width() - B.margin() || tx < B.margin()) { a.d.dir *= -1; tx = from.x + a.d.dir * B.width() * 0.22; }
          a.d.flyFrom = { x: from.x, y: from.y, t: a.t, tx: clamp(tx, B.margin(), B.width() - B.margin()) };
        }
      }
      if (a.d.flyFrom) {
        const f = a.d.flyFrom, p = clamp((a.t - f.t) / 1, 0, 1);
        hatAt(lerp(f.x, f.tx, p), lerp(f.y, rest, p) - Math.sin(p * Math.PI) * 160 * k(), a.d.dir * p * 380);
        if (p >= 1) { a.d.flyFrom = null; hatAt(f.tx, rest, 0); }
      }
      // he runs after it and jumps
      const dx = a.d.pos.x - S.x;
      if (!S.airborne) {
        if (Math.abs(dx) > 70 * k()) {
          S.facing = Math.sign(dx);
          S.x += S.facing * Math.min(Math.abs(dx), 300 * sc() * dt);
          a.d.ph = (a.d.ph || 0) + dt * 17;
          pose.legL = Math.sin(a.d.ph) * 40; pose.legR = -pose.legL;
          pose.bob = Math.abs(Math.cos(a.d.ph)) * 4; pose.tilt = S.facing * 10; pose.expr = 'focused';
        } else if (!a.d.flyFrom && a.d.wait <= 0) {
          if (a.d.tries < 2) {
            a.d.tries++;
            B.launch(S.facing * 180 * sc(), -560 * Math.sqrt(sc()));
            a.d.wait = 0.15; // off again, just as he jumps
            say(pick(['Come back!', 'Nooo!', 'Almost!']), 1200);
          } else {
            a.d.back = { t: a.t, from: Object.assign({}, a.d.pos) };
            B.launch(S.facing * 120 * sc(), -420 * Math.sqrt(sc()));
            say('GOT IT!', 1500);
          }
        }
      } else {
        pose.legL = 18; pose.legR = -22; pose.expr = 'surprised';
      }
      if (!a.d.flyFrom && a.d.wait <= 0 && !a.d.back) hatAt(a.d.pos.x, a.d.pos.y, 0);
      return a.t > 30;
    },
    end(a) { a.d.hats.forEach((h) => (h.style.visibility = '')); },
  });

  // ======================= snow angel =======================
  const MOUND = `<svg viewBox="0 0 200 40"><path d="M0 40 Q16 12 100 9 Q184 12 200 40 Z" fill="#f4f9ff" stroke="#b9cde6" stroke-width="3"/>
    <path d="M150 24 Q122 6 92 14 Q60 8 38 22 Q60 38 92 32 Q122 40 150 24 Z" fill="#dce9f8" stroke="#b9cde6" stroke-width="2"/>
    <circle cx="164" cy="23" r="11" fill="#dce9f8" stroke="#b9cde6" stroke-width="2"/></svg>`;
  event('snow-angel', () => 1, {
    start(a) { a.d.side = Math.random() < 0.5 ? 1 : -1; },
    update(a, dt, S, pose) {
      pose.pivotX = B.rig.CENTER.x; pose.pivotY = B.rig.CENTER.y;
      const down = ease(clamp(a.t / 0.5, 0, 1)) * ease(clamp((4.8 - a.t) / 0.5, 0, 1));
      pose.tilt = -90 * S.facing * down * a.d.side;
      pose.bob = -26 * down;
      if (a.t > 0.5 && a.t < 4.3) {
        pose.legL = Math.sin(a.t * 9) * 26; pose.legR = -pose.legL;
        pose.sx = 1 + Math.sin(a.t * 9) * 0.04;
        pose.expr = 'laugh';
        if (Math.random() < dt * 9) B.fx.emit('snow', S.x + rand(-140, 140) * k(), B.ground() - 10, { vy: -rand(60, 160), size: 11, life: 0.8 });
        if (!a.d.said) { a.d.said = true; say(pick(['Snow angel!', 'Flap flap flap!']), 1600); }
      }
      if (!a.d.mound && a.t > 4.4) {
        a.d.mound = prop(MOUND, true);
        place(a.d.mound, S.x, B.ground() + 2, 380 * k(), 76 * k(), 0, S.facing * a.d.side < 0);
        const m = a.d.mound;
        setTimeout(() => m.classList.add('fade'), 60000);
        setTimeout(() => m.remove(), 62000);
      }
      if (a.t > 4.8) { pose.expr = 'happy'; if (!a.d.look) { a.d.look = true; say('Pretty, right?', 1500); } }
      return a.t > 6.2;
    },
  });

  // ======================= hiccups =======================
  const HICS = [1.2, 2.5, 3.3, 5.1, 6.0, 7.9];
  event('hiccups', () => 0.7, {
    start() { say('Too much hot cocoa... *hic*', 2000); },
    update(a, dt, S, pose) {
      pose.breathe = true;
      const n = HICS.filter((t) => a.t >= t).length;
      if (n !== (a.d.n || 0)) {
        a.d.n = n; a.d.at = a.t;
        if (B.sfx) B.sfx.hiccup();
        if (!S.airborne) B.launch(0, -300 * Math.sqrt(sc()));
        const h = B.headPos();
        text(h.x + S.facing * 60 * k(), h.y - 80 * k(), 'hic!', '#4a6fb5', 16);
        B.fx.emit('note', h.x, h.y - 40 * k(), { chars: ['○', '◦'], color: '#9ec5ff', size: 16 });
      }
      pose.expr = a.t - (a.d.at || -9) < 0.35 ? 'surprised' : 'normal';
      if (!a.d.done && a.t > 9) { a.d.done = true; say('I think they\'re gone... *hic!*', 2200); }
      return a.t > 10.8;
    },
  });

  B.mischief = { ready, wrapHim, reset() { lastAt = -GAP; } };
})(window.Buddy);
