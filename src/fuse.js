// Steam shows one real controller twice: the device itself and its own copy, which presses the same button 8 to 45 ms later.
// Everything a player holds becomes one controller here, and the copy of a press is not a second press.
export const usable = (l) => { const a = l.filter((p) => p?.connected && p.buttons.length >= 10); return a.some((p) => p.mapping === 'standard') ? a.filter((p) => p.mapping === 'standard') : a; };
export class Fuse {
  constructor() { this.dev = new Map(); this.last = []; this.lean = ''; this.id = null; }
  // t in seconds. Buttons come back with `pressed` cleaned of copies and `value` as the strongest of them; axes as the strongest too
  read(list, t) {
    for (const id of this.dev.keys()) if (!list.some((p) => p.index === id)) this.dev.delete(id);
    const buttons = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes = [0, 0, 0, 0];
    for (const p of list) { let d = this.dev.get(p.index); if (!d) this.dev.set(p.index, (d = { down: [], copy: [] }));
      for (let i = 0; i < 17; i++) { const b = p.buttons[i], on = !!b && (b.pressed || b.value > .5), l = this.last[i]; if (on && !d.down[i]) { d.copy[i] = !!l && l.id !== p.index && t - l.t < .4; if (!d.copy[i]) { this.last[i] = { id: p.index, t }; this.id = p.index; } } d.down[i] = on; const o = buttons[i]; o.pressed ||= on && !d.copy[i]; o.value = Math.max(o.value, b?.value || (b?.pressed ? 1 : 0)); }
      for (let i = 0; i < 4; i++) { const a = p.axes[i] || 0; if (Math.abs(a) > Math.abs(axes[i])) axes[i] = a; } }
    return { buttons, axes };
  }
  // the direction for a menu: the arrows, or the left stick, which counts when it is pushed well over and again only after it has come back
  way(g) {
    const b = g.buttons, [x, y] = g.axes, m = Math.max(Math.abs(x), Math.abs(y)); if (this.lean ? m < .35 : m > .62) this.lean = this.lean ? '' : Math.abs(x) > Math.abs(y) ? (x > 0 ? 'r' : 'l') : y > 0 ? 'd' : 'u';
    return b[12].pressed ? 'u' : b[13].pressed ? 'd' : b[14].pressed ? 'l' : b[15].pressed ? 'r' : this.lean;
  }
}
