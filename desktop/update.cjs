// Keeps the game up to date. After opening, it looks at the game's public GitHub releases; a newer file is
// downloaded in the background, checked, and put in place of this one, so the Steam shortcut and saves stay as they are.
// The new version starts the next time the game is opened. With no internet, or a folder it cannot write to, nothing happens.
const { app, net } = require('electron');
const fsp = require('node:fs/promises'), path = require('node:path'), { createHash } = require('node:crypto');
const NAME = 'Hyperline-SteamDeck.AppImage', LATEST = process.env.HYPERLINE_UPDATES || 'https://api.github.com/repos/irfankenway-maker/hyperline/releases/latest';
const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
exports.update = async (done) => {
  const me = process.env.APPIMAGE; if (!me) return; const part = path.join(path.dirname(me), `.${path.basename(me)}.part`);
  try {
    await fsp.rm(part, { force: true });
    const r = await net.fetch(LATEST, { headers: { accept: 'application/vnd.github+json' }, cache: 'no-store' }); if (!r.ok) return;
    const rel = await r.json(), v = String(rel.tag_name ?? '').replace(/^v/, ''); if (!/^\d+\.\d+\.\d+$/.test(v) || !newer(v, app.getVersion())) return;
    const file = rel.assets?.find((a) => a.name === NAME && a.state === 'uploaded'), want = /^sha256:([0-9a-f]{64})$/.exec(file?.digest ?? '')?.[1]; if (!want) return;
    const d = await net.fetch(file.browser_download_url, { cache: 'no-store' }); if (!d.ok || !d.body) return;
    const out = await fsp.open(part, 'w', 0o755), sum = createHash('sha256'); let size = 0;
    try { for await (const c of d.body) { sum.update(c); size += c.length; await out.write(c); } await out.sync(); } finally { await out.close(); }
    if (size !== file.size || sum.digest('hex') !== want) throw new Error('the download does not match');
    await fsp.chmod(part, 0o755); await fsp.rename(part, me); done(v); // swapping the name is safe while the old file is running
  } catch (e) { console.error('update:', e.message); await fsp.rm(part, { force: true }).catch(() => {}); }
};
