// Hack : l'épave du bateau pirate, le coffre et les lanternes. Aucun squelette, aucun pirate.
export default {
  graine: 241, quai: -0.45, rochers: 0.1, forme: 1.45, vue: { y: 0.8, haut: 5.2 },
  plats: [[0.3, -0.7, 2.2], [1.6, 1.1, 0.8]], collines: [],
  chemins: [[[0.9, 2.4], [1.5, 1.5]]],
  places: [[0.4, -0.8, 2.4, 0.75, 0.25], [1.65, 1.15, 0.6]],
  palmiers: [[-3.4, 0.9, 1.15, -0.5, 0.35], [-3.6, 0.1, 0.85, -0.4, -0.1], [3.4, 1.3, 1.1, 0.5, 0.3], [2.6, -2.3, 0.95, 0.4, -0.3]],
  grands: [], petits: [[-2.3, -2.2, 0.46, 1]],
  buissons: [[-2.4, 1.5, 0.3], [2.7, 0.2, 0.3], [-1.2, 1.7, 0.26], [2.4, 2.2, 0.26], [-2.7, -1, 0.3], [0.2, 1.6, 0.22]],
  construire({ THREE: T, V3, C, M, TAU, al, entre, mat, haut, avant, petit, pose, rb, bloc, cyl, groupe, tube, ecran, terminal, planche, lum, lumiere, modele, lanterne, tonneaux, caisses, mobile, anime, toile, toit2 }) {
    // L'épave échouée, penchée, sa coque enfoncée dans le sol
    modele('dutch_ship_medium', [[0.25, -0.85, 0.165, 0.25, null, haut(0.25, -0.85) + 0.12, 0.17]], (m) => { m.side = T.DoubleSide; m.color?.multiplyScalar(1.25); });
    for (let i = 0; i < 12; i++) { const x = entre(-2, 2.6), z = entre(0, 1), b = rb(entre(0.35, 0.85), 0.035, 0.1, 0.008, planche(['#e0c7a2', '#c9ab83'][i % 2]), 0, 0, 0); b.position.set(x, haut(x, z) + 0.03, z); b.rotation.set(entre(-0.1, 0.1), al() * 3, entre(-0.12, 0.12)); }
    { const p = new T.Group(); p.position.set(-1.7, haut(-1.7, 0.5) + 0.05, 0.55); p.rotation.set(0.1, 0.5, -0.1); const m = cyl(0.06, 0.045, 2, planche('#d9bd94'), 0, 0, 0, p, 12); m.rotation.z = Math.PI / 2; m.position.set(0, 0.05, 0); groupe(0, 0).add(p); p.parent.position.set(0, 0, 0); }
    // Le drapeau noir à cadenas, sur un mât planté
    { const g = groupe(-1.55, 0.95); cyl(0.035, 0.025, 1.9, planche('#d9bd94'), 0, -0.05, 0, g, 12); const t = toile(256, 160, (c) => { c.fillStyle = '#15181b'; c.fillRect(0, 0, 256, 160); c.strokeStyle = '#eee7d6'; c.lineWidth = 11; c.beginPath(); c.arc(128, 68, 24, Math.PI, 0); c.stroke(); c.fillStyle = '#eee7d6'; c.beginPath(); c.roundRect(92, 68, 72, 58, 9); c.fill(); c.fillStyle = '#15181b'; c.beginPath(); c.arc(128, 91, 8, 0, TAU); c.fill(); c.fillRect(124, 91, 8, 20); }), f = mobile(pose(new T.PlaneGeometry(0.85, 0.52, 16, 5), M('#fff', 0.9, { map: t, side: T.DoubleSide }), 0.45, 1.55, 0, g)), o = Float32Array.from(f.geometry.attributes.position.array); anime((s) => { const p = f.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = o[i * 3] + 0.425; p.setZ(i, Math.sin(x * 9 - s * 4.5) * 0.1 * x); } p.needsUpdate = true; f.geometry.computeVertexNormals(); }); }
    // Le coffre ouvert sur l'essentiel : un ordinateur portable
    modele('treasure_chest', [[1.75, 1, 0.95, -0.35]], (m) => { m.color?.setScalar(1.5); }); { const t = groupe(0.95, 1.05, 0.2); const b = cyl(0.24, 0.24, 0.42, planche('#c9a475'), 0, -0.02, 0, t, 20); rb(0.42, 0.02, 0.3, 0.01, mat.noir, 0, 0.4, 0, t); ecran(t, 0, 0.44, -0.14, 0.4, 0.25, terminal([['#5dff8f', '$ scan 192.168.1.0/24'], ['#5dff8f', '22/tcp   ouvert'], ['#5dff8f', '80/tcp   ouvert'], ['#ffd76a', '445/tcp  à corriger'], ['#5dff8f', '$ _']], { fond: '#07120b', taille: 38 }), { rx: -0.22, bord: 0.012, ep: 0.015, lueur: 1 }); }
    for (let i = 0; i < (petit ? 14 : 30); i++) { const x = 1.75 + entre(-0.55, 0.45), z = 1.45 + entre(-0.1, 0.35), m = cyl(0.035, 0.035, 0.01, mat.laiton, 0, 0, 0, undefined, 14); m.position.set(x, haut(x, z) + 0.035, z); m.rotation.set(entre(-0.6, 0.6), 0, entre(-0.6, 0.6)); }
    tonneaux([[-0.85, 0.75, 0.5, 0.4], [-0.5, 0.95, 0.5, 2], [2.75, 0.7, 0.5, 1]]); caisses([[2.4, 0.85, 0.55, 0.9]]);
    // Un canon et ses boulets
    { const g = groupe(0.15, 1.05, 2.5); g.position.x = -0.05; const f = M('#2a2d30', 0.45, { metalness: 0.7 }), c = pose(new T.LatheGeometry([[0, 0], [0.12, 0], [0.13, 0.12], [0.1, 0.2], [0.095, 0.6], [0.075, 0.62], [0.09, 0.72], [0.05, 0.73], [0.05, 0.5], [0, 0.5]].map((q) => new T.Vector2(...q)), 24), f, 0, 0.23, -0.3, g); c.rotation.x = Math.PI / 2 - 0.12; for (const s of [-1, 1]) { rb(0.06, 0.16, 0.5, 0.015, planche('#c79f6e'), s * 0.13, 0.06, 0, g); for (const z of [-0.17, 0.17]) { const r = cyl(0.075, 0.075, 0.05, planche('#a88455'), 0, 0, 0, g, 16); r.rotation.z = Math.PI / 2; r.position.set(s * 0.19, 0.06, z); } } for (const [x, y, z] of [[0.5, 0.05, 0.1], [0.62, 0.05, 0.1], [0.56, 0.05, 0.2], [0.56, 0.14, 0.13]]) pose(new T.SphereGeometry(0.06, 16, 12), f, x, y, z, g); }
    // Lanternes : au sol et pendues à des perches
    lanterne(1.25, haut(1.25, 1.4), 1.4, 0.75, 0.3, 2); lanterne(-1.15, haut(-1.15, 1.35), 1.35, 0.75, 1, 1.8);
    for (const [x, z, a] of [[-0.35, 2.15, 1], [2.3, 1.75, -1]]) { const y = haut(x, z), p = planche('#c9ab83'); cyl(0.03, 0.024, 1.15, p, x, y - 0.05, z, undefined, 10); tube([V3(x, y + 0.95, z), V3(x + a * 0.13, y + 1.09, z), V3(x + a * 0.3, y + 1.08, z)], 0.016, 0.012, p, undefined, 10, 7); tube([V3(x + a * 0.28, y + 1.08, z), V3(x + a * 0.28, y + 0.94, z)], 0.006, 0.006, mat.corde, undefined, 1, 5); lanterne(x + a * 0.28, y + 0.62, z, 0.62, 0.5, x > 0 ? 1.8 : 0); }
  },
};
