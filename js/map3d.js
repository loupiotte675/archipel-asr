// Carte 3D low-poly de l'archipel, en WebGL pur (aucune bibliothèque à télécharger).
// Facettes plates façon années 90 : la normale de chaque triangle est calculée dans le shader.

import { DECORS, PAL_DECORS } from './decors.js';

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

const PAL = {
  port: { sand: '#e8d49a', cliff: '#b9925e', grass: '#7cb35a', tree: ['#2f7d3b', '#3b9147'] },
  reseau: { sand: '#e6d39c', cliff: '#a98458', grass: '#6fae57', tree: ['#2c7a45', '#389152'] },
  windows: { sand: '#e3d6a8', cliff: '#9c8a6c', grass: '#78b468', tree: ['#2f7d3b', '#3f9a4d'] },
  imprimantes: { sand: '#ead29a', cliff: '#b08055', grass: '#8ab85a', tree: ['#4a8a34', '#5ea140'] },
  telephonie: { sand: '#e6d6a4', cliff: '#a3876a', grass: '#6aa95e', tree: ['#2a7344', '#368a50'] },
  support: { sand: '#e9d7a0', cliff: '#9f8a70', grass: '#74ad60', tree: ['#2d7643', '#3a8d4f'] },
  mist: { sand: '#d5dde1', cliff: '#bcc6cb', grass: '#c3cfcd', tree: ['#adbbb8', '#b8c5c2'] },
};

// Le contour d'une île : rond, avec quelques creux et bosses. Le sable, la falaise, l'herbe et l'écume suivent le même.
const OBSTACLES = {}; // rochers et palmiers de chaque plage (position depuis le centre)
function contour(id) {
  const q = rng(hashStr(id) + 11), a1 = q() * TAU, a2 = q() * TAU, a3 = q() * TAU;
  return (a) => 1 + 0.045 * Math.sin(2 * a + a1) + 0.035 * Math.sin(3 * a + a2) + 0.022 * Math.sin(5 * a + a3);
}
const SOL = 0.66; // hauteur de l'herbe
function islandBase(m, I, pal, rand) {
  const obst = OBSTACLES[I.id || I.name] = [];
  const { x, z, r } = I, N = 26, k = contour(I.id || I.name);
  const grain = Array.from({ length: N }, () => 0.97 + rand() * 0.06), sable = rgb(pal.sand), roche = rgb(pal.cliff), herbe = rgb(pal.grass);
  const tour = (f, y, brut = 0) => Array.from({ length: N }, (_, i) => { const a = (i / N) * TAU, R = r * f * k(a) * (1 + brut * (grain[i] - 1)); return [x + Math.cos(a) * R, y + (brut ? (grain[(i + 5) % N] - 1) * 0.6 : 0), z + Math.sin(a) * R]; });
  const bande = (A, B, col, v = 0.05) => { for (let i = 0; i < N; i++) { const j = (i + 1) % N; m.tri(A[i], A[j], B[j], teinte(col, 1 - v / 2 + rand() * v)); m.tri(A[i], B[j], B[i], teinte(col, 1 - v / 2 + rand() * v)); } };
  const mouille = teinte(sable, 0.8), t0 = tour(1.34, -0.3), t1 = tour(1.215, 0.07), t2 = tour(1.1, 0.17), t3 = tour(0.99, 0.23);
  bande(t0, t1, mouille, 0.03); bande(t1, t2, sable, 0.05); bande(t2, t3, teinte(sable, 1.03), 0.05);
  const f0 = tour(1.0, 0.18, 1.6), f1 = tour(0.965, 0.42, 1.8), f2 = tour(0.915, 0.58);
  bande(f0, f1, teinte(roche, 0.9), 0.16); bande(f1, f2, teinte(roche, 1.06), 0.14);
  // L'herbe dépasse un peu de la falaise, puis forme un plateau aux teintes variées.
  const h0 = tour(0.955, 0.565), h1 = tour(0.93, SOL - 0.02), h2 = tour(0.62, SOL), h3 = tour(0.3, SOL + 0.01);
  bande(h0, h1, teinte(herbe, 0.82), 0.08); bande(h1, h2, teinte(herbe, 1.02), 0.1); bande(h2, h3, teinte(herbe, 1.06), 0.08);
  for (let i = 0; i < N; i++) m.tri(h3[i], h3[(i + 1) % N], [x, SOL + 0.01, z], teinte(herbe, 1.04 + rand() * 0.06));
  for (let i = 0; i < 5; i++) { // rochers dans l'eau et sur la plage
    const a = rand() * TAU, R = r * k(a) * (i < 3 ? 1.24 : 1.1), s = 0.12 + rand() * 0.12;
    if (i >= 3) obst.push([Math.cos(a) * R, Math.sin(a) * R]);
    m.prism({ x: x + Math.cos(a) * R, y: -0.05, z: z + Math.sin(a) * R, r0: s, r1: s * 0.55, h: s * 1.3, n: 6, jit: 0.45, rand, cap: 0.02, color: i % 2 ? '#8b9297' : '#a4aaad' });
  }
  return 0.62;
}

// Un sapin, un feuillu, un palmier, un buisson
function tree(m, x, y, z, s, pal, rand) {
  const rot = rand() * TAU;
  if (rand() < 0.35) {
    m.prism({ x, y, z, r0: 0.055 * s, r1: 0.04 * s, h: 0.34 * s, n: 5, color: '#7a5230' });
    m.ball({ x, y: y + 0.52 * s, z, r: 0.27 * s, n: 7, color: pal.tree[0] }); m.ball({ x: x - 0.1 * s, y: y + 0.66 * s, z: z + 0.05 * s, r: 0.19 * s, n: 6, color: pal.tree[1] });
    return;
  }
  m.prism({ x, y, z, r0: 0.055 * s, h: 0.24 * s, n: 5, color: '#7a5230' });
  for (const [dy, r0, h, c, d] of [[0.16, 0.32, 0.42, 0, 0], [0.38, 0.25, 0.38, 1, 0.5], [0.6, 0.17, 0.34, 1, 1]]) m.prism({ x, y: y + dy * s, z, r0: r0 * s, r1: 0, h: h * s, n: 7, rot: rot + d, color: pal.tree[c] });
}
function palmier(m, x, y, z, s, rand) {
  const a = rand() * TAU, px = Math.cos(a) * 0.12 * s, pz = Math.sin(a) * 0.12 * s;
  for (let i = 0; i < 4; i++) m.prism({ x: x + px * i * 0.45, y: y + i * 0.19 * s, z: z + pz * i * 0.45, r0: (0.06 - i * 0.006) * s, r1: (0.045 - i * 0.006) * s, h: 0.2 * s, n: 5, color: i % 2 ? '#a87b4c' : '#96693d' });
  const X = x + px * 1.6, Y = y + 0.78 * s, Z = z + pz * 1.6, v1 = rgb('#4ba24d'), v2 = rgb('#3a8a43');
  for (let i = 0; i < 7; i++) {
    const b = a + (i / 7) * TAU, c = Math.cos(b), d = Math.sin(b), L = 0.48 * s, w = 0.1 * s;
    const m1 = [X + c * L * 0.5, Y + 0.09 * s, Z + d * L * 0.5], bout = [X + c * L, Y - 0.12 * s, Z + d * L];
    for (const k of [-1, 1]) { const q = [m1[0] - d * w * k, m1[1] - 0.05 * s, m1[2] + c * w * k]; m.tri([X, Y, Z], m1, q, k > 0 ? v1 : v2); m.tri(m1, bout, q, k > 0 ? v1 : v2); }
  }
  for (let i = 0; i < 2; i++) m.ball({ x: X + (i - 0.5) * 0.08 * s, y: Y - 0.05 * s, z: Z + 0.05 * s, r: 0.04 * s, n: 5, color: '#7b4f2b' });
}

const FLEURS = ['#ffffff', '#ffd75e', '#f58fb0', '#b89cf0'];
function scatterTrees(m, I, pal, rand, y, count, avoidFront) {
  const placed = [], k = contour(I.id || I.name), brume = pal === PAL.mist, neige = I.id === 'linux';
  const libre = (px, pz, d) => !placed.some(([qx, qz]) => Math.hypot(px - qx, pz - qz) < d);
  const poser = (rad0, rad1, front) => { const a = rand() * TAU; if (front && a > Math.PI * 0.2 && a < Math.PI * 0.8) return null; const R = I.r * k(a) * (rad0 + (rad1 - rad0) * rand()); return [I.x + Math.cos(a) * R, I.z + Math.sin(a) * R]; };
  for (let tries = 0; tries < 60 && placed.length < count; tries++) {
    const p = poser(0.58, 0.83, avoidFront); if (!p || !libre(...p, 0.45)) continue;
    placed.push(p); tree(m, p[0], y + 0.02, p[1], 0.8 + rand() * 0.45, pal, rand);
  }
  if (brume) return;
  for (let i = 0; i < 9; i++) { const p = poser(0.7, 0.86, false); if (p && libre(...p, 0.24)) { const s = 0.09 + rand() * 0.06; m.ball({ x: p[0], y: SOL + s * 0.4, z: p[1], r: s, n: 6, color: pal.tree[i % 2] }); } }
  if (!neige) for (let i = 0; i < 16; i++) { const p = poser(0.5, 0.88, false); if (p && libre(...p, 0.14)) m.prism({ x: p[0], y: SOL - 0.01, z: p[1], r0: 0.028, r1: 0.04, h: 0.075, n: 5, color: FLEURS[Math.floor(rand() * 4)] }); }
  if (!neige) for (let i = 0, n = 0; i < 12 && n < 2; i++) { const a = rand() * TAU; if (a > Math.PI * 0.3 && a < Math.PI * 0.7) continue; const R = I.r * k(a) * 1.07; OBSTACLES[I.id || I.name].push([Math.cos(a) * R, Math.sin(a) * R]); palmier(m, I.x + Math.cos(a) * R, 0.17, I.z + Math.sin(a) * R, 0.85 + rand() * 0.25, rand); n++; }
}

// ---------- Les repères de chaque île ----------
const LAND = {
  port(m, I, rand, y) {
    const { x, z, r } = I;
    m.box({ x: x - 0.15, y, z: z - 0.2, w: 0.9, d: 0.7, h: 0.5, color: '#e8dcc0' });
    m.roof({ x: x - 0.15, y: y + 0.5, z: z - 0.2, w: 1.15, d: 0.95, h: 0.42, color: '#b5523b' });
    m.box({ x: x - 0.15, y, z: z + 0.16, w: 0.22, d: 0.03, h: 0.32, color: '#6b4a2e' });
    const lx = x + 0.75, lz = z - 0.55; // phare
    m.prism({ x: lx, y, z: lz, r0: 0.26, r1: 0.22, h: 0.45, n: 8, color: '#f2f2ee' });
    m.prism({ x: lx, y: y + 0.45, z: lz, r0: 0.22, r1: 0.19, h: 0.35, n: 8, color: '#c8463a' });
    m.prism({ x: lx, y: y + 0.8, z: lz, r0: 0.19, r1: 0.17, h: 0.3, n: 8, color: '#f2f2ee' });
    m.prism({ x: lx, y: y + 1.1, z: lz, r0: 0.15, h: 0.18, n: 8, color: '#ffd65a' });
    m.prism({ x: lx, y: y + 1.28, z: lz, r0: 0.21, r1: 0, h: 0.22, n: 8, color: '#c8463a' });
    const fx = x + 0.5, fz = z + 0.55; // feu de camp
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; m.prism({ x: fx + Math.cos(a) * 0.2, y: y - 0.02, z: fz + Math.sin(a) * 0.2, r0: 0.07, r1: 0.05, h: 0.07, n: 5, color: '#8a8f93' }); }
    m.prism({ x: fx, y, z: fz, r0: 0.12, r1: 0, h: 0.3, n: 5, color: '#f08a24' });
    m.prism({ x: fx, y, z: fz, r0: 0.06, r1: 0, h: 0.4, n: 4, rot: 0.5, color: '#ffd24a' });
    const d0 = z + r * 0.95, d1 = z + r * 1.8; // ponton
    m.box({ x: x - 0.45, y: 0.22, z: (d0 + d1) / 2, w: 0.45, d: d1 - d0, h: 0.07, color: '#9b6b3f' });
    for (const px of [-0.2, 0.2]) for (const pz of [d0 + 0.35, d1 - 0.06]) m.box({ x: x - 0.45 + px, y: -0.4, z: pz, w: 0.07, d: 0.07, h: 0.68, color: '#6b4a2e' });
  },
  reseau(m, I, rand, y) {
    const { x, z } = I;
    m.box({ x, y, z, w: 1.0, d: 0.75, h: 0.5, color: '#d8dde2' });
    m.box({ x, y: y + 0.5, z, w: 1.1, d: 0.85, h: 0.08, color: '#4a6c8c' });
    m.box({ x: x + 0.2, y, z: z + 0.38, w: 0.24, d: 0.03, h: 0.34, color: '#4a6c8c' });
    m.box({ x: x - 0.22, y: y + 0.2, z: z + 0.38, w: 0.3, d: 0.03, h: 0.16, color: '#9cc7e6' });
    const tops = [];
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * (1.08 + i * 0.21), px = x + Math.cos(a) * 1.12, pz = z + Math.sin(a) * 1.12;
      m.prism({ x: px, y, z: pz, r0: 0.05, h: 1.05, n: 4, color: '#7a5a3a' });
      m.box({ x: px, y: y + 0.95, z: pz, w: 0.32, d: 0.04, h: 0.04, ry: a, color: '#6b4a2e' });
      tops.push([px, y + 0.97, pz]);
    }
    for (let i = 0; i < tops.length - 1; i++) m.seg(tops[i], tops[i + 1], 0.035, i % 2 ? '#e5b31e' : '#2b7bd4');
    m.seg([x, y + 0.6, z - 0.3], tops[2], 0.035, '#2b7bd4');
  },
  windows(m, I, rand, y) {
    const { x, z } = I;
    m.box({ x, y, z, w: 1.0, d: 1.0, h: 0.75, color: '#dfe2e6' });
    for (let i = 0; i < 4; i++) for (const [ox, oz] of [[-0.36 + i * 0.24, 0.45], [-0.36 + i * 0.24, -0.45], [0.45, -0.36 + i * 0.24], [-0.45, -0.36 + i * 0.24]])
      m.box({ x: x + ox, y: y + 0.75, z: z + oz, w: 0.12, d: 0.12, h: 0.12, color: '#d2d6db' });
    for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const tx = x + cx * 0.55, tz = z + cz * 0.55;
      m.prism({ x: tx, y, z: tz, r0: 0.22, r1: 0.2, h: 1.05, n: 8, color: '#e9ecef' });
      m.prism({ x: tx, y: y + 1.05, z: tz, r0: 0.27, r1: 0, h: 0.45, n: 8, color: '#2f6fb5' });
    }
    m.prism({ x, y: y + 0.75, z, r0: 0.28, r1: 0.26, h: 0.55, n: 8, color: '#e9ecef' });
    m.prism({ x, y: y + 1.3, z, r0: 0.34, r1: 0, h: 0.5, n: 8, color: '#2f6fb5' });
    m.box({ x, y, z: z + 0.5, w: 0.26, d: 0.04, h: 0.36, color: '#5a4330' });
  },
  imprimantes(m, I, rand, y) {
    const { x, z } = I;
    m.box({ x: x - 0.1, y, z, w: 1.3, d: 0.8, h: 0.5, color: '#d9b48a' });
    m.gable({ x: x - 0.1, y: y + 0.5, z, w: 1.42, d: 0.95, h: 0.4, color: '#a34a3a' });
    m.box({ x: x + 0.3, y: y + 0.5, z: z - 0.18, w: 0.16, d: 0.16, h: 0.55, color: '#8d6b55' });
    m.box({ x: x - 0.1, y, z: z + 0.41, w: 0.36, d: 0.03, h: 0.34, color: '#6b4a2e' });
    for (let i = 0; i < 3; i++) m.box({ x: x + 0.78, y: y + i * 0.09, z: z + 0.42, w: 0.3, d: 0.22, h: 0.08, color: i % 2 ? '#ffffff' : '#e3e8ee' });
    m.box({ x: x - 0.85, y, z: z + 0.45, w: 0.3, d: 0.3, h: 0.25, color: '#b88a55' });
  },
  telephonie(m, I, rand, y) {
    const { x, z } = I;
    m.box({ x: x + 0.45, y, z: z + 0.2, w: 0.7, d: 0.6, h: 0.42, color: '#e4e0d6' });
    m.box({ x: x + 0.45, y: y + 0.42, z: z + 0.2, w: 0.78, d: 0.68, h: 0.07, color: '#7c8a96' });
    const px = x - 0.3, pz = z - 0.25;
    let yy = y;
    for (const [a, b, c] of [[0.24, 0.17, '#d8dde2'], [0.17, 0.11, '#c8463a'], [0.11, 0.06, '#d8dde2'], [0.06, 0.03, '#c8463a']]) {
      m.prism({ x: px, y: yy, z: pz, r0: a, r1: b, h: 0.5, n: 4, color: c }); yy += 0.5;
    }
    m.prism({ x: px, y: yy, z: pz, r0: 0.06, h: 0.08, n: 6, color: '#ff5a3c' });
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.3; m.box({ x: px + Math.cos(a) * 0.16, y: y + 1.2, z: pz + Math.sin(a) * 0.16, w: 0.06, d: 0.13, h: 0.32, ry: a, color: '#f4f4f2' }); }
    m.prism({ x: px + 0.05, y: y + 0.85, z: pz + 0.22, r0: 0.03, r1: 0.18, h: 0.08, n: 8, color: '#f4f4f2' });
  },
  support(m, I, rand, y) {
    const { x, z } = I;
    const px = x - 0.2, pz = z - 0.1;
    let yy = y;
    for (const [a, b, c] of [[0.3, 0.26, '#f4f4f2'], [0.26, 0.22, '#c8463a'], [0.22, 0.19, '#f4f4f2'], [0.19, 0.16, '#c8463a']]) { m.prism({ x: px, y: yy, z: pz, r0: a, r1: b, h: 0.42, n: 10, color: c }); yy += 0.42; }
    m.prism({ x: px, y: yy, z: pz, r0: 0.24, r1: 0.24, h: 0.05, n: 10, color: '#3d4a55' });
    m.prism({ x: px, y: yy + 0.05, z: pz, r0: 0.13, r1: 0.13, h: 0.2, n: 8, color: '#ffd54a' });
    m.prism({ x: px, y: yy + 0.25, z: pz, r0: 0.17, r1: 0, h: 0.2, n: 8, color: '#c8463a' });
    m.box({ x: x + 0.55, y, z: z + 0.3, w: 0.6, d: 0.5, h: 0.36, color: '#ece6d8' });
    m.gable({ x: x + 0.55, y: y + 0.36, z: z + 0.3, w: 0.68, d: 0.58, h: 0.26, color: '#3f6f9a' });
  },
};

function buildWorld({ portrait, islands, mist }) {
  const m = new Mesh(), hauts = {}, bas = {}, parts = [], bords = []; // parts : où commence chaque île, pour ne dessiner que celles qu'on voit
  // Repères pour ranger la carte debout : les points les plus hauts et les plus bas de chaque île, vus à l'écran.
  // Trois angles, car on voit les îles plus ou moins de haut selon leur place à l'écran.
  const ANGLES = [PITCH_P - FOVY * 0.45, PITCH_P, PITCH_P + FOVY * 0.45];
  const mesurer = (I, id, from) => {
    const extreme = (a, sens) => {
      let best = -Infinity, k = from;
      for (let i = from; i < m.p.length; i += 3) {
        const v = sens * (m.p[i + 1] * Math.cos(a) - m.p[i + 2] * Math.sin(a));
        if (v > best) { best = v; k = i; }
      }
      return [I.x, m.p[k + 1], m.p[k + 2]];
    };
    hauts[id] = ANGLES.map((a) => extreme(a, 1)); bas[id] = ANGLES.map((a) => extreme(a, -1));
  };
  for (const I of islands) {
    const from = m.p.length, decor = DECORS[I.id];
    const rand = rng(hashStr(I.id)), pal = (decor && PAL_DECORS[I.id]) || PAL[I.id] || PAL.port;
    const y = islandBase(m, I, pal, rand);
    if (!decor) LAND[I.id]?.(m, I, rand, y);
    if (decor) m.put(decor, { x: I.x, y: y + 0.06, z: I.z });
    scatterTrees(m, I, pal, rand, y, I.id === 'port' ? 4 : 6, I.id === 'port' || !!decor);
    mesurer(I, I.id, from); parts.push([from / 3, (m.p.length - from) / 3, I]);
  }
  for (const M of mist) {
    const from = m.p.length, rand = rng(hashStr(M.name)), I = { ...M, r: 1.5 };
    const y = islandBase(m, I, PAL.mist, rand);
    scatterTrees(m, I, PAL.mist, rand, y, 4, false);
    mesurer(I, M.name, from); parts.push([from / 3, (m.p.length - from) / 3, I]);
  }
  // Autour des plages : l'eau claire et l'écume. Couleur = (distance au bord, angle, graine).
  const eau = new Mesh(), N = 40;
  for (const I of [...islands, ...mist.map((M) => ({ ...M, r: 1.5 }))]) {
    const debut = eau.p.length / 3; bords.push([debut, N * 18, I]);
    const k = contour(I.id || I.name), g = rng(hashStr(I.id || I.name))(), F = [1.1, 1.26, 1.5, 2.1];
    const P = (i, j) => { const a = (i / N) * TAU, R = I.r * (F[j] - 1 + k(a)); return [[I.x + Math.cos(a) * R, 0, I.z + Math.sin(a) * R], [[0, 0.16, 0.4, 1][j], i / N, g]]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) for (const [u, w, q] of [[[i, j], [i + 1, j], [i + 1, j + 1]], [[i, j], [i + 1, j + 1], [i, j + 1]]]) for (const [pt, c] of [P(...u), P(...w), P(...q)]) { eau.p.push(...pt); eau.c.push(...c); eau.w.push(2); }
  }
  return { mesh: m, eau, hauts, bas, parts, bords };
}

const WATER_CELL = 1.8;
function buildWater() {
  const m = new Mesh(), col = rgb('#2f86ad'), S = WATER_CELL, N = 52, o = -N * S / 2;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x0 = o + i * S, z0 = o + j * S, x1 = x0 + S, z1 = z0 + S;
    m.quad([x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], col, 1);
  }
  return m;
}

function buildBoat() {
  const m = new Mesh();
  m.prism({ y: -0.08, r0: 0.15, r1: 0.27, h: 0.2, n: 8, rot: Math.PI / 8, sz: 2.0, color: '#2f6fb5', top: '#d9ae78' });
  m.prism({ y: 0.12, r0: 0.28, r1: 0.29, h: 0.04, n: 8, rot: Math.PI / 8, sz: 2.0, color: '#f4efe2', top: '#c99a63' });
  m.box({ x: 0, y: 0.15, z: -0.24, w: 0.34, d: 0.1, h: 0.03, color: '#8a5a35' });
  m.prism({ x: 0, y: 0.14, z: 0.16, r0: 0.022, r1: 0.015, h: 0.95, n: 6, color: '#6b4a2e' });
  const v = rgb('#fbf6e8'), v2 = rgb('#1fa37e');
  m.tri([0, 0.3, 0.13], [0, 1.02, 0.15], [0.12, 0.3, -0.32], v); m.tri([0, 0.3, 0.13], [0, 0.52, 0.135], [0.08, 0.3, -0.32], v2);
  m.tri([0, 0.3, 0.19], [0, 0.9, 0.17], [-0.06, 0.24, 0.52], v);
  return m;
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
const buildBouffee = () => { const m = new Mesh(); m.ball({ r: 0.13, n: 7, color: '#ffffff' }); return m; };
// Un drapeau par île commencée (bleu) ou terminée (or) : la progression se voit de loin.
function buildDrapeaux(islands, prog) {
  const m = new Mesh();
  for (const I of islands) {
    const p = prog(I.id); if (!p?.n) continue;
    const a = Math.PI * 0.76, R = I.r * 0.86 * contour(I.id)(a), x = I.x + Math.cos(a) * R, z = I.z + Math.sin(a) * R, fini = p.n >= p.t, H = 1.15, L = 0.62, h = 0.36;
    m.prism({ x, y: SOL - 0.03, z, r0: 0.03, r1: 0.024, h: H, n: 6, color: '#f1ede2' }); m.ball({ x, y: SOL + H, z, r: 0.05, n: 6, color: '#f0b93a' });
    const c1 = rgb(fini ? '#ffc531' : '#2f8fd6'), c2 = rgb(fini ? '#f2a91c' : '#2277b8'), S = 5, y1 = SOL + H - 0.05, y0 = y1 - h;
    const V = (i, y) => [[x + (i / S) * L, y, z], 3 + (i / S) * 0.9];
    for (let i = 0; i < S; i++) for (const t of [[V(i, y0), V(i + 1, y0), V(i + 1, y1)], [V(i, y0), V(i + 1, y1), V(i, y1)]]) for (const [pt, w] of t) { m.p.push(...pt); m.c.push(...(i % 2 ? c1 : c2)); m.w.push(w); }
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

// La lumière vient de la gauche. OMB : où tombe l'ombre d'un point selon sa hauteur (x et z).
const LUM = [-0.55, 0.78, 0.3], OMB = [LUM[0] / LUM[1], LUM[2] / LUM[1]];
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
uniform vec3 uEye; uniform vec3 uFog; uniform vec2 uFogRange; uniform float uTime; uniform float uAlpha;
uniform sampler2D uOmb; uniform vec4 uZone; uniform vec2 uPix;
const vec3 L = vec3(${g3(LUM.map((v) => v / Math.hypot(...LUM)))});
float haut(vec2 uv) { vec4 t = texture2D(uOmb, uv); return (t.r + t.g / 255.0) * 4.0 - 0.5; }
float ombre(vec3 p) {
  vec2 uv = (vec2(p.x - ${OMB[0].toFixed(4)} * p.y, p.z - ${OMB[1].toFixed(4)} * p.y) - uZone.xy) * uZone.zw * 0.5 + 0.5;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return 1.0;
  float y = p.y + 0.05, s = 0.0;
  if (vK > 0.5) return (step(haut(uv + uPix * vec2(-0.7, -0.5)), y) + step(haut(uv + uPix * vec2(0.7, 0.5)), y)) * 0.5; // sur l'eau, deux points suffisent
  s += step(haut(uv + uPix * vec2(-0.9, -0.4)), y); s += step(haut(uv + uPix * vec2(0.9, 0.4)), y);
  s += step(haut(uv + uPix * vec2(-0.4, 0.9)), y); s += step(haut(uv + uPix * vec2(0.4, -0.9)), y);
  return s * 0.25;
}
void main() {
  vec3 toEye = uEye - vW; float loin = length(toEye); vec3 e = toEye / loin;
  float f = clamp((loin - uFogRange.x) / (uFogRange.y - uFogRange.x), 0.0, 1.0);
  float gris = vGris;
  if (vK > 1.5 && vK < 2.5) { // bord de plage : eau claire, puis lignes d'écume qui avancent vers le sable
    float t = vCol.x, a = vCol.y * 6.2832, bruit = 0.035 * sin(a * 7.0 + uTime * 0.7 + vCol.z * 40.0) + 0.025 * sin(a * 13.0 - uTime * 0.5);
    float clair = pow(1.0 - t, 1.45) * 0.86;
    float bord = 1.0 - smoothstep(0.17, 0.235, t + bruit + 0.02 * sin(uTime * 0.9 + vCol.z * 9.0));
    float q = fract(t * 2.6 + bruit * 2.0 + uTime * 0.09 + vCol.z);
    float ligne = smoothstep(0.0, 0.05, q) * (1.0 - smoothstep(0.07, 0.13, q)) * smoothstep(0.95, 0.35, t) * (0.55 + 0.45 * sin(a * 5.0 + vCol.z * 30.0 + uTime * 0.3));
    float mousse = clamp(bord * 0.85 + max(ligne, 0.0) * 0.55, 0.0, 1.0), o = 0.96;
    vec3 c = mix(vec3(0.30, 0.80, 0.78), vec3(1.0, 0.99, 0.96), mousse) * o * gris;
    gl_FragColor = vec4(mix(c, uFog, f), max(clair, mousse) * (1.0 - 0.6 * f)); return;
  }
  if (vK > 3.95 && vK < 4.5) { gl_FragColor = vec4(1.0, 1.0, 1.0, uAlpha * 0.3 * (1.0 - vCol.x)); return; }
  vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
  if (dot(n, e) < 0.0) n = -n;
  vec3 c;
  if (vK > 0.5 && vK < 1.5) { // mer : facettes douces, reflets du soleil
    float d = max(dot(n, L), 0.0), g = sin(vW.x * 0.21 + 1.0) * sin(vW.z * 0.17 + 0.5);
    c = mix(vCol, vec3(0.05, 0.33, 0.56), 0.5 + 0.22 * g) * (0.62 + 0.5 * d); // bleu profond au large, comme autour des îles réalistes
    float ride = sin(vW.x * 2.3 + vW.z * 4.1 + sin(vW.x * 1.7 - uTime * 0.5) * 1.6 + uTime * 0.6) * sin(vW.x * 3.7 - vW.z * 2.2 + sin(vW.z * 2.1) * 1.4 - uTime * 0.45);
    c *= 1.0 + 0.09 * ride;
    vec2 r = vec2(sin(vW.x * 5.1 + uTime * 1.3 + sin(vW.z * 3.3)), cos(vW.z * 5.7 - uTime * 1.1 + sin(vW.x * 2.9)));
    float b = max(dot(normalize(n + vec3(r.x, 0.0, r.y) * 0.16), normalize(L + e)), 0.0); b *= b; b *= b; b *= b; b *= b; b *= b; b *= b;
    c += vec3(1.0, 0.97, 0.88) * b * 0.4;
    c += vec3(0.5, 0.8, 0.9) * smoothstep(1.45, 2.0, r.x + r.y) * 0.075 * (0.5 + 0.5 * sin(vW.x * 0.9 + vW.z * 1.3 + uTime * 0.35));
    c *= (0.72 + 0.28 * ombre(vW)) * gris;
  } else {
    float o = ombre(vW + n * 0.03), d = max(dot(n, L), 0.0) * o;
    // Soleil un peu chaud, ciel bleuté dans les ombres
    c = vCol * (mix(vec3(0.38, 0.44, 0.54), vec3(0.51, 0.57, 0.67), n.y * 0.5 + 0.5) * gris + vec3(0.76, 0.67, 0.53) * d * gris);
  }
  gl_FragColor = vec4(mix(c, uFog, f), uAlpha);
}`;
// La carte des ombres : une seule image par disposition, qui garde la hauteur du premier objet touché par la lumière.
const VS_OMB = `
attribute vec3 aPos; uniform vec4 uZone; varying float vY;
void main() { vY = aPos.y; gl_Position = vec4((aPos.xz - vec2(${OMB[0].toFixed(4)}, ${OMB[1].toFixed(4)}) * aPos.y - uZone.xy) * uZone.zw, 1.0 - (aPos.y + 0.5) * 0.5, 1.0); }`;
const FS_OMB = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying float vY;
void main() { float h = clamp((vY + 0.5) / 4.0, 0.0, 0.999) * 255.0; gl_FragColor = vec4(floor(h) / 255.0, fract(h), 0.0, 1.0); }`;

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
    labels.push({ id: I.id, el: b, p: [I.x + (I.id === 'port' ? 1.15 : 0), 0.1, I.z + I.r * 1.12] }); // couchée : le nom est au pied de l'île, il ne cache rien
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
  const prog = gl && ext ? makeProgram(gl, VS, FS) : null, progOmb = prog && makeProgram(gl, VS_OMB, FS_OMB);
  if (!progOmb) return fallback2D(canvas, labels);

  const loc = {
    aPos: gl.getAttribLocation(prog, 'aPos'), aCol: gl.getAttribLocation(prog, 'aCol'), aWave: gl.getAttribLocation(prog, 'aWave'),
    uVP: gl.getUniformLocation(prog, 'uVP'), uModel: gl.getUniformLocation(prog, 'uModel'), uTime: gl.getUniformLocation(prog, 'uTime'),
    uEye: gl.getUniformLocation(prog, 'uEye'), uFog: gl.getUniformLocation(prog, 'uFog'), uFogRange: gl.getUniformLocation(prog, 'uFogRange'),
    uAlpha: gl.getUniformLocation(prog, 'uAlpha'), uOmb: gl.getUniformLocation(prog, 'uOmb'), uZone: gl.getUniformLocation(prog, 'uZone'), uPix: gl.getUniformLocation(prog, 'uPix'),
  };
  const upload = (m) => {
    const mk = (arr) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW); return b; };
    return { p: mk(m.p), c: mk(m.c), w: mk(m.w), n: m.p.length / 3 };
  };
  // Dessine une fois, vu depuis le soleil, la hauteur de ce qui arrête la lumière.
  function ombres(world, iles) {
    const max = gl.getParameter(gl.MAX_TEXTURE_SIZE), b = [Infinity, -Infinity, Infinity, -Infinity];
    for (const I of iles) { const R = 3.4; b[0] = Math.min(b[0], I.x - R); b[1] = Math.max(b[1], I.x + R + 1.6); b[2] = Math.min(b[2], I.z - R - 1); b[3] = Math.max(b[3], I.z + R); }
    const w = Math.min(max, b[3] - b[2] > (b[1] - b[0]) * 2 ? 1024 : 2048), hh = Math.min(max, b[3] - b[2] > (b[1] - b[0]) * 2 ? 4096 : 2048);
    const z = [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2, 2 / (b[1] - b[0]), 2 / (b[3] - b[2])];
    const tex = gl.createTexture(), fb = gl.createFramebuffer(), prof = gl.createRenderbuffer();
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, hh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindRenderbuffer(gl.RENDERBUFFER, prof); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, hh);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, prof);
    gl.viewport(0, 0, w, hh); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(progOmb); gl.uniform4fv(gl.getUniformLocation(progOmb, 'uZone'), z);
    const a = gl.getAttribLocation(progOmb, 'aPos'); for (let i = 0; i < 3; i++) if (i !== a) gl.disableVertexAttribArray(i);
    gl.bindBuffer(gl.ARRAY_BUFFER, world.p); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, world.n);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteRenderbuffer(prof);
    return { tex, z, pix: [1 / w, 1 / hh] };
  }
  // Deux dispositions : couchée (ordinateur, paysage) et debout. Chacune est construite la première fois qu'on en a besoin.
  const vues = {};
  function vue(portrait) {
    return vues[portrait] ||= (() => {
      const v = { portrait, ...(portrait ? rangerDebout(islands, mist) : rangerCouchee(islands, mist)) };
      const { mesh, eau, hauts, bas, parts, bords } = buildWorld(v), world = upload(mesh);
      return Object.assign(v, { eau: upload(eau), omb: ombres(world, [...v.islands, ...v.mist]), drapeaux: null, byId: Object.fromEntries(v.islands.map((I) => [I.id, I])), world, hauts, bas, parts, bords });
    })();
  }
  let V = vue(innerWidth < innerHeight);
  const water = upload(buildWater()), boatMesh = upload(buildBoat()), sillage = upload(buildSillage()), mouette = upload(buildMouette()), bouffee = upload(buildBouffee());
  let progression = () => null, etatProg = '', vitesse = 0;
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches; // réglage du téléphone « réduire les animations »
  const FOG = rgb('#bfe0ec');

  // ----- Bateau -----
  const dockOf = (id) => {
    const I = V.byId[id], port = V.byId.port;
    if (id === 'port') return [I.x - 0.45 + 0.42, I.z + I.r * 1.62];
    if (V.portrait) return [I.x - Math.sign(I.x) * I.r * 0.9, I.z + I.r * 1.2]; // du côté du chenal
    const l = Math.hypot(I.x, I.z - port.z);
    return [I.x - (I.x / l) * I.r * 1.5, I.z - ((I.z - port.z) / l) * I.r * 1.5];
  };
  const boat = { pos: dockOf('port'), heading: Math.PI, path: [], at: 'port', cb: null, speed: 7, k: 1.35 };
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
  let W = 1, H = 1, yaw = 0, yawTarget = 0, vp = IDENT, eye = [0, 1, 0], dist = 30;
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
    vp = mul(perspective(FOVY, asp, 0.5, 300), lookAt(eye, [tx, 0, tz], [0, 1, 0]));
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
  const sommet = (id) => V.hauts[id].map(project).reduce((a, b) => (a && b ? (b[1] < a[1] ? b : a) : null));
  // Place un objet : position, taille, puis tourné (ry) et penché vers l'arrière (rx).
  const poser = (x, y, z, k = 1, ry = 0, rx = 0) => { const c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rx), f = Math.sin(rx); return [c * k, 0, -d * k, 0, d * f * k, e * k, c * f * k, 0, d * e * k, -f * k, c * e * k, 0, x, y, z, 1]; };
  const FUMEES = [['port', 0.5, 1.0, 0.55, 0.7]];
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
    gl.uniform2f(loc.uFogRange, dist * (V.portrait ? 1.15 : 1.25), dist * (V.portrait ? 2.6 : 2.7));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, V.omb.tex); gl.uniform1i(loc.uOmb, 0); gl.uniform4fv(loc.uZone, V.omb.z); gl.uniform2fv(loc.uPix, V.omb.pix);
    // Debout, l'eau suit la caméra case par case : elle couvre toujours tout l'écran.
    draw(water, V.portrait ? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, Math.round(tz / WATER_CELL) * WATER_CELL, 1] : [2, 0, 0, 0, 0, 1, 0, 0, 0, 0, 2, 0, 0, 0, -10, 1]);
    const c = Math.cos(boat.heading) * boat.k, s = Math.sin(boat.heading) * boat.k, by = 0.04 + Math.sin(ta * 2.2) * 0.04;
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); // l'écume et le sillage sont posés sur l'eau, sous les îles
    draw(V.eau, IDENT, V.bords);
    if (vitesse > 0.02) { gl.uniform1f(loc.uAlpha, vitesse); draw(sillage, [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, boat.pos[0], 0, boat.pos[1], 1]); gl.uniform1f(loc.uAlpha, 1); }
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    draw(V.world, IDENT, V.parts);
    if (V.drapeaux?.n) draw(V.drapeaux, IDENT);
    draw(boatMesh, [c, 0, -s, 0, 0, boat.k, 0, 0, s, 0, c, 0, boat.pos[0], by, boat.pos[1], 1]);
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
