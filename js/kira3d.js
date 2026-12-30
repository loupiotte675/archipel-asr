// Kira en 3D : un corps articulé (hanches, genoux, épaules, coudes, tête) et ses comportements sur la carte.
// Aucune dépendance à WebGL ici : map3d.js donne la fabrique de formes, puis dessine chaque morceau avec sa matrice.
const PEAU = '#eab892', BRUN = '#3b2318', BRUN2 = '#4d2f20', HAUT = '#1a8093', NOIR = '#23262d', CHAUSSURE = '#f2f2ee';

export function morceaux(Mesh) {
  const f = (dessin) => { const m = new Mesh(); dessin(m); return m; };
  return {
    // Repère : les hanches
    corps: f((c) => {
      c.prism({ y: -0.05, r0: 0.115, r1: 0.128, h: 0.08, n: 9, sz: 0.74, color: NOIR }); c.prism({ y: 0.03, r0: 0.128, r1: 0.108, h: 0.09, n: 9, sz: 0.72, color: NOIR });
      c.prism({ y: 0.12, r0: 0.106, r1: 0.112, h: 0.05, n: 9, sz: 0.7, color: PEAU });
      c.prism({ y: 0.165, r0: 0.116, r1: 0.15, h: 0.14, n: 9, sz: 0.72, color: HAUT }); c.prism({ y: 0.305, r0: 0.15, r1: 0.075, h: 0.075, n: 9, sz: 0.72, color: HAUT });
      c.prism({ y: 0.37, r0: 0.042, h: 0.09, n: 7, color: PEAU });
    }),
    // Repère : la base du cou
    tete: f((c) => {
      c.ball({ y: 0.155, z: 0.012, r: 0.125, sy: 1.16, n: 12, color: PEAU });
      c.ball({ y: 0.19, z: -0.024, r: 0.142, sy: 1.04, n: 12, color: BRUN });
      for (const s of [-1, 1]) {
        c.put((t) => t.prism({ r0: 0.024, r1: 0.05, h: 0.3, n: 6, color: BRUN2 }), { x: s * 0.118, y: -0.05, z: 0.02, rz: s * 0.05 });
        c.ball({ x: s * 0.046, y: 0.165, z: 0.13, r: 0.017, n: 7, color: '#ffffff' }); c.ball({ x: s * 0.046, y: 0.164, z: 0.139, r: 0.012, n: 6, color: '#2a1b14' });
        c.box({ x: s * 0.047, y: 0.192, z: 0.128, w: 0.044, d: 0.012, h: 0.008, color: BRUN });
      }
      c.prism({ y: 0.118, z: 0.137, r0: 0.014, r1: 0.006, h: 0.035, n: 5, color: '#dfa67f' }); c.box({ y: 0.088, z: 0.124, w: 0.056, d: 0.016, h: 0.014, color: '#c2504a' });
    }),
    // La longueur des cheveux, qui balance dans le dos
    cheveux: f((c) => { c.prism({ y: -0.36, z: -0.02, r0: 0.075, r1: 0.135, h: 0.36, n: 9, sz: 0.46, color: BRUN }); c.prism({ y: -0.42, z: -0.02, r0: 0.03, r1: 0.075, h: 0.06, n: 9, sz: 0.46, color: BRUN2 }); }),
    bras: f((c) => { c.prism({ y: -0.1, r0: 0.037, r1: 0.046, h: 0.12, n: 7, color: HAUT }); c.prism({ y: -0.18, r0: 0.029, r1: 0.034, h: 0.09, n: 7, color: PEAU }); }),
    avant: f((c) => { c.ball({ r: 0.03, n: 6, color: PEAU }); c.prism({ y: -0.16, r0: 0.022, r1: 0.029, h: 0.16, n: 7, color: PEAU }); c.ball({ y: -0.185, r: 0.033, sy: 1.25, n: 7, color: PEAU }); }),
    cuisse: f((c) => c.prism({ y: -0.26, r0: 0.05, r1: 0.068, h: 0.28, n: 8, color: NOIR })),
    mollet: f((c) => { c.ball({ r: 0.05, n: 7, color: NOIR }); c.prism({ y: -0.19, r0: 0.034, r1: 0.05, h: 0.19, n: 8, color: NOIR }); c.prism({ y: -0.215, r0: 0.03, h: 0.04, n: 7, color: PEAU }); c.box({ y: -0.26, z: 0.03, w: 0.085, d: 0.17, h: 0.055, color: CHAUSSURE }); }),
    ombre: f((c) => c.prism({ y: 0, r0: 0.2, r1: 0.2, h: 0.002, n: 14, color: '#123021' })),
  };
}

const R = (rx, ry, rz) => { // tournée (rx), penchée de côté (rz), puis orientée (ry)
  const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz);
  return [c * e, f, -d * e, -c * f * a + d * b, e * a, d * f * a + c * b, c * f * b + d * a, -e * b, -d * f * b + c * a];
};
export const os = (x, y, z, rx = 0, ry = 0, rz = 0, k = 1) => { const m = R(rx, ry, rz).map((v) => v * k); return [m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, x, y, z, 1]; };
const HANCHE = 0.52;

// Le squelette dans une pose donnée : liste de [morceau, matrice]
export function squelette(mul, base, p) {
  const l = [], corps = mul(base, os(0, HANCHE + p.haut, 0, p.penche, p.torsion, p.roulis)), tete = mul(corps, os(0, 0.425, 0, p.tx, p.ty, p.tz));
  l.push(['corps', corps], ['tete', tete], ['cheveux', mul(tete, os(0, 0.2, -0.105, p.cheveux, 0, p.cheveuxZ))]);
  for (const [i, s] of [[0, -1], [1, 1]]) {
    const b = p.bras[i], j = p.jambes[i];
    const ep = mul(corps, os(s * 0.152, 0.335, 0, b[0], 0, s * b[1])); l.push(['bras', ep], ['avant', mul(ep, os(0, -0.18, 0, b[2], 0, s * (b[3] || 0)))]);
    const ha = mul(base, os(s * 0.062, HANCHE + p.haut, 0, j[0], 0, s * 0.02)); l.push(['cuisse', ha], ['mollet', mul(ha, os(0, -0.26, 0, j[1]))]);
  }
  return l;
}

const tourne = (a, b, k) => a + ((((b - a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - Math.PI) * k;
const doux = (x) => x * x * (3 - 2 * x), hasard = (a, b) => a + Math.random() * (b - a);
const POSES = ['regarde', 'hanches', 'etire', 'regarde', 'salue', 'hanches'];
const mele = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => mele(v ?? 0, b[i] ?? 0, k)) : a + (b - a) * k);

// monde : { bateau() → { x, y, z, ry, k, route }, promenade() → { cle, points: [[x, y, z]…], k } ou null }
export function creerKira(monde) {
  const K = { ou: 'bateau', x: 0, y: 0, z: 0, ry: 0, k: 1, saut: null, vers: null, i: 0, pas: 0, marche: 0, geste: 'regarde', fin: 0, attend: 0, pose: null, signe: 0, fete: 0, t: 0 };
  const sauter = (t, ou, but) => { K.saut = { t0: t, d: 0.62, de: [K.x, K.y, K.z, K.k], but }; K.ou = ou; K.vers = null; };
  function avancer(t, dt) {
    const B = monde.bateau(), P = B.route ? null : monde.promenade();
    if (!K.pose) { K.x = B.x; K.y = B.y; K.z = B.z; K.k = B.k; K.ry = B.ry; }
    if (K.ou !== 'bateau' && (!P || P.cle !== K.ou)) { // on repart : elle remonte à bord
      if (Math.hypot(K.x - B.x, K.z - B.z) > 6) { K.ou = 'bateau'; K.saut = null; } else sauter(t, 'bateau', () => { const b = monde.bateau(); return [b.x, b.y, b.z, b.k]; });
      K.attend = t + 1.4;
    } else if (K.ou === 'bateau' && P && !K.saut) {
      if (!K.attend) K.attend = t + 0.5;
      if (t > K.attend) { K.i = P.depart || 0; const p = P.points[K.i]; sauter(t, P.cle, () => [...p, P.k]); K.fin = t + 2.2; K.geste = 'regarde'; }
    }
    if (B.route) K.attend = 0;
    let cap = null; const occupe = t < K.signe || t < K.fete;
    if (K.saut) {
      const q = Math.min(1, (t - K.saut.t0) / K.saut.d), b = K.saut.but(), a = K.saut.de, e = doux(q);
      K.x = a[0] + (b[0] - a[0]) * e; K.z = a[2] + (b[2] - a[2]) * e; K.y = a[1] + (b[1] - a[1]) * e + Math.sin(q * Math.PI) * 0.42; K.k = a[3] + (b[3] - a[3]) * e;
      if (q < 0.7 && Math.hypot(b[0] - a[0], b[2] - a[2]) > 0.05) cap = Math.atan2(b[0] - a[0], b[2] - a[2]);
      if (q >= 1) K.saut = null;
    } else if (K.ou === 'bateau') { K.x = B.x; K.y = B.y; K.z = B.z; K.k = B.k; cap = B.route ? B.ry : 0; }
    else if (K.vers != null && !occupe) {
      const b = P.points[K.vers], dx = b[0] - K.x, dz = b[2] - K.z, d = Math.hypot(dx, dz), v = 0.5 * K.k * dt;
      cap = Math.atan2(dx, dz);
      if (d <= v) { K.i = K.vers; K.vers = null; K.fin = t + hasard(2.4, 5.5); K.geste = POSES[Math.floor(Math.random() * POSES.length)]; if (K.geste === 'salue') K.signe = t + 2.4; }
      else { K.x += (dx / d) * v; K.z += (dz / d) * v; K.y += (b[1] - K.y) * Math.min(1, v / d); K.pas += dt * 7.2; }
    } else { cap = K.regard ?? 0; if (!occupe && t > K.fin && P.points.length > 1) { const vois = P.liens ? P.liens[K.i] : P.points.map((_, i) => i).filter((i) => Math.abs(i - K.i) === 1); K.vers = vois[Math.floor(Math.random() * vois.length)]; } }
    if (cap != null) K.ry = tourne(K.ry, occupe && !K.saut ? 0 : cap, Math.min(1, dt * 7));
    const enMarche = K.vers != null && !K.saut && !occupe; K.marche += ((enMarche ? 1 : 0) - K.marche) * Math.min(1, dt * 7);
    const but = pose(t, B); K.pose = K.pose ? melePose(K.pose, but, Math.min(1, dt * 11)) : but; K.t = t;
  }
  const melePose = (a, b, k) => Object.fromEntries(Object.keys(b).map((c) => [c, mele(a[c], b[c], k)]));
  function pose(t, B) {
    const souffle = Math.sin(t * 1.9), lent = Math.sin(t * 0.6);
    // Au repos : elle respire, passe d'une jambe à l'autre, tourne un peu la tête.
    const p = { haut: -0.004 + souffle * 0.004, penche: 0.01 + souffle * 0.012, torsion: lent * 0.06, roulis: lent * 0.03, tx: -0.04 + Math.sin(t * 0.9) * 0.05, ty: Math.sin(t * 0.47) * 0.28, tz: lent * 0.05, cheveux: 0.05 + souffle * 0.03, cheveuxZ: -lent * 0.05,
      bras: [[0.04 + souffle * 0.03, 0.13, -0.22, 0], [0.04 - souffle * 0.03, 0.13, -0.22, 0]], jambes: [[-0.03, 0.05], [0.03, 0.02]] };
    if (K.saut) {
      const q = Math.min(1, (t - K.saut.t0) / K.saut.d), air = Math.sin(q * Math.PI);
      p.jambes = [[-0.95 * air, 1.0 * air], [0.35 * air, 0.7 * air]]; p.bras = [[-0.5, 0.35 + 1.0 * air, -0.5, 0], [-0.5, 0.35 + 1.0 * air, -0.5, 0]]; p.penche = 0.14 * air; p.cheveux = 0.5 * air; p.ty = 0; p.haut = q > 0.85 || q < 0.12 ? -0.045 : 0;
      return p;
    }
    if (t < K.fete) { // la joie : petits sauts, bras en l'air
      const s = Math.abs(Math.sin(t * 5.6));
      p.haut = s * 0.2 - 0.03; p.jambes = [[-0.5 * s, 0.9 * s], [-0.3 * s, 0.85 * s]]; p.bras = [[0, 2.55 + Math.sin(t * 11) * 0.22, 0, 0.2], [0, 2.55 - Math.sin(t * 11) * 0.22, 0, 0.2]]; p.tx = -0.16; p.ty = 0; p.cheveux = 0.3 * s; return p;
    }
    if (K.marche > 0.25) {
      const a = Math.sin(K.pas), c = Math.cos(K.pas), g = 0.52;
      p.jambes = [[-a * g, 0.1 + Math.max(0, c) * 0.85], [a * g, 0.1 + Math.max(0, -c) * 0.85]];
      p.bras = [[a * 0.5, 0.1, -0.42, 0], [-a * 0.5, 0.1, -0.42, 0]];
      p.haut = Math.abs(c) * 0.022 - 0.028; p.penche = 0.05; p.torsion = a * 0.1; p.roulis = c * 0.035; p.ty = -a * 0.08 + Math.sin(t * 0.7) * 0.15; p.tx = 0; p.cheveux = 0.1 + Math.abs(a) * 0.08; p.cheveuxZ = -c * 0.12;
    } else if (K.ou === 'bateau') {
      p.jambes = [[-0.1, 0.16], [0.14, 0.12]]; p.roulis = Math.sin(t * 2.2) * 0.045;
      if (B.route) { p.bras = [[-1.15, 0.12, -0.3, 0], [-0.1, 0.5, -1.0, -0.6]]; p.penche = 0.09; p.cheveux = 0.55 + Math.sin(t * 7) * 0.12; p.ty = Math.sin(t * 1.1) * 0.2; }
    } else if (K.geste === 'hanches') { p.bras = [[0.25, 0.75, -0.35, -1.5], [0.25, 0.75, -0.35, -1.5]]; p.roulis = 0.06; p.jambes = [[-0.02, 0.02], [-0.14, 0.2]]; }
    else if (K.geste === 'etire') { const q = Math.max(0, Math.sin(Math.min(Math.PI, Math.max(0, K.fin - t) * 1.1))); p.bras = [[0, 0.15 + 2.6 * q, -0.1, 0.3 * q], [0, 0.15 + 2.6 * q, -0.1, 0.3 * q]]; p.penche = -0.13 * q; p.tx = -0.2 * q; p.haut += 0.02 * q; }
    else if (K.geste === 'regarde') { p.ty = Math.sin(t * 1.1) * 0.75; p.torsion = Math.sin(t * 1.1) * 0.2; }
    if (t < K.signe) { p.bras[1] = [0, 2.35, 0, 0.35 + Math.sin(t * 9.5) * 0.42]; p.ty = 0; p.tz = -0.1; p.tx = -0.06; }
    return p;
  }
  return {
    K, avancer,
    saluer(t, joie) { K.signe = t + (joie ? 5 : 3.5); if (joie) K.fete = t + 2.6; },
  };
}
