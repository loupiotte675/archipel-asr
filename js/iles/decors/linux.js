// Linux : l'île enneigée, la glace, les rochers et le terminal. Aucun animal.
export default {
  graine: 167, neige: true, quai: 0.15, rochers: 3, forme: 1.35,
  plats: [[0.2, -0.3, 2]], collines: [[-1.6, -2.4, 1.1], [1.9, -2.5, 0.8]],
  chemins: [[[-0.3, 2.2], [0.1, 1]]],
  places: [[0.2, -0.3, 1.3, 0.8]],
  sapins: [[-2.9, -0.5, 1.05], [-2.3, -1.4, 1.25], [2.9, -0.4, 1.1], [2.5, -1.5, 1.3], [-3.1, 0.9, 0.8], [3.1, 1.1, 0.75]],
  lampes: [[-0.85, 1.7], [1, 1.55]],
  construire({ THREE: T, V3, C, M, TAU, al, entre, mat, haut, rive, avant, pose, rb, bloc, cyl, groupe, tube, ecran, planche, lum, lumiere, mobile, anime, rocher, ile, petit, calme, cabane, tache, lanterne }) {
    const neige = M('#eaf1fa', 0.85), glace = M('#a9d8ee', 0.12, { transparent: true, opacity: 0.78, metalness: 0.05 }), g = groupe(0.2, -0.3);
    // Le terminal, posé dans un bloc de glace
    const bosse = (l, h, d, x, y, z, m, p = g) => { const q = rb(l, h, d, 0.09, m, x, y, z, p); return q; };
    bosse(2.4, 0.3, 1.15, 0, -0.1, 0, glace); bosse(2.2, 0.1, 1, 0, 0.17, 0, neige); for (const x of [-1.02, 1.02]) bosse(0.3, 1.75, 0.5, x, 0.1, -0.08, glace); bosse(2.42, 0.22, 0.56, 0, 1.78, -0.08, glace); { const s = pose(new T.CapsuleGeometry(0.13, 2.1, 8, 20), neige, 0, 2.02, -0.08, g); s.rotation.z = Math.PI / 2; s.scale.z = 1.9; }
    ecran(g, 0, 0.45, 0, 1.68, 1.18, (c, l, h) => { c.fillStyle = '#0b0f0c'; c.fillRect(0, 0, l, h); c.font = '600 34px Consolas, "DejaVu Sans Mono", monospace'; [['#6ee787', 'admin@srv-web', '#fff', ':', '#7fb8ff', '~', '#fff', '$ systemctl status nginx'], ['#6ee787', '● ', '#e6edf3', 'nginx.service'], ['#e6edf3', '   Active: ', '#6ee787', 'active (running)'], [], ['#6ee787', 'admin@srv-web', '#fff', ':', '#7fb8ff', '~', '#fff', '$ df -h /'], ['#9aa7b2', 'Taille  Utilisé  Dispo'], ['#e6edf3', '  40G      18G    20G'], [], ['#6ee787', 'admin@srv-web', '#fff', ':', '#7fb8ff', '~', '#fff', '$ ls -l'], ['#e6edf3', 'drwxr-xr-x  www  site'], ['#e6edf3', '-rwxr-xr-x  sauvegarde.sh'], ['#6ee787', 'admin@srv-web', '#fff', ':~$ _']].forEach((q, i) => { let x = 26; for (let k = 0; k < q.length; k += 2) { c.fillStyle = q[k]; c.fillText(q[k + 1], x, 58 + i * 53); x += c.measureText(q[k + 1]).width; } }); }, { px: 960, lueur: 0.75, bord: 0.05, ep: 0.09 });
    // Stalactites
    for (let i = 0; i < 17; i++) { const h = entre(0.08, 0.3), c = pose(new T.ConeGeometry(0.028, h, 8), glace, -1.12 + i * 0.14, 1.79 - h / 2, 0.17, g); c.rotation.x = Math.PI; }
    // Blocs de glace dressés et glace qui dérive autour de l'île
    const bloc3 = (r, h) => { const q = new T.IcosahedronGeometry(1, 1), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * r, p.getY(i) * h, p.getZ(i) * r * 0.8); q.computeVertexNormals(); return q; };
    for (const [x, z, h, r] of [[-1.75, 0.3, 0.75, 0.24], [-1.95, 0.62, 0.45, 0.2], [2, 0.15, 0.9, 0.26], [2.3, 0.45, 0.5, 0.2], [1.75, 0.55, 0.35, 0.16], [-0.7, -2, 0.7, 0.3]]) { const m = pose(bloc3(r, h), glace, x, haut(x, z) + h * 0.45, z); m.rotation.set(entre(-0.2, 0.2), al() * 6, entre(-0.25, 0.25)); }
    for (let i = 0; i < 16; i++) { const a = al() * TAU, d = entre(1.18, 1.75), r = entre(0.2, 0.6), x = Math.cos(a) * rive(a) * d, z = Math.sin(a) * rive(a) * d; if (z > 3.5 && Math.abs(x) < 2.2) continue; const f = new T.Shape(), n = 7; for (let k = 0; k < n; k++) { const b = k / n * TAU + entre(-0.25, 0.25), q = r * entre(0.75, 1.1); k ? f.lineTo(Math.cos(b) * q, Math.sin(b) * q) : f.moveTo(q, 0); } const m = mobile(pose(new T.ExtrudeGeometry(f, { depth: 0.08, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), neige, x, -0.02, z)); m.rotation.x = -Math.PI / 2; const y0 = -0.03; if (!calme) anime((t) => { m.position.y = y0 + Math.sin(t * 0.8 + i) * 0.018; m.rotation.z = Math.sin(t * 0.1 + i) * 0.2; }); }
    // Rochers couverts de neige
    for (const [x, z, s] of [[-1.55, -2.1, 0.75], [-0.85, -2.7, 0.5], [1.7, -2.35, 0.65], [2.3, -2.6, 0.45], [-2.6, 1.9, 0.26], [2.55, 2, 0.28]]) rocher(x, z, s);
    // Une petite cabane de bois sous la neige, et de la neige qui tombe
    const c = cabane(-1.95, -0.55, 0.5, { s: 0.72, toit: '#ffffff', porte: '#2f5f8a', fleurs: false }); for (const s of [-1, 1]) { const m = rb(1.72, 0.07, 0.86, 0.03, neige, 0, 0, 0, c.g); m.position.set(0, 1.2, s * 0.335); m.rotation.x = s * 0.79; } lumiere(-1.7, 1.2, 0.35, 1.8, 2.8);
    const F = Array.from({ length: petit ? 60 : 150 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: tache, transparent: true, depthWrite: false, opacity: 0.85 })); s.scale.setScalar(entre(0.03, 0.06)); s.renderOrder = 3; ile.add(s); return { s, x: entre(-4.5, 4.5), z: entre(-4, 4.5), v: entre(0.25, 0.45), o: al() * 4 }; });
    anime((t) => F.forEach((f, i) => f.s.position.set(f.x + Math.sin(t * 0.7 + i) * 0.2, 4 - ((t * f.v + f.o) % 4), f.z)));
    lumiere(0.2, 1.9, 0.9, 1.8, 3.4, '#a8ffcf');
  },
};
