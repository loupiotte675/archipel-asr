// Imprimantes : l'atelier et le grand copieur.
export default {
  graine: 7,
  rive: (a) => 4.75 + 0.35 * Math.sin(2 * a + 0.6) + 0.22 * Math.sin(3 * a + 2) + 0.13 * Math.sin(5 * a + 1) + 0.06 * Math.sin(9 * a),
  plats: [[-1.75, -0.7, 1.35], [0.75, -0.65, 1.85], [2.55, 0.75, 0.8], [-2.1, 1.25, 0.7]],
  chemins: [[[-0.25, 2.2], [0.35, 1.5], [0.95, 1.05]], [[-0.25, 2.2], [-0.95, 1.35], [-1.7, 0.45]]],
  places: [[-1.75, -0.7, 0.82, 0.66, 0.38], [0.75, -0.62, 1.12, 0.88], [0.7, 0.67, 0.55, 0.68]],
  palmiers: [[-3.45, 0.35, 1.05, -0.5, 0.35], [-3.25, -0.65, 0.85, -0.35, -0.3], [3.35, 1.9, 0.95, 0.55, 0.35]],
  grands: [[-0.45, -2.8, 0.52, 0.4], [2.5, -2.1, 0.44, 2.4], [-2.5, -2.3, 0.38, 4.3]],
  petits: [[1, -3, 0.52, 1], [3.25, -0.75, 0.42, 3.5]],
  buissons: [[-2.85, -1.25, 0.36], [-0.5, -1.7, 0.3], [2.95, 0.05, 0.32], [-2.95, 1.85, 0.33], [1.62, 2.72, 0.3], [-1.4, 2.7, 0.26], [1.98, 2.5, 0.22], [-3.1, 1.45, 0.24], [3.1, 1, 0.26], [-1.05, -1.75, 0.3], [2.1, -1.55, 0.32]],
  lampes: [[0.05, 2.45], [-1.15, 2.2]],
  construire(o) {
    const { THREE: T, V3, M, al, entre, haut, pose, rb, groupe, toile, planche, lum, lumiere, feuille, papier, mobile, anime, calme, cabane, cartons, futs } = o;
    cabane(-1.75, -0.7, 0.38);
    lumiere(-1.35, 1.05, 0.25, 2.4);
    const ecran = toile(256, 160, (g, w, h3) => {
      g.fillStyle = "#0c5f73";
      g.fillRect(0, 0, w, h3);
      g.fillStyle = "#fff";
      g.font = "700 30px sans-serif";
      g.fillText("Prêt", 20, 44);
      ["#ffc53d", "#52c878", "#ff7a59", "#7fc8ff"].forEach((c, i) => {
        g.fillStyle = c;
        g.beginPath();
        g.roundRect(20 + i * 56, 72, 46, 56, 10);
        g.fill();
      });
    });
    {
      const g = groupe(0.75, -0.65, -0.12), grain = toile(256, 256, (c, w) => { const im = c.createImageData(w, w); for (let i = 0; i < im.data.length; i += 4) { im.data[i] = im.data[i + 1] = im.data[i + 2] = 110 + al() * 60; im.data[i + 3] = 255; } c.putImageData(im, 0, 0); }, [6, 6]), bl = M("#e4e6e3", 0.42, { bumpMap: grain, bumpScale: 0.25 }), gr = M("#aeb6b8", 0.5, { bumpMap: grain, bumpScale: 0.3 }), no = M("#1b2024", 0.4, { bumpMap: grain, bumpScale: 0.3 }), ve = M("#0d1114", 0.08, { metalness: 0.2 });
      rb(1.98, 0.12, 1.36, 0.05, no, 0, -0.03, 0, g);
      rb(1.92, 0.62, 1.3, 0.09, bl, 0, 0.07, 0, g);
      for (const y of [0.13, 0.38]) {
        rb(1.62, 0.22, 0.06, 0.03, gr, 0, y, 0.64, g);
        rb(0.46, 0.05, 0.05, 0.025, no, 0, y + 0.13, 0.665, g);
      }
      rb(0.42, 0.62, 1.3, 0.09, bl, -0.75, 0.64, 0, g);
      rb(0.42, 0.62, 1.3, 0.09, bl, 0.75, 0.64, 0, g);
      rb(1.3, 0.62, 0.55, 0.05, no, 0, 0.64, -0.36, g);
      rb(1.3, 0.05, 1.1, 0.02, gr, 0, 0.67, 0, g);
      rb(1.96, 0.17, 1.34, 0.08, bl, 0, 1.2, 0, g);
      rb(1.8, 0.2, 1.12, 0.09, gr, 0, 1.36, -0.06, g);
      rb(1, 0.14, 0.62, 0.06, no, -0.3, 1.53, -0.12, g);
      rb(0.86, 0.02, 0.36, 0.01, ve, -0.3, 1.665, -0.08, g);
      // Joints, grilles d'aération, prise, bac ouvert avec ses feuilles.
      for (const x of [-0.535, 0.535]) rb(0.008, 0.6, 0.01, 0.002, no, x, 0.65, 0.65, g);
      rb(1.9, 0.012, 1.31, 0.004, no, 0, 0.655, 0, g); rb(1.93, 0.012, 1.325, 0.004, no, 0, 1.215, 0, g);
      for (let i = 0; i < 9; i++) for (const x of [-0.965, 0.965]) rb(0.012, 0.018, 0.42, 0.005, no, x, 0.82 + i * 0.036, -0.1, g);
      for (let i = 0; i < 4; i++) rb(0.05, 0.028, 0.012, 0.006, i ? gr : lum("#46d07c", 1.4), -0.86 + i * 0.07, 1.27, 0.672, g);
      { const m = rb(0.62, 0.03, 0.55, 0.012, gr, 1.2, 0.36, 0.05, g); m.rotation.z = 0.22; for (let i = 0; i < 6; i++) { const f = rb(0.46, 0.008, 0.36, 0.002, M("#fbfaf5", 0.9), 1.18 + entre(-0.01, 0.01), 0.385 + i * 0.009, 0.05 + entre(-0.012, 0.012), g); f.rotation.set(0, entre(-0.03, 0.03), 0.22); } }
      const p = new T.Group();
      p.position.set(0.62, 1.3, 0.74);
      p.rotation.x = 0.55;
      g.add(p);
      rb(0.58, 0.06, 0.4, 0.03, no, 0, 0, 0, p);
      const me = M("#fff", 0.25, { map: ecran, emissive: "#fff", emissiveMap: ecran, emissiveIntensity: 0.55 }), e = pose(new T.PlaneGeometry(0.44, 0.27), me, 0, 0.063, -0.03, p);
      e.rotation.x = -Math.PI / 2;
      e.castShadow = false;
      for (const [x, c] of [[-0.2, "#35c46a"], [0.2, "#e5484d"]]) pose(new T.CylinderGeometry(0.024, 0.024, 0.02, 20), M(c, 0.3, { emissive: c, emissiveIntensity: 0.3 }), x, 0.066, 0.155, p);
      const txt = toile(512, 1536, (q3, w, h3) => {
        q3.fillStyle = "#fdfdfb";
        q3.fillRect(0, 0, w, h3);
        q3.fillStyle = "#0b7285";
        q3.font = "700 46px sans-serif";
        q3.fillText("Page de test", 56, 110);
        q3.fillRect(56, 136, 400, 8);
        ["#19a7dc", "#e0368c", "#f2b705", "#2b2f36"].forEach((c, i) => {
          q3.fillStyle = c;
          q3.fillRect(56 + i * 102, 180, 90, 60);
        });
        q3.fillStyle = "#8b979e";
        for (let y = 290; y < h3 - 80; y += 34) if ((y / 34 | 0) % 7) q3.fillRect(56, y, 250 + y * 37 % 150, 11);
      });
      const cv = new T.CatmullRomCurve3([[0.74, -0.1], [0.77, 0.35], [0.76, 0.66], [0.6, 0.88], [0.34, 1.02], [0.12, 1.2], [0.055, 1.46], [0.06, 1.75], [0.1, 1.9]].map(([y, z]) => V3(0, y, z))), f = new T.PlaneGeometry(0.88, 1, 8, 60), q2 = f.attributes.position;
      for (let i = 0; i < q2.count; i++) {
        const v = 0.5 - q2.getY(i), o = cv.getPointAt(Math.min(1, Math.max(0, v))), x = q2.getX(i);
        q2.setXYZ(i, x, o.y + 0.035 * Math.cos(x * 2.6) * Math.sin(v * 3) + 0.012 * Math.sin(v * 17 + x * 3) * v, o.z);
      }
      f.computeVertexNormals();
      pose(f, M("#fff", 0.85, { map: txt, side: T.DoubleSide }), -0.05, 0, 0, g);
    }
    {
      const g = groupe(-2.1, 1.25, 0.4), b = planche("#fff");
      for (const z of [-0.18, 0, 0.18]) rb(0.7, 0.03, 0.11, 0.01, b, 0, 0.06, z, g);
      for (const x of [-0.28, 0.28]) rb(0.08, 0.06, 0.48, 0.01, b, x, 0, 0, g);
      for (let i = 0; i < 5; i++) {
        const m = rb(0.42, 0.075, 0.31, 0.012, M(i % 2 ? "#f7f7f4" : "#3f86b5", 0.75), entre(-0.02, 0.02), 0.09 + i * 0.077, 0, g);
        m.rotation.y = entre(-0.09, 0.09);
      }
    }
    for (const [x, z, r] of [[-0.75, 0.75, 0.4], [1.75, 1.75, 1.1], [-1.2, 1.95, 2]]) {
      const m = pose(feuille(), papier, x, haut(x, z) + 0.09, z);
      m.rotation.set(-Math.PI / 2, 0, r);
    }
    // Des feuilles s'envolent de la machine.
    if (!calme) { const vols = [0, 1, 2].map(() => { const m = mobile(pose(feuille(), papier)); m.castShadow = false; return m; });
      anime((t) => vols.forEach((f, i) => { const u = (t * 0.07 + i / 3) % 1; f.scale.setScalar(Math.max(0.001, Math.min(1, u * 9, (1 - u) * 9))); f.position.set(0.7 + u * (2.8 + i * 0.4), 1.9 + Math.sin(u * 3) * 1.25 - u * 0.4, -0.6 - u * (1.3 - i * 0.9)); f.rotation.set(-1.2 + Math.sin(t * 1.7 + i) * 0.7, Math.sin(t * 0.9 + i * 2) * 0.8, t * 0.7 + i); })); }
    futs([[2.35, 1, 0.52, 0, '#0a9fe0'], [2.72, 0.62, 0.52, 1.7, '#e0187c'], [2.12, 0.5, 0.52, 3.4, '#f5b000'], [2.5, 0.2, 0.52, 5.1, '#23272c']]);
    cartons([[-1.62, 1.62, 0.62, 0.5], [-1.3, 1.42, 0.5, 1.9], [2.15, 1.55, 0.62, 2.7]]);
  },
};
