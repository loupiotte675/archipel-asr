// Schémas avec de vrais appareils : PC, switch, box/routeur, internet.

const OK = '#2f8a4c', BAD = '#b8483c', CABLE = '#2b7bd4', INK = '#1f2d3a', MUTED = '#5b6b78';

// Dégradés : un identifiant unique par dessin, pour que plusieurs schémas cohabitent sur la page.
let nUid = 0;
const deg = (c, sens = 'v') => { const id = `sg${++nUid}`; const n = c.length - 1; return [`url(#${id})`, `<linearGradient id="${id}" x1="0" y1="0" x2="${sens === 'v' ? 0 : 1}" y2="${sens === 'h' ? 0 : 1}">${c.map((k, i) => `<stop offset="${i / n}" stop-color="${k}"/>`).join('')}</linearGradient>`]; };
const sol = (w, y, x = 0) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${Math.max(2, w * 0.09)}" fill="#0b2233" opacity=".16"/>`;
const led = (x, y, c, r = 1.8) => `<circle cx="${x}" cy="${y}" r="${r * 2.1}" fill="${c}" opacity=".25"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
// Un point qui avance le long d'un câble : la liaison marche.
const flux = (d, c, dur = 2.4, del = 0) => `<circle class="flux" r="3.4" fill="#fff" stroke="${c}" stroke-width="2"><animateMotion dur="${dur}s" begin="${del ? `-${del}` : 0}s" repeatCount="indefinite" path="${d}"/></circle>`;
const croix = (x, y) => `<g class="croix" transform="translate(${x},${y})"><circle r="8" fill="${BAD}" stroke="#fff" stroke-width="2"/><path d="M-3 -3L3 3M3 -3L-3 3" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g>`;

// Dossier en relief (w = largeur). coche : 'ok' | 'bad' | null
function dossier(x, y, w = 30, coche = null) {
  const [a, d1] = deg(['#f2b93b', '#d2902a']), [b, d2] = deg(['#ffe08a', '#f5bf45']), k = w / 30;
  return `<g transform="translate(${x},${y}) scale(${k})"><defs>${d1}${d2}</defs>${sol(15, 25, 15)}<path d="M0 3a2 2 0 0 1 2-2h8.5l3 3.2H28a2 2 0 0 1 2 2V22a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2z" fill="${a}"/><path d="M4 6h22v6H4z" fill="#fff"/><path d="M0 10.5a2 2 0 0 1 2-2h26a2 2 0 0 1 2 2V22a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2z" fill="${b}"/><path d="M1.5 9.6h27" stroke="#fff" stroke-opacity=".7"/>${coche === 'ok' ? `<circle cx="25" cy="21" r="5.5" fill="${OK}" stroke="#fff"/><path d="M22.5 21l2 2 3.3-3.8" stroke="#fff" stroke-width="1.5" fill="none"/>` : coche === 'bad' ? `<g transform="translate(25,21) scale(.7)">${croix(0, 0)}</g>` : ''}</g>`;
}

function cloud(x, y) {
  const [f, d] = deg(['#ffffff', '#cfe6f5']);
  return `<g transform="translate(${x},${y})"><defs>${d}</defs>
    <path d="M-52 14 a18 18 0 0 1 4-34 a24 24 0 0 1 44-10 a20 20 0 0 1 36 8 a17 17 0 0 1 18 36 z" fill="#0b2233" opacity=".1" transform="translate(0,3)"/>
    <path d="M-52 14 a18 18 0 0 1 4-34 a24 24 0 0 1 44-10 a20 20 0 0 1 36 8 a17 17 0 0 1 18 36 z" fill="${f}" stroke="#8fb9d3" stroke-width="1.5"/>
    <text x="2" y="4" text-anchor="middle" font-size="14" font-weight="700" fill="${INK}">Internet</text></g>`;
}

function router(x, y, ip, sub = '+ serveur DHCP', down = false) {
  const [f, d] = deg(['#ffffff', '#dde3e7']), [a, d2] = deg(['#5a646c', '#23292e'], 'h');
  const leds = ['Power', 'Internet', 'Wi-Fi', 'LAN'].map((t, i) =>
    `${led(-42 + i * 22, 6, down ? '#8a949c' : '#2fd06b', 2.2)}<text x="${-42 + i * 22}" y="16" text-anchor="middle" font-size="5.5" fill="#6d7880">${t}</text>`).join('');
  const ondes = down ? '' : [7, 12].map((r, i) => `<path class="onde" style="animation-delay:${i * 0.4}s" d="M${-r} -40 A${r} ${r} 0 0 1 ${r} -40" fill="none" stroke="#2b7bd4" stroke-width="2" stroke-linecap="round"/>`).join('');
  return `<g transform="translate(${x},${y})"><defs>${d}${d2}</defs>${sol(58, 25)}
    <rect x="-35" y="-38" width="5" height="26" rx="2.5" fill="${a}" transform="rotate(-12 -32 -14)"/>
    <rect x="30" y="-38" width="5" height="26" rx="2.5" fill="${a}" transform="rotate(12 32 -14)"/>${ondes}
    <rect x="-60" y="-16" width="120" height="38" rx="11" fill="${f}" stroke="#aab4ba" stroke-width="1.2"/>
    <rect x="-52" y="-11" width="104" height="5" rx="2.5" fill="#fff" opacity=".9"/>
    ${leds}
    <text x="70" y="-2" font-size="12" font-weight="700" fill="${INK}">Box / routeur</text>
    <text x="70" y="12" font-size="10.5" fill="${down ? BAD : MUTED}">${down ? 'éteinte ✗' : sub}</text>
    <text x="70" y="25" font-size="10.5" fill="${MUTED}" font-family="monospace">${ip}</text></g>`;
}

// Switch 8 ports. Renvoie le dessin + la position de chaque port.
function switchDev(x, y, active) {
  const [f, d] = deg(['#5b6c7b', '#33404b', '#242d35']), [m, d2] = deg(['#8795a1', '#4c5964'], 'h');
  let ports = '', pos = [];
  for (let i = 0; i < 8; i++) {
    const px = x - 76 + i * 20, on = active.includes(i);
    pos.push([px + 7, y + 12]);
    ports += `${on ? `<g class="led" style="animation-delay:${(i * 0.37) % 1.3}s">${led(px + 4, y - 9, '#35e07c', 1.7)}</g>` : `<circle cx="${px + 4}" cy="${y - 9}" r="1.6" fill="#1b2228"/>`}<circle cx="${px + 10}" cy="${y - 9}" r="1.6" fill="${on ? '#ffb52e' : '#1b2228'}"/>
      <rect x="${px - 0.5}" y="${y - 5}" width="15" height="13.5" rx="1.6" fill="#0c1115" stroke="${on ? '#c9d3db' : '#7b8790'}" stroke-width="0.9"/>
      <path d="M${px + 3} ${y - 3.4}v3M${px + 5.6} ${y - 3.4}v3M${px + 8.3} ${y - 3.4}v3M${px + 11} ${y - 3.4}v3" stroke="#d9a93a" stroke-width="0.9"/><rect x="${px + 4}" y="${y + 5}" width="6" height="3.5" fill="#3b4550"/>
      ${on ? `<rect x="${px + 2}" y="${y + 0.5}" width="10" height="11" rx="1.4" fill="#dfeaf2" stroke="#8fa3b1" stroke-width=".7"/>` : ''}
      <text x="${px + (on ? 0.5 : 7)}" y="${y + 20}" text-anchor="middle" font-size="6.5" font-weight="700" fill="#fff">${i + 1}</text>`;
  }
  const g = `<g><defs>${d}${d2}</defs>${sol(104, y + 26, x)}
    ${[-112, 100].map((o) => `<rect x="${x + o}" y="${y - 17}" width="12" height="38" rx="2.5" fill="${m}"/><circle cx="${x + o + 6}" cy="${y - 9}" r="2" fill="#1d242a"/><circle cx="${x + o + 6}" cy="${y + 13}" r="2" fill="#1d242a"/>`).join('')}
    <rect x="${x - 104}" y="${y - 19}" width="208" height="42" rx="4" fill="${f}" stroke="#1d242a"/><rect x="${x - 102}" y="${y - 17.5}" width="204" height="2" rx="1" fill="#fff" opacity=".28"/>
    <text x="${x - 98}" y="${y - 6}" font-size="4.9" fill="#fff" font-weight="700">SWITCH</text>
    <text x="${x - 98}" y="${y + 3}" font-size="4.9" fill="#b9c6d0">8 ports</text>
    ${ports}</g>`;
  return { g, pos };
}

function pc(x, y, name, line1, line2, state) {
  const [e, d1] = deg(state === 'bad' ? ['#2b4a63', '#1a2f42'] : ['#0a4fa3', '#2f8fe6', '#8fd0ff'], 'd'), [b, d2] = deg(['#3b444c', '#171c20']), [t, d3] = deg(['#4a555e', '#20272c'], 'h');
  const ecran = state === 'bad'
    ? `<circle cx="-5" cy="20" r="10" fill="none" stroke="#cfe0ec" stroke-width="1.8"/><path d="M-15 20h20M-5 10c-5 6-5 14 0 20M-5 10c5 6 5 14 0 20" stroke="#cfe0ec" stroke-width="1.3" fill="none"/>${croix(9, 30)}`
    : `<path d="M-37 34 C-22 14 -8 38 6 20 S20 8 27 12 V39 H-37Z" fill="#fff" opacity=".2"/><rect x="-37" y="36" width="64" height="5" fill="#0b1c2c" opacity=".75"/><rect x="-10" y="37.2" width="2.6" height="2.6" fill="#7fc8ff"/><rect x="-6" y="37.2" width="2.6" height="2.6" fill="#ffc53d"/><rect x="-2" y="37.2" width="2.6" height="2.6" fill="#5fd38a"/>`;
  const color = state === 'bad' ? BAD : state === 'ok' ? OK : MUTED;
  return `<g transform="translate(${x},${y})"><defs>${d1}${d2}${d3}</defs>${sol(50, 59, 8)}
    <path d="M-10 43h10l2 10h-14z" fill="#8f9aa3"/><rect x="-23" y="53" width="36" height="4" rx="2" fill="#a9b3ba"/>
    <rect x="-41" y="-1" width="72" height="46" rx="4" fill="${b}"/><rect x="-37" y="3" width="64" height="38" rx="1.5" fill="${e}"/>${ecran}<path d="M-37 3h34L-22 41h-15z" fill="#fff" opacity=".07"/>
    <rect x="37" y="1" width="21" height="57" rx="3" fill="${t}"/><rect x="40.5" y="6" width="14" height="2.6" rx="1" fill="#0f1417"/><rect x="40.5" y="11" width="14" height="2.6" rx="1" fill="#0f1417"/><path d="M41 32h13M41 35h13M41 38h13M41 41h13" stroke="#12181c" stroke-width="1.1"/>${led(47.5, 50, state === 'bad' ? '#ffb52e' : '#7fd4ff', 1.9)}
    <text x="5" y="74" text-anchor="middle" font-size="12.5" font-weight="700" fill="${INK}">${name}</text>
    <text x="5" y="89" text-anchor="middle" font-size="11" fill="${color}" font-family="monospace">${line1}</text>
    <text x="5" y="103" text-anchor="middle" font-size="11" fill="${color}">${line2}</text></g>`;
}

// Serveur tour (même emplacement et mêmes étiquettes qu'un PC)
function server(x, y, name, line1, line2, state) {
  const color = state === 'bad' ? BAD : state === 'ok' ? OK : MUTED;
  const [f, d] = deg(['#4d5b67', '#29333b', '#1b2227'], 'h'), [t, d2] = deg(['#dfe6ea', '#a7b2ba']);
  const bays = [0, 1, 2, 3].map((i) => `<rect x="17" y="${8 + i * 9.5}" width="30" height="7.4" rx="1.4" fill="${t}"/><path d="M20 ${10.4 + i * 9.5}h14M20 ${12.9 + i * 9.5}h14" stroke="#7b8790" stroke-width=".9"/><g class="led" style="animation-delay:${i * 0.31}s">${led(42.5, 11.7 + i * 9.5, state === 'bad' && i === 1 ? '#ff5a4d' : '#2fd06b', 1.3)}</g>`).join('');
  return `<g transform="translate(${x},${y})"><defs>${d}${d2}</defs>${sol(26, 61, 32)}
    <rect x="11" y="-1" width="42" height="62" rx="4" fill="${f}" stroke="#141a1e"/><rect x="13" y="1" width="38" height="1.6" rx=".8" fill="#fff" opacity=".25"/>${bays}
    <circle cx="32" cy="53" r="3.6" fill="#11171b" stroke="#8fa0ab"/><path d="M32 50.8v2.2" stroke="${state === 'bad' ? '#ff5a4d' : '#7fd4ff'}" stroke-width="1.2" stroke-linecap="round"/>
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
function miniPc(x, y, color, off = false) {
  const [e, d1] = deg(off ? ['#2a333a', '#161c20'] : ['#0a4fa3', '#2f8fe6', '#8fd0ff'], 'd'), [b, d2] = deg(['#3b444c', '#171c20']);
  return `<g transform="translate(${x},${y})"><defs>${d1}${d2}</defs>${sol(24, 37)}
    <path d="M-4 27h8l1.6 6h-11.2z" fill="#8f9aa3"/><rect x="-13" y="32.5" width="26" height="3" rx="1.5" fill="#a9b3ba"/>
    <rect x="-25" y="-5" width="50" height="33" rx="3" fill="${b}"/><rect x="-22" y="-2" width="44" height="26" rx="1" fill="${e}"/>
    ${off ? '' : '<path d="M-22 19C-12 6-3 22 6 10S18 3 22 6V24H-22Z" fill="#fff" opacity=".2"/><rect x="-22" y="21" width="44" height="3" fill="#0b1c2c" opacity=".7"/>'}
    <rect x="-9" y="25.2" width="18" height="1.8" rx=".9" fill="${color}"/></g>`;
}
// Téléphone de bureau vu de face : combiné à gauche, écran couleur, touches de ligne, clavier, voyant.
function deskPhone(x, y, color, off = color === BAD) {
  const [c, d1] = deg(['#53606b', '#2c353c', '#171d21'], 'd'), [h, d2] = deg(['#5d6a75', '#262e34', '#12171a'], 'h'), [e, d3] = deg(off ? ['#29323a', '#12181c'] : ['#e9f7ff', '#a9dcfb']);
  const touches = [0, 1, 2, 3].map((r) => [0, 1, 2].map((k) => `<rect x="${-7.5 + k * 6.6}" y="${17.4 + r * 4.6}" width="5" height="3.2" rx="1" fill="#e8eef2"/><rect x="${-7.5 + k * 6.6}" y="${19.8 + r * 4.6}" width="5" height=".9" rx=".4" fill="#97a5af"/>`).join('')).join('');
  const lignes = [0, 1, 2].map((r) => `<rect x="17.6" y="${3 + r * 4}" width="4.2" height="2.4" rx="1" fill="${off ? '#3c464e' : ['#35e07c', '#35e07c', '#7b8a95'][r]}"/>`).join('');
  const ecran = off
    ? `<path d="M1.2 5.4l5.6 5.6M6.8 5.4l-5.6 5.6" stroke="#ff6a5c" stroke-width="1.5" stroke-linecap="round"/>`
    : `<rect x="-8" y="2.4" width="24" height="3.2" rx="1" fill="${color}"/><path d="M-6 8h9M-6 10.6h13" stroke="#2c5f7d" stroke-width="1.1" stroke-linecap="round"/><circle cx="12.4" cy="9.4" r="1.6" fill="${color}"/>`;
  return `<g transform="translate(${x},${y})"><defs>${d1}${d2}${d3}</defs>${sol(27, 38.5)}
    <path d="M-22 -3h44a4 4 0 0 1 4 3.6l2 32a4 4 0 0 1-4 4.4h-48a4 4 0 0 1-4-4.4l2-32a4 4 0 0 1 4-3.6z" fill="${c}"/><path d="M-21.5 -1.6h43" stroke="#fff" stroke-opacity=".3" stroke-width="1" stroke-linecap="round"/>
    <path d="M-19 35.5c-9 4-11-3-8-6" fill="none" stroke="#12171a" stroke-width="1.7" stroke-dasharray="1.6 .9"/>
    <rect x="-23.6" y="2" width="10" height="33" rx="3" fill="#0e1316"/>
    <path d="M-24.4 -1.5q5.8-2.6 11.6 0q1.6 5-.6 9.5q-1.6 9 0 18.5q2.2 4.5.6 9.5q-5.8 2.6-11.6 0q-1.6-5 .6-9.5q1.6-9 0-18.5q-2.2-4.5-.6-9.5z" fill="${h}"/><path d="M-22.3 1q-.8 3 .7 6.5q1.3 9.5 0 19.5" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.1" stroke-linecap="round"/>
    <rect x="-10" y="0.6" width="26.4" height="13.4" rx="1.6" fill="#0a0f12"/><rect x="-9" y="1.6" width="24.4" height="11.4" rx="1" fill="${e}"/>${ecran}${lignes}${touches}
    <rect x="14.6" y="18" width="7.4" height="4" rx="1.4" fill="#2fb765"/><rect x="14.6" y="24" width="7.4" height="4" rx="1.4" fill="#d9483b"/><circle cx="18.3" cy="32" r="2.2" fill="#8896a1"/>
    <g${off ? '' : ' class="led"'}>${led(20.6, -0.4, off ? '#ff5a4d' : color, 1.5)}</g></g>`;
}
function gatewayDev(x, y, label) {
  const [f, d] = deg(['#ffffff', '#d5dce1']);
  return `<g transform="translate(${x},${y})"><defs>${d}</defs>${sol(34, 18)}<rect x="-36" y="-15" width="72" height="31" rx="9" fill="${f}" stroke="#a7b2ba" stroke-width="1.2"/>
    <rect x="-29" y="-11" width="58" height="3.5" rx="1.7" fill="#fff"/><rect x="-24" y="-2" width="36" height="8" rx="4" fill="#26313a"/>${[-18, -11, -4, 3].map((k) => `<circle cx="${k}" cy="2" r="1.4" fill="#35e07c"/>`).join('')}<g class="led">${led(23, 2, '#3d8bff', 2.5)}</g>
    <text x="44" y="-2" font-size="12" font-weight="700" fill="${INK}">Passerelle</text><text x="44" y="12" font-size="10.5" fill="${MUTED}">${label}</text></g>`;
}
// o = { gwLabel, nets: [{ name, vlan, color, subnet }], devices: [{ kind:'pc'|'phone', name, port, net (index dans nets) }] }
const HS = (n) => /hors|éteint|coupé/i.test(n.name);
export function vlanSchema(o) {
  const sw = switchDev(180, 212, o.devices.filter((d) => d.port !== '?').map((d) => d.port - 1));
  const xs = o.devices.map((_, i) => 14 + (332 * (i + 0.5)) / o.devices.length);
  const cables = o.devices.map((d, i) => {
    const p = d.port === '?' ? [180, 236] : sw.pos[d.port - 1], x = xs[i], col = o.nets[d.net].color;
const mort = HS(o.nets[d.net]), d0 = cable(p[0], p[1], x, 296);
    return `<path d="${d0}" stroke="#fff" stroke-width="6" fill="none"/><path d="${d0}" stroke="${col}" stroke-width="3.4" fill="none" stroke-linecap="round" ${mort ? 'stroke-dasharray="5 6"' : ''}/>${mort ? croix((p[0] + x) / 2, (p[1] + 296) / 2) : flux(d0, col, 2.4, i * 0.45)}`;
  }).join('');
  const devs = o.devices.map((d, i) => {
    const col = o.nets[d.net].color, x = xs[i];
    return `${d.kind === 'phone' ? deskPhone(x, 300, col, HS(o.nets[d.net])) : miniPc(x, 300, col, HS(o.nets[d.net]))}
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
    <text x="354" y="186" text-anchor="end" font-size="9.5" fill="${MUTED}">tous les VLAN</text>
    ${cables}${devs}${legend}
  </svg>`;
}

// ---------- Active Directory : le serveur « annuaire » et les PC qui s'y connectent ----------
function loginPc(x, y, p) {
  const col = p.state === 'bad' ? BAD : p.state === 'ok' ? OK : MUTED, bad = p.state === 'bad';
  const [e, d1] = deg(bad ? ['#3a2230', '#20131b'] : ['#0a3f86', '#2f7fd0', '#79bdf5'], 'd'), [b, d2] = deg(['#3b444c', '#171c20']), [h, d3] = deg(['#ffffff', '#cfe0ee']);
  const badge = bad ? `<g transform="translate(29,33)"><circle r="7.5" fill="${BAD}" stroke="#fff" stroke-width="1.5"/><rect x="-3.4" y="-1" width="6.8" height="5" rx="1" fill="#fff"/><path d="M-2 -1v-1.3a2 2 0 0 1 4 0V-1" stroke="#fff" stroke-width="1.3" fill="none"/></g>`
    : p.state === 'ok' ? `<g transform="translate(29,33)"><circle r="7.5" fill="${OK}" stroke="#fff" stroke-width="1.5"/><path d="M-3.2 .2l2.2 2.4 4.2-4.8" stroke="#fff" stroke-width="1.9" fill="none" stroke-linecap="round"/></g>` : '';
  return `<g transform="translate(${x},${y})"><defs>${d1}${d2}${d3}</defs>${sol(36, 59)}
    <path d="M-5 47h10l2 9H-7z" fill="#8f9aa3"/><rect x="-18" y="55" width="36" height="3.5" rx="1.7" fill="#a9b3ba"/>
    <rect x="-40" y="-2" width="80" height="51" rx="4" fill="${b}"/><rect x="-36.5" y="1.5" width="73" height="43" rx="1.5" fill="${e}"/>
    <circle cx="0" cy="14" r="8" fill="${h}"/><circle cx="0" cy="11.6" r="2.9" fill="#33668f"/><path d="M-5 19.4a5 4.3 0 0 1 10 0z" fill="#33668f"/>
    <text x="0" y="30.5" text-anchor="middle" font-size="6.8" font-weight="700" fill="#fff">${p.login}</text>
    <rect x="-20" y="34" width="40" height="6" rx="1.5" fill="#fff"/>${[-14, -10, -6, -2].map((k) => `<circle cx="${k}" cy="37" r="1.1" fill="#33668f"/>`).join('')}<path d="M14 35.4l2 1.6-2 1.6" stroke="#33668f" stroke-width="1.1" fill="none"/>${badge}
    <text x="0" y="72" text-anchor="middle" font-size="11.5" font-weight="700" fill="${INK}">${p.name}</text>
    <text x="0" y="86" text-anchor="middle" font-size="10.5" fill="${col}">${p.line || ''}</text></g>`;
}
// o = { dc, domain, tree: [{ text, depth, kind: 'domain'|'ou'|'user'|'group'|'folder', hl?, ghost? }], pcs: [{ name, login, state, line }] }
export function adSchema(o) {
  const ico = (k, x, y) => ({
    domain: `<path d="M${x + 5} ${y - 10}l5.5 3v6l-5.5 3-5.5-3v-6z" fill="#2d7dd2"/><path d="M${x + 5} ${y - 10}l5.5 3-5.5 3-5.5-3z" fill="#79b8f0"/>`,
    ou: `${dossier(x - 0.5, y - 8.5, 11.5)}<rect x="${x + 3.5}" y="${y - 3.6}" width="5" height="3.4" rx=".6" fill="#2d7dd2"/>`,
    folder: dossier(x - 0.5, y - 8.5, 11.5),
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
  const links = o.pcs.map((p, i) => `<path d="${cable(xs[i], py, 62, 138)}" stroke="${CABLE}" stroke-width="2.5" fill="none" stroke-dasharray="${p.state === 'bad' ? '5 5' : '0'}"/>${p.state === 'bad' ? croix((xs[i] + 62) / 2, (py + 138) / 2) : p.state === 'ok' ? flux(cable(xs[i], py, 62, 138), CABLE, 2.6, i * 0.5) : ''}`).join('');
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
function scroll(x, y, color = '#b07d1c') {
  const [f, d] = deg(['#fffdf3', '#f3e6bd']);
  return `<g transform="translate(${x},${y})"><defs>${d}</defs><path d="M-13 -17h19l7 7v25a2 2 0 0 1-2 2h-24a2 2 0 0 1-2-2v-30a2 2 0 0 1 2-2z" fill="${f}" stroke="${color}" stroke-width="1.3"/><path d="M6 -17v7h7" fill="#e7cf8d" stroke="${color}" stroke-width="1"/>
    ${[-6, 0, 6].map((k) => `<circle cx="-8.5" cy="${k}" r="1.9" fill="${OK}"/><path d="M-4 ${k}h11" stroke="${color}" stroke-width="1.4" stroke-linecap="round"/>`).join('')}<circle cx="9" cy="14" r="5" fill="#d9483b"/><circle cx="9" cy="14" r="2.5" fill="#f2857b"/></g>`;
}
function drivePc(x, y, p) {
  const [e, d1] = deg(p.drive ? ['#0a4fa3', '#2f8fe6', '#8fd0ff'] : ['#5b6b78', '#3a4751'], 'd'), [b, d2] = deg(['#3b444c', '#171c20']);
  const screen = p.drive
    ? `<rect x="-19" y="7" width="38" height="21" rx="2" fill="#fff" opacity=".95"/><rect x="-19" y="7" width="38" height="4" rx="2" fill="#dbe6ee"/>${dossier(-15, 14, 13)}<text x="8" y="23" text-anchor="middle" font-size="9" font-weight="700" fill="${INK}">${p.drive}</text>`
    : `<text x="0" y="23" text-anchor="middle" font-size="10" fill="#e3edf4">vide</text>`;
  return `<g transform="translate(${x},${y})"><defs>${d1}${d2}</defs>${sol(28, 47.5)}
    <path d="M-4 37h8l1.5 7.5h-11z" fill="#8f9aa3"/><rect x="-15" y="43.5" width="30" height="3" rx="1.5" fill="#a9b3ba"/>
    <rect x="-32" y="-2" width="64" height="41" rx="3.5" fill="${b}"/><rect x="-29" y="1" width="58" height="34" rx="1.5" fill="${e}"/>${screen}${p.drive ? `<g transform="translate(28,34)"><circle r="6" fill="${OK}" stroke="#fff" stroke-width="1.3"/><path d="M-2.6 .1l1.8 2 3.4-3.9" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>` : ''}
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
    ${dossier(250, 125, 30)}<g transform="translate(250,128)"><text x="34" y="14" font-size="9.5" fill="${MUTED}" font-family="monospace">${o.share}</text></g>
    <rect x="${ouX}" y="${ouY - 20}" width="${ouW}" height="118" rx="10" fill="#fff8e1" stroke="#e8b84a" stroke-dasharray="${o.linked ? '0' : '5 4'}"/>
    <text x="${ouX + 10}" y="${ouY - 6}" font-size="10.5" fill="#8a6d1f" font-weight="700">OU « ${o.ouName} »</text>
    <path d="M74 128 C 74 160, 130 150, 130 ${ouY - 20}" stroke="${o.linked ? CABLE : '#b9c6ce'}" stroke-width="2.4" fill="none" stroke-dasharray="${o.linked ? '0' : '5 4'}"/>
    ${o.linked ? flux(`M74 128 C 74 160, 130 150, 130 ${ouY - 20}`, '#e8a823', 2.2) : ''}<text x="146" y="164" font-size="9.5" fill="${o.linked ? CABLE : MUTED}">${o.linked ? 'liée ici ✓' : 'à lier ici'}</text>
    ${inside.map((p, i) => drivePc(xs[i], ouY + 6, p)).join('')}
    ${out.map((p) => drivePc(305, ouY + 6, p)).join('')}
    <text x="305" y="${ouY - 6}" text-anchor="middle" font-size="9.5" fill="${MUTED}">autre service</text>
  </svg>`;
}

// ---------- Partage + NTFS : deux portes à passer pour atteindre le dossier ----------
// Une vraie porte : ouverte (ok), entrouverte (half) ou fermée à clé.
function door(x, y, title, sub, state) {
  const col = state === 'ok' ? OK : state === 'half' ? '#c98a12' : BAD;
  const [p, d1] = deg(state === 'ok' ? ['#4fb070', '#2f8a4c'] : state === 'half' ? ['#f0bd58', '#cf9120'] : ['#d5685b', '#a83d32'], 'h'), [c, d2] = deg(['#eef3f6', '#c4d0d8'], 'h');
  const w = state === 'ok' ? 13 : state === 'half' ? 24 : 36, b = state === 'bad' ? 0 : state === 'half' ? 4 : 7;
  return `<g transform="translate(${x},${y})"><defs>${d1}${d2}</defs>${sol(27, 39)}
    <rect x="-24" y="-39" width="48" height="77" rx="3" fill="${c}" stroke="#8a9aa6"/><rect x="-18" y="-33" width="36" height="71" fill="${state === 'bad' ? '#54646f' : '#fff6d8'}"/>
    <path d="M-18 -33L${-18 + w} ${-33 + b}V${38 + b * 0.3}L-18 38z" fill="${p}" stroke="#25313a" stroke-opacity=".35"/>
    <circle cx="${-18 + w - 4.5}" cy="6" r="2.2" fill="#ffe08a"/>${state === 'bad' ? '<g transform="translate(0,-9)"><rect x="-6.5" y="-1" width="13" height="10" rx="2" fill="#ffd65a"/><path d="M-3.8 -1v-3a3.8 3.8 0 0 1 7.6 0v3" stroke="#ffd65a" stroke-width="2.2" fill="none"/><circle cx="0" cy="4" r="1.6" fill="#7a2c23"/></g>' : ''}
    <circle cx="0" cy="-49" r="9" fill="${col}" stroke="#fff" stroke-width="1.5"/><text x="0" y="-45" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">${state === 'ok' ? '✓' : state === 'half' ? '½' : '✗'}</text>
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
    ${dossier(298, 90, 54, o.share.state === 'ok' && o.ntfs.state === 'ok' ? 'ok' : o.share.state === 'bad' || o.ntfs.state === 'bad' ? 'bad' : null)}
    <text x="325" y="152" text-anchor="middle" font-size="11" font-weight="700" fill="${INK}">${o.folder}</text>
    <text x="325" y="166" text-anchor="middle" font-size="9.5" fill="${MUTED}">sur ${o.server}</text>
    <text x="180" y="222" text-anchor="middle" font-size="11" fill="${INK}">Pour entrer ET écrire, il faut que les deux contrôles laissent passer.</text>
    <text x="180" y="238" text-anchor="middle" font-size="11" fill="${MUTED}">Le plus strict des deux gagne.</text>
  </svg>`;
}

// ---------- Impression : PC, serveur d'impression, imprimante ----------
function printerDev(x, y, name, line1, line2, state, lcd = 'Prêt') {
  const color = state === 'bad' ? BAD : state === 'ok' ? OK : MUTED;
  const [f, d1] = deg(['#ffffff', '#e4e9ec', '#c3ccd2']), [n, d2] = deg(['#56636e', '#222b32']), [e, d3] = deg(state === 'bad' ? ['#ffd9a6', '#f0a13f'] : ['#d6f5ff', '#8fd8f7']);
  return `<g transform="translate(${x},${y})"><defs>${d1}${d2}${d3}</defs>${sol(48, 57)}
    <path d="M-25 -9h46l4 13h-54z" fill="#fff" stroke="#b3bec6"/><path d="M-19 -5h34M-20 -1h36" stroke="#d3dbe0"/>
    <rect x="-46" y="2" width="92" height="14" rx="5" fill="${n}"/><rect x="-44" y="11" width="88" height="42" rx="6" fill="${f}" stroke="#93a0a9" stroke-width="1"/>
    <rect x="-37" y="16" width="38" height="14" rx="2.5" fill="#1a2228"/><rect x="-35.5" y="17.5" width="35" height="11" rx="1.5" fill="${e}"/><text x="-18" y="25.6" text-anchor="middle" font-size="7.5" font-weight="700" fill="#12303d">${lcd}</text>
    <circle cx="11" cy="23" r="3.4" fill="#dfe6ea" stroke="#8d9aa3"/><circle cx="21.5" cy="23" r="3.4" fill="#2d7dd2"/><g class="led">${led(34, 23, state === 'bad' ? '#ff8a2b' : '#2fd06b', 2.3)}</g>
    <rect x="-31" y="35" width="62" height="7" rx="2" fill="#1c252b"/>
    <path d="M-23 39h46l3 18h-52z" fill="#fff" stroke="#b3bec6"/><path d="M-17 44h20" stroke="#0b7285" stroke-width="2"/><path d="M-17.5 48.5h35M-18 52.5h26" stroke="#bcc7ce" stroke-width="1.2"/>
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
  const [b, d1] = deg(['#59646d', '#171c20'], 'h'), [e, d2] = deg(['#123c66', '#2b7bd4', '#7cc4ff'], 'd');
  return `<g transform="translate(${x},${y})"><defs>${d1}${d2}</defs>${sol(15, 48)}<rect x="-14" y="-1" width="28" height="48" rx="5.5" fill="${b}"/><rect x="-12" y="1" width="24" height="44" rx="4" fill="${e}"/><rect x="-4" y="2.8" width="8" height="2.2" rx="1.1" fill="#0a0f12"/>
    <circle cx="0" cy="16" r="6" fill="#fff" opacity=".9"/><circle cx="0" cy="14.3" r="2.1" fill="#2b7bd4"/><path d="M-3.6 20a3.7 3.3 0 0 1 7.2 0z" fill="#2b7bd4"/><circle cx="-5" cy="36" r="3.2" fill="#e5484d"/><circle cx="5" cy="36" r="3.2" fill="#2fb765"/></g>`;
}
export function callSchema(o) {
  const xs = o.phones.length === 1 ? [180] : [95, 265];
  const col = (s) => (s === 'bad' ? BAD : CABLE);
  const dash = (s) => (s === 'bad' ? 'stroke-dasharray="6 6"' : '');
  const sw = [180, 150], wz = [180, 200], op = [120, 372], mob = [292, 352];
  const label = (x, y, name, l1, l2, state) => { const c = state === 'bad' ? BAD : state === 'ok' ? OK : MUTED; return `<text paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round" x="${x}" y="${y}" text-anchor="middle" font-size="12.5" font-weight="700" fill="${INK}">${name}</text><text paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round" x="${x}" y="${y + 15}" text-anchor="middle" font-size="11" fill="${c}" font-family="monospace">${l1 || ''}</text><text paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round" x="${x}" y="${y + 29}" text-anchor="middle" font-size="11" fill="${c}">${l2 || ''}</text>`; };
  // Le câble sort par le côté du téléphone et descend à côté des étiquettes, jamais dessus.
  const bord = (i) => (xs.length === 1 || i === 0 ? 1 : -1), arrivee = (i) => sw[0] + (xs.length === 1 ? 52 : i ? 30 : -30);
  const cordon = (i) => { const s = bord(i), x0 = xs[i] + s * 40, x1 = xs[i] + s * 56, y1 = sw[1] - 10; return `M${x0} 50 C${x1} 50 ${x1} 62 ${x1} 80 C${x1} ${y1 - 14} ${arrivee(i)} ${y1 - 26} ${arrivee(i)} ${y1}`; };
  const retour = (i) => { const s = bord(i), x0 = xs[i] + s * 40, x1 = xs[i] + s * 56, y1 = sw[1] - 10; return `L${arrivee(i)} ${y1} C${arrivee(i)} ${y1 - 26} ${x1} ${y1 - 14} ${x1} 80 C${x1} 62 ${x1} 50 ${x0} 50`; };
  const phoneCables = xs.map((x, i) => `<path d="${cordon(i)}" stroke="${col(o.phones[i].link)}" stroke-width="3" fill="none" ${dash(o.phones[i].link)}/>`).join('');
  const trunkPath = `M${wz[0] - 20} ${wz[1] + 62} C${wz[0] - 20} 320 ${op[0]} 320 ${op[0]} ${op[1] - 30}`;
  const extPath = `M${op[0] + 50} ${op[1] - 6} C230 ${op[1] - 6} 250 ${mob[1] + 20} ${mob[0] - 15} ${mob[1] + 22}`;
  const a = `${cordon(0)} L${wz[0]} ${wz[1] + 4}`;
  const flows = {
    internal: xs.length > 1 ? `${a} ${retour(1)}` : a,
    external: `${a} L${wz[0] - 20} ${wz[1] + 62} ${trunkPath.replace('M', 'L')} ${extPath.replace('M', 'L')}`,
    incoming: `${extPath.split(' C')[0].replace('M', 'M')}`,
  };
  const inc = `M${mob[0] - 15} ${mob[1] + 22} C250 ${mob[1] + 20} 230 ${op[1] - 6} ${op[0] + 50} ${op[1] - 6} L${op[0]} ${op[1] - 30} C${op[0]} 320 ${wz[0] - 20} 320 ${wz[0] - 20} ${wz[1] + 62} L${wz[0]} ${wz[1] + 4} ${retour(0)}`;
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
    return `<rect x="${x}" y="${y}" width="10.5" height="9.5" rx="1.2" fill="${i + 1 === hl ? '#ffc53d' : '#0c1115'}" stroke="${i + 1 === hl ? '#fff' : '#8a949c'}" stroke-width=".8"/><path d="M${x + 2.5} ${y + 1.2}v2.2M${x + 4.5} ${y + 1.2}v2.2M${x + 6.5} ${y + 1.2}v2.2M${x + 8.3} ${y + 1.2}v2.2" stroke="#d9a93a" stroke-width=".7"/>${lbl ? `<text x="${x + 5}" y="${y - 2}" text-anchor="middle" font-size="5" fill="#cfd6dc">${i + 1}</text>` : ''}`;
  }).join('');
  const px = 196 + ((P - 1) % 12) * 13 + 5, sx = 196 + ((SP - 1) % 12) * 13 + 5;
  const [mb, dA] = deg(['#fbf6ea', '#ece2cc']), [mu, dB] = deg(['#cdc3ae', '#ebe4d5', '#bfb49d'], 'h'), [ba, dC] = deg(['#3a4650', '#1c2329']), [pn, dD] = deg(['#5d6b77', '#37434d']), [bx, dE] = deg(['#ffffff', '#d9e0e4']);
  const trajet = `M75 300 C90 300 110 300 133 300 L158 300 L158 30 L${px} 30 L${px} 77 C${px} 98 ${sx} 104 ${sx} 126`;
  return `<svg viewBox="0 0 360 400" role="img" aria-label="Schéma : du PC à la prise murale, puis dans le mur jusqu'au panneau de brassage, puis au switch et à la box">
    <defs>${dA}${dB}${dC}${dD}${dE}</defs><rect x="0" y="0" width="150" height="400" fill="${mb}"/><rect x="0" y="360" width="150" height="40" fill="#c9a77c"/><path d="M0 360h150" stroke="#a9865a"/><text x="12" y="20" font-size="11" font-weight="700" fill="${INK}">Le bureau</text>
    <rect x="150" y="0" width="16" height="400" fill="${mu}"/><text x="158" y="200" font-size="9" fill="${MUTED}" transform="rotate(-90 158 200)">le mur</text>
    <text x="180" y="20" font-size="11" font-weight="700" fill="${INK}">La baie (salle technique)</text>
    <rect x="182" y="40" width="172" height="190" rx="6" fill="${ba}"/>${[46, 100, 158, 218].map((k) => `<circle cx="185.5" cy="${k}" r="1.3" fill="#8a97a1"/><circle cx="350.5" cy="${k}" r="1.3" fill="#8a97a1"/>`).join('')}
    <rect x="188" y="52" width="160" height="34" rx="3" fill="${pn}" stroke="#11171b"/><text x="192" y="60" font-size="6.5" fill="#cfd6dc" font-weight="700">PANNEAU DE BRASSAGE</text>${ports(68, 12, P, true)}
    <rect x="188" y="110" width="160" height="34" rx="3" fill="${pn}" stroke="#11171b"/><text x="192" y="118" font-size="6.5" fill="#fff" font-weight="700">SWITCH</text><g class="led">${led(338, 116, bad ? '#ffb52e' : '#35e07c', 1.7)}</g>${ports(126, 12, SP, true)}
    <rect x="188" y="168" width="160" height="40" rx="9" fill="${bx}"/>${[200, 208, 216].map((k) => led(k, 202, '#2fd06b', 1.5)).join('')}<text x="268" y="192" text-anchor="middle" font-size="10" font-weight="700" fill="${INK}">Box / routeur</text>
    <path d="M${px} 77 C${px} 98 ${sx} 104 ${sx} 126" stroke="${col('patch')}" stroke-width="3" fill="none"/>
    <path d="M340 135 C352 150 352 160 330 172" stroke="${CABLE}" stroke-width="3" fill="none"/>
    <path d="M140 300 L158 300 L158 30 L${px} 30 L${px} 68" stroke="${col('wall')}" stroke-width="3" stroke-dasharray="${bad === 'wall' ? '4 10' : '6 4'}" fill="none"/>
    <rect x="127" y="285" width="24" height="32" rx="4" fill="#fff" stroke="#a7b2ba"/><rect x="130" y="288" width="18" height="26" rx="2.5" fill="#eef2f5"/><rect x="133" y="296" width="12" height="9.5" rx="1" fill="#0c1115"/><path d="M135.5 297v2.5M138 297v2.5M140.5 297v2.5M143 297v2.5" stroke="#d9a93a" stroke-width=".8"/><text x="139" y="328" text-anchor="middle" font-size="9" font-weight="700" fill="${INK}">${o.wall || 'B12'}</text>
    <text x="118" y="342" text-anchor="middle" font-size="10" fill="${MUTED}">prise murale</text>
    <path d="M70 300 C90 300 110 300 133 300" stroke="${col('cord')}" stroke-width="3" fill="none"/>
    ${pc(40, 250, 'Le PC', '', '', bad ? 'bad' : 'neutral')}
    ${bad === 'cord' ? croix(100, 300) : bad === 'wall' ? croix(158, 150) : bad === 'patch' ? croix((px + sx) / 2, 101) : flux(trajet, CABLE, 4)}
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
const OSI_CLAIR = ['#8b7ce6', '#988df0', '#aaa3f0', '#58a0ef', '#4fb070', '#e8a34a', '#d86a5d'];
// navigateur, cadenas, deux personnes qui parlent, colis, routeur, switch, prise
const OSI_ICO = [
  '<rect x="-12" y="-9" width="24" height="18" rx="2.5"/><path d="M-12 -4h24M-9 -6.5h.1M-6 -6.5h.1"/>',
  '<rect x="-8" y="-2" width="16" height="11" rx="2"/><path d="M-4.5 -2v-3a4.5 4.5 0 0 1 9 0v3M0 3v2"/>',
  '<path d="M-12 -8h15v9h-9l-3 3v-3h-3zM6 -2h6v8h-2v3l-3-3h-6v-2"/>',
  '<path d="M-10 -5l10-5 10 5v10l-10 5-10-5zM-10 -5l10 5 10-5M0 0v10"/>',
  '<rect x="-12" y="1" width="24" height="8" rx="2.5"/><path d="M-7 5h.1M-2 5h.1M8 1v-9M-4 -4a5.5 5.5 0 0 1 8 0M-7 -7a9.5 9.5 0 0 1 12-1"/>',
  '<rect x="-13" y="-5" width="26" height="11" rx="2"/><path d="M-9 -1h3v3h-3zM-3 -1h3v3h-3zM3 -1h3v3h-3zM9.5 -1v3"/>',
  '<path d="M-6 -4h12v7a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4zM-3 -4v-5M3 -4v-5M0 7v4"/>',
];
export function osiSchema(o = {}) {
  const hl = o.hl || [];
  const rows = OSI.map(([n, name, ex], i) => {
    const y = 20 + i * 44, on = !hl.length || hl.includes(+n);
    const [f, dg] = deg([OSI_CLAIR[i], OSI_COL[i]]);
    return `<g opacity="${on ? 1 : 0.35}"><defs>${dg}</defs><rect x="10" y="${y}" width="230" height="38" rx="9" fill="${f}"/><path d="M18 ${y + 1.5}h214" stroke="#fff" stroke-opacity=".45" stroke-linecap="round"/><g transform="translate(212,${y + 19})" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${OSI_ICO[i]}</g>
      <text x="24" y="${y + 24}" font-size="16" font-weight="800" fill="#fff">${n}</text>
      <text x="46" y="${y + 17}" font-size="13" font-weight="700" fill="#fff">${name}</text>
      <text x="46" y="${y + 31}" font-size="10" fill="#fff" opacity=".9">${ex}</text></g>`;
  }).join('');
  const tcp = TCPIP.map(([name, from, n]) => {
    const y = 20 + from * 44, hgt = n * 44 - 6;
    return `<rect x="252" y="${y}" width="98" height="${hgt}" rx="9" fill="#ffffff" stroke="#9fb3bf" stroke-width="1.3"/><text x="301" y="${y + hgt / 2 + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="${INK}">${name}</text>`;
  }).join('');
  return `<svg viewBox="0 0 360 340" role="img" aria-label="Les 7 couches du modèle OSI et les 4 couches du modèle TCP/IP">
    ${rows}${tcp}
    <text x="125" y="336" text-anchor="middle" font-size="10" fill="${MUTED}">OSI (7 couches)</text>
    <text x="301" y="336" text-anchor="middle" font-size="10" fill="${MUTED}">TCP/IP (4)</text></svg>`;
}

// Un texte trop long pour le dessin est réduit (puis resserré) jusqu'à tenir. À appeler une fois le dessin affiché.
export function ajusterTextes(boite) {
  const svg = boite.querySelector?.('svg'); if (!svg || !svg.getBoundingClientRect().width) return;
  const V = svg.getBoundingClientRect();
  for (const t of svg.querySelectorAll('text')) {
    let r = t.getBoundingClientRect(); if (!r.width || (r.left >= V.left && r.right <= V.right)) continue;
    const c = (r.left + r.right) / 2, a = t.getAttribute('text-anchor') || 'start';
    const place = (a === 'middle' ? 2 * Math.min(c - V.left, V.right - c) : a === 'end' ? r.right - V.left : V.right - r.left) - 4;
    if (place <= 0) continue;
    const k = place / r.width, f = parseFloat(getComputedStyle(t).fontSize) || 11, l = t.getComputedTextLength();
    t.setAttribute('font-size', (f * Math.max(k, 0.8)).toFixed(2));
    if (k < 0.8) { t.setAttribute('textLength', (l * k).toFixed(1)); t.setAttribute('lengthAdjust', 'spacingAndGlyphs'); }
  }
}
