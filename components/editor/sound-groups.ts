/** Grupos da aba Sons, na ordem do painel. O prefixo do arquivo em public/sfx diz de onde o som vem. */
const GROUPS: [name: string, belongs: (src: string) => boolean][] = [
  ['Meus arquivos', (src) => !src.startsWith('sfx/')],
  ['Sons reais', (src) => src.startsWith('sfx/real-')],
  ['Ambiente', (src) => src.startsWith('sfx/ambiente-')],
  ['Efeitos', () => true],
];

const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Separa os sons por grupo. A busca ignora acento, porque os arquivos não têm ("água" acha "agua-torneira"). */
export const groupSounds = <T extends { src: string }>(sounds: T[], query = '', only: string | null = null) => {
  const wanted = plain(query.trim()).replace(/\s+/g, '-');
  return GROUPS.map(([name], i) => ({
    name,
    // O título do grupo já diz "real" ou "ambiente"; sem o prefixo o nome cabe no painel estreito.
    label: (sound: string) => (name === 'Sons reais' || name === 'Ambiente' ? sound.replace(/^(real|ambiente)-/, '') : sound),
    sounds: sounds.filter((s) => GROUPS.findIndex(([, belongs]) => belongs(s.src)) === i && plain(s.src).includes(wanted)),
  })).filter((g) => g.sounds.length && (!only || g.name === only));
};
