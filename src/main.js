import '@fontsource/kanit/latin-600-italic.css';
import '@fontsource/kanit/latin-700-italic.css';
import '@fontsource/kanit/latin-800-italic.css';
import './style.css';
import * as THREE from 'three';
import { installFog, makeSky, setFogSky, SKIES, HOURS, HOUR } from './sky.js';
import { buildWorld } from './world.js';
import { buildGarage } from './garage.js';
import { FX } from './fx.js';
import { Game } from './game.js';
import { PAL, NAMES, cleanName } from './pal.js';
import { LETTERS, WIDTH } from './title.js';
import { Pace, LIMITS } from './pace.js';
import { HERE, upd, watchUpdates, applyUpdate } from './update.js';
import { mode, useSave, wipeSave, STARTERS, SPECS, ORDER, garageCars, AREAS, EVENTS, KINDS, howTo, save, persist, UP, MAXUP, ups, upCost, paintOf, perf, foePerf, goalsOf, SKILL, rating, daily, today, open } from './career.js';
import { initInput, readInput, releaseAll, input, settings, saveSettings, buzz, manualGas } from './input.js';
import { app, pad, initPad, pollPad, listen, stopListening, pressed, light as focusOn } from './pad.js'; import { ACTS, binds, assign, unbind, resetBinds, short, long } from './binds.js';
import * as audio from './audio.js';
import { ITEMS, LEVELS, itemIcons } from './arcade.js';

const $ = (id) => document.getElementById(id), dbg = new URLSearchParams(location.search).get('debug'), debug = dbg === '', num = (x) => Math.round(x).toLocaleString('en'), cash = (x) => `$${num(x)}`, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const clock = (t) => isFinite(t) ? `${t / 60 | 0}:${(t % 60).toFixed(1).padStart(4, '0')}` : '', breathe = () => new Promise((r) => setTimeout(r, 40));
await Promise.all([600, 700, 800].map((w) => document.fonts.load(`italic ${w} 20px Kanit`))).catch(() => {}); await breathe();

installFog();
const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2('#fff', .00095);
const cam = new THREE.PerspectiveCamera(60, 2, .3, 6000); scene.add(cam);
const sky = makeSky(); scene.add(sky);
const sun = new THREE.DirectionalLight('#fff', 3), hemi = new THREE.HemisphereLight('#fff', '#fff', 2); scene.add(sun, hemi);
const fx = new FX(scene), garage = buildGarage(scene), game = new Game(scene, fx, cam); game.garage = garage;
let world = null; const icons = itemIcons(renderer);

// What the paint reflects: the sky plus a few bright shapes, baked once per place.
const pmrem = new THREE.PMREMGenerator(renderer), envs = new Map();
function envFor(p) {
  if (envs.has(p)) return envs.get(p); const s = new THREE.Scene(), S = p < 0 ? null : SKIES[p], glow = (c, k, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), fog: false })); m.position.set(x, y, z); s.add(m); };
  if (S) { const k = makeSky(); k.setSky(p); s.add(k); const c = new THREE.Color(...S.bake[2]).multiplyScalar(.35); const g = new THREE.Mesh(new THREE.CircleGeometry(60, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, fog: false })); g.position.y = -1.2; s.add(g); if (S.dark > .4) { glow('#ff3b77', 5, 1, 12, 14, -26, 7, -12); glow('#28d0ff', 5, 1, 12, 14, 26, 8, 10); glow('#ffb45a', 9, 3, .6, 30, 0, 14, 0); glow('#ffe0a8', 4, 16, 14, 1, 6, 8, -30); } }
  else { s.background = new THREE.Color('#1a1830'); for (const x of [-4.6, 0, 4.6]) glow('#fff6e8', 9, .9, .1, 11, x, 6, 0); for (let i = 0; i < 6; i++) glow(i % 2 ? '#2fd4ff' : '#fff1dc', 5, 4, .3, .3, Math.cos(i) * 13, 5, Math.sin(i) * 13); glow('#26233f', 1, 40, .1, 40, 0, -1, 0); }
  const t = pmrem.fromScene(s, .02, .1, 200).texture; envs.set(p, t); return t;
}
function light(p) { // -1 is the garage
  const G = p < 0; garage.G.visible = G; sky.visible = !G; if (world) world.group.visible = !G; scene.environment = envFor(p); scene.environmentIntensity = G ? .9 : 1;
  if (G) { sun.color.set('#fff4e4'); sun.intensity = 3; sun.position.set(2, 10, 5); hemi.color.set('#cfd2ff'); hemi.groundColor.set('#40305a'); hemi.intensity = 2.2; return; }
  const S = SKIES[p]; sun.color.set(S.sunL[0]); sun.intensity = S.sunL[1]; sun.position.copy(S.LIGHT).multiplyScalar(100); hemi.color.set(S.hemi[0]); hemi.groundColor.set(S.hemi[1]); hemi.intensity = S.hemi[2];
}
function loadWorld(id, palette, rev = false) {
  if (!(world?.id === id && world.palette === palette && world.reverse === rev)) { world?.dispose(); world = buildWorld(scene, id, palette, rev); game.setWorld(world); setFogSky(scene.fog, palette); sky.setSky(palette); paintMini(); renderer.compile(scene, cam); } light(palette);
}

// The title is solid: extruded letters with red sides, standing in front of the camera.
const title = (() => {
  const g = new THREE.Group(), face = new THREE.MeshBasicMaterial({ color: '#fff6ea', fog: false, transparent: true, toneMapped: false }), edge = new THREE.MeshLambertMaterial({ color: '#e4202c', emissive: '#7a0a14', flatShading: true, fog: false, transparent: true });
  LETTERS.forEach((cmds, i) => { const P = new THREE.ShapePath(); for (const [c, ...a] of cmds) { if (c === 'M') P.moveTo(...a); if (c === 'L') P.lineTo(...a); if (c === 'Q') P.quadraticCurveTo(...a); if (c === 'C') P.bezierCurveTo(...a); } const area = P.subPaths.length ? THREE.ShapeUtils.area(P.subPaths[0].getPoints()) : 1; const geo = new THREE.ExtrudeGeometry(P.toShapes(area > 0), { depth: 17, bevelEnabled: true, bevelThickness: 1.4, bevelSize: 1.1, bevelSegments: 1, curveSegments: 6 }); geo.computeBoundingBox(); const b = geo.boundingBox, cx = (b.min.x + b.max.x) / 2; geo.translate(-cx, -32, -17); const m = new THREE.Mesh(geo, [face, edge]); m.position.x = cx - WIDTH / 2; m.renderOrder = 900; m.userData.x = m.position.x; g.add(m); });
  g.children[0].onBeforeRender = (r) => r.clearDepth(); cam.add(g); return g;
})();
let titleT = 0;

let W, H, ratio = devicePixelRatio, dpr = Math.min(ratio || 1, 2);
function resize() { if (ratio !== devicePixelRatio) { ratio = devicePixelRatio; dpr = Math.min(ratio, 2); } ({ width: W, height: H } = $('gl').getBoundingClientRect()); renderer.setPixelRatio(dpr); renderer.setSize(Math.round(W * dpr) / dpr + 1e-4, Math.round(H * dpr) / dpr + 1e-4, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---------------------------------------------------------------- screens
const SCREENS = ['menu', 'career', 'garage', 'pause', 'layout', 'wipe', 'end', 'play']; let state = 'menu', backTo = 'menu', settingsOnly = false, ev = EVENTS[0], area = 'city', ended = false, coach = [], coachT = 0;
const skill = () => SKILL[mode.free ? 1 : settings.skill] ?? SKILL[1];
const say = (t, c = '') => { const b = document.createElement('b'); b.className = c; b.textContent = t; $('say').replaceChildren(b); }, big = (t, c = '') => { const b = document.createElement('b'); b.className = c; b.textContent = t; $('big').replaceChildren(b); };
const label = (el, t) => ($(el).querySelector('span').textContent = t);
function purse(from) { const el = $('purse'); el.hidden = mode.free || !!picking || !['menu', 'garage', 'end'].includes(state) || (!save.raced && !save.money); if (from === undefined) el.textContent = cash(save.money); else countUp(el, from, save.money, cash); }
let news = () => {};
function setState(s) { state = s; for (const k of SCREENS) $(k).hidden = k !== s; title.visible = s === 'menu'; if (s === 'menu') titleT = 0; if (s !== 'play') { releaseAll(); $('coach').innerHTML = ''; } purse(); paintHints(); news(); }
async function cover(fn, need = true) { const b = $('boot'), first = !world; if (need && !first) { b.className = 'pre'; void b.offsetWidth; b.className = ''; audio.play('whoosh'); await new Promise((r) => setTimeout(r, 600)); } fn(); if (need) { if (debug) tick(.016); readInput(); game.step(.001); renderer.render(scene, cam); await breathe(); } b.className = 'off'; }
const todo = (e, i) => open(i) && !save.stars[e.id], nextEv = () => EVENTS.find((e, i) => i >= (save.at ?? 0) && todo(e, i)) ?? EVENTS.find(todo) ?? EVENTS[save.at ?? 0], allDone = () => EVENTS.every((e) => save.stars[e.id] > 0);

// The hour each event is set at, unless you pick another
let hour = null; const skyOf = (e) => (hour?.e === e ? HOURS[e.area][hour.h] : e.sky), hourOf = (e) => HOURS[e.area].indexOf(skyOf(e));
function goMenu() { const e = nextEv(); return cover(() => { loadWorld(e.area, skyOf(e), !!e.rev); game.show(save.car, paintOf(save.car), 46, -1); game.shift = 2.5; game.lift = 1.75; setState('menu'); const all = allDone(); label('go', all ? 'Race again' : save.raced ? 'Next race' : 'Race'); $('pitch').textContent = all ? 'Every road is yours. Now go for three stars on all of them.' : save.raced ? `${e.title}, ${KINDS[e.kind].toLowerCase()} at ${AREAS[e.area].name}` : 'Win races, earn money, and work your way up to a Koenigsegg.'; if (mode.free) $('pitch').textContent = 'Every car, place and upgrade is open, and everyone else takes it easy.'; $('free').textContent = mode.free ? 'Leave Free Play' : 'Free Play'; $('toDaily').hidden = mode.free || !save.raced || save.day === today(); }).then(() => audio.music('menu')); }

const STAR = '<path d="M12 2l3 6.600 7 .8-5.200 4.800 1.500 7L12 17.600 5.700 21.200l1.500-7L2 9.400l7-.8z"/>', star = (f, n = 0) => `<svg class="${f ? 'f' : ''}" style="--n:${n}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`;
function openCareer(a) { ev = ev?.daily || !ev ? nextEv() : ev; area = a ?? (EVENTS.includes(ev) ? ev.area : nextEv().area); if (ev.area !== area) ev = EVENTS.find((e, i) => e.area === area && todo(e, i)) ?? EVENTS.find((e) => e.area === area); return cover(() => { loadWorld(ev.area, skyOf(ev), !!ev.rev); tour(); setState('career'); paintCareer(true); }, true); }
const tour = () => { game.show(save.car, paintOf(save.car), 60, 0); game.mode = 'tour'; game.tourS = 60; };
function paintCareer(fresh) {
  $('areas').innerHTML = Object.entries(AREAS).map(([id, x]) => { const i = EVENTS.findIndex((e) => e.area === id); return `<button data-a="${id}" class="${id === area ? 'on' : ''} ${x.wild && !EVENTS.some((e) => e.area === id && save.stars[e.id]) ? 'new' : ''}" ${open(i) ? '' : 'disabled'}><span>${x.name}</span></button>`; }).join(''); $('areas').querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'center' }); $('areaT').textContent = AREAS[area].name; $('areaP').textContent = AREAS[area].line;
  if (fresh) $('list').innerHTML = EVENTS.map((e, i) => e.area !== area ? '' : `<li style="--n:${i % 4}"><button data-i="${i}" ${open(i) ? '' : 'disabled'} aria-label="${e.title}, ${KINDS[e.kind]}, ${open(i) ? `${save.stars[e.id] || 0} of 3 stars` : 'locked'}"><b>${e.title}</b><small>${KINDS[e.kind]}</small><span class="st">${[1, 2, 3].map((k) => star(k <= (save.stars[e.id] || 0))).join('')}</span></button></li>`).join('');
  for (const b of $('list').querySelectorAll('button')) b.classList.toggle('on', EVENTS[b.dataset.i] === ev);
  const mine = rating(perf(save.car)), need = Math.round(rating(foePerf(ev.pace, skill())) / 10) * 10, br = $('brief'); br.className = ''; void br.offsetWidth; br.className = 'in'; $('evT').textContent = ev.title; $('evP').textContent = howTo(ev); for (const [i, b] of [...$('hours').children].entries()) { b.classList.toggle('on', i === hourOf(ev)); b.setAttribute('aria-pressed', i === hourOf(ev)); } $('evQ').textContent = ev.kind === 'duel' ? `“${AREAS[ev.area].rival.say}”` : '';
  const best = save.best[ev.id]; $('evD').innerHTML = (ev.kind === 'drift' ? `<dt>Three stars at</dt><dd>${num((mode.free ? ev.goals : goalsOf(ev, skill()))[2])} points</dd>` : `<dt>Their car rating</dt><dd>about ${need}</dd>`) + `<dt>Your ${SPECS[save.car].name}</dt><dd class="${ev.kind === 'drift' ? '' : mine < need - 45 ? 'hard' : mine > need + 60 ? 'easy' : ''}">${mine}</dd><dt>First prize</dt><dd>${cash(ev.pay * skill().pay)}</dd><dt>Difficulty</dt><dd>${mode.free ? 'Free Play' : skill().name}</dd>${best ? `<dt>Your best</dt><dd>${ev.kind === 'drift' ? num(best) : clock(best)}</dd>` : ''}`;
}
$('areas').onclick = (e) => { const b = e.target.closest('button'); if (b && !b.disabled && b.dataset.a !== area) { audio.play('tap'); openCareer(b.dataset.a); } };
$('list').onclick = (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; audio.play('tap'); const n = EVENTS[b.dataset.i]; if (n === ev) return; const swap = skyOf(n) !== skyOf(ev) || !!n.rev !== !!ev.rev; ev = n; if (swap) cover(() => { loadWorld(ev.area, skyOf(ev), !!ev.rev); tour(); paintCareer(); }); else paintCareer(); };

{ const ray = (n, r0, r1, from = 0, to = 360) => [...Array(n)].map((_, i) => { const a = (from + (to - from) * i / (to - from === 360 ? n : n - 1)) * Math.PI / 180, c = Math.cos(a), s = -Math.sin(a); return `M${12 + c * r0} ${(to === 360 ? 12 : 16) + s * r0}L${12 + c * r1} ${(to === 360 ? 12 : 16) + s * r1}`; }).join('');
  const draw = ['<path class="f" d="M7.500 16a4.500 4.500 0 0 1 9 0z"/><path d="M2 16h20M7 20h10' + ray(5, 7, 9.600, 0, 180) + '"/>', '<circle class="f" cx="12" cy="12" r="4.600"/><path d="' + ray(8, 7.400, 10.300) + '"/>', '<path class="f" d="M7.500 16a4.500 4.500 0 0 1 9 0z"/><path d="M2 16h20M12 2.500v6M9.400 6.200 12 8.800l2.600-2.600M7 20h10"/>', '<path class="f" d="M19.500 14.600A8.200 8.200 0 0 1 9.400 4.500a8.200 8.200 0 1 0 10.100 10.100z"/>'];
  $('hours').innerHTML = HOUR.map((n, i) => `<button data-h="${i}"><svg viewBox="0 0 24 24" aria-hidden="true">${draw[i]}</svg><span>${n}</span></button>`).join(''); }
$('hours').onclick = (e) => { const b = e.target.closest('button'); if (!b || +b.dataset.h === hourOf(ev)) return; audio.play('tap'); hour = { e: ev, h: +b.dataset.h }; for (const q of $('hours').children) q.classList.toggle('on', q === b); cover(() => { loadWorld(ev.area, skyOf(ev), !!ev.rev); tour(); paintCareer(); }); };

// ---- garage
let tab = 'cars', view = save.car, part = 0, mix = [0, 1, .5], picking = null, saveT = 0;
// A new player picks one of three cars before anything else. Everyone who started before that gets one of them free.
const isNew = () => !save.raced && !save.money && save.cars.length === 1, needsCar = () => !save.starter && !STARTERS.every((c) => save.cars.includes(c)), mine = (id) => save.cars.includes(id) && !(picking && isNew());
const PARTS = ['Body', 'Details', 'Wheels'], MORE = ['#7ed321', '#12b8a4', '#2378ff', '#7a3be0', '#ff4fa0', '#ffc83a'], ALL = ['#e4202c', '#ff7a1a', '#ffc83a', '#7ed321', '#12b8a4', '#2fd4ff', '#2378ff', '#7a3be0', '#ff4fa0', '#f4f6f8', '#8d949e', '#14151b'];
const paints = (id) => { const q = paintOf(id); return [q[0], q[1], q[2] ?? SPECS[id].rim.c]; }, C_ = new THREE.Color(), H_ = {}, hsl = (h, s, l) => `#${C_.setHSL(h, s, l, THREE.SRGBColorSpace).getHexString()}`, toMix = (c) => { C_.set(c).getHSL(H_, THREE.SRGBColorSpace); mix = [H_.h, H_.s, H_.l]; };
function openGarage(from, pick = null) { picking = pick; backTo = from; view = pick ? STARTERS.find((c) => isNew() || !save.cars.includes(c)) : save.car; tab = 'cars'; return cover(() => { light(-1); pose(.7, 10); setState('garage'); $('bars').dataset.k = ''; $('pickT').hidden = !pick; $('pickT').textContent = pick ? (isNew() ? 'Choose your first car' : 'Choose a free starter car') : ''; paintGarage(true); }).then(() => audio.music('menu')); }
function pose(spin, zoom) { game.show(view, paintOf(view)); game.mode = 'garage'; game.shift = .15; game.spin = spin; game.zoom = zoom; park(); }
function park() { const g = game.me.g; g.position.set(0, -600 + .02, 0); g.rotation.set(0, 0, 0); game.me.u.body.rotation.set(0, 0, 0); if (game.me.u.pool) game.me.u.pool.visible = false; }
const RACK = {
  cars: () => (picking ? STARTERS : garageCars()).map((id, i) => `<button data-c="${id}" style="--n:${i}"><span>${SPECS[id].name}</span><small></small></button>`).join(''),
  ups: () => Object.entries(UP).map(([k, x], i) => `<button class="up" data-u="${k}" style="--n:${i}"><div><span>${x.name}</span><span class="pips">${'<i></i>'.repeat(MAXUP)}</span></div><small></small></button>`).join(''),
  paint: () => `<div class="parts" style="--n:0">${PARTS.map((t, i) => `<button data-part="${i}"><span>${t}</span></button>`).join('')}</div><div class="sws" style="--n:1">${[...Array(12)].map((_, i) => `<button class="sw" data-p="${i}"></button>`).join('')}</div>${['Colour', 'Vivid', 'Light'].map((t, i) => `<label class="mix" style="--n:${i + 2}"><span>${t}</span><input type="range" id="mix${i}" min="0" max="${i ? 100 : 360}" step="${i ? 4 : 8}"></label>`).join('')}`,
  pal: () => `<label class="fld" style="--n:0"><span>Name</span><input type="text" id="palName" maxlength="10" autocomplete="off" spellcheck="false" enterkeyhint="done"></label><button id="palMix" style="--n:1"><span>Pick a name for me</span></button><label class="mix" style="--n:2"><span>Number</span><input type="range" id="palN" min="0" max="99" step="1"><b id="palV"></b></label><button id="palHonk" style="--n:3"><span>Honk the horn</span>${pad.on ? `<small>${short(binds.horn[0])} in a race</small>` : ''}</button>`,
};
const sws = () => (part ? ALL : [...SPECS[view].paints.map((q) => q[0]), ...MORE]);
function paintGarage(fresh) {
  if ((tab === 'ups' && !mine(view)) || (tab === 'pal' && view !== 'pal')) tab = 'cars'; const own = mine(view), s = SPECS[view], u = ups(view), p = perf(view); for (const b of $('tabs').children) { b.classList.toggle('on', b.dataset.tab === tab); b.hidden = b.dataset.tab === 'ups' ? !own || !!picking : b.dataset.tab === 'pal' ? view !== 'pal' : false; }
  const R = $('rack'); if (fresh || R.dataset.t !== tab) { R.dataset.t = tab; R.className = tab; R.innerHTML = RACK[tab](); R.scrollTop = 0; if (tab === 'paint') { part = 0; toMix(paints(view)[0]); } }
  if (tab === 'cars') for (const b of R.children) { const id = b.dataset.c; b.classList.toggle('on', id === view); b.children[0].textContent = SPECS[id].name; b.children[1].textContent = picking ? (isNew() ? '' : save.cars.includes(id) ? 'owned' : 'free') : id === save.car ? 'driving' : mode.free ? '' : save.cars.includes(id) ? 'owned' : cash(SPECS[id].price); }
  if (tab === 'ups') for (const b of R.children) { const k = b.dataset.u; b.querySelectorAll('i').forEach((e, j) => e.classList.toggle('f', j < u[k])); b.lastElementChild.textContent = u[k] < MAXUP ? cash(upCost(view, k)) : 'maxed'; b.setAttribute('aria-label', `${UP[k].name}, level ${u[k]} of ${MAXUP}`); }
  if (tab === 'paint') paintMix(); if (tab === 'pal') { if (document.activeElement !== $('palName')) $('palName').value = PAL.name; $('palN').value = PAL.n; $('palV').textContent = PAL.n; }
  if ($('carT').textContent !== s.name) for (const [id, t] of [['carM', `${s.maker} ${s.year}`], ['carT', s.name], ['carP', s.about]]) { const el = $(id); el.className = ''; void el.offsetWidth; el.textContent = t; el.className = 'swap'; }
  const rows = [['Top speed', p.top, 70, 112], ['Acceleration', p.acc, 9, 20], ['Grip', p.lat, 20, 40], ['Nitro', p.nitro, .5, 1.9]], base = perf(view, { engine: 0, tyres: 0, nitro: 0 }), b0 = [base.top, base.acc, base.lat, base.nitro], B = $('bars'); if (!B.dataset.k) { B.dataset.k = 1; B.innerHTML = rows.map(([n]) => `<dt>${n}</dt><dd><u style="transform:scaleX(0)"></u><i style="transform:scaleX(0)"></i></dd>`).join(''); void B.offsetWidth; } rows.forEach(([, v, a, z], i) => { const d = B.querySelectorAll('dd')[i]; d.children[0].style.transform = `scaleX(${clamp((v - a) / (z - a), .04, 1)})`; d.children[1].style.transform = `scaleX(${clamp((b0[i] - a) / (z - a), .04, 1)})`; });
  const t = $('take'), had = picking && !isNew() && save.cars.includes(view); t.disabled = picking ? had : own ? false : save.money < s.price; label('take', picking ? (had ? 'Already yours' : 'Start with this car') : !own ? (save.money < s.price ? `Need ${cash(s.price - save.money)} more` : `Buy ${cash(s.price)}`) : view === save.car ? 'Ready to race' : 'Drive this');
}
function paintMix() { // swatches and sliders follow the colour of the chosen part
  const R = $('rack'), now = paints(view)[part].toLowerCase(), L = sws(), [h, s, l] = mix; R.querySelectorAll('[data-part]').forEach((b) => { b.classList.toggle('on', +b.dataset.part === part); b.style.setProperty('--c', paints(view)[b.dataset.part]); });
  R.querySelectorAll('.sw').forEach((b, i) => { b.style.setProperty('--c', L[i]); b.classList.toggle('on', L[i].toLowerCase() === now); b.setAttribute('aria-label', part || i > 5 ? `Colour ${L[i]}` : `Maker's paint ${i + 1}`); });
  const v = [h * 360, s * 100, l * 100], tr = [[0, 60, 120, 180, 240, 300, 360].map((q) => hsl(q / 360 % 1, Math.max(.5, s), clamp(l, .4, .6))), [0, 1].map((q) => hsl(h, q, clamp(l, .25, .7))), [0, .5, 1].map((q) => hsl(h, s, q))]; for (let i = 0; i < 3; i++) { const e = $(`mix${i}`); if (document.activeElement !== e || Math.abs(e.value - v[i]) > 9) e.value = v[i]; e.style.setProperty('--g', `linear-gradient(90deg,${tr[i].join()})`); e.style.setProperty('--c', now); }
}
let dirty = false; function setPaint(c, preset = -1) { const q = paints(view), w = Array.isArray(save.paint[view]) ? save.paint[view][2] : undefined; if (preset >= 0) { save.paint[view] = w ? [...SPECS[view].paints[preset], w] : preset; } else { q[part] = c; save.paint[view] = part === 2 || w ? q : q.slice(0, 2); } if (!dirty) { dirty = true; requestAnimationFrame(() => { dirty = false; if (state === 'garage') game.me.u.repaint(paintOf(view)); }); } clearTimeout(saveT); saveT = setTimeout(persist, 250); paintMix(); }
function rename(n, num) { PAL.name = n; PAL.n = num; save.pal = { name: n.trim() || 'BISCUIT', n: num }; persist(); clearTimeout(rename.t); rename.t = setTimeout(() => { if (state === 'garage' && view === 'pal') { pose(game.spin, game.zoom); paintGarage(); game.me.u.face.feel('joy', 1.2); } }, 160); $('palV').textContent = num; }
function honk() { audio.play('horn'); buzz(15); const f = game.me?.u.face; if (f) { f.horn = .5; f.feel('joy', .9); } }
$('rack').addEventListener('input', (e) => { const t = e.target; if (t.id === 'palName') return rename((t.value = cleanName(t.value)), PAL.n); if (t.id === 'palN') return rename(PAL.name, +t.value); const i = +t.id.slice(3); mix[i] = +t.value / (i ? 100 : 360); if (!i) { if (mix[1] < .2) mix[1] = .85; mix[2] = clamp(mix[2], .3, .8); } setPaint(hsl(mix[0] % 1, mix[1], mix[2])); });
$('rack').addEventListener('keydown', (e) => { if (e.target.id === 'palName' && e.code === 'Enter') e.target.blur(); });
$('tabs').onclick = (e) => { const b = e.target.closest('button'); if (!b || b.dataset.tab === tab) return; audio.play('tap'); tab = b.dataset.tab; paintGarage(); };
$('rack').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.c) { if (d.c === view) return; audio.play('tap'); view = d.c; if (!picking && save.cars.includes(view)) { save.car = view; persist(); } pose(game.spin, 8.4); game.showT = .1; garage.flash = .5; paintGarage(); if (view === 'pal') honk(); }
  if (d.u) { const c = upCost(view, d.u), u = ups(view); if (u[d.u] >= MAXUP || save.money < c) { audio.play('no'); b.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 160 }); return; } const was = save.money; save.money -= c; u[d.u]++; save.up[view] = u; persist(); audio.play('ratchet'); audio.play('buy'); buzz(30); garage.flash = 1; purse(was); paintGarage(); game.me.u.wheels.forEach((w, i) => (w.pop = .3 + i * .06)); }
  if (d.part) { audio.play('tap'); part = +d.part; toMix(paints(view)[part]); paintMix(); }
  if (d.p) { const c = sws()[d.p]; toMix(c); setPaint(c, part || d.p > 5 ? -1 : +d.p); audio.play('spray'); garage.flash = .6; }
  if (b.id === 'palHonk') honk(); if (b.id === 'palMix') { audio.play('tap'); const L = NAMES.filter((n) => n !== PAL.name); $('palName').value = L[Math.random() * L.length | 0]; rename($('palName').value, PAL.n); }
};
$('take').onclick = () => {
  if (picking) { if ($('take').disabled) return; const go = picking; if (isNew()) save.cars = [view]; else save.cars.push(view); save.car = save.starter = view; picking = null; persist(); audio.play('buy'); buzz([40, 60, 120]); garage.flash = 1; fx.confetti({ x: 0, y: -600, z: 0 }); $('pickT').hidden = true; $('take').disabled = true; setTimeout(go, 750); return; }
  if (save.cars.includes(view)) { save.car = view; persist(); audio.play('tap'); if (backTo === 'career') openCareer(); else goMenu(); return; } const s = SPECS[view]; if (save.money < s.price) return; const was = save.money; save.money -= s.price; save.cars.push(view); save.car = view; persist(); audio.play('buy'); buzz([40, 60, 120]); garage.flash = 1; fx.confetti({ x: 0, y: -600, z: 0 }); purse(was); paintGarage(); };
{ let id = null, lx = 0, x0 = 0; const t = $('turn'); t.onpointerdown = (e) => { id = e.pointerId; lx = x0 = e.clientX; game.drag = true; try { t.setPointerCapture(id); } catch {} }; t.onpointermove = (e) => { if (e.pointerId !== id) return; game.spin -= (e.clientX - lx) * .009; lx = e.clientX; }; t.onpointerup = t.onpointercancel = (e) => { if (id !== null && view === 'pal' && Math.abs(e.clientX - x0) < 8) honk(); id = null; game.drag = false; }; }

// ---- racing
async function immerse() { try { if (!document.fullscreenElement && matchMedia('(pointer:coarse)').matches) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch {} try { await screen.orientation.lock('landscape'); } catch {} try { immerse.wake = await navigator.wakeLock.request('screen'); } catch {} }
function race(e) {
  ev = e; immerse(); return cover(() => { loadWorld(e.area, skyOf(e), !!e.rev); game.start(e, { id: save.car, paint: paintOf(save.car), ups: ups(save.car) }); ended = false; for (const k in memo) delete memo[k]; $('item').classList.remove('full', 'spin', 'in'); $('stunt').replaceChildren(); $('play').style.setProperty('--lv', '#ff9aa0'); $('play').className = `${e.kind === 'time' || e.kind === 'drift' ? 'solo' : ''} ${settings.pedals ? 'pedals' : ''} ${settings.tilt ? 'tilt' : ''}`; $('horn').hidden = !game.me.u.face; $('lights').className = ''; $('say').replaceChildren(); $('big').replaceChildren(); setState('play'); coach = save.coach2 ? [] : STEPS.filter((q) => game.arcade.on || !q.items); coachT = 0; step1 = null; }).then(() => { big(e.title, 'txt2'); audio.music('race'); });
}
// how the cartoon car takes the news: mood, how long, and how long it looks back at you
const MOODS = { go: ['joy', 1.2], exit: ['joy', 1.5, 1], pad: ['joy', 1], jump: ['wow', 1.2], trick: ['joy', 1], got: ['wow', .6], pass: ['joy', 1.6, 1.1], hit: ['oops', .6], passed: ['sad', 1], near: ['wow', .6], lap: ['joy', 1.2, .9] };
game.onEvent = (k, d) => {
  const face = game.me?.u.face; if (face) { const q = MOODS[k]; if (q) face.feel(...q); if (k === 'struck' && d.me) face.feel('oops', 1.6); if (k === 'go' || (k === 'exit' && d > 1) || (k === 'finish' && d.stars)) setTimeout(honk, k === 'go' ? 500 : 120); }
  if (k === 'count') { const l = $('lights'); l.className = 'on'; [...l.children].forEach((x, i) => x.classList.toggle('r', i < 4 - d)); audio.play('light'); buzz(20); }
  if (k === 'go') { $('lights').className = 'on g'; big('Go', 'go'); audio.play('go'); buzz(60); setTimeout(() => ($('lights').className = 'g'), 900); if (d) { say('Perfect start', 'cy'); audio.play('nitro'); } }
  if (k === 'nitro') { audio.play('nitro'); buzz(35); } if (k === 'drift') { audio.play('hop'); buzz(12); } if (k === 'level') { audio.play('level', d); buzz(10 + d * 12); }
  if (k === 'exit') { audio.play('boost', d); say(LEVELS[d].name, `l${d}`); buzz(30 + d * 25); } if (k === 'pad') { audio.play('boost', 1); buzz(25); } if (k === 'jump') { audio.play('jump'); buzz(20); }
  if (k === 'stunt') { audio.play('flip'); } if (k === 'trick') { const b = document.createElement('b'); b.textContent = d.k; $('stunt').replaceChildren(b); audio.play('trick', d.n ?? 1); buzz(15); }
  if (k === 'land') { audio.play('land', clamp(d.hard / 10, .3, 1)); buzz(clamp(d.hard * 5, 15, 70)); if (d.cut) say('Rough landing', 'bad'); else if (d.n) { audio.play('boost', Math.min(3, d.n)); say(d.n > 2 ? 'Huge stunt' : d.n > 1 ? 'Double stunt' : 'Stunt boost', `l${Math.min(3, d.n)}`); } }
  if (k === 'smash') { audio.play('smash'); buzz(20); } if (k === 'box') $('item').classList.add('spin'); if (k === 'got') { const el = $('item'); el.classList.remove('spin'); $('itemI').src = icons[d]; el.style.setProperty('--c', ITEMS[d].c); el.classList.remove('full'); void el.offsetWidth; el.classList.add('full', 'in'); audio.play('got'); buzz(25); say(ITEMS[d].name, 'go'); }
  if (k === 'use') { const near = d.me ? 1 : clamp(1 - Math.abs(d.c.prog - game.me.prog) / 140, 0, .8); if (d.me) { $('item').classList.remove('full'); buzz(35); } if (near > .05) audio.play({ turbo: 'boost', tyre: 'throw', seeker: 'fire', oil: 'splat', pulse: 'pulse', shield: 'shield', over: 'over' }[d.k], d.k === 'turbo' ? (d.me ? 3 : 1) : near); }
  if (k === 'struck') { const w = { me: d.me, mine: d.mine }; if (w.me) { audio.play('spin'); buzz([80, 40, 120]); game.fx.shake = .9; say(d.by && !d.by.me ? `${d.by.name} got you` : 'Spun out', 'bad'); } else if (w.mine) { audio.play('hitfoe'); buzz(40); say(`You hit ${d.c.name}`, 'go'); } else if (Math.abs(d.c.prog - game.me.prog) < 90) audio.play('spin', .4); }
  if (k === 'block') { audio.play('block'); if (d.c.me) { say('Blocked', 'l0'); buzz(40); } } if (k === 'bounce') audio.play('bounce'); if (k === 'pop') audio.play('pop'); if (k === 'shift') audio.play('shift');
  if (k === 'hit') { audio.play('hit', clamp(d / 12, .35, 1)); buzz(d > 8 ? 90 : 40); } if (k === 'rub') { audio.play('hit', clamp(d / 14, .2, .8)); buzz(25); } if (k === 'scrape' && performance.now() - (memo.sc ?? 0) > 90) { memo.sc = performance.now(); audio.play('scrape'); buzz(8); }
  if (k === 'lap') { big(d.last ? 'Final lap' : `Lap ${d.n}`, 'txt2'); audio.play('lap'); } if (k === 'pass') { say(d === 1 ? 'You take the lead' : `Up to ${ord(d)}`, 'go'); audio.play('pass'); } if (k === 'passed') say(`Down to ${ord(d)}`, 'bad');
  if (k === 'near') { say('Close pass', 'cy'); audio.play('near'); } if (k === 'bank') { say(`+${num(d.p)}`, 'cy'); audio.play('bank'); }  if (k === 'combo') audio.play('pass');
  if (k === 'out') { say(`${d.name} is out`, 'go'); audio.play('out'); } if (k === 'boom') audio.play('boom'); if (k === 'finish') { $('item').classList.remove('full', 'spin'); $('warn').className = '';  big(d.stars === 3 ? (ev.kind === 'time' ? 'Gold' : ev.kind === 'drift' ? 'Sideways hero' : 'You win') : d.how === 'out' ? 'Knocked out' : 'Finish', d.stars ? 'go' : ''); audio.play('lap'); audio.music(d.stars ? 'win' : null, false); buzz(d.stars ? [60, 60, 160] : 60); }
};
const ord = (n) => `${n}${['th', 'st', 'nd', 'rd'][n] ?? 'th'}`;
function countUp(el, from, to, f) { const t0 = performance.now() + 250, id = (el._c = {}), run = (t) => { if (el._c !== id) return; const k = clamp((t - t0) / 850, 0, 1); el.textContent = f(from + (to - from) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(run); }; el.textContent = f(from); run(t0); }
function finish() {
  ended = true; const r = game.result, i = EVENTS.indexOf(ev), won = r.stars > 0, had = save.stars[ev.id] || 0, first = i >= 0 && won && !had, was = save.money, drift = ev.kind === 'drift';
  const prize = Math.round(ev.pay * game.sk.pay * [.12, .45, .7, 1][r.stars] * (had >= 3 && i >= 0 ? .5 : 1) / 10) * 10, style = Math.min(Math.round(ev.pay * .35), Math.round((drift ? r.points * .12 : r.style * .5) / 10) * 10), clean = won && r.hits < 2 ? Math.round(ev.pay * .1) : 0, pays = !mode.free; if (pays) save.money += prize + style + clean; save.raced++; save.coached = save.coached || won; save.coach2 = save.coach2 || !coach.length || save.raced > 60;
  const bk = drift ? r.points : r.best, old = save.best[ev.id], record = r.how !== 'out' && isFinite(bk) && bk > 0 && (!old || (drift ? bk > old : bk < old)); if (record && i >= 0) save.best[ev.id] = bk; if (i >= 0) { save.stars[ev.id] = Math.max(had, r.stars); if (first && i < 12) save.stage = Math.max(save.stage, i + 1); save.at = i; } if (ev.daily && won) { save.day = today(); save.streak++; } persist();
  const boss = ev.kind === 'duel', last = first && allDone(), nxt = i >= 0 && i < EVENTS.length - 1 && save.stars[ev.id] > 0; $('endT').textContent = ev.kind === 'time' ? clock(r.time) : drift ? `${num(r.points)} points` : r.how === 'out' ? 'Knocked out' : r.place === 1 ? 'You won' : `${ord(r.place)} place`;
  const afford = pays && garageCars().filter((c) => !save.cars.includes(c) && SPECS[c].price <= save.money && SPECS[c].price > was).at(-1), rv = AREAS[ev.area].rival;
  $('endP').textContent = last ? `“${rv.lose}” That was the last of them. The roads are yours.` : boss ? (won ? `“${rv.lose}”` : `${rv.name} is still ahead of you.`) : afford ? `You can now afford the ${SPECS[afford].name}.` : first && i % 4 === 3 && i < 11 ? `${AREAS[EVENTS[i + 1].area].name} is open.` : record && old ? 'New personal best.' : !won ? (drift ? 'Steer and hold Drift. The longer you hold it, the more it is worth.' : 'Hold Drift until the glow turns pink, then let go for the biggest boost.') : ev.kind === 'time' ? `Gold is ${clock(game.gold)}` : '';
  $('stars').innerHTML = [1, 2, 3].map((k, n) => star(k <= r.stars, n)).join(''); const row = (a, b, c = '') => `<dt class="${c}">${a}</dt><dd class="${c}">${b}</dd>`; $('tally').innerHTML = (isFinite(r.best) && !drift ? row(ev.laps > 1 && ev.kind !== 'knock' ? 'Best lap' : 'Best lap', clock(r.best)) : '') + (pays ? row('Prize', cash(prize)) + (style ? row('Drifts, stunts and passes', cash(style)) : '') + (clean ? row('Clean driving', cash(clean)) : '') + row('Earned', cash(prize + style + clean), 'tot') : row('Style points', num(r.style), 'tot')); [...$('tally').children].forEach((e, n) => e.style.setProperty('--n', n >> 1));
  label('next', ev.daily ? 'Continue' : nxt ? 'Next event' : won ? 'Career' : 'Try again'); $('next').dataset.go = ev.daily ? 'menu' : nxt ? 'next' : won ? 'career' : 'retry'; $('retry').hidden = $('next').dataset.go === 'retry' || !!ev.daily; setState('end'); purse(was); countUp($('tally').lastElementChild, 0, pays ? prize + style + clean : r.style, pays ? cash : num); for (let n = 0; n < r.stars; n++) setTimeout(() => state === 'end' && audio.play('star'), 620 + n * 350);
}

// first races: one hint at a time, shown when it is useful and cleared by doing it
const B_ = (k, t) => (pad.on ? `<kbd>${short(binds[k][0])}</kbd>` : `<em>${t}</em>`);
const STEPS = [
  { p: 'l', t: () => pad.on ? `${manualGas() ? `Hold ${B_('gas')} for gas and steer` : 'Steer'} with ${binds.left[0] === 'a0-' && binds.right[0] === 'a0+' ? 'the left stick' : B_('left') + B_('right')}` : settings.tilt ? 'Tilt the phone to steer' : 'Drag left and right here to steer', done: () => Math.abs(input.x) > .4 },
  { p: 'r', t: () => `Steer and hold ${B_('drift', 'Drift')} through a bend. Let go when the glow changes colour`, done: () => game.me.boost > 0 && game.me.pushL > 0 && memo.dr, when: () => { memo.dr = memo.dr || game.me.lv > 0; return Math.abs(world.track.val(world.track.k, game.me.s + game.me.v * .8)) > .005 || game.me.drift; } },
  { p: 'r', t: () => `Press ${B_('item', 'the round button')} to use your item`, when: () => game.me.item, done: () => input.item && memo.it, items: true },
  { p: 'r', t: () => `In the air, press ${B_('drift', 'Stunt')}. Steer as well for a roll`, when: () => game.me.air || game.arcade.ramps.some((r) => { const d = game.arcade.delta(game.me.s, r.s); return d > 0 && d < 90; }), done: () => game.me.trick },
  { p: 'r', t: () => `Hold ${B_('nitro', 'the blue button')} for nitro. Drifts and stunts fill it`, when: () => game.me.nitro > .5 && !game.me.drift && !game.me.air, done: () => input.nitro },
];
let idle = 0, step1 = null, warnT = 0;
function stepCoach(dt) { if (pad.on && manualGas() && game.count <= 0 && !game.result && !input.gas && game.me.v < 3) { if ((idle += dt) > 1.6) { idle = -2; say(`Hold ${long(binds.gas[0])} for gas`, 'cy'); } } else idle = 0; if (!coach.length || game.count > 0 || game.result) return; memo.it = game.me.item || (memo.it && input.item);
  if (!step1) { const n = coach.find((q) => !q.when || q.when()); if (!n || (coachT += dt) < .5) return; step1 = n; coachT = 0; $('coach').innerHTML = `<span class="${n.p}">${n.t()}</span>`; return; }
  coachT += dt; if (step1.done() || coachT > 12) { if (coachT > .3) { coach = coach.filter((q) => q !== step1); if (!coach.length) { save.coach2 = true; persist(); } step1 = null; coachT = 0; $('coach').innerHTML = ''; } } }

// ---------------------------------------------------------------- HUD: touch the page only when a value changes
const lvCol = ['#ff9aa0', ...LEVELS.slice(1).map((l) => l.c)]; let spinN = 0;
const memo = {}, set = (k, v, fn) => { if (memo[k] !== v) { memo[k] = v; fn(v); } }, tc = $('tach').getContext('2d'), mc = $('mini').getContext('2d'); let mapImg = null, mapF = null;
function paintMini() { const T = world.track, c = document.createElement('canvas'); c.width = c.height = 220; const x = c.getContext('2d'); let a = 1e9, b = -1e9, d = 1e9, e = -1e9; for (const p of T.pos) { a = Math.min(a, p.x); b = Math.max(b, p.x); d = Math.min(d, p.z); e = Math.max(e, p.z); } const k = 184 / Math.max(b - a, e - d); mapF = (px, pz) => [110 + (px - (a + b) / 2) * k, 110 + (pz - (d + e) / 2) * k]; for (const [w, s] of [[17, '#11101fcc'], [8, '#fff6ea']]) { x.beginPath(); T.pos.forEach((p) => x.lineTo(...mapF(p.x, p.z))); x.closePath(); x.lineWidth = w; x.lineJoin = 'round'; x.strokeStyle = s; x.stroke(); }
  for (let i = 0; i < T.n; i++) if (T.deck[i] && !T.deck[(i + T.n - 1) % T.n]) { let m = 1; while (T.deck[(i + m) % T.n]) m++; for (const [w, s, q] of [[15, '#11101f', 0], [8, '#fff6ea', 2]]) { x.beginPath(); for (let j = -q; j <= m + q; j++) { const p = T.pos[(i + j + T.n) % T.n]; x.lineTo(...mapF(p.x, p.z)); } x.lineWidth = w; x.strokeStyle = s; x.stroke(); } } // roads on top cut across the ones below
  const [sx, sz] = mapF(T.pos[0].x, T.pos[0].z); x.fillStyle = '#e4202c'; x.save(); x.translate(sx, sz); x.rotate(T.head[0]); x.fillRect(-11, -3, 22, 6); x.restore(); mapImg = c; }
function paintTach(c) {
  const kmh = Math.round(c.v * 3.6), x = tc, r = clamp(c.rpm, 0, 1); x.clearRect(0, 0, 300, 300); x.lineCap = 'butt'; const a0 = 2.35, a1 = 6.9, N = 26; for (let i = 0; i < N; i++) { const u = i / (N - 1), on = u <= r, hot = u > .84, a = a0 + (a1 - a0) * i / N, w = (a1 - a0) / N * .66, R = 126 + (on ? 3 : 0); x.beginPath(); x.arc(150, 150, R, a, a + w); x.lineWidth = on ? 27 : 18; x.strokeStyle = on ? (hot ? '#ff3340' : '#fff6ea') : (hot ? '#e4202c66' : '#11101f8c'); x.stroke(); }
  x.textAlign = 'center'; x.fillStyle = '#fff6ea'; x.strokeStyle = '#11101f'; x.lineWidth = 9; x.lineJoin = 'round'; x.font = 'italic 800 84px Kanit'; x.strokeText(kmh, 146, 172); x.fillText(kmh, 146, 172); x.font = 'italic 700 30px Kanit'; x.lineWidth = 7; x.strokeText('km/h', 146, 208); x.fillText('km/h', 146, 208); x.font = 'italic 800 42px Kanit'; x.fillStyle = r > .9 ? '#ff3340' : '#ffc83a'; const g = c.v < 1 ? 'N' : c.gear; x.strokeText(g, 146, 262); x.fillText(g, 146, 262);
}
let hudN = 0;
function paintHud() {
  const g = game, me = g.me, e = g.ev; if (++hudN % 2 === 0) { paintTach(me); mc.clearRect(0, 0, 220, 220); mc.drawImage(mapImg, 0, 0); for (const c of [...g.cars].reverse()) { if (c.out) continue; const [x, y] = mapF(c.x, c.z); mc.beginPath(); mc.arc(x, y, c.me ? 11 : 8, 0, 7); mc.fillStyle = c.me ? '#ffc83a' : c.ghost ? '#5fe0ff' : c.boss ? '#ff4fc0' : '#e4202c'; mc.fill(); mc.lineWidth = 3; mc.strokeStyle = '#11101f'; mc.stroke(); } }
  set('pos', g.place_, (v) => { $('pos').textContent = v; $('pos').animate([{ transform: 'scale(1.7) rotate(-8deg)', color: '#ffc83a' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' }); }); set('of', e.kind === 'knock' ? g.left() : g.cars.filter((c) => !c.ghost).length, (v) => ($('of').textContent = `/${v}`));
  set('lap', e.kind === 'knock' ? `Next out in ${Math.max(0, Math.ceil(g.knockT))}` : e.kind === 'drift' ? num(g.points) + ' points' : `Lap ${Math.min(e.laps, me.lap + 1)}/${e.laps}`, (v) => ($('lap').textContent = v)); set('time', clock(g.time), (v) => ($('time').textContent = v));
  let gap = ''; if (g.count <= 0) { if (e.kind === 'time') { const d = (g.cars[1].prog - me.prog) / Math.max(20, me.v); gap = `${d > 0 ? '+' : '-'}${Math.abs(d).toFixed(1)} to gold`; } else if (e.kind === 'drift') { const n = e.goals.find((q) => q > g.points); gap = n ? `Next star at ${num(n)}` : 'All three stars'; } else if (e.kind === 'duel' && !(g.place_ === 1 && !g.boss().done)) { const o = g.boss(), d = o.prog - me.prog; gap = `${d > 0 ? '+' : '-'}${(Math.abs(d) / Math.max(15, me.v)).toFixed(1)} ${o.name}`; } else { const o = g.place_ === 1 ? g.order[1] : g.order[g.place_ - 2]; if (o && !o.out) gap = `${g.place_ === 1 ? '-' : '+'}${(Math.abs(o.prog - me.prog) / Math.max(15, me.v)).toFixed(1)} ${o.name}`; } } set('gap', gap, (v) => ($('gap').textContent = v));
  set('nos', Math.round(me.nitro * 100), (v) => { $('nosArc').style.strokeDashoffset = 100 - v; }); set('full', me.nitro > .97, (v) => $('nitro').classList.toggle('full', v)); set('tow', g.tow, (v) => v && say('Slipstream', 'cy'));
  set('sl', g.run > 60, (v) => $('slide').classList.toggle('on', v)); if (g.run > 60) { set('slP', Math.round(g.run / 10) * 10, (v) => ($('slideP').textContent = num(v))); set('slX', g.combo, (v) => ($('slideX').textContent = v > 1 ? `x${v}` : '')); }
  set('lv', me.drift ? me.lv || 0 : 0, (v) => { $('play').style.setProperty('--lv', lvCol[v]); const b = $('brake'); b.classList.toggle('hot', v > 0); if (v) b.animate([{ transform: 'scale(1.22)' }, { transform: 'scale(.94)' }], { duration: 260, easing: 'cubic-bezier(.16,1,.3,1)' }); }); set('air', me.air, (v) => { $('brake').firstElementChild.textContent = v ? 'Stunt' : 'Drift'; $('brake').classList.toggle('air', v); });
  set('its', g.arcade.on, (v) => ($('item').hidden = !v)); if (me.rollT > 0 && ++spinN % 5 === 0) { const L = Object.keys(ITEMS); $('itemI').src = icons[L[(spinN / 5 | 0) % L.length]]; audio.play('tick'); }
  const w = g.result ? 0 : g.arcade.warn; set('warn', w > 0 ? 1 + (w > .5) + (w > .85) : 0, (v) => ($('warn').className = v ? `on w${v}` : '')); if (w > 0 && (warnT -= 1) <= 0) { warnT = 34 - w * 26; audio.play('warn'); }
  set('rush', me.nos || me.boost > 0 ? 1 : 0, (v) => { $('rush').style.transition = `opacity ${v ? .12 : .5}s`; $('rush').style.opacity = v; });
}

// ---------------------------------------------------------------- buttons
const tap = (id, f) => ($(id).onclick = () => { audio.startAudio(); audio.play('tap'); f(); });
const first = (f) => () => (needsCar() ? openGarage('menu', f) : f());
tap('go', first(() => race(nextEv()))); tap('toCareer', first(() => { ev = nextEv(); openCareer(); })); tap('toGarage', first(() => openGarage('menu'))); tap('toDaily', first(() => race(daily())));
tap('free', () => { useSave(!mode.free); ev = nextEv(); hour = null; goMenu(); }); tap('launch', () => race(ev));
document.querySelectorAll('.back').forEach((b) => (b.onclick = () => { audio.play('tap'); if (state === 'garage' && !save.cars.includes(view)) view = save.car; picking = null; if (state === 'garage' && backTo === 'career') openCareer(); else goMenu(); }));
tap('endGarage', () => openGarage('menu')); tap('home', goMenu); tap('retry', () => race(ev)); tap('next', () => { const g = $('next').dataset.go; if (g === 'menu') return goMenu(); if (g === 'retry') return race(ev); if (g === 'next') ev = EVENTS[EVENTS.indexOf(ev) + 1]; openCareer(ev.area); });
const OPTS = { sTilt: 'tilt', sPedals: 'pedals', sLine: 'line', sAbs: 'abs', sHelp: 'help', sSound: 'sound', sMusic: 'music', sBuzz: 'buzz', sAuto: 'padAuto' };
function openPause(only) { settingsOnly = only; $('pauseT').textContent = only ? 'Settings' : 'Paused'; label('resume', only ? 'Done' : 'Resume'); $('again').hidden = $('quit').hidden = only; $('toWipe').hidden = !only; for (const [id, k] of Object.entries(OPTS)) $(id).checked = !!settings[k]; $('sSens').value = settings.sens; paintSkill(); paintFps(); setState('pause'); if (!only) audio.drive(null); }
$('opts').addEventListener('input', (e) => { const k = OPTS[e.target.id]; if (k) settings[k] = k === 'help' ? +e.target.checked : e.target.checked; else settings.sens = +e.target.value; saveSettings(); Object.assign(audio.prefs, { sound: settings.sound, music: settings.music }); audio.applyPrefs(); audio.play('tap'); });
// difficulty: rivals, drift targets and prizes. A race already running keeps the one it started with
const paintSkill = () => { $('skillRow').hidden = mode.free; $('skill').innerHTML = SKILL.map((k, i) => `<button id="lv${i}" class="${k === skill() ? 'on' : ''}" aria-pressed="${k === skill()}"><span>${k.name}</span></button>`).join(''); $('skillP').textContent = skill().line + (!settingsOnly && game.sk !== skill() ? '. Counts from the next race' : ''); };
// a new limit starts from full sharpness again
const paintFps = () => { $('fps').innerHTML = LIMITS.map((f) => `<button id="f${f}" class="${f === settings.fps ? 'on' : ''}" aria-pressed="${f === settings.fps}"><span>${f}</span></button>`).join(''); const hz = pace.hz; $('fpsP').textContent = hz && settings.fps > hz * 1.1 ? `Showing about ${hz} right now` : 'Frames per second'; };
$('fps').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; settings.fps = +b.id.slice(1); saveSettings(); audio.play('tap'); slowMs = 1000 / settings.fps; frames = -90; cool = 0; dpr = Math.min(devicePixelRatio || 1, 2); resize(); paintFps(); if (pad.on) focusOn($(b.id)); });
$('skill').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; settings.skill = +b.id.slice(2); saveSettings(); audio.play('tap'); paintSkill(); if (pad.on) focusOn($(b.id)); });
// control layout: a picture of the controller that lights up as you press, and two inputs for every action
const DOTS = { b0: [262, 92], b1: [280, 74], b2: [244, 74], b3: [262, 56], b12: [58, 57], b13: [58, 91], b14: [41, 74], b15: [75, 74], b8: [112, 44], b9: [208, 44] };
$('picture').innerHTML = `<svg viewBox="0 0 320 172"><path d="M38 28h244c22 0 32 16 34 40l3 62c1 24-8 36-24 36-14 0-24-8-32-24H57c-8 16-18 24-32 24-16 0-25-12-24-36l3-62c2-24 12-40 34-40z" class="body"/><rect x="100" y="56" width="120" height="74" rx="5" class="glass"/>${[['b6', 24, 2], ['b7', 248, 2], ['b4', 24, 17], ['b5', 248, 17]].map(([k, x, y]) => `<rect data-k="${k}" x="${x}" y="${y}" width="48" height="12" rx="5"/>`).join('')}${Object.entries(DOTS).map(([k, [x, y]]) => `<circle data-k="${k}" cx="${x}" cy="${y}" r="${k === 'b8' || k === 'b9' ? 5 : 9}"/>`).join('')}<g data-s="0" data-k="b10"><circle cx="70" cy="122" r="17"/></g><g data-s="2" data-k="b11"><circle cx="250" cy="122" r="17"/></g></svg>`;
let asking = null, litOne = '';
const slotId = (a, i) => `k-${a}-${i}`, layText = (t = 'Pick a box, then press the button or move the stick you want', c = '') => { $('layP').textContent = t; $('layP').className = c; };
function paintKeys() { $('kItem').textContent = short(binds.item[0]); $('kNitro').textContent = short(binds.nitro[0]); $('keys').innerHTML = ACTS.map(([a, n], r) => `<div style="--n:${r}"><b>${n}</b>${[0, 1].map((i) => { const k = binds[a][i], me = asking === slotId(a, i); return `<button id="${slotId(a, i)}" class="${me ? 'ask' : k ? '' : 'none'}" aria-label="${n}, ${k ? long(k) : 'empty'}"><span>${me ? 'Press now' : k ? short(k) : 'Add'}</span></button>`; }).join('')}</div>`).join(''); }
function askFor(id) { const [, a, i] = id.split('-'); asking = id; paintKeys(); if (pad.on) focusOn($(id)); layText('Press a button or move a stick. Wait to keep it as it is', 'cy'); audio.play('tap'); listen((k) => { asking = null; if (k) { const r = assign(a, +i, k); layText(r.text, r.ok ? 'ok' : 'no'); audio.play(r.ok ? 'buy' : 'no'); } else layText(); paintKeys(); if (pad.on) focusOn($(id)); }); }
function paintPad() { const on = pressed(), f = document.activeElement?.id?.split('-'), k = asking ? null : f?.[0] === 'k' ? binds[f[1]]?.[f[2]] : null, now = [...on].join() + '|' + k; if (now === litOne) return; litOne = now; for (const e of $('picture').querySelectorAll('[data-k]')) { const s = e.dataset.s, hit = (q) => q && (q === e.dataset.k || (s && q[0] === 'a' && (q[1] === s || +q[1] === +s + 1))); e.classList.toggle('hot', [...on].some(hit)); e.classList.toggle('pick', !!hit(k)); if (s) { const v = (n) => (on.has(`a${+s + n}+`) ? 1 : 0) - (on.has(`a${+s + n}-`) ? 1 : 0); e.style.transform = `translate(${v(0) * 6}px,${v(1) * 6}px)`; } } }
$('keys').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !asking) askFor(b.id); }); paintKeys();
tap('toLayout', () => { asking = null; layText(); paintKeys(); setState('layout'); }); tap('layDone', () => { asking = null; stopListening(); setState('pause'); if (pad.on) focusOn($('toLayout')); }); tap('layReset', () => { asking = null; stopListening(); resetBinds(); paintKeys(); layText('Everything is back to the way it came', 'ok'); });
// starting over: says what goes and what stays, and the safe answer is the one that is lit
tap('toWipe', () => { const n = save.cars.length, s = Object.values(save.stars).reduce((a, b) => a + b, 0), stars = `${s} star${s === 1 ? '' : 's'}`; $('wipeT').textContent = mode.free ? 'Reset Free Play?' : 'Reset your progress?'; $('wipeP').textContent = mode.free ? `Your ${stars}, best results and paint jobs in Free Play will be gone for good.` : `Your ${n === 1 ? 'car' : n + ' cars'}, ${cash(save.money)}, ${stars}, upgrades and best results will be gone for good.`; $('wipeK').textContent = `Settings and controls stay as they are, and so does ${mode.free ? 'your career' : 'Free Play'}.`; setState('wipe'); });
tap('wipeNo', () => { setState('pause'); if (pad.on) focusOn($('toWipe')); }); tap('wipeYes', async () => { if (state !== 'wipe' || $('boot').className !== 'off') return; wipeSave(); ev = nextEv(); hour = null; buzz([40, 60, 120]); await goMenu(); $('pitch').textContent = mode.free ? 'Free Play starts fresh.' : 'A fresh start. Your first car is waiting.'; });
tap('update', async () => { label('update', 'Updating'); $('update').disabled = true; persist(); saveSettings(); try { await applyUpdate(); } catch { label('update', 'Try again'); $('update').disabled = false; } });
tap('opt', () => openPause(true)); $('horn').onpointerdown = honk; $('pauseBtn').onclick = () => state === 'play' && !game.result && openPause(false);
tap('resume', () => { if (settingsOnly) { setState('menu'); titleT = 1; return; } setState('play'); $('play').classList.toggle('pedals', settings.pedals); $('play').classList.toggle('tilt', settings.tilt); }); tap('again', () => race(ev)); tap('quit', () => (ev.daily || !save.raced ? goMenu() : openCareer()));
Object.assign(audio.prefs, { sound: settings.sound, music: settings.music }); addEventListener('pointerdown', () => audio.startAudio(), { once: true }); addEventListener('keydown', (e) => { audio.startAudio(); if (e.code === 'Escape' && state === 'play' && !game.result) openPause(false); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (state === 'play' && !game.result) openPause(false); audio.suspend(); } else audio.resume(); });
initInput({ pad: $('pad'), stick: $('stick'), knob: $('knob'), brake: $('brake'), nitro: $('nitro'), gas: $('gas'), item: $('item') });

// ---------------------------------------------------------------- controller
const K = (k, t) => `<span><kbd>${k}</kbd>${t}</span>`;
function paintHints() { $('hints').innerHTML = !pad.on || state === 'play' ? '' : K('A', 'Select') + (state === 'career' || state === 'garage' ? K('B', 'Back') : state === 'pause' ? K('B', settingsOnly ? 'Done' : 'Resume') : '') + (state === 'wipe' ? K('B', 'Keep it') : '') + (state === 'layout' ? K('B', 'Back') + K('X', 'Empty a box') : '') + (state === 'career' ? K('L1</kbd><kbd>R1', 'Place') : state === 'garage' ? K('L1</kbd><kbd>R1', 'Tabs') + K('R', 'Turn the car') : ''); }
const goBack = () => { if (state === 'pause') $('resume').click(); else if (state === 'layout') $('layDone').click(); else if (state === 'wipe') $('wipeNo').click(); else if (state === 'career' || state === 'garage') $(state).querySelector('.back').click(); else if (state === 'end') $('home').click(); };
initPad({
  alt: () => { const id = document.activeElement?.id ?? ''; if (state !== 'layout' || !id.startsWith('k-')) return; const [, a, i] = id.split('-'), ok = unbind(a, +i); audio.play(ok ? 'tap' : 'no'); layText(ok ? 'Emptied' : binds[a][+i] ? 'Every action needs at least one button' : 'This box is already empty', ok ? 'ok' : 'no'); paintKeys(); focusOn($(id)); },
  state: () => state, wake: () => audio.startAudio(), mode: () => { paintHints(); if (step1) { step1 = null; $('coach').innerHTML = ''; } }, lost: () => state === 'play' && !game.result && openPause(false), back: goBack,
  start: () => { if (state === 'play') { if (!game.result) openPause(false); } else if (state === 'pause') $('resume').click(); else if (state === 'menu') $('go').click(); else if (state === 'career') $('launch').click(); },
  tab: (d) => { if (document.activeElement?.id === 'palName') document.activeElement.blur(); const L = state === 'garage' ? [...$('tabs').children] : state === 'career' ? [...$('areas').children] : [], b = L.filter((e) => !e.hidden && !e.disabled), i = b.findIndex((e) => e.classList.contains('on')) + d; if (!b[i]) return; b[i].click(); if (state === 'garage') focusOn($('rack').querySelector('.on') ?? $('rack').firstElementChild); },
  moved: (e) => { if (e.dataset.c) e.click(); else audio.play('tap'); }, // moving over a car shows it
  press: (e) => { if (e.dataset.c) { if ($('take').disabled) { audio.play('no'); buzz(20); } else { audio.play('tap'); focusOn($('take')); } return true; } if (e.dataset.i !== undefined) { if (EVENTS[e.dataset.i] !== ev) e.click(); else audio.play('tap'); focusOn($('launch')); return true; } if (e.type === 'checkbox') { e.click(); return true; } },
});
// a newer version: a card with a button on the menu, a small sign in a race that folds into an arrow, a line when paused
$('ver').textContent = `Version ${HERE}`; let freshT = 0;
news = () => { const u = upd, got = !!u.v, line = u.ready ? `Update ${u.v} ready` : `Update ${u.v} on its way`; $('news').hidden = !got || !!picking; $('fresh').hidden = !got || u.failed; $('ver').textContent = `Version ${HERE}` + (got && !u.failed ? `. ${line}${settingsOnly ? '' : ', on the main menu'}` : ''); if (!got) return;
  $('newsT').textContent = u.failed ? `Version ${u.v} is out` : u.ready ? `Version ${u.v} is ready` : `Getting version ${u.v}`; $('newsP').textContent = u.failed ? 'It could not be saved here. The game will try again later.' : u.ready ? `${app ? 'The game restarts by itself.' : 'Takes a few seconds.'} Your progress is safe.` : `${Math.round(u.p * 100)}% downloaded`; $('update').hidden = !u.ready; $('fresh').lastElementChild.textContent = line; };
watchUpdates(() => { if ($('fresh').hidden || upd.ready) freshT = 0; news(); });
const stepFresh = (dt) => { if (upd.v && game.count <= 0) set('fresh', (freshT += dt) > 9 && game.time > 7, (v) => $('fresh').classList.toggle('small', v)); };
if (app) { $('exit').hidden = false; $('exit').onclick = () => window.close(); audio.startAudio(); }

// ---------------------------------------------------------------- loop
let last = performance.now(), slowMs = 16, frames = 0; const TP = new THREE.Vector3(), TL = new THREE.Vector3();
let hornWas = false; const still = () => (state === 'pause' || state === 'layout') && !settingsOnly;
function tick(dt) {
  pollPad(dt); if (state === 'garage' && pad.rx) game.spin -= pad.rx * dt * 3.2;
  if (state === 'layout') paintPad(); if (still()) return; if (!debug || !window.bot) readInput();
  if (game.mode === 'tour') { game.t += dt; game.tourS += dt * 26; const T = world.track; T.at(game.tourS, Math.sin(game.t * .11) * 3, TP); T.at(game.tourS + 34, 0, TL); game.me.g.visible = false; cam.up.set(0, 1, 0); cam.position.set(TP.x, TP.y + (world.inTun(Math.floor(game.tourS / T.step) % T.n, 8) ? 3.4 : 5.5 + Math.sin(game.t * .2)), TP.z); game.look ??= TL.clone(); if (game.look.distanceTo(TL) > 60) game.look.copy(TL); game.look.lerp(TL, .05); cam.lookAt(game.look.x, game.look.y + 2.6, game.look.z); if (cam.fov !== 58) { cam.fov = game.fov = 58; cam.updateProjectionMatrix(); } }
  else { let left = dt; while (left > 0) { const h = Math.min(left, 1 / 50); game.step(h); left -= h; } }
  if (game.mode !== 'tour' && state !== 'pause' && state !== 'layout' && state !== 'wipe') game.faces(dt * game.slow); if (state === 'play' && game.me.u.face) { if (input.horn && !hornWas) honk(); hornWas = input.horn; }
  for (const w of game.me?.u.wheels ?? []) if (w.pop > 0) { w.pop -= dt; w.spin.rotation.x -= dt * 22 * clamp(w.pop * 4, 0, 1); }
  cam.updateMatrixWorld(); const me = game.me; fx.update(dt * game.slow, cam, state === 'play' && me && !game.result ? clamp((me.v - 48) / 60, 0, .5) + (me.nos || me.boost > 0 ? .5 : 0) : 0); sky.material.uniforms.t.value += dt; world.update(game.t, cam.position); garage.update(dt); sky.position.copy(cam.position);
  if (title.visible) { titleT += dt; const D = 15, vh = 2 * D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), vw = vh * cam.aspect, k = Math.min(vw * .44 / WIDTH, vh * .3 / 64); title.scale.setScalar(k); title.position.set(-vw / 2 + WIDTH * k * .5 + vw * .062, vh * .30, -D); title.rotation.set(.04, .30 + Math.sin(game.t * .5) * .05, 0); title.children.forEach((m, i) => { const u = clamp((titleT - .25 - i * .06) / .7, 0, 1), e = (1 - u) ** 4; m.position.set(m.userData.x + e * 900, Math.sin(game.t * 1.6 - i * .5) * 1.1, e * 200); m.rotation.y = e * 2; m.visible = u > 0 || i === 0; }); }
  if (state === 'play') { paintHud(); stepCoach(dt); stepFresh(dt); if (game.result && !ended && game.endT > 3) finish(); }
  if (state === 'play' && !game.result) { let f = null, n = 0; for (const c of game.cars) { if (c.me || c.ghost || c.out) continue; const k = 1 - Math.hypot(c.x - me.x, c.z - me.z) / 45; if (k > n) { n = k; f = c; } } audio.drive({ type: SPECS[me.id].engine, rpm: me.rpm, load: me.brake ? .1 : .15 + .85 * input.gas, level: me.drift ? me.lv || 0 : 0, jet: me.nos || me.boost > 0 || me.over > 0, slide: me.air ? 0 : me.spinT > 0 ? 1 : me.drift ? .5 + Math.abs(me.slip) : me.brake && me.v > 25 ? .3 : 0, speed: clamp(me.v / 90, 0, 1), nos: me.nos || me.boost > 0, foe: f && { type: SPECS[f.id].engine, rpm: f.rpm, near: n } }); } else audio.drive(null);
}
const pace = new Pace(); let cool = 0;
function frame(t) {
  requestAnimationFrame(frame); if (!pace.wants(t, settings.fps)) return; const ms = t - last; last = t; const dt = Math.min(ms / 1000, .05); if (dt <= 0 || document.hidden) return; tick(dt); if (!still()) renderer.render(scene, cam);
  // drop sharpness, never frame rate, if the phone gets hot. A frame limit under 60 is slow on purpose; one over 60 is a goal if the screen can show it
  if (ms < 200) slowMs += (ms - slowMs) * .04; if (++frames > 90 && !debug) { frames = 0; cool--; const c = Math.min(devicePixelRatio || 1, 2), gap = 1000 / settings.fps, slow = gap > 17 ? gap * 1.15 : gap < 16 && pace.scr < gap * 1.1 ? gap * 1.3 : 19; if (slowMs > slow && dpr > 1) { dpr = Math.max(1, dpr - .25); cool = 30; resize(); } else if (slowMs < 12 && dpr < c && cool < 0) { dpr = Math.min(c, dpr + .25); resize(); } }
}
await goMenu(); if (dbg !== null) window.hl = { game, input, settings, cam, scene, renderer, tick, render: () => renderer.render(scene, cam), setState, race, openCareer, openGarage, goMenu, save, mode, PAL, EVENTS, SPECS, useSave, perf, fx, THREE, get world() { return world; }, get state() { return state; }, finish, pace, get dpr() { return dpr; }, songAt: audio.songAt, HOURS, upd }; if (!debug) requestAnimationFrame(frame);

// ---------------------------------------------------------------- install + offline
let ask = null; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e; $('install').hidden = false; });
$('install').onclick = async () => { if (!ask) return; ask.prompt(); await ask.userChoice; ask = null; $('install').hidden = true; }; addEventListener('appinstalled', () => ($('install').hidden = true));
if (!app && 'serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js');
