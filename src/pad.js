// Controllers and keyboard in the menus: a highlight you move with the stick or d-pad, plus the race buttons.
// The Steam Deck, Xbox and PlayStation pads all arrive with the browser's "standard" button order.
import { binds } from './binds.js';
import { settings } from './settings.js';
import { two } from './two.js';
const $ = (id) => document.getElementById(id), DZ = .14;
export const app = location.protocol === 'app:'; // the downloadable version
export const pad = { on: false, x: 0, gas: 0, brake: false, press: 1, nitro: false, item: false, horn: false, rx: 0, id: null };
let hooks = {}, prev = [], rep = 0, dir = '', mem = '', seen = '', since = 0, rest = true, cap = null, pWas = false;
export const navOn = (v) => { if (pad.on === v) return; pad.on = v; document.body.classList.toggle('nav', v); if (!v) { document.activeElement?.blur?.(); mem = ''; } hooks.mode?.(v); };
export function initPad(h) {
  hooks = h; document.body.classList.toggle('app', app); if (app) navOn(true);
  addEventListener('pointerdown', () => navOn(false), true); addEventListener('mousemove', (e) => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) document.body.classList.add('mouse'); });
  addEventListener('gamepaddisconnected', (e) => { if (two.on || e.gamepad?.index !== pad.id) return; clear(); pad.id = null; hooks.lost?.(); });
  addEventListener('keydown', (e) => { const d = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r' }[e.code]; if (hooks.state() === 'play' || hooks.state() === 'duo') return; if (hooks.state() === 'notes' && /^Page(Up|Down)$/.test(e.code)) { e.preventDefault(); hooks.scroll(e.code === 'PageDown' ? 200 : -200); } else if (d) { e.preventDefault(); navOn(true); settle(); if (ready()) move(d); } else if (e.code === 'Escape' && !e.repeat && ready()) hooks.back(); else if (e.code === 'Enter' && pad.on) { e.preventDefault(); if (!e.repeat && ready()) press(); } });
}
const clear = () => { Object.assign(pad, { x: 0, gas: 0, brake: false, nitro: false, item: false, horn: false, rx: 0 }); prev = []; dir = ''; };
const ready = () => $('boot').className === 'off' && performance.now() - since > (hooks.state() === 'end' ? 900 : 120);
const dead = (v) => Math.abs(v) < DZ ? 0 : (v - Math.sign(v) * DZ) / (1 - DZ);
// Steam can list more than one controller, some of them silent: follow whichever one was pressed last.
function find() { let g = null, now = null; for (const p of navigator.getGamepads?.() ?? []) { if (!p?.connected || p.buttons.length < 10) continue; if (p.index === pad.id) now = p; else if (p.buttons.some((b) => b.pressed)) return p; if (!g || (g.mapping !== 'standard' && p.mapping === 'standard')) g = p; } return now ?? g; }

// ---- which button is lit
const key = (e) => e.id ? `#${e.id}` : ['c', 'u', 'part', 'p', 'l', 'i', 'a', 'tab', 'n'].filter((k) => e.dataset[k] !== undefined).map((k) => `[data-${k}="${e.dataset[k]}"]`)[0] ?? '';
const items = () => [...$(hooks.state()).querySelectorAll('button,input')].filter((e) => !e.disabled && !e.classList.contains('back') && e.offsetParent);
const FIRST = { menu: ['#go'], career: ['#launch'], garage: ['#rack .on', '#rack button, #rack input'], pause: ['#resume'], layout: ['#k-gas-0'], wipe: ['#wipeNo'], notes: ['#nlist .on'], end: ['#next'] };
export function light(e) { if (!e) return; mem = key(e); e.focus({ preventScroll: false }); }
function settle() { // screens redraw themselves, so put the highlight back where it was
  const s = hooks.state(); if (s !== seen) { seen = s; since = performance.now(); mem = ''; } if (s === 'play' || !pad.on) return; const S = $(s), a = document.activeElement; if (a && S.contains(a) && a.offsetParent && !a.disabled && a !== S) return;
  const ok = (q) => { const e = q && S.querySelector(q); return e && !e.disabled && e.offsetParent ? e : null; }; light(ok(mem) ?? FIRST[s].map(ok).find(Boolean) ?? items()[0]);
}
function move(d) {
  if (hooks.state() === 'notes' && (d === 'l' || d === 'r')) return hooks.scroll(d === 'r' ? 90 : -90);
  const a = document.activeElement, L = items(); if (!L.includes(a)) return settle(); if (a.type === 'range' && (d === 'l' || d === 'r')) { a[d === 'r' ? 'stepUp' : 'stepDown'](); a.dispatchEvent(new Event('input', { bubbles: true })); return; }
  const box = (e) => (e.type === 'checkbox' || e.type === 'range' ? e.closest('label') : e).getBoundingClientRect(), p = box(a), v = d === 'u' || d === 'd', s = d === 'd' || d === 'r' ? 1 : -1; let best = null, m = 1e9;
  for (const e of L) { if (e === a) continue; const q = box(e), R = e.closest('#rack,#areas,#nlist,#list'); if (R && !R.contains(a)) { const w = R.getBoundingClientRect(), x = (q.left + q.right) / 2, y = (q.top + q.bottom) / 2; if (x < w.left || x > w.right || y < w.top || y > w.bottom) continue; } /* scrolled out of sight */ const main = v ? ((q.top + q.bottom) - (p.top + p.bottom)) / 2 * s : ((q.left + q.right) - (p.left + p.right)) / 2 * s; if (main < 6) continue; const gap = v ? Math.max(0, q.left - p.right, p.left - q.right) : Math.max(0, q.top - p.bottom, p.top - q.bottom), off = Math.abs(v ? q.left - p.left : (q.top + q.bottom - p.top - p.bottom) / 2); const c = main + gap * 3 + off * .25 + (!v && gap > 0 ? 150 : 0); /* sideways stays in its row if it can */ if (c < m) { m = c; best = e; } }
  if (best) { light(best); hooks.moved(best); settle(); }
}
function press() { const e = document.activeElement; if (!e || !$(hooks.state()).contains(e)) return settle(); if (!hooks.press(e)) e.click(); settle(); }
export function rumble(p) { const g = pad.id !== null && navigator.getGamepads()[pad.id]; if (!g || !pad.on) return; const t = Array.isArray(p) ? p.reduce((a, b) => a + b) : p, k = Math.min(1, .25 + t / 110); g.vibrationActuator?.playEffect?.('dual-rumble', { duration: Math.max(60, t * 1.6), strongMagnitude: t < 15 ? 0 : k, weakMagnitude: Math.min(1, k * .8) }).catch(() => {}); }

// the control layout screen asks for the next button pressed or stick moved; nothing for six seconds cancels
export const listen = (fn) => { cap = { fn, armed: false, t: 6 }; }, stopListening = () => { cap = null; };
const live = new Set(); export const pressed = () => live;
export function pollPad(dt) {
  if (two.on && (hooks.state() === 'play' || hooks.state() === 'duo')) { rest = true; pWas = true; dir = 'u'; prev = find()?.buttons.map(() => true) ?? []; return; }   // both players speak for themselves, see duo.js
  const g = find(); live.clear(); if (cap && (cap.t -= dt) <= 0) { const f = cap.fn; cap = null; f(null); } if (!g) { settle(); return; } if (pad.id !== g.index) { pad.id = g.index; prev = []; }
  const b = g.buttons, val = (i) => b[i]?.value || (b[i]?.pressed ? 1 : 0), dn = (i) => !!b[i]?.pressed, hit = (i) => dn(i) && !prev[i], ax = g.axes; const lx = dead(ax[0] || 0), ly = dead(ax[1] || 0);
  if (!pad.on && (b.some((q, i) => q.pressed && !prev[i]) || Math.abs(lx) > .4 || Math.abs(ly) > .4)) { navOn(true); }
  if (pad.on && b.some((q, i) => q.pressed && !prev[i])) { hooks.wake(); document.body.classList.remove('mouse'); }
  settle(); const s = hooks.state(), raw = (id) => id[0] === 'b' ? (rest && (id === 'b0' || id === 'b1') ? 0 : val(+id.slice(1))) : Math.max(0, dead(ax[+id[1]] || 0) * (id[2] === '-' ? -1 : 1)), amt = (a) => Math.max(...binds[a].map(raw)), on = (a, k = .5) => amt(a) > k;
  if (s === 'layout') { b.forEach((q, i) => val(i) > .5 && live.add(`b${i}`)); for (let i = 0; i < 4; i++) { const v = dead(ax[i] || 0); if (Math.abs(v) > .55) live.add(`a${i}${v < 0 ? '-' : '+'}`); } }
  if (s !== 'layout') cap = null; else if (cap) { if (!live.size) cap.armed = true; else if (cap.armed) { const f = cap.fn; cap = null; dir = 'x'; f([...live][0]); } prev = b.map((q) => q.pressed); return; }
  if (dir === 'x') { if (live.size) { prev = b.map((q) => q.pressed); return; } dir = ''; }
  if (s === 'play') {
    // a button held while leaving a menu must be let go before it counts
    if (rest) { if (!dn(0) && !dn(1)) rest = false; }
    const gas = amt('gas'), p = on('pause'); pad.x = amt('right') - amt('left'); pad.gas = gas > .06 ? Math.min(1, gas * 1.15) : 0; pad.press = Math.min(1, amt('drift') * 1.1); pad.brake = on('drift', settings.style === 'arcade' ? .2 : .05); pad.nitro = on('nitro'); pad.item = on('item'); pad.horn = on('horn'); if (p && !pWas) hooks.start(); pWas = p;
  } else {
    rest = true; pWas = true; pad.x = pad.gas = 0; pad.brake = pad.nitro = pad.item = pad.horn = false; pad.rx = dead(ax[2] || 0); if (s === 'notes' && ax[3]) hooks.scroll(Math.sign(dead(ax[3])) * Math.ceil(Math.abs(dead(ax[3])) * dt * 700));
    const d = dn(12) ? 'u' : dn(13) ? 'd' : dn(14) ? 'l' : dn(15) ? 'r' : Math.max(Math.abs(lx), Math.abs(ly)) > .5 ? (Math.abs(lx) > Math.abs(ly) ? (lx > 0 ? 'r' : 'l') : ly > 0 ? 'd' : 'u') : '';
    if (ready()) { if (d && d !== dir) { rep = .38; move(d); } else if (d && (rep -= dt) <= 0) { rep = .11; move(d); } if (hit(0)) press(); else if (hit(1)) hooks.back(); else if (hit(9)) hooks.start(); else if (hit(4)) hooks.tab(-1); else if (hit(5)) hooks.tab(1); else if (hit(2)) hooks.alt?.(); } dir = d;
  }
  prev = b.map((q) => q.pressed);
}
