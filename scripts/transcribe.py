"""Transcrição local com tempo por palavra (faster-whisper).

Uso: python scripts/transcribe.py bruto.mp4 saida.json [--model small] [--lang pt]
Instalação: pip install faster-whisper
Roda na GPU (CUDA) se houver; senão usa a CPU.
"""
import argparse
import json
import sys


def main() -> int:
    # No Windows, saída redirecionada usa cp1252 e quebra com acento ou "✓".
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="replace")

    ap = argparse.ArgumentParser()
    ap.add_argument("input")
    ap.add_argument("output")
    ap.add_argument("--model", default="small")
    ap.add_argument("--lang", default="pt")
    a = ap.parse_args()

    try:
        from faster_whisper import WhisperModel
    except ImportError:
        print("faster-whisper não está instalado: pip install faster-whisper", file=sys.stderr)
        return 2

    try:
        model = WhisperModel(a.model, device="auto", compute_type="default")
    except Exception:
        model = WhisperModel(a.model, device="cpu", compute_type="int8")

    segments, info = model.transcribe(
        a.input,
        language=a.lang,
        word_timestamps=True,
        vad_filter=True,
        beam_size=5,
    )
    words = []
    for seg in segments:
        for w in seg.words or []:
            text = w.word.strip()
            if text:
                words.append({"text": text, "start": round(w.start, 3), "end": round(w.end, 3)})
        print(f"  {seg.start:6.1f}s  {seg.text.strip()}", flush=True)
        if info.duration:
            print(f"progresso: {100 * seg.end / info.duration:.0f}", flush=True)

    with open(a.output, "w", encoding="utf-8") as f:
        json.dump(words, f, ensure_ascii=False, indent=1)
    print(f"✓ {len(words)} palavras em {a.output}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
