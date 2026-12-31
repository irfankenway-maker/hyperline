// The race: driving, rivals, rules and camera. No page elements in here; news goes out through onEvent.
import * as THREE from 'three';
import { makeCar } from './cars.js';
import { dress } from './fx.js';
import { SPECS, ORDER, AREAS, DRIVERS, perf as perfOf, foePerf, goalsOf, gridOf, SKILL, mode } from './career.js';
import { input, settings } from './input.js';
import { isReal } from './settings.js';
import * as R from './real.js';
import { Close, isClose } from './close.js';
import { Contact } from './contact.js';
import { Arcade, LEVELS, levelOf } from './arcade.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), lerp = (a, b, t) => a + (b - a) * t, ease = (k, dt) => 1 - Math.exp(-k * dt);
const A = new THREE.Vector3(), B = new THREE.Vector3(), L = {}, V3 = () => new THREE.Vector3();
const GRIP = 1.16;   // everyone corners a little harder than real life allows
const QA = new THREE.Quaternion(), EU = new THREE.Euler(), PV = new THREE.Vector3(), CO = new THREE.Color(), WHT = new THREE.Color('#fff');
export const FIELD = 10; // cars in every event
// how good each rival is, best first; the first three set how hard the podium is
const FORM_R = [1, .985, .965, .945, .925, .905, .885, .865, .845], FORM = [1.03, 1.005, .985, .965, .945, .93, .915, .9, .885];
const GEARS = [0, 17, 30, 44, 58, 73, 89, 200];

// Two players share one race. What belongs to one driver (car, camera, marks, result, hands) is kept in a seat, and the game sits down
// in one seat at a time, so the driving, the camera and the rules below are the same code for one player and for two.
const SEAT = ['me', 'cam', 'camP', 'camL', 'fov', 'cy', 'cw', 'cb', 'ch', 'lag', 'orbit', 'hits', 'near', 'tow', 'marks', 'points', 'crisp', 'mk', 'combo', 'comboT', 'run', 'driftBest', 'style', 'result', 'endT', 'launch', 'lapT', 'place_', 'rubT', 'hitT', 'brWas', 'mute', 'wantS', 'itWas', 'wasDrift', 'boom', 'easy'];
export class Game {
  constructor(scene, fx, cam) { Object.assign(this, { scene, fx, cam, cars: [], mode: 'show', t: 0, onEvent: () => {}, slow: 1, garage: null, real: isReal() }); this.camP = V3(); this.camL = V3(); this.fov = 60; this.line = this.makeLine(); this.arcade = new Arcade(scene, fx, this); this.contact = new Contact(this); }

  sit(i) { const S = this.seats; if (!S || i === this.at) return this; const o = S[this.at], n = S[i]; for (const k of SEAT) { o[k] = this[k]; this[k] = n[k]; } o.shake = this.fx.shake; this.fx.shake = n.shake; Object.assign(input, n.input); this.at = i; return this; }
  get racing() { return this.seats ? this.seats.some((s, i) => !(i === this.at ? this.result : s.result)) : !this.result; }
  // news about a car goes to whoever drives it
  to(c) { return this.seats && c?.seat !== undefined ? this.sit(c.seat) : this; }
  each(f) { for (let i = 0; i < this.seats.length; i++) { this.sit(i); f(this.seats[i], i); } this.sit(0); }

  // ---- the coloured line on the road that says when to brake
  makeLine() {
    const N = (this.lnN = 46), g = new THREE.BufferGeometry(); this.lnP = new Float32Array(N * 6); this.lnC = new Float32Array(N * 6); this.lnS = new Float32Array(N * 4); const ix = []; for (let i = 0; i < N - 1; i++) { const o = i * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(this.lnP, 3)); g.setAttribute('c', new THREE.BufferAttribute(this.lnC, 3)); g.setAttribute('q', new THREE.BufferAttribute(this.lnS, 2)); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { a: { value: 0 } }, vertexShader: 'attribute vec3 c; attribute vec2 q; varying vec3 vC; varying vec2 vQ; varying float d; void main(){ vC=c; vQ=q; vec4 p = modelViewMatrix*vec4(position,1.); d=-p.z; gl_Position = projectionMatrix*p; }', fragmentShader: 'uniform float a; varying vec3 vC; varying vec2 vQ; varying float d; void main(){ float k = fract(vQ.y/4.2 + abs(vQ.x)*.32); float on = smoothstep(.0,.06,k)*smoothstep(.56,.5,k); gl_FragColor = vec4(vC, on*a*smoothstep(5.,13.,d)*smoothstep(190.,90.,d)*.85);\n#include <colorspace_fragment>\n}' })); m.frustumCulled = false; m.renderOrder = 2; this.scene.add(m); return m;
  }
  paintLine(p, dt) {
    const T = this.world.track, on = this.mode === 'race' && (this.real ? settings.lineR : settings.line) && !this.result && this.count <= 0, u = this.line.material.uniforms.a; u.value += ((on ? 1 : 0) - u.value) * (1 - .92 ** (dt * 60)); this.line.visible = u.value > .02; if (!this.line.visible) return;
    let v = p.v; const s0 = Math.floor(p.s / 4) * 4, W = .8; for (let i = 0; i < this.lnN; i++) { const s = s0 + 4 + i * 4, l = T.val(T.line, s), safe = T.val(p.safe, s), h = T.headAt(s); T.at(s, l, A); const rx = Math.cos(h), rz = Math.sin(h), o = i * 6; this.lnP.set([A.x - rx * W, A.y + .06, A.z - rz * W, A.x + rx * W, A.y + .06, A.z + rz * W], o); const over = clamp((v - safe) / 9, -1, 1), r = over < 0 ? lerp(1, .05, clamp(-over * 1.6, 0, 1)) : 1, g = over < 0 ? .78 : lerp(.7, .03, over), b = over < 0 ? lerp(.02, .32, clamp(-over * 1.6, 0, 1)) : .02; let r_ = r, g_ = g, b_ = b; if (this.real) { const q = clamp((v - safe + 3) / 9, 0, 1), w = q < .5 ? q * 2 : 2 - q * 2; r_ = lerp(q < .5 ? .05 : 1, 1, w); g_ = lerp(q < .5 ? .16 : .02, .75, w); b_ = lerp(q < .5 ? 1 : .06, .8, w); } for (const k of [0, 3]) { this.lnC[o + k] = r_; this.lnC[o + k + 1] = g_; this.lnC[o + k + 2] = b_; } this.lnS.set([-1, s, 1, s], i * 4); }
    const a = this.line.geometry.attributes; a.position.needsUpdate = a.c.needsUpdate = a.q.needsUpdate = true;
  }

  // ---- cars
  addCar(id, paint, o = {}) { const g = dress(makeCar(id, paint, !o.ai), this.world.S.dark, !o.ai); this.scene.add(g); const c = { id, g, u: g.userData, s: 0, lat: 0, i: 0, v: 0, x: 0, z: 0, y: 0, dir: 0, yaw: 0, slip: 0, roll: 0, pitch: 0, steer: 0, prog: 0, lap: 0, nitro: .35, boost: 0, drift: 0, driftT: 0, h: 0, vy: 0, air: false, tilt: 0, sq: 0, sv: 0, item: null, rollT: 0, shield: 0, over: 0, inv: 0, zap: 0, spinT: 0, glowV: 0, gear: 1, rpm: .2, spin: 0, out: false, done: 0, brake: 0, sk: null, name: '', ...o }; this.cars.push(c); return c; }
  clearCars() { if (this.seats) { this.sit(0); this.seats = null; } for (const c of this.cars) this.drop(c); this.cars = []; this.me = null; }
  drop(c) { this.scene.remove(c.g); c.u.glow.geometry.dispose(); c.u.glow.material.dispose(); c.u.tailMat.dispose(); c.u.under.material.dispose(); c.u.rim.material.dispose(); c.u.tubeM.dispose(); c.ghostM?.dispose(); c.u.dispose(); }
  setWorld(w) { this.world = w; this.real = isReal(); this.clearCars(); this.fx.clear(); this.arcade.setWorld(w); this.arcade.on = false; this.arcade.show(false); }

  // A car posed on the road for menus
  show(id, paint, s = 30, lat = 0) { this.duo = null; this.mode = 'show'; this.slow = 1; this.world.track.pick(this.real = isReal()); this.arcade.reset(); this.arcade.show(false); this.result = null; this.count = 0; this.fx.clear(); this.clearCars(); const c = (this.me = this.addCar(id, paint)); c.s = s; c.lat = lat; this.place(c); this.showT = 0; }

  // two cars side by side for the screen where both players choose. Changing one leaves the other alone
  showTwo(list, s = 60) { this.show(list[0].id, list[0].paint, s, 0); this.duo = [this.me]; for (const i of [0, 1]) this.swap(i, list[i]); }
  swap(i, q) { const T = this.world.track, old = this.duo[i], n = this.addCar(q.id, q.paint, { me: true }); if (old) { this.cars.splice(this.cars.indexOf(old), 1); this.drop(old); } n.s = this.duo[0]?.s || 60; if (i === 0 && old) n.s = old.s; n.lat = i ? -2.1 : 2.1; this.duo[i] = n; if (!i) this.me = n; this.place(n); n.yaw += i ? -.42 : .42; n.pop = 1; }
  start(ev, mine, mate = null) {
    this.duo = null; // the arcade style is quick as it is: its fastest cars, rivals too, stop short of what nobody could steer on these roads
    const low = (x, m, k) => (x > m ? m + (x - m) * k : x), calm = (p) => (isReal() ? p : { ...p, top: low(p.top, 80, .2), lat: low(p.lat, 30, .15) }), perf = (id, ups) => calm(mine.even ?? perfOf(id, ups));
    if (this.seats) this.clearCars(); const real = (this.real = isReal()); this.world.track.pick(real); const easy = (this.soft = mode.free || !!mate), sk = (this.sk = SKILL[easy ? 1 : settings.skill] ?? SKILL[1]); if (!easy && ev.goals) ev = { ...ev, goals: goalsOf(ev, sk, real) }; if (easy) ev = { ...ev, pace: ev.pace * .3, goals: ev.goals && real ? [20, 40, 60] : ev.goals?.map((g) => Math.round(g * .035) * 10) }; this.mode = 'race'; this.slow = 1; this.ev = ev; this.result = null; this.fx.clear(); this.clearCars(); const T = this.world.track, half = T.half; this.count = 5.6; this.time = 0; this.order = []; this.points = 0; this.combo = 1; this.comboT = 0; this.run = 0; this.knockT = 34; this.near = 0; this.driftBest = 0; this.style = 0; this.hits = 0; this.endT = 0; this.launch = 0; this.orbit = 0; this.lapT = []; this.lights = 0;
    const total = (this.dist = ev.laps * T.len), P = real ? R.physical(mine.id, perf(mine.id, mine.ups), mine.ups.nitro) : perf(mine.id, mine.ups), me = (this.me = this.addCar(mine.id, mine.paint, { me: true, name: 'You', p: P })); this.players = [me]; const close = isClose(ev, easy, !!mate), limit = (c, aid) => { const P = c.p; c.safe = real ? T.safe(P.lat * .95 * (aid ? 1.1 : 1), P.brake * .78, P.top) : T.safe(P.lat * GRIP * .97, P.brake * .8, P.top * 1.1); }; limit(me, (this.easy = mate ? mine.aid : mode.free && settings.full)); if (mate) { const p = perf(mate.id, mate.ups), m2 = this.addCar(mate.id, mate.paint, { me: true, seat: 1, name: 'Player 2', p: real ? R.physical(mate.id, p, mate.ups.nitro) : p }); limit(m2, mate.aid); me.seat = 0; me.name = 'Player 1'; this.players.push(m2); } this.bends = real ? R.bends(T) : null; this.marks = []; this.crisp = 0; this.mk = null; this.cy = undefined;
    const riv = AREAS[ev.area].rival, base = close ? perf(mine.id, mine.ups) : calm(foePerf(ev.pace, sk, ev.gp)), K = close || real ? 1 : ev.gp ? 1.05 : (ev.kind === 'time' ? 1.3 : 1.05 + Math.min(.07, ev.pace * .5)) * ({ haruna: 1.3, fuji: 1.08, pass: 1.06 }[ev.area] ?? 1); this.gold = 0; if (easy && !close) { base.lat *= .62; base.top *= .82; base.acc *= real ? .95 : .8; } base.lat *= K; base.top *= (1 + K) / 2; base.acc *= K;   // boosts, pads and drifts count for something
    const trial = ev.kind === 'time', foes = FIELD - this.players.length + trial, names = [...DRIVERS].sort(() => Math.random() - .5), grid9 = ev.gp ? gridOf([mine.paint[3], mate?.paint[3]], easy, foes).map((t, i) => [t, i + Math.random() * 4]).sort((a, b) => a[1] - b[1]).map((x) => x[0]) : null, pool = ORDER.filter((c) => c !== mine.id && c !== mate?.id && c !== 'pal' && c !== 'gp' && (ev.pace > .3 || SPECS[c].price < 60000)).sort(() => Math.random() - .5);
    const foe = (id, q) => { const p = R.physical(id, base); p.lat *= q ** 1.6; p.brake *= q; p.pw *= q; p.top *= q; p.awd = true; p.pull = p.lat * .7; return p; };
    for (let k = 0; k < foes; k++) {
      const ghost = trial && k === 0, boss = ev.kind === 'duel' && k === 0, n = k - trial, G = grid9?.[n], id = G ? 'gp' : boss ? riv.car : ghost ? mine.id : pool[n % pool.length], paint = G ? G.paint : SPECS[id].paints[boss ? riv.paint : (n * 5 + 1) % 6], q = ghost || close ? 1 : boss ? 1.02 : ((real ? FORM_R : FORM)[n] - (ev.kind === 'duel' ? .015 : 0)) / (trial ? 1.12 : 1), p = real ? foe(id, q) : { ...base, top: base.top * q, lat: base.lat * q * q };
      const c = this.addCar(id, paint, { ai: true, name: boss ? riv.name.split(' ')[riv.name.startsWith('Commander') ? 1 : 0] : ghost ? 'Gold' : G?.name ?? names[n], team: G?.id, p, off: 0, wob: k * 1.7, react: .1 + k * .05, ghost, boss }); c.q = q; c.safe = real ? T.safe(p.lat * (ghost ? .95 : .92), p.brake * .74, p.top) : T.safe(p.lat * GRIP, p.brake * .75, p.top);
      if (c.ghost) { const m = (c.ghostM = new THREE.MeshBasicMaterial({ color: '#5fe0ff', transparent: true, opacity: .3, depthWrite: false })); c.u.body.traverse((o) => o.isMesh && (o.material = m)); c.u.wheels.forEach((w) => w.spin.children[0] && (w.spin.children[0].material = m)); c.u.glow.visible = c.u.shadow.visible = false; if (c.u.pool) c.u.pool.visible = false; }
    }
    this.close = close ? new Close(this, this.cars.filter((c) => c.ai), total) : null;
    if (ev.kind === 'time' || ev.kind === 'race') { const p = real && foe('', 1); this.gold = (real ? R.simulate(T, p, T.safe(p.lat * .95, p.brake * .74, p.top)) : this.simulate(base)) * ev.laps; }
    // against the clock you start in front with a clear road, otherwise from the back
    const front = trial || (real && ev.kind === 'drift'), grid = front ? [me, ...this.cars.slice(1)] : [...this.cars.filter((c) => c.ai), ...this.players]; grid.forEach((c, i) => { const row = trial && i ? i - 1 : i; c.prog = -11 - row * (front ? 5 : 4.4) - (trial && row ? 6 : 0); c.lat = (row % 2 ? 1 : -1) * half * .42; if (trial && i < 2) c.lat = i ? 2 : -2; c.s = T.len + c.prog; this.place(c); });
    this.ch = 0; this.brWas = this.mute = false; this.wantS = 0; this.rank(); this.arcade.start(ev);
    if (mate) this.pair(mine, mate);
  }
  simulate(p) { const T = this.world.track, s = T.safe(p.lat * GRIP, p.brake * .75, p.top); let v = 0, t = 0, d = 0; while (d < T.len) { const w = T.val(s, d); v = v < w ? Math.min(w, v + p.acc * (1 - (v / (p.top * 1.06)) ** 2) * .05) : Math.max(w, v - p.brake * .05); d += v * .05; t += .05; } return t; }

  // the second seat: a copy of the first at the start line, with its own car and its own eyes
  pair(a, b) {
    const s = { shake: 0, input: b.input }; for (const k of SEAT) s[k] = this[k]; const cam = (this.cam2 ??= this.cam.clone(false)); Object.assign(s, { me: this.players[1], cam, camP: V3(), camL: V3(), marks: [], lapT: [], easy: b.aid, mk: null }); this.easy = a.aid;
    this.seats = [{ input: a.input, shake: 0 }, s]; this.at = 0; Object.assign(input, a.input); this.each(() => { this.rank(); });
  }
  // both halves of the picture keep to their own time only at the very end, so there is no slow motion here
  stepTwo(dt) {
    const T = this.world.track, ev = this.ev, S = this.seats; this.t += dt; this.slow = 1; for (const s of S) if (S.indexOf(s) !== this.at) s.shake = Math.max(0, (s.shake || 0) - dt * 2.4);
    if (this.count > 0) {
      const c0 = this.count; this.count -= dt; const n = Math.ceil(this.count), go = this.count <= 0; if (n !== Math.ceil(c0) && n <= 3 && n > 0) this.onEvent('count', n); if (go) this.onEvent('go', false);
      this.each(() => { const me = this.me; if (!this.real && input.nitro && this.count < .32) this.launch = 1; me.rpm = lerp(me.rpm, .3 + .25 * Math.abs(Math.sin(this.t * 5 + me.seat)) + (this.count < 1 ? .3 : 0), .1); if (go && this.launch > 0) { this.arcade.push(me, 2, 1.4); me.v = 12; } });
      for (const c of this.cars) this.pose(c, dt); this.arcade.step(dt); return this.each(() => this.raceCam(dt));
    }
    if (this.racing) this.time += dt; this.close?.step(dt);
    for (const c of this.cars) { if (c.me) { this.sit(c.seat); if (this.result) this.endT += dt; this.real ? R.drive(this, c, dt) : this.drive(c, dt); } else if (this.time > c.react || c.v > 0) this.real ? R.think(this, c, dt) : this.think(c, dt); this.arcade.fly(c, dt); }
    this.sit(0); this.arcade.step(dt); this.contact.step(dt); this.sit(0);
    for (const c of this.cars) { this.pose(c, dt); if (!c.done && c.prog >= this.dist) c.done = this.time + (c.me ? 0 : .0001); }
    const [p, q] = this.players, gap = p.prog - q.prog, back = gap > 0 ? q : p, far = Math.abs(gap) - 12; if (far > 0 && !p.done && !q.done && back.v > 14 && !back.brake && back.v < T.val(back.safe, back.s + back.v * .3) - 1) back.v += Math.min(1, far / 90) * 2.4 * dt;   // whoever is behind gets a little wind in the back
    this.each(() => {
      const me = this.me, old = this.place_; this.rubT = (this.rubT ?? 0) - dt; this.rank(); this.tow = false; if (!this.result) {
        const lap = clamp(Math.floor(me.prog / T.len), 0, ev.laps - 1); if (lap > me.lap) { me.lap = lap; const t = this.time - (this.lapT.at(-1)?.end ?? 0); this.lapT.push({ t, end: this.time }); this.onEvent('lap', { n: lap + 1, last: lap === ev.laps - 1, t }); }
        if (this.time > 5 && this.place_ !== old) this.onEvent(this.place_ < old ? 'pass' : 'passed', this.place_);
        for (const c of this.cars) { if (c === me) continue; const d = c.prog - me.prog; if (d > 5 && d < (this.real ? 38 : 30) && Math.abs(c.lat - me.lat) < 1.7 && me.v > 35) this.tow = true; } if (this.tow && !this.real) { me.v += 4.2 * dt; me.nitro = Math.min(1, me.nitro + dt * .07); }
        if (me.done) { this.lapT.push({ t: this.time - (this.lapT.at(-1)?.end ?? 0), end: this.time }); this.finish('done'); }
      }
      this.raceCam(dt);
    });
  }

  place(c) { const T = this.world.track; T.at(c.s, c.lat, A); c.x = A.x; c.y = A.y; c.z = A.z; c.dir = c.yaw = T.headAt(c.s); c.i = Math.floor((((c.s % T.len) + T.len) % T.len) / T.step) % T.n; c.slope = 0; c.sk = null; this.pose(c, .001); }

  // ---- your car
  drive(c, dt) {
    const T = this.world.track, P = c.p, auto = this.result, spun = c.spinT > 0, x0 = auto || spun ? 0 : input.x, X = this.arcade; c.steer += (x0 - c.steer) * ease(c.drift ? 11 : Math.abs(x0) < Math.abs(c.steer) ? 15 : 12, dt); const st = c.steer;
    T.locate(c.x, c.z, c.i, L); c.i = L.i; const ds = wrap((L.s - c.s) / T.len * Math.PI * 2) / (Math.PI * 2) * T.len; c.s = L.s; c.prog += ds; c.lat = L.lat; c.y = L.y; c.slope = L.slope;
    const v = Math.max(1, c.v), safe = T.val(c.safe, c.s + v * .22), easy = this.easy, help = easy ? 1 : settings.help, held = !auto && !spun && input.brake, tapped = held && !this.brWas, gas = auto || spun ? 0 : c.air ? .35 : +input.gas; this.brWas = held; if (!held) this.mute = false; if ((c.air || c.ramp) && tapped) { this.mute = true; this.wantS = .35; } if (this.wantS > 0) { this.wantS -= dt; if (c.air && X.stunt(c, Math.abs(st) > .3 ? Math.sign(st) : 0)) this.wantS = 0; }   // a tap just before take-off still counts
    if (!auto && input.item && !this.itWas) X.use(c) || (!c.item && this.onEvent('empty')); this.itWas = input.item;
    const brakeIn = held && !this.mute && !c.air;
    // nitro
    c.boost = Math.max(0, c.boost - dt); const want = !auto && !spun && !(c.zap > 0) && input.nitro && c.nitro > (c.nos ? 0 : .06); if (want && !c.nos) { this.onEvent('nitro'); this.fx.shake = Math.max(this.fx.shake, .35); } c.nos = want; if (want) c.nitro = Math.max(0, c.nitro - dt * .29 / P.nitro); else if (!auto) c.nitro = Math.min(1, c.nitro + dt * .03);
    const push = c.nos || c.boost > 0 || c.over > 0, kick = Math.max(c.nos ? 1.18 : 1, c.boost > 0 ? c.pushK ?? 1.18 : 1, c.over > 0 ? 1.36 : 1), top = P.top * kick, acc = P.acc * (push ? 1.6 + (kick - 1.1) * 4 : 1);
    // slides
    if (!c.drift && held && !c.air && Math.abs(st) > .3 && c.v > 17) { c.drift = Math.sign(st); c.driftT = 0; c.loose = 0; c.lv = 0; c.sv = 1.5; this.mute = false; this.onEvent('drift'); }
    if (c.drift) { const into = st * c.drift; c.driftT += dt * (.8 + .5 * Math.max(0, into)); const lv = levelOf(c.driftT); if (lv > c.lv) { c.lv = lv; c.flash = 1; this.onEvent('level', lv); } c.loose = held ? 0 : c.loose + dt; const tgt = c.drift * clamp(.3 + .2 * into, .12, .5); c.slip += (tgt - c.slip) * ease(4, dt); if (c.loose > .07 || c.v < 13 || auto || c.air || spun) { if (c.lv && !auto && !spun) { X.push(c, c.lv); c.flash = 1; this.onEvent('exit', c.lv); } c.drift = 0; } }
    else c.slip += (st * .055 - c.slip) * ease(6, dt);
    const lat = P.lat * GRIP * (1 + c.v * .0014) * (c.drift ? 1.3 : c.over > 0 ? 1.7 : 1.22), cap = Math.min(lat / v, .3 + v / 11, 1.5) ;
    let rate = st * Math.min(cap, R.reach(T, c, v, lat)); if (c.drift) rate = c.drift * cap * clamp(.62 + .5 * st * c.drift, .1, 1.08);
    const off = wrap(c.dir - L.head); rate += L.k * v * help * (c.drift ? .25 : .55) * (1 - Math.abs(st) * .5); rate -= off * help * 1.1 * (1 - Math.min(1, Math.abs(st) * 1.6) * (c.drift ? 1 : .7)); if (easy) rate += ((c.drift ? .1 : .42) * L.k * v - c.lat / T.half * (.10 + .25 * Math.max(0, Math.abs(c.lat) / T.half - .55))) * (1 - Math.abs(st) * .5); if (help > 0 && !c.drift) rate += R.edge(T, c, off) * help; if (c.air) rate = st * cap * .3 + L.k * v - off * 1.1; if (spun) rate = L.k * v - off * 2; if (c.over > 0) rate += L.k * v * .4 - off * .8; rate = clamp(rate, -cap * 1.03, cap * 1.03); rate = c.rate = (c.rate ?? 0) + (rate - (c.rate ?? 0)) * ease(c.drift ? 16 : 10, dt); c.dir += rate * dt;
    // speed
    let a = gas * acc * Math.max(-.6, 1 - (v / top) ** 2) - (1 - gas) * 5; if (c.v > top) a = -7; const over = v - safe; c.brake = 0;
    if (brakeIn && !c.drift) { a = -P.brake; c.brake = 1; } if (c.drift) a -= 1.6 + 2 * Math.abs(c.slip); if (spun) a = -16; if (c.zap > 0) a = Math.min(a, 1);
    if (!brakeIn && !c.air && help > 0 && (settings.abs || easy) && over > 1.5 && !c.drift && !push) { a = Math.min(a, -clamp(over * 2.2, 0, 15)); c.brake = over > 4 ? .7 : 0; }
    if (auto) { a = c.v > 24 ? -12 : -2; const tl = T.val(T.line, c.s + 20); c.dir += clamp((tl - c.lat) * .02 - off * 1.5 + L.k * v, -cap, cap) * dt; c.v = Math.max(c.v, 12); }
    a -= (c.drift ? .03 : .05) * Math.abs(rate) * v + (c.air ? 0 : c.slope * 7); c.v = Math.max(0, c.v + a * dt); c.acc = a;
    // move, then keep it between the walls
    const lim = T.wall - c.u.W / 2, hx = Math.cos(L.head), hz = Math.sin(L.head), kx = (c.kx || 0) * dt; c.x += Math.sin(c.dir) * c.v * dt + hx * kx; c.z += hz * kx - Math.cos(c.dir) * c.v * dt; const nl = c.lat + Math.sin(off) * c.v * dt + kx;
    if (Math.abs(nl) > lim) { const sd = Math.sign(nl), ex = nl - sd * lim; c.x -= hx * ex; c.z -= hz * ex; c.lat = sd * lim; if (c.kx * sd > 0) c.kx *= -.3; const vn = Math.sin(off) * c.v * sd; if (vn > 0) { c.dir = L.head - sd * Math.min(.09, .02 + vn * .006); c.v = Math.max(0, c.v - vn * (.46 - .2 * help) - 6 * dt); A.set(c.x + hx * sd * c.u.W / 2, c.y + .35, c.z + hz * sd * c.u.W / 2); this.fx.sparks(A, Math.sin(c.dir) * c.v, -Math.cos(c.dir) * c.v, -hx * sd, -hz * sd, Math.min(18, 2 + vn * 1.6 | 0)); if (vn > 3.5 && !auto) { this.fx.shake = Math.min(1, .25 + vn / 16); if (!(this.hitT > 0)) { this.hits++; this.onEvent('hit', vn); } this.hitT = .4; if (c.drift && vn >= 7) { c.drift = 0; if (vn < 12) { this.run *= .5; this.combo = Math.max(1, this.combo - 1); this.bank(true); } else this.bank(false); } } else if (!auto) this.onEvent('scrape'); } }
    this.hitT = (this.hitT ?? 0) - dt; const onKerb = !c.air && Math.abs(c.lat) > T.half - .9 && Math.abs(L.k) > .006; if (onKerb && c.v > 15) this.fx.shake = Math.max(this.fx.shake, .12);
    c.yaw = c.dir + c.slip; c.roll += (clamp(-rate * v * .0022, -.06, .06) - c.roll) * ease(8, dt); c.pitch += (clamp(-a * .0016, -.03, .035) - c.pitch) * ease(7, dt);
    // slide score fills the nitro
    if (c.drift && c.v > 16) { const g = Math.abs(c.slip) * c.v * dt * 13; this.run += g; c.nitro = Math.min(1, c.nitro + dt * (.13 + .2 * Math.abs(c.slip))); this.comboT = 1.7; this.style += g; } else if (this.run > 0 && (this.comboT -= dt) <= 0) this.bank(true); if (c.drift && !this.wasDrift && this.run > 60) { this.combo = Math.min(5, this.combo + 1); this.onEvent('combo', this.combo); } this.wasDrift = c.drift;
  }
  bank(ok) { const p = Math.round(this.run * this.combo / 10) * 10; if (ok && p > 0) { this.points += p; this.driftBest = Math.max(this.driftBest, p); if (p >= 150) this.onEvent('bank', { p, combo: this.combo }); } else if (p > 150) this.onEvent('lost'); this.run = 0; this.combo = 1; this.wasDrift = 0; }
  stunted(n, cut) { if (cut) return this.bank(false); if (!n) return; this.run += 350 * n * n; this.comboT = 1.7; this.style += 220 * n; this.me.nitro = Math.min(1, this.me.nitro + .16 * n); }

  // ---- the others
  think(c, dt) {
    const T = this.world.track, me = this.me, P = c.p, ev = this.ev, gap = me.prog - c.prog, band = c.ghost ? 1 : c.pack ? c.band : 1 + clamp((gap - (c.boss ? -8 : -25)) / (gap > 0 ? 800 : 300), this.soft ? -.28 : (-.075 - .04 * (1 - ev.pace)) * this.sk.lo, this.soft ? .02 : this.sk.hi);
    const spun = c.spinT > 0, kick = c.over > 0 ? 1.34 : c.boost > 0 ? c.pushK ?? 1.16 : 1; c.boost = Math.max(0, c.boost - dt); c.partT = Math.max(0, (c.partT || 0) - dt); const part = c.partT > 0 ? c.part : 0; let tgt = T.val(c.safe, c.s + c.v * .12) * band * (1 + (kick - 1) * .8) * (1 + part * .16); const top = P.top * band * kick; if (spun) tgt = 9; if (c.zap > 0) tgt = Math.min(tgt, 34); c.wob += dt; let want = T.val(T.line, c.s + c.v * .35) * .9;
    if (c.done || c.out) { tgt = Math.min(tgt, c.out ? 0 : 30); }
    if (!c.ghost) { let near = 1e9; for (const o of this.cars) { if (o === c || o.ghost || o.out) continue; const d = o.prog - c.prog; if (d > -5 && d < 24 && Math.abs(o.lat - c.lat) < 2.7 && d < near && (d > 1 || o.me)) { near = d; const room = T.half - 1.4, side = o.lat > 0 ? -1 : 1; c.offT = clamp(o.lat + side * 3.1, -room, room); c.offK = 1; if (d > 0 && d < 7 && Math.abs(o.lat - c.lat) < 1.8) tgt = Math.min(tgt, Math.max(6, o.v - .5)); } } c.offK = Math.max(0, (c.offK ?? 0) - dt * .7); if (c.offK > 0) want = lerp(want, c.offT, Math.min(1, c.offK * 1.6)); want += Math.sin(c.wob * .5) * .5;
      const X = this.arcade; if (X.on && !c.item && !(c.rollT > 0) && !(c.offK > .5)) for (let q = 0; q < X.boxes.length; q += 5) { const d = X.delta(c.s, X.boxes[q].s); if (d < 0 || d > 70) continue; let m = 1e9, l = want; for (let j = 0; j < 5; j++) { const b = X.boxes[q + j]; if (b && b.off <= 0 && Math.abs(b.lat - c.lat) < m) { m = Math.abs(b.lat - c.lat); l = b.lat; } } want = l; }
      for (const o of X.spills) { const d = X.delta(c.s, o.s); if (d > 0 && d < 45 && Math.abs(o.lat - want) < 2.2 && (c.wob * 3 | 0) % 4) want = o.lat + (o.lat > 0 ? -2.8 : 2.8); } }
    c.nos = false; if (c.boss && !c.done && gap > 4 && tgt > c.v + 6 && c.nitro > 0) { c.nitro -= dt * .4; c.nos = true; } else c.nitro = Math.min(1, c.nitro + dt * .05);
    const a = P.acc * band * (c.nos ? 1.5 : 1) * (kick > 1 ? 2 : 1) * Math.max(0, 1 - (c.v / (top * 1.06)) ** 2), v0 = c.v; if (c.v < tgt) c.v = Math.min(tgt, c.v + a * dt); else c.v = Math.max(tgt, c.v - P.brake * (spun ? .8 : c.shove > 0 ? .25 : 1.05) * dt); c.brake = c.v < v0 - 5 * dt ? 1 : 0;
    const dl = clamp((want - c.lat) * 1.5, -5.5, 5.5) * Math.min(1, (c.v + 4) / 12); c.vl = lerp(c.vl ?? 0, dl, ease(5, dt)); c.lat = clamp(c.lat + (c.vl + (c.kx || 0)) * dt, -T.half + 1, T.half - 1); c.s += c.v * dt / (1 - clamp(c.lat * T.val(T.k, c.s), -.3, .3) * 0 ); c.prog += c.v * dt; c.s = ((c.s % T.len) + T.len) % T.len;
    T.at(c.s, c.lat, A); T.at(c.s + 2, c.lat, B); c.x = A.x; c.y = A.y; c.z = A.z; c.slope = (B.y - A.y) / 2; const k = T.val(T.k, c.s); c.i = Math.floor(c.s / T.step) % T.n; c.dir = T.headAt(c.s) + Math.atan2(c.vl, Math.max(8, c.v)); const g = clamp(k * c.v * c.v / 26, -1, 1); c.slip += (g * (Math.abs(g) > .8 ? .2 : .06) - c.slip) * ease(3, dt); c.yaw = c.dir + c.slip; c.roll = -g * .045; c.pitch += ((c.brake ? .02 : -.008) - c.pitch) * ease(6, dt); c.steer = g * .5;
    const dr = Math.abs(c.slip) > .13 && !c.ghost && !c.air && !spun ? 1 : 0; if (dr) { c.driftT = (c.drift ? c.driftT : 0) + dt; c.lv = levelOf(c.driftT); } else if (c.drift && c.lv && !spun) { this.arcade.push(c, c.lv, LEVELS[c.lv].t * .6); c.lv = 0; } c.drift = dr;
  }
  rank() { this.order = this.cars.filter((c) => !c.ghost).sort((a, b) => (a.out - b.out) || (a.done && b.done ? a.done - b.done : a.done ? -1 : b.done ? 1 : b.prog - a.prog)); this.place_ = this.order.indexOf(this.me) + 1; }
  boss() { return this.cars.find((c) => c.boss); }
  left() { return this.cars.filter((c) => !c.out && !c.ghost).length; }

  step(dt) {
    if (this.mode === 'tour') return; this.t += dt; if (this.mode === 'show' || this.mode === 'garage') { this.showT = (this.showT ?? 0) + dt; return this.showCam(dt); }
    if (this.seats) return this.stepTwo(dt); const T = this.world.track, me = this.me, ev = this.ev; dt *= this.slow;
    if (this.count > 0) { const c0 = this.count; this.count -= dt; const n = Math.ceil(this.count); if (n !== Math.ceil(c0) && n <= 3 && n > 0) { this.lights = 4 - n; this.onEvent('count', n); } if (!this.real && input.nitro && this.count < .32 && this.count > -.05) this.launch = 1; if (input.nitro && this.count > .5 && this.count < 3) this.launch = -1; if (this.launch === -1 && !input.nitro) this.launch = 0; me.rpm = lerp(me.rpm, .3 + .25 * Math.abs(Math.sin(this.t * 5)) + (this.count < 1 ? .3 : 0), .1); if (this.count <= 0) { this.onEvent('go', this.launch > 0); if (this.launch > 0) { this.arcade.push(me, 2, 1.4); me.v = 12; me.nitro = Math.min(1, me.nitro + .2); } } for (const c of this.cars) this.pose(c, dt); this.arcade.step(dt); return this.raceCam(dt); }
    if (!this.result) this.time += dt; else this.endT += dt;
    this.close?.step(dt); for (const c of this.cars) { if (c.me) this.real ? R.drive(this, c, dt) : this.drive(c, dt); else if (this.time > c.react || c.v > 0) this.real ? R.think(this, c, dt) : this.think(c, dt); this.arcade.fly(c, dt); }
    this.arcade.step(dt); this.rubT = (this.rubT ?? 0) - dt; this.contact.step(dt); for (const c of this.cars) { this.pose(c, dt); if (!c.done && !c.out && c.prog >= this.dist) { c.done = this.time + (c.me ? 0 : .0001) ; if (!c.me && !c.ghost) this.onEvent('foeDone', c); } }
    this.tow = false; if (!this.result) {
      const lap = clamp(Math.floor(me.prog / T.len), 0, ev.laps - 1); if (lap > me.lap) { me.lap = lap; const t = this.time - (this.lapT.at(-1)?.end ?? 0); this.lapT.push({ t, end: this.time }); this.onEvent('lap', { n: lap + 1, last: lap === ev.laps - 1, t }); }
      const before = this.place_; this.rank(); if (this.time > 5 && this.place_ !== before && this.place_ < before) this.onEvent('pass', this.place_); else if (this.time > 5 && this.place_ > before) this.onEvent('passed', this.place_);
      for (const c of this.cars) { if (c.me || c.ghost || c.out) continue; const d = c.prog - me.prog, dl = Math.abs(c.lat - me.lat); if (d > 5 && d < (this.real ? 38 : 30) && dl < 1.7 && me.v > 35) this.tow = true; if (c.was > 0 && d <= 0 && dl < 2.9 && me.v - c.v > (this.real ? .5 : 4) && !(this.rubT > (this.real ? -1.5 : 0))) { this.near++; me.nitro = Math.min(1, me.nitro + .12); this.style += 80; this.onEvent('near'); } c.was = d; }
      if (this.tow && !this.real) { me.v += 4.2 * dt; me.nitro = Math.min(1, me.nitro + dt * .07); }
      if (ev.kind === 'knock' && (this.knockT -= dt) <= 0) { const last = this.order.filter((c) => !c.out).at(-1); last.out = true; this.knockT = 13.5; if (last.me) this.finish('out'); else { this.onEvent('out', last); if (this.left() === 1) this.finish('win'); } }
      if (me.done) { if (!this.real) this.bank(true); this.lapT.push({ t: this.time - (this.lapT.at(-1)?.end ?? 0), end: this.time }); this.finish('done'); }
    }
    for (const c of this.cars) if (c.out && !c.me) { c.gone = (c.gone ?? 0) + dt; if (c.gone > 2.5) c.g.visible = false; }
    this.slow = this.result && this.endT < 1.1 ? lerp(.25, 1, this.endT / 1.1) : 1; this.paintLine(me, dt); this.raceCam(dt);
  }
  finish(r) { const ev = this.ev, me = this.me; this.rank(); let stars = 0; const pl = this.place_; if (ev.kind === 'race') stars = pl <= 3 ? 4 - pl : 0; if (ev.kind === 'duel') stars = this.order.indexOf(this.boss()) < pl - 1 ? 0 : pl === 1 ? 3 : pl <= 3 ? 2 : 1; if (ev.kind === 'knock') stars = r === 'win' ? 3 : pl <= 2 ? 2 : pl <= 3 ? 1 : 0; if (ev.kind === 'time') stars = this.time <= this.gold ? 3 : this.time <= this.gold * 1.05 ? 2 : this.time <= this.gold * 1.12 ? 1 : 0; if (ev.kind === 'drift') stars = ev.goals.filter((g) => this.points >= g).length;
    if (this.soft) stars = Math.max(1, stars);
    this.result = { how: r, place: pl, stars, time: this.time, best: Math.min(...this.lapT.map((l) => l.t), Infinity), points: this.points, near: this.near, hits: this.hits, style: Math.round(this.style) }; this.endT = 0; this.orbit = me.yaw + 2.6; this.onEvent('finish', this.result); if (stars) { this.world.track.at(me.s + 14, 0, A); this.fx.confetti(A); this.boom = .3; } }

  // the cartoon car's face
  faces(dt) { for (const c of this.cars) if (c.u.face && c.g.visible) c.u.face.update(dt, c, this); }

  // ---- put the model where the numbers say, with its smoke, skids and flames
  pose(c, dt) {
    const g = c.g, u = c.u, f = c.v; if (c.ai && !c.ghost) { const q = this.cam.position, q2 = this.seats?.[1 - this.at].cam.position; u.far(Math.min((c.x - q.x) ** 2 + (c.z - q.z) ** 2, q2 ? (c.x - q2.x) ** 2 + (c.z - q2.z) ** 2 : 1e9) > (c.wasFar ? 2000 : 2500)); c.wasFar = !u.wheels[0].steer.visible; } g.position.set(c.x, c.y + .015, c.z); g.rotation.set(Math.atan(c.slope || 0), -c.yaw, 0, 'YXZ'); this.rig(c, dt); u.body.rotation.set(-c.pitch, 0, c.roll); u.body.position.y = f > 8 ? Math.sin(this.t * 31 + c.i) * .004 * Math.min(1, f / 50) : 0; if (!c.air) u.body.position.y += clamp(c.sq, -.12, .22);
    c.spin -= f * dt / u.wheels[0].r; for (const w of u.wheels) { w.spin.rotation.x = c.spin; if (w.front) w.steer.rotation.y = this.real ? -clamp((c.wheel ?? 0) * 1.25, -.62, .62) : -clamp(c.steer * .42 - (c.me ? c.slip * .9 : 0), -.6, .6); }
    const br = c.brake > 0; u.tailMat.color.setScalar(br ? 1.6 : .8); u.glow.material.opacity = u.glowK * (br ? 1.5 : 1); u.glow.material.size = br ? 2.1 : 1.4;
    const pop = c.popT > 0, push = c.nos || c.boost > 0 || c.over > 0 || pop; for (const fl of u.flames) { fl.visible = push; if (pop) fl.scale.setScalar(.5 + Math.random() * .5); else if (push) fl.scale.set(1, 1, .7 + Math.random() * .7 + (c.nos ? .4 : 0) + (c.boost > 0 ? (c.pushL ?? 1) * .28 : 0)); }
    // gears
    let q = 1; while (GEARS[q] < f * (76 / (c.p?.top ?? 76)) && q < 7) q++; if (this.real && q < c.gear && f * (76 / (c.p?.top ?? 76)) > GEARS[q] - 3.5) q = c.gear; if (q !== c.gear) { if (q > c.gear && c.me && f > 5) this.onEvent('shift'); if (this.real && f > 9 && this.count <= 0) { if (q > c.gear) c.cut = .09; if (c.rpm > .75 || q < c.gear) c.popT = .1; } c.gear = q; c.rpm -= q > 1 ? .22 : 0; } const lo = GEARS[q - 1], r = clamp((f * (76 / (c.p?.top ?? 76)) - lo) / ((q === 7 ? 106 : GEARS[q]) - lo), 0, 1); if (this.count <= 0) c.rpm += ((q === 1 ? .15 + .85 * r : .5 + .5 * r) - c.rpm) * ease(9, dt);
    u.live?.(dt, c, this.mode === 'race' && this.count <= 0);
    if (this.mode !== 'race' || c.ghost || !g.visible) return; if (c.air) { c.sk = null; return; } const hot = this.real && c.skid > .3, slide = hot || (c.drift && f > 13) || (c.brake === 1 && f > 25 && c.me), sy = Math.sin(c.yaw), cy = Math.cos(c.yaw);
    if (slide) { const tr = SPECS[c.id].track[1], zb = SPECS[c.id].ra - SPECS[c.id].L / 2, wd = SPECS[c.id].tw[1] / 2, now = []; for (const s of [-1, 1]) { const px = c.x + cy * tr * s - sy * zb, pz = c.z + sy * tr * s + cy * zb; now.push({ x: px - cy * wd, y: c.y + .03, z: pz - sy * wd }, { x: px + cy * wd, y: c.y + .03, z: pz + sy * wd }); if (hot ? Math.random() < dt * 46 * c.skid : c.drift && Math.random() < dt * (c.me ? 42 : 14)) { A.set(px, c.y, pz); this.fx.puff(A, sy * f, -cy * f, '#ece6ea', c.me ? 1.15 : .9, 1); } if (c.drift && c.lv > 0) this.fx.wheel(px, c.y, pz, sy * f, -cy * f, Math.random() < .3 ? '#ffffff' : LEVELS[c.lv].c, Math.random() < dt * (c.me ? 60 : 22) * (.6 + c.lv * .35) ? 1 + (c.me ? c.lv >> 1 : 0) : 0); } if (!c.sk) c.sk = now; else if ((now[0].x - c.sk[0].x) ** 2 + (now[0].z - c.sk[0].z) ** 2 > .8) { const al = hot ? .25 + c.skid * .35 : c.drift ? .5 : .3; this.fx.skid(c.sk[0], c.sk[1], now[0], now[1], al); this.fx.skid(c.sk[2], c.sk[3], now[2], now[3], al); c.sk = now; } } else c.sk = null;
  }

  // jumps, stunts, spins and the lights under the car
  rig(c, dt) {
    const u = c.u, r = u.rig, tr = c.trick, sm = (x) => x * x * (3 - 2 * x), e = tr ? sm(Math.min(1, tr.t)) * Math.PI * 2 : 0, tw = c.spinT > 0 ? c.spinD * Math.PI * 4 * (1 - (c.spinT / 1.05) ** 2) : 0;
    r.quaternion.setFromEuler(EU.set((c.tilt || 0) + (tr ? tr.x * e : 0), tw + (tr ? -tr.y * e : 0), tr ? -tr.r * e : 0, 'YXZ')); PV.set(0, .62, 0).applyQuaternion(r.quaternion); r.position.set(-PV.x, (c.h || 0) + .62 - PV.y, -PV.z);
    const boost = c.boost > 0, lv = c.drift ? c.lv || 0 : boost ? c.pushL || 1 : 0, over = c.over > 0, want = c.ghost ? 0 : over ? 1.15 : c.drift && lv ? .85 + .15 * Math.sin(this.t * (10 + lv * 6)) + lv * .08 : boost ? .9 : 0; c.flash = Math.max(0, (c.flash || 0) - dt * 3.2); c.glowV += (want - c.glowV) * ease(want > c.glowV ? 16 : 5, dt); const k = c.glowV + c.flash * 1.1, on = k > .02;
    u.under.visible = u.rim.visible = u.tubes.visible = on; u.bubble.visible = c.shield > 0 && (c.shield > 1.6 || Math.sin(this.t * 26) > 0); if (u.bubble.visible) u.bubble.material.uniforms.t.value = this.t;
    if (on) { if (over) CO.setHSL((this.t * .9) % 1, 1, .55); else if (lv) CO.set(LEVELS[lv].c); else CO.copy(u.tubeM.userData.c ?? CO); u.tubeM.userData.c = (u.tubeM.userData.c ?? new THREE.Color()).copy(CO); const q = u.under.material.uniforms, w = u.rim.material.uniforms; q.c.value.copy(CO); q.k.value = k * (1 - clamp((c.h || 0) / 5, 0, .8)); w.c.value.copy(CO); w.k.value = k; w.t.value = this.t; w.all.value = over ? 1 : 0; u.tubeM.color.copy(CO).lerp(WHT, .35).multiplyScalar(1.6); const s = 1 + c.flash * .5; u.under.scale.set(u.W * 2.7 * s, 1, u.L * 1.75 * s); }
    u.rig.visible = !(c.inv > 0 && !(c.spinT > 0) && !c.zap && Math.sin(this.t * 40) > .55);
  }

  // ---- cameras
  aim(px, py, pz, lx, ly, lz, fov, k) { this.camP.lerp(A.set(px, py, pz), k); this.camL.lerp(B.set(lx, ly, lz), k); const c = this.cam; c.position.copy(this.camP); c.up.set(0, 1, 0); c.lookAt(this.camL); this.fov += (fov - this.fov) * Math.max(k, .06); const f = this.fov * (this.seats ? this.lens ?? 1 : 1); if (Math.abs(c.fov - f) > .02) { c.fov = f; c.updateProjectionMatrix(); } }
  raceCam(dt) {
    const c = this.me, fx = this.fx, T = this.world.track, near = this.near_ ?? 1;
    if (this.count > 3) { // sweep in from above the grid
      const u = clamp((5.6 - this.count) / 2.6, 0, 1), e = 1 - (1 - u) ** 3, h = T.headAt(c.s), a = h + lerp(2.6, 0, e), d = lerp(30, 6.6, e); const px = c.x - Math.sin(a) * d, pz = c.z + Math.cos(a) * d; this.aim(px, c.y + lerp(11, 2.35, e), pz, c.x + Math.sin(h) * 6 * e, c.y + 1, c.z - Math.cos(h) * 6 * e, lerp(46, 62, e), 1); return; }
    if (this.result && this.endT > .7) { this.orbit += dt * .35; const d = 6.4; this.aim(c.x + Math.sin(this.orbit) * d, c.y + 1.5, c.z - Math.cos(this.orbit) * d, c.x + Math.sin(c.yaw) * .8, c.y + .7, c.z - Math.cos(c.yaw) * .8, 50, ease(this.endT < 2 ? 3 : 10, dt)); if (this.boom && this.world.S.dark && (this.boom -= dt) <= 0) { this.boom = .55; T.at(c.s + 120, (Math.random() - .5) * 150, A); fx.firework(A.x, A.y + 70 + Math.random() * 40, A.z, ['#ff5a7a', '#5fe0ff', '#ffd24a', '#b48aff'][Math.random() * 4 | 0]); this.onEvent('boom'); } return; }
    if (this.real) return R.follow(this, c, dt);
    const push = c.nos || c.boost > 0 || c.over > 0, sp = clamp(c.v / 90, 0, 1.2); this.lag = lerp(this.lag ?? 0, push ? 1 : 0, ease(3.5, dt)); const back = 5.9 + sp * .9 + this.lag * .8, high = (c.u.face ? 2.45 : 2.15) - sp * .2;
    R.swing(this, c, dt, 5, c.slip * .3); this.ch = lerp(this.ch ?? 0, c.h, ease(c.air ? 9 : 13, dt)); const Y = c.y + this.ch * .82, a = this.cy, sx = Math.sin(a), cz = Math.cos(a);
    const j = (fx.shake ** 2) * .35 + (push ? .012 : 0), t = this.t * 40, jx = Math.sin(t * 1.3) * j, jy = Math.sin(t * 1.7 + 1) * j; const px = c.x - sx * back + cz * jx, pz = c.z + cz * back + sx * jx, lx = c.x + sx * 9, lz = c.z - cz * 9;
    this.aim(px, Y + high + jy - (c.slope || 0) * back * .8, pz, lx, c.y + this.ch * .92 + 1.05 + (c.slope || 0) * 9 + jy * .5, lz, 62 + sp * 14 + this.lag * (12 + (c.pushL ?? 0) * 2) + (c.air ? 4 : 0), 1);
  }
  showCam(dt) {
    const c = this.me; if (!c) return; if (this.mode === 'garage') { this.spin = (this.spin ?? .6) + dt * (this.drag ? 0 : .22); const G = this.garage, d = 8, a = this.spin; this.zoom = lerp(this.zoom ?? 9, d, ease(3, dt)); const Y = G.y; this.aim(G.x + Math.sin(a) * this.zoom, Y + 1.75, G.z + Math.cos(a) * this.zoom, G.x + Math.cos(a) * (this.shift ?? 0), Y + .32, G.z - Math.sin(a) * (this.shift ?? 0), 42, this.showT < .05 ? 1 : ease(8, dt)); return; }
    if (this.duo) { const T = this.world.track, t = this.showT, h = T.headAt(this.me.s) + Math.sin(t * .25) * .1, e = (1 - clamp(t / 1.4, 0, 1)) ** 3, d = (this.reach ?? 8.6) + e * 9; T.at(this.me.s, 0, PV); const x = PV.x, y = PV.y, z = PV.z; this.aim(x + Math.sin(h) * d, y + 1.55 + e * 4, z - Math.cos(h) * d, x, y + (this.lift ?? .9), z, 44, 1); for (const o of this.duo) { this.pose(o, dt); if (o.pop > 0) { o.pop = Math.max(0, o.pop - dt * 3); const k = 1 - o.pop ** 3 * .12; o.g.scale.setScalar(k); } } return; }
    const t = this.showT, a = c.yaw + 2.62 + Math.sin(t * .14) * .5, e = (1 - clamp(t / 1.8, 0, 1)) ** 3, d = 7.6 + e * 9; this.aim(c.x + Math.sin(a) * d, c.y + 1.15 + e * 5 + Math.sin(t * .2) * .15, c.z - Math.cos(a) * d, c.x + Math.cos(a) * (this.shift ?? 0), c.y + (this.lift ?? 1.4), c.z + Math.sin(a) * (this.shift ?? 0), 44, 1); this.pose(c, dt);
  }
}
