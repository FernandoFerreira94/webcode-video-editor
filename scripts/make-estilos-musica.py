"""Músicas por estilo para os vídeos (public/music/estilo-*.mp3). Composição nossa: sem direito de terceiros, uso comercial livre.

Cada música emenda no próprio começo, então serve para vídeo de qualquer duração. Os instrumentos são notas soltas geradas
pelo Earshot (instalação em skills/webcode-motion/references/sons.md) e ficam guardados em out/instrumentos.
Uso: npm run make-musica              -> todas
     npm run make-musica -- lofi trap -> só essas
Precisa de Python com numpy e de ffmpeg. Mudou o ritmo aqui, confira `bpm` em src/library/music.ts: o teste compara os dois.
"""
import json
import os
import re
import subprocess
import sys
import tempfile
import wave
from functools import lru_cache
from pathlib import Path

import numpy as np

SR = 44100
KIT = Path("out/instrumentos")
OUT = Path("public/music")
NOTES = "C C# D D# E F F# G G# A A# B".split()
# instrumento: (nota mais grave, mais aguda). Uma amostra a cada 4 semitons; as outras saem dela.
TUNED = {
    "felt_piano": (40, 88), "electric_piano": (40, 84), "nylon_guitar": (40, 80), "muted_guitar": (45, 76), "pizzicato": (48, 84),
    "marimba": (48, 90), "soft_pluck": (52, 90), "glass_pluck": (60, 92), "round_bass": (28, 52), "sub_bass": (26, 50),
    "upright_bass": (28, 52), "handpan": (50, 76),
}
DRUMS = (
    "kick/soft kick/punch kick/deep kick/electro snare/tight snare/fat snare/brush snare/electro rim/click hat/closed hat/open hat/pedal "
    "hat/electro crash/bright crash/dark ride/ping clap/hands clap/group clap/electro shaker/tick tambourine/hit conga/open conga/muted "
    "bongo/high bongo/low cajon/bass clave/click tom/floor tom/mid snap/finger cymbal/orchestral bass_drum/orchestral crackle/vinyl "
    "note/kick_808"
).split()


def build_kit():
    """Gera só as amostras que faltam."""
    spec = [{"name": f"{k}-{m}", "sound": f"note/{k}", "pitch": f"{NOTES[m % 12]}{m // 12 - 1}"} for k, (a, b) in TUNED.items() for m in range(a, b + 1, 4)]
    spec += [{"name": d.replace("/", "_"), "sound": d} for d in DRUMS]
    spec = [s for s in spec if not (KIT / f"{s['name']}.wav").exists()]
    if not spec:
        return
    print(f"gerando {len(spec)} amostras de instrumento (alguns minutos, só na primeira vez)")
    with tempfile.TemporaryDirectory() as tmp:
        file = Path(tmp) / "spec.json"
        file.write_text(json.dumps({"sounds": spec}), encoding="utf-8")
        subprocess.run(["earshot", "make", "--spec", str(file), "-o", str(KIT)], check=True, stdout=subprocess.DEVNULL)


def read(name, cache={}):
    if name not in cache:
        with wave.open(str(KIT / f"{name}.wav")) as w:
            width, rate, channels = w.getsampwidth(), w.getframerate(), w.getnchannels()
            raw = np.frombuffer(w.readframes(w.getnframes()), np.uint8).reshape(-1, width)
        wide = np.zeros((len(raw), 4), np.uint8)
        wide[:, 4 - width :] = raw
        x = wide.view("<i4").astype(float).reshape(-1, channels).mean(1) / 2**31
        x = np.interp(np.arange(0, len(x), rate / SR), np.arange(len(x)), x)
        cache[name] = x / np.abs(x).max()
    return cache[name]


def tuned(ins, m, seconds):
    """Nota do instrumento, cortada em `seconds` com a mão abafando."""
    a, b = TUNED[ins]
    base = min(range(a, b + 1, 4), key=lambda k: abs(k - m))
    x = read(f"{ins}-{base}")
    if base != m:
        x = np.interp(np.arange(0, len(x) - 1, 2 ** ((m - base) / 12)), np.arange(len(x)), x)
    n = min(len(x), int(seconds * SR))
    x = x[:n].copy()
    fade = min(n, int(0.04 * SR))
    x[-fade:] *= np.linspace(1, 0, fade)
    return x


def pad(chord, seconds, cutoff=1800, attack=0.4):
    return make_pad(tuple(chord), seconds, cutoff, attack)


@lru_cache(maxsize=64)
def make_pad(chord, seconds, cutoff, attack):
    """Cama de sintetizador: serras desafinadas, já com o agudo cortado harmônico por harmônico."""
    t = np.arange(int(seconds * SR)) / SR
    x = np.zeros(len(t))
    for i, m in enumerate(chord):
        for cents in (-7, 0, 6):
            f = 440 * 2 ** ((m - 69 + cents / 100) / 12)
            for h in range(1, int(min(cutoff * 3, 9000) / f) + 1):
                x += np.sin(2 * np.pi * f * h * t + i * 1.7 + cents * h) / h / (1 + (f * h / cutoff) ** 4)
    return x / len(chord) / 3 * np.minimum(t / attack, 1) * np.minimum((seconds - t) / min(0.4, seconds / 3), 1)


class Song:
    def __init__(self, bpm, bars, swing=0.0, seed=7):
        self.beat, self.bars, self.swing = 60 / bpm, bars, swing
        self.n = round(bars * 4 * self.beat * SR)
        self.rng = np.random.default_rng(seed)
        self.music, self.drums, self.room = (np.zeros((self.n, 2)) for _ in range(3))
        self.kicks = []

    def put(self, beat, x, gain, pan=0.0, room=0.2, bus=None, loose=0.004):
        """Soma dando a volta: o que passa do fim cai no começo, e a emenda some."""
        step = beat * 4
        if self.swing and round(step) % 2:
            beat += self.swing / 4
        at = int((beat * self.beat + self.rng.uniform(0, loose)) * SR)
        gain *= self.rng.uniform(0.9, 1.05)
        side = np.stack([x * min(1, 1 - pan), x * min(1, 1 + pan)], 1) * gain
        while len(side):
            at %= self.n
            part = side[: self.n - at]
            (self.music if bus is None else bus)[at : at + len(part)] += part
            self.room[at : at + len(part)] += part * room
            side, at = side[len(part) :], at + len(part)

    def note(self, ins, beat, m, beats, gain, pan=0.0, room=0.2):
        self.put(beat, tuned(ins, m, beats * self.beat), gain, pan, room)

    def pad(self, beat, chord, beats, gain, cutoff=1800, attack=0.4):
        self.put(beat, pad(chord, beats * self.beat + 0.25, cutoff, attack), gain, 0, 0.45, loose=0)

    def hit(self, drum, bar, pattern, gain, pan=0.0, room=0.06):
        """Um caractere por semicolcheia: X forte, x normal, o fraco, r rufo de dois."""
        for s, c in enumerate(pattern):
            if c not in "Xxor":
                continue
            beat = bar * 4 + s * 4 / len(pattern)
            level = gain * {"X": 1.15, "x": 1, "o": 0.45, "r": 0.7}[c]
            for k in range(2 if c == "r" else 1):
                self.put(beat + k / 8, read(drum), level, pan, room, self.drums, 0.002)
            if drum.startswith("kick") and c != "o":
                self.kicks.append(beat)

    def render(self, name, duck=0.0, room=0.5, tail=1.4):
        if duck:  # a música abaixa a cada bumbo e volta: é o que faz respirar na batida
            t = np.arange(int(0.32 * SR)) / 0.32 / SR
            dip = duck * (1 - t) ** 1.5
            level = np.ones(self.n)
            for k in self.kicks:
                i = (int(k * self.beat * SR) + np.arange(len(dip))) % self.n
                level[i] = np.minimum(level[i], 1 - dip)
            self.music *= level[:, None]
        t = np.arange(int(tail * 2 * SR)) / SR
        f = np.fft.rfftfreq(self.n, 1 / SR)
        x = self.music + self.drums
        for c in (0, 1):
            ir = np.zeros(self.n)
            m = min(self.n, len(t))
            ir[:m] = (self.rng.standard_normal(len(t)) * np.exp(-t * 6.9 / tail) * np.minimum(t / 0.01, 1))[:m]
            wet = np.fft.rfft(self.room[:, c]) * np.fft.rfft(ir / np.sqrt((ir**2).sum()))
            wet *= (f / (f + 220)) / (1 + (f / 6000) ** 2)
            spec = np.fft.rfft(x[:, c]) + wet * room
            x[:, c] = np.fft.irfft(spec * (1 - 1 / (1 + (f / 32) ** 4)), self.n)
        x = np.tanh(x / np.percentile(np.abs(x), 99.7) * 0.85)
        save(name, x / np.abs(x).max() * 0.9)


def save(name, x):
    """Grava em -15 LUFS com ganho fixo: normalização que muda ao longo do tempo estragaria a emenda."""
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, "a.wav")
        with wave.open(wav, "wb") as w:
            w.setnchannels(2), w.setsampwidth(2), w.setframerate(SR)
            w.writeframes((x * 32767).astype("<i2").tobytes())
        log = subprocess.run(["ffmpeg", "-hide_banner", "-i", wav, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True, encoding="utf-8").stderr
        gain = -15 - float(re.findall(r"I:\s+(-?[\d.]+) LUFS", log)[-1])
        out = OUT / f"estilo-{name}.mp3"
        limit = f"volume={gain:.2f}dB,alimiter=limit=0.84:level=disabled"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav, "-af", limit, "-ar", str(SR), "-b:a", "128k", str(out)], check=True)
    print(f"✓ {out.name}  {len(x) / SR:.1f} s", flush=True)


def deg(chord, i):
    """Nota número i do acorde, subindo oitavas. A melodia escrita assim nunca sai do tom."""
    return chord[i % len(chord)] + 12 * (i // len(chord))


def tune(s, ins, bar, chord, phrase, gain, up=12, pan=0.1, room=0.4):
    for beat, i, beats in phrase:
        s.note(ins, bar * 4 + beat, deg(chord, i) + up, beats, gain, pan, room)


# Em todas: blocos de 4 compassos. O primeiro já tem ritmo (o Reel não espera), o terceiro respira e o último é o mais cheio.


def lofi():
    s = Song(82, 16, swing=0.22)
    prog = [([53, 57, 60, 64], 38), ([53, 57, 59, 64], 43), ([52, 55, 59, 62], 36), ([55, 59, 60, 64], 33)]
    phrases = [[(0.5, 2, 1), (1.5, 3, 0.5), (2, 2, 2)], [(1, 3, 1), (2.5, 1, 1.5)], [(0.5, 2, 0.5), (1, 3, 0.5), (1.5, 4, 2)], [(2, 2, 1), (3, 1, 1)]]
    for b in range(16):
        ch, root = prog[b % 4]
        full = [1, 2, 1, 3][b // 4]
        for beat, beats, g in ((0, 2.4, 0.2), (2.5, 1.4, 0.13)):
            for k, m in enumerate(ch):
                s.note("electric_piano", b * 4 + beat + k * 0.02, m, beats, g, (k - 1.5) * 0.15, 0.35)
        s.note("upright_bass", b * 4, root, 1.7, 0.5, 0, 0.05)
        s.note("upright_bass", b * 4 + 2.5, root + (7 if root < 40 else -5), 1.2, 0.36, 0, 0.05)
        if b // 4 != 2 or b % 4 > 1:
            s.hit("kick_soft", b, "X......x..x.....", 0.75)
            s.hit("snare_brush", b, "....x.......x..o", 0.5, 0.05, 0.2)
            s.hit("rim_click", b, "....x.......x...", 0.22, -0.1, 0.2)
        s.hit("hat_closed", b, "x.o.x.o.x.o.x.oo", 0.13, 0.25)
        if full >= 2:
            tune(s, "felt_piano", b, ch, phrases[b % 4], 0.24)
        if full == 3:
            tune(s, "nylon_guitar", b, ch, [(0, 0, 1), (1, 1, 1), (2, 2, 1), (3, 1, 1)], 0.12, 0, -0.35)
    for beat in range(0, 64, 16):
        s.put(beat, read("crackle_vinyl"), 0.035, 0, 0, s.drums)
    s.render("lofi", 0.12, 0.4)


def house():
    s = Song(124, 32)
    prog = [([57, 60, 64, 69], 33), ([57, 60, 65, 69], 41), ([55, 60, 64, 67], 36), ([55, 59, 62, 67], 43)]
    for b in range(32):
        ch, root = prog[b % 4]
        part = [1, 2, 3, 3, 0, 1, 3, 4][b // 4]
        if part:
            s.hit("kick_punch", b, "X...x...x...x...", 0.9)
            s.hit("kick_electro", b, "x...x...x...x...", 0.35)
            s.hit("clap_group", b, "....x.......x...", 0.4, 0, 0.25)
        if part >= 2 or not part:
            s.hit("hat_electro", b, "xoxoxoxoxoxoxoxo", 0.12, 0.2)
        if part >= 2:
            s.hit("shaker_tick", b, "o.xoo.xoo.xoo.xo", 0.16, -0.3)
            for k in range(8):
                s.note("round_bass", b * 4 + k * 0.5 + (0.25 if k % 2 else 0.5) * (k % 2 == 0), root + (12 if k % 4 == 3 else 0), 0.35, 0.42, 0, 0.02)
        for beat in (0, 0.75, 1.5, 2.75):  # piano no contratempo, a marca do estilo
            for k, m in enumerate(ch):
                s.note("felt_piano", b * 4 + beat, m + (12 if part >= 3 else 0), 0.6, 0.15, (k - 1.5) * 0.2, 0.3)
        s.pad(b * 4, ch, 4, 0.5 if part else 0.8, 900 + 500 * part)
        if part >= 3:
            tune(s, "soft_pluck", b, ch, [(0, 2, 0.4), (0.75, 3, 0.4), (1.5, 4, 0.4), (2.5, 3, 0.4), (3.25, 2, 0.4)], 0.22, 12, 0.3)
        if b % 8 == 0 and part:
            s.hit("crash_bright", b, "o...............", 0.4, 0, 0.3)
        if b % 8 == 7:
            s.hit("snare_tight", b, "........x.x.xxxx", 0.3, 0, 0.2)
    s.render("house", 0.55, 0.4)


def tech():
    s = Song(110, 24)
    prog = [([52, 55, 59, 64], 40), ([52, 55, 60, 64], 36), ([50, 55, 59, 62], 43), ([50, 54, 57, 62], 38)]
    steps = [0, 2, 4, 2, 3, 5, 4, 2, 0, 2, 4, 6, 5, 4, 3, 2]
    for b in range(24):
        ch, root = prog[b // 2 % 4]
        part = [1, 2, 3, 0, 2, 4][b // 4]
        for k, i in enumerate(steps):
            s.note("soft_pluck", b * 4 + k / 4, deg(ch, i) + 12, 0.3, 0.12 + 0.05 * (k % 4 == 0), 0.35 if k % 2 else -0.35, 0.35)
        s.pad(b * 4, ch, 4, 0.55, 700 + 250 * part, 0.6)
        if part:
            s.hit("kick_punch", b, "X.......x.x....." if b % 2 else "X.......x.......", 0.8)
            s.hit("rim_click", b, "....x.......x...", 0.35, 0.1, 0.3)
            s.hit("hat_electro", b, "..x...x...x...xo", 0.14, 0.25)
        if part >= 2:
            for beat, beats in ((0, 1.4), (1.5, 0.45), (2.5, 1.3)):
                s.note("sub_bass", b * 4 + beat, root, beats, 0.55, 0, 0)
                s.note("round_bass", b * 4 + beat, root, beats, 0.2, 0, 0)
            s.hit("clap_electro", b, "....x.......x...", 0.22, 0, 0.3)
        if part >= 3:
            tune(s, "glass_pluck", b, ch, [[(0, 4, 1), (1.5, 5, 1), (3, 3, 1)], [(0.5, 4, 1), (2, 2, 1.5)]][b % 2], 0.17, 12, 0.15)
        if part == 4:
            s.hit("shaker_tick", b, "oxoxoxoxoxoxoxox", 0.13, -0.3)
    s.render("tech", 0.35, 0.45)


def trap():
    s = Song(140, 32)
    prog = [([54, 57, 61, 66], 30), ([54, 57, 62, 66], 38), ([52, 57, 61, 64], 33), ([52, 56, 59, 64], 28)]
    hats = ["x.x.x.x.x.x.x.x.", "x.x.x.r.x.x.rrx.", "x.x.xrx.x.x.x.x.", "x.x.x.x.rrrrx.x."]
    for b in range(32):
        ch, root = prog[b // 2 % 4]
        part = [1, 2, 3, 3, 0, 2, 3, 3][b // 4]
        tune(s, "handpan" if part < 3 else "glass_pluck", b, ch, [[(0, 2, 1.5), (1.5, 1, 1), (3, 3, 1)], [(0, 2, 1), (1, 0, 1), (2.5, 1, 1.5)]][b % 2], 0.26, 0 if part < 3 else 12, 0, 0.6)
        s.pad(b * 4, ch, 4, 0.4, 600, 0.8)
        if part:
            s.hit("hat_electro", b, hats[b % 4], 0.2, 0.15)
            s.hit("clap_electro", b, "........X.......", 0.5, 0, 0.25)
            s.hit("snare_tight", b, "........x.......", 0.4, 0, 0.15)
        if part >= 2:
            pattern = "X.....x...x....." if b % 2 else "X..x......x....."
            s.hit("kick_punch", b, pattern, 0.85)
            for k, c in enumerate(pattern):
                if c != ".":
                    s.note("sub_bass", b * 4 + k / 4, root + 12 if root < 30 else root, 1.6, 0.75, 0, 0)
        if part == 3:
            tune(s, "pizzicato", b, ch, [(0.5, 2, 0.4), (1.25, 3, 0.4), (2.5, 2, 0.4), (3.25, 1, 0.4)], 0.18, 12, -0.4)
        if b % 16 == 8:
            s.hit("crash_dark", b, "o...............", 0.4, 0, 0.3)
    s.render("trap", 0.25, 0.5, 2.0)


def funk():
    s = Song(130, 32)
    prog = [([57, 60, 64, 69], 33), ([57, 60, 64, 69], 33), ([55, 59, 62, 67], 31), ([53, 57, 60, 65], 29)]
    riff = [(0, 0), (0.75, 0), (1.5, 2), (2, 1), (2.75, 0), (3.5, 1)]
    for b in range(32):
        ch, root = prog[b % 4]
        part = [1, 2, 3, 0, 2, 3, 1, 4][b // 4]
        if part:  # tum, tcha, tcha, tum-tum, tcha
            s.hit("kick_punch", b, "X.......x.x.....", 0.95)
            s.hit("kick_electro", b, "x.......x.x.....", 0.4)
            s.hit("snare_electro", b, "...x..x.....X...", 0.5, 0, 0.12)
            s.hit("clap_electro", b, "...o..o.....x...", 0.3, 0, 0.15)
        s.hit("conga_open", b, "...x..x...x.x..." if b % 2 else "...x..x.....x.xx", 0.32, 0.25)
        s.hit("conga_muted", b, "x.o.x..ox.o..o..", 0.22, -0.25)
        if part >= 2:
            s.hit("shaker_tick", b, "xoxoxoxoxoxoxoxo", 0.13, 0.35)
            for beat in (0, 2, 2.5):
                s.note("sub_bass", b * 4 + beat, root + 12 if root < 30 else root, 0.7, 0.6, 0, 0)
        if part != 1:
            for beat, i in riff:
                s.note("pizzicato", b * 4 + beat, deg(ch, i) + 12, 0.45, 0.24, 0.1, 0.25)
                s.note("soft_pluck", b * 4 + beat, deg(ch, i) + 12, 0.35, 0.2, -0.1, 0.25)
        if part >= 3:
            tune(s, "marimba", b, ch, [(0.5, 4, 0.5), (1.25, 3, 0.5), (2.25, 5, 0.5), (3, 4, 0.5)], 0.2, 12, -0.35)
        if b % 4 == 3:
            s.hit("bongo_high", b, "........x.xxxoxx", 0.35, 0.3)
    s.render("funk", 0.2, 0.3, 0.9)


def cinematico():
    s = Song(88, 20)
    prog = [([50, 57, 62, 65], 38), ([50, 58, 62, 65], 34), ([53, 57, 60, 65], 41), ([52, 55, 60, 64], 36)]
    for b in range(20):
        ch, root = prog[b % 4]
        part = b // 4  # cresce do começo ao fim
        s.pad(b * 4, ch + ([ch[-1] + 12] if part > 2 else []), 4, 0.6 + 0.12 * part, 900 + 450 * part, 0.6)
        s.pad(b * 4, [root, root + 12], 4, 0.35 + 0.1 * part, 500, 0.3)
        for k in range(8):
            s.note("pizzicato", b * 4 + k / 2, deg(ch, [0, 1, 2, 1, 3, 2, 1, 2][k]) + (12 if part > 1 and k % 2 else 0), 0.45, 0.17 + 0.03 * part, 0.3 if k % 2 else -0.3, 0.5)
        tune(s, "felt_piano", b, ch, [(0, 3, 3), (3, 2, 1)] if b % 2 else [(0, 2, 2), (2, 3, 2)], 0.22 + 0.03 * part, 12, 0, 0.6)
        if part >= 1:
            s.hit("bass_drum_orchestral", b, "X.......o.......", 0.45, 0, 0.3)
        if part >= 2:
            s.hit("tom_floor", b, "x..x..x.x..x..x." if part > 2 else "x.....x.x.....x.", 0.4, 0.1, 0.35)
        if part >= 3:
            s.hit("tom_mid", b, "..o..o...o..o.xx", 0.3, -0.25, 0.35)
        if part >= 2 and b % 4 == 0:
            s.hit("cymbal_orchestral", b, "x...............", 0.28, 0, 0.4)
    s.render("cinematico", 0, 0.8, 2.8)


def corporativo():
    s = Song(118, 32)
    prog = [([55, 60, 64, 67], 36), ([55, 59, 62, 67], 43), ([57, 60, 64, 69], 45), ([53, 57, 60, 65], 41)]
    for b in range(32):
        ch, root = prog[b % 4]
        part = [1, 2, 3, 3, 1, 2, 3, 4][b // 4]
        for k in range(8):
            s.note("muted_guitar", b * 4 + k / 2, deg(ch, [0, 2, 1, 2, 3, 2, 1, 2][k]), 0.45, 0.22, 0.35, 0.2)
        for k, m in enumerate(ch):
            s.note("felt_piano", b * 4, m, 3.8, 0.17, (k - 1.5) * 0.15, 0.4)
        if part >= 2:
            s.hit("kick_punch", b, "X.......x.x....." if part > 2 else "X.......x.......", 0.75)
            s.hit("clap_group", b, "....x.......x...", 0.32, 0, 0.3)
            s.hit("snap_finger", b, "....x.......x...", 0.2, 0.2, 0.3)
            for beat, beats in ((0, 1.8), (2, 0.9), (3, 0.9)):
                s.note("round_bass", b * 4 + beat, root, beats, 0.36, 0, 0.02)
        if part >= 3:
            s.hit("shaker_tick", b, "x.o.x.o.x.o.x.o.", 0.18, -0.3)
            s.pad(b * 4, ch, 4, 0.4, 1600)
            tune(s, "soft_pluck", b, ch, [[(0, 3, 0.8), (1, 4, 0.8), (2, 5, 1.4), (3.5, 4, 0.5)], [(0, 4, 1.4), (1.5, 3, 0.5), (2, 2, 1.8)]][b % 2], 0.24, 12, -0.15)
        if part == 4:
            s.hit("tambourine_hit", b, "....x.......x...", 0.16, 0.35)
        if b % 8 == 0 and part > 1:
            s.hit("crash_bright", b, "o...............", 0.35, 0, 0.3)
    s.render("corporativo", 0.2, 0.45)


def fofo():
    s = Song(112, 32, swing=0.1)
    prog = [([53, 57, 60, 65], 41), ([53, 57, 62, 65], 38), ([53, 58, 62, 65], 34), ([52, 55, 58, 60], 36)]
    phrases = [[(0, 3, 0.5), (0.5, 2, 0.5), (1, 3, 0.5), (2, 4, 1)], [(0, 3, 0.5), (1, 2, 0.5), (1.5, 1, 0.5), (2, 2, 1)], [(0, 4, 0.5), (0.5, 3, 0.5), (1.5, 4, 0.5), (2, 5, 1)], [(0, 4, 0.5), (1, 3, 0.5), (2, 2, 0.5), (3, 3, 0.5)]]
    for b in range(32):
        ch, root = prog[b % 4]
        part = [1, 2, 3, 0, 1, 2, 3, 4][b // 4]
        for k, beat in enumerate((0, 1, 1.5, 2.5, 3)):  # levada de violãozinho
            for j, m in enumerate(ch):
                s.note("nylon_guitar", b * 4 + beat + j * 0.03, m + 12, 0.45, 0.12 if k else 0.16, 0.3, 0.25)
        for beat, m in ((0, root), (2, root + 7 if root < 40 else root - 5)):
            s.note("pizzicato" if root + 12 >= 48 else "upright_bass", b * 4 + beat, m + (12 if root + 12 >= 48 else 0), 0.9, 0.42, 0, 0.1)
        if part:
            s.hit("cajon_bass", b, "X.......x.......", 0.6)
            s.hit("snap_finger", b, "....x.......x...", 0.38, -0.1, 0.25)
            s.hit("shaker_tick", b, "x.oxx.oxx.oxx.ox", 0.15, -0.35)
            tune(s, "marimba", b, ch, phrases[b % 4], 0.36, 12, -0.1)
        if part >= 2:
            tune(s, "pizzicato", b, ch, [(0.5, 1, 0.4), (1.5, 2, 0.4), (2.5, 1, 0.4), (3.5, 2, 0.4)], 0.22, 0, 0.4)
        if part >= 3:
            s.hit("clap_hands", b, "....x.......x.x.", 0.3, 0.15, 0.3)
            tune(s, "soft_pluck", b, ch, phrases[b % 4], 0.12, 24, 0.25)
        if part == 4:
            s.hit("tambourine_hit", b, "..x...x...x...x.", 0.15, 0.3)
    s.render("fofo", 0, 0.35, 1.1)


def synthwave():
    s = Song(100, 24)
    prog = [([57, 60, 64, 69], 33), ([53, 57, 60, 65], 29), ([55, 60, 64, 67], 36), ([55, 59, 62, 67], 31)]
    for b in range(24):
        ch, root = prog[b // 2 % 4]
        part = [1, 2, 3, 0, 2, 4][b // 4]
        s.pad(b * 4, ch, 4, 0.75, 1500 if part else 2400, 0.25)
        for k in range(8):
            s.put(b * 4 + k / 2, pad([root + (12 if k % 4 == 3 else 0)], 0.27, 900, 0.005), 0.75 if part else 0.35, 0, 0.03)
        for k in range(16):
            if part != 1:
                s.note("glass_pluck", b * 4 + k / 4, deg(ch, [0, 1, 2, 3, 4, 3, 2, 1][k % 8]) + 12, 0.35, 0.1, 0.4 if k % 2 else -0.4, 0.4)
        if part:
            s.hit("kick_electro", b, "X.......x.......", 0.7)
            s.hit("kick_punch", b, "x.......x.......", 0.45)
            s.hit("snare_fat", b, "....x.......x...", 0.45, 0, 0.7)
            s.hit("snare_electro", b, "....x.......x...", 0.35, 0, 0.7)
            s.hit("hat_electro", b, "x.x.x.x.x.x.x.xo", 0.14, 0.2)
        if part >= 3:
            for beat, i, beats in ([(0, 3, 1.5), (1.5, 4, 1), (3, 5, 1)], [(0, 4, 2.5), (3, 3, 1)])[b % 2]:
                s.put(b * 4 + beat, pad([deg(ch, i) + 12], beats * 0.6, 2600, 0.03), 0.42, 0.05, 0.5)
        if b % 4 == 3:
            s.hit("tom_mid", b, "..........x.x...", 0.4, -0.2, 0.5)
            s.hit("tom_floor", b, "..............xx", 0.45, 0.2, 0.5)
    s.render("synthwave", 0.35, 0.55, 1.8)


def suspense():
    s = Song(76, 16)
    prog = [([50, 53, 57, 61], 38), ([50, 53, 58, 61], 34), ([49, 52, 55, 58], 37), ([49, 52, 57, 61], 33)]
    for b in range(16):
        ch, root = prog[b // 2 % 4]
        part = b // 4
        s.pad(b * 4, ch, 4, 0.55 + 0.1 * part, 500 + 250 * part, 1.2)
        for k in range(8):
            s.note("sub_bass", b * 4 + k / 2, root, 0.4, 0.42 if k % 4 else 0.55, 0, 0)
        s.hit("rim_click", b, "x...o...x...o...", 0.16, 0.3, 0.6)
        if part:
            s.hit("kick_deep", b, "X.x.............", 0.6, 0, 0.3)
        tune(s, "felt_piano", b, ch, [[(0, 3, 3)], [(1, 2, 2), (3, 3, 1)]][b % 2], 0.24, 12, 0.2, 0.8)
        if part >= 2:
            for k in range(8):
                s.note("pizzicato", b * 4 + k / 2 + 0.25, deg(ch, k % 3), 0.35, 0.16, -0.35, 0.5)
        if part == 3:
            s.hit("tom_floor", b, "x.....x.x...x.xx", 0.4, 0, 0.4)
    s.render("suspense", 0, 0.8, 3.0)


def bossa():
    s = Song(132, 32)
    prog = [([53, 57, 60, 64], 38), ([53, 59, 62, 64], 43), ([52, 55, 59, 62], 36), ([49, 55, 58, 64], 33)]
    guitar = ["x..x..x...x..x..", "..x..x..x..x..x."]
    phrases = [[(0, 3, 1.5), (1.5, 2, 1), (3, 3, 1)], [(0, 2, 2), (2.5, 1, 1)], [(0.5, 3, 1), (1.5, 4, 1), (3, 3, 1)], [(0, 2, 1), (1.5, 1, 2)]]
    for b in range(32):
        ch, root = prog[b // 2 % 4]
        part = [1, 2, 3, 2, 1, 3, 2, 4][b // 4]
        for k, c in enumerate(guitar[b % 2]):
            if c == "x":
                for j, m in enumerate(ch):
                    s.note("nylon_guitar", b * 4 + k / 4 + j * 0.01, m, 0.6, 0.2, 0.15, 0.25)
        fifth = root + 7 if root < 40 else root - 5
        for beat, m in ((0, root), (1.5, root), (2, fifth), (3.5, fifth)):
            s.note("upright_bass", b * 4 + beat, m, 0.9 if beat in (0, 2) else 0.4, 0.46 if beat in (0, 2) else 0.28, 0, 0.05)
        s.hit("shaker_tick", b, "xooxxooxxooxxoox", 0.13, -0.3)
        s.hit("kick_soft", b, "x.....xxx.....xx", 0.35)
        if part >= 2:
            s.hit("rim_click", b, "x..x..x...x..x.." if b % 2 == 0 else "..x...x..x...x..", 0.28, 0.2, 0.25)
            tune(s, "felt_piano", b, ch, phrases[b % 4], 0.26, 12, -0.15)
        if part >= 3:
            tune(s, "marimba", b, ch, [(0.5, 1, 0.5), (2, 2, 0.5), (3.5, 3, 0.5)], 0.14, 12, 0.4)
        if part == 4:
            s.hit("ride_ping", b, "x...x.x.x...x.x.", 0.07, 0.3, 0.2)
    s.render("bossa", 0, 0.35, 1.2)


def emocional():
    s = Song(72, 16)
    prog = [([53, 57, 60, 65], 41), ([52, 55, 60, 64], 36), ([53, 57, 62, 65], 38), ([53, 58, 62, 65], 34)]
    phrases = [[(0, 3, 2), (2, 4, 1.5), (3.5, 3, 0.5)], [(0, 2, 3)], [(0, 3, 1), (1, 4, 1), (2, 5, 2)], [(0, 4, 2), (2, 3, 2)]]
    for b in range(16):
        ch, root = prog[b % 4]
        part = b // 4
        for k in range(8):
            s.note("felt_piano", b * 4 + k / 2, deg(ch, [0, 1, 2, 3, 2, 3, 2, 1][k]), 1.6, 0.17 + 0.02 * part, (k % 3 - 1) * 0.2, 0.5)
        s.note("felt_piano", b * 4, max(root, 40), 3.8, 0.24, 0, 0.4)
        if part:
            tune(s, "felt_piano", b, ch, phrases[b % 4], 0.3, 12, 0.05, 0.6)
            s.pad(b * 4, ch, 4, 0.3 + 0.12 * part, 700 + 350 * part, 1.0)
        if part >= 2:
            s.note("upright_bass", b * 4, root, 3.6, 0.34, 0, 0.1)
            tune(s, "nylon_guitar", b, ch, [(0.25, 1, 1), (1.25, 2, 1), (2.25, 1, 1), (3.25, 2, 1)], 0.1, 0, 0.4)
        if part == 3:
            s.hit("bass_drum_orchestral", b, "o...............", 0.4, 0, 0.4)
    s.render("emocional", 0, 0.8, 2.6)


STYLES = [lofi, house, tech, trap, funk, cinematico, corporativo, fofo, synthwave, suspense, bossa, emocional]

if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    wanted = sys.argv[1:]
    unknown = set(wanted) - {f.__name__ for f in STYLES}
    if unknown:
        sys.exit(f"✗ Não existe: {', '.join(sorted(unknown))}. Estilos: {', '.join(f.__name__ for f in STYLES)}")
    build_kit()
    OUT.mkdir(parents=True, exist_ok=True)
    for style in STYLES:
        if not wanted or style.__name__ in wanted:
            style()
