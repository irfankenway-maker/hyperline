// Two players, two controllers. Who holds which one is settled by pressing a button, never by the order in which the system lists them:
// one real controller can show up twice (the device itself and Steam's copy of it), and it can come back under another number after a pause.
import { binds } from './binds.js';
import { settings } from './settings.js';
const DZ = .14, dead = (v) => Math.abs(v) < DZ ? 0 : (v - Math.sign(v) * DZ) / (1 - DZ), keys = new Set();
addEventListener('keydown', (e) => keys.add(e.code)); addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
// each half of a keyboard counts as a controller too
const HALF = [{ l: 'KeyA', r: 'KeyD', 7: ['KeyW'], 6: ['KeyS'], 0: ['Space'], 1: ['KeyX'], 2: ['KeyZ'], 3: ['KeyC'], 4: ['KeyQ'], 5: ['KeyE'], 12: ['KeyW'], 13: ['KeyS'], 14: ['KeyA'], 15: ['KeyD'], 9: ['Escape'] }, { l: 'ArrowLeft', r: 'ArrowRight', 7: ['ArrowUp'], 6: ['ArrowDown'], 0: ['Enter', 'NumpadEnter'], 1: ['Backspace'], 2: ['Comma'], 3: ['Period'], 4: ['Slash'], 5: ['ShiftRight'], 12: ['ArrowUp'], 13: ['ArrowDown'], 14: ['ArrowLeft'], 15: ['ArrowRight'] }];
const board = () => HALF.map((h, i) => ({ index: `k${i}`, board: true, connected: true, axes: [(keys.has(h.r) ? 1 : 0) - (keys.has(h.l) ? 1 : 0), 0, 0, 0], buttons: Array.from({ length: 17 }, (_, b) => { const on = !!h[b]?.some((k) => keys.has(k)); return { pressed: on, value: +on }; }) }));
const fresh = () => ({ x: 0, gas: 1, press: 1, brake: false, nitro: false, item: false, horn: false, own: false });
const chair = () => ({ pads: [], input: fresh(), was: [], now: [], rep: 0, dir: '', held: true });
export class Pads {
  constructor(list = () => [...(navigator.getGamepads?.() ?? [])]) { this.list = list; this.seat = [chair(), chair()]; this.down = new Map(); this.edge = new Map(); this.t = 0; this.wait = null; }
  clear() { this.seat = [chair(), chair()]; this.wait = null; }
  leave(i) { this.seat[i].pads = []; }
  owner(id) { return this.seat.findIndex((s) => s.pads.includes(id)); }
  get full() { return this.seat.every((s) => s.pads.length); }
  // call once a picture. Returns the seats that were taken or lost just now
  step(dt) {
    this.t += dt; const P = (this.now = [...this.list().filter((p) => p?.connected && p.buttons.length >= 10), ...board()]), on = new Map(P.map((p) => [p.index, p.buttons.some((b) => b.pressed || b.value > .5)])), news = [];
    this.seat.forEach((s, i) => { const had = s.pads.length; s.pads = s.pads.filter((id) => on.has(id)); if (had && !s.pads.length) news.push({ lost: i }); });
    for (const [id, d] of on) { if (d && !this.down.get(id)) this.edge.set(id, this.t); if (!on.has(id)) this.edge.delete(id); }
    // two entries of one controller always have something pressed at the same moments. If they stop agreeing they are two controllers after all
    for (const s of this.seat) { if (s.pads.length < 2) { s.odd = 0; continue; } const a = on.get(s.pads[0]), b = s.pads.find((id) => on.get(id) !== a); s.odd = b === undefined ? 0 : (s.odd || 0) + dt; if (s.odd > .3) { const out = on.get(s.pads[0]) ? s.pads.filter((id) => !on.get(id)) : s.pads.filter((id) => on.get(id)); s.pads = s.pads.filter((id) => !out.includes(id)); s.odd = 0; } }
    const just = (id) => this.t - (this.edge.get(id) ?? -9) < .16 && !String(id).startsWith('k');
    for (const [id, d] of on) { if (!d || this.down.get(id) || this.owner(id) >= 0) continue;
      const twin = just(id) ? this.seat.find((s) => s.pads.some((q) => just(q) && this.edge.get(q) > this.from(s))) : null; if (twin) { twin.pads.push(id); continue; }
      if (!this.wait) { const i = this.seat.findIndex((s) => !s.pads.length); if (i >= 0) this.wait = { i, t: .13, ids: [id] }; } else if (just(id) && !this.wait.ids[0].toString().startsWith('k')) this.wait.ids.push(id); }
    if (this.wait && (this.wait.t -= dt) <= 0) { const w = this.wait, s = this.seat[w.i]; this.wait = null; s.pads = w.ids.filter((id) => on.has(id) && this.owner(id) < 0); s.since = this.t; s.held = true; s.odd = 0; if (s.pads.length) news.push({ took: w.i }); }
    this.down = on; return news;
  }
  from(s) { return s.since ?? 0; }
  mine(i) { return this.now?.filter((p) => this.seat[i].pads.includes(p.index)) ?? []; }
  val(i, b) { let v = 0; for (const p of this.mine(i)) v = Math.max(v, p.buttons[b]?.value || +!!p.buttons[b]?.pressed || 0); return v; }
  // menus: what was pressed just now, with a direction that repeats while it is held
  menu(i, dt) {
    const s = this.seat[i], P = this.mine(i); s.was = s.now; s.now = Array.from({ length: 17 }, (_, b) => this.val(i, b) > .5); if (s.held) { s.was = s.now.map(() => true); if (!s.now.some(Boolean)) s.held = false; } let x = 0, y = 0; for (const p of P) { x = Math.abs(p.axes[0] || 0) > Math.abs(x) ? p.axes[0] : x; y = Math.abs(p.axes[1] || 0) > Math.abs(y) ? p.axes[1] : y; }
    const d = s.held ? '' : s.now[14] || x < -.55 ? 'l' : s.now[15] || x > .55 ? 'r' : s.now[12] || y < -.55 ? 'u' : s.now[13] || y > .55 ? 'd' : ''; let go = ''; if (d && d !== s.dir) { go = d; s.rep = .36; } else if (d && (s.rep -= dt) <= 0) { go = d; s.rep = .13; } s.dir = d; return { hit: (b) => s.now[b] && !s.was[b], dir: go };
  }
  // racing: the same layout as for one player
  read(i, own) {
    const s = this.seat[i], n = s.input, P = this.mine(i), raw = (p, id) => id[0] === 'b' ? p.buttons[+id.slice(1)]?.value || +!!p.buttons[+id.slice(1)]?.pressed || 0 : Math.max(0, dead(p.axes[+id[1]] || 0) * (id[2] === '-' ? -1 : 1)), amt = (a) => { let v = 0; for (const p of P) for (const id of binds[a]) v = Math.max(v, raw(p, id)); return v; };
    if (s.held && !P.some((p) => p.buttons.some((b, k) => k < 4 && b.pressed))) s.held = false; const free = !s.held, x = Math.max(-1, Math.min(1, (amt('right') - amt('left')) * settings.sens)), g = amt('gas'), d = amt('drift');
    n.x = Math.sign(x) * Math.abs(x) ** 1.35; n.own = own; n.gas = own ? (g > .06 ? Math.min(1, g * 1.15) : 0) : 1; n.press = Math.min(1, d * 1.1); n.brake = free && d > (settings.style === 'arcade' ? .2 : .05); n.nitro = free && amt('nitro') > .5; n.item = free && amt('item') > .5; n.horn = free && amt('horn') > .5; const p = amt('pause') > .5, hit = p && !s.pw; s.pw = p; return hit;
  }
  hold(i) { this.seat[i].held = true; this.seat[i].pw = true; }
  rumble(i, t) { if (!settings.buzz) return; const k = Math.min(1, .25 + t / 110); for (const p of this.mine(i)) p.vibrationActuator?.playEffect?.('dual-rumble', { duration: Math.max(60, t * 1.6), strongMagnitude: t < 15 ? 0 : k, weakMagnitude: Math.min(1, k * .8) }).catch(() => {}); }
}
