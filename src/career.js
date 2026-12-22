// Cars, upgrades, events and saved progress.
import { SPECS, ORDER } from './specs.js';
export { SPECS, ORDER };
export const AREAS = {
  city: { name: 'Marina Bay', line: 'Neon, wet tarmac and concrete walls', rival: { name: 'Rin Takeda', car: 'gtr', paint: 3, say: 'You drive like a tourist. Try to keep my lights in view.', lose: 'Fine. The bay is yours tonight.' } },
  coast: { name: 'Coral Coast', line: 'Long bends above the sea', rival: { name: 'Luca Moretti', car: 'laferrari', paint: 1, say: 'The sea is on the right, my friend. Do not go and look at it.', lose: 'Bravo. Dinner is on me.' } },
  pass: { name: 'Falcon Pass', line: 'Tight corners, thin air, no mercy', rival: { name: 'Elsa Brandt', car: 'gt3rs', paint: 0, say: 'I grew up on this road. You are just visiting.', lose: 'You found the line. Nobody finds the line.' } },
  tokyo: { name: 'Tokyo', japan: true, line: 'Shibuya neon, the expressway and a bridge over the bay', rival: { name: 'Kaito Mori', car: 'gtr', paint: 0, say: 'The loop belongs to the night crew. One lap and you will know why.', lose: 'You read the traffic of the city. Come back any night.' } },
  fuji: { name: 'Mount Fuji', japan: true, line: 'Blossom, tea fields and a lake below the mountain', rival: { name: 'Hana Sato', car: 'gt3rs', paint: 0, say: 'Look at the mountain now. In a minute you will only see my lights.', lose: 'That was beautiful. Again tomorrow?' } },
  haruna: { name: 'Mount Haruna', japan: true, line: 'Hairpins, red maples and shrine gates', rival: { name: 'Ren Ishikawa', car: 'supra', paint: 0, say: 'I deliver tofu on this road every morning. I have never spilled any.', lose: 'You drift like you were born up here.' } },
};
// pace: how quick the others are, 0 a stock Supra, 1 beyond a stock LaFerrari
export const EVENTS = [
  { id: 'c1', area: 'city', title: 'First Night Out', kind: 'race', laps: 2, sky: 2, pace: .0, pay: 6000 },
  { id: 'c2', area: 'city', title: 'Last Light Sprint', kind: 'race', laps: 2, sky: 5, pace: .02, pay: 7000, rev: true },
  { id: 'c3', area: 'city', title: 'Last Car Out', kind: 'knock', laps: 9, sky: 2, pace: .08, pay: 8000 },
  { id: 'c4', area: 'city', title: 'Rin Takeda', kind: 'duel', laps: 2, sky: 2, pace: .16, pay: 14000 },
  { id: 's1', area: 'coast', title: 'Golden Hour', kind: 'race', laps: 2, sky: 0, pace: .28, pay: 12000 },
  { id: 's2', area: 'coast', title: 'Slide by the Sea', kind: 'drift', laps: 1, sky: 1, pace: .3, pay: 13000, goals: [5000, 9000, 14000] },
  { id: 's3', area: 'coast', title: 'Riviera Run', kind: 'race', laps: 2, sky: 1, pace: .42, pay: 16000, rev: true },
  { id: 's4', area: 'coast', title: 'Luca Moretti', kind: 'duel', laps: 2, sky: 0, pace: .5, pay: 26000 },
  { id: 'p1', area: 'pass', title: 'Against the Clock', kind: 'time', laps: 1, sky: 3, pace: .56, pay: 20000 },
  { id: 'p2', area: 'pass', title: 'Thin Air', kind: 'race', laps: 2, sky: 3, pace: .66, pay: 24000 },
  { id: 'p3', area: 'pass', title: 'Violet Hour', kind: 'knock', laps: 9, sky: 4, pace: .74, pay: 28000, rev: true },
  { id: 'p4', area: 'pass', title: 'Elsa Brandt', kind: 'duel', laps: 2, sky: 4, pace: .84, pay: 50000 },
  { id: 't1', area: 'tokyo', title: 'Shibuya Rush', kind: 'race', laps: 2, sky: 6, pace: .04, pay: 7000 },
  { id: 't2', area: 'tokyo', title: 'Bridge at Dusk', kind: 'race', laps: 2, sky: 7, pace: .12, pay: 9000, rev: true },
  { id: 't3', area: 'tokyo', title: 'Neon Slide', kind: 'drift', laps: 1, sky: 6, pace: .2, pay: 11000, goals: [5000, 9000, 14000] },
  { id: 't4', area: 'tokyo', title: 'Kaito Mori', kind: 'duel', laps: 2, sky: 6, pace: .28, pay: 18000 },
  { id: 'f1', area: 'fuji', title: 'Blossom Road', kind: 'race', laps: 2, sky: 8, pace: .24, pay: 11000 },
  { id: 'f2', area: 'fuji', title: 'Chase the Bullet Train', kind: 'time', laps: 1, sky: 8, pace: .34, pay: 13000 },
  { id: 'f3', area: 'fuji', title: 'Red Fuji', kind: 'knock', laps: 9, sky: 9, pace: .44, pay: 17000, rev: true },
  { id: 'f4', area: 'fuji', title: 'Hana Sato', kind: 'duel', laps: 2, sky: 9, pace: .52, pay: 28000 },
  { id: 'h1', area: 'haruna', title: 'Red Leaves', kind: 'race', laps: 2, sky: 10, pace: .5, pay: 18000 },
  { id: 'h2', area: 'haruna', title: 'Drift King', kind: 'drift', laps: 1, sky: 10, pace: .6, pay: 22000, goals: [6000, 11000, 17000] },
  { id: 'h3', area: 'haruna', title: 'Moonlight Run', kind: 'race', laps: 2, sky: 11, pace: .72, pay: 28000, rev: true },
  { id: 'h4', area: 'haruna', title: 'Ren Ishikawa', kind: 'duel', laps: 2, sky: 11, pace: .84, pay: 50000 },
];
// The first event of the first place and of every place in Japan is open from the start; each win opens the next.
export const open = (i) => i === 0 || (i % 4 === 0 && !!AREAS[EVENTS[i].area].japan) || i <= Math.min(save.stage, 12) && i < 12 || save.stars[EVENTS[i - 1].id] > 0;
export const KINDS = { race: 'Race', knock: 'Knockout', duel: 'Duel', time: 'Time trial', drift: 'Drift trial' };
export const howTo = (e) => ({ race: `${e.laps} laps against five others. Finish in the top three to move on.`, knock: 'Whoever is last when the clock runs out is gone. Be the one who is left.', duel: `${e.laps} laps, one rival. Cross the line first.`, time: 'One lap alone. Chase the ghost, it runs the gold time.', drift: 'One lap. Hold long slides and link them together for a bigger multiplier.' })[e.kind];
export const DRIVERS = ['Mika', 'Jonas', 'Aisha', 'Dario', 'Priya', 'Tomas', 'Yuki', 'Nadia', 'Marcus', 'Wei'];

const KEY = 'hyperline-save-1', fresh = { money: 0, stage: 0, at: 0, stars: {}, best: {}, cars: ['supra'], car: 'supra', paint: {}, up: {}, raced: 0, day: '', streak: 0, coached: false, coach2: false };
export const save = Object.assign({}, fresh, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
export const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
export const UP = { engine: { name: 'Engine', does: 'More speed and pull' }, tyres: { name: 'Tyres', does: 'More grip in corners' }, nitro: { name: 'Nitro', does: 'Longer, stronger boost' } }, MAXUP = 4;
export const ups = (id) => Object.assign({ engine: 0, tyres: 0, nitro: 0 }, save.up[id]);
export const upCost = (id, k) => Math.round((1500 + SPECS[id].price * .045) * [1, 1.8, 3, 5][ups(id)[k]] / 100) * 100;
export const paintOf = (id) => SPECS[id].paints[save.paint[id] ?? 0];
export function perf(id, u = ups(id)) { const s = SPECS[id].stats; return { top: s.speed / 3.6 * (1 + .022 * u.engine), acc: (6 + s.accel * 1.15) * (1 + .05 * u.engine), lat: 26 * s.grip * (1 + .035 * u.tyres), hand: s.handling, nitro: s.nitro * (1 + .13 * u.nitro), brake: 26 * (.9 + .1 * s.grip) }; }
export const pacePerf = (p) => ({ top: 76 + 22 * p, acc: 11.3 + 5 * p, lat: 26 + 9 * p, hand: 1, nitro: 1, brake: 24 });
export const rating = (p) => Math.round(400 + (p.top - 79) * 9 + (p.acc - 11.9) * 42 + (p.lat - 26) * 30);
export const today = () => new Date().toLocaleDateString('en-CA');
export function daily() { const d = today(); let h = 7; for (const c of d) h = (h * 31 + c.charCodeAt(0)) >>> 0; const area = Object.keys(AREAS)[h % 6], pr = rating(perf(save.car)), pace = Math.max(0, Math.min(1, (pr - 380) / 640)); return { id: 'daily', area, title: 'Daily race', kind: 'race', laps: 2, sky: { city: [2, 5], coast: [0, 1], pass: [3, 4], tokyo: [6, 7], fuji: [8, 9], haruna: [10, 11] }[area][(h >> 4) % 2], pace, pay: 8000 + 2000 * Math.min(5, save.streak), rev: (h >> 6) % 2 === 1, daily: true }; }
