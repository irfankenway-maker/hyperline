// Player settings, kept on the device.
const KEY = 'hyperline-settings';
// Nothing kept here from an earlier visit: somebody who has just started. A reset or a game played only in Free Play is not that.
export const firstTime = (() => { try { return ![KEY, 'hyperline-save-1', 'hyperline-free-1'].some((k) => localStorage.getItem(k)); } catch { return true; } })();
export const settings = Object.assign({ tilt: false, pedals: false, padAuto: false, line: false, abs: true, help: 1, skill: 1, fps: 120, sens: 1, style: 'real', stable: true, brakes: false, full: false, lineR: true, song: 'mix', sound: true, music: true, buzz: true }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
// Realistic is the way the game drives from 3.0 on; Arcade is the game as it was before that, kept whole.
export const isReal = () => settings.style !== 'arcade';
export const saveSettings = () => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch {} };
