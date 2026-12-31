// Les objets communs à plusieurs îles : écrans, baies, cabanes, murs, câbles, caisses…
export function kit(o) {
  const { THREE: T, V3, C, M, TAU, al, entre, haut, ile, pose, rb, bloc, cyl, groupe, tube, toile, calme, matiere, planche, lum, lumiere, bois, boisN, photoTex, anime, mobile, fumee, modele } = o;
  const cache = {}, unique = (k, f) => (cache[k] ??= f());
  // Teintes courantes, partagées pour rester légères.
  const mat = {
    get pierre() { return unique('pierre', () => matiere('pierre', C('#fff').multiplyScalar(1.35), 0.95)); },
    get roche() { return unique('roche', () => matiere('roche', C('#fff').multiplyScalar(3), 0.95)); },
    get beton() { return unique('beton', () => matiere('beton', C('#efe4d2').multiplyScalar(1.5), 0.92)); },
    get tole() { return unique('tole', () => matiere('tole', '#cfd6da', 0.55, { metalness: 0.4 })); },
    get acier() { return unique('acier', () => M('#8d969c', 0.35, { metalness: 0.85 })); },
    get noir() { return M('#1b2024', 0.45); }, get gris() { return M('#aeb6b8', 0.5); }, get blanc() { return M('#e4e6e3', 0.42); },
    get corde() { return M('#cdb68a', 0.95); }, get laiton() { return unique('laiton', () => M('#e0b54a', 0.28, { metalness: 0.85 })); },
    get verre() { return unique('verre', () => M('#bfe0ea', 0.08, { transparent: true, opacity: 0.28, metalness: 0.1 })); },
    get socle() { return M('#a39b8e', 0.95); },
  };
  // Un écran : cadre + image dessinée (toujours un peu lumineuse). dessin(g, l, h) en pixels.
  function ecran(p, x, y, z, l, h, dessin, { ry = 0, rx = 0, cadre = '#1b2024', lueur = 0.55, ep = 0.05, bord = 0.035, px = 512, pied } = {}) {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, 0, 'YXZ'); p.add(g);
    rb(l + bord * 2, h + bord * 2, ep, 0.02, M(cadre, 0.45), 0, -bord, 0, g);
    const t = toile(px, Math.round(px * h / l), dessin), m = pose(new T.PlaneGeometry(l, h), M('#a4a4a4', 0.3, { map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: lueur }), 0, h / 2, ep / 2 + 0.003, g); m.castShadow = false;
    if (pied) { rb(0.06, pied, 0.05, 0.01, M(cadre, 0.45), 0, -pied - bord + 0.02, -0.02, g); rb(l * 0.45, 0.025, 0.2, 0.01, M(cadre, 0.45), 0, -pied - bord, 0, g); }
    return g;
  }
  // Dessins d'écran prêts à l'emploi.
  const fondE = (g, l, h, c) => { g.fillStyle = c; g.fillRect(0, 0, l, h); };
  const terminal = (lignes, { fond = '#0b1a33', taille = 30, marge = 26 } = {}) => (g, l, h) => { fondE(g, l, h, fond); g.font = `600 ${taille}px Consolas, "DejaVu Sans Mono", monospace`; lignes.forEach(([c, t], i) => { g.fillStyle = c; g.fillText(t, marge, marge + taille * (0.8 + i * 1.32)); }); };
  const courbes = ({ fond = '#10212f', teintes = ['#52c878', '#ffc53d', '#ff7a59', '#7fc8ff'], titre = '' } = {}) => (g, l, h) => { fondE(g, l, h, fond); g.fillStyle = '#dfeaf0'; g.font = `700 ${h * 0.09}px sans-serif`; g.fillText(titre, l * 0.05, h * 0.13);
    g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(l * 0.05, h * (0.18 + i * 0.12)); g.lineTo(l * 0.62, h * (0.18 + i * 0.12)); g.stroke(); }
    teintes.slice(0, 3).forEach((c, k) => { g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); for (let i = 0; i <= 30; i++) { const x = l * (0.05 + 0.57 * i / 30), y = h * (0.35 + k * 0.17 + 0.09 * Math.sin(i * 0.7 + k * 2) + entre(-0.03, 0.03)); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); });
    teintes.forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.roundRect(l * 0.68, h * (0.2 + i * 0.18), l * 0.27, h * 0.13, 8); g.fill(); }); };
  // Façade d'une baie : serveurs, switchs, voyants. Deux images : la couleur, et les voyants qui brillent.
  function facade(genre, k) {
    return unique('f' + genre + k, () => { const L = [], dessin = (seul) => (g, l, h) => { fondE(g, l, h, seul ? '#000' : '#12171b'); const n = 14, u = (h - 16) / n;
      for (let i = 0; i < n; i++) { const y = 8 + i * u, sw = genre === 'switch' ? i % 3 !== 2 : i % 5 === 0, gros = !sw && i % 4 === 2; if (!L[i]) L[i] = Array.from({ length: 30 }, () => al());
        if (!seul) { const d = g.createLinearGradient(0, y, 0, y + u); d.addColorStop(0, sw ? '#59636b' : gros ? '#8f999f' : '#3a434a'); d.addColorStop(1, sw ? '#39424a' : gros ? '#646d73' : '#20272c'); g.fillStyle = d; g.fillRect(10, y + 1.5, l - 20, u - 3); }
        if (sw) for (let q = 0; q < 12; q++) { const x = 26 + q * (l - 60) / 12; if (!seul) { g.fillStyle = '#0a0d0f'; g.fillRect(x, y + u * 0.42, (l - 60) / 12 - 4, u * 0.42); } g.fillStyle = L[i][q] < 0.75 ? '#3dff8b' : L[i][q] < 0.9 ? '#ffb02e' : '#123'; g.fillRect(x + 2, y + u * 0.2, 6, 4); }
        else { if (!seul) { g.fillStyle = 'rgba(0,0,0,.45)'; for (let q = 0; q < 8; q++) g.fillRect(24 + q * (l * 0.58) / 8, y + u * 0.22, (l * 0.58) / 8 - 4, u * 0.56); } for (let q = 0; q < 4; q++) { g.fillStyle = L[i][q] < 0.6 ? '#46d6ff' : L[i][q] < 0.92 ? '#3dff8b' : '#ff5a4d'; g.beginPath(); g.arc(l - 66 + q * 13, y + u / 2, 3.6, 0, TAU); g.fill(); } } } };
      const a = toile(256, 512, dessin(false)), b = toile(256, 512, dessin(true)), m = M('#fff', 0.35, { map: a, emissive: '#fff', emissiveMap: b, emissiveIntensity: 1.4 }); anime((t, dt, nuit) => { m.emissiveIntensity = (1.2 + nuit * 1.2) * (0.72 + 0.28 * Math.sin(t * (2.3 + k) + k * 2) * Math.sin(t * 5.1 + k)); }); return m; });
  }
  let nb = 0;
  // Baie informatique, façade vers +z. genre : 'serveur' ou 'switch'.
  function baie(p, x, y, z, ry = 0, { h = 1.5, l = 0.62, d = 0.6, genre = 'serveur', caisse = '#20262b' } = {}) {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); const n = M(caisse, 0.5);
    rb(l, h, d, 0.025, n, 0, 0.04, 0, g); rb(l * 0.9, 0.06, d * 0.9, 0.01, M('#0e1214', 0.7), 0, 0, 0, g);
    const f = pose(new T.PlaneGeometry(l * 0.86, h * 0.93), facade(genre, nb++ % 3), 0, h / 2 + 0.04, d / 2 + 0.004, g); f.castShadow = false;
    for (const s of [-1, 1]) rb(0.03, h * 0.95, 0.03, 0.008, M('#3c464d', 0.4), s * l * 0.455, 0.06, d / 2 + 0.005, g);
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) rb(0.008, 0.015, d * 0.6, 0.003, M('#0e1214', 0.7), s * (l / 2 + 0.001), h * 0.62 + i * 0.045, 0, g);
    return g;
  }
  const cable = (pts, couleur, r = 0.022, p = ile, n = 40) => tube(pts.map((q) => (Array.isArray(q) ? V3(...q) : q)), r, r, M(couleur, 0.55), p, n, 8);
  // Câble posé au sol, de (x, z) en (x, z).
  const cableSol = (pts, couleur, r = 0.022) => cable(pts.map(([x, z, y = 0]) => V3(x, Math.max(haut(x, z), -0.9) + r + y, z)), couleur, r, ile, pts.length * 14);
  // Maison à toit de tuiles. Rend { g, cheminee } (point d'où sort la fumée).
  function cabane(x, z, ry = 0, { s = 1, mur = C('#ffe2c0').multiplyScalar(1.9), toit = '#ffe6da', porte = '#1f6f7c', cheminee = true, enduit, fleurs = true, y } = {}) {
    const g = groupe(x, z, ry, y ?? haut(x, z), s), murM = enduit ? M(enduit, 0.95) : M(mur, 0.85, { map: bois, normalMap: boisN }), poutre = unique('poutre', () => M(C('#fff').multiplyScalar(1.15), 0.8, { map: photoTex('planches', [0.5, 0.12]) })), pierre = mat.socle;
    rb(1.5, 0.2, 1.16, 0.05, pierre, 0, -0.06, 0, g);
    rb(1.38, 0.78, 1.04, 0.025, murM, 0, 0.12, 0, g);
    const pig = new T.Shape([[-0.52, 0], [0.52, 0], [0, 0.55]].map((p) => new T.Vector2(...p)));
    for (const x of [-0.69, 0.67]) {
      const m = pose(new T.ExtrudeGeometry(pig, { depth: 0.02, bevelEnabled: false }), M(enduit || "#d9b88a", 0.85), x, 0.89, 0, g);
      m.rotation.y = Math.PI / 2;
    }
    for (const x of [-0.68, 0.68]) for (const z of [-0.51, 0.51]) rb(0.09, 0.8, 0.09, 0.02, poutre, x, 0.12, z, g);
    const toitM = M(toit, 0.8, { map: photoTex("tuiles", [1.5, 0.8]), normalMap: photoTex("tuiles-n", [1.5, 0.8], false) });
    toitM.normalScale.set(1.6, 1.6);
    for (const s of [-1, 1]) {
      const c = new T.PlaneGeometry(1.74, 0.92, 1, 12), p = c.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const v = (p.getY(i) + 0.46) / 0.92;
        p.setZ(i, -0.05 * Math.sin(v * Math.PI));
      }
      c.computeVertexNormals();
      toitM.side = T.DoubleSide;
      const m = pose(c, toitM, 0, 1.16, s * 0.34, g);
      m.rotation.set(-s * 0.78 + (s < 0 ? Math.PI : 0), 0, s < 0 ? Math.PI : 0);
      if (s < 0) {
        m.rotation.set(-0.78, Math.PI, 0, "YXZ");
      } else m.rotation.set(-0.78, 0, 0);
    }
    const fa = pose(new T.CapsuleGeometry(0.05, 1.7, 6, 14), M("#8f3a26", 0.8), 0, 1.48, 0, g);
    fa.rotation.z = Math.PI / 2;
    if (cheminee) rb(0.2, 0.62, 0.2, 0.03, pierre, 0.38, 1.12, -0.24, g);
    if (cheminee) rb(0.26, 0.07, 0.26, 0.03, pierre, 0.38, 1.72, -0.24, g);
    rb(0.4, 0.62, 0.05, 0.02, poutre, -0.32, 0.12, 0.52, g);
    rb(0.33, 0.55, 0.05, 0.03, M(porte, 0.5), -0.32, 0.13, 0.535, g);
    pose(new T.SphereGeometry(0.022, 14, 10), M("#e0b54a", 0.25, { metalness: 0.9 }), -0.2, 0.4, 0.575, g);
    rb(0.5, 0.38, 0.05, 0.02, poutre, 0.3, 0.38, 0.52, g);
    rb(0.42, 0.3, 0.04, 0.01, lum("#ffcf87", 1.0), 0.3, 0.42, 0.532, g);
    rb(0.025, 0.3, 0.05, 0.01, poutre, 0.3, 0.42, 0.54, g);
    rb(0.42, 0.025, 0.05, 0.01, poutre, 0.3, 0.56, 0.54, g);
    rb(0.52, 0.09, 0.13, 0.03, poutre, 0.3, 0.29, 0.6, g);
    if (fleurs) for (let i = 0; i < 9; i++) pose(new T.SphereGeometry(entre(0.028, 0.042), 12, 9), M(["#e85d75", "#ffd54d", "#fff", "#4e7d2e"][i % 4], 0.8), 0.08 + i * 0.055, 0.4 + entre(0, 0.03), 0.6 + entre(-0.03, 0.03), g);
    g.updateMatrixWorld(true); const q = V3(0.38, 1.82, -0.24).applyMatrix4(g.matrixWorld); if (cheminee) fumee(q.x, q.y, q.z);
    return { g, cheminee: q };
  }
  // Toit à deux pentes (tuiles ou tôle), faîte le long de x, posé à la hauteur y.
  function toit2(p, l, d, h, y, m, { x = 0, z = 0, debord = 0.08 } = {}) {
    const e = Math.hypot(d / 2 + debord, h * (1 + 2 * debord / d)), a = Math.atan2(h, d / 2);
    for (const s of [-1, 1]) { const g = new T.Group(); g.position.set(x, y + h, z); g.rotation.set(s * a, 0, 0); p.add(g); bloc(l + debord * 2, 0.035, e, m, 0, 0, s * e / 2, g, 0.9); }
  }
  // Pignon triangulaire entre les murs et le toit.
  function pignon(p, d, h, x, y, z, m) { const f = new T.Shape([[-d / 2, 0], [d / 2, 0], [0, h]].map((q) => new T.Vector2(...q))), q = pose(new T.ExtrudeGeometry(f, { depth: 0.03, bevelEnabled: false }), m, x - 0.015, y, z, p); q.rotation.y = Math.PI / 2; return q; }
  // Rambarde en bois ou en métal, le long de points au sol.
  function rambarde(pts, { h = 0.34, y = 0, p = ile, m = planche('#e8dccb'), pas = 0.45, r = 0.018, sol = true } = {}) {
    const S = pts.map(([x, z, yy]) => V3(x, yy ?? (sol ? haut(x, z) : 0) + y, z));
    for (let i = 0; i < S.length - 1; i++) { const a = S[i], b = S[i + 1], n = Math.max(1, Math.round(a.distanceTo(b) / pas)); for (let k = 0; k <= n; k++) { if (k === n && i < S.length - 2) continue; const q = a.clone().lerp(b, k / n); cyl(r * 1.2, r, h, m, q.x, q.y, q.z, p, 8); } for (const u of [h * 0.55, h]) tube([a.clone().setY(a.y + u), b.clone().setY(b.y + u)], r, r, m, p, 1, 7); }
  }
  // Voyant qui clignote (rouge par défaut), jour et nuit.
  function voyant(p, x, y, z, couleur = '#ff3b30', r = 0.045, vite = 2.2) { const m = M(couleur, 0.3, { emissive: C(couleur), emissiveIntensity: 1 }), v = pose(new T.SphereGeometry(r, 14, 10), m, x, y, z, p); v.castShadow = false; anime((t, dt, nuit) => { m.emissiveIntensity = (0.5 + nuit * 4) * (0.35 + 0.65 * Math.max(0, Math.sin(t * vite + x * 3))); }); return v; }
  // Engrenage couché dans le plan xy.
  function engrenage(p, r, dents, ep, m, x, y, z) { const f = new T.Shape(), n = dents * 4; for (let i = 0; i <= n; i++) { const a = i / n * TAU, k = i % 4 < 2 ? r * 1.13 : r * 0.92; i ? f.lineTo(Math.cos(a) * k, Math.sin(a) * k) : f.moveTo(k, 0); }
    const n2 = r > 0.35 ? 5 : 0; for (let i = 0; i < n2; i++) { const a = i / n2 * TAU, t = new T.Path(); t.absarc(Math.cos(a) * r * 0.54, Math.sin(a) * r * 0.54, r * 0.2, 0, TAU, true); f.holes.push(t); }
    const g = mobile(new T.Group()); g.position.set(x, y, z); p.add(g); pose(new T.ExtrudeGeometry(f, { depth: ep, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 14 }), m, 0, 0, -ep / 2, g); const c = pose(new T.CylinderGeometry(r * 0.2, r * 0.2, ep * 1.9, 20), mat.laiton, 0, 0, 0, g); c.rotation.x = Math.PI / 2; return g; }
  // Ruban d'eau vive le long de points [x, y, z] : des filets et de l'écume qui défilent.
  // fondu : l'eau se perd dans la mer, sur les bords et au bout.
  function eauQuiCoule(p, pts, largeur, fondu = false) {
    const m = unique('eau', () => { const t = toile(128, 256, (g, l, h) => { g.fillStyle = '#4fa3b5'; g.fillRect(0, 0, l, h); for (let i = 0; i < 90; i++) { const x = al() * l, y = al() * h, n = entre(18, 90), e = entre(1, 4); g.fillStyle = `rgba(255,255,255,${entre(0.12, 0.55)})`; for (const d of [0, -h]) { g.beginPath(); g.ellipse(x, y + d, e, n / 2, 0, 0, TAU); g.fill(); } } for (const x of [0, l]) { const d = g.createLinearGradient(x, 0, x ? l - 16 : 16, 0); d.addColorStop(0, 'rgba(255,255,255,.75)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(x ? l - 16 : 0, 0, 16, h); } });
      t.wrapS = t.wrapT = 1000; anime((s) => { t.offset.y = (s * 0.9) % 1; }); return M('#fff', 0.12, { map: t, transparent: true, opacity: 0.86, side: T.DoubleSide }); });
    const c = new T.CatmullRomCurve3(pts.map((q) => V3(...q))), n = Math.max(6, pts.length * 6), L = c.getLength(), g = new T.PlaneGeometry(1, 1, 2, n), a = g.attributes.position, u = g.attributes.uv, haut3 = V3(0, 1, 0);
    for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), d = c.getTangentAt(i / n), k = V3().crossVectors(haut3, d); if (k.lengthSq() < 1e-4) k.set(1, 0, 0); k.normalize(); for (let j = 0; j < 3; j++) { const q = i * 3 + j, w = (j - 1) * largeur / 2; a.setXYZ(q, o.x + k.x * w, o.y + (j === 1 ? 0.012 : 0), o.z + k.z * w); u.setXY(q, j / 2 * Math.max(1, largeur / 0.5), -i / n * L / 0.9); } }
    g.computeVertexNormals(); const r = pose(g, m, 0, 0, 0, p); r.castShadow = false;
    if (fondu) { const k = []; for (let i = 0; i <= n; i++) for (let j = 0; j < 3; j++) k.push(1, 1, 1, j === 1 ? Math.min(1, i / n * 8 + 0.4) * (1 - i / n) ** 1.3 * 0.9 : 0); g.setAttribute('color', new T.Float32BufferAttribute(k, 4)); r.material = unique('eau-fondu', () => { const f = m.clone(); f.vertexColors = true; f.depthWrite = false; return f; }); r.renderOrder = 2; }
    return r;
  }
  // Le phare : fût rayé, galerie, lampe et faisceau qui tourne la nuit. x0, z0 : son pied.
  function phare(x0, z0) {
    const g = groupe(x0, z0), bl = M('#f3f1ea', 0.7, { normalMap: null }), ro = M('#c43c30', 0.6), H = 2.55; cyl(0.86, 0.8, 0.22, mat.pierre, 0, -0.08, 0, g, 36, 1); const r = (y) => 0.52 - 0.2 * (y / H); for (let i = 0; i < 5; i++) { const a = i * H / 5, b = (i + 1) * H / 5; cyl(r(a), r(b), H / 5, i % 2 ? ro : bl, 0, 0.12 + a, 0, g, 40); }
    cyl(0.36, 0.5, 0.1, bl, 0, H + 0.1, 0, g, 36); cyl(0.5, 0.5, 0.04, mat.noir, 0, H + 0.2, 0, g, 36); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; cyl(0.01, 0.01, 0.2, mat.noir, Math.cos(a) * 0.47, H + 0.24, Math.sin(a) * 0.47, g, 6); } for (const y of [0.34, 0.44]) { const t = pose(new T.TorusGeometry(0.47, 0.011, 6, 40), mat.noir, 0, H + y, 0, g); t.rotation.x = Math.PI / 2; }
    const y = H + 0.24; cyl(0.24, 0.24, 0.06, ro, 0, y, 0, g, 30); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; cyl(0.012, 0.012, 0.38, mat.noir, Math.cos(a) * 0.23, y + 0.05, Math.sin(a) * 0.23, g, 6); } const v = cyl(0.225, 0.225, 0.36, mat.verre, 0, y + 0.06, 0, g, 30); v.castShadow = false; cyl(0.29, 0.29, 0.04, ro, 0, y + 0.42, 0, g, 30); pose(new T.SphereGeometry(0.26, 30, 14, 0, TAU, 0, Math.PI / 2), ro, 0, y + 0.46, 0, g); cyl(0.014, 0.008, 0.2, mat.laiton, 0, y + 0.7, 0, g, 8);
    const l = pose(new T.SphereGeometry(0.095, 20, 14), lum('#ffe9b0', 9), 0, y + 0.23, 0, g); l.castShadow = false; lumiere(0, y + 0.23, 0, 5, 7, '#ffe2a0', g);
    // Le faisceau tourne la nuit
    const F = mobile(new T.Group()); F.position.set(0, y + 0.23, 0); g.add(F); const dg = toile(8, 128, (c) => { const o = c.createLinearGradient(0, 0, 0, 128); o.addColorStop(0, '#999'); o.addColorStop(0.35, '#444'); o.addColorStop(1, '#000'); c.fillStyle = o; c.fillRect(0, 0, 8, 128); }); const ms = [1, -1].map((s) => { const m = new T.Mesh(new T.ConeGeometry(0.75, 6, 28, 1, true), new T.SpriteMaterial({})); m.material.dispose(); m.material = M('#000', 1, { emissive: '#ffe6a8', emissiveMap: dg, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }); m.rotation.z = s * Math.PI / 2; m.position.x = s * 3.05; m.renderOrder = 4; F.add(m); return m; });
    // cône : la pointe est à la lampe
    anime((t, dt, nuit) => { F.visible = nuit > 0.02; F.rotation.y = calme ? 0.5 : 0.5 + t * 0.35; ms.forEach((m) => { m.material.opacity = nuit * 0.4; }); });
    rb(0.3, 0.52, 0.08, 0.02, planche('#c08a58'), 0, 0.12, 0.5, g); for (const [a, h] of [[0.2, 1], [-0.15, 1.75]]) { const w = rb(0.13, 0.22, 0.05, 0.015, lum('#ffcf87', 1.6), Math.sin(a) * (r(h) - 0.005), h, Math.cos(a) * (r(h) - 0.005), g); w.rotation.y = a; w.castShadow = false; }
    return g;
  }
  // Table, caisses et cartons scannés.
  const cartons = (L) => modele('cardboard_box_01', L, null), caisses = (L) => modele('wooden_crate_02', L, null), tonneaux = (L) => modele('wine_barrel_01', L, null);
  const futs = (L) => { for (const [x, z, t, a, c] of L) modele('Barrel_02', [[x, z, t, a, c]], (m, { gris }) => { m.color.set('#fff'); m.onBeforeCompile = gris(1, 0, 4.2); m.customProgramCacheKey = () => 'fut'; }); };
  const lanterne = (x, y, z, s = 0.42, a = 0, force = 1.6) => { modele('wooden_lantern_01', [[x, z, s, a, null, y]], null); const v = pose(new T.SphereGeometry(0.03 * s * 2, 10, 8), lum('#ffbf6a', 5), x, y + 0.2 * s, z); v.castShadow = false; if (force) lumiere(x, y + 0.25 * s, z, force, 3); };
  return { mat, ecran, terminal, courbes, baie, facade, cable, cableSol, cabane, toit2, pignon, rambarde, voyant, engrenage, cartons, caisses, tonneaux, futs, lanterne, eauQuiCoule, phare };
}
