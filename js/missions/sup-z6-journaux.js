// Île Supervision · Zone 6 · Les journaux : lire une ligne, filtrer, chercher, envoyer les journaux ailleurs (syslog),
// l'heure juste et la frise, et le boss « qui a coupé quoi ? ».
import { pick, shuffle, flow, exObj, smission, supSim, supModel, ufSup, openUf, openNj, evt, tk, paths, v6 } from './sup-common.js';
const CAT = 'Journaux';
const L = (t, cat, sev, src, msg, more) => ({ t, cat, sev, src, msg, more });
const noise = () => [L('22/12 09:40', 'Clients', 'Low', 'PC-COM-02', 'Client connected.'), L('22/12 09:12', 'Internet', 'Low', 'UCG-Bureau', 'Speed test completed.'), L('22/12 08:55', 'Clients', 'Low', 'TEL-ACCUEIL', 'Client roamed to AP-Accueil.'), L('22/12 08:31', 'Clients', 'Low', 'PC-RH-01', 'Client connected.'), L('22/12 08:02', 'Devices', 'Low', 'SW-Bureau', 'Port 12 link up.'), L('22/12 07:45', 'Admin', 'Low', 'Admin', 'sam.durand signed in.')];
const byTime = (a) => a.sort((x, y) => (x.t < y.t ? 1 : x.t > y.t ? -1 : 0));
const uf = (rows, setup) => ufSup({ setup: (m) => { m.mon.log = byTime([...noise(), ...rows]); setup?.(m); } });
const logPage = evt('Dans UniFi : ouvre le journal (System Log).', 'Menu de gauche › Insights (l’icône des barres).', 'uf-page', (e) => e.page === 'stats', 'Dans le menu de gauche, l’icône avec des barres : « Insights ».');

const ligne = smission({
  id: 'sup-z6-ligne', zone: 6, n: 1, minutes: 9, title: 'Lire une ligne de journal', words: ['journal', 'horodatage'],
  variant: () => ({ ...v6(), t: pick(['08:47', '08:52', '09:03']), port: pick([4, 6, 11]) }),
  ticket: () => tk(null, CAT, 'Ta première ligne de journal', 'Une boucle réseau a bloqué un port du switch ce matin. Ouvre le journal UniFi, touche la ligne grave (High), et relève l’heure et le port.', 'Lire l’heure, la gravité, la source, le message.', 'Tu sais lire un journal.'),
  intro: () => '🧭 Chaque ligne d’un journal répond à : quand (l’heure), à quel point c’est grave, qui (la source), et quoi (le message). On lit toujours l’heure en premier. « STP » bloque un port quand un câble fait une boucle : il protège le réseau.',
  schema: () => flow([['🕐', 'Quand', ''], ['🚦', 'Gravité', ''], ['🏷️', 'Qui', ''], ['💬', 'Quoi', '']], -1),
  kid: () => 'Un journal est une liste d’événements dans l’ordre du temps. Chaque ligne dit quand, quel appareil, quoi, et la gravité. On la lit toujours dans cet ordre. La même ligne répétée toutes les quelques secondes indique un appareil qui essaie et échoue en boucle.',
  compare: () => [
    ['📜', 'Le journal', 'Les événements enregistrés par un appareil.'],
    ['🕐', 'L’heure', 'À comparer avec l’heure de la panne.'],
    ['🔁', 'La boucle', 'La même erreur, encore et encore.'],
  ],
  paths: () => paths('uf', ['Insights : System Log', 'la ligne « High »']),
  sim(v, S) { return supSim(S, { uf: uf([L(`22/12 ${v.t}`, 'Devices', 'High', 'SW-Bureau', `STP blocked port ${v.port} (loop detected).`, `Boucle réseau : un câble relie sans doute deux prises murales entre elles. Port ${v.port} bloqué pour protéger le réseau.`)]), exs: [{ id: 'q', kind: 'ask', title: '📜 La ligne grave', questions: [{ q: 'À quelle heure (hh:mm) ?', a: [v.t, v.t.replace(':', 'h'), v.t.slice(1)], ph: 'hh:mm', why: v.t }, { q: 'Quel port a été bloqué ?', a: [String(v.port), `port ${v.port}`], ph: 'numéro', why: `Port ${v.port}` }] }] }); },
  objectives: [openUf(), logPage, evt('Touche la ligne grave (High).', 'La seule ligne « High » de la liste.', 'uf-log-open', (e) => /STP/.test(e.msg)), exObj('q', 'Relève l’heure et le port.', (v) => `${v.t} · port ${v.port}`)],
  lesson: () => ['Quand, gravité, qui, quoi.', 'L’heure d’abord.', 'STP bloque les boucles.'], flemme: () => 'Quand, qui, quoi, gravité.',
});

const filtrer = smission({
  id: 'sup-z6-filtrer', zone: 6, n: 2, minutes: 10, title: 'Une aiguille dans le foin', words: ['journal', 'filtre'],
  variant: () => ({ ...v6(), n: pick([2, 3, 4]) }),
  ticket: () => tk(null, CAT, 'Combien de coupures Internet ?', 'La direction veut savoir combien de fois Internet a été coupé cette semaine. Il y a des centaines de lignes : filtre par la catégorie Internet, puis par la gravité High, et compte.', 'Filtrer puis compter.', 'Le chiffre est donné à la direction.'),
  intro: () => '🧭 On ne lit pas un journal en entier : on filtre. D’abord la catégorie (Internet), ensuite la gravité (High). Ce qui reste tient sur l’écran.',
  schema: () => flow([['📚', 'Tout', 'des centaines'], ['🌐', 'Internet', 'quelques-unes'], ['🔴', 'High', 'les coupures']], -1),
  kid: () => 'Un journal peut contenir des milliers de lignes par jour. On filtre d’abord par catégorie, comme la sécurité ou les appareils, puis par gravité. Il reste quelques lignes à lire. Si rien n’apparaît, on vérifie la période choisie avant de conclure.',
  compare: () => [
    ['🗂️', 'La catégorie', 'Le type d’événement.'],
    ['🔴', 'La gravité', 'Erreurs et critiques d’abord.'],
    ['🔎', 'Le résultat', 'Quelques lignes au lieu de milliers.'],
  ],
  paths: () => paths('uf', ['Insights : System Log', 'onglet Internet', 'Severity : High', 'compter']),
  sim(v, S) { const ds = ['17/12 11:20', '18/12 15:42', '20/12 07:03', '21/12 13:31'].slice(0, v.n); return supSim(S, { uf: uf([...ds.map((t) => L(t, 'Internet', 'High', 'UCG-Bureau', 'Internet disconnected (WAN1).', 'La connexion de l’opérateur a disparu.')), ...ds.map((t) => L(`${t.slice(0, 6)}${String(+t.slice(6, 8) + 1).padStart(2, '0')}${t.slice(8)}`, 'Internet', 'Low', 'UCG-Bureau', 'Internet restored (WAN1).')), L('19/12 10:10', 'Security', 'High', 'UCG-Bureau', 'Threat blocked.'), L('16/12 09:00', 'Devices', 'High', 'AP-Accueil', 'Device disconnected.')]), exs: [{ id: 'q', kind: 'ask', title: '🔢 Le compte', questions: [{ q: 'Combien de coupures Internet ?', a: [String(v.n)], ph: 'nombre', why: `${v.n} lignes « Internet disconnected »` }] }] }); },
  objectives: [openUf(), logPage, evt('Filtre : catégorie Internet, gravité High.', 'Onglet Internet, puis la liste « All severities » › High.', 'uf-log-filter', (e) => e.cat === 'Internet' && e.sev === 'High'), exObj('q', 'Compte les coupures.', (v) => `${v.n}`)],
  lesson: () => ['Filtrer avant de lire.', 'Catégorie, puis gravité.', 'Compter donne une preuve.'], flemme: () => 'Catégorie, puis gravité, puis période.',
});

const chercher = smission({
  id: 'sup-z6-chercher', zone: 6, n: 3, minutes: 10, title: 'Suivre un seul appareil', words: ['journal', 'filtre'],
  variant: () => { const x = v6(); return { ...x, h: x.people[0].host, n: pick([3, 4, 5]) }; },
  ticket: (v) => tk(v, CAT, 'Mon Wi-Fi coupe !', `${v.who.full} dit que son PC ${v.h} perd le Wi-Fi « tout le temps ». Cherche ce PC dans le journal, compte ses déconnexions, et trouve ce qu’elles ont en commun.`, 'Chercher un nom dans le journal.', 'La plainte est devenue une preuve.', v.who),
  intro: () => '🧭 La recherche garde seulement les lignes qui contiennent un mot : un nom de PC, une adresse MAC, un numéro de port. « Tout le temps » devient alors un nombre et des heures. « Signal faible » veut dire trop loin de la borne.',
  schema: () => flow([['🗣️', '« Tout le temps »', ''], ['🔍', 'Le nom du PC', ''], ['🔢', 'Un nombre', 'et une cause']], -1),
  kid: () => 'Une personne dit que son Wi-Fi « coupe tout le temps ». On cherche son appareil dans le journal et on compte les déconnexions, avec leurs heures. On obtient des faits. Un signal faible à chaque coupure montre qu’elle est trop loin de la borne.',
  compare: () => [
    ['🔍', 'La recherche', 'Par nom d’appareil ou adresse MAC.'],
    ['🔢', 'Compter', '« 6 coupures ce matin » au lieu de « tout le temps ».'],
    ['📶', 'Signal faible', 'Vers -75 dBm et en dessous, la connexion devient mauvaise.'],
  ],
  paths: () => paths('uf', ['Insights : System Log', 'Search : le nom du PC', '🔍', 'toucher une ligne']),
  sim(v, S) { const hs = ['08:20', '08:48', '09:15', '09:33', '09:51'].slice(0, v.n); return supSim(S, { uf: uf(hs.map((t) => L(`22/12 ${t}`, 'Clients', 'Medium', v.h, 'Client disconnected (weak signal).', 'Signal -84 dBm : très faible. Le PC est trop loin de la borne, ou derrière un mur épais.'))), exs: [{ id: 'q', kind: 'ask', title: '🔢 Le compte', questions: [{ q: `Combien de déconnexions pour ${v.h} ?`, a: [String(v.n)], ph: 'nombre', why: `${v.n}` }] }, { id: 'c', kind: 'choose', title: '📶 La cause', questions: [{ q: 'Toutes les lignes disent « weak signal » :', options: [{ t: 'Le PC est trop loin de la borne Wi-Fi.', ok: true }, { t: 'Le mot de passe du Wi-Fi est faux.', f: 'Il se connecte : le mot de passe est bon.' }, { t: 'Internet est coupé.', f: 'Seul ce PC est touché.' }] }] }] }); },
  objectives: [openUf(), logPage, evt((v) => `Cherche ${v.h} dans le journal.`, 'La case Search › le nom du PC › 🔍.', 'uf-log-filter', (e, v) => e.q.toLowerCase() === v.h.toLowerCase(), 'Le nom complet du PC, puis la loupe.'), exObj('q', 'Compte ses déconnexions.', (v) => `${v.n}`), exObj('c', 'Trouve la cause.', 'Trop loin de la borne')],
  lesson: () => ['Chercher un nom, une MAC, un port.', '« Tout le temps » → un nombre.', 'Weak signal : trop loin.'], flemme: () => 'Chercher l’appareil, compter, regarder le signal.',
});

const syslog = smission({
  id: 'sup-z6-syslog', zone: 6, n: 4, minutes: 11, title: 'Une copie du journal, ailleurs', words: ['syslog', 'journal'],
  variant: () => ({ ...v6(), ip: `192.168.10.${pick([20, 21, 22])}` }),
  ticket: (v) => tk(v, CAT, 'Garder les journaux un an', `La console UniFi ne garde que quelques semaines de journal, et un pirate pourrait l’effacer. Envoie une copie vers notre serveur de journaux : ${v.ip}, port 514.`, 'Activer l’envoi syslog.', 'Les traces sont à l’abri.'),
  intro: () => '🧭 Syslog : la façon standard d’envoyer ses journaux à un serveur, en général sur le port UDP 514. Tous les appareils (switchs, pare-feu, serveurs Linux) peuvent écrire au même endroit. Si un appareil brûle ou est piraté, ses traces restent ailleurs.',
  schema: () => flow([['🔀', 'Les appareils', 'écrivent'], ['📨', 'Syslog 514', ''], ['🗄️', 'Un seul serveur', 'garde tout']], -1),
  kid: () => 'Syslog est une façon d’envoyer une copie des journaux vers un serveur. Si un appareil tombe en panne ou redémarre, son journal local peut être perdu. La copie reste. Un pirate qui efface ses traces sur l’appareil n’efface pas la copie.',
  compare: () => [
    ['📜', 'Le journal local', 'Petit, et parfois effacé au redémarrage.'],
    ['🖥️', 'Serveur syslog', 'Reçoit les journaux de tous les appareils, souvent sur le port UDP 514.'],
    ['🕵️', 'Le pirate', 'Il peut effacer le journal local, pas la copie.'],
  ],
  paths: () => paths('uf', ['⚙ Settings › Control Plane', 'Activity Logging (Syslog)', 'cocher · adresse · 514', 'Apply Syslog']),
  sim(v, S) { return supSim(S, { uf: uf([]) }); },
  objectives: [openUf(), evt('Dans UniFi : Settings › Control Plane.', '⚙ Settings › Control Plane.', 'uf-settings', (e) => e.page === 'control'), evt((v) => `Active l’envoi vers ${v.ip}, port 514.`, 'Send to Syslog server › l’adresse › 514 › Apply Syslog.', 'uf-syslog-save', (e, v) => e.ok && e.on && e.host === v.ip && e.port === 514, 'La case « Send to Syslog server » doit être cochée.')],
  lesson: () => ['Syslog : envoyer ses journaux.', 'Port UDP 514.', 'Une copie hors d’atteinte.'], flemme: () => 'Envoyer les journaux ailleurs : syslog.',
});

const frise = smission({
  id: 'sup-z6-frise', zone: 6, n: 5, minutes: 12, title: 'Remettre l’histoire dans l’ordre', words: ['horodatage', 'correlation'],
  variant: () => ({ ...v6(), d: pick([2, 3, 4]) }),
  ticket: () => tk(null, CAT, 'Que s’est-il passé à 10 h ?', 'À 10 h, les téléphones se sont tus et le Wi-Fi est tombé. Lis le journal, remets les quatre évènements dans l’ordre, et trouve le premier : c’est la cause.', 'Construire la frise d’un incident.', 'La cause est la première ligne.'),
  intro: () => '🧭 Le journal affiche le plus récent EN HAUT. Pour comprendre une panne, on lit de bas en haut : la première chose arrivée est souvent la cause, les autres sont les conséquences. Il faut que tous les appareils soient à la même heure (NTP), sinon l’histoire est mélangée.',
  schema: () => flow([['1️⃣', 'La cause', 'en bas'], ['2️⃣', 'Conséquence', ''], ['3️⃣', 'Conséquence', 'en haut']], -1),
  kid: () => 'Une panne provoque souvent plusieurs alertes. On les remet dans l’ordre des heures : la première est en général la cause, les autres sont les conséquences. Il faut que tous les appareils soient à la même heure. C’est le rôle de NTP, le service de mise à l’heure.',
  compare: () => [
    ['1️⃣', 'Le premier événement', 'La cause probable.'],
    ['➡️', 'Les autres', 'Les conséquences.'],
    ['🕐', 'NTP', 'Met tous les appareils à la même heure.'],
  ],
  paths: () => paths('uf', ['Insights : System Log', 'lire de bas en haut']),
  sim(v, S) { const m = (n) => `22/12 10:0${n}`; return supSim(S, { uf: uf([L(m(0), 'Devices', 'High', 'SW-Bureau', 'PoE budget exceeded.', 'Le switch n’a plus assez de courant : quelqu’un vient de brancher un appareil gourmand (port 18).'), L(m(1), 'Devices', 'High', 'SW-Bureau', 'PoE power off on ports 5-9.', 'Le switch coupe des ports pour se protéger.'), L(m(2), 'Devices', 'High', 'AP-Accueil', 'Device disconnected.', 'La borne n’a plus de courant.'), L(m(2 + v.d), 'Clients', 'Medium', 'TEL-ACCUEIL', 'Client disconnected.', 'Le téléphone cherchait encore la borne.')]), exs: [
    { id: 'q', kind: 'order', title: '🁢 La frise, du premier au dernier', items: ['Le switch manque de courant (PoE budget)', 'Le switch coupe des ports', 'La borne AP-Accueil s’éteint', 'Le téléphone de l’accueil se déconnecte'] },
    { id: 'c', kind: 'choose', title: '🎯 La cause', questions: [{ q: 'Que répare-t-on ?', options: [{ t: 'Le manque de courant : débrancher l’appareil gourmand ou prendre un plus gros switch.', ok: true }, { t: 'La borne Wi-Fi : la remplacer.', f: 'Elle marche : c’est un domino tombé à cause d’un autre.' }, { t: 'Le téléphone.', f: 'C’est le dernier domino.' }] }] }] }); },
  objectives: [openUf(), logPage, evt('Ouvre la toute première ligne de l’incident.', 'La ligne la plus ancienne de 10 h : « PoE budget exceeded ».', 'uf-log-open', (e) => /PoE budget/.test(e.msg), 'Le plus ancien est en bas. Cherche 10:00.'), exObj('q', 'Remets la frise dans l’ordre.', 'Courant › ports › borne › téléphone'), exObj('c', 'Que répare-t-on ?', 'Le manque de courant')],
  lesson: () => ['Lire de bas en haut.', 'La première ligne = souvent la cause.', 'La même heure partout (NTP).'], flemme: () => 'Trier par heure, regarder la première ligne.',
});

const boss = smission({
  id: 'sup-z6-boss', zone: 6, n: 6, minutes: 15, boss: true, title: '👑 Qui a coupé quoi ?', words: ['journal', 'correlation', 'syslog'],
  variant: () => { const p = pick(['nadia.colin', 'marc.aubry', 'sam.durand']); return { ...v6(), w: p, t: pick(['17:52', '17:58', '18:04']), ip: '192.168.10.20' }; },
  ticket: (v) => tk(v, CAT, 'Le Wi-Fi invités a disparu', `Depuis hier soir, les visiteurs n’ont plus de Wi-Fi. Personne ne dit avoir touché quoi que ce soit. Filtre l’activité des administrateurs, trouve qui, quand, puis active la copie des journaux vers ${v.ip}, port 514.`, 'Enquête, puis copie des journaux.', 'On sait ce qui s’est passé, sans accuser.'),
  intro: () => '🧭 Boss ! « Admin Activity » note chaque réglage changé, avec le compte. Le but n’est pas de punir : c’est de comprendre et de réparer vite. Un journal ne ment pas, mais un compte peut être utilisé par quelqu’un d’autre : on demande avant d’accuser.',
  schema: () => flow([['🔎', 'Admin Activity', ''], ['👤', 'Qui, quand', ''], ['🗄️', 'Syslog', 'garder la preuve']], -1),
  kid: () => 'Un réglage a changé et une partie du réseau est coupée. Le journal des administrateurs dit quel compte a fait quoi, et quand. On demande à la personne avant d’accuser : c’était peut-être prévu. On remet le réglage et on garde une copie des journaux.',
  compare: () => [
    ['📜', 'Admin Activity', 'Les changements faits par les administrateurs.'],
    ['💬', 'Demander', 'La personne connaît souvent la raison.'],
    ['🖥️', 'Syslog', 'La copie des journaux sur un serveur.'],
  ],
  paths: () => paths('uf', ['Insights › Admin Activity', 'la ligne « Invités »', '⚙ Settings › Control Plane › Syslog']),
  sim(v, S) { return supSim(S, { uf: uf([L(`21/12 ${v.t}`, 'Admin', 'Medium', 'Admin', `WiFi "Invités" disabled by ${v.w}`, 'Réglage changé depuis la console : Settings › WiFi.'), L('21/12 16:20', 'Admin', 'Low', 'Admin', 'WiFi "Bureau" password viewed by sam.durand'), L('20/12 11:05', 'Admin', 'Low', 'Admin', 'Backup downloaded by nadia.colin'), L('21/12 18:30', 'Clients', 'Medium', 'TEL-VISITEUR', 'Client disconnected.')]), exs: [{ id: 'q', kind: 'ask', title: '🔎 Le résultat', questions: [{ q: 'Quel compte a désactivé le Wi-Fi « Invités » ?', a: [v.w, v.w.replace('.', ' ')], ph: 'prenom.nom', why: v.w }, { q: 'À quelle heure (hh:mm) ?', a: [v.t, v.t.replace(':', 'h')], ph: 'hh:mm', why: v.t }] }, { id: 'c', kind: 'choose', title: '🙂 Et maintenant ?', questions: [{ q: 'Que fais-tu de ce nom ?', options: [{ t: 'Je lui demande ce qui s’est passé.', ok: true }, { t: 'Je l’accuse devant toute l’équipe.', f: 'Son compte a peut-être servi à quelqu’un d’autre, ou il y avait une bonne raison.' }] }] }] }); },
  objectives: [openUf(), logPage, evt('Filtre l’activité des administrateurs.', 'Onglet « Admin Activity ».', 'uf-log-filter', (e) => e.cat === 'Admin'), exObj('q', 'Note le compte et l’heure.', (v) => `${v.w} · ${v.t}`), exObj('c', 'Que fais-tu de ce nom ?', 'Je lui demande'), evt((v) => `Active la copie des journaux vers ${v.ip}, port 514.`, '⚙ Settings › Control Plane › Syslog › Apply Syslog.', 'uf-syslog-save', (e, v) => e.ok && e.on && e.host === v.ip && e.port === 514)],
  lesson: () => ['Admin Activity : qui a changé quoi.', 'Demander avant d’accuser.', 'Une copie ailleurs.'], flemme: () => 'Admin Activity : qui, quoi, quand. Puis demander.',
});
export const SUP_Z6 = [ligne, filtrer, chercher, syslog, frise, boss];
