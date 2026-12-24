"""Trilha do story "Feliz Natal" da Bubbly (15 s, 128 bpm, 8 compassos): pop de Natal moderno, melodia nossa, uso comercial livre.
Usa a banda de make-estilos-musica.py. A entrada cheia cai em 7,5 s, junto com o "Feliz Natal" de src/library/natalvidro/timeline.ts.
Uso: python scripts/make-natal-pop.py -> public/music/natal-pop.mp3"""
import importlib.util
import json
import re
import subprocess
import tempfile
import wave
from pathlib import Path

import numpy as np

spec = importlib.util.spec_from_file_location("banda", Path(__file__).with_name("make-estilos-musica.py"))
banda = importlib.util.module_from_spec(spec)
spec.loader.exec_module(banda)
SR, NOTES, KIT = banda.SR, banda.NOTES, banda.KIT
OUT = Path("public/music/natal-pop.mp3")
END, BEAT = 15.0, 60 / 128

EXTRA = {"grand_piano": (52, 80), "fm_bell": (68, 92), "celesta": (72, 92)}
banda.TUNED.update(EXTRA)
missing = [{"name": f"{k}-{m}", "sound": f"note/{k}", "pitch": f"{NOTES[m % 12]}{m // 12 - 1}"} for k, (a, b) in EXTRA.items() for m in range(a, b + 1, 4)]
missing = [s for s in missing + [{"name": "riser_build", "sound": "riser/build"}] if not (KIT / f"{s['name']}.wav").exists()]
if missing:
    with tempfile.TemporaryDirectory() as tmp:
        file = Path(tmp) / "spec.json"
        file.write_text(json.dumps({"sounds": missing}), encoding="utf-8")
        subprocess.run(["earshot", "make", "--spec", str(file), "-o", str(KIT)], check=True, stdout=subprocess.DEVNULL)

s = banda.Song(128, 10, swing=0.06, seed=24)


def sleigh(seed):
    """Guizo: vários sininhos pequenos que batem quase juntos, cada um com seus agudos."""
    rng = np.random.default_rng(seed)
    t = np.arange(int(0.34 * SR)) / SR
    x = np.zeros(len(t))
    for _ in range(16):
        start, base, ring = rng.uniform(0, 0.022), rng.uniform(3200, 5200), rng.uniform(0.045, 0.11)
        on = np.maximum(t - start, 0)
        for ratio in (1, 1.51, 2.08, 2.63):
            f = base * ratio * rng.uniform(0.985, 1.015)
            if f < 15000:
                x += (t >= start) * np.sin(2 * np.pi * f * on) * np.exp(-on / ring * ratio**0.5) / ratio
    return x / np.abs(x).max()


BELLS = [sleigh(i) for i in range(6)]
F, DM, BB, C9, A7, BBM, F69 = ([57, 60, 64, 67], 41), ([57, 60, 62, 65], 38), ([57, 58, 62, 65], 34), ([58, 60, 62, 67], 36), ([55, 57, 61, 64], 33), ([55, 58, 61, 65], 34), ([57, 60, 62, 67], 29)
# Dois acordes por compasso. O si bemol menor antes da volta é o que dá o gosto de Natal.
CHORDS = [(F, F), (DM, DM), (BB, BB), (C9, C9), (F, F), (A7, DM), (BB, BBM), (F69, F69)]
TUNE = [
    [(0, 84, 0.7), (0.75, 81, 0.7), (1.5, 84, 0.5), (2, 86, 0.7), (2.75, 84, 1)],
    [(0, 86, 0.7), (0.75, 84, 0.7), (1.5, 81, 0.5), (2, 79, 0.7), (2.75, 81, 1)],
    [(0, 82, 0.7), (0.75, 81, 0.7), (1.5, 82, 0.5), (2, 86, 0.7), (2.75, 84, 1)],
    [(0, 84, 0.5), (0.5, 84, 0.5), (1, 86, 0.5), (1.5, 86, 0.5), (2, 88, 0.5), (2.5, 91, 0.4)],
    [(0, 84, 0.7), (0.75, 81, 0.7), (1.5, 84, 0.5), (2, 86, 0.7), (2.75, 89, 1.2)],
    [(0, 88, 0.7), (0.75, 85, 0.7), (1.5, 81, 0.5), (2, 86, 0.7), (2.75, 84, 0.7), (3.5, 81, 0.5)],
    [(0, 82, 0.7), (0.75, 86, 0.7), (1.5, 89, 0.5), (2, 85, 0.7), (2.75, 82, 0.7), (3.5, 79, 0.5)],
    [(0, 81, 3), (0, 89, 3), (1.5, 77, 1), (1.75, 81, 1), (2, 84, 1), (2.25, 89, 1), (2.5, 91, 2)],
]

for b in range(8):
    full, last = 4 <= b < 7, b == 7
    for half, (ch, root) in enumerate(CHORDS[b]):
        at = b * 4 + half * 2
        if last and half:
            continue
        if b == 3 and half:  # o último tempo antes da entrada fica vazio
            s.pad(at, ch, 1, 0.5, 2200, 0.1)
        else:
            s.pad(at, ch, 7 if last else 2, 0.42 if full else 0.5, 2400 if full else 900 + 350 * b, 0.02 if full else 0.15)
        hits = [(0, 6)] if last else [(0, 0.6), (0.75, 0.5), (1.5, 0.45)] if full else [(0, 1.8)] if half == 0 else [(0.5, 1.2)]
        if b == 3 and half:
            hits = [(0, 0.5), (0.5, 0.4)]
        for beat, beats in hits:
            for k, m in enumerate(ch):
                s.note("grand_piano" if full or last else "electric_piano", at + beat + k * 0.012, m, beats, 0.2 if full or last else 0.17, (k - 1.5) * 0.22, 0.3)
                if full or last:
                    s.note("felt_piano", at + beat, m + 12, beats, 0.1, (1.5 - k) * 0.3, 0.35)
        low = root if root >= 33 else root + 12
        if last:
            s.note("round_bass", at, 41, 4, 0.5, 0, 0.05), s.note("sub_bass", at, 29, 4, 0.55, 0, 0)
        elif full:
            for beat, up, beats in ((0, 0, 0.6), (0.75, 0, 0.4), (1.25, 12, 0.2), (1.5, 0, 0.4)):
                s.note("round_bass", at + beat, low + up, beats, 0.5, 0, 0.02)
                s.note("sub_bass", at + beat, low, beats, 0.42, 0, 0)
        elif b >= 1 and not (b == 3 and half):
            s.note("round_bass", at + (0 if half == 0 else 0.5), low, 1.4, 0.4, 0, 0.03)
    for beat, m, beats in TUNE[b]:
        at = b * 4 + beat
        if full or last:
            s.note("fm_bell", at, m, beats + 0.5, 0.24, 0.12, 0.5)
            s.note("glass_pluck", at, m, beats + 0.3, 0.2, -0.15, 0.4)
            s.note("celesta", at, min(m + 12, 96), beats + 0.6, 0.07, 0.35, 0.6)
        else:
            s.note("celesta", at, m, beats + 0.8, 0.26, 0.08, 0.55)
            s.note("glass_pluck", at, m, beats + 0.3, 0.05 + 0.03 * b, -0.2, 0.5)
    # guizos: a primeira coisa que diz "Natal", sem citar música nenhuma
    steps = 12 if b == 3 else 9 if last else 16
    for k in range(0, steps, 1 if b >= 2 and not last else 2):
        level = (0.3 if k % 4 == 0 else 0.2 if k % 2 == 0 else 0.11) * (1.15 if full else 1 - 0.09 * k if last else 0.85)
        s.put(b * 4 + k / 4, BELLS[(b * 5 + k) % 6], level, 0.2 if k % 4 else -0.12, 0.18, s.drums, 0.003)
    if b < 3:
        s.hit("kick_soft", b, "X.....x...x....." if b < 2 else "X...x...x...x...", 0.75)
        s.hit("snap_finger", b, "....x.......x...", 0.42, 0.1, 0.35)
    if b == 2:
        s.hit("clap_group", b, "....x.......x...", 0.26, 0, 0.3)
        s.hit("shaker_tick", b, "x.o.x.o.x.o.x.o.", 0.15, -0.3)
    if b == 3:
        s.hit("kick_soft", b, "X...x...x.x.....", 0.7)
        s.hit("clap_group", b, "x...x...x.x.....", 0.24, 0, 0.3)
        s.hit("snare_tight", b, "o.o.o.o.x.xx....", 0.24, 0, 0.25)
    if full:
        s.hit("kick_punch", b, "X...x...x...x...", 0.95)
        s.hit("kick_electro", b, "x...x...x...x...", 0.32)
        s.hit("clap_group", b, "....x.......x...", 0.46, 0, 0.3)
        s.hit("snap_finger", b, "....x.......x...", 0.3, 0.15, 0.3)
        s.hit("hat_electro", b, "..x...x...x...xo", 0.17, 0.25)
        s.hit("shaker_tick", b, "o.xoo.xoo.xoo.xo", 0.15, -0.3)
    if b == 6:
        s.hit("snare_tight", b, "............x.xx", 0.3, 0, 0.2)
    if last:
        s.hit("kick_punch", b, "X...............", 0.95), s.hit("clap_group", b, "x...............", 0.4, 0, 0.5)
    if b in (4, 7):
        s.hit("crash_bright", b, "o...............", 0.5, 0, 0.3)
rise = banda.read("riser_build")
s.put(14.95 - 1.19 / BEAT, rise[: int(1.24 * SR)] * np.minimum(1, np.arange(int(1.24 * SR), 0, -1) / 800), 0.2, 0, 0.3, s.drums, 0)


DROP, VOICE = 7.5, (6.6, 8.2)  # "Desejamos um | feliz Natal!": a segunda metade fala por cima da entrada (src/library/natalvidro/timeline.ts)


def make_room(x, t):
    """Abaixa só a faixa da voz enquanto ela fala: bumbo, grave e brilho seguem, e a entrada não perde força."""
    f = np.fft.rfftfreq(len(x), 1 / SR)
    mid = 1 / (1 + (300 / np.maximum(f, 1)) ** 4) / (1 + (f / 5500) ** 4)
    voice = np.fft.irfft(np.fft.rfft(x, axis=0) * mid[:, None], len(x), axis=0)
    amount = np.interp(t, [VOICE[0], VOICE[0] + 0.12, DROP - 0.02, DROP, VOICE[1], VOICE[1] + 0.3], [0, 0.6, 0.6, 1, 1, 0])[:, None]
    return (x - voice * 0.68 * amount) * (1 - 0.22 * amount)


def finish(_, x):
    n = int(END * SR)
    x = x[:n].copy()
    t = np.arange(n) / SR
    hole = np.interp(t, [6.98, 7.05, 7.47, 7.495], [1, 0.05, 0.03, 1])  # silêncio curto antes da entrada
    calm = np.interp(t, [0, 5.6, 7.4, 7.5, END], [0.72, 0.82, 0.9, 1, 1])
    x *= (hole * calm * np.minimum(1, (END - t) / 0.7))[:, None]
    x = make_room(x, t)
    with tempfile.TemporaryDirectory() as tmp:
        wav = str(Path(tmp) / "a.wav")
        with wave.open(wav, "wb") as w:
            w.setnchannels(2), w.setsampwidth(2), w.setframerate(SR)
            w.writeframes((x / np.abs(x).max() * 0.9 * 32767).astype("<i2").tobytes())
        log = subprocess.run(["ffmpeg", "-hide_banner", "-i", wav, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True, encoding="utf-8").stderr
        gain = -13 - float(re.findall(r"I:\s+(-?[\d.]+) LUFS", log)[-1])
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav, "-af", f"volume={gain:.2f}dB,alimiter=limit=0.84:level=disabled", "-ar", str(SR), "-b:a", "192k", str(OUT)], check=True)
    print(f"ok {OUT} (ganho {gain:.1f} dB)")


banda.save = finish
s.render("natal-pop", duck=0.45, room=0.45, tail=1.8)
