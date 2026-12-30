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
const PEAK = .115, curve = (a) => Math.sin(1.5 * Math.atan(1.732 / PEAK * a));   // a tyre bites hardest at about seven degrees, then lets go gently
function road(T, c) { T.locate(c.x, c.z, c.i, L); c.i = L.i; let ds = L.s - c.s; if (ds > T.len / 2) ds -= T.len; if (ds < -T.len / 2) ds += T.len; c.s = L.s; c.prog += ds; c.lat = L.lat; c.y = L.y; c.slope = L.slope; }
export function drive(g, c, dt) {
  const T = g.world.track, P = c.p, auto = !!g.result, easy = g.easy, tidy = easy || settings.stable; road(T, c); const v0 = Math.max(.01, c.v), off = wrap(c.dir - L.head);
  // hands and feet. Keys and thumbs are all or nothing, so they are eased in like a real pedal
  const look = 7 + v0 * .5, p = T.at(c.s + look, T.val(T.line, c.s + look), A), aim = wrap(Math.atan2(p.x - c.x, c.z - p.z) - c.dir) * 2 * v0 / look, cap = Math.max(4, P.lat * aero(v0, P.wing)) / Math.max(4, v0), own = clamp((aim * .9 + (aim - (c.w ?? 0)) * .8 - (c.lat - T.val(T.line, c.s)) * .02) / cap, -1, 1);   // the helping hand also corrects what the car did not do
  let x = auto ? own : input.x; if (easy && !auto) x = clamp(own * (1 - Math.abs(x) * .75) + x * .8, -1, 1); c.steer += clamp(x - c.steer, -dt * 7, dt * 7); const st = c.steer;
  const safe = T.val(c.safe, c.s + v0 * .12), over = v0 - safe, foot = auto ? 0 : input.brake ? input.press ?? 1 : 0; let br = foot, gas = auto ? 0 : +input.gas; if (!auto && !manualGas()) gas *= clamp(1 - (over - .5) / 5, 0, 1);   // automatic gas lifts for a bend, but braking is up to you
  if ((settings.brakes || easy) && !auto && over > -.5) { br = Math.max(br, clamp((over + .5) / 3.5, 0, 1)); } if (auto) br = c.v > 22 ? .55 : 0; if (br > .05) gas = 0;
  c.foot = lerp(c.foot ?? 0, br, ease(br > (c.foot ?? 0) ? 16 : 22, dt)); c.gas = lerp(c.gas ?? 0, gas, ease(gas > (c.gas ?? 0) ? 9 : 20, dt)); c.brake = c.foot > .12 ? 1 : 0;
  c.cut = Math.max(0, (c.cut ?? 0) - dt); c.popT = Math.max(0, (c.popT ?? 0) - dt);
  // four short steps a frame keep the tyres honest
  const n = 4, h = dt / n, kx1 = 1 - .75 ** (h * 240), wb = 2.62, a = wb * (1 - P.front), b = wb * P.front, k2 = 1.75 / P.hand; let yaw = c.yaw, r = c.w ?? 0, vx, vy, skF = 0, skR = 0, ax = c.ax ?? 0, peak = 0, sl = wrap(yaw - c.dir); vx = c.v * Math.cos(sl); vy = -c.v * Math.sin(sl); const M = P.lat * aero(c.v, P.wing) * (easy ? 1.12 : 1);
  for (let q = 0; q < n; q++) {
    const sp = Math.max(3.5, Math.abs(vx)), beta = Math.atan2(vy, sp), tf = clamp(ax / G, -1.6, 1.1) * (P.shift ?? .15), wf = clamp(P.front - tf, .2, .8), wr = 1 - wf, Ff = M * wf, Fr = M * wr * 1.03;
    const vf = Math.atan2(vy + a * r, sp), vr = Math.atan2(vy - b * r, sp), want = st * PEAK * (tidy ? 1.08 : 1.5), dl = clamp(vf * (tidy ? 1 : .94) + want, -.62, .62), af = dl - vf, ar = -vr; c.wheel = dl;
    // brakes: shared by weight, never quite locked. Engine: through the back wheels, or all four
    const bf = Math.min(P.brake * c.foot * wf * 1.06, Ff * .94), bb = Math.min(P.brake * c.foot * wr * .86, Fr * .86); let e = c.cut > 0 ? 0 : c.gas * Math.min(P.pull * 1.5, P.pw / Math.max(6, vx)); const ef = P.awd ? e * .4 : 0; let er = e - ef; const latR = Math.abs(curve(ar)), room = Fr * Math.sqrt(Math.max(.04, 1 - latR * latR * .92)); if (tidy) er = Math.min(er, room * .93); else er = Math.min(er, Fr * 1.06);
    const xf = Math.min(ef, Ff * .7) - bf, xr = er - bb, keepF = Math.sqrt(Math.max(.16, 1 - (xf / Ff) ** 2 * .85)), keepR = Math.sqrt(Math.max(tidy ? .5 : .13, 1 - (xr / Fr) ** 2)), yf = Ff * curve(af) * keepF, yr = Fr * curve(ar) * keepR;
    const roll = vx > .3 ? drag(P, vx) + (c.gas < .1 ? 1 + vx * .012 : 0) : 0, tow = g.tow ? P.pw / P.top ** 3 * vx * vx * .55 : 0, fx = xf * Math.cos(dl) - yf * Math.sin(dl) + xr - roll + tow - (c.slope || 0) * G, fy = yf * Math.cos(dl) + xf * Math.sin(dl) + yr;
    ax = lerp(ax, fx, kx1); peak = Math.max(peak, Math.hypot(fx, fy)); let rr = (a * yf * Math.cos(dl) - b * yr) / k2; const ex = beta - clamp(beta, -(tidy ? .075 : .5), tidy ? .075 : .5); if (ex) rr += ex * (tidy ? 30 : 14); rr -= (r - vx * curve(af) * keepF * Ff / (vx * vx + 9)) * (tidy ? 2.6 : .5);   // stability control leans on the brakes when the tail steps out
    vx += (fx + r * vy) * h; vy += (fy - r * vx) * h; r += rr * h; if (vx < 5) { const u = 1 - clamp(vx / 5, 0, 1); r = lerp(r, vx * Math.tan(dl) / wb, u); vy *= 1 - u * .5; } if (vx < 0) vx = c.foot > .1 || auto ? 0 : vx * .9; yaw += r * h; skF = Math.max(skF, Math.abs(af)); skR = Math.max(skR, Math.abs(ar), er > room ? .16 : 0);
  }
  c.ax = ax; c.w = r; c.v = Math.hypot(vx, vy); c.yaw = yaw; c.dir = c.v > .5 ? yaw + Math.atan2(vy, vx) : yaw; c.rate = clamp(r, -2, 2); c.latG = lerp(c.latG ?? 0, r * c.v / G, 1 - .7 ** (dt * 60)); c.longG = ax / G; c.use = clamp(peak / M, 0, 1.1); c.tail = skR; c.front = skF;
  if (Math.abs(wrap(c.yaw - c.dir)) > 1.3 && c.v < 9) { c.yaw = c.dir = L.head; c.w = 0; c.v = Math.max(2, c.v * .5); }   // after a full spin, face the right way again
  // move, and meet the wall like a wall: leaning on it must never be a quicker way round than braking
  const lim = T.wall - c.u.W / 2, hx = Math.cos(L.head), hz = Math.sin(L.head), kx = (c.kx || 0) * dt; c.x += Math.sin(c.dir) * c.v * dt + hx * kx; c.z += hz * kx - Math.cos(c.dir) * c.v * dt; const now = wrap(c.dir - L.head), nl = c.lat + Math.sin(now) * c.v * dt + kx;
  if (Math.abs(nl) > lim) {
    const sd = Math.sign(nl), ex = nl - sd * lim; c.x -= hx * ex; c.z -= hz * ex; c.lat = sd * lim; if (c.kx * sd > 0) c.kx *= -.2; const vn = Math.sin(now) * c.v * sd; if (vn > 0) {
      const vt = Math.max(0, Math.cos(now) * c.v - vn * (easy ? .55 : 2) - (easy ? 5 : 8 + Math.max(0, c.v - 12) * .7) * dt), back = vn > 2 ? vn * .2 : 0; c.v = Math.hypot(vt, back); c.dir = L.head + (vt > .5 ? Math.atan2(-sd * back, vt) : 0); const e = wrap(c.yaw - L.head); c.yaw -= e * (e * sd > 0 ? Math.min(1, .25 + vn * .05) : .05); c.w = (c.w ?? 0) * .3 - sd * Math.min(.5, vn * .05);
      A.set(c.x + hx * sd * c.u.W / 2, c.y + .35, c.z + hz * sd * c.u.W / 2); g.fx.sparks(A, Math.sin(c.dir) * c.v, -Math.cos(c.dir) * c.v, -hx * sd, -hz * sd, Math.min(16, 2 + vn * 1.5 | 0)); if (vn > 2.5 && !auto) { g.fx.shake = Math.min(1, .3 + vn / 14); if (!(g.hitT > 0)) { g.hits++; g.onEvent('hit', vn * 1.3); } g.hitT = .5; } else if (!auto) g.onEvent('scrape'); } }
  g.hitT = (g.hitT ?? 0) - dt; const kerb = Math.abs(c.lat) > T.half - .9 && Math.abs(L.k) > .006; c.kerb = kerb && c.v > 12; if (c.kerb) g.fx.shake = Math.max(g.fx.shake, .16);
  c.slip = clamp(wrap(c.yaw - c.dir), -1.4, 1.4); const loose = clamp((Math.max(skR - .118, (skF - .13) * .7) / .16), 0, 1), lock = c.foot > .8 && c.v > 14 ? .22 : 0, spinUp = !tidy && c.gas > .7 && c.v < 16 && c.v > .5 && !P.awd ? .5 : 0; c.skid = lerp(c.skid ?? 0, c.v > 6 ? Math.max(loose, spinUp) : 0, ease(14, dt)); c.scrub = lerp(c.scrub ?? 0, c.v > 9 ? clamp((c.use - .86) / .16, 0, 1) * .45 + lock : 0, ease(9, dt));
  c.roll += (clamp(-c.latG * .031, -.062, .062) - c.roll) * ease(6.5, dt); c.pitch += (clamp(-c.longG * .024, -.03, .042) - c.pitch) * ease(6, dt);
  if (!auto) mark(g, c, dt);
}

// ---- the others: they follow the line, pull out to pass, leave you room, and now and then get one wrong
export function think(g, c, dt) {
  const T = g.world.track, P = c.p, me = g.me, gap = me.prog - c.prog, band = c.ghost ? 1 : c.pack ? c.band : (g.sk.lo > 1 ? .975 : 1) + clamp(gap / (gap > 0 ? 2600 : 2200), g.easy ? -.25 : -.05 * g.sk.lo, g.easy ? .02 : .012 + .1 * g.sk.hi);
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

// ---- the camera rides behind on a spring: braking brings the car closer, power lets it run ahead. The horizon stays level
export function follow(g, c, dt) {
  const sp = clamp(c.v / 85, 0, 1.15), fx = g.fx; if (g.count > 0 || g.time < .05 || g.cy === undefined) { g.cy = c.yaw; g.cb = 0; } g.cy += wrap(lerp(c.dir, c.yaw, .45) - g.cy) * ease(5.4 + sp * 2, dt); g.cb = lerp(g.cb, clamp((c.longG ?? 0) * .42, -.75, .45), ease(2.6, dt)); g.cl = lerp(g.cl ?? 0, clamp((c.rate ?? 0) * 3.4, -2.8, 2.8), ease(4, dt));
  const back = 5.55 + sp * .75 + g.cb, high = (c.u.face ? 2.35 : 1.92) - sp * .12, a = g.cy, sx = Math.sin(a), cz = Math.cos(a), j = fx.shake ** 2 * .42 + sp ** 3 * .006, t = g.t * 38, jx = Math.sin(t * 1.3) * j, jy = Math.sin(t * 1.7 + 1) * j;
  g.aim(c.x - sx * back + cz * jx, c.y + high + jy - (c.slope || 0) * back * .8, c.z + cz * back + sx * jx, c.x + sx * 9 + cz * g.cl, c.y + 1 + (c.slope || 0) * 9 + jy * .5, c.z - cz * 9 + sx * g.cl, 57 + sp * 15, 1);
}
