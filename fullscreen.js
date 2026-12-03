// Notices when a fullscreen app (a game, a fullscreen video, a slideshow) is in
// front on the primary screen, so the nisse can step aside instead of drawing on
// top of it. Windows only: it asks user32/shell32 directly through koffi. On any
// other system, or if koffi can't load, watch() returns null and he simply stays
// always on top like before.

const QUNS_RUNNING_D3D_FULL_SCREEN = 3; // exclusive-fullscreen Direct3D game
const QUNS_PRESENTATION_MODE = 4;       // Windows presentation settings switched on
const MONITOR_DEFAULTTONULL = 0;
const MONITORINFOF_PRIMARY = 1;
const GWL_STYLE = -16;
const WS_CAPTION = 0x00c00000;
// the desktop and the taskbar cover the screen too, but aren't apps
const SHELL_CLASSES = new Set(['Progman', 'WorkerW', 'Shell_TrayWnd', 'Shell_SecondaryTrayWnd']);

// Window and monitor handles are declared as intptr_t so they come back as plain
// numbers that compare with ===.
const USER32 = [
  'intptr_t __stdcall GetForegroundWindow()',
  'int __stdcall GetWindowRect(intptr_t hWnd, _Out_ RECT *rect)',
  'intptr_t __stdcall MonitorFromWindow(intptr_t hWnd, uint32_t flags)',
  'int __stdcall GetMonitorInfoW(intptr_t hMonitor, _Inout_ MONITORINFO *info)',
  'int __stdcall GetClassNameW(intptr_t hWnd, void *buf, int maxCount)',
  'int __stdcall IsZoomed(intptr_t hWnd)',
  'intptr_t __stdcall GetWindowLongPtrW(intptr_t hWnd, int index)',
];
const SHELL32 = ['int __stdcall SHQueryUserNotificationState(_Out_ int *state)'];

function defineTypes(koffi) {
  const RECT = koffi.struct('RECT', { left: 'long', top: 'long', right: 'long', bottom: 'long' });
  const MONITORINFO = koffi.struct('MONITORINFO', { cbSize: 'uint32_t', rcMonitor: RECT, rcWork: RECT, dwFlags: 'uint32_t' });
  return { RECT, MONITORINFO };
}

function bind(lib, decls) {
  const fns = {};
  for (const d of decls) {
    const fn = lib.func(d);
    fns[d.match(/(\w+)\(/)[1]] = fn;
  }
  return fns;
}

function load() {
  if (process.platform !== 'win32') return null;
  try {
    const koffi = require('koffi');
    const { MONITORINFO } = defineTypes(koffi);
    const w = bind(koffi.load('user32.dll'), USER32);
    const s = bind(koffi.load('shell32.dll'), SHELL32);
    const classBuf = Buffer.alloc(512);
    const className = (hwnd) => {
      const n = w.GetClassNameW(hwnd, classBuf, classBuf.length / 2);
      return n > 0 ? classBuf.toString('utf16le', 0, n * 2) : '';
    };

    return function fullscreenNow(ownHwnd) {
      const state = [0];
      if (s.SHQueryUserNotificationState(state) === 0 &&
          (state[0] === QUNS_RUNNING_D3D_FULL_SCREEN || state[0] === QUNS_PRESENTATION_MODE)) return true;

      const fg = Number(w.GetForegroundWindow());
      if (!fg || fg === ownHwnd) return false;
      const mon = Number(w.MonitorFromWindow(fg, MONITOR_DEFAULTTONULL));
      if (!mon) return false;
      const info = { cbSize: koffi.sizeof(MONITORINFO) };
      // he only lives on the primary screen, so a game on another screen doesn't bother him
      if (!w.GetMonitorInfoW(mon, info) || !(info.dwFlags & MONITORINFOF_PRIMARY)) return false;
      const r = {};
      if (!w.GetWindowRect(fg, r)) return false;
      const m = info.rcMonitor;
      if (r.left > m.left || r.top > m.top || r.right < m.right || r.bottom < m.bottom) return false;
      if (SHELL_CLASSES.has(className(fg))) return false;
      // a maximized normal window can cover the whole screen when the taskbar
      // auto-hides; it still has its title bar, a fullscreen app doesn't
      if (w.IsZoomed(fg) && (Number(w.GetWindowLongPtrW(fg, GWL_STYLE)) & WS_CAPTION) === WS_CAPTION) return false;
      return true;
    };
  } catch (err) {
    console.error('[fullscreen] not available, he stays on top:', err.message);
    return null;
  }
}

// Checks every `interval` ms and calls onChange(true) as soon as a fullscreen app
// is in front, onChange(false) once it has been gone for `settle` checks in a row
// (so a quick alt-tab or a game's loading flicker doesn't make him pop in and out).
function watch(win, onChange, { interval = 1500, settle = 2 } = {}) {
  const fullscreenNow = load();
  if (!fullscreenNow) return null;
  const handle = win.getNativeWindowHandle();
  const ownHwnd = Number(handle.length >= 8 ? handle.readBigInt64LE(0) : handle.readInt32LE(0));
  let active = false;
  let calm = 0;
  let failed = false;
  const timer = setInterval(() => {
    let full = false;
    try {
      full = fullscreenNow(ownHwnd);
    } catch (err) {
      if (!failed) console.error('[fullscreen] check failed:', err.message);
      failed = true;
    }
    if (full) {
      calm = 0;
      if (!active) onChange((active = true));
    } else if (active && ++calm >= settle) {
      onChange((active = false));
    }
  }, interval);
  return { stop: () => clearInterval(timer), get active() { return active; } };
}

module.exports = { watch, USER32, SHELL32, defineTypes };
