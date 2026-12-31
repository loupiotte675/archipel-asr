// Poste de travail : le grand établi en bois, un PC ouvert, un tournevis et des pièces.
export default {
  graine: 77, quai: -0.25, rochers: 2.7,
  plats: [[0, -0.5, 2.3]],
  chemins: [[[0.2, 2.3], [0, 1]]],
  places: [[0, -0.55, 1.85, 0.95], [2.3, 0.75, 0.5]],
  palmiers: [[-3.5, 0.5, 1.05, -0.45, 0.3], [3.45, 1.1, 1, 0.45, 0.3]],
  grands: [[-1.4, -2.8, 0.46, 0.2], [2.7, -1.9, 0.45, 2.9]], petits: [[0.9, -3.1, 0.5, 2], [-3.1, -1.4, 0.44, 4]],
  buissons: [[-2.6, 1.4, 0.3], [2.9, 0, 0.3], [-2.7, -0.4, 0.3], [2.2, 2.2, 0.26], [-1.2, 2.5, 0.28], [0, -2.1, 0.32], [1.6, -2, 0.3]],
  lampes: [[-1.6, 1.4], [1.3, 1.75]],
  construire({ THREE: T, V3, C, M, TAU, entre, mat, haut, pose, rb, bloc, cyl, groupe, tube, ecran, terminal, planche, lum, lumiere, mobile, anime, voyant, modele, cartons, toile }) {
    const g = groupe(0, -0.55), B = planche('#f6e4c9', 2), Bf = planche('#cdb596', 2), Y = 0.86;
    // L'établi
    for (let i = 0; i < 5; i++) rb(3.5, 0.1, 0.27, 0.015, i % 2 ? B : planche('#ead4b4', 2), 0, Y - 0.1, -0.56 + i * 0.28, g);
    for (const x of [-1.55, 1.55]) for (const z of [-0.5, 0.5]) rb(0.17, Y - 0.08, 0.17, 0.02, Bf, x, -0.04, z, g); rb(3.1, 0.05, 1, 0.01, Bf, 0, 0.18, 0, g); for (const z of [-0.5, 0.5]) rb(3, 0.12, 0.06, 0.01, Bf, 0, Y - 0.22, z, g);
    rb(0.95, 0.24, 0.06, 0.015, B, 0.8, Y - 0.35, 0.56, g); cyl(0.035, 0.035, 0.05, mat.laiton, 0.8, Y - 0.25, 0.6, g, 14).rotation.x = Math.PI / 2;
    // Le panneau du fond et ses outils
    for (let i = 0; i < 5; i++) rb(3.4, 0.27, 0.05, 0.012, i % 2 ? Bf : planche('#dcc4a2', 2), 0, Y + i * 0.275, -0.68, g); for (const x of [-1.6, 1.6]) rb(0.1, 1.45, 0.1, 0.02, Bf, x, Y, -0.7, g);
    const acier = mat.acier, rouge = M('#d2392c', 0.4), jaune = M('#f2b705', 0.45), z = -0.61;
    { const q = new T.Group(); q.position.set(-1.25, Y + 0.95, z); q.rotation.z = 0.12; g.add(q); rb(0.06, 0.62, 0.05, 0.02, planche('#e2b77d'), 0, -0.42, 0, q); rb(0.34, 0.12, 0.09, 0.03, acier, 0.02, 0.18, 0, q); } // marteau
    for (let i = 0; i < 4; i++) { const x = -0.78 + i * 0.17; cyl(0.016, 0.014, 0.34 - i * 0.03, acier, x, Y + 0.55 + i * 0.03, z, g, 8); cyl(0.034, 0.04, 0.2, i % 2 ? jaune : rouge, x, Y + 0.88, z, g, 12); } // tournevis pendus
    { const f = new T.Shape(); f.absarc(0, 0, 0.12, 0.5, TAU - 0.5, false); f.lineTo(0.05, -0.03); f.lineTo(0.05, 0.03); const k = pose(new T.ExtrudeGeometry(f, { depth: 0.03, bevelSize: 0.008, bevelThickness: 0.008 }), acier, 0.15, Y + 1.12, z, g); k.rotation.z = Math.PI / 2; rb(0.07, 0.5, 0.03, 0.02, acier, 0.15, Y + 0.52, z + 0.015, g); } // clé
    { const c = pose(new T.TorusGeometry(0.16, 0.03, 8, 30), M('#1f7fe0', 0.6), 0.62, Y + 0.95, z + 0.02, g); const c2 = pose(new T.TorusGeometry(0.13, 0.03, 8, 30), M('#1f7fe0', 0.6), 0.62, Y + 0.95, z + 0.06, g); }
    // L'écran et le clavier
    ecran(g, -0.95, Y + 0.24, -0.25, 0.86, 0.5, terminal([['#ffffff', 'Préparation du PC'], ['#7dff9d', '✓ Windows installé'], ['#7dff9d', '✓ Pilotes'], ['#ffd76a', '… Mises à jour 64 %'], ['#8fb6cc', '  Chiffrement']], { fond: '#12406b', taille: 36 }), { ry: 0.18, pied: 0.22 });
    { const k = new T.Group(); k.position.set(-0.88, Y, 0.3); k.rotation.y = 0.12; g.add(k); rb(0.78, 0.035, 0.27, 0.015, M('#23292e', 0.5), 0, 0, 0, k); for (let i = 0; i < 4; i++) for (let j = 0; j < 13; j++) rb(0.046, 0.022, 0.046, 0.008, M('#e6e8e8', 0.5), -0.342 + j * 0.057, 0.03, -0.09 + i * 0.058, k); }
    { // Le PC ouvert, posé debout : carte mère, ventilateurs, mémoire, câbles
      const p = new T.Group(); p.position.set(0.55, Y, -0.12); p.rotation.y = -0.12; g.add(p); const c = M('#2a3138', 0.4), W = 1.02, H = 1.0, D = 0.42;
      rb(W, 0.03, D, 0.01, c, 0, 0, 0, p); rb(W, 0.03, D, 0.01, c, 0, H - 0.03, 0, p); rb(W, H, 0.025, 0.01, c, 0, 0, -D / 2, p); rb(0.03, H, D, 0.01, c, -W / 2, 0, 0, p); rb(0.05, H, D, 0.015, M('#171c20', 0.35), W / 2, 0, 0, p);
      rb(0.68, 0.72, 0.02, 0.005, M('#14573c', 0.55), -0.1, 0.24, -0.17, p); for (let i = 0; i < 26; i++) rb(entre(0.02, 0.07), entre(0.015, 0.05), 0.02, 0.004, [M('#1b2024', 0.45), acier, mat.laiton][i % 3], entre(-0.4, 0.2), entre(0.27, 0.9), -0.155, p);
      for (let i = 0; i < 4; i++) rb(0.022, 0.34, 0.07, 0.004, i % 2 ? rouge : M('#1a7f4e', 0.5), 0.1 + i * 0.038, 0.52, -0.12, p); rb(0.6, 0.12, 0.2, 0.02, M('#30373d', 0.35), -0.1, 0.36, -0.05, p); rb(0.4, 0.17, 0.3, 0.015, M('#8d969c', 0.45), -0.25, 0.03, 0, p);
      for (const [x, y, r] of [[-0.12, 0.7, 0.13], [0.36, 0.7, 0.13], [0.36, 0.36, 0.13]]) { const f = new T.Group(); f.position.set(x, y, -0.06); p.add(f); pose(new T.TorusGeometry(r, 0.014, 8, 34), M('#8fd8ff', 0.3, { emissive: '#28a7ff', emissiveIntensity: 1.5 }), 0, 0, 0.03, f).castShadow = false; const h = mobile(new T.Group()); f.add(h); for (let i = 0; i < 7; i++) { const l = pose(new T.PlaneGeometry(r * 0.8, r * 0.42), M('#39424a', 0.5, { side: T.DoubleSide }), 0, 0, 0, h), a = i / 7 * TAU; l.position.set(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, 0.02); l.rotation.set(0, 0, a); l.rotateX(0.55); } anime((t) => { h.rotation.z = -t * 5; }); }
      for (const [c2, k] of [['#f2b705', 0], ['#d2392c', 0.03], ['#1b2024', 0.06]]) tube([V3(-0.1, 0.18 + k, 0.05), V3(0.05, 0.25 + k, 0.17), V3(0.25, 0.3, 0.15), V3(0.28, 0.42 + k, -0.1)], 0.012, 0.012, M(c2, 0.5), p, 16, 6); voyant(p, W / 2 + 0.02, 0.85, 0.215, '#46d07c', 0.015, 1.2);
      const v = rb(W, H, 0.025, 0.01, c, 0, 0, 0, g); v.position.set(1.42, Y + 0.44, -0.42); v.rotation.set(-0.22, -0.25, 0); v.scale.set(0.55, 0.88, 1); }
    // Pièces détachées sur l'établi et dans l'herbe
    for (let i = 0; i < 9; i++) cyl(0.02, 0.02, 0.012, acier, entre(1.05, 1.5), Y, entre(0.1, 0.45), g, 6); { const m = rb(0.44, 0.02, 0.12, 0.004, M('#1a7f4e', 0.5), 0.1, Y, 0.42, g); m.rotation.y = 0.3; for (let i = 0; i < 6; i++) { const q = rb(0.045, 0.012, 0.07, 0.003, M('#1b2024', 0.4), 0.1 + (i - 2.5) * 0.062, Y + 0.02, 0.42 - (i - 2.5) * 0.019, g); q.rotation.y = 0.3; } } rb(0.3, 0.06, 0.4, 0.015, M('#aab2b6', 0.35, { metalness: 0.5 }), 1.25, Y, 0.2, g).rotation.y = 0.4;
    { // Le grand tournevis, planté devant
      const t = groupe(-2.15, 0.85, 0.3); t.rotation.z = -0.32; cyl(0.045, 0.045, 0.85, acier, 0, -0.1, 0, t, 14); rb(0.13, 0.12, 0.035, 0.01, acier, 0, -0.12, 0, t); const h = pose(new T.LatheGeometry([[0, 0], [0.1, 0], [0.12, 0.08], [0.1, 0.16], [0.14, 0.26], [0.15, 0.5], [0.12, 0.66], [0, 0.7]].map((q) => new T.Vector2(...q)), 20), rouge, 0, 0.74, 0, t); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; rb(0.03, 0.34, 0.03, 0.012, M('#1b2024', 0.6), Math.cos(a) * 0.145, 1.02, Math.sin(a) * 0.145, t); } }
    modele('tool_cart', [[2.3, 0.75, 0.82, -0.6]], null); cartons([[1.45, 1.05, 0.55, 0.4], [-1.05, 1.35, 0.5, 2]]);
    lumiere(-0.7, 1.75, 0.35, 2.6, 3.4, '#ffd9a0', g); { const l = groupe(0.05, -0.55); tube([V3(-0.2, Y + 1.25, -0.6), V3(-0.2, Y + 1.5, -0.4), V3(-0.2, Y + 1.42, -0.1)], 0.014, 0.014, mat.noir, l, 14, 6); const a = pose(new T.ConeGeometry(0.17, 0.15, 24, 1, true), M('#1f6f7c', 0.4, { side: T.DoubleSide }), -0.2, Y + 1.36, -0.08, l); const v = pose(new T.SphereGeometry(0.05, 14, 10), lum('#ffe2a8', 6), -0.2, Y + 1.32, -0.08, l); v.castShadow = false; }
  },
};
