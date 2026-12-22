/**
 * Modo partículas: em que momento cada quadradinho da superfície levanta voo. A malha sólida e os blocos usam a mesma
 * conta, então o buraco abre exatamente onde o bloco saiu, e fecha exatamente quando o outro chega.
 */
const FLOW = `
const float FLIGHT = 0.52;
float seedOf(vec2 cell) { return fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453); }
float leaveAt(vec2 cell, vec2 grid) {
  vec2 c = (cell + 0.5) / grid;
  return 0.03 + 0.3 * (1.0 - c.y) + 0.06 * c.x + 0.09 * seedOf(cell);
}
`;

/** Posição e normal de qualquer peça, com a deformação do conjunto (torção e esticada) aplicada por cima. */
const DEFORM = `
uniform mat4 uRoot;
uniform vec3 uWarp; // torção por unidade de altura, altura do centro, esticada
vec3 warp(vec3 p) {
  float y = p.y - uWarp.y;
  float a = uWarp.x * y;
  float thin = 1.0 / sqrt(uWarp.z);
  p = vec3(p.x * thin, uWarp.y + y * uWarp.z, p.z * thin);
  return vec3(p.x * cos(a) + p.z * sin(a), p.y, p.z * cos(a) - p.x * sin(a));
}
`;

const CURL = `
vec3 curl(vec3 p, float end, float k) {
  if (abs(k) < 1e-4) return p;
  float r = 1.0 / k, a = (end - p.y) * k;
  return vec3(p.x, end - (r - p.z) * sin(a), r - (r - p.z) * cos(a));
}
`;

export const SLAB_VS = `#version 300 es
layout(location=0) in vec4 aRing;
layout(location=1) in vec4 aProfile;
layout(location=2) in vec4 iKey;   // centro x, y e meia largura, meia altura da tecla
layout(location=3) in vec4 iLabel; // recorte do desenho da tecla
layout(location=4) in float iGrow; // 0 = tecla ainda dentro da base, 1 = no lugar
uniform mat4 uViewProj, uModel;
uniform vec3 uHalf;
uniform vec2 uRound; // raio do canto, chanfro
uniform float uCurl; // curvatura ao longo do comprimento, a partir da ponta presa
uniform float uKeys;
${DEFORM}
out vec3 vLocal, vLocalN, vNormal, vWorld;
out vec4 vLabel;

${CURL}vec3 place(vec3 p) {
  if (uKeys > 0.5) p += vec3(iKey.xy, uHalf.z * iGrow);
  return warp((uModel * vec4(curl(p, uHalf.y, uCurl), 1.0)).xyz);
}
void main() {
  vec3 h = uKeys > 0.5 ? vec3(iKey.zw, uHalf.z) * max(iGrow, 0.001) : uHalf;
  float bevel = min(uRound.y, h.z);
  float R = max(min(uRound.x, min(h.x, h.y)), bevel);
  vec2 edge = aRing.xy * (h.xy - R) + aRing.zw * (R - bevel * (1.0 - aProfile.x));
  vec3 p = vec3(edge * aProfile.z, aProfile.w * (h.z - bevel) + bevel * aProfile.y);
  vec3 n = normalize(vec3(aRing.zw * aProfile.x, aProfile.y));
  // Normal por diferença: vale para qualquer deformação, sem derivar cada uma no papel.
  vec3 t1 = normalize(abs(n.z) > 0.7 ? cross(n, vec3(0, 1, 0)) : cross(n, vec3(0, 0, 1)));
  vec3 t2 = cross(n, t1);
  const float E = 0.002;
  vec3 w = place(p);
  vec3 wn = normalize(cross(place(p + t1 * E) - w, place(p + t2 * E) - w));
  vLocal = p;
  vLocalN = n;
  vNormal = mat3(uRoot) * wn;
  vWorld = (uRoot * vec4(w, 1.0)).xyz;
  vLabel = vec4(iLabel.xy + (p.xy / h.xy * vec2(0.5, -0.5) + 0.5) * iLabel.zw, 0.0, 0.0);
  gl_Position = uViewProj * vec4(vWorld, 1.0);
}`;

/** Blocos do modo partículas: saem da superfície de um objeto, voam em espiral e viram a superfície do outro. */
export const BLOCK_VS = `#version 300 es
layout(location=0) in vec4 aRing;
layout(location=1) in vec4 aProfile;
layout(location=2) in vec4 iCell; // coluna, linha, peça
uniform mat4 uViewProj, uRoot, uA[3], uB[3];
uniform vec3 uHalfA[3], uHalfB[3]; // meia altura zero = a peça não existe neste objeto
uniform vec3 uCurls; uniform vec3 uCurlsB;
uniform vec2 uGrid[3];
uniform vec4 uDisplayA, uDisplayB;
uniform float uFlow;
${FLOW}
${CURL}
out vec3 vLocal, vLocalN, vNormal, vWorld;
out vec4 vLabel;

mat3 spin(vec3 k, float a) {
  float c = cos(a), s = sin(a), d = 1.0 - c;
  return mat3(c + k.x * k.x * d, k.x * k.y * d + k.z * s, k.x * k.z * d - k.y * s,
              k.x * k.y * d - k.z * s, c + k.y * k.y * d, k.y * k.z * d + k.x * s,
              k.x * k.z * d + k.y * s, k.y * k.z * d - k.x * s, c + k.z * k.z * d);
}
// Meia altura negativa marca peça inexistente: o bloco nasce (ou some) dentro do painel, com tamanho zero.
void spot(mat4 m[3], vec3 halves[3], vec3 curls, int piece, vec2 c, vec2 cell, out vec3 at, out mat3 dir, out vec3 size) {
  bool none = halves[piece].z <= 0.0;
  int i = none ? 0 : piece;
  vec3 h = halves[i];
  vec3 p = curl(vec3(c * h.xy, 0.0), h.y, curls[i]);
  at = (m[i] * vec4(p, 1.0)).xyz;
  float a = -(h.y - c.y * h.y) * curls[i];
  dir = mat3(m[i]) * mat3(1, 0, 0, 0, cos(a), sin(a), 0, -sin(a), cos(a));
  size = none ? vec3(0.0) : vec3(cell * h.xy, h.z);
}
void main() {
  int piece = int(iCell.z);
  vec2 cell = iCell.xy, grid = uGrid[piece];
  vec2 c = (cell + 0.5) / grid * 2.0 - 1.0;
  float seed = seedOf(cell + 7.0 * iCell.z), seed2 = seedOf(cell.yx + 3.0);
  float x = clamp((uFlow - leaveAt(cell, grid)) / FLIGHT, 0.0, 1.0);
  float e = x * x * x * (x * (6.0 * x - 15.0) + 10.0);
  float air = sin(3.14159 * x);
  vec3 pa, pb, sa, sb; mat3 da, db;
  spot(uA, uHalfA, uCurls, piece, c, 1.0 / grid, pa, da, sa);
  spot(uB, uHalfB, uCurlsB, piece, c, 1.0 / grid, pb, db, sb);
  vec3 size = mix(mix(sa, sb, e), vec3(0.035 + 0.03 * seed2), smoothstep(0.0, 0.45, air) * 0.92);
  // Fora do voo o bloco some: ali quem aparece é a peça sólida.
  if (x <= 0.0 || x >= 1.0) size = vec3(0.0);
  vec3 at = mix(pa, pb, e);
  float orbit = (1.6 + 0.8 * seed) * (e - 0.5) * 2.0 * air;
  vec3 mid = mix(uA[0][3].xyz, uB[0][3].xyz, e);
  vec3 r = at - mid;
  r = vec3(r.x * cos(orbit) + r.z * sin(orbit), r.y, r.z * cos(orbit) - r.x * sin(orbit)) * (1.0 + 0.28 * air * (seed - 0.3));
  at = mid + r + air * vec3(0.5 * (seed - 0.5), 0.45 * (seed2 - 0.35), 0.9 * (seed2 - 0.4));
  mat3 dir = spin(normalize(vec3(seed - 0.5, 0.7, seed2 - 0.5)), 6.28318 * e * (seed > 0.5 ? 1.0 : -1.0)) * (e < 0.5 ? da : db);

  float bevel = min(0.012, min(size.x, min(size.y, size.z)) * 0.5);
  vec2 edge = aRing.xy * (size.xy - bevel) + aRing.zw * bevel * aProfile.x;
  vec3 p = vec3(edge * aProfile.z, aProfile.w * (size.z - bevel) + bevel * aProfile.y);
  vec3 n = normalize(vec3(aRing.zw * aProfile.x, aProfile.y));
  vWorld = (uRoot * vec4(at + dir * p, 1.0)).xyz;
  vNormal = mat3(uRoot) * dir * n;
  vLocal = p; vLocalN = n;
  // Pedaço da tela que este bloco leva consigo.
  vec4 d = e < 0.5 ? uDisplayA : uDisplayB;
  vec2 h = e < 0.5 ? uHalfA[0].xy : uHalfB[0].xy;
  vec2 uv = ((c + p.xy / max(size.xy, 1e-4) / grid) * h - d.xy) / d.zw;
  vLabel = vec4(uv * vec2(0.5, -0.5) + 0.5, piece == 0 ? 1.0 : 0.0, air * step(0.82, seed2));
  gl_Position = uViewProj * vec4(vWorld, 1.0);
}`;

/** Estúdio: painéis de luz de verdade no espaço, vistos pelo reflexo. Como têm lugar, o brilho corre quando a peça vira. */
const STUDIO = `
uniform vec3 uTintA, uTintB;
const int LIGHTS = 5;
const vec3 LC[5] = vec3[5](vec3(-4.6, 6.2, 5.4), vec3(5.6, 2.6, 2.6), vec3(-5.8, 1.8, -0.6), vec3(0.6, 8.0, -1.0), vec3(3.4, 3.6, -6.0));
const vec2 LS[5] = vec2[5](vec2(1.9, 1.5), vec2(0.42, 2.9), vec2(0.34, 2.8), vec2(3.0, 1.1), vec2(2.6, 0.5));
const float LI[5] = float[5](4.0, 9.0, 8.0, 3.4, 5.0);
vec3 lightColor(int i) {
  if (i == 1) return mix(vec3(1.0), uTintA, 0.35);
  if (i == 2) return mix(vec3(1.0), uTintB, 0.45);
  return i == 0 ? vec3(1.0, 0.97, 0.93) : vec3(0.94, 0.97, 1.0);
}
float band(float x, float h, float s) { return smoothstep(-s, s, x + h) - smoothstep(-s, s, x - h); }
vec3 studio(vec3 P, vec3 R, float rough) {
  vec3 c = mix(vec3(0.05), vec3(0.24, 0.25, 0.28), smoothstep(-0.35, 0.9, R.y));
  c += 0.07 * smoothstep(0.1, -0.9, R.y);
  for (int i = 0; i < LIGHTS; i++) {
    vec3 n = normalize(vec3(0, 1.4, 0) - LC[i]);
    vec3 u = normalize(cross(abs(n.y) > 0.9 ? vec3(0, 0, 1) : vec3(0, 1, 0), n));
    vec3 v = cross(n, u);
    float d = dot(R, n);
    if (d > -0.02) continue;
    float t = dot(LC[i] - P, n) / d;
    if (t < 0.0) continue;
    vec3 q = P + R * t - LC[i];
    float s = 0.09 + rough * t * 0.85;
    c += lightColor(i) * LI[i] * band(dot(q, u), LS[i].x, s) * band(dot(q, v), LS[i].y, s) * smoothstep(0.02, 0.2, -d);
  }
  return c;
}
vec3 diffuse(vec3 P, vec3 N) {
  vec3 c = mix(vec3(0.07), vec3(0.22, 0.23, 0.25), N.y * 0.5 + 0.5);
  for (int i = 0; i < LIGHTS; i++) {
    vec3 L = LC[i] - P;
    float d2 = dot(L, L);
    c += lightColor(i) * LI[i] * LS[i].x * LS[i].y * 4.0 * max(dot(N, normalize(L)), 0.0) / (3.14159 * d2);
  }
  return c;
}
// Aproximação analítica de Karis para o quanto uma superfície espelha conforme a rugosidade e o ângulo.
vec2 envBrdf(float rough, float nv) {
  vec4 r = rough * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04);
  float a = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y;
  return vec2(-1.04, 1.04) * a + r.zw;
}
vec3 tone(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
`;

/** Quanto um retângulo ocupa do céu de um ponto (Lambert). Serve para a sombra de contato e para a luz que a tela joga. */
const FORM_FACTOR = `
float corner(vec3 n, vec3 a, vec3 b) {
  vec3 c = cross(a, b);
  float l = length(c);
  return l < 1e-5 ? 0.0 : dot(n, c / l) * acos(clamp(dot(a, b), -1.0, 1.0));
}
float quad(vec3 n, vec3 a, vec3 b, vec3 c, vec3 d) {
  a = normalize(a); b = normalize(b); c = normalize(c); d = normalize(d);
  return (corner(n, a, b) + corner(n, b, c) + corner(n, c, d) + corner(n, d, a)) / 6.28318;
}
`;

const SCREEN_LIGHT = `
uniform sampler2D uScreen;
uniform mat4 uPanel;     // painel -> mundo
uniform mat4 uPanelInv;  // mundo -> painel
uniform vec4 uDisplay;   // centro x, y e meia largura, meia altura da tela
uniform float uFace;     // altura da frente do painel
uniform float uGlow;
vec3 screenGlow(vec3 P, vec3 N) {
  vec3 q[4];
  for (int i = 0; i < 4; i++) {
    vec2 s = vec2(i == 0 || i == 3 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0);
    q[i] = (uPanel * vec4(uDisplay.xy + s * uDisplay.zw, uFace, 1.0)).xyz - P;
  }
  vec3 front = normalize((uPanel * vec4(0, 0, 1, 0)).xyz);
  if (dot(front, q[0]) > 0.0) return vec3(0.0);
  return textureLod(uScreen, vec2(0.5), 9.0).rgb * abs(quad(N, q[0], q[1], q[2], q[3])) * uGlow;
}
// Reflexo borrado da própria tela: raio até o plano do painel e leitura em um nível mais baixo da textura.
vec3 screenMirror(vec3 P, vec3 R, float blur) {
  vec3 p = (uPanelInv * vec4(P, 1.0)).xyz;
  vec3 r = (uPanelInv * vec4(R, 0.0)).xyz;
  if (r.z > -0.02 || p.z < uFace) return vec3(0.0);
  float t = (uFace - p.z) / r.z;
  vec2 q = p.xy + r.xy * t - uDisplay.xy;
  float s = 0.03 + blur * t;
  vec2 e = smoothstep(vec2(s), vec2(-s), abs(q) - uDisplay.zw);
  vec2 uv = clamp(q / uDisplay.zw * vec2(0.5, -0.5) + 0.5, 0.02, 0.98);
  return textureLod(uScreen, uv, clamp(log2(1.0 + s * 420.0), 0.0, 9.0)).rgb * e.x * e.y * uGlow;
}
`;

export const SLAB_FS = `#version 300 es
precision highp float;
in vec3 vLocal, vLocalN, vNormal, vWorld;
in vec4 vLabel;
uniform vec3 uHalf, uEye, uBody;
uniform vec2 uRound;
uniform int uKind; // 0 metal, 1 painel, 2 base, 3 tecla, 4 relevo de câmeras, 5 bloco solto
uniform float uRubber, uScreenR, uKeysOn;
uniform vec3 uCam;    // câmera da frente: x, y, raio
uniform vec4 uWell;   // área do teclado na base: centro x, y e meia largura, meia altura
uniform vec4 uPad;    // área do trackpad
uniform sampler2D uLabels;
uniform vec3 uCut; // modo partículas: 0 inteiro, 1 desfazendo, 2 montando | grade da peça
uniform float uFlow;
${FLOW}
${STUDIO}
${FORM_FACTOR}
${SCREEN_LIGHT}
out vec4 color;

float rr(vec2 p, vec2 h, float r) {
  vec2 q = abs(p) - h + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float inside(float d) { return clamp(0.5 - d / max(fwidth(d), 1e-5), 0.0, 1.0); }

void main() {
  if (uCut.x > 0.5) {
    vec2 cell = clamp(floor((vLocal.xy / uHalf.xy * 0.5 + 0.5) * uCut.yz), vec2(0.0), uCut.yz - 1.0);
    float at = leaveAt(cell, uCut.yz);
    if (uCut.x < 1.5 ? uFlow > at : uFlow < at + FLIGHT) discard;
  }
  vec3 N = normalize(vNormal), V = normalize(uEye - vWorld);
  if (dot(N, V) < 0.0) N = normalize(N - V * dot(N, V) * 1.02);
  vec3 R = reflect(-V, N);
  float nv = clamp(dot(N, V), 0.0, 1.0);
  bool front = vLocalN.z > 0.999;

  // Metal acetinado na face e polido no chanfro, como peça usinada.
  float polish = smoothstep(0.02, 0.25, abs(vLocalN.z)) * smoothstep(0.999, 0.9, abs(vLocalN.z));
  float rough = mix(0.36, 0.17, polish);
  vec3 F0 = uBody, base = vec3(0.0);
  float ao = 1.0;

  if (uRubber > 0.0) {
    F0 = mix(F0, vec3(0.045), uRubber);
    base = mix(base, vec3(0.035, 0.036, 0.042), uRubber);
    rough = mix(rough, 0.5, uRubber);
  }
  if (uKind == 3) {
    float ink = front ? texture(uLabels, vLabel.xy).a : 0.0;
    base = mix(vec3(0.016, 0.017, 0.02), vec3(0.75), ink);
    F0 = vec3(0.04);
    rough = 0.42;
  }
  if (uKind == 2 && front && uKeysOn > 0.01) {
    float well = rr(vLocal.xy - uWell.xy, uWell.zw, 0.05);
    float k = inside(well) * uKeysOn;
    F0 = mix(F0, vec3(0.03), k);
    base = mix(base, vec3(0.008), k);
    rough = mix(rough, 0.6, k);
    ao *= 1.0 - 0.75 * k * smoothstep(-0.07, 0.0, well);
    float pad = rr(vLocal.xy - uPad.xy, uPad.zw, 0.06);
    float rim = (1.0 - smoothstep(0.004, 0.012, abs(pad))) * uKeysOn;
    ao *= 1.0 - 0.6 * rim;
    rough = mix(rough, 0.24, inside(pad) * uKeysOn);
  }
  if (uKind == 4 && vLocalN.z < -0.9) {
    // Duas lentes: anel de metal, vidro preto e um brilho azulado no fundo.
    vec2 q = vec2(vLocal.x, abs(vLocal.y) - uHalf.y * 0.46);
    float d = length(q) / uHalf.x;
    float glass = 1.0 - smoothstep(0.38, 0.4, d);
    F0 = mix(F0, vec3(0.05), glass);
    rough = mix(rough, 0.05, glass);
    base = mix(base, mix(vec3(0.01, 0.02, 0.06), vec3(0.002), smoothstep(0.0, 0.24, d)), glass);
  }

  vec3 emission = vec3(0.0);
  float glass = 0.0, screenOn = 0.0;
  if (uKind == 1 && front) {
    float bevel = min(uRound.y, uHalf.z);
    vec2 h = uHalf.xy - bevel;
    float r = max(uRound.x - bevel, 0.01);
    glass = inside(rr(vLocal.xy, h, r) + 0.004);
    vec2 q = vLocal.xy - uDisplay.xy;
    float on = inside(rr(q, uDisplay.zw, uScreenR));
    emission = texture(uScreen, q / uDisplay.zw * vec2(0.5, -0.5) + 0.5).rgb * on;
    float cam = length(vLocal.xy - uCam.xy) - uCam.z;
    float lens = uCam.z > 0.002 ? inside(cam) : 0.0;
    emission = mix(emission, vec3(0.004, 0.006, 0.02) + vec3(0.02, 0.05, 0.16) * (1.0 - smoothstep(0.0, uCam.z * 0.6, length(vLocal.xy - uCam.xy + uCam.z * 0.2))), lens);
    F0 = mix(F0, vec3(0.04), glass);
    base = mix(base, vec3(0.004), glass);
    rough = mix(rough, 0.03, glass);
    emission *= glass;
    screenOn = on * glass;
  }

  if (uKind == 5 && vLabel.z > 0.5 && abs(vLocalN.z) > 0.5) {
    vec2 e = smoothstep(vec2(0.0), vec2(0.004), vLabel.xy) * smoothstep(vec2(1.0), vec2(0.996), vLabel.xy);
    emission = texture(uScreen, vLabel.xy).rgb * e.x * e.y;
    F0 = vec3(0.04);
    rough = 0.08;
  }

  // Alguns blocos acendem na cor do estilo enquanto voa.
  if (uKind == 5) emission += uTintB * vLabel.w * (0.5 + 0.5 * nv);

  vec2 ab = envBrdf(rough, nv);
  vec3 spec = studio(vWorld, R, rough) * (F0 * ab.x + ab.y);
  // Vidro com camada antirreflexo sobre a tela: o brilho corre, mas a interface continua legível.
  spec *= mix(1.0, 0.3, screenOn);
  vec3 light = base * diffuse(vWorld, N) + spec;
  if (uKind != 1) {
    light += base * screenGlow(vWorld, N) * 1.4;
    light += screenMirror(vWorld + N * 0.01, R, rough * 0.5) * (F0 * ab.x + ab.y);
  }
  light *= ao;
  // A tela não passa pela curva de tom: a cor da interface tem que sair igual à do estilo.
  color = vec4(min(tone(light * 0.82) + emission * (1.0 - glass * ab.y), 1.0), 1.0);
}`;

export const FLOOR_VS = `#version 300 es
layout(location=0) in vec2 aPos;
uniform mat4 uViewProj;
out vec3 vWorld;
void main() {
  vWorld = vec3(aPos.x * 7.0, 0.0, aPos.y * 7.0);
  gl_Position = uViewProj * vec4(vWorld, 1.0);
}`;

/** O chão não tem cor própria: só escurece onde o objeto tapa a luz e devolve um pouco do brilho da tela. */
export const FLOOR_FS = `#version 300 es
precision highp float;
in vec3 vWorld;
uniform vec3 uEye;
uniform mat4 uBox[3];     // caixa -> mundo
uniform mat4 uBoxInv[3];
uniform vec3 uBoxHalf[3];
uniform float uShade, uMirror;
uniform vec2 uHover; // quanto flutua (0 a 1), meia largura da mancha
${FORM_FACTOR}
${SCREEN_LIGHT}
out vec4 color;
float blocked(int i, vec3 P) {
  vec3 h = uBoxHalf[i];
  if (h.x * h.y < 1e-4) return 0.0;
  vec3 p = (uBoxInv[i] * vec4(P, 1.0)).xyz;
  vec3 n = normalize((uBoxInv[i] * vec4(0, 1, 0, 0)).xyz);
  if (all(lessThan(abs(p), h))) return 1.0;
  float o = 0.0;
  for (int a = 0; a < 3; a++) {
    if (abs(p[a]) <= h[a]) continue;
    float s = sign(p[a]);
    int b = (a + 1) % 3, c = (a + 2) % 3;
    vec3 k0, k1, k2, k3;
    k0[a] = k1[a] = k2[a] = k3[a] = s * h[a];
    k0[b] = k3[b] = -h[b]; k1[b] = k2[b] = h[b];
    k0[c] = k1[c] = -h[c]; k2[c] = k3[c] = h[c];
    o += abs(quad(n, k0 - p, k1 - p, k2 - p, k3 - p));
  }
  return clamp(o, 0.0, 1.0);
}
void main() {
  float open = 1.0;
  for (int i = 0; i < 3; i++) open *= 1.0 - blocked(i, vWorld);
  float edge = 1.0 - smoothstep(1.2, 4.6, length(vWorld.xz));
  // Pousado, a sombra é a de contato; no ar, uma mancha macia embaixo.
  vec2 blob = vWorld.xz / vec2(uHover.y, 0.75);
  float shade = mix(pow(1.0 - open, 0.85) * edge, 0.62 * exp(-dot(blob, blob) * 1.6), uHover.x) * uShade;
  vec3 V = normalize(uEye - vWorld);
  float fresnel = 0.05 + 0.6 * pow(1.0 - max(V.y, 0.0), 4.0);
  vec3 glow = screenGlow(vWorld, vec3(0, 1, 0)) * 0.22 + screenMirror(vWorld, reflect(-V, vec3(0, 1, 0)), 0.16) * fresnel;
  glow *= uMirror * edge;
  // Brilho também precisa de alfa: sem ele, somaria luz que o fundo transparente não sabe mostrar.
  color = vec4(glow, 1.0 - (1.0 - shade) * (1.0 - min(max(glow.r, max(glow.g, glow.b)), 1.0)));
}`;

export const FULL_VS = `#version 300 es
layout(location=0) in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

/** Soma das amostras (em luz linear) para a imagem final, com um pontilhado de meio nível contra faixas no degradê. */
export const FINAL_FS = `#version 300 es
precision highp float;
uniform sampler2D uSum;
out vec4 color;
void main() {
  vec4 s = texelFetch(uSum, ivec2(gl_FragCoord.xy), 0);
  float a = clamp(s.a, 0.0, 1.0);
  vec3 c = a > 0.0 ? clamp(s.rgb / max(a, 1e-4), 0.0, 1.0) : vec3(0.0);
  c = mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  float d = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  color = vec4(clamp(c + d / 255.0, 0.0, 1.0) * a, a);
}`;

export const COPY_FS = `#version 300 es
precision highp float;
uniform sampler2D uSum;
uniform float uWeight;
out vec4 color;
void main() { color = texelFetch(uSum, ivec2(gl_FragCoord.xy), 0) * uWeight; }`;
