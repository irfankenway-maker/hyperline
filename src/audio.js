// Engines and effects are synthesised as you drive. The music is short Opus loops made by tools/music.py.
let ac, master, sfx, mus, noise, eng = null, foeE = null, sk = null, wind = null, track = null, want = null; const bufs = new Map();
export const prefs = { sound: true, music: true }; const now = () => ac.currentTime;
// how each engine sings: [note at idle, note at the red line, rasp, high whine]
const VOICE = { i6: [46, 205, .5, .10], v6: [44, 215, .62, .09], f6: [52, 265, .55, .05], v8: [42, 235, .8, .12], v12: [58, 330, .42, .03] };
const loopNoise = (type, f, q) => { const n = ac.createBufferSource(); n.buffer = noise; n.loop = true; const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = ac.createGain(); g.gain.value = 0; n.connect(b).connect(g).connect(sfx); n.start(0, Math.random()); return { g, b }; };
function motor() { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 2.2; const ws = ac.createWaveShaper(), c = new Float32Array(257); for (let i = 0; i < 257; i++) c[i] = Math.tanh((i / 128 - 1) * 2.6); ws.curve = c; const g = ac.createGain(); g.gain.value = 0; const o = [['sawtooth', 1, .34], ['sawtooth', .5, .30], ['square', 1.503, .13], ['triangle', 2.01, .16]].map(([t, m, v]) => { const x = ac.createOscillator(); x.type = t; const k = ac.createGain(); k.gain.value = v; x.connect(k).connect(ws); x.start(); return [x, m, k]; }); const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 23; lg.gain.value = .12; const trem = ac.createGain(); lfo.connect(lg).connect(trem.gain); lfo.start(); ws.connect(f).connect(trem).connect(g).connect(sfx); const w = ac.createOscillator(), wg = ac.createGain(); w.type = 'sine'; wg.gain.value = 0; w.connect(wg).connect(g); w.start(); return { f, g, o, lfo, w, wg }; }
export function startAudio() {
  if (ac) { ac.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC();
  master = ac.createDynamicsCompressor(); master.threshold.value = -14; master.ratio.value = 5; master.connect(ac.destination); sfx = ac.createGain(); mus = ac.createGain(); sfx.connect(master); mus.connect(master); applyPrefs();
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  eng = motor(); foeE = motor(); sk = loopNoise('bandpass', 950, 5); wind = loopNoise('lowpass', 500, .6); if (want) music(want);
}
const MUS = .5;
export function applyPrefs() { if (ac) { sfx.gain.value = prefs.sound ? .8 : 0; mus.gain.value = prefs.music ? MUS : 0; } }
export const suspend = () => { song?.el.pause(); ac?.suspend(); }, resume = () => { ac?.resume(); if (track?.name === 'race') song?.el.play().catch(() => {}); };
function sing(m, type, rpm, load, vol) { const t = now(), v = VOICE[type] ?? VOICE.i6, f = v[0] + (v[1] - v[0]) * rpm; m.g.gain.setTargetAtTime(vol, t, .06); for (const [o, k] of m.o) o.frequency.setTargetAtTime(f * k, t, .03); m.f.frequency.setTargetAtTime(260 + rpm * 1500 + load * 1700 * v[2], t, .06); m.lfo.frequency.setTargetAtTime(f / 6, t, .05); m.w.frequency.setTargetAtTime(700 + rpm * 2600, t, .08); m.wg.gain.setTargetAtTime(v[3] * load * rpm * .5, t, .1); }
// one call per frame with everything the ear needs
export function drive(o) {
  if (!eng) return; const t = now(); if (!o) { for (const m of [eng, foeE]) m.g.gain.setTargetAtTime(0, t, .08); sk.g.gain.setTargetAtTime(0, t, .05); wind.g.gain.setTargetAtTime(0, t, .1); return; }
  sing(eng, o.type, o.rpm, o.load, .15 + o.load * .10); sk.g.gain.setTargetAtTime(o.slide * .20, t, .05); sk.b.frequency.setTargetAtTime(760 + o.slide * 420, t, .08); wind.g.gain.setTargetAtTime(o.speed ** 2 * .28 + (o.nos ? .22 : 0), t, .1); wind.b.frequency.setTargetAtTime(300 + o.speed * 900 + (o.nos ? 1500 : 0), t, .1);
  if (o.foe) sing(foeE, o.foe.type, o.foe.rpm, .7, .13 * o.foe.near ** 2); else foeE.g.gain.setTargetAtTime(0, t, .1);
}
const load = (url) => { if (!bufs.has(url)) bufs.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.arrayBuffer(); }).then((b) => ac.decodeAudioData(b)).catch(() => { bufs.delete(url); return null; })); return bufs.get(url); };
// The five minute race song is streamed, because unpacked it would take over 100 MB of memory.
// It carries on from where it stopped, so the whole song is heard over a few races.
let song = null;
async function raceSong(me) {
  if (!song) { const r = await fetch('/audio/race.ogg').catch(() => null); if (!r?.ok) return; const el = new Audio(URL.createObjectURL(await r.blob())); if (!song) { const g = ac.createGain(); g.gain.value = 0; ac.createMediaElementSource(el).connect(g).connect(mus); el.loop = true; song = { el, g }; } }
  if (track !== me) return; clearTimeout(song.stop); await song.el.play().catch(() => {}); if (track !== me) return; song.g.gain.cancelScheduledValues(now()); song.g.gain.setTargetAtTime(1, now(), .15);
}
function songOff() { if (!song) return; song.g.gain.cancelScheduledValues(now()); song.g.gain.setTargetAtTime(0, now(), .3); clearTimeout(song.stop); song.stop = setTimeout(() => song.el.pause(), 1500); }
export const songAt = () => song && { t: song.el.currentTime, len: song.el.duration, on: !song.el.paused, gain: song.g.gain.value };
export async function music(name, loop = true) {
  want = name; if (!ac || track?.name === name) return; const old = track; track = { name }; if (old?.name === 'race') songOff(); if (name === 'race') { if (old?.g) { old.g.gain.setTargetAtTime(0, now(), .3); old.s.stop(now() + 2); } return raceSong(track); } if (old?.g) { old.g.gain.setTargetAtTime(0, now(), .3); old.s.stop(now() + 2); } if (!name) return; const me = track, b = await load(`/audio/${name}.ogg`); if (!b || track !== me) return;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = loop; g.gain.setValueAtTime(0, now()); g.gain.linearRampToValueAtTime(1, now() + (loop ? .4 : .02)); s.connect(g).connect(mus); s.start(); me.s = s; me.g = g;
}
function nz(t, dur, type, f0, f1, vol, q = 1) { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; const f = ac.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f).connect(g).connect(sfx); s.start(t, Math.random()); s.stop(t + dur + .02); }
function tone(t, dur, type, f0, f1, vol) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g).connect(sfx); o.start(t); o.stop(t + dur + .02); }
const bank = {
  tap: (t) => { tone(t, .07, 'triangle', 700, 420, .16); nz(t, .04, 'highpass', 3000, 2000, .08); }, whoosh: (t) => nz(t, .5, 'bandpass', 350, 2200, .35, 1.2),
  light: (t) => tone(t, .28, 'square', 440, 440, .12), go: (t) => { tone(t, .6, 'square', 880, 880, .13); tone(t, .6, 'sawtooth', 440, 440, .08); },
  nitro: (t) => { nz(t, .9, 'bandpass', 500, 3400, .55, 1.1); tone(t, .35, 'sine', 90, 45, .5); }, exit: (t) => { nz(t, .4, 'bandpass', 900, 3200, .4, 1.4); tone(t, .2, 'triangle', 520, 1040, .14); },
  shift: (t) => { nz(t, .09, 'bandpass', 1400, 500, .22, 1.4); tone(t, .08, 'square', 130, 60, .12); }, hit: (t, v) => { nz(t, .4, 'lowpass', 1800, 90, .8 * v); tone(t, .25, 'square', 110, 38, .35 * v); nz(t, .2, 'highpass', 4000, 2500, .2 * v); }, scrape: (t) => nz(t, .12, 'bandpass', 2600, 1900, .18, 3),
  pass: (t) => [660, 880].forEach((f, i) => tone(t + i * .07, .18, 'triangle', f, f, .16)), near: (t) => { nz(t, .28, 'bandpass', 2400, 500, .3, 1.5); tone(t + .04, .15, 'triangle', 980, 1300, .12); }, bank: (t) => [784, 988, 1318].forEach((f, i) => tone(t + i * .055, .2, 'triangle', f, f, .14)),
  lap: (t) => [523, 659, 784].forEach((f, i) => tone(t + i * .09, .25, 'square', f, f, .07)), star: (t) => [880, 1318].forEach((f, i) => tone(t + i * .06, .4, 'triangle', f, f, .2)), buy: (t) => { [392, 523, 659, 1047].forEach((f, i) => tone(t + i * .07, .32, 'triangle', f, f, .17)); nz(t, .6, 'highpass', 5000, 7000, .1); }, ratchet: (t) => { for (let i = 0; i < 5; i++) nz(t + i * .055, .035, 'bandpass', 3200, 2400, .3, 4); }, spray: (t) => nz(t, .55, 'highpass', 4500, 6500, .16), no: (t) => tone(t, .16, 'triangle', 220, 150, .2), out: (t) => tone(t, .5, 'sawtooth', 330, 90, .16), boom: (t) => { nz(t, .9, 'lowpass', 900, 60, .4); nz(t + .1, .7, 'highpass', 4000, 7000, .06); },
};
export function play(name, vol = 1) { if (ac && ac.state === 'running' && prefs.sound) bank[name](now(), vol); }
