// Everything that flies, smokes, sparks or glows. All solid little shapes in a few instanced pools.
import * as THREE from 'three';
import { glowTexture } from './world.js';
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), D = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), E = new THREE.Euler(), OFF = new THREE.Matrix4().makeScale(0, 0, 0), rnd = (a, b) => a + Math.random() * (b - a);

class Pool {
  constructor(scene, geo, mat, n, order = 3) { this.m = new THREE.InstancedMesh(geo, mat, n); this.m.frustumCulled = false; this.m.renderOrder = order; this.p = []; this.n = n; this.i = 0; for (let k = 0; k < n; k++) { this.m.setMatrixAt(k, OFF); this.m.setColorAt(k, C.set('#fff')); this.p.push({ l: 0 }); } this.live = false; scene.add(this.m); }
  add(o) { const i = this.i; this.i = (i + 1) % this.n; const p = this.p[i]; p.x = o.x; p.y = o.y; p.z = o.z; p.vx = o.vx ?? 0; p.vy = o.vy ?? 0; p.vz = o.vz ?? 0; p.s = o.s; p.g = o.g ?? 0; p.d = o.d ?? 0; p.l = p.t = o.t; p.r = Math.random() * 6; p.w = o.w ?? 0; this.m.setColorAt(i, C.set(o.c).multiplyScalar(o.k ?? 1)); this.m.instanceColor.needsUpdate = true; this.live = true; }
  step(dt, shape) { if (!this.live) return; let any = false; for (let i = 0; i < this.n; i++) { const p = this.p[i]; if (p.l <= 0) continue; p.l -= dt; if (p.l <= 0) { this.m.setMatrixAt(i, OFF); continue; } any = true; p.vy -= p.g * dt; const k = Math.max(0, 1 - p.d * dt); p.vx *= k; p.vy *= k; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.g && p.y < p.floor) { p.y = p.floor; p.vy *= -.4; } shape(p, 1 - p.l / p.t, i); this.m.setMatrixAt(i, M); } this.m.instanceMatrix.needsUpdate = true; this.live = any; }
  clear() { for (let i = 0; i < this.n; i++) { this.p[i].l = 0; this.m.setMatrixAt(i, OFF); } this.m.instanceMatrix.needsUpdate = true; this.live = false; }
}

export class FX {
  constructor(scene) {
    this.scene = scene;
    this.smoke = new Pool(scene, new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ flatShading: true, transparent: true, opacity: .3, depthWrite: false }), 150);
    this.spark = new Pool(scene, new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), 260, 4);
    this.conf = new Pool(scene, new THREE.BoxGeometry(1, .04, .6), new THREE.MeshLambertMaterial({ flatShading: true }), 220);
    // rubber on the road
    const N = (this.skN = 700); const g = new THREE.BufferGeometry(); this.skP = new Float32Array(N * 12); this.skA = new Float32Array(N * 4); const ix = []; for (let i = 0; i < N; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); g.setAttribute('position', new THREE.BufferAttribute(this.skP, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('a', new THREE.BufferAttribute(this.skA, 1).setUsage(THREE.DynamicDrawUsage)); g.setIndex(ix);
    this.sk = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'attribute float a; varying float v; void main(){ v=a; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float v; void main(){ gl_FragColor = vec4(.03,.03,.045,v); }' })); this.sk.frustumCulled = false; this.sk.renderOrder = 2; scene.add(this.sk); this.skI = 0;
    // air rushing past
    const L = 46; this.air = new THREE.InstancedMesh(new THREE.BoxGeometry(.022, .022, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), L); this.air.frustumCulled = false; this.airP = [...Array(L)].map(() => ({ a: rnd(0, 6.283), r: rnd(2.4, 7), z: rnd(-60, 4) })); scene.add(this.air); this.airK = 0;
    this.shake = 0;
  }
  clear() { this.smoke.clear(); this.spark.clear(); this.conf.clear(); this.skA.fill(0); this.sk.geometry.attributes.a.needsUpdate = true; this.airK = 0; this.shake = 0; }
  puff(p, vx, vz, c = '#e8e4ea', s = 1, t = .9) { this.smoke.add({ x: p.x + rnd(-.2, .2), y: p.y + .15, z: p.z + rnd(-.2, .2), vx: vx * .25 + rnd(-.8, .8), vy: rnd(.6, 1.6), vz: vz * .25 + rnd(-.8, .8), s: s * rnd(.7, 1.25), t: t * rnd(.7, 1.2), d: 1.4, c }); }
  sparks(p, vx, vz, nx, nz, n) { for (let i = 0; i < n; i++) { const q = this.spark.p[this.spark.i]; q.floor = p.y - .3; this.spark.add({ x: p.x, y: p.y + rnd(0, .5), z: p.z, vx: vx * rnd(.3, .8) + nx * rnd(1, 7) + rnd(-2, 2), vy: rnd(1, 6), vz: vz * rnd(.3, .8) + nz * rnd(1, 7) + rnd(-2, 2), s: rnd(.03, .06), t: rnd(.25, .6), g: 16, c: Math.random() < .5 ? '#ffd27a' : '#ff8a3a', k: 1.6 }); } }
  confetti(p) { for (let i = 0; i < 120; i++) this.conf.add({ x: p.x + rnd(-9, 9), y: p.y + rnd(6, 13), z: p.z + rnd(-9, 9), vx: rnd(-3, 3), vy: rnd(-1, 4), vz: rnd(-3, 3), s: rnd(.12, .3), t: rnd(3, 6), d: 1.1, g: 2.4, w: rnd(3, 9), c: ['#e4202c', '#fff6ea', '#22d3ff', '#ffc21f', '#ff6fae'][i % 5] }); }
  firework(x, y, z, c) { for (let i = 0; i < 46; i++) { const a = rnd(0, 6.283), u = rnd(-1, 1), r = Math.sqrt(1 - u * u), v = rnd(26, 34); const q = this.spark.p[this.spark.i]; q.floor = -99; this.spark.add({ x, y, z, vx: Math.cos(a) * r * v, vy: u * v, vz: Math.sin(a) * r * v, s: .55, t: rnd(1, 1.7), g: 9, d: 1.1, c, k: 1.5 }); } }
  skid(a0, b0, a1, b1, alpha) { const i = this.skI; this.skI = (i + 1) % this.skN; const p = this.skP, o = i * 12; p[o] = a0.x; p[o + 1] = a0.y; p[o + 2] = a0.z; p[o + 3] = b0.x; p[o + 4] = b0.y; p[o + 5] = b0.z; p[o + 6] = a1.x; p[o + 7] = a1.y; p[o + 8] = a1.z; p[o + 9] = b1.x; p[o + 10] = b1.y; p[o + 11] = b1.z; this.skA.fill(alpha, i * 4, i * 4 + 4); this.sk.geometry.attributes.position.needsUpdate = this.sk.geometry.attributes.a.needsUpdate = true; }
  update(dt, cam, rush) {
    this.smoke.step(dt, (p, u) => { const n = Math.hypot(p.x - cam.position.x, p.y - cam.position.y, p.z - cam.position.z), s = Math.min(1, Math.max(0, (n - 2.4) / 4)) * p.s * (.32 + 1.5 * Math.sqrt(u)) * (u > .55 ? (1 - u) / .45 : 1); M.compose(P.set(p.x, p.y, p.z), Q.setFromEuler(E.set(p.r, p.r * 2 + u, 0)), S.setScalar(s)); });
    this.spark.step(dt, (p, u) => { D.set(p.vx, p.vy, p.vz); const l = D.length(); M.compose(P.set(p.x, p.y, p.z), Q.setFromUnitVectors(Z, D.divideScalar(l || 1)), S.set(p.s * (1 - u), p.s * (1 - u), p.s + l * .035)); });
    this.conf.step(dt, (p, u) => { M.compose(P.set(p.x + Math.sin(p.r + u * 9) * .5, p.y, p.z), Q.setFromEuler(E.set(p.r + u * p.w * 3, p.r, u * p.w * 4)), S.setScalar(p.s * (u > .85 ? (1 - u) / .15 : 1))); });
    this.airK += (rush - this.airK) * Math.min(1, dt * 5); this.air.visible = this.airK > .03; if (this.air.visible) { this.air.material.opacity = this.airK * .5; this.airP.forEach((p, i) => { p.z += dt * (60 + 150 * this.airK); if (p.z > 4) { p.z = rnd(-75, -45); p.a = rnd(0, 6.283); p.r = rnd(2.6, 7.5); } M.compose(P.set(Math.cos(p.a) * p.r * 1.7, Math.sin(p.a) * p.r, p.z), Q.identity(), S.set(1, 1, 3 + 9 * this.airK)); M.premultiply(cam.matrixWorld); this.air.setMatrixAt(i, M); }); this.air.instanceMatrix.needsUpdate = true; }
    this.shake = Math.max(0, this.shake - dt * 2.4);
  }
}

// Things fixed to a car: soft shadow, exhaust flames, headlight pool and tail glow.
const shadowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), flameGeo = new THREE.ConeGeometry(.5, 1, 7, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5); let shMat, flA, flB, poolMat, tailM;
export function dress(car, dark, mine = true) {
  const u = car.userData; if (!shMat) {
    shMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, vertexShader: 'varying vec2 v; void main(){ v = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; void main(){ vec2 q = max(abs(v)-vec2(.45,.62), 0.)/vec2(.55,.38); gl_FragColor = vec4(.02,.015,.05,.72*pow(1.-min(1.,length(q)),1.6)); }' });
    flA = new THREE.MeshBasicMaterial({ color: '#3fc8ff', transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); flB = new THREE.MeshBasicMaterial({ color: '#f2fbff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    poolMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { k: { value: .34 } }, vertexShader: 'varying vec2 v; void main(){ v = vec2(uv.x*2.-1., uv.y); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float k; varying vec2 v; void main(){ float w = .16+.75*v.y; float a = (exp(-pow((v.x-.10)/w,2.)*3.)+exp(-pow((v.x+.10)/w,2.)*3.))*smoothstep(0.,.1,v.y)*pow(1.-v.y,1.5); gl_FragColor = vec4(vec3(1.,.93,.78)*a*k,1.); }' });
    tailM = new THREE.PointsMaterial({ map: glowTexture(), color: '#ff2a2a', size: 1.5, transparent: true, opacity: .75, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  }
  const sh = new THREE.Mesh(shadowGeo, shMat); sh.scale.set(u.W * 1.45, 1, u.L * 1.28); sh.position.y = .035; sh.renderOrder = 2; car.add(sh); u.shadow = sh;
  u.flames = u.pipes.map((p) => { const f = new THREE.Group(), a = new THREE.Mesh(flameGeo, flA), b = new THREE.Mesh(flameGeo, flB); a.scale.set(.42, .42, .95); b.scale.set(.22, .22, .5); f.add(a, b); f.position.copy(p); f.visible = false; u.body.add(f); return f; });
  if (dark > .4 && mine) { const p = new THREE.Mesh(shadowGeo, poolMat); p.scale.set(13, 1, 30); p.position.set(0, .05, -u.L / 2 - 14.6); p.renderOrder = 2; car.add(p); u.pool = p; }
  const g = new THREE.BufferGeometry().setFromPoints(u.tailAt.map((v) => v.clone().add(new THREE.Vector3(0, 0, .1)))); u.glow = new THREE.Points(g, tailM.clone()); u.glow.material.opacity = dark > .4 ? .7 : .25; u.glowK = u.glow.material.opacity; u.body.add(u.glow); return car;
}
