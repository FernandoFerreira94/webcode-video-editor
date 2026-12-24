"""Som do Reel "Agenda de Natal": trilha, falas aparadas e a abertura da boca de cada integrante, quadro a quadro.

Trilha: "Jingle Bells" (James Pierpont, 1857, domínio público) em rock dos anos 50, arranjo nosso, a 121 BPM.
O primeiro tempo forte cai em 1,594 s: é onde ele está no trecho de 30 s de "Jingle Bell Rock" a partir de 0:06 no Instagram,
então a trilha pode ser trocada por aquela música sem tirar as cenas da batida.
As entradas seguem src/library/natal3d/agenda.ts: mudou o tempo lá, mude aqui.
Uso: python scripts/make-natal-voices.py (só se faltarem as falas) e python scripts/make-natal-agenda.py
Grava public/music/natal-agenda.mp3, public/voz/natal/*.mp3 e src/library/natal3d/vozes.ts
"""
import re
import subprocess
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "out"
SR, BEAT, FIRST, END, FPS = 48000, 60 / 121, 1.594, 30.0, 30
N = int(SR * END)
CAST = ["topete", "rabo", "dino", "bone", "barba", "bubbly"]
rng = np.random.default_rng(25)


def ff(*args):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *map(str, args)], check=True)


def level_to(source, target, out, rate="192k", before="anull"):
    """Leva o som ao volume pedido (LUFS) com um ganho só, para não desfazer o recuo da banda; o limitador segura os picos."""
    text = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(source), "-af", f"{before},ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    now = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", text)[-1])
    ff("-i", source, "-af", f"{before},volume={target - now:.2f}dB,alimiter=limit=0.84:attack=3:release=60:level=0", "-ar", SR, "-b:a", rate, out)


def read(path):
    with wave.open(str(path)) as w:
        return np.frombuffer(w.readframes(w.getnframes()), "<i2") / 32768


def write(path, x):
    with wave.open(str(path), "wb") as w:
        w.setnchannels(x.shape[1])
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())


# ---------- falas ----------
def voices():
    clean, target = OUT / "voz" / "limpa", ROOT / "public" / "voz" / "natal"
    clean.mkdir(parents=True, exist_ok=True)
    target.mkdir(parents=True, exist_ok=True)
    trim = "silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.02"
    mouths = {}
    for name in CAST + [f"todos-{c}" for c in CAST]:
        ff("-i", OUT / "voz" / f"{name}.mp3", "-af", f"{trim},areverse,{trim},areverse,loudnorm=I=-16:TP=-2", "-ar", SR, "-ac", 1, clean / f"{name}.wav")
        x = read(clean / f"{name}.wav")
        step = SR // FPS
        level = np.array([np.sqrt((x[i : i + step] ** 2).mean()) for i in range(0, len(x), step)])
        level = np.clip(level / np.percentile(level, 92), 0, 1) ** 0.8
        mouths[name] = "".join(str(int(round(9 * v))) for v in level) + "0"
        if name in CAST:
            level_to(clean / f"{name}.wav", -12.5, target / f"{name}.mp3", "160k")
    # Todos juntos: cada um num lugar do palco, com atrasos de gente de verdade.
    crowd = np.zeros((int(SR * 2.3), 2))
    for i, (name, pan) in enumerate(zip(CAST, (-0.6, 0.6, -0.9, 0.9, 0.1, 0))):
        x = read(clean / f"todos-{name}.wav")
        at = int(SR * 0.018 * i)
        x = x[: len(crowd) - at] * (0.62 if name == "bubbly" else 0.45)
        crowd[at : at + len(x)] += np.stack([x * min(1, 1 - pan), x * min(1, 1 + pan)], 1)
    write(OUT / "voz" / "todos.wav", np.tanh(crowd))
    level_to(OUT / "voz" / "todos.wav", -11.5, target / "todos.mp3", before="aecho=0.9:0.5:55|90:0.18|0.12")
    lines = "\n".join(f"  '{k}': '{v}'," for k, v in mouths.items())
    (ROOT / "src/library/natal3d/vozes.ts").write_text(
        "/** Gerado por scripts/make-natal-agenda.py: quanto a boca abre (0 a 9) em cada quadro de cada fala, a 30 por segundo. */\n"
        f"export const VOICES = {{\n{lines}\n}} as const;\n", encoding="utf-8", newline="\n")


# ---------- instrumentos ----------
dry, wet = np.zeros((N, 2)), np.zeros((N, 2))


def T(d):
    return np.arange(int(SR * d)) / SR


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def put(at, x, gain=1.0, pan=0.0, room=0.15):
    i = int(round(at * SR))
    if i < 0:
        x, i = x[-i:], 0
    x = x[: max(0, N - i)]
    side = np.stack([x * min(1, 1 - pan), x * min(1, 1 + pan)], 1) * gain
    dry[i : i + len(x)] += side
    wet[i : i + len(x)] += side * room


def band(x, lo, hi):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(np.fft.rfft(x) * (1 / (1 + (f / hi) ** 4)) * (1 - 1 / (1 + (f / max(lo, 1)) ** 4)), len(x))


def pluck(m, d, bright=0.5, damp=0.996):
    """Corda dedilhada (Karplus-Strong), calculada de período em período."""
    p = int(round(SR / hz(m) - 0.5))
    seed = band(rng.uniform(-1, 1, p), 0, 1500 + 7000 * bright)
    out = np.zeros(int(SR * d) + 2 * p)
    out[:p] = seed - seed.mean()
    for i in range(p, len(out) - p, p):
        prev = out[i - p : i]
        out[i : i + p] = damp * 0.5 * (prev + np.concatenate([[out[i - p - 1] if i > p else 0], prev[:-1]]))
    # O período só pode ser inteiro: relê a corda na velocidade certa para afinar.
    out = np.interp(np.arange(int(SR * d)) * hz(m) * (p + 0.5) / SR, np.arange(len(out)), out)
    return out / (np.abs(out).max() + 1e-9) * np.minimum((d - T(d)[: len(out)]) / 0.02, 1)


def guitar(notes, d, drive=2.2, bright=0.6):
    x = sum(pluck(m, d, bright) for m in notes) / len(notes) ** 0.6
    return band(np.tanh(x * drive), 110, 4800)


def bass(m, d):
    x = pluck(m, d, 0.12, 0.997) + 0.7 * np.sin(2 * np.pi * hz(m) * T(d)) * np.exp(-T(d) / 0.28)
    return band(x, 35, 900) * np.minimum((d - T(d)) / 0.02, 1)


def glock(m):
    t = T(1.4)
    return sum(g * np.sin(2 * np.pi * hz(m) * r * t) * np.exp(-t / tau) for r, g, tau in ((1, 1, 0.45), (2.76, 0.32, 0.14), (5.4, 0.12, 0.05))) * np.minimum(t / 0.001, 1)


def kick():
    t = T(0.32)
    return np.sin(2 * np.pi * (48 * t + 2.6 * (1 - np.exp(-t / 0.022)))) * np.exp(-t / 0.10)


def snare(d=0.2):
    t = T(d)
    return 0.8 * band(rng.standard_normal(len(t)), 1400, 9000) * np.exp(-t / 0.055) + 0.6 * np.sin(2 * np.pi * 196 * t) * np.exp(-t / 0.045)


def ride(d=0.16):
    t = T(d)
    return band(rng.standard_normal(len(t)), 6500, 15000) * np.exp(-t / 0.035)


def tom(m):
    t = T(0.3)
    return np.sin(2 * np.pi * (hz(m) * t + 0.9 * (1 - np.exp(-t / 0.03)))) * np.exp(-t / 0.11)


def sleigh():
    t = T(0.2)
    x = sum(np.sin(2 * np.pi * f * t + f) for f in (4310, 5270, 6130, 7390, 8620, 9880)) / 6
    return (x + 0.5 * band(rng.standard_normal(len(t)), 6000, 14000)) * np.minimum(t / 0.003, 1) * np.exp(-t / 0.045)


def bell(m):
    t = T(3.0)
    return sum(g * np.sin(2 * np.pi * hz(m) * r * t) * np.exp(-t / tau) for r, g, tau in ((0.5, 0.3, 1.2), (1, 0.8, 1.0), (1.19, 0.3, 0.7), (2, 0.55, 0.5), (3.01, 0.18, 0.25)))


# ---------- música ----------
SWING = 0.63  # onde cai o contratempo dentro da batida
def at(bar, beat):
    """Compasso 1 começa no primeiro tempo forte; meia batida vira colcheia de suingue."""
    whole = np.floor(beat)
    return FIRST + ((bar - 1) * 4 + whole + (SWING if beat - whole > 0.4 else 0)) * BEAT


G, C, A7, D7 = 43, 48, 45, 50
CHORD = {G: (55, 59, 62), C: (55, 60, 64), A7: (55, 61, 64), D7: (54, 60, 62)}
WALK = {G: (31, 35, 38, 40), C: (36, 40, 43, 45), A7: (33, 37, 40, 43), D7: (38, 36, 33, 30)}
FORM = [G, G, G, G, C, G, A7, D7, G, G, G, G, D7, G]
A = [[(0, 71, 1), (1, 71, 1), (2, 71, 2)], [(0, 71, 1), (1, 71, 1), (2, 71, 2)], [(0, 71, 1), (1, 74, 1), (2, 67, 1.5), (3.5, 69, 0.5)], [(0, 71, 3)]]
TUNE = A + [
    [(0, 72, 1), (1, 72, 1), (2, 72, 1.5), (3.5, 72, 0.5)], [(0, 72, 1), (1, 71, 1), (2, 71, 1), (3, 71, 0.5), (3.5, 71, 0.5)],
    [(0, 71, 1), (1, 69, 1), (2, 69, 1), (3, 71, 1)], [(0, 69, 2), (2, 74, 2)],
] + A + [[(0, 74, 1), (1, 74, 1), (2, 72, 1), (3, 69, 1)], [(0, 67, 2)]]


def music(name="natal-agenda", talk=(7, 14)):
    """`talk`: compasso em que a banda recua para as falas e compasso em que ela volta."""
    close = len(FORM)
    for beat in (1, 2, 3):  # três batidas antes do primeiro compasso: a virada que chama a banda
        put(at(0, beat), sleigh(), 0.30, 0.2)
        put(at(0, beat), guitar(CHORD[D7], 0.22, 2.6), 0.20, -0.25)
        put(at(0, beat), kick(), 0.5)
    for beat, note in ((2.5, 50), (3, 48), (3.5, 43)):
        put(at(0, beat), tom(note), 0.42, 0.2)
        put(at(0, beat), snare(), 0.16)
    for i, root in enumerate(FORM):
        n, last = i + 1, i == len(FORM) - 1
        for beat, note in enumerate(WALK[root]):
            if not last or beat == 0:
                put(at(n, beat), bass(note, 0.46), 0.50, 0, 0.05)
            put(at(n, beat), sleigh(), 0.20 if beat % 2 else 0.13, 0.35)
            if last and beat:
                continue
            put(at(n, beat), kick() if beat % 2 == 0 else snare(), 0.62 if beat % 2 == 0 else 0.40, 0, 0.12)
            put(at(n, beat), ride(), 0.10, -0.4)
            put(at(n, beat + 0.5), ride(), 0.07, -0.4)
            # base de rock: quinta e sexta se alternando, com o contratempo mais curto
            top = 9 if beat % 2 else 7
            put(at(n, beat), guitar((root, root + top), 0.30, 2.6, 0.35), 0.20, -0.45)
            put(at(n, beat + 0.5), guitar((root, root + top), 0.16, 2.6, 0.35), 0.15, -0.45)
        for beat, note, length in TUNE[i]:
            third = {71: 67, 72: 69, 74: 71, 69: 66, 67: 62}[note]
            put(at(n, beat), guitar((note, third), min(length * BEAT, 1.0), 1.7, 0.8), 0.30, 0.25, 0.3)
            put(at(n, beat), glock(note + 12), 0.13, 0.4, 0.5)
        if n % 4 == 0 and not last:  # virada no fim de cada frase
            for beat in (2.5, 3, 3.5):
                put(at(n, beat), snare(), 0.26)
        if n in (1, 5, 9, 13):
            put(at(n, 0), band(rng.standard_normal(int(SR * 1.2)), 3500, 14000) * np.exp(-T(1.2) / 0.35), 0.16, -0.2, 0.3)
    # Fim: acorde aberto com sexta, sinos e a última batida.
    put(at(close, 0), guitar((43, 55, 59, 62, 64, 67), 2.4, 1.8, 0.7), 0.40, 0, 0.4)
    for beat, note in ((0, 67), (1, 71), (2, 74), (3, 79)):
        put(at(close, beat), bell(note), 0.13, 0.3 * (-1) ** beat, 0.6)
    t = T(1.5)  # sala pequena
    size = N + len(t)
    for c in (0, 1):
        ir = band(rng.standard_normal(len(t)), 250, 7000) * np.exp(-t / 0.32) * np.minimum(t / 0.008, 1)
        ir /= np.sqrt((ir**2).sum())
        dry[:, c] += np.fft.irfft(np.fft.rfft(wet[:, c], size) * np.fft.rfft(ir, size), size)[:N] * 0.9
    # A banda recua para as falas e volta no acorde final.
    time = np.arange(N) / SR
    duck = np.interp(time, [at(talk[0], 0) - 0.15, at(talk[0], 0) + 0.05, at(talk[1], 0) - 0.3, at(talk[1], 0)], [1, 0.42, 0.42, 0.9])
    x = np.tanh(dry * 0.9) * duck[:, None]
    tail = int(0.7 * SR)
    x[-tail:] *= (np.linspace(1, 0, tail) ** 1.5)[:, None]
    write(OUT / f"{name}.wav", x / np.abs(x).max() * 0.89)
    level_to(OUT / f"{name}.wav", -14, ROOT / f"public/music/{name}.mp3")


if __name__ == "__main__":
    voices()
    music()
    print("ok")
