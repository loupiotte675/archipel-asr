// Docker et web : les conteneurs empilés et la petite grue.
export default {
  graine: 277, quai: 0.45, rochers: 1.2, forme: 1.1, vue: { y: 0.7 },
  plats: [[0.2, -0.6, 2.7]], collines: [],
  chemins: [[[-0.7, 2.4], [-0.3, 1.3]]],
  places: [[0.2, -0.65, 2.45, 1.15]],
  palmiers: [[-3.6, 0.8, 1, -0.45, 0.3], [3.65, 0.9, 1, 0.4, 0.3]],
  grands: [[-0.4, -2.9, 0.46, 0.7]], petits: [[2.3, -2.6, 0.44, 2], [-2.9, -2, 0.42, 4]],
  buissons: [[-2.4, 1.2, 0.3], [2.7, 1.1, 0.3], [1.5, 1.9, 0.26], [-1.8, 2, 0.24], [3.1, -0.5, 0.28]],
  lampes: [[-1.3, 1.65], [1.3, 1.5]],
  construire({ THREE: T, V3, C, M, TAU, mat, pose, rb, bloc, cyl, groupe, tube, ecran, terminal, planche, lum, lumiere, mobile, anime, voyant, matiere, toile, futs, caisses, modele, calme, haut }) {
    const g = groupe(0.2, -0.65); bloc(4.8, 0.14, 2.25, mat.beton, 0, -0.07, 0, g, 1.3);
    // Un conteneur : tôle ondulée, montants, portes et étiquette
    const K = {}, tole = (c) => (K[c] ??= matiere('conteneur', c, 0.55, { metalness: 0.15 }));
    const conteneur = (p, x, y, z, a, c, nom) => { const k = new T.Group(); k.position.set(x, y, z); k.rotation.y = a; p.add(k); const L = 1.5, H = 0.6, D = 0.6, m = tole(c), f = M(C(c).multiplyScalar(0.55), 0.5); rb(L, H, D, 0.005, m, 0, 0, 0, k); for (let i = 0; i < 26; i++) for (const s of [-1, 1]) rb(0.028, H - 0.08, 0.016, 0.004, m, -L / 2 + 0.05 + i * 0.056, 0.04, s * D / 2, k); for (const X of [-1, 1]) for (const Z of [-1, 1]) rb(0.05, H + 0.01, 0.05, 0.006, f, X * (L / 2 - 0.015), 0, Z * (D / 2 - 0.01), k); for (const Y of [0, H - 0.045]) for (const Z of [-1, 1]) rb(L, 0.05, 0.05, 0.006, f, 0, Y, Z * (D / 2 - 0.005), k); for (const Y of [0, H - 0.045]) for (const X of [-1, 1]) rb(0.05, 0.05, D, 0.006, f, X * (L / 2 - 0.01), Y, 0, k);
      for (const Z of [-0.2, -0.08, 0.08, 0.2]) cyl(0.01, 0.01, H - 0.08, mat.acier, L / 2 + 0.018, 0.04, Z, k, 6); if (nom) { const t = toile(256, 96, (q) => { q.clearRect(0, 0, 256, 96); q.fillStyle = '#fff'; q.font = '700 68px sans-serif'; q.textAlign = 'center'; q.fillText(nom, 128, 72); }), e = pose(new T.PlaneGeometry(0.62, 0.23), M('#fff', 0.6, { map: t, alphaTest: 0.4 }), 0, H / 2, D / 2 + 0.013, k); e.castShadow = false; } return k; };
    conteneur(g, -1.05, 0.07, 0.42, 0, '#2f78d0', 'web'); conteneur(g, 0.5, 0.07, 0.42, 0, '#d8492f', 'api'); conteneur(g, -1.05, 0.07, -0.25, 0, '#2f9e6b'); conteneur(g, 0.5, 0.07, -0.25, 0, '#e8a21f');
    conteneur(g, -1.12, 0.68, 0.38, 0.04, '#f0b429', 'base'); conteneur(g, 0.42, 0.68, 0.4, -0.03, '#3aa0b8', 'cache'); conteneur(g, -0.6, 0.68, -0.26, 0, '#b34a7a'); conteneur(g, -0.75, 1.29, 0.3, -0.05, '#dfe4e6', 'proxy');
    { // La grue portique : jambes, poutre, chariot, câbles, et un conteneur suspendu qui monte et descend
      const j = M('#f2b21c', 0.45), H = 2.6; for (const x of [1.45, 2.2]) for (const z of [-0.95, 0.95]) rb(0.1, H, 0.1, 0.01, j, x, 0.07, z, g); for (const z of [-0.95, 0.95]) { rb(0.85, 0.1, 0.1, 0.01, j, 1.825, H * 0.42, z, g); tube([V3(1.45, 0.15, z), V3(2.2, H * 0.42, z)], 0.025, 0.025, j, g, 1, 6); } for (const x of [1.45, 2.2]) rb(0.1, 0.12, 2, 0.01, j, x, H, 0, g);
      for (const z of [-0.28, 0.28]) rb(4.1, 0.13, 0.08, 0.01, j, 0.35, H + 0.12, z, g); for (let i = 0; i < 15; i++) tube([V3(-1.65 + i * 0.27, H + 0.18, -0.28), V3(-1.52 + i * 0.27, H + 0.18, 0.28)], 0.012, 0.012, j, g, 1, 5); tube([V3(1.82, H + 0.95, 0), V3(-1.4, H + 0.24, 0)], 0.014, 0.014, mat.acier, g, 1, 5); tube([V3(1.82, H + 0.95, 0), V3(2.35, H + 0.24, 0)], 0.014, 0.014, mat.acier, g, 1, 5); for (const x of [1.5, 2.15]) tube([V3(x, H + 0.1, 0), V3(1.82, H + 0.97, 0)], 0.035, 0.035, j, g, 1, 7);
      rb(0.42, 0.4, 0.42, 0.03, M('#e9edef', 0.4), 1.82, H - 0.42, 0.55, g); rb(0.36, 0.2, 0.02, 0.005, mat.verre, 1.82, H - 0.3, 0.765, g); voyant(g, 1.82, H + 1.02, 0, '#ffb02e', 0.04);
      const c = mobile(new T.Group()); g.add(c); rb(0.42, 0.14, 0.66, 0.02, mat.noir, 0, H + 0.02, 0, c); const s = new T.Group(); s.userData.mobile = true; c.add(s); rb(1.3, 0.05, 0.5, 0.01, j, 0, 0.62, 0, s); conteneur(s, 0, 0, 0, 0, '#6a5acd', 'test'); const F = [[-0.15, -0.2], [0.15, -0.2], [-0.15, 0.2], [0.15, 0.2]].map(([x, z]) => { const f = mobile(pose(new T.CylinderGeometry(0.009, 0.009, 1, 6), mat.noir, x, 0, z, c)); return f; });
      anime((t) => { const u = calme ? 0.4 : t * 0.16; c.position.x = 0.62 + Math.sin(u) * 0.3; s.position.y = 1.62 + Math.sin(u * 1.7) * 0.16; const b = s.position.y + 0.66, h = H + 0.04 - b; F.forEach((f) => { f.scale.y = Math.max(0.05, h); f.position.y = b + h / 2; }); }); }
    ecran(g, -2.05, 0.65, 0.75, 0.62, 0.4, terminal([['#8fd0ff', '$ docker ps'], ['#7dff9d', 'web     Up 3 j'], ['#7dff9d', 'api     Up 3 j'], ['#7dff9d', 'base    Up 9 j'], ['#ffd76a', 'test    Créé']], { fond: '#0f2233', taille: 48 }), { pied: 0.52, ry: 0.25 });
    futs([[2.75, 0.55, 0.5, 0.4, '#2f78d0'], [2.95, 0.25, 0.5, 2, '#d8492f']]); caisses([[-2.75, -0.3, 0.6, 0.4]]); lumiere(0.3, 1.8, 1.4, 2.6, 4.2, '#ffdca8', g);
    { const [x, z] = [-3.4, 4.6]; modele('ocean_buoy', [[x, z, 0.5, 0.4, null, 0.02]], null); }
  },
};
