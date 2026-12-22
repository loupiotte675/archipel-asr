// Île Sécurité · Zone 2 · Le pare-feu UniFi : lire les règles, isoler les invités, une exception au-dessus,
// fermer une redirection dangereuse, l'IPS et le filtrage, et le boss « l'attaque de la nuit ». Outil : UniFi Network.
import { pick, rint, flow, exObj, smission, secSim, pcModel, ufModel, openSite, ufPage, evt, state, tk, paths, fwVerdict, OFFICE } from './sec-common.js';

const CAT = 'Le pare-feu UniFi';
const GUEST = '192.168.30.57', PCX = '192.168.10.123';
const rdpFwd = (ip) => ({ name: 'RDP serveur', wanPort: 3389, ip, port: 3389, proto: 'TCP', from: 'any', src: '', syslog: false });
const guestsBlocked = (m) => fwVerdict(m, GUEST, PCX).action === 'Block' && fwVerdict(m, GUEST, '203.0.113.80').action === 'Allow' && fwVerdict(m, PCX, '203.0.113.80').action === 'Allow';
const ATTACKERS = ['203.0.113.66', '203.0.113.141', '203.0.113.208', '198.51.100.23'];

// ========== 1. Lire les règles ==========
const regles = smission({
  id: 'sec-z2-regles', zone: 2, n: 1, minutes: 10,
  title: 'Le videur lit sa liste',
  words: ['parefeuuf', 'ordreregles'],
  variant: () => ({ ip: `192.168.10.${rint(40, 60)}` }),
  ticket: (v) => tk(v, CAT, 'Pourquoi c’est bloqué ?', `Dans UniFi, ouvre la liste des règles du pare-feu (Policy Table) et dis-moi : un PC du réseau Invités qui veut joindre ${v.ip} (port 445), quelle règle s’applique ?`, 'Lire les règles de haut en bas.', 'On sait quelle règle gagne.'),
  intro: () => '🧭 La passerelle UniFi a son pare-feu, pour tout le bureau : il décide qui parle à qui entre les réseaux (Default, Téléphonie, Invités) et Internet. Les règles sont dans Settings › Policy Table. Il les lit de HAUT en BAS et s’arrête à la PREMIÈRE qui correspond. Si aucune ne correspond : ce qui vient d’Internet est bloqué, le reste est autorisé.',
  schema: () => flow([['📨', 'Paquet', 'arrive'], ['1️⃣', 'Règle 1', 'correspond ?'], ['2️⃣', 'Règle 2', 'correspond ?'], ['🏁', 'Par défaut', 'si aucune']], -1),
  kid: () => 'Le videur de la boum lit sa liste de haut en bas. Dès qu’il trouve ton nom, il décide, et il ne lit pas la suite.',
  compare: () => [['🕴️', 'Pare-feu UniFi', 'Le videur à l’entrée.'], ['📜', 'Policy Table', 'Sa liste.'], ['⬇️', 'L’ordre', 'Il s’arrête au premier nom trouvé.']],
  paths: () => paths('uf', ['⚙ Settings', 'Policy Table', 'Lire de haut en bas']),
  sim(v, S) {
    const uf = ufModel({ fw: [
      { name: 'Autoriser imprimante accueil', action: 'Allow', src: 'Invités', dst: '192.168.10.30', port: 9100, proto: 'TCP', on: true },
      { name: 'Bloquer Invités vers Bureau', action: 'Block', src: 'Invités', dst: 'Default', port: 'Any', proto: 'All', on: true },
      { name: 'Autoriser Invités vers serveur fichiers', action: 'Allow', src: 'Invités', dst: v.ip, port: 445, proto: 'TCP', on: true }] });
    return secSim(S, { uf, exs: [{ id: 'q', kind: 'choose', title: '🕴️ Qui gagne ?', questions: [{ q: `Invités → ${v.ip} port 445 : quelle règle s’applique ?`, options: [{ t: 'Bloquer Invités vers Bureau (la 2) : elle est lue avant la 3.', ok: true }, { t: 'Autoriser Invités vers serveur fichiers (la 3)', f: 'Elle est en dessous : le pare-feu s’est déjà arrêté sur la 2, qui correspond (Invités → réseau Default).' }, { t: 'Aucune : c’est autorisé par défaut', f: 'Si, une règle correspond avant : la 2.' }] }] }] });
  },
  objectives: [openSite('uf'), ufPage('policy', 'Policy Table'), exObj('q', 'Quelle règle gagne ?', 'La 2 : Bloquer Invités vers Bureau')],
  lesson: () => ['Policy Table = les règles.', 'De haut en bas, la première gagne.', 'Une exception va AU-DESSUS.'],
  flemme: () => 'Le videur et sa liste.',
});

// ========== 2. Les invités ==========
const invites = smission({
  id: 'sec-z2-invites', zone: 2, n: 2, minutes: 11,
  title: 'Les invités restent dans le hall',
  words: ['isolationinv'],
  ticket: (v) => tk(v, CAT, 'Le Wi-Fi invités voit nos PC !', 'Un visiteur a vu nos PC et le serveur depuis le Wi-Fi « Invités ». Les invités doivent avoir Internet, mais JAMAIS accès au réseau du bureau (Default). Crée la règle.', 'Règle Block : Invités → Default.', 'Les invités n’ont plus qu’Internet.'),
  intro: () => '🧭 Le réseau Invités ne doit voir qu’Internet. On crée une règle : Settings › Policy Table › Create New Policy › Firewall › Action : Block › Source : le réseau Invités › Destination : le réseau Default › Port : Any. Internet reste autorisé (on ne bloque que vers Default).',
  schema: () => flow([['📱', 'Invités', '192.168.30.x'], ['⛔', 'Block', 'vers Default'], ['🌍', 'Internet', 'toujours OK']], -1),
  kid: () => 'À la fête, les invités restent dans le salon et le jardin. Les chambres sont fermées à clé.',
  compare: () => [['🛋️', 'Invités', 'Le salon.'], ['🚪', 'Default', 'Les chambres (fermées).'], ['🌍', 'Internet', 'Le jardin (ouvert).']],
  paths: () => paths('uf', ['⚙ Settings', 'Policy Table', 'Create New Policy', 'Firewall', 'Block · Invités → Default · Any']),
  sim(v, S) { return secSim(S, { uf: ufModel() }); },
  objectives: [openSite('uf'), ufPage('policy', 'Policy Table'),
    state('Bloque tout le trafic des Invités vers le réseau Default (Internet doit rester ouvert).', 'Create New Policy › Firewall › Block › Source : Invités › Destination : Default › Port : Any.', (st) => guestsBlocked(st.uf), 'Source = qui envoie (Invités). Destination = où ça va (Default).')],
  lesson: () => ['Invités → Default : Block.', 'Internet reste ouvert.', 'Source = qui envoie.'],
  flemme: () => 'Le salon ouvert, les chambres fermées.',
});

// ========== 3. L'exception ==========
const exception = smission({
  id: 'sec-z2-exception', zone: 2, n: 3, minutes: 11,
  title: 'Une exception au-dessus',
  words: ['ordreregles'],
  variant: () => ({ prn: `192.168.10.${rint(30, 39)}` }),
  ticket: (v) => tk(v, CAT, 'Les visiteurs doivent imprimer', `Les visiteurs (réseau Invités) doivent pouvoir imprimer sur l’imprimante de l’accueil (${v.prn}, port 9100), mais rien d’autre du bureau. Ajoute l’exception, au bon endroit.`, 'Allow vers l’imprimante, AU-DESSUS du blocage.', 'Les invités impriment, le reste reste fermé.'),
  intro: () => '🧭 Une exception (Allow) doit être placée AU-DESSUS du blocage général, sinon le pare-feu s’arrête sur le blocage et ne la lit jamais. On crée la règle Allow (Source : Invités › Destination : l’adresse IP de l’imprimante › Port : 9100), puis on la monte avec la flèche ↑.',
  schema: () => flow([['1️⃣', 'Allow', 'Invités → imprimante :9100'], ['2️⃣', 'Block', 'Invités → Default'], ['✅', 'Résultat', 'impression seulement']], -1),
  kid: () => 'Sur la liste du videur : « Léo peut aller aux toilettes » doit être écrit AVANT « personne ne monte à l’étage », sinon Léo est bloqué.',
  compare: () => [['⬆️', 'Exception', 'Écrite en premier.'], ['⛔', 'Blocage général', 'En dessous.'], ['🖨️', 'Port 9100', 'La porte de l’imprimante.']],
  paths: (v) => paths('uf', ['⚙ Settings', 'Policy Table', `Firewall · Allow · Invités → ${v.prn} · 9100`, '↑ au-dessus du Block']),
  sim(v, S) { return secSim(S, { uf: ufModel({ fw: [{ name: 'Bloquer Invités vers Bureau', action: 'Block', src: 'Invités', dst: 'Default', port: 'Any', proto: 'All', on: true }] }) }); },
  objectives: [openSite('uf'), ufPage('policy', 'Policy Table'),
    state((v) => `Crée une règle Allow : Invités → ${v.prn}, port 9100.`, (v) => `Create New Policy › Firewall › Allow › Invités → IP Address ${v.prn} › Port 9100.`, (st, v) => st.uf.fw.some((r) => r.on && r.action === 'Allow' && r.src === 'Invités' && r.dst === v.prn && String(r.port) === '9100')),
    state('Place-la au-dessus du blocage : les invités impriment, mais ne voient toujours pas les PC.', 'La flèche ↑ sur ta règle, jusqu’en haut.', (st, v) => fwVerdict(st.uf, GUEST, v.prn, 9100).action === 'Allow' && fwVerdict(st.uf, GUEST, PCX).action === 'Block' && fwVerdict(st.uf, GUEST, v.prn, 445).action === 'Block', 'Le pare-feu lit de haut en bas : ton Allow doit être lu AVANT le Block.')],
  lesson: () => ['L’exception au-dessus.', 'Une adresse et un port précis.', 'Le blocage reste en dessous.'],
  flemme: () => 'Léo avant « personne ne monte ».',
});

// ========== 4. La redirection dangereuse ==========
const rdp = smission({
  id: 'sec-z2-rdp', zone: 2, n: 4, minutes: 10,
  title: 'La porte grande ouverte sur la rue',
  words: ['redirection'],
  variant: () => ({ ip: `192.168.10.${rint(10, 19)}` }),
  ticket: (v) => tk(v, CAT, 'Alerte : bureau à distance exposé', `Un scan externe montre que le port 3389 (bureau à distance) de notre adresse publique mène au serveur ${v.ip}. C’est une ancienne bidouille pour le télétravail. Supprime cette redirection : le télétravail passera par le VPN.`, 'Supprimer la redirection de port 3389.', 'Plus rien n’est exposé sur 3389.'),
  intro: () => '🧭 Une redirection de port (Port Forwarding) ouvre une porte depuis TOUT Internet vers un appareil du bureau. Le bureau à distance (RDP, port 3389) exposé ainsi est attaqué en permanence par des robots qui essaient des mots de passe : c’est une des premières portes d’entrée des rançongiciels. On supprime la redirection ; pour travailler de chez soi, on utilise un VPN.',
  schema: () => flow([['🌍', 'Internet', 'robots'], ['🚪', ':3389', 'redirection'], ['🖥️', 'Serveur', 'attaqué']], -1),
  kid: () => 'Une porte de la maison qui donne directement sur la rue, sans serrure solide. Des voleurs essaient la poignée toute la nuit.',
  compare: () => [['🚪', 'Redirection 3389', 'La porte sur la rue.'], ['🤖', 'Robots', 'Les voleurs qui testent la poignée.'], ['🔐', 'VPN', 'Le passage secret avec une clé.']],
  paths: () => paths('uf', ['⚙ Settings', 'Policy Table', 'RDP serveur (Port Forwarding)', 'Delete']),
  sim(v, S) { return secSim(S, { uf: ufModel({ forwards: [rdpFwd(v.ip), { name: 'Caméras (enregistreur)', wanPort: 8443, ip: '192.168.10.80', port: 443, proto: 'TCP', from: 'limited', src: '203.0.113.200', syslog: true }], fw: [] }), exs: [{ id: 'q', kind: 'choose', title: '🔐 Et pour le télétravail ?', questions: [{ q: 'Sans cette redirection, comment les salariés travaillent-ils de chez eux ?', options: [{ t: 'Par le VPN : un tunnel chiffré, avec une clé par personne.', ok: true }, { t: 'On change juste le port 3389 en 33890.', f: 'Les robots scannent TOUS les ports : ils trouvent vite la porte déplacée.' }, { t: 'On garde la redirection avec un mot de passe compliqué.', f: 'Les attaques continuent, et une faille du protocole suffit.' }] }] }] }); },
  objectives: [openSite('uf'), ufPage('policy', 'Policy Table'),
    evt('Supprime la redirection du port 3389.', 'Policy Table › RDP serveur › Delete.', 'uf-fwd-del', (e) => e.wanPort === 3389, 'Clique sur la ligne « Port Forwarding » du RDP, puis « Delete » en bas.'),
    state('Garde l’autre redirection (caméras, limitée à une adresse).', 'Ne touche qu’au RDP.', (st) => st.uf.forwards.some((f) => f.wanPort === 8443) && !st.uf.forwards.some((f) => f.wanPort === 3389)),
    exObj('q', 'Et pour le télétravail ?', 'Le VPN')],
  lesson: () => ['RDP exposé = danger n°1.', 'Supprimer la redirection.', 'Le télétravail = VPN.'],
  flemme: () => 'La porte sur la rue.',
});

// ========== 5. IPS et filtrage ==========
const ips = smission({
  id: 'sec-z2-ips', zone: 2, n: 5, minutes: 11,
  title: 'L’alarme qui ferme la porte',
  words: ['ips', 'filtrage'],
  ticket: (v) => tk(v, CAT, 'Activer la protection de la passerelle', 'Active la détection d’intrusion en mode BLOCAGE sur les réseaux Default et Invités. Et sur le Wi-Fi Invités, bloque au moins les catégories Malware, Phishing et Adult.', 'CyberSecure : IPS + filtrage.', 'La passerelle bloque les attaques et les sites dangereux.'),
  intro: () => '🧭 Dans UniFi : Settings › CyberSecure. Intrusion Prevention : Off, Notify (IDS : l’alarme sonne, on est prévenu) ou Notify and Block (IPS : l’alarme sonne ET la porte se ferme). On choisit les réseaux surveillés. Content Filtering : pour chaque réseau, les catégories de sites à bloquer (virus, hameçonnage, adulte…). Puis Apply Changes.',
  schema: () => flow([['🚨', 'IDS', 'prévient'], ['🚪', 'IPS', 'prévient + bloque'], ['🚫', 'Filtrage', 'catégories de sites']], -1),
  kid: () => 'L’alarme de la maison : IDS, c’est la sirène. IPS, c’est la sirène + les volets qui se ferment tout seuls.',
  compare: () => [['🚨', 'IDS (Notify)', 'La sirène.'], ['🛡️', 'IPS (Notify and Block)', 'Sirène + volets.'], ['🚫', 'Filtrage', 'La liste des magasins interdits.']],
  paths: () => paths('uf', ['⚙ Settings', 'CyberSecure', 'Mode : Notify and Block', 'Networks : Default, Invités', 'Content Filtering : Invités', 'Apply Changes']),
  sim(v, S) { return secSim(S, { uf: ufModel() }); },
  objectives: [openSite('uf'), ufPage('cybersecure', 'CyberSecure'),
    state('Mode IPS (Notify and Block) sur Default et Invités.', 'CyberSecure › Mode : Notify and Block › coche Default et Invités › Apply Changes.', (st) => st.uf.cyber.ips === 'Notify and Block' && ['Default', 'Invités'].every((n) => st.uf.cyber.nets.includes(n))),
    state('Sur Invités : bloque Malware, Phishing et Adult.', 'Content Filtering › Network : Invités › coche les 3 › Apply Changes.', (st) => ['Malware', 'Phishing', 'Adult'].every((c) => (st.uf.cyber.filter['Invités'] || []).includes(c)) && st.uf.cyber.ips === 'Notify and Block')],
  lesson: () => ['IDS prévient, IPS bloque.', 'Choisir les réseaux.', 'Filtrage par catégories.'],
  flemme: () => 'La sirène et les volets.',
});

// ========== 6. Boss ==========
const boss = smission({
  id: 'sec-z2-boss', zone: 2, n: 6, minutes: 15, boss: true,
  title: '👑 L’attaque de la nuit',
  words: ['ips', 'redirection'],
  variant: () => ({ atk: pick(ATTACKERS), ip: `192.168.10.${rint(10, 19)}` }),
  ticket: (v) => tk(v, CAT, 'Des milliers de tentatives cette nuit', `Le journal des menaces de la passerelle montre une attaque cette nuit sur le bureau à distance. 1) Trouve l’adresse de l’attaquant dans CyberSecure et bloque-la. 2) Supprime la redirection 3389 qui a servi de porte. 3) Passe la protection en mode blocage (IPS) sur Default. 4) Au passage : les invités ne doivent pas voir le bureau.`, 'Quatre actions sur la passerelle.', 'L’attaque est stoppée et la porte fermée.'),
  intro: () => '🧭 Boss ! Le journal des menaces (Settings › CyberSecure › Threat Log) montre qui attaque, d’où et sur quelle porte. Un clic sur la ligne › « Block Source IP » crée tout de suite une règle de blocage. Mais il faut aussi fermer la porte (la redirection), monter l’alarme en IPS, et isoler les invités.',
  schema: () => flow([['📜', 'Threat Log', 'qui attaque ?'], ['⛔', 'Block IP', 'règle'], ['🚪', '3389', 'supprimer'], ['🛡️', 'IPS', 'bloquer']], -1),
  kid: () => 'Quelqu’un a secoué la porte toute la nuit : on note son visage (l’adresse), on le met sur liste noire, on mure la porte, et on branche les volets automatiques.',
  compare: () => [['📜', 'Threat Log', 'La caméra de surveillance.'], ['⛔', 'Block Source IP', 'La liste noire.'], ['🧱', 'Supprimer la redirection', 'Murer la porte.']],
  paths: () => paths('uf', ['CyberSecure › Threat Log › Block Source IP', 'Policy Table › RDP › Delete', 'CyberSecure › Notify and Block', 'Policy Table › Block Invités → Default']),
  sim(v, S) {
    const uf = ufModel({ forwards: [rdpFwd(v.ip)], fw: [] });
    uf.cyber.ips = 'Notify'; uf.cyber.nets = ['Default'];
    uf.cyber.threats = [
      { time: '03:12', sig: 'ET SCAN Possible RDP Brute Force', cat: 'Attempted Admin', src: v.atk, country: 'Inconnu', dst: '203.0.113.10', port: 3389, count: 4812, action: 'Alerted' },
      { time: '05:47', sig: 'ET POLICY Outdated Browser', cat: 'Policy Violation', src: '192.168.10.115', country: 'LAN', dst: '93.184.216.34', port: 443, count: 3, action: 'Alerted' },
      { time: '06:02', sig: 'ET SCAN Nmap Scripting Engine', cat: 'Attempted Recon', src: '198.51.100.77', country: 'Inconnu', dst: '203.0.113.10', port: 22, count: 12, action: 'Alerted' }];
    return secSim(S, { uf, exs: [{ id: 'q', kind: 'ask', title: '📜 L’attaquant', questions: [{ q: 'Adresse IP qui a tenté des milliers de connexions RDP :', a: [v.atk], ph: '203.0.113.x', why: v.atk }] }] });
  },
  objectives: [openSite('uf'), exObj('q', 'Note l’adresse de l’attaquant (Threat Log).', (v) => v.atk),
    state('Bloque cette adresse.', 'Threat Log › la ligne RDP Brute Force › Block Source IP.', (st, v) => fwVerdict(st.uf, v.atk, '192.168.10.10').action === 'Block' && st.uf.fw.some((r) => r.on && r.action === 'Block' && r.src === v.atk)),
    evt('Supprime la redirection 3389.', 'Policy Table › RDP serveur › Delete.', 'uf-fwd-del', (e) => e.wanPort === 3389),
    state('Mode IPS (Notify and Block) sur Default.', 'CyberSecure › Notify and Block › Default › Apply Changes.', (st) => st.uf.cyber.ips === 'Notify and Block' && st.uf.cyber.nets.includes('Default')),
    state('Les invités ne voient pas le réseau Default.', 'Policy Table › Firewall › Block · Invités → Default.', (st) => guestsBlocked(st.uf))],
  lesson: () => ['Threat Log : qui, d’où, quelle porte.', 'Bloquer l’IP + fermer la porte.', 'IPS en mode blocage.'],
  flemme: () => 'La caméra, la liste noire, le mur, les volets.',
});

export const SEC_Z2 = [regles, invites, exception, rdp, ips, boss];
