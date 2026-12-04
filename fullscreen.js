// Notices when a fullscreen app (a game, a fullscreen video, a slideshow) is in
// front on the primary screen, and resolves the foreground process name via
// koffi so the nisse can step aside or make app-aware quips. Windows only.

const path = require('path');

const QUNS_RUNNING_D3D_FULL_SCREEN = 3; // exclusive-fullscreen Direct3D game
const QUNS_PRESENTATION_MODE = 4;       // Windows presentation settings switched on
const MONITOR_DEFAULTTONULL = 0;
const MONITORINFOF_PRIMARY = 1;
const GWL_STYLE = -16;
const WS_CAPTION = 0x00c00000;
const PROCESS_QUERY_LIMITED_INFORMATION = 0x1000;
// the desktop and the taskbar cover the screen too, but aren't apps
const SHELL_CLASSES = new Set(['Progman', 'WorkerW', 'Shell_TrayWnd', 'Shell_SecondaryTrayWnd']);

const WATCHED_APPS = {
  'battle.net':        { category: 'launcher', label: 'Battle.net' },
  battlenet:           { category: 'launcher', label: 'Battle.net' },
  epicgameslauncher:   { category: 'launcher', label: 'Epic Games' },
  rockstarlauncher:    { category: 'launcher', label: 'Rockstar' },
  socialclubhelper:    { category: 'launcher', label: 'Rockstar' },
  steam:               { category: 'launcher', label: 'Steam' },
  steamwebhelper:      { category: 'launcher', label: 'Steam' },
  robloxplayerbeta:    { category: 'game',     label: 'Roblox' },
  javaw:               { category: 'game',     label: 'Minecraft' },
  minecraft:           { category: 'game',     label: 'Minecraft' },
  'minecraft.windows': { category: 'game',     label: 'Minecraft' },
  chrome:              { category: 'browser',  label: 'Chrome' },
  msedge:              { category: 'browser',  label: 'Edge' },
  firefox:             { category: 'browser',  label: 'Firefox' },
  vivaldi:             { category: 'browser',  label: 'Vivaldi' },
  brave:               { category: 'browser',  label: 'Brave' },
  vlc:                 { category: 'media',    label: 'VLC' },
  mpv:                 { category: 'media',    label: 'mpv' },
};

function classifyProcess(procName) {
  const processName = (procName || '').toLowerCase().replace(/\.exe$/i, '');
  const hit = WATCHED_APPS[processName];
  if (hit) return { process: processName, category: hit.category, label: hit.label };
  return { process: processName || null, category: processName ? 'other' : null, label: null };
}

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
  'uint32_t __stdcall GetWindowThreadProcessId(intptr_t hWnd, _Out_ uint32_t *processId)',
];
const SHELL32 = ['int __stdcall SHQueryUserNotificationState(_Out_ int *state)'];
const KERNEL32 = [
  'intptr_t __stdcall OpenProcess(uint32_t dwDesiredAccess, int bInheritHandle, uint32_t dwProcessId)',
  'int __stdcall QueryFullProcessImageNameW(intptr_t hProcess, uint32_t dwFlags, void *lpExeName, _Inout_ uint32_t *lpdwSize)',
  'int __stdcall CloseHandle(intptr_t hObject)',
];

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
    const k = bind(koffi.load('kernel32.dll'), KERNEL32);
    const classBuf = Buffer.alloc(512);
    const pathBuf = Buffer.alloc(2048);

    const className = (hwnd) => {
      const n = w.GetClassNameW(hwnd, classBuf, classBuf.length / 2);
      return n > 0 ? classBuf.toString('utf16le', 0, n * 2) : '';
    };

    const processNameOf = (hwnd) => {
      if (!hwnd) return null;
      const pidOut = [0];
      w.GetWindowThreadProcessId(hwnd, pidOut);
      const pid = pidOut[0];
      if (!pid) return null;
      const hProc = Number(k.OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, pid));
      if (!hProc) return null;
      try {
        const sizeOut = [pathBuf.length / 2];
        if (!k.QueryFullProcessImageNameW(hProc, 0, pathBuf, sizeOut)) return null;
        const full = pathBuf.toString('utf16le', 0, sizeOut[0] * 2);
        return path.basename(full).toLowerCase().replace(/\.exe$/i, '');
      } finally {
        k.CloseHandle(hProc);
      }
    };

    return function inspectNow(ownHwnd) {
      const fg = Number(w.GetForegroundWindow());
      const fgValid = fg && fg !== ownHwnd;
      const cls = fgValid ? className(fg) : '';
      const isShell = !fgValid || SHELL_CLASSES.has(cls);
      const procInfo = isShell ? classifyProcess(null) : classifyProcess(processNameOf(fg));

      const state = [0];
      if (s.SHQueryUserNotificationState(state) === 0 &&
          (state[0] === QUNS_RUNNING_D3D_FULL_SCREEN || state[0] === QUNS_PRESENTATION_MODE)) {
        return Object.assign({ fullscreen: true }, procInfo);
      }

      if (isShell) return Object.assign({ fullscreen: false }, procInfo);
      const mon = Number(w.MonitorFromWindow(fg, MONITOR_DEFAULTTONULL));
      if (!mon) return Object.assign({ fullscreen: false }, procInfo);
      const info = { cbSize: koffi.sizeof(MONITORINFO) };
      // he only lives on the primary screen, so a game on another screen doesn't bother him
      if (!w.GetMonitorInfoW(mon, info) || !(info.dwFlags & MONITORINFOF_PRIMARY)) {
        return Object.assign({ fullscreen: false }, procInfo);
      }
      const r = {};
      if (!w.GetWindowRect(fg, r)) return Object.assign({ fullscreen: false }, procInfo);
      const m = info.rcMonitor;
      if (r.left > m.left || r.top > m.top || r.right < m.right || r.bottom < m.bottom) {
        return Object.assign({ fullscreen: false }, procInfo);
      }
      // a maximized normal window can cover the whole screen when the taskbar
      // auto-hides; it still has its title bar, a fullscreen app doesn't
      if (w.IsZoomed(fg) && (Number(w.GetWindowLongPtrW(fg, GWL_STYLE)) & WS_CAPTION) === WS_CAPTION) {
        return Object.assign({ fullscreen: false }, procInfo);
      }
      return Object.assign({ fullscreen: true }, procInfo);
    };
  } catch (err) {
    console.error('[fullscreen] not available, he stays on top:', err.message);
    return null;
  }
}

// Checks every `interval` ms and calls onChange(true, info) as soon as a fullscreen app
// is in front, onChange(false, info) once it has been gone for `settle` checks in a row.
// Also calls onProcess(info) when the foreground process changes.
function watch(win, onChange, { interval = 1500, settle = 2, onProcess = null } = {}) {
  const inspectNow = load();
  if (!inspectNow) return null;
  const handle = win.getNativeWindowHandle();
  const ownHwnd = Number(handle.length >= 8 ? handle.readBigInt64LE(0) : handle.readInt32LE(0));
  let active = false;
  let calm = 0;
  let failed = false;
  let lastProc = null;
  let currentInfo = { fullscreen: false, process: null, category: null, label: null };

  const timer = setInterval(() => {
    let snap = { fullscreen: false, process: null, category: null, label: null };
    try {
      snap = inspectNow(ownHwnd);
    } catch (err) {
      if (!failed) console.error('[fullscreen] check failed:', err.message);
      failed = true;
    }
    currentInfo = snap;
    if (onProcess && snap.process !== lastProc) {
      lastProc = snap.process;
      onProcess(snap);
    }
    if (snap.fullscreen) {
      calm = 0;
      if (!active) onChange((active = true), snap);
    } else if (active && ++calm >= settle) {
      onChange((active = false), snap);
    }
  }, interval);

  return {
    stop: () => clearInterval(timer),
    get active() { return active; },
    get info() { return currentInfo; },
  };
}

module.exports = { watch, USER32, SHELL32, KERNEL32, defineTypes, classifyProcess, WATCHED_APPS };
