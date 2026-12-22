// Biscuit: our own cartoon car. A tiny round racer whose eyes sit on the roof like a frog's, so they can turn and look back at you.
// Its name and number belong to the player.
import * as THREE from 'three';
import { BLK, GLASS, CHROME, RED, WHITE } from './tones.js';
export const PAL = { name: 'BISCUIT', n: 12 }, NAMES = ['BISCUIT', 'POPCORN', 'NOODLE', 'WAFFLE', 'PICKLE', 'BUBBLES', 'TURNIP', 'MANGO', 'DUMPLING', 'ZIGGY', 'PEPPER', 'KIWI'];
export const cleanName = (s) => String(s ?? '').toUpperCase().replace(/[^A-Z0-9 -]/g, '').replace(/\s+/g, ' ').trimStart().slice(0, 10);
const nice = (s) => s.charAt(0) + s.slice(1).toLowerCase(), CREAM = '#fff4dc', PINK = '#ff8fa3', DARK = '#3a1622';
const EYE = { x: .335, y: 1.34, z: 1.62, r: .235 };

export const palSpec = (text) => ({
  get name() { return nice(PAL.name.trim() || 'BISCUIT'); }, maker: 'Hyperline', year: 'original', about: 'Not a real car. A real friend. Looks back to check you are having fun.', price: 0, pal: true,
  L: 3.5, W: 1.74, H: 1.34, fa: .72, ra: 2.78, r: [.34, .36], tw: [.27, .30], track: [.735, .735], power: 190, stats: { speed: 288, accel: 5.4, grip: 1.05, handling: 1.05, nitro: 1.15 }, engine: 'i4',
  paints: [['#27c4a8', '#ff8a3c'], ['#ffc93c', '#3d6be0'], ['#ff7eb0', '#6a4bd8'], ['#5b8cff', '#ffd84d'], ['#8a5be8', '#5fe0c8'], ['#7ed348', '#ff5f8f']],
  nose: [.30, .75], tail: [.30, .8], floor: .15, skirt: 0, capLow: 'P', arch: [.40, .42],
  sillY: .27, sillW: [[0, .66], [.2, .75], [.72, .82], [1.6, .80], [2.78, .83], [3.3, .76], [3.5, .68]], midW: [[0, .70], [.2, .79], [.72, .868], [1.6, .83], [2.78, .87], [3.3, .80], [3.5, .71]], shW: [[0, .58], [.2, .69], [.72, .78], [1.6, .77], [2.78, .79], [3.3, .70], [3.5, .60]], dkW: [[0, .36], [.3, .46], [1.0, .58], [2.8, .60], [3.5, .44]],
  midY: [[0, .45], [.72, .58], [2, .57], [2.78, .61], [3.5, .54]], shY: [[0, .70], [.15, .76], [.72, .84], [1.6, .84], [2.78, .88], [3.3, .84], [3.5, .75]], dkY: [[0, .76], [.15, .82], [.72, .91], [1.2, .93], [2.8, .95], [3.3, .89], [3.5, .80]], cY: [[0, .78], [.15, .85], [.72, .94], [1.2, .96], [2.8, .97], [3.3, .91], [3.5, .81]],
  cab: { z: [.98, 1.48, 2.3, 3.16], roof: [[.98, .93], [1.2, 1.12], [1.48, 1.26], [1.9, 1.31], [2.3, 1.29], [2.8, 1.15], [3.16, .95]], roofW: [[.98, .56], [1.48, .56], [2.3, .54], [3.16, .46]], beltW: [[.98, .66], [1.6, .73], [2.5, .72], [3.16, .56]], belt: [[.98, .88], [3.16, .92]], side: [1.18, 2.72], pil: [1.94], bow: .20, bowR: .22, crown: .05, roofC: 'S' },
  rim: { n: 6, c: CREAM, c2: '#caa86a', wi: .055, wo: .06, dish: .0, k: .72, lip: '#ff8a3c', hub: '#ff8a3c' }, tailAt: [[.52, .68]], headAt: [[.5, .62, .12]], pipes: [[.0, .33]],
  details(b) {
    // round lamps, a big mouth (animated, see Face), cheeks and freckles
    b.disc('front', .53, .66, .085, CREAM, { fin: .7 }).disc('front', .53, .66, .066, WHITE, { to: b.lamp, off: .016 });
    b.disc('front', .50, .455, .062, PINK, { fin: .3 }).disc('front', .44, .555, .012, 'S').disc('front', .485, .575, .012, 'S').disc('front', .40, .575, .012, 'S').on('front', [[-.035, .60], [.035, .60], [.02, .645], [-.02, .645]], 'S', { mirror: false, fin: .6 });
    b.slab([[-.02, .16], [.3, .16], [.3, .20], [-.02, .20]], 0, .66, CREAM, { dz: .22, fin: .5 }).slab([[3.24, .17], [3.53, .17], [3.53, .22], [3.24, .22]], 0, .62, CREAM, { dz: -.18, fin: .5 });
    // race livery: a cream belt, number discs, and sponsors that only exist here
    b.on('side', [[1.13, .40], [2.36, .40], [2.36, .47], [1.13, .47]], CREAM, { fin: .7 }); const n = String(PAL.n), num = (v, x, y, h, dir) => { const w = h * .72 * 1.12 * n.length - h * .1; text(b, v, n, x - dir * w / 2, y, h, '#20162e', { lean: 0, dir, t: h * .1, off: .024 }); };
    for (const v of ['side', 'left']) { b.disc(v, 1.72, .64, .185, CREAM, { mirror: false, off: .012, fin: .7, n: 18 }).ringOn(v, 1.72, .64, .19, .022, 'S', { mirror: false, off: .016, n: 18 }); num(v, 1.72, .545, .19, v === 'side' ? -1 : 1); }
    for (const [v, d, z] of [['side', -1, 1.28], ['left', 1, .98]]) text(b, v, 'ZOOMY', z + (d < 0 ? .13 : .10), .79, .05, CREAM, { dir: d, lean: .1 }); for (const [v, d, z] of [['side', -1, 2.44], ['left', 1, 2.06]]) text(b, v, 'TOASTY', z, .75, .05, CREAM, { dir: d, lean: .1 });
    b.line('side', [[1.10, .86], [1.12, .30], [2.32, .30], [2.42, .60], [2.40, .88]], .006).on('side', [[2.12, .74], [2.28, .74], [2.28, .77], [2.12, .77]], CREAM);
    // bonnet stripe, name across the back, round tail lamps, one fat exhaust, a spare wheel of a spoiler
    b.stroke('top', [[.13, .10], [.13, .95]], .04, CREAM, { off: .012, fin: .8 }).stroke('top', [[.13, 1.62], [.13, 2.28]], .04, CREAM, { off: .012, fin: .8 });
    for (const [x, y, r] of [[.52, .68, .082]]) b.disc('back', x, y, r, CREAM, { fin: .6 }).disc('back', x, y, r - .02, RED, { to: b.tail, off: .016 });
    b.on('back', [[-.36, .46], [.36, .46], [.38, .585], [-.38, .585]], CREAM, { mirror: false, fin: .7 }); const s = PAL.name.trim() || 'BISCUIT', h = Math.min(.075, .60 / (s.length * .81)); text(b, 'back', s, -.5 * s.length * h * .806 + h * .05, .522 - h / 2, h, '#20162e', { lean: 0, off: .02 });
    b.tube(0, .33, 3.3, 3.62, .09, CHROME, { mirror: false }).slab([[3.0, .97], [3.10, .97], [3.24, 1.16], [3.14, 1.16]], .34, .38, CREAM).slab([[3.02, 1.15], [3.42, 1.19], [3.42, 1.23], [3.02, 1.19]], 0, .66, 'S', { fin: .9, dy: .05 }).mirror(1.12, .92, .76, 'S');
    for (const q of [-1, 1]) b.slab([[EYE.z - .10, 1.18], [EYE.z + .12, 1.18], [EYE.z + .10, 1.30], [EYE.z - .08, 1.30]], q * EYE.x - .1, q * EYE.x + .1, 'P', { mirror: false, fin: 1, k: .9 });
    // where the skin is behind the mouth
    const O = new THREE.Vector3(), D = new THREE.Vector3(0, 0, 1); b.mouthZ = (x, y) => { b.ray.set(O.set(Math.abs(x) + 1e-4, y, -1), D); const q = b.ray.intersectObject(b.hit)[0]; return q ? q.point.z : 0; };
  },
});

const ease = (k, dt) => 1 - Math.exp(-k * dt), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const N = 14, ROWS = [.20, .27, .34, .41, .48, .55]; let grid = null, eyeG = null;
const cap = (r, a, w = 14) => new THREE.SphereGeometry(r, w, 6, 0, 6.2832, 0, a).rotateX(-Math.PI / 2);
// moods: how far the lids open (top, bottom), pupil size, mouth curve, mouth opening, mouth width
const MOOD = { calm: [.62, -.75, 1, .055, .012, .27], keen: [.42, -.55, .95, .075, .03, .30], wow: [1.25, -1.2, .62, .02, .16, .20], joy: [.95, -.02, 1.15, .10, .13, .33], oops: [1.2, -1.2, .5, -.05, .06, .22], sad: [.12, -.6, 1.1, -.05, .012, .22] };

export class Face {
  constructor(u, paint, soup) {
    const mid = u.L / 2, std = (c, r = .35) => new THREE.MeshStandardMaterial({ color: c, roughness: r, emissive: c, emissiveIntensity: .18, side: THREE.DoubleSide, flatShading: false }); this.u = u; this.t = 0; this.look = new THREE.Vector2(); this.v = [...MOOD.calm]; this.mood = 'calm'; this.until = 0; this.back = 0; this.yaw = 0; this.blink = 2; this.glance = 0; this.gl = 1; this.sx = this.sz = this.vx = this.vz = 0;
    eyeG ??= { ball: new THREE.SphereGeometry(EYE.r, 18, 12), iris: cap(EYE.r * 1.012, .72, 18), pupil: cap(EYE.r * 1.03, .43), shine: cap(EYE.r * 1.05, .15, 8), up: new THREE.SphereGeometry(EYE.r * 1.09, 18, 7, 0, 6.2832, 0, Math.PI / 2), cup: new THREE.SphereGeometry(EYE.r * 1.075, 18, 7, 0, Math.PI, .3, Math.PI - .6), stem: new THREE.CylinderGeometry(.012, .018, .42, 5).translate(0, .21, 0), bob: new THREE.IcosahedronGeometry(.065, 1) };
    this.m = { white: std('#ffffff', .2), iris: std('#7a4a1e'), pupil: new THREE.MeshBasicMaterial({ color: '#150d18' }), shine: new THREE.MeshBasicMaterial({ color: '#ffffff' }), lid: std(paint[0], .3), stem: std('#20162e'), bob: std(paint[1]), mouth: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }) }; const M = this.m, mesh = (g, m, p) => { const o = new THREE.Mesh(g, m); p.add(o); return o; };
    this.eyes = [-1, 1].map((sd) => { const pod = new THREE.Group(), ball = new THREE.Group(); pod.position.set(sd * EYE.x, EYE.y + .05, EYE.z - mid); u.body.add(pod); pod.add(ball); mesh(eyeG.ball, M.white, ball); mesh(eyeG.iris, M.iris, ball); const pu = mesh(eyeG.pupil, M.pupil, ball), sh = mesh(eyeG.shine, M.shine, ball); sh.rotation.set(.34, -.30, 0); mesh(eyeG.cup, M.lid, pod); const up = mesh(eyeG.up, M.lid, pod), lo = mesh(eyeG.up, M.lid, pod); lo.scale.y = -1; return { pod, ball, pu, up, lo, sd }; });
    this.ant = new THREE.Group(); this.ant.position.set(.30, 1.16, 2.62 - mid); mesh(eyeG.stem, M.stem, this.ant); mesh(eyeG.bob, M.bob, this.ant).position.y = .45; u.body.add(this.ant);
    grid ??= ROWS.map((y) => Array.from({ length: N + 1 }, (_, i) => soup.mouthZ(i / N * .40, y))); this.zAt = (x, y) => { const a = clamp(Math.abs(x) / .40, 0, 1) * N, i = Math.min(N - 1, a | 0), r = clamp((y - ROWS[0]) / .07, 0, 4.999), j = r | 0, f = a - i, h = r - j, q = (k) => grid[k][i] * (1 - f) + grid[k][i + 1] * f; return q(j) * (1 - h) + q(j + 1) * h - mid; };
    // the mouth: lips, inside, tongue and teeth are strips between two moving curves
    const g = (this.mg = new THREE.BufferGeometry()), layers = [['#7a1230', 1], ['#4a0d22', 1], ['#ff7f8f', 1], ['#fffaf0', 1]], ix = [], col = [], c = new THREE.Color(); layers.forEach(([h], l) => { c.set(h); for (let i = 0; i <= N; i++) { const o = l * (N + 1) * 2 + i * 2; col.push(c.r, c.g, c.b, c.r, c.g, c.b); if (i < N) ix.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } }); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(4 * (N + 1) * 6), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); this.mouthM = new THREE.Mesh(g, M.mouth); this.mouthM.frustumCulled = false; u.body.add(this.mouthM); this.talk(); u.body.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  }
  paint(p) { this.m.lid.color.set(p[0]); this.m.lid.emissive.set(p[0]); this.m.bob.color.set(p[1]); this.m.bob.emissive.set(p[1]); }
  talk() {
    const [, , , cu, op, w] = this.v, P = this.mg.attributes.position, y0 = .40; let k = 0; const row = (dx, a, b, off) => { for (let i = 0; i <= N; i++) { const q = i / N * 2 - 1, x = q * (w + dx), up = y0 + cu * (q * q * 1.6 - .8), lo = up - op * Math.sqrt(Math.max(0, 1 - q * q)) - .004; for (const y of [a(up, lo, q), b(up, lo, q)]) P.setXYZ(k++, x, y, this.zAt(x, y) - off); } };
    row(.022, (u) => u + .017, (u, l) => l - .017, .012); row(0, (u) => u, (u, l) => l, .017); row(-.05, (u, l, q) => l + Math.min(.055, op * .45) * Math.sqrt(1 - q * q * .98), (u, l) => l, .021); row(-.03, (u) => u, (u, l) => Math.max(l, u - Math.min(.035, op * .3)), .021); P.needsUpdate = true;
  }
  feel(m, s = 1, back = 0) { this.mood = m; this.until = this.t + s; if (back) this.back = this.t + back; }
  // one call per frame; c is the car, g the game
  update(dt, c, g) {
    this.t += dt; const T = this.t, racing = g.mode === 'race', push = c.boost > 0 || c.nos || c.over > 0; let m = this.until > T ? this.mood : 'calm', lx = 0, ly = 0, turn = 0;
    if (racing && !g.result) { if (this.until <= T) m = c.spinT > 0 ? 'oops' : c.air ? 'wow' : push ? 'joy' : c.drift ? 'keen' : c.v > 55 ? 'keen' : 'calm'; lx = clamp((c.steer || 0) * .6 + (c.slip || 0) * .5, -.7, .7); if (this.back > T) turn = Math.PI; }
    else if (racing) { m = g.result.stars ? 'joy' : 'sad'; this.cam(g.cam); turn = this.cy; ly = this.cx; if (g.result.stars) lx = Math.sin(T * 7) * .12; }
    else { this.cam(g.cam); if ((this.gl -= dt) < 0) { this.gl = 1.2 + Math.random() * 2.6; this.glance = Math.random() < .45 ? 0 : (Math.random() - .5) * 1.2; } turn = clamp(this.cy, -2.7, 2.7) * (this.glance ? .55 : 1); lx = this.glance * .6; ly = this.cx * .8; if (m === 'calm' && (T % 9) < 1.4) m = 'joy'; }
    this.yaw += clamp(turn - this.yaw, -14 * dt, 14 * dt); this.look.x += (lx - this.look.x) * ease(12, dt); this.look.y += (ly - this.look.y) * ease(10, dt);
    const G = MOOD[m]; for (let i = 0; i < 6; i++) this.v[i] += (G[i] - this.v[i]) * ease(i < 2 ? 18 : 13, dt); if ((this.blink -= dt) < -.13) this.blink = 1.4 + Math.random() * 3.4; const bl = this.blink < 0 ? Math.sin(Math.min(1, -this.blink / .13) * Math.PI) : 0, sp = c.spinT > 0 ? T * 14 : 0;
    for (const e of this.eyes) { e.pod.rotation.y = -this.yaw; e.ball.rotation.set(-this.look.y * .8 + (sp ? Math.sin(sp) * .4 : 0), -this.look.x + (sp ? Math.cos(sp) * .4 : 0), 0, 'YXZ'); e.up.rotation.x = this.v[0] * (1 - bl) - .12 * bl; e.lo.rotation.x = this.v[1] * (1 - bl) - .1 * bl; e.up.rotation.z = m === 'sad' ? -e.sd * .3 : m === 'keen' ? e.sd * .16 : 0; e.pu.scale.set(this.v[2], this.v[2], 1); const s = 1 + (m === 'wow' ? .07 : 0); e.pod.scale.setScalar(e.pod.scale.x + (s - e.pod.scale.x) * ease(12, dt)); }
    const sing = this.horn > 0 ? ((this.horn -= dt), Math.abs(Math.sin(T * 22)) * .09) : 0; this.v[4] += sing; this.talk(); this.v[4] -= sing;
    // the aerial whips about and the whole body squashes a little
    const ax = clamp((c.acc || 0) * .012 + (c.pitch || 0) * 4, -.5, .5), az = clamp((c.rate || 0) * .35, -.5, .5); this.vx += ((ax - this.sx) * 150 - this.vx * 5) * dt; this.vz += ((az - this.sz) * 150 - this.vz * 5) * dt; this.sx += this.vx * dt; this.sz += this.vz * dt; this.ant.rotation.set(this.sx, 0, this.sz + (racing ? 0 : Math.sin(T * 2.2) * .07));
    const q = (racing ? (push ? .05 : 0) : 0) + (g.result?.stars && racing ? Math.sin(T * 9) * .035 : Math.sin(T * 3) * .006), B = this.u.body; this.st = (this.st ?? 0) + (q - (this.st ?? 0)) * ease(9, dt); B.scale.set(1 - this.st * .4, 1 - this.st, 1 + this.st);
  }
  cam(cam) { const w = (this.w ??= new THREE.Vector3()); cam.getWorldPosition(w); this.u.body.worldToLocal(w); this.cy = Math.atan2(w.x, -w.z - .1); this.cx = clamp(Math.atan2(w.y - EYE.y, Math.hypot(w.x, w.z)), -.6, .6); }
  dispose() { for (const k in this.m) this.m[k].dispose(); this.mg.dispose(); }
}
