// Carte 3D low-poly de l'archipel, en WebGL pur (aucune bibliothèque à télécharger).
// Facettes plates façon années 90 : la normale de chaque triangle est calculée dans le shader.

import { DECORS, PAL_DECORS } from './decors.js';

const TAU = Math.PI * 2;
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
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

function islandBase(m, I, pal, rand) {
  const { x, z, r } = I;
  m.prism({ x, z, y: -0.7, r0: r * 1.28, r1: r * 1.14, h: 0.92, n: 10, color: pal.sand, jit: 0.14, rand });
  m.prism({ x, z, y: 0.2, r0: r, r1: r * 0.88, h: 0.42, n: 9, color: pal.cliff, top: pal.grass, jit: 0.16, rand, cap: 0.18 });
  for (let i = 0; i < 3; i++) {
    const a = rand() * TAU;
    m.prism({ x: x + Math.cos(a) * r * 1.12, y: 0.12, z: z + Math.sin(a) * r * 1.12, r0: 0.2, r1: 0.1, h: 0.16, n: 5, jit: 0.5, rand, color: '#9aa0a4' });
  }
  return 0.62;
}

function tree(m, x, y, z, s, pal, rand) {
  const rot = rand() * TAU;
  m.box({ x, y, z, w: 0.1 * s, d: 0.1 * s, h: 0.24 * s, color: '#7a5230' });
  m.prism({ x, y: y + 0.18 * s, z, r0: 0.3 * s, r1: 0, h: 0.5 * s, n: 5, rot, color: pal.tree[0] });
  m.prism({ x, y: y + 0.45 * s, z, r0: 0.22 * s, r1: 0, h: 0.42 * s, n: 5, rot: rot + 0.6, color: pal.tree[1] });
}

function scatterTrees(m, I, pal, rand, y, count, avoidFront) {
  const placed = [];
  for (let tries = 0; tries < 60 && placed.length < count; tries++) {
    const a = rand() * TAU;
    if (avoidFront && a > Math.PI * 0.2 && a < Math.PI * 0.8) continue;
    const rad = I.r * (0.58 + 0.27 * rand());
    const px = I.x + Math.cos(a) * rad, pz = I.z + Math.sin(a) * rad;
    if (placed.some(([qx, qz]) => Math.hypot(px - qx, pz - qz) < 0.45)) continue;
    placed.push([px, pz]);
    tree(m, px, y + 0.02, pz, 0.8 + rand() * 0.45, pal, rand);
  }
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
  const m = new Mesh(), hauts = {}, bas = {};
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
    const from = m.p.length, decor = (portrait || I.order >= 15) && DECORS[I.id];
    const rand = rng(hashStr(I.id)), pal = (decor && PAL_DECORS[I.id]) || PAL[I.id] || PAL.port;
    const y = islandBase(m, I, pal, rand);
    LAND[I.id]?.(m, I, rand, y);
    if (decor) m.put(decor, { x: I.x, y: y + 0.06, z: I.z });
    scatterTrees(m, I, pal, rand, y, I.id === 'port' ? 3 : 5, I.id === 'port' || !!decor);
    mesurer(I, I.id, from);
  }
  for (const M of mist) {
    const from = m.p.length, rand = rng(hashStr(M.name)), I = { ...M, r: 1.5 };
    const y = islandBase(m, I, PAL.mist, rand);
    scatterTrees(m, I, PAL.mist, rand, y, 4, false);
    mesurer(I, M.name, from);
  }
  return { mesh: m, hauts, bas };
}

const WATER_CELL = 2.25;
function buildWater() {
  const m = new Mesh(), col = rgb('#3f8fb0'), S = WATER_CELL, N = 40, o = -N * S / 2;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x0 = o + i * S, z0 = o + j * S, x1 = x0 + S, z1 = z0 + S;
    m.quad([x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], col, 1);
  }
  return m;
}

function buildBoat() {
  const m = new Mesh();
  m.prism({ y: -0.06, r0: 0.15, r1: 0.25, h: 0.2, n: 6, rot: Math.PI / 2, sz: 2.0, color: '#8a5a35', top: '#c49a6c' });
  m.box({ x: 0, y: 0.14, z: 0.02, w: 0.04, d: 0.04, h: 0.7, color: '#6b4a2e' });
  m.tri([0, 0.26, 0.05], [0, 0.8, 0.05], [0, 0.26, 0.42], rgb('#f6f1e4'));
  m.tri([0, 0.84, 0.03], [0, 0.74, 0.03], [0, 0.79, -0.15], rgb('#c8463a'));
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

const VS = `
attribute vec3 aPos; attribute vec3 aCol; attribute float aWave;
uniform mat4 uVP; uniform mat4 uModel; uniform float uTime;
varying vec3 vCol; varying vec3 vW;
void main() {
  vec4 w = uModel * vec4(aPos, 1.0);
  if (aWave > 0.5) w.y += sin(w.x * 0.7 + uTime * 1.1) * 0.07 + cos(w.z * 0.55 + uTime * 0.8) * 0.06;
  vW = w.xyz; vCol = aCol;
  gl_Position = uVP * w;
}`;
const FS = `
#extension GL_OES_standard_derivatives : enable
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vCol; varying vec3 vW;
uniform vec3 uEye; uniform vec3 uFog; uniform vec2 uFogRange;
void main() {
  vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
  vec3 toEye = uEye - vW;
  if (dot(n, toEye) < 0.0) n = -n;
  float d = max(dot(n, normalize(vec3(-0.45, 0.85, 0.35))), 0.0);
  vec3 c = vCol * (0.45 + 0.65 * d);
  float f = clamp((length(toEye) - uFogRange.x) / (uFogRange.y - uFogRange.x), 0.0, 1.0);
  gl_FragColor = vec4(mix(c, uFog, f), 1.0);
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

// ---------- La carte ----------
export function createMap(canvas, labelsEl, { islands, mist, onPick }) {
  const labels = [];
  let glisse = false;
  for (const I of islands) {
    const b = document.createElement('button');
    b.className = 'isl' + (I.id === 'port' ? ' port' : '');
    b.innerHTML = `<b>${I.label}</b>${I.nick ? `<small>${I.nick}</small>` : ''}`;
    b.style.order = I.id === 'port' ? 0 : I.order ?? 999;
    // Une étiquette qu'on a fait glisser n'ouvre pas l'île (detail = 0 : clavier ou lecteur d'écran).
    b.addEventListener('click', (e) => { if (!glisse || e.detail === 0) onPick(I.id); });
    labelsEl.append(b);
    labels.push({ id: I.id, el: b, p: [I.x, I.labelY ?? 2.3, I.z] });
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
  const prog = gl && ext ? makeProgram(gl) : null;
  if (!prog) return fallback2D(canvas, labels);

  const loc = {
    aPos: gl.getAttribLocation(prog, 'aPos'), aCol: gl.getAttribLocation(prog, 'aCol'), aWave: gl.getAttribLocation(prog, 'aWave'),
    uVP: gl.getUniformLocation(prog, 'uVP'), uModel: gl.getUniformLocation(prog, 'uModel'), uTime: gl.getUniformLocation(prog, 'uTime'),
    uEye: gl.getUniformLocation(prog, 'uEye'), uFog: gl.getUniformLocation(prog, 'uFog'), uFogRange: gl.getUniformLocation(prog, 'uFogRange'),
  };
  const upload = (m) => {
    const mk = (arr) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW); return b; };
    return { p: mk(m.p), c: mk(m.c), w: mk(m.w), n: m.p.length / 3 };
  };
  // Deux dispositions : couchée (ordinateur, paysage) et debout. Chacune est construite la première fois qu'on en a besoin.
  const vues = {};
  function vue(portrait) {
    return vues[portrait] ||= (() => {
      const v = { portrait, ...(portrait ? rangerDebout(islands, mist) : { islands, mist }) };
      const { mesh, hauts, bas } = buildWorld(v);
      return Object.assign(v, { byId: Object.fromEntries(v.islands.map((I) => [I.id, I])), world: upload(mesh), hauts, bas });
    })();
  }
  let V = vue(innerWidth < innerHeight);
  const water = upload(buildWater()), boatMesh = upload(buildBoat());
  const FOG = rgb('#b4d8e8');

  // ----- Bateau -----
  const dockOf = (id) => {
    const I = V.byId[id], port = V.byId.port;
    if (id === 'port') return [I.x - 0.45 + 0.42, I.z + I.r * 1.62];
    if (V.portrait) return [I.x - Math.sign(I.x) * I.r * 0.9, I.z + I.r * 1.2]; // du côté du chenal
    const l = Math.hypot(I.x, I.z - port.z);
    return [I.x - (I.x / l) * I.r * 1.5, I.z - ((I.z - port.z) / l) * I.r * 1.5];
  };
  const boat = { pos: dockOf('port'), heading: Math.PI, path: [], at: 'port', cb: null, speed: 7 };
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
    if (V.portrait) { // longue traversée : le bateau accélère, et la carte le suit
      let l = 0, p = boat.pos;
      for (const q of boat.path) { l += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; }
      boat.speed = Math.max(7, l / 2.4); suivre = true; elan = 0; ancre = null;
    }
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
  let W = 1, H = 1, yaw = 0, yawTarget = 0, vp = IDENT, eye = [0, 1, 0], dist = 30;
  // Debout : tz = l'endroit de la carte placé au milieu de l'écran (plus petit = plus haut dans l'archipel).
  let tz = 0, elan = 0, suivre = false, viser = 'port', ancre = 'port', zone = { top: 50, bottom: 400 };
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    mesurerZone();
    for (const L of labels) L.w = L.h = 0;
    if (V.portrait !== W < H) { // le téléphone a été tourné : l'autre disposition, le bateau reste à la même île
      const f = boat.cb;
      V = vue(W < H); yaw = yawTarget = 0; elan = 0; suivre = false; viser = boat.at;
      boat.pos = dockOf(boat.at); boat.path = []; boat.cb = null; f?.();
    }
  }
  function setCam(d, tz, pitch) {
    const asp = W / H;
    eye = [Math.sin(yaw) * Math.cos(pitch) * d, Math.sin(pitch) * d, tz + Math.cos(yaw) * Math.cos(pitch) * d];
    vp = mul(perspective(FOVY, asp, 0.5, 300), lookAt(eye, [0, 0, tz], [0, 1, 0]));
  }
  // L'endroit libre entre la barre du haut et le panneau du bas.
  function mesurerZone() {
    const bar = document.querySelector('.topbar')?.getBoundingClientRect(), card = document.querySelector('#port-card')?.getBoundingClientRect();
    if (bar?.height) zone.top = bar.bottom + 4;
    if (card?.height) zone.bottom = card.top - 4;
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
  let avance = 0, avCible = 0;
  const bornerAv = (a) => Math.max(0, Math.min(Math.max(0, -Math.min(...V.islands.map((I) => I.z)) - 7), a));
  function camera(dt) {
    const asp = W / H, t = Math.tan(FOVY / 2);
    if (V.portrait) {
      yaw = yawTarget = 0;
      dist = DEMI_LARGEUR / (t * asp);
      defiler(dt);
      setCam(dist, tz, PITCH_P);
    } else {
      dist = Math.max(10.6 / (t * asp), 10.4 / t * 0.9) * (islands.length > 17 ? 1.25 : 1); // plus d'îles : on recule un peu
      // Couchée aussi, la carte avance (molette, ou glisser de haut en bas) pour montrer les îles du fond.
      if (boat.path.length && V.byId[boat.at]) avCible = bornerAv(-V.byId[boat.at].z - 7);
      avance += (avCible - avance) * Math.min(1, dt * 7);
      setCam(dist, -0.6 - avance, 0.95);
    }
  }
  function project(p) {
    const x = p[0], y = p[1], z = p[2], m = vp;
    const cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (cw <= 0) return null;
    return [((cx / cw + 1) / 2) * W, ((1 - cy / cw) / 2) * H];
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
    down = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: yawTarget, av: avCible, tz, moved: arret, surCarte, traces: [[e.timeStamp, tz]] };
  }
  canvas.addEventListener('pointerdown', (e) => { appuyer(e, true); canvas.setPointerCapture?.(e.pointerId); });
  labelsEl.addEventListener('pointerdown', (e) => { if (V.portrait) appuyer(e, false); else glisse = false; });
  const auSol = (y) => (Math.sin(PITCH_P) * dist) / Math.tan(angle(y));
  addEventListener('pointermove', (e) => {
    if (!down || e.pointerId !== down.id) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!V.portrait) {
      if (Math.hypot(dx, dy) > 8) down.moved = glisse = true;
      if (down.moved) { yawTarget = Math.max(-0.8, Math.min(0.8, down.yaw - dx * 0.005)); avCible = bornerAv(down.av + dy * 0.03); }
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
  const molette = (e) => { e.preventDefault(); if (!V.portrait) avCible = bornerAv(avCible - e.deltaY * (e.deltaMode ? 0.4 : 0.012)); else { suivre = false; ancre = null; elan = 0; tz = borner(tz + e.deltaY * (e.deltaMode ? 0.6 : 0.02)); } };
  canvas.addEventListener('wheel', molette, { passive: false });
  labelsEl.addEventListener('wheel', molette, { passive: false });
  addEventListener('resize', resize);

  // ----- Rendu -----
  function draw(mesh, model) {
    gl.uniformMatrix4fv(loc.uModel, false, model);
    for (const [buf, a, size] of [[mesh.p, loc.aPos, 3], [mesh.c, loc.aCol, 3], [mesh.w, loc.aWave, 1]]) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, size, gl.FLOAT, false, 0, 0);
    }
    gl.drawArrays(gl.TRIANGLES, 0, mesh.n);
  }
  const sommet = (id) => V.hauts[id].map(project).reduce((a, b) => (a && b ? (b[1] < a[1] ? b : a) : null));
  let active = true, raf = 0, last = 0;
  function frame(ms) {
    if (!active) { raf = 0; return; }
    raf = requestAnimationFrame(frame);
    const t = ms / 1000, dt = Math.min(0.05, last ? t - last : 0); last = t;
    if (canvas.width !== Math.round(W * Math.min(devicePixelRatio || 1, 2)) || W !== (canvas.clientWidth || innerWidth)) resize();
    yaw += (yawTarget - yaw) * Math.min(1, dt * 6);
    stepBoat(dt);
    camera(dt);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(FOG[0], FOG[1], FOG[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(prog);
    gl.uniformMatrix4fv(loc.uVP, false, vp);
    gl.uniform1f(loc.uTime, t);
    gl.uniform3fv(loc.uEye, eye);
    gl.uniform3fv(loc.uFog, FOG);
    gl.uniform2f(loc.uFogRange, dist * (V.portrait ? 1.15 : 0.95), dist * (V.portrait ? 2.6 : 1.6));
    draw(V.world, IDENT);
    // Debout, l'eau suit la caméra case par case : elle couvre toujours tout l'écran.
    draw(water, V.portrait ? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, Math.round(tz / WATER_CELL) * WATER_CELL, 1] : IDENT);
    const c = Math.cos(boat.heading), s = Math.sin(boat.heading), by = 0.04 + Math.sin(t * 2.2) * 0.04;
    draw(boatMesh, [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, boat.pos[0], by, boat.pos[1], 1]);
    for (const L of labels) {
      const p = V.portrait ? sommet(L.id) : project(L.p);
      let vis = p && p[0] > -60 && p[0] < W + 60 && p[1] > 0 && p[1] < H + 40;
      if (V.portrait && p) { // juste au-dessus de l'île, et effacée avant de toucher la barre du haut ou le panneau du bas
        p[1] -= 2;
        const net = Math.min(1, (p[1] - hauteur(L) - zone.top) / 10, (zone.bottom - p[1]) / 10);
        vis = net > 0; L.el.style.opacity = vis ? net.toFixed(2) : 0;
      } else L.el.style.opacity = '';
      L.el.style.visibility = vis ? 'visible' : 'hidden';
      if (vis) { const hw = (L.w ||= L.el.offsetWidth) / 2, x = Math.max(hw + 4, Math.min(W - hw - 4, p[0])); L.el.style.transform = `translate3d(${(x - hw).toFixed(1)}px, ${p[1].toFixed(1)}px, 0) translate(0, -100%)`; }
    }
  }
  resize();
  raf = requestAnimationFrame(frame);

  return {
    sailTo,
    // À l'ouverture : la carte debout se place sur cette île, et le bateau y attend déjà.
    ouvrirSur(id) { if (V.portrait && V.byId[id]) { boat.at = id; boat.pos = dockOf(id); boat.path = []; ancre = id; } mesurerZone(); },
    setActive(on) { active = on; if (on && !raf) { last = 0; raf = requestAnimationFrame(frame); } },
  };
}

function makeProgram(gl) {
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
  return { sailTo(id, cb) { cb?.(); }, setActive() {}, ouvrirSur() {} };
}
