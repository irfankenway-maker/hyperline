// Keeps the game up to date. After opening, and every 20 minutes, it looks at the game's public GitHub releases; a newer file is
// downloaded in the background, checked, and put in place of this one, so the Steam shortcut and saves stay as they are.
// The new version starts the next time the game is opened, or at once with the Update button. With no internet nothing happens.
const { app, net, session } = require('electron'), { spawn } = require('node:child_process');
const fsp = require('node:fs/promises'), path = require('node:path'), { createHash } = require('node:crypto');
const NAME = 'Hyperline-SteamDeck.AppImage', LATEST = process.env.HYPERLINE_UPDATES || 'https://api.github.com/repos/irfankenway-maker/hyperline/releases/latest';
const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
let have = app.getVersion(), busy = false; const state = (exports.state = { v: '', p: 0, ready: false, failed: false });
exports.update = async (tell) => {
  const me = process.env.APPIMAGE; if (!me || busy) return; busy = true; const say = (o) => { Object.assign(state, o); tell(state); }, part = path.join(path.dirname(me), `.${path.basename(me)}.part`);
  try {
    await fsp.rm(part, { force: true });
    const r = await net.fetch(LATEST, { headers: { accept: 'application/vnd.github+json' }, cache: 'no-store' }); if (!r.ok) return;
    const rel = await r.json(), v = String(rel.tag_name ?? '').replace(/^v/, ''); if (!/^\d+\.\d+\.\d+$/.test(v) || !newer(v, have)) return;
    const file = rel.assets?.find((a) => a.name === NAME && a.state === 'uploaded'), want = /^sha256:([0-9a-f]{64})$/.exec(file?.digest ?? '')?.[1]; if (!want) return;
    say({ v, p: 0, ready: false, failed: false }); const d = await net.fetch(file.browser_download_url, { cache: 'no-store' }); if (!d.ok || !d.body) throw new Error('no download');
    const out = await fsp.open(part, 'w', 0o755), sum = createHash('sha256'); let size = 0;
    try { for await (const c of d.body) { sum.update(c); size += c.length; await out.write(c); const p = Math.floor(size / file.size * 50) / 50; if (p > state.p && p < 1) say({ p }); } await out.sync(); } finally { await out.close(); }
    if (size !== file.size || sum.digest('hex') !== want) throw new Error('the download does not match');
    await fsp.chmod(part, 0o755); await fsp.rename(part, me); have = v; say({ p: 1, ready: true }); // swapping the name is safe while the old file is running
  } catch (e) { console.error('update:', e.message); await fsp.rm(part, { force: true }).catch(() => {}); if (state.v && !state.ready) say(have === app.getVersion() ? { failed: true } : { v: have, p: 1, ready: true }); } finally { busy = false; }
};
// Starts the new file once this one has closed, so the two never share the save. The arguments are passed on as they came.
exports.restart = () => {
  const me = process.env.APPIMAGE; if (!me || !state.ready) return false; session.defaultSession.flushStorageData();
  const env = { ...process.env }, old = env.APPDIR; for (const k of ['APPIMAGE', 'APPDIR', 'ARGV0', 'OWD']) delete env[k]; if (old) for (const k in env) if (env[k].includes(old)) { env[k] = env[k].split(':').filter((p) => p && !p.startsWith(old)).join(':'); if (!env[k]) delete env[k]; } // the old file's own folders are gone by then
  const c = spawn('/bin/sh', ['-c', 'p=$1; shift; while kill -0 "$p" 2>/dev/null; do sleep .1; done; exec "$@"', 'sh', String(process.pid), me, ...process.argv.slice(1)], { cwd: path.dirname(me), env, detached: true, stdio: 'ignore' }); c.on('error', () => {}); c.on('spawn', () => { c.unref(); setTimeout(() => app.quit(), 400); }); return true;
};
