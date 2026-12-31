// Windows Server : une rangée de baies de serveurs sous un abri.
export default {
  graine: 149, quai: -0.15, rochers: 2.4, forme: 1.25,
  plats: [[0, -0.7, 2.6]],
  chemins: [[[0.2, 2.4], [0, 1.2]]],
  places: [[0, -0.75, 2.15, 1.05]],
  palmiers: [[-3.55, 0.9, 1, -0.45, 0.3], [3.55, 1, 1.05, 0.45, 0.3]],
  grands: [[-1.7, -2.8, 0.48, 0.4], [2.3, -2.6, 0.46, 2.6]], petits: [[0.4, -3.2, 0.48, 1], [-3.2, -1.4, 0.44, 4]],
  buissons: [[-2.6, 0.7, 0.3], [2.7, 0.5, 0.3], [-1.9, 1.7, 0.26], [1.8, 1.9, 0.28], [3, -0.7, 0.28], [0.9, 2.7, 0.22]],
  lampes: [[-0.75, 1.65], [1.05, 1.65]],
  construire({ THREE: T, V3, M, mat, pose, rb, bloc, cyl, groupe, tube, baie, toit2, pignon, planche, lum, lumiere, ecran, courbes, mobile, anime, TAU, cable, voyant, futs, caisses }) {
    const g = groupe(0, -0.75); bloc(4.1, 0.2, 2, mat.beton, 0, -0.08, 0, g, 1.4); for (let i = 0; i < 2; i++) bloc(1.2, 0.07, 0.22, mat.beton, 0, 0.02 - i * 0.07, 1.1 + i * 0.2, g);
    for (let i = 0; i < 5; i++) baie(g, -1.4 + i * 0.7, 0.12, -0.35, 0, { h: 1.6, l: 0.62, d: 0.7 });
    const p = planche('#f0dfc6', 2); for (const x of [-1.92, 0, 1.92]) for (const z of [-0.88, 0.88]) rb(0.12, 2.15, 0.12, 0.02, p, x, 0.1, z, g); for (const z of [-0.88, 0.88]) rb(4, 0.13, 0.1, 0.02, p, 0, 2.2, z, g); for (const x of [-1.92, 0, 1.92]) rb(0.1, 0.12, 1.8, 0.02, p, x, 2.2, 0, g);
    toit2(g, 4.05, 2, 0.5, 2.3, mat.tole, { debord: 0.14 }); for (const x of [-1.95, 1.95]) pignon(g, 1.9, 0.46, x, 2.31, 0, planche('#dcc7a8'));
    // Mur du fond ajouré, chemin de câbles et lampes suspendues
    for (let i = 0; i < 6; i++) rb(3.8, 0.2, 0.04, 0.01, p, 0, 0.25 + i * 0.32, -0.9, g); rb(3.6, 0.05, 0.3, 0.01, mat.acier, 0, 1.98, -0.35, g); ['#1f7fe0', '#e5b31e', '#2ba84a', '#d93a2f'].forEach((c, i) => cable([[-1.75, 2.05, -0.44 + i * 0.05], [0, 2.045, -0.42 + i * 0.05], [1.75, 2.05, -0.44 + i * 0.05]], c, 0.02, g, 12)); for (let i = 0; i < 5; i++) cable([[-1.4 + i * 0.7, 2.05, -0.3], [-1.35 + i * 0.7, 1.9, -0.25], [-1.4 + i * 0.7, 1.75, -0.3]], ['#1f7fe0', '#2ba84a'][i % 2], 0.018, g, 10);
    for (const x of [-1, 1]) { cyl(0.008, 0.008, 0.25, mat.noir, x, 1.95, 0.45, g, 6); pose(new T.ConeGeometry(0.17, 0.13, 24, 1, true), M('#2f6f58', 0.4, { side: T.DoubleSide }), x, 1.92, 0.45, g); const v = pose(new T.SphereGeometry(0.045, 12, 10), lum('#ffe2b0', 6), x, 1.88, 0.45, g); v.castShadow = false; lumiere(x, 1.7, 0.6, 2, 3.2, '#ffd9a0', g); }
    // Le poste de contrôle et la climatisation
    rb(0.75, 0.05, 0.42, 0.015, planche('#f6e4c9'), 1.35, 0.72, 0.62, g); for (const x of [1.04, 1.66]) rb(0.05, 0.62, 0.36, 0.01, planche('#d8c3a4'), x, 0.1, 0.62, g); const e = ecran(g, 1.35, 0.94, 0.55, 0.52, 0.32, courbes({ titre: 'Serveurs' }), { pied: 0.12 });
    { const c = groupe(2.72, -0.6, -0.3); rb(0.75, 0.75, 0.5, 0.04, M('#dfe4e6', 0.45), 0, 0.02, 0, c); pose(new T.TorusGeometry(0.27, 0.018, 8, 32), mat.noir, 0, 0.4, 0.26, c); const h = mobile(new T.Group()); h.position.set(0, 0.4, 0.258); c.add(h); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, q = pose(new T.PlaneGeometry(0.23, 0.12), M('#59646b', 0.5, { side: T.DoubleSide }), Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0, h); q.rotation.z = a; } anime((t) => { h.rotation.z = t * 5; }); tube([V3(-0.3, 0.6, -0.2), V3(-0.55, 0.65, -0.25), V3(-0.8, 0.5, -0.2)], 0.035, 0.035, mat.noir, c, 14, 8); }
    caisses([[-2.65, -0.35, 0.62, 0.5]]); voyant(g, 0, 2.62, 0.98, '#46d07c', 0.03, 1);
  },
};
