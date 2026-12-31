// Virtualisation : une grosse machine ouverte, avec plusieurs petits ordinateurs qui tournent dedans.
export default {
  graine: 113, quai: -0.4, rochers: 0.9, forme: 1.1,
  plats: [[0.2, -0.6, 2.4]],
  chemins: [[[0.3, 2.3], [0.2, 1.2]]],
  places: [[0.2, -0.65, 1.75, 1], [-2.35, 0.55, 0.45]],
  palmiers: [[3.5, 0.9, 1.05, 0.5, 0.25], [-3.5, 1.2, 0.95, -0.45, 0.35]],
  grands: [[-2.4, -2.2, 0.48, 0.4], [1.6, -2.8, 0.46, 2]], petits: [[3, -1.5, 0.46, 3], [-0.6, -3.2, 0.46, 1]],
  buissons: [[2.5, 0.3, 0.3], [-2.6, -0.7, 0.3], [2.5, 1.9, 0.28], [-1.6, 1.7, 0.26], [0.4, -2.2, 0.3], [1.6, 1.4, 0.24]],
  lampes: [[-0.9, 1.6], [1.35, 1.75]],
  construire({ THREE: T, V3, M, TAU, mat, pose, rb, bloc, cyl, groupe, tube, ecran, terminal, courbes, planche, lum, lumiere, mobile, anime, voyant, engrenage, fumee, cableSol, caisses, matiere, haut }) {
    const g = groupe(0.2, -0.65), c = M('#2f5f78', 0.42), n = mat.noir, W = 3.1, H = 2.05, D = 1.5; rb(W + 0.3, 0.16, D + 0.3, 0.04, mat.beton, 0, -0.06, 0, g);
    // La grosse caisse, ouverte devant
    rb(W, 0.12, D, 0.05, c, 0, 0.1, 0, g); rb(W, 0.14, D, 0.05, c, 0, H, 0, g); rb(W, H, 0.08, 0.03, M('#22485c', 0.5), 0, 0.1, -D / 2 + 0.04, g); for (const s of [-1, 1]) { rb(0.14, H, D, 0.05, c, s * (W / 2 - 0.07), 0.1, 0, g); for (let i = 0; i < 9; i++) rb(0.012, 0.03, 0.8, 0.005, n, s * W / 2, 0.6 + i * 0.09, 0, g); }
    rb(W - 0.2, 0.06, D - 0.12, 0.01, c, 0, 1.1, 0, g); for (const x of [-0.5, 0.5]) rb(0.06, H - 0.1, D - 0.12, 0.01, c, x, 0.16, 0, g);
    // Six machines virtuelles, chacune avec son écran et son système
    const E = [terminal([['#7dff9d', 'srv-web'], ['#fff', 'En marche']], { fond: '#0d3f2c', taille: 62 }), courbes({ titre: 'srv-fichiers' }), terminal([['#ffd76a', 'srv-compta'], ['#fff', 'En pause']], { fond: '#4a3710', taille: 62 }), terminal([['#8fd0ff', 'poste-test'], ['#fff', '> ping ok']], { fond: '#0f2f5f', taille: 62 }), terminal([['#ff9d8a', 'srv-ancien'], ['#fff', 'Arrêtée']], { fond: '#46201c', taille: 62 }), courbes({ titre: 'srv-mail', fond: '#1d1838' })];
    E.forEach((e, i) => { const x = (i % 3 - 1) * 1, y = i < 3 ? 1.32 : 0.36; ecran(g, x, y, 0.22, 0.74, 0.46, e, { pied: 0.1 }); rb(0.8, 0.12, 0.45, 0.02, M('#cfd6da', 0.45), x, y - 0.17, -0.1, g); voyant(g, x + 0.32, y - 0.11, 0.135, ['#46d07c', '#46d07c', '#ffc53d', '#46d07c', '#ff5a4d', '#46d07c'][i], 0.018, 1.5 + i * 0.3); });
    // Sur le toit : ventilateurs et tuyaux ; sur le côté : engrenages
    for (const x of [-0.95, 0.05]) { cyl(0.36, 0.36, 0.13, n, x, H + 0.14, 0, g, 32); const h = mobile(new T.Group()); h.position.set(x, H + 0.29, 0); g.add(h); for (let i = 0; i < 6; i++) { const p = pose(new T.PlaneGeometry(0.3, 0.13), M('#aeb9bf', 0.4, { side: T.DoubleSide }), 0, 0, 0, h), a = i / 6 * TAU; p.position.set(Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17); p.rotation.set(-Math.PI / 2 + 0.4, 0, -a, 'YXZ'); } anime((t) => { h.rotation.y = t * 4; }); const r = pose(new T.TorusGeometry(0.35, 0.02, 8, 36), mat.acier, x, H + 0.3, 0, g); r.rotation.x = Math.PI / 2; }
    tube([V3(1.05, H + 0.1, -0.2), V3(1.05, H + 0.55, -0.2), V3(1.4, H + 0.62, -0.2), V3(1.75, H + 0.4, -0.2), V3(1.78, 0.9, -0.2), V3(1.78, 0.05, -0.2)], 0.075, 0.075, mat.laiton, g, 50, 12); cyl(0.1, 0.13, 0.4, mat.laiton, 1.05, H + 0.1, 0.35, g); { const q = V3(1.05, H + 0.6, 0.35).applyMatrix4(g.matrixWorld.identity().compose(g.position, g.quaternion, g.scale)); fumee(q.x, q.y, q.z, 1, 0.8, 10); }
    const e1 = engrenage(g, 0.4, 14, 0.08, matiere('metal', '#d9b46a', 0.4, { metalness: 0.6 }), -W / 2 - 0.12, 0.72, 0.35), e2 = engrenage(g, 0.24, 9, 0.08, matiere('metal', '#b9c2c6', 0.4, { metalness: 0.6 }), -W / 2 - 0.12, 1.36, 0.42); for (const e of [e1, e2]) e.rotation.y = Math.PI / 2; anime((t) => { e1.rotation.x = 0; e1.children.forEach((m) => { m.rotation.z = t * 0.5; }); e2.children.forEach((m) => { m.rotation.z = -t * 0.8; }); });
    cableSol([[-1.4, -0.2], [-2, 0.1], [-2.35, 0.55], [-2.9, 0.3], [-4.6, 0.9], [-6.5, 0.6]], '#1b2024', 0.045); caisses([[2.4, -0.45, 0.6, 0.3], [2.35, -0.42, 0.45, 1.6, null, haut(2.4, -0.45) + 0.27]]);
    lumiere(0, 1.75, 1.1, 2.2, 3.4, '#bfe3ff', g);
  },
};
