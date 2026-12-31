// Supervision : la tour de contrôle, ses écrans et le radar qui tourne.
export default {
  graine: 229, quai: 0.25, rochers: 1.9, vue: { y: 0.75, haut: 5.15 },
  plats: [[-0.75, -0.8, 1.7], [1.75, -0.2, 1.2]],
  chemins: [[[-0.7, 2.3], [-0.7, 0.8]], [[-0.7, 2.3], [0.8, 1.4], [1.7, 0.7]]],
  places: [[-0.75, -0.8, 1.25, 1.05], [1.8, -0.2, 0.8]],
  palmiers: [[-3.55, 0.7, 1.05, -0.45, 0.3], [3.55, 1, 0.95, 0.45, 0.3]],
  grands: [[-2.6, -2.2, 0.44, 1], [1, -2.8, 0.46, 2.4]], petits: [[2.9, -1.9, 0.46, 3]],
  buissons: [[-2.3, 0.8, 0.3], [0.7, -1.4, 0.28], [2.8, 0.6, 0.28], [-2.7, -0.7, 0.3], [2, 2, 0.26], [-2, 2, 0.26], [0.4, 0.6, 0.2]],
  lampes: [[-1.5, 1.6], [0.3, 1.95]],
  construire({ THREE: T, V3, C, M, TAU, mat, pose, rb, bloc, cyl, groupe, tube, ecran, courbes, terminal, planche, lum, lumiere, mobile, anime, voyant, rambarde, cable, cableSol, matiere, calme }) {
    const g = groupe(-0.75, -0.8), B = matiere('beton', C('#f6ead8').multiplyScalar(1.7), 0.85), H = 1.95;
    rb(2.35, 0.14, 1.95, 0.03, mat.beton, 0, -0.06, 0, g); bloc(1.95, 0.62, 1.5, B, 0, 0.08, -0.05, g); rb(2.1, 0.07, 1.65, 0.02, M('#59666e', 0.6), 0, 0.7, -0.05, g); for (const x of [-0.6, 0.6]) rb(0.42, 0.26, 0.03, 0.01, lum('#cfe9ff', 1.6), x, 0.28, 0.71, g); rb(0.32, 0.48, 0.05, 0.01, M('#c8463a', 0.5), 0, 0.08, 0.71, g);
    // Le fût et la vigie vitrée, plus large en haut
    cyl(0.52, 0.42, H - 0.6, B, 0, 0.75, -0.05, g, 8, 1); const y = H + 0.12; cyl(0.45, 0.78, 0.22, M('#c8463a', 0.5), 0, y - 0.05, -0.05, g, 8); cyl(0.8, 0.8, 0.05, M('#59666e', 0.5), 0, y + 0.17, -0.05, g, 8);
    const v = cyl(0.72, 0.86, 0.5, M('#9fd0e2', 0.06, { transparent: true, opacity: 0.38, metalness: 0.2 }), 0, y + 0.22, -0.05, g, 8); v.castShadow = false; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, c = Math.sin(a), s = Math.cos(a); tube([V3(c * 0.72, y + 0.22, s * 0.72 - 0.05), V3(c * 0.86, y + 0.72, s * 0.86 - 0.05)], 0.022, 0.022, mat.blanc, g, 1, 6); }
    cyl(0.95, 0.9, 0.09, M('#c8463a', 0.5), 0, y + 0.72, -0.05, g, 8); cyl(0.85, 0.6, 0.08, mat.gris, 0, y + 0.81, -0.05, g, 8);
    // Dans la vigie : une console et des écrans tournés vers nous
    cyl(0.4, 0.4, 0.14, mat.noir, 0, y + 0.22, -0.05, g, 8); for (const [a, e] of [[0, courbes({ titre: 'Réseau' })], [-0.75, courbes({ titre: 'Serveurs', fond: '#2a1420' })], [0.75, courbes({ titre: 'Alertes', fond: '#10281c' })]]) ecran(g, Math.sin(a) * 0.42, y + 0.4, Math.cos(a) * 0.42 - 0.05, 0.32, 0.2, e, { ry: a, bord: 0.015, lueur: 1 }); lumiere(0, y + 0.55, 0.2, 2.4, 3.2, '#a9dcff', g);
    // Le radar qui tourne
    cyl(0.07, 0.05, 0.3, mat.acier, 0, y + 0.88, -0.05, g, 14); const r = mobile(new T.Group()); r.position.set(0, y + 1.2, -0.05); g.add(r); { const n = new T.PlaneGeometry(1.15, 0.34, 24, 6), p = n.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getX(i) ** 2 * 0.45 + p.getY(i) ** 2 * 0.7 - 0.05); n.computeVertexNormals(); pose(n, M('#eef1f1', 0.4, { side: T.DoubleSide }), 0, 0.12, 0, r); for (const yy of [-0.03, 0.27]) tube([V3(-0.57, yy + 0.02, 0.1), V3(0, yy + 0.02, -0.05), V3(0.57, yy + 0.02, 0.1)], 0.013, 0.013, M('#c8463a', 0.5), r, 16, 6); tube([V3(0, 0, 0), V3(0, 0.02, 0.2), V3(0, 0.12, 0.33)], 0.014, 0.014, mat.acier, r, 8, 6); rb(0.09, 0.07, 0.06, 0.01, mat.noir, 0, 0.09, 0.33, r); } anime((t) => { r.rotation.y = calme ? 0.5 : t * 0.9; }); voyant(g, 0.5, y + 0.94, -0.05); voyant(g, -0.5, y + 0.94, -0.05, '#ff3b30', 0.04, 2.6);
    for (const [x, z, h] of [[-0.35, -0.4, 0.75], [0.3, -0.45, 0.95]]) cyl(0.012, 0.005, h, mat.acier, x, y + 0.86, z, g, 6);
    // Le mur d'écrans, dehors
    const m = groupe(1.8, -0.25, -0.3); rb(1.75, 0.1, 0.7, 0.02, mat.beton, 0, -0.05, 0, m); for (const x of [-0.75, 0.75]) rb(0.09, 1.65, 0.09, 0.02, mat.acier, x, 0.02, -0.12, m); const D = [courbes({ titre: 'Disponibilité', fond: '#0f2430' }), terminal([['#7dff9d', '● Switch 1   OK'], ['#7dff9d', '● Serveur    OK'], ['#ffc53d', '● Disque   82 %'], ['#ff7a59', '● Onduleur  !']], { fond: '#161d24', taille: 50 }), (c, l, h) => { c.fillStyle = '#0c2a1c'; c.fillRect(0, 0, l, h); c.strokeStyle = '#3fd07f'; c.lineWidth = 3; for (let i = 1; i < 5; i++) { c.beginPath(); c.arc(l / 2, h / 2, i * h * 0.11, 0, TAU); c.stroke(); } c.beginPath(); c.moveTo(l / 2, h / 2); c.lineTo(l / 2 + h * 0.34, h * 0.2); c.stroke(); c.fillStyle = '#aaffcc'; [[0.42, 0.35], [0.6, 0.62], [0.55, 0.3]].forEach(([a, b]) => { c.beginPath(); c.arc(l * a, h * b, 9, 0, TAU); c.fill(); }); }, courbes({ titre: 'Trafic', fond: '#241a35' })]; D.forEach((e, i) => ecran(m, (i % 2 - 0.5) * 0.84, i < 2 ? 1 : 0.4, 0, 0.76, 0.48, e, { bord: 0.025 })); lumiere(0, 1, 0.8, 1.6, 2.6, '#a9dcff', m);
    cableSol([[1.1, -0.35], [0.7, -0.45], [0.4, -0.7]], '#1b2024', 0.03);
  },
};
