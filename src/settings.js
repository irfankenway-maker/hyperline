// Player settings, kept on the device.
const KEY = 'hyperline-settings';
export const settings = Object.assign({ tilt: false, pedals: false, padAuto: false, line: false, abs: true, help: 1, skill: 1, fps: 120, sens: 1, sound: true, music: true, buzz: true }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
export const saveSettings = () => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch {} };
