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
  const sw = switchDev(180, 212, o.devices.map((d) => d.port - 1));
  const xs = [36, 96, 200, 262, 324];
  const cables = o.devices.map((d, i) => {
    const p = sw.pos[d.port - 1], x = xs[i], col = o.nets[d.net].color;
    return `<path d="${cable(p[0], p[1], x, 300)}" stroke="${col}" stroke-width="3.2" fill="none"/>`;
  }).join('');
  const devs = o.devices.map((d, i) => {
    const col = o.nets[d.net].color, x = xs[i];
    return `${d.kind === 'phone' ? deskPhone(x, 300, col) : miniPc(x, 300, col)}
      <text x="${x}" y="350" text-anchor="middle" font-size="10" font-weight="700" fill="${INK}">${d.name}</text>
      <text x="${x}" y="363" text-anchor="middle" font-size="9.5" fill="${col}">${o.nets[d.net].name}</text>`;
  }).join('');
  const up = sw.pos[7];
  const legend = o.nets.map((n, i) => `<rect x="20" y="${390 + i * 20}" width="18" height="5" rx="2" fill="${n.color}"/><text x="46" y="${396 + i * 20}" font-size="11" fill="${INK}">VLAN ${n.vlan} « ${n.name} » : ${n.subnet}</text>`).join('');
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
