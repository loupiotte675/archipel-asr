// Schémas avec de vrais appareils : PC, switch, box/routeur, internet.

const OK = '#2f8a4c', BAD = '#b8483c', CABLE = '#2b7bd4', INK = '#1f2d3a', MUTED = '#5b6b78';

function cloud(x, y) {
  return `<g transform="translate(${x},${y})">
    <path d="M-52 14 a18 18 0 0 1 4-34 a24 24 0 0 1 44-10 a20 20 0 0 1 36 8 a17 17 0 0 1 18 36 z" fill="#fff" stroke="#b9c6ce" stroke-width="1.5"/>
    <text x="2" y="4" text-anchor="middle" font-size="14" font-weight="700" fill="${INK}">Internet</text></g>`;
}

function router(x, y, ip, sub = '+ serveur DHCP', down = false) {
  const leds = ['Power', 'Internet', 'Wi-Fi', 'LAN'].map((t, i) =>
    `<circle cx="${-42 + i * 22}" cy="6" r="3" fill="${down ? '#55606a' : '#3ddc72'}"/><text x="${-42 + i * 22}" y="16" text-anchor="middle" font-size="5.5" fill="#6d7880">${t}</text>`).join('');
  return `<g transform="translate(${x},${y})">
    <rect x="-34" y="-36" width="4" height="22" rx="2" fill="#3a3f44" transform="rotate(-12 -32 -14)"/>
    <rect x="30" y="-36" width="4" height="22" rx="2" fill="#3a3f44" transform="rotate(12 32 -14)"/>
    <rect x="-60" y="-16" width="120" height="38" rx="9" fill="#f4f4f2" stroke="#b7bcc0" stroke-width="1.5"/>
    <rect x="-60" y="-4" width="120" height="3" fill="#e1e4e6"/>
    ${leds}
    <text x="70" y="-2" font-size="12" font-weight="700" fill="${INK}">Box / routeur</text>
    <text x="70" y="12" font-size="10.5" fill="${down ? BAD : MUTED}">${down ? 'éteinte ✗' : sub}</text>
    <text x="70" y="25" font-size="10.5" fill="${MUTED}" font-family="monospace">${ip}</text></g>`;
}

// Switch 8 ports. Renvoie le dessin + la position de chaque port.
function switchDev(x, y, active) {
  let ports = '', pos = [];
  for (let i = 0; i < 8; i++) {
    const px = x - 76 + i * 20;
    pos.push([px + 7, y + 12]);
    ports += `<circle cx="${px + 3}" cy="${y - 9}" r="2" fill="${active.includes(i) ? '#3ddc72' : '#55606a'}"/>
      <rect x="${px}" y="${y - 4}" width="14" height="12" rx="1" fill="#111" stroke="#8a949c" stroke-width="0.8"/>
      <rect x="${px + 4}" y="${y + 5}" width="6" height="3" fill="#3b4550"/>
      <text x="${px + 7}" y="${y + 19}" text-anchor="middle" font-size="6" fill="#aeb8c0">${i + 1}</text>`;
  }
  const g = `<g>
    <rect x="${x - 104}" y="${y - 19}" width="208" height="42" rx="3" fill="#3b4550" stroke="#29313a"/>
    <rect x="${x - 112}" y="${y - 17}" width="10" height="38" rx="2" fill="#56626e"/><circle cx="${x - 107}" cy="${y - 8}" r="2" fill="#29313a"/><circle cx="${x - 107}" cy="${y + 12}" r="2" fill="#29313a"/>
    <rect x="${x + 102}" y="${y - 17}" width="10" height="38" rx="2" fill="#56626e"/><circle cx="${x + 107}" cy="${y - 8}" r="2" fill="#29313a"/><circle cx="${x + 107}" cy="${y + 12}" r="2" fill="#29313a"/>
    <text x="${x - 96}" y="${y - 7}" font-size="6.5" fill="#cfd6dc" font-weight="700">SWITCH</text>
    <text x="${x - 96}" y="${y + 3}" font-size="5.5" fill="#9aa5ae">8 ports</text>
    ${ports}</g>`;
  return { g, pos };
}

function pc(x, y, name, line1, line2, state) {
  const screen = state === 'bad'
    ? `<rect x="-37" y="3" width="64" height="38" fill="#2b4a63"/><circle cx="-5" cy="22" r="10" fill="none" stroke="#fff" stroke-width="2"/><path d="M-15 22h20M-5 12c-5 6-5 14 0 20M-5 12c5 6 5 14 0 20" stroke="#fff" stroke-width="1.4" fill="none"/><circle cx="7" cy="31" r="6" fill="#f0b429"/><text x="7" y="34.5" text-anchor="middle" font-size="9" font-weight="700" fill="#000">!</text>`
    : `<rect x="-37" y="3" width="64" height="38" fill="#1e6fb8"/><path d="M-37 41 L27 3 L27 41 Z" fill="#3b8ed6" opacity="0.6"/>`;
  const color = state === 'bad' ? BAD : state === 'ok' ? OK : MUTED;
  return `<g transform="translate(${x},${y})">
    <rect x="-40" y="0" width="70" height="44" rx="3" fill="#2a2f35"/>${screen}
    <rect x="-9" y="44" width="8" height="9" fill="#9aa1a8"/><rect x="-22" y="53" width="34" height="4" rx="2" fill="#9aa1a8"/>
    <rect x="36" y="2" width="22" height="55" rx="2" fill="#e9ecef" stroke="#b9c0c6"/>
    <rect x="40" y="8" width="14" height="3" rx="1" fill="#b9c0c6"/><circle cx="47" cy="48" r="3" fill="none" stroke="#7d868e"/>
    <text x="5" y="74" text-anchor="middle" font-size="12.5" font-weight="700" fill="${INK}">${name}</text>
    <text x="5" y="89" text-anchor="middle" font-size="11" fill="${color}" font-family="monospace">${line1}</text>
    <text x="5" y="103" text-anchor="middle" font-size="11" fill="${color}">${line2}</text></g>`;
}

// Serveur tour (même emplacement et mêmes étiquettes qu'un PC)
function server(x, y, name, line1, line2, state) {
  const color = state === 'bad' ? BAD : state === 'ok' ? OK : MUTED;
  const bays = [0, 1, 2, 3].map((i) => `<rect x="18" y="${10 + i * 9}" width="28" height="6" rx="1" fill="#cfd6dc"/><circle cx="42" cy="${13 + i * 9}" r="1.3" fill="#3ddc72"/>`).join('');
  return `<g transform="translate(${x},${y})">
    <rect x="12" y="0" width="40" height="60" rx="3" fill="#3b4550" stroke="#29313a"/>${bays}
    <circle cx="32" cy="52" r="3" fill="none" stroke="#9aa5ae"/>
    <text x="5" y="74" text-anchor="middle" font-size="12.5" font-weight="700" fill="${INK}">${name}</text>
    <text x="5" y="89" text-anchor="middle" font-size="11" fill="${color}" font-family="monospace">${line1}</text>
    <text x="5" y="103" text-anchor="middle" font-size="11" fill="${color}">${line2}</text></g>`;
}

const cable = (x1, y1, x2, y2) => `M${x1} ${y1} C${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2} ${x2} ${y2}`;

// Petit réseau d'entreprise : internet, la box, un switch, deux PC (A à gauche, B à droite).
// o = { gw, routerSub, internet: 'ok'|'down', a: { name, l1, l2, state, flow }, b: {…}, cableA: 'ok'|'cut', boxDown, extra }
// state d'un PC : 'ok' (vert), 'bad' (rouge), 'neutral' (gris)
export function lan(o) {
  const sw = switchDev(180, 236, [1, 4, 7]);
  const [pA, pB, pUp] = [sw.pos[1], sw.pos[4], sw.pos[7]];
  const A = [137, 322], B = [312, 322], box = [118, 150];
  const flow = (d, color) => `<circle r="4.5" fill="${color}"><animateMotion dur="2.4s" repeatCount="indefinite" path="${d}"/></circle>`;
  const up = cable(pUp[0], pUp[1] - 14, box[0] + 40, box[1] + 22);
  const pathOf = (p, port) => `${cable(p[0], p[1], port[0], port[1])} L${pUp[0]} ${pUp[1] - 14} ${up.replace('M', 'L')} L118 112 L118 60`;
  const cutA = o.cableA === 'cut';
  return `<svg viewBox="0 0 360 440" role="img" aria-label="Schéma : deux PC reliés à un switch, relié à la box, reliée à internet">
    <path d="M118 112 L118 76" stroke="${o.internet === 'down' ? BAD : '#8a949c'}" stroke-width="3" stroke-dasharray="5 4"/>
    ${o.internet === 'down' ? `<text x="132" y="98" font-size="16" font-weight="700" fill="${BAD}">✗</text>` : ''}
    <path d="${up}" stroke="${CABLE}" stroke-width="3.5" fill="none"/>
    <path d="${cable(A[0], A[1], pA[0], pA[1])}" stroke="${CABLE}" stroke-width="3.5" fill="none" ${cutA ? 'stroke-dasharray="6 26" opacity=".7"' : ''}/>
    ${cutA ? `<text x="${(A[0] + pA[0]) / 2 - 6}" y="${(A[1] + pA[1]) / 2 + 6}" font-size="16" font-weight="700" fill="${BAD}">✗</text>` : ''}
    <path d="${cable(B[0], B[1], pB[0], pB[1])}" stroke="${CABLE}" stroke-width="3.5" fill="none"/>
    ${cloud(118, 48)}
    ${router(box[0], box[1], o.gw, o.routerSub, o.boxDown)}
    ${sw.g}
    <text x="14" y="286" font-size="10" fill="${MUTED}">Câbles réseau</text>
    <text x="14" y="298" font-size="10" fill="${MUTED}">(RJ45)</text>
    ${pc(A[0] - 47, A[1] - 2, o.a.name, o.a.l1, o.a.l2, o.a.state)}
    ${(o.b.kind === 'server' ? server : pc)(B[0] - 47, B[1] - 2, o.b.name, o.b.l1, o.b.l2, o.b.state)}
    ${o.b.flow ? flow(pathOf(B, pB), OK) : ''}
    ${o.a.flow ? flow(pathOf(A, pA), OK) : ''}
    ${o.extra || ''}
  </svg>`;
}

// ---------- Réseaux séparés (VLAN) : passerelle, switch, PC et téléphones ----------
function miniPc(x, y, color) {
  return `<g transform="translate(${x},${y})"><rect x="-20" y="0" width="40" height="27" rx="2" fill="#2a2f35"/><rect x="-18" y="2" width="36" height="21" fill="#1e6fb8"/>
    <rect x="-3" y="27" width="6" height="5" fill="#9aa1a8"/><rect x="-11" y="32" width="22" height="3" rx="1.5" fill="#9aa1a8"/><rect x="-20" y="0" width="40" height="3" fill="${color}"/></g>`;
}
function deskPhone(x, y, color) {
  const keys = [0, 1, 2].map((r) => [0, 1, 2].map((k) => `<rect x="${-8 + k * 6}" y="${17 + r * 5}" width="4" height="3" rx="1" fill="#8a949c"/>`).join('')).join('');
  return `<g transform="translate(${x},${y})"><path d="M-17 34 L-13 2 H13 L17 34 Z" fill="#3a3f44"/><rect x="-10" y="5" width="20" height="9" rx="1" fill="#9cd0ff"/>${keys}
    <rect x="-21" y="4" width="5" height="28" rx="2.5" fill="#2a2e33"/><rect x="-13" y="0" width="26" height="3" fill="${color}"/></g>`;
}
function gatewayDev(x, y, label) {
  return `<g transform="translate(${x},${y})"><rect x="-34" y="-14" width="68" height="30" rx="8" fill="#f4f5f7" stroke="#b7bcc0" stroke-width="1.5"/>
    <rect x="-20" y="-3" width="40" height="8" rx="4" fill="#dfe3e7"/><circle cx="24" cy="1" r="2.5" fill="#3d8bff"/>
    <text x="44" y="-2" font-size="12" font-weight="700" fill="${INK}">Passerelle</text><text x="44" y="12" font-size="10.5" fill="${MUTED}">${label}</text></g>`;
}
// o = { gwLabel, nets: [{ name, vlan, color, subnet }], devices: [{ kind:'pc'|'phone', name, port, net (index dans nets) }] }
export function vlanSchema(o) {
  const sw = switchDev(180, 212, o.devices.filter((d) => d.port !== '?').map((d) => d.port - 1));
  const xs = [36, 96, 200, 262, 324];
  const cables = o.devices.map((d, i) => {
    const p = d.port === '?' ? [180, 236] : sw.pos[d.port - 1], x = xs[i], col = o.nets[d.net].color;
    return `<path d="${cable(p[0], p[1], x, 300)}" stroke="${col}" stroke-width="3.2" fill="none"/>`;
  }).join('');
  const devs = o.devices.map((d, i) => {
    const col = o.nets[d.net].color, x = xs[i];
    return `${d.kind === 'phone' ? deskPhone(x, 300, col) : miniPc(x, 300, col)}
      <text x="${x}" y="350" text-anchor="middle" font-size="10" font-weight="700" fill="${INK}">${d.name}</text>
      <text x="${x}" y="363" text-anchor="middle" font-size="9.5" fill="${col}">${o.nets[d.net].name}</text>`;
  }).join('');
  const up = sw.pos[7];
  const legend = o.nets.map((n, i) => `<rect x="20" y="${390 + i * 20}" width="18" height="5" rx="2" fill="${n.color}"/><text x="46" y="${396 + i * 20}" font-size="11" fill="${INK}">${n.vlan ? `VLAN ${n.vlan} « ${n.name} » : ${n.subnet}` : n.name}</text>`).join('');
  return `<svg viewBox="0 0 360 440" role="img" aria-label="Schéma : passerelle, switch, PC et téléphones dans des réseaux séparés">
    <path d="M118 66 L118 104" stroke="#8a949c" stroke-width="3" stroke-dasharray="5 4"/>
    <path d="${cable(up[0], up[1] - 14, 118, 136)}" stroke="#6b7280" stroke-width="3.5" fill="none"/>
    ${cloud(118, 40)}
    ${gatewayDev(118, 120, o.gwLabel)}
    ${sw.g}
    <text x="300" y="196" font-size="9.5" fill="${MUTED}">tous les VLAN</text>
    ${cables}${devs}${legend}
  </svg>`;
}

// ---------- Active Directory : le serveur « annuaire » et les PC qui s'y connectent ----------
function loginPc(x, y, p) {
  const col = p.state === 'bad' ? BAD : p.state === 'ok' ? OK : MUTED;
  const badge = p.state === 'bad' ? `<rect x="22" y="29" width="11" height="9" rx="1.5" fill="${BAD}"/><path d="M24 29v-3a3.5 3.5 0 0 1 7 0v3" stroke="${BAD}" stroke-width="1.8" fill="none"/>`
    : p.state === 'ok' ? `<circle cx="27" cy="33" r="6" fill="${OK}"/><path d="M24 33l2.2 2.2L30.5 30.8" stroke="#fff" stroke-width="1.8" fill="none"/>` : '';
  return `<g transform="translate(${x},${y})">
    <rect x="-38" y="0" width="76" height="48" rx="3" fill="#2a2f35"/><rect x="-35" y="3" width="70" height="40" fill="#1d4f86"/>
    <circle cx="0" cy="15" r="7" fill="#d9e4ef"/><circle cx="0" cy="13" r="2.6" fill="#1d4f86"/><path d="M-4.5 20a4.5 4 0 0 1 9 0z" fill="#1d4f86"/>
    <text x="0" y="31" text-anchor="middle" font-size="6.5" fill="#fff">${p.login}</text>
    <rect x="-20" y="34" width="40" height="5" rx="1" fill="#fff" opacity=".85"/>${badge}
    <rect x="-4" y="48" width="8" height="7" fill="#9aa1a8"/><rect x="-16" y="55" width="32" height="3" rx="1.5" fill="#9aa1a8"/>
    <text x="0" y="72" text-anchor="middle" font-size="11.5" font-weight="700" fill="${INK}">${p.name}</text>
    <text x="0" y="86" text-anchor="middle" font-size="10.5" fill="${col}">${p.line || ''}</text></g>`;
}
// o = { dc, domain, tree: [{ text, depth, kind: 'domain'|'ou'|'user'|'group'|'folder', hl?, ghost? }], pcs: [{ name, login, state, line }] }
export function adSchema(o) {
  const ico = (k, x, y) => ({
    domain: `<rect x="${x}" y="${y - 8}" width="9" height="9" rx="1" fill="#2d7dd2"/>`,
    ou: `<path d="M${x} ${y - 8}h4l1 1.2h5v7.8h-10z" fill="#e8b84a"/><rect x="${x + 3}" y="${y - 4}" width="5" height="4" fill="#fff"/>`,
    folder: `<path d="M${x} ${y - 8}h4l1 1.2h5v7.8h-10z" fill="#e8b84a"/>`,
    user: `<circle cx="${x + 5}" cy="${y - 6}" r="2.4" fill="#e6b98f"/><path d="M${x} ${y + 1}c0-3 2-4.4 5-4.4s5 1.4 5 4.4z" fill="#2d7dd2"/>`,
    group: `<circle cx="${x + 3}" cy="${y - 6}" r="2" fill="#e6b98f"/><circle cx="${x + 7.5}" cy="${y - 5.5}" r="2" fill="#e6b98f"/><path d="M${x - 1} ${y + 1}c0-3 1.8-4 4-4s4 1 4 4zM${x + 3.5} ${y + 1.5}c0-3 1.8-4 4-4s4 1 4 4z" fill="#3a9a5b"/>`,
  }[k] || '');
  const lines = o.tree.map((t, i) => {
    const y = 40 + i * 17, x = 150 + t.depth * 13;
    return `${t.hl ? `<rect x="${x - 3}" y="${y - 11}" width="${200 - t.depth * 13}" height="15" rx="3" fill="${t.hl === 'bad' ? '#fbe3df' : '#e3f1ff'}"/>` : ''}
      <g opacity="${t.ghost ? 0.45 : 1}">${ico(t.kind, x, y)}<text x="${x + 14}" y="${y}" font-size="10.5" fill="${INK}" ${t.ghost ? 'font-style="italic"' : ''}>${t.text}</text></g>`;
  }).join('');
  const h = 40 + o.tree.length * 17;
  const n = o.pcs.length, xs = n === 1 ? [180] : n === 2 ? [100, 260] : [62, 180, 298];
  const py = Math.max(h + 52, 230);
  const links = o.pcs.map((p, i) => `<path d="${cable(xs[i], py, 62, 138)}" stroke="${CABLE}" stroke-width="2.5" fill="none" stroke-dasharray="${p.state === 'bad' ? '5 5' : '0'}"/>`).join('');
  return `<svg viewBox="0 0 360 ${py + 100}" role="img" aria-label="Schéma : le serveur annuaire et les PC qui s'y connectent">
    <rect x="138" y="18" width="214" height="${h - 6}" rx="8" fill="#fff" stroke="#b9c6ce"/>
    <text x="146" y="14" font-size="10" fill="${MUTED}">L’annuaire (Active Directory)</text>
    ${lines}${links}
    ${server(30, 30, o.dc, 'Contrôleur', 'de domaine', 'neutral')}
    <path d="M86 60 L136 60" stroke="#b9c6ce" stroke-width="1.5" stroke-dasharray="3 3"/>
    ${o.pcs.map((p, i) => loginPc(xs[i], py, p)).join('')}
  </svg>`;
}

// ---------- GPO : le serveur envoie une règle à tous les PC d'une OU ----------
function scroll(x, y, color = '#8a7f55') {
  return `<g transform="translate(${x},${y})"><rect x="-13" y="-16" width="26" height="32" rx="2" fill="#f3f0e2" stroke="${color}" stroke-width="1.4"/>
    <path d="M-8 -9h16M-8 -3h16M-8 3h11" stroke="${color}" stroke-width="1.4"/></g>`;
}
function drivePc(x, y, p) {
  const screen = p.drive
    ? `<rect x="-14" y="10" width="28" height="13" rx="2" fill="#c9d1d8"/><text x="0" y="20" text-anchor="middle" font-size="9" font-weight="700" fill="#1f2d3a">${p.drive}</text>`
    : `<text x="0" y="22" text-anchor="middle" font-size="9" fill="#cfe3f5">—</text>`;
  return `<g transform="translate(${x},${y})">
    <rect x="-30" y="0" width="60" height="38" rx="3" fill="#2a2f35"/><rect x="-27" y="3" width="54" height="32" fill="#1d4f86"/>${screen}
    <rect x="-4" y="38" width="8" height="6" fill="#9aa1a8"/><rect x="-14" y="44" width="28" height="3" rx="1.5" fill="#9aa1a8"/>
    <text x="0" y="61" text-anchor="middle" font-size="10.5" font-weight="700" fill="${INK}">${p.name}</text>
    <text x="0" y="74" text-anchor="middle" font-size="9.5" fill="${p.drive ? OK : MUTED}">${p.line}</text></g>`;
}
// o = { dc, fs, share, gpoLabel, ouName, linked, pcs: [{ name, inOu, drive, line }] }
export function gpoSchema(o) {
  const inside = o.pcs.filter((p) => p.inOu), out = o.pcs.filter((p) => !p.inOu);
  const ouX = 18, ouW = 230, ouY = 200;
  const xs = inside.map((_, i) => ouX + 60 + i * 110);
  return `<svg viewBox="0 0 360 330" role="img" aria-label="Schéma : une GPO envoyée par le serveur aux PC d’une OU">
    ${server(42, 10, o.dc, 'Contrôleur', 'de domaine', 'neutral')}
    ${scroll(112, 40)}
    <text x="130" y="30" font-size="10" fill="${INK}" font-weight="700">GPO</text><text x="130" y="43" font-size="9.5" fill="${MUTED}">${o.gpoLabel}</text>
    ${server(268, 10, o.fs, 'Serveur', 'de fichiers', 'neutral')}
    <g transform="translate(250,128)"><path d="M0 0h10l3 3h17v16H0z" fill="#e8b84a"/><text x="34" y="14" font-size="9.5" fill="${MUTED}" font-family="monospace">${o.share}</text></g>
    <rect x="${ouX}" y="${ouY - 20}" width="${ouW}" height="118" rx="10" fill="#fff8e1" stroke="#e8b84a" stroke-dasharray="${o.linked ? '0' : '5 4'}"/>
    <text x="${ouX + 10}" y="${ouY - 6}" font-size="10.5" fill="#8a6d1f" font-weight="700">OU « ${o.ouName} »</text>
    <path d="M74 128 C 74 160, 130 150, 130 ${ouY - 20}" stroke="${o.linked ? CABLE : '#b9c6ce'}" stroke-width="2.4" fill="none" stroke-dasharray="${o.linked ? '0' : '5 4'}"/>
    <text x="92" y="160" font-size="9.5" fill="${o.linked ? CABLE : MUTED}">${o.linked ? 'liée ici ✓' : 'à lier ici'}</text>
    ${inside.map((p, i) => drivePc(xs[i], ouY + 6, p)).join('')}
    ${out.map((p) => drivePc(305, ouY + 6, p)).join('')}
    <text x="305" y="${ouY - 6}" text-anchor="middle" font-size="9.5" fill="${MUTED}">autre service</text>
  </svg>`;
}

// ---------- Partage + NTFS : deux portes à passer pour atteindre le dossier ----------
function door(x, y, title, sub, state) {
  const col = state === 'ok' ? OK : state === 'half' ? '#c98a12' : BAD;
  return `<g transform="translate(${x},${y})">
    <rect x="-24" y="-38" width="48" height="76" rx="6" fill="#f4f7fb" stroke="#5b6b80" stroke-width="2"/>
    ${[-20, -4, 12].map((dy) => `<rect x="-16" y="${dy}" width="7" height="7" rx="1.5" fill="none" stroke="#5b6b80" stroke-width="1.5"/><path d="M-4 ${dy + 3.5}h20" stroke="#5b6b80" stroke-width="2"/>`).join('')}
    <circle cx="0" cy="-48" r="9" fill="${col}"/><text x="0" y="-44" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">${state === 'ok' ? '✓' : state === 'half' ? '½' : '✗'}</text>
    <text x="0" y="54" text-anchor="middle" font-size="11" font-weight="700" fill="${INK}">${title}</text>
    <text x="0" y="67" text-anchor="middle" font-size="9.5" fill="${col}">${sub}</text></g>`;
}
// o = { user, share: { state, sub }, ntfs: { state, sub }, folder, server }
export function shareSchema(o) {
  return `<svg viewBox="0 0 360 250" role="img" aria-label="Schéma : pour atteindre le dossier, il faut passer le contrôle du partage puis celui des droits NTFS">
    ${pc(48, 70, '', '', '', 'neutral').replace(/<text[^>]*>[^<]*<\/text>/g, '')}
    <text x="53" y="148" text-anchor="middle" font-size="11" font-weight="700" fill="${INK}">${o.user}</text><text x="53" y="162" text-anchor="middle" font-size="9.5" fill="${MUTED}">${o.group || ""}</text>
    <path d="M108 110 H 300" stroke="${CABLE}" stroke-width="3" stroke-dasharray="6 5"/>
    ${door(140, 110, 'Partage', o.share.sub, o.share.state)}
    ${door(222, 110, 'NTFS', o.ntfs.sub, o.ntfs.state)}
    <g transform="translate(300,84)"><path d="M0 8h18l5 5h27v35H0z" fill="#e8b84a"/><path d="M0 18h50v30H0z" fill="#f7d774"/></g>
    <text x="325" y="152" text-anchor="middle" font-size="11" font-weight="700" fill="${INK}">${o.folder}</text>
    <text x="325" y="166" text-anchor="middle" font-size="9.5" fill="${MUTED}">sur ${o.server}</text>
    <text x="180" y="222" text-anchor="middle" font-size="11" fill="${INK}">Pour entrer ET écrire, il faut que les deux contrôles laissent passer.</text>
    <text x="180" y="238" text-anchor="middle" font-size="11" fill="${MUTED}">Le plus strict des deux gagne.</text>
  </svg>`;
}

// ---------- Impression : PC, serveur d'impression, imprimante ----------
function printerDev(x, y, name, line1, line2, state, lcd = 'Prêt') {
  const color = state === 'bad' ? BAD : state === 'ok' ? OK : MUTED;
  return `<g transform="translate(${x},${y})">
    <rect x="-26" y="-4" width="52" height="14" fill="#fff" stroke="#9aa5ae"/>
    <rect x="-44" y="8" width="88" height="40" rx="6" fill="#e9ecef" stroke="#8a949c" stroke-width="1.5"/>
    <rect x="-36" y="15" width="34" height="13" rx="2" fill="#b9d7a8" stroke="#3b4550"/><text x="-19" y="25" text-anchor="middle" font-size="7.5" font-family="monospace" fill="#17301a">${lcd}</text>
    <circle cx="10" cy="21" r="3" fill="#cfd6dc" stroke="#7d868e"/><circle cx="20" cy="21" r="3" fill="#2d7dd2"/><circle cx="34" cy="21" r="2.5" fill="${state === 'bad' ? '#e07a2e' : '#3ddc72'}"/>
    <rect x="-30" y="38" width="60" height="6" rx="1" fill="#c9cfd4"/>
    <rect x="-22" y="44" width="44" height="12" fill="#fff" stroke="#9aa5ae"/><path d="M-16 49h32M-16 53h22" stroke="#cfd6dc"/>
    <text x="0" y="74" text-anchor="middle" font-size="12.5" font-weight="700" fill="${INK}">${name}</text>
    <text x="0" y="89" text-anchor="middle" font-size="11" fill="${color}" font-family="monospace">${line1}</text>
    <text x="0" y="103" text-anchor="middle" font-size="11" fill="${color}">${line2}</text></g>`;
}
// o = { pcs: [{ name, l1, l2, state }] (1 ou 2), server: { name, l1, l2, state } | null, printer: { name, l1, l2, state, lcd },
//       cables: { pc: 'ok'|'bad'|'off', srv: 'ok'|'bad'|'off' }, flow: true, extra }
export function printSchema(o) {
  const pcsX = o.pcs.length === 1 ? [180] : [95, 265];
  const srv = o.server ? [180, 168] : null, prn = [180, 318];
  const col = (s) => (s === 'bad' ? BAD : s === 'off' ? '#b9c6ce' : CABLE);
  const dash = (s) => (s === 'bad' || s === 'off' ? 'stroke-dasharray="6 6"' : '');
  const to = srv ? [srv[0] + 27, srv[1]] : [prn[0], prn[1] - 6];
  const down = `M${srv ? srv[0] + 47 : 0} ${srv ? srv[1] + 32 : 0} C290 ${srv ? srv[1] + 32 : 0} 290 ${prn[1] + 4} ${prn[0] + 44} ${prn[1] + 26}`;
  const pcCables = pcsX.map((x) => `<path d="${cable(x + 5, 120, to[0], to[1])}" stroke="${col(o.cables?.pc)}" stroke-width="3" fill="none" ${dash(o.cables?.pc)}/>`).join('');
  const srvCable = srv ? `<path d="${down}" stroke="${col(o.cables?.srv)}" stroke-width="3" fill="none" ${dash(o.cables?.srv)}/>` : '';
  const flowPath = srv ? `${cable(pcsX[0] + 5, 120, to[0], to[1])} L${srv[0] + 47} ${srv[1] + 32} ${down.replace("M", "L")}` : cable(pcsX[0] + 5, 120, to[0], to[1]);
  return `<svg viewBox="0 0 360 440" role="img" aria-label="Schéma : des PC qui impriment${srv ? ' en passant par un serveur d’impression' : ''} sur une imprimante réseau">
    ${pcCables}${srvCable}
    ${o.pcs.map((p, i) => pc(pcsX[i] - 5, 8, p.name, p.l1, p.l2, p.state)).join('')}
    ${srv ? `<g>${server(srv[0] - 5, srv[1], o.server.name, o.server.l1, o.server.l2, o.server.state)}</g>` : ''}
    ${printerDev(prn[0], prn[1], o.printer.name, o.printer.l1, o.printer.l2, o.printer.state, o.printer.lcd)}
    ${o.flow ? `<circle r="4.5" fill="${OK}"><animateMotion dur="2.6s" repeatCount="indefinite" path="${flowPath}"/></circle>` : ''}
    ${o.extra || ''}
  </svg>`;
}

// Le chemin d'un appel : téléphones de bureau → switch (réseau Voix) → serveur Wazo → opérateur → extérieur.
// o = { phones: [{ name, l1, l2, state, link: 'ok'|'bad' }] (1 ou 2), wazo: { l1, l2, state }, trunk: 'ok'|'bad',
//       ext: { name, l1, state }, flow: 'internal' | 'external' | 'incoming' | null }
function mobileDev(x, y) {
  return `<g transform="translate(${x},${y})"><rect x="-13" y="0" width="26" height="46" rx="5" fill="#2a2f35"/><rect x="-10" y="5" width="20" height="33" rx="2" fill="#1e6fb8"/><circle cx="0" cy="42" r="2" fill="#9aa1a8"/></g>`;
}
export function callSchema(o) {
  const xs = o.phones.length === 1 ? [180] : [95, 265];
  const col = (s) => (s === 'bad' ? BAD : CABLE);
  const dash = (s) => (s === 'bad' ? 'stroke-dasharray="6 6"' : '');
  const sw = [180, 150], wz = [180, 200], op = [120, 372], mob = [292, 352];
  const label = (x, y, name, l1, l2, state) => { const c = state === 'bad' ? BAD : state === 'ok' ? OK : MUTED; return `<text x="${x}" y="${y}" text-anchor="middle" font-size="12.5" font-weight="700" fill="${INK}">${name}</text><text x="${x}" y="${y + 15}" text-anchor="middle" font-size="11" fill="${c}" font-family="monospace">${l1 || ''}</text><text x="${x}" y="${y + 29}" text-anchor="middle" font-size="11" fill="${c}">${l2 || ''}</text>`; };
  const phoneCables = xs.map((x, i) => `<path d="${cable(x, 66, sw[0] + (i ? 12 : -12), sw[1] - 8)}" stroke="${col(o.phones[i].link)}" stroke-width="3" fill="none" ${dash(o.phones[i].link)}/>`).join('');
  const trunkPath = `M${wz[0] - 20} ${wz[1] + 62} C${wz[0] - 20} 320 ${op[0]} 320 ${op[0]} ${op[1] - 30}`;
  const extPath = `M${op[0] + 50} ${op[1] - 6} C230 ${op[1] - 6} 250 ${mob[1] + 20} ${mob[0] - 15} ${mob[1] + 22}`;
  const a = `${cable(xs[0], 66, sw[0] - 12, sw[1] - 8)} L${wz[0]} ${wz[1] + 4}`;
  const flows = {
    internal: xs.length > 1 ? `${a} L${sw[0] + 12} ${sw[1] - 8} ${cable(sw[0] + 12, sw[1] - 8, xs[1], 66).replace('M', 'L')}` : a,
    external: `${a} L${wz[0] - 20} ${wz[1] + 62} ${trunkPath.replace('M', 'L')} ${extPath.replace('M', 'L')}`,
    incoming: `${extPath.split(' C')[0].replace('M', 'M')}`,
  };
  const inc = `M${mob[0] - 15} ${mob[1] + 22} C250 ${mob[1] + 20} 230 ${op[1] - 6} ${op[0] + 50} ${op[1] - 6} L${op[0]} ${op[1] - 30} C${op[0]} 320 ${wz[0] - 20} 320 ${wz[0] - 20} ${wz[1] + 62} L${wz[0]} ${wz[1] + 4} L${sw[0] - 12} ${sw[1] - 8} ${cable(sw[0] - 12, sw[1] - 8, xs[0], 66).replace('M', 'L')}`;
  const flowPath = o.flow === 'incoming' ? inc : flows[o.flow];
  return `<svg viewBox="0 0 360 440" role="img" aria-label="Schéma : le chemin d’un appel, du téléphone au serveur Wazo puis à l’opérateur">
    ${phoneCables}
    <path d="M${sw[0]} ${sw[1] + 10} L${wz[0]} ${wz[1] + 4}" stroke="${CABLE}" stroke-width="3"/>
    <path d="${trunkPath}" stroke="${col(o.trunk)}" stroke-width="3" fill="none" ${dash(o.trunk)}/>
    <path d="${extPath}" stroke="${CABLE}" stroke-width="3" fill="none" stroke-dasharray="2 5"/>
    ${xs.map((x, i) => `<g transform="translate(${x},14) scale(1.5)">${deskPhone(0, 0, o.phones[i].state === 'bad' ? BAD : o.phones[i].state === 'ok' ? OK : '#9aa5ae').replace('translate(0,0)', '')}</g>${label(x, 84, o.phones[i].name, o.phones[i].l1, '', o.phones[i].state)}`).join('')}
    <g><rect x="${sw[0] - 60}" y="${sw[1] - 10}" width="120" height="20" rx="3" fill="#3b4550"/><text x="${sw[0]}" y="${sw[1] + 4}" text-anchor="middle" font-size="10" fill="#cfd6dc" font-weight="700">SWITCH · réseau Voix</text></g>
    ${server(wz[0] - 5 - 27, wz[1] + 4, '', '', '', o.wazo.state)}
    ${label(wz[0] + 40, wz[1] + 28, 'Serveur Wazo', o.wazo.l1, o.wazo.l2, o.wazo.state).replace(/text-anchor="middle"/g, 'text-anchor="start"')}
    <g transform="translate(${op[0]},${op[1]}) scale(.8)"><path d="M-52 14 a18 18 0 0 1 4-34 a24 24 0 0 1 44-10 a20 20 0 0 1 36 8 a17 17 0 0 1 18 36 z" fill="#fff" stroke="${o.trunk === 'bad' ? BAD : '#b9c6ce'}" stroke-width="1.8"/><text x="2" y="4" text-anchor="middle" font-size="13" font-weight="700" fill="${INK}">Opérateur</text></g>
    <text x="${op[0]}" y="${op[1] + 30}" text-anchor="middle" font-size="11" fill="${o.trunk === 'bad' ? BAD : MUTED}">${o.trunk === 'bad' ? 'ligne coupée ✗' : 'ligne (trunk) ✓'}</text>
    ${mobileDev(mob[0], mob[1])}${label(mob[0], mob[1] + 64, o.ext?.name || 'Extérieur', o.ext?.l1 || '', '', o.ext?.state)}
    ${flowPath ? `<circle r="4.5" fill="${OK}"><animateMotion dur="3s" repeatCount="indefinite" path="${flowPath}"/></circle>` : ''}
  </svg>`;
}

// ---------- Le câblage d'un bureau : PC → prise murale → (dans le mur) → panneau de brassage → switch → box ----------
// o = { wall: 'B12', panel: 12, swPort: 5, bad: 'cord'|'wall'|'patch'|null, hl: [étapes à surligner] }
export function cablingSchema(o = {}) {
  const P = o.panel || 12, SP = o.swPort || 5, bad = o.bad;
  const col = (k) => (bad === k ? BAD : CABLE);
  const ports = (y, n, hl, lbl) => Array.from({ length: n }, (_, i) => {
    const x = 196 + i * 13;
    return `<rect x="${x}" y="${y}" width="10" height="9" rx="1" fill="${i + 1 === hl ? '#f0b429' : '#111'}" stroke="#8a949c" stroke-width=".6"/>${lbl ? `<text x="${x + 5}" y="${y - 2}" text-anchor="middle" font-size="5" fill="#cfd6dc">${i + 1}</text>` : ''}`;
  }).join('');
  const px = 196 + ((P - 1) % 12) * 13 + 5, sx = 196 + ((SP - 1) % 12) * 13 + 5;
  return `<svg viewBox="0 0 360 400" role="img" aria-label="Schéma : du PC à la prise murale, puis dans le mur jusqu'au panneau de brassage, puis au switch et à la box">
    <rect x="0" y="0" width="150" height="400" fill="#f3efe6"/><text x="12" y="20" font-size="11" font-weight="700" fill="${INK}">Le bureau</text>
    <rect x="150" y="0" width="16" height="400" fill="#d9d2c3"/><text x="158" y="200" font-size="9" fill="${MUTED}" transform="rotate(-90 158 200)">le mur</text>
    <text x="180" y="20" font-size="11" font-weight="700" fill="${INK}">La baie (salle technique)</text>
    <rect x="182" y="40" width="172" height="190" rx="4" fill="#2c333b"/>
    <rect x="188" y="52" width="160" height="34" rx="2" fill="#3b4550"/><text x="192" y="60" font-size="6.5" fill="#cfd6dc" font-weight="700">PANNEAU DE BRASSAGE</text>${ports(68, 12, P, true)}
    <rect x="188" y="110" width="160" height="34" rx="2" fill="#4a5662"/><text x="192" y="118" font-size="6.5" fill="#cfd6dc" font-weight="700">SWITCH</text>${ports(126, 12, SP, true)}
    <rect x="188" y="168" width="160" height="40" rx="8" fill="#f4f4f2"/><text x="268" y="192" text-anchor="middle" font-size="10" font-weight="700" fill="${INK}">Box / routeur</text>
    <path d="M${px} 77 C${px} 98 ${sx} 104 ${sx} 126" stroke="${col('patch')}" stroke-width="3" fill="none"/>
    <path d="M340 135 C352 150 352 160 330 172" stroke="${CABLE}" stroke-width="3" fill="none"/>
    <path d="M140 300 L158 300 L158 30 L${px} 30 L${px} 68" stroke="${col('wall')}" stroke-width="3" stroke-dasharray="${bad === 'wall' ? '4 10' : '6 4'}" fill="none"/>
    <rect x="128" y="286" width="22" height="30" rx="3" fill="#fff" stroke="#b9c0c6"/><rect x="133" y="296" width="12" height="9" fill="#111"/><text x="139" y="328" text-anchor="middle" font-size="9" font-weight="700" fill="${INK}">${o.wall || 'B12'}</text>
    <text x="118" y="342" text-anchor="middle" font-size="10" fill="${MUTED}">prise murale</text>
    <path d="M70 300 C90 300 110 300 133 300" stroke="${col('cord')}" stroke-width="3" fill="none"/>
    ${pc(40, 250, 'Le PC', '', '', 'neutral')}
    <text x="200" y="250" font-size="10" fill="${MUTED}">① cordon : PC → prise murale</text>
    <text x="200" y="266" font-size="10" fill="${MUTED}">② câble dans le mur (pointillés)</text>
    <text x="200" y="282" font-size="10" fill="${MUTED}">③ panneau de brassage, port ${P}</text>
    <text x="200" y="298" font-size="10" fill="${MUTED}">④ cordon de brassage → switch</text>
    <text x="200" y="314" font-size="10" fill="${MUTED}">⑤ switch → box → Internet</text>
  </svg>`;
}

// ---------- Les couches : OSI (7) à gauche, TCP/IP (4) à droite ----------
const OSI = [['7', 'Application', 'HTTP, DNS, SMTP'], ['6', 'Présentation', 'chiffrement, format'], ['5', 'Session', 'dialogue ouvert'], ['4', 'Transport', 'TCP, UDP, ports'], ['3', 'Réseau', 'adresse IP, routeur'], ['2', 'Liaison', 'adresse MAC, switch'], ['1', 'Physique', 'câble, Wi-Fi, prise']];
const TCPIP = [['Application', 0, 3], ['Transport', 3, 1], ['Internet', 4, 1], ['Accès réseau', 5, 2]];
const OSI_COL = ['#6a5acd', '#7b6fd6', '#8c84de', '#2b7bd4', '#2f8a4c', '#c9822b', '#b8483c'];
export function osiSchema(o = {}) {
  const hl = o.hl || [];
  const rows = OSI.map(([n, name, ex], i) => {
    const y = 20 + i * 44, on = !hl.length || hl.includes(+n);
    return `<g opacity="${on ? 1 : 0.35}"><rect x="10" y="${y}" width="230" height="38" rx="7" fill="${OSI_COL[i]}"/>
      <text x="24" y="${y + 24}" font-size="16" font-weight="800" fill="#fff">${n}</text>
      <text x="46" y="${y + 17}" font-size="13" font-weight="700" fill="#fff">${name}</text>
      <text x="46" y="${y + 31}" font-size="10" fill="#fff" opacity=".9">${ex}</text></g>`;
  }).join('');
  const tcp = TCPIP.map(([name, from, n]) => {
    const y = 20 + from * 44, hgt = n * 44 - 6;
    return `<rect x="252" y="${y}" width="98" height="${hgt}" rx="7" fill="#eef2f4" stroke="#b9c6ce"/><text x="301" y="${y + hgt / 2 + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="${INK}">${name}</text>`;
  }).join('');
  return `<svg viewBox="0 0 360 340" role="img" aria-label="Les 7 couches du modèle OSI et les 4 couches du modèle TCP/IP">
    ${rows}${tcp}
    <text x="125" y="336" text-anchor="middle" font-size="10" fill="${MUTED}">OSI (7 couches)</text>
    <text x="301" y="336" text-anchor="middle" font-size="10" fill="${MUTED}">TCP/IP (4)</text></svg>`;
}
