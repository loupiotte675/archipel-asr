// Sauvegarde : une grotte de pierre, avec les coffres et les bandes à l'abri.
export default {
  graine: 211, quai: -0.3, rochers: 0.7, forme: 1.2,
  plats: [[0, -0.2, 2.4]], collines: [],
  chemins: [[[0.4, 2.3], [0.1, 1.2], [0, 0.2]]],
  places: [[0, -0.9, 2.3, 1.3], [0, 0.7, 1.2, 0.6]],
  palmiers: [[-3.6, 1.1, 1, -0.45, 0.35], [3.6, 0.6, 1.05, 0.45, 0.25]],
  grands: [[-2.7, -2.2, 0.42, 0.4]], petits: [[2.9, -1.9, 0.46, 3], [-3.4, -0.6, 0.4, 1]],
  buissons: [[-2.2, 1, 0.3], [2.4, 0.9, 0.3], [-1.6, 1.9, 0.26], [1.9, 1.9, 0.28], [2.9, -0.4, 0.3], [-2.9, 0.4, 0.28]],
  lampes: [[-0.8, 2]],
  construire({ THREE: T, V3, C, M, TAU, al, entre, bruit, mat, haut, petit, pose, rb, bloc, cyl, groupe, tube, ecran, planche, lum, lumiere, modele, lanterne, voyant, rocher, matiere, ile, caisses }) {
    const g = groupe(0, -0.7);
    { // La montagne creuse : une demi-sphère bosselée, ouverte devant
      const n = petit ? 60 : 110, m = petit ? 26 : 46, G = new T.SphereGeometry(1, n, m, 0, TAU, 0, Math.PI * 0.53), p = G.attributes.position, idx = [], I = G.index.array;
      const troue = (x, y) => (x / 1.02) ** 2 + ((y - 0.12) / 1.18) ** 2;
      for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(z, x), k = 1 + 0.42 * (bruit(x * 2.2 + 7, z * 2.2 + y * 2.6) - 0.5) + 0.16 * (bruit(x * 6 + 3, z * 6 + y * 7) - 0.5); x *= 2.35 * k; y *= 2.1 * k; z *= 1.75 * k; const t = troue(x, y); if (z > 0 && t > 1 && t < 1.5) z += (1.5 - t) * 0.5; p.setXYZ(i, x, y - 0.12, z - 0.35); }
      for (let i = 0; i < I.length; i += 3) { let v = 0; for (let k = 0; k < 3; k++) { const q = I[i + k]; if (p.getZ(q) > 0.2 && troue(p.getX(q), p.getY(q) + 0.12) < 1) v++; } if (v < 2) idx.push(I[i], I[i + 1], I[i + 2]); }
      G.setIndex(idx); G.computeVertexNormals(); const u = G.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 6, u.getY(i) * 2.4); pose(G, matiere('roche', C('#a9bccb').multiplyScalar(8), 0.95, { side: T.DoubleSide }), 0, 0, 0, g);
    }
    for (const [x, z, s] of [[-1.35, 0.6, 0.42], [1.4, 0.55, 0.46], [-1.75, 0.35, 0.5], [1.85, 0.25, 0.42], [-1, 0.85, 0.2], [1.15, 0.9, 0.18]]) rocher(x, z, s);
    // Dalle et étagères à bandes, au fond
    bloc(2.2, 0.1, 1.5, mat.beton, 0, -0.06, 0, g); for (let j = 0; j < 4; j++) rb(1.75, 0.04, 0.32, 0.008, mat.acier, 0, 0.12 + j * 0.32, -0.6, g); for (const x of [-0.88, 0, 0.88]) rb(0.04, 1.2, 0.32, 0.008, mat.acier, x, 0.05, -0.6, g);
    const te = ['#1f6fbf', '#d2392c', '#2b3338', '#f0a020', '#2ba84a']; for (let j = 0; j < 3; j++) for (let i = 0; i < 17; i++) { if (al() < 0.12) continue; rb(0.075, 0.22, 0.24, 0.01, M(te[Math.floor(al() * 5)], 0.5), -0.8 + i * 0.1 + (i > 8 ? 0.02 : 0), 0.16 + j * 0.32, -0.56, g); rb(0.05, 0.07, 0.01, 0.002, M('#f4f2ea', 0.7), -0.8 + i * 0.1 + (i > 8 ? 0.02 : 0), 0.25 + j * 0.32, -0.435, g); }
    { // Le grand coffre-fort, à gauche, porte entrouverte
      const c = new T.Group(); c.position.set(-0.68, 0.05, 0.1); c.rotation.y = 0.42; g.add(c); const v = M('#3d5b52', 0.4, { metalness: 0.45 }); rb(0.78, 0.95, 0.06, 0.02, v, 0, 0, -0.32, c); for (const s of [-1, 1]) rb(0.07, 0.95, 0.66, 0.02, v, s * 0.36, 0, 0, c); rb(0.78, 0.07, 0.66, 0.02, v, 0, 0, 0, c); rb(0.78, 0.07, 0.66, 0.02, v, 0, 0.88, 0, c); rb(0.64, 0.03, 0.55, 0.005, mat.acier, 0, 0.45, 0, c);
      for (let i = 0; i < 5; i++) { rb(0.085, 0.24, 0.3, 0.01, M(te[i], 0.5), -0.22 + i * 0.11, 0.48, 0, c); } for (let i = 0; i < 2; i++) rb(0.4, 0.1, 0.36, 0.015, mat.noir, 0, 0.09 + i * 0.12, 0, c); voyant(c, 0.12, 0.14, 0.19, '#46d07c', 0.014, 1.6); voyant(c, 0.12, 0.26, 0.19, '#46d07c', 0.014, 2.1);
      const d = new T.Group(); d.position.set(-0.38, 0, 0.36); d.rotation.y = -1.9; c.add(d); rb(0.76, 0.95, 0.09, 0.025, v, 0.38, 0, 0, d); const r = pose(new T.TorusGeometry(0.13, 0.017, 10, 30), mat.laiton, 0.4, 0.5, 0.085, d); for (let i = 0; i < 4; i++) { const b = cyl(0.012, 0.012, 0.3, mat.laiton, 0, 0, 0, d, 8); b.position.set(0.4, 0.5, 0.085); b.rotation.z = i * Math.PI / 4; } for (const y of [0.2, 0.47, 0.75]) { const b = cyl(0.025, 0.025, 0.1, mat.acier, 0, 0, 0, d, 12); b.rotation.z = Math.PI / 2; b.position.set(0.79, y, 0); } }
    modele('treasure_chest', [[0.62, -0.42, 0.78, -0.35], [1.75, 1.2, 0.72, -0.55]], (m) => { m.color?.setScalar(1.6); }); caisses([[-1.5, 1.35, 0.55, 0.4]]);
    // Bandes sorties du coffre de devant, et l'état des copies à l'entrée
    [[1.35, 1.55, 0.4], [1.62, 1.72, -0.5], [2.15, 1.45, 1.1]].forEach(([x, z, a], i) => { const b = groupe(x, z, a); rb(0.3, 0.07, 0.28, 0.012, M(te[i], 0.5), 0, 0.03, 0, b); const l = rb(0.18, 0.004, 0.09, 0.001, M('#f4f2ea', 0.7), 0, 0.101, 0.05, b); l.castShadow = false; });
    { const p = groupe(-1.35, 1.75, 0.25); for (const x of [-0.36, 0.36]) rb(0.05, 0.62, 0.05, 0.01, planche('#d8bd95'), x, -0.05, 0, p); ecran(p, 0, 0.42, 0.03, 0.82, 0.48, (c, l, h) => { c.fillStyle = '#0f2b26'; c.fillRect(0, 0, l, h); c.fillStyle = '#dff5ec'; c.font = '700 40px sans-serif'; c.fillText('Règle 3-2-1', 28, 56); [['3 copies', '#52c878'], ['2 supports', '#52c878'], ['1 hors du site', '#ffc53d']].forEach(([t, q], i) => { c.fillStyle = q; c.beginPath(); c.arc(46, 112 + i * 62, 15, 0, TAU); c.fill(); c.fillStyle = '#dff5ec'; c.font = '600 34px sans-serif'; c.fillText(t, 82, 124 + i * 62); }); }); }
    lumiere(0, 1.15, 0.05, 3.4, 3.6, '#ffc27a', g); { const v = pose(new T.SphereGeometry(0.05, 14, 10), lum('#ffd9a0', 6), 0, 1.32, -0.1, g); v.castShadow = false; cyl(0.008, 0.008, 0.3, mat.noir, 0, 1.36, -0.1, g, 6); }
    lanterne(-0.98, haut(-0.98, 0.9), 0.98, 0.75, 0.4, 1.6); lanterne(1, haut(1, 0.95), 0.98, 0.75, 1.2, 0);
  },
};
