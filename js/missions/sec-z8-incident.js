// Île Sécurité · Zone 8 · Réagir à un incident : le plan, combien de postes touchés, couper le serveur du pirate,
// le cahier de bord, rouvrir proprement, et le boss « le vendredi 17 h ». Outils : SentinelOne + UniFi.
import { pick, flow, exObj, smission, secSim, s1Model, ufModel, alert, openSite, evt, state, tk, paths, somePeople, fwVerdict, sha1 } from './sec-common.js';

const CAT = 'Réagir à un incident';
const C2 = ['203.0.113.77', '203.0.113.154', '198.51.100.92', '203.0.113.219'];
const v6 = () => { const people = somePeople(6); return { people, who: people[0], who2: people[1], who3: people[2], c2: pick(C2) }; };
const hostOf = (M, login) => M.agents.find((a) => a.user === login).name;
const worm = (u, c2) => ['explorer.exe', `└ C:\\Users\\${u}\\Downloads\\maj_lecteur_pdf.exe`, `   └ connexion vers ${c2}:443 (serveur inconnu, toutes les 60 s)`, '   └ copie vers \\\\SRV-FIC01\\Commun\\outils\\maj_lecteur_pdf.exe'];
const ransom = (u, c2) => ['explorer.exe', `└ C:\\Users\\${u}\\Downloads\\scan_facture.pdf.exe`, `   └ connexion vers ${c2}:443 (réception de la clé)`, '   └ fichiers renommés en .crypt', '   └ LISEZ-MOI.txt sur le bureau'];
const resolvedTP = (a) => a.verdict === 'True positive' && a.incident === 'Resolved';
const PCX = '192.168.10.123';

// ========== 1. Le plan ==========
const plan = smission({
  id: 'sec-z8-plan', zone: 8, n: 1, minutes: 9,
  title: 'Le plan d’urgence',
  words: ['planincident'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Exercice : le plan de réponse', 'La direction veut être sûre que l’équipe sait quoi faire le jour d’une attaque. Remets les étapes du plan dans l’ordre, puis ouvre la liste des alertes de SentinelOne, là où tout commence.', 'Les 5 étapes, dans l’ordre.', 'Le plan est su par cœur.'),
  intro: () => '🧭 Un incident de sécurité se gère avec un plan, toujours le même : 1) Identifier (quoi ? quels postes ? depuis quand ?) ; 2) Contenir (isoler pour que ça ne s’étende pas) ; 3) Éradiquer (supprimer la menace, bloquer son fichier et son serveur) ; 4) Restaurer (remettre les fichiers, reconnecter) ; 5) Tirer les leçons (rapport, ce qu’on change). Pendant tout ce temps : on note chaque action avec l’heure.',
  schema: () => flow([['🔎', 'Identifier', ''], ['🔌', 'Contenir', ''], ['🧹', 'Éradiquer', ''], ['⏪', 'Restaurer', ''], ['📝', 'Leçons', '']], -1),
  kid: () => 'Face à une attaque, on suit toujours les mêmes étapes : identifier, contenir, éradiquer, rétablir, puis tirer les leçons. Contenir vient avant nettoyer. Sinon, la menace passe sur un autre PC pendant qu’on répare le premier.',
  compare: () => [
    ['🔎', 'Identifier', 'Que se passe-t-il, sur quels PC ?'],
    ['🔌', 'Contenir', 'Isoler du réseau.'],
    ['🧹', 'Éradiquer', 'Supprimer la menace, puis rétablir le service.'],
  ],
  paths: () => paths('s1', ['Alerts']),
  sim(v, S) { return secSim(S, { s1: s1Model(v), exs: [{ id: 'q', kind: 'order', title: '🚨 Le plan, dans l’ordre', items: ['Identifier (quoi, où, depuis quand)', 'Contenir (isoler les postes)', 'Éradiquer (supprimer, bloquer)', 'Restaurer (fichiers, reconnexion)', 'Tirer les leçons (rapport)'] }, { id: 'q2', kind: 'choose', title: '📝 Pendant ce temps…', questions: [{ q: 'Que fait-on tout au long de l’incident ?', options: [{ t: 'On note chaque action avec l’heure.', ok: true }, { t: 'On attend la fin pour écrire de mémoire.', f: 'De mémoire, on oublie et on se trompe d’heure.' }, { t: 'Rien : seul le résultat compte.', f: 'Le rapport sert à comprendre et à prouver ce qui a été fait.' }] }] }] }); },
  objectives: [exObj('q', 'Range le plan.', 'Identifier › Contenir › Éradiquer › Restaurer › Leçons'), exObj('q2', 'Pendant l’incident ?', 'Noter chaque action avec l’heure'), openSite('s1', 'alerts')],
  lesson: () => ['Identifier, contenir, éradiquer, restaurer, leçons.', 'Toujours dans cet ordre.', 'Noter chaque action.'],
  flemme: () => 'Identifier, contenir, éradiquer, rétablir, apprendre.',
});

// ========== 2. Combien de postes ? ==========
const perimetre = smission({
  id: 'sec-z8-perimetre', zone: 8, n: 2, minutes: 11,
  title: 'Combien de postes touchés ?',
  words: ['blocklist'],
  variant: () => ({ ...v6(), n: pick([2, 3]) }),
  ticket: (v) => tk(v, CAT, 'Le même fichier sur plusieurs PC ?', 'Un fichier « maj_lecteur_pdf.exe » a été détecté ce matin. Combien de postes sont touchés ? Filtre les alertes pour compter, puis bloque ce fichier partout dans notre compte.', 'Filtrer, compter, Blocklist Account.', 'On connaît l’étendue, le fichier est bloqué.'),
  intro: () => '🧭 Identifier, c’est mesurer l’étendue : un seul poste, ou plusieurs ? Dans Alerts, le filtre en haut garde les alertes qui contiennent un mot (nom du fichier, poste…). Même nom ET même hash = le même fichier. Ensuite on l’empêche de revenir : Add to Blocklist, scope Account.',
  schema: () => flow([['🔎', 'Filtrer', 'le nom du fichier'], ['🔢', 'Compter', 'les postes'], ['📜', 'Blocklist', 'Account']], -1),
  kid: () => 'Une menace trouvée sur un PC est souvent sur d’autres. On filtre les alertes par hash pour trouver tous les PC touchés. Si on n’en traite qu’un, l’attaque reprend depuis les autres. On bloque ensuite ce fichier partout.',
  compare: () => [
    ['🔎', 'Filtre', 'Le même hash, sur toute la console.'],
    ['🔢', 'Étendue', 'Le nombre de PC touchés.'],
    ['📜', 'Blocklist', 'Empêche ce fichier de s’exécuter ailleurs.'],
  ],
  paths: () => paths('s1', ['Alerts', 'Filtrer : maj_lecteur_pdf', 'Compter', 'Add to Blocklist › Account']),
  sim(v, S) {
    const h = sha1();
    const M = s1Model(v, { setup: (m) => {
      v.people.slice(0, v.n).forEach((p) => m.alerts.push(alert({ name: 'maj_lecteur_pdf.exe', hash: h, agent: hostOf(m, p.login), user: p.login, path: `C:\\Users\\${p.login}\\Downloads\\maj_lecteur_pdf.exe`, story: worm(p.login, v.c2), done: ['kill', 'quarantine'] })));
      m.alerts.push(alert({ name: 'Facture_impayee.pdf.exe', agent: hostOf(m, v.people[4].login), user: v.people[4].login, path: 'C:\\Users\\…\\Downloads\\Facture_impayee.pdf.exe', engine: 'Static AI', executed: false, done: ['kill', 'quarantine'], verdict: 'True positive', incident: 'Resolved' }));
    } });
    v.hash = h;
    return secSim(S, { s1: M, exs: [{ id: 'q', kind: 'ask', title: '🔢 L’étendue', questions: [{ q: 'Nombre de postes touchés par maj_lecteur_pdf.exe :', a: [String(v.n)], ph: 'nombre', why: String(v.n) }] }] });
  },
  objectives: [openSite('s1', 'alerts'), exObj('q', 'Combien de postes ?', (v) => String(v.n)), state('Bloque ce fichier pour tout le compte.', 'Une des alertes › Add to Blocklist › Scope : Account › Save.', (st, v) => st.M.blocklist.some((b) => b.hash === v.hash && b.scope === 'Account'))],
  lesson: () => ['Mesurer l’étendue d’abord.', 'Même hash = même fichier.', 'Blocklist pour tout le compte.'],
  flemme: () => 'Même hash : combien de PC ?',
});

// ========== 3. Le serveur du pirate ==========
const c2 = smission({
  id: 'sec-z8-c2', zone: 8, n: 3, minutes: 12,
  title: 'Couper la ligne du pirate',
  words: ['c2', 'parefeuuf'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Le virus téléphone à la maison', `La Storyline de l’alerte du PC de ${v.who.full} montre que le programme contactait un serveur sur Internet toutes les 60 secondes. Trouve son adresse dans SentinelOne, puis bloque-la sur la passerelle UniFi pour TOUT le bureau.`, 'Lire la Storyline, règle Block vers l’IP.', 'Plus aucun PC ne peut joindre ce serveur.'),
  intro: () => '🧭 Beaucoup de virus obéissent à un serveur de commande (C2) sur Internet : ils l’appellent régulièrement pour recevoir des ordres. Son adresse apparaît dans la Storyline (« connexion vers … »). On la bloque sur la passerelle, pour tout le bureau d’un coup : Policy Table › Firewall › Block › Source : Any › Destination : IP Address (celle du C2). Même si un autre PC est infecté sans le savoir, il ne pourra plus recevoir d’ordres.',
  schema: () => flow([['🦠', 'Virus', 'sur le PC'], ['📞', 'Appelle', 'le C2'], ['⛔', 'Passerelle', 'Block → IP du C2']], -1),
  kid: () => 'Un programme malveillant contacte souvent un serveur du pirate pour recevoir des ordres. On appelle ce serveur C2, pour commande et contrôle. Des connexions régulières vers une même adresse inconnue sont un indice. On bloque cette adresse sur le pare-feu du bureau, pour tous les PC.',
  compare: () => [
    ['📡', 'C2', 'Le serveur du pirate, sur Internet.'],
    ['⏱️', 'Connexion régulière', 'Toutes les 60 secondes vers la même adresse.'],
    ['⛔', 'Block destination', 'Une règle du pare-feu qui bloque cette adresse.'],
  ],
  paths: (v) => [{ goal: 'Lire l’adresse du C2', clic: ['Edge › ★ SentinelOne', 'Alerts › l’alerte', 'Storyline'], raccourci: ['⊞ Windows + R', 'https://entreprise.sentinelone.example/#/alerts', 'L’alerte › Storyline'] }, { goal: 'Le bloquer', clic: ['Edge › ★ UniFi Network', 'Settings › Policy Table', `Firewall · Block · Any → ${v.c2}`], raccourci: ['⊞ Windows + R', 'https://192.168.10.1', `Settings › Policy Table › Firewall · Block · Any → ${v.c2}`] }],
  sim(v, S) {
    const M = s1Model(v, { setup: (m) => { m.alerts.push(alert({ name: 'maj_lecteur_pdf.exe', agent: hostOf(m, v.who.login), user: v.who.login, path: `C:\\Users\\${v.who.login}\\Downloads\\maj_lecteur_pdf.exe`, story: worm(v.who.login, v.c2), done: ['kill', 'quarantine', 'remediate'] })); } });
    return secSim(S, { s1: M, uf: ufModel(), exs: [{ id: 'q', kind: 'ask', title: '📡 Le C2', questions: [{ q: 'Adresse IP du serveur contacté :', a: [v.c2], ph: '203.0.113.x', why: v.c2 }] }] });
  },
  objectives: [openSite('s1', 'alerts'), evt('Lis la Storyline de l’alerte.', 'Alerte › Storyline.', 's1-story', () => true), exObj('q', 'Note l’adresse du serveur.', (v) => v.c2), openSite('uf', null, 'Puis : '),
    state((v) => `Bloque tout trafic vers ${v.c2}, depuis tout le bureau.`, (v) => `Policy Table › Create New Policy › Firewall › Block › Source : Any › Destination : IP Address ${v.c2}.`, (st, v) => fwVerdict(st.uf, PCX, v.c2).action === 'Block' && fwVerdict(st.uf, '192.168.20.15', v.c2).action === 'Block' && fwVerdict(st.uf, PCX, '203.0.113.80').action === 'Allow', 'Source : Any (tous les réseaux). Destination : IP Address… puis l’adresse.')],
  lesson: () => ['Le C2 est dans la Storyline.', 'Bloquer à la passerelle : tout le bureau.', 'Source Any, destination l’IP.'],
  flemme: () => 'Trouver l’adresse, la bloquer pour tout le bureau.',
});

// ========== 4. Le cahier de bord ==========
const journal = smission({
  id: 'sec-z8-journal', zone: 8, n: 4, minutes: 10,
  title: 'Le cahier de bord',
  words: ['rapportincident'],
  variant: () => ({ ...v6(), hh: pick(['08:47', '08:52', '09:03', '09:11']) }),
  ticket: (v) => tk(v, CAT, 'Rapport d’incident à rédiger', `Pour le rapport d’hier (PC de ${v.who.full}), la direction veut l’heure exacte à laquelle le poste a été isolé du réseau. Trouve-la dans le journal de la console, et choisis ce qui doit figurer dans le rapport.`, 'Activity, puis le contenu du rapport.', 'Le rapport est précis.'),
  intro: () => '🧭 La console garde la trace de chaque action (Activity) : qui a fait quoi, à quelle heure. C’est la base du rapport d’incident : ce qui s’est passé, quand, quels postes, chaque action avec son heure, la cause (ex. un mail piégé), et ce qu’on change pour que ça ne recommence pas (formation, règle, réglage).',
  schema: () => flow([['📜', 'Activity', 'les heures'], ['🧩', 'Cause', 'd’où ça vient'], ['🛠️', 'Actions', 'heure par heure'], ['🔁', 'Leçons', 'ce qu’on change']], -1),
  kid: () => 'Pendant un incident, on note chaque action avec son heure. Ce compte rendu sert à l’assurance, à la direction et parfois à la CNIL, l’autorité qui protège les données personnelles. Il faut la prévenir sous 72 heures si une fuite de données présente un risque. Sans notes, on ne peut plus reconstituer les faits.',
  compare: () => [
    ['📜', 'Activity', 'Le journal de la console : qui a fait quoi.'],
    ['🕒', 'Heure exacte', 'À relever pour chaque étape.'],
    ['🔁', 'Leçons', 'Ce qu’on change pour que cela n’arrive plus.'],
  ],
  paths: () => paths('s1', ['Activity', 'Lire les lignes « Disconnect »']),
  sim(v, S) {
    const host = v.who.host;
    const M = s1Model(v, { setup: (m) => { m.activity = [`10:26 · Incident Resolved · maj_lecteur_pdf.exe`, `10:24 · Reconnect to network · ${host}`, `10:05 · Full Disk Scan · ${host}`, `09:31 · Blocklist · maj_lecteur_pdf.exe (Account · Entreprise)`, `09:18 · Remediate · maj_lecteur_pdf.exe sur ${host}`, `${v.hh} · Disconnect from network · ${host}`, `08:41 · Alerte reçue · maj_lecteur_pdf.exe sur ${host}`]; } });
    return secSim(S, { s1: M, exs: [{ id: 'q', kind: 'ask', title: '🕒 L’heure', questions: [{ q: 'Heure de l’isolement du poste (hh:mm) :', a: [v.hh, v.hh.replace(':', 'h')], ph: 'hh:mm', why: v.hh }] }, { id: 'q2', kind: 'choose', title: '📝 Le rapport', questions: [{ q: 'Que doit contenir le rapport ?', options: [{ t: 'Quoi, quand, quels postes, chaque action avec l’heure, la cause, et ce qu’on change.', ok: true }, { t: 'Juste « c’est réglé ».', f: 'La direction et l’assurance veulent le détail.' }, { t: 'Le nom de l’utilisateur fautif en gros.', f: 'On cherche la cause pour s’améliorer, pas un coupable.' }] }] }] });
  },
  objectives: [openSite('s1', 'activity'), evt('Ouvre le journal (Activity).', 'Menu de gauche › Activity.', 's1-page', (e) => e.page === 'activity'), exObj('q', 'Note l’heure d’isolement.', (v) => v.hh), exObj('q2', 'Le contenu du rapport ?', 'Quoi, quand, postes, actions, cause, leçons')],
  lesson: () => ['Activity = les heures exactes.', 'Cause + actions + leçons.', 'Pas de chasse au coupable.'],
  flemme: () => 'Heure + action + personne.',
});

// ========== 5. Rouvrir ==========
const retour = smission({
  id: 'sec-z8-retour', zone: 8, n: 5, minutes: 10,
  title: 'Rouvrir la boutique',
  words: ['isolement', 'verdict'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Rendre son PC à l’utilisateur', `Le PC de ${v.who.full} est isolé depuis hier, la menace a été supprimée. Avant de le rendre : fais une analyse complète pour vérifier qu’il ne reste rien, clôture l’incident, puis reconnecte-le.`, 'Scan, Resolved, Reconnect.', 'Le PC est rendu, propre.'),
  intro: () => '🧭 On ne reconnecte pas un poste juste parce que l’alerte dit « mitigated » : on vérifie d’abord qu’il ne reste rien (une analyse complète, un coup d’œil aux tâches planifiées et aux fichiers voisins). Ensuite : incident « Resolved » (verdict déjà posé), et seulement alors : Reconnect.',
  schema: () => flow([['🔍', 'Initiate Scan', 'vérifier'], ['✅', 'Resolved', 'clore'], ['🔙', 'Reconnect', 'en dernier']], -1),
  kid: () => 'On ne reconnecte pas un PC juste parce que l’alerte est fermée. On lance d’abord une analyse complète pour vérifier qu’il ne reste rien. Ensuite, on clôt l’incident et on rend le réseau. Reconnecter trop tôt peut relancer l’attaque.',
  compare: () => [
    ['🔍', 'Analyse complète', 'Elle doit finir sans rien trouver.'],
    ['✅', 'Resolved', 'L’incident est clos, avec un verdict.'],
    ['🔗', 'Reconnect', 'Le PC retrouve le réseau, en dernier.'],
  ],
  paths: (v) => paths('s1', [`Endpoints › ${v.who.login} › Actions › Initiate Scan`, 'Alerts › l’alerte › Resolved', 'Reconnect to network']),
  sim(v, S) { return secSim(S, { s1: s1Model(v, { setup: (m) => { const h = hostOf(m, v.who.login); m.agents.find((a) => a.name === h).net = 'disconnected'; m.alerts.push(alert({ name: 'maj_lecteur_pdf.exe', agent: h, user: v.who.login, path: `C:\\Users\\${v.who.login}\\Downloads\\maj_lecteur_pdf.exe`, story: worm(v.who.login, v.c2), done: ['kill', 'quarantine', 'remediate'], verdict: 'True positive', incident: 'In progress' })); } }) }); },
  objectives: [openSite('s1', 'endpoints'), evt((v) => `Lance une analyse complète du PC de ${v.who.full}.`, 'Endpoints › son PC › Actions › Initiate Scan.', 's1-agent-act', (e, v) => e.action === 'scan' && e.name === v.who.host),
    state('Clôture l’incident.', 'Alerts › l’alerte › Incident status : Resolved.', (st) => st.M.alerts[0].incident === 'Resolved'),
    evt('Reconnecte le poste, en dernier.', 'Reconnect to network.', 's1-net', (e, v, st) => e.ok && e.action === 'reconnect' && st.M.alerts[0].incident === 'Resolved' && st.M.agents.find((a) => a.name === v.who.host).scan === 'running', 'Après l’analyse et la clôture.')],
  lesson: () => ['Vérifier avant de reconnecter.', 'Resolved.', 'Reconnect en dernier.'],
  flemme: () => 'Analyser, clore, reconnecter.',
});

// ========== 6. Boss ==========
const boss = smission({
  id: 'sec-z8-boss', zone: 8, n: 6, minutes: 18, boss: true,
  title: '👑 Le vendredi 17 h',
  words: ['rancongiciel', 'c2', 'planincident'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'RANÇONGICIEL sur deux postes !', `Vendredi 17 h : les PC de ${v.who.full} et ${v.who2.full} chiffrent leurs fichiers. Applique le plan : 1) isole les deux ; 2) restaure leurs fichiers ; 3) bloque le fichier pour tout le compte ; 4) coupe le serveur du pirate sur la passerelle (son adresse est dans la Storyline) ; 5) clôture les deux alertes ; 6) rends les deux PC (reconnectés).`, 'Le plan complet, sur deux postes.', 'Les fichiers sont revenus, le pirate est coupé.'),
  intro: () => '🧭 Boss final de l’île ! Un rançongiciel sur deux postes. Garde ton calme et suis le plan : contenir (les deux), éradiquer et restaurer (Rollback, Blocklist, blocage du C2), clôturer, puis reconnecter. Et on ne paie jamais.',
  schema: () => flow([['🔌', 'Contenir', '2 postes'], ['⏪', 'Rollback', '2 postes'], ['📜', 'Blocklist', 'Account'], ['⛔', 'C2', 'UniFi'], ['✅', 'Clore', 'puis reconnecter']], -1),
  kid: () => 'Deux PC sont touchés par la même attaque. On les isole tous les deux, on bloque le serveur du pirate, on répare, on note tout, puis on reconnecte. L’ordre compte : isoler d’abord, reconnecter en dernier.',
  compare: () => [
    ['🔌', 'Disconnect ×2', 'Les deux PC, avant toute réparation.'],
    ['⛔', 'Bloquer le C2', 'Coupe le contact avec le pirate pour tout le bureau.'],
    ['⏪', 'Rollback', 'Remet les fichiers chiffrés comme avant.'],
  ],
  paths: (v) => [{ goal: 'Traiter dans SentinelOne', clic: ['Edge › ★ SentinelOne', 'Chaque alerte : Disconnect › Rollback', 'Add to Blocklist (Account)', 'True positive › Resolved', 'Reconnect'], raccourci: ['⊞ Windows + R', 'https://entreprise.sentinelone.example/#/alerts', 'Chaque alerte : Disconnect › Rollback › Blocklist › Resolved › Reconnect'] }, { goal: 'Couper le C2', clic: ['Edge › ★ UniFi Network', `Policy Table › Firewall · Block · Any → ${v.c2}`], raccourci: ['⊞ Windows + R', 'https://192.168.10.1', `Policy Table › Firewall · Block · Any → ${v.c2}`] }],
  sim(v, S) {
    const h = sha1();
    const M = s1Model(v, { setup: (m) => { [v.who, v.who2].forEach((p) => m.alerts.push(alert({ name: 'scan_facture.pdf.exe', hash: h, agent: hostOf(m, p.login), user: p.login, path: `C:\\Users\\${p.login}\\Downloads\\scan_facture.pdf.exe`, story: ransom(p.login, v.c2), done: ['kill'] }))); } });
    v.hash = h;
    return secSim(S, { s1: M, uf: ufModel() });
  },
  objectives: [openSite('s1', 'alerts'),
    state('Isole les deux postes.', 'Chaque alerte › Disconnect from network.', (st) => st.M.alerts.every((a) => st.M.agents.find((x) => x.name === a.agent).net === 'disconnected' || st.M.activity.some((l) => l.includes(`Disconnect from network · ${a.agent}`)))),
    state('Restaure les fichiers des deux postes.', 'Chaque alerte › Rollback.', (st) => st.M.alerts.every((a) => a.done.has('rollback'))),
    state('Bloque le fichier pour tout le compte.', 'Add to Blocklist › Account.', (st, v) => st.M.blocklist.some((b) => b.hash === v.hash && b.scope === 'Account')),
    state('Coupe le serveur du pirate sur la passerelle.', (v) => `UniFi › Policy Table › Firewall › Block › Any → ${v.c2}.`, (st, v) => fwVerdict(st.uf, PCX, v.c2).action === 'Block' && fwVerdict(st.uf, PCX, '203.0.113.80').action === 'Allow', 'L’adresse est dans la Storyline (« connexion vers … »).'),
    state('Clôture les deux alertes (True positive, Resolved).', 'Analyst verdict › Incident status.', (st) => st.M.alerts.every(resolvedTP)),
    state('Reconnecte les deux postes, en dernier.', 'Reconnect to network sur chacun.', (st) => st.M.alerts.every((a) => resolvedTP(a) && a.done.has('rollback') && st.M.agents.find((x) => x.name === a.agent).net === 'connected' && st.M.activity.some((l) => l.includes(`Reconnect to network · ${a.agent}`))))],
  lesson: () => ['Contenir, éradiquer, restaurer.', 'Bloquer le fichier ET le C2.', 'Clore, reconnecter, noter.'],
  flemme: () => 'Isoler, bloquer, réparer, vérifier, reconnecter.',
});

export const SEC_Z8 = [plan, perimetre, c2, journal, retour, boss];
