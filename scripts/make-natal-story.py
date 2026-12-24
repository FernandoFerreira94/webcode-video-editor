"""Trilha do story de Natal (15 s): a mesma banda de make-natal-agenda.py, com a primeira frase de "Jingle Bells" e a cadência final.
As entradas seguem src/library/natal3d/equipe.ts. Uso: python scripts/make-natal-story.py -> public/music/natal-story.mp3"""
import importlib.util
from pathlib import Path

import numpy as np

spec = importlib.util.spec_from_file_location("banda", Path(__file__).with_name("make-natal-agenda.py"))
banda = importlib.util.module_from_spec(spec)
spec.loader.exec_module(banda)

banda.END = 15.0
banda.N = int(banda.SR * banda.END)
banda.dry, banda.wet = np.zeros((banda.N, 2)), np.zeros((banda.N, 2))
banda.FORM = banda.FORM[:4] + banda.FORM[-2:]
banda.TUNE = banda.TUNE[:4] + banda.TUNE[-2:]
banda.music("natal-story", talk=(5, 6))
print("ok")
