// Is there a newer version? On the web the page compares itself with version.json on the site; a reload brings the new one.
// The Steam Deck file downloads it by itself (desktop/update.cjs) and tells us when it is ready to start.
import { app } from './pad.js';
export const HERE = app ? new URLSearchParams(location.search).get('v') ?? '' : __VERSION__;
export const upd = { v: '', ready: false, p: 0, failed: false }; // v: the newer version, p: how much has arrived, 0 to 1
const newer = (a, b) => { const x = a.split('.'), y = b.split('.'); for (let i = 0; i < 3; i++) if (+x[i] !== +y[i]) return +x[i] > +y[i]; return false; };
let tell = () => {}, busy = false, seen = -1e9;
const take = (q) => { if (!q || !/^\d+\.\d+\.\d+$/.test(q.v ?? '') || !newer(q.v, HERE)) return; Object.assign(upd, { ready: false, p: 0, failed: false }, q); tell(); };
async function look() { if (busy || document.hidden || performance.now() - seen < 60e3) return; busy = true; seen = performance.now(); try { const r = await fetch('/version.json', { cache: 'no-store' }); if (r.ok) take({ v: (await r.json()).version, ready: true }); } catch {} busy = false; }
export function watchUpdates(fn) {
  tell = fn; if (app) { addEventListener('update', (e) => take(e.detail)); fetch('/update').then((r) => r.json()).then(take).catch(() => {}); return; }
  if (!import.meta.env.PROD) return; setTimeout(look, 1500); setInterval(look, 10 * 60e3); document.addEventListener('visibilitychange', look); addEventListener('online', look);
}
export const applyUpdate = () => (app ? fetch('/update', { method: 'POST' }).then((r) => { if (!r.ok) throw 0; }) : Promise.resolve(location.reload()));
