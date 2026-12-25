// The frame limit, and what the game reads from the clock. No drawing, tested in node.
export const LIMITS = [30, 45, 60, 90, 120];
const N = 48, HEAR = 16, TRY = 74, near = (r) => { const k = [30, 36, 40, 45, 48, 50, 60, 72, 75, 80, 90, 120].reduce((a, b) => (Math.abs(r / b - 1) < Math.abs(r / a - 1) ? b : a)); return Math.abs(r / k - 1) < 0.045 ? k : 0; }, at = (L, k) => L[Math.min(L.length - 1, Math.floor(L.length * k))];
// Which of the screen's refreshes should be drawn. Always every one, every second one, every third one and so on: a picture that stands for one refresh and the next
// for two looks like stutter, however many there are. So 60 on a 90 Hz screen is an even 45, and 60 on a 72 or 75 Hz screen simply every refresh.
export const evenly = (hz, limit) => { const r = hz / limit; if (r < 1.3) return 1; const n = Math.ceil(r - 0.08); return hz / n < 28 ? n - 1 : n; }; // never as few as 24
const SLOWEST = 1000 / 48; // no refresh is believed to be longer: a page that is slow for a moment looks just like a slow screen
export class Pace {
  // seek: whether a limiter outside the game may be there (on a Deck). Phones slow their whole refresh instead, and a slow phone must not be taken for a limiter.
  constructor(seek = true) { this.seek = seek; this.tick = 0; this.dull = false; this.rate = 0; this.prev = 0; this.last = -1e9; this.n = 1; this.mean = 0; this.owed = 0; this.panel = 0; this.lim = 0; this.dry = 0; this.half = 0; this.loads = []; this.few = []; this.try = 0; this.spill = 0; this.best = 1e3; this.vain = this.idle = 0; this.left = false; this.full = []; this.ask(); }
  // hz: what the screen itself really does, when somebody can tell (the Steam Deck's window can). lim: the number on the limiter; it may be an old one, so it only means: look. The browser there goes on believing in 90 after the Deck's limiter has turned the screen down to 60.
  told(hz, lim = 0) { hz = hz > 20 && hz < 400 ? hz : 0; if (hz === this.panel && lim === this.lim) return; this.panel = hz; this.lim = lim; this.tries = this.cap = this.next = 0; this.again = 1e12; this.calm = 12e3; if (this.tick) this.look(); }
  // Listen how the screen beats. A beat that is already known goes on being used meanwhile.
  ask() { this.hear = HEAR; this.try = this.cap = this.next = this.prev = this.tries = 0; this.again = 1e12; this.calm = 12e3; this.gaps = []; }
  // After a pause or a loading screen: go on at the known beat at once, and where only looking can tell, look again a little later.
  wake() { this.prev = this.next = this.idle = 0; this.gaps = []; if (this.try) this.look(); else if (this.seek && !this.panel) this.again = Math.min(this.again, -2500); }
  // Is there a limiter to look for? With the screen's real rate known, only when the number on the limiter is lower still.
  get may() { return this.seek && (!this.panel || (this.lim > 9 && this.lim < this.panel * 0.97)); }
  look() { this.try = this.may ? TRY : 0; this.gaps = []; }
  // With the row of waiting pictures full, the browser's refreshes come as slowly as the screen takes pictures, and the row would stay full: some 50 ms of delay for good. So where a limiter may be, a beat slower than
  // the quickest one ever heard is only believed after pictures were left out for it.
  beat(q) { const was = this.tick; this.dull = q > SLOWEST * 1.01; this.tick = Math.min(q, SLOWEST); this.best = Math.min(this.best, this.tick); if (this.row && this.tick > Math.min(12, this.best * 1.15)) this.spill = 4; else if (this.row && this.tick < was * 0.9 && this.real < 990 / this.tick) this.spill = 3; }
  // Whether pictures can wait in a row at all: not where the screen is known to keep up with the browser and has no lower limit.
  get row() { return this.seek && !(this.panel > 970 / this.best && !this.may); }
  // Every how many of the screen's refreshes. 60 on an 80 Hz screen that the browser takes for 90: every second one can't be hit from here, so every one.
  every(limit) { const r = this.real, n = evenly(r, limit); if (n < 2 || !this.tick || r > 970 / this.tick) return n; const k = (n * 1000) / this.tick / r; return Math.abs(k - Math.round(k)) > 0.06 && r / limit < 1.9 ? 1 : n; }
  // How many pictures a second there are places for.
  get real() { const b = this.tick ? 1000 / this.tick : 0, r = Math.min(this.panel || 1e3, this.cap || 1e3); return r < b * 0.97 || (this.dull && r < 1e3) ? r : b; }
  // The refreshes of the last moment: their usual gap, and how many really arrive.
  heard() { const q = this.gaps.slice().sort((a, b) => a - b), m = q.reduce((a, b) => a + b, 0) / q.length; this.gaps = []; return q.length ? [at(q, 0.3), 1000 / m, at(q, 0.9) / at(q, 0.1)] : [this.tick || 1000 / 60, 0, 1]; }
  // Fewer pictures come through than the screen and the game could show: a limiter outside. p, q: how many came through in the first and in the second half of a look, busy: ms of the processor for one, which keeps the next refresh waiting; chip: ms of the graphics chip, which works on beside it.
  // A page that is busy for a second looks much the same, so: where the Deck tells its limit only that number counts; elsewhere both halves must agree, the game itself must have been quick, and it looks again later.
  outside(p, q, busy, chip) { if (this.panel) return Math.abs(q / this.lim - 1) < 0.04 ? this.lim : 0; const k = near((p + q) / 2), T = this.tick; return !this.dull && p > 9 && q > 9 && Math.abs(p / q - 1) < 0.04 && q < (1000 / Math.max(1, Math.ceil((busy * 1.06) / T)) / T) * 0.93 && q < 970 / Math.max(1, chip * 1.06) && Math.abs(q / k - 1) < 0.03 ? k : 0; }
  // t: time of this refresh, in ms. busy, chip: ms the processor and the graphics chip need for one; chip 0: not known. True when a new picture is wanted.
  // Something outside (the Deck's limiter) can only be noticed while every refresh is drawn: leave some out and it has nothing to hold back. A game that then drew every second of 90 believed ones
  // gave 45 pictures to a screen doing 60, which is as uneven as it gets. So where that is possible it draws every refresh for a moment, and looks how many come through.
  wants(t, limit, { draws = true, busy = 0, chip = 0 } = {}) {
    if (!draws) { this.prev = 0; this.gaps = []; this.next = 0; if (t - this.last < 1000 / limit - 3) return false; this.last = t; return true; }
    const gap = this.prev ? t - this.prev : 0, yes = () => { this.last = t; return true; }; this.prev = t; if (gap > 2 && gap < 100) this.gaps.push(gap); if (this.again < 0) this.again = t - this.again;
    if (this.hear > 0 && --this.hear === 0) { this.beat(this.heard()[0]); this.mean ||= this.tick / 1000; this.look(); } if (!this.tick) return this.hear & 1 && gap < 40 ? false : yes();
    if (this.try > 0) {
      const from = TRY - 14; if (this.try === TRY) this.turn = this.cap ? 1 / this.cap : this.dull ? 0 : this.tick / 1000;
      if (--this.try === from) { this.gaps = []; this.loads = []; } else if (this.try === from >> 1) this.half = this.heard()[1]; if (this.try < from) this.loads.push(busy);
      if (this.try === 0) {
        const got = this.heard()[1], was = this.cap; this.rate = got; this.cap = this.outside(this.half, got, at(this.loads.sort((a, b) => a - b), 0.6), chip); if (!this.cap && was && !this.panel && got < was * 1.03) { this.cap = was; this.calm = 6e3; } /* fewer than the limiter lets through: only busy, it can still be there */ const sure = this.cap && (this.panel || this.cap === was);
        if (sure) this.calm = Math.min(this.calm * 2, 240e3); this.again = this.panel ? (this.cap || ++this.tries > 6 ? 1e12 : t + 2500 * this.tries) : this.cap || got < 930 / this.tick ? t + this.calm : 1e12;
        if (this.cap || (this.real < 990 / this.tick && got < 930 / this.tick)) { this.spill = 3; this.dry = t; } this.next = t; this.turn = Math.max(this.every(limit) / this.real, (this.dull ? 1 : 0.8) / (got || 60));
      }
      return yes();
    }
    const ms = this.tick, real = this.real, own = Math.abs((real * ms) / 1000 - 1) < 0.03; this.n = this.every(limit);
    if (this.spill) this.gaps = []; if (this.gaps.length >= (this.vain ? 24 : N)) { const [q, got, wide] = this.heard(); this.rate = got; if ((q < ms * 0.9 && got > 1080 / ms) || (this.dull && q < SLOWEST) || (q > ms * 1.15 && !this.dull && (this.n > 1 || !own || (chip && wide < 1.15 && Math.max(busy, chip) < ms * 0.9)))) { const own_ = Math.ceil((busy * 1.06) / ms) * ms; /* the game's own work */ if (q > ms && this.seek && own_ > ms && q < own_ * 1.1) this.vain = 0; else if (q > ms && this.row && this.vain < 3) { this.vain++; this.spill = 4; } else { this.vain = 0; this.beat(q); return yes(); } } else if (q < ms * 1.1) this.vain = 0; }
    if (t > this.again && (this.cap || this.n > 1 || this.panel || this.rate < 930 / ms)) { this.look(); this.again = 1e12; return yes(); } // was it really a limiter, or only a busy moment?
    if (this.dull && !this.panel && !this.cap) { this.n = 1; return t - this.last < 1000 / limit - 6 ? false : yes(); }
    const P = (1000 / real) * this.n, out = () => { this.dry = this.last = t; this.next = t + P; this.left = true; return false; }, less = () => this.spill > 0 && t - this.dry > 110 && this.spill--; // a picture that is due is left out: the row gets one shorter
    if (own) return this.n > 1 && t - this.last < (this.n - 0.4) * ms ? false : less() ? out() : yes();
    // The screen shows fewer than the browser believes: pictures at the screen's own beat, each on the nearest refresh. So the row of finished pictures that wait for the screen stays short; a long row is what makes the controls feel late.
    if (!this.next || t - this.next > P * 2) this.next = t; else if (t - this.next > ms) this.next = t - ms; /* never make up more than one refresh: it would only fill the row */ if (t < this.next - ms / 2) return false;
    if (less()) return out();
    if (gap > ms * 1.6 && gap < ms * 4) this.full.push(t); this.full = this.full.filter((x) => t - x < 400); if (this.full.length > 3 && t - this.dry > 4000 * 2 ** Math.min(6, this.idle)) { this.full = []; this.idle++; return out(); } // refreshes come late again and again: the row is full. If leaving one out does not help, it is their usual rhythm: more and more seldom
    this.next += P; return yes();
  }
  // How long a picture may take to be made, in seconds.
  want(limit) { return this.tick && !(this.dull && !this.panel) ? Math.max(1 / limit, this.n / this.real) : Math.max(1 / limit, 1 / 60); }
  // The clock reports 11, 22, 11, 22 ms while the pictures reach the eye evenly: whoever moves by those numbers jerks. This gives even steps that add up to the same time; a real hitch is passed on as it is.
  even(real) { const s = this.step(real); if (this.turn) { this.mean = this.turn; this.owed = this.turn = 0; this.few = []; } return s; } // a new beat counts from the next picture on
  step(real) {
    if (this.left) { this.left = false; if (real < 0.15) return real; } // it was held longer on purpose
    const R = this.few; R.push(real); if (R.length > 4) R.shift(); if (this.mean && R.length === 4 && (R.every((x) => x < this.mean * 0.86) || R.every((x) => x > this.mean * 1.16))) { this.mean = Math.min(0.1, (R[0] + R[1] + R[2] + R[3]) / 4); } else if (real < this.mean * 0.6 && R.length > 1 && R[R.length - 2] < this.mean * 0.6) this.mean = real; // another beat: follow at once, or the game would race or crawl
    if (!this.mean || real > this.mean * 2.6 || real > 0.1) { if (!this.mean || (this.odd = (this.odd || 0) + 1) > 2) this.mean = Math.min(real, 0.1); this.owed = 0; return real; } this.odd = 0;
    this.mean += (real - this.mean) * 0.04; this.owed += real - this.mean; const k = Math.max(-this.mean * 0.15, Math.min(this.mean * 0.15, this.owed * 0.06)); this.owed -= k; return this.mean + k;
  }
  get hz() { return this.dull && !this.panel ? 0 : near(this.real) || Math.round(this.real); } // 0: not known, or only this device is slow
  // The Deck's own limit, when it is lower than its screen and was not found to be an old number.
  get held() { return this.panel && this.may && !(this.tries > 6) ? this.lim : 0; }
  // What a limit really gives on this screen.
  gives(limit) { return this.hz ? Math.min(this.hz, Math.round(this.hz / this.every(limit))) : limit; }
}
// How sharp the picture may be. Fewer lines only when the graphics chip is what makes pictures late.
// Pictures also come late when the Deck's limiter or the phone holds them back, and then fewer lines cost sharpness and win nothing.
export class Sharp {
  constructor() { this.reset(); }
  reset() { this.slow = this.fine = 0; this.cap = 0; this.trial = null; this.ceil = 1e9; this.until = 0; this.fails = 0; this.good = 0; this.quiet ||= 0; }
  // A race starts or goes on: things are still being made ready, that says nothing about the graphics chip.
  wake(now) { this.quiet = now + 4000; }
  // gaps: seconds between the pictures of the last moment; chip: ms the graphics chip needs for one, 0 when the device doesn't tell. Gives the new number of lines.
  look({ gaps, chip, want, px, min, top, now, step = 20, work = 0 }) {
    if (now < this.quiet || (!chip && work > want * 700)) { this.slow = 0; const T = this.trial; this.trial = null; return T ? T.px : px; } // the processor is what takes long: fewer lines can't help
    const g = gaps.slice(1).map((x, i) => (x + gaps[i]) / 2).sort((a, b) => a - b) /* in pairs: 40 pictures on ticks of 60 come after 17, 33, 17, 33 ms and nothing is late */, mid = at(g, 0.5), hi = at(g, 0.85), mean = g.reduce((a, b) => a + b, 0) / g.length, to = (n) => Math.max(min, Math.min(top, Math.round(n / step) * step)); this.mid = mean;
    if (this.cap && mean < this.cap * 0.88) this.cap = 0; const W = Math.max(want, this.cap), late = mean > W * 1.1 || mid > W * 1.13 || hi > W * 1.6 || (chip > want * 970 && (mean > W * 1.05 || g.filter((x) => x > W * 1.4).length > g.length * 0.03)), some = !chip && !late && mean > W * 1.06;
    if (this.trial) { const T = this.trial; if (T.skip) { T.skip--; return px; } this.trial = null; if (mean > T.mean * 0.94) { this.cap = mean; this.slow = this.fine = 0; return T.px; } } // fewer lines did not help: they come back, and this is as fast as it gets here
    const heavy = chip ? chip > want * 850 : late; if (late && heavy) { this.slow++; this.fine = 0; } else if (some) { this.slow += 0.67; this.fine = 0; } else if (!late || chip < want * 600) { this.fine++; this.slow = 0; } else this.slow = 0;
    if (this.slow >= 2 && px > min) { this.slow = 0; const n = to(px * (chip && mean > want * 1.6 ? 0.72 : 0.86)); if (n === px) return px; this.ceil = Math.max(px, this.good + 1); this.fails++; this.until = now + Math.min(6e5, 45e3 * 2 ** this.fails); if (!chip) this.trial = { px, mean, skip: 1 }; return n; }
    if (this.fine >= 8) this.good = Math.max(this.good, px); if (this.fine >= 8 && px < top) { this.fine = 0; const n = to(px * 1.12); if (chip ? chip * (n / px) ** 2 < want * 850 : n < this.ceil || now > this.until) return n; }
    return px;
  }
}
