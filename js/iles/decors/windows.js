// Windows & GPO : le petit château de pierre, avec un écran dans la cour.
export default {
  graine: 58, rochers: 2, forme: 0.9, vue: { haut: 5.1, y: 0.65 },
  plats: [[0.1, -0.7, 2.35]],
  chemins: [[[-0.3, 2.3], [0.1, 1.3], [0.1, 0.6]]],
  places: [[0.1, -0.7, 1.75, 1.5]],
  palmiers: [[-3.55, 0.8, 1, -0.45, 0.3], [3.55, 0.9, 1.05, 0.5, 0.2], [3.2, 1.7, 0.8, 0.35, 0.4]],
  grands: [[-2.6, -2.1, 0.42, 1], [2.75, -1.9, 0.44, 3.3]], petits: [[0.1, -3.2, 0.44, 2], [-3.3, -0.6, 0.4, 0.5]],
  buissons: [[-2.2, 1.1, 0.3], [2.25, 1.15, 0.3], [-1.2, 1.35, 0.24], [1.35, 1.4, 0.24], [-2.4, 1.9, 0.28], [2.5, 2, 0.26], [2.6, -0.5, 0.3], [-2.4, -0.7, 0.3]],
  lampes: [[-0.85, 1.75], [0.95, 1.75]],
  construire({ THREE: T, V3, C, M, TAU, mat, haut, pose, rb, bloc, cyl, groupe, tube, ecran, planche, lum, lumiere, mobile, anime, photoTex }) {
    const g = groupe(0.1, -0.7), P = mat.pierre, bleu = M('#2c62ad', 0.6, { normalMap: photoTex('tuiles-n', [4, 2], false) }), L = 2.7, D = 2.3, H = 0.85;
    const creneaux = (x0, z0, x1, z1, y) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.26); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, q = bloc(0.14, 0.15, 0.14, P, x0 + (x1 - x0) * u, y, z0 + (z1 - z0) * u, g); } };
    const mur = (x, z, l, d) => { bloc(l, H, d, P, x, -0.08, z, g); };
    mur(0, -D / 2, L, 0.2); mur(-L / 2, 0, 0.2, D); mur(L / 2, 0, 0.2, D); mur(-0.89, D / 2, 0.95, 0.2); mur(0.89, D / 2, 0.95, 0.2);
    creneaux(-L / 2, -D / 2, L / 2, -D / 2, H - 0.08); creneaux(-L / 2, -D / 2, -L / 2, D / 2, H - 0.08); creneaux(L / 2, -D / 2, L / 2, D / 2, H - 0.08); creneaux(-1.3, D / 2, -0.5, D / 2, H - 0.08); creneaux(0.5, D / 2, 1.3, D / 2, H - 0.08);
    // La porte en arc
    const a = new T.Shape(); a.moveTo(-0.5, 0); a.lineTo(-0.5, 1.12); a.lineTo(0.5, 1.12); a.lineTo(0.5, 0); a.lineTo(0.27, 0); a.lineTo(0.27, 0.45); a.absarc(0, 0.45, 0.27, 0, Math.PI, false); a.lineTo(-0.27, 0); a.closePath(); const po = pose(new T.ExtrudeGeometry(a, { depth: 0.34, bevelEnabled: false, curveSegments: 20 }), P, 0, -0.08, D / 2 - 0.17, g); creneaux(-0.5, D / 2 + 0.09, 0.5, D / 2 + 0.09, 1.04); creneaux(-0.5, D / 2 - 0.09, 0.5, D / 2 - 0.09, 1.04);
    for (const s of [-1, 1]) { const v = rb(0.26, 0.6, 0.04, 0.01, planche('#b98d63'), 0, 0, 0, g); v.position.set(s * 0.33, 0.27, D / 2 + 0.28); v.rotation.y = s * 1.15; }
    // Tours d'angle et donjon
    const tour = (x, z, r, h, f = 0.62) => { cyl(r * 1.06, r, h, P, x, -0.08, z, g, 28, 1); cyl(r * 1.02, r * 1.16, 0.1, P, x, h - 0.12, z, g, 28, 1); for (let i = 0; i < 10; i++) { const q = i / 10 * TAU; const b = bloc(0.11, 0.12, 0.09, P, x + Math.cos(q) * r * 1.07, h - 0.02, z + Math.sin(q) * r * 1.07, g); b.rotation.y = -q + Math.PI / 2; } const c = pose(new T.ConeGeometry(r * 1.02, f, 32, 1), bleu, x, h + f / 2 + 0.02, z, g); cyl(0.012, 0.01, 0.3, mat.laiton, x, h + f - 0.02, z, g, 8); for (const q of [0.4, 1.57, 2.7]) { const w = rb(0.075, 0.2, 0.02, 0.008, lum('#ffcf87', 1.5), x + Math.cos(q) * r * 1.02, h * 0.6, z + Math.sin(q) * r * 1.02, g); w.rotation.y = -q + Math.PI / 2; w.castShadow = false; } };
    for (const [x, z] of [[-L / 2, -D / 2], [L / 2, -D / 2], [-L / 2, D / 2], [L / 2, D / 2]]) tour(x, z, 0.3, 1.45);
    bloc(1.25, 1.6, 0.75, P, 0, -0.08, -0.62, g); for (const x of [-0.6, 0.6]) creneaux(x, -0.97, x, -0.27, 1.5); creneaux(-0.6, -0.27, 0.6, -0.27, 1.5); tour(0, -0.72, 0.33, 2.25, 0.8);
    // L'écran de la cour, sur ses deux poteaux
    for (const x of [-0.46, 0.46]) rb(0.07, 1.25, 0.07, 0.02, planche('#c9a884'), x, 0, -0.08, g);
    ecran(g, 0, 0.66, 0, 1.12, 0.7, (c, l, h) => { const d = c.createLinearGradient(0, 0, l, h); d.addColorStop(0, '#0f5fae'); d.addColorStop(1, '#57b2ea'); c.fillStyle = d; c.fillRect(0, 0, l, h); c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.roundRect(40, 34, l - 80, h - 100, 12); c.fill(); c.fillStyle = '#123'; c.font = '700 30px sans-serif'; c.fillText('Utilisateurs et groupes', 62, 78); c.font = '500 25px sans-serif'; ['Domaine', '   Compta', '   Support', '   Direction'].forEach((t, i) => { c.fillStyle = i ? '#f0b429' : '#2f6fb5'; c.fillRect(64 + (i ? 26 : 0), 100 + i * 34, 24, 20); c.fillStyle = '#234'; c.fillText(t, 98, 119 + i * 34); }); c.fillStyle = 'rgba(10,30,50,.85)'; c.fillRect(0, h - 40, l, 40); }, { lueur: 0.45 });
    lumiere(0, 0.5, 0.55, 1, 2.4, '#a9d6ff', g); lumiere(0, 0.6, 1.65, 1.6, 2.4, '#ffb866', g);
    // Bannières qui flottent sur les tours
    for (const [x, z] of [[-L / 2, D / 2], [L / 2, D / 2]]) { const f = mobile(pose(new T.PlaneGeometry(0.34, 0.16, 8, 1), M('#2f6fb5', 0.8, { side: T.DoubleSide }), x + 0.18, 2.22, z, g)), o = Float32Array.from(f.geometry.attributes.position.array); anime((t) => { const p = f.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((o[i * 3] + 0.17) * 16 - t * 5 + x) * 0.1 * (o[i * 3] + 0.17)); p.needsUpdate = true; }); }
  },
};
