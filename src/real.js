// The realistic style: a car with weight on four tyres that can only do so much at once, rivals that race cleanly,
// and marks for how well each bend was driven. The Arcade style never comes in here.
import * as THREE from 'three';
import { SPECS } from './specs.js';
import { input, settings, manualGas } from './input.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), lerp = (a, b, t) => a + (b - a) * t, ease = (k, dt) => 1 - Math.exp(-k * dt);
const A = new THREE.Vector3(), B = new THREE.Vector3(), L = {}, G = 9.81;

// ---- what each car is made of
const AWD = new Set(['impreza', 'gtr', 'r34', 'r8', 'huracan', 'aventador', 'revuelto', 'p918', 'chiron']), MID = new Set(['nsx', 'r8', 'huracan', 'f8', 'p1', 'm720s', 'fordgt', 'f40', 'aventador', 'revuelto', 'p918', 'senna', 'laferrari', 'chiron', 'jesko', 'gt3rs', 'gp']);
// turns the garage numbers into forces per kilo: grip and brakes in m/s2, engine in watts
export function physical(id, p, brakes = 0) {
  const g = p.lat / 26, lat = 15.2 * g ** .75, awd = AWD.has(id);
  return { ...p, id, lat, pw: 190 + (p.acc - 11.9) * 52, brake: 15.2 * g ** .55 * (1 + .035 * brakes), awd, front: MID.has(id) ? .43 : .51, top: p.top, pull: lat * (awd ? .80 : .63), hand: p.hand ?? 1, shift: id === 'gp' ? .06 : .15, wing: id === 'gp' ? 2.2 : 1 };
}
const AERO = .000034, aero = (v, w = 1) => 1 + AERO * w * v * v;
export const drag = (P, v) => P.pw / P.top ** 3 * v * v + .12;
export const pull = (P, v) => Math.min(P.pull, P.pw / Math.max(6, v)) - drag(P, v);
// a lap by the book: the time a tidy driver needs with this car
export function simulate(T, P, safe) { let v = 0, t = 0, d = 0; while (d < T.len) { const w = T.val(safe, d); v = v < w ? Math.min(w, v + Math.max(0, pull(P, v)) * .05) : Math.max(w, v - P.brake * .05); d += v * .05; t += .05; } return t; }

// ---- bends, for the marks
export function bends(T) { // the longest quiet stretch is where the list starts, so no bend is cut in two
  const n = T.n, hot = Array.from(T.k, (k) => Math.abs(k) > .0055), out = []; let at = 0; while (at < n && hot[at]) at++; let i = 0; while (i < n) { const q = (at + i) % n; if (!hot[q]) { i++; continue; } const sg = Math.sign(T.k[q]); let m = 0, gap = 0, end = 0, turn = 0; while (i + m < n && gap < 3) { const r = (at + i + m) % n, on = hot[r] && Math.sign(T.k[r]) === sg; gap = on ? 0 : gap + 1; if (on) { end = m; turn += Math.abs(T.k[r]) * T.step; } if (hot[r] && !on) break; m++; } if (turn > .35) out.push({ a: q, n: end + 1 }); i += Math.max(1, end + 1); }
  const id = new Int16Array(n).fill(-1); out.forEach((b, j) => { for (let q = 0; q < b.n; q++) id[(b.a + q) % n] = j; }); return { list: out, id };
}
function mark(g, c, dt) { // line and speed, side by side, for as long as the bend lasts
  const T = g.world.track, j = g.bends.id[c.i], m = (g.mk ??= { j: -1 }); if (j === m.j) { if (j >= 0) { m.t += dt; m.off += Math.abs(c.lat - T.val(T.line, c.s)) * dt; m.v += Math.min(1.04, c.v / Math.max(8, T.val(c.safe, c.s))) * dt; m.hit ||= g.hits > m.h0; } return; }
  if (m.j >= 0 && m.t > .5 && !g.result) { const off = m.off / m.t, v = m.v / m.t, score = m.hit ? 0 : Math.round(100 * clamp(.5 * clamp(1.12 - off / 5, 0, 1) + .5 * clamp((v - .62) / .32, 0, 1), 0, 1)); g.marks.push(score); g.points = Math.round(g.marks.reduce((a, b) => a + b, 0) / g.marks.length); if (score >= 88) { g.style += 60; g.crisp++; } g.onEvent('bend', { score, off, v }); }
  Object.assign(m, { j, t: 0, off: 0, v: 0, hit: false, h0: g.hits });
}

// ---- your car
// near the edge the helping hand takes back what points at the wall, so a clumsy moment is a wide line and not a crash
export const edge = (T, c, off) => { const sd = Math.sign(c.lat), out = off * sd; return out > 0 ? -sd * out * clamp((Math.abs(c.lat) - T.half + 3.4) / 2.6, 0, 1) * 4.5 : 0; };
// How quickly the front may come round. It is as much as the road ahead asks for and a bit more, never what the tyres could do at a push:
// a full stick on a straight changes lanes, in a bend it takes the bend. Both styles steer through here
export function reach(T, c, v, grip) { let k = 0; for (let d = -4; d < 12 + v * .7; d += 6) k = Math.max(k, Math.abs(T.val(T.k, c.s + d))); return Math.min(grip / Math.max(4, v), v * (k * 1.35 + .0014 + 6.5 / (v * v + 12))); }
function road(T, c) { T.locate(c.x, c.z, c.i, L); c.i = L.i; let ds = L.s - c.s; if (ds > T.len / 2) ds -= T.len; if (ds < -T.len / 2) ds += T.len; c.s = L.s; c.prog += ds; c.lat = L.lat; c.y = L.y; c.slope = L.slope; }
// what the front tyres give for what the wheel asks of them: all of it, then less and less, and a bit too much wheel gives a bit less turn
export const bite = (q) => q < .8 ? q : q < 1.2 ? .8 + (q - .8) * (1 - (q - .8) / .8) : Math.max(.88, 1 - (q - 1.2) * .3);
export function drive(g, c, dt) {
  const T = g.world.track, P = c.p, auto = !!g.result, easy = g.easy, tidy = easy || settings.stable; road(T, c); const v0 = Math.max(.01, c.v), off = wrap(c.dir - L.head);
  // hands and feet. Keys and thumbs are all or nothing, so they are eased in like a real pedal
  const look = 7 + v0 * .5, p = T.at(c.s + look, T.val(T.line, c.s + look), A), aim = wrap(Math.atan2(p.x - c.x, c.z - p.z) - c.dir) * 2 * v0 / look;
  // the tyres hold a little past the speed a bend is meant for, and braking hard takes a good part of that: brake first, then turn. Too fast, and the car runs wide.
  // With all the help on they hold far more, and the car stays on its line
  // running wide towards the wall, the steering help finds a little more grip: a late brake costs time and the line, seldom the paint
  const save = !easy && settings.stable && off * c.lat > 0 ? .22 * clamp((Math.abs(c.lat) - T.half * .25) / (T.half * .5), 0, 1) : 0, M = P.lat * aero(c.v, P.wing) * (easy ? 1.42 : 1.15 - .45 * Math.abs(c.slip ?? 0) + save), hold = M * Math.sqrt(1 - ((easy ? .5 : settings.stable ? .45 : .7) * (c.foot ?? 0)) ** 2), cap = reach(T, c, v0, hold * (easy ? 1 : 1.35)), own = clamp((aim * .9 + (aim - (c.w ?? 0)) * .8 - (c.lat - T.val(T.line, c.s)) * .02) / cap, -1, 1);   // the helping hand also corrects what the car did not do
  let x = auto ? own : input.x; if (easy && !auto) x = clamp(own * (1 - Math.abs(x) * .75) + x * .8, -1, 1); c.steer += (x - c.steer) * ease(Math.abs(x) < Math.abs(c.steer) ? 15 : 12, dt); const st = c.steer;
  const safe = T.val(c.safe, c.s + v0 * .12), over = v0 - safe, foot = auto ? 0 : input.brake ? input.press ?? 1 : 0; let br = foot, gas = auto ? 0 : +input.gas; if (!auto && !manualGas()) gas *= clamp(1 - (over - 1) / 6, easy ? 0 : .35, 1);   // automatic gas eases for a bend, but braking is up to you
  if ((settings.brakes || easy) && !auto && over > -.5) { br = Math.max(br, clamp((over + .5) / 3.5, 0, 1)); } if (auto) br = c.v > 22 ? .55 : 0; if (br > .05) gas = 0;
  c.foot = lerp(c.foot ?? 0, br, ease(br > (c.foot ?? 0) ? 16 : 22, dt)); c.gas = lerp(c.gas ?? 0, gas, ease(gas > (c.gas ?? 0) ? 9 : 20, dt)); c.brake = c.foot > .12 ? 1 : 0;
  c.cut = Math.max(0, (c.cut ?? 0) - dt); c.popT = Math.max(0, (c.popT ?? 0) - dt);
  // turning: the wheel asks for a rate, the body follows it softly, and the car goes where it points
  const loose = 1 - Math.min(1, Math.abs(st)) * .6, lend = settings.stable && !easy && !auto ? (.26 * L.k * v0 - off * .42) * loose + edge(T, c, off) * .85 : 0, most = hold / Math.max(4, v0), ask = st * cap + lend, q = Math.abs(ask) / most, over1 = Math.max(0, q - 1), want = easy ? clamp(ask, -most, most) : Math.sign(ask) * most * bite(q), r0 = c.w ?? 0; c.w = r0 + (want - r0) * ease(8.5 * P.hand, dt); const r = c.w * Math.min(1, c.v / 5);
  // speed: engine and brakes share the same tyres with the bend
  const side = Math.abs(r) * c.v / M, free = Math.sqrt(Math.max(.2, 1 - Math.min(1, side) ** 2 * .8)), slid = Math.abs(c.slip ?? 0), drive = c.cut > 0 ? 0 : c.gas * Math.min(P.pull * free, P.pw / Math.max(6, c.v)), tow = g.tow ? P.pw / P.top ** 3 * c.v * c.v * .55 : 0, a = drive - P.brake * (easy ? .98 : .92) * c.foot * Math.max(easy ? .6 : .5, free) - (c.v > .3 ? drag(P, c.v) + (c.gas < .1 ? 1 + c.v * .012 : 0) : 0) - Math.abs(r) * c.v * (.055 + (easy ? 0 : slid * .8 + Math.min(.3, over1) * .25)) + tow - (c.slope || 0) * G;
  c.v = Math.max(0, c.v + a * dt); if (c.v < .15 && c.foot > .1) c.v = 0; c.dir += r * dt; c.ax = lerp(c.ax ?? 0, a, ease(14, dt)); c.rate = clamp(r, -2, 2); c.latG = lerp(c.latG ?? 0, r * c.v / G, 1 - .7 ** (dt * 60)); c.longG = c.ax / G; c.use = clamp(Math.hypot(side, c.ax / M), 0, 1.1);
  // the back of the car: near the limit too much gas, or the brake still on in the bend, makes it step out a little. It builds slowly enough to feel,
  // stops at a small angle by itself, and comes back when you ease off or steer against it. It never goes round
  const push = easy || auto || c.v < 7 ? 0 : clamp((Math.abs(r) * c.v / hold - .87) / .13, 0, 1) * Math.max(.02, (P.awd ? .085 : .17) * c.gas * Math.min(1, P.pw / Math.max(6, c.v) / P.pull * 1.3), .12 * c.foot) * (settings.stable ? .6 : 1), base = clamp(c.latG * .024, -.045, .045), to = clamp(base + Math.sign(r) * push, -.22, .22);
  c.slip = lerp(c.slip ?? 0, to, ease(Math.abs(to) > slid ? 3.4 : 5, dt)); c.yaw = c.dir + c.slip; c.wheel = Math.atan(2.62 * r / Math.max(6, c.v)) + c.latG * .03 - (c.slip - base) * 1.1;
  // move, and meet the wall like a wall: leaning on it must never be a quicker way round than braking
  const lim = T.wall - c.u.W / 2, hx = Math.cos(L.head), hz = Math.sin(L.head), kx = (c.kx || 0) * dt; c.x += Math.sin(c.dir) * c.v * dt + hx * kx; c.z += hz * kx - Math.cos(c.dir) * c.v * dt; const now = wrap(c.dir - L.head), nl = c.lat + Math.sin(now) * c.v * dt + kx;
  if (Math.abs(nl) > lim) {
    const sd = Math.sign(nl), ex = nl - sd * lim; c.x -= hx * ex; c.z -= hz * ex; c.lat = sd * lim; if (c.kx * sd > 0) c.kx *= -.2; const vn = Math.sin(now) * c.v * sd; if (vn > 0) {
      const vt = Math.max(0, Math.cos(now) * c.v - vn * (easy ? .55 : 2) - (easy ? 5 : 8 + Math.max(0, c.v - 12) * .7) * dt), back = vn > 2 ? vn * .2 : 0; c.v = Math.hypot(vt, back); c.dir = L.head + (vt > .5 ? Math.atan2(-sd * back, vt) : 0); c.yaw = c.dir + c.slip; c.w = (c.w ?? 0) * .3 - sd * Math.min(.2, vn * .02);
      A.set(c.x + hx * sd * c.u.W / 2, c.y + .35, c.z + hz * sd * c.u.W / 2); g.fx.sparks(A, Math.sin(c.dir) * c.v, -Math.cos(c.dir) * c.v, -hx * sd, -hz * sd, Math.min(16, 2 + vn * 1.5 | 0)); if (vn > 2.5 && !auto) { g.fx.shake = Math.min(1, .3 + vn / 14); if (!(g.hitT > 0)) { g.hits++; g.onEvent('hit', vn * 1.3); } g.hitT = .5; } else if (!auto) g.onEvent('scrape'); } }
  g.hitT = (g.hitT ?? 0) - dt; const kerb = Math.abs(c.lat) > T.half - .9 && Math.abs(L.k) > .006; c.kerb = kerb && c.v > 12; if (c.kerb) g.fx.shake = Math.max(g.fx.shake, .1);
  c.skid = easy ? 0 : clamp((Math.abs(c.slip) - .06) / .1, 0, 1); c.scrub = lerp(c.scrub ?? 0, c.v > 9 ? clamp((c.use - .82) / .2, 0, 1) * .4 + (easy ? 0 : Math.min(1, over1 / .25) * .45) + (c.foot > .8 && c.v > 14 ? .22 : 0) : 0, ease(9, dt));
  c.roll += (clamp(-c.latG * .038, -.074, .074) - c.roll) * ease(6.5, dt); c.pitch += (clamp(-c.longG * .03, -.034, .05) - c.pitch) * ease(6, dt);
  if (!auto) mark(g, c, dt);
}

// ---- the others: they follow the line, pull out to pass, leave you room, and now and then get one wrong
export function think(g, c, dt) {
  const T = g.world.track, P = c.p, me = g.me, gap = me.prog - c.prog, band = c.ghost ? 1 : c.pack ? c.band : (g.sk.lo > 1 ? .975 : 1) + clamp(gap / (gap > 0 ? 2600 : 2200), g.soft ? -.25 : -.05 * g.sk.lo, g.soft ? .02 : .012 + .1 * g.sk.hi);
  const line = T.val(T.line, c.s + c.v * .35), k = T.val(T.k, c.s + c.v * .5), room = T.half - 1.25; let want = line, tgt = T.val(c.safe, c.s + c.v * .06) * band; c.wob += dt;
  if (c.done || c.out) tgt = Math.min(tgt, c.out ? 0 : 26);
  if (!c.ghost) {
    // a small mistake every so often, more often further down the field
    c.nextErr ??= 14 + Math.random() * 30; if ((c.nextErr -= dt) <= 0) { if (c.nextErr > -1.3 && Math.abs(k) > .005) { want = line - Math.sign(k) * 2.4; tgt *= .94; } if (c.nextErr < -1.3) c.nextErr = 16 + Math.random() * 34 * (c.q ?? 1); }
    c.passT = Math.max(0, (c.passT ?? 0) - dt); let near = 1e9;
    for (const o of g.cars) {
      if (o === c || o.ghost || (o.out && o.v < 1 && !o.g.visible)) continue; const d = o.prog - c.prog, dl = o.lat - c.lat; if (d < -7 || d > 45) continue;
      if (Math.abs(d) < 5.6) { if (Math.abs(dl) < 3.1) want = clamp(o.lat - Math.sign(dl || c.wob % 2 - 1) * 2.9, -room, room); if (o.me && Math.abs(dl) < 2.3) tgt = Math.min(tgt, d > 0 ? o.v - 1.5 : tgt); continue; }   // side by side: hold a lane of your own
      if (d <= 0 || d > near || Math.abs(dl) > 2.5) continue; near = d; const quick = c.v - o.v + (tgt > o.v + 1.5 ? 2.5 : 0), time = (d - 4.8) / Math.max(1, quick);
      if (quick > 1 && time < 2.6 && Math.abs(k) < .012 && !c.passT) { const inside = Math.sign(k) || (o.lat > 0 ? -1 : 1), open = (s) => Math.abs(o.lat + s * 2.9) < room && !g.cars.some((e) => e !== c && e !== o && !e.out && Math.abs(e.prog - c.prog - d * .5) < d * .5 + 6 && Math.abs(e.lat - o.lat - s * 2.9) < 2); c.side = open(inside) ? inside : open(-inside) ? -inside : 0; c.passT = c.side ? 2.6 : .5; c.on = o; }
      if (c.passT > 0 && c.side && c.on === o) want = clamp(o.lat + c.side * 2.9, -room, room); if (Math.abs(dl) < 2.1) tgt = Math.min(tgt, o.v + clamp((d - 6.2) * .9, -7, 9)); }
    if ((c.offK ?? 0) > 0) { c.offK -= dt * .8; want = lerp(want, c.offT, clamp(c.offK * 1.6, 0, 1)); } want += Math.sin(c.wob * .4) * .22;
  }
  if (Math.abs(k) > .005) tgt *= 1 - clamp((Math.abs(want - line) - 1) * .012, 0, .05); const v0 = c.v; if (c.v < tgt) c.v = Math.min(tgt, c.v + Math.max(-2, pull(P, c.v) * band - (c.slope || 0) * G) * dt); else c.v = Math.max(tgt, c.v - Math.min(P.brake * .92, 3 + (c.v - tgt) * 5) * dt); c.brake = c.v < v0 - 4.5 * dt ? 1 : 0; c.gas = c.v > v0 ? 1 : 0; c.ax = lerp(c.ax ?? 0, (c.v - v0) / dt, ease(7, dt));
  const dv = clamp((want - c.lat) * 1.1, -3.4, 3.4) * Math.min(1, c.v / 14); c.vl = lerp(c.vl ?? 0, dv, ease(3.6, dt)); c.lat = clamp(c.lat + (c.vl + (c.kx || 0)) * dt, -T.half + .95, T.half - .95); c.prog += c.v * dt; c.s = (((c.s + c.v * dt) % T.len) + T.len) % T.len;
  T.at(c.s, c.lat, A); T.at(c.s + 2, c.lat, B); c.x = A.x; c.y = A.y; c.z = A.z; c.slope = (B.y - A.y) / 2; const kn = T.val(T.k, c.s); c.i = Math.floor(c.s / T.step) % T.n; c.dir = T.headAt(c.s) + Math.atan2(c.vl, Math.max(8, c.v)); const lg = kn * c.v * c.v / G; c.slip += (clamp(lg * .03, -.055, .055) - c.slip) * ease(4, dt); c.yaw = c.dir + c.slip; c.w = kn * c.v; c.roll += (clamp(-lg * .031, -.062, .062) - c.roll) * ease(6, dt); c.pitch += (clamp(-c.ax / G * .024, -.03, .042) - c.pitch) * ease(6, dt); c.steer = clamp(kn * 14, -.6, .6); c.wheel = kn * 2.62 + c.slip * .5; c.skid = 0;
}

// ---- the camera rides behind on soft springs: braking brings the car closer, power lets it run ahead. The horizon stays level
// Which way it looks follows the road ahead as much as the car, and its turning can never start or stop at once. The car turns in front of it, not the picture with the car
export function swing(g, c, dt, soft, lean) {
  const T = g.world.track, off = clamp(wrap(c.dir + lean - T.headAt(c.s)), -1.2, 1.2), to = T.headAt(c.s + 4 + c.v * .32) + off * .6; if (g.count > 0 || g.time < .05 || g.cy === undefined) { g.cy = T.headAt(c.s); g.cw = 0; }
  const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; g.cw ??= 0; for (let q = 0; q < n; q++) { g.cw += (wrap(to - g.cy) * soft * soft - 2 * soft * g.cw) * h; g.cy += g.cw * h; } return g.cy;
}
export function follow(g, c, dt) {
  const sp = clamp(c.v / 85, 0, 1.15), fx = g.fx, a = swing(g, c, dt, 4.2, 0); g.cb = lerp(g.cb ?? 0, clamp((c.longG ?? 0) * .3, -.5, .35), ease(2, dt));
  const back = 5.55 + sp * .75 + g.cb, high = (c.u.face ? 2.35 : 1.92) - sp * .12, sx = Math.sin(a), cz = Math.cos(a), j = fx.shake ** 2 * .3, t = g.t * 38, jx = Math.sin(t * 1.3) * j, jy = Math.sin(t * 1.7 + 1) * j;
  g.aim(c.x - sx * back + cz * jx, c.y + high + jy - (c.slope || 0) * back * .8, c.z + cz * back + sx * jx, c.x + sx * 9, c.y + 1 + (c.slope || 0) * 9 + jy * .5, c.z - cz * 9, 57 + sp * 15, 1);
}
