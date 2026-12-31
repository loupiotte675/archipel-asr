// Support : le phare, allumé la nuit, et le bureau d'accueil.
export default {
  graine: 199, quai: 0.4, rochers: 1.4, forme: 1.3, vue: { y: 0.75, haut: 5.1 },
  plats: [[-1.35, -0.9, 1.4], [1.15, 0, 1.4]],
  chemins: [[[-0.6, 2.3], [0.3, 1.5], [1, 1]], [[-0.6, 2.3], [-1.3, 1.2], [-1.35, 0.1]]],
  places: [[-1.35, -0.9, 0.95], [1.15, 0, 1.1, 0.95, -0.2]],
  palmiers: [[3.5, 0.9, 1.05, 0.5, 0.25], [-3.5, 0.7, 0.95, -0.45, 0.35]],
  grands: [[1.5, -2.6, 0.48, 1.4], [-3, -1.9, 0.4, 0.3]], petits: [[0.1, -3, 0.48, 2], [3.1, -1.3, 0.44, 3]],
  buissons: [[2.6, 0.9, 0.3], [-2.6, 0.2, 0.3], [0, -1.6, 0.3], [2.4, -1.1, 0.3], [-2.4, 1.8, 0.28], [2, 2, 0.26], [-0.2, 0.6, 0.22]],
  lampes: [[0.2, 1.95], [-1.95, 1.2]],
  construire({ THREE: T, V3, M, TAU, mat, pose, rb, bloc, cyl, groupe, tube, ecran, planche, lum, lumiere, mobile, anime, rambarde, toit2, toile, modele, cabane, haut, calme, photoTex }) {
    { // Le phare
      const g = groupe(-1.35, -0.9), bl = M('#f3f1ea', 0.7, { normalMap: null }), ro = M('#c43c30', 0.6), H = 2.55; cyl(0.86, 0.8, 0.22, mat.pierre, 0, -0.08, 0, g, 36, 1); const r = (y) => 0.52 - 0.2 * (y / H); for (let i = 0; i < 5; i++) { const a = i * H / 5, b = (i + 1) * H / 5; cyl(r(a), r(b), H / 5, i % 2 ? ro : bl, 0, 0.12 + a, 0, g, 40); }
      cyl(0.36, 0.5, 0.1, bl, 0, H + 0.1, 0, g, 36); cyl(0.5, 0.5, 0.04, mat.noir, 0, H + 0.2, 0, g, 36); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; cyl(0.01, 0.01, 0.2, mat.noir, Math.cos(a) * 0.47, H + 0.24, Math.sin(a) * 0.47, g, 6); } for (const y of [0.34, 0.44]) { const t = pose(new T.TorusGeometry(0.47, 0.011, 6, 40), mat.noir, 0, H + y, 0, g); t.rotation.x = Math.PI / 2; }
      const y = H + 0.24; cyl(0.24, 0.24, 0.06, ro, 0, y, 0, g, 30); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; cyl(0.012, 0.012, 0.38, mat.noir, Math.cos(a) * 0.23, y + 0.05, Math.sin(a) * 0.23, g, 6); } const v = cyl(0.225, 0.225, 0.36, mat.verre, 0, y + 0.06, 0, g, 30); v.castShadow = false; cyl(0.29, 0.29, 0.04, ro, 0, y + 0.42, 0, g, 30); pose(new T.SphereGeometry(0.26, 30, 14, 0, TAU, 0, Math.PI / 2), ro, 0, y + 0.46, 0, g); cyl(0.014, 0.008, 0.2, mat.laiton, 0, y + 0.7, 0, g, 8);
      const l = pose(new T.SphereGeometry(0.095, 20, 14), lum('#ffe9b0', 9), 0, y + 0.23, 0, g); l.castShadow = false; lumiere(0, y + 0.23, 0, 5, 7, '#ffe2a0', g);
      // Le faisceau tourne la nuit
      const F = mobile(new T.Group()); F.position.set(0, y + 0.23, 0); g.add(F); const dg = toile(8, 128, (c) => { const o = c.createLinearGradient(0, 0, 0, 128); o.addColorStop(0, 'rgba(255,255,255,0)'); o.addColorStop(0.97, 'rgba(255,255,255,.75)'); c.fillStyle = o; c.fillRect(0, 0, 8, 128); }); const ms = [1, -1].map((s) => { const m = new T.Mesh(new T.ConeGeometry(0.75, 6, 28, 1, true), new T.SpriteMaterial({})); m.material.dispose(); m.material = M('#000', 1, { emissive: '#ffe6a8', emissiveMap: dg, alphaMap: dg, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }); m.rotation.z = s * Math.PI / 2; m.position.x = s * 3.05; m.renderOrder = 4; F.add(m); return m; });
      // cône : la pointe est à la lampe
      anime((t, dt, nuit) => { F.visible = nuit > 0.02; F.rotation.y = calme ? 0.5 : 0.5 + t * 0.35; ms.forEach((m) => { m.material.opacity = nuit * 0.3; }); });
      rb(0.3, 0.52, 0.08, 0.02, planche('#c08a58'), 0, 0.12, 0.5, g); for (const [a, h] of [[0.2, 1], [-0.15, 1.75]]) { const w = rb(0.13, 0.22, 0.05, 0.015, lum('#ffcf87', 1.6), Math.sin(a) * (r(h) - 0.005), h, Math.cos(a) * (r(h) - 0.005), g); w.rotation.y = a; w.castShadow = false; }
    }
    { // Le bureau d'accueil, sous un auvent de tuiles
      const g = groupe(1.15, 0, -0.2), B = planche('#fbe9cf', 2); rb(2.1, 0.12, 1.75, 0.03, mat.socle, 0, -0.05, 0, g); for (let i = 0; i < 6; i++) rb(1.95, 0.24, 0.06, 0.012, B, 0, 0.08 + i * 0.245, -0.75, g); for (const x of [-0.95, 0.95]) for (const z of [-0.75, 0.75]) rb(0.1, 1.55, 0.1, 0.02, planche('#dcc09a'), x, 0.06, z, g);
      toit2(g, 2.05, 1.7, 0.42, 1.58, M('#ffe6da', 0.8, { map: photoTex('tuiles', [1.8, 1]), normalMap: photoTex('tuiles-n', [1.8, 1], false) })); for (const z of [-0.75, 0.75]) rb(2, 0.1, 0.08, 0.02, planche('#dcc09a'), 0, 1.52, z, g);
      rb(1.6, 0.62, 0.12, 0.02, M('#1f6f8f', 0.55), 0, 0.07, 0.42, g); rb(1.75, 0.06, 0.45, 0.02, B, 0, 0.69, 0.32, g); for (const x of [-0.74, 0.74]) rb(0.12, 0.62, 0.4, 0.02, M('#1f6f8f', 0.55), x, 0.07, 0.24, g);
      const ens = toile(512, 128, (c, l, h) => { c.fillStyle = '#12405a'; c.fillRect(0, 0, l, h); c.fillStyle = '#fff'; c.font = '700 78px sans-serif'; c.textAlign = 'center'; c.fillText('Accueil', l / 2, 92); }); const e = pose(new T.PlaneGeometry(0.95, 0.24), M('#ddd', 0.6, { map: ens, emissive: '#fff', emissiveMap: ens, emissiveIntensity: 0.25 }), 0, 1.4, 0.83, g); rb(1.02, 0.3, 0.04, 0.02, B, 0, 1.25, 0.8, g);
      ecran(g, -0.38, 0.95, 0.24, 0.5, 0.31, (c, l, h) => { c.fillStyle = '#f2f6f8'; c.fillRect(0, 0, l, h); c.fillStyle = '#1f6f8f'; c.fillRect(0, 0, l, 54); c.fillStyle = '#fff'; c.font = '700 32px sans-serif'; c.fillText('Tickets du jour', 20, 38); ['#e5484d', '#f0a020', '#2ba84a', '#2ba84a'].forEach((q, i) => { c.fillStyle = q; c.fillRect(20, 76 + i * 56, 16, 38); c.fillStyle = '#33505e'; c.fillRect(52, 84 + i * 56, 220 + (i * 71) % 150, 20); }); }, { pied: 0.16, ry: 0.2 });
      // Casque sur son support, téléphone, sonnette
      { const h = new T.Group(); h.position.set(0.3, 0.75, 0.32); g.add(h); cyl(0.07, 0.07, 0.02, mat.noir, 0, 0, 0, h, 20); cyl(0.012, 0.012, 0.26, mat.acier, 0, 0, 0, h, 8); pose(new T.TorusGeometry(0.105, 0.015, 8, 28, Math.PI), mat.noir, 0, 0.21, 0.02, h); for (const s of [-1, 1]) { const o = cyl(0.045, 0.045, 0.045, M('#2b3338', 0.5), 0, 0, 0, h, 18); o.rotation.z = Math.PI / 2; o.position.set(s * 0.105, 0.19, 0.02); } tube([V3(-0.11, 0.18, 0.03), V3(-0.12, 0.1, 0.1), V3(-0.05, 0.08, 0.16)], 0.008, 0.008, mat.noir, h, 10, 6); }
      cyl(0.07, 0.07, 0.015, mat.noir, 0.62, 0.75, 0.4, g, 20); pose(new T.SphereGeometry(0.06, 20, 10, 0, TAU, 0, Math.PI / 2), mat.laiton, 0.62, 0.765, 0.4, g); cyl(0.008, 0.008, 0.03, mat.acier, 0.62, 0.82, 0.4, g, 8); lumiere(0, 1.35, 0.35, 2.4, 3.2, '#ffd59a', g);
      for (const x of [-0.75, 0.75]) { const w = rb(0.1, 0.12, 0.08, 0.02, lum('#ffd48a', 5), x, 1.3, 0.82, g); w.castShadow = false; }
    }
    // Un banc pour attendre
    { const b = groupe(2.55, 1.6, -0.6); for (let i = 0; i < 3; i++) rb(0.95, 0.035, 0.1, 0.01, planche('#e8cfa8'), 0, 0.26, -0.12 + i * 0.12, b); for (let i = 0; i < 2; i++) rb(0.95, 0.1, 0.03, 0.01, planche('#e8cfa8'), 0, 0.36 + i * 0.13, -0.2, b); for (const x of [-0.38, 0.38]) { rb(0.05, 0.3, 0.32, 0.01, mat.noir, x, -0.02, 0, b); rb(0.05, 0.36, 0.04, 0.01, mat.noir, x, 0.25, -0.22, b); } }

  },
};
