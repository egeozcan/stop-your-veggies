"""Composes and renders the soundtrack. Usage: python3 tools/gen_music.py [track ...] -> public/music/*.mp3 + src/core/loops.js"""
import numpy as np, sys, os, re, subprocess, json
from scipy.signal import fftconvolve, lfilter, butter, sosfilt
from multiprocessing import Pool
SR = 44100; R = np.random.default_rng(7); PI2 = 2 * np.pi
MIN = [0, 2, 3, 5, 7, 8, 10]; MAJ = [0, 2, 4, 5, 7, 9, 11]; DOR = [0, 2, 3, 5, 7, 9, 10]; PHD = [0, 1, 4, 5, 7, 8, 10]; HAR = [0, 2, 3, 5, 7, 8, 11]; MIX = [0, 2, 4, 5, 7, 9, 10]; BLU = [0, 2, 3, 5, 7, 9, 10]
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def filt(x, f, kind='low', o=2): return sosfilt(butter(o, np.clip(f, 20, SR * .45) if np.isscalar(f) else [max(20, f[0]), min(SR * .45, f[1])], kind, fs=SR, output='sos'), x)
def adsr(n, a, d, s, r):
    a, d, r = int(a * SR) + 1, int(d * SR) + 1, int(r * SR) + 1; e = np.full(n + r, s); m = min(a, n); e[:m] = np.linspace(0, 1, a)[:m]
    if n > a: k = n - a; e[a:n] = s + (1 - s) * np.exp(-np.arange(k) / d * 3)
    e[n:] = e[n - 1] * np.exp(-np.arange(r) / r * 5) * np.linspace(1, 0, r); return e
def saw(f, n, ph=0): # band-limited-ish via polyBLEP
    dt = f / SR if np.isscalar(f) else f[:n] / SR; p = (ph + (np.arange(n) * dt if np.isscalar(dt) else np.cumsum(dt))) % 1; y = 2 * p - 1; d = np.broadcast_to(dt, (n,)); m = p < d; t = p[m] / d[m]; y[m] -= t + t - t * t - 1; m = p > 1 - d; t = (p[m] - 1) / d[m]; y[m] -= t * t + t + t + 1; return y
def sq(f, n, w=.5, ph=0): return (saw(f, n, ph) - saw(f, n, ph + w)) * .7
def vib(f, n, r=5.4, d=.006, dl=.18): t = np.arange(n) / SR; return f * (1 + d * np.sin(PI2 * r * t) * np.clip((t - dl) / .25, 0, 1))
sin = lambda f, n, ph=0: np.sin(PI2 * ((np.arange(n) / SR * f) if np.isscalar(f) else np.cumsum(f[:n]) / SR) + ph)
def fm(f, n, ratio, idx, dec): t = np.arange(n) / SR; return np.sin(PI2 * f * t + idx * np.exp(-t / dec) * np.sin(PI2 * f * ratio * t))
def pluck(f, n, br=.5, dec=.996): # Karplus-Strong
    per = SR / f - .5; N = max(2, int(per)); fr = per - N; b = R.uniform(-1, 1, N); b = filt(np.r_[b, b], 1200 + br * 7000)[N:]; x = np.zeros(n); x[:min(N, n)] = b[:min(N, n)]; a = np.zeros(N + 3); a[0] = 1; g = dec; a[N] = -g * .5 * (1 - fr); a[N + 1] = -g * .5; a[N + 2] = -g * .5 * fr; return lfilter([1], a, x)
def I(name, m, d, v):
    f = hz(m); n = int(d * SR)
    def E(a, dc, s, r): e = adsr(n, a, dc, s, r); return e, len(e)
    if name == 'lead': e, L = E(.008, .3, .65, .12); fr = vib(f, L); x = saw(fr, L) * .5 + saw(fr * 1.007, L, .3) * .4 + sq(fr * .5, L) * .28; return filt(x, 3600 + v * 2200) * e * .5
    if name == 'sqlead': e, L = E(.004, .2, .6, .08); fr = vib(f, L, 6, .007, .12); return filt(sq(fr, L, .3) + sq(fr * 1.004, L, .5) * .5, 5200) * e * .42
    if name == 'brass': e, L = E(.035, .25, .75, .12); x = sum(saw(f * k, L, i * .3) for i, k in enumerate((1, 1.005, .996))); t = np.arange(L) / SR; a = filt(x, 1100); b = filt(x, 4200); k = np.clip(np.minimum(t * 14, 1) * np.exp(-t * 1.6), 0, 1); return (a * (1 - k) + b * k) * e * .34
    if name == 'flute': e, L = E(.05, .3, .85, .12); fr = vib(f, L, 5, .008, .2); return (sin(fr, L) + sin(fr * 2, L) * .22 + sin(fr * 3, L) * .07 + filt(R.normal(0, 1, L), (f * .9, f * 2.4), 'band') * .22) * e * .5
    if name == 'whistle': e, L = E(.05, .3, .9, .1); fr = vib(f, L, 5.6, .012, .12) * (1 - .03 * np.exp(-np.arange(L) / SR * 26)); return (sin(fr, L) + filt(R.normal(0, 1, L), (f * .96, f * 1.05), 'band') * .5) * e * .5
    if name == 'strings': e, L = E(.09, .3, .85, .3); x = sum(saw(vib(f * k, L, 5 + i * .3, .003, 0), L, i * .21) for i, k in enumerate((1, 1.006, .994, 1.011))); return filt(x, 2600) * e * .2
    if name == 'pad': e, L = E(.35, .6, .85, .7); x = sum(saw(f * k, L, i * .23) for i, k in enumerate((1, 1.008, .992, .5))); return filt(x, 1100) * e * .17
    if name == 'choir': e, L = E(.25, .5, .9, .6); fr = vib(f, L, 4.6, .005, 0); x = saw(fr, L) + saw(fr * 1.006, L, .4) + saw(fr * .995, L, .7); return (filt(x, (560, 860), 'band') * 1.3 + filt(x, (1000, 1350), 'band') * .9 + filt(x, (2500, 3100), 'band') * .4) * e * .42
    if name == 'organ': e, L = E(.006, .1, .95, .06); t = np.arange(L) / SR; return sum(np.sin(PI2 * f * h * t) * a for h, a in ((.5, .5), (1, .8), (1.5, .35), (2, .5), (3, .22), (4, .18))) * (1 + .18 * np.sin(PI2 * 6.3 * t)) * e * .3
    if name == 'harpsi': e, L = E(.001, .5, .25, .15); return (pluck(f, L, 1, .9975) * .9 + pluck(f * 2.002, L, 1, .996) * .5) * e * .8
    if name == 'guitar': e, L = E(.001, .8, .5, .12); x = pluck(f, L, .85, .9985); return np.tanh(filt(x, 3600) * 2.4) * e * .5
    if name == 'dist': e, L = E(.003, .4, .8, .06); x = saw(f, L) + saw(f * 1.5, L, .3) * .8 + saw(f * 2.006, L, .6) * .5; return filt(np.tanh(filt(x, 2400) * 5), 3300) * e * .3
    if name == 'chug': e, L = E(.002, .07, .1, .03); x = saw(f, L) + saw(f * 1.5, L, .3) * .8; return filt(np.tanh(filt(x, 1500) * 6), 2300) * e * .42
    if name == 'rhodes': e, L = E(.002, .9, .25, .25); return (fm(f, L, 1, 1.3 * v, .5) + fm(f, L, 14, .35 * v, .06) * .3) * e * .5
    if name == 'vibes': e, L = E(.002, 1.0, .12, .5); t = np.arange(L) / SR; return (sin(f, L) + sin(f * 4, L) * .25 * np.exp(-t * 7)) * (1 + .25 * np.sin(PI2 * 5.2 * t)) * e * .55
    if name == 'bell': e, L = E(.001, .9, .1, .6); return fm(f, L, 3.5, 2.2 * v, .35) * e * .42
    if name == 'accord': e, L = E(.03, .2, .9, .06); return filt(sq(f, L, .4) + sq(f * 1.012, L, .4) * .8 + saw(f * 2, L) * .3, (250, 4200), 'band') * e * .33
    if name == 'arp': e, L = E(.002, .14, .15, .1); return filt(saw(f, L) + sq(f * 1.004, L, .35) * .7, 3000) * e * .34
    if name == 'pizz': e, L = E(.001, .16, .05, .1); return (pluck(f, L, .35, .985) * 1.2 + sin(f, L) * .3) * e * .8
    if name == 'bass': e, L = E(.003, .25, .55, .05); x = saw(f, L) + sq(f, L, .5) * .6; return np.tanh((filt(x, 520) * 1.1 + filt(x, 1500) * .3 * np.exp(-np.arange(L) / SR * 9) + sin(f, L) * .8)) * e * .62
    if name == 'fmbass': e, L = E(.002, .2, .5, .04); return np.tanh((fm(f, L, 1, 3.2, .09) + sin(f, L) * .5) * 1.2) * e * .6
    if name == 'slap': e, L = E(.001, .3, .4, .04); return np.tanh((pluck(f, L, 1, .995) * 1.3 + sin(f, L) * .6 + fm(f, L, 2, 2.5, .03) * .4) * 1.3) * e * .6
    if name == 'upright': e, L = E(.006, .4, .3, .08); return (pluck(f, L, .25, .996) + sin(f, L) * .7) * e * .75
    if name == 'sub': e, L = E(.01, .3, .8, .1); return np.tanh((sin(f, L) + filt(saw(f, L), 200) * .5) * 1.4) * e * .6
    raise KeyError(name)
def drum(k):
    n = int(SR * dict(k=.4, K=.55, s=.32, c=.3, h=.06, o=.28, t=.42, T=.6, C=1.8, r=.35, b=.4, w=.09, m=.12, g=.5, x=.18)[k]); t = np.arange(n) / SR; N = R.normal(0, 1, n)
    if k in 'kK': f = 46 + 150 * np.exp(-t * 34); return np.tanh((np.sin(PI2 * np.cumsum(f) / SR) * np.exp(-t * (8 if k == 'k' else 5)) + filt(N, 3000, 'high') * np.exp(-t * 300) * .25) * 1.5) * .85
    if k == 's': return (np.sin(PI2 * np.cumsum(175 + 90 * np.exp(-t * 40)) / SR) * np.exp(-t * 20) * .7 + filt(N, (900, 9000), 'band') * np.exp(-t * 15) * .85) * .75
    if k == 'c': e = sum(np.where(t > d, np.exp(-(t - d) * (70 if d < .03 else 16)), 0) for d in (0, .011, .023, .034)); return filt(N, (900, 5000), 'band') * e * .5
    if k in 'ho': return filt(N, 7500, 'high') * np.exp(-t * (70 if k == 'h' else 13)) * .4
    if k in 'tT': f = (120 if k == 't' else 72) * (1 + .7 * np.exp(-t * 22)); return np.tanh(np.sin(PI2 * np.cumsum(f) / SR) * np.exp(-t * (8 if k == 't' else 6)) * 1.4 + filt(N, 900) * np.exp(-t * 40) * .3) * .7
    if k == 'C': return filt(N, 4200, 'high') * np.exp(-t * 2.6) * .42
    if k == 'r': return (filt(N, 6000, 'high') * .25 + sum(np.sin(PI2 * f * t) for f in (3170, 4410, 5230)) * .05) * np.exp(-t * 11) * .7
    if k == 'b': return filt(N, (1800, 7000), 'band') * np.minimum(t * 30, 1) * np.exp(-t * 14) * .35
    if k == 'w': return np.sin(PI2 * 1650 * t) * np.exp(-t * 70) * .5 + filt(N, (1500, 3000), 'band') * np.exp(-t * 90) * .3
    if k == 'm': return filt(N, 5000, 'high') * np.minimum(t * 40, 1) * np.exp(-t * 40) * .3
    if k == 'g': return sum(np.sin(PI2 * f * t) * a for f, a in ((562, 1), (845, .8), (1290, .4))) * np.exp(-t * 11) * .25
    if k == 'x': return np.tanh(filt(N, (300, 1400), 'band') * np.exp(-t * 22) * 4) * .5
_dc, _nc = {}, {}
def D(k):
    if k not in _dc: _dc[k] = drum(k)
    return _dc[k]
def note(i, m, d, v):
    q = (i, m, round(d, 3), round(v, 1))
    if q not in _nc: _nc[q] = I(i, m, max(.03, d), v)
    return _nc[q]
class Song:
    def __init__(s, bpm, key, scale, swing=0, beats=4, seed=1): s.bpm, s.key, s.sc, s.sw, s.bt = bpm, key, scale, swing, beats; s.st = 60 / bpm / 4; s.pos = 0; s.ev = []; s.kicks = []
    def deg(s, t, oc=0):
        m = re.match(r"([#b]?)(\d+)([',]*)", t); d = int(m[2]) - 1; return s.key + s.sc[d % 7] + 12 * (d // 7) + {'#': 1, 'b': -1, '': 0}[m[1]] + 12 * (m[3].count("'") - m[3].count(',')) + 12 * oc
    def chord(s, t):
        m = re.match(r"([#b]?\d)(.*)", t); r = s.deg(m[1]); q = m[2]; d = int(m[1][-1]) - 1; dia = [s.key + s.sc[(d + k) % 7] + 12 * ((d + k) // 7) for k in (0, 2, 4, 6, 8)]
        if q == '': return [r, r + dia[1] - dia[0], r + dia[2] - dia[0]]
        return [r + i for i in {'M': (0, 4, 7), 'm': (0, 3, 7), 's': (0, 5, 7), '7': (0, 4, 7, 10), 'm7': (0, 3, 7, 10), 'j7': (0, 4, 7, 11), 'm9': (0, 3, 10, 14), 'j9': (0, 4, 11, 14), 'd': (0, 3, 6), '5': (0, 7, 12), '9': (0, 4, 10, 14), 'h': (0, 3, 6, 10)}[q]]
    def t(s, step): return (step + (s.sw if step % 2 else 0)) * s.st
    def add(s, step, x, v, pan=0, rv=.15, dl=0, duck=0): s.ev.append((s.t(s.pos + step), x, v, pan, rv, dl, duck))
    def mel(s, inst, txt, oc=0, v=.5, pan=0, unit=2, rv=.22, dl=.25, start=0, gate=.95):
        tk = txt.replace('|', ' ').split(); i = 0
        while i < len(tk):
            L = 1
            while i + L < len(tk) and tk[i + L] == '_': L += 1
            if tk[i] not in '._':
                for k, p in enumerate(tk[i].split('+')): s.add(start + i * unit, note(inst, s.deg(p, oc), L * unit * s.st * gate, .8), v, pan, rv, dl)
            i += L
    def bass(s, inst, ch, pat, oc=-2, v=.6):
        n = s.bt * 4; pats = pat if isinstance(pat, list) else [pat]
        for b, c in enumerate(ch):
            C = s.chord(c); P = pats[b % len(pats)].replace(' ', ''); i = 0
            while i < n:
                L = 1
                while i + L < n and P[i + L] == '_': L += 1
                if P[i] not in '._': m = {'r': C[0], 'o': C[0] + 12, '5': C[2] if len(C) < 5 else C[0] + 7, '3': C[1], 'l': C[0] - 1, 'u': C[0] + 2, '7': C[0] + 10, 'f': C[2] - 12}[P[i]]; m += 12 * oc; m += 12 * (m < 27) - 12 * (m > 51); s.add(b * n + i, note(inst, m, L * s.st * .92, .8), v, 0, .02)
                i += L
    def pad(s, inst, ch, oc=0, v=.25, rv=.35, duck=.6, spread=.5):
        n = s.bt * 4
        for b, c in enumerate(ch):
            if b and ch[b - 1] == c and inst in ('pad', 'choir'): pass
            for k, m in enumerate(s.chord(c)): m += 12 * oc; m -= 12 * (m > s.key + 14 + 12 * oc); s.add(b * n, note(inst, m, n * s.st, .7), v, (k - 1) * spread, rv, 0, duck)
    def stab(s, inst, ch, pat, oc=0, v=.3, L=1.6, pan=0, rv=.15, dl=0):
        n = s.bt * 4; pats = pat if isinstance(pat, list) else [pat]
        for b, c in enumerate(ch):
            P = pats[b % len(pats)].replace(' ', '')
            for i in range(n):
                if P[i] in 'xX':
                    l = L if P[i] == 'x' else L * 2.4
                    for k, m in enumerate(s.chord(c)): m += 12 * oc; m -= 12 * (m > s.key + 15 + 12 * oc); s.add(b * n + i, note(inst, m, l * s.st, .8), v * (1 if P[i] == 'x' else 1.15), pan + (k - 1) * .15, rv, dl)
    def arp(s, inst, ch, pat, oc=0, v=.25, pan=.3, unit=1, dl=.3, L=1):
        n = s.bt * 4
        for b, c in enumerate(ch):
            C = s.chord(c); C = C + [x + 12 for x in C] + [C[0] + 24]
            for i in range(0, n, unit):
                p = pat[(i // unit) % len(pat)]
                if p != '.': s.add(b * n + i, note(inst, C[int(p)] + 12 * oc, unit * L * s.st, .7), v, pan * (1 if i // unit % 2 else -1), .2, dl)
    def dr(s, bars, v=1, /, **K):
        n = s.bt * 4
        for k, P in K.items():
            P = P if isinstance(P, list) else [P]
            for b in range(bars):
                q = P[b % len(P)].replace(' ', '')
                for i in range(n):
                    c = q[i % len(q)]
                    if c != '.': a = {'x': .8, 'X': 1, 'o': .45, '-': .25}[c]; s.add(b * n + i, D(k), a * v * dict(k=.8, K=.8, s=.62, c=.6, h=.45, o=.4, t=.6, T=.75, C=.5, r=.5, b=.5, w=.4, m=.5, g=.4, x=.6)[k], dict(h=.25, o=.25, t=-.3, r=-.3, w=.35, g=-.4, m=-.25).get(k, 0), dict(s=.12, c=.2, T=.3, t=.2, C=.3).get(k, .03)); (s.kicks.append(s.t(s.pos + b * n + i)) if k in 'kK' else 0)
    def crash(s, v=1): s.add(0, D('C'), .5 * v, .2, .3)
    def fill(s, bar, pat='s'): # drum fill in last beat(s) of given bar
        n = s.bt * 4; b = bar * n + n - 8
        for i, c in enumerate('s.sts.TT' if pat == 's' else 'ssssttTT'):
            if c != '.': s.add(b + i, D(c), .5 + i * .04, (i - 4) * .1, .1)
    def go(s, bars): s.pos += bars * s.bt * 4
    def render(s, name, rvt=1.9, dlt=3, master=1.0):
        T = s.pos * s.st; N = int(T * SR); X = N + SR * 6; dry = np.zeros((2, X)); rv = np.zeros((2, X)); dl = np.zeros((2, X)); dk = np.zeros((2, X)); env = np.ones(X)
        for k in s.kicks: i = int(k * SR); m = min(X - i, int(.28 * SR)); env[i:i + m] = np.minimum(env[i:i + m], 1 - .75 * np.exp(-np.arange(m) / SR * 13))
        for t, x, v, pan, r, d, du in s.ev:
            i = int(t * SR); L = min(len(x), X - i); pan = np.clip(pan, -1, 1); g = (np.cos((pan + 1) * np.pi / 4) * 1.2 * v, np.sin((pan + 1) * np.pi / 4) * 1.2 * v)
            for c in (0, 1): y = x[:L] * g[c]; (dk if du else dry)[c, i:i + L] += y; rv[c, i:i + L] += y * r; (dl.__setitem__((c, slice(i, i + L)), dl[c, i:i + L] + y * d) if d else 0)
        dry += dk * (.35 + .65 * env)
        q = int(dlt * s.st * SR); out = np.zeros_like(dl); src = dl
        for k in range(5): z = np.zeros_like(dl); z[:, q * (k + 1):] = src[:, :X - q * (k + 1)] * (.42 ** k) * .55; out += z[::-1] if k % 2 else z
        rv += out * .25; n = int(rvt * SR); t = np.arange(n) / SR; ir = [filt(R.normal(0, 1, n), 5200) * np.exp(-t * 6.9 / rvt) * np.minimum(1, t * 90) * .05 for _ in (0, 1)]; wet = np.stack([fftconvolve(filt(rv[c], 180, 'high'), ir[c])[:X] for c in (0, 1)])
        y = dry + out + wet; loop = y[:, :N].copy(); tail = y[:, N:]; loop[:, :tail.shape[1]] += tail[:, :min(tail.shape[1], N)]
        loop = np.stack([filt(c, 32, 'high') + filt(c, 3200, 'high') * .7 - filt(c, 95) * .25 for c in np.tile(loop, 2)])[:, N:]; rms = np.sqrt(np.mean(loop ** 2)); loop *= .17 / rms * master; loop = np.tanh(loop * 1.15) / np.tanh(1.15) * .92; P = int(.5 * SR); full = np.concatenate([loop[:, -P:], loop, loop[:, :P]], 1)
        os.makedirs('public/music', exist_ok=True); p = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '104k', f'public/music/{name}.mp3'], stdin=subprocess.PIPE); p.communicate((np.clip(full.T, -1, 1) * 32000).astype('<i2').tobytes()); return name, [.5, round(.5 + N / SR, 5)], T

# Main theme, eight bars. Everything else quotes it.
TH = "1 _ _ 5 _ _ 4 3 | 4 _ 3 _ 1 _ _ _ | 3 _ _ 7 _ _ 6 5 | 5 _ _ _ 4 _ 2 _ | 1 _ _ 5 _ _ 4 3 | 4 _ 5 _ 6 _ 8 _ | 8 _ 7 _ 6 _ 4 _ | 5 _ _ _ #7, _ _ _"
THC = ['1', '6', '3', '7', '1', '6', '4', '5M']
LUL = "5 _ 3 _ _ _ | 4 _ 2 _ _ _ | 3 _ 1 _ 2 3 | 2 _ _ _ _ _ | 5 _ 3 _ _ _ | 4 _ 2 _ 6 _ | 5 _ 4 3 2 _ | 1 _ _ _ _ _" # the night waterer's lullaby (3/4)
def title():
    s = Song(126, 57, MIN); a = ['1', '1', '6', '7']
    s.pad('pad', a, 0, .3); s.arp('arp', a, '0123421034542321', 0, .24); s.mel('choir', '1 _ _ _ _ _ _ _ 5 _ _ _ _ _ _ _ 4 _ _ _ _ _ 3 _ 2 _ _ _ _ _ _ _', 0, .4, 0, 2); s.dr(4, .7, T='x.....x.x.......', h='x.x.x.x.x.x.x.x.'); s.fill(3, 't'); s.go(4)
    for r in range(2):
        s.crash(); s.mel('lead', TH, 1, .5); s.mel('brass', TH, 0, .34, -.2) if r else None; s.bass('bass', THC, 'r.rr.r.rr.rr.ro.'); s.pad('strings', THC, 0, .34); s.arp('arp', THC, '02413042', 1, .14, .5); s.dr(8, 1, k='x.....x.x..x....', s='....X.......X...', h='x-x-x-x-x-x-x-x-', o='..............x.'); s.fill(3); s.fill(7, 't'); s.go(8)
    b = ['6', '7', '1', '1', '6', '7', '3', '5M']; s.crash(); s.mel('brass', "6 _ 5 6 8 _ _ _ | 7 _ 5 7 9 _ _ _ | 8 _ 7 8 10 _ 9 8 | 8 _ _ _ 5 _ _ _ | 6 _ 5 6 8 _ _ _ | 7 _ 8 9 11 _ _ _ | 10 _ 9 _ 7 _ 5 _ | 9 _ _ _ #7 _ _ _", 0, .48); s.bass('bass', b, 'r..r..r.r..r..o.'); s.pad('choir', b, 0, .3); s.stab('dist', b, 'x..x..x.x..x..x.', -1, .17, 1.4); s.dr(8, 1, k='x..x..x.x..x..x.', s='....X.......X..o', r='x.x.x.x.x.x.x.x.'); s.fill(7, 't'); s.go(8)
    s.crash(); s.mel('lead', TH, 1, .46); s.mel('strings', "5 _ _ _ _ _ _ _ 6 _ _ _ _ _ _ _ 7 _ _ _ _ _ _ _ 7 _ _ _ _ _ _ _ 8 _ _ _ _ _ _ _ 8 _ _ _ _ _ _ _ 6 _ _ _ _ _ _ _ 8 _ _ _ #7 _ _ _", 1, .3, .3); s.mel('brass', TH, 0, .36, -.2); s.bass('bass', THC, 'rrrorrrorrrorror'); s.pad('pad', THC, 0, .3); s.dr(8, 1, k='x...x...x...x.x.', s='....X..o.o..X...', o='..x...x...x...x.', h='x.xxx.xxx.xxx.xx'); s.fill(3); s.fill(7, 't'); s.go(8)
    return s.render('title')
def hangar():
    s = Song(92, 57, DOR, .28); a = ['1m9', '4', '1m9', '4', '6h', '2', '5m7', '57'] ; a = ['1m9', '47', '1m9', '47', 'b7j9', 'b3j9', '5m7', '57']; a = ['1m9', '47', '1m9', '47', '7j9', '3j9', '2m7', '57']
    BP = ['r_...r..5_..r.o.', 'r_...r..5_..l...']; dr = dict(k='x.....x...x.....', w='x..x..x...x..x..', m='x.xxx.xxx.xxx.xx')
    s.pad('rhodes', a, 0, .34, .3, 0, .4); s.bass('upright', a, BP, -2, .62); s.dr(8, .8, **dr); s.go(8)
    m = "1 _ _ 5 _ _ 4 3 | 4 _ 3 _ 1 _ _ _ | . . 1 3 5 _ 4 3 | 4 _ 6 _ 5 _ _ _ | 7 _ _ 6 5 _ 4 _ | 5 _ _ 3 _ _ 2 1 | 2 _ 4 _ 6 _ b8 _ | #7 _ _ _ . . . . "
    s.mel('vibes', m, 1, .44, .15); s.stab('rhodes', a, 'x..x..x....x..x.', 0, .26, 1.5); s.bass('upright', a, BP, -2, .62); s.dr(8, .9, **dr, b='....x.......x...'); s.go(8)
    b = ['4j9', '7', '3j9', '6h', '2h', '57', '1m9', '1m9']; b = ['4m9', '7', '3j9', '6h', '2m7', '57', '1m9', '1m9']; s.mel('flute', ". . 6 _ 5 _ 4 _ | 4 _ _ _ 2 _ _ _ | . . 5 _ 4 _ 3 _ | 3 _ _ _ 1 _ _ _ | 2 _ 4 _ 6 _ 8 _ | 8 _ 7 _ #7 _ 9 _ | 8 _ _ _ _ _ _ _ | . . . . . . . .", 1, .4, -.15); s.pad('rhodes', b, 0, .32, .3, 0, .4); s.pad('pad', b, 0, .13); s.bass('upright', b, 'r_...5..r_..5.r.', -2, .62); s.dr(8, .9, **dr, b='....x.......x...'); s.go(8)
    s.mel('vibes', m, 1, .4, .15); s.mel('flute', "5 _ _ _ _ _ _ _ 6 _ _ _ _ _ _ _ 5 _ _ _ _ _ _ _ 6 _ _ _ _ _ _ _ 9 _ _ _ _ _ _ _ 7 _ _ _ _ _ _ _ 6 _ _ _ _ _ _ _ #7 _ _ _ _ _ _ _", 0, .3, -.2); s.stab('rhodes', a, 'x..x..x....x..x.', 0, .26, 1.5); s.bass('upright', a, BP, -2, .62); s.dr(8, .9, **dr, b='....x.......x...'); s.go(8); return s.render('hangar', 1.4, 3, .72)
def boss():
    s = Song(164, 52, HAR); a = ['1', '1', '2M', '1', '1', '1', '6', '5M']; ch = 'x.xx.xx.x.xx.xxx'
    for r in range(2):
        s.crash(); s.stab('chug', [c[0] + '5' if c != '2M' else 'b25' for c in a], ch, -1, .5, .9); s.bass('bass', ['1', '1', 'b2M', '1', '1', '1', '6', '5M'], 'rrrrrrrrrrrrrrrr', -2, .5); s.dr(8, 1, k='x.xx..x.x.xx..x.', s='....X.......X...', h='x.x.x.x.x.x.x.x.'); s.fill(3); s.fill(7, 't')
        if r: s.mel('brass', "1 _ . 1 b2 _ 1 _ | 3 _ _ _ 1 _ _ _ | b2 _ _ _ 4 _ b2 _ | 1 _ _ _ _ _ _ _ | 1 _ . 1 b2 _ 1 _ | 5 _ _ _ 3 _ _ _ | 6 _ 5 _ 4 _ 3 _ | #3 _ _ _ 5 _ 7 _", 1, .5)
        s.go(8)
    b = ['1', '7M', '6', '5M', '4', '1', 'b2M', '5M']; b[1] = 'b7M'; s.crash(); s.mel('lead', "8 _ 7 8 5 _ 3 _ | b7 _ 5 b7 4 _ 2 _ | 6 _ 5 6 3 _ 1 _ | 5 _ _ _ 7 _ _ _ | 4 5 6 8 _ 6 _ 4 | 3 4 5 8 _ 5 _ 3 | b2 _ 4 _ 6 _ b9 _ | 7 _ _ _ _ _ _ _", 1, .5); s.stab('dist', [c[:-1] + '5' if c[-1] == 'M' else c + '5' for c in b], 'X.....x.X.....x.', -1, .22, 2.4); s.arp('arp', b, '0123432101234543', 1, .17); s.bass('bass', b, 'r.rrr.rrr.rrr.rr', -2, .55); s.pad('choir', b, 0, .26); s.dr(8, 1, k='xxx.xxx.xxx.xxx.', s='....X.......X...', r='x.x.x.x.x.x.x.x.'); s.fill(3); s.fill(7, 't'); s.go(8)
    c = ['1', '1', 'b2M', 'b2M', '1', '1', '4', '5M']; s.crash(); s.mel('strings', "1 2 3 1 2 3 5 3 | 1 2 3 1 2 3 5 8 | b2 4 6 4 b2 4 6 b9 | 6 4 b2 4 6 _ _ _ | 1 2 3 1 2 3 5 3 | 1 2 3 5 8 7 5 3 | 4 6 8 6 4 6 8 11 | 7 _ _ _ 9 _ _ _", 1, .42); s.mel('brass', "1 _ _ _ _ _ 5 _ | 3 _ _ _ _ _ _ _ | b2 _ _ _ _ _ 6 _ | 4 _ _ _ _ _ _ _ | 1 _ _ _ _ _ 5 _ | 3 _ _ _ 5 _ _ _ | 4 _ _ _ 6 _ _ _ | 5 _ _ _ 7 _ _ _", 0, .44, -.2); s.bass('sub', c, 'r.......r...r.r.', -2, .7); s.dr(8, 1, T='X..x..x.X..x..xx', k='x.......x.......', h='x.x.x.x.x.x.x.x.'); s.fill(7, 't'); s.go(8)
    TB = TH.replace('#7,', '7,'); s.crash(); s.mel('lead', TB, 2, .4); s.mel('brass', TB, 1, .36, -.2); T = ['1', '6', '3m', 'b7M', '1', '6', '4', '5M']; T[2] = '3M'; T[2] = '1'; s.stab('chug', ['15', '65', '35', 'b75', '15', '65', '45', '55'], ch, -1, .45, .9); s.bass('bass', ['1', '6', '3', 'b7M', '1', '6', '4', '5M'], 'rrrrrrrrrrrrrrrr', -2, .5); s.dr(8, 1, k='x.xx..x.x.xx..x.', s='....X.......X..o', o='x...x...x...x...'); s.fill(3); s.fill(7, 't'); s.go(8); return s.render('boss', 1.2)
def veg(): # field march with fuzz
    s = Song(138, 60, MIX); a = ['1', '1', '7', '4', '1', '1', '7', '4']; MR = dict(k='x...x...x...x...', s='..xx.xx...xx.xxx', h='x.x.x.x.x.x.x.x.')
    s.crash(); s.dr(4, .8, k='x...x...x...x...', s=['x.xxx.xxx.xxx.xx', 'x.xxx.xxxxx.x.x.']); s.mel('flute', "5 _ 5 6 5 3 1 3 | 5 _ 8 _ 5 _ _ _ | 4 _ 4 5 4 2 7, 2 | 4 _ 6 _ 5 _ _ _", 1, .42); s.bass('bass', ['1', '1', '7', '4'], 'r...5...r...5...'); s.go(4)
    m = "1 _ 1 2 3 _ 5 _ | 5 _ 6 5 3 _ 1 _ | 2 _ 2 3 4 _ 2 _ | 4 _ 3 2 1 _ _ _ | 1 _ 1 2 3 _ 5 _ | 8 _ 7 6 5 _ 3 _ | 4 _ 2 _ 7, _ 2 _ | 1 _ _ _ 6 _ _ _"
    for r in range(2): s.crash(); s.mel('brass', m, 1 if r else 0, .5); (s.mel('flute', m, 2, .26, .3) if r else 0); s.stab('dist', [c + '5' for c in a], '..x...x...x...x.', 0, .16, 1.3, .3); s.bass('bass', a, 'r.r.5.r.r.r.5.u.'); s.dr(8, 1, k='x...x...x...x.x.', s='....X..o....X.oo', h='x.xxx.xxx.xxx.xx'); s.fill(3); s.fill(7, 't'); s.go(8)
    b = ['6', '4', '1', '5', '6', '4', '2', '5']; s.crash(); s.mel('lead', "6 _ _ 8 _ _ 10 _ | 11 _ 10 _ 8 _ 6 _ | 5 _ _ 8 _ _ 10 _ | 9 _ _ _ 5 _ _ _ | 6 _ _ 8 _ _ 10 _ | 11 _ 10 _ 11 _ 13 _ | 12 _ 11 _ 10 _ 9 _ | 9 _ _ _ _ _ _ _", 0, .48); s.arp('arp', b, '02142412', 1, .18); s.bass('bass', b, 'r..r..r.r..r..5.'); s.pad('strings', b, 0, .3); s.dr(8, 1, k='x..x..x.x..x..x.', s='....X.......X...', r='x.x.x.x.x.x.x.x.'); s.fill(7, 't'); s.go(8)
    s.crash(); s.mel('sqlead', "5 5 6 5 3 1 3 5 | 8 _ 5 _ 3 _ 1 _ | 4 4 5 4 2 7, 2 4 | 7 _ 6 _ 4 _ 2 _ | 5 5 6 5 3 1 3 5 | 8 9 10 9 8 _ 5 _ | 7 _ 7 8 9 _ 7 _ | 8 _ _ _ . . . .", 1, .42); s.mel('brass', m, 0, .3, -.3); s.stab('dist', [c + '5' for c in a], 'x.xx..x.x.xx..x.', 0, .17, 1.2); s.bass('bass', a, 'rrorrrorrrorrror'); s.dr(8, 1, k='x...x...x...x...', s='....X.......X.xx', o='..x...x...x...x.', h='x.xxx.xxx.xxx.xx'); s.fill(3); s.fill(7, 't'); s.go(8); return s.render('veg', 1.3)
def wood(): # celtic minor with big drums
    s = Song(120, 50, DOR); a = ['1', '7', '4', '1', '1', '7', '4', '5m']; m = "1 _ 5 4 5 _ 8 _ | 7 _ 5 4 2 _ _ _ | 4 _ 6 5 4 _ 3 2 | 1 _ _ 2 3 _ _ _ | 1 _ 5 4 5 _ 8 _ | 7 _ 8 9 7 _ 5 _ | 6 _ 5 4 3 _ 2 _ | 1 _ _ _ 5, _ _ _"; DK = dict(T='X..x..x.X..xx.x.', t='....x.......x..x', m='x.x.x.x.x.x.x.x.')
    s.pad('strings', ['1', '1', '7', '4'], 0, .3); s.arp('pizz', ['1', '1', '7', '4'], '0213', 1, .32, .3, 2); s.dr(4, .8, T='X.....x.X.....x.'); s.go(4)
    s.mel('flute', m, 2, .46); s.arp('pizz', a, '02132413', 1, .26, .4, 1); s.bass('upright', a, 'r.....r.5.....r.', -1, .6); s.pad('strings', a, 0, .24); s.dr(8, .9, **DK); s.fill(7, 't'); s.go(8)
    s.crash(); s.mel('strings', m, 1, .5); s.mel('flute', m, 2, .3, .2); s.stab('guitar', a, 'x..x..x.x..x..x.', 1, .2, 1.5, -.3); s.bass('bass', a, 'r..r..r.r..r..5.', -1); s.dr(8, 1, **DK, k='x.....x.x.......', s='....X.......X...'); s.fill(3); s.fill(7, 't'); s.go(8)
    b = ['3', '7', '1', '5m', '3', '7', '4', '4']; s.mel('choir', "5 _ _ _ _ _ 7 _ | 6 _ _ _ 4 _ _ _ | 5 _ _ _ _ _ 3 _ | 4 _ _ _ 2 _ _ _ | 5 _ _ _ _ _ 7 _ | 9 _ _ _ 7 _ _ _ | 8 _ _ _ 6 _ _ _ | 8 _ _ _ _ _ _ _", 1, .5); s.mel('flute', ". . 7 8 7 5 3 5 | . . 4 5 4 2 7, 2 | . . 3 5 8 5 3 1 | . . 5 6 7 _ 9 _ | . . 7 8 7 5 3 5 | . . 9 11 9 7 4 7 | . . 8 6 4 6 8 11 | 10 _ 9 _ 8 _ 6 _", 2, .3, .3); s.bass('sub', b, 'r_______r___r___', -1, .6); s.pad('strings', b, 0, .3); s.dr(8, 1, T='X.......x..x....', m='x...x...x...x...'); s.fill(7, 't'); s.go(8)
    s.crash(); s.mel('brass', m, 1, .42); s.mel('lead', m, 2, .28, .2); s.stab('dist', [c[0] + '5' for c in a], 'x..x..x.x..x..x.', 1, .15, 1.4); s.bass('bass', a, 'r.rrr.rrr.rrr.rr', -1); s.pad('strings', a, 0, .26); s.dr(8, 1, **DK, k='x...x...x...x...', s='....X.......X..o'); s.fill(3); s.fill(7, 't'); s.go(8); return s.render('wood', 2.6)
def thorn(): # spaghetti western gallop
    s = Song(148, 52, HAR); a = ['1', '1', 'b7M', 'b7M', '6', '6', '5M', '5M']; g = 'x.xxx.xxx.xxx.xx'; GD = dict(k='x...x...x...x...', s='..xx..xx..xx..xx', w='x.......x.......')
    s.mel('guitar', "1 _ _ _ 5 _ _ _ | b7 _ _ _ _ _ _ _ | 6 _ _ _ 5 _ 3 _ | #3 _ _ _ _ _ _ _", 1, .6, 0, 2, .5, .5); s.dr(4, .7, **GD); s.stab('guitar', ['1', '1', '6', '5M'], g, 1, .1, .8, .3); s.go(4)
    m = "1 _ 5 _ _ _ 4 3 | 4 _ 3 _ 1 _ _ _ | b7, _ 4 _ _ _ 3 2 | 3 _ 2 _ b7, _ _ _ | 6, _ 3 _ _ _ 4 5 | 6 _ 5 _ 4 _ 3 _ | #3 _ _ _ 2 _ 1 _ | 7, _ _ _ _ _ _ _"
    s.mel('whistle', m, 3, .5, 0, 2, .45, .35); s.stab('guitar', a, g, 1, .13, .8, .3); s.bass('upright', a, 'r...5...r...5.r.', -1, .65); s.dr(8, .9, **GD); s.fill(7); s.go(8)
    s.crash(); s.mel('guitar', m, 2, .62, -.15, 2, .35, .4); s.mel('choir', "5 _ _ _ _ _ _ _ 3 _ _ _ _ _ _ _ 4 _ _ _ _ _ _ _ 2 _ _ _ _ _ _ _ 3 _ _ _ _ _ _ _ 6 _ _ _ _ _ _ _ 5 _ _ _ _ _ _ _ #3 _ _ _ _ _ _ _", 1, .36); s.stab('guitar', a, g, 1, .12, .8, .3); s.bass('bass', a, 'r..rr..rr..rr..r', -1); s.dr(8, 1, **GD, h='x.x.x.x.x.x.x.x.'); s.fill(3); s.fill(7, 't'); s.go(8)
    b = ['4', '1', '6', '3M', '4', '1', '5M', '5M']; b[3] = 'b3M' if 0 else '1'; s.crash(); s.mel('brass', "4 _ 4 5 6 _ 8 _ | 5 _ _ _ 3 _ 1 _ | 6 _ 6 5 6 _ 8 _ | 5 _ _ _ _ _ _ _ | 4 _ 4 5 6 _ 8 _ | 10 _ 9 _ 8 _ 5 _ | 7 _ _ _ 9 _ _ _ | 7 _ _ _ 5 _ _ _", 1, .5); s.stab('dist', [c[0] + '5' for c in b], 'X..xx..xX..xx..x', 0, .17, 1.1); s.bass('bass', b, 'r..rr..rr..rr..r', -1); s.pad('strings', b, 1, .26); s.dr(8, 1, k='x..xx..xx..xx..x', s='....X.......X...', r='x.x.x.x.x.x.x.x.', g='x...............'); s.fill(3); s.fill(7, 't'); s.go(8)
    s.crash(); s.mel('whistle', m, 3, .36, .2, 2, .45, .35); s.mel('lead', m, 2, .42); s.stab('dist', [c.replace('M', '') + '5' for c in a], 'x..xx..xx..xx..x', 0, .15, 1.1); s.bass('bass', a, 'r..rr..rr..rr..r', -1); s.dr(8, 1, **GD, o='..x...x...x...x.'); s.fill(3); s.fill(7, 't'); s.go(8); return s.render('thorn', 2.4, 3)
def wet(): # swamp funk
    s = Song(104, 52, BLU, .22); a = ['17', '17', '47', '17', '17', '17', '57', '47']; bp = ['r..r..o.r.7.o.l.', 'r..r..o...7.5.u.']; DR = dict(k='x..x..x...x..x..', s='....X..o.o..X...', h='xxxxxxxxxxxxxxxx', w='..x..x....x..x..')
    s.bass('slap', ['17'] * 4, bp, -1, .7); s.dr(4, .9, **DR); s.stab('organ', ['17'] * 4, '......x.......x.', 1, .12, 1.4, .3); s.go(4)
    m = ". . 1 3 _ 1 b3 1 | 5 _ b5 4 b3 _ 1 _ | . . 4 6 _ 4 b7 6 | 5 _ _ b3 _ _ 1 _ | . . 1 3 _ 1 b3 1 | 8 _ b7 5 _ 4 b3 _ | 2 _ 5 _ 7 _ 9 _ | 8 _ b7 _ 6 _ 4 _".replace('b7', '7').replace('b3', '3').replace('3 _ 1 3 1', '3 _ 1 3 1')
    s.mel('organ', m, 2, .4, -.1); s.bass('slap', a, bp, -1, .7); s.stab('guitar', a, '....x..x....x.x.', 1, .15, .7, .35); s.dr(8, 1, **DR); s.fill(7); s.go(8)
    s.crash(); s.mel('brass', "1 . 1 . 3 _ . 1 | . . 5 _ 4 3 1 . | 4 . 4 . 6 _ . 4 | . . 8 _ 7 5 3 . | 1 . 1 . 3 _ . 1 | 5 _ b5 _ 4 _ 3 _ | 2 . 2 . 5 _ 7 _ | 9 _ 8 _ 6 _ 4 _", 1, .46); s.bass('slap', a, bp, -1, .7); s.stab('organ', a, 'x..x..x....x..x.', 1, .13, 1.2, .3); s.dr(8, 1, **DR, o='..............x.'); s.fill(3); s.fill(7, 't'); s.go(8)
    b = ['6j7', '6j7', '57', '57', '47', '47', '57', '57']; b[0] = b[1] = 'b6j7'; s.mel('flute', "3 _ _ _ 5 _ 3 _ | 1 _ _ _ _ _ _ _ | 2 _ _ _ 5 _ 4 _ | 2 _ _ _ _ _ _ _ | 4 _ _ _ 6 _ 7 _ | 8 _ _ _ 6 _ 4 _ | 5 _ _ _ 7 _ 9 _ | #7 _ _ _ _ _ _ _", 2, .44, .15); s.pad('rhodes', b, 1, .3, .3, 0); s.bass('fmbass', b, 'r.....r...r.....', -1, .6); s.dr(8, .9, k='x.........x.....', c='........X.......', h='x.xxx.xxx.xxx.xx', w='..x..x....x..x..'); s.fill(7, 't'); s.go(8)
    s.crash(); s.mel('lead', m, 2, .4, -.1); s.mel('organ', m, 1, .28, .2); s.bass('slap', a, bp, -1, .72); s.stab('dist', [c[0] + '5' for c in a], 'x.....x...x..x..', 0, .14, 1.2); s.dr(8, 1.05, **DR, o='..x...x...x...x.'); s.fill(3); s.fill(7, 't'); s.go(8); return s.render('wet', 1.5)
def rot(): # noir waltz-time racket, 6/8 feel as 12 steps -> 3 beats
    s = Song(126, 50, HAR, 0, 3); a = ['1', '1', '4', '1', '6', 'b2M', '5M', '5M']; OOM = dict(k='x...........', c='....x...x...', h='x.x.x.x.x.x.')
    s.bass('upright', a, 'r_..........', -1, .7); s.stab('pizz', a, '....x...x...', 1, .3, 1); s.dr(8, .7, k='x...........', w='....x...x...'); s.go(8)
    m = "5 _ #4 5 8 _ | 7 _ 5 _ 3 _ | 4 _ 3 4 6 _ | 5 _ 3 _ 1 _ | 3 _ 6 _ 8 _ | b9 _ 8 _ 6 _ | 7 _ 5 _ 2 _ | 5 _ _ _ _ _ | 5 _ #4 5 8 _ | 10 _ 9 _ 8 _ | 11 _ 10 9 8 _ | 8 _ 5 _ 3 _ | 6 _ 5 6 8 _ | b9 _ 8 _ 6 _ | 7 _ 9 _ 7 _ | 8 _ _ _ _ _"; a2 = a + ['1', '1', '4', '1', '6', 'b2M', '5M', '1']
    s.mel('accord', m, 1, .5); s.bass('upright', a2, ['r_......5_..', 'r_......f_..'], -1, .7); s.stab('guitar', a2, '....x...x...', 1, .2, 1, .3); s.dr(16, .9, **OOM); s.fill(15); s.go(16)
    b = ['6', '6', '3M', '3M', 'b2M', 'b2M', '5M', '5M']; b[2] = b[3] = '1'; s.mel('choir', "8 _ _ _ _ _ | 6 _ _ _ 5 _ | 5 _ _ _ _ _ | 3 _ _ _ _ _ | 4 _ _ _ _ _ | 6 _ _ _ b9 _ | 7 _ _ _ _ _ | 9 _ _ _ 7 _", 1, .5); s.arp('vibes', b, '012343', 1, .24, .4, 2); s.bass('sub', b, 'r_______r___', -1, .6); s.dr(8, .9, K='x.......x...', x='....x.......', h='x.xxx.x.xxx.'); s.fill(7, 't'); s.go(8)
    s.crash(); s.mel('lead', m, 1, .4); s.mel('accord', m, 2, .26, .3); s.stab('dist', [c.replace('M', '') + '5' for c in a2], 'x...x...x.x.', 0, .16, 1.2); s.bass('bass', a2, 'r.r.r.r.5.r.', -1); s.dr(16, 1, k='x.....x.....', s='....X...X...', r='x.x.x.x.x.x.'); s.fill(7); s.fill(15, 't'); s.go(16); return s.render('rot', 2.0, 2)
def flower(): # baroque breakbeat
    s = Song(140, 57, HAR); a = ['1', '4', 'b7M', '3', '6', '2d', '5M', '1']; a[3] = 'b3M' if 0 else '3M'; a[3] = '1'; a = ['1', '4', 'b7M', 'b3M', '6', '2d', '5M', '1']; a[3] = '3'; BR = dict(k=['x.x.......xx....', 'x.x.......x..x..'], s='....X..o.o..X..o', h='x.x.x.x.x.x.x.x.')
    fig = "1 5 3 5 8 5 3 5 | 4 8 6 8 11 8 6 8 | b7, 4 2 4 b7 4 2 4 | 3 5 8 5 10 8 5 3 | 6, 3 1 3 6 3 1 3 | 2 6 4 6 9 6 4 2 | 5, 2 7, 2 5 7 9 7 | 8 5 3 5 1 _ _ _"
    s.mel('harpsi', fig, 1, .55, .1, 2, .3, .1); s.mel('strings', "1 _ _ _ _ _ _ _ 4 _ _ _ _ _ _ _ b7, _ _ _ _ _ _ _ 3 _ _ _ _ _ _ _ 6, _ _ _ _ _ _ _ 2 _ _ _ _ _ _ _ 5, _ _ _ _ _ _ _ 1 _ _ _ _ _ _ _", 0, .3); s.go(8)
    m = "8 _ 7 8 9 _ 5 _ | 11 _ 10 11 8 _ 6 _ | 9 _ 8 9 b7 _ 4 _ | 10 _ _ 9 8 _ 5 _ | 6 7 8 9 10 _ 8 _ | 9 8 7 8 9 _ 11 _ | 10 9 8 7 9 _ 7 _ | 8 _ _ _ 5 _ _ _"
    s.crash(); s.mel('harpsi', fig, 1, .42, .3, 2, .25, .1); s.mel('strings', m, 1, .5); s.bass('fmbass', a, 'r..r..r.r..r..5.'); s.dr(8, 1, **BR); s.fill(7); s.go(8)
    s.crash(); s.mel('sqlead', m, 1, .42); s.mel('harpsi', m, 2, .3, .3); s.mel('strings', "3 _ 2 3 5 _ 3 _ 6 _ 5 6 4 _ 1 _ 4 _ 3 4 2 _ b7, _ 5 _ _ 4 3 _ 1 _ 3 _ 5 _ 6 _ 5 _ 4 _ 2 _ 4 _ 6 _ 5 _ 4 _ 7 _ 5 _ 5 _ _ _ 3 _ _ _", 1, .3, -.3); s.bass('bass', a, 'r.rrr.rrr.rrr.rr'); s.dr(8, 1, **BR, o='..............x.'); s.fill(3); s.fill(7, 't'); s.go(8)
    b = ['6', '6', 'b7M', 'b7M', '3', '3', '5M', '5M']; s.mel('flute', "8 _ _ 10 _ _ 8 _ | 13 _ _ _ 12 _ 10 _ | 11 _ _ 9 _ _ b7 _ | 9 _ _ _ _ _ _ _ | 10 _ _ 12 _ _ 10 _ | 8 _ _ _ 10 _ 12 _ | 11 _ 9 _ 7 _ 9 _ | 7 _ _ _ _ _ _ _", 1, .46); s.arp('harpsi', b, '01234321', 1, .3, .3, 1, .15); s.bass('sub', b, 'r_____r_r_____5_'); s.pad('choir', b, 0, .26); s.dr(8, .9, k='x.....x...x.....', c='....x.......x...', h='x.xxx.xxx.xxx.xx'); s.fill(7, 't'); s.go(8)
    s.crash(); s.mel('brass', m, 0, .4, -.2); s.mel('lead', m, 1, .4); s.mel('harpsi', fig, 2, .3, .3, 2, .25, .1); s.stab('dist', ['15', '45', 'b75', '35', '65', '25', '55', '15'], 'x..x..x.x..x..x.', 0, .14, 1.3); s.bass('bass', a, 'r.rrr.rrr.rrr.rr'); s.dr(8, 1.05, **BR, o='x...x...x...x...'); s.fill(3); s.fill(7, 't'); s.go(8); return s.render('flower', 2.0)
def root(): # industrial descent
    s = Song(128, 50, PHD); a = ['1', '1', '2', '1', '1', '1', '2', '7m']; M = dict(k='x..x..x.x..x..x.', x='....X.......X..x', h='xxxxxxxxxxxxxxxx')
    s.bass('fmbass', ['1'] * 4, 'r.rr.rr.r.rr.rol', -1, .65); s.dr(4, .9, k='x...x...x...x...', g='..x..x....x.....'); s.pad('choir', ['1', '1', '2', '1'], 0, .24); s.go(4)
    m = "1 _ _ 2 1 _ 7, _ | 1 _ _ _ _ _ _ _ | 2 _ _ 3 4 _ 3 2 | 1 _ _ _ _ _ _ _ | 5 _ _ 6 5 _ 4 _ | 5 _ _ _ 3 _ 1 _ | 2 _ 4 _ 6 _ 5 4 | 2 _ _ _ 7, _ _ _"
    for r in range(2): s.crash(); s.mel('brass' if r else 'lead', m, 1, .46); s.bass('fmbass', a, 'r.rr.rr.r.rr.rol', -1, .65); s.stab('chug', [c.replace('m', '') + '5' for c in a], 'x..x..x.x..x..xx', 0, .36, .9); s.dr(8, 1, **M); (s.mel('strings', m, 2, .28, .3) if r else 0); s.fill(3); s.fill(7, 't'); s.go(8)
    b = ['4m', '1', '7m', '1', '4m', '6', '2', '2']; s.mel('choir', "4 _ _ _ 6 _ 4 _ | 3 _ _ _ _ _ _ _ | 2 _ _ _ 4 _ 2 _ | 1 _ _ _ _ _ _ _ | 4 _ _ _ 6 _ 8 _ | 8 _ _ _ 6 _ _ _ | 6 _ _ _ 4 _ _ _ | 2 _ _ _ _ _ _ _", 1, .52); s.arp('arp', b, '0312', 1, .22, .5); s.bass('sub', b, 'r.......r.....r.', -1, .65); s.dr(8, .9, T='X......x..x.....', g='....x.....x.....', h='x.x.x.x.x.x.x.x.'); s.fill(7, 't'); s.go(8)
    s.crash(); s.mel('lead', TH.replace('#7,', '7,'), 1, .44); s.stab('dist', ['15', '65', '15', '75', '15', '65', '45', '25'], 'x.xx.xx.x.xx.xx.', 0, .17, 1); s.bass('bass', ['1', '6', '1', '7m', '1', '6', '4m', '2'], 'rrrrrrrrrrrrrrrr', -1); s.pad('choir', ['1', '6', '1', '7m', '1', '6', '4m', '2'], 0, .26); s.dr(8, 1, k='x...x...x...x...', s='....X.......X...', **{'x': '..x..x....x..x..'}, o='..x...x...x...x.'); s.fill(3); s.fill(7, 't'); s.go(8); return s.render('root', 2.6)
def mother(): # the lullaby, then the storm
    s = Song(116, 57, MAJ, 0, 3); a = ['1', '5', '6m', '5', '1', '2m', '5', '1']; l2 = LUL
    s.mel('bell', l2, 1, .5, 0, 2, .5, .4); s.pad('pad', a, 0, .22, .4, 0); s.go(8)
    s.mel('choir', l2, 0, .5); s.mel('bell', "1 3 5 3 1 3 | 7, 2 5 2 7, 2 | 6, 1 3 1 6, 1 | 7, 2 5 2 7, 2 | 1 3 5 8 5 3 | 2 4 6 4 2 4 | 7, 2 4 5 4 2 | 1 3 5 8 _ _", 1, .3, .3, 2, .4); s.bass('sub', a, 'r_________..', -2, .5); s.dr(8, .7, T='x.......x...'); s.go(8)
    s.sc = HAR; b = ['1', '5M', '6', '5M', '1', '2d', '5M', '1']; mm = l2
    s.crash(); s.mel('brass', mm, 0, .48); s.mel('strings', mm, 1, .4); s.stab('dist', ['15', '55', '65', '55', '15', '25', '55', '15'], 'x.xx.xx.x.xx', -1, .19, 1); s.bass('bass', b, 'r.rrr.rrr.rr'); s.dr(8, 1, k='x..x..x..x..', s='....X...X...', h='x.x.x.x.x.x.'); s.fill(7, 't'); s.go(8)
    c = ['4', '1', '6', 'b7M', '4', 'b2M', '5M', '5M']; s.crash(); s.mel('choir', "8 _ _ _ 6 _ | 5 _ _ _ 3 _ | 6 _ _ _ 8 _ | b7 _ _ _ 9 _ | 11 _ 10 _ 8 _ | b9 _ 8 _ 6 _ | 7 _ _ _ _ _ | 9 _ _ _ 7 _", 1, .5); s.arp('arp', c, '012345432101', 1, .2, .5); s.bass('bass', c, 'r.rrr.rrr.rr'); s.pad('strings', c, 0, .3); s.dr(8, 1, k='x..x..x..x..', s='......X.....', r='x.x.x.x.x.x.', T='X.....x..x..'); s.fill(7, 't'); s.go(8)
    s.crash(); s.mel('lead', mm, 1, .46); s.mel('bell', mm, 2, .3, .3); s.mel('choir', "1 _ _ _ _ _ 2 _ _ _ _ _ 1 _ _ _ _ _ 7, _ _ _ _ _ 3 _ _ _ _ _ 4 _ _ _ _ _ 5 _ 4 _ 2 _ 1 _ _ _ _ _", 1, .36, -.2); s.stab('dist', ['15', '55', '65', '55', '15', '25', '55', '15'], 'x.xx.xx.x.xx', -1, .19, 1); s.bass('bass', b, 'rrrrrrrrrrrr'); s.dr(8, 1.05, k='x.x.x.x.x.x.', s='....X...X..o', o='x...x...x...'); s.fill(3); s.fill(7, 't'); s.go(8); return s.render('mother', 3.0, 2)
def xmas(): # O Tannenbaum (trad.) at unsafe speed
    s = Song(152, 55, MAJ, 0, 3); m = ". . . . 5, _ | 1 _ 1 1 _ _ | 2 _ _ _ 3 _ | 3 _ 3 _ _ 3 | 2 _ 3 _ 4 _ | 7, _ _ _ 2 _ | 1 _ _ _ . _ | . _ 5 _ 5 _"; m = "1 _ _ 1 1 _ | 2 _ _ _ _ 3 | 3 _ _ 3 3 _ | 2 _ 3 _ 4 _ | 7, _ _ _ 2 _ | 1 _ _ _ _ _ | . _ 5 _ 5 _ | 3 _ _ 6 5 _ | 5 _ 4 _ 4 _ | . _ 4 _ 4 _ | 2 _ _ 5 4 _ | 4 _ 3 _ 3 _ | 1 _ _ 1 1 _ | 2 _ _ _ _ 3 | 3 _ _ 3 3 _ | 2 _ 3 _ 4 _"; a = ['1', '5', '1', '5', '5', '1', '1', '1', '2m', '5', '5', '1', '1', '5', '1', '5']
    s.mel('bell', m, 2, .5, 0, 2, .4); s.pad('pad', a, 0, .2); s.dr(16, .6, m='x...x...x...'); s.go(16)
    s.crash(); s.mel('lead', m, 1, .46); s.mel('bell', m, 2, .3, .3); s.stab('dist', [c[0] + '5' for c in a], 'x.xx.xx.x.xx', -1, .17, 1); s.bass('bass', a, 'r.rrr.rrr.rr'); s.dr(16, 1, k='x...x...x...', s='....X...X...', m='x.x.x.x.x.x.'); s.fill(7); s.fill(15, 't'); s.go(16)
    s.sc = HAR; m2 = m.replace('7,', '7,'); s.crash(); a2 = ['1', '5M', '1', '5M', '5M', '1', '1', '1', '2d', '5M', '5M', '1', '1', '5M', '1', '5M']; s.mel('brass', m2, 1, .46); s.mel('choir', m2, 1, .34, .2); s.stab('chug', [c[0] + '5' for c in a2], 'xxxxxxxxxxxx', -1, .38, .9); s.bass('bass', a2, 'rrrrrrrrrrrr'); s.dr(16, 1, k='xxxxxxxxxxxx', s='....X...X...', r='x...x...x...'); s.fill(7); s.fill(15, 't'); s.go(16); return s.render('xmas', 1.8, 2)
SONGS = dict(title=title, hangar=hangar, boss=boss, veg=veg, wood=wood, thorn=thorn, wet=wet, rot=rot, flower=flower, root=root, mother=mother, xmas=xmas)
def run(n): return SONGS[n]()
if __name__ == '__main__':
    names = sys.argv[1:] or list(SONGS); P = 'src/core/loops.js'; old = json.loads(open(P).read().split('=', 1)[1].rstrip(';\n')) if os.path.exists(P) else {}
    with Pool(4) as p:
        for n, lp, T in p.imap_unordered(run, names): old[n] = lp; print(n, lp, f'{T:.0f}s', os.path.getsize(f'public/music/{n}.mp3') // 1024, 'KB', flush=True)
    open(P, 'w').write('// Generated by tools/gen_music.py: [loop start, loop end] in seconds\nexport const LOOP = ' + json.dumps(old, sort_keys=True) + ';\n')
