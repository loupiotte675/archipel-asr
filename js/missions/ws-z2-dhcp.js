// Île Windows Server · Zone 2 · DHCP : autoriser le serveur, créer une étendue, exclure des adresses, réserver,
// corriger une option, et le boss « le nouvel étage ».
import { pick, rint, flow, exObj, wmission, wsWorld, wsSim, openTool, act, look, tk, paths, scope, findScope, fillLeases, mac, R, DOM } from './ws-common.js';

const CAT = 'DHCP';
// Le monde DHCP : le rôle installé, l'étendue LAN 192.168.10.0 (baux, options).
function dWorld(v, o = {}) {
  const { E, W } = wsWorld(v, { roles: ['ad-ds', 'dns', 'fs', 'dhcp'], w: { ip: o.ip || '192.168.10.10', gw: o.gw || '192.168.10.1' } });
  W.dhcp.installed = true; W.dhcp.authorized = o.auth !== false;
  const s = scope({ name: 'LAN-Siege', start: '192.168.10.100', end: '192.168.10.199' });
  s.opts = { 3: o.opt3 || W.gw, 6: [W.ip], 15: DOM };
  if (o.excl) s.excl.push(o.excl);
  fillLeases(s, o.leases ?? 28, o.names);
  W.dhcp.scopes.push(s);
  return { E, W, s };
}
const dhcpTip = 'Dans la console DHCP, déplie le serveur › IPv4 › l’étendue.';

// ========== 1. Autoriser ==========
const auth = wmission({
  id: 'ws-z2-auth', zone: 2, n: 1, minutes: 9,
  title: 'Le badge du distributeur',
  words: ['autorisedhcp', 'dhcp'],
  ticket: (v) => tk(v, CAT, 'Aucune adresse distribuée', 'Le rôle DHCP est installé sur SRV-DC01 et l’étendue est prête, mais AUCUN PC ne reçoit d’adresse. Regarde ce qui bloque et répare.', 'Autoriser le serveur DHCP.', 'Les PC reçoivent leur adresse.'),
  intro: () => '🧭 Dans un domaine Active Directory, un serveur DHCP doit être AUTORISÉ, sinon il refuse de distribuer (c’est une protection contre les faux serveurs DHCP). Dans la console DHCP, le serveur a une flèche rouge ⛔ : clic droit › Autoriser. En PowerShell : Add-DhcpServerInDC, et Get-DhcpServerInDC pour vérifier.',
  schema: () => flow([['📦', 'Rôle DHCP', 'installé'], ['⛔', 'Non autorisé', 'rien ne sort'], ['✅', 'Autoriser', 'adresses OK']], 1),
  kid: () => 'Dans un domaine, un serveur DHCP Windows doit être autorisé dans Active Directory. Sans cela, il refuse de donner des adresses. Cette protection évite qu’un serveur installé par erreur distribue de mauvais réglages. Elle n’arrête pas une box branchée en douce, qui n’est pas sous Windows.',
  compare: () => [
    ['📦', 'Serveur DHCP', 'Installé, mais muet tant qu’il n’est pas autorisé.'],
    ['✅', 'Autorisation AD', 'Console DHCP › clic droit › Autoriser. La flèche devient verte.'],
  ],
  paths: () => paths('dhcp', ['Le serveur (flèche rouge)', 'Autoriser'], ['Get-DhcpServerInDC', 'Add-DhcpServerInDC']),
  notes: () => ['Un serveur DHCP pirate (une box branchée par erreur) peut donner de mauvaises adresses à tout le réseau.'],
  sim(v, S) { const { E, W } = dWorld(v, { auth: false, leases: 0 }); return wsSim(S, E, W, ['dhcp'], [{ id: 'q', kind: 'choose', title: '🪪 Pourquoi une autorisation ?', questions: [{ q: 'Pourquoi un serveur DHCP doit-il être autorisé dans AD ?', options: [{ t: 'Pour éviter qu’un faux serveur DHCP donne de mauvaises adresses', ok: true }, { t: 'Pour qu’il aille plus vite', f: 'Non : c’est une protection.' }] }] }]); },
  objectives: [openTool('dhcp'), act('Autorise le serveur DHCP.', ['Clic sur le serveur › Autoriser.', 'Add-DhcpServerInDC'], 'dhcp-auth', (e) => e.ok, dhcpTip), exObj('q', 'Réponds.', 'Contre les faux serveurs.')],
  lesson: () => ['DHCP + domaine = autoriser.', 'Flèche rouge = pas autorisé.', 'Add-DhcpServerInDC.'],
  flemme: () => 'Console DHCP › Autoriser.',
});

// ========== 2. Une étendue ==========
const newScope = wmission({
  id: 'ws-z2-scope', zone: 2, n: 2, minutes: 13,
  title: 'L’étage 2 a besoin d’adresses',
  words: ['etendue', 'optiondhcp'],
  variant: () => ({ n3: pick([20, 30, 40]), a: pick([50, 100]), b: pick([199, 220]), ip: `192.168.10.${pick([10, 11])}` }),
  ticket: (v) => tk(v, CAT, 'Nouvelle étendue', `Le réseau de l’étage 2 est 192.168.${v.n3}.0 /24. Crée une étendue « Etage2 » qui distribue de 192.168.${v.n3}.${v.a} à 192.168.${v.n3}.${v.b}. Le routeur de l’étage est en .1. Le serveur DNS : c’est SRV-DC01 lui-même (trouve son adresse). Domaine : ${DOM}.`, 'Créer une étendue avec ses options.', 'L’étage 2 a ses adresses.'),
  intro: () => '🧭 Une ÉTENDUE = la plage d’adresses qu’un réseau peut recevoir. L’assistant demande : nom, début, fin, masque, durée du bail, puis les options : 003 routeur (la passerelle), 006 serveur DNS, 015 nom de domaine. En PowerShell : Add-DhcpServerv4Scope -Name Etage2 -StartRange … -EndRange … -SubnetMask 255.255.255.0, puis Set-DhcpServerv4OptionValue -ScopeId 192.168.x.0 -Router … -DnsServer … -DnsDomain entreprise.local.',
  schema: () => flow([['📏', 'Étendue', 'début → fin'], ['🚪', '003 Routeur', 'la sortie'], ['📖', '006 DNS', 'l’annuaire']], -1),
  kid: () => 'Une étendue est la plage d’adresses que le DHCP peut donner sur un réseau. Avec l’adresse, il envoie des options : la passerelle pour sortir du réseau, et le DNS pour trouver les noms. Si une option manque, le PC a une adresse mais pas Internet.',
  compare: () => [
    ['🔢', 'Étendue', 'Par exemple de .50 à .200.'],
    ['🚪', '003', 'Le routeur : la passerelle du réseau.'],
    ['🌐', '006', 'Le serveur DNS.'],
  ],
  paths: () => paths('dhcp', ['IPv4 › Nouvelle étendue…', 'Nom, début, fin, masque', 'Routeur, DNS, domaine', 'Terminer'], ['Add-DhcpServerv4Scope -Name Etage2 -StartRange … -EndRange … -SubnetMask 255.255.255.0', 'Set-DhcpServerv4OptionValue -ScopeId … -Router … -DnsServer … -DnsDomain entreprise.local']),
  notes: () => ['Le DNS donné aux PC d’un domaine = le contrôleur de domaine, JAMAIS la box : sinon les PC ne trouvent plus le domaine.', 'Le PC d’un autre réseau atteint le DHCP grâce au relais DHCP du routeur (ip helper).'],
  sim(v, S) { const { E, W } = dWorld(v, { ip: v.ip }); return wsSim(S, E, W, ['dhcp']); },
  objectives: [openTool('dhcp'), act('Crée l’étendue de l’étage 2.', ['IPv4 › Nouvelle étendue… › Etage2, début, fin, masque.', 'Add-DhcpServerv4Scope -Name Etage2 -StartRange … -EndRange … -SubnetMask 255.255.255.0'], 'dhcp-scope', (e, v, st) => { const s = findScope(st.W, `192.168.${v.n3}.0`); return !!s && s.start === `192.168.${v.n3}.${v.a}` && s.end === `192.168.${v.n3}.${v.b}`; }, 'Début et fin sont dans le ticket.'),
    act('Option 003 : le routeur de l’étage.', ['Routeur (passerelle) dans l’assistant, ou Options d’étendue.', 'Set-DhcpServerv4OptionValue -ScopeId … -Router …'], 'dhcp-opt', (e, v) => e.code === 3 && e.id === `192.168.${v.n3}.0` && String(e.value) === `192.168.${v.n3}.1`, 'Le routeur est en .1 du réseau de l’étage.'),
    act('Option 006 : le serveur DNS (SRV-DC01).', ['Serveur DNS dans l’assistant, ou Options d’étendue.', 'Set-DhcpServerv4OptionValue -ScopeId … -DnsServer …'], 'dhcp-opt', (e, v, st) => e.code === 6 && e.id === `192.168.${v.n3}.0` && [].concat(e.value).includes(st.W.ip), 'L’adresse de SRV-DC01 est dans Serveur local (ou Get-NetIPConfiguration).')],
  lesson: () => ['Étendue = début → fin.', '003 routeur, 006 DNS, 015 domaine.', 'DNS = le contrôleur de domaine.'],
  flemme: () => 'Plage + 003 (passerelle) + 006 (DNS).',
});

// ========== 3. Exclusions ==========
const excl = wmission({
  id: 'ws-z2-excl', zone: 2, n: 3, minutes: 10,
  title: 'Les places des imprimantes',
  words: ['exclusion', 'ipfixe'],
  variant: () => ({ e: rint(104, 109) }),
  ticket: (v) => tk(v, CAT, 'Conflit d’adresse', `Les imprimantes ont des IP fixes de 192.168.10.100 à 192.168.10.${v.e}, mais ces adresses sont DANS l’étendue LAN-Siege : le DHCP risque de les donner à un PC (conflit !). Empêche le DHCP de distribuer ces adresses.`, 'Ajouter une plage d’exclusion.', 'Plus de conflit possible.'),
  intro: () => '🧭 Une PLAGE D’EXCLUSION = des adresses DANS l’étendue que le DHCP ne donnera jamais. Console : l’étendue › Pool d’adresses › Nouvelle plage d’exclusion. En PowerShell : Add-DhcpServerv4ExclusionRange -ScopeId 192.168.10.0 -StartRange … -EndRange ….',
  schema: () => flow([['🎫', 'Étendue', '.100 → .199'], ['🚫', 'Exclusion', `.100 → .10x`], ['🖨️', 'Imprimantes', 'tranquilles']], -1),
  kid: () => 'Une exclusion est une série d’adresses que le DHCP ne donnera jamais, même si elles sont dans sa plage. On les garde pour les appareils réglés à la main : serveurs, imprimantes. Sans exclusion, un PC peut recevoir l’adresse d’une imprimante, et les deux ne marchent plus.',
  compare: () => [
    ['🚫', 'Exclusion', 'Étendue › Pool d’adresses › Nouvelle plage d’exclusion.'],
  ],
  paths: () => paths('dhcp', ['Étendue › Pool d’adresses', 'Nouvelle plage d’exclusion…', 'Début, fin', 'Ajouter'], ['Add-DhcpServerv4ExclusionRange -ScopeId 192.168.10.0 -StartRange 192.168.10.100 -EndRange 192.168.10.10x']),
  notes: () => ['Autre solution propre : mettre les équipements fixes HORS de l’étendue (par exemple de .1 à .49).'],
  sim(v, S) { const { E, W } = dWorld(v, { leases: 0 }); const s = W.dhcp.scopes[0]; s.start = '192.168.10.110'; fillLeases(s, 20); s.start = '192.168.10.100'; return wsSim(S, E, W, ['dhcp']); },
  objectives: [openTool('dhcp'), act('Exclus les adresses des imprimantes.', ['Pool d’adresses › Nouvelle plage d’exclusion.', 'Add-DhcpServerv4ExclusionRange -ScopeId 192.168.10.0 -StartRange … -EndRange …'], 'dhcp-excl', (e, v) => e.start === '192.168.10.100' && e.end === `192.168.10.${v.e}`, 'Les deux bornes sont dans le ticket.')],
  lesson: () => ['Exclusion = jamais distribuée.', 'Ou mettre les IP fixes hors de l’étendue.'],
  flemme: () => 'Adresses fixes = à exclure de l’étendue.',
});

// ========== 4. Réservation ==========
const resv = wmission({
  id: 'ws-z2-resv', zone: 2, n: 4, minutes: 12,
  title: 'La place attitrée',
  words: ['reservation', 'mac', 'bail'],
  variant: () => ({ name: pick(['IMP-COMPTA', 'IMP-RH', 'IMP-ACCUEIL']), ip: `192.168.10.${rint(150, 190)}`, mac: mac(), pos: rint(3, 20) }),
  ticket: (v) => tk(v, CAT, 'Imprimante qui change d’adresse', `L’imprimante ${v.name} prend son adresse par DHCP et en change de temps en temps : les PC ne la trouvent plus. Réserve-lui l’adresse 192.168.10.${v.ip.split('.')[3]}. Son adresse MAC ? Elle a déjà un bail : cherche-la.`, 'Créer une réservation.', 'L’imprimante garde toujours la même adresse.'),
  intro: () => '🧭 Une RÉSERVATION = « cette carte réseau (adresse MAC) reçoit TOUJOURS cette adresse ». La MAC se trouve dans les baux : l’étendue › Baux d’adresses, ou Get-DhcpServerv4Lease -ScopeId 192.168.10.0. Puis Réservations › Nouvelle réservation, ou Add-DhcpServerv4Reservation -ScopeId 192.168.10.0 -IPAddress … -ClientId <MAC> -Name ….',
  schema: () => flow([['📋', 'Baux', 'trouver la MAC'], ['📌', 'Réservation', 'MAC → IP'], ['🖨️', 'Même adresse', 'toujours']], -1),
  kid: () => 'Une réservation donne toujours la même adresse au même appareil. Le DHCP le reconnaît à son adresse MAC, le numéro de sa carte réseau. C’est idéal pour une imprimante. Si on remplace l’appareil, la MAC change : il faut refaire la réservation.',
  compare: () => [
    ['🔢', 'MAC', 'Sur l’étiquette de l’appareil ou dans la liste des baux.'],
    ['📌', 'Réservation', 'Étendue › Réservations › Nouvelle réservation.'],
  ],
  paths: () => paths('dhcp', ['Baux d’adresses (lire la MAC)', 'Réservations › Nouvelle réservation…', 'Nom, IP, MAC', 'Ajouter'], ['Get-DhcpServerv4Lease -ScopeId 192.168.10.0', 'Add-DhcpServerv4Reservation -ScopeId 192.168.10.0 -IPAddress … -ClientId … -Name …']),
  notes: () => ['Réservation = l’imprimante reste en DHCP (on change le DNS ou la passerelle d’un seul endroit), mais garde son adresse.'],
  sim(v, S) { const names = Array.from({ length: 24 }, (_, i) => (i === v.pos ? v.name : null)); const { E, W } = dWorld(v, { leases: 24, names }); const l = W.dhcp.scopes[0].leases.find((x) => x.name === v.name); l.mac = v.mac; return wsSim(S, E, W, ['dhcp']); },
  objectives: [openTool('dhcp'), look('Trouve la MAC de l’imprimante dans les baux.', ['L’étendue › Baux d’adresses.', 'Get-DhcpServerv4Lease -ScopeId 192.168.10.0'], (e) => e.type === 'dhcp-view' && e.part === 'leases', 'get-dhcpserverv4lease'), act('Réserve l’adresse pour cette MAC.', ['Réservations › Nouvelle réservation…', 'Add-DhcpServerv4Reservation -ScopeId 192.168.10.0 -IPAddress … -ClientId … -Name …'], 'dhcp-resv', (e, v) => e.ip === v.ip && e.mac === v.mac, 'La MAC est celle du bail de l’imprimante.')],
  lesson: () => ['MAC dans les baux.', 'Réservation = MAC → IP.'],
  flemme: () => 'MAC + adresse = réservation.',
});

// ========== 5. La mauvaise option ==========
const opts = wmission({
  id: 'ws-z2-opts', zone: 2, n: 5, minutes: 11,
  title: 'Le mauvais panneau de sortie',
  words: ['optiondhcp', 'passerelle'],
  variant: () => ({ gw: pick(['192.168.10.1', '192.168.10.254']) }),
  ticket: (v) => tk(v, CAT, 'Pas d’Internet', `Depuis ce matin, les PC qui ont pris une NOUVELLE adresse n’ont plus Internet (le réseau interne marche). La box (le routeur) est en ${v.gw}. Je pense à une erreur dans le DHCP.`, 'Corriger l’option 003.', 'Internet revient.'),
  intro: () => '🧭 L’option 003 (Routeur) dit aux PC par où sortir du réseau. Si elle est fausse, le réseau local marche mais pas Internet. Console : l’étendue › Options d’étendue. En PowerShell : Get-DhcpServerv4OptionValue -ScopeId 192.168.10.0 (lire), Set-DhcpServerv4OptionValue -ScopeId 192.168.10.0 -Router … (corriger). Les PC prennent la correction au renouvellement (ipconfig /renew).',
  schema: () => flow([['💻', 'PC', 'nouvelle adresse'], ['🚪', '003 faux', 'mauvaise sortie'], ['🌐', 'Internet', '❌']], 1),
  kid: () => 'Les PC ont une adresse, joignent le serveur, mais pas Internet : la passerelle donnée par le DHCP est sans doute fausse. On corrige l’option 003. Les PC gardent l’ancienne valeur jusqu’au renouvellement : on lance ipconfig /renew pour aller plus vite.',
  compare: () => [
    ['🚪', '003', 'L’adresse du routeur, dans les options d’étendue.'],
    ['⚠️', 'Mauvaise adresse', 'Le réseau local marche, pas Internet.'],
  ],
  paths: () => paths('dhcp', ['Étendue › Options d’étendue', 'Configurer les options…', '003 Routeur', 'OK'], ['Get-DhcpServerv4OptionValue -ScopeId 192.168.10.0', 'Set-DhcpServerv4OptionValue -ScopeId 192.168.10.0 -Router …']),
  notes: () => ['Après la correction : ipconfig /renew sur les PC touchés (ou attendre la moitié du bail).'],
  sim(v, S) { const bad = v.gw === '192.168.10.1' ? '192.168.10.254' : '192.168.10.1'; const { E, W } = dWorld(v, { gw: v.gw, opt3: bad }); return wsSim(S, E, W, ['dhcp'], [{ id: 'q', kind: 'ask', title: '🚪 Le panneau', questions: [{ q: 'Valeur FAUSSE trouvée dans l’option 003 :', a: [bad], ph: '192.168…', why: bad }] }]); },
  objectives: [openTool('dhcp'), look('Lis les options de l’étendue.', ['Étendue › Options d’étendue.', 'Get-DhcpServerv4OptionValue -ScopeId 192.168.10.0'], (e) => e.type === 'dhcp-view' && e.part === 'opts', 'get-dhcpserverv4optionvalue'), exObj('q', 'Note la valeur fausse.', 'Ce n’est pas l’adresse de la box.'), act('Corrige l’option 003.', ['Configurer les options… › 003 Routeur.', 'Set-DhcpServerv4OptionValue -ScopeId 192.168.10.0 -Router …'], 'dhcp-opt', (e, v) => e.code === 3 && String(e.value) === v.gw, 'L’adresse de la box est dans le ticket.')],
  lesson: () => ['003 faux = pas d’Internet.', 'Lire, puis corriger.', 'ipconfig /renew.'],
  flemme: () => 'Local OK, Internet KO : vérifier l’option 003.',
});

// ========== 6. 👑 Le nouvel étage ==========
const boss = wmission({
  id: 'ws-z2-boss', zone: 2, n: 6, boss: true, minutes: 15,
  title: 'Le nouvel étage reste sans adresse',
  words: ['dhcp', 'autorisedhcp', 'optiondhcp', 'etendue'],
  variant: () => ({ n3: pick([20, 30, 40]), ip: `192.168.10.${pick([10, 11])}` }),
  ticket: (v) => tk(v, CAT, 'Étage 3 : rien ne marche', `Un collègue a préparé le DHCP du nouvel étage (étendue 192.168.${v.n3}.0) sur un serveur fraîchement réinstallé… et rien ne marche. Les PC doivent recevoir une adresse, ET trouver le domaine (DNS = SRV-DC01). Trouve tout ce qui cloche.`, 'Trois pannes DHCP.', 'L’étage 3 travaille.'),
  intro: () => '👑 Pense à tout ce qui empêche un DHCP de bien servir : le serveur est-il autorisé ? L’étendue est-elle active ? Les options (003 routeur, 006 DNS) sont-elles là ? Console DHCP, ou PowerShell : Get-DhcpServerInDC, Get-DhcpServerv4Scope, Get-DhcpServerv4OptionValue.',
  schema: () => flow([['🪪', 'Autorisé ?', ''], ['🟢', 'Active ?', ''], ['📖', '006 DNS ?', '']], -1),
  kid: () => 'Un étage entier n’a pas d’adresse. On vérifie dans l’ordre : le serveur est-il autorisé, l’étendue est-elle activée, les options sont-elles là ? Une étendue créée mais non activée ne donne rien, sans afficher d’erreur sur les PC.',
  compare: () => [
    ['✅', 'Autorisation', 'Dans Active Directory.'],
    ['🟢', 'Active', 'Clic droit sur l’étendue › Activer.'],
    ['🌐', '006', 'Le DNS : sans lui, les noms ne marchent pas.'],
  ],
  paths: () => paths('dhcp', ['Autoriser', 'Étendue › Activer', 'Options › 006'], ['Add-DhcpServerInDC', 'Set-DhcpServerv4Scope -ScopeId … -State Active', 'Set-DhcpServerv4OptionValue -ScopeId … -DnsServer …']),
  notes: () => ['Méthode : de la base vers le détail. Serveur, puis étendue, puis options.'],
  sim(v, S) { const { E, W } = dWorld(v, { ip: v.ip, auth: false }); const s = scope({ name: 'Etage3', start: `192.168.${v.n3}.50`, end: `192.168.${v.n3}.200`, active: false }); s.opts = { 3: `192.168.${v.n3}.1`, 15: DOM }; W.dhcp.scopes.push(s); return wsSim(S, E, W, ['dhcp']); },
  objectives: [openTool('dhcp'), act('Autorise le serveur.', ['Le serveur › Autoriser.', 'Add-DhcpServerInDC'], 'dhcp-auth', (e) => e.ok), act('Active l’étendue de l’étage.', ['L’étendue › Activer.', 'Set-DhcpServerv4Scope -ScopeId … -State Active'], 'dhcp-scope', (e, v, st) => findScope(st.W, `192.168.${v.n3}.0`)?.active), act('Donne le DNS (006) aux PC de l’étage.', ['Options d’étendue › 006.', 'Set-DhcpServerv4OptionValue -ScopeId … -DnsServer …'], 'dhcp-opt', (e, v, st) => e.code === 6 && e.id === `192.168.${v.n3}.0` && [].concat(e.value).includes(st.W.ip), 'Le DNS = l’adresse de SRV-DC01 (Serveur local).')],
  lesson: () => ['Autorisé, actif, options.', 'De la base vers le détail.'],
  flemme: () => 'Autorisé, activé, options 003 et 006.',
});

export const WS_Z2 = [auth, newScope, excl, resv, opts, boss];
