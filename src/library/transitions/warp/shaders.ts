/**
 * Corpos dos shaders de `FieldWarp`. Cada um define `warp(p, h)`.
 *
 * Vidro líquido: todas as formas usam o mesmo vidro; só muda `shape`, negativa onde a cena nova já chegou.
 * A cena de baixo (antes) leva a onda e a sombra; a de cima (depois) leva a borda curva e o filete de luz.
 */
const liquid = (shape: string) => `
float smin(float x, float y, float r){ float h = sat(0.5 + 0.5 * (y - x) / r); return mix(y, x, h) - r * h * (1.0 - h); }
float box(vec2 q, vec2 half_, float r){ vec2 d = abs(q) - half_ + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }
${shape}
void warp(vec2 p, inout Hit h){
  float W = size.x;
  // Inclinação por diferença; dividir por ela transforma qualquer curva em distância de verdade perto da borda.
  const float e = 2.0;
  float s0 = shape(p);
  vec2 g = vec2(shape(p + vec2(e, 0.0)) - shape(p - vec2(e, 0.0)), shape(p + vec2(0.0, e)) - shape(p - vec2(0.0, e))) / (2.0 * e);
  float steep = max(length(g), 0.35);
  float d = s0 / steep;
  vec2 n = g / max(length(g), 1e-4);
  float rim = W * 0.13 * a.w;
  if (side < 0.5) {
    // Fora do vidro: a água empurra a cena e a sombra vai na frente da borda.
    float wave = exp(-max(d, 0.0) / (W * 0.1));
    h.src = mirror(p - n * wave * sin(sat(d / (W * 0.3)) * PI) * W * 0.09 * peak);
    h.light = black(0.5 * exp(-max(d - 4.0, 0.0) / (W * 0.055)) * peak);
    return;
  }
  h.cover = sat(0.5 - d);
  if (h.cover <= 0.0) return;
  float depth = sat(-d / rim);
  // No fim o vidro some por inteiro: a cena nova termina idêntica a ela mesma.
  float edge = (1.0 - depth) * (1.0 - smoothstep(0.92, 1.0, p01));
  // Perfil de gota: quase vertical na beira, plano no meio.
  float bend = edge * edge * edge;
  h.src = mirror(p + n * bend * rim * 1.5 + n * edge * edge * W * 0.03);
  float toward = dot(n, normalize(vec2(-0.55, -0.83)));
  float line = exp(-pow((-d - 3.0) / 2.6, 2.0));
  float body = pow(edge, 2.2);
  float spec = sat(toward);
  float back = sat(-toward);
  vec4 l = black(0.34 * body * back + 0.12 * body);
  // A luz se separa em cor na beira, uma de cada lado.
  l = over(vec4(colorB, 1.0) * 0.55 * body * spec * edge, l);
  l = over(vec4(colorA, 1.0) * 0.5 * body * back * edge, l);
  l = over(white(0.55 * pow(spec, 2.0) * exp(-pow((edge - 0.62) / 0.13, 2.0))), l);
  l = over(white(line * (0.35 + 0.65 * max(pow(spec, 1.5), 0.55 * pow(back, 3.0)))), l);
  h.light = l * h.cover;
}`;

/** Gota que cai num ponto e cresce, com a borda tremendo. a = (x, y, tremor, borda) */
const DROP = liquid(`
float shape(vec2 q){
  vec2 c = a.xy * size;
  vec2 v = q - c;
  float t = atan(v.y, v.x);
  float reach = length(max(c, size - c)) * 1.2;
  float R = k * reach;
  // Perto do centro o ângulo muda de repente: sem calar a tremida ali, apareceria um cisco.
  float wob = 1.0 + a.z * peak * smoothstep(0.1, 0.7, length(v) / max(R, 1.0)) * (0.05 * sin(3.0 * t + p01 * 9.0) + 0.032 * sin(5.0 * t - p01 * 13.0) + 0.018 * sin(8.0 * t + p01 * 17.0));
  return length(v) - R * wob + 1.0;
}`);

/** Onda que varre a tela. a = (direção x, direção y, altura da onda, borda) */
const WAVE = liquid(`
float shape(vec2 q){
  vec2 dir = a.xy;
  vec2 side_ = vec2(-dir.y, dir.x);
  vec2 v = q - size * 0.5;
  float half_ = dot(abs(dir), size) * 0.5;
  float x = dot(v, dir) + half_;
  float y = dot(v, side_) / size.x;
  float amp = size.x * 0.11 * a.z * peak;
  float crest = sin(y * 5.2 + p01 * 7.0) + 0.45 * sin(y * 11.0 - p01 * 10.0) + 0.2 * sin(y * 19.0 + p01 * 15.0);
  float room = size.x * 0.2;
  return x - (k * (half_ * 2.0 + room * 2.0) - room) - amp * crest;
}`);

/** Derretimento: a cena nova escorre de cima em dedos de tamanhos diferentes. a = (dedos, 0, comprimento, borda) */
const MELT = liquid(`
float shape(vec2 q){
  float w = size.x / a.x;
  float room = size.y * 0.09;
  float front = k * (size.y + room * 2.0) - room;
  float d = q.y - front;
  float mid = floor(q.x / w);
  for (int i = -2; i <= 2; i++) {
    float c = mid + float(i);
    float at = (c + 0.5 + (hash(c + 3.0) - 0.5) * 0.4) * w;
    float len = size.y * 0.3 * a.z * peak * (0.2 + 0.8 * hash(c + 11.0));
    float r = w * (0.2 + 0.13 * hash(c + 7.0));
    // Dedo: coluna de ponta redonda, um pouco mais gorda embaixo, como gota pesada.
    float y = clamp(q.y - front, -r, len);
    float fat = r * (0.78 + 0.3 * sat(y / max(len, 1.0)));
    d = smin(d, length(vec2(q.x - at, q.y - front - y)) - fat, w * 0.42);
  }
  return d;
}`);

/** Gotas que nascem espalhadas, se tocam e viram uma só. a = (gotas, 0, fusão, borda) */
const MERGE = liquid(`
float shape(vec2 q){
  int n = int(a.x);
  float d = 1e5;
  float reach = length(size) * 0.62;
  for (int i = 0; i < 12; i++) {
    if (i >= n) break;
    float f = float(i);
    float row = (f + 0.5) / float(n);
    vec2 c = vec2(0.14 + 0.72 * fract(hash(f + 1.0) + f * 0.618), row) * size;
    c.y -= size.y * 0.05 * (1.0 - p01) * hash(f + 5.0);
    float late = hash(f + 9.0) * 0.26;
    float t = sat((p01 - late) / (1.0 - late));
    float grow = t * t * (3.0 - 2.0 * t);
    float R = reach * (0.42 * grow * (0.55 + 0.45 * hash(f + 2.0)) + 0.75 * pow(t, 5.0));
    d = smin(d, length(q - c) - R, size.x * 0.24 * a.z);
  }
  return d + size.x * 0.03 * (1.0 - k);
}`);

/** Ilha: uma pílula de vidro no alto que abre até virar a tela. a = (x, y, elástico, borda) */
const ISLAND = liquid(`
float shape(vec2 q){
  float show = sat(p01 / 0.16);
  show = show * show * (3.0 - 2.0 * show);
  float open = sat((p01 - 0.2) / 0.8);
  // Abre primeiro para os lados e depois para baixo: é o que faz parecer elástico.
  float wide = 1.0 - pow(1.0 - open, 3.4);
  float tall = open * open * (3.0 - 2.0 * open);
  float squash = a.z * sin(open * PI) * 0.05;
  vec2 pill = vec2(0.24, 0.058) * size.x * show;
  vec2 half_ = vec2(mix(pill.x, size.x * 0.66, sat(wide + squash)), mix(pill.y, size.y * 0.6, tall));
  vec2 c = mix(a.xy * size, size * 0.5, vec2(wide, tall));
  float r = min(min(half_.x, half_.y), mix(size.x * 0.2, size.x * 0.12, tall));
  return box(q - c, half_, r) + (1.0 - show) * 6.0;
}`);

/**
 * Vidro canelado: a tela passa por trás de colunas de vidro; cada uma mostra uma faixa larga espremida, e a cena nova
 * entra coluna por coluna. a = (colunas, sentido, força, 0)
 */
const RIBS = `
void warp(vec2 p, inout Hit h){
  float w = size.x / a.x;
  float i = floor(p.x / w);
  float u = fract(p.x / w) - 0.5;
  float late = (a.y > 0.0 ? i : a.x - 1.0 - i) / a.x * 0.34;
  float on = smoothstep(0.0, 0.3, p01 - late * 0.5) * (1.0 - smoothstep(0.62, 0.94, p01 - late * 0.12));
  float swap = smoothstep(0.0, 1.0, sat((p01 - 0.24 - late) / 0.3));
  float curve = u + 1.4 * u * u * u * 4.0;
  float slide = a.y * size.x * 0.22 * on * (side < 0.5 ? -swap : 1.0 - swap);
  h.src = mirror(vec2((i + 0.5) * w + mix(u, curve * 2.6 * a.z, on) * w + slide, p.y + on * u * u * w * 0.8));
  if (side > 0.5) {
    float gate = a.y > 0.0 ? u + 0.5 : 0.5 - u;
    h.cover = sat((swap * 1.02 - gate) * w + 0.5) * step(0.0001, swap);
  }
  float round_ = u * 2.0;
  vec4 l = black(on * 0.42 * pow(abs(round_), 3.0));
  l = over(vec4(colorA, 1.0) * on * 0.16 * sat(round_), l);
  l = over(vec4(colorB, 1.0) * on * 0.12 * sat(-round_), l);
  l = over(white(on * 0.5 * exp(-pow((round_ + 0.62) / 0.12, 2.0))), l);
  l = over(white(on * 0.22 * exp(-pow((round_ - 0.8) / 0.07, 2.0))), l);
  h.light = l * h.cover;
}`;

/**
 * Raio da câmera até um cilindro ou uma bola de curvatura `c`, encostados no plano da tela. Com c = 0 vira o plano.
 * A conta evita o raio em px, que seria enorme na tela quase plana e tremeria. `push` afasta o objeto.
 */
const CURVED = `
const float EYE = 1.5;
bool curved(vec2 v, vec2 axis, float c, float push, out vec3 hit){
  float D = size.y * EYE;
  float E = D + push;
  float xx = dot(v * axis, v * axis);
  float A = c * (xx + D * D);
  float B = -2.0 * c * D * E - 2.0 * D;
  float C = c * E * E + 2.0 * E;
  float disc = B * B - 4.0 * A * C;
  if (disc < 0.0) return false;
  float t = 2.0 * C / (-B + sqrt(disc));
  hit = vec3(v * t, t * D - E);
  return true;
}
/** Suaviza o contorno: quanto falta, em px, para o raio sair do objeto. */
float rimCover(vec2 v, vec2 axis, float c, float push){
  if (c < 1e-6) return 1.0;
  float D = size.y * EYE, E = D + push + 1.0 / c, R = 1.0 / c;
  float edge = D * R / sqrt(max(E * E - R * R, 1.0));
  return sat(edge - length(v * axis) + 0.5);
}`;

/** Rolo: as duas cenas coladas num cilindro que gira. a = (sentido x, sentido y, curvatura, recuo) */
const ROLL = `${CURVED}
void warp(vec2 p, inout Hit h){
  vec2 v = p - size * 0.5;
  vec2 axis = abs(a.xy);
  float len = dot(size, axis);
  float gap = len * 0.05 * peak;
  float c = a.z / len;
  vec3 q;
  h.cover = 0.0;
  if (!curved(v, axis, c, a.w * size.y, q)) return;
  float along = dot(q.xy, axis);
  float ang = atan(c * along, 1.0 - c * q.z);
  float s = c < 1e-7 ? along : ang / c;
  float dir = dot(a.xy, vec2(1.0));
  // A cena nova espera do lado de onde o rolo vem.
  float at = s * dir + k * (len + gap) - side * (len + gap);
  vec2 local = axis * at * dir + (vec2(1.0) - axis) * q.xy;
  vec2 rim = size * 0.5 - abs(local);
  h.cover = sat(min(rim.x, rim.y) + 0.5) * rimCover(v, axis, c, a.w * size.y);
  h.src = local + size * 0.5;
  float face = cos(ang);
  vec4 l = black(0.85 * pow(1.0 - face, 0.9));
  l = over(white(0.3 * peak * exp(-pow((ang * dir + 0.42) / 0.13, 2.0))), l);
  l = over(vec4(colorB, 1.0) * 0.28 * peak * pow(1.0 - face, 2.0), l);
  h.light = l * h.cover;
}`;

/** Globo: a tela embrulha numa bola, gira e desembrulha na próxima. a = (sentido, inclinação, curvatura, recuo) */
const GLOBE = `${CURVED}
void warp(vec2 p, inout Hit h){
  vec2 v = p - size * 0.5;
  float c = a.z / size.x;
  vec3 q;
  h.cover = 0.0;
  if (!curved(v, vec2(1.0), c, a.w * size.y, q)) return;
  // Direção do ponto a partir do centro da bola, com a frente em (0, 0, 1).
  vec3 o = c < 1e-7 ? vec3(0.0, 0.0, 1.0) : vec3(c * q.xy, 1.0 - c * q.z);
  vec3 n = normalize(o);
  float spin = k * PI * a.x;
  float tip = a.y * peak;
  float ct = cos(tip), st = sin(tip), cs = cos(spin), ss = sin(spin);
  vec3 m = vec3(n.x, ct * n.y - st * n.z, st * n.y + ct * n.z);
  m = vec3(cs * m.x + ss * m.z, m.y, -ss * m.x + cs * m.z);
  // Cada cena mora em meia bola: a de antes na frente, a de depois atrás, espelhada para sair direita no fim.
  float pole = side < 0.5 ? m.z : -m.z;
  vec2 dir = side < 0.5 ? m.xy : vec2(-m.x, m.y);
  float ang = acos(clamp(pole, -1.0, 1.0));
  float len = length(dir);
  vec2 local = c < 1e-7 ? q.xy : (len > 1e-6 ? dir / len : vec2(0.0)) * ang / c;
  float seam = pole / max(c, 1e-7);
  h.cover = (c < 1e-7 ? (side < 0.5 ? step(k, 0.5) : step(0.5, k)) : sat(seam + 0.5)) * rimCover(v, vec2(1.0), c, a.w * size.y);
  h.src = mirror(local + size * 0.5);
  // O que passa da borda da tela escurece: a imagem espelhada ali serve de textura, não de leitura.
  vec2 past = abs(local) - size * 0.5;
  float beyond = smoothstep(0.0, size.x * 0.05, max(past.x, past.y));
  float face = n.z;
  float lit = dot(n, normalize(vec3(-0.45, -0.6, 0.66)));
  float on = sat(peak * 1.4);
  vec4 l = black(on * (0.72 * pow(1.0 - face, 1.3) + 0.35 * sat(-lit)));
  l = over(vec4(colorA * 0.12, 1.0) * 0.8 * beyond, l);
  l = over(vec4(colorB, 1.0) * on * 0.6 * pow(1.0 - face, 3.0), l);
  l = over(white(on * 0.6 * pow(sat(lit), 46.0)), l);
  l = over(white(on * 0.16 * pow(sat(lit), 6.0)), l);
  h.light = l * h.cover;
}`;

/** Página: a cena de antes vira como folha, mostrando o verso. a = (direção x, direção y, raio, 0) */
const PAGE = `
void warp(vec2 p, inout Hit h){
  vec2 v = p - size * 0.5;
  vec2 dir = a.xy;
  float reach = dot(abs(dir), size) * 0.5;
  float r = size.x * a.z * (0.55 + 0.45 * peak);
  // A dobra vem da ponta e só para depois que a folha inteira passou.
  float line = mix(reach + 2.0, -reach - r * PI, k);
  float x = dot(v, dir) - line;
  if (side > 0.5) {
    float near = x - r;
    h.light = black(0.62 * exp(-max(near, 0.0) / (size.x * 0.12)) * step(-r, x) * sat(peak * 1.6));
    return;
  }
  float flat_ = -x;
  vec2 back = p + dir * (r * PI - 2.0 * x);
  float th = asin(clamp(x / r, -1.0, 1.0));
  vec2 up = p + dir * (r * (PI - th) - x);
  vec2 low = p + dir * (r * th - x);
  vec2 bi = min(back, size - back), ui = min(up, size - up);
  float onBack = x < 0.0 ? sat(min(bi.x, bi.y) + 0.5) : 0.0;
  float onUp = x >= 0.0 && x < r ? sat(min(ui.x, ui.y) + 0.5) : 0.0;
  // O verso é a própria tela vista por trás do papel: quase branco, com a imagem fraquinha.
  vec4 paper = vec4(vec3(0.95), 1.0) * 0.84;
  if (onBack > 0.0) {
    h.src = back;
    h.light = over(black(0.24 * exp(-flat_ / (r * 1.2))), paper) * onBack;
    return;
  }
  if (onUp > 0.0) {
    h.src = up;
    float turn = x / r;
    h.light = over(white(0.5 * exp(-pow((turn - 0.42) / 0.16, 2.0))), over(black(0.55 * pow(turn, 3.0)), paper));
    h.cover = sat(r - x + 0.5);
    h.light *= h.cover;
    return;
  }
  if (x < 0.0) {
    // Sombra que a folha virada faz na parte que ainda está na mesa.
    vec2 tip = min(p + dir * (r * PI + 2.0 * flat_), size - p - dir * (r * PI + 2.0 * flat_));
    h.light = black(0.4 * exp(-max(-min(tip.x, tip.y), 0.0) / (size.x * 0.05)) * sat(peak * 1.6));
    return;
  }
  h.cover = sat(r - x + 0.5);
  h.src = low;
  h.light = black(0.5 * x / r) * h.cover;
}`;

/** Pano: a tela vira tecido, ondula e é puxada para fora. a = (direção x, direção y, dobras, 0) */
const CLOTH = `
void warp(vec2 p, inout Hit h){
  vec2 dir = a.xy;
  vec2 side_ = vec2(-dir.y, dir.x);
  vec2 v = p - size * 0.5;
  float W = size.x;
  float across = dot(v, side_) / dot(abs(side_), size);
  float reach = dot(abs(dir), size);
  // Quem puxa segura no meio: as beiras do tecido chegam atrasadas.
  float pull = pow(sat((k - 0.03) / 0.97), 1.5) * reach * (1.45 - 1.6 * across * across);
  float fold = a.z * sat(p01 / 0.34);
  float s = dot(v, dir) - pull;
  float f1 = s / W * 9.0 + across * 5.0 - p01 * 9.0;
  float f2 = s / W * 17.0 - across * 8.0 - p01 * 14.0;
  float height = sin(f1) * 0.7 + sin(f2) * 0.3;
  float slope = cos(f1) * 0.7 + cos(f2) * 0.45;
  float amp = W * 0.05 * fold;
  // O tecido junta conforme é puxado: as dobras apertam na direção do puxão e nas beiras.
  float stretch = 1.0 + 0.35 * fold * k;
  vec2 src = size * 0.5 + dir * (s * stretch + slope * amp) + side_ * (dot(v, side_) * (1.0 + 0.16 * fold * k) + height * amp * 0.8);
  if (side > 0.5) {
    vec2 at = src - dir * W * 0.05;
    vec2 near = min(at, size - at);
    h.light = black(0.55 * sat(1.0 + min(near.x, near.y) / (W * 0.12)) * (1.0 - smoothstep(0.75, 1.0, p01)));
    return;
  }
  vec2 rim = min(src, size - src);
  h.cover = fold <= 0.0 ? 1.0 : sat(min(rim.x, rim.y) + 0.5);
  h.src = src;
  vec4 l = black(fold * (0.4 * sat(-slope) + 0.14 * sat(-height)));
  l = over(white(fold * 0.34 * pow(sat(slope * 0.9), 2.5)), l);
  h.light = l * h.cover;
}`;

/** Torção: a tela é uma fita que torce de ponta a ponta. a = (sentido, 0, atraso, recuo) */
const TWIST = `
float angleAt(float y){
  float late = a.z * (a.x > 0.0 ? y : 1.0 - y);
  float t = sat((p01 - 0.06 - late * 0.4) / (0.88 - a.z * 0.4));
  t = t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(2.0 - 2.0 * t, 3.0) * 0.5;
  return t * PI;
}
/** Ponto da fita na altura y visto pela coluna x da tela: posição na largura, profundidade, ângulo e quanto a altura erra o raio. */
vec4 ribbon(vec2 v, float y, float D){
  float ang = angleAt(sat(y / size.y + 0.5));
  float den = D * cos(ang) - v.x * sin(ang);
  float u = v.x * D / (abs(den) < 1.0 ? (den < 0.0 ? -1.0 : 1.0) : den);
  float z = clamp(u, -size.x, size.x) * sin(ang);
  return vec4(u, z, ang, v.y * (D + z) / D - y);
}
void warp(vec2 p, inout Hit h){
  float D = size.y * 1.15;
  vec2 v = (p - size * 0.5) * (1.0 + a.w);
  // Torcida, a fita pode passar duas vezes na frente do mesmo ponto. Procura todos os encontros e fica com o mais perto.
  const int STEPS = 20;
  float reach = abs(v.y) * size.x * 0.55 / D + 4.0;
  float y = 0.0, u = 0.0, ang = 0.0, near = 1e9;
  h.cover = 0.0;
  float y0 = v.y - reach, f0 = ribbon(v, y0, D).w;
  for (int i = 1; i <= STEPS; i++) {
    float y1 = v.y - reach + 2.0 * reach * float(i) / float(STEPS);
    float f1 = ribbon(v, y1, D).w;
    if (f0 * f1 <= 0.0) {
      float lo = y0, hi = y1, flo = f0;
      for (int j = 0; j < 12; j++) {
        float m = (lo + hi) * 0.5, fm = ribbon(v, m, D).w;
        if (flo * fm <= 0.0) hi = m; else { lo = m; flo = fm; }
      }
      vec4 r = ribbon(v, (lo + hi) * 0.5, D);
      if (abs(r.w) < 1.5 && abs(r.x) < size.x * 0.5 + 2.0 && r.y < near) { near = r.y; y = (lo + hi) * 0.5; u = r.x; ang = r.z; }
    }
    y0 = y1; f0 = f1;
  }
  if (near > 1e8) return;
  float facing = D * cos(ang) - v.x * sin(ang);
  bool front = facing > 0.0;
  if (front != (side < 0.5)) return;
  float across = front ? u : -u;
  float squeeze = max(abs(cos(ang)), 0.02);
  float ex = (size.x * 0.5 - abs(across)) * squeeze, ey = size.y * 0.5 - abs(y);
  h.cover = sat(min(ex, ey) + 0.5);
  if (p01 <= 0.0 || p01 >= 1.0) h.cover = 1.0;
  h.src = vec2(across, y) + size * 0.5;
  float turn = sin(ang);
  vec4 l = black(0.62 * turn * turn * (0.55 + 0.45 * sat(across / size.x + 0.5)));
  l = over(vec4(colorB, 1.0) * 0.25 * turn * turn, l);
  l = over(white(0.3 * exp(-pow((ang - (front ? 0.62 : 2.52)) / 0.16, 2.0))), l);
  h.light = l * h.cover;
}`;

/** Prismas: colunas de seção quadrada que giram uma depois da outra, como painel de rua. a = (colunas, sentido, atraso, recuo) */
const PRISMS = `
void warp(vec2 p, inout Hit h){
  float w = size.x / a.x;
  float D = size.y * 1.3;
  vec2 v = (p - size * 0.5) * (1.0 + a.w);
  float best = 1e9;
  h.cover = 0.0;
  vec2 src = vec2(0.0); float lit = 1.0; float cover = 0.0; float who = -1.0; float edge = 1.0; float turnOf = 0.0;
  int mid = int(floor((v.x + size.x * 0.5) / w));
  for (int j = -2; j <= 2; j++) {
    float i = float(mid + j);
    if (i < 0.0 || i >= a.x) continue;
    float order = (a.y > 0.0 ? i : a.x - 1.0 - i) / max(a.x - 1.0, 1.0);
    float t = sat((p01 - 0.08 - order * a.z) / (0.84 - a.z));
    t = t < 0.5 ? 8.0 * t * t * t * t : 1.0 - pow(2.0 - 2.0 * t, 4.0) * 0.5;
    float turn = t * PI * 0.5;
    float cx = (i + 0.5) * w - size.x * 0.5;
    float hw = w * 0.5;
    for (int f = 0; f < 2; f++) {
      // Face f do prisma: normal girada; o eixo fica meia largura atrás da tela.
      float ang = turn - float(f) * PI * 0.5;
      ang *= a.y;
      vec2 nrm = vec2(sin(ang), -cos(ang));
      vec2 tan_ = vec2(cos(ang), sin(ang));
      vec2 c = vec2(cx, hw) + nrm * hw;
      vec2 ray = vec2(v.x, D);
      vec2 eye = vec2(0.0, -D);
      float den = dot(ray, nrm);
      if (den >= -1e-3) continue;
      float tt = dot(c - eye, nrm) / den;
      vec2 hit = eye + ray * tt;
      float u = dot(hit - c, tan_);
      float inside = hw - abs(u);
      if (inside < -0.75 || tt >= best) continue;
      best = tt;
      float y = v.y * tt;
      who = float(f);
      src = vec2((i + 0.5) * w + u, y + size.y * 0.5);
      cover = sat(size.y * 0.5 - abs(y) + 0.5);
      lit = -nrm.y;
      edge = inside;
      turnOf = turn;
    }
  }
  if (p01 <= 0.0) { h.cover = side < 0.5 ? 1.0 : 0.0; return; }
  if (p01 >= 1.0) { h.cover = side > 0.5 ? 1.0 : 0.0; return; }
  if (abs(who - side) > 0.5) return;
  h.cover = cover;
  h.src = src;
  float moving = sin(turnOf * 2.0);
  vec4 l = black(0.72 * (1.0 - lit));
  l = over(white(0.32 * moving * exp(-pow((lit - 0.8) / 0.1, 2.0))), l);
  l = over(white(0.4 * moving * exp(-pow(edge / 3.0, 2.0))), l);
  h.light = l * h.cover;
}`;

export const SHADERS = { DROP, WAVE, MELT, MERGE, ISLAND, RIBS, ROLL, GLOBE, PAGE, CLOTH, TWIST, PRISMS } as const;
export type ShaderName = keyof typeof SHADERS;
