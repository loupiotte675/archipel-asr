// Réseau : la baie de brassage et ses câbles de couleur, la borne Wi-Fi sur son mât.
export default {
  graine: 41, quai: 0.3, rochers: 1.1, forme: 1.15,
  plats: [[-0.5, -0.7, 1.9], [2.05, -0.3, 1]],
  chemins: [[[-0.9, 2.2], [-0.5, 0.7]], [[-0.9, 2.2], [0.9, 1.4], [1.9, 0.5]]],
  places: [[-0.5, -0.7, 1.35, 0.85], [2.05, -0.3, 0.42]],
  palmiers: [[-3.5, 0.9, 1.1, -0.45, 0.3], [3.4, 1.2, 0.95, 0.5, 0.3]],
  grands: [[-2.6, -2, 0.46, 0.8], [1.4, -2.7, 0.48, 2.2]], petits: [[-0.8, -3.05, 0.5, 1.5], [3.3, -0.9, 0.44, 4]],
  buissons: [[-2.3, -0.6, 0.32], [-3, -0.5, 0.28], [2.8, -1.6, 0.32], [0.9, -1.9, 0.3], [2.5, 1.9, 0.28], [-2.5, 2.1, 0.3], [1.1, 2.9, 0.24], [2.8, 0.4, 0.26]],
  lampes: [[-1.5, 1.7], [0.5, 2]],
  construire({ THREE: T, V3, C, M, mat, haut, pose, rb, bloc, cyl, groupe, tube, baie, cable, cableSol, planche, toit2, mobile, anime, voyant, lumiere, ecran, terminal, calme, ile }) {
    const g = groupe(-0.5, -0.7); rb(2.8, 0.16, 1.75, 0.04, mat.beton, 0, -0.06, 0, g);
    baie(g, -0.78, 0.1, -0.1, 0.06, { h: 1.75, l: 0.8, d: 0.72, genre: 'switch' }); baie(g, 0.12, 0.1, -0.12, 0, { h: 1.75, l: 0.8, d: 0.72, genre: 'switch' });
    // Abri : quatre poteaux et un toit de tôle
    for (const x of [-1.28, 1.28]) for (const z of [-0.72, 0.72]) rb(0.1, 2.15, 0.1, 0.02, planche('#e8dccb'), x, 0.08, z, g);
    toit2(g, 2.75, 1.7, 0.42, 2.2, mat.tole); for (const z of [-0.72, 0.72]) rb(2.7, 0.1, 0.09, 0.02, planche('#e8dccb'), 0, 2.13, z, g);
    // Table avec l'écran du technicien
    rb(0.62, 0.05, 0.46, 0.015, planche('#f3e6d3'), 0.86, 0.62, 0.05, g); for (const x of [0.6, 1.12]) for (const z of [-0.12, 0.22]) rb(0.05, 0.55, 0.05, 0.01, planche('#d9c7b0'), x, 0.08, z, g);
    ecran(g, 0.86, 0.86, 0, 0.5, 0.32, terminal([['#9fe0ff', 'SW-ETAGE-1'], ['#7dff9d', 'port 1  1 Gb/s'], ['#7dff9d', 'port 2  1 Gb/s'], ['#ff8f7a', 'port 3  coupé'], ['#7dff9d', 'port 4  PoE']], { taille: 46 }), { pied: 0.12 });
    // Des cordons de couleur sortent des ports, courent dans l'herbe et finissent par une prise RJ45
    const T5 = ['#1f7fe0', '#e5b31e', '#d93a2f', '#2ba84a', '#8a4fd0', '#ef7d22'];
    const fins = [[-2.55, 1.05, 0.7], [-1.75, 1.15, 0.2], [0.15, 1.35, -0.3], [1.25, 1.95, -0.7], [2.05, 1.15, -1], [-2.95, 0.2, 1.2]];
    fins.forEach(([x, z, a], i) => { const x0 = -1.5 + i * 0.29, y0 = haut(-0.5, -0.7) + 0.45 + (i % 3) * 0.4; cable([[x0, y0, -0.44], [x0, y0 - 0.02, -0.2], [x0 + (x - x0) * 0.1, haut(-0.5, 0.2) + 0.2, 0.1], [x0 + (x - x0) * 0.35, haut(x0, 0.5) + 0.05, 0.5 + z * 0.1], [x0 + (x - x0) * 0.75, haut(x, z) + 0.05, 0.4 + z * 0.55], [x - Math.sin(a) * 0.25, haut(x, z) + 0.06, z - Math.cos(a) * 0.25], [x, haut(x, z) + 0.07, z]], T5[i], 0.036, ile, 60);
      const p = groupe(x, z, a); rb(0.13, 0.13, 0.16, 0.03, M(T5[i], 0.55), 0, 0.01, 0, p); rb(0.17, 0.12, 0.26, 0.015, M('#dfeef2', 0.12, { transparent: true, opacity: 0.6 }), 0, 0.015, 0.2, p); for (let k = 0; k < 8; k++) rb(0.011, 0.012, 0.1, 0.002, mat.laiton, -0.063 + k * 0.018, 0.128, 0.27, p); });
    // La borne Wi-Fi
    const m = groupe(2.05, -0.3); rb(0.5, 0.12, 0.5, 0.03, mat.beton, 0, -0.04, 0, m); cyl(0.05, 0.035, 2.5, mat.acier, 0, 0.06, 0, m, 16); rb(0.05, 0.05, 0.4, 0.01, mat.acier, 0, 2.38, 0.18, m);
    const b = new T.Group(); b.position.set(0, 2.42, 0.42); b.rotation.x = 0.35; m.add(b); const d = pose(new T.LatheGeometry([[0, 0.1], [0.26, 0.095], [0.34, 0.06], [0.35, 0.02], [0.33, 0], [0, 0]].map((q) => new T.Vector2(...q)), 40), M('#f7f8f8', 0.35, { side: T.DoubleSide }), 0, 0, 0, b); d.rotation.x = Math.PI / 2;
    const an = pose(new T.TorusGeometry(0.2, 0.014, 8, 40), M('#8fd0ff', 0.3, { emissive: '#2f9bff', emissiveIntensity: 1.6 }), 0, 0, 0.1, b); an.castShadow = false;
    const ondes = [0, 1, 2].map(() => { const q = mobile(pose(new T.TorusGeometry(0.34, 0.012, 8, 44), M('#8fd0ff', 0.4, { transparent: true, opacity: 0.5, emissive: '#5fb8ff', emissiveIntensity: 1, depthWrite: false }), 0, 0, 0.2, b)); q.castShadow = false; return q; });
    anime((t) => ondes.forEach((q, i) => { const u = calme ? (i + 1) / 4 : (t * 0.35 + i / 3) % 1; q.scale.setScalar(0.5 + u * 1.5); q.position.z = 0.14 + u * 0.75; q.material.opacity = (1 - u) * 0.6; }));
    cableSol([[1.9, -0.25], [1.4, -0.1], [0.9, -0.3]], '#e8ecee', 0.024);
    lumiere(-0.5, 2.2, 0.5, 2.2, 4, '#cfe4ff'); lumiere(2.05, 2.9, 0.6, 1.2, 3, '#7fc4ff');
  },
};
