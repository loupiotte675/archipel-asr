// Île Sécurité · Zone 5 · Traiter une menace : lire l'alerte, le cas « arrêté à la porte », isoler puis réparer,
// la blocklist, le rollback d'un rançongiciel, et le boss « le lundi matin ». Outil : console SentinelOne.
import { pick, flow, exObj, smission, secSim, s1Model, alert, openSite, evt, state, tk, paths, somePeople, mitigated } from './sec-common.js';

const CAT = 'Traiter une menace';
const v6 = () => { const people = somePeople(6); return { people, who: people[0], who2: people[1] }; };
const hostOf = (M, login) => M.agents.find((a) => a.user === login).name;
const story = {
  macro: (u) => ['OUTLOOK.EXE', '└ WINWORD.EXE  « Facture_decembre.docm »', '   └ powershell.exe -nop -w hidden -enc JABjAGwAaQBlAG4A…', `      └ C:\\Users\\${u}\\AppData\\Roaming\\svch0st.exe`, '         └ connexion vers 203.0.113.77:443'],
  dl: (u) => ['msedge.exe', `└ C:\\Users\\${u}\\Downloads\\Facture_impayee.pdf.exe  (bloqué avant exécution)`],
  worm: (u) => ['explorer.exe', `└ C:\\Users\\${u}\\Downloads\\outil_compta_2027.exe`, '   └ cmd.exe /c net view', '      └ connexions SMB vers 192.168.10.101 … 192.168.10.140 (balayage du réseau)'],
  ransom: (u) => ['explorer.exe', `└ C:\\Users\\${u}\\Downloads\\scan_0412.pdf.exe`, '   └ vssadmin.exe delete shadows /all /quiet  (tentative bloquée)', '   └ 1 284 fichiers renommés en .lockd', '   └ LISEZ-MOI_RESTAURATION.txt créé sur le bureau'],
};
const resolvedTP = (st, id) => { const a = st.M.alerts.find((x) => x.id === id); return a && a.verdict === 'True positive' && a.incident === 'Resolved'; };
const al0 = (st) => st.M.alerts[0];

// ========== 1. Lire l'alerte ==========
const lire = smission({
  id: 'sec-z5-lire', zone: 5, n: 1, minutes: 10,
  title: 'Lire l’alerte comme un détective',
  words: ['storyline', 'hash'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Nouvelle alerte SentinelOne', `Une alerte est arrivée pour le PC de ${v.who.full}. Avant d’agir : ouvre-la, lis la Storyline, et dis-moi quel moteur l’a détectée et par quel programme tout a commencé.`, 'Lire l’alerte et la Storyline.', 'On comprend ce qui s’est passé.'),
  intro: () => '🧭 Une alerte se lit avant d’agir : le nom de la menace, le poste et l’utilisateur, le chemin du fichier, son hash (l’empreinte du fichier, 40 caractères), le moteur qui l’a vue (Static AI = détecté AVANT exécution ; Behavioral AI = il s’est EXÉCUTÉ, plus urgent), la confiance (Malicious / Suspicious) et la Storyline : la chaîne « qui a lancé quoi ». On y voit souvent l’origine : un mail, un téléchargement…',
  schema: () => flow([['📛', 'Nom', 'et confiance'], ['🧠', 'Moteur', 'statique ou comportemental'], ['🧵', 'Storyline', 'qui a lancé quoi'], ['🧬', 'Hash', 'l’empreinte']], -1),
  kid: () => 'Avant d’agir sur une alerte, on la lit : quel fichier, quel PC, quelle personne, à quelle heure. La Storyline montre quel programme a lancé quel autre. Le hash, c’est l’empreinte digitale d’un fichier : deux fichiers identiques ont le même. On peut le rechercher sur tous les PC.',
  compare: () => [
    ['🧵', 'Storyline', 'L’enchaînement des programmes : mail › document › script.'],
    ['🔢', 'Hash', 'Une suite de caractères calculée à partir du contenu (SHA1, SHA256).'],
    ['🧠', 'Behavioral AI', 'Le programme a été détecté pendant qu’il agissait : des dégâts sont possibles.'],
  ],
  paths: () => paths('s1', ['Alerts', 'L’alerte', 'Storyline']),
  sim(v, S) {
    const M = s1Model(v, { setup: (m) => { m.alerts.push(alert({ name: 'svch0st.exe', agent: hostOf(m, v.who.login), user: v.who.login, path: `C:\\Users\\${v.who.login}\\AppData\\Roaming\\svch0st.exe`, engine: 'Behavioral AI', executed: true, story: story.macro(v.who.login), done: ['kill', 'quarantine'] })); } });
    return secSim(S, { s1: M, exs: [{ id: 'q', kind: 'choose', title: '🔎 L’enquête', questions: [
      { q: 'Quel moteur a détecté la menace ?', options: [{ t: 'Behavioral AI : le programme s’est exécuté.', ok: true }, { t: 'Static AI : bloqué avant de démarrer.', f: 'Regarde le champ « Engine » de l’alerte.' }] },
      { q: 'Par quel programme tout a commencé (le haut de la Storyline) ?', options: [{ t: 'Outlook (un mail), puis Word (une pièce jointe avec macro).', ok: true }, { t: 'Edge (un téléchargement).', f: 'Le haut de la Storyline dit OUTLOOK.EXE.' }, { t: 'Une clé USB.', f: 'Lis la Storyline de haut en bas.' }] }] }] });
  },
  objectives: [openSite('s1', 'alerts'), evt('Ouvre l’alerte.', 'Alerts › clic sur l’alerte.', 's1-alert-open', () => true), evt('Déplie la Storyline.', 'Dans l’alerte : « Storyline ».', 's1-story', () => true), exObj('q', 'Réponds à l’enquête.', 'Behavioral AI · Outlook puis Word')],
  lesson: () => ['Lire avant d’agir.', 'Static = avant ; Behavioral = exécuté.', 'La Storyline montre l’origine.'],
  flemme: () => 'Qui, où, quand, puis l’origine dans la Storyline.',
});

// ========== 2. Arrêté à la porte ==========
const statique = smission({
  id: 'sec-z5-statique', zone: 5, n: 2, minutes: 10,
  title: 'Arrêté à la porte',
  words: ['mitigation', 'verdict'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Fichier bloqué au téléchargement', `${v.who.full} a téléchargé une « facture » et SentinelOne a réagi. Traite l’alerte jusqu’au bout : mets le fichier en cage, donne ton verdict et clôture l’incident.`, 'Quarantine, verdict, Resolved.', 'L’incident est clos.'),
  intro: () => '🧭 Les actions sur une menace, de la plus douce à la plus forte : Kill (arrêter ses processus) › Quarantine (enfermer le fichier, chiffré) › Remediate (supprimer et annuler ses modifications) › Rollback (restaurer les fichiers). Chacune inclut les précédentes. Ici, Static AI : le fichier n’a jamais démarré, Kill + Quarantine suffisent (Remediate n’a rien à annuler). Ensuite, on clôture : verdict (True positive = vraie menace) puis Incident status = Resolved (l’alerte disparaît aussi de NinjaOne).',
  schema: () => flow([['🔒', 'Quarantine', '(+ Kill)'], ['⚖️', 'Verdict', 'True positive'], ['✅', 'Resolved', 'clos']], -1),
  kid: () => 'Static AI veut dire que le fichier a été repéré avant de s’exécuter. Il n’a donc rien pu faire. On le laisse en quarantaine, on indique qu’il s’agit d’une vraie menace, et on ferme l’alerte. On cherche quand même d’où il venait.',
  compare: () => [
    ['✋', 'Kill', 'Arrête le programme.'],
    ['🔒', 'Quarantine', 'Isole le fichier.'],
    ['🧹', 'Remediate', 'Annule les changements faits par la menace. Ici, il n’y en a pas.'],
  ],
  paths: () => paths('s1', ['Alerts', 'L’alerte', 'Quarantine', 'Verdict : True positive', 'Incident status : Resolved']),
  sim(v, S) { return secSim(S, { s1: s1Model(v, { setup: (m) => { m.alerts.push(alert({ name: 'Facture_impayee.pdf.exe', agent: hostOf(m, v.who.login), user: v.who.login, path: `C:\\Users\\${v.who.login}\\Downloads\\Facture_impayee.pdf.exe`, engine: 'Static AI', executed: false, story: story.dl(v.who.login) })); } }) }); },
  objectives: [openSite('s1', 'alerts'), state('Mets le fichier en quarantaine.', 'Alerte › Quarantine.', (st) => al0(st).done.has('quarantine')),
    state('Verdict : vraie menace.', 'Analyst verdict : True positive.', (st) => al0(st).verdict === 'True positive'),
    state('Clôture l’incident.', 'Incident status : Resolved.', (st) => resolvedTP(st, al0(st).id) && mitigated(al0(st)))],
  lesson: () => ['Static AI : Kill + Quarantine suffisent.', 'Verdict, puis Resolved.', 'Chaque action inclut les précédentes.'],
  flemme: () => 'Static = pas exécuté. Quarantaine, verdict, Resolved.',
});

// ========== 3. Isoler puis réparer ==========
const isoler = smission({
  id: 'sec-z5-isoler', zone: 5, n: 3, minutes: 11,
  title: 'Couper le câble à distance',
  words: ['isolement'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Menace active qui se propage !', `Alerte critique sur le PC de ${v.who.full} : le programme s’est exécuté et balaie le réseau. D’abord, empêche-le de contaminer les autres postes. Ensuite seulement, nettoie le PC (supprimer + annuler ses changements).`, 'Disconnect, puis Remediate.', 'La menace est contenue et nettoyée.'),
  intro: () => '🧭 Quand une menace s’est exécutée et se propage, on CONTIENT d’abord : « Disconnect from network » isole le poste. Il ne parle plus qu’à la console SentinelOne (on peut donc encore agir dessus), mais plus aux autres PC ni à Internet. Ensuite on traite : Remediate supprime la menace et annule ce qu’elle a modifié. On reconnectera quand on aura vérifié que tout est propre. Jamais d’isolement d’un contrôleur de domaine sans réfléchir : toute l’entreprise serait coupée.',
  schema: () => flow([['🔌', 'Disconnect', 'contenir'], ['🧹', 'Remediate', 'nettoyer'], ['🔍', 'Vérifier', 'puis reconnecter']], -1),
  kid: () => 'Quand une menace est active, on coupe d’abord le PC du réseau pour qu’elle ne passe pas aux autres. L’EDR le fait à distance et garde son propre lien avec le PC. On nettoie ensuite, puis on reconnecte. On ne demande pas d’éteindre le PC : des traces utiles seraient perdues.',
  compare: () => [
    ['🔌', 'Disconnect', 'Coupe le réseau, sauf la liaison avec la console.'],
    ['🧹', 'Remediate', 'Supprime ce que la menace a installé.'],
    ['🔗', 'Reconnect', 'Quand la vérification est finie.'],
  ],
  paths: () => paths('s1', ['Alerts', 'L’alerte', 'Disconnect from network', 'Remediate']),
  sim(v, S) { return secSim(S, { s1: s1Model(v, { setup: (m) => { m.alerts.push(alert({ name: 'outil_compta_2027.exe', agent: hostOf(m, v.who.login), user: v.who.login, path: `C:\\Users\\${v.who.login}\\Downloads\\outil_compta_2027.exe`, engine: 'Behavioral AI', executed: true, story: story.worm(v.who.login) })); } }) }); },
  objectives: [openSite('s1', 'alerts'), evt('Isole d’abord le poste du réseau.', 'Alerte › Disconnect from network.', 's1-net', (e) => e.ok && e.action === 'disconnect'),
    evt('Puis nettoie : Remediate (le poste doit déjà être isolé).', 'Alerte › Remediate.', 's1-action', (e, v, st) => e.ok && e.action === 'remediate' && st.M.agents.find((a) => a.name === al0(st).agent).net === 'disconnected', 'L’ordre compte : contenir, PUIS traiter.')],
  lesson: () => ['Contenir avant de traiter.', 'Disconnect = l’infirmerie.', 'Remediate = soigner.'],
  flemme: () => 'Isoler, nettoyer, reconnecter.',
});

// ========== 4. La blocklist ==========
const blocklist = smission({
  id: 'sec-z5-blocklist', zone: 5, n: 4, minutes: 10,
  title: 'L’avis de recherche',
  words: ['blocklist', 'hash'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Bloquer ce fichier partout', `Le fichier qui a infecté le PC de ${v.who.full} circule aussi chez d’autres clients (l’éditeur nous a prévenus). Ajoute-le à la liste noire pour TOUT notre compte, pas seulement ce site.`, 'Add to Blocklist, scope Account.', 'Le fichier est bloqué partout.'),
  intro: () => '🧭 La Blocklist interdit un fichier par son hash (son empreinte) : même renommé, il est bloqué. Depuis l’alerte : « Add to Blocklist ». La portée (scope) compte : Site = chez un seul client ; Account = chez tous nos clients. Pour un fichier qui circule partout, on choisit Account.',
  schema: () => flow([['🧬', 'Hash', 'l’empreinte'], ['📜', 'Blocklist', 'liste noire'], ['🌍', 'Account', 'tous les clients']], -1),
  kid: () => 'Une menace trouvée sur un PC peut arriver sur un autre. On ajoute son hash à la liste de blocage : tous les agents refuseront ce fichier, même s’il change de nom. Si le contenu change, le hash change aussi : cette liste ne suffit donc pas seule.',
  compare: () => [
    ['🔢', 'Hash', 'Identifie le contenu, pas le nom du fichier.'],
    ['📜', 'Blocklist', 'La liste des fichiers interdits.'],
    ['🌍', 'Scope Account', 'Le blocage vaut pour toute l’entreprise.'],
  ],
  paths: () => paths('s1', ['Alerts', 'L’alerte', 'Add to Blocklist', 'Scope : Account', 'Save']),
  sim(v, S) { return secSim(S, { s1: s1Model(v, { setup: (m) => { m.alerts.push(alert({ name: 'svch0st.exe', agent: hostOf(m, v.who.login), user: v.who.login, path: `C:\\Users\\${v.who.login}\\AppData\\Roaming\\svch0st.exe`, story: story.macro(v.who.login), done: ['kill', 'quarantine', 'remediate'], verdict: 'True positive', incident: 'In progress' })); } }) }); },
  objectives: [openSite('s1', 'alerts'), state('Ajoute le hash du fichier à la Blocklist, pour tout le compte.', 'Alerte › Add to Blocklist › Scope : Account › Save.', (st) => st.M.blocklist.some((b) => b.hash === al0(st).hash && b.scope === 'Account'), 'Depuis l’alerte, le hash est déjà rempli. Choisis le scope « Account ».'),
    state('Puis clôture l’incident.', 'Retourne sur l’alerte › Incident status : Resolved.', (st) => resolvedTP(st, al0(st).id) && st.M.blocklist.some((b) => b.hash === al0(st).hash))],
  lesson: () => ['Bloquer par le hash.', 'Scope Account = partout.', 'Puis clôturer.'],
  flemme: () => 'Hash dans la Blocklist, sur tout l’Account.',
});

// ========== 5. Le rollback ==========
const rollback = smission({
  id: 'sec-z5-rollback', zone: 5, n: 5, minutes: 12,
  title: 'La machine à remonter le temps',
  words: ['rollback', 'rancongiciel'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Tous mes fichiers ont une drôle d’extension !', `${v.who.full} appelle, paniqué(e) : ses fichiers s’appellent tous « .lockd » et un message demande de payer. Isole le poste, récupère ses fichiers, clôture, puis rends-lui son PC (reconnecté).`, 'Disconnect, Rollback, verdict, Resolved, Reconnect.', 'Les fichiers sont revenus.', { full: v.who.full, service: v.who.service, host: v.who.host }),
  intro: () => '🧭 Un rançongiciel chiffre les fichiers et demande une rançon. On ne paie JAMAIS. Réflexe 1 : isoler (Disconnect). Réflexe 2 : Rollback — SentinelOne remet les fichiers comme avant grâce aux instantanés (VSS) qu’il a protégés (le virus a essayé de les effacer, l’agent l’en a empêché). Rollback inclut Kill, Quarantine et Remediate. Puis verdict, Resolved, et seulement à la fin : Reconnect.',
  schema: () => flow([['🔌', 'Disconnect', ''], ['⏪', 'Rollback', 'fichiers d’avant'], ['⚖️', 'True positive', 'Resolved'], ['🔙', 'Reconnect', 'à la fin']], -1),
  kid: () => 'Un rançongiciel chiffre les fichiers et demande de l’argent pour les rendre. Sur Windows, l’EDR peut remettre les fichiers comme avant grâce aux instantanés, des copies faites régulièrement par le système. Cela ne remplace pas une sauvegarde : les instantanés peuvent manquer ou être trop anciens.',
  compare: () => [
    ['🔒', 'Rançongiciel', 'Fichiers illisibles, extension changée, message de rançon.'],
    ['📸', 'Instantané (VSS)', 'Une copie de l’état du disque gardée par Windows.'],
    ['⏪', 'Rollback', 'Revient à l’état d’avant l’attaque.'],
  ],
  paths: () => paths('s1', ['Alerts', 'L’alerte', 'Disconnect', 'Rollback', 'True positive › Resolved', 'Reconnect']),
  sim(v, S) { return secSim(S, { s1: s1Model(v, { setup: (m) => { m.alerts.push(alert({ name: 'scan_0412.pdf.exe', agent: hostOf(m, v.who.login), user: v.who.login, path: `C:\\Users\\${v.who.login}\\Downloads\\scan_0412.pdf.exe`, engine: 'Behavioral AI', executed: true, story: story.ransom(v.who.login), done: ['kill'] })); } }) }); },
  objectives: [openSite('s1', 'alerts'), evt('Isole le poste.', 'Disconnect from network.', 's1-net', (e) => e.ok && e.action === 'disconnect'),
    state('Restaure les fichiers.', 'Alerte › Rollback.', (st) => al0(st).done.has('rollback')),
    state('Verdict True positive, puis Resolved.', 'Analyst verdict › Incident status.', (st) => resolvedTP(st, al0(st).id)),
    evt('Pour finir, reconnecte le poste (après le rollback).', 'Reconnect to network.', 's1-net', (e, v, st) => e.ok && e.action === 'reconnect' && al0(st).done.has('rollback'), 'On reconnecte en DERNIER, quand le PC est propre.')],
  lesson: () => ['Ne jamais payer.', 'Isoler, puis Rollback.', 'Reconnecter en dernier.'],
  flemme: () => 'Isoler, Rollback, vérifier les fichiers.',
});

// ========== 6. Boss ==========
const boss = smission({
  id: 'sec-z5-boss', zone: 5, n: 6, minutes: 16, boss: true,
  title: '👑 Le lundi matin',
  words: ['mitigation', 'rollback', 'blocklist'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Deux alertes ce matin', `Deux alertes ce lundi. 1) PC de ${v.who2.full} : un fichier bloqué au téléchargement → traite-le et clôture. 2) PC de ${v.who.full} : un rançongiciel a démarré → isole, restaure les fichiers, bloque ce fichier pour tout le compte, clôture, et rends le PC (reconnecté).`, 'Deux alertes, chacune jusqu’au bout.', 'Les deux incidents sont clos, les fichiers revenus.'),
  intro: () => '🧭 Boss ! Deux alertes, deux traitements différents : celle qui n’a rien fait (Static AI : Quarantine suffit) et celle qui a tout chiffré (isoler, Rollback, Blocklist, verdict, Resolved, Reconnect). Lis bien le moteur de chacune avant d’agir.',
  schema: () => flow([['🟡', 'Alerte 1', 'Quarantine › TP › Resolved'], ['🔴', 'Alerte 2', 'Disconnect › Rollback › Blocklist › TP › Resolved › Reconnect']], -1),
  kid: () => 'Deux alertes n’ont pas la même gravité. L’une a été bloquée avant de s’exécuter, l’autre a déjà agi. On traite d’abord celle qui a agi : isoler, réparer, vérifier. On lit toujours les deux avant de cliquer.',
  compare: () => [
    ['🟡', 'Static AI', 'Bloqué avant exécution : quarantaine et clôture.'],
    ['🔴', 'Behavioral AI', 'A déjà agi : isoler tout de suite.'],
    ['🔎', 'Lire avant d’agir', 'La même action ne convient pas aux deux.'],
  ],
  paths: () => paths('s1', ['Alerte 1 : Quarantine › True positive › Resolved', 'Alerte 2 : Disconnect › Rollback › Add to Blocklist (Account) › True positive › Resolved › Reconnect']),
  sim(v, S) {
    return secSim(S, { s1: s1Model(v, { setup: (m) => {
      m.alerts.push(alert({ name: 'Releve_compte.pdf.exe', agent: hostOf(m, v.who2.login), user: v.who2.login, path: `C:\\Users\\${v.who2.login}\\Downloads\\Releve_compte.pdf.exe`, engine: 'Static AI', executed: false, story: story.dl(v.who2.login) }));
      m.alerts.push(alert({ name: 'scan_0412.pdf.exe', agent: hostOf(m, v.who.login), user: v.who.login, path: `C:\\Users\\${v.who.login}\\Downloads\\scan_0412.pdf.exe`, engine: 'Behavioral AI', executed: true, story: story.ransom(v.who.login), done: ['kill'] }));
    } }) });
  },
  objectives: [openSite('s1', 'alerts'),
    state((v) => `Alerte du PC de ${v.who2.full} : quarantaine, True positive, Resolved.`, 'Quarantine › True positive › Resolved.', (st) => { const a = st.M.alerts[0]; return a.done.has('quarantine') && resolvedTP(st, a.id); }),
    state((v) => `PC de ${v.who.full} : isolé, puis fichiers restaurés.`, 'Disconnect from network › Rollback.', (st) => st.M.alerts[1].done.has('rollback') && st.M.activity.some((x) => x.includes('Disconnect from network'))),
    state('Son fichier est dans la Blocklist du compte.', 'Add to Blocklist › Scope : Account.', (st) => st.M.blocklist.some((b) => b.hash === st.M.alerts[1].hash && b.scope === 'Account')),
    state('Cette alerte aussi est close (True positive, Resolved).', 'Analyst verdict › Incident status.', (st) => resolvedTP(st, st.M.alerts[1].id)),
    evt('Enfin, reconnecte son PC.', 'Reconnect to network.', 's1-net', (e, v, st) => e.ok && e.action === 'reconnect' && st.M.alerts[1].done.has('rollback') && resolvedTP(st, st.M.alerts[1].id), 'En dernier : quand tout est propre et clos.')],
  lesson: () => ['Lire le moteur avant d’agir.', 'Petit bobo : Quarantine.', 'Rançongiciel : isoler, Rollback, Blocklist, reconnecter.'],
  flemme: () => 'Celle qui a agi d’abord.',
});

export const SEC_Z5 = [lire, statique, isoler, blocklist, rollback, boss];
