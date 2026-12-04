// Timed fullscreen/borderless pop-ups (5-8 s every 15 min at 70% scale,
// click-through) and app-aware quips for watched launchers, games & browsers.
(function (B) {
  const { pick } = B;
  const say = (text, ms) => B.ui.say(B.phrase(text), ms);

  const LAUNCHER_QUIPS = {
    'Battle.net': [
      'Battle.net again, {kid}? Save some loot for Santa!',
      'Ooh, Battle.net! Don\'t forget to check the nice list!',
    ],
    'Epic Games': [
      'Epic Games! Any free games for a little nisse?',
      'Launching from Epic? Good luck, {kid}!',
    ],
    Rockstar: [
      'Rockstar Launcher! No reindeer-jacking, {kid}!',
      'Ooh, Rockstar! Keep it festive out there!',
    ],
    Steam: [
      'Steam time! What are we playing, {kid}?',
      'Psst—save your game before Santa checks the naughty list!',
    ],
    Roblox: [
      'Roblox! Can a nisse join your server, {kid}?',
      'Ooh, Roblox! Don\'t forget my risengrød later!',
    ],
    Minecraft: [
      'Minecraft! Build me a cozy snow cabin, {kid}!',
      'Watch out for creepers—they hate Christmas hats!',
    ],
  };

  const WRAPPED_QUIPS = [
    'Psst, {kid}! I wrapped myself in present paper again... help!',
    'Mmmf! Got tangled in the ribbon! Carry on, I\'ll wiggle out...',
    'Don\'t mind me, just a talking Christmas present passing through!',
  ];

  function screentimeQuip(data) {
    const mins = data.minutes || 15;
    if (data.label && LAUNCHER_QUIPS[data.label] && Math.random() < 0.5) {
      return pick(LAUNCHER_QUIPS[data.label]);
    }
    if (mins >= 45) {
      return pick([
        `${mins} minutes in fullscreen, {kid}! Time for a quick stretch?`,
        `Still going strong at ${mins} min! Blink your eyes, {kid}!`,
      ]);
    }
    return pick([
      `${mins} min screentime check-in! Remember to sip some water, {kid}!`,
      `Just peeking in! ${mins} minutes in—having fun, {kid}?`,
      'Psst! Don\'t forget to blink! Back to hiding I go...',
    ]);
  }

  let savedState = null;

  B.registerAction('fullscreen-peek', {
    scene: true,
    random: 0,
    start(a, S) {
      const data = a.opts || {};
      const side = Math.random() < 0.5 ? 1 : -1;
      a.d.wrapped = !!(B.daily && B.daily.get().wrapped) || Math.random() < 0.4;
      a.d.dur = Math.max(2, (data.duration || 6500) / 1000);
      S.noWalls = true;
      S.airborne = false;
      S.vx = 0; S.vy = 0;
      S.y = B.ground();
      S.x = side > 0 ? B.width() - 95 * B.rig.px() : 95 * B.rig.px();
      S.facing = -side;
      if (a.d.wrapped && B.mischief && B.mischief.wrapHim) {
        B.mischief.wrapHim(true);
        if (B.sfx) B.sfx.paperRustle();
        say(pick(WRAPPED_QUIPS), Math.max(2500, (data.duration || 6000) - 400));
      } else {
        if (B.sfx) B.sfx.sleighBell();
        say(screentimeQuip(data), Math.max(2500, (data.duration || 6000) - 400));
      }
    },
    update(a, dt, S, pose) {
      if (a.d.wrapped) {
        pose.expr = 'surprised';
        pose.tilt = Math.sin(a.t * 8) * 5;
        pose.bob = Math.abs(Math.sin(a.t * 5)) * 3;
      } else {
        pose.expr = 'happy';
        pose.head = Math.sin(a.t * 4) * 6;
        pose.bob = Math.abs(Math.sin(a.t * 3.5)) * 2.5;
      }
      return a.t > a.d.dur;
    },
    end() {
      if (B.mischief && B.mischief.wrapHim) B.mischief.wrapHim(false);
      B.state.noWalls = false;
    },
  });

  function restoreFromPeek() {
    if (!savedState) return;
    const prev = savedState;
    savedState = null;
    B.sizeFactor = prev.sizeFactor;
    B.state.noWalls = prev.noWalls;
    B.state.x = B.clamp(prev.x, B.margin(), B.width() - B.margin());
    B.state.facing = prev.facing;
    if (B.mischief && B.mischief.wrapHim) B.mischief.wrapHim(false);
    if (B.state.action && B.state.action.name === 'fullscreen-peek') B.do('idle');
  }

  if (B.api.onFullscreenPeek) {
    B.api.onFullscreenPeek((data) => {
      if (data && data.active) {
        if (!savedState) {
          savedState = {
            sizeFactor: B.sizeFactor,
            x: B.state.x,
            facing: B.state.facing,
            noWalls: B.state.noWalls,
          };
        }
        B.sizeFactor = data.scale || 0.7;
        B.do('fullscreen-peek', data);
      } else {
        restoreFromPeek();
      }
    });
  }

  // Subtle non-fullscreen launcher/browser reaction (cooldown per app: 10 min)
  const lastQuipByApp = {};
  const APP_COOLDOWN = 10 * 60 * 1000;
  const isBusy = () => B.state.dragging || B.state.action?.def.scene || B.ui.talking() || B.ui.isOpen();

  if (B.api.onForegroundApp) {
    B.api.onForegroundApp((info) => {
      if (!info || !info.label || B.config.chatty <= 0 || isBusy()) return;
      const now = Date.now();
      if (now - (lastQuipByApp[info.label] || 0) < APP_COOLDOWN) return;
      if (info.category === 'launcher' || info.category === 'game') {
        const lines = LAUNCHER_QUIPS[info.label];
        if (!lines) return;
        lastQuipByApp[info.label] = now;
        say(pick(lines), 3200);
        if (B.sfx) B.sfx.sleighBell();
      } else if (info.category === 'browser' && Math.random() < 0.25) {
        lastQuipByApp[info.label] = now;
        say(pick(['Ooh, what are we watching, {kid}?', 'Surfing the web? Don\'t forget to check for snow!']), 2800);
      }
    });
  }
})(window.Buddy);
