// La carte de l'archipel, en WebGL pur (aucune bibliothèque à télécharger).
// Les îles sont des photos transparentes des vraies îles 3D, prises de haut (carte/, voir tools/iles/photos.mjs), posées sur une mer animée.
// Le bateau est photographié sous 16 angles. Mouettes, fumée, drapeaux et sillage restent en 3D.

import { PHOTOS } from './carte-photos.js';

const TAU = Math.PI * 2;
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const teinte = (c, k) => c.map((v) => Math.min(1, v * k));
const hashStr = (t) => [...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

// ---------- Construction des formes ----------
class Mesh {
  constructor() { this.p = []; this.c = []; this.w = []; }
  tri(a, b, c, col, wave = 0) {
    for (const v of [a, b, c]) { this.p.push(v[0], v[1], v[2]); this.c.push(col[0], col[1], col[2]); this.w.push(wave); }
  }
  quad(a, b, c, d, col, wave = 0) { this.tri(a, b, c, col, wave); this.tri(a, c, d, col, wave); }
  // Tronc de cône à n côtés : prisme si r1 = r0, cône si r1 = 0.
  prism({ x = 0, y = 0, z = 0, r0, r1 = r0, h, n = 6, rot = 0, ry = 0, sx = 1, sz = 1, jit = 0, cap = 0, rand = Math.random, color, top }) {
    const col = rgb(color), topc = rgb(top || color);
    const cr = Math.cos(ry), sr = Math.sin(ry);
    const ring = (r, yy) => {
      const pts = [];
      for (let i = 0; i < n; i++) {
        const a = rot + (i / n) * TAU, k = 1 + (jit ? (rand() - 0.5) * jit : 0);
        const lx = Math.cos(a) * r * k * sx, lz = Math.sin(a) * r * k * sz;
        pts.push([x + lx * cr - lz * sr, yy, z + lx * sr + lz * cr]);
      }
      return pts;
    };
    const b = ring(r0, y), t = ring(r1, y + h);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (r1 > 0) this.quad(b[i], b[j], t[j], t[i], col);
      else this.tri(b[i], b[j], [x, y + h, z], col);
    }
    if (r1 > 0) { const cc = [x, y + h + cap, z]; for (let i = 0; i < n; i++) this.tri(t[i], t[(i + 1) % n], cc, topc); }
  }
  box(o) { this.prism({ ...o, n: 4, r0: Math.SQRT1_2, r1: Math.SQRT1_2, rot: Math.PI / 4, sx: o.w, sz: o.d }); }
  roof(o) { this.prism({ ...o, n: 4, r0: Math.SQRT1_2, r1: 0, rot: Math.PI / 4, sx: o.w, sz: o.d }); }
  gable({ x, y, z, w, d, h, color, ry = 0 }) {
    const c = rgb(color), cr = Math.cos(ry), sr = Math.sin(ry);
    const P = (lx, ly, lz) => [x + lx * cr - lz * sr, y + ly, z + lx * sr + lz * cr];
    const a = P(-w / 2, 0, -d / 2), b = P(w / 2, 0, -d / 2), cc = P(w / 2, 0, d / 2), dd = P(-w / 2, 0, d / 2);
    const r1 = P(-w / 2, h, 0), r2 = P(w / 2, h, 0);
    this.quad(a, b, r2, r1, c); this.quad(dd, cc, r2, r1, c); this.tri(a, dd, r1, c); this.tri(b, cc, r2, c);
  }
  // Boule à facettes (nuages, pingouins, pièces d'or…), centrée sur (x, y, z)
  ball({ x = 0, y = 0, z = 0, r, sy = 1, n = 7, color }) {
    const L = [[-1, 0.02], [-0.6, 0.8], [0.15, 0.99], [0.7, 0.71], [1, 0]];
    for (let i = 0; i < 4; i++) this.prism({ x, z, y: y + L[i][0] * r * sy, r0: L[i][1] * r, r1: L[i + 1][1] * r, h: (L[i + 1][0] - L[i][0]) * r * sy, n, color });
  }
  // Pose une forme dessinée autour de (0, 0, 0) : agrandie (s), penchée (rx, puis rz), tournée (ry), puis déplacée.
  put(fn, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1 }) {
    const t = new Mesh(); fn(t);
    const [cx, sx, cy, sy, cz, sz] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
    for (let i = 0; i < t.p.length; i += 3) {
      const a = t.p[i] * s, b = t.p[i + 1] * s, c = t.p[i + 2] * s;
      const b1 = b * cx - c * sx, c1 = b * sx + c * cx, a2 = a * cz - b1 * sz, b2 = a * sz + b1 * cz;
      this.p.push(x + a2 * cy + c1 * sy, y + b2, z - a2 * sy + c1 * cy);
    }
    for (const v of t.c) this.c.push(v);
    for (const v of t.w) this.w.push(v);
  }
  // Câble : une fine poutre horizontale entre deux points
  seg(p, q, th, color) {
    const dx = q[0] - p[0], dz = q[2] - p[2];
    this.box({ x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2 - th / 2, z: (p[2] + q[2]) / 2, w: Math.hypot(dx, dz), d: th, h: th, ry: Math.atan2(dz, dx), color });
  }
}

const SOL = 0.3; // hauteur du pied des drapeaux
// Une photo montre 12,2 unités de la scène 3D : l'île y prend 85 % de la largeur. ECH = demi-côté de la photo pour une île de rayon 1.
const ECH = 1.62, BATEAU = 0.92;
const demi = (I) => (I.r || 1.5) * ECH;
// Le haut et le bas de chaque île à l'écran : les photos sont toujours face à la caméra, dont la pente (pitch) ne change pas.
function reperes({ islands, mist }, pitch) {
  const hauts = {}, bas = {}, c = Math.cos(pitch), d = Math.sin(pitch), pt = (I, h) => [[I.x, h * c, I.z - h * d]];
  for (const I of islands) { const [h, b] = PHOTOS[I.id] || [0.12, 0.95]; hauts[I.id] = pt(I, (1 - 2 * h) * demi(I)); bas[I.id] = pt(I, (1 - 2 * b) * demi(I)); }
  for (const M of mist) { hauts[M.name] = pt(M, 1.2); bas[M.name] = pt(M, -1.2); }
  return { hauts, bas };
}
// Autour des îles : l'eau claire et les vagues qui avancent vers la plage. Couleur = (distance au bord, angle, graine).
function buildLagons(islands) {
  const eau = new Mesh(), bords = [], N = 40, F = [0.9, 1.3, 1.65, 2.5];
  for (const I of islands) {
    bords.push([eau.p.length / 3, N * 18, I]); const g = rng(hashStr(I.id))();
    const P = (i, j) => { const a = (i / N) * TAU, R = I.r * F[j] * (1 + 0.05 * Math.sin(3 * a + g * 9)); return [[I.x + Math.cos(a) * R, 0, I.z + 0.1 + Math.sin(a) * R * 0.92], [[0, 0.25, 0.5, 1][j], i / N, g]]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) for (const [u, w, q] of [[[i, j], [i + 1, j], [i + 1, j + 1]], [[i, j], [i + 1, j + 1], [i, j + 1]]]) for (const [pt, c] of [P(...u), P(...w), P(...q)]) { eau.p.push(...pt); eau.c.push(...c); eau.w.push(2); }
  }
  return { eau, bords };
}

const WATER_CELL = 1.8;
function buildWater() {
  const m = new Mesh(), S = WATER_CELL, N = 52, o = -N * S / 2;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x0 = o + i * S, z0 = o + j * S, x1 = x0 + S, z1 = z0 + S; m.quad([x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], [0, 0, 0], 1); }
  return m;
}
// Le relief des vagues : une petite image qui se répète sans raccord, calculée au démarrage (pente en x, pente en z, hauteur).
function reliefMer(N = 256) {
  const q = rng(77), h = new Float32Array(N * N), t = new Uint8Array(N * N * 4), si = Float32Array.from({ length: N }, (_, i) => Math.sin(i / N * TAU));
  for (let o = 0; o < 64; o++) {
    const f = 2 + Math.floor(q() ** 1.6 * 26), a = (q() - 0.5) * 3.1 + 1.1, kx = Math.round(Math.cos(a) * f), ky = Math.round(Math.sin(a) * f), ph = Math.floor(q() * N), A = 1 / (Math.hypot(kx, ky) + 1.5) ** 1.15;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = si[(((kx * x + ky * y + ph) % N) + N) % N]; h[y * N + x] += A * (1 - Math.abs(v)) * 1.6 + A * v * 0.5; }
  }
  let mi = Infinity, ma = -Infinity; for (const v of h) { mi = Math.min(mi, v); ma = Math.max(ma, v); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, k = 9 / (ma - mi), dx = (h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N]) * k, dy = (h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]) * k; t[i * 4] = Math.max(0, Math.min(255, 128 + dx * 127)); t[i * 4 + 1] = Math.max(0, Math.min(255, 128 + dy * 127)); t[i * 4 + 2] = (h[i] - mi) / (ma - mi) * 255; t[i * 4 + 3] = 255; }
  return t;
}
// La trace du bateau dans l'eau (visible seulement quand il avance)
function buildSillage() {
  const m = new Mesh();
  for (const s of [-1, 1]) for (const [a, b, c] of [[[0.16, 0.3, 0], [0.34, 0.3, 0.5], [1.0, -2.6, 1]], [[0.16, 0.3, 0], [1.0, -2.6, 1], [0.62, -2.6, 1]]]) for (const [x, z, t] of [a, b, c]) { m.p.push(s * x, 0, z); m.c.push(t, 0, 0); m.w.push(4); }
  m.p.push(-0.2, 0, -0.3, 0.2, 0, -0.3, 0, 0, -1.7); m.c.push(0.1, 0, 0, 0.1, 0, 0, 1, 0, 0); m.w.push(4, 4, 4);
  return m;
}
function buildMouette() {
  const m = new Mesh(), b = rgb('#ffffff'), g = rgb('#dfe6ea');
  m.put((t) => t.prism({ r0: 0.05, r1: 0.015, h: 0.26, n: 5, color: '#ffffff' }), { z: -0.1, rx: Math.PI / 2 });
  for (const s of [-1, 1]) m.tri([0, 0.02, 0.07], [0, 0.02, -0.07], [s * 0.42, 0.03, -0.06], s > 0 ? b : g, 5);
  return m;
}
const buildBouffee = () => { const m = new Mesh(); m.ball({ r: 0.13, n: 9, color: '#ffffff' }); return m; };
// Un drapeau par île commencée (bleu) ou terminée (or) : la progression se voit de loin.
function buildDrapeaux(islands, prog) {
  const m = new Mesh();
  for (const I of islands) {
    const p = prog(I.id); if (!p?.n) continue;
    const a = Math.PI * 0.8, R = I.r * 1.12, x = I.x + Math.cos(a) * R, z = I.z + Math.sin(a) * R, fini = p.n >= p.t, H = 1.0, L = 0.56, h = 0.33;
    m.prism({ x, y: SOL - 0.03, z, r0: 0.026, r1: 0.02, h: H, n: 6, color: '#8a5a33' }); m.ball({ x, y: SOL + H, z, r: 0.04, n: 6, color: '#f0b93a' });
    const c1 = teinte(rgb(fini ? '#ffc531' : '#2f8fd6'), 1.45), S = 6, y1 = SOL + H - 0.05, y0 = y1 - h;
    const V = (i, y) => [[x + (i / S) * L, y, z], 3 + (i / S) * 0.9];
    for (let i = 0; i < S; i++) for (const t of [[V(i, y0), V(i + 1, y0), V(i + 1, y1)], [V(i, y0), V(i + 1, y1), V(i, y1)]]) for (const [pt, w] of t) { m.p.push(...pt); m.c.push(...c1); m.w.push(w); }
  }
  return m;
}

// ---------- Petites maths 3D ----------
function perspective(fovy, asp, n, f) {
  const t = 1 / Math.tan(fovy / 2), nf = 1 / (n - f);
  return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0];
}
function lookAt(e, c, up) {
  let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2]; let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
  let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx; l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  return [xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0, -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1];
}
function mul(a, b) {
  const o = new Array(16);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; }
  return o;
}
const IDENT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

// La lumière vient de la gauche.
const LUM = [-0.55, 0.78, 0.3];
const g3 = (v) => v.map((x) => x.toFixed(4)).join(', ');

// aWave dit ce que c'est : 0 = solide, 1 = mer, 2 = bord de plage, 3 à 3,9 = drapeau, 4 = sillage, 5 = aile.
const VS = `
attribute vec3 aPos; attribute vec3 aCol; attribute float aWave;
uniform mat4 uVP; uniform mat4 uModel; uniform float uTime;
varying vec3 vCol; varying vec3 vW; varying float vK; varying float vGris;
float nuages(vec2 p) { p = p * 0.16 + uTime * vec2(0.03, 0.012); return smoothstep(0.35, 1.5, sin(p.x * 1.3 + sin(p.y * 1.7)) + sin(p.y * 1.1 + 1.3 * sin(p.x * 0.9 + 2.0))); }
void main() {
  vec3 p = aPos; float k = floor(aWave + 0.001);
  if (k == 5.0) p.y += abs(p.x) * (0.25 + 0.75 * sin(uTime * 6.0 + uModel[3].x * 0.5));
  vec4 w = uModel * vec4(p, 1.0);
  if (k == 1.0 || k == 2.0 || k == 4.0) w.y += sin(w.x * 0.7 + uTime * 1.1) * 0.05 + cos(w.z * 0.55 + uTime * 0.8) * 0.045;
  if (k == 3.0) { float d = aWave - 3.0; w.z += sin(d * 7.0 - uTime * 4.0 + w.x) * 0.11 * d; w.y += sin(d * 5.0 - uTime * 3.2) * 0.04 * d; }
  vW = w.xyz; vCol = aCol; vK = k; vGris = 1.0 - 0.13 * nuages(w.xz);
  gl_Position = uVP * w;
}`;
const FS = `
#extension GL_OES_standard_derivatives : enable
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vCol; varying vec3 vW; varying float vK; varying float vGris;
uniform vec3 uEye; uniform vec3 uFog; uniform vec2 uFogRange; uniform float uTime; uniform float uAlpha; uniform sampler2D uMer;
const vec3 L = vec3(${g3(LUM.map((v) => v / Math.hypot(...LUM)))});
void main() {
  vec3 toEye = uEye - vW; float loin = length(toEye); vec3 e = toEye / loin;
  float f = clamp((loin - uFogRange.x) / (uFogRange.y - uFogRange.x), 0.0, 1.0);
  if (vK > 1.5 && vK < 2.5) { // autour d'une île : eau claire, et fines lignes d'écume qui avancent vers le sable
    float t = vCol.x, a = vCol.y * 6.2832, g = texture2D(uMer, vW.xz * 0.21 + uTime * 0.012).b;
    float d = t + (g - 0.5) * 0.10, clair = 1.0 - smoothstep(0.30, 1.0, d); clair *= clair * (1.0 - smoothstep(0.9, 1.0, t));
    float bruit = 0.05 * sin(a * 3.0 + vCol.z * 40.0) + (g - 0.5) * 0.22, q = fract(t * 2.3 + bruit + uTime * 0.07 + vCol.z);
    float ligne = smoothstep(0.0, 0.03, q) * (1.0 - smoothstep(0.03, 0.12, q)) * smoothstep(0.75, 0.4, t) * smoothstep(0.36, 0.6, g) * 0.5;
    vec3 c = mix(vec3(0.05, 0.47, 0.62), vec3(0.17, 0.68, 0.72), clair); c = mix(c, vec3(0.52, 0.80, 0.76), 1.0 - smoothstep(0.22, 0.46, d)) * (0.88 + 0.24 * g);
    gl_FragColor = vec4(mix(c, vec3(0.96, 1.0, 1.0), ligne), max(clair * 0.96, ligne)); return;
  }
  if (vK > 3.95 && vK < 4.5) { float g = texture2D(uMer, vW.xz * 0.6 + uTime * 0.03).b; gl_FragColor = vec4(1.0, 1.0, 1.0, uAlpha * 0.62 * (1.0 - vCol.x) * smoothstep(0.25, 0.6, g)); return; }
  vec3 c;
  if (vK > 0.5 && vK < 1.5) { // mer : deux houles qui se croisent, le ciel qui se reflète, le soleil qui scintille
    vec2 p = vW.xz;
    vec3 h1 = texture2D(uMer, p * 0.085 + uTime * vec2(0.006, 0.011)).rgb, h2 = texture2D(uMer, vec2(p.y, -p.x) * 0.19 + uTime * vec2(-0.012, 0.008)).rgb, h3 = texture2D(uMer, p * 0.031 - uTime * 0.004).rgb;
    vec2 pente = (h1.xy - 0.5) * 0.6 + (h2.xy - 0.5) * 0.45 + (h3.xy - 0.5) * 0.5;
    vec3 n = normalize(vec3(-pente.x, 1.0, -pente.y));
    float crete = h1.b * 0.6 + h3.b * 0.5 + h2.b * 0.25;
    c = mix(vec3(0.018, 0.20, 0.40), vec3(0.05, 0.40, 0.60), smoothstep(0.4, 1.05, crete));
    float fr = pow(1.0 - max(dot(n, e), 0.0), 3.0); c = mix(c, vec3(0.45, 0.68, 0.86), 0.06 + 0.75 * fr);
    c += vec3(0.05, 0.13, 0.17) * max(dot(n, L) - 0.70, 0.0) * 2.0;
    float b = max(dot(n, normalize(L + e)), 0.0); c += vec3(1.0, 0.95, 0.84) * (pow(b, 320.0) * 0.55 + pow(b, 40.0) * 0.06);
    c *= vGris;
  } else {
    vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); if (dot(n, e) < 0.0) n = -n;
    float d = max(dot(n, L), 0.0);
    c = vCol * (mix(vec3(0.38, 0.44, 0.54), vec3(0.51, 0.57, 0.67), n.y * 0.5 + 0.5) + vec3(0.76, 0.67, 0.53) * d) * vGris;
  }
  gl_FragColor = vec4(mix(c, uFog, f), uAlpha);
}`;
// Une photo : un carré toujours face à la caméra. L'eau transparente autour de l'île ondule un peu.
const VS_PH = `
attribute vec2 aCoin; uniform mat4 uVP; uniform vec3 uC; uniform vec3 uD; uniform vec3 uH; uniform vec4 uCase; varying vec2 vU; varying vec2 vB;
void main() { vU = uCase.xy + vec2(aCoin.x * 0.5 + 0.5, 0.5 - aCoin.y * 0.5) * uCase.zw; vB = aCoin; gl_Position = uVP * vec4(uC + uD * aCoin.x + uH * aCoin.y, 1.0); }`;
const FS_PH = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vU; varying vec2 vB; uniform sampler2D uImg; uniform float uAlpha; uniform float uTime; uniform vec4 uBrume; uniform float uOnde;
void main() {
  vec4 t = texture2D(uImg, vU);
  if (uOnde > 0.0 && t.a < 0.97) { float k = (1.0 - t.a) * 0.006; vec4 o = texture2D(uImg, vU + k * vec2(sin(vB.y * 22.0 + uTime * 1.4), cos(vB.x * 19.0 + uTime * 1.1))); if (o.a < 0.97) t = o; }
  gl_FragColor = vec4(mix(t.rgb, uBrume.rgb * t.a, uBrume.a), t.a) * uAlpha;
}`;

// ---------- Disposition debout ----------
const PITCH_P = 1.12, FOVY = 0.84;
const DEMI_LARGEUR = 5; // ce qu'on voit de chaque côté du milieu : c'est ce qui règle le zoom
// Le Port en bas, puis deux colonnes en zigzag, dans l'ordre conseillé. Une nouvelle île se place toute seule à la suite.
function rangerDebout(islands, mist) {
  const suite = [...islands.filter((I) => I.id !== 'port').sort((a, b) => (a.order ?? 999) - (b.order ?? 999)), ...mist];
  const place = new Map(suite.map((I, i) => {
    const droite = i % 2 === 1;
    return [I, { ...I, x: droite ? 2.45 : -2.45, z: -5.6 - Math.floor(i / 2) * 6.2 - (droite ? 2.4 : 0) }];
  }));
  return { islands: islands.map((I) => place.get(I) || I), mist: mist.map((M) => place.get(M)) };
}

// ---------- Disposition couchée (ordinateur) ----------
// Des rangées décalées, du bas vers le haut, dans l'ordre conseillé : le nom d'une île tombe dans l'espace entre deux îles du fond.
const PITCH_L = 1.02, COLONNES = 8, PAS_X = 4.7, PAS_Z = 5.5;
function rangerCouchee(islands, mist) {
  const port = islands.find((I) => I.id === 'port');
  const suite = [...islands.filter((I) => I !== port).sort((a, b) => (a.order ?? 999) - (b.order ?? 999)), ...mist];
  // Le Port est au milieu de la rangée du bas, les premières îles de chaque côté.
  const file = [...suite.slice(0, COLONNES / 2 - 1), port, ...suite.slice(COLONNES / 2 - 1)], place = new Map();
  for (let r = 0, i = 0; i < file.length; r++) {
    const n = Math.min(COLONNES - (r % 2 ? 0 : 1), file.length - i), l = file.slice(i, i + n); i += n;
    l.forEach((I, k) => place.set(I, { ...I, x: (k - (n - 1) / 2) * PAS_X * (1 + r * 0.075), z: -r * PAS_Z }));
  }
  return { islands: islands.map((I) => place.get(I)), mist: mist.map((X) => place.get(X)) };
}

// ---------- La carte ----------
export function createMap(canvas, labelsEl, { islands, mist, onPick }) {
  const labels = [];
  let glisse = false;
  for (const I of islands) {
    const b = document.createElement('button');
    b.className = 'isl' + (I.id === 'port' ? ' port' : '');
    b.innerHTML = `<b>${I.court || I.label}</b><small class="isl-p"></small>`; b.title = I.nick || '';
    b.style.order = I.id === 'port' ? 0 : I.order ?? 999;
    // Une étiquette qu'on a fait glisser n'ouvre pas l'île (detail = 0 : clavier ou lecteur d'écran).
    b.addEventListener('click', (e) => { if (!glisse || e.detail === 0) onPick(I.id); });
    labelsEl.append(b);
    labels.push({ id: I.id, el: b, p: [I.x, 0.1, I.z] });
  }
  for (const M of mist) {
    const s = document.createElement('span');
    s.className = 'isl mist';
    s.textContent = '☁️ ' + M.name;
    labelsEl.append(s);
    labels.push({ id: M.name, el: s, p: [M.x, 1.4, M.z] });
  }

  let gl = null, ext = null;
  try { gl = canvas.getContext('webgl', { antialias: true, alpha: false }); ext = gl && gl.getExtension('OES_standard_derivatives'); } catch { gl = null; }
  const prog = gl && ext ? makeProgram(gl, VS, FS) : null, progPh = prog && makeProgram(gl, VS_PH, FS_PH);
  if (!progPh) return fallback2D(canvas, labels);

  const loc = {
    aPos: gl.getAttribLocation(prog, 'aPos'), aCol: gl.getAttribLocation(prog, 'aCol'), aWave: gl.getAttribLocation(prog, 'aWave'),
    uVP: gl.getUniformLocation(prog, 'uVP'), uModel: gl.getUniformLocation(prog, 'uModel'), uTime: gl.getUniformLocation(prog, 'uTime'),
    uEye: gl.getUniformLocation(prog, 'uEye'), uFog: gl.getUniformLocation(prog, 'uFog'), uFogRange: gl.getUniformLocation(prog, 'uFogRange'),
    uAlpha: gl.getUniformLocation(prog, 'uAlpha'), uMer: gl.getUniformLocation(prog, 'uMer'),
  };
  const ph = Object.fromEntries(['uVP', 'uC', 'uD', 'uH', 'uCase', 'uImg', 'uAlpha', 'uTime', 'uBrume', 'uOnde'].map((n) => [n, gl.getUniformLocation(progPh, n)])); ph.aCoin = gl.getAttribLocation(progPh, 'aCoin');
  const coins = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, coins); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const texture = (image, repete) => { // image : un canvas, ou les octets du relief de la mer
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !repete);
    if (repete) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, image); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, repete ? gl.REPEAT : gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, repete ? gl.REPEAT : gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an && repete) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  };
  const texMer = texture(reliefMer(), true), photos = {}, petit = Math.min(screen.width || innerWidth, screen.height || innerHeight) < 600;
  // Les photos arrivent une par une, les plus proches du Port d'abord, et apparaissent en fondu.
  const charger = async (nom) => {
    const im = new Image(); im.src = `carte/${nom}.webp`; await im.decode();
    const c = document.createElement('canvas'); c.width = c.height = petit ? 512 : 1024; const k = c.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(im, 0, 0, c.width, c.width);
    photos[nom] = { t: texture(c), a: 0 };
  };
  (async () => { const file = ['bateau', 'port', ...islands.filter((I) => I.id !== 'port').sort((a, b) => (a.order ?? 999) - (b.order ?? 999)).map((I) => I.id)]; await Promise.all([0, 1, 2].map(async () => { while (file.length) { const n = file.shift(); try { await charger(n); } catch { console.warn('photo absente', n); } } })); })();
  const upload = (m) => {
    const mk = (arr) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW); return b; };
    return { p: mk(m.p), c: mk(m.c), w: mk(m.w), n: m.p.length / 3 };
  };
  // Deux dispositions : couchée (ordinateur, paysage) et debout. Chacune est construite la première fois qu'on en a besoin.
  const vues = {};
  function vue(portrait) {
    return vues[portrait] ||= (() => {
      const v = { portrait, ...(portrait ? rangerDebout(islands, mist) : rangerCouchee(islands, mist)) };
      const { eau, bords } = buildLagons(v.islands);
      return Object.assign(v, reperes(v, portrait ? PITCH_P : PITCH_L), { eau: upload(eau), bords, drapeaux: null, byId: Object.fromEntries(v.islands.map((I) => [I.id, I])), ordre: [...v.islands].sort((a, b) => a.z - b.z) });
    })();
  }
  let V = vue(innerWidth < innerHeight);
  const water = upload(buildWater()), sillage = upload(buildSillage()), mouette = upload(buildMouette()), bouffee = upload(buildBouffee());
  let progression = () => null, etatProg = '', vitesse = 0;
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches; // réglage du téléphone « réduire les animations »
  const FOG = rgb('#bfe0ec');

  // ----- Bateau -----
  const dockOf = (id) => {
    const I = V.byId[id], port = V.byId.port;
    if (id === 'port') return [I.x + 2.75, I.z + 1.75];
    if (V.portrait) return [I.x - Math.sign(I.x) * I.r * 1.3, I.z + I.r * 1.1]; // du côté du chenal
    const l = Math.hypot(I.x, I.z - port.z);
    return [I.x - (I.x / l) * I.r * 1.5, I.z - ((I.z - port.z) / l) * I.r * 1.5];
  };
  const boat = { pos: dockOf('port'), heading: Math.PI, path: [], at: 'port', cb: null, speed: 7, k: 1.3 };
  // Debout : le bateau contourne le Port, puis serpente dans le chenal entre les deux colonnes.
  function chenal(a, b) {
    const P = V.byId.port, k = P.r / 1.7;
    const pts = [[P.x + 1.9 * k, P.z + 1.8 * k], [P.x + 2.7 * k, P.z], [P.x + 1.7 * k, P.z - 2 * k],
      ...[...V.islands, ...V.mist].filter((I) => I !== P).map((I) => [-Math.sign(I.x) * 0.5, I.z])];
    const monte = b[1] < a[1], z0 = Math.min(a[1], b[1]), z1 = Math.max(a[1], b[1]);
    return [...pts.filter((p) => p[1] > z0 + 0.2 && p[1] < z1 - 0.2).sort((p, q) => (monte ? q[1] - p[1] : p[1] - q[1])), b];
  }
  function route(a, b, depth = 0) {
    if (depth < 3) for (const I of V.islands) {
      const R = I.r * 1.45, dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((I.x - a[0]) * dx + (I.z - a[1]) * dz) / L2));
      const cx = a[0] + dx * t, cz = a[1] + dz * t, dist = Math.hypot(cx - I.x, cz - I.z);
      if (dist < R && t > 0.02 && t < 0.98) {
        let ux = cx - I.x, uz = cz - I.z, ul = Math.hypot(ux, uz);
        if (ul < 1e-3) { ux = -dz; uz = dx; ul = Math.hypot(ux, uz); }
        const wp = [I.x + (ux / ul) * (R + 0.4), I.z + (uz / ul) * (R + 0.4)];
        return [...route(a, wp, depth + 1), ...route(wp, b, depth + 1)];
      }
    }
    return [b];
  }
  function sailTo(id, cb) {
    if (boat.at === id && !boat.path.length) { cb?.(); return; }
    boat.path = (V.portrait ? chenal : route)(boat.pos, dockOf(id)); boat.at = id; boat.cb = cb || null;
    boat.speed = 7;
    let l = 0, p = boat.pos; // longue traversée : le bateau accélère
    for (const q of boat.path) { l += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; }
    boat.speed = Math.max(7, l / (V.portrait ? 2.4 : 1.6));
    if (V.portrait) { suivre = true; elan = 0; ancre = null; } // la carte le suit
    if (!active) { boat.pos = dockOf(id); boat.path = []; const f = boat.cb; boat.cb = null; f?.(); }
  }
  function stepBoat(dt) {
    if (!boat.path.length) return;
    const [tx, tz] = boat.path[0], dx = tx - boat.pos[0], dz = tz - boat.pos[1], d = Math.hypot(dx, dz), step = boat.speed * dt;
    let want = Math.atan2(dx, dz), diff = ((want - boat.heading + Math.PI * 3) % TAU) - Math.PI;
    boat.heading += diff * Math.min(1, dt * 8);
    if (d <= step) { boat.pos = [tx, tz]; boat.path.shift(); if (!boat.path.length) { const f = boat.cb; boat.cb = null; f?.(); } }
    else { boat.pos = [boat.pos[0] + (dx / d) * step, boat.pos[1] + (dz / d) * step]; }
  }

  // ----- Caméra et interactions -----
  let finesse = 2, avant = 0, lent = 0; // téléphone lent : l'image devient un peu moins fine, mais reste fluide
  let W = 1, H = 1, yaw = 0, yawTarget = 0, vp = IDENT, vp0 = IDENT, brume = [0, 1], eye = [0, 1, 0], dist = 30;
  // Debout : tz = l'endroit de la carte placé au milieu de l'écran (plus petit = plus haut dans l'archipel).
  let tz = 0, elan = 0, suivre = false, viser = 'port', ancre = 'port', zone = { top: 50, bottom: 400 }, fiche = 0;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, finesse);
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    mesurerZone();
    for (const L of labels) L.w = L.h = 0;
    if (V.portrait !== W < H) { // le téléphone a été tourné : l'autre disposition, le bateau reste à la même île
      const f = boat.cb;
      V = vue(W < H); V.drapeaux ||= upload(buildDrapeaux(V.islands, progression)); yaw = yawTarget = 0; elan = 0; suivre = false; viser = boat.at;
      boat.pos = dockOf(boat.at); boat.path = []; boat.cb = null; f?.();
    }
  }
  function setCam(d, tz, pitch, tx = 0) {
    const asp = W / H;
    eye = [tx + Math.sin(yaw) * Math.cos(pitch) * d, Math.sin(pitch) * d, tz + Math.cos(yaw) * Math.cos(pitch) * d];
    vp0 = lookAt(eye, [tx, 0, tz], [0, 1, 0]); vp = mul(perspective(FOVY, asp, 0.5, 300), vp0);
  }
  // L'endroit libre entre la barre du haut et le panneau du bas.
  function mesurerZone() {
    const bar = document.querySelector('.topbar')?.getBoundingClientRect(), card = document.querySelector('#port-card')?.getBoundingClientRect();
    if (bar?.height) zone.top = bar.bottom + 4;
    if (fiche) zone.bottom = H - fiche - 6; else if (card?.height) zone.bottom = card.top - 4;
    if (ancre) viser = ancre; // personne n'a encore bougé la carte : elle reste bien centrée
  }
  const obs = globalThis.ResizeObserver && new ResizeObserver(mesurerZone);
  for (const s of ['.topbar', '#port-card']) { const e = document.querySelector(s); if (e) obs?.observe(e); }

  const angle = (y) => PITCH_P + Math.atan(((y / H) * 2 - 1) * Math.tan(FOVY / 2)); // sous l'horizon, pour une hauteur d'écran
  // Le tz qui affiche le point p à la hauteur d'écran y.
  const tzPour = (p, y) => p[2] + (Math.sin(PITCH_P) * dist - p[1]) / Math.tan(angle(y)) - Math.cos(PITCH_P) * dist;
  const hauteur = (L) => (L.h ||= L.el.offsetHeight);
  // Les deux bouts : l'étiquette la plus haute sous la barre, le ponton du Port au-dessus du panneau.
  function borner(v) {
    let min = Infinity, max = -Infinity;
    for (const L of labels) {
      for (const p of V.hauts[L.id]) min = Math.min(min, tzPour(p, zone.top + hauteur(L) + 14));
      for (const p of V.bas[L.id]) max = Math.max(max, tzPour(p, zone.bottom - 6));
    }
    return min > max ? (min + max) / 2 : Math.max(min, Math.min(max, v));
  }
  const milieu = () => (zone.top + zone.bottom) / 2;
  function defiler(dt) {
    if (viser) { const I = V.byId[viser] || V.byId.port; tz = tzPour([I.x, 0.8, I.z], milieu()); viser = null; }
    if (suivre) {
      const I = V.byId[boat.at], but = borner(boat.path.length ? tzPour([0, 0, boat.pos[1]], milieu()) : tzPour([I.x, 0.8, I.z], milieu()));
      tz += (but - tz) * Math.min(1, dt * 6);
      if (!boat.path.length && Math.abs(but - tz) < 0.01) suivre = false;
    } else if (elan && !down) {
      tz += elan * dt; elan *= Math.exp(-dt * 3.2);
      if (Math.abs(elan) < 0.15) elan = 0;
    }
    const b = borner(tz);
    if (b !== tz) { tz = b; elan = 0; }
  }
  // Couchée : la caméra recule juste assez pour montrer toutes les îles et leurs noms entre la barre du haut et le panneau du bas.
  // Molette = se rapprocher ; une fois rapproché, on fait glisser la carte.
  let pres = null, cadre = null, zoom = 1, zoomC = 1, pan = [0, 0], panC = [0, 0];
  function cadrer() {
    const cle = [W, H, zone.top, zone.bottom, V.islands.length].join(); if (cadre?.cle === cle) return cadre;
    const pts = labels.flatMap((L) => [...V.hauts[L.id].map((p) => [p, 1]), ...V.bas[L.id].map((p) => [p, 0])]), h = Math.max(20, ...labels.map(hauteur)) + 6;
    const cotes = [...V.islands, ...V.mist].flatMap((I) => [-1, 1].map((s) => [I.x + s * (I.r || 1.5) * 1.3, 0, I.z])), y0 = yaw; yaw = 0;
    const essai = (d, z) => { setCam(d, z, PITCH_L); let a = Infinity, b = -Infinity, c = 0; for (const [p, haut] of pts) { const q = project(p); if (!q) return null; a = Math.min(a, q[1] - (haut ? h : 0)); b = Math.max(b, q[1]); } for (const p of cotes) { const q = project(p); if (!q) return null; c = Math.max(c, Math.abs(q[0] - W / 2)); } return { a, b, c }; };
    let bon = null;
    for (let d = 16; d < 160 && !bon; d *= 1.03) {
      let lo = -60, hi = 30, r = null;
      for (let i = 0; i < 26; i++) { const z = (lo + hi) / 2; r = essai(d, z); if (!r || r.b > zone.bottom - 8) lo = z; else hi = z; } // le bas de la carte touche le panneau
      r = essai(d, hi); if (r && r.a >= zone.top && r.c <= W / 2 - 14) { const jeu = (r.a - zone.top) / 2; bon = { d, z: hi, jeu }; }
    }
    yaw = y0; bon ||= { d: 60, z: -8, jeu: 0 };
    return cadre = { ...bon, cle };
  }
  function camera(dt) {
    const asp = W / H, t = Math.tan(FOVY / 2);
    if (V.portrait) {
      yaw = yawTarget = 0;
      dist = DEMI_LARGEUR / (t * asp);
      defiler(dt);
      setCam(dist, tz, PITCH_P);
    } else {
      yaw = yawTarget = 0; const c = cadrer(); zoom += (zoomC - zoom) * Math.min(1, dt * 9); dist = c.d / zoom;
      if (pres && zoomC > 1.05) { const I = V.byId[pres], av = panC; panC = bornerPan([I.x, I.z - 0.6 - c.z]); if (av[0] !== panC[0] || av[1] !== panC[1]) pan = [...panC]; }
      if (boat.path.length) pres = null;
      if (boat.path.length && zoomC > 1.05) panC = bornerPan([boat.pos[0], boat.pos[1] - c.z]);
      for (const k of [0, 1]) pan[k] += (panC[k] - pan[k]) * Math.min(1, dt * 9);
      const q = zoom > 1 ? 1 : 0; setCam(dist, c.z + pan[1] * q, PITCH_L, pan[0] * q);
    }
  }
  function project(p) {
    const x = p[0], y = p[1], z = p[2], m = vp;
    const cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (cw <= 0) return null;
    return [((cx / cw + 1) / 2) * W, ((1 - cy / cw) / 2) * H, cw];
  }
  function pick(sx, sy) {
    let best = null, bd = Infinity;
    for (const I of V.islands) {
      const c = project([I.x, 0.5, I.z]), e = project([I.x + I.r * 1.2, 0.5, I.z]);
      if (!c || !e) continue;
      const d = Math.hypot(sx - c[0], sy - c[1]), rad = Math.max(40, Math.hypot(e[0] - c[0], e[1] - c[1]));
      if (d < rad && d < bd) { bd = d; best = I.id; }
    }
    if (best) onPick(best);
  }
  let down = null;
  function appuyer(e, surCarte) {
    if (down) { down.moved = glisse = true; return; } // deuxième doigt : jamais une île ouverte par erreur
    // Toucher la carte pendant qu'elle glisse l'arrête, sans ouvrir d'île.
    const arret = V.portrait && Math.abs(elan) > 1.5;
    glisse = arret; elan = 0; if (V.portrait) suivre &&= boat.path.length > 0;
    down = { id: e.pointerId, x: e.clientX, y: e.clientY, pan: [...panC], tz, moved: arret, surCarte, traces: [[e.timeStamp, tz]] };
  }
  canvas.addEventListener('pointerdown', (e) => { appuyer(e, true); canvas.setPointerCapture?.(e.pointerId); });
  labelsEl.addEventListener('pointerdown', (e) => { if (V.portrait) appuyer(e, false); else glisse = false; });
  const auSol = (y) => (Math.sin(PITCH_P) * dist) / Math.tan(angle(y));
  addEventListener('pointermove', (e) => {
    if (!down || e.pointerId !== down.id) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!V.portrait) {
      if (Math.hypot(dx, dy) > 8) down.moved = glisse = true;
      if (down.moved && zoomC > 1.02) { pres = null; const k = (2 * dist * Math.tan(FOVY / 2)) / H; panC = bornerPan([down.pan[0] - dx * k, down.pan[1] - (dy * k) / Math.sin(PITCH_L)]); }
      return;
    }
    if (!down.moved && Math.hypot(dx, dy) > 8) down.moved = true;
    if (!down.moved) return;
    glisse = true; suivre = false; ancre = null;
    tz = borner(down.tz + auSol(e.clientY) - auSol(down.y)); // l'endroit touché reste sous le doigt
    if (tz !== down.tz + auSol(e.clientY) - auSol(down.y)) { down.tz = tz; down.y = e.clientY; }
    down.traces.push([e.timeStamp, tz]);
    while (down.traces.length > 2 && e.timeStamp - down.traces[0][0] > 90) down.traces.shift();
  });
  addEventListener('pointerup', (e) => {
    if (!down || e.pointerId !== down.id) return;
    const d = down; down = null;
    if (!d.moved) { if (d.surCarte) pick(e.clientX, e.clientY); return; }
    const [t0, z0] = d.traces[0], [t1, z1] = d.traces.at(-1);
    if (V.portrait && t1 > t0 && e.timeStamp - t1 < 100) elan = Math.max(-45, Math.min(45, ((z1 - z0) / (t1 - t0)) * 1000));
  });
  addEventListener('pointercancel', (e) => { if (down?.id === e.pointerId) down = null; });
  const bornerPan = ([x, z]) => { const L = COLONNES * PAS_X / 2 * (1 - 1 / zoomC) * 1.15, P = 12 * (1 - 1 / zoomC); return [Math.max(-L, Math.min(L, x)), Math.max(-P, Math.min(P, z))]; };
  function approcher(e) { // vers l'endroit visé par la souris
    const av = zoomC; zoomC = Math.max(1, Math.min(2.6, zoomC * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0016)))); if (zoomC <= 1.01) { zoomC = 1; panC = [0, 0]; return; }
    const k = (2 * cadrer().d * Math.tan(FOVY / 2)) / H, g = 1 / av - 1 / zoomC; panC = bornerPan([panC[0] + (e.clientX - W / 2) * k * g, panC[1] + ((e.clientY - H / 2) * k * g) / Math.sin(PITCH_L)]);
  }
  const molette = (e) => { e.preventDefault(); if (!V.portrait) approcher(e); else { suivre = false; ancre = null; elan = 0; tz = borner(tz + e.deltaY * (e.deltaMode ? 0.6 : 0.02)); } };
  canvas.addEventListener('wheel', molette, { passive: false });
  labelsEl.addEventListener('wheel', molette, { passive: false });
  addEventListener('resize', resize);

  // ----- Rendu -----
  // Une île est visible si la boule qui l'entoure touche l'écran.
  const enVue = ([, , I]) => {
    const R = I.r * 2.2 + 0.8, x = I.x, y = 0.8, z = I.z, w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
    for (const k of [0, 1]) { const q = vp[k] * x + vp[k + 4] * y + vp[k + 8] * z + vp[k + 12], n = Math.hypot(vp[k], vp[k + 4], vp[k + 8]) + Math.hypot(vp[3], vp[7], vp[11]); if (Math.abs(q) - w > R * n) return false; }
    return true;
  };
  function draw(mesh, model, parts) {
    gl.uniformMatrix4fv(loc.uModel, false, model);
    for (const [buf, a, size] of [[mesh.p, loc.aPos, 3], [mesh.c, loc.aCol, 3], [mesh.w, loc.aWave, 1]]) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, size, gl.FLOAT, false, 0, 0);
    }
    if (!parts) { gl.drawArrays(gl.TRIANGLES, 0, mesh.n); return; }
    for (const P of parts) if (enVue(P)) gl.drawArrays(gl.TRIANGLES, P[0], P[1]);
  }
  // Une photo, au pied (x, z), de demi-côté s. kase : la case d'une planche (le bateau).
  function photo(P, x, y, z, s, dt, kase, incline = 0) {
    if (!P) return; P.a = Math.min(1, P.a + dt * 3);
    const c = Math.cos(incline) * s, d = Math.sin(incline) * s, dr = [vp0[0], vp0[4], vp0[8]], ht = [vp0[1], vp0[5], vp0[9]];
    const l = Math.hypot(eye[0] - x, eye[1] - y, eye[2] - z), f = Math.max(0, Math.min(1, (l - brume[0]) / (brume[1] - brume[0])));
    gl.uniform3f(ph.uC, x, y, z); gl.uniform3f(ph.uD, dr[0] * c + ht[0] * d, dr[1] * c + ht[1] * d, dr[2] * c + ht[2] * d); gl.uniform3f(ph.uH, ht[0] * c - dr[0] * d, ht[1] * c - dr[1] * d, ht[2] * c - dr[2] * d);
    gl.uniform4f(ph.uCase, ...(kase || [0, 0, 1, 1])); gl.uniform1f(ph.uAlpha, P.a); gl.uniform1f(ph.uOnde, kase || calme ? 0 : 1); gl.uniform4f(ph.uBrume, FOG[0], FOG[1], FOG[2], f * 0.8);
    gl.bindTexture(gl.TEXTURE_2D, P.t); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  // Les îles de la plus loin à la plus proche ; le bateau passe à son rang, derrière ou devant.
  function scene(dt, ta) {
    gl.useProgram(progPh); gl.uniformMatrix4fv(ph.uVP, false, vp); gl.uniform1f(ph.uTime, ta % 3600); gl.uniform1i(ph.uImg, 0); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const a of [loc.aPos, loc.aCol, loc.aWave]) if (a !== ph.aCoin) gl.disableVertexAttribArray(a);
    gl.bindBuffer(gl.ARRAY_BUFFER, coins); gl.enableVertexAttribArray(ph.aCoin); gl.vertexAttribPointer(ph.aCoin, 2, gl.FLOAT, false, 0, 0);
    let fait = false; const n = ((Math.round(boat.heading / TAU * 16) % 16) + 16) % 16;
    const voilier = () => { fait = true; photo(photos.bateau, boat.pos[0], 0.42 + Math.sin(ta * 2.2) * 0.03, boat.pos[1], BATEAU * boat.k, dt, [(n % 4) / 4, (n >> 2) / 4, 0.25, 0.25], calme ? 0 : Math.sin(ta * 1.5) * 0.035); };
    for (const I of V.ordre) { if (!fait && boat.pos[1] < I.z + I.r * 0.75) voilier(); if (photos[I.id] && enVue([0, 0, I])) photo(photos[I.id], I.x, 0, I.z, demi(I), dt); }
    if (!fait) voilier();
    gl.useProgram(prog); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texMer);
  }
  const sommet = (id) => V.hauts[id].map(project).reduce((a, b) => (a && b ? (b[1] < a[1] ? b : a) : null));
  // Place un objet : position, taille, puis tourné (ry) et penché vers l'arrière (rx).
  const poser = (x, y, z, k = 1, ry = 0, rx = 0) => { const c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rx), f = Math.sin(rx); return [c * k, 0, -d * k, 0, d * f * k, e * k, c * f * k, 0, d * e * k, -f * k, c * e * k, 0, x, y, z, 1]; };
  const FUMEES = [['port', 0.62, 0.62, -0.9, 0.7]];
  function vivant(t) {
    const [cx, cz] = V.portrait ? [0, tz] : [0, -8], pas = V.portrait ? 9 : 15; // les mouettes tournent autour de ce qu'on regarde
    for (let i = 0; i < 3; i++) { const a = t * (0.22 + i * 0.03) + i * 2.1, R = (V.portrait ? 2.4 : 6) + i * 1.3, X = cx + Math.cos(a) * R, Z = cz + (i - 1) * pas * 0.5 + Math.sin(a) * R * 0.7; draw(mouette, poser(X, 3 + i * 0.35, Z, 0.8, Math.atan2(-Math.sin(a) * R, Math.cos(a) * R * 0.7))); }
    gl.enable(gl.BLEND); gl.depthMask(false);
    for (const [id, x, y, z, k] of FUMEES) { const I = V.byId[id]; if (I) for (let i = 0; i < 4; i++) { const q = (t * 0.22 + i / 4) % 1; gl.uniform1f(loc.uAlpha, 0.5 * Math.sin(q * Math.PI)); draw(bouffee, poser(I.x + x + q * 0.35, y + q * 0.9, I.z + z - q * 0.1, k * (0.5 + q * 1.1))); } }
    gl.uniform1f(loc.uAlpha, 1); gl.depthMask(true); gl.disable(gl.BLEND);
  }
  let active = true, raf = 0, last = 0, places = [];
  function frame(ms) {
    if (!active) { raf = 0; return; }
    raf = requestAnimationFrame(frame);
    const ecart = ms - avant; avant = ms;
    if (ecart > 0 && ecart < 400) { lent += (ecart - lent) * 0.03; if (lent > 34 && finesse > 1.25) { finesse = finesse > 1.6 ? 1.6 : 1.25; lent = 0; } }
    // Quand rien ne se déplace, 30 images par seconde suffisent : moins de batterie.
    const bouge = boat.path.length || suivre || elan || down || Math.abs(zoom - zoomC) > 0.002 || Math.abs(pan[0] - panC[0]) + Math.abs(pan[1] - panC[1]) > 0.01;
    if (last && !bouge && ms - last * 1000 < 30) return;
    const t = ms / 1000, dt = Math.min(0.05, last ? t - last : 0), ta = calme ? 1 : t; last = t;
    if (canvas.width !== Math.round(W * Math.min(devicePixelRatio || 1, finesse)) || W !== (canvas.clientWidth || innerWidth)) resize();
        stepBoat(dt);
    vitesse += ((boat.path.length ? 1 : 0) - vitesse) * Math.min(1, dt * 3);
    camera(dt);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(FOG[0], FOG[1], FOG[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(prog);
    gl.uniformMatrix4fv(loc.uVP, false, vp);
    gl.uniform1f(loc.uTime, ta % 3600);
    gl.uniform1f(loc.uAlpha, 1);
    gl.uniform3fv(loc.uEye, eye);
    gl.uniform3fv(loc.uFog, FOG);
    brume = [dist * (V.portrait ? 1.15 : 1.25), dist * (V.portrait ? 2.8 : 3.2)]; gl.uniform2f(loc.uFogRange, ...brume);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texMer); gl.uniform1i(loc.uMer, 0);
    // Debout, l'eau suit la caméra case par case : elle couvre toujours tout l'écran.
    draw(water, V.portrait ? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, Math.round(tz / WATER_CELL) * WATER_CELL, 1] : [2, 0, 0, 0, 0, 1, 0, 0, 0, 0, 2, 0, 0, 0, -10, 1]);
    const c = Math.cos(boat.heading) * boat.k, s = Math.sin(boat.heading) * boat.k;
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); // l'eau claire et le sillage sont posés sur la mer, sous les îles
    draw(V.eau, IDENT, V.bords);
    if (vitesse > 0.02) { gl.uniform1f(loc.uAlpha, vitesse); draw(sillage, [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, boat.pos[0], 0, boat.pos[1], 1]); gl.uniform1f(loc.uAlpha, 1); }
    scene(dt, ta);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    if (V.drapeaux?.n) draw(V.drapeaux, IDENT);
    vivant(ta);
    places = [];
    for (const L of labels) {
      const p = sommet(L.id);
      let vis = p && p[0] > -60 && p[0] < W + 60 && p[1] > 0 && p[1] < H + 40;
      if (p) { // juste au-dessus de l'île, et effacée avant de toucher la barre du haut ou le panneau du bas
        p[1] -= V.portrait ? 2 : 4;
        const net = Math.min(1, (p[1] - hauteur(L) - zone.top + 6) / 10, (zone.bottom - p[1]) / 10);
        vis = vis && net > 0; L.el.style.opacity = vis ? net.toFixed(2) : 0;
      }
      L.el.style.visibility = vis ? 'visible' : 'hidden';
      if (!vis) continue;
      const hw = (L.w ||= L.el.offsetWidth) / 2, x = Math.max(hw + 4, Math.min(W - hw - 4, p[0]));
      let k = 1;
      if (!V.portrait) { const I = V.byId[L.id], a = I && project([I.x, 1, I.z]), b = I && project([I.x + PAS_X, 1, I.z]); if (a && b) k = Math.max(0.5, Math.min(1, ((b[0] - a[0]) * 0.97) / (hw * 2))); } // jamais plus large que la place entre deux îles
      L.el.style.transform = `translate3d(${(x - hw).toFixed(1)}px, ${p[1].toFixed(1)}px, 0) translate(0, -100%)${k < 1 ? ` scale(${k.toFixed(3)})` : ''}`;
    }
  }
  resize();
  raf = requestAnimationFrame(frame);

  return {
    sailTo,
    // À l'ouverture : la carte debout se place sur cette île, et le bateau y attend déjà.
    ouvrirSur(id) { if (V.portrait && V.byId[id]) { boat.at = id; boat.pos = dockOf(id); boat.path = []; ancre = id; } mesurerZone(); if (!V.portrait && V.byId[id]) { boat.at = id; boat.pos = dockOf(id); boat.path = []; if (H < 520) { zoom = zoomC = 2.3; pres = id; } } }, // téléphone couché : on part de près, et on glisse
    // prog(id) → { n: missions réussies, t: total }
    rafraichir(prog) {
      progression = prog; etiqueter(labels, prog); for (const L of labels) L.w = L.h = 0;
      const e = islands.map((I) => { const p = prog(I.id); return p?.n ? (p.n >= p.t ? 2 : 1) : 0; }).join('');
      if (e === etatProg && V.drapeaux) return; etatProg = e;
      for (const v of Object.values(vues)) { for (const b of v.drapeaux ? [v.drapeaux.p, v.drapeaux.c, v.drapeaux.w] : []) gl.deleteBuffer(b); v.drapeaux = upload(buildDrapeaux(v.islands, prog)); }
    },
    panneau(h) { fiche = !V.portrait && W >= 900 ? 0 : h; // sur PC, la fiche est sur le côté : la carte ne bouge pas
      mesurerZone(); if (V.portrait) { suivre = true; ancre = null; viser = null; elan = 0; } },
    setActive(on) { active = on; if (on && !raf) { last = 0; raf = requestAnimationFrame(frame); } },
  };
}

// Sous chaque nom : la barre de progression de l'île.
function etiqueter(labels, prog) {
  for (const L of labels) {
    const p = prog(L.id), e = L.el.querySelector?.('.isl-p'); if (!e) continue;
    e.hidden = !p; L.el.classList.toggle('fini', !!p && p.n >= p.t); L.el.classList.toggle('debut', !!p?.n);
    if (p) { e.innerHTML = `<i><u style="width:${(p.n / p.t) * 100}%"></u></i>${p.n >= p.t ? '👑' : `${p.n}/${p.t}`}`; }
  }
}

function makeProgram(gl, VS, FS) {
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
  const v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS);
  if (!v || !f) return null;
  const p = gl.createProgram(); gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
  return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
}

// Si le téléphone ne sait pas faire de 3D : une carte simple, vue de dessus.
function fallback2D(canvas, labels) {
  canvas.style.display = 'none';
  document.body.classList.add('nogl'); // debout, c'est le CSS qui range les noms en deux colonnes
  const place = () => {
    for (const L of labels) {
      L.el.style.visibility = 'visible';
      L.el.style.transform = `translate3d(${innerWidth / 2 + L.p[0] * Math.min(innerWidth, 520) / 18}px, ${innerHeight * 0.42 + L.p[2] * Math.min(innerHeight, 700) / 30}px, 0) translate(-50%, -50%)`;
    }
  };
  place(); addEventListener('resize', place);
  return { sailTo(id, cb) { cb?.(); }, setActive() {}, ouvrirSur() {}, saluer() {}, panneau() {}, rafraichir(prog) { etiqueter(labels, prog); } };
}
