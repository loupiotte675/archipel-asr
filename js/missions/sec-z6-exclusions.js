// Île Sécurité · Zone 6 · Faux positifs et exclusions : libérer un faux coupable, l'exception par hash, par éditeur,
// le logiciel lent (Interoperability), les exceptions trop larges, et le boss « la mise à jour du logiciel de paie ».
import { pick, flow, exObj, smission, secSim, s1Model, alert, openSite, evt, state, tk, paths, somePeople, isDanger } from './sec-common.js';

const CAT = 'Faux positifs et exclusions';
const APPS = [['PaieFacile', 'PaieFacile SAS', 'paie'], ['CompteurPro', 'CompteurPro Logiciels', 'compta'], ['StockMaster', 'StockMaster Editions', 'stock'], ['PlanningPlus', 'Planning Plus SARL', 'planning']];
const v6 = () => { const people = somePeople(6); const [app, signer, short] = pick(APPS); return { people, who: people[0], app, signer, short, exe: `C:\\Program Files\\${app}\\${app}.exe` }; };
const hostOf = (M, login) => M.agents.find((a) => a.user === login).name;
const fp = (v, m, extra = {}) => alert({ name: `${v.app}_update.exe`, agent: hostOf(m, v.who.login), user: v.who.login, path: `C:\\Program Files\\${v.app}\\${v.app}_update.exe`, engine: 'Behavioral AI', conf: 'Suspicious', executed: true, signer: v.signer, story: ['services.exe', `└ ${v.app}Service.exe`, `   └ ${v.app}_update.exe  (écrit dans C:\\Program Files\\${v.app}\\)`], done: ['kill', 'quarantine'], ...extra });
const siteScope = (s) => s === 'Site:Siège' || s.startsWith('Group:Siège/');
const al0 = (st) => st.M.alerts[0];

// ========== 1. Le faux coupable ==========
const faux = smission({
  id: 'sec-z6-faux', zone: 6, n: 1, minutes: 10,
  title: 'Le faux coupable',
  words: ['fauxpositif'],
  variant: v6,
  ticket: (v) => tk(v, CAT, `${v.app} ne se lance plus`, `Depuis ce matin, le logiciel « ${v.app} » ne marche plus sur le PC de ${v.who.full}. L’éditeur (${v.signer}) confirme que sa mise à jour d’hier est saine. Vérifie l’alerte, libère le fichier, et dis à la console que c’était une fausse alerte.`, 'Unquarantine, verdict False positive.', 'Le logiciel remarche.'),
  intro: () => '🧭 Un faux positif : l’EDR accuse un fichier sain, souvent un logiciel métier qui se met à jour (il écrit des .exe, comme un virus). On vérifie d’abord : le chemin (dans Program Files de l’appli), le signataire (l’éditeur connu), la confiance (Suspicious plutôt que Malicious), et on confirme avec l’éditeur. Puis : Unquarantine (le fichier revient à sa place) et verdict « False positive ».',
  schema: () => flow([['🔎', 'Vérifier', 'chemin, éditeur'], ['🔓', 'Unquarantine', 'il revient'], ['⚖️', 'False positive', 'verdict']], -1),
  kid: () => 'Un faux positif est un fichier sain bloqué par erreur. C’est fréquent avec un logiciel métier qui vient d’être mis à jour. On vérifie son emplacement, son éditeur et sa signature avant de le libérer. Libérer sans vérifier, c’est risquer d’activer une vraie menace.',
  compare: () => [
    ['⚠️', 'Faux positif', 'Une détection fausse. Le logiciel ne démarre plus.'],
    ['🔏', 'Signataire', 'L’éditeur qui a signé le fichier. Propriétés › Signatures numériques.'],
    ['↩️', 'Unquarantine', 'Remet le fichier à sa place.'],
  ],
  paths: () => paths('s1', ['Alerts', `${'l’alerte'}`, 'Unquarantine', 'Verdict : False positive']),
  sim(v, S) { return secSim(S, { s1: s1Model(v, { setup: (m) => { m.alerts.push(fp(v, m)); } }), exs: [{ id: 'q', kind: 'choose', title: '🔎 Faux positif ?', questions: [{ q: 'Quel indice montre que c’est probablement sain ?', options: [{ t: `Signé par ${v.signer}, dans le dossier du logiciel, confirmé par l’éditeur.`, ok: true }, { t: 'Le fichier a un nom en anglais.', f: 'Ça ne prouve rien.' }, { t: 'L’utilisateur dit qu’il en a besoin.', f: 'Besoin ≠ sain : on vérifie l’éditeur et le chemin.' }] }] }] }); },
  objectives: [openSite('s1', 'alerts'), exObj('q', 'Quel indice ?', 'Signé par l’éditeur, bon dossier, confirmé'), state('Sors le fichier de quarantaine.', 'Alerte › Unquarantine.', (st) => !al0(st).done.has('quarantine') && st.M.activity.some((x) => x.startsWith('') && x.includes('Unquarantine'))),
    state('Verdict : fausse alerte.', 'Analyst verdict : False positive.', (st) => al0(st).verdict === 'False positive')],
  lesson: () => ['Vérifier : chemin, éditeur, confiance.', 'Unquarantine.', 'Verdict False positive.'],
  flemme: () => 'Vérifier chemin, signataire, éditeur, puis libérer.',
});

// ========== 2. L'exception par hash ==========
const hash = smission({
  id: 'sec-z6-hash', zone: 6, n: 2, minutes: 11,
  title: 'Le laissez-passer',
  words: ['exclusions1', 'hash'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Ça recommence à chaque lancement', `Le fichier ${v.app}_update.exe (déjà libéré et jugé sain) est de nouveau bloqué. Crée une exception pour CE fichier précis, seulement pour notre site Siège (pas tous les clients), puis clôture l’alerte.`, 'Mark as Safe › exclusion Hash › scope Site.', 'Le fichier n’est plus bloqué, et rien d’autre n’est ouvert.'),
  intro: () => '🧭 Une exclusion est un trou volontaire dans la protection : on la fait la plus petite possible. Le plus sûr : par hash (l’empreinte de CE fichier, à cette version) ; ensuite par éditeur (signataire) ; en dernier par chemin. Et la portée (scope) la plus petite : le site du client concerné, pas tout le compte. Depuis l’alerte : « Mark as Safe › Add to exclusions » préremplit le hash.',
  schema: () => flow([['🧬', 'Hash', 'le plus précis'], ['🪪', 'Éditeur', 'ensuite'], ['📁', 'Chemin', 'en dernier'], ['📍', 'Scope', 'un seul site']], -1),
  kid: () => 'Une exclusion dit à l’EDR de ne plus bloquer un élément. La plus précise utilise le hash : elle ne vaut que pour ce fichier exact. On la limite au site concerné. Après une mise à jour du logiciel, le hash change et l’exclusion ne s’applique plus.',
  compare: () => [
    ['🔢', 'Exclusion hash', 'Un seul fichier, une seule version.'],
    ['⚠️', 'Exclusion large', 'Un dossier ou un type de fichier : un virus peut en profiter.'],
    ['📍', 'Scope Site', 'Vaut pour un seul site, pas pour toute l’entreprise.'],
  ],
  paths: () => paths('s1', ['Alerts', 'L’alerte', 'Mark as Safe › Add to exclusions', 'Type : Hash', 'Scope : Site · Siège', 'Save', 'Resolved']),
  sim(v, S) { return secSim(S, { s1: s1Model(v, { setup: (m) => { m.alerts.push(fp(v, m, { done: [], verdict: 'False positive', incident: 'In progress' })); } }) }); },
  objectives: [openSite('s1', 'alerts'),
    state('Crée une exclusion par hash pour ce fichier.', 'Alerte › Mark as Safe › Add to exclusions › Type : Hash.', (st) => st.M.exclusions.some((x) => x.type === 'Hash' && x.value.toLowerCase() === al0(st).hash)),
    state('Sa portée : le site Siège seulement (pas le compte entier).', 'Scope : Site · Siège.', (st) => st.M.exclusions.some((x) => x.type === 'Hash' && x.value.toLowerCase() === al0(st).hash && siteScope(x.scope)) && !st.M.exclusions.some((x) => x.scope === 'Account'), 'Si tu as choisi Account : supprime-la (🗑) et recommence.'),
    state('Clôture l’alerte.', 'Alerts › l’alerte › Incident status : Resolved.', (st) => al0(st).incident === 'Resolved' && st.M.exclusions.some((x) => siteScope(x.scope)))],
  lesson: () => ['Exclusion = trou volontaire.', 'Hash d’abord.', 'Scope : un seul site.'],
  flemme: () => 'Un hash, un site.',
});

// ========== 3. Par éditeur ==========
const signataire = smission({
  id: 'sec-z6-signataire', zone: 6, n: 3, minutes: 10,
  title: 'Signé par l’éditeur',
  words: ['signataire'],
  variant: v6,
  ticket: (v) => tk(v, CAT, `${v.app} : une alerte à chaque mise à jour`, `${v.app} se met à jour chaque semaine, et chaque version a un nouveau hash : on refait une exception à chaque fois. L’éditeur demande une exclusion par certificat (signataire « ${v.signer} »), seulement pour notre site Siège.`, 'Exclusion Certificate, scope Site.', 'Les mises à jour ne sont plus bloquées.'),
  intro: () => '🧭 Quand un logiciel change souvent (mises à jour fréquentes), le hash change à chaque fois. On peut alors exclure par signataire (type Certificate) : tout ce qui est signé par cet éditeur précis passe. C’est plus large qu’un hash, donc : un éditeur connu, sur le site concerné seulement. Jamais « Microsoft » en entier : les pirates se servent d’outils Microsoft.',
  schema: () => flow([['🧬', 'Hash', 'change à chaque version'], ['🪪', 'Certificat', 'reste le même'], ['📍', 'Site', 'seulement']], -1),
  kid: () => 'Quand un logiciel change souvent de version, une exclusion par hash est à refaire à chaque fois. On peut exclure le signataire : tous les fichiers signés par cet éditeur. C’est plus large. On le fait seulement pour un éditeur précis et vérifié.',
  compare: () => [
    ['🔏', 'Signataire', 'Vaut pour toutes les versions signées par cet éditeur.'],
    ['🔢', 'Hash', 'Vaut pour une seule version.'],
    ['⚠️', '« Microsoft »', 'Bien trop large : des pirates détournent des outils signés par Microsoft.'],
  ],
  paths: (v) => paths('s1', ['Exclusions', 'New Exclusion', 'Type : Certificate', `Value : ${v.signer}`, 'Scope : Site · Siège', 'Save']),
  sim(v, S) { return secSim(S, { s1: s1Model(v, { setup: (m) => { m.alerts.push(fp(v, m, { done: [], verdict: 'False positive', incident: 'Resolved' })); } }) }); },
  objectives: [openSite('s1', 'exclusions'),
    state((v) => `Crée une exclusion Certificate « ${v.signer} », scope Site · Siège.`, (v) => `Exclusions › New Exclusion › Type : Certificate › Value : ${v.signer} › Scope : Site · Siège › Save.`, (st, v) => st.M.exclusions.some((x) => x.type === 'Certificate' && x.value.trim().toLowerCase() === v.signer.toLowerCase() && siteScope(x.scope)), 'Le nom exact de l’éditeur est dans le ticket (et dans l’alerte, champ « Signer »).'),
    state('Aucune exclusion pour tout le compte.', 'Scope : Site, pas Account.', (st) => !st.M.exclusions.some((x) => x.scope === 'Account') && st.M.exclusions.length > 0)],
  lesson: () => ['Logiciel qui change souvent = signataire.', 'Un éditeur précis, jamais « Microsoft ».', 'Sur un seul site.'],
  flemme: () => 'Mises à jour fréquentes : exclusion par signataire.',
});

// ========== 4. Le logiciel lent ==========
const lent = smission({
  id: 'sec-z6-lent', zone: 6, n: 4, minutes: 11,
  title: 'Le logiciel qui rame',
  words: ['interop'],
  variant: v6,
  ticket: (v) => tk(v, CAT, `${v.app} est devenu très lent`, `Pas d’alerte, mais ${v.app} met 2 minutes à ouvrir un dossier sur les postes du Siège depuis l’arrivée de SentinelOne. L’éditeur recommande d’exclure son programme principal (${v.exe}) en mode Interoperability, pour le groupe Siège › Postes.`, 'Exclusion Path, mode Interoperability, scope Group.', 'Le logiciel est de nouveau rapide.'),
  intro: () => '🧭 Lenteur ≠ faux positif. L’agent s’injecte dans chaque programme pour le surveiller ; certains logiciels métier le supportent mal. « Suppress Alerts » ne servirait à rien (la surveillance continue). La solution : exclusion par chemin (Path) en mode « Interoperability » : l’agent arrête de s’injecter dans CE programme. Chemin précis du .exe, portée la plus petite (ici un groupe). Puis on redémarre le logiciel.',
  schema: () => flow([['🐌', 'Lent', 'pas d’alerte'], ['📁', 'Path', 'le .exe précis'], ['🔧', 'Interoperability', 'plus d’injection'], ['🗂️', 'Group', 'Siège › Postes']], -1),
  kid: () => 'Un logiciel peut devenir lent parce que l’EDR surveille chacune de ses actions. Masquer les alertes ne change rien à la vitesse. Le mode Interoperability réduit la surveillance pour ce logiciel seulement. On choisit le niveau le plus faible qui règle le problème.',
  compare: () => [
    ['🔕', 'Suppress Alerts', 'Masque les alertes. La surveillance continue, donc la lenteur aussi.'],
    ['🔧', 'Interoperability', 'Réduit la surveillance de ce logiciel.'],
    ['🐌', 'Lenteur', 'À confirmer : est-ce que ça va mieux avec le réglage ?'],
  ],
  paths: (v) => paths('s1', ['Exclusions', 'New Exclusion', 'Type : Path', `Value : ${v.exe}`, 'Mode : Interoperability', 'Scope : Group · Siège › Postes', 'Save']),
  sim(v, S) { return secSim(S, { s1: s1Model(v) }); },
  objectives: [openSite('s1', 'exclusions'),
    state((v) => `Exclusion Path « ${v.exe} » en mode Interoperability.`, (v) => `New Exclusion › Type : Path › Value : ${v.exe} › Mode : Interoperability.`, (st, v) => st.M.exclusions.some((x) => x.type === 'Path' && x.value.toLowerCase() === v.exe.toLowerCase() && x.mode.startsWith('Interoperability'))),
    state('Portée : le groupe Siège › Postes.', 'Scope : Group · Siège › Postes.', (st, v) => st.M.exclusions.some((x) => x.type === 'Path' && x.value.toLowerCase() === v.exe.toLowerCase() && x.mode.startsWith('Interoperability') && x.scope === 'Group:Siège/Postes'))],
  lesson: () => ['Lenteur : Interoperability.', 'Le chemin exact du .exe.', 'La portée la plus petite.'],
  flemme: () => 'Lenteur : Interoperability, pas Suppress Alerts.',
});

// ========== 5. Les exceptions trop larges ==========
const BAD = [{ type: 'Path', value: 'C:\\Windows\\', mode: 'Performance Focus', scope: 'Account', desc: 'ça ralentissait (2024)' }, { type: 'Path', value: '*.exe', mode: 'Suppress Alerts', scope: 'Site:Siège', desc: 'test' }, { type: 'Certificate', value: 'Microsoft Corporation', mode: 'Suppress Alerts', scope: 'Account', desc: '' }];
const trou = smission({
  id: 'sec-z6-trou', zone: 6, n: 5, minutes: 10,
  title: 'La porte trop grande',
  words: ['exclusions1'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Audit des exclusions', 'L’audit de sécurité trouve des exclusions beaucoup trop larges dans SentinelOne (créées par un ancien prestataire). Supprime les dangereuses, garde celles qui sont propres et justifiées.', 'Supprimer les exclusions larges.', 'Il ne reste que des exceptions précises.'),
  intro: () => '🧭 Jamais d’exclusion sur : C:\\Windows, System32, *.exe, un disque entier, lsass ou svchost, un navigateur, Office, ou tous les programmes signés « Microsoft ». C’est exactement là que les pirates se cachent. Une bonne exclusion : précise (hash, éditeur métier, chemin exact), sur un seul site, avec une raison écrite.',
  schema: () => flow([['🚫', 'C:\\Windows', 'trop large'], ['🚫', '*.exe', 'tout !'], ['🚫', 'Microsoft', 'les outils des pirates'], ['✅', 'Précise', 'garder']], -1),
  kid: () => 'Une exclusion trop large désactive la protection sur toute une partie du disque. Exclure C:\\Windows ou *.exe laisse passer presque n’importe quel virus. On supprime ces exclusions et on garde les précises. On note qui a créé chaque exclusion et pourquoi.',
  compare: () => [
    ['⚠️', 'C:\\Windows exclu', 'L’endroit où beaucoup de virus se cachent.'],
    ['⛔', '*.exe exclu', 'Tous les programmes : la protection ne sert plus.'],
    ['✅', 'Hash d’un logiciel', 'Précis : on peut le garder.'],
  ],
  paths: () => paths('s1', ['Exclusions', 'Les lignes en rouge', '🗑']),
  sim(v, S) { return secSim(S, { s1: s1Model(v, { setup: (m) => { m.exclusions.push(...BAD.map((x) => ({ ...x })), { type: 'Certificate', value: v.signer, mode: 'Suppress Alerts', scope: 'Site:Siège', desc: `Mises à jour ${v.app} — revue 06/2027` }); } }) }); },
  objectives: [openSite('s1', 'exclusions'),
    state('Supprime toutes les exclusions dangereuses.', 'Exclusions › 🗑 sur C:\\Windows\\, *.exe et Microsoft Corporation.', (st) => st.M.exclusions.every((x) => !isDanger(x))),
    state((v) => `Garde l’exclusion propre (${v.signer}).`, 'Ne supprime pas l’exclusion de l’éditeur métier.', (st, v) => st.M.exclusions.some((x) => x.value === v.signer) && st.M.exclusions.every((x) => !isDanger(x)))],
  lesson: () => ['Jamais Windows, *.exe, Microsoft.', 'Précise + un site + une raison.', 'Auditer régulièrement.'],
  flemme: () => 'Supprimer les exclusions larges, garder les hash.',
});

// ========== 6. Boss ==========
const boss = smission({
  id: 'sec-z6-boss', zone: 6, n: 6, minutes: 15, boss: true,
  title: '👑 La veille de la paie',
  words: ['fauxpositif', 'exclusions1', 'verdict'],
  variant: v6,
  ticket: (v) => tk(v, CAT, `Panique : ${v.app} bloqué la veille de la paie !`, `La mise à jour de ${v.app} (éditeur ${v.signer}) est bloquée sur le PC de ${v.who.full}, la veille de la paie. 1) Libère le fichier et dis que c’est une fausse alerte. 2) Crée l’exception la plus précise possible (le hash) sur le site Siège. 3) Clôture. 4) Profite-en : supprime l’exclusion « C:\\Windows\\ » qu’un collègue pressé a ajoutée ce matin « pour aller plus vite ».`, 'Faux positif traité proprement + audit.', 'La paie peut partir, la protection est intacte.'),
  intro: () => '🧭 Boss ! Sous la pression, on reste propre : vérifier, libérer, verdict, exception minimale (hash, un site), clôturer. Et on referme le trou qu’un collègue a ouvert dans la précipitation.',
  schema: () => flow([['🔓', 'Unquarantine', ''], ['⚖️', 'False positive', ''], ['🧬', 'Exclusion hash', 'Site'], ['✅', 'Resolved', ''], ['🗑', 'C:\\Windows', 'supprimer']], -1),
  kid: () => 'Le logiciel de paie est bloqué la veille des salaires. On vérifie que c’est un faux positif, on libère le fichier et on crée une exclusion précise. Même pressé, on n’exclut pas tout un dossier. On retire aussi l’exclusion dangereuse déjà en place.',
  compare: () => [
    ['🔢', 'Hash + Site', 'L’exclusion la plus précise.'],
    ['⚠️', 'C:\\Windows', 'L’exclusion à supprimer.'],
    ['⏱️', 'Pression', 'L’urgence ne justifie pas d’ouvrir trop large.'],
  ],
  paths: () => paths('s1', ['Alerte › Unquarantine › False positive', 'Mark as Safe › Hash › Site · Siège', 'Resolved', 'Exclusions › 🗑 C:\\Windows\\']),
  sim(v, S) { return secSim(S, { s1: s1Model(v, { setup: (m) => { m.alerts.push(fp(v, m)); m.exclusions.push({ type: 'Path', value: 'C:\\Windows\\', mode: 'Performance Focus', scope: 'Site:Siège', desc: 'pour aller plus vite' }); } }) }); },
  objectives: [openSite('s1', 'alerts'),
    state('Libère le fichier et donne le verdict « fausse alerte ».', 'Unquarantine › False positive.', (st) => !al0(st).done.has('quarantine') && al0(st).verdict === 'False positive'),
    state('Exclusion par hash de ce fichier, sur le site Siège.', 'Mark as Safe › Add to exclusions › Hash › Scope : Site · Siège.', (st) => st.M.exclusions.some((x) => x.type === 'Hash' && x.value.toLowerCase() === al0(st).hash && siteScope(x.scope))),
    state('Clôture l’alerte.', 'Incident status : Resolved.', (st) => al0(st).incident === 'Resolved' && al0(st).verdict === 'False positive'),
    state('Supprime l’exclusion C:\\Windows\\.', 'Exclusions › 🗑.', (st) => st.M.exclusions.every((x) => !isDanger(x)) && st.M.exclusions.some((x) => x.type === 'Hash'))],
  lesson: () => ['Vérifier, libérer, verdict.', 'Exception minimale.', 'Refermer les trous.'],
  flemme: () => 'Vérifier, libérer, exclure par hash, supprimer la large.',
});

export const SEC_Z6 = [faux, hash, signataire, lent, trou, boss];
