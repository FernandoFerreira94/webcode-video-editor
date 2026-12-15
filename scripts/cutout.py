"""Recorta a pessoa do vídeo: gera um WebM transparente, do mesmo tamanho e duração do bruto.

Uso: python scripts/cutout.py <video.mp4> <saida.webm>

O modelo é o Robust Video Matting (GPL-3.0), que fica só no PC, em models/ (fora do git):
https://github.com/PeterL1n/RobustVideoMatting/releases/download/v1.0.0/rvm_mobilenetv3_fp32.onnx
Ele usa os quadros anteriores como memória, por isso a borda não treme de um quadro para o outro.
"""
import json
import subprocess
import sys
from fractions import Fraction
from pathlib import Path

import numpy as np
import onnxruntime as ort

MODEL = Path(__file__).resolve().parent.parent / 'models' / 'rvm_mobilenetv3_fp32.onnx'
# O modelo acha a silhueta numa cópia reduzida e refina a borda no tamanho original.
ANALYSIS_SIZE = 576


def probe(video: str) -> tuple[int, int, str, float]:
    out = subprocess.run(
        ['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
         'stream=width,height,avg_frame_rate:stream_side_data=rotation:format=duration', '-of', 'json', video],
        check=True, capture_output=True, text=True,
    ).stdout
    info = json.loads(out)
    stream = info['streams'][0]
    width, height = stream['width'], stream['height']
    # O ffmpeg já entrega os quadros girados; aqui só acompanhamos a troca de lados.
    if any(abs(int(d.get('rotation', 0))) % 180 == 90 for d in stream.get('side_data_list', [])):
        width, height = height, width
    return width, height, stream['avg_frame_rate'], float(info['format']['duration'])


def main() -> None:
    if len(sys.argv) != 3:
        sys.exit('Uso: python scripts/cutout.py <video.mp4> <saida.webm>')
    video, out = sys.argv[1:]
    if Path(out).exists() and Path(out).stat().st_mtime > Path(video).stat().st_mtime:
        print('O recorte deste vídeo já está pronto')
        return
    if not MODEL.exists():
        sys.exit(f'Falta o modelo de recorte em {MODEL}. O endereço está no começo deste arquivo.')
    width, height, rate, duration = probe(video)
    total = max(1, duration * Fraction(rate))
    session = ort.InferenceSession(str(MODEL), providers=['CPUExecutionProvider'])
    ratio = np.array([min(1.0, ANALYSIS_SIZE / max(width, height))], np.float32)
    memory = [np.zeros((1, 1, 1, 1), np.float32)] * 4

    reader = subprocess.Popen(
        ['ffmpeg', '-v', 'error', '-i', video, '-map', '0:v:0', '-vf', f'fps={rate},scale=in_color_matrix=bt709',
         '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
        stdout=subprocess.PIPE,
    )
    # Grava ao lado e só troca no fim: um recorte pela metade nunca parece pronto.
    partial = Path(out).with_suffix('.parcial.webm')
    writer = subprocess.Popen(
        ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{width}x{height}', '-r', rate,
         '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p',
         '-crf', '20', '-b:v', '0', '-deadline', 'realtime', '-cpu-used', '5', '-row-mt', '1', '-auto-alt-ref', '0',
         '-g', '30', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', str(partial)],
        stdin=subprocess.PIPE,
    )
    size = width * height * 3
    frames = 0
    while len(raw := reader.stdout.read(size)) == size:
        src = np.frombuffer(raw, np.uint8).reshape(height, width, 3).transpose(2, 0, 1)[None].astype(np.float32) / 255
        color, alpha, *memory = session.run(
            None, {'src': src, **{f'r{i + 1}i': m for i, m in enumerate(memory)}, 'downsample_ratio': ratio},
        )
        rgba = np.concatenate([color[0], alpha[0]]).transpose(1, 2, 0)
        writer.stdin.write((np.clip(rgba, 0, 1) * 255 + 0.5).astype(np.uint8).tobytes())
        frames += 1
        if frames % 15 == 0:
            print(f'progresso: {min(99, int(100 * frames / total))}', flush=True)
    writer.stdin.close()
    if reader.wait() or writer.wait() or not frames:
        partial.unlink(missing_ok=True)
        sys.exit('O ffmpeg não conseguiu recortar este vídeo.')
    partial.replace(out)
    print(f'Pronto: {frames} quadros em {out}')


if __name__ == '__main__':
    main()
