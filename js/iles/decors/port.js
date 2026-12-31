// Le Port : l'accueil. Un grand quai, des barques et le phare.
export default {
  graine: 401, quai: 0.55, rochers: 2.6, forme: 1.2, vue: { y: 0.65, haut: 5 },
  plats: [[-1.7, -1.1, 1.3], [0.9, -0.5, 1.9]],
  chemins: [[[0.2, 1.9], [0.6, 0.9]], [[0.2, 1.9], [-1.3, 0.7], [-1.7, -0.1]]],
  places: [[-1.7, -1.15, 0.95], [0.95, -0.75, 1.15, 0.85, -0.12], [2.35, 0.7, 0.6]],
  palmiers: [[-3.6, 0.6, 1, -0.45, 0.3], [3.6, 0.2, 1.05, 0.45, 0.2], [2.7, -1.9, 0.9, 0.4, -0.2]],
  grands: [[-0.3, -2.8, 0.46, 1.2]], petits: [[-2.9, -2, 0.42, 0.4]],
  buissons: [[-2.8, 0.3, 0.28], [2.5, -0.5, 0.28], [-0.5, -1.4, 0.28], [-0.4, 0.5, 0.24], [2, 1.8, 0.24], [-2.2, 1.7, 0.26]],
  lampes: [[-0.45, 1.75], [1.35, 1.3]],
  construire({ THREE: T, V3, C, M, TAU, al, entre, mat, pose, rb, bloc, cyl, groupe, tube, planche, lum, lumiere, haut, phare, cabane, barque, tonneaux, caisses, modele, toile, lanterne, mobile, anime, rive, avant, ile, calme }) {
    phare(-1.7, -1.15);
    { const c = cabane(0.95, -0.8, -0.12, { s: 1.3, porte: '#1f5f8a' }), g = c.g, e = toile(512, 128, (k, l, h) => { k.fillStyle = '#12405a'; k.fillRect(0, 0, l, h); k.fillStyle = '#fff'; k.font = '700 82px sans-serif'; k.textAlign = 'center'; k.fillText('Le Port', l / 2, 94); }); rb(0.78, 0.21, 0.03, 0.012, planche('#c9a475'), 0, 0.86, 0.6, g); pose(new T.PlaneGeometry(0.72, 0.17), M('#ddd', 0.6, { map: e }), 0, 0.965, 0.618, g).castShadow = false; lumiere(0, 0.75, 1, 2.2, 3, '#ffcf90', g); }
    // Un quai de pierre au bord de l'eau, à gauche, avec ses bittes d'amarrage
    const A = 2.3, R = rive(A), g = groupe(Math.cos(A) * (R - 0.35), Math.sin(A) * (R - 0.35), Math.PI / 2 - A, 0); bloc(2.7, 1.15, 1.1, mat.pierre, 0, -0.8, 0, g, 0.9); rb(2.8, 0.09, 1.2, 0.03, mat.beton, 0, 0.33, 0, g); for (const x of [-1, 0, 1]) { cyl(0.07, 0.055, 0.2, mat.noir, x, 0.41, 0.42, g, 18); cyl(0.09, 0.09, 0.045, mat.noir, x, 0.59, 0.42, g, 18); } for (const x of [-0.6, 0.55]) { const p = pose(new T.TorusGeometry(0.13, 0.05, 10, 26), M('#22282c', 0.9), x, 0.12, 0.57, g); p.castShadow = false; }
    { const c = mat.corde; for (let k = 0; k < 4; k++) { const m = pose(new T.TorusGeometry(0.15 - k * 0.018, 0.02, 8, 28), c, 0.5, 0.44 + k * 0.03, -0.1, g); m.rotation.x = Math.PI / 2; } }
    // Les barques : trois de plus, amarrées au quai et au large
    const P = (x, z) => g.localToWorld(V3(x, 0, z)); g.updateMatrixWorld(true); const b1 = P(-0.75, 1.05), b2 = P(0.75, 1.15); barque(b1.x, b1.z, Math.PI / 2 - A + 1.5); barque(b2.x, b2.z, Math.PI / 2 - A + 1.75); barque(5.1, 2.9, 0.9);
    for (const [x, b] of [[-1, b1], [0, b2]]) { const o = P(x, 0.42); tube([V3(o.x, 0.52, o.z), V3((o.x + b.x) / 2, 0.22, (o.z + b.z) / 2), V3(b.x, 0.2, b.z)], 0.012, 0.012, mat.corde, undefined, 14, 6); }
    // Filets, tonneaux, caisses, ancre, bouée
    tonneaux([[2.2, 0.75, 0.55, 0.4], [2.55, 0.95, 0.55, 2]]); caisses([[2.45, 0.35, 0.55, 0.5]]); { const q = P(-0.45, -0.15), w = P(1.05, -0.2); caisses([[q.x, q.z, 0.5, 0.7, null, 0.42]]); tonneaux([[w.x, w.z, 0.5, 1, null, 0.42]]); }
    modele('ocean_buoy', [[-4.6, 4.7, 0.5, 0.4, null, 0.02]], null); { const a = groupe(-0.35, 0.05, 0.3), n = M('#2b3338', 0.5, { metalness: 0.5 }); const h = new T.Group(); h.position.set(0, 0.06, 0); h.rotation.set(-0.35, 0, 0.15); a.add(h); cyl(0.035, 0.03, 0.8, n, 0, 0, 0, h, 12); tube([V3(-0.33, 0.25, 0), V3(-0.22, 0.06, 0), V3(0, 0, 0), V3(0.22, 0.06, 0), V3(0.33, 0.25, 0)], 0.035, 0.028, n, h, 24, 9); for (const s of [-1, 1]) { const c = pose(new T.ConeGeometry(0.075, 0.16, 4), n, s * 0.33, 0.28, 0, h); c.rotation.z = -s * 0.35; } const b = cyl(0.022, 0.022, 0.42, planche('#c08a58'), 0, 0, 0, h, 10); b.rotation.z = Math.PI / 2; b.position.set(0, 0.68, 0); pose(new T.TorusGeometry(0.06, 0.014, 8, 20), n, 0, 0.86, 0, h); }
    { const q = P(-1.15, -0.25); lanterne(q.x, 0.42, q.z, 0.7, 0.4, 1.8); const w = P(1.2, 0.3); lanterne(w.x, 0.42, w.z, 0.7, 1, 1.8); }
  },
};
