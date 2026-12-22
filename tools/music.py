# Writes the four pieces of music with nothing but numpy, then packs them as Opus. python3 tools/music.py
import numpy as np, subprocess, wave, os
SR = 44100; rng = np.random.default_rng(7); OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'audio')
f = lambda n: 440 * 2 ** ((n - 69) / 12)
def lp(x, fc, res=0.0):  # smooth low-pass by FFT, good enough for whole notes
    X = np.fft.rfft(x); w = np.fft.rfftfreq(len(x), 1 / SR); r = w / max(fc, 1); return np.fft.irfft(X * (1 + res * np.exp(-((r - 1) / .25) ** 2)) / np.sqrt(1 + r ** 6), len(x))
def hp(x, fc): X = np.fft.rfft(x); w = np.fft.rfftfreq(len(x), 1 / SR); r = w / fc; return np.fft.irfft(X * r ** 2 / np.sqrt(1 + r ** 4), len(x))
def saw(fr, n, ph=0): t = np.arange(n) / SR; p = (t * fr + ph) % 1; return 2 * p - 1
def env(n, a, d, s, r): e = np.full(n, s, float); A = max(1, int(a * SR)); D = int(d * SR); R = min(int(r * SR), n); e[:min(A, n)] = np.linspace(0, 1, A)[:n]; k = min(D, max(0, n - A)); e[A:A + k] = np.linspace(1, s, D)[:k]; e[n - R:] *= np.linspace(1, 0, R); return e
class Song:
    def __init__(s, bpm, bars): s.b = 60 / bpm; s.n = int(round(bars * 4 * s.b * SR)); s.dry = np.zeros((2, s.n)); s.wet = np.zeros((2, s.n)); s.pump = np.ones(s.n); s.duck = np.zeros((2, s.n))
    def put(s, x, beat, vol=1, pan=0, wet=0, duck=False):
        i = int(beat * s.b * SR) % s.n; idx = (np.arange(len(x)) + i) % s.n; L, R = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        for c, g in ((0, L), (1, R)): np.add.at(s.duck[c] if duck else s.dry[c], idx, x * vol * g); (np.add.at(s.wet[c], idx, x * vol * g * wet) if wet else None)
    def kick(s, beat, v=1): n = int(.32 * SR); t = np.arange(n) / SR; s.put(np.tanh(np.sin(2 * np.pi * (46 * t + 26 * (1 - np.exp(-t * 34)))) * 2) * np.exp(-t * 9) , beat, .8 * v); i = int(beat * s.b * SR); m = int(.26 * SR); idx = (np.arange(m) + i) % s.n; s.pump[idx] = np.minimum(s.pump[idx], .28 + .72 * (np.arange(m) / m) ** 1.4)
    def snare(s, beat, v=1): n = int(.24 * SR); t = np.arange(n) / SR; s.put((hp(rng.standard_normal(n), 1400) * .5 * np.exp(-t * 19) + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 26) * .6), beat, .42 * v, 0, .5)
    def hat(s, beat, v=1, o=False): n = int((.22 if o else .05) * SR); t = np.arange(n) / SR; s.put(hp(rng.standard_normal(n), 7500) * np.exp(-t * (15 if o else 70)), beat, .16 * v, .25)
    def tom(s, beat, fr, v=1): n = int(.3 * SR); t = np.arange(n) / SR; s.put(np.sin(2 * np.pi * (fr * t + 14 * (1 - np.exp(-t * 18)))) * np.exp(-t * 11), beat, .5 * v, -.2, .3)
    def bass(s, beat, note, ln, v=1, fc=520): n = int(ln * s.b * SR * .92); x = saw(f(note), n) + .7 * saw(f(note) * 1.006, n, .3) + 1.1 * np.sin(2 * np.pi * f(note) * np.arange(n) / SR); s.put(np.tanh(lp(x, fc, 1.2) * 1.3) * env(n, .004, .12, .65, .02), beat, .30 * v, 0, 0, True)
    def chord(s, beat, notes, ln, v=1, fc=1700): 
        n = int(ln * s.b * SR)
        for k, m in enumerate(notes):
            for d, p in ((-.09, -.7), (.09, .7), (0, 0)): s.put(lp(saw(f(m + d), n, rng.random()), fc) * env(n, .03 if ln < 1 else .25, .3, .8, .12 if ln < 1 else .6), beat, .055 * v, p, .6, True)
    def pluck(s, beat, note, ln=.5, v=1, pan=0, fc=3200): n = int(max(ln, .6) * s.b * SR); t = np.arange(n) / SR; x = saw(f(note), n) * .6 + np.sign(np.sin(2 * np.pi * f(note) * t)) * .3; s.put(lp(x, fc, .8) * np.exp(-t * 7.5) * env(n, .002, .01, 1, .02), beat, .13 * v, pan, .55)
    def lead(s, beat, note, ln, v=1): n = int(ln * s.b * SR); t = np.arange(n) / SR; vib = 1 + .004 * np.sin(2 * np.pi * 5.4 * t) * np.clip(t * 3 - .5, 0, 1); ph = np.cumsum(f(note) * vib) / SR; x = (2 * (ph % 1) - 1) * .5 + (2 * ((ph * 1.007 + .2) % 1) - 1) * .5 + np.sign(np.sin(2 * np.pi * ph)) * .25; s.put(lp(x, 3000, .5) * env(n, .012, .1, .8, .07), beat, .15 * v, 0, .8)
    def rise(s, beat, ln, v=1): n = int(ln * s.b * SR); t = np.linspace(0, 1, n); s.put(hp(rng.standard_normal(n), 1800) * t ** 2.2, beat, .13 * v, 0, .5)
    def crash(s, beat, v=1): n = int(1.8 * SR); t = np.arange(n) / SR; s.put(hp(rng.standard_normal(n), 3800) * np.exp(-t * 2.6), beat, .16 * v, -.2, .4)
    def done(s, name, loop=True):
        w = s.wet * 1.0; out = np.zeros_like(w)
        for c in (0, 1):
            m = int(2.2 * SR); ir = rng.standard_normal(m) * np.exp(-np.arange(m) / SR * 3.2) * .022; ir[:int(.012 * SR)] = 0; out[c] = np.fft.irfft(np.fft.rfft(w[c]) * np.fft.rfft(lp(ir, 5200), s.n), s.n)   # circular, so loops join up
            d = int(.75 * s.b * SR); out[c] += .24 * np.roll(w[1 - c], d) + .10 * np.roll(w[c], 2 * d)
        x = s.dry + (s.duck + out * 1.0) * s.pump; x = np.stack([hp(c, 28) for c in x]); x = np.tanh(x / np.percentile(np.abs(x), 99.7) * .95) * .84
        p = '/tmp/_m.wav'; h = wave.open(p, 'wb'); h.setnchannels(2); h.setsampwidth(2); h.setframerate(SR); h.writeframes((x.T * 32767).astype('<i2').tobytes()); h.close(); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', p, '-c:a', 'libopus', '-b:a', '80k', f'{OUT}/{name}.ogg'], check=True); print(name, round(s.n / SR, 1), 's', os.path.getsize(f'{OUT}/{name}.ogg') // 1024, 'KB')

def race(name, bpm, prog, scale, hook, style):
    s = Song(bpm, 32)
    for bar in range(32):
        q = bar * 4; root, ch = prog[(bar // (2 if style else 1)) % len(prog)]; part = bar // 8; full = part in (1, 3); last = bar % 8 == 7
        for b in range(4):
            if not (last and b == 3 and part % 2 == 0): s.kick(q + b)
            if b % 2: s.snare(q + b)
            s.hat(q + b + .5, 1, True)
            for z in (.25, .75): s.hat(q + b + z, .7 if full else .45)
        if style: s.kick(q + 2.5, .7); s.kick(q + 3.75, .5) if bar % 2 else None
        for z in range(8): s.bass(q + z * .5, root + (12 if z % 4 == 3 else 0), .5, 1, 620 if full else 380 + 40 * (bar % 8))
        for b, l in ((0, .7), (1.5, .45), (2.5, .7)) if full else ((0, 4),): s.chord(q + b, ch, l, 1.15 if full else .8, 2600 if full else 1100 + 130 * (bar % 8))
        arp = [ch[0], ch[1], ch[2], ch[1] + 12, ch[2], ch[0] + 12, ch[1], ch[2]]
        for z in range(16):
            if part != 0 or bar >= 4: s.pluck(q + z * .25, arp[(z * 3 + bar) % 8] + 12, .25, .5 if full else .75, .5 if z % 2 else -.5, 1500 + 260 * (bar % 8))
        if full:
            for b, d, l in hook[bar % 4]: s.lead(q + b, scale(d), l)
        if last: s.rise(q, 4); [s.tom(q + 3 + k * .25, 190 - 26 * k) for k in range(4)]
        if bar % 8 == 0: s.crash(q)
    s.done(name)
minor = lambda base: lambda d: base + 12 * (d // 7) + [0, 2, 3, 5, 7, 8, 10][d % 7]
major = lambda base: lambda d: base + 12 * (d // 7) + [0, 2, 4, 5, 7, 9, 11][d % 7]
# city: dark and driving, A minor.  coast and mountains: faster and open, D major
race('race1', 128, [(33, [57, 60, 64]), (29, [57, 60, 65]), (36, [55, 60, 64]), (31, [55, 59, 62])], minor(69), [[(0, 4, 1), (1.5, 4, .5), (2, 7, 1), (3, 6, 1)], [(0, 5, 1.5), (1.5, 4, .5), (2, 2, 2)], [(0, 4, 1), (1.5, 2, .5), (2, 4, 1), (3, 7, 1)], [(0, 6, 1.5), (1.5, 4, .5), (2, 1, 1), (3, 2, 1)]], 0)
race('race2', 140, [(38, [57, 62, 66]), (35, [59, 62, 66]), (31, [59, 62, 67]), (33, [57, 61, 64])], major(74), [[(0, 2, .75), (.75, 4, .75), (1.5, 7, 1.5), (3, 6, 1)], [(0, 4, 1.5), (1.5, 2, .5), (2, 1, 1), (3, 2, 1)], [(0, 3, .75), (.75, 4, .75), (1.5, 5, 1.5), (3, 7, 1)], [(0, 6, 1), (1, 4, 1), (2, 4, 2)]], 1)
s = Song(98, 16); prog = [(33, [57, 60, 64, 67]), (29, [57, 60, 64, 65]), (36, [55, 60, 64, 67]), (28, [56, 59, 64, 62])]
for bar in range(16):
    q = bar * 4; r, ch = prog[(bar // 2) % 4]; s.chord(q, ch, 4, .95, 900 + 90 * (bar % 8)); s.kick(q, .9); s.kick(q + 2.5, .7); s.snare(q + 1, .7); s.snare(q + 3, .7)
    for z in range(8): s.hat(q + z * .5, .6 if z % 2 else .35); s.bass(q + z * .5, r, .5, .8 if z % 2 == 0 else .55, 330)
    for z in range(16): 
        if (z * 5 + bar) % 8 < 5: s.pluck(q + z * .25, ch[(z * 3 + bar) % 4] + (12 if z % 3 else 24), .25, .6, .6 if z % 2 else -.6, 1900)
    if bar >= 8:
        for b, d, l in [[(0, 4, 2), (2, 2, 2)], [(0, 1, 3)], [(0, 2, 2), (2, 4, 2)], [(0, 5, 1.5), (1.5, 4, 2.5)]][bar % 4]: s.lead(q + b, minor(69)(d), l, .7)
s.done('menu')
s = Song(140, 5); D = major(74); s.crash(0, 1.3)
for i, (b, d) in enumerate([(0, 0), (.5, 2), (1, 4), (1.5, 7)]): s.lead(b, D(d), .5 if i < 3 else 4, 1.2); s.pluck(b, D(d) - 12, 1); s.kick(b)
for b, ch in ((1.5, [50, 57, 62, 66]), (4, [55, 59, 62, 67]), (6, [57, 61, 64, 69]), (8, [50, 57, 62, 66, 74])): s.chord(b, ch, 2 if b < 8 else 6, 2, 3200); s.bass(b, ch[0] - 12, 2 if b < 8 else 5); s.kick(b); s.crash(b, .5)
s.done('win')
