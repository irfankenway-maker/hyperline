// Every car is built from numbers: a body skinned over cross-sections, a glasshouse, and details projected onto that skin.
// Units are metres. In the specs below z runs from the nose (0) to the tail (L); the finished car faces -Z.
import * as THREE from 'three';

const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
// Smooth curve through [z, value] keys (monotone, so panels never bulge between keys).
function curve(keys) {
  if (typeof keys === 'number') return () => keys;
  const n = keys.length, x = keys.map((k) => k[0]), y = keys.map((k) => k[1]), d = [], m = [];
  for (let i = 0; i < n - 1; i++) d[i] = (y[i + 1] - y[i]) / (x[i + 1] - x[i]);
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return (t) => {
    if (t <= x[0]) return y[0]; if (t >= x[n - 1]) return y[n - 1]; let i = 0; while (t > x[i + 1]) i++;
    const h = x[i + 1] - x[i], u = (t - x[i]) / h, u2 = u * u, u3 = u2 * u;
    return y[i] * (2 * u3 - 3 * u2 + 1) + h * m[i] * (u3 - 2 * u2 + u) + y[i + 1] * (3 * u2 - 2 * u3) + h * m[i + 1] * (u3 - u2);
  };
}

// A soup of coloured triangles. fin = how shiny the surface is (1 paint, .8 glass, .15 plastic).
class Soup {
  constructor() { this.p = []; this.c = []; this.f = []; }
  tri(a, b, c, col, fin) { const l = (u, v) => Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]); if (l(a, b) < 1e-4 || l(b, c) < 1e-4 || l(a, c) < 1e-4) return; this.p.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) { this.c.push(col); this.f.push(fin); } }
  quad(a, b, c, d, col, fin) { this.tri(a, b, c, col, fin); this.tri(a, c, d, col, fin); }
  // both halves of the car; o flips the winding
  tri2(a, b, c, col, fin) { this.tri(a, b, c, col, fin); const m = (v) => [-v[0], v[1], v[2]]; this.tri(m(a), m(c), m(b), col, fin); }
  quad2(a, b, c, d, col, fin) { this.tri2(a, b, c, col, fin); this.tri2(a, c, d, col, fin); }
  poly2(pts, col, fin) { for (let i = 1; i < pts.length - 1; i++) this.tri2(pts[0], pts[i], pts[i + 1], col, fin); }
  // paint is [body, second colour, wheels]
  tint(col, paint, all = true) { const C = {}, k = new THREE.Color(); for (let i = 0; i < this.c.length; i++) { const h = this.c[i], p = h === 'P' ? 0 : h === 'S' ? 1 : h === 'R' ? 2 : -1; if (p < 0 && !all) continue; C[h] ??= k.set(p < 0 ? h : paint[p]).toArray(); col.set(C[h], i * 3); } return col; }
  geometry(paint) {
    const g = new THREE.BufferGeometry(), n = this.c.length, col = this.tint(new Float32Array(n * 3), paint);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('fin', new THREE.BufferAttribute(new Float32Array(this.f), 1)); g.computeVertexNormals(); return g;
  }
}

import { BLK, TRIM, GLASS, DARK, CHROME, RED, WHITE, AMBER } from './tones.js';

class Builder {
  constructor(spec) { Object.assign(this, { spec, body: new Soup(), lamp: new Soup(), tail: new Soup() }); this.shell(); this.cabin(); this.collide(); spec.details?.(this); }

  // ---- lower body
  shell() {
    const s = this.spec, B = this.body, { L } = s, fl = curve(s.floor ?? .12), K = {}; for (const k of ['sillW', 'sillY', 'midW', 'midY', 'shW', 'shY', 'dkW', 'dkY', 'cY']) K[k] = curve(s[k]);
    const hoodW = s.ridge ?? .55, R = s.arch ?? [s.r[0] + .045, s.r[1] + .045], ax = [s.fa, s.ra], zs = [];
    const inArch = (z, e = 0) => ax.findIndex((a, i) => Math.abs(z - a) < R[i] - e);
    for (let z = 0; z < L; z += L / 24) if (inArch(z, -.05) < 0) zs.push([z, -1, 0]); zs.push([L, -1, 0]); for (const z of s.cuts ?? []) if (inArch(z) < 0) zs.push([z, -1, 0]);
    ax.forEach((a, i) => { zs.push([a - R[i], -1, 0], [a + R[i], -1, 2]); for (let k = 0; k <= 8; k++) zs.push([a - R[i] * Math.cos(k / 8 * Math.PI), i, 1]); });
    zs.sort((a, b) => (Math.abs(a[0] - b[0]) < 1e-6 ? a[2] - b[2] : a[0] - b[0]));
    // plan-view sweep of nose and tail: corners sit further back than the centre
    const [ns, nf] = s.nose, [ts, tf] = s.tail, sweep = (x, z) => { const u = Math.abs(x) / (s.W / 2), k = u ** 2.4; return z + ns * k * (1 - clamp(z / nf, 0, 1)) - ts * k * clamp((z - (L - tf)) / tf, 0, 1); };
    this.sweep = sweep; this.K = K;
    const rings = zs.map(([z, a]) => {
      const f = fl(z), P = [[K.sillW(z) - .05, f], [K.sillW(z), K.sillY(z)], [K.midW(z), K.midY(z)], [K.shW(z), K.shY(z)], [K.dkW(z), K.dkY(z)], [K.dkW(z) * hoodW, lerp(K.dkY(z), K.cY(z), .72)], [0, K.cY(z)]]; for (let i = 1; i < 4; i++) P[i][1] = Math.max(P[i][1], P[i - 1][1]);
      if (a >= 0) { const y = s.r[a] + Math.sqrt(Math.max(0, R[a] ** 2 - (z - ax[a]) ** 2)); let x = P[0][0]; for (let i = 0; i < 4; i++) if (y >= P[i][1] && y <= P[i + 1][1]) x = lerp(P[i][0], P[i + 1][0], (y - P[i][1]) / Math.max(1e-6, P[i + 1][1] - P[i][1])); const lim = P[3][1] - .035, yy = Math.min(y, lim); for (let i = 0; i < 3; i++) if (P[i][1] < yy) P[i] = [Math.max(x, K.midW(z)), yy]; }
      return { z, a, f, p: P.map(([x, y]) => [x, y, sweep(x, z)]) };
    });
    const skirt = s.skirt ?? 0;
    for (let i = 0; i < rings.length - 1; i++) {
      const A = rings[i], C = rings[i + 1], arch = A.a >= 0 && C.a >= 0; if (C.z - A.z < 1e-5 && A.a === C.a) continue;
      for (let k = 0; k < 6; k++) B.quad2(A.p[k], C.p[k], C.p[k + 1], A.p[k + 1], k === 0 && skirt ? TRIM : s.panel?.(k, (A.z + C.z) / 2) ?? 'P', k === 0 && skirt ? .2 : 1);
      const inn = (r) => [Math.max(.1, r.p[0][0] - (r.a >= 0 ? .34 : .1)), r.p[0][1], r.p[0][2]];
      B.quad2(inn(A), inn(C), C.p[0], A.p[0], BLK, .05); if (arch) { const d = (q) => [q[0], .2, q[2]]; B.quad2(d(inn(A)), d(inn(C)), inn(C), inn(A), BLK, .05); } else { const o = (q) => [0, q[1], q[2]]; B.quad2(o(inn(A)), o(inn(C)), inn(C), inn(A), BLK, .05); }
    }
    for (const [r, flip] of [[rings[0], 0], [rings[rings.length - 1], 1]]) { const o = [0, (r.p[0][1] + r.p[6][1]) / 2, r.p[6][2]]; for (let k = 0; k < 6; k++) { const a = r.p[k], b = r.p[k + 1], col = (flip ? s.rearCap : s.noseCap) ?? 'P'; flip ? B.tri2(o, b, a, col, 1) : B.tri2(o, a, b, col, 1); } const a = r.p[0], b = [0, a[1], r.p[6][2]]; const lo = s.capLow ?? BLK, lf = s.capLow ? 1 : .1; flip ? B.tri2(o, a, b, lo, lf) : B.tri2(o, b, a, lo, lf); }
  }

  // ---- glasshouse: windscreen, roof, side glass, rear screen
  cabin() {
    const c = this.spec.cab, B = this.body, roof = curve(c.roof), rW = curve(c.roofW), bW = curve(c.beltW), bY = curve(c.belt), [z0, z1, z2, z3] = c.z, N = 4, zs = [];
    for (const [a, b, n] of [[z0, z1, N], [z1, z2, N], [z2, z3, c.nr ?? 5]]) for (let i = 0; i < n; i++) zs.push(lerp(a, b, i / n)); zs.push(z3); for (const z of c.cuts ?? []) zs.push(z); zs.sort((a, b) => a - b);
    const bow = (x, z) => { const u = Math.abs(x) / .8; return z + (c.bow ?? .22) * u * u * (1 - clamp((z - z0) / (z2 - z0), 0, 1)) - (c.bowR ?? .12) * u * u * clamp((z - z2) / (z3 - z2), 0, 1); };
    const crown = c.crown ?? .03, rail = c.rail ?? .045;
    const ring = (z) => { const y = roof(z), w = rW(z), b = Math.min(bY(z), y), k = clamp((y - b) / .12, 0, 1); return [[bW(z), b], [lerp(bW(z), w + rail * .7, .93), lerp(b, y, .86)], [w, y - .012 * k], [w * .55, y + crown * .72 * k], [0, y + crown * k]].map(([x, yy]) => [x, yy, bow(x, z)]); };
    this.roofAt = (z) => roof(z) + crown;
    for (let i = 0; i < zs.length - 1; i++) {
      if (zs[i + 1] - zs[i] < 1e-4) continue; const A = ring(zs[i]), C = ring(zs[i + 1]), m = (zs[i] + zs[i + 1]) / 2, top = m < z1 ? GLASS : m < z2 ? c.roofC ?? 'P' : c.back?.(m) ?? GLASS, side = m > c.side[0] && m < c.side[1] ? GLASS : c.pillar?.(m) ?? 'P', fin = (h) => (h === GLASS ? .82 : h === 'P' ? 1 : .35);
      B.quad2(A[0], C[0], C[1], A[1], side, fin(side)); const rl = c.railC ?? 'P'; B.quad2(A[1], C[1], C[2], A[2], rl, fin(rl)); for (let k = 2; k < 4; k++) B.quad2(A[k], C[k], C[k + 1], A[k + 1], top, fin(top));
    }
    if (c.pil) for (const z of c.pil) { const A = ring(z - .025), C = ring(z + .03), o = (p) => [p[0] + .006, p[1], p[2]]; B.quad2(o(A[0]), o(C[0]), o(C[1]), o(A[1]), c.pilC ?? TRIM, .3); }
  }
  collide() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.body.p), 3)); this.hit = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); g.computeBoundingSphere(); this.ray = new THREE.Raycaster(); }

  // ---- details
  // Drop a flat outline onto the skin. view: front/back give [x, y], side gives [z, y], top gives [x, z].
  on(view, pts, col, o = {}) {
    const { fin = .2, off = .007, to = this.body, mirror = true, step = .13 } = o, O = new THREE.Vector3(), D = new THREE.Vector3(), L = this.spec.L;
    const cast = ([a, b]) => {
      if (view === 'front') { O.set(a, b, -1); D.set(0, 0, 1); } else if (view === 'back') { O.set(a, b, L + 1); D.set(0, 0, -1); } else if (view === 'side') { O.set(2, b, a); D.set(-1, 0, 0); } else if (view === 'left') { O.set(-2, b, a); D.set(1, 0, 0); } else { O.set(a, 3, b); D.set(0, -1, 0); }
      this.ray.set(O, D); const h = this.ray.intersectObject(this.hit)[0]; if (!h) return null; const p = h.point.addScaledVector(D, -off); return [p.x, p.y, p.z];
    };
    const memo = new Map(), at = (q) => { const k = q[0].toFixed(4) + ',' + q[1].toFixed(4); if (!memo.has(k)) memo.set(k, cast(q)); return memo.get(k); };
    const emit = (a, b, c, d = 0) => {
      const e = [[a, b], [b, c], [c, a]].map(([p, q]) => Math.hypot(p[0] - q[0], p[1] - q[1])), m = Math.max(...e); if (m > step && d < 7) { const i = e.indexOf(m), T = [a, b, c], p = T[i], q = T[(i + 1) % 3], r = T[(i + 2) % 3], h = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; emit(p, h, r, d + 1); emit(h, q, r, d + 1); return; }
      const A = at(a), B = at(b), C = at(c); if (!A || !B || !C) return; if (o.max && Math.max(Math.abs(A[2] - B[2]), Math.abs(B[2] - C[2]), Math.abs(A[2] - C[2])) > o.max) return; const n = new THREE.Vector3().subVectors(new THREE.Vector3(...B), new THREE.Vector3(...A)).cross(new THREE.Vector3().subVectors(new THREE.Vector3(...C), new THREE.Vector3(...A))); const f = n.dot(D.set(...(view === 'front' ? [0, 0, 1] : view === 'back' ? [0, 0, -1] : view === 'side' ? [-1, 0, 0] : view === 'left' ? [1, 0, 0] : [0, -1, 0]))) > 0;
      f ? to[mirror ? 'tri2' : 'tri'](A, C, B, col, fin) : to[mirror ? 'tri2' : 'tri'](A, B, C, col, fin);
    };
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(...p)), [])) emit(pts[i], pts[j], pts[k]); return this;
  }
  disc(view, x, y, r, col, o = {}) { const n = o.n ?? 12; return this.on(view, Array.from({ length: n }, (_, i) => [x + r * Math.cos(i / n * 6.2832), y + r * (o.sq ?? 1) * Math.sin(i / n * 6.2832)]), col, o); }
  ringOn(view, x, y, r, w, col, o = {}) { const n = o.n ?? 14, q = o.sq ?? 1; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, p = (t, R) => [x + R * Math.cos(t), y + R * q * Math.sin(t)]; this.on(view, [p(a, r), p(b, r), p(b, r - w), p(a, r - w)], col, o); } return this; }
  // A solid with a polygon side profile [z, y], from x0 to x1. taper narrows the far end about a point.
  slab(pts, x0, x1, col, o = {}) {
    const { fin = .25, mirror = true, dz = 0, dy = 0, k = 1, to = this.body } = o, c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]); if (THREE.ShapeUtils.area(pts.map((p) => new THREE.Vector2(...p))) < 0) pts = [...pts].reverse();
    const A = pts.map(([z, y]) => [x0, y, z]), B = pts.map(([z, y]) => [x1, c[1] + (y - c[1]) * k + dy, c[0] + (z - c[0]) * k + dz]), T = mirror ? 'tri2' : 'tri', n = pts.length;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; to[T](A[i], B[j], B[i], col, fin); to[T](A[i], A[j], B[j], col, fin); }
    for (const [i, j, l] of THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(...p)), [])) { to[T](B[i], B[j], B[l], col, fin); to[T](A[i], A[l], A[j], col, fin); } return this;
  }
  tube(x, y, z0, z1, r, col, o = {}) { const { n = 10, fin = .7, mirror = true, to = this.body, sq = 1 } = o, T = mirror ? 'tri2' : 'tri', p = (i, R, z) => [x + R * Math.cos(i / n * 6.2832), y + R * sq * Math.sin(i / n * 6.2832), z]; for (let i = 0; i < n; i++) { const q = (a, b, c, d, C, f) => { to[T](a, b, c, C, f); to[T](a, c, d, C, f); }; q(p(i, r, z0), p(i + 1, r, z0), p(i + 1, r, z1), p(i, r, z1), col, fin); q(p(i, r, z1), p(i + 1, r, z1), p(i + 1, r * .8, z1), p(i, r * .8, z1), col, fin); to[T](p(i, r * .8, z1 - .03), p(i + 1, r * .8, z1 - .03), [x, y, z1 - .05], o.in ?? '#050506', .05); q(p(i, r * .8, z1), p(i + 1, r * .8, z1), p(i + 1, r * .8, z1 - .03), p(i, r * .8, z1 - .03), '#050506', .05); } return this; }
  mirror(z, y, x, col = 'P') { this.slab([[z + .1, y - .02], [z + .13, y + .035], [z + .1, y + .04], [z + .07, y - .015]], x - .16, x + .03, TRIM); return this.slab([[z, y + .03], [z + .06, y - .02], [z + .17, y - .01], [z + .17, y + .12], [z + .05, y + .12]], x + .02, x + .22, col, { fin: col === 'P' ? 1 : .3, k: .72 }); }
  line(view, pts, w = .008, col = '#0a0a0d') { for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * w, ny = (b[0] - a[0]) / l * w; this.on(view, [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], col, { off: .005, fin: .1 }); } return this; }
  stroke(view, pts, w, col, o) { for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * w, ny = (b[0] - a[0]) / l * w; this.on(view, [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], col, { off: .012, ...o }); } return this; }
}

// ---------------------------------------------------------------- wheels
function wheelGeo(r, w, rim) {
  const S = new Soup(), n = 28, rr = r * (rim.k ?? .8), pt = (i, R, x) => [x, R * Math.cos(i / n * 6.2832), R * Math.sin(i / n * 6.2832)], band = (a, b, col, f) => { for (let i = 0; i < n; i++) S.quad(pt(i, a[0], a[1]), pt(i + 1, a[0], a[1]), pt(i + 1, b[0], b[1]), pt(i, b[0], b[1]), col, f); };
  const h = w / 2, T = '#15161a';
  band([r * .97, -h], [r, -h * .8], T, .1); band([r, -h * .8], [r, h * .8], '#101114', .06); band([r, h * .8], [r * .97, h], T, .1); band([r * .97, h], [rr * 1.02, h], T, .14); band([rr * 1.02, h], [rr, h], rim.lip ?? rim.c, .9); band([rr, h], [rr * .96, h - .02], rim.lip ?? rim.c, .9); band([rr * .96, h - .02], [rr * .9, -h], '#0b0c10', .2); band([rr * .9, -h], [r * .97, -h], T, .1);
  // brake disc behind the spokes
  for (let i = 0; i < n; i++) { S.tri([h * .1, 0, 0], pt(i, rr * .74, h * .1), pt(i + 1, rr * .74, h * .1), i % 2 ? '#6d727e' : '#7b808c', .6); }
  const N = rim.n, face = h - (rim.dish ?? .02), hub = rr * .16;
  for (let i = 0; i < N; i++) for (const sp of rim.split ? [-rim.split, rim.split] : [0]) {
    const a = i / N * 6.2832, e = a + sp, wi = rim.wi ?? .035, wo = rim.wo ?? .03, tw = rim.twist ?? 0, dirI = [Math.cos(a), Math.sin(a)], dirO = [Math.cos(e + tw), Math.sin(e + tw)], P = (d, R, off, x) => [x, d[0] * R - d[1] * off, d[1] * R + d[0] * off];
    const a0 = P(dirI, hub * .7, -wi, face - .015), a1 = P(dirI, hub * .7, wi, face - .015), b0 = P(dirO, rr * .95, -wo, face), b1 = P(dirO, rr * .95, wo, face), bk = (p) => [p[0] - .05, p[1], p[2]];
    S.quad(a0, a1, b1, b0, rim.c, .9); S.quad(a0, b0, bk(b0), bk(a0), rim.c2 ?? '#2a2c33', .5); S.quad(b1, a1, bk(a1), bk(b1), rim.c2 ?? '#2a2c33', .5);
  }
  for (let i = 0; i < 10; i++) { const p = (k, R, x) => [x, R * Math.cos(k / 10 * 6.2832), R * Math.sin(k / 10 * 6.2832)]; S.tri([face + .012, 0, 0], p(i, hub, face), p(i + 1, hub, face), rim.hub ?? TRIM, .6); }
  // front faces must point outwards (+x)
  return S;
}

import { SPECS } from './specs.js';
import { PAL, Face } from './pal.js';
import { makeFormula } from './formula.js';
export { SPECS };

let paintMat;
export function carMaterial() {
  if (paintMat) return paintMat;
  paintMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, envMapIntensity: 1 });
  paintMat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float fin; varying float vFin;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFin = fin;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFin;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.95, .16, vFin);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFin > .97 ? .38 : vFin > .75 ? .1 : 0.;');
  }; return paintMat;
}
const lampMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });

const built = {}, wheels = {}; let palKey = '';
function soupOf(id) { if (id === 'pal') { const k = PAL.name + PAL.n; if (k !== palKey) { palKey = k; delete built.pal; } } if (!built[id]) { const b = new Builder(SPECS[id]); b.hit.geometry.dispose(); built[id] = b; } return built[id]; }
export function carGeometry(id, paint) { const g = soupOf(id).body.geometry(paint); g.rotateY(0); g.translate(0, 0, -SPECS[id].L / 2); return g; }

// Far away the four wheels become one simple shape, so a full field stays cheap to draw.
const stubs = {};
function stubOf(id) { if (stubs[id]) return stubs[id]; const s = SPECS[id], P = [], C = [], F = [], N = 10, mid = s.L / 2, tyre = [.012, .013, .017], rim = [.16, .17, .2]; for (const [i, z, x] of [[0, s.fa, s.track[0]], [1, s.ra, s.track[1]]]) for (const sd of [1, -1]) { const r = s.r[i], h = s.tw[i] / 2, at = (k, R, q) => [sd * x + q, r + R * Math.cos(k / N * 6.2832), z - mid + R * Math.sin(k / N * 6.2832)], add = (c, ...p) => { for (const v of p) { P.push(...v); C.push(...c); F.push(c === rim ? .5 : .1); } }; for (let k = 0; k < N; k++) { add(tyre, at(k, r, -h), at(k + 1, r, -h), at(k + 1, r, h)); add(tyre, at(k, r, -h), at(k + 1, r, h), at(k, r, h)); add(tyre, at(k, r, sd * h), at(k + 1, r, sd * h), at(k, 0, sd * h)); add(rim, at(k, r * .68, sd * (h + .01)), at(k + 1, r * .68, sd * (h + .01)), at(k, 0, sd * (h + .01))); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('fin', new THREE.Float32BufferAttribute(F, 1)); g.computeVertexNormals(); return (stubs[id] = g); }

function withStub(g, id) { const u = g.userData; let stub = null, far = false; u.far = (v) => { if (v === far) return; far = v; if (!stub) u.rig.add((stub = new THREE.Mesh(stubOf(id), carMaterial()))); stub.visible = v; for (const w of u.wheels) w.steer.visible = !v; }; return g; }

// A drivable car: userData holds wheels, lamps and anchor points for effects.
export function makeCar(id, paint, mine = true) {
  if (SPECS[id].gp) return withStub(makeFormula(SPECS[id], id, paint, mine), id);
  const s = SPECS[id], b = soupOf(id), g = new THREE.Group(), u = g.userData, mid = s.L / 2, body = new THREE.Group(), rig = new THREE.Group(); g.add(rig); rig.add(body); u.rig = rig;   // the rig jumps and flips, the group stays on the road
  const mesh = new THREE.Mesh(carGeometry(id, paint ?? s.paints[0]), carMaterial()); body.add(mesh);
  const lg = b.lamp.geometry(['#fff', '#fff']); lg.translate(0, 0, -mid); const tg = b.tail.geometry(['#fff', '#fff']); tg.translate(0, 0, -mid);
  u.lamps = new THREE.Mesh(lg, lampMat); u.tailMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); u.tails = new THREE.Mesh(tg, u.tailMat); body.add(u.lamps, u.tails);
  u.wheels = []; const full = (p) => [p[0], p[1], p[2] ?? s.rim.c], P0 = full(paint ?? s.paints[0]), WS = (wheels[id] ??= [0, 1].map((i) => wheelGeo(s.r[i], s.tw[i], { ...s.rim, c: 'R' }))), W = WS.map((w) => w.geometry(P0));
  for (const [i, z, x] of [[0, s.fa, s.track[0]], [1, s.ra, s.track[1]]]) for (const sd of [1, -1]) { const p = new THREE.Group(), sp = new THREE.Group(), m = new THREE.Mesh(W[i], carMaterial()); if (sd < 0) m.rotation.y = Math.PI; sp.add(m); p.add(sp); p.position.set(sd * x, s.r[i], z - mid); rig.add(p); u.wheels.push({ steer: p, spin: sp, front: i === 0, r: s.r[i], side: sd }); }
  withStub(g, id);
  Object.assign(u, { id, body, mesh, L: s.L, W: s.W, H: s.H, tailAt: s.tailAt.map(([x, y]) => new THREE.Vector3(x, y, mid - .02)), headAt: s.headAt.map(([x, y, z]) => new THREE.Vector3(x, y, z - mid)), pipes: s.pipes.map(([x, y]) => new THREE.Vector3(x, y, mid + .02)) });
  if (s.pal) u.face = new Face(u, P0, b);
  u.repaint = (p) => { p = full(p); for (const [so, ge] of [[b.body, mesh.geometry], [WS[0], W[0]], [WS[1], W[1]]]) { so.tint(ge.attributes.color.array, p, false); ge.attributes.color.needsUpdate = true; } u.face?.paint(p); };
  u.dispose = () => { for (const q of [mesh.geometry, lg, tg, ...W]) q.dispose(); u.face?.dispose(); }; return g;
}
