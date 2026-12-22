// Left half of the screen steers, the right thumb drifts, uses items and boosts. Tilt and full pedals are options. Keys work too.
import { pad, rumble } from './pad.js';
import { mode } from './career.js';
export const input = { x: 0, brake: false, nitro: false, item: false, horn: false, gas: 1 };
const KEY = 'hyperline-settings';
export const settings = Object.assign({ tilt: false, pedals: false, padAuto: false, line: false, abs: true, help: 1, sens: 1, sound: true, music: true, buzz: true }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
export const saveSettings = () => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch {} };
export const buzz = (p) => { if (!settings.buzz) return; if (pad.on) rumble(p); else navigator.vibrate?.(p); };
const R = 62, keys = new Set(); let sid = null, ox = 0, tx = 0, tilt = 0, hasTilt = false; const held = { brake: false, nitro: false, item: false, gas: false };
export function initInput({ pad, stick, knob, brake, nitro, gas, item }) {
  const move = (e) => { let d = e.clientX - ox; if (Math.abs(d) > R) { ox = e.clientX - Math.sign(d) * R; d = Math.sign(d) * R; stick.style.left = `${ox}px`; } knob.style.transform = `translateX(${d}px)`; tx = d / R; };
  pad.addEventListener('pointerdown', (e) => { if (sid !== null) return; sid = e.pointerId; try { pad.setPointerCapture(sid); } catch {} ox = e.clientX; stick.style.left = `${ox}px`; stick.style.top = `${e.clientY}px`; stick.classList.add('on'); move(e); });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === sid) move(e); });
  const up = (e) => { if (e.pointerId !== sid) return; sid = null; tx = 0; stick.classList.remove('on'); knob.style.transform = ''; }; pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
  for (const [el, k] of [[brake, 'brake'], [nitro, 'nitro'], [gas, 'gas'], [item, 'item']]) { el.addEventListener('pointerdown', (e) => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch {} held[k] = true; el.classList.add('down'); }); const off = () => { held[k] = false; el.classList.remove('down'); }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, off); }
  addEventListener('keydown', (e) => keys.add(e.code)); addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', releaseAll); addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('deviceorientation', (e) => { if (!settings.tilt || e.beta == null) return; hasTilt = true; const a = screen.orientation?.angle ?? window.orientation ?? 90, v = a === 270 || a === -90 ? -e.beta : a === 90 ? e.beta : e.gamma; tilt = Math.max(-1, Math.min(1, v / 26)); });
}
export function releaseAll() { keys.clear(); held.brake = held.nitro = held.gas = held.item = false; tx = 0; sid = null; }
// Thumbs get automatic gas. A controller has a trigger for it, unless the player turns that off.
export const manualGas = () => mode.free ? false : pad.on && pad.id !== null ? !settings.padAuto : settings.pedals;
export function readInput() {
  const k = (...a) => a.some((c) => keys.has(c)); let x = tx + (k('ArrowRight', 'KeyD') ? 1 : 0) - (k('ArrowLeft', 'KeyA') ? 1 : 0); if (settings.tilt && hasTilt && sid === null) x += tilt; x += pad.x;
  x = Math.max(-1, Math.min(1, x * settings.sens)); input.horn = pad.horn || k('KeyH'); input.x = Math.sign(x) * Math.abs(x) ** 1.35; input.brake = held.brake || pad.brake || k('Space', 'ArrowDown', 'KeyS'); input.nitro = held.nitro || pad.nitro || k('ShiftLeft', 'ShiftRight', 'KeyN'); input.item = held.item || pad.item || k('KeyE', 'Enter'); const g = held.gas || k('ArrowUp', 'KeyW') ? 1 : pad.gas; input.gas = manualGas() ? g : 1;
}
