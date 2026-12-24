import { useCallback, useEffect, useRef, useState } from 'react';

/** Prévia de áudio do painel: toca um arquivo por vez, clicar de novo para, e sair da aba também para. */
export const useAudition = () => {
  const player = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);

  const stop = useCallback(() => {
    player.current?.pause();
    player.current = null;
    setPlaying(null);
  }, []);
  useEffect(() => stop, [stop]);

  const toggle = (src: string) => {
    const same = playing === src;
    stop();
    if (same) return;
    const audio = new Audio(`/${src}`);
    // Só o som atual pode limpar o estado: o anterior ainda avisa que falhou depois de ser trocado.
    const done = () => player.current === audio && stop();
    audio.onended = done;
    player.current = audio;
    setPlaying(src);
    audio.play().catch(done);
  };

  return { playing, toggle, stop };
};
