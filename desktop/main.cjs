// A window around the built web game. Everything is inside the file, so it runs with no internet.
const { app, BrowserWindow, protocol, session, screen } = require('electron');
const { update, state, restart } = require('./update.cjs'), { dress } = require('./art.cjs'), beat = require('./screen.cjs');
const path = require('node:path'), fs = require('node:fs/promises');
const ROOT = path.join(__dirname, 'game'), START = `app://hyperline/?v=${app.getVersion()}${process.env.HYPERLINE_DEBUG ? '&debug=live' : ''}`;
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ogg': 'audio/ogg', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
app.setName('Hyperline');
app.commandLine.appendSwitch('disable-component-update');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
let win = null;
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { win?.show(); win?.focus(); });
app.on('window-all-closed', () => app.quit());
app.whenReady().then(() => {
  protocol.handle('app', async (req) => {
    const u = new URL(req.url); if (u.pathname === '/update') return req.method === 'POST' ? new Response('', { status: restart() ? 200 : 409 }) : Response.json(state);
    const f = path.normalize(path.join(ROOT, u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname)));
    if (!f.startsWith(ROOT + path.sep)) return new Response('', { status: 403 });
    try { return new Response(await fs.readFile(f), { headers: { 'content-type': TYPE[path.extname(f)] ?? 'application/octet-stream' } }); } catch { return new Response('', { status: 404 }); }
  });
  session.defaultSession.setPermissionRequestHandler((_, name, ok) => ok(name === 'fullscreen' || name === 'pointerLock'));
  const { width, height } = screen.getPrimaryDisplay().size;
  win = new BrowserWindow({ width, height, fullscreen: true, backgroundColor: '#11101f', autoHideMenuBar: true, title: 'Hyperline', icon: path.join(ROOT, 'icon-512.png'), webPreferences: { backgroundThrottling: false, spellcheck: false } });
  win.removeMenu();
  // The screens are drawn for a phone 850 points wide; scale them so they read the same on the Deck or a television.
  const fit = () => { const [w, h] = win.getContentSize(); win.webContents.setZoomFactor(Math.max(.8, Math.min(w / 853.333, h / 500))); };
  win.on('resize', fit); win.webContents.on('did-finish-load', fit); win.webContents.on('dom-ready', fit);
  win.webContents.on('before-input-event', (e, k) => { if (k.type !== 'keyDown') return; if (k.key === 'F11' || (k.alt && k.key === 'Enter')) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  win.webContents.on('will-navigate', (e) => e.preventDefault()); win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('render-process-gone', () => win.reload());
  win.loadURL(START); win.focus();
  dress({ pictures: path.join(__dirname, 'art'), word: 'hyperline', data: app.getPath('userData') });   // its own pictures in the Steam library
  // what the Deck's screen really does: with the Deck's own limiter at 60 it runs at 60, while Chromium goes on believing in 90
  let hz = null; const tell = () => hz && !win.isDestroyed() && win.webContents.executeJavaScript(`window.beat = ${JSON.stringify(hz)}; dispatchEvent(new Event('beat'))`).catch(() => {}); beat.watch((s) => { hz = s; tell(); }, process.env.HYPERLINE_X ? { path: process.env.HYPERLINE_X } : {}); win.webContents.on('did-finish-load', tell);
  const check = () => update((s) => win && !win.isDestroyed() && win.webContents.executeJavaScript(`dispatchEvent(new CustomEvent('update', { detail: ${JSON.stringify(s)} }))`).catch(() => {}));
  setTimeout(check, 4000); setInterval(check, Number(process.env.HYPERLINE_EVERY) || 20 * 60e3);
});
