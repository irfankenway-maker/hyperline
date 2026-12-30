// Car against car. Every car is a rounded capsule in road space (sideways x, along y), so bodies glance off
// and roll round each other; there are no flat faces or square corners to catch on.
import * as THREE from 'three';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), P = new THREE.Vector3(), Q = { u: 0, w: 0 };

// closest points of two short segments through (0,0) and (x,y), pointing along a and b, half lengths p and q
function closest(x, y, ax, ay, p, bx, by, q) {
  const k = ax * bx + ay * by, da = x * ax + y * ay, db = x * bx + y * by, den = 1 - k * k;
  let u = den > 1e-4 ? clamp((da - k * db) / den, -p, p) : clamp(da, -p, p), w = clamp(u * k - db, -q, q); u = clamp(da + w * k, -p, p); Q.u = u; Q.w = w;
}

export class Contact {
  constructor(game) { this.g = game; this.quiet = 0; }
  // moves a car in road space and says how far it really got before a wall
  shift(c, x, y) {
    const T = this.g.world.track, lim = c.me ? T.wall - c.u.W / 2 : T.half - .6, to = clamp(c.lat + x, -Math.max(lim, Math.abs(c.lat)), Math.max(lim, Math.abs(c.lat))), dx = to - c.lat; c.lat = to;
    if (c.me) { const h = T.headAt(c.s), s = Math.sin(h), k = Math.cos(h); c.x += k * dx + s * y; c.z += s * dx - k * y; } else { c.s = (c.s + y + T.len) % T.len; c.prog += y; }
    return dx;
  }
  step(dt) {
    const g = this.g, T = g.world.track, C = g.cars; this.quiet -= dt;
    for (const c of C) { c.kx = (c.kx || 0) * Math.exp(-3.6 * dt); c.shove = Math.max(0, (c.shove || 0) - dt); if (!c.touch) c.jam = Math.max(0, (c.jam || 0) - dt * .7); c.touch = false; }
    for (let q = 0; q < 2; q++) for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) this.pair(C[i], C[j], dt, q);
  }
  pair(a, b, dt, pass) {
    const g = this.g, T = g.world.track; if (a.ghost || b.ghost || a.out || b.out || Math.abs(a.h - b.h) > 1.1) return;
    let y = b.s - a.s; if (y > T.len / 2) y -= T.len; else if (y < -T.len / 2) y += T.len; if (Math.abs(y) > 6) return; const x = b.lat - a.lat; if (Math.abs(x) > 4) return;
    const ha = T.headAt(a.s), hb = T.headAt(b.s), ya = clamp(wrap(a.yaw - ha), -.8, .8), yb = clamp(wrap(b.yaw - hb), -.8, .8), ra = a.u.W * .485, rb = b.u.W * .485, ax = Math.sin(ya), ay = Math.cos(ya), bx = Math.sin(yb), by = Math.cos(yb);
    closest(x, y, ax, ay, a.u.L / 2 - ra + .12, bx, by, b.u.L / 2 - rb + .12); let nx = x + bx * Q.w - ax * Q.u, ny = y + by * Q.w - ay * Q.u; const d = Math.hypot(nx, ny), pen = ra + rb - d; if (pen <= 0) return;
    if (a.over > 0 !== b.over > 0) { if (!pass) g.arcade.strike(a.over > 0 ? b : a, a.over > 0 ? a : b); return; }
    if (d > 1e-3) { nx /= d; ny /= d; } else { nx = 1; ny = 0; }
    const me = a.me ? a : b.me ? b : null, foe = me === a ? b : a; g.to(me); const live = me && !g.result;
    // nose to tail: always lean the push to one side, so nobody can sit square behind anybody
    if (Math.abs(nx) < .5) { let sd = Math.abs(x) > .25 ? Math.sign(x) : (me && Math.abs(me.steer) > .15 ? Math.sign(me.steer) * (me === a ? -1 : 1) : x < 0 ? -1 : 1); nx += sd * .42; const l = Math.hypot(nx, ny); nx /= l; ny /= l; }
    const ia = a.me ? .62 : 1, ib = b.me ? .62 : 1;
    // trade speed along the line of contact, with a little bounce
    const vx = (c, h) => (c.me ? Math.sin(wrap(c.dir - h)) * c.v : c.vl || 0) + c.kx, vy = (c, h) => (c.me ? Math.cos(wrap(c.dir - h)) * c.v : c.v), rel = (vx(b, hb) - vx(a, ha)) * nx + (vy(b, hb) - vy(a, ha)) * ny, side = Math.abs(nx) > .8, lim = g.real ? 3.5 : 7;
    if (rel < 0) { const J = -(g.real ? 1.1 : side ? 1.45 : 1.3) * rel / (ia + ib); for (const [c, k] of [[a, -J * ia], [b, J * ib]]) { c.kx = clamp(c.kx + nx * k, -lim, lim); c.v = Math.max(0, c.v + ny * k); if (!c.me) c.shove = .7; } }
    if (live && rel < -.6 && !pass) { const hit = -rel; if (this.quiet <= 0) { g.onEvent('rub', Math.max(1, hit)); this.quiet = .35; } g.rubT = .5; if (hit > 3) g.fx.shake = Math.max(g.fx.shake, clamp(hit / 22, .15, .6)); P.set((a.x + b.x) / 2, a.y + .5, (a.z + b.z) / 2); g.fx.sparks(P, Math.sin(me.dir) * me.v, -Math.cos(me.dir) * me.v, 0, 0, clamp(hit * 1.5, 3, 12) | 0); }
    // slide them apart, smoothly; whoever has room takes what the other cannot
    const p = Math.min(pen, .16), wa = ia / (ia + ib), la = this.shift(a, -nx * p * wa, -ny * p * wa), want = nx * p, got = this.shift(b, want + la, ny * p * (1 - wa)); if (Math.abs(got) < Math.abs(want + la) - 1e-4) this.shift(a, got - want - la, 0);
    if (pass) return; a.touch = b.touch = true; a.jam = (a.jam || 0) + dt; b.jam = (b.jam || 0) + dt;
    // a rival gives way: it makes room, and if the two stay together it pulls clear or drops back
    if (me) { const f = foe === b ? 1 : -1, room = T.half - 1.2, lead = f * y, to = me.lat + (f * x >= 0 ? 1 : -1) * 3.2; foe.offT = Math.abs(to) > room ? Math.sign(to) * room : to; foe.offK = 1; foe.part = foe.jam > .35 ? (lead > -.5 ? 1 : -1) : foe.part || 0; foe.partT = foe.jam > .35 ? 1.1 : foe.partT || 0; const into = Math.sin(wrap(me.dir - T.headAt(me.s))) * nx * f; if (side && into > 0) me.dir -= Math.sign(nx * f) * Math.min(into, 1.6 * dt); }
  }
}
