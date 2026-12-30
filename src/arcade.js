// The arcade side of a race: item capsules, the seven items, speed pads, ramps, jumps and stunts.
// Cars live on the road as (s, lat) plus h, their height above it, so everything here works in those numbers.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { glowTexture } from './world.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), rnd = (a, b) => a + Math.random() * (b - a), pickOne = (a) => a[Math.random() * a.length | 0];
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), A = new THREE.Vector3(), OFF = new THREE.Matrix4().makeScale(0, 0, 0), C = new THREE.Color();

// Drift levels: the longer the slide, the better the boost. The colour shows under the car.
export const LEVELS = [
  { at: 0, c: '#ffffff', push: 1, t: 0 },
  { at: .65, c: '#19b4ff', push: 1.16, t: .75, name: 'Blue boost' },
  { at: 1.5, c: '#ff9a10', push: 1.22, t: 1.35, name: 'Orange boost' },
  { at: 2.6, c: '#ff2fd0', push: 1.30, t: 2.1, name: 'Pink boost' },
];
export const levelOf = (t) => (t >= LEVELS[3].at ? 3 : t >= LEVELS[2].at ? 2 : t >= LEVELS[1].at ? 1 : 0);

export const ITEMS = {
  turbo: { name: 'Turbo can', c: '#ff5a2a' }, tyre: { name: 'Loose tyre', c: '#ffc83a' }, seeker: { name: 'Seeker', c: '#ff2f4a' }, oil: { name: 'Oil spill', c: '#8f7bff' },
  pulse: { name: 'Shockwave', c: '#2fd4ff' }, shield: { name: 'Shield', c: '#3dffa0' }, over: { name: 'Overdrive', c: '#ffd83a' },
};
const ODDS = { first: { oil: 4, shield: 4, tyre: 3, turbo: 1 }, mid: { seeker: 4, tyre: 3, turbo: 4, oil: 1, pulse: 2, shield: 2 }, last: { turbo: 3, seeker: 3, over: 3, pulse: 2, tyre: 1 } };
function draw(o) { let n = Object.values(o).reduce((a, b) => a + b) * Math.random(); for (const k in o) if ((n -= o[k]) <= 0) return k; return 'turbo'; }

// ---- models
const paint = (g, hex) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); C.set(hex); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals(); return g; };
const cyl = (a, b, h, n, x, y, z, c) => paint(new THREE.CylinderGeometry(a, b, h, n).translate(x, y, z), c), box = (w, h, d, x, y, z, c) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c), merge = (l) => mergeGeometries(l);
const solid = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }), bright = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
const GEO = {
  turbo: () => merge([cyl(.42, .42, 1.25, 12, 0, 0, 0, '#ff4a24'), cyl(.435, .435, .2, 12, 0, .12, 0, '#fff6ea'), cyl(.435, .435, .1, 12, 0, -.2, 0, '#fff6ea'), paint(new THREE.SphereGeometry(.42, 12, 5, 0, 6.3, 0, 1.6).scale(1, .62, 1).translate(0, .62, 0), '#ff6a3a'), cyl(.13, .13, .3, 8, 0, .98, 0, '#c9ced8'), cyl(.24, .24, .1, 8, 0, 1.1, 0, '#22222c'), cyl(.44, .36, .16, 12, 0, -.7, 0, '#c9ced8')]),
  tyre: () => { const g = [paint(new THREE.TorusGeometry(.62, .3, 7, 18), '#17181f')]; for (let i = 0; i < 18; i++) g.push(paint(new THREE.BoxGeometry(.1, .1, .5).translate(0, .9, 0).rotateZ(i / 18 * 6.283), '#2b2d38')); g.push(paint(new THREE.TorusGeometry(.4, .07, 5, 16), '#ffc83a')); for (let i = 0; i < 5; i++) g.push(paint(new THREE.BoxGeometry(.13, .42, .16).translate(0, .2, 0).rotateZ(i / 5 * 6.283), '#ffc83a')); return merge(g); },
  seeker: () => merge([paint(new THREE.CylinderGeometry(.2, .26, 1.3, 8).rotateX(Math.PI / 2), '#f3f1ee'), paint(new THREE.ConeGeometry(.2, .5, 8).rotateX(-Math.PI / 2).translate(0, 0, -.9), '#ff2f4a'), box(1.25, .07, .4, 0, 0, .3, '#ff2f4a'), box(.07, .7, .4, 0, .15, .45, '#ff2f4a'), box(.3, .12, .26, 0, .2, -.35, '#23303f'), paint(new THREE.CylinderGeometry(.2, .14, .16, 8).rotateX(Math.PI / 2).translate(0, 0, .72), '#3a3d46')]),
  oil: () => merge([cyl(.5, .5, 1.2, 12, 0, 0, 0, '#3a3560'), cyl(.54, .54, .1, 12, 0, .35, 0, '#8f7bff'), cyl(.54, .54, .1, 12, 0, -.35, 0, '#8f7bff'), cyl(.12, .12, .14, 8, .24, .64, 0, '#c9ced8'), paint(new THREE.SphereGeometry(.26, 8, 6).scale(1, 1.35, .5).translate(0, -.02, .5), '#0e0c18')]),
  pulse: () => merge([paint(new THREE.IcosahedronGeometry(.42, 1), '#bff4ff'), paint(new THREE.TorusGeometry(.78, .09, 6, 20).rotateX(1.2), '#2fd4ff'), paint(new THREE.TorusGeometry(.78, .09, 6, 20).rotateX(1.2).rotateY(2.1), '#2f8dff'), paint(new THREE.TorusGeometry(.78, .09, 6, 20).rotateX(1.2).rotateY(4.2), '#7ae8ff')]),
  shield: () => { const s = new THREE.Shape(); s.moveTo(0, .95); s.quadraticCurveTo(.4, .72, .78, .68); s.quadraticCurveTo(.8, -.3, 0, -.95); s.quadraticCurveTo(-.8, -.3, -.78, .68); s.quadraticCurveTo(-.4, .72, 0, .95); const e = (k, d, z, c) => paint(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 6 }).scale(k, k, 1).translate(0, 0, z), c); return merge([e(1, .3, -.15, '#e9fff4'), e(.82, .4, -.2, '#19c97a'), e(.45, .5, -.25, '#baffdc')]); },
  over: () => { const s = new THREE.Shape(); for (const [i, [x, y]] of [[.18, 1], [-.62, -.12], [-.1, -.12], [-.22, -1], [.62, .2], [.08, .2]].entries()) i ? s.lineTo(x, y) : s.moveTo(x, y); const e = (k, d, c) => paint(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).scale(k, k, 1).translate(0, 0, -d / 2), c); return merge([e(1, .34, '#ffd83a'), e(.7, .44, '#fff6d0'), paint(new THREE.TorusGeometry(.95, .07, 6, 22), '#ff8a1e')]); },
};
const built = {}; const model = (k) => (built[k] ??= GEO[k]());

// Pictures for the item button are the real models, photographed once.
export function itemIcons(renderer) {
  const N = 144, rt = new THREE.WebGLRenderTarget(N, N, { samples: 4 }), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 20), out = {}, buf = new Uint8Array(N * N * 4), sun = new THREE.DirectionalLight('#fff', 3); cam.position.set(1.6, 1.5, 4); cam.lookAt(0, 0, 0); sun.position.set(2, 4, 5); sc.add(sun, new THREE.HemisphereLight('#dfe6ff', '#6a5a80', 2.4));
  const ca = renderer.getClearAlpha(), cc = renderer.getClearColor(new THREE.Color()).clone(); renderer.setClearColor('#000', 0);
  for (const k in ITEMS) { const m = new THREE.Mesh(model(k), solid); m.rotation.set(0, k === 'tyre' ? .75 : k === 'seeker' ? 2.2 : k === 'shield' || k === 'over' ? .25 : .4, k === 'turbo' ? -.35 : k === 'seeker' ? .5 : 0); m.scale.setScalar({ seeker: 1.15, tyre: .95, turbo: .95 }[k] ?? 1); sc.add(m); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sc, cam); renderer.readRenderTargetPixels(rt, 0, 0, N, N, buf); sc.remove(m); const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N); for (let r = 0; r < N; r++) for (let q = 0; q < N * 4; q++) { const v = buf[(N - 1 - r) * N * 4 + q]; im.data[r * N * 4 + q] = q % 4 === 3 ? v : 255 * (v / 255) ** (1 / 2.2); } x.putImageData(im, 0, 0); out[k] = c.toDataURL(); }
  renderer.setRenderTarget(null); renderer.setClearColor(cc, ca); rt.dispose(); return out;
}

const RAMP = { len: 13, h: 1.65 };
const rampY = (u) => RAMP.h * u ** 1.55, rampK = (u) => RAMP.h * 1.55 * u ** .55 / RAMP.len;
const G = 14.5;

export class Arcade {
  constructor(scene, fx, game) {
    Object.assign(this, { scene, fx, game, rows: [], boxes: [], ramps: [], pads: [], shots: [], spills: [], waves: [], on: false }); this.root = new THREE.Group(); scene.add(this.root);
    // capsules: a caged core that turns, in two instanced sets
    const N = (this.N = 40), cage = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; cage.push(paint(new THREE.BoxGeometry(.11, 1.5, .11).translate(Math.cos(a) * .72, 0, Math.sin(a) * .72), '#fff6ea')); } for (const y of [-.8, .8]) cage.push(paint(new THREE.CylinderGeometry(y > 0 ? .5 : .84, y > 0 ? .84 : .5, .24, 6).translate(0, y, 0), '#e4202c'), paint(new THREE.CylinderGeometry(.86, .86, .07, 6).translate(0, y * .84, 0), '#ffc83a'));
    this.cage = new THREE.InstancedMesh(merge(cage), solid, N); const core = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; varying float vI; void main(){ vP = position; vI = float(gl_InstanceID); vec4 w = modelMatrix*instanceMatrix*vec4(position,1.); vN = normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal); vV = normalize(cameraPosition-w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }', fragmentShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; varying float vI; uniform float t; void main(){ float h = t*.35 + vP.y*.3 + vI*.17; vec3 c = .55+.45*cos(6.283*(h+vec3(0.,.33,.67))); float f = pow(1.-abs(dot(normalize(vN),vV)),1.5); float b = smoothstep(.4,.5,abs(fract(vP.y*2.2-t*1.4)-.5)); gl_FragColor = vec4(c*(.35+.9*f+.4*b),1.); }' });
    this.core = new THREE.InstancedMesh(new THREE.CylinderGeometry(.6, .6, 1.3, 6), core, N); this.coreU = core.uniforms; for (const m of [this.cage, this.core]) { m.frustumCulled = false; m.count = 0; this.root.add(m); }
    this.halo = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: glowTexture(), color: '#8fd8ff', size: 5, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.halo.frustumCulled = false; this.haloP = new Float32Array(N * 3); this.halo.geometry.setAttribute('position', new THREE.BufferAttribute(this.haloP, 3)); this.root.add(this.halo);
    this.road = new THREE.Group(); this.root.add(this.road);
    // ramps and pads share one moving-arrow material
    this.arrow = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { t: { value: 0 } }, vertexShader: 'attribute vec3 q; varying vec3 v; varying float d; void main(){ v = q; vec4 p = modelViewMatrix*vec4(position,1.); d = -p.z; gl_Position = projectionMatrix*p; }',
      fragmentShader: 'varying vec3 v; varying float d; uniform float t; void main(){ float k = fract(v.y*.42 + abs(v.x)*1.15 - t*1.7), on = smoothstep(.0,.05,k)*smoothstep(.55,.48,k); float ramp = step(v.z,.5); vec3 a = mix(vec3(.05,.55,1.), vec3(1.,.42,.03), ramp), b = mix(vec3(.0,.04,.12), vec3(.05,.03,.07), ramp); float e = smoothstep(.93,.965,abs(v.x)); vec3 c = mix(mix(b, mix(a,vec3(1.),.35)*1.1, on), vec3(1.,.96,.9), e); gl_FragColor = vec4(c, mix(.92,1.,ramp)*smoothstep(520.,380.,d));\n#include <colorspace_fragment>\n}' });
    this.shotM = Object.fromEntries(['tyre', 'seeker'].map((k) => [k, [...Array(6)].map(() => { const m = new THREE.Mesh(model(k), solid); m.visible = false; this.root.add(m); return m; })]));
    const blobG = (() => { const g = new THREE.SphereGeometry(1, 14, 5, 0, 6.3, 0, 1.55), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + .2 * Math.sin(a * 3 + 1) + .13 * Math.sin(a * 5); p.setXYZ(i, p.getX(i) * k, p.getY(i) * .1, p.getZ(i) * k); } g.computeVertexNormals(); return g; })();
    this.spillM = [...Array(10)].map(() => { const m = new THREE.Mesh(blobG, new THREE.MeshStandardMaterial({ color: '#120e22', roughness: .08, metalness: .75, emissive: '#3a1f8a', emissiveIntensity: .35 })); m.visible = false; this.root.add(m); return m; });
    this.waveM = [...Array(3)].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 10, 0, 6.3, 0, 1.6), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 vP; uniform float k; void main(){ float g = step(.9,fract(vP.y*9.))+step(.93,fract(atan(vP.z,vP.x)*5.)); float f = pow(1.-vP.y,3.); gl_FragColor = vec4(vec3(.15,.8,1.)*(f*1.1+g*.35)*k,1.); }' })); m.visible = false; m.frustumCulled = false; this.root.add(m); return m; });
  }

  // ---- lay everything out on a road: ramps and pads where it is straight enough, capsules in between
  setWorld(w) {
    this.world = w; const T = (this.T = w.track), n = T.n, st = T.step, half = T.half; for (const m of [...this.road.children]) { m.geometry.dispose(); this.road.remove(m); }
    const bend = (s, a, b) => { let m = 0; for (let d = a; d <= b; d += st) m = Math.max(m, Math.abs(T.val(T.k, s + d))); return m; }, tun = (s, a, b) => { for (let d = a; d <= b; d += st) { const q = Math.floor((((s + d) % T.len) + T.len) % T.len / st) % n; if (w.inTun(q) || T.under[q]) return true; } return false; };
    const gap = (a, b) => Math.abs(this.delta(a, b)), R = []; const want = T.len > 2900 ? 5 : 4;
    for (const lim of [.0032, .0048, .0068, .009]) { const c = []; for (let s = 190; s < T.len - 150; s += 5) { const b = bend(s, -30, 105); if (b < lim && !tun(s, -20, 130)) c.push([b, s]); } c.sort((x, y) => x[0] - y[0]); for (const [, s] of c) if (R.length < want && R.every((r) => gap(r, s) > (T.len / want) * .62)) R.push(s); if (R.length >= want) break; }
    R.sort((a, b) => a - b); this.ramps = R.map((s, i) => { const wide = i % 2 === 0; return { s, lat: wide ? 0 : (i % 4 === 1 ? 1 : -1) * half * .5, w: wide ? half * 2 - 1.6 : half * .92 }; });
    const clear = (s, a, b) => this.ramps.every((r) => { const d = this.delta(r.s, s); return d < a || d > b; }); this.pads = [];
    for (let s = 90; s < T.len - 60; s += 10) if (this.pads.length < 6 && bend(s, -10, 70) < .0062 && clear(s, -45, 165) && this.pads.every((p) => gap(p.s, s) > 330)) this.pads.push({ s, lat: (this.pads.length % 2 ? 1 : -1) * half * .45, w: 3.4, len: 7.5 });
    this.boxes = []; const rows = T.len > 2900 ? 6 : 5; for (let k = 0; k < rows; k++) { const s0 = 130 + (k + .35) * (T.len - 170) / rows; let s = s0; for (let q = 0; q < 24; q++) { s = s0 + (q % 2 ? -1 : 1) * Math.ceil(q / 2) * 12; if (clear(s, -20, 150) && this.pads.every((p) => gap(p.s, s) > 22) && s > 100 && s < T.len - 40) break; } for (let j = 0; j < 5; j++) this.boxes.push({ s, lat: (j - 2) * (half - 1.5) / 2, off: 0, k: 1 }); } this.boxes.length = Math.min(this.boxes.length, this.N);
    this.build(); this.reset();
  }
  build() {
    const T = this.T, Ps = [], qs = [], Pd = [], v = new THREE.Vector3(), at = (s, l, h) => { T.at(s, l, v); return [v.x, v.y + h, v.z]; }; const quad = (a, b, c, d, qa, qb, qc, qd) => { Ps.push(...a, ...b, ...c, ...a, ...c, ...d); qs.push(...qa, ...qb, ...qc, ...qa, ...qc, ...qd); };
    for (const r of this.ramps) { const N = 7, w = r.w / 2, L = RAMP.len; for (let i = 0; i < N; i++) { const u = i / N, u2 = (i + 1) / N, h = rampY(u) + .03, h2 = rampY(u2) + .03, s = r.s + u * L, s2 = r.s + u2 * L; quad(at(s, r.lat - w, h), at(s, r.lat + w, h), at(s2, r.lat + w, h2), at(s2, r.lat - w, h2), [-1, u * L, 0], [1, u * L, 0], [1, u2 * L, 0], [-1, u2 * L, 0]); for (const sd of [-1, 1]) { const o = r.lat + sd * w; Pd.push([at(s, o, -.1), at(s2, o, -.1), at(s2, o, h2), at(s, o, h)]); const o2 = o + sd * .32; Pd.push([at(s, o, h + .2), at(s2, o, h2 + .2), at(s2, o2, h2 + .2), at(s, o2, h + .2), 1]); Pd.push([at(s, o2, -.1), at(s2, o2, -.1), at(s2, o2, h2 + .2), at(s, o2, h + .2)]); Pd.push([at(s, o, h), at(s2, o, h2), at(s2, o, h2 + .2), at(s, o, h + .2), 1]); } } const e = r.s + L; Pd.push([at(e, r.lat - w - .3, -.1), at(e, r.lat + w + .3, -.1), at(e, r.lat + w + .3, RAMP.h + .03), at(e, r.lat - w - .3, RAMP.h + .03)]);
      // posts with a lit hoop to fly under
      r.hoop = [at(e + 26, 0, 0), T.headAt(e + 26)]; }
    for (const p of this.pads) { const N = 3, w = p.w / 2; for (let i = 0; i < N; i++) { const a = i / N * p.len, b = (i + 1) / N * p.len; quad(at(p.s + a, p.lat - w, .07), at(p.s + a, p.lat + w, .07), at(p.s + b, p.lat + w, .07), at(p.s + b, p.lat - w, .07), [-1, a, 1], [1, a, 1], [1, b, 1], [-1, b, 1]); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Ps), 3)); g.setAttribute('q', new THREE.BufferAttribute(new Float32Array(qs), 3)); const m = new THREE.Mesh(g, this.arrow); m.renderOrder = 2; this.road.add(m);
    const sp = [], sc = [], dark = [.05, .05, .09], hot = [1, .75, .2]; for (const [a, b, c, d, l] of Pd) { sp.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 6; i++) sc.push(...(l ? hot : dark)); } const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sp), 3)); sg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(sc), 3)); this.road.add(new THREE.Mesh(sg, bright));
    const w = T.half + 2.6, hoops = this.ramps.map((r) => { const l = [paint(new THREE.TorusGeometry(w, .32, 6, 26, Math.PI).translate(0, .4, 0), '#ff7a1e'), paint(new THREE.TorusGeometry(w - .55, .12, 5, 26, Math.PI).translate(0, .4, 0), '#fff2c8')]; for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * Math.PI; l.push(paint(new THREE.ConeGeometry(.34, 1.1, 4).translate(0, w + .8, 0).rotateZ(a - Math.PI / 2).translate(0, .4, 0), i % 2 ? '#ffc83a' : '#e4202c')); } return merge(l).rotateY(-r.hoop[1]).translate(...r.hoop[0]); }); if (hoops.length) this.road.add(new THREE.Mesh(merge(hoops), bright));
  }
  delta(a, b) { const L = this.T.len; let d = (b - a) % L; if (d > L / 2) d -= L; if (d < -L / 2) d += L; return d; }
  reset() { for (const b of this.boxes) b.off = 0; for (const l of Object.values(this.shotM)) for (const m of l) m.visible = false; for (const m of [...this.spillM, ...this.waveM]) m.visible = false; this.shots = []; this.spills = []; this.waves = []; this.warn = 0; }
  start(ev) { this.reset(); this.on = !this.game.real && ['race', 'duel', 'knock'].includes(ev.kind); this.show(true); }
  show(v) { this.cage.visible = this.core.visible = this.halo.visible = v && this.on; this.road.visible = !this.game.real; }

  // ---- height above the road: ramps, flight, landing, stunts
  onRamp(s, lat, slack = 0) { if (this.game.real) return null; for (const r of this.ramps) { const d = this.delta(r.s, s); if (d >= 0 && d <= RAMP.len && Math.abs(lat - r.lat) < r.w / 2 + slack) return { r, u: d / RAMP.len }; } return null; }
  fly(c, dt) {
    const g = this.game; c.h ??= 0; c.vy ??= 0; const up = this.onRamp(c.s, c.lat);
    if (!c.air) {
      if (up) { const y = rampY(up.u); if (y - c.h > .9 && !c.ramp) c.v *= .985; c.h = y > c.h ? Math.min(y, c.h + Math.max(6, c.v * .4) * dt) : y; c.tilt = Math.atan(rampK(up.u)); c.ramp = up.r; }
      else if (c.ramp) { const over = this.delta(c.ramp.s + RAMP.len, c.s) >= -.5, r = c.ramp; c.ramp = null; c.air = true; c.airT = 0; c.trick = null; c.tricks = 0; c.vy = over ? clamp(c.v * .17, 3.6, 10.2) : 0; c.big = over; if (over) { c.jumps = (c.jumps ?? 0) + 1; if (c.me) g.to(c).onEvent('jump'); else if (c.v > 25 && !c.ghost && Math.random() < .75) c.flip = .15 + Math.random() * .25; } }
      else { c.tilt = (c.tilt ?? 0) * Math.max(0, 1 - 12 * dt); c.h = 0; }
      c.sq = (c.sq ?? 0) + (c.sv ?? 0) * dt; c.sv = ((c.sv ?? 0) - c.sq * 260 * dt) * Math.max(0, 1 - 11 * dt); return;
    }
    c.airT += dt; c.vy -= G * this.world.low * dt; c.h += c.vy * dt; c.tilt += (clamp(c.vy * .022, -.16, .2) - c.tilt) * Math.min(1, dt * 5); if (c.flip && c.airT > c.flip) { c.flip = 0; this.stunt(c, Math.random() * 3 - 1 | 0); }
    if (c.trick) { c.trick.t += dt / .56; if (c.trick.t >= 1) { c.tricks++; if (c.me) g.to(c).onEvent('trick', c.trick); c.last = c.trick.k; c.trick = null; } }
    const floor = up ? rampY(up.u) : 0; if (c.h <= floor && c.vy < 0) { c.h = floor; c.air = false; c.ramp = up?.r ?? null; const hard = -c.vy; c.vy = 0; c.sv = -clamp(hard * .16, .3, 1.7); const cut = c.trick && c.trick.t < .8 && !c.ghost; if (c.trick && !cut) c.tricks++; c.trick = null; const n = cut ? 0 : c.tricks; c.tricks = 0; this.fx.ring({ x: c.x, y: c.y + .1, z: c.z }, hard, c.v, c.dir); if (cut) { c.v *= .72; } else if (n) this.push(c, Math.min(3, n)); if (c.me) { g.stunted(n, cut); g.onEvent('land', { hard, n, cut, t: c.airT }); } }
  }
  // a stunt: straight up is a flip, with steering it is a roll to that side. The second one in the same jump is a harder version.
  stunt(c, dir) { if (!c.air || c.trick || c.airT < .08 || c.h < .5) return false; const again = c.tricks > 0; c.trick = dir ? { k: again ? 'Corkscrew' : 'Barrel roll', t: 0, r: dir, y: again ? dir : 0, x: 0 } : { k: again ? 'Front flip' : 'Backflip', t: 0, r: 0, y: 0, x: again ? -1 : 1 }; if (c.me) this.game.to(c).onEvent('stunt'); return true; }
  push(c, lv, t) { const L = LEVELS[lv]; c.boost = Math.max(c.boost, t ?? L.t); c.pushK = L.push; c.pushL = lv; }

  // ---- items
  roll(c) { if (c.item || c.rollT > 0) return; const n = this.game.left(), pl = this.game.order.filter((x) => !x.out).indexOf(c), f = n > 1 ? pl / (n - 1) : 0; c.next = draw(f <= .01 ? ODDS.first : f > .75 && n > 2 ? ODDS.last : ODDS.mid); const sk = this.game.sk; if (!c.me && (this.game.easy || Math.random() < (sk.calm ?? 0))) c.next = 'turbo'; c.rollT = c.me ? 1.05 : .8; c.hold = rnd(.8, 4.5) * sk.wait; if (c.me) this.game.to(c).onEvent('box'); }
  ahead(c, far = 260) { let b = null, m = far; for (const o of this.game.cars) { if (o === c || o.ghost || o.out || o.done) continue; const d = o.prog - c.prog; if (d > 0 && d < m) { m = d; b = o; } } return b; }
  mesh(k) { return this.shotM[k].find((m) => !m.visible) ?? null; }
  use(c) {
    const k = c.item; if (!k || c.spinT > 0) return false; const g = this.game, T = this.T; c.item = null;
    if (k === 'turbo') { this.push(c, 3, 1.7); c.nitro = Math.min(1, c.nitro + .25); } if (k === 'shield') c.shield = 9; if (k === 'over') { c.over = 5; c.drift = 0; }
    if (k === 'tyre' || k === 'seeker') { const m = this.mesh(k); if (m) { m.visible = true; const tgt = k === 'seeker' ? this.ahead(c) : null; this.shots.push({ k, m, own: c, s: c.s + 4, lat: clamp(c.lat, -T.half + .8, T.half - .8), h: c.h + .75, v: Math.max(c.v + 24, k === 'seeker' ? 88 : 66), vl: k === 'tyre' ? clamp((c.steer || 0) * 14, -12, 12) + rnd(-1.5, 1.5) : 0, t: 0, tgt, hits: 0 }); } }
    if (k === 'oil') { const o = this.spills.length >= 10 ? this.spills.shift() : null; const m = o?.m ?? this.spillM.find((q) => !q.visible); m.visible = true; this.spills.push({ m, s: c.s - 4.5, lat: c.lat, t: 0, own: c }); }
    if (k === 'pulse') { const m = this.waveM.find((q) => !q.visible) ?? this.waveM[0]; m.visible = true; this.waves = this.waves.filter((q) => q.m !== m); this.waves.push({ m, c, t: 0, hit: new Set([c]) }); }
    g.to(c).onEvent('use', { k, c, me: c.me }); return true;
  }
  // everything that can knock a car about ends here
  strike(c, by, soft) {
    if (c.ghost || c.out || c.done || c.inv > 0 || c.over > 0) return false; const g = this.game; A.set(c.x, c.y + c.h + .8, c.z);
    if (c.shield > 0) { c.shield = 0; c.inv = 1; this.fx.burst(A, ['#3dffa0', '#e9fff4'], 26, 11); g.to(c).onEvent('block', { c }); return false; }
    c.inv = soft ? 1.6 : 2.6; c.drift = 0; c.boost = 0; c.nos = false; if (soft) { c.zap = 1.5; c.v *= .72; } else { c.spinT = 1.05; c.spinD = Math.random() < .5 ? -1 : 1; c.v *= .5; if (!c.air) { c.air = true; c.airT = 1; c.vy = 4; c.tricks = 0; c.trick = null; c.h = Math.max(c.h, .05); } this.fx.burst(A, ['#ffd23f', '#ff6a2a', '#fff6ea'], 30, 13); for (let i = 0; i < 6; i++) this.fx.puff(A, 0, 0, '#5a5468', 2, 1); }
    g.to(c.me ? c : by).onEvent('struck', { c, by, me: c.me, mine: by?.me && !c.me, soft }); return true;
  }

  // rivals decide when to use what they hold
  plan(c, dt) {
    if (!c.item || c.spinT > 0 || (c.hold -= dt) > 0) return; const near = (a, b) => this.game.cars.some((o) => o !== c && !o.out && !o.ghost && !o.done && o.prog - c.prog > a && o.prog - c.prog < b), k = c.item, straight = Math.abs(this.T.val(this.T.k, c.s + c.v * .5)) < .006;
    if (k === 'seeker' ? near(12, 200) : k === 'tyre' ? near(8, 60) && straight : k === 'oil' ? near(-45, -5) : k === 'pulse' ? near(-40, 45) : k === 'shield' ? c.hold < -1 || this.shots.some((s) => s.tgt === c) : straight || c.hold < -4) { this.use(c); } else if (c.hold < -14) { this.use(c); }
  }

  step(dt) {
    if (this.game.real) return;
    const g = this.game, T = this.T, t = g.t, cars = g.cars, live = g.racing; this.coreU.t.value = this.arrow.uniforms.t.value = t;
    for (const c of cars) { for (const k of ['shield', 'over', 'inv', 'zap', 'spinT']) if (c[k] > 0) c[k] -= dt; if (c.rollT > 0 && (c.rollT -= dt) <= 0) { c.item = c.next; if (c.me) g.to(c).onEvent('got', c.item); } if (c.ai && this.on && live) this.plan(c, dt);
      if (c.h < .4 && !c.ghost) for (const p of this.pads) { const d = this.delta(p.s, c.s); if (d > 0 && d < p.len + c.v * dt && Math.abs(c.lat - p.lat) < p.w / 2 + .5 && !(c.padT > t)) { c.padT = t + 1; this.push(c, 2, 1); if (c.me) g.to(c).onEvent('pad'); } } }
    // capsules
    if (this.on) { const N = this.boxes.length; this.cage.count = this.core.count = N; this.halo.geometry.setDrawRange(0, N); for (let i = 0; i < N; i++) { const b = this.boxes[i]; if (b.off > 0) { b.off -= dt; b.k = 0; } else b.k = Math.min(1, b.k + dt * 3);
        if (b.off <= 0) for (const c of cars) { if (c.ghost || c.out || c.h > 2.6) continue; const d = this.delta(b.s, c.s); if (d > -2.4 && d < 2.4 + c.v * dt && Math.abs(c.lat - b.lat) < 1.65) { b.off = 5; b.k = 0; T.at(b.s, b.lat, A); A.y += 1.4; this.fx.burst(A, ['#2fd4ff', '#ffc83a', '#ff4fc0', '#fff6ea'], c.me ? 26 : 10, 9); if (live) this.roll(c); if (c.me && live) g.to(c).onEvent('smash'); break; } }
        T.at(b.s, b.lat, P); P.y += 1.42 + Math.sin(t * 2.6 + i) * .14; if (b.k <= 0) { this.cage.setMatrixAt(i, OFF); this.core.setMatrixAt(i, OFF); this.haloP.set([0, -9999, 0], i * 3); continue; } const e = 1 - (1 - b.k) ** 3; M.compose(P, Q.setFromEuler(E.set(Math.sin(t + i) * .14, t * 1.8 + i, .2)), S.setScalar(e * 1.02)); this.cage.setMatrixAt(i, M); this.core.setMatrixAt(i, M); this.haloP.set([P.x, P.y, P.z], i * 3); }
      this.cage.instanceMatrix.needsUpdate = this.core.instanceMatrix.needsUpdate = this.halo.geometry.attributes.position.needsUpdate = true; }
    // things on their way to someone
    this.warn = 0; for (const o of this.shots) {
      o.t += dt; const seek = o.k === 'seeker'; if (seek && (!o.tgt || o.tgt.done || o.tgt.out)) o.tgt = null; let dead = o.t > (seek ? 7 : 5.5);
      if (seek) { const q = o.tgt, d = q ? this.delta(o.s, q.s) : 999, want = q && d < 60 ? q.lat : T.val(T.line, o.s + 20) * .7; o.v = q ? clamp(o.v + dt * 30, q.v + 16, 120) : o.v; o.lat += clamp((want - o.lat) * 5, -16, 16) * dt; o.h += ((q && d < 40 ? q.h + .7 : 1.3) - o.h) * Math.min(1, dt * 6); if (q?.me && d > -5) this.warn = Math.max(this.warn, clamp(1.15 - d / 220, .1, 1)); }
      else { o.v = Math.max(38, o.v - dt * 7); o.lat += o.vl * dt; const L = T.half + .4; if (Math.abs(o.lat) > L) { o.lat = Math.sign(o.lat) * L; o.vl *= -.95; o.hits++; T.at(o.s, o.lat, A); A.y += .6; this.fx.burst(A, ['#ffd27a'], 5, 6); const m = g.me; if (Math.abs(this.delta(o.s, m.s)) < 80) g.onEvent('bounce'); if (o.hits > 5) dead = true; } o.h = .85 + Math.abs(Math.sin(o.t * 7)) * .5; }
      o.s = (o.s + o.v * dt + T.len) % T.len;
      for (const c of cars) { if (c.ghost || c.out || (c === o.own && o.t < .9)) continue; if (Math.abs(this.delta(o.s, c.s)) < 2.6 + Math.abs(o.v - c.v) * dt && Math.abs(c.lat - o.lat) < 1.75 && c.h < 3) { this.strike(c, o.own); dead = true; break; } }
      if (seek) for (const p of this.spills) if (Math.abs(this.delta(o.s, p.s)) < 2 && Math.abs(p.lat - o.lat) < 1.4 && o.h < 1) dead = true;
      T.at(o.s, o.lat, A); o.m.position.set(A.x, A.y + o.h, A.z); const hd = -T.headAt(o.s); if (seek) { o.m.rotation.set(0, hd, Math.sin(o.t * 9) * .5); this.fx.trail(A.x + Math.sin(hd) * .9, A.y + o.h, A.z + Math.cos(hd) * .9, '#ff5a2a', '#ffd23f'); } else o.m.rotation.set(0, hd + Math.PI / 2 - o.vl * .03, o.t * 22, 'YXZ');
      if (dead) { o.dead = true; o.m.visible = false; A.y += o.h; this.fx.burst(A, ['#ff8a3a', '#ffd23f'], 14, 8); if (Math.abs(this.delta(o.s, g.me.s)) < 120) g.onEvent('pop'); }
    } if (this.shots.some((o) => o.dead)) this.shots = this.shots.filter((o) => !o.dead);
    for (const o of this.spills) { o.t += dt; T.at(o.s, o.lat, A); const e = Math.min(1, o.t * 4) * (o.t > 22 ? Math.max(0, 1 - (o.t - 22)) : 1); o.m.position.set(A.x, A.y + .04, A.z); o.m.scale.set(1.9 * e, 1, 1.9 * e); if (o.t > 23) { o.dead = true; o.m.visible = false; continue; } if (o.t > .5) for (const c of cars) if (!c.ghost && !c.out && c.h < .35 && !(c.inv > 0) && Math.abs(this.delta(o.s, c.s)) < 1.9 + c.v * dt * .5 && Math.abs(c.lat - o.lat) < 1.75) { this.strike(c, o.own); o.dead = true; o.m.visible = false; break; } } if (this.spills.some((o) => o.dead)) this.spills = this.spills.filter((o) => !o.dead);
    for (const o of this.waves) { o.t += dt / .75; const r = 3 + 58 * (1 - (1 - Math.min(1, o.t)) ** 2); o.m.position.set(o.c.x, o.c.y, o.c.z); o.m.scale.set(r, r * .35, r); o.m.material.uniforms.k.value = Math.max(0, 1 - o.t); for (const c of cars) if (!o.hit.has(c) && Math.hypot(c.x - o.c.x, c.z - o.c.z) < r) { o.hit.add(c); this.strike(c, o.c, true); } if (o.t >= 1) { o.dead = true; o.m.visible = false; } } if (this.waves.some((o) => o.dead)) this.waves = this.waves.filter((o) => !o.dead);
  }
}
