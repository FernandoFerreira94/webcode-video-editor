"""Trilha do Reel de Natal: caixinha de música, guizos e sinos, melodia nossa, sem direito de terceiros. 96 BPM (batida = 0,625 s).

As entradas seguem HITS em src/library/natal3d/timeline.ts: mudou o tempo lá, mude aqui.
Só música: os efeitos ficam no projeto, para o Fernando poder mover um por um.
Uso: python scripts/make-natal-music.py trilha.wav, e depois
  ffmpeg -i trilha.wav -af "loudnorm=I=-15:TP=-1.5" -ar 48000 -b:a 192k public/music/natal-bubbly.mp3
"""
import sys
import wave

import numpy as np

SR, BEAT, END = 48000, 0.625, 30.0
BAR, N = 4 * BEAT, int(SR * END)
rng = np.random.default_rng(24)
dry, wet = np.zeros((N, 2)), np.zeros((N, 2))


def T(d):
    return np.arange(int(SR * d)) / SR


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def put(at, x, gain=1.0, pan=0.0, room=0.35):
    i = int(round(at * SR))
    x = x[: max(0, N - i)]
    side = np.stack([x * (1 - max(pan, 0)), x * (1 + min(pan, 0))], 1) * gain
    dry[i : i + len(x)] += side
    wet[i : i + len(x)] += side * room


def band(x, lo, hi):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(np.fft.rfft(x) * (1 / (1 + (f / hi) ** 4)) * (1 - 1 / (1 + (f / max(lo, 1)) ** 4)), len(x))


def partials(m, d, parts):
    """Som de coisa batida: cada parcial (vezes a nota, volume, quanto dura) apaga no seu tempo."""
    t, f = T(d), hz(m)
    fade = np.minimum(t / 0.0015, 1) * np.minimum((d - t) / 0.02, 1)
    return sum(g * np.sin(2 * np.pi * f * r * t) * np.exp(-t / tau) for r, g, tau in parts if f * r < 18000) * fade


def box(m):  # caixinha de música
    return partials(m, 2.2, [(1, 1, 0.55), (2.0, 0.22, 0.30), (3.01, 0.10, 0.12), (6.27, 0.12, 0.05)])


def bell(m):  # sino grande
    return partials(m, 4.0, [(0.5, 0.35, 1.6), (1, 0.8, 1.3), (1.19, 0.35, 0.9), (1.5, 0.22, 0.8), (2, 0.6, 0.7), (2.52, 0.2, 0.4), (3.01, 0.18, 0.3)])


def jingle():  # guizos
    t = T(0.22)
    x = sum(np.sin(2 * np.pi * f * t + f) for f in (4310, 5270, 6130, 7390, 8620, 9880))
    return (x / 6 + 0.5 * band(rng.standard_normal(len(t)), 6000, 14000)) * np.minimum(t / 0.004, 1) * (np.exp(-t / 0.045) + 0.35 * np.exp(-np.abs(t - 0.05) / 0.02))


def strings(notes, d):
    t = T(d)
    x = np.zeros(len(t))
    for m in notes:
        for k in (-1, 0, 1):
            f = hz(m) * (1 + k * 0.0025)
            vib = 0.004 * np.sin(2 * np.pi * (5.1 + k * 0.3) * t + m)
            x += sum(np.sin(2 * np.pi * f * h * t + vib * h * 20 + m * k) / h**1.7 for h in (1, 2, 3, 4, 5))
    return x / len(notes) / 3 * np.minimum(t / 0.35, 1) ** 1.3 * np.minimum((d - t) / 0.35, 1)


def bass(m, d):
    t = T(d)
    return (np.sin(2 * np.pi * hz(m) * t) + 0.3 * np.sin(4 * np.pi * hz(m) * t)) * np.minimum(t / 0.01, 1) * np.exp(-t / (d * 0.5)) * np.minimum((d - t) / 0.05, 1)


def drum():
    t = T(0.7)
    return np.sin(2 * np.pi * (52 * t + 1.6 * (1 - np.exp(-t / 0.03)))) * np.exp(-t / 0.18) + 0.12 * band(rng.standard_normal(len(t)), 200, 1500) * np.exp(-t / 0.03)


# Fá maior. Um acorde por meio compasso (1,25 s), 24 no total.
F, C, DM, BB, GM, AM, C7, BBM = [53, 57, 60, 65], [52, 55, 60, 64], [50, 57, 62, 65], [50, 53, 58, 62], [50, 55, 58, 62], [52, 57, 60, 64], [52, 55, 58, 60], [49, 53, 58, 61]
SONG = [F, F, DM, DM, BB, C7, F, F, DM, AM, BB, F, GM, C7, DM, BB, F, C, DM, AM, BB, BBM, F, F]
# A abertura espera a luz cair: o primeiro acorde cheio só chega quando as janelas acendem.
ROOT = {id(F): 41, id(C): 36, id(DM): 38, id(BB): 34, id(GM): 43, id(AM): 33, id(C7): 36, id(BBM): 34}
for i, chord in enumerate(SONG):
    at = i * BEAT * 2
    full = 0 if i < 4 else 1 if i < 10 else 2 if i < 14 else 3
    put(at, strings([m + (0 if full < 3 else 0) for m in chord] + ([chord[-1] + 12] if full >= 2 else []), min(BEAT * 2 + 0.3, END - at)), [0.10, 0.17, 0.20, 0.25][full], 0, 0.6)
    if full:
        put(at, bass(ROOT[id(chord)], 1.2), 0.26 + 0.04 * full, 0, 0.1)
    if full >= 2 and i < 23:  # arpejo de caixinha por baixo da melodia
        for k, n in enumerate((0, 2, 1, 3)):
            put(at + k * BEAT / 2, box(chord[n] + 12), 0.06, 0.45 if k % 2 else -0.45, 0.6)
    if full >= 2:
        put(at, drum(), 0.30 if full == 2 else 0.42, 0, 0.25)

# Melodia (batida, nota). Começa sozinha, como uma caixinha aberta no escuro.
TUNE = [
    (0, 72), (1, 77), (2, 76), (2.5, 74), (3, 72), (4, 69), (5, 74), (5.5, 72), (6, 81), (7, 79), (7.5, 77), (8, 77),
    (8.5, 74), (9, 77), (10, 79), (10.5, 76), (11, 72), (12, 81), (13, 79), (13.5, 77),
    (14, 82), (14.5, 81), (15, 77), (16, 77), (16.5, 81), (17, 84), (18, 81), (19, 76), (19.5, 77),
    (20, 82), (20.5, 81), (21, 79), (22, 81), (23, 84),
    (24, 82), (25, 79), (25.5, 81), (26, 82), (27, 79), (27.5, 76), (28, 81), (29, 77), (29.5, 76), (30, 74), (31, 77), (31.5, 79),
    (32, 81), (33, 84), (34, 88), (34.5, 86), (35, 84), (36, 86), (37, 89), (38, 88), (38.5, 86), (39, 84),
    (40, 86), (40.5, 84), (41, 82), (42, 85), (42.5, 82), (43, 80), (44, 81), (44.5, 84), (45, 89),
]
for beat, m in TUNE:
    put(beat * BEAT, box(m), 0.24, 0.12 if m % 2 else -0.12, 0.7)
    if beat >= 28:  # da árvore em diante, sinos dobram a melodia embaixo
        put(beat * BEAT, box(m - 12), 0.12, 0, 0.6)

for step in range(int(3.75 / BEAT * 2) + 2, 88):  # guizos em colcheias, mais fortes no contratempo
    level = 0.05 if step < 28 else 0.08 if step < 56 else 0.11
    put(step * BEAT / 2, jingle(), level * (1.0 if step % 2 else 0.55), 0.25, 0.3)

for at, m, g in ((20.0, 77, 0.16), (22.5, 65, 0.20), (23.75, 77, 0.20), (24.375, 72, 0.14), (25.0, 69, 0.14), (25.625, 72, 0.12), (27.5, 65, 0.20), (28.125, 77, 0.12)):
    put(at, bell(m), g, 0, 0.8)
swell = T(1.25)  # o mundo se fecha no globo
put(21.25, band(rng.standard_normal(len(swell)), 1500, 9000) * (swell / 1.25) ** 3, 0.12, 0, 0.6)

# Sala: ruído que apaga em 2,4 s, um para cada lado.
t = T(2.4)
size = N + len(t)
for c in (0, 1):
    ir = band(rng.standard_normal(len(t)), 250, 6500) * np.exp(-t / 0.55) * np.minimum(t / 0.012, 1)
    ir /= np.sqrt((ir**2).sum())
    dry[:, c] += np.fft.irfft(np.fft.rfft(wet[:, c], size) * np.fft.rfft(ir, size), size)[:N] * 0.75
x = np.tanh(dry * 1.05)
tail = int(1.0 * SR)
x[-tail:] *= (np.linspace(1, 0, tail) ** 1.5)[:, None]
x = x / np.abs(x).max() * 0.89
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((x * 32767).astype("<i2").tobytes())
print("ok", len(x) / SR)
