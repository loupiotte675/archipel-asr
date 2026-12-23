// Île Support · Zone 4 · Aider à distance avec NinjaOne : lire la fiche, prévenir avant de prendre la main,
// le spouleur, le disque plein, la mise à jour en échec, le PC hors ligne, et le boss « sans déranger personne ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { exObj } from './telephonie-common.js';
import { h } from '../ui.js';
import { SAM, ME, PATH_NJ, PATH_DEV, svVariant, njModel, njDesk, openNj, njCoach, devObj, devCoach, devOf, tkt, flow, saveObj, de2, upName, breakSpooler, breakDisk, breakPatch, breakOffline } from './support-common.js';

const PATH_SPOOL = { goal: 'Redémarrer le spouleur à distance', clic: ['fiche du PC', '>_ Outils', 'Services', 'Spouleur d’impression', 'Démarrer (ou Redémarrer)'], raccourci: ['fiche du PC', '>_ Outils', 'Terminal (PowerShell)', 'Restart-Service Spooler'] };
const PATH_SCRIPT = { goal: 'Lancer un script de nettoyage', clic: ['fiche du PC', '▶ Exécuter', 'Nettoyage disque', 'Exécuter'], raccourci: ['fiche du PC', '▶ Exécuter', 'Nettoyage disque', 'Exécuter'] };
const PATH_PATCH = { goal: 'Installer une mise à jour en échec', clic: ['fiche du PC', 'onglet « Correctifs »', 'Installer'], raccourci: ['fiche du PC', 'onglet « Correctifs »', 'Installer'] };
const spoolWay = (e, v) => (v.route === 'clic' ? e.via !== 'term' : e.via === 'term');
function spoolObj(who = (v) => v.u) {
  return {
    text: (v) => (v.route === 'clic' ? 'Redémarre le spouleur par Outils › Services.' : 'Redémarre le spouleur par Outils › Terminal (Restart-Service Spooler).'),
    solution: (v) => (v.route === 'clic' ? '>_ Outils › Services › « Spouleur d’impression » › Démarrer.' : '>_ Outils › Terminal (PowerShell) › Restart-Service Spooler.'),
    hints: [(v) => (v.route === 'clic' ? 'Le bouton « >_ Outils » en haut de la fiche.' : 'Le bouton « >_ Outils », puis « Terminal (PowerShell) ».'), (v) => (v.route === 'clic' ? 'La ligne « Spouleur d’impression » : bouton Démarrer (il est arrêté).' : 'Tape : Restart-Service Spooler, puis Entrée.')],
    done: (e, v) => e.type === 'nj-service' && e.id === who(v).id && e.name === 'Spooler' && e.status === 'Running' && spoolWay(e, v),
  };
}
function spoolCoach(e, v, st, S) {
  if (e.type === 'nj-service' && e.name === 'Spooler' && e.status === 'Running') {
    if (!spoolWay(e, v)) { S.coach(v.route === 'clic' ? 'Ça marche aussi ! Mais aujourd’hui on clique : Outils › Services.' : 'Ça marche aussi ! Mais aujourd’hui on tape la commande : Outils › Terminal › Restart-Service Spooler.'); return true; }
    S.coach('Spouleur redémarré ✓ L’alerte disparaît de la fiche.'); return true;
  }
  if (e.type === 'nj-term' && /get-service/i.test(e.cmd)) { S.coach('Bonne idée de regarder d’abord l’état (Get-Service). Maintenant : Restart-Service Spooler.'); return true; }
  return false;
}
const scriptObj = (who = (v) => v.u) => ({ text: 'Lance le script « Nettoyage disque ».', solution: '▶ Exécuter › « Nettoyage disque (Temp, corbeille, DISM) » › Exécuter.', hints: ['Le bouton « ▶ Exécuter » en haut de la fiche.', 'Le script de nettoyage, puis Exécuter.'], done: (e, v) => e.type === 'nj-script' && e.id === who(v).id && /Nettoyage/.test(e.name) && e.ok !== false });
const patchOk = (who = (v) => v.u) => ({ text: 'Installe la mise à jour (elle doit réussir).', solution: 'Après le redémarrage : onglet « Correctifs » › Installer.', hints: ['Onglet « Correctifs » de la fiche.', 'Si ça échoue : redémarrage en attente. Redémarre d’abord (en prévenant), puis relance.'], done: (e, v) => e.type === 'nj-patch-install' && e.id === who(v).id && e.ok });
const remoteWarn = (e, st, S) => { if (e.type === 'nj-remote') { st.remote = true; S.coach('Remote ouvre une session sur l’écran de la personne : elle est dérangée. Ici, les Outils et les scripts suffisent, sans déranger.'); return true; } return false; };

// ========== 1. Trouver le PC et lire sa fiche ==========
const fiche = mission({
  id: 'support-z4-fiche', island: 'support', zone: 4, n: 1, minutes: 10,
  title: 'Lire la fiche du PC',
  words: ['rmm', 'agent'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: v.u.full, service: v.u.service, host: '(ne sait pas)', category: 'Poste › Question', subject: 'Mon PC a un souci ?', message: 'Bonjour, mon PC affiche parfois une bulle « espace disque faible ». C’est grave ?', short: 'Trouver le PC, lire ses alertes, son disque et son historique.', solved: 'Tu as lu la fiche du PC sans te déplacer.' }),
  intro: () => '🧭 Avant d’agir, on LIT la fiche du PC : son état, ses alertes, son disque, ce qui s’est passé dernièrement (Activités).',
  schema: (v, st) => flow([['🔎', 'Trouver', v.u.first], ['📋', 'Vue d’ensemble', 'alertes, disque'], ['🕐', 'Activités', 'l’historique']], st.act ? 2 : st.dev ? 1 : 0),
  kid: () => 'Avant d’agir sur un PC, on lit sa fiche dans NinjaOne : état, alertes, espace disque, dernières actions. On y voit souvent la cause, comme un disque plein ou une mise à jour faite la veille.',
  compare: () => [
    ['📋', 'Vue d’ensemble', 'État général, alertes, matériel, dernier utilisateur.'],
    ['🕐', 'Activités', 'L’historique : ce qui a été fait, par qui, quand.'],
  ],
  paths: () => [PATH_NJ, PATH_DEV],
  notes: () => ['La pastille en haut de la fiche : « Sain », « Attention requise » ou « Hors ligne ».', 'Les Activités disent ce que les collègues ont déjà fait.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    const m = njModel(v, (m2) => { const d = devOf(m2, v.u); breakDisk(d, 14); d.disks[0].size = 237; d.activities.unshift({ t: 'Lundi 10:40', text: `Script « Nettoyage disque » lancé — par Sam Durand` }); });
    const d = njDesk({ S, v, model: m });
    const ex = exercises(S, [{ id: 'ask', kind: 'ask', title: '📋 Ce que dit la fiche', questions: [{ q: 'Espace libre sur C: (en Go) :', a: ['14', '14 go', '14go'], ph: 'nombre', why: 'Ligne « Disque C: » de la Vue d’ensemble.' }, { q: 'Qui a déjà lancé un nettoyage lundi ?', a: ['sam', 'sam durand'], ph: 'Prénom', why: 'Onglet « Activités ».' }] }]);
    return h('div', {}, d.el, ex.el);
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Trouve le PC ${de2(v.u.first)}.`)) return;
    if (devCoach(e, v, st, S)) return;
    if (e.type === 'nj-device' && e.id === v.u.id) { st.dev = true; S.coach('« Attention requise » : regarde l’alerte et le disque C:. Puis l’onglet « Activités ».'); }
    if (e.type === 'nj-tab' && e.tab === 'activities') st.act = true;
  },
  objectives: [openNj(), devObj(), { text: 'Ouvre l’onglet « Activités ».', solution: 'Fiche du PC › onglet « Activités ».', hints: ['Les onglets sous le nom du PC.', '« Activités ».'], done: (e) => e.type === 'nj-tab' && e.tab === 'activities' }, exObj('ask', 'Note l’espace libre et qui a déjà agi.', '14 Go · Sam.')],
  quizzes: [{ after: 3, q: () => 'Pourquoi lire les Activités avant d’agir ?', options: () => [{ t: 'Pour ne pas refaire ce qu’un collègue a déjà fait', ok: true, f: 'Oui : ici, un nettoyage a déjà été lancé lundi. Il faut chercher plus loin.' }, { t: 'Ça ne sert à rien', f: 'Si : on évite de répéter ce qui n’a pas marché.' }] }],
  lesson: () => ['On lit la fiche avant d’agir.', 'Vue d’ensemble : état, alertes, disque.', 'Activités : ce qui a déjà été fait.'],
  flemme: () => 'Fiche : Vue d’ensemble puis Activités.',
});

// ========== 2. Prévenir avant de prendre la main ==========
const prevenir = mission({
  id: 'support-z4-prevenir', island: 'support', zone: 4, n: 2, minutes: 10,
  title: 'Remote ou Outils ?',
  words: ['remote'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: v.u.host, category: 'Formation › Distance', subject: 'Sans déranger', message: `${v.u.first} est en rendez-vous client. Vérifie quand même l’état de ses services d’impression, SANS prendre son écran.`, short: 'Regarder les services avec les Outils, sans Remote ni chat.', solved: 'Tu as vérifié sans déranger.' }),
  intro: () => '🧭 Deux façons d’agir à distance. REMOTE : on voit et on pilote l’écran (la personne le voit, on la prévient). OUTILS : services, terminal, fichiers… en coulisses, sans toucher à son écran.',
  schema: (v, st) => flow([['🖥️', 'Remote', 'son écran'], ['🛠️', 'Outils', 'en coulisses'], ['✅', 'Services', st.ok ? 'vérifiés' : '']], st.ok ? 2 : 1),
  kid: () => 'Il y a deux façons de travailler à distance. Remote prend la main sur l’écran : la personne est interrompue et doit être d’accord. Outils agit en arrière-plan. Quand c’est possible, on choisit Outils pour ne pas la déranger.',
  compare: () => [
    ['🖥️', 'Remote', 'On voit et on utilise son écran. Accord obligatoire.'],
    ['🛠️', 'Outils', 'Services, terminal, fichiers, sans voir l’écran.'],
    ['💬', 'Chat', 'Une fenêtre s’ouvre sur son écran : seulement si on l’a prévenue.'],
  ],
  paths: () => [PATH_NJ, PATH_DEV, { goal: 'Voir les services sans déranger', clic: ['fiche du PC', '>_ Outils', 'Services'], raccourci: ['fiche du PC', '>_ Outils', 'Terminal', 'Get-Service'] }],
  notes: () => ['Les Outils tournent en « SYSTEM » et tout est noté dans les Activités.', 'Remote et chat : seulement avec l’accord de la personne.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    const d = njDesk({ S, v, model: njModel(v) });
    const ex = exercises(S, [{ id: 'sort', kind: 'sort', title: '🖥️ ou 🛠️ ?', cats: [{ id: 'r', label: '🖥️ Remote (avec accord)' }, { id: 't', label: '🛠️ Outils (sans déranger)' }], items: [
      { t: 'Redémarrer le spouleur', cat: 't', why: 'Outils › Services : rien à voir sur l’écran.' }, { t: 'Montrer à la personne où est un bouton dans Word', cat: 'r', why: 'Il faut voir son écran ensemble.' },
      { t: 'Lire l’espace disque', cat: 't', why: 'C’est sur la fiche, ou dans le terminal.' }, { t: 'Voir le message d’erreur qu’elle n’arrive pas à lire', cat: 'r', why: 'On regarde son écran avec elle.' },
      { t: 'Lancer un script de nettoyage', cat: 't', why: 'Un script tourne en coulisses.' }, { t: 'Régler son imprimante par défaut dans sa session', cat: 'r', why: 'C’est dans SA session : on la voit avec elle.' }] }]);
    return h('div', {}, d.el, ex.el);
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Trouve le PC ${de2(v.u.first)}.`)) return;
    if (devCoach(e, v, st, S)) return;
    if (e.type === 'nj-remote') S.coach(`${v.u.first} est en rendez-vous : Remote ouvrirait une session sur son écran, sans son accord. Les Outils suffisent.`);
    if ((e.type === 'nj-tool' && e.tool === 'services') || (e.type === 'nj-term' && /get-service/i.test(e.cmd))) { st.ok = true; S.coach('Tout est vu sans toucher à son écran. Et c’est noté dans les Activités.'); }
  },
  objectives: [exObj('sort', 'Range : Remote ou Outils ?', 'Ce qui se voit sur l’écran = Remote ; le reste = Outils.'), openNj(), devObj(),
    { text: (v) => (v.route === 'clic' ? 'Regarde ses services : >_ Outils › Services.' : 'Regarde ses services : >_ Outils › Terminal › Get-Service.'), solution: (v) => (v.route === 'clic' ? '>_ Outils › Services.' : '>_ Outils › Terminal (PowerShell) › Get-Service.'), hints: ['Le bouton « >_ Outils ».', (v) => (v.route === 'clic' ? '« Services ».' : 'Tape Get-Service puis Entrée.')], done: (e, v) => (v.route === 'clic' ? e.type === 'nj-tool' && e.tool === 'services' : e.type === 'nj-term' && /get-service/i.test(e.cmd)) }],
  lesson: () => ['Remote = son écran : seulement avec son accord.', 'Outils = en coulisses, sans déranger.', 'Tout ce qu’on fait est noté dans les Activités.'],
  flemme: () => 'Sans déranger : Outils, pas Remote.',
});

// ========== 3. L'impression bloquée ==========
const spouleur = mission({
  id: 'support-z4-spouleur', island: 'support', zone: 4, n: 3, minutes: 11,
  title: 'L’impression bloquée',
  words: ['spouleur'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: v.u.full, service: v.u.service, host: v.u.host, category: 'Impression', subject: 'Plus rien ne sort de l’imprimante', message: 'Mes impressions restent « en attente » et rien ne sort. Mes collègues impriment sans souci sur la même imprimante.', short: 'Redémarrer le spouleur à distance, puis passer le ticket en Résolu.', solved: 'Les impressions repartent.' }),
  intro: () => '🧭 Les collègues impriment, pas elle : c’est SON PC. Le service « Spouleur d’impression » est arrêté. On le redémarre à distance, sans la déranger.',
  schema: (v, st) => flow([['📄', 'Impressions', 'en attente'], ['⚙️', 'Spouleur', st.fix ? 'redémarré' : 'arrêté'], ['🖨️', 'Imprimante', st.fix ? 'ça sort !' : '']], st.fix ? 2 : 0, st.fix ? -1 : 1),
  kid: () => 'Le spouleur d’impression est le service Windows qui reçoit les documents et les envoie à l’imprimante. S’il se bloque, tout reste « en attente » et rien ne sort. Le redémarrer règle la plupart des cas.',
  compare: () => [
    ['⚙️', 'Spouleur', 'Service Windows, nommé Spooler. Visible dans services.msc ou dans Outils › Services.'],
    ['📚', 'Impressions « en attente »', 'Le signe à reconnaître : la liste s’allonge et rien ne s’imprime.'],
  ],
  paths: () => [PATH_NJ, PATH_DEV, PATH_SPOOL],
  notes: () => ['Le nom du service : « Spouleur d’impression » (Spooler).', 'Commande : Restart-Service Spooler (ou Start-Service s’il est arrêté).'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) { return njDesk({ S, v, model: njModel(v, (m) => { breakSpooler(devOf(m, v.u)); tkt(m, { id: v.tk, subject: 'Impression - documents bloqués en attente', requester: upName(v.u), device: v.u.id, status: 'En cours', assignee: ME }); }) }).el; },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Trouve le PC ${de2(v.u.first)}.`)) return;
    if (devCoach(e, v, st, S)) return;
    if (e.type === 'nj-comment' && e.id === v.tk && e.priv) st.note = true;
    if (e.type === 'nj-device' && e.id === v.u.id) S.coach('Regarde l’alerte : « Spouleur d’impression arrêté ». On le redémarre avec les Outils.');
    if (remoteWarn(e, st, S)) return;
    if (spoolCoach(e, v, st, S)) { if (e.type === 'nj-service' && spoolWay(e, v)) st.fix = true; return; }
    if (e.type === 'nj-ticket-saved' && e.id === v.tk && e.status === 'Fermé') S.coach('« Résolu », jamais « Fermé » directement.');
  },
  objectives: [openNj(), devObj(), spoolObj(), saveObj((v) => `Passe le ticket ${v.tk} en « Résolu », avec une note privée (ce que tu as fait).`, (v) => v.tk, (e, v, st) => e.status === 'Résolu' && !!st.note, 'Ticket › note privée « Spouleur redémarré via Outils » › statut « Résolu » › Enregistrer.', ['La note : ce que tu as fait, avec le chemin.', 'Statut « Résolu ».'])],
  lesson: () => ['Un seul PC touché : on regarde ce PC.', 'Spouleur arrêté → Outils › Services, ou Restart-Service Spooler.', 'Note privée, puis « Résolu ».'],
  flemme: () => 'Restart-Service Spooler, puis Résolu.',
});

// ========== 4. Le disque plein ==========
const disque = mission({
  id: 'support-z4-disque', island: 'support', zone: 4, n: 4, minutes: 10,
  title: 'Le disque plein',
  words: ['rmm'],
  variant: () => ({ ...svVariant(), free0: [6, 7, 8, 9][Math.floor(Math.random() * 4)] }),
  ticket: (v) => ({ from: 'Alerte NinjaOne', service: 'Supervision', host: v.u.host, category: 'Alerte › Disque', subject: 'Low disk space : C: sous 10 %', message: `NinjaOne signale que le disque C: du PC ${de2(v.u.first)} est presque plein. ${v.u.first} travaille dessus : pas question de prendre son écran.`, short: 'Lancer le script de nettoyage, vérifier l’espace libéré.', solved: 'Le disque respire de nouveau.' }),
  intro: () => '🧭 Un disque presque plein ralentit tout et bloque les mises à jour. Un script de nettoyage (fichiers temporaires, corbeille, vieux fichiers de mise à jour) tourne en coulisses.',
  schema: (v, st) => flow([['💾', 'C:', `${v.free0} Go libres`], ['🧹', 'Script', 'nettoyage'], ['✅', 'C:', st.ok ? `${v.free0 + 31} Go libres` : '?']], st.ok ? 2 : 0, st.ok ? -1 : 0),
  kid: () => 'Quand le disque C: est presque plein, Windows ralentit et les mises à jour échouent. On supprime d’abord les fichiers temporaires, qui ne servent plus. On ne touche jamais aux documents de la personne sans son accord.',
  compare: () => [
    ['🗑️', 'Fichiers temporaires', 'Restes d’installations et de mises à jour : suppression sans risque.'],
    ['🧹', 'Le script', 'Un nettoyage lancé depuis NinjaOne, sans interrompre la personne.'],
    ['📄', 'Les documents', 'On n’y touche JAMAIS sans demander.'],
  ],
  paths: () => [PATH_NJ, PATH_DEV, PATH_SCRIPT],
  notes: () => ['Sous 10 % de libre, NinjaOne envoie une alerte.', 'Le script ne touche pas aux documents de la personne.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    const d = njDesk({ S, v, model: njModel(v, (m) => breakDisk(devOf(m, v.u), v.free0)) });
    const ex = exercises(S, [{ id: 'ask', kind: 'ask', title: '💾 Après le ménage', questions: [{ q: 'Espace libre sur C: maintenant (en Go) :', a: [String(v.free0 + 31), `${v.free0 + 31} go`], ph: 'nombre', why: 'Relis la Vue d’ensemble (ou le message du script).' }] }]);
    return h('div', {}, d.el, ex.el);
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, 'L’alerte est sur le tableau de bord. Ouvre le PC.')) return;
    if (devCoach(e, v, st, S)) return;
    if (remoteWarn(e, st, S)) return;
    if (e.type === 'nj-script' && /Nettoyage/.test(e.name)) { st.ok = true; S.coach(`${e.out || 'Nettoyage terminé'}. L’alerte disparaît.`); }
  },
  objectives: [openNj(), devObj(), scriptObj(), exObj('ask', 'Note l’espace libre maintenant.', (v) => `${v.free0 + 31} Go.`)],
  lesson: () => ['Disque sous 10 % = alerte.', 'Un script de nettoyage tourne sans déranger.', 'On ne touche jamais aux documents de la personne.'],
  flemme: () => '▶ Exécuter › Nettoyage disque.',
});

// ========== 5. La mise à jour en échec ==========
const maj = mission({
  id: 'support-z4-maj', island: 'support', zone: 4, n: 5, minutes: 12,
  title: 'La mise à jour en échec',
  words: ['rmm'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: 'Alerte NinjaOne', service: 'Correctifs', host: v.u.host, category: 'Alerte › Correctifs', subject: 'Correctif en échec : KB5048685', message: `La mise à jour de décembre a échoué sur le PC ${de2(v.u.first)}. Installe-la. Si un redémarrage est nécessaire, préviens ${v.u.first} AVANT (commentaire public dans le ticket ${v.tk}).`, short: 'Comprendre l’échec, prévenir, redémarrer, réinstaller.', solved: 'La mise à jour est installée.' }),
  intro: () => '🧭 « Redémarrage en attente » : Windows attend un redémarrage pour finir une ancienne installation. Tant qu’il n’a pas redémarré, la nouvelle échoue. On prévient, on redémarre, on relance.',
  schema: (v, st) => flow([['❌', 'KB5048685', 'en échec'], ['✉️', 'Prévenir', st.warn ? '✓' : ''], ['⟳', 'Redémarrer', st.boot ? '✓' : ''], ['✅', 'Installer', st.ok ? '✓' : '']], st.ok ? 3 : st.boot ? 2 : st.warn ? 1 : 0, st.ok ? -1 : 0),
  kid: () => 'Certaines mises à jour ne se terminent qu’au redémarrage. Tant qu’il n’a pas eu lieu, les suivantes échouent. La fiche du PC affiche « redémarrage en attente ». On prévient la personne, on redémarre, puis on relance la mise à jour.',
  compare: () => [
    ['⟳', 'Redémarrage en attente', 'Une mise à jour précédente n’est pas terminée. Elle bloque les suivantes.'],
    ['✉️', 'Prévenir', 'Redémarrer, c’est fermer tous ses programmes : on prévient toujours.'],
  ],
  paths: () => [PATH_NJ, PATH_DEV, PATH_PATCH],
  notes: () => ['« ⟳ Redémarrer » dans NinjaOne : immédiat, sans demander à la personne. D’où l’avertissement.', 'Après le redémarrage, on relance « Installer ».'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) { return njDesk({ S, v, model: njModel(v, (m) => { breakPatch(devOf(m, v.u)); tkt(m, { id: v.tk, subject: 'Correctifs - KB5048685 en échec', requester: upName(v.u), device: v.u.id, status: 'En cours', assignee: ME }); }) }).el; },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Ouvre le PC ${de2(v.u.first)}, onglet « Correctifs ».`)) return;
    if (devCoach(e, v, st, S)) return;
    if (e.type === 'nj-patch-install' && !e.ok) S.coach(`Échec : un redémarrage est en attente. Préviens ${v.u.first} (commentaire public dans le ticket ${v.tk}), puis redémarre.`);
    if (e.type === 'nj-comment' && e.id === v.tk && !e.priv) { st.warn = true; S.coach('Prévenu(e) ✓ Tu peux redémarrer.'); }
    if (e.type === 'nj-reboot' && e.id === v.u.id) { if (!st.warn) S.coach(`Tu as redémarré sans prévenir : ${v.u.first} a peut-être perdu son travail. La prochaine fois, d’abord le message !`); else st.boot = true; }
    if (e.type === 'nj-patch-install' && e.ok) st.ok = true;
  },
  objectives: [openNj(), devObj(),
    { text: 'Essaie d’installer la mise à jour (onglet « Correctifs »).', solution: 'Onglet « Correctifs » › Installer.', hints: ['Les onglets de la fiche : « Correctifs ».', 'Le bouton « Installer » sur la ligne en échec.'], done: (e, v) => e.type === 'nj-patch-install' && e.id === v.u.id },
    { text: (v) => `Préviens ${v.u.first} : commentaire PUBLIC dans le ticket ${v.tk}.`, solution: (v) => `Ticket ${v.tk} › « ✉️ Public » › « Je redémarre votre PC dans 5 minutes, enregistrez votre travail. » › Enregistrer.`, hints: ['Menu « Gestion des tickets », le ticket.', '« ✉️ Public », un message clair, Enregistrer.'], done: (e, v) => e.type === 'nj-comment' && e.id === v.tk && !e.priv },
    { text: 'Redémarre le PC (⟳ Redémarrer).', solution: 'Fiche du PC › ⟳ Redémarrer › Redémarrer.', hints: ['Le bouton « ⟳ Redémarrer » de la fiche.', 'Confirme dans la fenêtre.'], done: (e, v, st) => e.type === 'nj-reboot' && e.id === v.u.id && st.warn },
    patchOk()],
  lesson: () => ['« Redémarrage en attente » fait échouer les mises à jour.', 'On prévient AVANT de redémarrer.', 'Après le redémarrage, on relance l’installation.'],
  flemme: () => 'Prévenir, redémarrer, réinstaller.',
});

// ========== 6. Le PC hors ligne ==========
const horsligne = mission({
  id: 'support-z4-horsligne', island: 'support', zone: 4, n: 6, minutes: 10,
  title: 'Le PC hors ligne',
  words: ['wol', 'agent'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: v.u.host, category: 'Poste › Distance', subject: 'PC injoignable', message: `Je dois installer un logiciel sur le PC ${de2(v.u.first)} ce soir, mais NinjaOne le dit « hors ligne ». ${v.u.first} est partie en le laissant branché. Réveille-le à distance.`, short: 'Voir que le PC est hors ligne, le réveiller (Wake on LAN).', solved: 'Le PC est de nouveau en ligne.' }),
  intro: () => '🧭 « Hors ligne » : NinjaOne n’entend plus l’agent du PC. Éteint ? câble ? agent arrêté ? S’il est juste éteint et branché, Wake on LAN le réveille par le réseau.',
  schema: (v, st) => flow([['💤', v.u.host, st.up ? 'réveillé' : 'hors ligne'], ['📡', 'Wake on LAN', 'par le réseau'], ['✅', 'En ligne', st.up ? '✓' : '']], st.up ? 2 : 0, st.up ? -1 : 0),
  kid: () => '« Hors ligne » veut dire que NinjaOne ne reçoit plus rien de l’agent du PC. Le PC est éteint, débranché du réseau, ou l’agent est arrêté. S’il est seulement éteint, Wake on LAN peut l’allumer : un autre PC du même réseau lui envoie un signal.',
  compare: () => [
    ['💤', 'Hors ligne', 'PC éteint, sans réseau, ou agent arrêté.'],
    ['📡', 'Wake on LAN', 'Le signal vise l’adresse MAC du PC. L’option doit être activée dans le PC, et celui-ci doit être branché.'],
    ['🛰️', 'L’agent', 'Le service NinjaRMMAgent : s’il s’arrête, le PC paraît hors ligne même allumé.'],
  ],
  paths: () => [PATH_NJ, PATH_DEV, { goal: 'Réveiller le PC', clic: ['fiche du PC', 'liste « Actions »', 'Wake on LAN'], raccourci: ['fiche du PC', 'liste « Actions »', 'Wake on LAN'] }],
  notes: () => ['Hors ligne = aucune action possible (Remote, Outils, scripts).', 'Si Wake on LAN ne marche pas : il faut un humain sur place (câble, bouton, service NinjaRMMAgent).'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    const d = njDesk({ S, v, model: njModel(v, (m) => breakOffline(devOf(m, v.u))) });
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '🛰️ Et si…', questions: [{ q: 'Le PC est allumé (la personne le voit), mais NinjaOne le dit hors ligne. Que vérifier ?', options: [{ t: 'Le service NinjaRMMAgent et le câble réseau', ok: true, f: 'Oui : l’agent arrêté ou le réseau coupé rendent le PC « muet ».' }, { t: 'L’imprimante', f: 'Rien à voir.' }, { t: 'Le fond d’écran', f: 'Non.' }] }] }]);
    return h('div', {}, d.el, ex.el);
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Trouve le PC ${de2(v.u.first)}.`)) return;
    if (devCoach(e, v, st, S)) return;
    if (e.type === 'nj-offline-action') S.coach('Hors ligne : NinjaOne ne peut rien faire dessus. Il faut d’abord le réveiller : liste « Actions » › Wake on LAN.');
    if (e.type === 'nj-wol' && e.ok) { st.up = true; S.coach('Réveillé ✓ Il est de nouveau en ligne : on peut travailler dessus.'); }
  },
  objectives: [openNj(), devObj(), { text: 'Réveille le PC : Actions › Wake on LAN.', solution: 'Fiche du PC › liste « Actions » › Wake on LAN.', hints: ['La liste « Actions ▾ » en haut de la fiche.', '« Wake on LAN ».'], done: (e, v) => e.type === 'nj-wol' && e.id === v.u.id && e.ok }, exObj('q', 'Réponds à la question.', 'L’agent NinjaRMMAgent et le câble.')],
  lesson: () => ['Hors ligne : NinjaOne n’entend plus l’agent.', 'Éteint mais branché : Wake on LAN.', 'Allumé mais hors ligne : agent ou câble.'],
  flemme: () => 'Actions › Wake on LAN.',
});

// ========== 7. 👑 Trois tickets sans déranger personne ==========
const boss = mission({
  id: 'support-z4-boss', island: 'support', zone: 4, n: 7, minutes: 16, boss: true,
  title: 'Trois tickets sans déranger',
  words: ['spouleur', 'rmm'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'NinjaOne', category: 'Support › Distance', subject: 'Trois alertes ce matin', message: `Trois alertes : l’impression bloquée chez ${v.u.first}, le disque plein chez ${v.u2.first}, une mise à jour en échec chez ${v.u3.first}. Règle tout à distance, sans prendre l’écran de personne. Pour le redémarrage, préviens par un commentaire public dans le ticket ${v.tk}.`, short: 'Spouleur, nettoyage, mise à jour : à distance.', solved: 'Trois alertes réglées sans déranger personne.' }),
  intro: () => '🧭 Tout ce qu’on a vu, sur trois PC. Les Outils et les scripts, jamais Remote. Et on prévient avant de redémarrer.',
  schema: (v, st) => flow([['🖨️', v.u.first, st.a ? '✓' : 'spouleur'], ['💾', v.u2.first, st.b ? '✓' : 'disque'], ['⟳', v.u3.first, st.c ? '✓' : 'mise à jour']], -1 + [st.a, st.b, st.c].filter(Boolean).length),
  kid: () => 'Trois tickets se règlent sans prendre la main sur l’écran. Le spouleur se redémarre avec les Outils, le disque se nettoie avec un script, et les mises à jour demandent un redémarrage annoncé. Les utilisateurs continuent à travailler.',
  compare: () => [
    ['🛠️', 'Outils', 'Spouleur : Services ou Restart-Service Spooler.'],
    ['🧹', 'Script', 'Nettoyage disque.'],
    ['⟳', 'Correctifs', 'Prévenir, redémarrer, réinstaller.'],
  ],
  paths: () => [PATH_NJ, PATH_SPOOL, PATH_SCRIPT, PATH_PATCH],
  notes: () => ['Le tableau de bord liste les alertes : on peut ouvrir chaque PC depuis là.', 'Aucun Remote : personne ne doit être dérangé.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) { return njDesk({ S, v, model: njModel(v, (m) => { breakSpooler(devOf(m, v.u)); breakDisk(devOf(m, v.u2)); breakPatch(devOf(m, v.u3)); tkt(m, { id: v.tk, subject: 'Correctifs - KB5048685 en échec', requester: upName(v.u3), device: v.u3.id, status: 'En cours', assignee: ME }); }) }).el; },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, 'Le tableau de bord montre les alertes : ouvre chaque PC.')) return;
    if (remoteWarn(e, st, S)) return;
    if (e.type === 'nj-service' && e.id === v.u.id && e.name === 'Spooler' && e.status === 'Running') { st.a = true; S.coach('Impression ✓'); }
    if (e.type === 'nj-script' && e.id === v.u2.id) { st.b = true; S.coach('Disque ✓'); }
    if (e.type === 'nj-comment' && e.id === v.tk && !e.priv) st.warn = true;
    if (e.type === 'nj-reboot' && e.id === v.u3.id && !st.warn) S.coach(`Redémarré sans prévenir ${v.u3.first} ! Le message d’abord, la prochaine fois.`);
    if (e.type === 'nj-patch-install' && e.id === v.u3.id && e.ok) { st.c = true; S.coach('Mise à jour ✓'); }
    if (e.type === 'nj-patch-install' && !e.ok) S.coach('Redémarrage en attente : préviens (ticket, public), redémarre, relance.');
  },
  objectives: [openNj(),
    { text: (v) => `Impression ${de2(v.u.first)} : redémarre le spouleur.`, solution: '>_ Outils › Services › Spouleur › Redémarrer (ou Restart-Service Spooler).', hints: ['Ouvre son PC depuis l’alerte du tableau de bord.', '>_ Outils.'], done: (e, v) => e.type === 'nj-service' && e.id === v.u.id && e.name === 'Spooler' && e.status === 'Running' },
    scriptObj((v) => v.u2),
    { text: (v) => `Préviens ${v.u3.first} avant le redémarrage (ticket ${v.tk}, commentaire public).`, solution: '« ✉️ Public » : « Je redémarre votre PC dans 5 minutes. »', hints: ['Gestion des tickets › le ticket des correctifs.', '« ✉️ Public ».'], done: (e, v) => e.type === 'nj-comment' && e.id === v.tk && !e.priv },
    patchOk((v) => v.u3)],
  lesson: () => ['Spouleur : Outils › Services.', 'Disque plein : script de nettoyage.', 'Mise à jour : prévenir, redémarrer, réinstaller.'],
  flemme: () => 'Spouleur, nettoyage, redémarrage prévenu : sans Remote.',
});

export const SUPPORT_Z4 = [fiche, prevenir, spouleur, disque, maj, horsligne, boss];
