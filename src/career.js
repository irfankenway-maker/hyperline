// Cars, upgrades, events and saved progress.
import { SPECS, ORDER, STARTERS } from './specs.js';
import { PAL, cleanName } from './pal.js';
import { HOURS } from './sky.js';
import { LIVERY, GPN, CREW } from './liveries.js';
import { isReal, settings } from './settings.js';
export { SPECS, ORDER, STARTERS };
export const AREAS = {
  city: { name: 'Marina Bay', line: 'Skyline, wet tarmac and concrete walls', rival: { name: 'Rin Takeda', car: 'gtr', paint: 3, say: 'You drive like a tourist. Try to keep me in view.', lose: 'Fine. The bay is yours.' } },
  coast: { name: 'Coral Coast', line: 'Long bends above the sea', rival: { name: 'Luca Moretti', car: 'laferrari', paint: 1, say: 'The sea is on the right, my friend. Do not go and look at it.', lose: 'Bravo. Dinner is on me.' } },
  pass: { name: 'Falcon Pass', line: 'Tight corners, thin air, no mercy', rival: { name: 'Elsa Brandt', car: 'gt3rs', paint: 0, say: 'I grew up on this road. You are just visiting.', lose: 'You found the line. Nobody finds the line.' } },
  tokyo: { name: 'Tokyo', japan: true, line: 'Shibuya streets, the expressway and a bridge over the bay', rival: { name: 'Kaito Mori', car: 'r34', paint: 0, say: 'The loop belongs to the night crew. One lap and you will know why.', lose: 'You read the traffic of the city. Come back any night.' } },
  fuji: { name: 'Mount Fuji', japan: true, line: 'Blossom, tea fields and a lake below the mountain', rival: { name: 'Hana Sato', car: 'nsx', paint: 1, say: 'Look at the mountain now. In a minute you will only see my tail.', lose: 'That was beautiful. Again tomorrow?' } },
  haruna: { name: 'Mount Haruna', japan: true, line: 'Hairpins, red maples and shrine gates', rival: { name: 'Ren Ishikawa', car: 'ae86', paint: 0, say: 'I deliver tofu on this road every morning. I have never spilled any.', lose: 'You drift like you were born up here.' } },
  dino: { name: 'Lost Valley', wild: true, line: 'Dinosaurs, jungle and a volcano that never sleeps', rival: { name: 'Tara Okoye', car: 'fordgt', paint: 0, say: 'Rule one of the valley: do not be the slowest thing in it.', lose: 'Even the big one stopped to watch that.' } },
  canyon: { name: 'Red Mesa', wild: true, line: 'A canyon with a road on every level', rival: { name: 'Cole Barrett', car: 'aventador', paint: 2, say: 'Long way down on the left. Longer on the right.', lose: 'I will be eating your dust for a week.' } },
  aurora: { name: 'Aurora Bay', wild: true, line: 'Ice, whales and northern lights', rival: { name: 'Freya Solberg', car: 'p918', paint: 0, say: 'The ice is not slippery. You are just not from here.', lose: 'The whole village is out waving at you. Go on, wave back.' } },
  moon: { name: 'Moon Base', wild: true, line: 'Low gravity, giant jumps and the Earth overhead', rival: { name: 'Commander Ode', car: 'jesko', paint: 0, say: 'Mind your head on the way up. It takes a while to come down.', lose: 'One small lap for you, one giant headache for me.' } },
};
// pace: how quick the others are, 0 a stock Supra, 1 beyond a stock LaFerrari
export const EVENTS = [
  { id: 'c1', area: 'city', title: 'First Night Out', kind: 'race', laps: 2, sky: 2, pace: .0, pay: 6000 },
  { id: 'c2', area: 'city', title: 'Last Light Sprint', kind: 'race', laps: 2, sky: 5, pace: .02, pay: 7000, rev: true },
  { id: 'c3', area: 'city', title: 'Last Car Out', kind: 'knock', laps: 9, sky: 13, pace: .08, pay: 8000 },
  { id: 'c4', area: 'city', title: 'Rin Takeda', kind: 'duel', laps: 2, sky: 12, pace: .16, pay: 14000 },
  { id: 's1', area: 'coast', title: 'Golden Hour', kind: 'race', laps: 2, sky: 0, pace: .28, pay: 12000 },
  { id: 's2', area: 'coast', title: 'Slide by the Sea', kind: 'drift', laps: 1, sky: 1, pace: .3, pay: 13000, goals: [2500, 7000, 14000] },
  { id: 's3', area: 'coast', title: 'Riviera Run', kind: 'race', laps: 2, sky: 14, pace: .42, pay: 16000, rev: true },
  { id: 's4', area: 'coast', title: 'Luca Moretti', kind: 'duel', laps: 2, sky: 15, pace: .5, pay: 26000 },
  { id: 'p1', area: 'pass', title: 'Against the Clock', kind: 'time', laps: 1, sky: 3, pace: .56, pay: 20000 },
  { id: 'p2', area: 'pass', title: 'Thin Air', kind: 'race', laps: 2, sky: 16, pace: .66, pay: 24000 },
  { id: 'p3', area: 'pass', title: 'Violet Hour', kind: 'knock', laps: 9, sky: 4, pace: .74, pay: 28000, rev: true },
  { id: 'p4', area: 'pass', title: 'Elsa Brandt', kind: 'duel', laps: 2, sky: 17, pace: .84, pay: 50000 },
  { id: 't1', area: 'tokyo', title: 'Shibuya Rush', kind: 'race', laps: 2, sky: 19, pace: .04, pay: 7000 },
  { id: 't2', area: 'tokyo', title: 'Bridge at Dusk', kind: 'race', laps: 2, sky: 7, pace: .12, pay: 9000, rev: true },
  { id: 't3', area: 'tokyo', title: 'Neon Slide', kind: 'drift', laps: 1, sky: 6, pace: .2, pay: 11000, goals: [2500, 6000, 12000] },
  { id: 't4', area: 'tokyo', title: 'Kaito Mori', kind: 'duel', laps: 2, sky: 18, pace: .28, pay: 18000 },
  { id: 'f1', area: 'fuji', title: 'Blossom Road', kind: 'race', laps: 2, sky: 8, pace: .24, pay: 11000 },
  { id: 'f2', area: 'fuji', title: 'Chase the Bullet Train', kind: 'time', laps: 1, sky: 20, pace: .34, pay: 13000 },
  { id: 'f3', area: 'fuji', title: 'Red Fuji', kind: 'knock', laps: 9, sky: 9, pace: .44, pay: 17000, rev: true },
  { id: 'f4', area: 'fuji', title: 'Hana Sato', kind: 'duel', laps: 2, sky: 21, pace: .52, pay: 28000 },
  { id: 'h1', area: 'haruna', title: 'Red Leaves', kind: 'race', laps: 2, sky: 10, pace: .5, pay: 18000 },
  { id: 'h2', area: 'haruna', title: 'Drift King', kind: 'drift', laps: 1, sky: 23, pace: .6, pay: 22000, goals: [1800, 4500, 9000] },
  { id: 'h3', area: 'haruna', title: 'Moonlight Run', kind: 'race', laps: 2, sky: 11, pace: .72, pay: 28000, rev: true },
  { id: 'h4', area: 'haruna', title: 'Ren Ishikawa', kind: 'duel', laps: 2, sky: 22, pace: .84, pay: 50000 },
  { id: 'd1', area: 'dino', title: 'Something in the Ferns', kind: 'race', laps: 2, sky: 25, pace: .06, pay: 9000 },
  { id: 'd2', area: 'dino', title: 'Tooth and Claw', kind: 'race', laps: 2, sky: 26, pace: .2, pay: 13000, rev: true },
  { id: 'd3', area: 'dino', title: 'Extinction Event', kind: 'knock', laps: 9, sky: 27, pace: .38, pay: 18000 },
  { id: 'd4', area: 'dino', title: 'Tara Okoye', kind: 'duel', laps: 2, sky: 24, pace: .5, pay: 30000 },
  { id: 'm1', area: 'canyon', title: 'Over the Edge', kind: 'race', laps: 2, sky: 16, pace: .1, pay: 10000 },
  { id: 'm2', area: 'canyon', title: 'Dust Devil', kind: 'drift', laps: 1, sky: 28, pace: .3, pay: 15000, goals: [2500, 7000, 14000] },
  { id: 'm3', area: 'canyon', title: 'Burning Sky', kind: 'race', laps: 2, sky: 29, pace: .52, pay: 22000, rev: true },
  { id: 'm4', area: 'canyon', title: 'Cole Barrett', kind: 'duel', laps: 2, sky: 30, pace: .66, pay: 38000 },
  { id: 'a1', area: 'aurora', title: 'Thin Ice', kind: 'race', laps: 2, sky: 32, pace: .08, pay: 9000 },
  { id: 'a2', area: 'aurora', title: 'Whale Watching', kind: 'time', laps: 1, sky: 31, pace: .26, pay: 14000 },
  { id: 'a3', area: 'aurora', title: 'Midnight Sun', kind: 'knock', laps: 9, sky: 33, pace: .44, pay: 20000, rev: true },
  { id: 'a4', area: 'aurora', title: 'Freya Solberg', kind: 'duel', laps: 2, sky: 34, pace: .58, pay: 34000 },
  { id: 'l1', area: 'moon', title: 'Lift-off', kind: 'race', laps: 2, sky: 36, pace: .14, pay: 11000 },
  { id: 'l2', area: 'moon', title: 'Sideways in Space', kind: 'drift', laps: 1, sky: 37, pace: .34, pay: 16000, goals: [2500, 7000, 14000] },
  { id: 'l3', area: 'moon', title: 'Dark Side', kind: 'race', laps: 2, sky: 38, pace: .6, pay: 26000, rev: true },
  { id: 'l4', area: 'moon', title: 'Commander Ode', kind: 'duel', laps: 2, sky: 35, pace: .76, pay: 45000 },
];
// The Grand Prix season: one round in every place, everybody in the same kind of car. It has its own page, and the car comes with it.
export const GP = [['city', 'Marina Bay', 13], ['coast', 'Coral Coast', 1], ['tokyo', 'Tokyo', 19], ['canyon', 'Red Mesa', 16], ['fuji', 'Mount Fuji', 8], ['pass', 'Falcon Pass', 17], ['haruna', 'Mount Haruna', 10], ['aurora', 'Aurora Bay', 32], ['dino', 'Lost Valley', 26], ['moon', 'Moon Base', 36]].map(([area, name, sky], i) => ({ id: `g${i + 1}`, gp: i + 1, area, title: `${name} Grand Prix`, short: name, kind: 'race', laps: 3, sky, pace: i / 9, pay: 10000 + i * 1500 }));
EVENTS.push(...GP);
export const tabOf = (e) => (e.gp ? 'gp' : e.area), carOf = (e) => (e?.gp ? 'gp' : save.car);
export const POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
// the nine others: a season keeps its field, Free Play and split screen draw a new one every race
export function gridOf(mine, shuffle, n = 9) { const L = LIVERY.all.map((l) => l.id).filter((id) => !mine.includes(id)), k = shuffle ? 0 : ((save.gp?.s ?? 1) - 1) * n; if (shuffle) L.sort(() => Math.random() - .5); return Array.from({ length: n }, (_, i) => { const id = L[(k + i) % L.length], l = LIVERY.get(id); return { id, name: CREW[id][0], paint: [...l.c, id, CREW[id][1]] }; }); }
// a round's points, and the table so far. A round driven again counts only if it went better
export function scoreRound(e, order) { const S = (save.gp ??= { s: 1, r: {}, won: 0 }), pts = Object.fromEntries(order.map((id, i) => [id, POINTS[i] ?? 0])), old = S.r[e.id]; if (!old || pts.me > old.me) S.r[e.id] = pts; const t = table(), done = GP.every((g) => S.r[g.id]); return { pts: pts.me, t, done, place: t.findIndex((r) => r.id === 'me') + 1 }; }
export function table() { const sum = {}; for (const r of Object.values(save.gp?.r ?? {})) for (const k in r) sum[k] = (sum[k] ?? 0) + r[k]; return Object.entries(sum).map(([id, p]) => ({ id, p, name: id === 'me' ? 'You' : CREW[id]?.[0] ?? id })).sort((a, b) => b.p - a.p); }
export const nextSeason = () => { const S = save.gp; if (S && GP.every((g) => S.r[g.id])) { if (table()[0]?.id === 'me') S.won++; S.s++; S.r = {}; } };
// The first event of the first place and of every place in Japan is open from the start; each win opens the next.
// A Grand Prix round opens once you have driven the one before it, wherever you finished.
export const open = (i) => mode.free || (EVENTS[i].gp ? EVENTS[i].gp <= (save.gpMax ?? 1) : i === 0 || (i % 4 === 0 && !!(AREAS[EVENTS[i].area].japan || AREAS[EVENTS[i].area].wild)) || i <= Math.min(save.stage, 12) && i < 12 || save.stars[EVENTS[i - 1].id] > 0);
export const KINDS = { race: 'Race', knock: 'Knockout', duel: 'Rival race', time: 'Time trial', drift: 'Drift trial' };
export const howTo = (e) => ({ race: e.gp ? `Round ${e.gp} of ${GP.length}. ${e.laps} laps, ten cars, the same machine for everyone.` : `${e.laps} laps against nine others. Finish in the top three to move on.`, knock: 'Ten cars. Whoever is last when the clock runs out is gone. Be the one who is left.', duel: `${e.laps} laps, ten cars. Beat ${AREAS[e.area].rival.name}.`, time: 'One lap with nine cars on your tail. Chase the ghost, it runs the gold time.', drift: 'One lap, ten cars, and only style counts. Hold long slides and link them together for a bigger multiplier.' })[e.kind];
// The realistic style marks bends instead of slides, so those five events have other names and other goals there.
const CLEAN = { s2: 'By the Numbers', t3: 'Neon Lines', h2: 'Mountain Master', m2: 'Dust and Discipline', l2: 'Zero Error' };
export const titleOf = (e, real = isReal()) => (real && CLEAN[e.id]) || e.title, kindOf = (e, real = isReal()) => (real && e.kind === 'drift' ? 'Precision trial' : KINDS[e.kind]), lineOf = (id) => (isReal() && id === 'moon' ? 'Grey dust, long shadows and the Earth overhead' : AREAS[id].line);
export const tellOf = (e) => (isReal() ? { knock: 'Ten cars. Whoever is last when the clock runs out is gone. Hold your place and pass cleanly.', drift: 'One lap, ten cars. Every bend is marked for line and speed, and a wall costs you the whole bend.' }[e.kind] : 0) || howTo(e);
export const bestKey = (e, real = isReal()) => (real ? `${e.id}:r` : e.id);
export const DRIVERS = ['Mika', 'Jonas', 'Aisha', 'Dario', 'Priya', 'Tomas', 'Yuki', 'Nadia', 'Marcus', 'Wei'];

// Biscuit lives in Free Play only; the career garage has the real cars.
export const garageCars = () => (mode.free ? ORDER : ORDER.filter((c) => c !== 'pal' && c !== 'gp'));
// Free Play has its own save, so switching to it and back leaves the career exactly as it was.
const FLAG = 'hyperline-free', KEYS = ['hyperline-save-1', 'hyperline-free-1'], fresh = { money: 0, stage: 0, at: 0, stars: {}, best: {}, cars: ['supra'], car: 'supra', paint: {}, up: {}, raced: 0, day: '', streak: 0, coached: false, coach2: false, starter: '', pal: { name: 'BISCUIT', n: 12 } };
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
export const mode = { free: false }, save = {};
export const persist = () => { try { localStorage.setItem(KEYS[+mode.free], JSON.stringify(save)); } catch {} };
export function useSave(free) {
  mode.free = free; for (const k in save) delete save[k]; Object.assign(save, structuredClone(fresh), { roads: 2 }, read(KEYS[+free]) ?? { roads: 2 }); if (Object.keys(save.best).length && !(read(KEYS[+free])?.roads >= 2)) save.best = {}; save.roads = 2; /* the roads changed in 2.4, so old lap times no longer compare */ save.cars = save.cars.filter((c) => c !== 'pal' && c !== 'gp'); if (!save.cars.length) save.cars.push('supra'); if (!free && (save.car === 'pal' || save.car === 'gp')) save.car = save.cars.at(-1); if (free) { if (!read(KEYS[1])) save.car = 'pal'; save.cars = [...ORDER]; save.starter = 'all'; }
  GPN.n = Math.min(99, Math.max(0, save.gpn ?? 7)); GPN.id = LIVERY.get(save.paint.gp?.[3]).id;
  PAL.name = cleanName(save.pal.name).trim() || 'BISCUIT'; PAL.n = Math.min(99, Math.max(0, save.pal.n | 0)); try { free ? localStorage.setItem(FLAG, '1') : localStorage.removeItem(FLAG); } catch {}
}
// start over: only the save being played, never the other one
export const wipeSave = () => { try { localStorage.removeItem(KEYS[+mode.free]); } catch {} useSave(mode.free); persist(); };
useSave(new URLSearchParams(location.search).get('free') === '1' || read(FLAG) === 1);
export const UP = { engine: { name: 'Engine', does: 'More speed and pull' }, tyres: { name: 'Tyres', does: 'More grip in corners' }, nitro: { get name() { return isReal() ? 'Brakes' : 'Nitro'; }, get does() { return isReal() ? 'Shorter stops' : 'Longer, stronger boost'; } } }, MAXUP = 4;
export const ups = (id) => Object.assign(id === 'gp' ? { engine: 2, tyres: 2, nitro: 2 } : mode.free ? { engine: MAXUP, tyres: MAXUP, nitro: MAXUP } : { engine: 0, tyres: 0, nitro: 0 }, save.up[id]);
export const upCost = (id, k) => Math.round((1500 + SPECS[id].price * .045) * [1, 1.8, 3, 5][ups(id)[k]] / 100) * 100;
// a paint is one of the maker's six, or your own [body, details, wheels]
export const paintOf = (id) => { const v = save.paint[id]; return Array.isArray(v) ? v : SPECS[id].paints[v ?? 0]; };
export function perf(id, u = ups(id)) { const s = SPECS[id].stats; return { top: s.speed / 3.6 * (1 + .022 * u.engine), acc: (6 + s.accel * 1.15) * (1 + .05 * u.engine), lat: 26 * s.grip * (1 + .035 * u.tyres), hand: s.handling, nitro: s.nitro * (1 + .13 * u.nitro), brake: 26 * (.9 + .1 * s.grip) }; }
export const pacePerf = (p) => ({ top: 76 + 22 * p, acc: 11.3 + 5 * p, lat: 26 + 9 * p, hand: 1, nitro: 1, brake: 24 });
// How fast the others are on each difficulty. lo: how much a leading rival eases off for you, hi: how hard a trailing one chases, wait: how long they sit on items.
export const SKILL = [
  { name: 'Easy', line: 'Relaxed rivals who rarely attack', lat: .86, top: .95, acc: .9, lo: 1.6, hi: .1, goals: .6, wait: 1.6, pay: 1, calm: .6 },
  { name: 'Normal', line: 'A fair fight', lat: 1, top: 1, acc: 1, lo: 1, hi: .3, goals: 1, wait: 1, pay: 1 },
  { name: 'Hard', line: 'Faster rivals, prizes up by a quarter', lat: 1.18, top: 1.05, acc: 1.15, lo: .6, hi: .32, goals: 1.3, wait: .6, pay: 1.25 },
  { name: 'Expert', line: 'No mercy, prizes up by half', lat: 1.42, top: 1.12, acc: 1.35, lo: .25, hi: .34, goals: 1.6, wait: .35, pay: 1.5 },
];
// in a Grand Prix everybody has the same car, and later rounds have sharper drivers
export const gpPace = (pace) => { const p = perf('gp', { engine: 2, tyres: 2, nitro: 2 }), k = .9 + .08 * pace; return { ...p, top: p.top * (.96 + .03 * pace), acc: p.acc * k, lat: p.lat * k }; };
export const foePerf = (pace, k, gp) => { const p = gp ? gpPace(pace) : pacePerf(pace); p.lat *= k.lat; p.top *= k.top; p.acc *= k.acc; return p; }, goalsOf = (ev, k, real = isReal()) => real ? ev.goals && [62, 76, 88].map((g) => Math.round(g + (k.goals - 1) * 12)) : ev.goals?.map((g) => Math.round(g * k.goals / 100) * 100);
export const rating = (p) => Math.round(400 + (p.top - 79) * 9 + (p.acc - 11.9) * 42 + (p.lat - 26) * 30);
export const today = () => new Date().toLocaleDateString('en-CA');
export function daily() { const d = today(); let h = 7; for (const c of d) h = (h * 31 + c.charCodeAt(0)) >>> 0; const area = Object.keys(AREAS)[h % Object.keys(AREAS).length], pr = rating(perf(save.car)), pace = Math.max(0, Math.min(1, (pr - 380) / 640)); return { id: 'daily', area, title: 'Daily race', kind: 'race', laps: 2, sky: HOURS[area][(h >> 4) % 4], pace, pay: 8000 + 2000 * Math.min(5, save.streak), rev: (h >> 6) % 2 === 1, daily: true }; }
