# Composes and renders the three techno tracks of the realistic style. Every sound is worked out here; there are no samples.
# pip install numpy scipy numba, then: python3 tools/techno.py [redline afterglow breaker]
import sys, os, json, subprocess, wave
import numpy as np
from numba import njit
from scipy.signal import butter, sosfilt, fftconvolve
SR = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'audio'); hz = lambda n: 440 * 2 ** ((n - 69) / 12)

@njit(cache=True)
def osc(f, ph, kind):  # band-limited saw (0) or square (1), pitch may move
    n = len(f); o = np.empty(n); p = ph % 1.0; q = (p + .5) % 1.0
    for i in range(n):
        d = f[i] / SR; p += d; q += d
        if p >= 1: p -= 1
        if q >= 1: q -= 1
        v = 2 * p - 1
        if p < d: t = p / d; v -= t + t - t * t - 1
        elif p > 1 - d: t = (p - 1) / d; v -= t * t + t + t + 1
        if kind == 1:
            w = 2 * q - 1
            if q < d: t = q / d; w -= t + t - t * t - 1
            elif q > 1 - d: t = (q - 1) / d; w -= t * t + t + t + 1
            v = v - w
        o[i] = v
    return o
@njit(cache=True)
def svf(x, fc, res, mode):  # zero-delay filter whose cutoff may move every sample. mode 0 low, 1 band, 2 high
    a = 0.0; b = 0.0; o = np.empty(len(x)); k = 2 - 1.96 * res
    for i in range(len(x)):
        g = np.tan(np.pi * min(fc[i], 19000.0) / SR); h = 1 / (1 + g * (g + k)); v1 = h * (a + g * (x[i] - b)); v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b
        o[i] = v2 if mode == 0 else v1 if mode == 1 else x[i] - k * v1 - v2
    return o
def lp4(x, fc, res=.1): return svf(svf(x, fc, res, 0), fc, 0.0, 0)
def fix(x, kind, f, order=2): return sosfilt(butter(order, f, kind, fs=SR, output='sos'), x)
T = lambda s: np.arange(int(s * SR)) / SR
def fade(x, a=.002, r=.006): n = len(x); A = min(n, max(1, int(a * SR))); R = min(n, max(1, int(r * SR))); x[:A] *= np.linspace(0, 1, A); x[-R:] *= np.linspace(1, 0, R); return x

class Track:
    def __init__(s, name, bpm, bars, seed):
        s.name = name; s.b = 60 / bpm; s.bars = bars; s.n = int(round(bars * 4 * s.b * SR)); s.bus = {k: np.zeros((2, s.n)) for k in ('kick', 'drum', 'low', 'syn', 'rev', 'dly', 'fx')}; s.kicks = []; s.rng = np.random.default_rng(seed); s.c = {}
    def put(s, bus, x, beat, vol=1., pan=0., rev=0., dly=0.):
        i = int(round(beat * s.b * SR)) % s.n; x = x if x.ndim == 2 else np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)]) * 1.2; m = x.shape[1]
        for k, g in ((bus, vol), ('rev', vol * rev), ('dly', vol * dly)):
            if g:
                e = min(m, s.n - i); s.bus[k][:, i:i + e] += x[:, :e] * g
                if e < m: s.bus[k][:, :m - e] += x[:, e:e + s.n] * g
    def once(s, k, f):
        if k not in s.c: s.c[k] = f()
        return s.c[k]
    # ---- drums
    def kick(s, beat, v=1., hard=2.4):
        def f(): t = T(.36); ph = 47 * t + 190 / 60 * (1 - np.exp(-t * 60)) + 55 / 17 * (1 - np.exp(-t * 17)); x = np.sin(2 * np.pi * ph) * np.exp(-t * 6.5) ; x = np.tanh(x * hard) / np.tanh(hard); c = s.rng.standard_normal(len(t)) * np.exp(-t * 420) * .35; return fade(x + fix(c, 'high', 1800), .0006, .05)
        s.put('kick', s.once(('k', hard), f), beat, .92 * v); s.kicks.append((beat, v))
    def hat(s, beat, v=1., d=.045, pan=.15):
        def f(): t = T(max(.09, d * 4)); m = sum(np.sign(np.sin(2 * np.pi * q * t)) for q in (3170, 4420, 5380, 6340, 7810, 9260)) / 6; return fade(fix(m * .55 + s.rng.standard_normal(len(t)) * .6, 'high', 7600, 4) * np.exp(-t / d), .0005, .01)
        s.put('drum', s.once(('h', d), f), beat, .21 * v, pan, .05)
    def ride(s, beat, v=1.):
        def f(): t = T(.7); m = sum(np.sin(2 * np.pi * q * t + 2.2 * np.sin(2 * np.pi * q * 1.47 * t)) for q in (3310, 4870, 5710, 7430)) / 4; return fade(fix(m + .4 * s.rng.standard_normal(len(t)), 'high', 5200, 4) * np.exp(-t * 7.5), .0006, .05)
        s.put('drum', s.once('r', f), beat, .12 * v, -.25, .08)
    def clap(s, beat, v=1.):
        def f(): t = T(.4); n = s.rng.standard_normal((2, len(t))); e = sum(np.where(t >= q, np.exp(-(t - q) * 160), 0) for q in (0, .011, .022)) * .7 + np.where(t >= .03, np.exp(-(t - .03) * 17), 0) * .75; return np.stack([fade(fix(fix(q, 'high', 850), 'low', 6800) * e, .0005, .04) for q in n])
        s.put('drum', s.once('c', f), beat, .30 * v, 0, .28)
    def snare(s, beat, v=1.):
        def f(): t = T(.3); x = np.sin(2 * np.pi * (184 * t + 1.6 * (1 - np.exp(-t * 60)))) * np.exp(-t * 19) + fix(s.rng.standard_normal(len(t)), 'high', 1500) * np.exp(-t * 15) * .62; return fade(np.tanh(x * 1.9), .0004, .04)
        s.put('drum', s.once('s', f), beat, .40 * v, 0, .14)
    def tick(s, beat, f0, v=1., pan=0.):  # a short metallic knock
        def f(): t = T(.16); return fade(np.sin(2 * np.pi * f0 * t + 3.2 * np.exp(-t * 45) * np.sin(2 * np.pi * f0 * 1.41 * t)) * np.exp(-t * 34), .0005, .02)
        s.put('drum', s.once(('t', f0), f), beat, .20 * v, pan, .22, .3)
    def tom(s, beat, f0, v=1.):
        def f(): t = T(.34); return fade(np.tanh(1.7 * np.sin(2 * np.pi * (f0 * t + 2.4 * (1 - np.exp(-t * 26))))) * np.exp(-t * 9), .0006, .05)
        s.put('drum', s.once(('m', f0), f), beat, .34 * v, 0, .18)
    # ---- transitions
    def rise(s, beat, ln, v=1.): t = T(ln * s.b); u = t / t[-1]; x = np.stack([svf(s.rng.standard_normal(len(t)), 300 + 9000 * u ** 2, .55, 1) for _ in (0, 1)]); s.put('fx', x * u ** 1.8, beat, .30 * v, 0, .3)
    def siren(s, beat, ln, a, b, v=1.): t = T(ln * s.b); u = t / t[-1]; f = hz(a) * 2 ** ((b - a) / 12 * u ** 1.5); s.put('fx', fade(lp4(osc(f, 0, 0) + osc(f * 1.01, .3, 0), 400 + 6000 * u ** 2, .3) * u ** 1.4, .01, .01), beat, .10 * v, 0, .5, .2)
    def crash(s, beat, v=1.):
        def f(): t = T(3.2); return np.stack([fade(fix(s.rng.standard_normal(len(t)), 'high', 3300) * (np.exp(-t * 1.7) * .8 + np.exp(-t * 14) * .5), .001, .3) for _ in (0, 1)])
        s.put('fx', s.once('x', f), beat, .20 * v, 0, .25)
    def boom(s, beat, v=1.): t = T(2.6); s.put('fx', fade(np.tanh(1.5 * np.sin(2 * np.pi * (36 * t + 9 * (1 - np.exp(-t * 7))))) * np.exp(-t * 1.5), .002, .3), beat, .5 * v, 0, .12)
    def reverse(s, beat, ln, v=1.): t = T(ln * s.b); s.put('fx', np.stack([fix(s.rng.standard_normal(len(t)), 'high', 2600) for _ in (0, 1)]) * np.exp((t - t[-1]) * 3.4), beat, .20 * v, 0, .1)
    # ---- notes
    def sub(s, beat, note, ln, v=1., fc=420, res=.25, drive=1.8):
        n = int(ln * s.b * SR); t = np.arange(n) / SR; f = np.full(n, hz(note)); x = np.sin(2 * np.pi * hz(note) * t) * .9 + lp4(osc(f, 0, 0) + .7 * osc(f * 1.004, .4, 1) * .5, fc * (.55 + 1.5 * np.exp(-t * 16)), res) * .6; s.put('low', fade(np.tanh(x * drive) / drive, .003, .012), beat, .52 * v)
    def reese(s, beat, note, ln, v=1., a=300, b=900, rate=2.):  # three saws beating against each other, through a filter that breathes
        n = int(ln * s.b * SR); t = np.arange(n) / SR; f = np.full(n, hz(note)); ph = 2 * np.pi * t / s.b * rate; fc = a + (b - a) * (.5 - .5 * np.cos(ph)); y = [np.tanh(1.7 * lp4(osc(f * 2 * (1 + d), p, 0) + osc(f * 2 * (1 - d), p + .37, 0) + osc(f, .1, 0), fc, .35)) for d, p in ((.0065, 0.), (.0082, .5))]; m = np.sin(2 * np.pi * hz(note) * t)
        s.put('low', np.stack([fade(fix(q, 'high', 90) * .42 + m * .62, .004, .015) for q in y]), beat, .52 * v)
    def acid(s, beat, seq, cut, env, v=1., res=.86, drive=3.2):  # a line of 16ths: (note or None, accent, slide)
        st = s.b / 4; N = int(round(len(seq) * st * SR)); f = np.empty(N); fc = np.empty(N); am = np.zeros(N); last = hz(next(q[0] for q in seq if q[0] is not None)); lag = 0.
        for i, (nt, ac, sl) in enumerate(seq):
            a, e = int(i * st * SR), N if i == len(seq) - 1 else int((i + 1) * st * SR); m = e - a; t = np.arange(m) / SR; tgt = hz(nt) if nt is not None else last; prev = seq[i - 1] if i else (None, 0, 0); tie = prev[2] and nt is not None; f[a:e] = tgt + (last - tgt) * (np.exp(-t * 60) if tie else 0); last = tgt; u = (cut[0] + (cut[1] - cut[0]) * (a + np.arange(m)) / N); fc[a:e] = u * (1 + env * (1.7 if ac else 1) * np.exp(-t * (11 if ac else 19)))
            if nt is not None: g = np.where(t < st * (1.01 if sl else .62), 1., np.exp(-(t - st * .62) * 90)) * (1.25 if ac else .85); am[a:e] = g if tie else g * np.minimum(1, t / .002)
        x = svf(svf(osc(f, 0, 0), np.minimum(fc, 9000), res, 0), np.minimum(fc * 1.6, 12000), .2, 0) * fix(am, 'low', 700, 1); x = np.tanh(x * drive) / np.tanh(drive) ; s.put('syn', fade(fix(x, 'high', 130), .002, .01), beat, .20 * v, 0, .10, .20)
    def stab(s, beat, notes, ln, v=1., fc=2600, rev=.35, dly=.45, dec=9.):
        t = T(ln * s.b + .12); o = np.zeros((2, len(t)))
        for k, m in enumerate(notes):
            for c in (0, 1): f = np.full(len(t), hz(m + (.08 if c else -.08))); o[c] += osc(f, (k * .37 + c * .21) % 1, 0) + .5 * osc(f * 1.004, (k * .61) % 1, 1)
        e = np.exp(-t * dec); s.put('syn', np.stack([fade(lp4(q, 180 + fc * np.exp(-t * dec * 1.2), .3) * e, .002, .03) for q in o]) / len(notes) ** .6, beat, .20 * v, 0, rev, dly)
    def pluck(s, beat, note, v=1., fc=2200, pan=0., dec=13., rev=.2, dly=.4): 
        t = T(.42); f = np.full(len(t), hz(note)); x = osc(f, 0, 0) + .8 * osc(f * 1.006, .5, 1) * .5; s.put('syn', fade(lp4(x, 160 + fc * np.exp(-t * dec), .42) * np.exp(-t * 6), .0015, .04), beat, .19 * v, pan, rev, dly)
    def pad(s, beat, notes, ln, v=1., a=500, b=1800, atk=.8, rev=.5):
        t = T(ln * s.b); u = t / t[-1]; o = np.zeros((2, len(t)))
        for k, m in enumerate(notes):
            for j, d in enumerate((-.13, -.05, .06, .12)): f = hz(m + d) * (1 + .0012 * np.sin(2 * np.pi * (.21 + .07 * j) * t + k)); o[j % 2] += osc(f, s.rng.random(), 0) ; o[1 - j % 2] += .35 * osc(f, s.rng.random(), 0)
        e = np.minimum(1, t / atk) * np.minimum(1, (t[-1] - t) / .35 + 1e-3); s.put('syn', np.stack([lp4(q, a + (b - a) * u, .12) * e for q in o]) / len(notes), beat, .20 * v, 0, rev)
    def lead(s, beat, note, ln, v=1., frm=None, fc=4200, rev=.4, dly=.35):  # seven saws, wide, with a little glide and late vibrato
        t = T(ln * s.b); g = hz(note) * 2 ** (((frm - note) if frm else 0) / 12 * np.exp(-t * 26)) * (1 + .0045 * np.sin(2 * np.pi * 5.3 * t) * np.clip(t * 2.2 - .7, 0, 1)); o = np.zeros((2, len(t)))
        for j, d in enumerate((-.17, -.11, -.05, 0, .06, .12, .18)): w = (j + .5) / 7; q = osc(g * 2 ** (d / 12), (j * .381) % 1, 0); o[0] += q * np.cos(w * np.pi / 2); o[1] += q * np.sin(w * np.pi / 2)
        e = np.minimum(1, t / .012) * (.72 + .28 * np.exp(-t * 5)); s.put('syn', np.stack([fade(lp4(q, 900 + fc * (.55 + .45 * np.exp(-t * 4)), .18) * e, .004, .07) for q in o]) / 3, beat, .20 * v, 0, rev, dly)
    # ---- mixing
    def duck(s, amt, rel):
        e = np.ones(s.n); m = int(rel * SR); c = 1 - amt * (1 - (np.arange(m) / m) ** 1.6)
        for b, v in s.kicks: i = int(round(b * s.b * SR)) % s.n; ix = (i + np.arange(m)) % s.n; e[ix] = np.minimum(e[ix], 1 - (1 - c) * min(1, v))
        k = int(.003 * SR); return np.convolve(np.concatenate([e[-k:], e]), np.ones(k) / k, 'same')[k:]
    def wrap(s, x, ir): y = fftconvolve(x, ir); o = y[:s.n].copy(); t = y[s.n:]; o[:len(t)] += t; return o
    def done(s, drop, rumble=.0, title='', mix=(.40, .56, 1.5, 1.)):  # mix: kick, bass, notes, other drums
        B = s.bus; t = T(2.6); mk = lambda sd: fix(fix(np.random.default_rng(sd).standard_normal(len(t)) * np.exp(-t * 2.9) * np.minimum(1, np.maximum(0, t - .014) / .02), 'low', 6200, 1), 'high', 260) * .020
        wet = np.stack([s.wrap(B['rev'][c], mk(11 + c)) for c in (0, 1)]); d = int(round(.75 * s.b * SR)); dl = np.zeros((2, s.n)); src = np.stack([fix(fix(q, 'high', 380), 'low', 4600) for q in B['dly']]); m = src.mean(0)
        for k in range(1, 7): dl[k % 2] += np.roll(m, d * k) * .55 ** k
        soft, hard = s.duck(.62, .30), s.duck(.93, .27); low = B['low'] * hard
        if rumble: # the kick's own tail, pushed through a dark room and kept between the beats
            tr = np.zeros(s.n); k = s.c[next(q for q in s.c if q[0] == 'k')]
            for b, v in s.kicks: i = int(round(b * s.b * SR)) % s.n; tr[(i + np.arange(len(k))) % s.n] += k * v
            q = T(.75); ir = np.random.default_rng(5).standard_normal(len(q)) * np.exp(-q * 5.5); r = fix(s.wrap(tr, ir), 'low', 105, 4); r = np.tanh(r / np.percentile(np.abs(r), 98) * 1.3); low = low + r * hard * rumble * .34
        mono = low.mean(0); low = np.stack([fix(q - mono, 'high', 160) + mono for q in low]); syn = np.stack([fix(q, 'high', 150) for q in B['syn'] + dl * .8]) * soft; syn = syn + .55 * np.stack([fix(fix(q, 'high', 1100, 1), 'low', 5200, 1) for q in syn]); B['drum'] = np.stack([q - .35 * fix(q, 'high', 7000, 1) for q in B['drum']]); x = B['kick'] * mix[0] + low * mix[1] + (syn + wet * soft) * mix[2] + B['drum'] * mix[3] + B['fx'] * s.duck(.4, .22)
        x = np.stack([fix(np.concatenate([q[-SR:], q]), 'high', 28)[SR:] for q in x]); x = x / np.percentile(np.abs(x), 99.7) * .86
        # bus glue, then a limiter that looks ahead; both run round the loop so the join is level
        p = np.abs(x).max(0); w = int(.004 * SR); from_ = np.concatenate([p[-w:], p, p[:w]]); from scipy.ndimage import maximum_filter1d, uniform_filter1d; pk = maximum_filter1d(from_, 2 * w + 1); g = np.minimum(1, .80 / np.maximum(pk, 1e-9)); g = np.minimum(uniform_filter1d(g, w), g) ; g = uniform_filter1d(np.minimum(g, 1), w)[w:-w]; x = np.tanh(x * g * 1.12) / np.tanh(1.12) * .74
        wav = os.path.join(os.environ.get('KEEP', '/tmp'), f'{s.name}.wav'); h = wave.open(wav, 'wb'); h.setnchannels(2); h.setsampwidth(2); h.setframerate(SR); h.writeframes((np.clip(x, -1, 1).T * 32767).astype('<i2').tobytes()); h.close(); f = f'{OUT}/{s.name}.ogg'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-c:a', 'libopus', '-b:a', '88k', f], check=True); print(json.dumps(dict(id=s.name, title=title, seconds=round(s.n / SR, 2), drop=round(drop * 4 * s.b, 3), kb=os.path.getsize(f) // 1024)), flush=True)

def redline():
    # Hard and hypnotic, 136 beats a minute, F minor. A 303-style line that never stops opening up.
    s = Track('redline', 136, 112, 3); F = 41; _ = None
    A = [(F, 1, 0), (F, 0, 0), (F + 12, 0, 1), (F, 0, 0), (F + 3, 1, 1), (F, 0, 0), (_, 0, 0), (F + 10, 0, 1), (F, 1, 0), (F, 0, 1), (F + 7, 0, 0), (F, 0, 0), (F + 13, 1, 1), (F + 12, 0, 0), (_, 0, 0), (F + 10, 0, 0)]
    Z = [(F, 1, 1), (F + 12, 0, 0), (F, 0, 0), (F + 15, 1, 1), (F + 12, 0, 0), (_, 0, 0), (F, 0, 1), (F + 1, 0, 0), (F, 1, 0), (F + 12, 0, 1), (F + 10, 0, 0), (F, 0, 0), (F + 7, 1, 1), (F + 8, 0, 1), (F + 7, 0, 0), (F + 3, 0, 0)]
    # sections by bar: 0 intro, 16 drop, 48 break, 64 build, 72 second drop, 104 out
    for bar in range(112):
        q = bar * 4; d1, d2 = 16 <= bar < 48, 72 <= bar < 104; brk, bld = 48 <= bar < 64, 64 <= bar < 72; full = d1 or d2; out = bar >= 104; last = bar % 8 == 7; i8 = bar % 16
        if not brk and not (bar >= 68 and bld) and not (bar in (15,)): 
            for b in range(4):
                if not (last and full and b == 3 and bar % 16 == 15): s.kick(q + b)
        if bar == 15: s.kick(q); s.kick(q + 1)
        for b in range(4):
            if (full or out or bar >= 8) and not brk: s.hat(q + b + .5, 1.15, .11)
            if full or bar >= 12 and bar < 16 or bld:
                for z, v in ((0, .35), (.25, .8), (.5, .25), (.75, .62)): s.hat(q + b + z, v * (.8 if bld else 1), .022, -.3 if z == .25 else .3)
            if d2 or (d1 and bar >= 32): s.ride(q + b, .95); s.ride(q + b + .5, .55)
        if full or (out and bar < 108): s.clap(q + 1); s.clap(q + 3)
        if full or out or bar < 16:
            for b, f, v in ((.75, 640, .8), (2.25, 910, .6), (3.5, 640, .5)) if bar % 2 else ((1.75, 910, .7), (3.25, 1280, .5)): s.tick(q + b, f, v, .45 if f > 700 else -.45)
        if full:
            for b in range(4): s.sub(q + b + .5, F - 12 + (3 if bar % 8 == 7 and b > 1 else 0), .42, .8, 300, .2)
        # the line
        u = bar - 8 if bar < 16 else i8 if full else bar - 48 if brk else 0; seq = A if bar % 4 != 3 else Z
        if 8 <= bar < 16: s.acid(q, seq, (170 + 34 * u, 205 + 34 * u), 1.3, .75)
        if d1: c = 330 + 62 * (bar - 16) if bar < 32 else 900 + 70 * (bar - 32); s.acid(q, seq, (c, c + 60), 2.2, 1.12)
        if brk: c = 200 + 45 * u; s.acid(q, A if bar % 2 else Z, (c, c + 45), 1.5, .72)
        if bld: c = 950 + 260 * (bar - 64); s.acid(q, Z, (c, c + 260), 1.6, .95)
        if d2: c = 700 + 520 * abs(np.sin((bar - 72) / 32 * np.pi * 2.5)) + 14 * (bar - 72); s.acid(q, seq if bar % 8 < 4 else [(n + 12 if n and i % 4 == 2 else n, a, l) for i, (n, a, l) in enumerate(Z)], (c, c + 90), 2.5, 1.12)
        if out: c = 900 - 90 * (bar - 104); s.acid(q, A, (c, c - 90), 1.4, .8)
        # chord hits thrown into the delay
        ch = [F + 12, F + 19, F + 22, F + 27] if bar % 8 < 6 else [F + 13, F + 20, F + 24, F + 27]
        if (d1 and bar >= 24) or d2: [s.stab(q + b, ch, .3, .9, 1700 + 90 * i8) for b in ((.75, 2.5) if bar % 2 else (1.5,))]
        if brk: s.stab(q, ch, 1.2, .9, 900 + 160 * u, .7, .6, 3.2); (bar % 4 == 0) and s.pad(q, [F + 12, F + 19, F + 24, F + 27] if bar % 8 == 0 else [F + 8, F + 15, F + 24, F + 27], 16, 1.0, 260 + 50 * u, 700 + 130 * u, 1.6)
        if d2 and bar >= 88: # the siren that answers itself
            for b, n, l in ((0, F + 36, .75), (.75, F + 39, .75), (1.5, F + 36, .5), (2.5, F + 34, .5), (3, F + 31, 1)) if bar % 4 < 2 else ((0, F + 37, 1.5), (1.5, F + 36, 1), (3, F + 34, 1)): s.lead(q + b, n, l * .92, .62, n - 5, 3200)
        if full and last: [s.tom(q + 3 + z * .25, 150 - 18 * z, .7) for z in range(4)]
        if bld and bar < 68: [s.snare(q + b, .5 + .1 * (bar - 64)) for b in (0, 1, 2, 3)]
        if 68 <= bar < 71: [s.snare(q + b * .5, .6 + .02 * b) for b in range(8)]
        if bar == 71: [s.snare(q + b * .25, .55 + .03 * b) for b in range(12)]
    for b in (16, 32, 72, 88): s.crash(b * 4); s.boom(b * 4, .8)
    for b in (48, 104): s.crash(b * 4, .8); s.boom(b * 4, .9)
    for b, l in ((12, 16), (28, 16), (44, 16), (60, 48), (84, 16), (108, 16)): s.rise(b * 4, l)
    s.siren(64 * 4, 31, F + 12, F + 36); [s.reverse(b * 4 - 4, 4) for b in (16, 32, 48, 72, 88)]; s.done(16, 1., 'Redline Logic', (.38, .52, 1.6, 1.))

def afterglow():
    # Melodic and wide, 126 beats a minute, A minor. A rolling bass, a long tune and a big sky.
    s = Track('afterglow', 126, 104, 8); CH = [(33, [57, 60, 64, 71]), (29, [53, 57, 64, 67]), (26, [50, 57, 60, 65]), (28, [52, 59, 62, 67])]; ARP = [0, 2, 3, 1, 2, 4, 3, 5, 0, 3, 2, 4, 1, 5, 3, 2]
    TUNE = [[(0, 76, 1.5), (1.5, 72, .5), (2, 71, 1), (3, 72, 1)], [(0, 69, 2.5), (2.5, 72, .5), (3, 74, 1)], [(0, 76, 1.5), (1.5, 77, .5), (2, 76, 1), (3, 74, 1)], [(0, 72, 2.5), (3, 74, 1)], [(0, 76, 1.5), (1.5, 79, .5), (2, 81, 2)], [(0, 79, 1), (1, 76, 1), (2, 72, 2)], [(0, 79, 1.5), (1.5, 76, .5), (2, 74, 1), (3, 71, 1)], [(0, 71, 1.5), (1.5, 74, .5), (2, 76, 2)]]
    # 0 intro, 16 drop, 40 break, 56 build, 64 second drop, 96 out
    for bar in range(104):
        q = bar * 4; d1, d2 = 16 <= bar < 40, 64 <= bar < 96; brk, bld = 40 <= bar < 56, 56 <= bar < 64; full = d1 or d2; out = bar >= 96; root, ch = CH[(bar // 2) % 4]; last = bar % 8 == 7; tones = sorted(ch + [n + 12 for n in ch])
        if (full or out or bar < 15 or (bld and bar < 62)) and not brk:
            for b in range(4):
                if not (last and full and b == 3): s.kick(q + b, 1 if not bld else .85, 2.0)
        for b in range(4):
            if full or out or 8 <= bar < 16: s.hat(q + b + .5, 1.0, .13)
            if full or bld or 12 <= bar < 16:
                for z, v in ((.25, .55), (.5, .2), (.75, .75)): s.hat(q + b + z, v, .028, -.35 if z == .25 else .35)
            if d2 and bar >= 80: s.ride(q + b + .5, .9); s.ride(q + b, .5)
        if full: s.clap(q + 1, .95); s.clap(q + 3, .95); s.tick(q + (2.75 if bar % 2 else 1.75), 1180, .55, .5); s.tick(q + .75, 780, .4, -.5)
        if full or out or 8 <= bar < 15:
            for z in range(16):
                if z % 4: s.sub(q + z * .25, root + (12 if z in (7, 14) else 0), .22, (.95 if z % 4 == 2 else .78) * (.8 if bar < 16 else 1), 330 + 22 * (bar % 8) + (160 if d2 else 0), .35)
        # sixteenths that bloom
        lvl = .5 + .03 * bar if bar < 16 else .95 if full else .8 if brk or bld else .7; fc = 420 + 95 * bar if bar < 16 else (1500 + 120 * ((bar - 16) % 24) if d1 else 1900 + 90 * ((bar - 64) % 32) if d2 else 500 + 70 * (bar - 40) if brk else 1500 + 420 * (bar - 56) if bld else 2200 - 200 * (bar - 96))
        for z in range(16):
            if (z * 5 + bar) % 16 != 3: n = tones[(ARP[z] + (bar % 2) * (z % 3 == 0)) % len(tones)] + 12; s.pluck(q + z * .25, n, lvl * (1.1 if z % 4 == 0 else .8), fc, .6 * np.sin(z * 1.9 + bar), 14 if full else 10)
        if bar % 2 == 0 and (full or brk or bld or bar < 16): s.pad(q, ch if not d2 else [root + 12] + ch, 8, (.75 if d1 else .95 if d2 else 1.25 if brk or bld else .5), 700 if full else 420 + 40 * (bar % 16), 1500 if full else 800 + 90 * (bar % 16), .25 if full else 1.2)
        tune = TUNE[bar % 8]
        if brk: [s.lead(q + b, n, l * .96, .55 + .02 * (bar - 40), None, 900 + 150 * (bar - 40), .7, .5) for b, n, l in tune]
        if d1 and bar >= 24: [s.pluck(q + b, n + 12, .9, 2600, 0, 6, .5, .6) for b, n, l in tune]
        if d2: [s.lead(q + b, n, l * .96, .92, n - 2, 4600, .42, .35) for b, n, l in tune]; (bar >= 80) and [s.lead(q + b, n + 12, l * .9, .34, None, 5200, .5, .4) for b, n, l in tune]
        if bld:
            if bar < 60: [s.snare(q + b, .4 + .08 * (bar - 56)) for b in (1, 3)]
            elif bar < 63: [s.snare(q + b * .5, .45 + .03 * b) for b in range(8)]
            else: [s.snare(q + b * .25, .5 + .03 * b) for b in range(12)]
        if full and last: [s.tom(q + 3 + z * .25, 175 - 20 * z, .6) for z in range(4)]
    for b in (16, 64): s.crash(b * 4, 1.1); s.boom(b * 4)
    for b in (24, 32, 40, 72, 80, 88, 96): s.crash(b * 4, .75)
    for b, l in ((12, 16), (36, 16), (52, 48), (76, 16), (92, 16)): s.rise(b * 4, l)
    [s.reverse(b * 4 - 4, 4) for b in (16, 24, 40, 64, 80, 96)]; s.done(16, .45, 'Afterglow', (.40, .54, 1.5, 1.05))

def breaker():
    # Broken beats and a growling bass, 138 beats a minute, D minor. The second half straightens out and runs.
    s = Track('breaker', 138, 112, 21); D = 26; K1, K2 = (0, 1.75, 2.5), (0, .75, 2.5, 3.25); RIFF = [(0, D, 1.5, 2), (1.5, D, .5, 4), (2, D + 3, 1, 2), (3, D + 1, 1, 4)], [(0, D, 1.5, 2), (1.5, D + 12, .5, 4), (2, D - 2, 1.25, 3), (3.25, D + 5, .75, 4)]
    HOOK = [[(0, 62), (.75, 65), (1.5, 69), (2.25, 68), (3, 65)], [(0, 62), (.75, 65), (1.5, 72), (2.5, 69), (3.25, 67)], [(0, 62), (.75, 65), (1.5, 69), (2.25, 74), (3, 72)], [(0, 70), (.75, 69), (1.5, 65), (2.5, 62), (3.25, 60)]]
    # 0 intro, 16 drop, 48 break, 64 build, 72 four to the floor, 104 out
    for bar in range(112):
        q = bar * 4; d1, d2 = 16 <= bar < 48, 72 <= bar < 104; brk, bld = 48 <= bar < 64, 64 <= bar < 72; full = d1 or d2; out = bar >= 104; last = bar % 8 == 7; odd = bar % 2
        if d1 or out or 4 <= bar < 15: 
            for b in (K2 if odd else K1): s.kick(q + b, 1 if b in (0, 2.5) else .8, 2.8)
            if bar >= 8: s.snare(q + 1, 1.05); s.snare(q + 3, 1.05); s.clap(q + 1, .55); s.clap(q + 3, .55); s.snare(q + 3.75, .32) if odd else s.snare(q + 2.25, .26)
        if d2:
            for b in range(4): s.kick(q + b, 1, 2.8) if not (last and b == 3) else None
            s.snare(q + 1, .9); s.snare(q + 3, .9); s.clap(q + 1, .6); s.clap(q + 3, .6); (bar >= 88) and s.snare(q + 3.75, .35)
        if full or out or bar >= 8 and bar < 16 or bld:
            for z in range(16): sw = .03 if z % 2 else 0; s.hat(q + z * .25 + sw, (.95, .45, .7, .55)[z % 4] * (.7 if bld else 1), .030 if z % 4 != 2 else .06, .35 * np.sin(z * 2.4))
            if full: s.hat(q + (3.5 if odd else 1.5), 1.1, .17)
        if d2: [s.ride(q + b * .5, .9 if b % 2 else .5) for b in range(8)]
        if full or bar < 16 or out: [s.tick(q + b, f, v, p) for b, f, v, p in ((.5, 1460, .5, .6), (1.25, 980, .65, -.6), (2.75, 1460, .45, .3), (3.5, 720, .6, -.2))[:: 1 if odd else 2]]
        # the growl
        if full:
            hi = 1 + .45 * ((bar % 16) / 16) + (.35 if d2 else 0)
            for b, n, l, r in RIFF[odd]: s.reese(q + b, n + (3 if (bar // 8) % 4 == 3 else 0), l * .94, 1, 260, 900 * hi, r)
        if bar < 16 and bar >= 8 or out: s.reese(q, D, 3.9, .7, 160, 260 + 40 * (bar % 8), 1)
        ch = [[62, 65, 69, 72], [58, 62, 65, 69], [55, 58, 62, 69], [57, 62, 65, 69]][(bar // 2) % 4]
        if full: [s.stab(q + b, ch, .22, 1.0, 2400 + 70 * (bar % 16), .3, .5, 12) for b in ((.75, 1.5, 3.25) if odd else (.75, 2.25))]
        if brk or bld or bar < 8: (bar % 2 == 0) and s.pad(q, [ch[0] - 12] + ch, 8, 1.2 if not bar < 8 else .8, 350 + 60 * (bar % 24), 900 + 90 * (bar % 24), 1.4, .6)
        hk = HOOK[bar % 4]
        if brk or bld or bar < 16: [s.pluck(q + b, n + 12, .8 + .02 * (bar % 24), 600 + (90 * (bar - 48) if brk or bld else 60 * bar), .3 * (-1) ** i, 7, .5, .6) for i, (b, n) in enumerate(hk)]
        if d1 and bar < 32: [s.pluck(q + b, n + 12, .85, 1500 + 60 * (bar - 16), .35 * (-1) ** i, 9, .35, .6) for i, (b, n) in enumerate(hk)]
        if (d1 and bar >= 32) or d2: [s.lead(q + b, n + 12, .55 if b != 3 else .9, .72 if d1 else .85, n + 10, 3600, .25, .35) for b, n in hk]
        if d2 and bar >= 88: [s.pluck(q + z * .25, (ch * 2)[(z * 3) % 7] + 12 + 12 * (z % 5 == 4), .6, 2800, .5 * np.sin(z * 2.1), 15) for z in range(16)]
        if bld and bar < 68: [s.snare(q + b, .45 + .1 * (bar - 64)) for b in (0, 1, 2, 3)]
        if 68 <= bar < 71: [s.snare(q + b * .5, .55 + .03 * b) for b in range(8)]
        if bar == 71: [s.snare(q + b * .25, .5 + .03 * b) for b in range(12)]
        if d1 and last: [s.snare(q + 3 + z * .25, .5 + .12 * z) for z in range(4)]
    for b in (16, 32, 72, 88): s.crash(b * 4); s.boom(b * 4, .8)
    for b in (48, 104): s.crash(b * 4, .8); s.boom(b * 4)
    for b, l in ((12, 16), (28, 16), (44, 16), (60, 48), (84, 16)): s.rise(b * 4, l)
    s.siren(66 * 4, 23, 50, 74, .8); [s.reverse(b * 4 - 4, 4) for b in (16, 32, 48, 72, 88, 104)]; s.done(16, 0, 'Breaker', (.38, .5, 2.0, 1.))

if __name__ == '__main__':
    for n in sys.argv[1:] or ['redline', 'afterglow', 'breaker']: globals()[n]()
