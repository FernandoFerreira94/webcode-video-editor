/** Músicas por estilo (public/music/estilo-*.mp3), compostas por scripts/make-estilos-musica.py. Todas emendam no próprio começo. */
export type MusicStyle = { name: string; label: string; bpm: number; mood: string; use: string };

export const musicStyles: MusicStyle[] = [
  { name: 'lofi', label: 'Lo-fi', bpm: 82, mood: 'calma e aconchegante', use: 'dica, bastidor, tutorial com voz' },
  { name: 'house', label: 'House', bpm: 124, mood: 'animada e elegante', use: 'lançamento, showreel, antes e depois' },
  { name: 'tech', label: 'Tecnologia', bpm: 110, mood: 'moderna e precisa', use: 'IA, sistema, demonstração de app' },
  { name: 'trap', label: 'Trap', bpm: 140, mood: 'forte e atual', use: 'frase de impacto, corte seco' },
  { name: 'funk', label: 'Funk', bpm: 130, mood: 'brasileira e dançante', use: 'humor, promoção, salão' },
  { name: 'cinematico', label: 'Cinemático', bpm: 88, mood: 'grandiosa, cresce até o fim', use: 'história, revelação, abertura' },
  { name: 'corporativo', label: 'Corporativo', bpm: 118, mood: 'otimista e limpa', use: 'institucional, serviço, caso de cliente' },
  { name: 'fofo', label: 'Fofo', bpm: 112, mood: 'leve e brincalhona', use: 'Bolha, dica da Bubbly, bichinho e criança' },
  { name: 'synthwave', label: 'Synthwave', bpm: 100, mood: 'anos 80, neon', use: 'cena noturna, neon, retrô' },
  { name: 'suspense', label: 'Suspense', bpm: 76, mood: 'tensa e escura', use: 'problema, segredo, contagem' },
  { name: 'bossa', label: 'Bossa', bpm: 132, mood: 'brasileira e tranquila', use: 'café, beleza, bem-estar' },
  { name: 'emocional', label: 'Emocional', bpm: 72, mood: 'piano delicado', use: 'depoimento, agradecimento, data especial' },
];

export const musicSrc = (name: string) => `music/estilo-${name}.mp3`;

/** Com fala, a música fica no fundo; sem fala, ela conduz o vídeo. */
export const startingMusic = (src: string, hasSpeech: boolean) => ({ src, volume: hasSpeech ? 0.15 : 0.6, duck: true });
