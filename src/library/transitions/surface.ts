import type React from 'react';

/**
 * Material das cortinas: a cor cobre tudo (o corte se esconde atrás dela), mas tem luz de um lado, sombra do outro,
 * filete na beira e sombra no vídeo. Cor lisa parecia tela apagada.
 */
export const sheet = (color: string, angle = 180, depth = 1): React.CSSProperties => ({
  background: `linear-gradient(${angle}deg, rgba(255,255,255,${0.24 * depth}) 0%, rgba(255,255,255,${0.05 * depth}) 24%, rgba(0,0,0,0) 55%, rgba(0,0,0,${0.2 * depth}) 100%), ${color}`,
  boxShadow: `inset 0 0 0 2px rgba(255,255,255,${0.16 * depth}), 0 0 90px rgba(0,0,0,${0.5 * depth})`,
});
