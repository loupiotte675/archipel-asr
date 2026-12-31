// PowerShell : le grand écran de terminal et le clavier de pierre.
export default {
  graine: 131, quai: 0.35, rochers: 1.7, forme: 0.8,
  plats: [[0, -0.5, 2.5]],
  chemins: [[[-0.9, 2.5], [-0.5, 1.8]]],
  places: [[0, -1.05, 1.65, 0.5], [0, 0.6, 1.6, 0.85]],
  palmiers: [[-3.5, 0.7, 1.05, -0.45, 0.3], [3.5, 0.5, 1.05, 0.5, 0.2], [-3, -1.2, 0.85, -0.4, -0.2]],
  grands: [[2.6, -2.1, 0.46, 1.4], [-1.6, -2.7, 0.44, 0.2]], petits: [[0.6, -3.1, 0.5, 2]],
  buissons: [[-2.2, 1, 0.3], [2.3, 1.1, 0.3], [-2.4, -0.4, 0.28], [2.5, -0.4, 0.3], [1.9, 2, 0.26], [0, -1.9, 0.3], [-1.3, 2.3, 0.22]],
  lampes: [[-1.95, 1.75], [1.9, 1.6]],
  construire({ THREE: T, V3, C, M, mat, pose, rb, bloc, cyl, groupe, tube, ecran, toile, lum, lumiere, mobile, anime, matiere, rocher, haut, calme, al }) {
    const g = groupe(0, -1.05), P = mat.pierre; bloc(3.5, 0.22, 0.9, P, 0, -0.08, 0, g); for (const x of [-1.62, 1.62]) { bloc(0.34, 2.25, 0.44, P, x, 0.1, 0, g); bloc(0.44, 0.12, 0.54, P, x, 2.35, 0, g); }
    const L = [['#9fc4ea', 'PS C:\\> ', '#ffe28a', 'Get-Service', '#e8f1fb', ' | Where Status -eq Running'], ['#e8f1fb', 'Status   Name            DisplayName'], ['#8fb0d6', '------   ----            -----------'], ['#7dff9d', 'Running  ', '#e8f1fb', 'Dhcp            Client DHCP'], ['#7dff9d', 'Running  ', '#e8f1fb', 'Dnscache        Client DNS'], ['#7dff9d', 'Running  ', '#e8f1fb', 'Spooler         Impression'], [], ['#9fc4ea', 'PS C:\\> ', '#ffe28a', 'Get-ADUser', '#e8f1fb', ' -Filter * | Measure'], ['#e8f1fb', 'Count : 248'], [], ['#9fc4ea', 'PS C:\\> ']];
    ecran(g, 0, 0.42, 0.02, 2.75, 1.68, (c, l, h) => { c.fillStyle = '#012456'; c.fillRect(0, 0, l, h); c.fillStyle = '#0d1b2e'; c.fillRect(0, 0, l, 44); ['#ff5f57', '#febc2e', '#28c840'].forEach((q, i) => { c.fillStyle = q; c.beginPath(); c.arc(28 + i * 30, 22, 9, 0, 7); c.fill(); }); c.font = '600 33px Consolas, "DejaVu Sans Mono", monospace'; L.forEach((q, i) => { let x = 28; for (let k = 0; k < q.length; k += 2) { c.fillStyle = q[k]; c.fillText(q[k + 1], x, 90 + i * 46); x += c.measureText(q[k + 1]).width; } }); }, { px: 1024, lueur: 0.75, cadre: '#22282d', ep: 0.1, bord: 0.06 });
    { const k = mobile(pose(new T.PlaneGeometry(0.055, 0.1), M('#dff', 0.4, { emissive: '#e8f6ff', emissiveIntensity: 2 }), -0.87, 0.58, 0.078, g)); k.castShadow = false; anime((t) => { k.visible = calme || t % 1.1 < 0.6; }); }
    // Le clavier : des dalles taillées, avec leurs lettres gravées
    const q = groupe(0, 0.55, 0); q.rotation.x = 0.07; bloc(3.05, 0.2, 1.5, matiere('beton', '#8f8a80', 0.95), 0, -0.1, 0, q);
    const R = ['ESC 1 2 3 4 5 6 7 8 9 0'.split(' '), 'A Z E R T Y U I O P $'.split(' '), 'Q S D F G H J K L M |'.split(' '), '- W X C V B N , ; : ↵'.split(' ')], pi = M('#b9b2a4', 0.9, { normalMap: matiere('beton').normalMap });
    R.forEach((r, j) => r.forEach((t, i) => { const x = -1.36 + i * 0.265 + (j % 2) * 0.03, z = -0.55 + j * 0.27, cl = t === '|' || t === '$' || t === '↵'; rb(0.235, 0.13, 0.235, 0.03, cl ? M('#3f7fc0', 0.7) : pi, x, 0.08 + (al() < 0.08 ? -0.03 : 0), z, q);
      const m = pose(new T.PlaneGeometry(0.17, 0.17), M('#fff', 0.9, { map: toile(64, 64, (c) => { c.clearRect(0, 0, 64, 64); c.fillStyle = cl ? '#ffffff' : '#3a352c'; c.font = `700 ${t.length > 1 ? 26 : 46}px sans-serif`; c.textAlign = 'center'; c.fillText(t, 32, t.length > 1 ? 41 : 49); }), alphaTest: 0.4 }), x, 0.214, z, q); m.rotation.x = -Math.PI / 2; m.castShadow = false; }));
    rb(1.45, 0.13, 0.2, 0.03, pi, -0.05, 0.08, 0.54, q); for (const x of [-1.1, 0.98]) rb(0.42, 0.13, 0.2, 0.03, pi, x, 0.08, 0.54, q);
    rocher(-2.05, -0.95, 0.34); rocher(2.1, -1.15, 0.4); rocher(2.35, -0.75, 0.2);
    lumiere(0, 1.7, 0.95, 2.8, 4, '#8fc0ff', g);
  },
};
