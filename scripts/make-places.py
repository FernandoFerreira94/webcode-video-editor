"""Gera os cenários de lugar (public/scenes/*.jpg) a partir de panorâmicas 360° CC0 do Poly Haven.

A panorâmica permite olhar de baixo para cima, no mesmo ângulo de quem grava com o celular na mesa;
uma foto comum de escritório fica com a perspectiva errada atrás do rosto.

Uso: python scripts/make-places.py <pasta com os JPG 8K do Poly Haven>
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

# 1080x1920 com 20% de folga para o zoom lento da cena.
WIDTH, HEIGHT = 1296, 2304
VERTICAL_FOV = 72

# cenário: (arquivo no Poly Haven, direção em graus, inclinação para cima em graus, ganho de luz)
PLACES = {
    'escritorio': ('poly_haven_studio', -112, 14, 1),
    'escritorio-verde': ('photo_studio_loft_hall', -80, 10, 1),
    'home-office': ('poly_haven_studio', 86, 8, 1),
    'cafe': ('comfy_cafe', 44, 12, 1),
    'loft-claro': ('brown_photostudio_02', -78, 12, 1.35),
    'estudio-neon': ('neon_photostudio', 12, 12, 1),
    'estudio-escuro': ('neon_photostudio', -58, 12, 1),
    'lounge': ('wooden_lounge', 2, 14, 1),
    'bar-azul': ('colorful_studio', 172, 12, 1),
    'estudio-tv': ('tv_studio', 112, 12, 1),
}


def perspective(pano: np.ndarray, yaw: float, pitch: float, gain: float) -> Image.Image:
    h, w = pano.shape[:2]
    focal = HEIGHT / 2 / np.tan(np.radians(VERTICAL_FOV / 2))
    x, y = np.meshgrid(np.arange(WIDTH) - WIDTH / 2 + 0.5, HEIGHT / 2 - np.arange(HEIGHT) - 0.5)
    tilt = np.radians(pitch)
    up = y * np.cos(tilt) + focal * np.sin(tilt)
    ahead = focal * np.cos(tilt) - y * np.sin(tilt)
    u = ((np.arctan2(x, ahead) + np.radians(yaw)) / (2 * np.pi) + 0.5) % 1 * w - 0.5
    v = (0.5 - np.arctan2(up, np.hypot(x, ahead)) / np.pi) * h - 0.5
    u0, v0 = np.floor(u).astype(int), np.clip(np.floor(v).astype(int), 0, h - 2)
    fu, fv = (u - u0)[..., None], (v - v0)[..., None]
    u1 = (u0 + 1) % w
    u0 = u0 % w
    top = pano[v0, u0] * (1 - fu) + pano[v0, u1] * fu
    bottom = pano[v0 + 1, u0] * (1 - fu) + pano[v0 + 1, u1] * fu
    return Image.fromarray(np.clip((top * (1 - fv) + bottom * fv) * gain + 0.5, 0, 255).astype(np.uint8))


def main() -> None:
    source = Path(sys.argv[1])
    out = Path(__file__).resolve().parent.parent / 'public' / 'scenes'
    out.mkdir(parents=True, exist_ok=True)
    for name, (pano_id, yaw, pitch, gain) in PLACES.items():
        pano = np.asarray(Image.open(source / f'{pano_id}.jpg').convert('RGB'))
        perspective(pano, yaw, pitch, gain).save(out / f'{name}.jpg', quality=90)
        print(name)


if __name__ == '__main__':
    main()
