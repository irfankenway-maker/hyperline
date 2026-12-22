// Controllers and keyboard in the menus: a highlight you move with the stick or d-pad, plus the race buttons.
// The Steam Deck, Xbox and PlayStation pads all arrive with the browser's "standard" button order.
const $ = (id) => document.getElementById(id), DZ = .14;
export const app = location.protocol === 'app:'; // the downloadable version
export const pad = { on: false, x: 0, gas: 0, brake: false, nitro: false, item: false, horn: false, rx: 0, id: null };
let hooks = {}, prev = [], rep = 0, dir = '', mem = '', seen = '', since = 0, rest = true;
export const navOn = (v) => { if (pad.on === v) return; pad.on = v; document.body.classList.toggle('nav', v); if (!v) { document.activeElement?.blur?.(); mem = ''; } hooks.mode?.(v); };
export function initPad(h) {
  hooks = h; document.body.classList.toggle('app', app); if (app) navOn(true);
  addEventListener('pointerdown', () => navOn(false), true); addEventListener('mousemove', (e) => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) document.body.classList.add('mouse'); });
  addEventListener('gamepaddisconnected', (e) => { if (e.gamepad?.index !== pad.id) return; clear(); pad.id = null; hooks.lost?.(); });
  addEventListener('keydown', (e) => { const d = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r' }[e.code]; if (hooks.state() === 'play') return; if (d) { e.preventDefault(); navOn(true); settle(); if (ready()) move(d); } else if (e.code === 'Escape' && !e.repeat && ready()) hooks.back(); else if (e.code === 'Enter' && pad.on) { e.preventDefault(); if (!e.repeat && ready()) press(); } });
}
const clear = () => { Object.assign(pad, { x: 0, gas: 0, brake: false, nitro: false, item: false, horn: false, rx: 0 }); prev = []; dir = ''; };
const ready = () => $('boot').className === 'off' && performance.now() - since > (hooks.state() === 'end' ? 900 : 120);
const dead = (v) => Math.abs(v) < DZ ? 0 : (v - Math.sign(v) * DZ) / (1 - DZ);
// Steam can list more than one controller, some of them silent: follow whichever one was pressed last.
function find() { let g = null, now = null; for (const p of navigator.getGamepads?.() ?? []) { if (!p?.connected || p.buttons.length < 10) continue; if (p.index === pad.id) now = p; else if (p.buttons.some((b) => b.pressed)) return p; if (!g || (g.mapping !== 'standard' && p.mapping === 'standard')) g = p; } return now ?? g; }

// ---- which button is lit
const key = (e) => e.id ? `#${e.id}` : ['c', 'u', 'part', 'p', 'i', 'a', 'tab'].filter((k) => e.dataset[k] !== undefined).map((k) => `[data-${k}="${e.dataset[k]}"]`)[0] ?? '';
const items = () => [...$(hooks.state()).querySelectorAll('button,input')].filter((e) => !e.disabled && !e.classList.contains('back') && e.offsetParent);
const FIRST = { menu: ['#go'], career: ['#launch'], garage: ['#rack .on', '#rack button'], pause: ['#resume'], end: ['#next'] };
export function light(e) { if (!e) return; mem = key(e); e.focus({ preventScroll: false }); }
function settle() { // screens redraw themselves, so put the highlight back where it was
  const s = hooks.state(); if (s !== seen) { seen = s; since = performance.now(); mem = ''; } if (s === 'play' || !pad.on) return; const S = $(s), a = document.activeElement; if (a && S.contains(a) && a.offsetParent && !a.disabled && a !== S) return;
  const ok = (q) => { const e = q && S.querySelector(q); return e && !e.disabled && e.offsetParent ? e : null; }; light(ok(mem) ?? FIRST[s].map(ok).find(Boolean) ?? items()[0]);
}
function move(d) {
  const a = document.activeElement, L = items(); if (!L.includes(a)) return settle(); if (a.type === 'range' && (d === 'l' || d === 'r')) { a[d === 'r' ? 'stepUp' : 'stepDown'](); a.dispatchEvent(new Event('input', { bubbles: true })); return; }
  const box = (e) => (e.type === 'checkbox' || e.type === 'range' ? e.closest('label') : e).getBoundingClientRect(), p = box(a), v = d === 'u' || d === 'd', s = d === 'd' || d === 'r' ? 1 : -1; let best = null, m = 1e9;
  for (const e of L) { if (e === a) continue; const q = box(e), main = v ? ((q.top + q.bottom) - (p.top + p.bottom)) / 2 * s : ((q.left + q.right) - (p.left + p.right)) / 2 * s; if (main < 6) continue; const gap = v ? Math.max(0, q.left - p.right, p.left - q.right) : Math.max(0, q.top - p.bottom, p.top - q.bottom), off = Math.abs(v ? q.left - p.left : (q.top + q.bottom - p.top - p.bottom) / 2); const c = main + gap * 3 + off * .25; if (c < m) { m = c; best = e; } }
  if (best) { light(best); hooks.moved(best); settle(); }
}
function press() { const e = document.activeElement; if (!e || !$(hooks.state()).contains(e)) return settle(); if (!hooks.press(e)) e.click(); settle(); }
export function rumble(p) { const g = pad.id !== null && navigator.getGamepads()[pad.id]; if (!g || !pad.on) return; const t = Array.isArray(p) ? p.reduce((a, b) => a + b) : p, k = Math.min(1, .25 + t / 110); g.vibrationActuator?.playEffect?.('dual-rumble', { duration: Math.max(60, t * 1.6), strongMagnitude: t < 15 ? 0 : k, weakMagnitude: Math.min(1, k * .8) }).catch(() => {}); }

export function pollPad(dt) {
  const g = find(); if (!g) { settle(); return; } if (pad.id !== g.index) { pad.id = g.index; prev = []; }
  const b = g.buttons, val = (i) => b[i]?.value || (b[i]?.pressed ? 1 : 0), dn = (i) => !!b[i]?.pressed, hit = (i) => dn(i) && !prev[i], ax = g.axes; const lx = dead(ax[0] || 0), ly = dead(ax[1] || 0);
  if (!pad.on && (b.some((q, i) => q.pressed && !prev[i]) || Math.abs(lx) > .4 || Math.abs(ly) > .4)) { navOn(true); }
  if (pad.on && b.some((q, i) => q.pressed && !prev[i])) { hooks.wake(); document.body.classList.remove('mouse'); }
  settle(); const s = hooks.state(), tl = val(6), tr = val(7);
  if (s === 'play') {
    // a button held while leaving a menu must be let go before it counts
    if (rest) { if (!dn(0) && !dn(1)) rest = false; }
    pad.x = dn(14) ? -1 : dn(15) ? 1 : lx; pad.gas = tr > .06 ? Math.min(1, tr * 1.15) : 0; pad.brake = tl > .2 || (!rest && dn(1)); pad.nitro = (!rest && dn(0)) || dn(5); pad.item = dn(4) || dn(2); pad.horn = dn(3); if (hit(9)) hooks.start();
  } else {
    rest = true; pad.x = pad.gas = 0; pad.brake = pad.nitro = pad.item = pad.horn = false; pad.rx = dead(ax[2] || 0);
    const d = dn(12) ? 'u' : dn(13) ? 'd' : dn(14) ? 'l' : dn(15) ? 'r' : Math.max(Math.abs(lx), Math.abs(ly)) > .5 ? (Math.abs(lx) > Math.abs(ly) ? (lx > 0 ? 'r' : 'l') : ly > 0 ? 'd' : 'u') : '';
    if (ready()) { if (d && d !== dir) { rep = .38; move(d); } else if (d && (rep -= dt) <= 0) { rep = .11; move(d); } if (hit(0)) press(); else if (hit(1)) hooks.back(); else if (hit(9)) hooks.start(); else if (hit(4)) hooks.tab(-1); else if (hit(5)) hooks.tab(1); } dir = d;
  }
  prev = b.map((q) => q.pressed);
}
