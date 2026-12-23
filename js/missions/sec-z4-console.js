// Île Sécurité · Zone 4 · SentinelOne, la console : EDR et hiérarchie, retrouver un poste, Defender passif,
// l'agent hors ligne, la policy, et le boss « le poste égaré ». Outils : console SentinelOne + Sécurité Windows.
import { pick, rint, flow, exObj, smission, secSim, pcModel, s1Model, openSite, openWinsec, s1Page, evt, state, tk, paths, somePeople, effPolicy } from './sec-common.js';

const CAT = 'SentinelOne : la console';

// ========== 1. EDR ==========
const edr = smission({
  id: 'sec-z4-edr', zone: 4, n: 1, minutes: 9,
  title: 'Plus qu’un antivirus',
  words: ['edr', 'sentinelone', 'sites1'],
  ticket: (v) => tk(v, CAT, 'Découvrir la console SentinelOne', 'Nos postes sont protégés par SentinelOne, un EDR. Avant de traiter des alertes : comprends l’organisation de la console, puis ouvre-la et regarde la liste des postes (Endpoints).', 'Comprendre la hiérarchie, ouvrir la console.', 'Tu sais te repérer dans la console.'),
  intro: () => '🧭 Un EDR fait plus qu’un antivirus : il surveille ce que FONT les programmes, garde l’historique de tout, et permet d’agir à distance depuis une console web (arrêter un programme, isoler un poste, annuler les dégâts). Chez SentinelOne, chaque PC a un « agent ». La console a trois niveaux, l’un dans l’autre : Account (notre entreprise) › Site (un client ou une agence) › Group (Postes, Serveurs). Les réglages descendent du haut vers le bas.',
  schema: () => flow([['🏢', 'Account', 'l’entreprise'], ['📍', 'Site', 'un client / une agence'], ['🗂️', 'Group', 'Postes, Serveurs'], ['💻', 'Agent', 'sur chaque PC']], -1),
  kid: () => 'Un antivirus cherche surtout des fichiers dangereux. Un EDR (détection et réponse sur les postes) surveille aussi ce que font les programmes et garde l’historique. Il permet d’agir à distance : arrêter un programme, isoler un PC. On le pilote depuis une page web, la console.',
  compare: () => [
    ['🛡️', 'Antivirus', 'Reconnaît surtout les fichiers dangereux.'],
    ['📈', 'EDR', 'Surveille le comportement, garde l’historique, agit à distance.'],
    ['🗂️', 'Account › Site › Group', 'L’organisation de la console : l’entreprise, un client ou une agence, un groupe de PC.'],
  ],
  paths: () => paths('s1', ['Menu de gauche', 'Endpoints']),
  sim(v, S) { return secSim(S, { s1: s1Model(v), exs: [{ id: 'q', kind: 'order', title: '🪆 Du plus grand au plus petit', items: ['Account (l’entreprise)', 'Site (un client ou une agence)', 'Group (Postes, Serveurs)', 'Agent (un PC)'] }, { id: 'q2', kind: 'choose', title: '📹 EDR', questions: [{ q: 'Qu’est-ce qu’un EDR sait faire, en plus d’un antivirus classique ?', options: [{ t: 'Garder l’historique et agir à distance (isoler un poste, annuler les dégâts).', ok: true }, { t: 'Rien : c’est un autre nom pour antivirus.', f: 'Il voit ce que FONT les programmes et agit à distance.' }, { t: 'Accélérer le PC.', f: 'Ce n’est pas son rôle.' }] }] }] }); },
  objectives: [exObj('q', 'Range la hiérarchie de la console.', 'Account › Site › Group › Agent'), exObj('q2', 'Qu’apporte un EDR ?', 'Historique + actions à distance'), openSite('s1', 'endpoints'), s1Page('endpoints', 'Endpoints')],
  lesson: () => ['EDR = voir + garder + agir.', 'Account › Site › Group.', 'Un agent par PC.'],
  flemme: () => 'Antivirus = fichiers. EDR = comportement + action à distance.',
});

// ========== 2. Retrouver un poste ==========
const poste = smission({
  id: 'sec-z4-poste', zone: 4, n: 2, minutes: 10,
  title: 'Retrouver un poste',
  words: ['sentinelone'],
  variant: () => { const people = somePeople(6); return { people, who: pick(people) }; },
  ticket: (v) => tk(v, CAT, 'Quel est le PC de… ?', `Le support de l’éditeur demande la version de l’agent SentinelOne installée sur le PC de ${v.who.full} (compte ${v.who.login}), et dans quel site › groupe il est rangé.`, 'Endpoints, filtrer, lire la fiche.', 'On a la version et l’emplacement.'),
  intro: () => '🧭 Dans Endpoints, la barre de recherche filtre par nom de PC, utilisateur, site… On ouvre la fiche du poste : état (Online / Offline), réseau (Connected ou isolé), site › groupe, système, version de l’agent, dernier utilisateur, adresse IP, mode de protection. Bouton « Actions » pour agir sur ce poste.',
  schema: () => flow([['🔎', 'Rechercher', 'nom ou compte'], ['💻', 'La fiche', 'du poste'], ['📋', 'Version', 'site › group']], -1),
  kid: () => 'La console SentinelOne donne une fiche pour chaque PC protégé. On y voit s’il est en ligne, sa version d’agent et ses alertes. L’agent est le programme installé sur le PC. Un agent trop ancien protège moins bien : on le met à jour.',
  compare: () => [
    ['🔎', 'Recherche', 'Par nom de PC, utilisateur ou adresse IP.'],
    ['💻', 'Fiche du poste', 'État, système, dernière connexion, menaces.'],
    ['🏷️', 'Version de l’agent', 'À comparer avec la version actuelle.'],
  ],
  paths: (v) => paths('s1', ['Endpoints', `Rechercher : ${v.who.login}`, 'Ouvrir la fiche']),
  sim(v, S) { const M = s1Model(v, { setup: (m) => { m.agents.find((a) => a.user === v.who.login).ver = pick(['25.2.4.310', '26.1.1.88', '25.1.3.204']); } }); const a = M.agents.find((x) => x.user === v.who.login); v.ver = a.ver; v.host = a.name;
    return secSim(S, { s1: M, exs: [{ id: 'q', kind: 'ask', title: '📋 La fiche', questions: [{ q: 'Version de l’agent :', a: [a.ver], ph: 'ex. 26.1.2.112', why: a.ver }, { q: 'Site › Group :', a: ['Siège › Postes', 'siège postes', 'Siège Postes', 'siege postes', 'Siège/Postes'], ph: 'Site › Group', why: 'Siège › Postes' }] }] }); },
  objectives: [openSite('s1', 'endpoints'), evt((v) => `Ouvre la fiche du PC de ${v.who.full}.`, (v) => `Endpoints › recherche ${v.who.login} › clic sur le PC.`, 's1-agent-open', (e, v) => e.name === v.host, 'Tape son compte dans la recherche des Endpoints.'), exObj('q', 'Note la version et le site › group.', (v) => `${v.ver} · Siège › Postes`)],
  lesson: () => ['Endpoints + recherche.', 'La fiche du poste.', 'Version, site › group.'],
  flemme: () => 'Chercher le nom, lire la fiche.',
});

// ========== 3. Defender passif ==========
const defender = smission({
  id: 'sec-z4-defender', zone: 4, n: 3, minutes: 9,
  title: 'Deux gardiens, un seul de garde',
  words: ['antivirus', 'edr'],
  ticket: (v) => tk(v, CAT, 'Defender est désactivé, c’est normal ?', 'Une collègue a vu que « Microsoft Defender » ne protège plus son PC et s’inquiète. Vérifie dans Sécurité Windows qui protège le PC, et explique-lui.', 'Lire le fournisseur actif.', 'Elle est rassurée.', { full: 'Inès Moreau', service: 'Comptabilité', host: 'PC-COMPTA-01' }),
  intro: () => '🧭 Quand l’agent SentinelOne s’installe, il s’enregistre dans le Centre de sécurité de Windows. Defender passe alors en mode passif : il laisse la place. C’est voulu : deux antivirus actifs en même temps se marchent dessus (lenteurs, blocages). Dans Sécurité Windows › Protection contre les virus et menaces, on lit : « SentinelOne est activé ».',
  schema: () => flow([['🛡️', 'SentinelOne', 'actif'], ['😴', 'Defender', 'passif'], ['✅', 'Un seul', 'fournisseur actif']], -1),
  kid: () => 'Deux antivirus actifs en même temps se gênent : lenteurs, blocages, fichiers verrouillés. Quand SentinelOne est installé sur un PC, Microsoft Defender laisse la place. C’est normal, ce n’est pas une panne. Sur un serveur Windows, ce passage peut demander un réglage manuel.',
  compare: () => [
    ['🛡️', 'Fournisseur actif', 'Celui qui protège le PC. Visible dans Sécurité Windows.'],
    ['💤', 'Mode passif', 'Defender ne bloque plus en temps réel, l’autre s’en charge.'],
    ['⚠️', 'Deux actifs', 'PC lent, applications qui se bloquent.'],
  ],
  paths: () => paths('winsec', ['Protection contre les virus et menaces', 'Lire : « SentinelOne est activé »']),
  sim(v, S) { return secSim(S, { pc: pcModel({ name: 'PC-COMPTA-01', av: 'SentinelOne' }), exs: [{ id: 'q', kind: 'choose', title: '🛡️ Qui protège ?', questions: [{ q: 'Que dire à Inès ?', options: [{ t: 'C’est normal : SentinelOne protège le PC, Defender laisse la place (passif).', ok: true }, { t: 'Il faut réactiver Defender tout de suite.', f: 'Deux antivirus actifs se gênent : SentinelOne fait déjà le travail.' }, { t: 'Le PC n’est plus protégé.', f: 'Si : SentinelOne est le fournisseur actif.' }] }] }] }); },
  objectives: [openWinsec(), evt('Ouvre « Protection contre les virus et menaces ».', 'Tuile « Virus et menaces ».', 'wsec-page', (e) => e.page === 'virus'), exObj('q', 'Que répondre ?', 'C’est normal : SentinelOne est actif')],
  lesson: () => ['Un seul antivirus actif.', 'Defender passe en passif.', 'Normal avec SentinelOne.'],
  flemme: () => 'Un seul antivirus actif à la fois.',
});

// ========== 4. L'agent hors ligne ==========
const offline = smission({
  id: 'sec-z4-offline', zone: 4, n: 4, minutes: 10,
  title: 'Le poste muet',
  words: ['agenthorsligne'],
  variant: () => { const people = somePeople(6); return { people, who: pick(people), seen: `${rint(2, 9)} jours` }; },
  ticket: (v) => tk(v, CAT, 'Un poste n’apparaît plus', `Le rapport du lundi signale le PC de ${v.who.full} comme « offline » dans SentinelOne. Depuis quand ne parle-t-il plus à la console ? Et dans quel ordre vérifier ?`, 'Lire « last seen », connaître la procédure.', 'On sait quoi vérifier.'),
  intro: () => '🧭 Un agent « Offline » ne parle plus à la console : il protège toujours le PC (les réglages sont dedans), mais on ne le voit plus et on ne peut plus agir. On lit d’abord « last seen » (vu pour la dernière fois). Puis : le PC est-il allumé ? (PC éteint en congés = normal). Ensuite : sentinelctl status sur le PC, le port 443 vers la console (pare-feu, proxy), et en dernier recours réinstaller l’agent.',
  schema: () => flow([['🕒', 'Last seen', 'depuis quand ?'], ['🔌', 'Allumé ?', 'congés ?'], ['🌐', 'Port 443', 'vers la console'], ['🔁', 'Réinstaller', 'en dernier']], -1),
  kid: () => 'Un PC « Offline » n’envoie plus de nouvelles à la console. On regarde d’abord depuis quand : souvent, il est juste éteint. S’il est allumé, on vérifie que l’agent tourne et que le PC peut sortir sur Internet. Un PC muet reste protégé, mais on ne le voit plus.',
  compare: () => [
    ['🕒', 'Last seen', 'La date du dernier contact.'],
    ['📴', 'Offline', 'Éteint, sans réseau, ou agent arrêté.'],
    ['🌐', '443', 'Le port HTTPS utilisé par l’agent pour parler à la console.'],
  ],
  paths: (v) => paths('s1', ['Endpoints', `${v.who.login}`, 'Status : Offline (last seen …)']),
  sim(v, S) { const M = s1Model(v, { setup: (m) => { const a = m.agents.find((x) => x.user === v.who.login); a.status = 'offline'; a.seen = `il y a ${v.seen}`; } }); v.host = M.agents.find((x) => x.user === v.who.login).name;
    return secSim(S, { s1: M, exs: [{ id: 'q', kind: 'ask', title: '🕒 Last seen', questions: [{ q: 'Depuis combien de jours le poste ne parle plus à la console ? (un nombre)', a: [v.seen.split(' ')[0]], ph: 'nombre', why: v.seen }] }, { id: 'q2', kind: 'order', title: '🔧 Dans quel ordre vérifier ?', items: ['Lire « last seen » dans la console', 'Le PC est-il allumé (congés, en panne) ?', 'Sur le PC : sentinelctl status et le port 443 vers la console', 'En dernier recours : réinstaller l’agent'] }] }); },
  objectives: [openSite('s1', 'endpoints'), evt((v) => `Ouvre la fiche du PC de ${v.who.full}.`, 'Endpoints › son PC.', 's1-agent-open', (e, v) => e.name === v.host), exObj('q', 'Depuis quand ?', (v) => v.seen), exObj('q2', 'Range la procédure.', 'Last seen › Allumé ? › 443 › Réinstaller')],
  lesson: () => ['Offline = plus de contact, mais protégé.', 'Last seen d’abord.', 'Puis allumé ? puis 443.'],
  flemme: () => 'Depuis quand ? Allumé ? Agent ? Port 443 ?',
});

// ========== 5. La policy ==========
const policy = smission({
  id: 'sec-z4-policy', zone: 4, n: 5, minutes: 11,
  title: 'Le règlement du site',
  words: ['policys1'],
  ticket: (v) => tk(v, CAT, 'Durcir la protection du Siège', 'Recommandation de l’audit : sur le site « Siège », les menaces douteuses (Suspicious) doivent être BLOQUÉES automatiquement, pas seulement signalées. Garde l’anti-tamper activé. Ne change rien aux autres sites.', 'Policy du site Siège : Suspicious = Protect.', 'Le Siège bloque aussi le douteux.'),
  intro: () => '🧭 La policy, c’est le règlement de protection : Malicious (menaces sûres) et Suspicious (douteuses) en Protect (bloque tout seul) ou Detect (prévient seulement). Elle se règle par niveau : on choisit le « Scope » (Account, Site, Group), on modifie, on enregistre. Le niveau du dessous hérite, sauf s’il a sa propre policy. Ici : scope = Site · Siège. L’anti-tamper empêche quiconque de couper l’agent : toujours On.',
  schema: () => flow([['🎯', 'Scope', 'Site · Siège'], ['🛡️', 'Suspicious', 'Protect'], ['🔐', 'Anti-Tamper', 'On'], ['💾', 'Save', '']], -1),
  kid: () => 'La policy dit ce que l’agent fait devant une menace. En mode Protect, il bloque tout seul ; en mode Detect, il prévient seulement. Un groupe reprend la policy de son site, sauf s’il a la sienne. Un groupe laissé en Detect après un test n’est pas vraiment protégé.',
  compare: () => [
    ['🛡️', 'Protect', 'Arrête la menace et la met en quarantaine.'],
    ['👀', 'Detect', 'Signale, mais ne bloque pas.'],
    ['⬇️', 'Héritage', 'Le réglage descend du site vers les groupes.'],
  ],
  paths: () => paths('s1', ['Policy', 'Scope : Site · Siège', 'Suspicious threats : Protect', 'Save']),
  sim(v, S) { return secSim(S, { s1: s1Model(v) }); },
  objectives: [openSite('s1', 'policy'), s1Page('policy', 'Policy'),
    state('Sur le site Siège : Suspicious = Protect, Anti-Tamper activé.', 'Policy › Scope : Site · Siège › Suspicious : Protect › Save.', (st) => { const P = st.M.policies['Site:Siège']; return P && P.suspicious === 'Protect' && P.malicious === 'Protect' && P.antiTamper; }, 'Change d’abord le Scope (en haut), sinon tu modifies tout le compte.'),
    state('Le compte (Account) et l’Agence Nord ne changent pas.', 'Ne touche qu’au scope Site · Siège.', (st) => st.M.policies.Account.suspicious === 'Detect' && effPolicy(st.M, 'Agence Nord', 'Postes').suspicious === 'Detect' && st.M.policies['Site:Siège']?.suspicious === 'Protect')],
  lesson: () => ['Protect bloque, Detect prévient.', 'Choisir le scope d’abord.', 'Anti-tamper toujours On.'],
  flemme: () => 'Protect bloque, Detect prévient.',
});

// ========== 6. Boss ==========
const boss = smission({
  id: 'sec-z4-boss', zone: 4, n: 6, minutes: 14, boss: true,
  title: '👑 Le poste égaré',
  words: ['passphrase', 'sites1'],
  variant: () => { const people = somePeople(6); return { people, who: pick(people) }; },
  ticket: (v) => tk(v, CAT, 'Poste rangé dans la mauvaise agence', `Le nouveau PC de ${v.who.full} (Siège) a été installé avec le jeton de l’« Agence Nord » : il en prend les réglages. 1) Range-le dans Siège › Postes. 2) Le technicien sur place a besoin de la passphrase de CE poste pour une commande locale : donne-la-lui. 3) Au passage : le groupe Serveurs ne doit JAMAIS isoler tout seul un serveur (contrôleur de domaine !) : vérifie sa policy.`, 'Déplacer, lire la passphrase, policy Serveurs.', 'Le poste est au bon endroit.'),
  intro: () => '🧭 Boss ! Un agent installé avec le mauvais « jeton » (token) atterrit dans le mauvais site. Fiche du poste › Actions › Move to Another Site. La passphrase (Actions › Show Passphrase) est propre à chaque poste : elle sert aux commandes locales protégées. Et la policy du groupe Serveurs : « Disconnect from network on threat » doit rester Off (isoler un contrôleur de domaine couperait toute l’entreprise).',
  schema: () => flow([['📦', 'Move', 'Siège › Postes'], ['🔑', 'Passphrase', 'de ce poste'], ['🗄️', 'Serveurs', 'pas d’isolement auto']], -1),
  kid: () => 'Un PC est inscrit dans le mauvais site de la console : il suit les mauvaises règles. On le déplace vers le bon site. Pour désinstaller l’agent à la main, il faut un code propre à ce PC : cela empêche un pirate de le retirer.',
  compare: () => [
    ['🔢', 'Token', 'Le code qui rattache l’agent à un site, à l’installation.'],
    ['📦', 'Move to Another Site', 'Déplace le PC sans réinstaller.'],
    ['🔑', 'Passphrase', 'Le code de désinstallation, propre à chaque PC.'],
  ],
  paths: (v) => paths('s1', [`Endpoints › ${v.who.login} › Actions › Move to Another Site › Siège › Postes`, 'Actions › Show Passphrase', 'Policy › Group · Siège › Serveurs › Disconnect… : Off › Save']),
  sim(v, S) {
    const M = s1Model(v, { setup: (m) => { const a = m.agents.find((x) => x.user === v.who.login); a.site = 'Agence Nord'; a.group = 'Postes'; m.policies['Group:Siège/Serveurs'] = { ...m.policies.Account, contain: true }; } });
    const a = M.agents.find((x) => x.user === v.who.login); v.host = a.name; v.pp = a.pp;
    return secSim(S, { s1: M, exs: [{ id: 'q', kind: 'ask', title: '🔑 Pour le technicien', questions: [{ q: 'Passphrase du poste :', a: [a.pp], ph: 'XXXX-XXXX-XXXX-XXXX', why: a.pp }] }] });
  },
  objectives: [openSite('s1', 'endpoints'),
    state((v) => `Range le PC de ${v.who.full} dans Siège › Postes.`, 'Fiche › Actions › Move to Another Site › Siège › Postes › Move.', (st, v) => { const a = st.M.agents.find((x) => x.name === v.host); return a.site === 'Siège' && a.group === 'Postes'; }),
    exObj('q', 'Note la passphrase de ce poste.', (v) => v.pp),
    state('Policy du groupe Siège › Serveurs : pas d’isolement automatique.', 'Policy › Scope : Group · Siège › Serveurs › Disconnect from network on threat : Off › Save.', (st) => !effPolicy(st.M, 'Siège', 'Serveurs').contain, 'Choisis le scope « Group · Siège › Serveurs ».')],
  lesson: () => ['Mauvais token = mauvais site.', 'Move to Another Site.', 'Passphrase = un code par poste.', 'Jamais d’isolement auto sur les serveurs.'],
  flemme: () => 'Bon site, passphrase, bonne policy.',
});

export const SEC_Z4 = [edr, poste, defender, offline, policy, boss];
