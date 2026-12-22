import { random } from 'remotion';

/**
 * Geometria dos fios, em conta pura (tests/strands.test.ts). A tela é cortada em fios ao lado uns dos outros; cada fio
 * é uma lista de pontos que diz de onde na cena veio e onde está agora. `strandTable` inverte essa lista, porque o
 * shader precisa da pergunta ao contrário: "neste ponto da tela, que pedaço da cena aparece?".
 *
 * Medidas ao longo do fio em px. Atravessado: px nos fios retos, radianos nos que apontam para um buraco.
 */
export type StrandPoint = { from: number; to: number; center: number; half: number; relief: number };
export type Strand = { center: number; half: number; points: StrandPoint[] };
export type Table = { data: Float32Array; strands: number; samples: number; reach: number };

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};

export const SAMPLES = 384;
/** Marca, na tabela, os pontos onde o fio não existe. */
export const EMPTY = -1e6;

/**
 * Uma linha por fio, com SAMPLES pontos de 0 a `length` na tela: (de onde veio, centro, meia largura, relevo).
 * A última coluna guarda o fio em repouso. A linha extra no fim é o desvio médio dos centros: o shader procura
 * os fios em volta dele, e `reach` diz quantos para cada lado.
 */
export const strandTable = (strands: Strand[], length: number, spacing: number): Table => {
  const width = SAMPLES + 1;
  const data = new Float32Array(width * (strands.length + 1) * 4).fill(EMPTY);
  const drift = new Float64Array(SAMPLES);
  const seen = new Uint16Array(SAMPLES);
  strands.forEach(({ center, half, points }, i) => {
    let k = 0;
    for (let j = 0; j < SAMPLES; j++) {
      const to = (j / (SAMPLES - 1)) * length;
      while (k < points.length - 2 && points[k + 1].to <= to) k++;
      const [a, b] = [points[k], points[k + 1]];
      if (to < a.to - 1e-6 || to > b.to + 1e-6) continue;
      const t = b.to - a.to < 1e-9 ? 1 : (to - a.to) / (b.to - a.to);
      const c = mix(a.center, b.center, t);
      data.set([mix(a.from, b.from, t), c, mix(a.half, b.half, t), mix(a.relief, b.relief, t)], (i * width + j) * 4);
      drift[j] += c - center;
      seen[j]++;
    }
    data.set([center, half, random(`altura-${i}`), 0], (i * width + SAMPLES) * 4);
  });
  let far = 0;
  for (let j = 0; j < SAMPLES; j++) {
    const mean = seen[j] ? drift[j] / seen[j] : 0;
    data[(strands.length * width + j) * 4] = mean;
    strands.forEach(({ center }, i) => {
      const at = (i * width + j) * 4;
      if (data[at] !== EMPTY) far = Math.max(far, Math.abs(data[at + 1] - center - mean));
    });
  }
  return { data, strands: strands.length, samples: SAMPLES, reach: Math.min(strands.length, Math.ceil(far / spacing) + 2) };
};

/** Divide `size` em `n` fios de larguras desiguais, que se repetem iguais em todo quadro. */
export const splitStrands = (n: number, size: number, uneven: number, seed: string) => {
  const edge = (i: number) => (i === 0 || i === n ? i : i + (random(`${seed}-${i}`) - 0.5) * uneven) * (size / n);
  return Array.from({ length: n }, (_, i) => ({ center: (edge(i) + edge(i + 1)) / 2, half: (edge(i + 1) - edge(i)) / 2 }));
};

/* ------------------------------------------------------------ espaguete */

/** Anéis da malha, em fração do raio: mais juntos perto do buraco, onde a imagem estica mais. */
const RINGS = Array.from({ length: 49 }, (_, i) => (i / 48) ** 1.4);

/**
 * Quanto um ponto já caiu (0 = no lugar, 1 = engolido). `rho` é a distância do buraco: quem está perto cai antes, e é
 * essa diferença que estica o fio (maré). Antes de cair, um respiro para fora faz a antecipação e, na volta, a sobra.
 */
export const fall = (q: number, rho: number, lag: number) => {
  const u = clamp01((q - 0.02 - rho * 0.42 - lag * 0.14) / 0.42);
  return u ** 2.3 - 0.045 * rho * Math.sin(Math.PI * clamp01(u / 0.42)) ** 2;
};

export const spaghettiStrands = (q: number, count: number, radius: number, twist: number): Strand[] =>
  splitStrands(count, Math.PI * 2, 0.8, 'fio').map(({ center, half }, i) => {
    const lag = random(`atraso-${i}`);
    const thin = mix(0.3, 0.95, random(`grossura-${i}`));
    return {
      center,
      half,
      points: RINGS.map((rho) => {
        const f = fall(q, rho, lag);
        const c = clamp01(f);
        return {
          from: rho * radius,
          to: rho * radius * (1 - f),
          center: center + twist * c ** 1.3 * mix(1.2, 1.9, lag),
          // Primeiro a imagem se curva inteira; só depois rasga em fios.
          half: half * mix(1, thin, smooth((c - 0.1) / 0.45)),
          relief: smooth((c - 0.04) / 0.36),
        };
      }),
    };
  });

/* ------------------------------------------------------- fios elásticos */

/** Vai de 0 a 1 disparando no meio, passa um pouco do ponto e assenta. `spill` é quanto passa. */
const snap = (u: number, spill: number) => {
  const go = clamp01(u / 0.62);
  const run = go < 0.5 ? 16 * go ** 5 : 1 - (-2 * go + 2) ** 5 / 2;
  const rest = clamp01((u - 0.5) / 0.5);
  return run + spill * Math.sin(rest * Math.PI * 2) * (1 - rest) ** 1.5;
};

/** As duas cenas viram uma fita só: a de antes em 0..1, a de depois em 1..2. A ponta sai antes e o resto é puxado. */
export const elasticStrands = (p: number, count: number, length: number, across: number, stretch: number): Strand[] =>
  splitStrands(count, across, 0.7, 'elastico').map(({ center, half }, i) => {
    const spread = Math.abs(center / across - 0.5) * 2;
    const delay = 0.2 * spread + 0.1 * random(`puxao-${i}`);
    const pull = 0.3 * stretch;
    const at = (s: number) => {
      // Nas pontas da fita a sobra some, senão apareceria um vão na borda da tela.
      const spill = 0.05 * Math.min(1, (2 - s) * 1.6) * Math.min(1, s * 1.6);
      return s - snap((p - delay - (s / 2) * pull) / (1 - 0.3 - pull), spill);
    };
    return {
      center,
      half,
      points: Array.from({ length: 97 }, (_, k) => {
        const s = k / 48;
        const tension = Math.max(1, (at(Math.min(2, s + 0.01)) - at(Math.max(0, s - 0.01))) / (Math.min(2, s + 0.01) - Math.max(0, s - 0.01)));
        const narrow = Math.max(0.3, tension ** -0.6);
        return { from: s * length, to: at(s) * length, center, half: half * narrow, relief: smooth((1 - narrow) / 0.5) };
      }),
    };
  });

/* ------------------------------------------------------- sucção (gênio) */

/** A tela afunila até `target` e escorre por ele, com pregas de tecido. `target` = posição atravessada; `mouth` = onde some. */
export const genieStrands = (q: number, count: number, length: number, across: number, target: number, mouth: number): Strand[] => {
  const funnel = smooth(q / 0.42);
  return splitStrands(count, across, 0.5, 'prega').map(({ center, half }, i) => ({
    center,
    half,
    // Um ponto além do fim da tela: sem ele a barra de baixo terminaria no passo da tabela, uns 5 px antes.
    points: Array.from({ length: 82 }, (_, k) => {
      const v = k / 80;
      // Quem está perto da boca (v = 1) escorre primeiro; o alto da tela fica para trás e estica.
      const u = clamp01((q - 0.2 - (1 - v) * 0.3) / 0.5);
      // A barra de baixo sobe até a boca enquanto o funil se forma, senão sobraria uma haste abaixo dela.
      const rest = v * mix(length, mouth, funnel);
      const to = mix(rest, mouth + (v - 1) * 2, u ** 2.4) - Math.sin(Math.PI * clamp01(q / 0.3)) * 0.012 * length * v;
      const near = clamp01(to / mix(length, mouth, funnel));
      const squeeze = funnel * (3 * near ** 2 - 2 * near ** 3) ** mix(1.5, 0.75, smooth(q / 0.8));
      const sway = Math.sin(near * 5 + q * 7) * across * 0.035 * funnel * near * (1 - near) * 4;
      const width = mix(1, 0.012, squeeze);
      return {
        from: v * length,
        to,
        center: mix(center, target + (center - across / 2) * 0.012, squeeze) + sway,
        half: half * width,
        relief: squeeze * (0.55 + 0.25 * random(`dobra-${i}`)),
      };
    }),
  }));
};

/* ----------------------------------------------------- pixels esticados */

/** Ruído suave de 0 a 1 ao longo de `x`: vizinhos parecidos, para a frente da varredura não virar chuvisco. */
const noise = (x: number, seed: string) => {
  const i = Math.floor(x);
  return mix(random(`${seed}-${i}`), random(`${seed}-${i + 1}`), smooth(x - i));
};

/**
 * Uma frente cruza a tela e estica os pixels da borda atrás dela. `side` escolhe a cena: a de antes ocupa da frente em
 * diante e metade do rastro; a de depois, a outra metade e o que já ficou para trás.
 */
export const smearStrands = (p: number, side: 'before' | 'after', count: number, length: number, across: number, band: number): Strand[] =>
  splitStrands(count, across, 0.9, 'risco').map(({ center, half }, i) => {
    const ragged = 0.62 * noise((center / across) * 7, 'largo') + 0.28 * noise((center / across) * 31, 'medio') + 0.1 * random(`fino-${i}`);
    const run = p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
    const open = Math.sin(Math.PI * p) * band * length * (0.45 + 0.8 * ragged);
    const head = mix(-0.02, 1.02, run) * length + open * mix(0.2, 0.8, run) + (ragged - 0.5) * 0.22 * length * Math.sin(Math.PI * p);
    const tail = head - open;
    // Cada risco acaba num ponto: as duas cenas se encaixam como dentes de um pente, sem linha reta no meio.
    const seam = mix(tail, head, 0.22 + 0.56 * random(`dente-${i}`));
    // O rastro que passa da tela repete a borda dela, com folga: na prévia reduzida o mapa arredonda alguns pixels e leria o vazio.
    const inside = (from: number) => Math.min(length - 12, Math.max(12, from));
    const at = (to: number, from: number, relief: number): StrandPoint => ({ to, from, center, half, relief });
    // O rastro não repete um ponto só: percorre alguns pixels, o que deixa os riscos vivos.
    const trail = open * 0.05;
    // A de antes, que fica por cima, invade um passo da tabela: sem isso sobraria uma fresta entre as duas.
    const step = (length / (SAMPLES - 1)) * 1.01;
    const points =
      side === 'before'
        ? [at(seam - step, inside(head - trail), 1), at(head, inside(head), 0.5), at(head + 0.01, head, 0), at(Math.max(length, head) + 1, Math.max(length, head) + 1, 0)]
        : [at(Math.min(0, tail) - 1, Math.min(0, tail) - 1, 0), at(tail - 0.01, tail, 0), at(tail, inside(tail), 0.5), at(seam, inside(tail + trail), 1)];
    return { center, half, points };
  });
