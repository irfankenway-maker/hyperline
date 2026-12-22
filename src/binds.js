// Which controller button does what in a race. Every action takes up to two inputs: buttons are b0 to b16, half a stick axis is a0- or a0+.
import { settings, saveSettings } from './settings.js';
export const ACTS = [['left', 'Steer left'], ['right', 'Steer right'], ['gas', 'Gas'], ['drift', 'Drift, brake, stunts'], ['nitro', 'Nitro'], ['item', 'Use item'], ['horn', 'Horn'], ['pause', 'Pause']];
const DEFAULT = { left: ['a0-', 'b14'], right: ['a0+', 'b15'], gas: ['b7'], drift: ['b6', 'b1'], nitro: ['b0', 'b5'], item: ['b4', 'b2'], horn: ['b3'], pause: ['b9'] };
const SHORT = ['A', 'B', 'X', 'Y', 'L1', 'R1', 'L2', 'R2', 'View', 'Menu', 'L3', 'R3', 'D ▲', 'D ▼', 'D ◀', 'D ▶', 'Guide'], LONG = { 10: 'Left stick press', 11: 'Right stick press', 12: 'D-pad up', 13: 'D-pad down', 14: 'D-pad left', 15: 'D-pad right' };
const AX = { 'a0-': ['L ◀', 'Left stick left'], 'a0+': ['L ▶', 'Left stick right'], 'a1-': ['L ▲', 'Left stick up'], 'a1+': ['L ▼', 'Left stick down'], 'a2-': ['R ◀', 'Right stick left'], 'a2+': ['R ▶', 'Right stick right'], 'a3-': ['R ▲', 'Right stick up'], 'a3+': ['R ▼', 'Right stick down'] };
export const short = (id) => AX[id]?.[0] ?? SHORT[+id.slice(1)] ?? `Button ${+id.slice(1) + 1}`;
export const long = (id) => AX[id]?.[1] ?? LONG[+id.slice(1)] ?? short(id);
const fresh = () => structuredClone(DEFAULT), valid = (m) => { if (!m) return false; const all = ACTS.flatMap(([a]) => (Array.isArray(m[a]) && m[a].length ? m[a] : [null])); return all.every((q) => /^(b\d+|a[0-3][+-])$/.test(q)) && new Set(all).size === all.length; };
export let binds = valid(settings.binds) ? settings.binds : fresh();
const keep = () => { settings.binds = binds; saveSettings(); };
export const resetBinds = () => { binds = fresh(); keep(); };
const name = (a) => ACTS.find((q) => q[0] === a)[1];
// Gives an input to an action. If another action already has it the two trade, so nothing is ever left without a button.
export function assign(act, slot, id) {
  const mine = binds[act], old = mine[slot], other = ACTS.map((q) => q[0]).find((a) => binds[a].includes(id));
  if (other === act) { if (old && old !== id) mine.reverse(); keep(); return { ok: true, text: `${name(act)} is on ${long(id)}` }; }
  if (other) { const L = binds[other], i = L.indexOf(id); if (old) L[i] = old; else if (L.length > 1) L.splice(i, 1); else return { ok: false, text: `${long(id)} is the only button for ${name(other)}. Move that one first` }; }
  mine[Math.min(slot, mine.length)] = id; keep(); return { ok: true, text: other && old ? `Swapped. ${name(other)} is now on ${long(old)}` : `${name(act)} is on ${long(id)}` };
}
export function unbind(act, slot) { if (binds[act].length < 2 || !binds[act][slot]) return false; binds[act].splice(slot, 1); keep(); return true; }
