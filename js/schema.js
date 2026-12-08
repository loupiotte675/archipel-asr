// Schémas avec de vrais appareils : PC, switch, box/routeur, internet.

const OK = '#2f8a4c', BAD = '#b8483c', CABLE = '#2b7bd4', INK = '#1f2d3a', MUTED = '#5b6b78';

function cloud(x, y) {
  return `<g transform="translate(${x},${y})">
    <path d="M-52 14 a18 18 0 0 1 4-34 a24 24 0 0 1 44-10 a20 20 0 0 1 36 8 a17 17 0 0 1 18 36 z" fill="#fff" stroke="#b9c6ce" stroke-width="1.5"/>
    <text x="2" y="4" text-anchor="middle" font-size="14" font-weight="700" fill="${INK}">Internet</text></g>`;
}

function router(x, y, ip) {
  const leds = ['Power', 'Internet', 'Wi-Fi', 'LAN'].map((t, i) =>
    `<circle cx="${-42 + i * 22}" cy="6" r="3" fill="#3ddc72"/><text x="${-42 + i * 22}" y="16" text-anchor="middle" font-size="5.5" fill="#6d7880">${t}</text>`).join('');
  return `<g transform="translate(${x},${y})">
    <rect x="-34" y="-36" width="4" height="22" rx="2" fill="#3a3f44" transform="rotate(-12 -32 -14)"/>
    <rect x="30" y="-36" width="4" height="22" rx="2" fill="#3a3f44" transform="rotate(12 32 -14)"/>
    <rect x="-60" y="-16" width="120" height="38" rx="9" fill="#f4f4f2" stroke="#b7bcc0" stroke-width="1.5"/>
    <rect x="-60" y="-4" width="120" height="3" fill="#e1e4e6"/>
    ${leds}
    <text x="70" y="-2" font-size="12" font-weight="700" fill="${INK}">Box / routeur</text>
    <text x="70" y="12" font-size="10.5" fill="${MUTED}">+ serveur DHCP</text>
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

const cable = (x1, y1, x2, y2) => `M${x1} ${y1} C${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2} ${x2} ${y2}`;

// Petit réseau d'entreprise : 2 PC, un switch, la box, internet.
// state : 'unknown' (on ne sait pas encore), 'bad' (169.254) ou 'ok' (réparé).
export function lanSchema(v, state) {
  const sw = switchDev(180, 236, [1, 4, 7]);
  const [pJ, pM, pUp] = [sw.pos[1], sw.pos[4], sw.pos[7]];
  const julie = [137, 322], marc = [312, 322], box = [118, 150];
  const jLine = state === 'ok' ? `${v.ip} ✓` : state === 'bad' ? `${v.apipa} ✗` : 'Adresse IP : ?';
  const flow = (d, color) => `<circle r="4.5" fill="${color}"><animateMotion dur="2.4s" repeatCount="indefinite" path="${d}"/></circle>`;
  const marcPath = `${cable(marc[0], marc[1], pM[0], pM[1])} L${pUp[0]} ${pUp[1] - 14} ${cable(pUp[0], pUp[1] - 14, box[0] + 40, box[1] + 22).replace('M', 'L')}`;
  const juliePath = `${cable(julie[0], julie[1], pJ[0], pJ[1])} L${pUp[0]} ${pUp[1] - 14} ${cable(pUp[0], pUp[1] - 14, box[0] + 40, box[1] + 22).replace('M', 'L')}`;
  return `<svg viewBox="0 0 360 440" role="img" aria-label="Schéma : deux PC reliés à un switch, lui-même relié à la box, reliée à internet">
    <path d="M118 112 L118 76" stroke="#8a949c" stroke-width="3" stroke-dasharray="5 4"/>
    <path d="${cable(pUp[0], pUp[1] - 14, box[0] + 40, box[1] + 22)}" stroke="${CABLE}" stroke-width="3.5" fill="none"/>
    <path d="${cable(julie[0], julie[1], pJ[0], pJ[1])}" stroke="${CABLE}" stroke-width="3.5" fill="none"/>
    <path d="${cable(marc[0], marc[1], pM[0], pM[1])}" stroke="${CABLE}" stroke-width="3.5" fill="none"/>
    ${cloud(118, 48)}
    ${router(box[0], box[1], v.gw)}
    ${sw.g}
    <text x="14" y="286" font-size="10" fill="${MUTED}">Câbles réseau</text>
    <text x="14" y="298" font-size="10" fill="${MUTED}">(RJ45)</text>
    ${pc(julie[0] - 47, julie[1] - 2, `PC de ${v.first}`, jLine, state === 'ok' ? 'Internet OK' : 'Internet ✗', state === 'unknown' ? 'bad' : state)}
    ${pc(marc[0] - 47, marc[1] - 2, `PC de ${v.colleague}`, `${v.colIp} ✓`, 'Internet OK', 'ok')}
    ${flow(marcPath, OK)}
    ${state === 'ok' ? flow(juliePath, OK) : ''}
  </svg>`;
}
