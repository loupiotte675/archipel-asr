// API : quatre îlots reliés par des passerelles de bois. Des colis y circulent dans les deux sens.
export default {
  graine: 383, quai: -0.1, rochers: 0.8, forme: 0.8, vue: { y: 0.25, haut: 5.4, inc: 0.5 },
  plats: [[-2, -0.9, 1], [0.35, -1.9, 1], [2.3, -0.5, 1], [-0.2, 1.4, 1.2]], collines: [],
  canaux: [[[-5.4, 1.2], [-2.6, 0.75], [-1, 0], [0.4, -0.35], [1.2, 0.45], [2.6, 1.35], [5.4, 2]], [[-1, 0], [-0.95, -1.5], [-1.5, -5.5]], [[0.4, -0.35], [1.35, -1.5], [2.2, -5.4]]], canal: 0.44,
  chemins: [[[-0.3, 2.2], [-0.2, 1.7]]],
  places: [[-2.1, -0.9, 0.75], [0.3, -2, 0.75], [2.45, -0.4, 0.75], [-1.75, 1.6, 0.6], [1.9, 1.95, 0.35], [0, 1.1, 0.6]],
  palmiers: [[-3.5, -0.4, 0.95, -0.4, 0.2], [3.55, 0.2, 0.95, 0.45, 0.2], [-3.1, 2.1, 0.85, -0.45, 0.25]],
  grands: [], petits: [[-2.7, -2.2, 0.4, 0.4], [2.9, -1.8, 0.4, 3]],
  buissons: [[0.6, 2.3, 0.2], [-0.75, 2.2, 0.2], [2.2, 2.2, 0.22], [-0.4, -2.7, 0.24], [3.1, -1.1, 0.24], [-1.5, -1.6, 0.2], [0.9, -2.7, 0.24]],
  construire({ THREE: T, V3, C, M, TAU, al, entre, mat, pose, rb, bloc, cyl, groupe, tube, ecran, planche, lum, lumiere, mobile, anime, haut, ile, calme, baie, cabane, terminal, toile, lanterne, modele, toit2, photoTex, voyant }) {
    const N = [[-1.95, -0.75], [0.25, -1.75], [2.25, -0.3], [-0.05, 1.3]];
    // Une passerelle en arc entre deux points, avec cordes et poteaux ; rend le chemin des colis
    const pont = ([x0, z0], [x1, z1], bosse = 0.24) => { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), y0 = Math.max(haut(x0, z0), 0.25) + 0.05, y1 = Math.max(haut(x1, z1), 0.25) + 0.05, n = Math.round(L / 0.115), Y = (u) => y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * bosse, P = (u, s = 0, h = 0) => V3(x0 + (x1 - x0) * u + Math.sin(a) * s, Y(u) + h, z0 + (z1 - z0) * u + Math.cos(a) * s);
      for (let i = 0; i <= n; i++) { const u = i / n, p = P(u), m = rb(0.1, 0.035, 0.52, 0.008, planche(['#f0dcbb', '#dfc59c', '#e8d0aa'][i % 3]), p.x, p.y, p.z); m.rotation.set(0, a, Math.atan2(Y(Math.min(1, u + 0.02)) - Y(Math.max(0, u - 0.02)), L * 0.04), 'YXZ'); }
      for (const s of [-0.24, 0.24]) { tube([0, 0.25, 0.5, 0.75, 1].map((u) => P(u, s * 0.8, -0.03)), 0.035, 0.035, planche('#b8956a'), undefined, 24, 7); const k = Math.max(3, Math.round(L / 0.5)); for (let i = 0; i <= k; i++) { const p = P(i / k, s); cyl(0.03, 0.026, 0.4, planche('#cdac7e'), p.x, p.y - 0.02, p.z, undefined, 9); if (i % 2 === 0 && i > 0 && i < k) cyl(0.035, 0.035, p.y + 0.55, planche('#a5835a'), p.x, -0.55, p.z, undefined, 9); if (i < k) { const h = [0, 0.5, 1].map((v) => P((i + v) / k, s, 0.35 - (v === 0.5 ? 0.07 : 0))); tube(h, 0.012, 0.012, mat.corde, undefined, 8, 6); } } }
      return (u, s) => P(u, s, 0.04); };
    const B = [pont([-0.4, 0.95], [-1.45, -0.45]), pont([0.1, 0.85], [0.25, -1.2], 0.32), pont([0.45, 1.1], [1.75, 0], 0.26), pont([-1.45, -1.15], [-0.3, -1.75], 0.2), pont([0.8, -1.65], [1.75, -0.8], 0.2)];
    // Colis : demandes bleues dans un sens, réponses vertes dans l'autre
    B.forEach((p, k) => [0, 1].forEach((r) => { const c = mobile(new T.Group()); ile.add(c); rb(0.17, 0.12, 0.13, 0.02, M(r ? '#2ba84a' : '#2f78d0', 0.45), 0, 0, 0, c); const e = rb(0.1, 0.05, 0.135, 0.004, M('#fff', 0.5), 0, 0.035, 0, c); e.castShadow = false; anime((t) => { const v = calme ? 0.4 + r * 0.2 : (t * 0.14 + k * 0.23 + r * 0.5) % 1, u = r ? 1 - v : v, q = p(u, r ? 0.09 : -0.09), w = p(Math.min(1, u + 0.02), 0), z = p(Math.max(0, u - 0.02), 0); c.position.copy(q); c.rotation.y = Math.atan2(z.z - w.z, w.x - z.x); c.scale.setScalar(Math.max(0.001, Math.min(1, v * 12, (1 - v) * 12))); }); }));
    // Quatre services, un par îlot
    const socle = (x, z) => { const g = groupe(x, z); cyl(0.66, 0.62, 0.12, mat.pierre, 0, -0.05, 0, g, 36, 1); return g; };
    { const g = socle(-2.15, -0.95); baie(g, -0.02, 0.06, 0, 0.3, { h: 1.1, l: 0.52, d: 0.5 }); lumiere(0.2, 1, 0.6, 1.4, 2.4, '#9fd8ff', g); }
    { const g = socle(0.35, -2.1); for (let i = 0; i < 3; i++) { cyl(0.38, 0.38, 0.26, M('#e2a93c', 0.3, { metalness: 0.4 }), 0, 0.08 + i * 0.35, 0, g, 40); const l = cyl(0.35, 0.35, 0.09, lum('#ffd27a', 1.5), 0, 0.34 + i * 0.35, 0, g, 36); if (i === 2) l.scale.y = 0.2; l.castShadow = false; } lumiere(0, 1.1, 0.5, 1.4, 2.4, '#ffd27a', g); }
    { const c = cabane(2.55, -0.5, -0.45, { s: 0.78, porte: '#2f78d0' }); lumiere(0.3, 0.7, 0.9, 1.4, 2.4, '#ffcf90', c.g); }
    { // L'îlot d'entrée : un portique « API » qui contrôle la clé
      const g = groupe(-1.75, 1.6, 0.4, undefined, 0.75), b = planche('#dcc09a'); for (const x of [-0.62, 0.62]) rb(0.11, 1.3, 0.11, 0.02, b, x, -0.06, 0, g); rb(1.55, 0.12, 0.13, 0.02, b, 0, 1.2, 0, g); const e = toile(512, 160, (c, l, h) => { c.fillStyle = '#123f5c'; c.fillRect(0, 0, l, h); c.fillStyle = '#fff'; c.font = '700 100px sans-serif'; c.textAlign = 'center'; c.fillText('API', l * 0.4, 116); c.strokeStyle = '#ffd24a'; c.lineWidth = 15; c.beginPath(); c.arc(l * 0.68, h / 2, 26, 0, TAU); c.moveTo(l * 0.68 + 26, h / 2); c.lineTo(l * 0.88, h / 2); c.lineTo(l * 0.88, h / 2 + 26); c.moveTo(l * 0.82, h / 2); c.lineTo(l * 0.82, h / 2 + 22); c.stroke(); }); rb(0.98, 0.35, 0.05, 0.02, b, 0, 0.83, 0.02, g); pose(new T.PlaneGeometry(0.9, 0.28), M('#ddd', 0.6, { map: e }), 0, 1.005, 0.047, g).castShadow = false; voyant(g, -0.62, 1.29, 0, '#46d07c', 0.05, 1.6); voyant(g, 0.62, 1.29, 0, '#46d07c', 0.05, 1.6);
      const p = groupe(1.9, 1.95, -0.4); ecran(p, 0, 0.55, 0, 0.62, 0.4, terminal([['#8fd0ff', 'GET /tickets'], ['#7dff9d', '200 OK'], ['#ffd76a', '{ "total": 12 }'], ['#ff8f7a', '401 clé absente']], { taille: 48 }), { pied: 0.46 }); }
    for (const [x, z, f] of [[-0.75, 0.95, 1.7], [0.75, 0.85, 0], [-1.1, -0.95, 0], [1.4, -0.95, 1.5]]) { const y = Math.max(haut(x, z), 0); lanterne(x, y, z, 0.6, al() * 3, f); }
  },
};
