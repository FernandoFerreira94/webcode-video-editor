import { define, HEAD } from '../objeto3d/shaders';

/**
 * Noite de Natal desenhada por distância (SDF), com as peças e a Bolha do Objeto contínuo (HEAD).
 * Aqui a luz é outra: lua fria de um lado, a luzinha quente que atravessa o filme e neve caindo no mundo inteiro.
 */
const NIGHT = `
uniform float uTime, uClip, uGlass, uGust;
uniform ivec3 uLoops; // integrantes, enfeites e passos: vindo de fora, o compilador não abre os laços
uniform vec4 uLamp;  // onde está a luz quente e a força dela
uniform vec4 uSpark; // onde está a luzinha e o tamanho do clarão
const vec3 GLOBE = vec3(0.0, 1.5, 0.0);
const float GLOBE_R = 2.85;
const float FLOOR_Y = -2.0;
const vec3 GOLD = vec3(1.0, 0.56, 0.14);
const vec3 RED = vec3(0.66, 0.022, 0.03); // o vermelho do gorro oficial
const vec3 SNOW = vec3(0.86, 0.87, 0.98);

float smax(float a, float b, float k){ return -smin(-a, -b, k); }
float cone(vec3 p, vec3 a, vec3 b, float r1, float r2){ // duas esferas ligadas (iq)
  vec3 ba = b - a, pa = p - a; float l2 = dot(ba, ba), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1.0 / l2;
  float y = dot(pa, ba), z = y - l2; vec3 xx = pa * l2 - ba * y; float x2 = dot(xx, xx), y2 = y * y * l2, z2 = z * z * l2, k = sign(rr) * rr * rr * x2;
  if (sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2;
  if (sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1;
  return (sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}
float hills(vec2 p){ return smoothstep(-16.0, -3.0, p.y) * 0.07 * sin(p.x * 0.9 + 0.4) * cos(p.y * 0.7) + smoothstep(-12.0, -2.0, p.y) * 0.03 * sin(p.x * 2.1 + p.y * 1.3) - 0.05; }
/** O chão de neve; com uClip pequeno, o mundo todo cabe dentro do globo. */
float snow(vec3 p){
  float d = (p.y - hills(p.xz)) * 0.93;
  return uClip > 60.0 ? d : max(d, length(p - GLOBE) - uClip);
}
/** Peça enterrada na neve: ela faz um montinho em volta do que está em cima. */
void onSnow(vec3 p, float thing){ put(smin(snow(p), thing + 0.12, 0.5), 1, p); }

float house(vec3 p, out int part, out vec3 q){
  q = p; part = 10;
  float x = abs(p.x), roof = (p.y - 1.85 - (1.25 - x) * 0.95) * 0.725;
  float d = max(max(x - 1.25, abs(p.z) - 1.05), max(roof, -p.y - 0.3));
  float r = max(max(abs(roof - 0.05) - 0.07, abs(p.z) - 1.28), x - 1.56);
  if (r < d) { d = r; part = 11; }
  float s = slab(max(abs(roof - 0.23) - 0.10, x - 1.55 - 0.04 * sin(p.z * 7.0)), p.z, 1.3, 0.05) - 0.05;
  if (s < d) { d = s; part = 12; }
  float c = box3(p - vec3(0.72, 2.6, -0.25), vec3(0.23, 0.62, 0.23), 0.03);
  if (c < d) { d = c; part = 13; }
  c = box3(p - vec3(0.72, 3.27, -0.25), vec3(0.28, 0.1, 0.28), 0.09);
  c = max(c, 0.13 - length(p.xz - vec2(0.72, -0.25)));
  if (c < d) { d = c; part = 12; }
  vec3 f = p - vec3(0.0, 0.62, 1.05);
  c = box3(f, vec3(0.36, 0.72, 0.05), 0.04);
  if (c < d) { d = c; part = 14; }
  c = ring((f - vec3(0.0, 0.34, 0.07)), 0.17, 0.06);
  if (c < d) { d = c; part = 15; }
  c = length(f - vec3(0.0, 0.17, 0.13)) - 0.055;
  if (c < d) { d = c; part = 16; }
  return d * 0.9;
}
uniform vec4 uLit; // janelas acesas: esquerda, direita, sótão, lateral
vec3 frame(float d, vec3 wall, vec3 glass){ return mix(mix(wall, vec3(0.9, 0.88, 0.95), smoothstep(0.065, 0.055, d)), glass, smoothstep(0.005, -0.005, d)); }
Mat houseMat(int part, vec3 q, vec3 n){
  if (part == 11) return Mat(vec3(0.42, 0.05, 0.06), 0.3, 0.0, 0.0);
  if (part == 12) return Mat(SNOW, 0.15, 0.0, 0.0);
  if (part == 13) { vec2 b = vec2(q.x + q.z, q.y * 9.0); b.x = b.x * 5.0 + 0.5 * mod(floor(b.y), 2.0); float m = max(smoothstep(0.42, 0.48, abs(fract(b.x) - 0.5)), smoothstep(0.40, 0.47, abs(fract(b.y) - 0.5))); return Mat(mix(vec3(0.42, 0.09, 0.08), vec3(0.65, 0.5, 0.5), m), 0.1, 0.0, 0.0); }
  if (part == 14) return Mat(mix(RED, RED * 0.55, smoothstep(0.02, 0.0, abs(abs(q.x) - 0.12) - 0.004)), 0.5, 0.0, 0.0);
  if (part == 15) return Mat(vec3(0.03, 0.25, 0.10), 0.3, 0.0, 0.0);
  if (part == 16) return Mat(vec3(1.0, 0.12, 0.10), 0.7, 0.0, 0.0);
  float board = smoothstep(0.03, 0.0, abs(fract(q.y * 4.6) - 0.5) - 0.02);
  vec3 wall = mix(vec3(0.62, 0.46, 0.80), vec3(0.45, 0.31, 0.66), board);
  float d = 1.0, on = 0.0; vec2 w = vec2(0.0);
  if (n.z > 0.6) {
    w = vec2(abs(q.x) - 0.82, q.y - 0.95); d = box2(w, vec2(0.22, 0.30), 0.03); on = q.x < 0.0 ? uLit.x : uLit.y;
    float a = length(q.xy - vec2(0.0, 2.15)) - 0.24;
    if (a < d) { d = a; w = q.xy - vec2(0.0, 2.15); on = uLit.z; }
  } else if (abs(n.x) > 0.6) { w = vec2(abs(q.z) - 0.48, q.y - 0.95); d = box2(w, vec2(0.22, 0.30), 0.03); on = uLit.w; }
  float bar = smoothstep(0.030, 0.018, min(abs(w.x), abs(w.y)));
  vec3 lamp = mix(vec3(0.05, 0.035, 0.14), vec3(2.6, 1.05, 0.22) * (0.75 + 0.5 * smoothstep(0.35, -0.3, w.y)), on);
  float in_ = smoothstep(0.005, -0.005, d) * (1.0 - bar);
  return Mat(frame(d, wall, mix(lamp, vec3(0.9, 0.88, 0.95), bar)), mix(0.15, 0.6, in_), 0.0, in_ * on);
}

uniform float uRaisin; // as passas pulam do panetone
float panetone(vec3 p, out int part, out vec3 q){
  q = p; part = 20;
  float r = length(p.xz);
  float d = slab(r - 1.24 - 0.03 * smoothstep(0.0, 1.7, p.y), p.y - 0.85, 1.25, 0.06);
  vec3 c = p - vec3(0.0, 2.12, 0.0);
  float lump = 0.022 * sin(c.x * 6.0 + 1.0) * sin(c.z * 5.0) + 0.012 * sin(c.y * 11.0 + c.x * 7.0);
  float top = (length(c * vec3(1.0, 1.18, 1.0)) - 1.36) * 0.85 + lump;
  top = smax(top, -(c.y + 0.12), 0.16);
  if (top < d) { d = top; part = 21; }
  float band = slab(abs(r - 1.27) - 0.03, p.y - 0.92, 0.17, 0.01);
  if (band < d) { d = band; part = 22; }
  vec3 b = p - vec3(0.0, 0.94, 1.36); vec3 w = vec3(abs(b.x), b.yz); w.xy = rot(-0.25) * w.xy;
  float bow = min(ring((w - vec3(0.34, 0.02, 0.0)) * vec3(0.72, 1.2, 0.55), 0.2, 0.065) * 0.8, length(b) - 0.13);
  bow = min(bow, box3(vec3(rot(0.45) * (vec2(abs(b.x), b.y) - vec2(0.17, -0.34)), b.z + 0.04), vec3(0.09, 0.28, 0.02), 0.015));
  if (bow < d) { d = bow; part = 22; }
  if (p.y > 1.7) for (int i = 0; i < 15; i++) {
    float f = float(i), a = f * 2.39996, y = 0.98 - 0.052 * f, s = sqrt(max(0.0, 1.0 - y * y));
    vec3 at = vec3(cos(a) * s, y, sin(a) * s) * 1.345 / vec3(1.0, 1.18, 1.0);
    float up = uRaisin * (0.55 + 0.45 * sin(f * 1.7));
    float e = (length((c - at - vec3(at.x * 0.25, 1.0, at.z * 0.25) * up) * vec3(1.0, 1.15, 1.0)) - 0.115) * 0.85;
    if (e < d) { d = e; part = 23 + i; }
  }
  return d;
}
Mat panetoneMat(int part, vec3 q, vec3 n){
  if (part == 20) {
    if (n.y > 0.8) return Mat(vec3(0.45, 0.2, 0.06), 0.1, 0.0, 0.0);
    float a = atan(q.x, q.z);
    vec3 c = vec3(0.55, 0.40, 0.86);
    vec2 g = vec2(a * 1.27 / 0.36, (q.y - 0.05) / 0.36); g.x += 0.5 * mod(floor(g.y), 2.0);
    vec2 f = fract(g) - 0.5; float st = length(f) * (1.0 + 0.45 * cos(5.0 * atan(f.x, f.y)));
    c = mix(c, vec3(0.92, 0.86, 1.0), smoothstep(0.2, 0.17, st));
    return Mat(mix(c, GOLD, smoothstep(0.02, 0.0, abs(q.y - 1.90) - 0.05)), 0.35, 0.0, 0.0);
  }
  if (part == 21) {
    float k = smoothstep(2.0, 3.2, q.y) + 0.10 * sin(q.x * 9.0) * sin(q.z * 8.0);
    vec3 c = mix(vec3(0.86, 0.46, 0.13), vec3(0.42, 0.13, 0.025), k);
    return Mat(mix(c, vec3(0.95, 0.93, 1.0), 0.75 * smoothstep(0.60, 0.80, hash(floor(q.xz * 34.0))) * smoothstep(0.55, 0.95, n.y)), 0.35, 0.0, 0.0);
  }
  if (part == 22) return Mat(RED, 0.65, 0.0, 0.0);
  int k = (part - 23) % 4;
  vec3 c = k == 1 ? vec3(0.8, 0.05, 0.05) : k == 3 ? vec3(0.10, 0.45, 0.09) : vec3(0.055, 0.012, 0.035);
  return Mat(c, 0.75, 0.0, 0.0);
}

uniform float uLid;
const vec3 B = vec3(1.25, 0.9, 1.25);
float gift(vec3 p, out int part, out vec3 q){
  p.y -= B.y; q = p; part = 40;
  float d = max(box3(p, B, 0.06), -box3(p - vec3(0.0, 0.14, 0.0), B - vec3(0.09, 0.0, 0.09), 0.05));
  vec3 l = p - vec3(0.0, B.y, -B.z); l.yz = rot(-uLid) * l.yz; l -= vec3(0.0, 0.1, B.z);
  float lid = box3(l, vec3(B.x + 0.08, 0.17, B.z + 0.08), 0.06);
  if (lid < d) { d = lid; q = l; part = 41; }
  vec3 w = l - vec3(0.0, 0.32, 0.0); w.x = abs(w.x); w.xy = rot(-0.5) * w.xy;
  float bow = min(ring((w - vec3(0.38, 0.05, 0.0)) * vec3(0.72, 1.25, 0.55), 0.23, 0.07) * 0.8, length(l - vec3(0.0, 0.24, 0.0)) - 0.15);
  if (bow < d) { d = bow; q = l; part = 42; }
  return d;
}
Mat giftMat(int part, vec3 q, vec3 n){
  if (part == 42) return Mat(GOLD, 0.8, 0.35, 0.0);
  if (part == 40 && abs(q.x) < B.x - 0.05 && abs(q.z) < B.z - 0.05 && q.y > -B.y + 0.05) return Mat(vec3(1.0, 0.62, 0.25), 0.1, 0.0, 0.5);
  vec2 f = fract((abs(n.y) > 0.6 ? q.xz : vec2(q.x + q.z, q.y)) * 2.6) - 0.5;
  vec3 c = mix(RED, vec3(1.0, 0.75, 0.8), 0.85 * smoothstep(0.13, 0.10, length(f)));
  return pick(min(abs(q.x), abs(q.z)) < 0.19, Mat(GOLD, 0.75, 0.35, 0.0), Mat(c, 0.45, 0.0, 0.0));
}

/** Meia bengala doce; a outra é o espelho. Juntas, as duas fazem o coração. Devolve em s a posição ao longo dela. */
float cane(vec3 p, out float s){
  vec2 a = vec2(0.05, -1.25), b = vec2(1.0, 0.25), c = vec2(0.579, 0.52);
  vec2 ba = b - a, pa = p.xy - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  float d = length(vec3(pa - ba * h, p.z)); s = h * 1.776;
  vec2 v = p.xy - c; float g = mod(atan(v.y, v.x) + 0.571, 6.28318);
  if (g < 3.1) { float k = length(vec2(length(v) - 0.5, p.z)); if (k < d) { d = k; s = 1.776 + 0.5 * g; } }
  else { vec2 e = c + 0.5 * vec2(cos(2.529), sin(2.529)); float k = length(vec3(p.xy - e, p.z)); if (k < d) { d = k; s = 3.326; } }
  return d - 0.17;
}
Mat caneMat(vec3 q, float s){
  float k = fract(s * 2.3 + 0.05 + 0.5 * q.z / 0.17);
  return Mat(mix(vec3(0.95, 0.93, 0.98), RED * 1.15, smoothstep(0.03, 0.0, abs(k - 0.5) - 0.25)), 0.85, 0.0, 0.0);
}

float star2(vec2 p, float r, float rf){ // estrela de cinco pontas (iq)
  const vec2 k1 = vec2(0.809016994, -0.587785252), k2 = vec2(-0.809016994, -0.587785252);
  p.x = abs(p.x); p -= 2.0 * max(dot(k1, p), 0.0) * k1; p -= 2.0 * max(dot(k2, p), 0.0) * k2; p.x = abs(p.x); p.y -= r;
  vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0.0, 1.0); float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
  return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}
float star(vec3 p){ float d = star2(p.xy, 0.42, 0.48); return (max(d + 0.55 * abs(p.z), abs(p.z) - 0.2)) * 0.82 - 0.03; }

uniform vec4 uTier; // cada andar da árvore brota numa batida
uniform float uDeco;
const float TOP = 3.55;
float tier(vec3 p, float y, float h, float r, float k, float seed){
  if (k < 0.02) return 1e3;
  vec3 q = p; q.y -= y; q /= k;
  float a = atan(q.x, q.z), l = length(q.xz);
  float R = r * (1.0 + 0.055 * cos(a * 9.0 + seed));
  float d = max(dot(vec2(l, q.y - h), normalize(vec2(h, R))), -q.y - 0.16 * l + 0.04 * cos(a * 9.0 + seed));
  return (d * 0.85 - 0.05) * k;
}
float tree(vec3 p, out int part, out vec3 q){
  q = p; part = 50;
  float d = tier(p, 0.42, 1.55, 1.42, uTier.x, 0.0);
  d = smin(d, tier(p, 1.12, 1.4, 1.14, uTier.y, 1.7), 0.06);
  d = smin(d, tier(p, 1.82, 1.2, 0.86, uTier.z, 3.1), 0.06);
  d = smin(d, tier(p, 2.45, 1.0, 0.60, uTier.w, 4.4), 0.06);
  float trunk = max(length(p.xz) - 0.2 * smoothstep(0.4, 0.8, uTier.x), max(p.y - 0.6, -p.y - 0.3)); // só depois que o primeiro andar o esconde
  if (trunk < d) { d = trunk; part = 51; }
  if (uDeco > 0.0 && d < 0.5) {
    float a = atan(p.z, p.x) / 6.28318, k = round((p.y - 0.55) / 0.62 - a);
    float i = round((a + k) * 12.0); // luzinhas numa espiral
    if (i >= 0.0 && i < 54.0) {
      float u = i / 12.0, y = 0.55 + u * 0.62, r = 1.42 * (1.0 - (y - 0.36) / 3.35) + 0.05, w = u * 6.28318;
      float b = length(p - vec3(cos(w) * r, y, sin(w) * r)) - 0.062 * uDeco;
      if (b < d) { d = b; part = 60 + int(i); }
    }
    k = round((p.y - 0.42) / 0.75 + a); i = round((k - a) * 5.0);
    if (i >= 0.0 && i < 18.0) { // bolas, na espiral contrária
      float u = i / 5.0, y = 0.42 + u * 0.75, r = 1.42 * (1.0 - (y - 0.36) / 3.35) + 0.08, w = -u * 6.28318;
      float b = length(p - vec3(cos(w) * r, y, sin(w) * r)) - 0.135 * uDeco;
      if (b < d) { d = b; part = 120 + int(i); }
    }
  }
  return d * 0.85;
}
Mat treeMat(int part, vec3 q, vec3 n){
  if (part >= 120) { int k = (part - 120) % 3; return Mat(k == 0 ? RED * 1.2 : k == 1 ? GOLD : mix(VIOLET, LILAC, 0.35), 0.95, 0.3, 0.0); }
  if (part >= 60) {
    int i = part - 60; float on = 0.55 + 0.45 * sin(uTime * 5.03 + float(i % 3) * 2.094);
    vec3 c = i % 3 == 0 ? vec3(3.6, 1.7, 0.5) : i % 3 == 1 ? vec3(3.4, 0.7, 1.2) : vec3(1.5, 1.2, 3.8);
    return Mat(c * mix(0.25, 1.0, on) * uDeco, 0.5, 0.0, 1.0);
  }
  if (part == 51) return Mat(vec3(0.16, 0.06, 0.03), 0.1, 0.0, 0.0);
  float a = atan(q.x, q.z);
  float leaf = 0.5 + 0.5 * sin(a * 26.0 + 5.0 * sin(q.y * 11.0)) * sin(q.y * 19.0 + a * 4.0);
  vec3 c = mix(vec3(0.010, 0.13, 0.075), vec3(0.03, 0.33, 0.14), leaf);
  float white = smoothstep(0.66, 0.82, n.y + 0.30 * sin(a * 7.0 + q.y * 3.0) * sin(q.y * 9.0));
  return Mat(mix(c, SNOW, 0.8 * white), 0.12, 0.0, 0.0);
}

/** Gorro do app (SeasonAccessory, natal), nas mesmas medidas da Bolha. */
float hatShape(vec3 p, out int part){
  part = 0;
  float d = cone(p, vec3(-0.02, 0.86, -0.02), vec3(0.10, 1.14, -0.02), 0.50, 0.27);
  d = smin(d, cone(p, vec3(0.10, 1.14, -0.02), vec3(0.46, 1.06, 0.04), 0.27, 0.17), 0.1);
  d = smin(d, cone(p, vec3(0.46, 1.06, 0.04), vec3(0.73, 0.74, 0.10), 0.17, 0.06), 0.08);
  d = max(d, 0.78 - p.y);
  vec3 b = p - vec3(0.0, 0.80, 0.0); b.y += 0.10 * b.x * b.x;
  float w = min(length(vec2(length(b.xz) - 0.49, b.y)) - 0.115, length(p - vec3(0.77, 0.66, 0.12)) - 0.135);
  if (w < d) { d = w; part = 1; }
  return d * 0.8;
}
float hat(vec3 p, out int part){ return hatShape(squash(p), part) * min(uFace.z, 1.0); }
Mat hatMat(int part){ return pick(part == 1, Mat(vec3(0.94, 0.93, 0.99), 0.15, 0.0, 0.35), Mat(RED * 1.05, 0.25, 0.0, 0.12)); }

float base(vec3 p){
  float d = slab(length(p.xz) - mix(2.32, 1.98, smoothstep(FLOOR_Y, -0.62, p.y)), p.y - 0.5 * (FLOOR_Y - 0.62), 0.5 * (-0.62 - FLOOR_Y), 0.12);
  d = min(d, length(vec2(length(p.xz) - 2.0, p.y + 0.62)) - 0.10);
  return min(d, length(vec2(length(p.xz) - 2.33, p.y - FLOOR_Y - 0.12)) - 0.12) * 0.9;
}
Mat baseMat(vec3 q){
  if (q.y > -0.76 || q.y < FLOOR_Y + 0.27) return Mat(GOLD, 0.85, 0.55, 0.0);
  float w = word(vec2(atan(q.x, q.z) * 2.17, q.y + 1.23) * 1.95);
  return Mat(mix(mix(VIOLET, LILAC, 0.12), vec3(1.0, 0.98, 1.0), smoothstep(0.02, -0.02, w)), 0.7, 0.0, 0.55 * smoothstep(0.02, -0.02, w));
}
`;

const TAIL = `
const vec3 MOON = normalize(vec3(-0.55, 0.85, 0.50));
float pines(float x, float scale, float seed){ // silhueta de pinheiros no horizonte
  x *= scale; float i = floor(x), f = abs(fract(x) - 0.5), h = 0.35 + 0.65 * hash(vec2(i, seed));
  float e = 1.0 - 2.5 * f; return h * max(0.0, e + 0.10 * (abs(fract(e * 4.0) - 0.5) - 0.25));
}
vec3 sky(vec3 rd){
  float y = rd.y;
  vec3 c = mix(vec3(0.27, 0.125, 0.62), vec3(0.050, 0.020, 0.21), smoothstep(-0.01, 0.17, y));
  c = mix(c, vec3(0.62, 0.24, 0.55), 0.55 * exp(-abs(y) * 26.0));
  float x = rd.x / -rd.z;
  vec2 g = vec2(x, y) * 95.0, id = floor(g); float h = hash(id);
  if (h > 0.90) { vec2 o = fract(g) - 0.5 - 0.35 * (vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5);
    c += smoothstep(0.02, 0.10, y) * vec3(0.95, 0.9, 1.2) * smoothstep(0.13, 0.0, length(o)) * (0.5 + 0.5 * sin(uTime * (1.5 + 3.0 * hash(id + 1.7)) + 40.0 * h)) * (h - 0.9) * 12.0; }
  float open = smoothstep(9.0, 30.0, uClip);
  float back = pines(x, 62.0, 1.0) * 0.042 + 0.010 * sin(x * 9.0), front = pines(x + 0.3, 40.0, 5.0) * 0.060 - 0.012 + 0.012 * sin(x * 7.0 + 2.0);
  c = mix(c, vec3(0.17, 0.085, 0.42), open * smoothstep(0.0015, -0.0015, y - back + 0.004));
  c = mix(c, vec3(0.075, 0.035, 0.24), open * smoothstep(0.0015, -0.0015, y - front + 0.012));
  return c;
}
vec3 mirror(vec3 r){ // o que o brilho reflete: céu, neve e um rebatedor quente
  vec3 c = r.y > 0.0 ? mix(vec3(0.38, 0.2, 0.75), vec3(0.09, 0.05, 0.32), smoothstep(0.0, 0.7, r.y)) : vec3(0.30, 0.24, 0.55);
  c += vec3(1.3, 1.25, 1.7) * smoothstep(0.45, 0.62, r.y) * smoothstep(0.55, 0.3, abs(r.x + 0.45));
  return c + vec3(1.5, 0.75, 0.32) * 0.8 * smoothstep(0.6, 0.85, r.x) * smoothstep(0.6, 0.2, abs(r.y - 0.1));
}
/** Neve no ar: folhas de flocos a distâncias diferentes; o que fica atrás de um objeto não aparece. */
float flakes(vec3 rd, vec3 f, vec3 s, vec3 u, float t){
  float sum = 0.0, z = dot(rd, f);
  for (int i = 0; i < 11; i++) {
    float k = float(i), far = i < 7 ? 7.0 + 3.1 * k : length(uAt - uEye) + (k - 8.5) * 1.1;
    float d = far / z;
    if (d > t) continue;
    vec3 p = uEye + rd * d;
    bool inside = length(p - GLOBE) < GLOBE_R - 0.05;
    if (uClip < 60.0 && !inside && (uClip < 3.2 || length(p - GLOBE) > uClip)) continue;
    if (i >= 7 && uClip > 60.0) continue;
    float cell = inside && uClip < 60.0 ? 0.62 : 1.25;
    vec2 g = vec2(dot(p, s), p.y) + vec2(0.35 * sin(uTime * 0.7 + k * 2.0) + k * 3.7, uTime * (0.75 + 0.12 * k));
    if (uGust > 0.0) { vec2 c = vec2(dot(p, s), p.y - GLOBE.y); g += uGust * vec2(-c.y, c.x) * 1.4; }
    g /= cell; vec2 id = floor(g); float h = hash(id + k * 17.0);
    if (h < 0.42) continue;
    vec2 o = fract(g) - 0.5 - 0.6 * (vec2(hash(id + 5.3 + k), hash(id + 9.1 + k)) - 0.5);
    float r = (0.022 + 0.030 * hash(id + 2.2)) / cell, soft = r * (i < 2 ? 1.5 : 0.55);
    sum += smoothstep(r + soft, r - soft, length(o)) * (i < 2 ? 0.40 : 0.85);
  }
  return min(sum, 1.0);
}
void main(){
  vec2 uv = (2.0 * (gl_FragCoord.xy + uJit) - uRes) / uRes.y;
  vec3 f = normalize(uAt - uEye), s = normalize(cross(f, vec3(0.0, 1.0, 0.0))), u = cross(s, f);
  vec3 rd = normalize(f + uTan * (uv.x * s + uv.y * u));
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 40.0 * uJit, vec2(0.06711056, 0.00583715))));
  // Procurar a superfície, a normal, a sombra e o canto escuro num laço só: cada chamada de map() no texto é uma cópia da cena
  // inteira para o compilador da placa, e com várias a cena da turma levava minutos para abrir.
  float far = 75.0, t = NEAR, sh = 0.0, reach = 0.0, dark = 0.0, weight = 1.0; bool hit = false;
  vec3 p = uEye, n = vec3(0.0), q = uEye; int id = 0, phase = 0, k = 0;
  for (int i = 0; i < uLoops.z; i++) {
    vec3 e = 2.0 * vec3(float(((k + 3) >> 1) & 1), float((k >> 1) & 1), float(k & 1)) - 1.0;
    float h = 0.10 * float(k + 1);
    vec3 x = phase == 0 ? uEye + rd * t : phase == 1 ? p + 0.002 * e : phase == 2 ? p + n * 0.02 + MOON * reach : p + n * h;
    float d = map(x);
    if (phase == 0) {
      if (d < 0.0002 * t) { hit = true; p = x; id = gI; q = gQ; phase = 1; k = 0; continue; }
      t += d * SAFE;
      if (t > far || ++k >= STEPS) break;
    } else if (phase == 1) {
      n += e * d;
      if (++k == 4) { n = normalize(n); k = 0; bool lit = dot(n, MOON) > 0.0; phase = lit ? 2 : 3; sh = lit ? 1.0 : 0.0; reach = 0.04 + 0.08 * grain; }
    } else if (phase == 2) {
      sh = min(sh, 0.5 + 0.5 * d / (0.11 * reach));
      if (sh < 0.0 || reach > 7.0 || ++k >= 22) { phase = 3; k = 0; }
      else reach += clamp(d, 0.06, 0.5) * (0.85 + 0.3 * grain);
    } else {
      dark += (h - d) * weight; weight *= 0.7;
      if (++k == 4) break;
    }
  }
  sh = clamp(sh, 0.0, 1.0); sh = sh * sh * (3.0 - 2.0 * sh);
  vec3 back = sky(rd), col = back;
  if (!hit) t = 1e4;
  if (hit) {
    Mat m = paint(id, q, p, n);
    float ndl = max(dot(n, MOON), 0.0), ndv = max(dot(n, -rd), 0.0), ao = clamp(1.0 - 1.1 * dark, 0.0, 1.0);
    vec3 lit = m.col * (1.0 - 0.7 * m.metal) * (mix(vec3(0.11, 0.06, 0.26), vec3(0.23, 0.17, 0.52), 0.5 + 0.5 * n.y) * ao + vec3(0.72, 0.72, 1.10) * 0.44 * ndl * sh);
    vec3 l = uLamp.xyz - p; float dist = length(l); l /= dist;
    float warm = uLamp.w / (0.6 + dist * dist);
    lit += m.col * vec3(1.0, 0.52, 0.18) * warm * (0.35 + 0.65 * max(dot(n, l), 0.0)) * mix(0.5, 1.0, ao);
    // luz de rosto: quente e fraca, para as cores não morrerem na noite
    lit += (id == 1 || id == 2 ? 0.25 : 1.0) * m.col * vec3(1.0, 0.80, 0.72) * 0.42 * max(dot(n, normalize(vec3(0.5, 0.35, 0.9))), 0.0) * ao;
    float fr = pow(1.0 - ndv, 5.0);
    vec3 F = mix(vec3(0.04), m.col, m.metal); F += (1.0 - F) * fr * (0.2 + 0.7 * m.gloss);
    lit += m.gloss * F * mirror(reflect(rd, n)) * mix(0.4, 1.0, ao) * 1.5;
    lit += m.gloss * pow(max(dot(n, normalize(MOON - rd)), 0.0), mix(12.0, 160.0, m.gloss)) * sh * 0.7;
    lit += vec3(0.45, 0.32, 1.0) * 0.32 * pow(1.0 - ndv, 3.0) * smoothstep(0.0, 0.5, n.y + 0.5) * ao; // contorno da noite
    if (id == 1) { float k = hash(floor(p.xz * 60.0)); lit += vec3(0.9, 0.9, 1.3) * step(0.993, k) * ndl * sh * 0.8 * smoothstep(34.0, 18.0, t) * smoothstep(0.17, 0.215, uTan); } // de perto, o brilho da neve viraria risco
    col = mix(lit, m.col, m.emit);
    col = mix(col, back, id == 2 ? smoothstep(24.0, 52.0, t) : 0.92 * smoothstep(23.0, 62.0, t) * smoothstep(10.0, 55.0, uClip));
  }
  if (uGlass > 0.0) { // vidro do globo: só contorno e reflexos, sem entortar o que está dentro
    vec3 oc = uEye - GLOBE; float b = dot(oc, rd), c = dot(oc, oc) - GLOBE_R * GLOBE_R, h = b * b - c;
    if (h > 0.0 && -b - sqrt(h) < t) {
      vec3 n = normalize(oc + rd * (-b - sqrt(h)));
      float k = 1.0 - max(dot(n, -rd), 0.0);
      col = mix(col, vec3(0.62, 0.48, 1.0), uGlass * (0.05 + 0.75 * pow(k, 3.2)));
      vec2 w = vec2(dot(n, s), dot(n, u));
      float a = atan(w.y, w.x), arc = smoothstep(0.045, 0.015, abs(length(w) - 0.86) - 0.02) * smoothstep(0.42, 0.30, abs(a - 2.35));
      arc += 0.7 * smoothstep(0.03, 0.01, abs(length(w) - 0.90) - 0.008) * smoothstep(0.30, 0.2, abs(a + 0.75));
      col += uGlass * vec3(0.85, 0.8, 1.0) * (0.75 * arc + 0.25 * smoothstep(0.2, 0.0, length(w - vec2(-0.42, 0.58))));
    }
  }
  if (uSpark.w > 0.0) { // clarão em volta da luzinha, tampado pelo que está na frente
    vec3 o = uSpark.xyz - uEye; float z = dot(o, rd), r = length(o - rd * z);
    float seen = smoothstep(-0.6, 0.2, t - z);
    col += seen * uSpark.w * (vec3(1.0, 0.55, 0.20) * 0.030 / (0.02 + r * r) + vec3(1.0, 0.75, 0.45) * 0.10 * exp(-r * 1.3));
  }
  col = mix(col, vec3(0.95, 0.94, 1.15), 0.92 * flakes(rd, f, s, u, t));
  outColor = vec4(min(col, vec3(12.0)) * uWeight, uWeight);
}
`;

const build = (steps: number, near: string, body: string) =>
  HEAD.replace('precision highp float;', `precision highp float;\n${define(steps, near, '0.9')}`) + NIGHT + body + TAIL;

/** Mistura dois objetos: só a forma se funde; a cor troca no meio do caminho. */
const MIX = `
Mat blend(Mat a, Mat b, float k){ return Mat(mix(a.col, b.col, k), mix(a.gloss, b.gloss, k), mix(a.metal, b.metal, k), mix(a.emit, b.emit, k)); }
uniform float uMorph, uSink;
uniform mat3 uTurn;
uniform vec3 uSize;
vec3 stand(vec3 p){ return uTurn * (p + vec3(0.0, uSink, 0.0)) / uSize; }
float shrink(){ return min(uSize.x, min(uSize.y, uSize.z)); }
`;
const SPARK = `
uniform float uBall;
void spark(vec3 p){ if (uBall > 0.0) put(length(p - uSpark.xyz) - uBall, 3, p); }
Mat sparkMat(){ return Mat(vec3(7.0, 4.6, 2.2), 0.0, 0.0, 1.0); }
`;

/** A luzinha cai do céu, entra pela chaminé e acende a casa. */
const CASA = build(120, '9.0', `${MIX}${SPARK}
float map(vec3 p){
  gD = 1e3; gI = 0; gQ = p;
  int part; vec3 q, w = stand(p);
  float h = house(w, part, q) * shrink();
  onSnow(p, uSink > 3.0 ? 1e3 : h);
  put(h, part, q);
  spark(p);
  return gD;
}
Mat paint(int id, vec3 q, vec3 p, vec3 n){
  if (id == 1) return Mat(SNOW, 0.12, 0.0, 0.0);
  if (id == 3) return sparkMat();
  return houseMat(id, q, uTurn * n);
}`);

/** Celular da Bubbly em pé na neve, com o nome aceso na tela. */
const CELULAR = `
uniform float uScreen;
const float PHONE = 0.62;
float celular(vec3 p, out int part, out vec3 q){ part = 30; q = (p - vec3(0.0, 1.84, 0.0)) / PHONE; return phone(q) * PHONE; }
Mat celularMat(int part, vec3 q, vec3 n){
  if (q.z > 0.135) {
    if (box2(q.xy, SC, 0.34) > 0.0) return Mat(vec3(0.006, 0.005, 0.012), 0.6, 0.0, 0.0);
    vec3 c = mix(vec3(0.10, 0.035, 0.62), mix(VIOLET, LILAC, 0.45), smoothstep(-2.9, 2.9, q.y + 0.6 * q.x));
    c += vec3(0.35, 0.22, 0.75) * smoothstep(1.9, 0.0, length(q.xy - vec2(0.0, 0.35)));
    c = mix(c, vec3(1.6, 1.55, 1.8), smoothstep(0.03, -0.03, word((q.xy - vec2(0.0, 0.25)) * 2.35)));
    return Mat(mix(vec3(0.006, 0.005, 0.012), c, uScreen), mix(0.5, 0.15, uScreen), 0.0, 0.9 * uScreen);
  }
  return Mat(vec3(0.60, 0.55, 0.82), 0.7, 0.85, 0.0);
}
`;

/** A Bolha de gorro, de pé na neve. Põe corpo e gorro na cena e devolve o pé, para a neve fazer o montinho. */
const BOLHA = `
uniform float uBolhaS, uBolhaTalk;
uniform vec3 uBolha;
uniform mat3 uBolhaR;
float bolha(vec3 p){
  if (uBolhaS <= 0.0) return 1e3;
  vec3 b = uBolhaR * (p - uBolha) / uBolhaS; float n = (length(b - vec3(0.0, 0.2, 0.0)) - 1.45) * uBolhaS;
  if (n > 0.3) { put(n, 0, p); return 1e3; }
  int h; put(cloud(b) * uBolhaS, 5, b); put(hat(b, h) * uBolhaS, 6 + h, b);
  return max(length(p.xz - uBolha.xz) - 0.75 * uBolhaS, abs(p.y) - 0.1);
}
/** Boca aberta de quem fala: reta em cima, redonda embaixo, com a língua no fundo. */
vec3 mouth(vec3 c, vec2 m, float w, float open, vec3 dark){
  float h = 0.045 + 0.20 * open;
  float d = max((length(m / vec2(w, h)) - 1.0) * min(w, h), m.y);
  float tongue = (length((m + vec2(0.0, h * 1.02)) / vec2(w * 0.72, h * 0.55)) - 1.0) * h * 0.5;
  return mix(c, mix(dark, vec3(0.95, 0.16, 0.22), smoothstep(0.008, -0.008, tongue)), smoothstep(0.008, -0.008, d));
}
Mat bolhaMat(int id, vec3 q, vec3 p, vec3 n){
  if (id > 5) return hatMat(id - 6);
  Mat m = cloudMat(q, p, n); vec3 k = squash(q);
  if (uBolhaTalk > 0.02 && k.z > 0.0) m.col = mouth(m.col, k.xy + vec2(0.0, 0.215), 0.13, uBolhaTalk, vec3(0.10, 0.01, 0.12));
  return m;
}
`;

const CANES_UNIFORMS = `
uniform vec4 uHeart; // altura, tamanho, quanto estão separadas, quanto já virou luz
uniform vec2 uHeartR; // giro das duas juntas e inclinação de cada uma`;
/** Dois objetos no mesmo lugar: um gira e vira o outro. `extra` liga as bengalas com a luz e a Bolha. */
const pair = (from: string, to: string, extra: { pre?: string; canes?: boolean; bolha?: boolean } = {}) => build(130, '9.0', `${MIX}${extra.canes ? SPARK + CANES_UNIFORMS : ''}${extra.bolha ? BOLHA : ''}${extra.pre ?? ''}
float both(vec3 w, out int a, out vec3 qa, out int b, out vec3 qb){
  float x = 1e3, y = 1e3; a = 0; b = 0; qa = w; qb = w;
  if (uMorph < 1.0) x = ${from}(w, a, qa);
  if (uMorph > 0.0) y = ${to}(w, b, qb);
  return uMorph <= 0.0 ? x : uMorph >= 1.0 ? y : mix(x, y, uMorph) * 0.75;
}
float map(vec3 p){
  gD = 1e3; gI = 0; gQ = p;
  int a, b; vec3 qa, qb, w = stand(p);
  float d = both(w, a, qa, b, qb) * shrink(), foot = uSink > 3.6 ? 1e3 : d;
  put(d, 9, w);
  ${extra.bolha ? 'foot = min(foot, bolha(p));' : ''}
  onSnow(p, foot);
  ${extra.canes ? `if (uHeart.y > 0.02) {
    vec3 h = (p - vec3(0.0, uHeart.x, 0.0)) / uHeart.y; h.xz = rot(uHeartR.x) * h.xz;
    h.x = abs(h.x) - uHeart.z; h.xy = rot(uHeartR.y) * (h.xy + vec2(0.0, 1.25)) - vec2(0.0, 1.25);
    float s, c = cane(h, s);
    c = mix(c, length(h) - 0.12, uHeart.w) * uHeart.y;
    put(c * 0.9, 4, vec3(s, h.z, 0.0));
  }
  spark(p);` : ''}
  return gD;
}
Mat paint(int id, vec3 q, vec3 p, vec3 n){
  if (id == 1) return Mat(SNOW, 0.12, 0.0, 0.0);
  ${extra.canes ? `if (id == 3) return sparkMat();
  if (id == 4) return blend(caneMat(vec3(0.0, 0.0, q.y), q.x), Mat(vec3(6.0, 3.6, 1.6), 0.0, 0.0, 1.0), smoothstep(0.2, 0.9, uHeart.w));` : ''}
  ${extra.bolha ? 'if (id >= 5 && id <= 7) return bolhaMat(id, q, p, n);' : ''}
  int a, b; vec3 qa, qb, m = uTurn * n; both(q, a, qa, b, qb);
  if (uMorph <= 0.0) return ${from}Mat(a, qa, m);
  if (uMorph >= 1.0) return ${to}Mat(b, qb, m);
  return blend(${from}Mat(a, qa, m), ${to}Mat(b, qb, m), smoothstep(0.3, 0.7, uMorph));
}`);
/** A casa gira e vira o panetone; as passas pulam. */
const PANETONE = pair('house', 'panetone');
/** O panetone vira presente; dele saem duas bengalas que se abraçam e fazem um coração, que volta a ser luz. */
const PRESENTE = pair('panetone', 'gift', { canes: true });

/** A luz sobe, a árvore brota embaixo dela e o mundo inteiro cabe num globo de neve, com a Bolha dentro. */
const ARVORE = build(140, '9.0', `${SPARK}
uniform vec4 uTree; // x, z, tamanho, giro
uniform float uStar, uBase, uBolhaS;
uniform vec3 uBolha;
uniform mat3 uBolhaR, uStarR;
float map(vec3 p){
  gD = 1e3; gI = 0; gQ = p;
  int part; vec3 q, w = p - vec3(uTree.x, 0.0, uTree.y); w.xz = rot(uTree.w) * w.xz; w /= uTree.z;
  float near_ = length(p.xz - uTree.xy) - 1.75 * uTree.z, thing = 1e3;
  if (uTier.x > 0.02) {
    if (near_ > 0.4) put(near_, 0, p);
    else { float d = tree(w, part, q) * uTree.z; put(d, part, q); thing = max(length(p.xz - uTree.xy) - 0.22, p.y - 0.3); }
  }
  if (uBolhaS > 0.0) {
    vec3 b = uBolhaR * (p - uBolha) / uBolhaS; float n_ = (length(b - vec3(0.0, 0.2, 0.0)) - 1.45) * uBolhaS;
    if (n_ > 0.3) put(n_, 0, p);
    else {
      int h; float c = cloud(b) * uBolhaS; put(c, 5, b);
      put(hat(b, h) * uBolhaS, 6 + h, b);
      thing = min(thing, max(length(p.xz - uBolha.xz) - 0.75 * uBolhaS, abs(p.y) - 0.1));
    }
  }
  onSnow(p, thing);
  if (uStar > 0.0) { vec3 k = uStarR * (p - uSpark.xyz); put(mix(length(k) - uBall, star(k / 0.95) * 0.95, uStar), 8, k); } else spark(p);
  if (uClip < 60.0) {
    put(p.y - FLOOR_Y, 2, p);
    vec3 b = p - vec3(0.0, uBase, 0.0);
    put(base(b), 9, b);
  }
  return gD;
}
Mat paint(int id, vec3 q, vec3 p, vec3 n){
  if (id == 1) return Mat(SNOW, 0.12, 0.0, 0.0);
  if (id == 2) return Mat(vec3(0.17, 0.085, 0.46), 0.3, 0.0, 0.0);
  if (id == 3) return sparkMat();
  if (id == 5) return cloudMat(q, p, n);
  if (id == 6 || id == 7) return hatMat(id - 6);
  if (id == 8) return Mat(mix(vec3(7.0, 4.6, 2.2), vec3(2.6, 1.35, 0.32) * (0.75 + 0.5 * max(dot(n, normalize(vec3(-0.4, 0.5, 0.8))), 0.0)), uStar), 0.4, 0.0, 1.0);
  if (id == 9) return baseMat(q);
  return treeMat(id, q, n);
}`);

/** Os cinco integrantes, com as medidas do desenho oficial (MascotBodies.tsx): 120 unidades do desenho = 1 daqui. */
const INTEGRANTES = `
uniform vec4 uMob[5];  // altura do pulo, corpo esticado, olhos abertos, boca (ordem: topete, rabo, dino, boné, barba)
uniform vec2 uMobR[5]; // giro e tombo
uniform vec4 uBurst;   // de onde saem os enfeites e há quanto tempo
uniform float uKind;   // -1 nada, 0 estrelas, 1 confete, 2 corações, 3 estrelas brancas, 4 moedas
const float MOB_R = 0.46;
const vec2 MOB[5] = vec2[5](vec2(-0.95, 1.05), vec2(1.78, 0.30), vec2(-1.78, 0.30), vec2(0.95, 1.05), vec2(0.0, 1.45));
const vec3 HAIR[5] = vec3[5](vec3(0.020, 0.075, 0.60), vec3(0.006, 0.26, 0.20), vec3(0.012, 0.28, 0.055), vec3(0.55, 0.022, 0.012), vec3(0.075, 0.15, 0.016));
const vec3 CHEEK[5] = vec3[5](vec3(1.0, 0.33, 0.45), vec3(1.0, 0.36, 0.30), vec3(1.0, 0.42, 0.25), vec3(1.0, 0.25, 0.20), vec3(1.0, 0.40, 0.25));

vec3 mobLocal(int i, vec3 p){
  vec3 q = (p - vec3(MOB[i].x, MOB_R + uMob[i].x, MOB[i].y)) / MOB_R; float h = uMob[i].y;
  q.y = (q.y + 1.0) / h - 1.0; q.xz *= sqrt(h);
  q.xz = rot(uMobR[i].x) * q.xz; q.xy = rot(uMobR[i].y) * q.xy;
  return q;
}
float mobHat(vec3 q, float lean, float side, out int part){ // gorro da Bolha no tamanho da cabeça deles
  q.x *= side; q.yz = rot(lean) * q.yz;
  return hatShape(q / 1.52 + vec3(0.0, 0.281, 0.0), part) * 1.52;
}
/** Partes: 0 corpo, 1 gorro, 2 pelo do gorro, 3 cabelo, 4 detalhe claro, 5 costura do boné. */
float mob(int i, vec3 q, out int part){
  part = 0;
  float d = length(q) - 1.0, h = 1e3; int k = 0;
  if (i == 4) d = smin(d, (length((q - vec3(0.0, -0.46, 0.0)) / vec3(0.80, 0.60, 0.80)) - 1.0) * 0.6, 0.12);
  if (i != 3) { float g = i == 0 ? mobHat(q - vec3(-0.10, -0.02, -0.16), 0.16, -1.0, k) : mobHat(q, 0.10, i == 1 ? -1.0 : 1.0, k); if (g < d) { d = g; part = 1 + k; } }
  if (i <= 1) { // franja: casquinha do cabelo que aparece embaixo do gorro
    float a = atan(q.x, q.z), line = 0.34 + 0.24 * smoothstep(-0.2, 0.9, q.z) + 0.035 * sin(a * 7.0 + 0.6);
    h = smax(length(q) - 1.045, line - q.y, 0.05);
  }
  if (i == 0) { // topete para a frente, por cima do gorro
    h = smin(h, cone(q, vec3(-0.30, 0.66, 0.74), vec3(0.18, 0.98, 0.86), 0.24, 0.27), 0.14);
    h = smin(h, cone(q, vec3(0.18, 0.98, 0.86), vec3(0.62, 1.16, 0.72), 0.27, 0.07), 0.12);
  } else if (i == 1) { // rabo de cavalo, com o elástico
    h = min(h, smin(cone(q, vec3(0.80, 0.70, -0.15), vec3(1.30, 0.55, -0.1), 0.17, 0.30), smin(cone(q, vec3(1.30, 0.55, -0.1), vec3(1.42, -0.05, 0.0), 0.30, 0.26), cone(q, vec3(1.42, -0.05, 0.0), vec3(1.16, -0.68, 0.05), 0.26, 0.05), 0.12), 0.12));
    float e = length(q - vec3(0.84, 0.70, -0.13)) - 0.20; if (e < d) { d = e; part = 4; }
  } else if (i == 2) { // espinhos dos dois lados do gorro
    for (int j = 0; j < 4; j++) { float a = (j < 2 ? -1.0 : 1.0) * (j % 2 == 0 ? 0.80 : 1.16); vec3 o = normalize(vec3(sin(a), cos(a), 0.12)); h = min(h, cone(q, o * 0.88, o * (j % 2 == 0 ? 1.58 : 1.42), 0.21, 0.03)); }
  } else if (i == 3) { // boné vermelho, com a aba levantada para não esconder os olhos
    vec3 c = q; c.yz = rot(-0.20) * c.yz;
    h = max(length(c) - 1.07, 0.40 - c.y);
    vec3 v = c - vec3(0.0, 0.43, 0.86); v.y += 0.16 * v.x * v.x;
    h = smin(h, (length(v / vec3(0.88, 0.075, 0.66)) - 1.0) * 0.075, 0.05);
    float b = length(c - vec3(0.0, 1.12, 0.0)) - 0.17; b = min(b, length(vec2(length(c.xz) - 0.99, c.y - 0.40)) - (c.z > 0.55 ? 0.0 : 0.085));
    if (b < d) { d = b; part = 2; }
  } else { // barba e bigode
    float edge = mix(-0.50, 0.02, smoothstep(0.42, 0.96, abs(q.x)));
    float curl = 0.022 * sin(q.x * 13.0 + 2.0 * sin(q.y * 7.0)) + 0.018 * sin(q.y * 15.0 + q.x * 4.0);
    h = smax(smin(length(q) - 1.07, (length((q - vec3(0.0, -0.50, 0.03)) / vec3(0.90, 0.68, 0.90)) - 1.0) * 0.68, 0.12) + curl, max(q.y - edge, -0.35 - q.z), 0.07);
    vec3 m = vec3(abs(q.x), q.yz);
    h = min(h, smin(cone(m, vec3(0.07, -0.13, 0.99), vec3(0.24, -0.12, 0.97), 0.075, 0.07), cone(m, vec3(0.24, -0.12, 0.97), vec3(0.42, -0.02, 0.90), 0.07, 0.015), 0.04));
  }
  if (h < d) { d = h; part = 3; }
  return d;
}
float mobs(vec3 p){
  float foot = 1e3;
  for (int i = 0; i < uLoops.x; i++) {
    if (uMob[i].y <= 0.0) continue;
    vec3 q = mobLocal(i, p); float n = (length(q - vec3(0.1, 0.15, 0.0)) - 1.75) * MOB_R;
    if (n > 0.2) { put(n * 0.9, 0, p); continue; }
    int part; float d = mob(i, q, part) * MOB_R * 0.8;
    put(d, 200 + i * 10 + part, q);
    foot = min(foot, max(length(p.xz - MOB[i]) - 0.62 * MOB_R, abs(p.y) - 0.06));
  }
  return foot;
}
Mat mobMat(int id, vec3 q, vec3 p, vec3 n){
  int i = (id - 200) / 10, part = (id - 200) % 10;
  if (part == 1 || part == 2) return hatMat(part - 1);
  if (part == 4) return Mat(vec3(1.0, 0.33, 0.45), 0.5, 0.0, 0.1);
  if (part == 3) {
    vec3 c = HAIR[i] * (i == 4 ? 0.8 + 0.5 * sin(q.x * 15.0 + 3.0 * sin(q.y * 8.0)) * sin(q.y * 12.0) : 1.0);
    if (i == 3) c = mix(c, HAIR[i] * 0.45, 0.8 * smoothstep(0.03, 0.01, min(abs(q.x), abs(abs(q.x) - 0.52 - 0.1 * q.y))) * step(0.5, q.y));
    return Mat(c * 1.5, 0.55, 0.0, 0.10);
  }
  float edge = 1.0 - max(dot(n, normalize(uEye - p)), 0.0);
  vec3 c = mix(vec3(0.97, 0.95, 0.94), vec3(0.80, 0.76, 0.92), smoothstep(0.5, -1.0, q.y));
  c = mix(c, mix(HAIR[i] * 1.6, LILAC, 0.35), 0.75 * smoothstep(0.55, 0.80, edge));
  if (q.z > 0.0) {
    const float w = 0.01;
    float low = i == 4 ? 0.05 : 0.0;
    c = mix(c, CHEEK[i], 0.75 * smoothstep(0.19, 0.03, length(vec2(abs(q.x) - 0.58, q.y + 0.20 - 2.0 * low))));
    vec2 b = q.xy - vec2(q.x < 0.0 ? -0.33 : 0.33, 0.11 + low), a = vec2(b.x, b.y / max(uMob[i].z, 0.08));
    float e = (length(a / vec2(0.135, 0.205)) - 1.0) * 0.135;
    vec3 iris = mix(vec3(0.030, 0.022, 0.12), vec3(0.008, 0.006, 0.030), smoothstep(-0.02, 0.2, a.y)) + HAIR[i] * 0.25 * smoothstep(0.0, -0.2, a.y);
    iris = mix(iris, vec3(1.15), smoothstep(0.1, -0.1, length((a - vec2(-0.042, 0.088)) / vec2(0.058, 0.076)) - 1.0));
    iris = mix(iris, vec3(1.0), smoothstep(w, -w, length(a - vec2(0.05, -0.09)) - 0.026));
    c = mix(c, iris, smoothstep(w, -w, e));
    float talk = uMob[i].w; vec2 m = q.xy + vec2(0.0, i == 4 ? 0.23 : 0.145);
    if (i == 2) { // o Dino mostra os dentes e as presas mesmo calado
      float open = max(talk, 0.30); c = mouth(c, m, 0.21, open, vec3(0.05, 0.012, 0.03));
      float x = abs(m.x), t = abs(fract(m.x / 0.075) - 0.5) * 0.075, fang = 0.105 - 2.6 * abs(x - 0.125);
      c = mix(c, vec3(1.05), smoothstep(0.008, -0.008, max(max(-m.y - max(0.045 - 1.6 * t, fang), m.y + 0.004), x - 0.175)));
      c = mix(c, vec3(0.02, 0.06, 0.03), smoothstep(w, -w, length(vec2(x - 0.085, q.y + 0.045)) - 0.022));
    } else if (talk > 0.02) c = mouth(c, m, 0.17, talk, vec3(0.06, 0.008, 0.03));
    else c = mix(c, vec3(0.03, 0.02, 0.10), smoothstep(w, -w, arc2(vec2(m.x, -m.y - 0.02), 0.095, 0.022)));
  }
  return Mat(c, 0.7, 0.0, 0.30);
}

float heart2(vec2 p){ // coração (iq), com 1 de altura
  p.x = abs(p.x); p.y += 0.5;
  if (p.y + p.x > 1.0) return length(p - vec2(0.25, 0.75)) - 0.35355;
  vec2 a = p - vec2(0.0, 1.0), b = p - 0.5 * max(p.x + p.y, 0.0);
  return sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y);
}
/** Enfeites que saltam de trás de quem fala, sobem e caem. */
void burst(vec3 p){
  if (uKind < 0.0) return;
  for (int i = 0; i < uLoops.y; i++) {
    float f = float(i), a = uBurst.w - 0.035 * float(i % 4), r = hash(vec2(f, uKind + 3.0)), g = hash(vec2(f * 1.7, uKind + 8.0));
    if (a <= 0.0) continue;
    vec3 v = vec3((i % 2 == 0 ? -1.0 : 1.0) * (0.55 + 0.75 * mod(f * 5.0, 12.0) / 11.0), 1.25 + 0.75 * r, -0.45 + 0.75 * g); // para os lados: em cima fica o texto
    vec3 o = p - uBurst.xyz - vec3(v.x * (1.0 - exp(-1.9 * a)) * 0.95, v.y * a - 1.35 * a * a, v.z * min(a * 2.0, 1.0));
    float s = 0.115 * smoothstep(0.0, 0.16, a) * (0.8 + 0.5 * g), n = length(o) - 1.7 * s;
    if (n > 0.12) { put(n, 0, p); continue; }
    o.xz = rot(a * (2.5 + 3.0 * r) + f) * o.xz; o.xy = rot(a * (r - 0.5) * 4.0) * o.xy; o /= s;
    float d = uKind < 0.5 || uKind > 2.5 && uKind < 3.5 ? star(o * 0.42) / 0.42 : uKind < 1.5 ? box3(o, vec3(0.75, 0.42, 0.07), 0.05) : uKind < 2.5 ? slab(heart2(o.xy * 0.62) / 0.62 + 0.12, o.z, 0.30, 0.18) - 0.10 : cyl(o, 0.95, 0.15, 0.06) - 0.02;
    put(d * s * 0.8, 180 + i, o);
  }
}
Mat burstMat(int i, vec3 q){
  if (uKind < 0.5) return Mat(vec3(2.2, 1.15, 0.28), 0.5, 0.0, 0.75);
  if (uKind < 1.5) { int k = i % 4; return Mat(k == 0 ? vec3(1.0, 0.28, 0.45) : k == 1 ? vec3(0.42, 0.30, 1.0) : k == 2 ? vec3(1.0, 0.66, 0.14) : vec3(0.10, 0.72, 0.52), 0.4, 0.0, 0.45); }
  if (uKind < 2.5) return Mat(i % 3 == 0 ? vec3(1.0, 0.36, 0.52) : vec3(0.90, 0.035, 0.09), 0.85, 0.0, 0.30);
  if (uKind < 3.5) return Mat(vec3(0.62, 0.72, 1.45), 0.5, 0.0, 0.7);
  float r = length(q.xy), mark = min(abs(r - 0.74) - 0.05, max(abs(q.x) - 0.09, abs(q.y) - 0.42));
  return Mat(mix(vec3(1.0, 0.60, 0.12), vec3(0.62, 0.26, 0.02), smoothstep(0.03, -0.03, mark)), 0.95, 0.55, 0.28);
}
`;

/** A árvore, os seis integrantes e, no fim, o mundo dentro do globo. */
const TURMA = build(150, '2.0', `${SPARK}${BOLHA}${INTEGRANTES}
uniform vec4 uTree;  // x, z, tamanho, giro
uniform vec4 uStage; // presente que serve de palco para a Bolha: x, z, tamanho, altura (0 a 1)
uniform float uStar, uBase;
uniform mat3 uStarR;
float map(vec3 p){
  gD = 1e3; gI = 0; gQ = p;
  int part; vec3 q, w = p - vec3(uTree.x, 0.0, uTree.y); w.xz = rot(uTree.w) * w.xz; w /= uTree.z;
  float far_ = length(p.xz - uTree.xy) - 1.75 * uTree.z, thing = 1e3;
  if (uTier.x > 0.02) {
    if (far_ > 0.4) put(far_, 0, p);
    else { float d = tree(w, part, q) * uTree.z; put(d, part, q); thing = max(length(p.xz - uTree.xy) - 0.22, p.y - 0.3); }
  }
  thing = min(thing, bolha(p));
  thing = min(thing, mobs(p));
  if (uStage.w > 0.0) {
    vec3 g = p - vec3(uStage.x, -2.2 * uStage.z * (1.0 - uStage.w), uStage.y); float n = length(g - vec3(0.0, uStage.z, 0.0)) - 2.4 * uStage.z;
    if (n > 0.3) put(n, 0, p); else put(gift(g / uStage.z, part, q) * uStage.z, part, q);
  }
  burst(p);
  onSnow(p, thing);
  if (uStar > 0.0) { vec3 k = uStarR * (p - uSpark.xyz); put(mix(length(k) - uBall, star(k / 0.95) * 0.95, uStar), 8, k); } else spark(p);
  if (uClip < 60.0) {
    put(p.y - FLOOR_Y, 2, p);
    vec3 b = p - vec3(0.0, uBase, 0.0);
    put(base(b), 9, b);
  }
  return gD;
}
Mat paint(int id, vec3 q, vec3 p, vec3 n){
  if (id == 1) return Mat(SNOW, 0.12, 0.0, 0.0);
  if (id == 2) return Mat(vec3(0.17, 0.085, 0.46), 0.3, 0.0, 0.0);
  if (id == 3) return sparkMat();
  if (id <= 7) return bolhaMat(id, q, p, n);
  if (id == 8) return Mat(mix(vec3(7.0, 4.6, 2.2), vec3(2.6, 1.35, 0.32) * (0.75 + 0.5 * max(dot(n, normalize(vec3(-0.4, 0.5, 0.8))), 0.0)), uStar), 0.4, 0.0, 1.0);
  if (id == 9) return baseMat(q);
  if (id >= 200) return mobMat(id, q, p, n);
  if (id >= 180) return burstMat(id - 180, q);
  if (id >= 40 && id < 50) return giftMat(id, q, n);
  return treeMat(id, q, n);
}`);

export const PROGRAMS = {
  casa: CASA, panetone: PANETONE, presente: PRESENTE, arvore: ARVORE,
  // Reel da agenda de Natal: as mesmas peças, com a Bolha do lado em todas as cenas.
  agendaCasa: pair('celular', 'house', { pre: CELULAR, bolha: true }),
  agendaPanetone: pair('house', 'panetone', { bolha: true }),
  agendaPresente: pair('panetone', 'gift', { canes: true, bolha: true }),
  turma: TURMA,
} as const;
export type NatalScene = keyof typeof PROGRAMS;

/** Junta as amostras, espalha o brilho das luzes (níveis menores da própria imagem) e volta para a cor da tela. */
export const FINAL_FS = `#version 300 es
precision highp float;
uniform sampler2D uSum; uniform vec2 uRes; uniform float uFade;
out vec4 o;
float noise(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
vec3 soft(vec2 uv, float l){ vec2 e = exp2(l) / uRes; vec3 c = vec3(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) c += textureLod(uSum, uv + vec2(x, y) * e * 0.8, l).rgb * (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0);
  return c / 16.0; }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 c = textureLod(uSum, uv, 0.0).rgb, b = vec3(0.0);
  float top = log2(uRes.y / 1920.0);
  for (int i = 3; i <= 7; i++) { vec3 k = soft(uv, float(i) + top); b += max(k - 0.55, 0.0) * 0.16 + k * 0.022; }
  c = c * 0.90 + b;
  c *= 1.0 - 0.32 * smoothstep(0.55, 1.15, length((uv - 0.5) * vec2(1.0, 1.35)) * 1.35);
  c = 1.0 - exp(-c * 1.35); // luz forte satura sem estourar
  c = mix(vec3(dot(c, vec3(0.2, 0.7, 0.1))), c, 1.14) * uFade;
  c = clamp(c, 0.0, 1.0);
  vec3 s = mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  o = vec4(s + (noise(gl_FragCoord.xy + 17.0) - 0.5) / 255.0, 1.0);
}`;
