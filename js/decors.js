// Les décors 3D des îles ouvertes après les premières (carte du téléphone tenu debout).
// Chaque décor est dessiné autour de (0, 0, 0) : +x à droite, +z vers le joueur, y = 0 au niveau de l'herbe.
// Il tient dans un rayon d'environ 1,25. La carte est vue de haut : ce sont les dessus qu'on voit le mieux.

const TAU = Math.PI * 2;
const HALF = Math.PI / 2;

// Couleurs du sol quand l'île n'a pas les couleurs du Port.
export const PAL_DECORS = {

  poste: { sand: '#e8d49a', cliff: '#b18a5c', grass: '#86b75c', tree: ['#3a7f38', '#4b9545'] },
  m365: { sand: '#eadcae', cliff: '#a99476', grass: '#7dba74', tree: ['#2f7f55', '#3e9766'] },
  virt: { sand: '#dfd0a4', cliff: '#8f8778', grass: '#8dae66', tree: ['#3c7a3c', '#4d8f49'] },
  ps: { sand: '#e6d6a4', cliff: '#8d8272', grass: '#6fae6a', tree: ['#2a6f4a', '#37865a'] },
  winsrv: { sand: '#e0d6b4', cliff: '#8b8f92', grass: '#7fb069', tree: ['#2d7643', '#3a8d4f'] },
  linux: { sand: '#d3e8f1', cliff: '#9cc6da', grass: '#f3f8fb', tree: ['#4d8a78', '#e9f3f6'] },
  securite: { sand: '#ecd59a', cliff: '#b48452', grass: '#93b45a', tree: ['#55802f', '#69973b'] },
  sauvegarde: { sand: '#f1dc9c', cliff: '#bf935a', grass: '#82b957', tree: ['#2f8540', '#41a04f'] },
  hack: { sand: '#e9c98a', cliff: '#7d6a5a', grass: '#6a9a58', tree: ['#2c6b3c', '#3a8049'] },
  cloud: { sand: '#eedfb0', cliff: '#9aa6ae', grass: '#8cc3a0', tree: ['#2f7f6a', '#43977f'] },
  cisco: { sand: '#e9d3a6', cliff: '#8f6f55', grass: '#86b58c', tree: ['#2f7f63', '#4f9f6a'] },
  metier: { sand: '#ecd8a6', cliff: '#9a7f5e', grass: '#8fb56a', tree: ['#3c7a3c', '#5c9a4a'] },
  api: { sand: '#ecdcb0', cliff: '#6d7f8c', grass: '#86b87c', tree: ['#2f7f5a', '#55a06a'] },
  projet: { sand: '#efdcae', cliff: '#9a7f62', grass: '#8fbf6a', tree: ['#3f8a45', '#5fa85a'] },
  ia: { sand: '#efe0bd', cliff: '#6f7f95', grass: '#7fb79a', tree: ['#2f7d72', '#4a9c8c'] },
  parc: { sand: '#ecdcb4', cliff: '#86705c', grass: '#93b06a', tree: ['#4a7f3f', '#6b9e55'] },
  soc: { sand: '#e3d8c0', cliff: '#5d6470', grass: '#6f9c86', tree: ['#2f6b5c', '#4a8a72'] },
  stock: { sand: '#ead8b0', cliff: '#7f7466', grass: '#7fae7a', tree: ['#3b7d4f', '#5c9c5a'] },
  sql: { sand: '#f0dcae', cliff: '#957a5c', grass: '#9dbb7d', tree: ['#3d8a55', '#6aa84f'] },
  autom: { sand: '#ecd9a6', cliff: '#8a7a6a', grass: '#8fb07a', tree: ['#3f8a4a', '#5aa35a'] },
  docker: { sand: '#e6d6a8', cliff: '#7f8b94', grass: '#a9b0a4', tree: ['#2f7a4a', '#3e9159'] },
  supervision: { sand: '#e3d8b2', cliff: '#96897a', grass: '#79b064', tree: ['#2f7540', '#3e8c4e'] },
};

const box = (m, x, y, z, w, h, d, color, ry = 0) => m.box({ x, y, z, w, h, d, color, ry });

function nuage(m, x, y, z, s) {
  for (const [dx, dy, dz, r, c] of [[0, 0.08, 0, 0.42, '#ffffff'], [-0.42, 0, 0.05, 0.3, '#eef5fa'], [0.42, 0, 0.03, 0.33, '#f5f9fc'], [0.16, 0, 0.27, 0.28, '#ffffff'], [-0.18, 0.02, -0.22, 0.28, '#e6f0f7']])
    m.ball({ x: x + dx * s, y: y + dy * s, z: z + dz * s, r: r * s, sy: 0.72, n: 8, color: c });
}

function engrenage(m, r, ep, color, moyeu) {
  m.prism({ r0: r, h: ep, n: 14, color });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; box(m, Math.cos(a) * r * 1.08, 0, Math.sin(a) * r * 1.08, r * 0.34, ep, r * 0.3, color, a); }
  m.prism({ y: ep, r0: r * 0.62, h: 0.03, n: 12, color: moyeu });
  m.prism({ y: ep + 0.03, r0: r * 0.22, h: 0.05, n: 8, color: '#39434c' });
}

function pingouin(m) {
  for (const s of [-1, 1]) box(m, s * 0.11, 0, 0.1, 0.15, 0.06, 0.24, '#f39a2b');
  m.ball({ y: 0.38, r: 0.29, sy: 1.25, n: 9, color: '#27313b' });
  m.ball({ y: 0.36, z: 0.09, r: 0.235, sy: 1.25, n: 9, color: '#ffffff' });
  for (const s of [-1, 1]) m.put((t) => t.ball({ r: 0.09, sy: 2.6, n: 6, color: '#1d262e' }), { x: s * 0.29, y: 0.42, z: 0.03, rz: s * 0.35 });
  m.ball({ y: 0.83, r: 0.21, n: 9, color: '#27313b' });
  for (const s of [-1, 1]) { m.ball({ x: s * 0.085, y: 0.86, z: 0.145, r: 0.075, n: 6, color: '#ffffff' }); m.ball({ x: s * 0.085, y: 0.885, z: 0.195, r: 0.034, n: 5, color: '#11171c' }); }
  m.put((t) => t.prism({ r0: 0.075, r1: 0, h: 0.17, n: 5, color: '#f39a2b' }), { y: 0.79, z: 0.17, rx: HALF });
}

function coffre(m) {
  const bois = '#9a5f2e', fer = '#e0b13c';
  box(m, 0, 0, 0, 1.15, 0.5, 0.72, bois);
  for (const x of [-0.42, 0.42]) box(m, x, 0, 0, 0.12, 0.52, 0.75, fer);
  // Le trésor qui dépasse
  box(m, 0, 0.48, 0, 1.0, 0.06, 0.58, '#5b3517');
  for (const [x, z, r, c] of [[-0.28, 0.02, 0.2, '#ffd34d'], [0.02, 0.05, 0.24, '#ffc72e'], [0.3, 0, 0.2, '#ffd34d'], [0.12, 0.17, 0.12, '#fff0a8']]) m.ball({ x, y: 0.55, z, r, sy: 0.75, n: 7, color: c });
  m.ball({ x: -0.12, y: 0.72, z: 0.1, r: 0.08, n: 5, color: '#e0464a' }); m.ball({ x: 0.3, y: 0.7, z: 0.1, r: 0.08, n: 5, color: '#2f9fd8' });
  // Couvercle ouvert vers l'arrière
  m.put((t) => {
    box(t, 0, 0, 0, 1.15, 0.6, 0.14, bois); box(t, 0, 0.08, 0.08, 0.95, 0.44, 0.03, '#6e4220');
    for (const x of [-0.42, 0.42]) box(t, x, 0, 0, 0.12, 0.62, 0.2, fer);
  }, { y: 0.48, z: -0.36, rx: -0.45 });
  box(m, 0, 0.26, 0.37, 0.2, 0.22, 0.06, fer); box(m, 0, 0.31, 0.4, 0.06, 0.1, 0.03, '#4a3413');
}

export const DECORS = {
  // Téléphonie : un grand téléphone de bureau, combiné à gauche, écran allumé, et une antenne derrière
  telephonie(m) {
    m.put((t) => {
      box(t, 0, 0, 0, 1.9, 0.2, 1.5, '#262e35'); box(t, 0, 0.2, 0, 1.82, 0.05, 1.42, '#3d4953');
      box(t, 0.28, 0.25, -0.4, 1.12, 0.05, 0.5, '#10161a'); box(t, 0.28, 0.29, -0.4, 1.0, 0.03, 0.4, '#a9e0ff'); box(t, 0.28, 0.315, -0.53, 1.0, 0.02, 0.12, '#2f8fd6'); box(t, 0.1, 0.315, -0.34, 0.5, 0.02, 0.05, '#2c5f7d');
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) box(t, 0.02 + c * 0.24, 0.25, 0.0 + r * 0.17, 0.17, 0.06, 0.11, '#eef3f6');
      box(t, 0.76, 0.25, 0.02, 0.2, 0.06, 0.12, '#2fb765'); box(t, 0.76, 0.25, 0.22, 0.2, 0.06, 0.12, '#d9483b');
      box(t, -0.66, 0.25, 0, 0.36, 0.08, 1.3, '#171d21'); box(t, -0.66, 0.33, 0, 0.26, 0.13, 0.8, '#46535e');
      for (const z of [-0.5, 0.5]) t.prism({ x: -0.66, y: 0.3, z, r0: 0.2, r1: 0.19, h: 0.18, n: 12, color: '#57656f' });
      t.ball({ x: 0.88, y: 0.28, z: -0.6, r: 0.06, n: 6, color: '#ff5a4d' });
    }, { x: 0.05, y: 0.12, z: 0.18, rx: 0.22 });
    m.prism({ x: 0.95, z: -0.85, r0: 0.07, r1: 0.03, h: 1.5, n: 6, color: '#c8463a' }); m.ball({ x: 0.95, y: 1.55, z: -0.85, r: 0.08, n: 7, color: '#ffffff' });
    for (const [y, l] of [[0.8, 0.5], [1.1, 0.36], [1.35, 0.22]]) box(m, 0.95, y, -0.85, l, 0.04, 0.04, '#f0ece2');
  },
  // Imprimantes : un grand copieur, vitre et chargeur dessus, bacs à papier, feuille qui sort
  imprimantes(m) {
    box(m, 0, 0, -0.1, 1.45, 0.75, 1.05, '#e9edf0'); box(m, 0, 0.75, -0.1, 1.45, 0.06, 1.05, '#5b6872');
    for (let i = 0; i < 3; i++) { box(m, 0, 0.08 + i * 0.22, 0.43, 1.3, 0.17, 0.03, '#d3dade'); box(m, 0, 0.17 + i * 0.22, 0.46, 0.42, 0.04, 0.02, '#76838d'); }
    box(m, -0.12, 0.95, -0.2, 1.2, 0.2, 0.85, '#f4f6f7'); box(m, -0.12, 0.81, -0.2, 1.05, 0.14, 0.7, '#39444c'); box(m, -0.12, 0.88, 0.18, 0.62, 0.02, 0.36, '#ffffff');
    box(m, -0.12, 1.15, -0.2, 1.24, 0.04, 0.88, '#8c99a3'); m.put((t) => { box(t, 0, 0, 0, 0.7, 0.03, 0.5, '#ffffff'); }, { x: -0.2, y: 1.24, z: -0.35, rx: 0.3 });
    m.put((t) => { box(t, 0, 0, 0, 0.42, 0.05, 0.34, '#1d252b'); box(t, 0, 0.04, 0, 0.34, 0.02, 0.25, '#67c7f5'); }, { x: 0.62, y: 0.98, z: 0.32, rx: 0.55 }); m.ball({ x: 0.62, y: 0.86, z: 0.46, r: 0.05, n: 6, color: '#35c46a' });
    for (const [x, c] of [[-1.0, '#2b7bd4'], [-1.0, '#e0529c'], [-1.0, '#f2c230']].map(([x, c], i) => [x, c, i])) { const i = ['#2b7bd4', '#e0529c', '#f2c230'].indexOf(c); m.prism({ x, y: 0, z: -0.45 + i * 0.36, r0: 0.12, h: 0.42, n: 10, color: c, top: '#f4f6f7' }); }
    box(m, 1.0, 0, -0.35, 0.36, 0.18, 0.5, '#c99c63'); box(m, 1.0, 0.18, -0.35, 0.3, 0.1, 0.42, '#ffffff');
  },
  // L'établi : un grand plan de travail, ses outils au mur, un PC en préparation
  poste(m) {
    for (const x of [-0.85, 0.85]) for (const z of [-0.4, 0.35]) box(m, x, 0, z, 0.15, 0.58, 0.15, '#8a5a30');
    box(m, 0, 0.16, 0, 1.7, 0.07, 0.7, '#a9713d');
    box(m, 0, 0.56, 0, 2.05, 0.13, 1.05, '#d59a58'); box(m, 0, 0.57, 0.54, 2.05, 0.1, 0.04, '#b97d40');
    m.put((t) => { // panneau à outils
      box(t, 0, 0, 0, 2.0, 0.85, 0.08, '#2f6f8f');
      box(t, -0.75, 0.2, 0.06, 0.08, 0.36, 0.04, '#e2b04a'); box(t, -0.75, 0.54, 0.07, 0.3, 0.14, 0.06, '#e8edf0'); // marteau
      box(t, -0.35, 0.36, 0.06, 0.07, 0.3, 0.04, '#dfe6ea'); box(t, -0.35, 0.16, 0.06, 0.12, 0.24, 0.05, '#d8473c'); // tournevis
      box(t, 0.05, 0.18, 0.06, 0.09, 0.42, 0.04, '#dfe6ea'); for (const s of [-1, 1]) box(t, 0.05 + s * 0.07, 0.56, 0.06, 0.08, 0.14, 0.05, '#dfe6ea'); // clé
      box(t, 0.6, 0.42, 0.06, 0.56, 0.18, 0.04, '#dfe6ea'); box(t, 0.84, 0.36, 0.07, 0.16, 0.28, 0.05, '#e2873a'); // scie
    }, { y: 0.68, z: -0.5, rx: -0.42 });
    m.put((t) => { box(t, 0, 0, 0, 0.62, 0.42, 0.05, '#2b333b'); box(t, 0, 0.04, 0.03, 0.54, 0.34, 0.02, '#58b7f0'); box(t, -0.1, 0.22, 0.045, 0.22, 0.07, 0.02, '#ffffff'); }, { x: -0.1, y: 0.7, z: 0.02, rx: -0.55 });
    box(m, -0.1, 0.69, 0.27, 0.62, 0.04, 0.3, '#39434c'); box(m, -0.1, 0.72, 0.25, 0.52, 0.02, 0.18, '#c9d2d8');
    box(m, 0.72, 0.69, 0.24, 0.3, 0.12, 0.22, '#2f6fb5'); box(m, 0.72, 0.8, 0.16, 0.34, 0.16, 0.08, '#4b8fd6'); box(m, 0.72, 0.8, 0.34, 0.34, 0.16, 0.08, '#4b8fd6'); // étau
    m.prism({ x: -0.72, y: 0.69, z: 0.22, r0: 0.11, h: 0.17, n: 8, color: '#f2f2ee', top: '#6b4326' }); // café
    box(m, 0.55, 0, 0.95, 0.56, 0.28, 0.3, '#cf4236'); box(m, 0.55, 0.28, 0.95, 0.3, 0.09, 0.07, '#39434c'); // caisse à outils
  },
  // Les nuages : ils flottent au-dessus d'une boîte aux lettres
  m365(m) {
    nuage(m, -0.15, 1.1, -0.45, 1.3); nuage(m, 0.78, 0.92, 0.1, 0.85); nuage(m, -0.88, 0.78, 0.22, 0.75);
    box(m, 0.02, 0, 0.72, 0.13, 0.4, 0.13, '#7a5230');
    box(m, 0.02, 0.38, 0.66, 0.42, 0.24, 0.6, '#2f7fd0'); m.gable({ x: 0.02, y: 0.62, z: 0.66, w: 0.6, d: 0.42, h: 0.14, ry: HALF, color: '#4d9ae6' });
    box(m, 0.27, 0.5, 0.7, 0.04, 0.32, 0.06, '#d8473c'); box(m, 0.27, 0.74, 0.78, 0.04, 0.1, 0.2, '#d8473c');
    m.put((t) => { // la lettre qui s'envole
      box(t, 0, 0, 0, 0.62, 0.42, 0.05, '#fffdf5');
      t.tri([-0.3, 0.41, 0.04], [0.3, 0.41, 0.04], [0, 0.16, 0.04], [0.95, 0.66, 0.24]);
    }, { x: -0.52, y: 0.5, z: 0.92, rx: -0.75, rz: 0.2 });
  },
  // Les machines : une grosse machine qui en fait tourner trois petites
  virt(m) {
    box(m, 0, 0, -0.1, 1.75, 0.68, 0.95, '#5d6f80'); box(m, 0, 0.68, -0.1, 1.85, 0.08, 1.05, '#8496a6');
    for (const [x, c, cc] of [[-0.56, '#35a5e0', '#8ed4f7'], [0, '#f0a433', '#ffd58c'], [0.56, '#55b45c', '#a5e0a6']]) {
      box(m, x, 0.76, -0.12, 0.46, 0.42, 0.46, c); box(m, x, 1.18, -0.12, 0.34, 0.03, 0.34, cc);
      m.put((t) => box(t, 0, 0, 0, 0.32, 0.22, 0.03, '#ffffff'), { x, y: 0.86, z: 0.115 });
    }
    m.put((t) => engrenage(t, 0.34, 0.1, '#e3b23c', '#f3cf74'), { x: -0.5, y: 0.36, z: 0.42, rx: HALF - 0.35 });
    m.put((t) => engrenage(t, 0.24, 0.1, '#d9694a', '#f09a7f'), { x: 0.13, y: 0.3, z: 0.45, rx: HALF - 0.35 });
    box(m, 0.62, 0.22, 0.39, 0.36, 0.3, 0.04, '#26313b'); for (let i = 0; i < 3; i++) box(m, 0.52 + i * 0.1, 0.3, 0.42, 0.06, 0.13, 0.02, ['#5fe08a', '#5fe08a', '#ffc940'][i]);
    for (const x of [-0.72, 0.72]) { m.prism({ x, y: 0.7, z: -0.5, r0: 0.12, r1: 0.1, h: 0.75, n: 8, color: '#c7d0d7', top: '#39434c' }); m.prism({ x, y: 1.25, z: -0.5, r0: 0.125, h: 0.1, n: 8, color: '#d8473c' }); }
  },
  // Les commandes : un terminal géant et son clavier
  ps(m) {
    box(m, 0, 0, -0.42, 0.9, 0.22, 0.5, '#4a5661');
    m.put((t) => {
      box(t, 0, 0, 0, 2.0, 1.3, 0.16, '#d5dce2'); box(t, 0, 0.09, 0.09, 1.82, 1.12, 0.03, '#123a6b');
      box(t, 0, 1.08, 0.11, 1.82, 0.13, 0.03, '#2f6fb5'); for (let i = 0; i < 3; i++) box(t, 0.6 + i * 0.12, 1.11, 0.13, 0.07, 0.07, 0.02, ['#ffffff', '#ffffff', '#ff6b5c'][i]);
      t.put((u) => box(u, 0, 0, 0, 0.11, 0.42, 0.04, '#ffffff'), { x: -0.72, y: 0.9, z: 0.12, rz: -Math.PI + 0.86 }); // le chevron >
      t.put((u) => box(u, 0, 0, 0, 0.11, 0.42, 0.04, '#ffffff'), { x: -0.72, y: 0.36, z: 0.12, rz: -0.86 });
      box(t, 0.02, 0.36, 0.12, 0.42, 0.1, 0.04, '#ffd64a');
      box(t, 0.35, 0.8, 0.12, 0.7, 0.06, 0.03, '#7fb8ee'); box(t, 0.24, 0.64, 0.12, 0.48, 0.06, 0.03, '#7fe0a0');
    }, { y: 0.24, z: -0.2, rx: -0.6 });
    m.put((t) => {
      box(t, 0, 0, 0, 1.75, 0.13, 0.62, '#39434c');
      for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) { if (r === 2 && i > 1 && i < 6) continue; box(t, -0.735 + i * 0.21, 0.13, -0.19 + r * 0.19, 0.17, 0.06, 0.15, r === 0 && i === 0 ? '#ff7a5c' : '#eef2f5'); }
      box(t, 0, 0.13, 0.19, 0.8, 0.06, 0.15, '#eef2f5'); box(t, 0.735, 0.14, 0.095, 0.17, 0.07, 0.34, '#4b9ae0');
    }, { y: 0.16, z: 0.78, rx: 0.16 });
  },
  // Les serveurs : trois baies, leurs voyants, leurs ventilateurs
  winsrv(m) {
    box(m, 0, 0.02, 0, 2.15, 0.16, 1.25, '#b9c2c9');
    [[-0.68, 1.15], [0, 1.37], [0.68, 1.15]].forEach(([x, h], k) => {
      box(m, x, 0.18, -0.1, 0.6, h, 0.8, '#2b3742'); box(m, x, 0.18 + h, -0.1, 0.64, 0.06, 0.84, '#465664');
      m.prism({ x, y: 0.24 + h, z: -0.12, r0: 0.21, h: 0.04, n: 10, color: '#90a2b1', top: '#1d262e' });
      for (let i = 0; i < 2; i++) box(m, x, 0.27 + h, -0.12, 0.36, 0.03, 0.07, '#90a2b1', i * HALF + 0.5);
      const n = k === 1 ? 6 : 5;
      for (let i = 0; i < n; i++) {
        const y = 0.27 + i * 0.22;
        box(m, x, y, 0.31, 0.52, 0.16, 0.05, '#6d8191'); box(m, x - 0.1, y + 0.05, 0.34, 0.26, 0.06, 0.02, '#37a6ea');
        box(m, x + 0.13, y + 0.05, 0.345, 0.06, 0.07, 0.02, '#6cf09a'); box(m, x + 0.21, y + 0.05, 0.345, 0.06, 0.07, 0.02, (i + k) % 3 ? '#6cf09a' : '#ffc940');
      }
    });
    m.seg([-0.68, 0.24, 0.5], [0.68, 0.24, 0.5], 0.06, '#2b7bd4'); m.seg([-0.5, 0.24, 0.57], [0.85, 0.24, 0.57], 0.06, '#e5b31e');
  },
  // Les pingouins : trois manchots de la banquise et leur igloo
  linux(m) {
    m.ball({ x: -0.5, y: 0.02, z: -0.5, r: 0.68, sy: 0.95, n: 10, color: '#dcedf6' });
    m.put((t) => { t.prism({ r0: 0.31, h: 0.36, n: 8, color: '#c5dfec', top: '#2c4a5e' }); }, { x: -0.38, y: 0.18, z: -0.02, rx: HALF, ry: -0.15 });
    m.put(pingouin, { x: 0.52, y: 0.04, z: -0.12, s: 1.3, ry: 0.15 });
    m.put(pingouin, { x: 0.05, y: 0, z: 0.6, s: 0.88, ry: -0.2 });
    m.put(pingouin, { x: -0.68, y: -0.02, z: 0.55, s: 0.66, ry: 0.35 });
    m.prism({ x: 0.85, y: -0.05, z: 0.72, r0: 0.3, r1: 0.27, h: 0.15, n: 8, color: '#ffffff', top: '#4aa6cc' });
  },
  // Les remparts : une enceinte à six tours, un bouclier au milieu
  securite(m) {
    const R = 1.08, P = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * TAU; return [Math.cos(a) * R, Math.sin(a) * R * 0.92]; });
    m.prism({ y: -0.02, r0: 1.0, h: 0.16, n: 6, color: '#d8bd86' });
    P.forEach(([x, z], i) => {
      const [x2, z2] = P[(i + 1) % 6], ry = Math.atan2(z2 - z, x2 - x), L = Math.hypot(x2 - x, z2 - z);
      box(m, (x + x2) / 2, 0, (z + z2) / 2, L, 0.5, 0.2, '#d6ab6c', ry);
      for (let k = 1; k < 5; k++) box(m, x + (x2 - x) * k / 5, 0.5, z + (z2 - z) * k / 5, 0.12, 0.13, 0.22, '#e8c78f', ry);
      m.prism({ x, y: -0.05, z, r0: 0.27, r1: 0.23, h: 0.85, n: 8, color: '#c99a5b' });
      m.prism({ x, y: 0.8, z, r0: 0.29, h: 0.09, n: 8, color: '#eacb95', top: '#b98a4e' });
      for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + 0.3; box(m, x + Math.cos(a) * 0.23, 0.89, z + Math.sin(a) * 0.23, 0.11, 0.12, 0.11, '#eacb95', a); }
    });
    box(m, 0, 0, R * 0.8, 0.42, 0.62, 0.3, '#e0b97c'); box(m, 0, 0, R * 0.8 + 0.15, 0.28, 0.44, 0.04, '#6b4326');
    m.put((t) => { // le bouclier
      const S = (k, z, c) => { const p = [[-0.5, 0.95], [0, 1.08], [0.5, 0.95], [0.46, 0.42], [0, 0], [-0.46, 0.42]].map(([a, b]) => [a * k, 0.55 + (b - 0.55) * k, z]); for (let i = 0; i < 6; i++) t.tri(p[i], p[(i + 1) % 6], [0, 0.6, z + 0.09 * k], c); };
      S(1, 0, [0.97, 0.95, 0.88]); S(0.82, 0.05, [0.16, 0.46, 0.76]);
      t.put((u) => box(u, 0, 0, 0, 0.12, 0.3, 0.05, '#ffffff'), { x: -0.04, y: 0.42, z: 0.14, rz: 0.8 }); t.put((u) => box(u, 0, 0, 0, 0.12, 0.52, 0.05, '#ffffff'), { x: -0.06, y: 0.42, z: 0.14, rz: -0.6 }); // coché
      box(t, 0, 0, -0.06, 0.3, 0.6, 0.1, '#8a5a30');
    }, { y: 0.35, z: 0.12, rx: -0.55, s: 1.05 });
    box(m, P[4][0], 0.85, P[4][1], 0.05, 0.75, 0.05, '#6b4326'); m.tri([P[4][0], 1.6, P[4][1]], [P[4][0], 1.25, P[4][1]], [P[4][0] - 0.45, 1.42, P[4][1] + 0.05], [0.85, 0.28, 0.24]);
  },
  // Les coffres : un coffre au trésor ouvert et un coffre-fort
  sauvegarde(m) {
    m.put(coffre, { x: -0.38, y: 0.02, z: 0.38, s: 1.1, ry: 0.12 });
    m.put((t) => {
      box(t, 0, 0, 0, 0.95, 1.0, 0.7, '#5f7282'); box(t, 0, 1.0, 0, 1.0, 0.06, 0.75, '#8b9dab');
      box(t, 0, 0.1, 0.36, 0.78, 0.8, 0.05, '#a9b8c3');
      t.put((u) => { u.prism({ r0: 0.2, h: 0.06, n: 12, color: '#e0b13c' }); for (let i = 0; i < 3; i++) box(u, 0, 0.06, 0, 0.46, 0.05, 0.06, '#39434c', (i / 3) * Math.PI); }, { x: 0.02, y: 0.54, z: 0.39, rx: HALF });
    }, { x: 0.45, y: 0, z: -0.55, s: 1.12, ry: -0.12, rx: -0.1 });
    for (const [x, z, h] of [[0.72, 0.5, 0.2], [0.98, 0.3, 0.13], [0.62, 0.8, 0.1]]) for (let i = 0; i < h / 0.045; i++) m.prism({ x: x + (i % 2) * 0.02, y: 0.04 + i * 0.05, z, r0: 0.13, h: 0.045, n: 9, color: i % 2 ? '#e8ae22' : '#ffd34d' });
  },
  // La tour de contrôle : la vigie vitrée, son radar, la piste et un avion
  supervision(m) {
    m.put((t) => {
      box(t, 0, 0, 0, 2.2, 0.2, 0.62, '#56626d');
      for (let i = 0; i < 5; i++) box(t, -0.84 + i * 0.42, 0.2, 0, 0.22, 0.02, 0.07, '#ffffff');
    }, { x: 0.02, y: 0.02, z: 0.72 });
    m.put((t) => { // avion
      t.put((u) => u.prism({ r0: 0.12, r1: 0.09, h: 0.8, n: 7, color: '#ffffff' }), { x: -0.4, rz: -HALF });
      t.put((u) => u.prism({ r0: 0.12, r1: 0, h: 0.16, n: 7, color: '#d8473c' }), { x: -0.4, rz: HALF });
      box(t, -0.02, -0.02, 0, 0.22, 0.05, 1.0, '#4b9ae0'); box(t, 0.35, 0, 0, 0.13, 0.04, 0.42, '#4b9ae0'); box(t, 0.36, 0.05, 0, 0.14, 0.24, 0.05, '#d8473c');
    }, { x: 0.5, y: 0.42, z: 0.72, ry: -0.25, s: 0.85 });
    box(m, 0.55, 0, -0.35, 0.8, 0.42, 0.55, '#e4e0d6'); box(m, 0.55, 0.42, -0.35, 0.88, 0.07, 0.63, '#7c8a96'); // salle radar
    m.prism({ x: 0.6, y: 0.49, z: -0.35, r0: 0.05, h: 0.2, n: 6, color: '#5f6d78' });
    m.put((t) => { t.prism({ r0: 0.07, r1: 0.32, h: 0.15, n: 10, color: '#f4f4f2', top: '#c9d5de', cap: -0.11 }); box(t, 0, 0.05, 0, 0.04, 0.24, 0.04, '#d8473c'); }, { x: 0.6, y: 0.68, z: -0.33, rx: 0.6, rz: -0.35 });
    const x = -0.42, z = -0.28;
    m.prism({ x, z, r0: 0.34, r1: 0.23, h: 1.3, n: 8, color: '#eef1f3' }); m.prism({ x, y: 0.55, z, r0: 0.31, r1: 0.285, h: 0.2, n: 8, color: '#d8473c' });
    m.prism({ x, y: 1.3, z, r0: 0.3, r1: 0.52, h: 0.14, n: 8, color: '#8b9dab' });
    m.prism({ x, y: 1.44, z, r0: 0.47, r1: 0.58, h: 0.34, n: 8, color: '#3fa3d8' });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; m.put((t) => box(t, 0, 0, 0, 0.05, 0.36, 0.05, '#ffffff'), { x: x + Math.cos(a) * 0.5, y: 1.44, z: z + Math.sin(a) * 0.5, rz: -Math.cos(a) * 0.3, rx: Math.sin(a) * 0.3 }); }
    m.prism({ x, y: 1.78, z, r0: 0.64, r1: 0.56, h: 0.09, n: 8, color: '#f4f6f7', top: '#d8473c' });
    m.prism({ x, y: 1.87, z, r0: 0.2, h: 0.1, n: 8, color: '#f4f6f7' });
    m.prism({ x, y: 1.95, z, r0: 0.04, h: 0.42, n: 5, color: '#5f6d78' }); m.ball({ x, y: 2.4, z, r: 0.08, n: 6, color: '#ff5a3c' });
  },
  // Les pirates : un bateau échoué à voile noire, un baril, une longue-vue et la croix du trésor
  hack(m) {
    const bois = '#8a5427', clair = '#c08a4c', noir = '#1f262c';
    m.put((t) => { // le bateau, vu de trois quarts
      t.prism({ y: 0, r0: 0.3, r1: 0.42, h: 0.34, n: 8, rot: Math.PI / 8, sz: 2.35, color: bois, top: clair });
      t.prism({ y: 0.34, r0: 0.44, r1: 0.44, h: 0.06, n: 8, rot: Math.PI / 8, sz: 2.3, color: '#e0b13c', top: clair });
      box(t, 0, 0.36, -0.68, 0.6, 0.26, 0.42, bois); box(t, 0, 0.62, -0.68, 0.66, 0.05, 0.48, '#e0b13c'); // château arrière
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box(t, s * 0.4, 0.18, -0.3 + i * 0.3, 0.12, 0.1, 0.12, noir); // canons
      t.put((u) => u.prism({ r0: 0.04, r1: 0.02, h: 0.5, n: 5, color: '#6b4326' }), { y: 0.4, z: 0.85, rx: 1.1 }); // beaupré
      box(t, 0, 0.36, 0.05, 0.08, 0.66, 0.08, '#6b4326');
      t.put((u) => { // la voile noire et sa tête de mort, penchées vers le ciel pour être vues de haut
        box(u, 0, 0, 0, 1.25, 0.86, 0.05, noir); box(u, 0, 0.86, 0, 1.35, 0.06, 0.08, '#6b4326');
        u.ball({ y: 0.5, z: 0.06, r: 0.22, n: 9, color: '#f7f4ea' }); box(u, 0, 0.2, 0.05, 0.2, 0.14, 0.12, '#f7f4ea');
        for (const s of [-1, 1]) { u.ball({ x: s * 0.085, y: 0.5, z: 0.25, r: 0.062, n: 6, color: noir }); u.put((q) => box(q, 0, -0.42, 0, 0.07, 0.84, 0.05, '#f7f4ea'), { y: 0.36, z: 0.03, rz: s * 1.05 }); }
      }, { y: 0.78, z: 0.16, rx: -0.6 });
    }, { x: -0.1, y: 0.02, z: -0.12, ry: 0.5, s: 1.08 });
    for (const s of [-1, 1]) box(m, 0.74, 0.03, 0.68, 0.56, 0.05, 0.13, '#e23a2e', s * 0.78); // la croix du trésor
    m.prism({ x: -0.82, y: 0, z: 0.72, r0: 0.17, r1: 0.17, h: 0.36, n: 9, color: '#9a5f2e', top: '#6e4220' }); // baril
    for (const y of [0.07, 0.24]) m.prism({ x: -0.82, y, z: 0.72, r0: 0.18, h: 0.045, n: 9, color: '#59636b' });
  },
  // Le cloud : un dirigeable amarré à son mât, une nacelle, et des caisses de matériel
  cloud(m) {
    m.put((t) => {
      t.ball({ y: 0, z: 0, r: 0.46, sy: 1, n: 12, color: '#f4f7fa' });
      for (const [z, r, c] of [[-0.42, 0.42, '#2f7fd0'], [0.42, 0.42, '#2f7fd0'], [-0.78, 0.3, '#f4f7fa'], [0.78, 0.3, '#f4f7fa'], [1.0, 0.16, '#2f7fd0']]) t.ball({ z, r, n: 11, color: c });
      box(t, 0, -0.62, 0.05, 0.26, 0.2, 0.62, '#39434c'); box(t, 0, -0.55, 0.05, 0.28, 0.08, 0.5, '#bfe4f7');
      box(t, 0, -0.32, -0.98, 0.05, 0.72, 0.32, '#e2603a'); box(t, 0, -0.03, -0.98, 0.78, 0.05, 0.32, '#e2603a');
    }, { x: -0.05, y: 1.22, z: -0.12, ry: 0.55, s: 1.02 });
    m.prism({ x: 0.72, y: 0, z: 0.55, r0: 0.09, r1: 0.05, h: 1.1, n: 6, color: '#8a5427' }); m.ball({ x: 0.72, y: 1.12, z: 0.55, r: 0.08, n: 6, color: '#e0b13c' });
    box(m, -0.72, 0, 0.62, 0.36, 0.3, 0.36, '#c08a4c', 0.2); box(m, -0.36, 0, 0.82, 0.28, 0.22, 0.28, '#2f7fd0', -0.3); box(m, -0.7, 0.3, 0.6, 0.24, 0.2, 0.24, '#a86f3a', 0.5);
  },
  // Docker : un quai avec des conteneurs empilés et un portique de levage
  docker(m) {
    const cont = (x, y, z, c, ry = 0) => m.put((t) => { box(t, 0, 0, 0, 0.84, 0.32, 0.36, c); for (const k of [-0.3, -0.1, 0.1, 0.3]) box(t, k, 0.02, 0.185, 0.05, 0.28, 0.02, '#f2f4f6'); box(t, 0, 0.32, 0, 0.8, 0.02, 0.32, c); }, { x, y, z, ry });
    cont(-0.42, 0, 0.35, '#2f7fd0'); cont(0.5, 0, 0.35, '#e2603a'); cont(-0.42, 0, 0.78, '#3a9a5c'); cont(0.5, 0, 0.78, '#e0b13c');
    cont(-0.42, 0.34, 0.35, '#e0b13c'); cont(-0.42, 0.34, 0.78, '#e2603a'); cont(0.42, 0.34, 0.4, '#2f7fd0', 0.12);
    for (const s of [-1, 1]) for (const z of [-0.75, -0.2]) box(m, s * 0.95, 0, z, 0.09, 1.25, 0.09, '#d8342c');
    for (const z of [-0.75, -0.2]) box(m, 0, 1.22, z, 2.1, 0.12, 0.1, '#d8342c');
    box(m, 0.15, 1.18, -0.48, 0.34, 0.16, 0.6, '#f4c430'); box(m, 0.15, 0.72, -0.48, 0.03, 0.48, 0.03, '#39434c'); cont(0.15, 0.4, -0.48, '#7a5aa8');
  },
  // Automatisation : trois engrenages dressés et un bras de robot
  autom(m) {
    const roue = (x, y, z, r, n, c, ep = 0.2) => { m.put((t) => { t.prism({ r0: r * 0.8, r1: r * 0.8, h: ep, n: 14, color: c }); t.prism({ y: ep, r0: r * 0.45, r1: r * 0.45, h: 0.04, n: 12, color: '#f2f4f6' }); t.prism({ y: ep, r0: r * 0.16, r1: r * 0.16, h: 0.12, n: 8, color: '#39434c' }); for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; t.put((d) => box(d, 0, 0, 0, r * 0.3, ep, r * 0.24, c), { x: Math.cos(a) * r * 0.86, z: Math.sin(a) * r * 0.86, ry: -a }); } }, { x, y, z, rx: Math.PI / 2 }); };
    box(m, -0.2, 0, -0.1, 1.7, 0.12, 0.5, '#5a6670'); roue(-0.5, 0.72, -0.2, 0.62, 10, '#e0872f'); roue(0.42, 0.98, -0.2, 0.42, 8, '#2f7fd0'); roue(0.45, 0.34, -0.2, 0.3, 7, '#3a9a5c');
    m.put((t) => { t.prism({ r0: 0.24, r1: 0.2, h: 0.16, n: 10, color: '#39434c' }); t.put((q) => box(q, 0, 0, 0, 0.14, 0.62, 0.14, '#f4c430'), { y: 0.14, rz: 0.35 }); t.put((q) => box(q, 0, 0, 0, 0.12, 0.5, 0.12, '#f4c430'), { x: -0.21, y: 0.7, rz: -1.25 }); box(t, 0.3, 0.72, 0, 0.06, 0.16, 0.2, '#39434c'); }, { x: 0.35, z: 0.72 });
    box(m, -0.55, 0, 0.75, 0.3, 0.26, 0.3, '#c98d4f'); box(m, -0.2, 0, 0.92, 0.24, 0.2, 0.24, '#b97b3f');
  },
  // Bases de données : trois cylindres (le symbole des bases) et une armoire à tiroirs
  sql(m) {
    const cyl = (x, z, r, n, c) => { for (let k = 0; k < n; k++) { m.prism({ x, z, y: k * 0.36, r0: r, r1: r, h: 0.3, n: 12, color: c }); m.prism({ x, z, y: k * 0.36 + 0.3, r0: r * 0.93, r1: r * 0.93, h: 0.06, n: 12, color: '#f2f4f6' }); } m.prism({ x, z, y: n * 0.36, r0: r, r1: r * 0.9, h: 0.08, n: 12, color: c }); };
    cyl(-0.45, -0.35, 0.44, 4, '#2f7fd0'); cyl(0.5, -0.5, 0.36, 3, '#e0872f'); cyl(-0.05, 0.42, 0.3, 2, '#3a9a5c');
    m.put((t) => { box(t, 0, 0, 0, 0.5, 0.95, 0.4, '#8b97a1'); for (const y of [0.08, 0.38, 0.68]) { box(t, 0, y, 0.2, 0.42, 0.23, 0.03, '#dfe5ea'); box(t, 0, y + 0.1, 0.225, 0.14, 0.04, 0.03, '#39434c'); } }, { x: 0.72, z: 0.45, ry: -0.35 });
  },
  // Réseau avancé : une baie de switchs avec ses voyants, un câble vers une antenne et deux rails qui se croisent
  cisco(m) {
    const rail = (rot, z) => m.put((t) => { for (const x of [-0.09, 0.09]) box(t, x, 0.04, 0, 0.03, 0.04, 1.9, '#6d7780'); for (let k = -4; k <= 4; k++) box(t, 0, 0.01, k * 0.21, 0.32, 0.03, 0.08, '#8a5a34'); }, { x: 0.1, z, ry: rot });
    rail(1.25, 0.55); rail(0.75, 0.6);
    m.put((t) => { box(t, 0, 0, 0, 0.8, 1.5, 0.5, '#2b3a48'); for (let k = 0; k < 5; k++) { box(t, 0, 0.12 + k * 0.27, 0.25, 0.7, 0.19, 0.04, k % 2 ? '#1f7fae' : '#d8dee3'); for (let q = 0; q < 5; q++) box(t, -0.24 + q * 0.12, 0.17 + k * 0.27, 0.28, 0.06, 0.06, 0.02, (q + k) % 3 ? '#54d06a' : '#f2b233'); } box(t, 0, 1.5, 0, 0.88, 0.07, 0.58, '#3d5063'); }, { x: -0.35, z: -0.4, ry: 0.35 });
    m.prism({ x: 0.7, z: -0.5, r0: 0.05, r1: 0.03, h: 1.35, n: 6, color: '#c9d1d8' }); m.prism({ x: 0.7, z: -0.5, y: 1.35, r0: 0.02, r1: 0.26, h: 0.12, n: 10, color: '#f4f6f8' }); m.ball({ x: 0.7, y: 1.55, z: -0.5, r: 0.06, n: 6, color: '#e2483d' });
    m.put((t) => { box(t, 0, 0, 0, 0.09, 0.62, 0.09, '#3d5063'); box(t, 0, 0.62, 0, 0.2, 0.34, 0.12, '#1f2830'); box(t, 0, 0.82, 0.07, 0.1, 0.1, 0.02, '#e2483d'); box(t, 0, 0.67, 0.07, 0.1, 0.1, 0.02, '#54d06a'); }, { x: 0.72, z: 0.25, ry: -0.3 });
  },
  // Stockage et haute disponibilité : un barrage, son lac, deux conduites et un poste électrique
  stock(m) {
    m.prism({ x: -0.15, z: -0.75, y: 0.02, r0: 0.95, r1: 0.95, h: 0.62, n: 14, sz: 0.62, color: '#3f9fc9' });
    for (let k = -4; k <= 4; k++) m.put((t) => { box(t, 0, 0, 0, 0.29, 1.02, 0.3, k % 2 ? '#c9ccd0' : '#d6d9dc'); box(t, 0, 1.02, 0, 0.29, 0.07, 0.36, '#9aa3ab'); }, { x: -0.15 + k * 0.265, z: 0.05 + Math.abs(k) * -0.045, ry: k * -0.09 });
    for (const x of [-0.45, 0.15]) { box(m, x, 0.3, 0.24, 0.2, 0.2, 0.08, '#5a6670'); m.put((t) => box(t, 0, 0, 0, 0.17, 0.05, 0.62, '#e8f6fb'), { x, y: 0.02, z: 0.5 }); m.put((t) => box(t, 0, 0, 0, 0.16, 0.34, 0.05, '#e8f6fb'), { x, y: 0.02, z: 0.27, rx: 0.25 }); }
    m.put((t) => { box(t, 0, 0, 0, 0.5, 0.3, 0.36, '#e0872f'); box(t, 0, 0.3, 0, 0.56, 0.06, 0.42, '#39434c'); box(t, 0, 0.08, 0.185, 0.12, 0.2, 0.02, '#f4f6f8'); for (const x of [-0.15, 0.15]) box(t, x, 0.36, 0, 0.09, 0.16, 0.09, '#f4c430'); }, { x: 0.78, z: 0.72, ry: -0.35 });
    for (const [x, z] of [[1.02, -0.05], [-1.02, 0.55]]) { box(m, x, 0, z, 0.06, 1.15, 0.06, '#5a6670'); box(m, x, 0.98, z, 0.5, 0.05, 0.05, '#5a6670'); box(m, x, 0.78, z, 0.36, 0.05, 0.05, '#5a6670'); }
  },
  // Une tour de veille avec son radar, et la salle de surveillance à ses pieds.
  soc(m) {
    m.prism({ x: -0.4, z: -0.35, y: 0, r0: 0.36, r1: 0.24, h: 1.35, n: 12, color: '#e9ecef' });
    for (const y of [0.42, 0.86]) m.prism({ x: -0.4, z: -0.35, y, r0: 0.345 - y * 0.075, r1: 0.33 - y * 0.075, h: 0.1, n: 12, color: '#c8453b' });
    m.prism({ x: -0.4, z: -0.35, y: 1.35, r0: 0.42, r1: 0.42, h: 0.07, n: 12, color: '#39434c' });
    m.prism({ x: -0.4, z: -0.35, y: 1.42, r0: 0.34, r1: 0.38, h: 0.24, n: 12, color: '#8fd3f0' });
    m.prism({ x: -0.4, z: -0.35, y: 1.66, r0: 0.44, r1: 0.3, h: 0.1, n: 12, color: '#39434c' });
    box(m, -0.4, 1.76, -0.35, 0.05, 0.22, 0.05, '#5a6670');
    m.put((t) => { box(t, 0, -0.13, 0, 0.62, 0.26, 0.05, '#f4f6f8'); box(t, 0, -0.03, 0.09, 0.05, 0.05, 0.14, '#c8453b'); }, { x: -0.4, y: 2.08, z: -0.35, ry: 0.5, rx: -0.25 });
    m.put((t) => {
      box(t, 0, 0, 0, 1.05, 0.5, 0.62, '#3e4b58'); box(t, 0, 0.5, 0, 1.13, 0.06, 0.7, '#2a333c');
      for (const x of [-0.33, 0, 0.33]) { box(t, x, 0.17, 0.315, 0.27, 0.22, 0.02, '#0f2230'); box(t, x - 0.05, 0.21, 0.33, 0.05, 0.08, 0.01, '#5fe0b0'); box(t, x + 0.03, 0.21, 0.33, 0.05, 0.14, 0.01, x ? '#5fe0b0' : '#ff7a59'); }
    }, { x: 0.52, z: 0.35, ry: -0.18 });
    m.put((t) => { box(t, 0, 0, 0, 0.05, 0.34, 0.05, '#5a6670'); t.ball({ x: 0, y: 0.4, z: 0, r: 0.09, color: '#ffce54' }); }, { x: -0.95, z: 0.55 });
  },
  // Un entrepôt ouvert : étagères de matériel, cartons étiquetés et chariot élévateur.
  parc(m) {
    box(m, -0.2, 0, -0.45, 1.75, 0.06, 1.0, '#b9bfc4');
    box(m, -0.2, 0.06, -0.92, 1.75, 0.95, 0.06, '#c9743a'); for (const x of [-1.045, 0.645]) box(m, x, 0.06, -0.45, 0.06, 0.95, 1.0, '#b5652f');
    m.put((t) => { box(t, 0, 0, 0, 1.95, 0.06, 0.66, '#5a6670'); }, { x: -0.2, y: 1.12, z: -0.7, rx: 0.32 });
    m.put((t) => { box(t, 0, 0, 0, 1.95, 0.06, 0.56, '#6c7983'); }, { x: -0.2, y: 1.13, z: -0.14, rx: -0.32 });
    for (const y of [0.3, 0.62]) box(m, -0.2, y, -0.62, 1.5, 0.04, 0.34, '#39434c');
    const C = ['#d9a866', '#c98f4c', '#3f7fbf', '#e6e9ec', '#d9a866', '#4a9d6e'];
    for (const [k, y] of [0.06, 0.34, 0.66].entries()) for (let i = 0; i < 5; i++) box(m, -0.78 + i * 0.29, y, -0.62, 0.22, 0.17 + ((i + k) % 3) * 0.03, 0.24, C[(i * 2 + k) % 6]);
    m.put((t) => {
      box(t, 0, 0.07, 0, 0.3, 0.17, 0.46, '#f2b632'); box(t, 0, 0.24, -0.12, 0.28, 0.1, 0.2, '#39434c');
      for (const x of [-0.13, 0.13]) { box(t, x, 0.24, 0.02, 0.03, 0.34, 0.03, '#39434c'); box(t, x * 0.8, 0.05, 0.27, 0.04, 0.68, 0.04, '#5a6670'); box(t, x * 0.8, 0.12, 0.42, 0.04, 0.03, 0.3, '#5a6670'); }
      box(t, 0, 0.58, -0.02, 0.32, 0.03, 0.3, '#39434c'); box(t, 0, 0.15, 0.44, 0.3, 0.24, 0.26, '#d9a866');
      for (const x of [-0.16, 0.16]) for (const z of [-0.15, 0.15]) box(t, x, 0, z, 0.05, 0.13, 0.13, '#22292f');
    }, { x: 0.55, z: 0.52, ry: -0.75 });
    for (const [x, y, z, c] of [[-0.75, 0, 0.55, '#d9a866'], [-0.45, 0, 0.62, '#c98f4c'], [-0.62, 0.26, 0.58, '#e6e9ec']]) box(m, x, y, z, 0.27, 0.26, 0.26, c);
  },
  // Un petit centre de calcul ouvert : armoires aux voyants bleus, câbles vers un cœur lumineux, et un écran de discussion.
  ia(m) {
    box(m, -0.15, 0, -0.35, 1.9, 0.07, 1.15, '#c3ccd4');
    for (const [i, x] of [-0.85, -0.45, 0.15, 0.55].entries()) {
      box(m, x, 0.07, -0.68, 0.33, 0.95 + (i % 2) * 0.12, 0.36, '#2c3a52');
      for (let k = 0; k < 5; k++) { box(m, x, 0.18 + k * 0.16, -0.49, 0.26, 0.09, 0.03, '#40516e'); box(m, x + 0.08, 0.205 + k * 0.16, -0.47, 0.05, 0.035, 0.02, (i + k) % 3 ? '#5ad1ff' : '#7df0a8'); }
    }
    box(m, -0.15, 0.07, -0.02, 0.5, 0.16, 0.5, '#46587a'); box(m, -0.15, 0.23, -0.02, 0.34, 0.08, 0.34, '#5f7599');
    m.ball({ x: -0.15, y: 0.56, z: -0.02, r: 0.24, sy: 1, n: 14, color: '#79d9ff' });
    for (const a of [0.4, 1.97, 3.54, 5.11]) m.ball({ x: -0.15 + Math.cos(a) * 0.38, y: 0.56 + Math.sin(a * 2) * 0.1, z: -0.02 + Math.sin(a) * 0.38, r: 0.06, color: '#ffce54' });
    for (const x of [-0.85, 0.55]) box(m, (x - 0.15) / 2, 0.07, -0.28, Math.abs(x + 0.15), 0.035, 0.05, '#e08a3c');
    m.put((t) => {
      box(t, 0, 0, 0, 0.36, 0.05, 0.22, '#39434c'); box(t, 0, 0.05, 0, 0.06, 0.24, 0.06, '#5a6670'); box(t, 0, 0.27, 0, 0.78, 0.5, 0.06, '#22304a'); box(t, 0, 0.3, 0.032, 0.7, 0.44, 0.012, '#f5f8fb');
      box(t, -0.12, 0.6, 0.045, 0.38, 0.08, 0.012, '#c3ccd4'); box(t, 0.12, 0.48, 0.045, 0.36, 0.08, 0.012, '#5aa7e0'); box(t, -0.15, 0.36, 0.045, 0.32, 0.08, 0.012, '#c3ccd4');
    }, { x: 0.55, z: 0.62, ry: -0.35 });
    m.put((t) => { box(t, 0, 0, 0, 0.42, 0.24, 0.24, '#8a6a4a'); box(t, 0, 0.24, -0.09, 0.42, 0.2, 0.06, '#9c7a56'); }, { x: -0.7, z: 0.65, ry: 0.4 });
  },
  // Un immeuble en construction : étages finis en bas, structure en haut, grue jaune et cabane de chantier.
  projet(m) {
    box(m, -0.35, 0, -0.35, 1.35, 0.08, 1.05, '#b9bfc4');
    for (let e = 0; e < 2; e++) {
      const y = 0.08 + e * 0.42; box(m, -0.35, y, -0.38, 1.1, 0.36, 0.78, '#f0eadf'); box(m, -0.35, y + 0.36, -0.38, 1.2, 0.06, 0.88, '#8d99a3');
      for (let k = 0; k < 4; k++) box(m, -0.74 + k * 0.26, y + 0.1, 0.02, 0.16, 0.19, 0.02, k === 1 && !e ? '#7a5238' : '#6fb7dd');
      for (const z of [-0.6, -0.25]) box(m, 0.21, y + 0.1, z, 0.02, 0.19, 0.2, '#6fb7dd');
    }
    for (const x of [-0.82, -0.35, 0.12]) for (const z of [-0.7, -0.06]) box(m, x, 0.92, z, 0.07, 0.4, 0.07, '#c9743a');
    box(m, -0.35, 1.32, -0.7, 1.08, 0.06, 0.07, '#c9743a'); box(m, -0.35, 1.32, -0.06, 1.08, 0.06, 0.07, '#c9743a'); for (const x of [-0.82, 0.12]) box(m, x, 1.32, -0.38, 0.07, 0.06, 0.7, '#c9743a');
    m.put((t) => {
      box(t, 0, 0, 0, 0.36, 0.1, 0.36, '#7f8a93'); box(t, 0, 0.1, 0, 0.13, 1.95, 0.13, '#f2b632');
      for (let k = 0; k < 6; k++) box(t, 0, 0.32 + k * 0.29, 0, 0.145, 0.05, 0.145, '#d8951c');
      box(t, -0.45, 2.05, 0, 1.75, 0.09, 0.09, '#f2b632'); box(t, 0, 2.05, 0, 0.2, 0.2, 0.2, '#39434c'); box(t, 0.36, 1.93, 0, 0.2, 0.16, 0.16, '#7f8a93'); box(t, 0, 2.25, 0, 0.07, 0.24, 0.07, '#d8951c');
      box(t, -0.95, 1.62, 0, 0.02, 0.44, 0.02, '#39434c'); box(t, -0.95, 1.52, 0, 0.34, 0.09, 0.16, '#c9743a');
    }, { x: 0.72, z: -0.5, ry: 0.35 });
    m.put((t) => { box(t, 0, 0, 0, 0.5, 0.32, 0.3, '#3f7fbf'); box(t, 0, 0.32, 0, 0.56, 0.05, 0.36, '#e6e9ec'); box(t, -0.12, 0.04, 0.155, 0.12, 0.24, 0.02, '#f0eadf'); box(t, 0.12, 0.14, 0.155, 0.16, 0.12, 0.02, '#bfe3f5'); }, { x: 0.55, z: 0.5, ry: -0.3 });
    for (const [x, z] of [[-0.8, 0.6], [-0.5, 0.72], [-0.2, 0.62]]) { box(m, x, 0, z, 0.13, 0.03, 0.13, '#e2622b'); box(m, x, 0.03, z, 0.07, 0.17, 0.07, '#e2622b'); box(m, x, 0.09, z, 0.08, 0.04, 0.08, '#ffffff'); }
  },
  metier(m) {
    // Trois ateliers d'artisans autour d'une place, et une grande clé de signature au milieu.
    [['#c8574a', -0.78, 0.1, 0.55], ['#2f7f9f', 0.02, -0.72, 0.7], ['#d79a2c', 0.8, 0.08, 0.5]].forEach(([c, X, Z, h1], k) => {
      const a = [0.45, 0, -0.45][k];
      box(m, X, 0, Z, 0.72, 0.05, 0.6, '#b9a88a', a); box(m, X, 0.05, Z, 0.6, h1, 0.48, '#f3e8cf', a); box(m, X, 0.05 + h1, Z, 0.7, 0.08, 0.58, c, a); box(m, X, 0.13 + h1, Z, 0.5, 0.07, 0.38, c, a);
      const s = Math.sin(a), q = Math.cos(a), f = (dx, dz) => [X + dx * q + dz * s, Z - dx * s + dz * q];
      const [px, pz] = f(0, 0.25); box(m, px, 0.05, pz, 0.15, 0.27, 0.03, '#6b4630', a); for (const d of [-0.2, 0.2]) { const [wx, wz] = f(d, 0.25); box(m, wx, 0.18, wz, 0.12, 0.12, 0.03, '#8fd0e6', a); }
      const [ax, az] = f(0, 0.34); box(m, ax, 0.36, az, 0.56, 0.04, 0.2, k % 2 ? '#ffffff' : '#f7d9a0', a);
    });
    m.prism({ z: 0.55, r0: 0.42, h: 0.06, n: 18, color: '#cbb994' }); m.prism({ z: 0.55, y: 0.06, r0: 0.3, h: 0.05, n: 18, color: '#e8dcc0' });
    m.prism({ z: 0.42, y: 0.11, r0: 0.17, h: 0.09, n: 16, color: '#e3b34a' }); m.prism({ z: 0.42, y: 0.2, r0: 0.08, h: 0.012, n: 14, color: '#8a6420' }); box(m, 0, 0.12, 0.72, 0.075, 0.07, 0.36, '#e3b34a'); box(m, 0.09, 0.12, 0.78, 0.12, 0.07, 0.06, '#e3b34a'); box(m, 0.08, 0.12, 0.88, 0.1, 0.07, 0.05, '#e3b34a');
  },
  api(m) {
    // Quatre plots de logiciels, reliés par des passerelles à une plateforme centrale.
    m.prism({ r0: 0.42, h: 0.1, n: 12, color: '#9aa7b0' }); m.prism({ y: 0.1, r0: 0.34, h: 0.5, n: 12, color: '#f0eadf' }); m.prism({ y: 0.6, r0: 0.4, h: 0.07, n: 12, color: '#2f6f9f' });
    m.prism({ y: 0.67, r0: 0.2, h: 0.3, n: 10, color: '#8fd0e6' }); m.prism({ y: 0.97, r0: 0.24, h: 0.05, n: 10, color: '#2f6f9f' }); m.prism({ y: 1.02, r0: 0.03, h: 0.36, n: 6, color: '#39434c' }); m.ball({ x: 0, y: 1.42, z: 0, r: 0.07, n: 8, color: '#e2622b' });
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; box(m, Math.cos(a) * 0.335, 0.28, Math.sin(a) * 0.335, 0.03, 0.17, 0.13, '#6fb7dd', -a); }
    [['#e2912b', 0.34], ['#3f7fbf', 0.5], ['#6a55a8', 0.42], ['#2f8f6a', 0.58]].forEach(([c, h1], k) => {
      const a = (k / 4) * TAU + Math.PI / 4, X = Math.cos(a) * 1.02, Z = Math.sin(a) * 0.9;
      box(m, X, 0, Z, 0.42, 0.06, 0.42, '#9aa7b0', -a); box(m, X, 0.06, Z, 0.34, h1, 0.34, c, -a); box(m, X, 0.06 + h1, Z, 0.4, 0.05, 0.4, '#f4f1e8', -a);
      for (const y of [0.12, 0.28]) if (y + 0.1 < h1) box(m, X * 0.835, y, Z * 0.835, 0.03, 0.09, 0.2, '#fff3c4', -a);
      const mx = X * 0.6, mz = Z * 0.6, L = Math.hypot(X, Z) * 0.5, an = -Math.atan2(Z, X);
      box(m, mx, 0.36, mz, L, 0.05, 0.16, '#c9a06a', an); for (const t of [0.42, 0.6, 0.76]) box(m, X * t, 0, Z * t, 0.05, 0.36, 0.05, '#7a5a3c', an);
      for (const s of [-1, 1]) box(m, mx - Math.sin(an) * -0.08 * s * -1, 0.41, mz + Math.cos(an) * 0.08 * s, L, 0.05, 0.02, '#7a5a3c', an);
      box(m, X * 0.55, 0.41, Z * 0.55, 0.1, 0.08, 0.08, '#ffffff', an);
    });
  },
};
