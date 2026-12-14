// Conteúdo e peças comuns às 3 pranchas: mesmo vídeo, para comparar só a interface.
const FALAS = [
  [0, 3.2, 'Seu site pode estar perdendo clientes agora.', 'Título de impacto', 'titulo'],
  [3.2, 6.8, 'E são três erros que eu vejo toda semana.', 'Lista', 'lista'],
  [6.8, 9.4, 'O primeiro: ele demora para abrir.', null, null],
  [9.4, 13.8, 'Se passar de três segundos, a pessoa fecha a aba.', 'Número que conta', 'numero'],
  [13.8, 18.2, 'O segundo: no celular, o botão some.', 'Imagem no celular', 'imagem'],
  [18.2, 22, 'E é pelo celular que quase todo mundo chega.', null, null],
  [22, 26.6, 'O terceiro: ninguém sabe onde clicar.', 'Desenho à mão', 'desenho'],
  [26.6, 31, 'Uma página, uma ação. Só isso.', 'Frase em destaque', 'frase'],
  [31, 35.4, 'Corrige esses três e o site volta a vender.', 'Gráfico de barras', 'barras'],
  [35.4, 40, 'Quer que eu olhe o seu? Comenta SITE aqui.', 'Caixa de digitação', 'digita'],
];
const DUR = 40;
const P = {
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>',
  back: '<path d="M19 5v14L9 12zM6 5v14"/>',
  fwd: '<path d="M5 5v14l10-7zM18 5v14"/>',
  undo: '<path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>',
  redo: '<path d="m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3"/>',
  motion: '<path d="m11 4 1.9 5.6L18.500 11.500l-5.600 1.900L11 19l-1.900-5.600L3.500 11.500l5.600-1.900zM19 3v4M17 5h4M19 17v4M17 19h4"/>',
  trans: '<rect x="3" y="5" width="8" height="14" rx="2"/><path d="M15 5h4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-4M14 12h4"/>',
  cam: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="12" r="3"/>',
  som: '<path d="M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4"/>',
  midia: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m4 18 5-4 3 2 4-5 5 6"/>',
  leg: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 14h5M15 14h2M7 10h2M12 10h5"/>',
  voz: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  busca: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.500-4.500"/>',
  nota: '<path d="M20 12a8 8 0 0 1-11.500 7.200L4 20l.9-4.300A8 8 0 1 1 20 12z"/>',
  corte: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.500 7.800 20 17M8.500 16.200 20 7"/>',
  copia: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>',
  lixo: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  envia: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  baixa: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  ok: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
  seta: '<path d="m7 10 5 5 5-5"/>',
  volta: '<path d="m14 6-6 6 6 6"/>',
  troca: '<path d="M4 8h14l-4-4M20 16H6l4 4"/>',
  mao: '<path d="M12 3v18M3 12h18M12 3 9.500 5.500M12 3l2.500 2.500M12 21l-2.500-2.500M12 21l2.500-2.500M3 12l2.500-2.500M3 12l2.500 2.500M21 12l-2.500-2.500M21 12l-2.500 2.500"/>',
  cheia: '<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>',
};
const ic = (n, s = 18) =>
  `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
const t = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
let uid = 0;

// Arte que entra por cima do rosto em cada animação
const ARTE = {
  numero: `<g text-anchor="middle" font-family="Geist"><text x="135" y="138" font-size="112" font-weight="800" fill="#fff">3</text><text x="135" y="166" font-size="24" font-weight="700" fill="#FF8A58">segundos</text></g>`,
  titulo: `<g text-anchor="middle" font-family="Geist" font-weight="800" letter-spacing="-1"><text x="135" y="92" font-size="36" fill="#fff">PERDENDO</text><rect x="38" y="104" width="194" height="46" rx="6" fill="#FF6A2B"/><text x="135" y="139" font-size="36" fill="#190903">CLIENTES</text></g>`,
  lista: `<g font-family="Geist" font-weight="700" font-size="20">${['Demora', 'Botão some', 'Sem direção']
    .map((x, i) => `<rect x="36" y="${56 + i * 44}" width="198" height="36" rx="10" fill="#fff"/><circle cx="56" cy="${74 + i * 44}" r="11" fill="#FF6A2B"/><text x="56" y="${79 + i * 44}" font-size="14" text-anchor="middle" fill="#190903">${i + 1}</text><text x="76" y="${81 + i * 44}" fill="#15151a">${x}</text>`)
    .join('')}</g>`,
  imagem: `<g transform="rotate(-5 135 124)"><rect x="88" y="34" width="94" height="168" rx="16" fill="#0b0b0e" stroke="#fff" stroke-width="3"/><rect x="96" y="43" width="78" height="150" rx="9" fill="#f3f4f6"/><rect x="103" y="52" width="64" height="44" rx="5" fill="#cfd5de"/><rect x="103" y="104" width="50" height="7" rx="3" fill="#8f98a6"/><rect x="103" y="116" width="38" height="7" rx="3" fill="#c3c9d2"/><rect x="103" y="163" width="64" height="20" rx="6" fill="none" stroke="#FF5A1F" stroke-width="2.500" stroke-dasharray="5 4"/></g>`,
  desenho: `<g fill="none" stroke="#FF6A2B" stroke-width="7" stroke-linecap="round"><path d="M50 104c8-46 142-58 170-12s-34 62-100 58-82-24-64-56"/><path d="M204 156c10 14 6 28-12 38M196 176l-5 19 20 2"/></g><text x="135" y="117" font-family="Geist" font-weight="800" font-size="25" text-anchor="middle" fill="#fff">onde clicar?</text>`,
  frase: `<g text-anchor="middle" fill="#fff"><text x="135" y="94" font-family="Geist" font-weight="600" font-size="26">Uma página,</text><text x="135" y="140" font-family="Instrument Serif" font-style="italic" font-size="50" fill="#FFB08C">uma ação</text></g>`,
  barras: `<rect x="34" y="40" width="202" height="150" rx="16" fill="#101014" opacity=".88"/><rect x="66" y="128" width="50" height="38" rx="6" fill="#70737d"/><rect x="154" y="60" width="50" height="106" rx="6" fill="#FF6A2B"/><g font-family="Geist" font-weight="600" font-size="13" fill="#fff" text-anchor="middle"><text x="91" y="182">Antes</text><text x="179" y="182">Depois</text></g>`,
  digita: `<rect x="28" y="78" width="214" height="58" rx="18" fill="#fff"/><text x="46" y="115" font-family="Geist" font-weight="600" font-size="23" fill="#15151a">SITE<tspan fill="#FF5A1F">|</tspan></text><circle cx="216" cy="107" r="16" fill="#FF6A2B"/><path d="M216 114v-14m-6 6 6-6 6 6" stroke="#190903" stroke-width="2.500" fill="none"/>`,
};

// Quadro do vídeo 9:16: apresentador ilustrado (sem foto de ninguém)
const quadro = (arte, leg, o = {}) => {
  const i = 'q' + ++uid;
  return `<svg class="quadro" viewBox="0 0 270 480" preserveAspectRatio="${o.par || 'xMidYMid slice'}" role="img" aria-label="Quadro do vídeo">
<defs><linearGradient id="${i}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#33434d"/><stop offset=".55" stop-color="#1c262d"/><stop offset="1" stop-color="#11171b"/></linearGradient>
<radialGradient id="${i}l"><stop offset="0" stop-color="#ffc48a" stop-opacity=".85"/><stop offset=".35" stop-color="#f08a4a" stop-opacity=".34"/><stop offset="1" stop-color="#f08a4a" stop-opacity="0"/></radialGradient>
<linearGradient id="${i}p" x1="0" x2="1"><stop offset="0" stop-color="#e0a07a"/><stop offset=".55" stop-color="#c98560"/><stop offset="1" stop-color="#94583c"/></linearGradient>
<linearGradient id="${i}r" x1="0" x2="1"><stop offset="0" stop-color="#4a545c"/><stop offset=".5" stop-color="#2c343a"/><stop offset="1" stop-color="#1a2024"/></linearGradient>
<linearGradient id="${i}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset=".42" stop-color="#000" stop-opacity="0"/><stop offset=".68" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></linearGradient>
<filter id="${i}f"><feGaussianBlur stdDeviation="3.200"/></filter></defs>
<rect width="270" height="480" fill="url(#${i}b)"/>
<g filter="url(#${i}f)"><rect x="196" y="168" width="80" height="5" fill="#0d1214"/><rect x="204" y="126" width="11" height="42" fill="#8a4a32"/><rect x="217" y="134" width="9" height="34" fill="#5d7b80"/><rect x="228" y="122" width="13" height="46" fill="#b59a74"/><path d="M256 168c-12-20-8-38 2-46 8 12 12 30 6 46z" fill="#46705a"/><rect x="196" y="272" width="80" height="5" fill="#0d1214"/><rect x="214" y="236" width="34" height="36" rx="4" fill="#4c5a60"/><circle cx="34" cy="212" r="17" fill="#ffd9a8"/><rect x="32" y="228" width="4" height="190" fill="#0d1214"/></g>
<circle cx="34" cy="212" r="130" fill="url(#${i}l)"/>
<path d="M8 480c2-62 26-92 82-104l45-10 45 10c56 12 80 42 82 104z" fill="url(#${i}r)"/>
<path d="M98 372c10 22 64 22 74 0l-4-8h-66z" fill="#171c20"/>
<path d="M112 322h46v42c-8 18-38 18-46 0z" fill="#8f553b"/>
<path d="M92 262c0-38 18-58 43-58s43 20 43 58c0 44-18 78-43 78s-43-34-43-78z" fill="url(#${i}p)"/>
<ellipse cx="90" cy="274" rx="7" ry="13" fill="#d0906b"/><ellipse cx="180" cy="274" rx="7" ry="13" fill="#8a5238"/>
<path d="M92 282c5 14 14 18 24 16 10-5 28-5 38 0 10 2 19-2 24-16-1 38-17 64-43 64s-42-26-43-64z" fill="#2a1a14"/>
<path d="M121 309c9 5 19 5 28 0-3 9-25 9-28 0z" fill="#e9c9b4"/>
<path d="M88 266c-8-50 14-76 50-76 34 0 52 24 44 76-5-14-8-26-12-32-22 4-50 0-64-8-8 8-14 22-18 40z" fill="#20140f"/>
<g stroke="#20140f" stroke-width="4" stroke-linecap="round" fill="none"><path d="M105 254c6-4 14-4 19-1M146 253c6-3 13-3 19 1"/></g><circle cx="115" cy="267" r="3.400" fill="#1b110d"/><circle cx="155" cy="267" r="3.400" fill="#1b110d"/><path d="M135 268l-4 19c3 3 7 3 10 1" stroke="#8f553b" stroke-width="2.500" fill="none" stroke-linecap="round"/>
<rect width="270" height="480" fill="url(#${i}s)"/>
${arte ? ARTE[arte] : ''}
${leg ? `<text x="135" y="420" text-anchor="middle" font-family="Geist" font-weight="700" font-size="20" fill="#fff" style="paint-order:stroke" stroke="#000" stroke-opacity=".5" stroke-width="3">${leg}</text>` : ''}</svg>`;
};
// Miniatura só da arte, para biblioteca e opções
const mini = (a) => `<svg class="mini" viewBox="10 26 250 182" aria-hidden="true">${ARTE[a]}</svg>`;
const onda = (n, seed = 1) => {
  let s = seed * 9301;
  let o = '';
  for (let i = 0; i < n; i++) {
    s = (s * 9301 + 49297) % 233280;
    const h = 14 + Math.abs(Math.sin(i * 0.31) * Math.cos(i * 0.083)) * 62 + (s / 233280) * 22;
    o += `<i style="height:${h.toFixed(0)}%"></i>`;
  }
  return `<div class="onda">${o}</div>`;
};
