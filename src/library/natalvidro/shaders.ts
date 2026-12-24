/**
 * Story "Feliz Natal" em vidro: uma árvore de luzes fora de foco e, na frente dela, vidro de verdade (bola, letras e gotas)
 * que entorta essas luzes. Tudo em 2D por distância (SDF): o relevo sai da distância até a borda, e virar outra palavra é misturar
 * as duas distâncias. Mundo: x de -1 a 1 na largura da tela, y para cima.
 */
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;
uniform vec2 uRes, uCam;
uniform float uTime, uPulse, uGlow, uFlash, uParty;
out vec4 outColor;
vec2 world(){ return (gl_FragCoord.xy - 0.5 * uRes) / (0.5 * uRes.x); }
uint stir(uint x){ x = x * 747796405u + 2891336453u; x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u; return (x >> 22u) ^ x; }
/** Sorteio fixo por número inteiro: seno de número grande sai errado em algumas placas de vídeo. */
vec4 hash4(float n){ uint a = stir(uint(n) * 4u + 1u), b = stir(a), c = stir(b), d = stir(c); return vec4(a >> 8u, b >> 8u, c >> 8u, d >> 8u) / 16777215.0; }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
const vec3 GOLD = vec3(1.0, 0.47, 0.09), WARM = vec3(1.0, 0.72, 0.36), ROSE = vec3(1.0, 0.16, 0.32), LILAC = vec3(0.36, 0.20, 1.0), RED = vec3(1.0, 0.05, 0.05);
`;

/** Luzes desfocadas: a árvore no meio, dois varais de luz atravessando e poucos discos enormes perto da câmera. */
export const BACK_FS = `${HEAD}
vec3 tone(float k){ return k < 0.42 ? GOLD : k < 0.6 ? WARM : k < 0.76 ? ROSE : k < 0.92 ? LILAC : RED; }
float disc(vec2 q, float r, float soft){
  float d = length(q);
  // Lente de verdade deixa o disco mais claro na beirada.
  return smoothstep(r, r - soft, d) * mix(0.62, 1.0, smoothstep(r * 0.25, r * 0.95, d));
}
void main(){
  vec2 p = world();
  vec3 col = mix(vec3(0.016, 0.005, 0.022), vec3(0.007, 0.006, 0.028), smoothstep(-1.5, 1.6, p.y));
  col += vec3(0.075, 0.014, 0.020) * exp(-dot(p * vec2(0.95, 0.72) + vec2(0.0, 0.25), p * vec2(0.95, 0.72) + vec2(0.0, 0.25)) * 1.1) * uGlow;
  col += vec3(0.020, 0.012, 0.085) * exp(-dot(p - vec2(-0.9, 1.3), p - vec2(-0.9, 1.3)) * 0.8);
  col += vec3(0.055, 0.008, 0.030) * exp(-dot(p - vec2(1.0, -1.2), p - vec2(1.0, -1.2)) * 0.9);
  float beat = 1.0 + 0.45 * uPulse;
  for (int i = 0; i < 96; i++) {
    vec4 h = hash4(float(i) + 3.0);
    float y = 1.42 - 2.95 * sqrt(h.x);
    float x = (h.y * 2.0 - 1.0) * (1.5 - y) * 0.33;
    float r = mix(0.028, 0.105, h.z * h.z);
    vec2 c = vec2(x, y) + uCam * (0.25 + h.z) + 0.012 * vec2(sin(uTime * 0.7 + h.w * 40.0), cos(uTime * 0.6 + h.w * 31.0));
    float on = 0.55 + 0.45 * sin(uTime * (1.1 + 1.9 * h.w) + h.y * 50.0);
    float mine = mod(float(i), 2.0) < 0.5 ? beat : 1.0;
    col += tone(h.w) * disc(p - c, r, 0.010 + r * 0.12) * mix(1.05, 0.26, h.z) * (0.30 + 0.70 * on) * mine * uGlow;
  }
  for (int i = 0; i < 26; i++) {
    float k = float(i), row = floor(k / 13.0);
    float u = mod(k, 13.0) / 12.0 * 2.0 - 1.0;
    vec4 h = hash4(k + 211.0);
    vec2 c = row < 0.5 ? vec2(u * 1.25, 1.18 + 0.34 * u * u + 0.10 * u) : vec2(u * 1.3, -1.22 + 0.30 * u * u - 0.16 * u);
    c += uCam * 1.25 + vec2(0.0, 0.015 * sin(uTime * 0.9 + u * 3.0));
    float r = row < 0.5 ? 0.062 : 0.085;
    float on = 0.6 + 0.4 * sin(uTime * 2.1 + h.x * 40.0);
    col += tone(h.y * 0.92) * disc(p - c, r, 0.016) * 0.42 * on * (mod(k, 2.0) < 0.5 ? beat : 1.0) * uGlow;
  }
  for (int i = 0; i < 9; i++) {
    vec4 h = hash4(float(i) + 401.0);
    float side = mod(float(i), 2.0) < 0.5 ? -1.0 : 1.0;
    vec2 c = vec2(side * (0.72 + 0.4 * h.x), mix(-1.7, 1.7, (float(i) + h.y) / 9.0)) + uCam * 2.6;
    c.y += 0.05 * sin(uTime * 0.35 + h.z * 20.0);
    col += tone(h.w * 0.9) * disc(p - c, 0.17 + 0.14 * h.z, 0.05) * 0.045 * uGlow;
  }
  // Na virada acende tudo: sem estas luzes o vidro do título não teria o que entortar.
  if (uParty > 0.001) for (int i = 0; i < 64; i++) {
    vec4 h = hash4(float(i) + 907.0);
    vec2 c = vec2((h.x * 2.0 - 1.0) * 1.08, mix(0.05, 1.72, h.y)) + uCam * (0.3 + 1.4 * h.z);
    float r = mix(0.030, 0.115, h.z * h.z) * (0.4 + 0.6 * uParty);
    float on = 0.55 + 0.45 * sin(uTime * (1.3 + 2.2 * h.w) + h.x * 50.0);
    col += tone(h.w * 0.86) * disc(p - c, r, 0.010 + r * 0.12) * mix(0.95, 0.24, h.z) * (0.3 + 0.7 * on) * (mod(float(i), 2.0) < 0.5 ? beat : 1.0) * uParty;
  }
  vec2 star = p - vec2(0.0, 1.50) - uCam * 0.3;
  col += WARM * (disc(star, 0.10, 0.03) * 0.9 + 0.05 / (0.03 + dot(star, star) * 9.0) * 0.35) * uGlow;
  outColor = vec4(col * (1.0 + 1.6 * uFlash), 1.0);
}`;

const GLASS = `
uniform sampler2D uBack;
uniform sampler2DArray uWords;
uniform vec4 uOrb;      // centro, raio, inclinação
uniform vec4 uWord;     // palavra de antes, palavra de depois, mistura, corpo
uniform vec4 uWordAt;   // centro, escala, ondulação
uniform vec4 uPill;     // centro, metade da largura, metade da altura (0 = não existe)
uniform vec3 uBeads[28];
uniform vec3 uTint;
vec3 back(vec2 p, float lod){ return textureLod(uBack, p * vec2(0.5, 0.5 * uRes.x / uRes.y) + 0.5, lod).rgb; }
/** O estúdio que o vidro reflete: uma janela em cima à esquerda, uma faixa de luz à direita e a cor do fundo. */
vec3 studio(vec3 n, vec2 p){
  vec2 s = n.xy / max(n.z + 0.12, 0.05);
  vec2 w = rot(0.18) * (s - vec2(-0.78, 0.98));
  float win = smoothstep(0.36, 0.30, abs(w.x)) * smoothstep(0.42, 0.36, abs(w.y)) * (0.35 + 0.65 * smoothstep(0.012, 0.04, abs(w.x))) * (0.35 + 0.65 * smoothstep(0.012, 0.04, abs(w.y)));
  float bar = smoothstep(0.30, 0.0, abs(s.x - 1.75)) * smoothstep(1.7, 0.2, abs(s.y + 0.2));
  return vec3(1.0, 0.95, 0.92) * win * 1.5 + mix(ROSE, WARM, 0.5) * bar * 0.7;
}
vec3 film(float x){ return 0.5 + 0.5 * cos(6.2832 * (vec3(0.02, 0.36, 0.66) + x)); }
/** Luz que atravessa o vidro: cada cor desvia um pouco diferente, e é isso que faz o arco-íris da borda. */
vec3 bend(vec2 p, vec2 n, float power, float lod){
  return vec3(back(p - n * power * 0.90, lod).r, back(p - n * power, lod).g, back(p - n * power * 1.12, lod).b);
}
vec3 ball(vec2 p, vec2 c, float R, float fine){
  vec2 q = (p - c) / R; float r2 = dot(q, q), z = sqrt(max(1.0 - r2, 0.0));
  vec3 n = vec3(q, z);
  float wide = 0.75 + 1.5 * r2 * r2;
  vec3 col = vec3(back(c - q * R * wide * 1.40, fine).r, back(c - q * R * wide * 1.52, fine).g, back(c - q * R * wide * 1.68, fine).b) * 1.25;
  float edge = 1.0 - z, fres = 0.03 + 0.97 * pow(edge, 4.0);
  col *= mix(1.0, 0.42, smoothstep(0.55, 0.93, sqrt(r2)));
  col += back(c + q * R * 2.2, 5.0) * fres * 2.6;
  col += film(edge * 1.5 + q.y * 0.18) * vec3(1.0, 0.72, 1.15) * pow(edge, 2.2) * 0.36;
  float under = max(dot(q, normalize(vec2(0.45, -0.9))), 0.0);
  col += mix(ROSE, LILAC, 0.45) * pow(under, 3.0) * smoothstep(0.35, 0.95, sqrt(r2)) * 0.42;
  return col;
}`;

/** Fundo + bola + palavras + gotas + placa da assinatura. A mascote e o brilho da frente da bola vêm por cima, em outras camadas. */
export const GLASS_FS = `${HEAD}${GLASS}
float word(vec2 p, float layer){
  vec2 uv = p / vec2(2.0, 1.25) + 0.5;
  float d = texture(uWords, vec3(clamp(uv, 0.002, 0.998), layer)).r;
  vec2 over = max(abs(uv - 0.5) - 0.498, 0.0) * vec2(2.0, 1.25);
  return d + length(over);
}
float words(vec2 p){
  vec2 q = (p - uWordAt.xy) / uWordAt.z;
  q += uWordAt.w * vec2(sin(q.y * 9.0 + uTime * 7.0), cos(q.x * 7.0 - uTime * 6.0));
  float d = mix(word(q, uWord.x), word(q, uWord.y), uWord.z);
  return (d - uWord.w) * uWordAt.z;
}
float pill(vec2 p){ vec2 q = abs(p - uPill.xy) - uPill.zw + uPill.w; return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - uPill.w; }
void main(){
  vec2 p = world(); float px = 2.0 / uRes.x;
  vec3 col = back(p, 0.0);

  // linha, argola e tampa dourada da bola
  if (uOrb.z > 0.01) {
    vec2 q = rot(uOrb.w) * (p - uOrb.xy);
    float R = uOrb.z;
    float line = smoothstep(px * 2.4, px * 0.6, abs(q.x)) * step(R * 1.20, q.y);
    col = mix(col, vec3(1.0, 0.72, 0.38) * 0.9, line * 0.75);
    float hoop = abs(length(q - vec2(0.0, R * 1.215)) - R * 0.066) - R * 0.014;
    float cap = max(abs(q.x) - R * (0.150 + 0.03 * smoothstep(R * 1.11, R * 0.97, q.y)), abs(q.y - R * 1.045) - R * 0.095);
    float m = q.x / (R * 0.17);
    vec3 metal = mix(vec3(0.30, 0.12, 0.025), vec3(1.0, 0.66, 0.26), smoothstep(-1.0, -0.35, m) * smoothstep(0.75, 0.0, m)) + vec3(1.0, 0.85, 0.6) * exp(-pow((m + 0.35) * 5.0, 2.0)) * 0.9 + vec3(0.6, 0.3, 0.12) * exp(-pow((m - 0.8) * 6.0, 2.0));
    metal *= 0.82 + 0.18 * cos(m * 34.0);
    col = mix(col, vec3(1.0, 0.68, 0.3) * 0.8, smoothstep(px, -px, hoop));
    col = mix(col, metal, smoothstep(px, -px, cap));
    // halo e bola
    float d = length(p - uOrb.xy) - R;
    col += (WARM * 0.10 + ROSE * 0.07) * exp(-max(d, 0.0) * 7.0) * step(0.0, d) * uGlow;
    col = mix(col, ball(p, uOrb.xy, R, 1.6), smoothstep(px, -px, d));
  }

  for (int i = 0; i < 28; i++) {
    vec3 b = uBeads[i];
    if (b.z < 0.002) continue;
    float d = length(p - b.xy) - b.z;
    if (d > px * 2.0) continue;
    vec3 n = vec3((p - b.xy) / b.z, 0.0); n.z = sqrt(max(1.0 - dot(n.xy, n.xy), 0.0));
    col = mix(col, ball(p, b.xy, b.z, 2.4) * 1.15 + studio(n, p) * 0.9, smoothstep(px, -px, d));
  }

  if (uWordAt.z > 0.01) {
    float d = words(p), e = 0.0035;
    float drop = words(p + vec2(-0.012, 0.034));
    col *= 1.0 - 0.62 * smoothstep(0.075, -0.03, drop) * smoothstep(-px, px, d);
    vec2 g = vec2(words(p + vec2(e, 0.0)) - words(p - vec2(e, 0.0)), words(p + vec2(0.0, e)) - words(p - vec2(0.0, e))) / (2.0 * e);
    float body = 0.040 * uWordAt.z, x = clamp(-d / body, 0.0, 1.0), k = 1.0 - x;
    vec3 n = normalize(vec3(g * k, sqrt(max(1.0 - k * k, 0.0)) + 0.02));
    // Miolo quase limpo e mais claro que o fundo; a beirada entorta forte. É a diferença entre vidro e letra branca.
    vec3 through = bend(p, n.xy, 0.34, 1.2) * 1.5 + back(p, 5.5) * 0.8;
    vec3 ink = mix(through, uTint, 0.17 + 0.06 * smoothstep(-0.5, 0.5, n.y));
    ink *= mix(1.0, 0.62, smoothstep(0.35, 0.80, k) * smoothstep(1.0, 0.86, k));
    ink += vec3(1.0, 0.97, 0.98) * smoothstep(0.80, 0.97, k) * (0.34 + 1.0 * max(dot(n.xy, normalize(vec2(-0.5, 0.85))), 0.0));
    ink += film(k * 0.9 + p.x * 0.5 + p.y * 0.25 + uTime * 0.05) * vec3(1.0, 0.7, 1.1) * pow(k, 2.4) * 0.34;
    ink += vec3(1.0, 0.97, 0.94) * pow(max(dot(n, normalize(vec3(-0.42, 0.68, 0.75))), 0.0), 42.0) * 1.25;
    ink += mix(ROSE, WARM, 0.55) * pow(max(dot(n.xy, normalize(vec2(0.5, -0.8))), 0.0), 2.0) * k * 0.62;
    // a luz que corre pela palavra quando a música entra
    float sweep = exp(-pow((p.x + p.y * 0.35 - mix(-1.8, 2.2, fract(uTime / 3.75))) * 5.0, 2.0));
    ink += vec3(1.0, 0.92, 0.85) * sweep * 0.20;
    col = mix(col, ink, smoothstep(px, -px, d));
  }

  if (uPill.z > 0.01) {
    float d = pill(p), e = 0.004;
    col *= 1.0 - 0.5 * smoothstep(0.12, -0.04, pill(p + vec2(0.0, 0.045))) * smoothstep(-px, px, d);
    vec2 g = vec2(pill(p + vec2(e, 0.0)) - pill(p - vec2(e, 0.0)), pill(p + vec2(0.0, e)) - pill(p - vec2(0.0, e))) / (2.0 * e);
    float k = 1.0 - clamp(-d / 0.075, 0.0, 1.0);
    vec3 n = normalize(vec3(g * k, sqrt(max(1.0 - k * k, 0.0)) + 0.02));
    vec3 ink = mix(bend(p, n.xy, 0.30, 3.2) * 1.2, vec3(0.30, 0.17, 0.42), 0.30);
    ink += film(k * 0.8 + p.x * 0.6) * vec3(1.0, 0.7, 1.1) * pow(k, 3.0) * 0.30;
    ink += vec3(1.0, 0.96, 0.92) * pow(k, 5.0) * (0.25 + 0.95 * max(dot(n.xy, normalize(vec2(-0.5, 0.85))), 0.0)) * 0.9;
    ink += ROSE * pow(k, 3.0) * max(dot(n.xy, normalize(vec2(0.4, -0.9))), 0.0) * 0.5;
    col = mix(col, ink, smoothstep(px, -px, d));
  }
  outColor = vec4(col, 1.0);
}`;

/** Brilho em volta das luzes, contraste, vinheta e um grão que esconde as faixas do degradê. */
export const FINISH_FS = `${HEAD}
uniform sampler2D uSum;
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 col = textureLod(uSum, uv, 0.0).rgb;
  col += (textureLod(uSum, uv, 4.0).rgb * 0.10 + textureLod(uSum, uv, 5.5).rgb * 0.10 + textureLod(uSum, uv, 7.0).rgb * 0.05) * (1.0 + uFlash);
  col += vec3(1.0, 0.80, 0.62) * uFlash * 0.16;
  vec2 v = (uv - 0.5) * vec2(0.9, 1.05);
  col *= 1.0 - 0.62 * smoothstep(0.16, 0.62, dot(v, v) * 1.6);
  col = 1.0 - exp(-col * 1.55);
  col = pow(col, vec3(1.0 / 2.2));
  col = mix(col, col * col * (3.0 - 2.0 * col), 0.22);
  float g = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + floor(uTime * 30.0) * 3.7) * 43758.5453);
  outColor = vec4(col + (g - 0.5) * 0.022, 1.0);
}`;

/** Camada da frente, somada em "screen": reflexos na frente da bola e neve fina fora de foco. */
export const FRONT_FS = `${HEAD}${GLASS}
void main(){
  vec2 p = world(); float px = 2.0 / uRes.x; vec3 col = vec3(0.0);
  if (uOrb.z > 0.01) {
    vec2 q = (p - uOrb.xy) / uOrb.z; float r2 = dot(q, q), z = sqrt(max(1.0 - r2, 0.0)), r = sqrt(r2);
    vec3 lit = studio(vec3(q, z), p) * 0.62;
    lit += film(r * 1.6 + q.x * 0.3 + uTime * 0.06) * vec3(1.0, 0.65, 1.1) * smoothstep(0.62, 1.0, r) * 0.20;
    lit += vec3(1.0, 0.95, 0.95) * smoothstep(0.945, 0.985, r) * (0.18 + 0.72 * max(dot(q, normalize(vec2(-0.6, 0.8))), 0.0));
    lit += mix(ROSE, WARM, 0.4) * smoothstep(0.80, 0.98, r) * pow(max(dot(q, normalize(vec2(0.55, -0.83))), 0.0), 2.5) * 0.85;
    lit += vec3(0.9, 0.85, 1.0) * 0.05 * smoothstep(0.0, 1.0, q.y + 0.4);
    col += lit * smoothstep(1.0 + px / uOrb.z, 1.0 - px / uOrb.z, r);
  }
  for (int i = 0; i < 34; i++) {
    vec4 h = hash4(float(i) + 700.0);
    float near = h.z * h.z, speed = 0.10 + 0.20 * near;
    float y = 1.95 - mod(h.x * 3.9 + uTime * speed, 3.9);
    vec2 c = vec2((h.y * 2.0 - 1.0) * 1.08 + 0.05 * sin(uTime * (0.6 + h.w) + h.x * 30.0), y) + uCam * (1.0 + 2.0 * near);
    float rad = mix(0.006, 0.026, near);
    col += vec3(1.0, 0.95, 0.97) * smoothstep(rad, rad * 0.35, length(p - c)) * mix(0.50, 0.16, near);
  }
  outColor = vec4(1.0 - exp(-col * 1.5), 1.0);
}`;
