// Île Poste de travail · Zone 3 · Mettre le PC dans NinjaOne : installer l'agent (bonne organisation, bon emplacement),
// le PC apparaît, la bonne policy, les champs personnalisés, les alertes du nouveau PC, et le boss « PC rangé chez le mauvais client ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { SAM } from './support-common.js';
import { h, pick, flow, exObj, de2, ptVariant, ptModel, ptDesk, newPC, moreOrgs, agentWiring, openNj, njCoach, wayOk, PATH_NJ } from './poste-common.js';

const wrap = (...xs) => h('div', {}, ...xs.filter(Boolean));
const ex = (S, list) => (list ? exercises(S, list).el : null);
const v3 = () => { const v = ptVariant(); v.loc = pick(['Siège', 'Agence']); v.locSlug = v.loc === 'Siège' ? 'Siege' : 'Agence'; return v; };
const tk = (v, subject, message, short, solved) => ({ from: SAM, service: 'Équipe technique', host: v.u.host, category: 'Poste › NinjaOne', subject, message, short, solved });
const W_PC = (v) => `Sur le nouveau PC de ${v.u.first} (${v.u.host})`;
const PATH_AG = { goal: 'Installer l’agent', clic: ['⊞ Démarrer', 'Système Windows', 'Explorateur de fichiers', 'CLE-TECH (D:)', 'Agents', 'le .msi (deux fois)'], raccourci: ['⊞ Windows + R', 'cmd', 'msiexec /i D:\\Agents\\….msi /qn'] };
// Le parc : Entreprise + deux autres clients ; le nouveau PC déjà dans NinjaOne si o.inside.
function z3Model(v, pc, o = {}) {
  const m = moreOrgs(ptModel(v, (mm) => { mm.devices = mm.devices.filter((d) => d.id !== v.u.id); mm.canMove = !!o.canMove; }), v);
  agentWiring(m, pc, { user: o.user || null, maker: v.maker, model: v.model, serial: v.serial, pendingReboot: o.pendingReboot, patches: o.patches, alerts: o.alerts });
  if (o.inside) { m.onInstaller(o.org || 'ent', o.loc || v.loc, 'x.msi'); pc.msi['D:\\Agents\\x.msi'].agent(pc); delete pc.msi['D:\\Agents\\x.msi']; const d = m.devices[0]; d.kind = o.kind; if (o.policy) d.policy = o.policy; }
  return m;
}
const devNew = (v) => ({ text: (v2) => (v2.route === 'clic' ? `Dans NinjaOne, ouvre la fiche de ${v2.u.host} par le menu « Appareils ».` : `Dans NinjaOne, trouve ${v2.u.host} avec la recherche en haut.`), solution: (v2) => (v2.route === 'clic' ? `Appareils › ${v2.u.host}.` : `Recherche : ${v2.u.host} › Entrée.`), hints: [(v2) => (v2.route === 'clic' ? 'Le menu de gauche : « Appareils ».' : 'La barre « Rechercher… » tout en haut.'), (v2) => `Son nom : ${v2.u.host}.`], done: (e, v2) => e.type === 'nj-device' && e.id === 'new' && (v2.route === 'clic' ? e.via !== 'search' : e.via === 'search') });
const fieldsOk = (e, v) => e.type === 'nj-fields' && (e.fields['Numéro d’inventaire'] || '').toUpperCase() === v.inv && (e.fields['Nom complet'] || '').toLowerCase() === v.u.full.toLowerCase() && (e.fields.Service || '').toLowerCase() === v.u.service.toLowerCase();
const fieldsObj = { text: 'Remplis les champs : numéro d’inventaire (étiquette), nom complet, service.', solution: (v) => `Fiche › Champs personnalisés › ${v.inv} / ${v.u.full} / ${v.u.service} › Enregistrer.`, hints: ['L’onglet « Champs personnalisés » de la fiche.', (v) => `Inventaire ${v.inv}, nom ${v.u.full}, service ${v.u.service}.`], done: fieldsOk };

// ========== 1. Installer l'agent ==========
const agent = mission({
  id: 'poste-z3-agent', island: 'poste', zone: 3, n: 1, minutes: 14,
  title: 'Installer l’agent',
  words: ['agent', 'agentmsi', 'msi'],
  variant: v3,
  ticket: (v) => tk(v, `${v.u.host} dans NinjaOne`, `Le PC ${v.u.host} de ${v.u.full} est prêt. Il sera installé sur le site « ${v.loc} » d’Entreprise. Génère l’installateur de l’agent pour la BONNE organisation et le BON emplacement, puis installe-le sur le PC.`, 'Générer l’installateur (organisation + emplacement), l’installer.', `${v.u.host} remonte dans NinjaOne, au bon endroit.`),
  intro: () => '🧭 L’installateur de l’agent est PROPRE à une organisation (le client) et un emplacement (le site). On le génère dans NinjaOne : Appareils › ＋ Ajouter un appareil. On l’installe sur le PC : en double-cliquant (un assistant), ou en silence avec msiexec /i … /qn.',
  schema: (v, st) => flow([['🏢', 'Organisation + emplacement', st.gen ? '✓' : ''], ['📦', 'L’installateur .msi', ''], ['💻', 'Installé', st.inst ? '✓' : ''], ['📒', 'Dans NinjaOne', st.ok ? '✓' : '']], st.ok ? 3 : st.inst ? 2 : st.gen ? 1 : 0),
  kid: () => 'L’agent NinjaOne s’installe avec un fichier propre à chaque client et à chaque site. Si on prend le mauvais fichier, le PC est rangé au mauvais endroit et reçoit les mauvais réglages. L’option /qn installe sans poser de question.',
  compare: () => [
    ['💿', 'L’installateur', 'Téléchargé pour UNE organisation (le client) et UN emplacement (le site).'],
    ['🔕', '/qn', 'Installation silencieuse d’un fichier MSI.'],
    ['📒', 'Le PC dans NinjaOne', 'Il apparaît dans les minutes qui suivent.'],
  ],
  paths: () => [PATH_NJ, PATH_AG],
  notes: () => ['Un installateur généré pour le mauvais client range le PC chez le mauvais client.', 'msiexec /i = installer, /qn = sans aucune fenêtre.'],
  start: () => 'Aller au PC →',
  where: W_PC,
  state: () => ({}),
  sim(v, S) { const pc = newPC(v, { host: v.u.host }); return ptDesk({ S, v, pc, model: z3Model(v, pc), apps: ['settings', 'explorer'], njStart: 'devices' }).el; },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, 'Liste « Appareils » : le bouton bleu « ＋ Ajouter un appareil ».')) return;
    if (e.type === 'nj-add-open') S.coach(`Organisation : Entreprise. Emplacement : ${v.loc}. Type : Windows (MSI).`);
    if (e.type === 'nj-installer') { if (e.org === 'ent' && e.location === v.loc) { st.gen = true; S.coach(v.route === 'clic' ? 'Installateur prêt sur la clé (D:\\Agents). Ouvre l’Explorateur de fichiers (⊞ Démarrer › Système Windows).' : `Installateur prêt. Invite de commandes : msiexec /i D:\\Agents\\${e.file} /qn`); } else S.coach(`Pas le bon ! Ce PC va chez Entreprise, site « ${v.loc} ». Génère un autre installateur.`); }
    if (e.type === 'msi' && e.wizard) return;
    if (e.type === 'msi' && e.ok && /NinjaOne/.test(e.name)) {
      if (!e.path.includes(`Entreprise-${v.locSlug}`)) { S.coach('Cet installateur n’est pas celui du bon emplacement : le PC est rangé au mauvais endroit !'); return; }
      st.inst = true; S.coach(`Agent installé ✓ Va voir dans NinjaOne : ${v.u.host} doit apparaître.`);
    }
    if (e.type === 'nj-device' && e.id === 'new') { st.ok = true; S.coach(`${v.u.host} est là : Entreprise › ${v.loc} ✓`); }
  },
  objectives: [
    { text: 'Dans NinjaOne, génère l’installateur pour la bonne organisation et le bon emplacement.', solution: (v) => `Edge › NinjaOne › Appareils › ＋ Ajouter un appareil › Entreprise › ${v.loc} › Windows (MSI) › Générer l’installateur.`, hints: ['Appareils › ＋ Ajouter un appareil.', (v) => `Entreprise, ${v.loc}.`], done: (e, v) => e.type === 'nj-installer' && e.org === 'ent' && e.location === v.loc },
    { text: (v) => (v.route === 'clic' ? 'Installe l’agent en double-cliquant sur le .msi (Explorateur › D: › Agents).' : 'Installe l’agent en silence : msiexec /i D:\\Agents\\….msi /qn'), solution: (v) => (v.route === 'clic' ? '⊞ Démarrer › Système Windows › Explorateur de fichiers › CLE-TECH (D:) › Agents › le .msi › Suivant › J’accepte › Installer › Terminer.' : `⊞ Windows + R › cmd › msiexec /i D:\\Agents\\NinjaOneAgent-Entreprise-${v.locSlug}.msi /qn`), hints: [(v) => (v.route === 'clic' ? 'L’Explorateur de fichiers est dans « Système Windows ».' : 'Le nom du fichier est dans le message vert de NinjaOne.'), (v) => (v.route === 'clic' ? 'D: › Agents.' : `NinjaOneAgent-Entreprise-${v.locSlug}.msi`)], done: (e, v) => e.type === 'msi' && e.ok && /NinjaOne/.test(e.name) && e.path.includes(`Entreprise-${v.locSlug}`) && (v.route === 'clic' ? e.via === 'wizard' : e.quiet) },
    { text: (v) => `Vérifie : ${v.u.host} apparaît dans NinjaOne.`, solution: (v) => `NinjaOne › Appareils › ${v.u.host}.`, hints: ['Retourne dans Edge, NinjaOne, Appareils.', 'Il est en haut de la liste.'], done: (e) => e.type === 'nj-device' && e.id === 'new' },
  ],
  lesson: () => ['Appareils › ＋ Ajouter un appareil : organisation + emplacement.', 'Double-clic (assistant) ou msiexec /i … /qn (silencieux).', 'Le PC arrive au bon endroit, avec la policy de son rôle.'],
  flemme: () => 'Bon client, bon site, /qn.',
});

// ========== 2. Le PC apparaît ==========
const apparait = mission({
  id: 'poste-z3-apparait', island: 'poste', zone: 3, n: 2, minutes: 11,
  title: 'Le PC apparaît',
  words: ['agent', 'hostname'],
  variant: v3,
  ticket: (v) => tk(v, 'Quel est ce PC dans NinjaOne ?', `L’agent vient d’être installé sur le PC qui est devant toi (celui de ${v.u.full}). Lis son nom sur le PC, retrouve-le dans NinjaOne, et dis-moi où il est rangé et quelle policy il a reçue.`, 'Lire le nom du PC, le retrouver dans NinjaOne, noter emplacement et policy.', 'Le PC est bien rangé.'),
  intro: () => '🧭 Pour retrouver un PC dans NinjaOne, il faut son NOM exact : Paramètres › Système › Informations, ou la commande hostname. Dans sa fiche, le fil d’Ariane dit où il est rangé (Organisation › Emplacement), et l’onglet « Paramètres » montre sa policy.',
  schema: () => flow([['💻', 'Le nom', 'sur le PC'], ['🔍', 'NinjaOne', 'la fiche'], ['🏢', 'Rangé où ?', 'et quelle policy']], 1),
  kid: () => 'Après l’installation de l’agent, on vérifie que le PC est bien arrivé dans NinjaOne. On lit son nom sur le PC, puis on le cherche dans l’outil. S’il n’apparaît pas, l’agent n’est pas démarré, ou le PC n’a pas Internet.',
  compare: () => [
    ['🏷️', 'hostname', 'La commande qui affiche le nom du PC.'],
    ['📒', 'La fiche NinjaOne', 'Elle doit montrer le bon client, le bon site, et « en ligne ».'],
  ],
  paths: () => [{ goal: 'Lire le nom du PC', clic: ['⊞ Démarrer', 'Paramètres', 'Système', 'Informations'], raccourci: ['⊞ Windows + R', 'cmd', 'hostname'] }, PATH_NJ],
  notes: () => ['Le fil d’Ariane : ‹ Appareils › Organisation › Emplacement.', 'La policy : onglet « Paramètres » de la fiche.'],
  start: () => 'Aller au PC →',
  where: W_PC,
  state: () => ({}),
  sim(v, S) {
    const pc = newPC(v, { host: v.u.host });
    const d = ptDesk({ S, v, pc, model: z3Model(v, pc, { inside: true }) });
    return wrap(d.el, ex(S, [{ id: 'ask', kind: 'ask', title: '📒 Rangé où ?', questions: [{ q: 'Son emplacement :', a: [v.loc], ph: 'Siège / Agence…', why: 'Le fil d’Ariane de la fiche : Entreprise › emplacement.' }, { q: 'Sa policy :', a: ['Postes - Standard'], ph: 'nom de la policy', why: 'Onglet « Paramètres » › Stratégie.' }] }]));
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Cherche ${v.u.host}.`)) return;
    if ((e.type === 'cmd' && /^hostname/.test(e.line)) || (e.type === 'set-page' && e.page === 'about')) S.coach(`Son nom : ${v.u.host}. Maintenant, NinjaOne.`);
    if (e.type === 'nj-device' && e.id === 'new') S.coach('En haut : ‹ Appareils › Entreprise › … : c’est l’emplacement. Puis l’onglet « Paramètres » pour la policy.');
  },
  objectives: [
    { text: (v) => (v.route === 'clic' ? 'Lis le nom du PC : Paramètres › Système › Informations.' : 'Lis le nom du PC : cmd › hostname.'), solution: (v) => (v.route === 'clic' ? '⊞ Démarrer › Paramètres › Système › Informations.' : '⊞ Windows + R › cmd › hostname'), hints: [(v) => (v.route === 'clic' ? 'Paramètres › Système.' : 'hostname')], done: (e, v) => (v.route === 'clic' ? e.type === 'set-page' && e.page === 'about' && wayOk(e.via, 'clic') : e.type === 'cmd' && /^hostname/.test(e.line)) },
    openNj('Puis : '), devNew(), { text: 'Ouvre l’onglet « Paramètres » de la fiche.', solution: 'Onglet « Paramètres ».', hints: ['Les onglets sous le nom du PC.'], done: (e) => e.type === 'nj-tab' && e.id === 'new' && e.tab === 'settings' },
    exObj('ask', 'Note l’emplacement et la policy.', (v) => `${v.loc} ; Postes - Standard`),
  ],
  lesson: () => ['Le nom : Informations ou hostname.', 'NinjaOne : Appareils ou la recherche.', 'Fil d’Ariane = organisation › emplacement ; onglet Paramètres = policy.'],
  flemme: () => 'hostname, puis la recherche.',
});

// ========== 3. La bonne policy ==========
const policy = mission({
  id: 'poste-z3-policy', island: 'poste', zone: 3, n: 3, minutes: 12,
  title: 'La bonne policy',
  words: ['policy', 'agent'],
  variant: v3,
  ticket: (v) => tk(v, `${v.u.host} est un portable`, `${v.u.host} est un PORTABLE (${v.model}). Chez nous, les portables ont la policy « Postes - Portables » : elle surveille en plus la batterie et BitLocker. Il a reçu « Postes - Standard ». Corrige, et dis-moi une condition que la policy des portables surveille en plus.`, 'Changer la policy, lire ses conditions.', 'Le portable est surveillé comme un portable.'),
  intro: () => '🧭 Une POLICY (stratégie) est la liste de ce que NinjaOne surveille et fait sur un PC : alertes (conditions), scripts planifiés, correctifs. On la choisit dans la fiche › onglet « Paramètres ». On lit son contenu dans Administration › Stratégies.',
  schema: (v, st) => flow([['🖥️', 'Postes - Standard', ''], ['💼', 'Postes - Portables', st.ok ? '✓' : '']], st.ok ? 1 : 0),
  kid: () => 'Une policy est un ensemble de réglages appliqués à un groupe de PC : alertes, mises à jour, scripts. Un portable et un serveur n’ont pas la même. Si un portable a la policy des PC fixes, on ne sera jamais prévenu que sa batterie est usée.',
  compare: () => [
    ['📜', 'Policy', 'Se choisit sur la fiche du PC › Paramètres.'],
    ['🔔', 'Condition', 'Une règle d’alerte : « si le disque dépasse 90 %, prévenir ».'],
    ['💼', 'Postes - Portables', 'La policy adaptée aux ordinateurs portables.'],
  ],
  paths: () => [PATH_NJ],
  notes: () => ['Fiche › Paramètres › Stratégie (policy) › Enregistrer.', 'Administration (⚙) › Stratégies › la policy › Conditions.'],
  start: () => 'Aller au PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    const pc = newPC(v, { host: 'PC-TECH-01' });
    const m = z3Model(v, newPC(v, { host: v.u.host }), { inside: true });
    return wrap(ptDesk({ S, v, pc, model: m }).el, ex(S, [{ id: 'ask', kind: 'ask', title: '💼 En plus', questions: [{ q: 'Une condition que « Postes - Portables » surveille en plus :', a: (t) => /batterie|bitlocker/i.test(t), sol: 'BitLocker désactivé', ph: 'une condition', why: 'Administration › Stratégies › Postes - Portables › Conditions.' }] }]));
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Trouve ${v.u.host}.`)) return;
    if (e.type === 'nj-device' && e.id === 'new') S.coach('Onglet « Paramètres » : la stratégie.');
    if (e.type === 'nj-policy' && e.id === 'new') { if (e.policy === 'Postes - Portables') { st.ok = true; S.coach('Policy changée ✓ Maintenant, va lire ses conditions : ⚙ Administration › Stratégies.'); } else S.coach(`« ${e.policy} » n’est pas celle des portables.`); }
    if (e.type === 'nj-admin' && e.page === 'policy') S.coach('L’onglet « Conditions » liste ce qui déclenche une alerte.');
  },
  objectives: [openNj('Sur ton PC : '), devNew(), { text: 'Donne-lui la policy « Postes - Portables ».', solution: 'Fiche › Paramètres › Stratégie : Postes - Portables › Enregistrer.', hints: ['Onglet « Paramètres ».', 'La liste « Stratégie (policy) », puis « Enregistrer ».'], done: (e) => e.type === 'nj-policy' && e.id === 'new' && e.policy === 'Postes - Portables' }, exObj('ask', 'Note une condition des portables.', 'Batterie usée ou BitLocker désactivé.')],
  lesson: () => ['La policy = ce que NinjaOne surveille et fait.', 'Fiche › Paramètres › Stratégie.', 'Le contenu : Administration › Stratégies.'],
  flemme: () => 'Fiche › Paramètres › policy.',
});

// ========== 4. Les champs personnalisés ==========
const champs = mission({
  id: 'poste-z3-champs', island: 'poste', zone: 3, n: 4, minutes: 11,
  title: 'L’étiquette dans la fiche',
  words: ['champperso', 'inventaire'],
  variant: v3,
  ticket: (v) => tk(v, `Fiche de ${v.u.host}`, `Sous le PC de ${v.u.full}, l’étiquette d’inventaire dit : ${v.inv}. Remplis ses champs personnalisés (inventaire, nom complet, service : ${v.u.service}). Ensuite, vérifie qu’on le retrouve en tapant le nom de ${v.u.first} dans la recherche.`, 'Remplir les champs personnalisés et vérifier la recherche.', 'On retrouve le PC par son numéro d’inventaire ou le nom de la personne.'),
  intro: () => '🧭 Les CHAMPS PERSONNALISÉS sont des cases qu’on ajoute à la fiche d’un appareil : numéro d’inventaire, nom complet, service… La recherche de NinjaOne lit le « Nom complet » : on retrouve le PC en tapant le nom de la personne.',
  schema: (v, st) => flow([['🏷️', v.inv, ''], ['📝', 'Champs', st.f ? '✓' : ''], ['🔍', 'Recherche', st.ok ? '✓' : '']], st.ok ? 2 : st.f ? 1 : 0),
  kid: () => 'Les champs personnalisés ajoutent à la fiche ce que l’agent ne peut pas deviner : le numéro d’inventaire, la personne à qui le PC est attribué. Vides, on ne sait plus à qui est un PC retrouvé dans un placard.',
  compare: () => [
    ['🔢', 'Numéro d’inventaire', 'Sur l’étiquette collée par l’entreprise.'],
    ['👤', 'Nom complet', 'La personne à qui le PC est attribué.'],
  ],
  paths: () => [PATH_NJ],
  notes: () => ['Les champs se remplissent à la main… ou par un script (zone des scripts).', 'Bien orthographier le nom : la recherche le lit tel quel.'],
  start: () => 'Aller au PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) { const m = z3Model(v, newPC(v, { host: v.u.host }), { inside: true }); return ptDesk({ S, v, pc: newPC(v, { host: 'PC-TECH-01' }), model: m }).el; },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Trouve ${v.u.host}.`)) return;
    if (e.type === 'nj-device' && e.id === 'new' && !st.f) S.coach('L’onglet « Champs personnalisés ».');
    if (e.type === 'nj-fields') { if (fieldsOk(e, v)) { st.f = true; S.coach(`Enregistré ✓ Maintenant, tape « ${v.u.full} » dans la recherche en haut.`); } else S.coach('Un champ n’est pas bon : relis le ticket (inventaire, nom complet, service).'); }
    if (e.type === 'nj-search' && st.f && e.n === 1) { st.ok = true; S.coach('Trouvé par le nom ✓'); }
  },
  objectives: [openNj('Sur ton PC : '), devNew(), fieldsObj, { text: (v) => `Vérifie : la recherche « ${v.u.full} » trouve le PC.`, solution: (v) => `Recherche en haut : ${v.u.full} › Entrée.`, hints: ['La barre de recherche tout en haut.'], done: (e, v, st) => st.f && e.type === 'nj-search' && e.n === 1 && e.q.toLowerCase().includes(v.u.last.toLowerCase()) }],
  lesson: () => ['Champs personnalisés : inventaire, nom complet, service.', 'La recherche lit le « Nom complet ».'],
  flemme: () => 'Fiche › Champs personnalisés.',
});

// ========== 5. Les alertes du nouveau PC ==========
const alertes = mission({
  id: 'poste-z3-alertes', island: 'poste', zone: 3, n: 5, minutes: 12,
  title: 'Le nouveau PC est déjà orange',
  words: ['correctif', 'agent'],
  variant: v3,
  ticket: (v) => tk(v, `${v.u.host} : Attention requise`, `${v.u.host} vient d’arriver dans NinjaOne et il est déjà « Attention requise ». Personne ne l’utilise encore : on peut le redémarrer quand on veut. Remets-le « Sain ».`, 'Lire les alertes, redémarrer, installer le correctif.', 'Le PC est « Sain ».'),
  intro: () => '🧭 Un PC « Attention requise » : on LIT d’abord ses alertes (Vue d’ensemble). Un « Redémarrage en attente » bloque l’installation des correctifs : on redémarre d’abord, puis on installe le correctif en échec (onglet « Correctifs »).',
  schema: (v, st) => flow([['🟠', 'Attention', ''], ['⟳', 'Redémarrer', st.rb ? '✓' : ''], ['🩹', 'Correctif', st.ok ? '✓' : ''], ['🟢', 'Sain', st.ok ? '✓' : '']], st.ok ? 3 : st.rb ? 2 : 0),
  kid: () => 'Un PC neuf affiche souvent une alerte dès son arrivée. Ici, un redémarrage est en attente et un correctif a échoué. On traite dans l’ordre : redémarrer d’abord, car le correctif échouera tant que ce n’est pas fait.',
  compare: () => [
    ['🔁', 'Redémarrage en attente', 'Une mise à jour précédente n’est pas terminée.'],
    ['🩹', 'Le correctif', 'Une mise à jour qui répare une faille ou un bug. On la relance après.'],
  ],
  paths: () => [PATH_NJ],
  notes: () => ['Si personne n’utilise le PC, on peut redémarrer sans prévenir.', 'Sinon : on prévient TOUJOURS avant.'],
  start: () => 'Aller au PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) { const m = z3Model(v, newPC(v, { host: v.u.host }), { inside: true, pendingReboot: true, patches: [{ kb: 'KB5048685', title: 'Mise à jour cumulative 2026-12', status: 'failed', reason: 'Redémarrage en attente' }] }); return ptDesk({ S, v, pc: newPC(v, { host: 'PC-TECH-01' }), model: m }).el; },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Trouve ${v.u.host} : il est orange.`)) return;
    if (e.type === 'nj-device' && e.id === 'new' && !st.rb) S.coach('« ⟳ Redémarrage en attente » : d’abord le bouton « ⟳ Redémarrer ».');
    if (e.type === 'nj-reboot' && e.id === 'new') { st.rb = true; S.coach('Redémarré. Maintenant : onglet « Correctifs » › Installer.'); }
    if (e.type === 'nj-patch-install' && !e.ok) S.coach('Échec : le redémarrage en attente bloque. Redémarre d’abord.');
    if (e.type === 'nj-patch-install' && e.ok) { st.ok = true; S.coach('Correctif installé ✓ Le PC est « Sain ».'); }
  },
  objectives: [openNj('Sur ton PC : '), devNew(), { text: 'Redémarre le PC depuis NinjaOne.', solution: '⟳ Redémarrer › Redémarrer.', hints: ['Le bouton « ⟳ Redémarrer » en haut de la fiche.'], done: (e) => e.type === 'nj-reboot' && e.id === 'new' }, { text: 'Installe le correctif en échec.', solution: 'Onglet « Correctifs » › KB5048685 › Installer.', hints: ['L’onglet « Correctifs ».'], done: (e) => e.type === 'nj-patch-install' && e.ok }],
  lesson: () => ['On lit les alertes avant d’agir.', 'Redémarrage en attente : redémarrer d’abord.', 'Puis installer le correctif.'],
  flemme: () => 'Redémarrer, puis correctif.',
});

// ========== 6. Boss : PC rangé chez le mauvais client ==========
const boss = mission({
  id: 'poste-z3-boss', island: 'poste', zone: 3, n: 6, minutes: 16, boss: true,
  title: 'PC rangé chez le mauvais client',
  words: ['agentmsi', 'policy', 'champperso'],
  variant: v3,
  ticket: (v) => tk(v, `Où est ${v.u.host} ?`, `Un collègue a installé l’agent sur le nouveau PC de ${v.u.full} (${v.u.host}, site « ${v.loc} ») avec un installateur qui traînait… Le PC est introuvable chez Entreprise ! Remets-le au bon endroit, vérifie sa policy, et remplis ses champs (étiquette ${v.inv}, service ${v.u.service}).`, 'Retrouver le PC, le déplacer, vérifier la policy, remplir les champs.', 'Le PC est chez le bon client, au bon endroit, bien rempli.'),
  intro: () => '👑 Le PC est chez un autre client. Dans sa fiche › Paramètres, on change l’Organisation et l’Emplacement : la policy de la bonne organisation s’applique toute seule. Puis les champs.',
  schema: (v, st) => flow([['🔍', 'Trouver', st.found ? '✓' : ''], ['🏢', 'Déplacer', st.mv ? '✓' : ''], ['📝', 'Champs', st.f ? '✓' : '']], st.f ? 2 : st.mv ? 1 : 0),
  kid: () => 'Un PC rangé chez le mauvais client reçoit les mauvais réglages et fausse les rapports. On le déplace vers la bonne organisation et le bon emplacement. Il prend alors leur policy. On finit en remplissant ses champs.',
  compare: () => [
    ['🏢', 'Déplacer', 'Fiche › Paramètres : organisation et emplacement.'],
    ['📜', 'La policy', 'Elle change avec l’emplacement : à vérifier.'],
    ['📝', 'Les champs', 'Numéro d’inventaire et nom de la personne.'],
  ],
  paths: () => [PATH_NJ],
  notes: () => ['La recherche cherche dans TOUTES les organisations.', 'Après le déplacement, vérifie la policy dans l’onglet Paramètres.'],
  start: () => 'Aller au PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    const m = z3Model(v, newPC(v, { host: v.u.host }), { inside: true, org: 'hor', loc: 'Boutique', canMove: true });
    return wrap(ptDesk({ S, v, pc: newPC(v, { host: 'PC-TECH-01' }), model: m }).el, ex(S, [{ id: 'ask', kind: 'ask', title: '📜 La policy', questions: [{ q: 'Sa policy, une fois rangé chez Entreprise :', a: ['Postes - Standard'], ph: 'nom', why: 'La policy de l’organisation pour le rôle Windows Desktop.' }] }]));
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Cherche ${v.u.host} : la recherche regarde chez tous les clients.`)) return;
    if (e.type === 'nj-device' && e.id === 'new') { st.found = true; if (!st.mv) S.coach('Regarde le fil d’Ariane : Agence Horizon › Boutique. Mauvais client ! Onglet « Paramètres » : Organisation et Emplacement.'); }
    if (e.type === 'nj-move') { if (e.org === 'ent' && e.location === v.loc) { st.mv = true; S.coach(`Déplacé ✓ Policy appliquée : ${e.policy}. Maintenant, les champs personnalisés.`); } else S.coach(`Pas encore : Entreprise, site « ${v.loc} ».`); }
    if (e.type === 'nj-fields') { if (fieldsOk(e, v)) { st.f = true; S.coach('Champs ✓'); } else S.coach('Un champ n’est pas bon : inventaire, nom complet, service.'); }
  },
  objectives: [
    { text: (v) => `Trouve ${v.u.host} dans NinjaOne.`, solution: (v) => `NinjaOne › recherche « ${v.u.host} » (ou Appareils, Organisation : toutes).`, hints: ['La recherche en haut cherche chez tous les clients.'], done: (e) => e.type === 'nj-device' && e.id === 'new' },
    { text: (v) => `Déplace-le chez Entreprise, site « ${v.loc} ».`, solution: (v) => `Fiche › Paramètres › Organisation : Entreprise › Emplacement : ${v.loc} › Déplacer.`, hints: ['Onglet « Paramètres » de la fiche.', 'Organisation, Emplacement, puis « Déplacer ».'], done: (e, v) => e.type === 'nj-move' && e.org === 'ent' && e.location === v.loc },
    fieldsObj, exObj('ask', 'Note sa nouvelle policy.', 'Postes - Standard'),
  ],
  lesson: () => ['Un mauvais installateur = un PC chez le mauvais client.', 'Fiche › Paramètres : Organisation + Emplacement › Déplacer.', 'La policy suit l’organisation.'],
  flemme: () => 'Paramètres › Déplacer › champs.',
});

export const POSTE_Z3 = [agent, apparait, policy, champs, alertes, boss];
