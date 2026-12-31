// Microsoft 365 : la terrasse en bois, les enveloppes et les nuages bas.
export default {
  graine: 95, quai: 0.2, rochers: 3.4, forme: 1.2, vue: { y: 0.7 },
  plats: [[0.1, -0.6, 2.5]],
  chemins: [[[-0.6, 2.3], [0, 1.35]]],
  places: [[0.1, -0.6, 1.95, 1.4]],
  palmiers: [[-3.5, 0.6, 1.05, -0.45, 0.3], [3.4, 1.5, 0.95, 0.5, 0.35]],
  grands: [[-2.2, -2.5, 0.46, 0.7], [2.4, -2.3, 0.44, 2.3]], petits: [[0.2, -3.2, 0.46, 2]],
  buissons: [[-2.3, 1.2, 0.3], [2.5, 0.9, 0.3], [-2.7, -0.7, 0.32], [2.8, -0.7, 0.3], [1.6, 1.7, 0.26], [-1.6, 1.8, 0.26], [2, 2.4, 0.24]],
  lampes: [[-1.35, 1.75], [0.85, 1.8]],
  construire({ THREE: T, V3, C, M, TAU, al, entre, mat, haut, pose, rb, bloc, cyl, groupe, tube, ecran, planche, lum, lumiere, mobile, anime, rambarde, toile, tache, ile, E, modele, calme }) {
    const g = groupe(0.1, -0.6), Y = 0.3;
    for (let i = 0; i < 15; i++) rb(3.7, 0.06, 0.17, 0.012, planche(['#fff3e0', '#f1dfc6', '#e6d1b4'][i % 3], 2), 0, Y - 0.06, -1.26 + i * 0.18, g); for (const x of [-1.7, 0, 1.7]) for (const z of [-1.15, 0, 1.15]) rb(0.16, 0.5, 0.16, 0.02, planche('#b89a78'), x, -0.24, z, g); rb(3.6, 0.12, 0.05, 0.01, planche('#c9ad8a', 2), 0, Y - 0.17, 1.3, g);
    for (let i = 0; i < 2; i++) rb(0.95, 0.07, 0.24, 0.012, planche('#e6d1b4'), 0, Y - 0.16 - i * 0.11, 1.45 + i * 0.22, g);
    const R = (p) => rambarde(p.map(([x, z]) => [x, z, Y]), { p: g, h: 0.42, m: planche('#fbeeda'), pas: 0.42, r: 0.022 }); R([[-0.6, 1.28], [-1.78, 1.28], [-1.78, -1.28], [1.78, -1.28], [1.78, 1.28], [0.6, 1.28]]);
    // Une enveloppe : corps, rabat, cachet
    const enveloppe = (l, teinte = '#fbfaf4', sceau = '#1f7fe0', ouverte) => { const e = new T.Group(), h = l * 0.66, m = M(teinte, 0.75), bord = M(C(teinte).multiplyScalar(0.62), 0.8); rb(l, h, l * 0.05, 0.012, m, 0, 0, 0, e); const f = (pts, z, mt) => { const s = new T.Shape(pts.map((q) => new T.Vector2(...q))); return pose(new T.ExtrudeGeometry(s, { depth: 0.012, bevelSize: 0.005, bevelThickness: 0.004, bevelSegments: 2 }), mt, 0, 0, z, e); };
      f([[-l / 2 + 0.01, 0.01], [0, h * 0.52], [l / 2 - 0.01, 0.01]], l * 0.025, bord); if (ouverte) { const q = f([[-l / 2 + 0.01, h - 0.01], [0, h * 1.5], [l / 2 - 0.01, h - 0.01]], -l * 0.02, m); rb(l * 0.8, h * 0.85, 0.02, 0.004, M('#ffffff', 0.9), 0, h * 0.45, 0, e); for (let i = 0; i < 4; i++) rb(l * (i === 3 ? 0.35 : 0.6), h * 0.03, 0.006, 0.002, M('#8fa6b4', 0.8), i === 3 ? -l * 0.12 : 0, h * (1.2 - i * 0.1), 0.012, e); } else { f([[-l / 2 + 0.01, h - 0.01], [0, h * 0.4], [l / 2 - 0.01, h - 0.01]], l * 0.04, m); const c = cyl(l * 0.07, l * 0.07, 0.025, M(sceau, 0.4), 0, 0, 0, e, 24); c.rotation.x = Math.PI / 2; c.position.set(0, h * 0.44, l * 0.04 + 0.025); } return e; };
    const grande = enveloppe(1.5, '#fdfbf3', '#1f7fe0'); grande.position.set(-0.62, Y, -0.35); grande.rotation.set(-0.12, 0.2, 0); g.add(grande);
    const e2 = enveloppe(0.95, '#fdfbf3', '#e5484d', true); e2.position.set(1.05, Y, 0.1); e2.rotation.set(-0.1, -0.3, 0); g.add(e2);
    { const e3 = enveloppe(0.6, '#e4f0fb', '#1f7fe0'); e3.position.set(-1.35, Y + 0.03, 0.75); e3.rotation.set(-1.5, 0.4, 0); g.add(e3); const e4 = enveloppe(0.6, '#fdf2dc', '#ef7d22'); e4.position.set(-1.25, Y + 0.07, 0.72); e4.rotation.set(-1.5, 0.15, 0); g.add(e4); }
    // La boîte aux lettres, à l'entrée
    { const b = groupe(1.95, 1.35, -0.25); rb(0.09, 0.72, 0.09, 0.015, planche('#c9ad8a'), 0, -0.05, 0, b); const c = pose(new T.CapsuleGeometry(0.17, 0.36, 8, 20), M('#1f6fbf', 0.35), 0, 0.8, 0, b); c.rotation.x = Math.PI / 2; rb(0.36, 0.17, 0.62, 0.02, M('#1f6fbf', 0.35), 0, 0.63, 0, b); rb(0.02, 0.22, 0.05, 0.006, M('#e5484d', 0.4), 0.2, 0.82, 0.05, b); const e = enveloppe(0.24); e.position.set(0, 0.7, 0.33); e.rotation.x = -0.5; b.add(e); }
    // L'agenda et la discussion, sur un écran
    ecran(g, 0.55, Y + 0.62, -0.95, 1.25, 0.72, (c, l, h) => { c.fillStyle = '#f4f7fb'; c.fillRect(0, 0, l, h); c.fillStyle = '#3f4fb0'; c.fillRect(0, 0, 70, h); c.fillStyle = '#1b2b45'; c.font = '700 30px sans-serif'; c.fillText('Agenda', 96, 46); ['#5b7fe0', '#2ba84a', '#f0a020', '#8a4fd0', '#e5484d'].forEach((q, i) => { c.fillStyle = '#e2e8f1'; c.fillRect(96 + i * 82, 66, 74, h - 90); c.fillStyle = q; c.beginPath(); c.roundRect(100 + i * 82, 84 + (i * 53) % 110, 66, 54, 8); c.fill(); }); }, { cadre: '#e9edf0', pied: 0.55 });
    // Les nuages bas : des boules de brume qui glissent autour de l'île
    const nuages = [[-3.1, 1.75, -0.5, 1.15], [3.1, 2.05, -1, 1.25], [0.4, 3, -2.6, 1.4], [-2.7, 1.15, 2.3, 0.75], [3.6, 1.15, 1.9, 0.8]].map(([x, y, z, s], k) => { const n = Array.from({ length: 13 }, (_, i) => { const q = new T.Sprite(new T.SpriteMaterial({ map: tache, transparent: true, depthWrite: false })); q.renderOrder = 3; ile.add(q); return { q, x: (i / 12 - 0.5) * 2 * s, y: entre(-0.12, 0.22) * s * (1 - Math.abs(i / 6 - 1) * 0.6), z: entre(-0.3, 0.3) * s, t: entre(0.8, 1.25) * s * (1 - Math.abs(i / 6 - 1) * 0.45), g: entre(0.92, 1.08) }; }); return { n, x, y, z, k }; });
    anime((t, dt, nuit) => nuages.forEach((N) => { const d = calme ? 0 : Math.sin(t * 0.09 + N.k * 1.7) * 0.5; N.n.forEach((p) => { p.q.position.set(N.x + p.x + d, N.y + p.y + Math.sin(t * 0.3 + p.x * 3) * 0.03, N.z + p.z); p.q.scale.setScalar(p.t); p.q.material.opacity = 0.62; p.q.material.color.setScalar(p.g * 1.25 * (1 - nuit * 0.75)); }); }));
    // Deux enveloppes qui volent
    if (!calme) [0, 1, 2].forEach((i) => { const e = mobile(enveloppe(0.36, '#fdfbf3', ['#1f7fe0', '#2ba84a', '#e5484d'][i])); ile.add(e); e.traverse((m) => { m.castShadow = false; }); anime((t) => { const u = (t * 0.05 + i / 3) % 1, a = -0.6 + u * 4.4; e.position.set(Math.cos(a) * 2.6, 1.75 + Math.sin(u * Math.PI) * 1.1, -0.5 - Math.sin(a) * 1.5); e.rotation.set(Math.sin(t + i) * 0.25, Math.sin(t * 0.7 + i) * 0.7, Math.sin(t * 1.3 + i) * 0.25); e.scale.setScalar(Math.max(0.001, Math.min(1, u * 8, (1 - u) * 8))); }); });
    lumiere(-0.3, 1.5, 0.7, 2.4, 3.6, '#ffd9a8', g); lumiere(0.6, 1.4, -0.5, 1.4, 2.6, '#bcd6ff', g);
  },
};
