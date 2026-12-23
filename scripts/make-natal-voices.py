"""Falas do fim do Reel de Natal na ElevenLabs, uma voz por integrante (as mesmas do Reel "A Bubbly nunca dorme").
Gasta crédito: só gera o que ainda não existe em out/voz. Uso: python scripts/make-natal-voices.py
Precisa de ELEVENLABS_API_KEY em .env.local (desta pasta ou da pasta principal do editor)."""
import json
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "out" / "voz"
VOICES = {
    "bubbly": "xcNJswC7UcxsIiCuih19",
    "topete": "71UaF1rBHO8vXlliAqQg",
    "rabo": "cabLxBh81HurPAAJfEHo",
    "dino": "FCz3L3RfMxGO6lqZOqrl",
    "bone": "71UaF1rBHO8vXlliAqQg",
    "barba": "qwLVhQxwMHlULK9Zp6TB",
}
LINES = {
    "topete": "[excited] Feliz Natal!",
    "rabo": "[cheerful] Boas festas!",
    "dino": "[excited] Muita felicidade!",
    "bone": "[happy] Muita paz!",
    "barba": "[laughs] E muita riqueza!",
    "bubbly": "[warm] É o que a Bubbly deseja pra você!",
    "todos-topete": "[shouting] [excited] Feliz Natal!",
    "todos-rabo": "[shouting] [excited] Feliz Natal!",
    "todos-dino": "[shouting] [excited] Feliz Natal!",
    "todos-bone": "[shouting] [happy] Feliz Natal!",
    "todos-barba": "[shouting] [happy] Feliz Natal!",
    "todos-bubbly": "[shouting] [excited] Feliz Natal!",
}


def key():
    for folder in (ROOT, ROOT.parent / "webcode-video-editor"):
        env = folder / ".env.local"
        if env.exists():
            for line in env.read_text(encoding="utf-8").splitlines():
                if line.startswith("ELEVENLABS_API_KEY="):
                    return line.split("=", 1)[1].strip().strip('"')
    sys.exit("Falta ELEVENLABS_API_KEY em .env.local")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    secret = key()
    for name, text in LINES.items():
        path = OUT / f"{name}.mp3"
        if path.exists():
            continue
        body = json.dumps({"text": text, "model_id": "eleven_v3", "language_code": "pt"}).encode()
        url = f"https://api.elevenlabs.io/v1/text-to-speech/{VOICES[name.split('-')[-1]]}?output_format=mp3_44100_128"
        request = urllib.request.Request(url, body, {"xi-api-key": secret, "Content-Type": "application/json", "Accept": "audio/mpeg"})
        try:
            with urllib.request.urlopen(request, timeout=90) as response:
                path.write_bytes(response.read())
            print("ok", name)
        except Exception as error:  # segue para as outras falas; rodar de novo só refaz as que faltaram
            print("falhou", name, error, file=sys.stderr)


if __name__ == "__main__":
    main()
