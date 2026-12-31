// Téléphonie : le grand téléphone de bureau, l'antenne relais et le câble qui part vers la mer.
export default {
  graine: 23, quai: -0.35, rochers: 0.5,
  plats: [[0.75, -0.3, 1.9], [-2, -0.9, 1.4]],
  chemins: [[[0.6, 2.4], [0.75, 1.35]], [[0.6, 2.4], [-0.6, 1.4], [-1.7, 0.1]]],
  places: [[0.75, -0.3, 1.25, 1.1, -0.1], [-2, -0.9, 0.85]],
  palmiers: [[3.5, 0.6, 1.05, 0.5, 0.2], [-3.4, 1.35, 0.95, -0.5, 0.3], [3.1, 1.5, 0.8, 0.4, 0.4]],
  grands: [[0.5, -2.9, 0.5, 1.1], [2.7, -2, 0.42, 3]], petits: [[-0.8, -3, 0.48, 2], [-3.2, -1.7, 0.42, 5]],
  buissons: [[2.4, -1.4, 0.32], [-0.6, -1.8, 0.3], [-3, 0.2, 0.3], [2.6, 1.9, 0.28], [-1.6, 2.2, 0.28], [-0.5, 2.9, 0.22], [2.9, -0.3, 0.3], [1.5, -1.9, 0.3]],
  lampes: [[-0.35, 2.1], [1.7, 2]],
  construire({ THREE: T, V3, M, TAU, al, mat, haut, pose, rb, bloc, cyl, groupe, tube, ecran, cable, cableSol, lum, voyant, rambarde, cartons, lumiere, toile }) {
    const noir = M('#20262b', 0.42), gris = M('#3a434a', 0.45), clair = M('#d9dee0', 0.4);
    { // Le téléphone, incliné vers l'avant
      const g = groupe(0.75, -0.3, -0.1); g.scale.setScalar(1.12); rb(2.05, 0.14, 1.75, 0.06, noir, 0, -0.03, 0, g); rb(1.7, 0.5, 0.5, 0.06, gris, 0, 0.05, -0.55, g);
      const p = new T.Group(); p.position.set(0, 0.42, 0.02); p.rotation.x = 0.42; g.add(p); rb(1.95, 0.2, 1.7, 0.09, noir, 0, 0, 0, p); rb(1.3, 0.03, 1.56, 0.02, gris, 0.27, 0.19, 0, p);
      const e = toile(512, 256, (c, l, h) => { c.fillStyle = '#d5ecf5'; c.fillRect(0, 0, l, h); c.fillStyle = '#0c4a63'; c.font = '700 44px sans-serif'; c.fillText('Accueil', 26, 60); c.fillText('09:41', l - 150, 60); c.font = '600 32px sans-serif'; ['101  Compta', '102  Support', '103  Direction'].forEach((t, i) => { c.fillStyle = '#0c4a63'; c.fillText(t, 26, 118 + i * 48); c.fillStyle = i === 1 ? '#e5484d' : '#2ba84a'; c.beginPath(); c.arc(l - 50, 107 + i * 48, 13, 0, TAU); c.fill(); }); });
      const v = pose(new T.PlaneGeometry(0.98, 0.5), M('#fff', 0.25, { map: e, emissive: '#fff', emissiveMap: e, emissiveIntensity: 0.55 }), 0.27, 0.226, -0.46, p); v.rotation.x = -Math.PI / 2; v.castShadow = false; rb(1.08, 0.012, 0.6, 0.005, M('#0d1114', 0.2), 0.27, 0.212, -0.46, p);
      const chif = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
      chif.forEach((c, i) => { const x = 0.02 + (i % 3) * 0.235, z = 0.03 + Math.floor(i / 3) * 0.19, k = rb(0.19, 0.06, 0.145, 0.025, clair, x, 0.2, z, p), t = toile(64, 64, (q) => { q.fillStyle = '#d9dee0'; q.fillRect(0, 0, 64, 64); q.fillStyle = '#1b2024'; q.font = '700 46px sans-serif'; q.textAlign = 'center'; q.fillText(c, 32, 49); }), f = pose(new T.PlaneGeometry(0.11, 0.11), M('#fff', 0.5, { map: t }), x, 0.263, z, p); f.rotation.x = -Math.PI / 2; f.castShadow = false; });
      for (let i = 0; i < 5; i++) { rb(0.17, 0.05, 0.09, 0.02, M('#8f9aa0', 0.45), 0.79, 0.2, 0.02 + i * 0.145, p); const q = pose(new T.CylinderGeometry(0.018, 0.018, 0.02, 12), lum(i === 1 ? '#ff5a4d' : '#46d07c', 3), 0.655, 0.215, 0.02 + i * 0.145, p); q.castShadow = false; }
      // Le combiné et son cordon en spirale
      rb(0.34, 0.2, 1.42, 0.09, gris, -0.71, 0.36, 0, p); for (const z of [-0.56, 0.56]) { rb(0.42, 0.26, 0.42, 0.1, noir, -0.71, 0.19, z, p); }
      const s = [], A = V3(-0.95, 0.5, 0.85), B = V3(-1.25, 0.06, -0.35); for (let i = 0; i <= 150; i++) { const u = i / 150, q = A.clone().lerp(B, u); q.x -= Math.sin(u * Math.PI) * 0.35; q.y = Math.max(0.09, q.y * (1 - Math.sin(u * Math.PI) * 0.75)); s.push(V3(q.x + Math.cos(u * 88) * 0.055, q.y + Math.sin(u * 88) * 0.055, q.z)); } tube(s, 0.016, 0.016, noir, g, 300, 6);
    }
    { // L'antenne relais : trois pieds en treillis
      const g = groupe(-2, -0.9, 0.35), H = 2.75, m = M('#c9d0d4', 0.4, { metalness: 0.6 }), rg = M('#c8463a', 0.5); rb(1.35, 0.14, 1.35, 0.03, mat.beton, 0, -0.06, 0, g);
      const P = (k, y) => { const a = k / 3 * TAU + 0.5, r = 0.5 * (1 - y / H * 0.78); return V3(Math.cos(a) * r, y + 0.05, Math.sin(a) * r); };
      for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) { const a = i * H / 6, b = (i + 1) * H / 6, c = i % 2 ? rg : m; tube([P(k, a), P(k, b)], 0.028, 0.028, c, g, 1, 8); tube([P(k, a), P(k + 1, b)], 0.012, 0.012, c, g, 1, 6); tube([P(k + 1, a), P(k, b)], 0.012, 0.012, c, g, 1, 6); tube([P(k, b), P(k + 1, b)], 0.014, 0.014, c, g, 1, 6); }
      cyl(0.035, 0.02, 0.6, m, 0, H, 0, g, 10); voyant(g, 0, H + 0.64, 0); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.2, q = rb(0.13, 0.62, 0.07, 0.03, M('#f2f4f4', 0.4), Math.cos(a) * 0.3, H - 0.62, Math.sin(a) * 0.3, g); q.rotation.y = -a + Math.PI / 2; tube([V3(0, H - 0.3, 0), V3(Math.cos(a) * 0.28, H - 0.3, Math.sin(a) * 0.28)], 0.016, 0.016, m, g, 1, 6); }
      const pr = [0, 0.06, 0.12, 0.18, 0.24, 0.28].map((r) => new T.Vector2(r, r * r * 1.6)), d = pose(new T.LatheGeometry(pr, 28), M('#f2f4f4', 0.4, { side: T.DoubleSide }), 0.22, 1.6, 0.34, g); d.rotation.x = 1.35; d.rotation.z = -0.4; tube([V3(0.22, 1.6, 0.34), V3(0.3, 1.63, 0.56)], 0.012, 0.012, m, g, 1, 6);
      rb(0.42, 0.62, 0.3, 0.03, M('#b9c2c6', 0.5), 0.2, 0.06, 0.55, g); rb(0.34, 0.5, 0.02, 0.01, M('#a4aeb3', 0.5), 0.2, 0.13, 0.705, g); voyant(g, 0.32, 0.55, 0.72, '#46d07c', 0.016, 1.4);
      cable([[0.2, 0.3, 0.4], [0.05, 0.9, 0.1], [0, 2, 0], [0.02, H - 0.4, 0]], '#1b2024', 0.02, g);
    }
    // Le gros câble : du téléphone à la mer
    cableSol([[1.75, -0.7], [2.3, -0.75], [2.85, 0.05], [3.5, -0.35], [4.3, 0.15], [5.2, -0.2], [6.6, 0.4], [8.4, 0.1]], '#171b1f', 0.055); cableSol([[-1.7, -0.3], [-0.9, 0.15], [-0.4, -0.5]], '#c8463a', 0.028);
    { const g = groupe(3.75, -0.12, 0.4); rb(0.42, 0.24, 0.34, 0.03, mat.beton, 0, -0.04, 0, g); rb(0.3, 0.05, 0.36, 0.01, M('#f2b705', 0.5), 0, 0.2, 0, g); }
    cartons([[-1.35, 1, 0.55, 0.4], [-1.05, 0.72, 0.45, 2]]); lumiere(0.9, 1.5, 0.9, 1.6, 3.4, '#cfe8ff');
  },
};
