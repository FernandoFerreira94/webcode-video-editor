/** Grupos da aba Sons, na ordem do painel. O começo do nome em public/sfx diz de onde o som vem. */
const GROUPS: { name: string; prefix: string }[] = [
  { name: 'Transições', prefix: 'transicao-' },
  { name: 'Animações', prefix: 'anima-' },
  { name: 'Objetos em movimento', prefix: 'move-' },
  { name: 'Sons reais', prefix: 'real-' },
  { name: 'Ambiente', prefix: 'ambiente-' },
];
const NAMES = ['Meus arquivos', ...GROUPS.map((g) => g.name), 'Efeitos'];

const groupOf = (src: string) => (src.startsWith('sfx/') ? (GROUPS.find((g) => src.startsWith(`sfx/${g.prefix}`))?.name ?? 'Efeitos') : 'Meus arquivos');

const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Separa os sons por grupo. A busca ignora acento, porque os arquivos não têm ("água" acha "agua-torneira"). */
export const groupSounds = <T extends { src: string }>(sounds: T[], query = '', only: string | null = null) => {
  const wanted = plain(query.trim()).replace(/\s+/g, '-');
  return NAMES.map((name) => {
    const prefix = GROUPS.find((g) => g.name === name)?.prefix ?? '';
    return {
      name,
      // O título do grupo já diz de onde vem; sem o prefixo o nome cabe no painel estreito.
      label: (sound: string) => (sound.startsWith(prefix) ? sound.slice(prefix.length) : sound),
      sounds: sounds.filter((s) => groupOf(s.src) === name && plain(s.src).includes(wanted)),
    };
  }).filter((g) => g.sounds.length && (!only || g.name === only));
};
