"""Trilha do Reel "um objeto vira o próximo": sintetizada aqui, sem direito de terceiros, em 120 BPM (batida = 0,5 s).

As entradas seguem CUTS em src/library/objeto3d/timeline.ts: mudou o tempo lá, mude aqui.
Só música: os efeitos ficam no projeto, para o Fernando poder mover um por um.
Uso: python scripts/make-objeto-music.py trilha.wav, e depois
  ffmpeg -i trilha.wav -af "loudnorm=I=-15:TP=-1.5" -ar 48000 -b:a 192k public/music/objeto-bubbly.mp3
"""
import sys
import wave

import numpy as np

SR, BEAT, END = 48000, 0.5, 40.0
N = int(SR * END)
rng = np.random.default_rng(11)
drums, keys, duck = np.zeros((N, 2)), np.zeros((N, 2)), np.ones(N)


def T(d):
    return np.arange(int(SR * d)) / SR


def put(bus, at, x, gain=1.0, pan=0.0):
    i = int(round(at * SR))
    if i < 0 or i >= N:
        return
    x = x[: N - i]
    bus[i : i + len(x), 0] += x * gain * (1 - max(pan, 0))
    bus[i : i + len(x), 1] += x * gain * (1 + min(pan, 0))


def band(x, lo, hi):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(np.fft.rfft(x) * (1 / (1 + (f / hi) ** 4)) * (1 - 1 / (1 + (f / max(lo, 1)) ** 4)), len(x))


def env(t, tau, attack=0.002):
    return np.minimum(t / attack, 1) * np.exp(-t / tau)


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def kick():
    t = T(0.34)
    return np.sin(2 * np.pi * (47 * t + 105 * 0.026 * (1 - np.exp(-t / 0.026)))) * env(t, 0.13, 0.001)


def snap():
    t = T(0.2)
    return band(rng.standard_normal(len(t)), 1300, 5200) * (env(t, 0.045) + 0.5 * env(np.maximum(t - 0.011, 0), 0.02))


def hat(opened=False):
    t = T(0.18 if opened else 0.05)
    return band(rng.standard_normal(len(t)), 7500, 15000) * env(t, 0.055 if opened else 0.012, 0.0005)


def marimba(m, d=0.6):
    t = T(d)
    f = hz(m)
    return (np.sin(2 * np.pi * f * t) + 0.28 * np.sin(2 * np.pi * 3.93 * f * t) * np.exp(-t / 0.035) + 0.2 * np.sin(4 * np.pi * f * t) * np.exp(-t / 0.09)) * env(t, d * 0.28, 0.0015)


def bass(m, d):
    t = T(d)
    f = hz(m)
    return np.tanh(1.5 * (np.sin(2 * np.pi * f * t) + 0.28 * np.sin(4 * np.pi * f * t))) * np.minimum(t / 0.004, 1) * np.minimum((d - t) / 0.03, 1)


def pad(notes, d):
    t = T(d)
    x = sum(np.sin(2 * np.pi * hz(m) * (1 + k * 0.002) * t + m) + 0.22 * np.sin(4 * np.pi * hz(m) * t + k) for m in notes for k in (-1, 1))
    return x / len(notes) / 2 * np.minimum(t / 0.12, 1) * np.minimum((d - t) / 0.12, 1)


# Dó maior com sétimas: leve e aberto. Um acorde por compasso (2 s).
CHORDS = [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 67]]
ROOTS = [36, 33, 29, 31]
RIFF = [0, None, 2, None, 3, 1, None, 2]

for bar in range(20):
    at, chord, root = bar * 2.0, CHORDS[bar % 4], ROOTS[bar % 4]
    # Força de cada trecho: abre pequeno, cresce com o celular, respira na caixa e volta cheio no mosaico.
    level = 0 if bar < 1 else 1 if bar < 3 else 2 if bar < 13 else 1 if bar < 14 else 3 if bar < 18 else 2
    put(keys, at, pad(chord, 2.0), 0.16 + 0.03 * level)
    if bar == 19:
        break
    for i, k in enumerate(RIFF):
        if k is None:
            continue
        put(keys, at + i * 0.25, marimba(chord[k] + 12), 0.22 if level else 0.15, -0.25 if i % 2 else 0.25)
        if level == 3:
            put(keys, at + i * 0.25 + 0.125, marimba(chord[k] + 24, 0.35), 0.07, 0.4)
    if level >= 1:
        for i, step in enumerate((0, 0.75, 1.0, 1.75)):
            put(keys, at + step, bass(root + (12 if i == 3 else 0), 0.24 if i % 2 else 0.42), 0.26)
    for beat in range(4):
        b = at + beat * BEAT
        if level >= 1:
            put(drums, b, kick(), 0.62 if level > 1 else 0.45)
            i = int(b * SR)
            n = int(0.28 * SR)
            duck[i : i + n] = np.minimum(duck[i : i + n], 0.45 + 0.55 * np.linspace(0, 1, n) ** 0.7)
        if level >= 2 and beat % 2:
            put(drums, b, snap(), 0.26)
        if level >= 1:
            put(drums, b + 0.25, hat(level >= 2), 0.12)
        if level >= 2:
            put(drums, b + 0.125, hat(), 0.05, 0.3)
            put(drums, b + 0.375, hat(), 0.06, -0.3)

# Respiro antes da abertura da caixa: some a batida e o som cresce até a tampa abrir.
i, j = int(27.5 * SR), int(28.0 * SR)
drums[i:j] *= 0.0
rise = T(1.0)
put(keys, 27.0, band(rng.standard_normal(len(rise)), 900, 7000) * (rise / 1.0) ** 2.5, 0.16)
# Final: um acorde só, soando até o fim.
put(drums, 38.0, kick(), 0.6)
put(keys, 38.0, bass(36, 1.7) * np.linspace(1, 0.1, len(T(1.7))), 0.28)
for k, m in enumerate((72, 76, 79, 83, 88)):
    put(keys, 38.0 + k * 0.125, marimba(m, 1.2), 0.2)

x = keys * duck[:, None] * 0.9 + drums
x = np.tanh(x * 1.1)
tail = int(0.35 * SR)
x[-tail:] *= np.linspace(1, 0, tail)[:, None]
x = x / np.abs(x).max() * 0.89
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((x * 32767).astype("<i2").tobytes())
print("ok", len(x) / SR)
