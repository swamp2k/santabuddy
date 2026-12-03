# Balder's Nisse 🎅

A little Christmas nisse who lives on the desktop. He walks along the top of
the taskbar, talks, dances, naps, and can be dressed up.

## Run it

Double-click `start-nisse.bat`, or run `npm start`. (`npm run dev` writes his
console to `dev.log` and saves `snapshot.png` after 5 seconds; add
`-- --snap=3000,8000` for snapshots at other times.)

Quit or reload him from the tray icon (the little nisse face by the clock).
He starts with Windows (on by default, and it follows the folder if you move it; untick
**Start with Windows** in the tray menu to stop that).

Fullscreen things come first: while a game, a fullscreen video or a slideshow
is in front on the main screen he hides (and pauses), and he's back a few
seconds after it closes. `fullscreen.js` checks this every 1.5 seconds through
[koffi](https://koffi.dev/) (direct Windows calls). Fullscreen on a second
screen doesn't bother him, and a maximized window doesn't count. If koffi is
missing he just stays on top like before.

If something seems broken, run `npm run dev`: everything he logs, including
errors with the file and line, goes to `dev.log`. A trick that crashes is
switched off and logged, and he keeps going. If the whole page crashes he
reloads himself.

Before changing art or code, `git commit -am "before ..."` so you can go back.

## Playing with him

| Do this | He does this |
|---|---|
| Click him | Giggles |
| Double-click | Backflip |
| Drag him | Dangles and kicks his legs, swinging with the mouse |
| Throw him | Flies, bounces off the screen edges, and gets dizzy if you throw him hard |
| Wiggle the mouse over him | Gets petted (hearts!) |
| Click him while he sleeps | Wakes up with a jump |
| Right-click him | Opens the wardrobe |

The **wardrobe** has hats (nisse hat, wool hat, Lucia crown, antlers), a
scarf, and things to hold (lantern, rice pudding, present). The ✨ tab triggers
tricks and ⚙️ has name, size, chattiness and a random outfit.

### Built-in mischief (in `renderer/tricks/`)

- **Advent stocking** (`advent-stocking.js`): a stocking in the bottom-right
  corner has a present every day. Click it: he runs over, shakes it, and
  unwraps it. Inside is that day's calendar entry, or a random surprise on
  other days. Once it's opened he puts the stocking away until tomorrow. `Buddy.stocking.reset()` puts today's present back (for testing).
- **Rice pudding** (`porridge.js`): after 20 minutes he gets hungry and asks
  for it. Give him the bowl in the wardrobe and he eats it bite by bite.
- **Peekaboo** (`peekaboo.js`): he sneaks off the edge of the screen and peeks
  back in. Move the mouse close or click him: BOO! He does it more when
  nobody has fed him for 40 minutes.

- **Advent wreath** (`advent-wreath.js`): bottom-left, only on Sundays (and
  until a missed candle is lit) from the 1st Advent Sunday. Each Advent Sunday he walks over and lights the next candle
  (he catches up if the PC was off). Lit candles burn a little shorter every day.

- **Winter mischief** (`winter-mischief.js`): small events he does on his own,
  at most one every 75 seconds: wrapping a present (more than half the time he
  wraps himself instead), a reindeer visit (it bolts about a third of the time;
  1 in 7 is Rudolph with a glowing nose), a snowball thrown at the mouse
  pointer, a cookie heist (click him and he stuffs it all in), chasing his hat
  in the wind (click the hat to give it back), a snow angel and the hiccups.
  Test one with `Buddy.do('reindeer', { bolt: true, rudolph: true })`.
- **December story** (`december-story.js`): the sledge that grows next to the
  stocking, the missing sock, tiny day. What happens when is under `"story"` in
  `calendar.json` (`scene` is `build`, `sock`, `mitt` or `tiny`; `sledge`, `foot`
  and `size` are the result; `title` is what pcwatch shows). It follows the date
  only. He plays the scene the first time the mouse moves that day; if nobody saw
  it he says `recap` later. `Buddy.story.reset()`, `Buddy.story.play(true)` to test.

Testing another day: in a trick, `Buddy.today = () => new Date(2026, 11, 6)`.
`Buddy.advent.reset()` puts the candles back.

### December calendar

[`renderer/calendar.json`](renderer/calendar.json) is keyed by December date
(`"12-13"`). Each day he wears the latest entry on or before today. A new
entry's outfit and `say` line come out of that day's present in the stocking.
Add `"do": "dance"` (any action name) to make him do something when it's opened.
If Balder dresses him by hand, that sticks until the next day.

## How it's built

```
art/source/sheet.jpg        the character sheet (Gemini)
art/tools/build_layers.py   cuts the sheet into layers  ->  python art/tools/build_layers.py
art/tools/preview.py        contact sheet of all layers/outfits, for checking
main.js / preload.js        Electron: transparent click-through window, tray, file access
fullscreen.js               spots fullscreen apps so he can step aside (koffi, Windows only)
renderer/
  art/                      built layers: legL, legR, body, head + one per item (512 canvas, 2x webp)
  art/layers.json           joints (hips, neck, eyes...), hit mask, colours
  rig.js                    stacks the layers in a 512x512 container, poses them, eyelids/expressions
  wardrobe.js               items + which mount they go in (bodyBack, neck, headBack, headFront, bodyFront)
  calendar.js/.json         December outfits by date
  brain.js                  state, physics, mouse (drag/throw/click/pet), main loop
  actions.js                everything he does (idle, walk, run, jump, dance, sit, sleep, ...)
  phrases.js                everything he says
  fx.js, ui.js, style.css   particles, speech bubble + wardrobe, breathing keyframes
  tricks/                   December additions, one file per day (auto-loaded)
```

### New clothes from a new sheet

Put the new sheet in `art/source/`, add the item to `PLACE` in
`build_layers.py` (source box, anchor, where it goes on him, scale), re-run it,
then one line in `wardrobe.js` (`item('hat', 'my-hat', 'My hat', 'headFront')`).

### Adding something new (the December plan)

Drop a file into `renderer/tricks/` (see `renderer/tricks/README.md` for a
template) and reload from the tray. A trick can:

- `B.registerAction(name, {...})` add a new behaviour (with `random` weight so he does it on his own)
- `B.registerTrick({label, icon, run})` add a button in the ✨ tab
- `B.registerItem(slot, id, {label, layer, thumb, mount})` add clothes (a pre-aligned 512 layer)
- `B.on('click' | 'land' | 'throw' | 'pet' | 'frame' | ...)` react to things
- `B.ui.say(text)`, `B.fx.emit('heart', x, y)`, `B.do('dance')`, `B.state`, `B.headPos()`

Pose fields (set them in an action's `update`): `bob tilt sx sy pivotX pivotY
legL legR head headY sit breathe lookX eyeOpen expr hatSway` (pivots in 512
container px). Expressions: `normal happy laugh surprised sleep dizzy`.

## On the cousins' PCs (pcwatch)

pcwatch installs and runs the nisse on other family PCs (the 🎅 Buddy tab on
each PC's page). Getting a new version out:

1. Bump `version` in `package.json`, then `npm install` and `npm run package`
   (on Windows x64, so koffi's Windows binary is there). That builds
   `dist/Nisse-win-x64.zip` (Electron renamed to `Nisse.exe`, the app in
   `resources/app`).
2. Make a GitHub Release on this repo and attach that zip. pcwatch always
   downloads `releases/latest/download/Nisse-win-x64.zip`.
3. Press **Update** on each PC's Buddy tab.

A pcwatch install writes `C:\ProgramData\Nisse\buddy.json`. When that file
exists the nisse checks in with pcwatch about once a minute (`main.js` +
`renderer/remote.js`): he reports what he's wearing and doing, picks up name,
size and chattiness from the dashboard, and says any queued lines in his own
speech bubble a little while later. Without the file (like here) he never
contacts anything. Testing: `NISSE_CONFIG=path\to\buddy.json` and
`NISSE_USERDATA=some\folder` (keeps the test's settings apart from the real ones).
