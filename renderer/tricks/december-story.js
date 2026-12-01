// The December story: a secret project (the sledge), a missing sock, odd days.
// What happens when is in calendar.json under "story". It follows the DATE only,
// never what the kid did, so it looks the same on every PC:
//   - on the day itself he acts the scene out, the first time somebody is there
//   - the result stays. If nobody saw the scene, he says the "recap" line instead.
// Testing: Buddy.today = () => new Date(2026, 11, 8); Buddy.story.reset(); Buddy.story.play()
(function (B) {
  const SEEN = 'buddy.story';        // last story day (YYYY-MM-DD) he acted out or recapped
  const say = (text, ms) => B.ui.say(B.phrase(text), ms);
  const now = () => (B.today ? B.today() : new Date());
  const sc = () => B.config.scale;

  // ---------- the plan ----------
  const key = () => B.calendar.todayKey();
  const dated = (k) => `${now().getFullYear()}-${k}`;
  const story = () => (B.calendar.data && B.calendar.data.story) || {};
  const keys = () => (key().startsWith('12-') ? Object.keys(story()).filter((k) => /^12-\d\d$/.test(k) && k <= key()).sort() : []);
  const seen = (k) => (localStorage.getItem(SEEN) || '') >= dated(k);
  const markSeen = (k) => localStorage.setItem(SEEN, dated(k));
  const todays = () => (keys().includes(key()) ? story()[key()] : null);
  const pending = () => !!todays() && !seen(key());

  /** How things stand: sledge stage and foot last; size is only for that one day. */
  function current() {
    const out = { sledge: 0, foot: 'boot', size: 1 };
    for (const k of keys()) {
      if (k === key() && !seen(k)) continue; // waits for the scene
      const e = story()[k];
      if (e.sledge != null) out.sledge = e.sledge;
      if (e.foot) out.foot = e.foot;
      if (k === key() && e.size) out.size = e.size;
    }
    return out;
  }

  // ---------- the sledge (next to the stocking) ----------
  const css = document.createElement('style');
  css.textContent = `
    #sledge { position: fixed; z-index: 0; display: none; pointer-events: none; }
    #sledge svg { width: 100%; height: 100%; overflow: visible; pointer-events: none; }
    #sledge svg * { pointer-events: auto; cursor: pointer; }
    #sledge.pop { animation: sledge-pop .45s ease-out; }
    @keyframes sledge-pop { 0% { transform: scale(1, .8) } 50% { transform: scale(1.04, 1.1) } 100% { transform: none } }
  `;
  document.head.appendChild(css);
  const sledge = document.createElement('div');
  sledge.id = 'sledge';
  sledge.className = 'ui';
  document.body.insertBefore(sledge, document.body.firstChild); // behind him

  const INK = '#3a2418';
  const plank = (x, y, w, fill, h = 15) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${fill}" stroke="${INK}" stroke-width="4"/>
    <path d="M${x + 12} ${y + h / 2} h${w * 0.3} M${x + w * 0.55} ${y + h / 2 + 1} h${w * 0.25}" stroke="${INK}" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/>`;
  const nail = (x, y) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#9aa3ad" stroke="${INK}" stroke-width="1.5"/>`;
  // a striped sock, tied around the planks. Nobody has noticed it yet...
  const sock = (x, y) => `<g transform="translate(${x} ${y})" stroke="${INK}" stroke-width="3" stroke-linejoin="round">
    <rect x="-9" y="-3" width="18" height="24" rx="5" fill="#f5f0e6"/>
    <path d="M-7 4 h14 M-7 13 h14" stroke="#c62b32" stroke-width="4"/>
    <path d="M5 18 q14 2 13 13 q-1 8 -10 6 q-10 -3 -10 -18 Z" fill="#f5f0e6"/>
    <path d="M7 26 l11 4" stroke="#c62b32" stroke-width="4"/></g>`;

  function drawSledge(stage) {
    sledge.style.display = stage ? 'block' : 'none';
    if (!stage) return;
    const painted = stage >= 6;
    const wood = painted ? '#c62b32' : '#c98f52', wood2 = painted ? '#b3202a' : '#b87f45', iron = painted ? '#e9b93c' : '#8a5a2e';
    let s = '';
    if (stage === 1) s = plank(26, 91, 148, wood) + nail(40, 98);
    else if (stage === 2) s = plank(26, 91, 148, wood) + plank(34, 75, 140, wood2) + nail(48, 82) + sock(120, 76);
    else {
      s = stage === 3
        ? `<rect x="46" y="76" width="22" height="30" rx="3" fill="${wood2}" stroke="${INK}" stroke-width="4"/><rect x="138" y="76" width="22" height="30" rx="3" fill="${wood2}" stroke="${INK}" stroke-width="4"/>`
        : `<path d="M60 72 V100 M146 72 V100" stroke="${INK}" stroke-width="13"/><path d="M60 72 V100 M146 72 V100" stroke="${iron}" stroke-width="6"/>
           <path d="M188 102 H42 Q14 102 14 78 Q14 62 28 62" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/>
           <path d="M188 102 H42 Q14 102 14 78 Q14 62 28 62" fill="none" stroke="${iron}" stroke-width="6" stroke-linecap="round"/>`;
      s += plank(32, 62, 150, wood2, 14) + plank(36, 48, 146, wood, 14) + nail(50, 55) + nail(168, 55) + nail(168, 69);
      s += sock(120, 50);
      if (stage >= 5) s += `<path d="M36 56 Q-6 60 6 88 Q12 100 -8 104" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M36 56 Q-6 60 6 88 Q12 100 -8 104" fill="none" stroke="#e8d3a2" stroke-width="3.5" stroke-linecap="round"/>`;
      if (painted) s += `<circle cx="80" cy="55" r="8" fill="#e9b93c" stroke="${INK}" stroke-width="3"/><path d="M80 50 l1.5 3.4 3.6.3 -2.7 2.4.8 3.6 -3.2 -1.9 -3.2 1.9.8 -3.6 -2.7 -2.4 3.6 -.3 Z" fill="#fff7ea"/>`;
    }
    sledge.innerHTML = `<svg viewBox="0 0 200 110">${s}</svg>`;
  }
  function placeSledge() {
    const w = 170 * sc(), h = 93.5 * sc();
    sledge.style.width = w + 'px';
    sledge.style.height = h + 'px';
    sledge.style.left = B.width() - 64 * sc() - 46 - w + 'px';
    sledge.style.top = B.ground() - h - 2 + 'px';
  }
  const sledgeBox = () => ({ x: B.width() - 64 * sc() - 46 - 170 * sc(), w: 170 * sc(), y: B.ground() - 50 * sc() });
  const buildX = () => sledgeBox().x - 70 * B.rig.px();

  const SLEDGE_LINES = {
    1: ['Don\'t touch. It\'s a PROJECT.', 'It\'s a plank. For now.', 'Top secret plank!'],
    2: ['Two planks! That\'s nearly a... thing.', 'Wobbly? No no. That\'s the design.'],
    3: ['It\'s not a table. Stop asking.', 'Guess what it is, {kid}! Wrong!'],
    4: ['It has RUNNERS now. Vroom.', 'Do you know what it is yet, {kid}?'],
    5: ['A rope! For pulling. Or for a very long tail.', 'Careful, the knots are fancy.'],
    6: ['Ta-daaa! A SLEDGE! I made it all by myself!', 'Mind the paint, it\'s wet!', 'Now we only need snow. And courage.'],
  };
  sledge.addEventListener('mousedown', (e) => e.stopPropagation());
  sledge.addEventListener('click', () => { B.interacted(); say(B.pick(SLEDGE_LINES[current().sledge] || SLEDGE_LINES[1]), 2800); });

  // ---------- the foot without a sock ----------
  // the bottom of the left leg layer (the boot) is cut off and drawn anew
  let footSvg = null;
  function drawFoot(kind) {
    const leg = B.rig.parts.legL, boot = leg.querySelector('img');
    if (footSvg) { footSvg.remove(); footSvg = null; }
    boot.style.clipPath = kind === 'boot' ? '' : 'inset(0 0 14.8% 0)';
    if (kind === 'boot') return;
    const skin = (document.querySelector('.b-face .lid') || { getAttribute: () => '#f7bd94' }).getAttribute('fill');
    const ink = '#3b1416';
    const bare = `<path d="M199 428 L200 462 Q174 467 169 482 Q166 498 184 499 L238 499 Q250 498 249 484 L245 428 Z" fill="${skin}" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M180 484 q4 5 1 13 M191 485 q4 5 1 13 M201 486 q4 5 1 12" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>
      <path d="M232 478 q6 3 6 9" fill="none" stroke="${ink}" stroke-opacity=".4" stroke-width="3" stroke-linecap="round"/>`;
    const mitt = `<path d="M192 438 L194 462 Q162 464 156 482 Q154 500 178 500 L242 500 Q258 499 256 482 L252 438 Z" fill="#4a6fb5" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M214 462 Q204 444 190 450 Q180 458 196 470" fill="#4a6fb5" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M172 490 l14 -18 M194 496 l22 -28 M222 496 l22 -28" stroke="#86a5de" stroke-width="4" stroke-linecap="round"/>
      <rect x="186" y="428" width="70" height="15" rx="6" fill="#fff7ea" stroke="${ink}" stroke-width="5"/>`;
    const box = document.createElement('div');
    box.innerHTML = `<svg class="layer" viewBox="0 0 512 512">${kind === 'mitt' ? mitt : bare}</svg>`;
    footSvg = box.firstChild;
    leg.appendChild(footSvg);
  }

  // he limps without his boot
  for (const name of ['walk', 'run']) {
    const def = B.actions[name], update = def.update;
    def.update = function (a, dt, S, pose) {
      const done = update(a, dt, S, pose);
      if (shown.foot !== 'boot') { pose.bob += Math.max(0, pose.legL) * 0.22; pose.tilt += pose.legL * 0.14; }
      return done;
    };
  }

  // ---------- size (tiny day): only he shrinks, his things stay big ----------
  B.sizeFactor = 1;
  let wantSize = 1;
  B.on('frame', (dt) => {
    if (B.sizeFactor === wantSize) return;
    const step = dt * 1.1;
    B.sizeFactor = Math.abs(wantSize - B.sizeFactor) <= step ? wantSize : B.sizeFactor + Math.sign(wantSize - B.sizeFactor) * step;
  });

  // ---------- show how things stand ----------
  const shown = { sledge: 0, foot: 'boot', size: 1 };
  function refresh() {
    const c = current();
    placeSledge();
    if (c.sledge !== shown.sledge) { drawSledge(c.sledge); shown.sledge = c.sledge; }
    if (c.foot !== shown.foot) { drawFoot(c.foot); shown.foot = c.foot; }
    if (c.size !== shown.size) { wantSize = c.size; shown.size = c.size; }
  }
  window.addEventListener('resize', placeSledge);

  function poof(x, y, n = 14) {
    for (let i = 0; i < n; i++) B.fx.emit('puff', x + B.rand(-40, 40) * sc(), y - B.rand(0, 90) * sc(), { size: B.rand(10, 22), life: 0.9 });
  }
  /** The moment in a scene where the change happens. From here on it counts as seen. */
  function happen(a) {
    a.d.done = true;
    markSeen(a.d.key);
    refresh();
    say(a.d.entry.say, Math.min(6500, 2400 + (a.d.entry.say || '').length * 45));
  }
  // every scene: `scene` tells the wreath and the pcwatch lines to wait
  function scene(name, def) {
    B.registerAction(name, Object.assign({ random: 0, scene: true }, def, {
      start(a, S) {
        a.d.key = key();
        a.d.entry = todays();
        if (!pending()) { a.d.skip = true; return; }
        if (def.start) def.start(a, S);
      },
      update(a, dt, S, pose) { return a.d.skip || def.update(a, dt, S, pose); },
    }));
  }

  // hammering on the project
  scene('story-build', {
    start(a, S) { S.facing = 1; a.d.hits = 0; say(B.pick(['Right. To work!', 'Hammer time!', '*rolls up sleeves*']), 1500); },
    update(a, dt, S, pose) {
      S.facing = 1;
      const box = sledgeBox();
      if (a.t < 3.2) {
        const beat = a.t / 0.4, n = Math.floor(beat), k = beat - n;
        pose.tilt = 4 + (k < 0.6 ? -10 * k : 16 * (k - 0.6) * 2.5);
        pose.head = 8;
        pose.expr = 'focused';
        if (n > a.d.hits) {
          a.d.hits = n;
          const x = box.x + B.rand(20, 60) * sc(), y = box.y;
          B.fx.emit('star', x, y);
          B.fx.emit('bang', x, y - 12, { text: B.pick(['BANG', 'TOK', 'CLONK']), size: 17, color: '#f3c64b' });
        }
        return false;
      }
      if (!a.d.done) {
        poof(box.x + box.w * 0.5, B.ground() - 10);
        happen(a);
        sledge.classList.remove('pop'); void sledge.offsetWidth; sledge.classList.add('pop');
      }
      pose.expr = a.t < 5.5 ? 'happy' : 'normal';
      pose.bob = a.t < 4.6 ? Math.abs(Math.sin(a.t * 9)) * 7 : 0;
      return a.t > 7;
    },
  });

  // something is wrong with his foot
  scene('story-sock', {
    update(a, dt, S, pose) {
      if (a.t < 1.4) { pose.breathe = true; pose.head = 14 * Math.min(1, a.t * 2); return false; }
      if (!a.d.done) {
        poof(S.x - 20 * B.rig.px(), B.ground(), 6);
        const h = B.headPos();
        B.fx.emit('bang', h.x, h.y - 130 * B.rig.px());
        happen(a);
      }
      pose.expr = a.t < 3 ? 'surprised' : 'sad';
      pose.legL = a.t < 5 ? 26 + Math.sin(a.t * 16) * 10 : 0; // wiggles the cold toes
      pose.tilt = a.t < 5 ? 3 : 0;
      pose.head = Math.sin(a.t * 3) * 10;
      const look = Math.floor(a.t / 0.9);
      if (look !== a.d.look) { a.d.look = look; S.facing *= -1; } // searching
      return a.t > 7;
    },
  });

  // pulls something else on the foot
  scene('story-mitt', {
    start() { say('I have had an IDEA.', 1500); },
    update(a, dt, S, pose) {
      if (a.t < 2) { pose.sit = Math.min(1, a.t * 3) * 0.8; pose.tilt = Math.sin(a.t * 26) * 4; pose.head = 12; return false; }
      if (!a.d.done) { poof(S.x, B.ground(), 8); happen(a); }
      pose.legL = 24 * Math.max(0, Math.sin((a.t - 2) * 4));
      pose.expr = 'happy';
      return a.t > 6;
    },
  });

  // shrinks for a day
  scene('story-tiny', {
    start() { say('I feel a bit funny...', 1700); },
    update(a, dt, S, pose) {
      if (a.t < 2.2) { pose.sx = 1 + Math.sin(a.t * 30) * 0.05 * a.t; pose.sy = 2 - pose.sx; pose.expr = 'dizzy'; return false; }
      if (!a.d.done) { poof(S.x, B.ground(), 22); happen(a); }
      pose.expr = 'surprised';
      pose.head = Math.sin(a.t * 2.5) * 14;
      return a.t > 7;
    },
  });

  const SCENES = { build: 'story-build', sock: 'story-sock', mitt: 'story-mitt', tiny: 'story-tiny' };

  // ---------- when to play ----------
  // Only when somebody is at the PC (the mouse moved just now): no shows for an
  // empty room at midnight.
  let lastMouse = -1e9;
  window.addEventListener('mousemove', () => { lastMouse = performance.now(); });
  const somebodyThere = () => performance.now() - lastMouse < 45000 && now().getHours() >= 5;
  const NOT_NOW = ['held', 'tumble', 'dizzy', 'sleep', 'unwrap', 'light-candle', 'peekaboo', 'eat', 'run'];
  const free = () => {
    const a = B.state.action;
    return !B.state.dragging && !B.state.airborne && !B.ui.isOpen() && !B.ui.talking() && !(a && (a.def.scene || NOT_NOW.includes(a.name)));
  };
  const candleFirst = () => B.advent && B.advent.due() > B.advent.lit() && B.advent.due() > 0;

  function play(force = false) {
    if (!free() || (!force && (!somebodyThere() || candleFirst()))) return false;
    if (pending()) {
      const name = SCENES[todays().scene];
      if (!name) { markSeen(key()); refresh(); say(todays().say, 4000); return true; }
      if (name === 'story-build') B.do('run', { x: buildX(), then: name });
      else B.do(name);
      return true;
    }
    // missed one while the PC was off? one line about it
    const last = keys().filter((k) => k !== key()).pop();
    if (last && !seen(last)) {
      const days = +key().slice(3) - +last.slice(3);
      markSeen(last);
      if (days <= 3 && story()[last].recap) say(story()[last].recap, 4200);
      return true;
    }
    return false;
  }

  B.on('ready', () => { refresh(); setTimeout(play, 12000); });
  B.on('newday', () => {
    const wasTiny = shown.size < 1;
    refresh();
    if (wasTiny && shown.size === 1) { poof(B.state.x, B.ground(), 16); say('I\'m BIG again! Did you miss me?', 2600); }
  });
  setInterval(() => play(), 15000);

  // now and then he mentions it himself
  B.registerAction('story-chat', {
    random: () => (shown.size < 1 ? 10 : shown.foot !== 'boot' || shown.sledge ? 3 : 0) * B.config.chatty,
    start() {
      const lines = [];
      if (shown.size < 1) lines.push('Everything got so BIG today.', 'Who made the stocking so huge?', 'Is it far to the other side?', 'I\'m not small. YOU are big!', 'Please don\'t step on me, {kid}.');
      else {
        if (shown.foot === 'bare') lines.push('My toes are cold...', 'Have you seen a sock? Stripy? Smells of cheese?', 'No sock, no boot. That\'s the rule.');
        if (shown.foot === 'mitt') lines.push('It\'s called fashion, {kid}.', 'My foot is ready to take cookies out of the oven.', 'I WILL find that sock.');
        if (shown.sledge && shown.sledge < 6) lines.push('I can\'t tell you what I\'m building.', 'Busy busy. Secret project.');
        if (shown.sledge >= 6) lines.push('Did you see my sledge, {kid}?');
      }
      say(B.pick(lines), 3000);
    },
    update(a, dt, S, pose) { pose.breathe = true; pose.head = Math.sin(a.t * 3) * 4; return a.t > 3.2; },
  });

  B.story = { refresh, play, current, pending, reset() { localStorage.removeItem(SEEN); refresh(); } };
})(window.Buddy);
