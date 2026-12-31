// Parc et ITIL : l'entrepôt, ses étagères et ses cartons étiquetés.
export default {
  graine: 359, quai: -0.15, rochers: 2.1, forme: 1.1, vue: { y: 0.65 },
  plats: [[0.1, -0.7, 2.4]], collines: [],
  chemins: [[[0.1, 2.3], [0, 1]]],
  places: [[0.1, -0.7, 2.1, 1.25], [2.6, 0.75, 0.5]],
  palmiers: [[-3.6, 0.8, 1, -0.45, 0.3], [3.65, 0.4, 1.05, 0.45, 0.2]],
  grands: [[-2.2, -2.5, 0.46, 0.6], [1.9, -2.7, 0.46, 2]], petits: [],
  buissons: [[-2.6, 0.8, 0.3], [2.6, -0.9, 0.3], [-2.6, -0.8, 0.3], [1.8, 1.9, 0.26], [-1.7, 1.9, 0.26]],
  lampes: [[-1, 1.7], [1.1, 1.65]],
  construire({ THREE: T, V3, C, M, TAU, al, entre, mat, pose, rb, bloc, cyl, groupe, tube, ecran, planche, lum, lumiere, modele, haut, matiere, toile, pignon, toit2, caisses, cartons }) {
    const g = groupe(0.1, -0.75), W = 3.7, D = 2.1, H = 1.55, t = matiere('tole', C('#8fc0d6').multiplyScalar(1.5), 0.5, { metalness: 0.25 }), t2 = matiere('tole', '#e9edef', 0.5, { metalness: 0.25 }); bloc(W + 0.3, 0.16, D + 0.3, mat.beton, 0, -0.08, 0, g);
    // Hangar ouvert devant : murs de tôle, charpente d'acier, toit à deux pentes
    bloc(W, H, 0.06, t, 0, 0.08, -D / 2, g, 0.9); for (const s of [-1, 1]) { bloc(0.06, H, D, t, s * W / 2, 0.08, 0, g, 0.9); pignon(g, D + 0.05, 0.5, s * (W / 2), H + 0.08, 0, M('#6d9fb8', 0.55)); } for (const x of [-W / 2, 0, W / 2]) { if (x) rb(0.1, H, 0.1, 0.01, mat.acier, x, 0.08, D / 2, g); for (const s of [-1, 1]) tube([V3(x, H + 0.08, s * D / 2), V3(x, H + 0.58, 0)], 0.035, 0.035, mat.acier, g, 1, 6); } rb(W + 0.1, 0.14, 0.12, 0.01, mat.acier, 0, H + 0.04, D / 2, g); toit2(g, W + 0.1, D + 0.05, 0.5, H + 0.1, t2, { debord: 0.06 });
    { const e = toile(768, 128, (c, l, h) => { c.fillStyle = '#17394a'; c.fillRect(0, 0, l, h); c.fillStyle = '#fff'; c.font = '700 74px sans-serif'; c.textAlign = 'center'; c.fillText('Parc informatique', l / 2, 90); }); rb(1.6, 0.31, 0.04, 0.015, mat.noir, 0, H - 0.09, D / 2 + 0.2, g); pose(new T.PlaneGeometry(1.52, 0.25), M('#ddd', 0.6, { map: e }), 0, H + 0.065, D / 2 + 0.224, g).castShadow = false; }
    // Étiquettes : code-barres et couleur du type de matériel
    const et = ['#1f7fe0', '#2ba84a', '#f0a020', '#d8492f'].map((q) => M('#fff', 0.8, { map: toile(128, 80, (c) => { c.fillStyle = '#fbfaf5'; c.fillRect(0, 0, 128, 80); c.fillStyle = q; c.fillRect(0, 0, 128, 20); c.fillStyle = '#222'; for (let x = 12; x < 116;) { const w = entre(2, 6); c.fillRect(x, 30, w, 34); x += w + entre(2, 5); } }) }));
    const ca = ['#cfa06a', '#c29158', '#d8ae7c'];
    const boite = (p, x, y, z, w, h, d) => { rb(w, h, d, 0.01, M(ca[Math.floor(al() * 3)], 0.9), x, y, z, p); rb(w * 0.18, h + 0.003, d + 0.003, 0.002, M('#e6d3a8', 0.6), x, y - 0.001, z, p); const e = pose(new T.PlaneGeometry(w * 0.52, h * 0.5), et[Math.floor(al() * 4)], x + w * 0.02, y + h * 0.42, z + d / 2 + 0.004, p); e.castShadow = false; };
    const rack = (x, z, ry, L, n) => { const p = new T.Group(); p.position.set(x, 0.08, z); p.rotation.y = ry; g.add(p); const or = M('#ef7d22', 0.5), bl = M('#2563a8', 0.5); for (const s of [-1, 1]) for (const q of [-1, 1]) rb(0.05, 1.42, 0.05, 0.006, bl, s * L / 2, 0, q * 0.18, p); for (let j = 0; j < 3; j++) { const y = 0.1 + j * 0.45; for (const q of [-0.18, 0.18]) rb(L, 0.06, 0.035, 0.006, or, 0, y, q, p); rb(L, 0.015, 0.36, 0.003, mat.gris, 0, y + 0.055, 0, p); let u = -L / 2 + 0.06; while (u < L / 2 - 0.2) { const w = entre(0.2, 0.32), h = entre(0.16, 0.3); if (u + w > L / 2 - 0.03) break; if (al() > 0.1) boite(p, u + w / 2, y + 0.071, 0, w, h, 0.3); u += w + 0.03; } } };
    rack(-0.92, -0.78, 0, 1.7); rack(0.92, -0.78, 0, 1.7); rack(-1.58, 0.1, Math.PI / 2, 1.2); rack(1.58, 0.1, -Math.PI / 2, 1.2);
    // Établi de l'inventaire : portable, téléphone, douchette
    { const p = new T.Group(); p.position.set(0.2, 0.08, 0.35); g.add(p); rb(1.15, 0.05, 0.5, 0.012, planche('#e6c99d', 2), 0, 0.5, 0, p); for (const x of [-0.5, 0.5]) rb(0.05, 0.5, 0.44, 0.01, mat.acier, x, 0, 0, p); ecran(p, -0.28, 0.6, -0.08, 0.4, 0.26, (c, l, h) => { c.fillStyle = '#f7fafb'; c.fillRect(0, 0, l, h); c.fillStyle = '#17394a'; c.fillRect(0, 0, l, 56); c.fillStyle = '#fff'; c.font = '700 34px sans-serif'; c.fillText('Inventaire', 20, 40); [['PC-0142', '#2ba84a'], ['ECR-0088', '#2ba84a'], ['IMP-0012', '#f0a020'], ['TEL-0203', '#d8492f']].forEach(([s, q], i) => { c.fillStyle = q; c.fillRect(20, 78 + i * 62, 40, 40); c.fillStyle = '#26404e'; c.font = '600 34px sans-serif'; c.fillText(s, 80, 110 + i * 62); }); }, { pied: 0.05 }); rb(0.36, 0.02, 0.14, 0.006, mat.noir, -0.28, 0.55, 0.14, p); rb(0.08, 0.05, 0.14, 0.015, mat.noir, 0.3, 0.56, 0.08, p).rotation.y = 0.5; rb(0.045, 0.1, 0.05, 0.012, M('#f0a020', 0.5), 0.3, 0.52, 0.14, p); boite(p, 0.35, 0.55, -0.1, 0.24, 0.17, 0.2); }
    for (const x of [-0.95, 0.95]) { const l = rb(0.7, 0.035, 0.1, 0.01, lum('#eaf4ff', 2.6), x, H + 0.06, 0.2, g); l.castShadow = false; lumiere(x, H - 0.1, 0.35, 2.3, 3.2, '#ffe6bf', g); }
    // Dehors : le diable, une palette de cartons, un vieux PC à recycler
    modele('hand_truck', [[2.55, 0.75, 0.72, 0.5]], null); { const p = groupe(-1.35, 0.95, 0.25); for (let i = 0; i < 5; i++) rb(0.82, 0.025, 0.11, 0.004, planche('#d8b98a'), 0, 0.09, -0.27 + i * 0.135, p); for (const x of [-0.36, 0, 0.36]) rb(0.09, 0.09, 0.62, 0.004, planche('#b8956a'), x, 0, 0, p); boite(p, -0.19, 0.115, -0.02, 0.36, 0.3, 0.46); boite(p, 0.2, 0.115, 0, 0.36, 0.24, 0.42); boite(p, -0.05, 0.415, -0.02, 0.32, 0.22, 0.34); }
    cartons([[2.05, 0.9, 0.55, 0.7]]);
  },
};
