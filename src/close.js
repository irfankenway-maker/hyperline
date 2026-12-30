// Close racing, for Free Play and split screen: the field keeps the company of whoever is driving, fast or slow.
// Every rival gets a place to be, some metres ahead or behind, that keeps wandering, so cars pass and get passed all race long.
// Nobody jumps anywhere: a rival only ever drives a little quicker or slower than the player has been going lately.
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
export const isClose = (ev, free, two) => (free || two) && ev.kind !== 'time' && ev.kind !== 'drift';
export class Close {
  constructor(g, foes, len) {
    this.g = g; this.len = len; this.T = g.world.track; this.home = g.players.map((p) => ({ p, k: .7, i: 0, ph: Math.random() * 6.3 }));
    const n = this.home.length; foes.forEach((c, j) => { const m = foes.length / n, slot = (Math.floor(j / n) + .5) / m - .5; Object.assign(c, { pack: this.home[j % n], base: -slot * (n > 1 ? 70 : 104), amp: 7 + Math.random() * 6, w1: .1 + Math.random() * .08, p1: Math.random() * 6.3, band: 1 }); });
    this.foes = foes;
  }
  step(dt) {
    const { g, T, len } = this, t = g.time;
    for (const h of this.home) {
      const p = h.p, ref = this.foes[0]; if (p.done || p.out) continue;
      const q = clamp(p.v / Math.max(9, T.val(ref.safe, p.s)), .25, 1.35); h.k += (q - h.k) * (1 - Math.exp(-dt / (t < 8 ? 2 : 5)));
      h.left = len - p.prog; let e = 0, m = 0;
      // the whole pack breathes too, so the lead comes and goes. At first it is up the road, on the last stretch it is anybody's
      const lead = 30 * clamp(1 - t / 24, 0, 1) + 10 * Math.sin(t * .1 + h.ph), last = clamp(1 - h.left / 1100, 0, 1);
      for (const c of this.foes) {
        if (c.pack !== h || c.done || c.out) continue; const want = lerp(c.base + lead + c.amp * Math.sin(t * c.w1 + c.p1), c.base * .5 - 24, last), err = want - (c.prog - p.prog); e += clamp(err, -40, 40); m++;
        const dv = g.real ? clamp(err * .13, -7, 6.5) : clamp(err * .22, -16, 16); c.band = clamp(h.k + h.i + dv / Math.max(16, T.val(c.safe, c.s)), .32, 1.3);
      }
      if (m && t > 4) h.i = clamp(h.i + e / m * .0011 * dt, -.18, .3);
    }
  }
}
