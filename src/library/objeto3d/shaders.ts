/**
 * Mundo desenhado por distância (SDF): cada forma é uma conta, e virar outra forma é só misturar as duas contas.
 * Um programa por cena, com as mesmas luzes, câmera e fundo: por isso a troca entre cenas não aparece.
 */
export const FULL_VS = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

export const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;
uniform vec2 uRes, uJit;
uniform vec3 uEye, uAt, uBg;
uniform float uTan, uFloor, uWall, uShade, uWeight, uLod;
uniform sampler2D uText;
uniform sampler2DArray uScreens, uCards;
out vec4 outColor;

float gD; int gI; vec3 gQ;
void put(float d, int id, vec3 q){ if (d < gD) { gD = d; gI = id; gQ = q; } }
struct Mat { vec3 col; float gloss; float metal; float emit; };
Mat pick(bool c, Mat a, Mat b){ if (c) return a; return b; }

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
float box2(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r; }
float box3(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return min(max(q.x, max(q.y, q.z)), 0.0) + length(max(q, 0.0)) - r; }
float slab(float d2, float z, float h, float r){ vec2 w = vec2(d2 + r, abs(z) - h + r); return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - r; }
float cyl(vec3 p, float r, float h, float e){ return slab(length(p.xy) - r, p.z, h, e); }
float cap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) - r; }
float ring(vec3 p, float r, float e){ return length(vec2(length(p.xy) - r, p.z)) - e; }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

/** Distância até as letras de "bubbly", no plano. */
float word(vec2 p){
  vec2 h = vec2(3.2, 1.6), q = clamp(p, -h + 0.02, h - 0.02);
  return textureLod(uText, vec2(q.x, -q.y) / (2.0 * h) + 0.5, 0.0).r + length(p - q);
}

const vec2 PH = vec2(1.46, 3.06);
const vec2 SC = vec2(1.36, 2.94);
float phone(vec3 p){
  float d = slab(box2(p.xy, PH, 0.42), p.z, 0.17, 0.06);
  if (p.z < 0.0) {
    vec3 q = p - vec3(-0.72, 2.2, -0.2);
    d = min(d, slab(box2(q.xy, vec2(0.56, 0.62), 0.24), q.z, 0.07, 0.03));
    d = min(d, cyl(q - vec3(-0.22, 0.25, -0.08), 0.2, 0.07, 0.02));
    d = min(d, cyl(q - vec3(-0.22, -0.27, -0.08), 0.2, 0.07, 0.02));
    d = min(d, cyl(q - vec3(0.27, 0.0, -0.08), 0.2, 0.07, 0.02));
  }
  d = min(d, box3(p - vec3(1.47, 0.9, 0.0), vec3(0.03, 0.42, 0.05), 0.02));
  return d;
}

/** Cor da tela: x, y em 0..1 a partir do alto. */
vec3 pic(vec2 uv, float layer){ vec3 c = textureLod(uScreens, vec3(uv, layer), uLod).rgb; return c * c * (0.3 * c + 0.7); }
vec3 card(vec2 uv, float layer){ vec3 c = textureLod(uCards, vec3(uv, layer), uLod).rgb; return c * c * (0.3 * c + 0.7); }

const vec3 VIOLET = vec3(0.155, 0.069, 1.0);
const vec3 LILAC = vec3(0.484, 0.381, 1.0);
const vec3 PINK = vec3(1.0, 0.274, 0.44);
const vec3 INK = vec3(0.009, 0.007, 0.024);
const vec3 WHITE = vec3(0.93, 0.92, 0.97);

uniform vec3 uFace; // olhos abertos (0 a 1), sorriso de olhos fechados (0 ou 1), altura do corpo (1 = normal)
/** A Bolha, com as medidas do desenho oficial (brand/Bolha.tsx): 155 unidades do desenho = 1 daqui, centro em 240, 250. */
const float FOOT = 0.9;
vec3 squash(vec3 p){ return vec3(p.x * sqrt(uFace.z), (p.y + FOOT) / uFace.z - FOOT, p.z * sqrt(uFace.z)); }
float cloud(vec3 p){
  p = squash(p);
  float d = length(p - vec3(0.0, 0.281, 0.0)) - 0.658;
  d = smin(d, length(p - vec3(0.0, -0.377, 0.0)) - 0.526, 0.05);
  d = smin(d, length(p - vec3(-0.526, -0.157, 0.0)) - 0.526, 0.05);
  d = smin(d, length(p - vec3(0.526, -0.201, 0.0)) - 0.483, 0.05);
  d = smin(d, length(p - vec3(0.0, -0.08, 0.1)) - 0.6, 0.22); // enche o rosto: no desenho não há dobra entre as bolhas
  return d * 0.8 * min(uFace.z, 1.0);
}
float arc2(vec2 p, float r, float e){ return p.y > 0.0 ? abs(length(p) - r) - e : length(vec2(abs(p.x) - r, p.y)) - e; }
vec3 rimColor(float t){ // violeta, lilás, rosa, rosa forte, violeta
  t = clamp(t, 0.0, 1.0) * 4.0;
  vec3 c = mix(VIOLET, LILAC, clamp(t, 0.0, 1.0));
  c = mix(c, PINK, clamp(t - 1.0, 0.0, 1.0));
  c = mix(c, vec3(0.78, 0.089, 0.212), clamp(t - 2.0, 0.0, 1.0));
  return mix(c, vec3(0.27, 0.171, 1.0), clamp(t - 3.0, 0.0, 1.0));
}
Mat cloudMat(vec3 q, vec3 p, vec3 n){
  q = squash(q);
  float g = length(q.xy - vec2(-0.284, 0.594)) / 1.74;
  vec3 c = mix(vec3(0.97, 0.96, 1.0), vec3(0.76, 0.69, 1.0), smoothstep(0.38, 0.78, g));
  c = mix(c, vec3(0.50, 0.40, 1.0), smoothstep(0.74, 1.0, g));
  float edge = 1.0 - max(dot(n, normalize(uEye - p)), 0.0);
  c = mix(c, vec3(1.0, 0.45, 0.62), 0.45 * smoothstep(0.45, 0.8, edge) * smoothstep(-0.3, -0.8, q.y));
  float rim = smoothstep(0.54, 0.64, edge);
  c = mix(c, rimColor(0.42 - 0.36 * q.x - 0.1 * q.y), rim);
  float gloss = 0.75;
  if (q.z > 0.0) {
    const float w = 0.008;
    c = mix(c, PINK, 0.7 * smoothstep(0.155, 0.0, length(vec2(abs(q.x) - 0.439, q.y + 0.297))));
    vec2 b = q.xy - vec2(q.x < 0.0 ? -0.245 : 0.245, -0.026);
    float open = max(uFace.x, 0.08);
    vec2 a = vec2(b.x, b.y / open);
    if (uFace.y < 0.5) {
      float e = (length(a / vec2(0.103, 0.161)) - 1.0) * 0.103;
      vec3 iris = mix(vec3(0.0437, 0.016, 0.479), vec3(0.0144, 0.0065, 0.13), smoothstep(-0.02, 0.161, a.y));
      iris = mix(iris, vec3(0.20, 0.15, 0.62), smoothstep(-0.02, -0.161, a.y));
      iris = mix(iris, vec3(1.1), smoothstep(0.1, -0.1, length((a - vec2(-0.032, 0.071)) / vec2(0.047, 0.063)) - 1.0));
      iris = mix(iris, vec3(1.0), smoothstep(w, -w, length(a - vec2(0.039, -0.077)) - 0.022));
      float k = smoothstep(w, -w, e);
      c = mix(c, iris, k); gloss = mix(gloss, 0.1, k);
    } else c = mix(c, vec3(0.0437, 0.016, 0.479), smoothstep(w, -w, arc2(b + vec2(0.0, 0.03), 0.112, 0.034)));
    vec2 m = vec2(abs(q.x), -(q.y + 0.232));
    float mouth = (m.y * 0.0626 > m.x * 0.046 ? abs(length(m) - 0.0777) : length(m - vec2(0.0626, 0.046))) - 0.02;
    c = mix(c, vec3(0.0437, 0.016, 0.479), smoothstep(w, -w, mouth));
  }
  return Mat(c, mix(gloss, 0.25, rim), 0.0, mix(0.45, 0.7, rim)); // luz própria: no desenho o corpo nunca fica cinza
}
`;

const TAIL = `
vec3 studio(vec3 r){
  vec3 c = mix(vec3(0.52, 0.49, 0.66), vec3(0.97, 0.96, 1.0), smoothstep(-0.5, 0.7, r.y));
  float top = smoothstep(0.35, 0.6, r.y) * smoothstep(0.75, 0.45, abs(r.x + 0.25));
  float side = smoothstep(0.55, 0.75, -r.x) * smoothstep(0.75, 0.5, abs(r.y - 0.1));
  float back = smoothstep(0.7, 0.85, r.x) * smoothstep(0.6, 0.3, abs(r.y));
  return c + vec3(1.0, 0.98, 1.0) * (1.5 * top + 1.1 * side) + vec3(1.0, 0.82, 0.92) * 0.6 * back;
}
const vec3 KEY = normalize(vec3(-0.42, 0.95, 0.62));
float shadow(vec3 p, float reach, float grain){
  float s = 1.0, t = 0.03 + 0.09 * grain;
  for (int i = 0; i < 26; i++) {
    float d = map(p + KEY * t);
    s = min(s, 0.5 + 0.5 * d / (0.13 * t));
    if (s < 0.0 || t > reach) break;
    t += clamp(d, 0.05, 0.45) * (0.8 + 0.4 * grain);
  }
  s = clamp(s, 0.0, 1.0);
  return s * s * (3.0 - 2.0 * s);
}
float occlusion(vec3 p, vec3 n){
  float o = 0.0, k = 1.0;
  for (int i = 1; i <= 5; i++) { float h = 0.09 * float(i); o += (h - map(p + n * h)) * k; k *= 0.72; }
  return clamp(1.0 - 1.15 * o, 0.0, 1.0);
}
void main(){
  vec2 uv = (2.0 * (gl_FragCoord.xy + uJit) - uRes) / uRes.y;
  vec3 f = normalize(uAt - uEye), s = normalize(cross(f, vec3(0.0, 1.0, 0.0))), u = cross(s, f);
  vec3 rd = normalize(f + uTan * (uv.x * s + uv.y * u));
  float tf = uWall > -50.0 ? (uWall - uEye.z) / rd.z : rd.y < -0.0001 ? (uFloor - uEye.y) / rd.y : 1e4;
  vec3 up = uWall > -50.0 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 40.0 * uJit, vec2(0.06711056, 0.00583715))));
  float far = min(tf, 70.0), t = NEAR, d = 1.0;
  bool hit = false;
  for (int i = 0; i < STEPS; i++) {
    d = map(uEye + rd * t);
    if (d < 0.0006 * t * 0.25) { hit = true; break; }
    t += d * SAFE;
    if (t > far) break;
  }
  vec3 col = uBg;
  if (hit) {
    vec3 p = uEye + rd * t;
    map(p);
    int id = gI; vec3 q = gQ;
    vec2 e = vec2(0.0015, -0.0015);
    vec3 n = normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
    Mat m = paint(id, q, p, n);
    float ndl = max(dot(n, KEY), 0.0), ndv = max(dot(n, -rd), 0.0);
    float sh = ndl > 0.0 ? shadow(p + n * 0.02, 5.0, grain) : 0.0, ao = occlusion(p, n);
    vec3 amb = mix(vec3(0.44, 0.40, 0.60), vec3(0.72, 0.71, 0.80), 0.5 + 0.5 * n.y) * ao;
    float fr = pow(1.0 - ndv, 5.0);
    vec3 r = reflect(rd, n);
    vec3 F = mix(vec3(0.04), m.col, m.metal);
    F += (1.0 - F) * fr * (0.35 + 0.65 * m.gloss);
    float half_ = pow(max(dot(n, normalize(KEY - rd)), 0.0), mix(14.0, 180.0, m.gloss));
    vec3 lit = m.col * (1.0 - 0.85 * m.metal) * (amb + 0.72 * ndl * sh);
    lit += m.gloss * F * studio(r) * mix(0.55, 1.0, ao) + m.gloss * half_ * sh * 0.55 * mix(vec3(1.0), m.col, m.metal);
    col = mix(lit, m.col, m.emit);
    col = haze(col, p);
  } else if (tf < 70.0) {
    vec3 p = uEye + rd * tf;
    vec4 g = ground(p);
    float o = mix(1.0, occlusion(p + 0.005 * up, up), uShade);
    float sh = mix(1.0, shadow(p + 0.02 * up, 7.0, grain), uShade);
    col = mix(uBg, g.rgb, g.a) * mix(vec3(0.70, 0.66, 0.82), vec3(1.0), sh) * mix(vec3(0.66, 0.60, 0.82), vec3(1.0), o);
    col = haze(col, p);
  }
  outColor = vec4(col * uWeight, uWeight);
}
`;

const PLAIN = `
vec4 ground(vec3 p){ return vec4(0.0); }
vec3 haze(vec3 c, vec3 p){ return mix(c, uBg, smoothstep(24.0, 40.0, length(p - uAt))); }
`;

const PHONE_MAT = `
uniform vec4 uShow;   // tela de baixo, tela que chega, quanto chegou, brilho
uniform vec4 uTap;    // x, y (0..1), tamanho da onda, força
uniform float uSlide; // 1 = a nova sobe por cima; 0 = troca suave
Mat phoneMat(vec3 q, vec3 n){
  if (q.z > 0.135) {
    if (box2(q.xy, SC, 0.34) < 0.0) {
      vec2 uv = vec2(q.x, -q.y) / (2.0 * SC) + 0.5;
      if (box2(q.xy - vec2(0.0, 2.69), vec2(0.42, 0.12), 0.12) < 0.0) return Mat(vec3(0.004), 0.5, 0.0, 0.0);
      vec3 c = pic(uv, uShow.x);
      if (uShow.z > 0.0) {
        float y = 1.0 - uShow.z;
        if (uSlide > 0.5) { c *= 1.0 - 0.4 * uShow.z; if (uv.y > y) c = pic(vec2(uv.x, uv.y - y), uShow.y); }
        else c = mix(c, pic(uv, uShow.y), uShow.z);
      }
      vec2 tp = (uv - uTap.xy) * vec2(SC.x, SC.y) * 2.0;
      float w = length(tp) - uTap.z;
      c = mix(c, vec3(0.30, 0.18, 1.0), uTap.w * (0.35 * smoothstep(0.02, -0.02, w) + 0.6 * smoothstep(0.05, 0.0, abs(w))));
      float on = smoothstep(0.25, -0.25, length(q.xy) - uShow.w * 4.2);
      vec3 flash = mix(vec3(1.0), c, smoothstep(0.55, 1.0, uShow.w));
      return Mat(mix(vec3(0.006, 0.005, 0.012), flash, on), mix(0.3, 0.06, on), 0.0, 0.92 * on);
    }
    return Mat(vec3(0.006, 0.005, 0.012), 0.6, 0.0, 0.0);
  }
  if (q.z < -0.2) return pick(q.z < -0.32, Mat(vec3(0.01, 0.008, 0.03), 0.9, 0.0, 0.0), Mat(vec3(0.40, 0.31, 0.95), 0.6, 0.0, 0.0));
  if (q.z < -0.13) {
    float w = word(vec2(-q.x, q.y + 0.4) * 2.9);
    return Mat(mix(vec3(0.36, 0.27, 0.94), vec3(0.95), smoothstep(0.02, -0.02, w)), 0.45, 0.0, 0.0);
  }
  return Mat(vec3(0.60, 0.55, 0.82), 0.7, 0.85, 0.0);
}
`;

export const define = (steps: number, near: string, safe: string) => `#define STEPS ${steps}\n#define NEAR ${near}\n#define SAFE ${safe}\n`;
const build = (cfg: string, body: string) => HEAD.replace('precision highp float;', `precision highp float;\n${cfg}`) + body + TAIL;

/** A gota cai, parte em seis, vira as letras, derrete e vira o celular. */
const MARCA = build(define(96, '8.0', '0.92'), `
uniform vec4 uBall[6];
uniform vec2 uCell[6];
uniform float uForm[6];
uniform float uHop[6];
uniform float uGoo, uStretch, uMelt, uPhoneS;
uniform vec3 uPhoneP;
uniform mat3 uPhoneR;
${PLAIN}
float letters(vec3 p){
  float d = 1e3;
  for (int i = 0; i < 6; i++) {
    vec3 b = (p - uBall[i].xyz) * vec3(sqrt(uStretch), 1.0 / uStretch, sqrt(uStretch));
    float a = length(b) - uBall[i].w;
    if (uForm[i] > 0.0) {
      vec3 q = p - vec3(0.0, uHop[i], 0.0);
      float w = max(word(q.xy), abs(q.x - uCell[i].x) - uCell[i].y);
      a = mix(a, slab(w, q.z, 0.34, 0.13), uForm[i]);
    }
    d = smin(d, a, uGoo);
  }
  return d * 0.8;
}
float map(vec3 p){
  gD = 1e3; gI = 0; gQ = p;
  float a = 1e3, b = 1e3;
  vec3 q = uPhoneR * (p - uPhoneP) / uPhoneS;
  if (uMelt < 1.0) a = letters(p);
  if (uMelt > 0.0) b = phone(q) * uPhoneS;
  float d = uMelt <= 0.0 ? a : uMelt >= 1.0 ? b : mix(a, b, uMelt) * 0.8;
  put(d, 1, q);
  return gD;
}
${PHONE_MAT}
Mat paint(int id, vec3 q, vec3 p, vec3 n){
  Mat drop = Mat(mix(VIOLET, LILAC, 0.30 + 0.28 * smoothstep(-1.4, 1.4, p.y)), 0.85, 0.0, 0.0);
  if (uMelt <= 0.0) return drop;
  Mat ph = phoneMat(q, n);
  float k = smoothstep(0.8, 1.0, uMelt);
  return Mat(mix(drop.col, ph.col, k), mix(drop.gloss, ph.gloss, k), ph.metal * k, ph.emit * k);
}
`);

/** O celular em uso, os objetos do dia a dia em volta e o calendário que entra nele. */
const CELULAR = build(define(90, '8.0', '0.9'), `
uniform vec3 uPhoneP;
uniform mat3 uPhoneR;
uniform float uPhoneS;
uniform vec4 uObj[6];
uniform mat3 uObjR[6];
uniform vec4 uCal;
uniform mat3 uCalR;
uniform float uPage, uCheck;
uniform vec4 uNote;
uniform mat3 uNoteR;
${PLAIN}
bool near(int i, vec3 p, out vec3 q, out float b){
  float s = uObj[i].w; q = p; b = 1e3;
  if (s < 0.02) return false;
  b = length(p - uObj[i].xyz) - 1.05 * s;
  if (b > 0.25) { put(b, 0, p); return false; }
  q = uObjR[i] * (p - uObj[i].xyz) / s;
  return true;
}
float map(vec3 p){
  gD = 1e3; gI = 0; gQ = p;
  vec3 q; float b;
  q = uPhoneR * (p - uPhoneP) / uPhoneS;
  put(phone(q) * uPhoneS, 1, q);
  if (near(0, p, q, b)) { // tesoura
    float s = uObj[0].w; vec3 a = q, c = vec3(-q.x, q.y, q.z);
    a.xy = rot(0.32) * a.xy; c.xy = rot(0.32) * c.xy;
    float blade = min(box3(a - vec3(0.0, 0.42, 0.03), vec3(0.115, 0.52, 0.045), 0.03), box3(c - vec3(0.0, 0.42, -0.03), vec3(0.115, 0.52, 0.045), 0.03));
    put(blade * s, 2, q);
    put(min(ring((a - vec3(-0.08, -0.46, 0.0)) * vec3(1.0, 0.8, 1.0), 0.27, 0.095), ring((c - vec3(-0.08, -0.46, 0.0)) * vec3(1.0, 0.8, 1.0), 0.27, 0.095)) * s, 3, q);
    put(cyl(q, 0.07, 0.1, 0.02) * s, 3, q);
  }
  if (near(1, p, q, b)) { // esmalte
    float s = uObj[1].w; vec3 c = q.xzy;
    put(cyl(c - vec3(0.0, 0.0, -0.4), 0.42, 0.36, 0.12) * s, 4, q);
    put(cyl(c - vec3(0.0, 0.0, 0.42), 0.19 - 0.05 * c.z, 0.46, 0.05) * s, 5, q);
  }
  if (near(2, p, q, b)) { // relógio
    float s = uObj[2].w;
    put(cyl(q, 0.78, 0.16, 0.07) * s, 6, q);
    vec3 h = q - vec3(0.0, 0.0, 0.17);
    put(min(cap(h, vec3(0.0), vec3(0.0, 0.44, 0.0), 0.05), cap(h, vec3(0.0), vec3(0.3, 0.14, 0.0), 0.05)) * s, 7, q);
  }
  if (near(3, p, q, b)) put(cyl(q, 0.72, 0.13, 0.05) * uObj[3].w, 8, q);
  if (near(4, p, q, b)) { // balão de conversa
    float s = uObj[4].w;
    float d2 = smin(box2(q.xy - vec2(0.0, 0.1), vec2(0.8, 0.55), 0.36), length(q.xy - vec2(-0.5, -0.52)) - 0.1, 0.3);
    put(slab(d2, q.z, 0.2, 0.12) * 0.9 * s, 9, q);
    vec3 c = q - vec3(0.0, 0.1, 0.2); c.x = abs(c.x) < 0.17 ? c.x : abs(c.x) - 0.34;
    put((length(c) - 0.1) * s, 10, q);
  }
  if (near(5, p, q, b)) { // sino
    float s = uObj[5].w; float r = length(q.xz);
    float prof = 0.3 + 0.36 * smoothstep(0.35, -0.6, q.y);
    float d = max(abs(q.y + 0.05) - 0.55, r - prof);
    d = smin(d, length(q - vec3(0.0, 0.42, 0.0)) - 0.32, 0.2) * 0.62 - 0.02;
    put(d * s, 11, q);
    put(min(length(q - vec3(0.0, -0.68, 0.0)) - 0.16, ring(q - vec3(0.0, 0.82, 0.0), 0.1, 0.045)) * s, 5, q);
  }
  if (uCal.w > 0.02) {
    float s = uCal.w; b = length(p - uCal.xyz) - 2.3 * s;
    if (b > 0.3) put(b, 0, p);
    else {
      q = uCalR * (p - uCal.xyz) / s;
      put(box3(q, vec3(1.3, 1.35, 0.2), 0.16) * s, 12, q);
      vec3 r = q - vec3(0.0, 1.35, 0.0); r.x = abs(r.x) - 0.62;
      put(length(vec2(length(r.yz) - 0.24, r.x)) * s - 0.065 * s, 2, q);
      if (uPage > 0.0 && uPage < 1.0) { // a folha do dia anterior vira por cima
        vec3 g = q - vec3(0.0, 1.05, 0.23); g.yz = rot(-uPage * 3.3) * g.yz; g.z -= 0.1 * sin(uPage * 3.14) * g.y * g.y * 0.4;
        put(box3(g - vec3(0.0, -1.1, 0.0), vec3(1.18, 1.1, 0.012), 0.01) * 0.7 * s, 13, g);
      }
      if (uCheck > 0.0) {
        vec3 c = (q - vec3(1.15, -1.15, 0.38)) / uCheck;
        put(cyl(c, 0.52, 0.12, 0.05) * uCheck * s, 14, c);
      }
    }
  }
  if (uNote.w > 0.02) { q = uNoteR * (p - uNote.xyz) / uNote.w; put(box3(q, vec3(1.5, 0.75, 0.1), 0.09) * uNote.w, 15, q); }
  return gD;
}
${PHONE_MAT}
Mat paint(int id, vec3 q, vec3 p, vec3 n){
  if (id == 1) return phoneMat(q, n);
  if (id == 2) return Mat(vec3(0.80, 0.79, 0.88), 0.9, 0.9, 0.0);
  if (id == 3) return Mat(mix(VIOLET, LILAC, 0.25), 0.7, 0.0, 0.0);
  if (id == 4) return Mat(vec3(1.0, 0.19, 0.38), 0.95, 0.0, 0.0);
  if (id == 5) return Mat(vec3(0.02, 0.015, 0.05), 0.8, 0.0, 0.0);
  if (id == 6) { float r = length(q.xy); float a = atan(q.y, q.x) * 1.9099; float k = smoothstep(0.05, 0.03, abs(r - 0.52)) * smoothstep(0.12, 0.08, abs(fract(a) - 0.5)) ;
    return pick(q.z > 0.1 && r < 0.66, Mat(mix(WHITE, LILAC, k), 0.3, 0.0, 0.0), Mat(mix(VIOLET, LILAC, 0.4), 0.7, 0.0, 0.0)); }
  if (id == 7) return Mat(INK, 0.5, 0.0, 0.0);
  if (id == 8) { vec2 c = q.xy / 1.16 + 0.5; return Mat(q.z > 0.1 && length(q.xy) < 0.56 ? card(vec2(c.x, 1.0 - c.y) * vec2(0.5, 1.0), 6.0) : vec3(1.0, 0.56, 0.12), 0.65, 0.35, 0.0); }
  if (id == 9) return Mat(vec3(0.10, 0.62, 0.34), 0.6, 0.0, 0.0);
  if (id == 10) return Mat(WHITE, 0.4, 0.0, 0.0);
  if (id == 11) return Mat(vec3(1.0, 0.56, 0.12), 0.8, 0.45, 0.0);
  if (id == 12) { vec2 c = q.xy / vec2(2.6, 2.7) + 0.5; return pick(q.z > 0.12, Mat(card(vec2(c.x * 0.5, 1.0 - c.y), 8.0), 0.25, 0.0, 0.0), Mat(mix(WHITE, LILAC, 0.25), 0.35, 0.0, 0.0)); }
  if (id == 13) { vec2 c = vec2(q.x / 2.6 + 0.5, (-q.y + 0.3) / 2.7); return Mat(q.z > 0.0 ? card(vec2(c.x * 0.5, c.y), 7.0) : mix(WHITE, LILAC, 0.12), 0.15, 0.0, 0.2); }
  if (id == 14) { float a = min(cap(vec3(q.xy, 0.0), vec3(-0.2, 0.0, 0.0), vec3(-0.06, -0.15, 0.0), 0.05), cap(vec3(q.xy, 0.0), vec3(-0.06, -0.15, 0.0), vec3(0.22, 0.17, 0.0), 0.05));
    return Mat(mix(vec3(0.02, 0.42, 0.19), vec3(1.0), smoothstep(0.02, 0.0, a)), 0.6, 0.0, 0.0); }
  if (id == 15) { vec2 c = q.xy / vec2(3.0, 1.5) + 0.5; return pick(q.z > 0.06, Mat(card(vec2(c.x, 1.0 - c.y), 0.0), 0.2, 0.0, 0.25), Mat(vec3(0.55, 0.85, 0.52), 0.3, 0.0, 0.0)); }
  return Mat(WHITE, 0.2, 0.0, 0.0);
}
`);

/** Esteira de recados: entra o lembrete, passa pelo portal e sai a resposta. */
const ESTEIRA = build(define(110, '6.0', '0.85'), `
uniform float uBelt, uGate;
${PLAIN}
const float L = 3.7;
float map(vec3 p){
  gD = 1e3; gI = 0; gQ = p;
  put(box3(p - vec3(0.0, -0.16, 0.0), vec3(60.0, 0.12, 0.86), 0.1), 1, p);
  vec3 r = p; r.z = abs(r.z) - 0.98;
  put(box3(r - vec3(0.0, -0.13, 0.0), vec3(60.0, 0.2, 0.09), 0.07), 2, p);
  vec3 g = p; g.x -= 2.4 * round(g.x / 2.4); g.z = abs(g.z) - 0.8;
  put(box3(g - vec3(0.0, -1.2, 0.0), vec3(0.09, 0.95, 0.09), 0.04), 2, p);
  put(box3(g - vec3(0.0, -2.16, 0.0), vec3(0.2, 0.05, 0.2), 0.04), 2, p);
  float id = round((p.x - uBelt) / L);
  vec3 c = p - vec3(id * L + uBelt, 0.86, 0.0);
  float d = box3(c, vec3(1.5, 0.75, 0.1), 0.09);
  put(d, 3, vec3(c.xy, c.z) + vec3(0.0, 0.0, 0.0));
  float w = p.x - uGate; w -= 11.1 * clamp(round(w / 11.1), 0.0, 1.0);
  float arch = slab(abs(box2(vec2(p.z, p.y - 0.5), vec2(1.28, 1.75), 0.55)) - 0.17, w, 0.36, 0.12);
  put(max(arch, -(p.y + 0.6)), 4, vec3(w, p.y, p.z));
  return gD;
}
Mat paint(int id, vec3 q, vec3 p, vec3 n){
  if (id == 1) { float s = fract((p.x - uBelt) / 0.46); return Mat(mix(vec3(0.045, 0.035, 0.11), vec3(0.09, 0.07, 0.2), smoothstep(0.06, 0.0, abs(s - 0.5) - 0.03)), 0.35, 0.0, 0.0); }
  if (id == 2) return Mat(WHITE, 0.45, 0.0, 0.0);
  if (id == 3) {
    float k = round((p.x - uBelt) / L);
    float who = mod(k, 3.0);
    float done = step(uGate, p.x);
    vec3 side = done > 0.5 ? mix(VIOLET, LILAC, 0.5) : vec3(0.45, 0.80, 0.42);
    if (q.z < 0.06) return Mat(side, 0.35, 0.0, 0.0);
    vec2 c = q.xy / vec2(3.0, 1.5) + 0.5;
    vec3 col = card(vec2(c.x, 1.0 - c.y), who + 3.0 * done);
    float scan = smoothstep(0.10, 0.0, abs(p.x - uGate));
    return Mat(mix(col, vec3(0.75, 0.6, 1.0), scan), 0.2, 0.0, 0.2 + 0.7 * scan);
  }
  float line = smoothstep(0.075, 0.045, abs(q.x));
  return Mat(mix(WHITE, mix(VIOLET, LILAC, 0.35), line), 0.55, 0.0, 0.85 * line);
}
`);

/** A agenda do dia: cada horário é um degrau, a Bolha salta de um para o outro e conclui o atendimento ao pousar. */
const AGENDA = build(define(110, '5.0', '0.85'), `
uniform vec3 uGo;
uniform mat3 uGoR;
uniform vec4 uStep[6]; // x, altura do topo, z, quanto já foi concluído
${PLAIN}
const vec2 STEP = vec2(1.42, 0.98);
float map(vec3 p){
  gD = 1e3; gI = 0; gQ = p;
  vec3 q = uGoR * (p - uGo);
  float near_ = length(p - uGo) - 1.5;
  if (near_ > 0.3) put(near_, 0, p); else put(cloud(q), 1, q);
  for (int i = 0; i < 6; i++) {
    float top = uStep[i].y;
    if (top < 0.02) continue;
    vec3 c = p - vec3(uStep[i].x, top, uStep[i].z);
    float k = smoothstep(0.0, 0.55, top); // nasce e some pelo meio, sem deixar placa no chão
    put(box3(c + vec3(0.0, 0.5 * top + 0.2, 0.0), vec3(STEP.x * k, 0.5 * top + 0.2, STEP.y * k), 0.16 * k), 2 + i, c);
  }
  return gD;
}
Mat paint(int id, vec3 q, vec3 p, vec3 n){
  if (id == 1) return cloudMat(q, p, n);
  int i = id - 2;
  float done = uStep[i].w;
  vec3 side = mix(mix(WHITE, LILAC, 0.45), mix(VIOLET, LILAC, 0.55), done);
  if (i > 0 && n.z > 0.8) { // o cartão do atendimento, na frente do degrau
    vec2 c = vec2(q.x / 2.6 + 0.5, (-q.y - 0.08) / 1.3);
    if (box2(c - 0.5, vec2(0.5), 0.0) < 0.0) {
      vec2 r = vec2(q.x, q.y + 0.73);
      float k = smoothstep(0.01, -0.01, box2(r, vec2(1.3, 0.65), 0.16));
      vec3 face = mix(card(c, float(8 + i)), card(c, float(13 + i)), done);
      return Mat(mix(side, face, k), 0.2, 0.0, 0.15 * k);
    }
  }
  return Mat(side, 0.4, 0.0, 0.0);
}
`);

/** A Bolha vira caixa de presente, a tampa abre e a moeda do sinal sai de dentro. */
const CAIXA = build(define(100, '6.0', '0.85'), `
uniform float uMorph, uBoxS, uLid, uCoinS;
uniform vec3 uBoxP, uCoinP;
uniform mat3 uBoxR, uCoinR, uGoR;
${PLAIN}
const vec3 B = vec3(1.2, 0.86, 1.2);
float map(vec3 p){
  gD = 1e3; gI = 0; gQ = p;
  if (uBoxS > 0.02) {
    vec3 q = uBoxR * (p - uBoxP) / uBoxS;
    float body = max(box3(q, B, 0.07), -box3(q - vec3(0.0, 0.14, 0.0), B - vec3(0.09, 0.0, 0.09), 0.05));
    vec3 l = q - vec3(0.0, B.y, -B.z); l.yz = rot(-uLid) * l.yz; l -= vec3(0.0, 0.1, B.z);
    float lid = box3(l, vec3(B.x + 0.08, 0.17, B.z + 0.08), 0.07);
    vec3 w = l - vec3(0.0, 0.32, 0.0); w.x = abs(w.x); w.xy = rot(-0.5) * w.xy;
    float bow = min(ring((w - vec3(0.36, 0.05, 0.0)) * vec3(0.72, 1.25, 0.6), 0.2, 0.06) * 0.8, length(l - vec3(0.0, 0.24, 0.0)) - 0.14);
    if (uMorph < 1.0) {
      vec3 c = uGoR * (p - uBoxP);
      float d = mix(cloud(c), min(min(box3(q, B, 0.07), lid), bow) * uBoxS, uMorph) * 0.8;
      put(d, 9, uMorph < 0.5 ? c : q);
    } else { put(body * uBoxS, 1, q); put(lid * uBoxS, 2, l); put(bow * uBoxS, 3, l); }
  }
  if (uCoinS > 0.02) { vec3 q = uCoinR * (p - uCoinP) / uCoinS; put(cyl(q, 1.0, 0.16, 0.06) * uCoinS, 4, q); }
  return gD;
}
Mat wrap(vec3 q, float w){ float r = min(abs(q.x), abs(q.z)); return pick(r < w, Mat(vec3(1.0, 0.24, 0.42), 0.6, 0.0, 0.0), Mat(mix(VIOLET, LILAC, 0.45), 0.4, 0.0, 0.0)); }
Mat paint(int id, vec3 q, vec3 p, vec3 n){
  if (id == 9) { Mat a = cloudMat(uGoR * (p - uBoxP), p, n), b = wrap(uBoxR * (p - uBoxP) / uBoxS, 0.2); float k = smoothstep(0.25, 0.8, uMorph); return Mat(mix(a.col, b.col, k), 0.4, 0.0, a.emit * (1.0 - k)); }
  if (id == 1) return pick(abs(q.x) < B.x - 0.05 && abs(q.z) < B.z - 0.05 && q.y > -B.y + 0.05, Mat(vec3(0.80, 0.74, 1.0), 0.1, 0.0, 0.0), wrap(q, 0.2));
  if (id == 2) return wrap(q, 0.2);
  if (id == 3) return Mat(vec3(1.0, 0.24, 0.42), 0.6, 0.0, 0.0);
  float r = length(q.xy);
  if (abs(q.z) > 0.12 && r < 0.86) { vec2 c = vec2(q.x * sign(q.z), -q.y) / 1.72 + 0.5; return Mat(card(c * vec2(0.5, 1.0), 6.0), 0.6, 0.3, 0.0); }
  return Mat(vec3(1.0, 0.56, 0.12), 0.8, 0.45, 0.0);
}
`);

/** A moeda se divide em seis telas vivas do app, que depois viram as letras do nome. */
const MOSAICO = build(define(100, '8.0', '0.88'), `
uniform vec4 uTile[6];
uniform mat3 uTileR[6];
uniform vec2 uCrop[6];
uniform vec2 uCell[6];
uniform float uForm[6];
uniform float uHop[6];
uniform float uOpen, uRound, uGoo, uCoinS;
${PLAIN}
const vec3 T = vec3(1.16, 0.98, 0.11);
float map(vec3 p){
  gD = 1e3; gI = 0; gQ = p;
  float all = 1e3, best = 1e3; int who = 0; vec3 local = p;
  for (int i = 0; i < 6; i++) {
    float s = uTile[i].w;
    vec3 q = uTileR[i] * (p - uTile[i].xyz) / s;
    float d;
    if (uForm[i] >= 1.0) d = 1e3;
    else {
      float seed = mix(cyl(q, uCoinS, 0.16 * uCoinS, 0.06 * uCoinS), length(q) - 0.42, uRound);
      d = uOpen >= 1.0 ? box3(q, T, 0.1) : uOpen <= 0.0 ? seed : mix(seed, box3(q, T, 0.1), uOpen) * 0.85;
      d *= s;
    }
    if (uForm[i] > 0.0) {
      vec3 w = p - vec3(0.0, uHop[i], 0.0);
      float a = slab(max(word(w.xy), abs(w.x - uCell[i].x) - uCell[i].y), w.z, 0.34, 0.13);
      d = uForm[i] >= 1.0 ? a : mix(d, a, uForm[i]) * 0.8;
    }
    if (d < best) { best = d; who = i; local = q; }
    all = smin(all, d, uGoo);
  }
  put(all, who, local);
  return gD;
}
Mat paint(int id, vec3 q, vec3 p, vec3 n){
  Mat drop = Mat(mix(VIOLET, LILAC, 0.30 + 0.28 * smoothstep(-1.4, 1.4, p.y)), 0.85, 0.0, 0.0);
  if (uForm[id] >= 1.0) return drop;
  vec2 c = vec2(q.x * sign(q.z), -q.y) / (2.0 * T.xy); // tela dos dois lados: na volta, nenhum lado fica vazio
  vec3 screen = pic(vec2(c.x + 0.5, uCrop[id].x + c.y * 0.392), uCrop[id].y);
  Mat tile = pick(abs(q.z) > 0.06, Mat(screen, 0.08, 0.0, 0.75), Mat(mix(WHITE, LILAC, 0.2), 0.4, 0.0, 0.0));
  float r = length(q.xy) / uCoinS;
  vec2 k = vec2(q.x, -q.y) / (1.72 * uCoinS) + 0.5;
  Mat coin = pick(q.z > 0.12 * uCoinS && r < 0.86, Mat(card(k * vec2(0.5, 1.0), 6.0), 0.6, 0.3, 0.0), Mat(vec3(1.0, 0.56, 0.12), 0.8, 0.45, 0.0));
  if (uRound > 0.5) coin = drop;
  float a = smoothstep(0.35, 0.85, uOpen), b = uRound * (1.0 - a);
  Mat m = Mat(mix(coin.col, tile.col, a), mix(coin.gloss, tile.gloss, a), coin.metal * (1.0 - a), tile.emit * a);
  return Mat(mix(m.col, drop.col, b), mix(m.gloss, 0.85, b), m.metal * (1.0 - b), m.emit * (1.0 - b));
}
`);

export const PROGRAMS = { marca: MARCA, celular: CELULAR, esteira: ESTEIRA, agenda: AGENDA, caixa: CAIXA, mosaico: MOSAICO } as const;
export type SceneId = keyof typeof PROGRAMS;

/** Junta as amostras, borra na direção em que a câmera correu e volta para a cor da tela. */
export const FINAL_FS = `#version 300 es
precision highp float;
uniform sampler2D uSum; uniform vec2 uRes, uBlur;
out vec4 o;
float noise(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes; vec3 c = vec3(0.0);
  if (dot(uBlur, uBlur) > 1.0) {
    float j = noise(gl_FragCoord.xy);
    for (int i = 0; i < 40; i++) c += textureLod(uSum, clamp(uv + uBlur / uRes * ((float(i) + j) / 40.0 - 0.5), 0.001, 0.999), 0.0).rgb;
    c /= 40.0;
  } else c = texelFetch(uSum, ivec2(gl_FragCoord.xy), 0).rgb;
  c = min(c, 1.0 + 0.0 * c);
  vec3 s = mix(12.92 * c, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  o = vec4(s + (noise(gl_FragCoord.xy + 17.0) - 0.5) / 255.0, 1.0);
}`;
