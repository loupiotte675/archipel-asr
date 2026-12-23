// Île Imprimantes · Zone 4 · « Rien ne sort ! » : dépannage. 2 causes possibles selon la partie :
//   job     : un document abîmé est bloqué en tête de la file d'attente → l'annuler (lui seul) ;
//   spooler : le service « Spouleur d'impression » est arrêté → le démarrer dans Services (services.msc).
// On commence par l'écran de l'imprimante (elle va bien), puis le serveur SRV-PRINT01 (on part du bureau).
import { mission } from '../engine.js';
import { printSchema } from '../schema.js';
import { printerPanel, printServer } from '../sim/printing.js';
import { printVariant, printModel, printerOf, RUN } from './imprimantes-serveur.js';
import { people, PATHS, openObj, deskCoach, viaOk } from './common.js';
import { h, pick, shuffle } from '../ui.js';

const CAUSES = { job: 'un document bloqué dans la file', spooler: 'le spouleur d’impression arrêté' };
const DOCS = ['Facture 2026-114.pdf', 'Planning semaine.xlsx', 'Courrier client.docx', 'Bon de commande.pdf', 'Notes réunion.docx', 'Relevé bancaire.pdf'];
const forcedCause = () => { const k = new URLSearchParams(location.search).get('cause'); return CAUSES[k] ? k : null; };
const svcRoute = (v) => (v.route === 'clic' ? 'Gestionnaire de serveur › Outils › Services' : '⊞ Windows + R › services.msc');

export default mission({
  id: 'imprimantes-z4-panne',
  island: 'imprimantes', zone: 8, n: 1, minutes: 9,
  title: 'Rien ne sort !',
  words: ['fileattente', 'spouleur', 'servicesmsc', 'serveurimp'],

  variant() {
    const b = printVariant();
    const cause = forcedCause() || pick(Object.keys(CAUSES));
    const names = people(5).filter((p) => p.login !== b.boss.login).slice(0, 3);
    const docs = shuffle(DOCS).slice(0, 3).map((doc, i) => ({ doc, owner: names[i].login, pages: 1 + (i * 3) % 7 }));
    const bad = { doc: pick(['Rapport annuel 2025.pdf', 'Catalogue complet.pdf', 'Photos salon.pptx']), owner: b.boss.login, pages: 148, stuck: cause === 'job' };
    return { ...b, cause, queue: cause === 'job' ? [bad, ...docs] : [...docs, { ...bad, pages: 12 }], bad };
  },
  ticket: (v) => ({
    from: v.boss.full, service: v.svcName, category: 'Impression › Rien ne sort',
    subject: 'Plus rien ne sort de l’imprimante !',
    message: [`Bonjour, depuis ce matin, plus rien ne sort de l’imprimante ${v.name}. J’ai relancé mon impression trois fois, mes collègues aussi. L’imprimante a l’air allumée pourtant… Tu peux regarder ? C’est urgent !`, fiche(v)],
    short: 'Trouve pourquoi les documents ne sortent plus, et répare sans effacer le travail des collègues.',
    solved: v.cause === 'job' ? 'Le document bloqué est annulé : tous les autres sont sortis.' : 'Le spouleur tourne à nouveau : tous les documents en attente sont sortis.',
  }),
  intro: () => '🧭 Un bon technicien commence par regarder l’imprimante elle-même. Puis le serveur SRV-PRINT01 : là, tu pars du bureau.',
  schema: (v, st) => printSchema({
    pcs: [{ name: `PC de ${v.boss.first}`, l1: st.fixed ? 'imprime ✓' : 'envoie…', l2: '', state: st.fixed ? 'ok' : 'neutral' }, { name: `PC ${v.code}`, l1: st.fixed ? 'imprime ✓' : 'envoie…', l2: '', state: st.fixed ? 'ok' : 'neutral' }],
    server: { name: 'SRV-PRINT01', l1: st.fixed ? 'file qui avance ✓' : st.found ? (v.cause === 'job' ? 'file bloquée ✗' : 'spouleur arrêté ✗') : 'documents coincés ?', l2: v.name, state: st.fixed ? 'ok' : 'bad' },
    printer: { name: `${v.p.brand} ${v.p.model}`, l1: v.pip, l2: st.tonerOk ? 'elle va bien ✓' : 'n’imprime rien', state: st.fixed ? 'ok' : st.tonerOk ? 'neutral' : 'bad', lcd: 'Prêt' },
    cables: { pc: 'ok', srv: st.fixed ? 'ok' : 'bad' }, flow: !!st.fixed,
  }),
  kid: () => 'Quand on imprime, le document va d’abord dans une file d’attente sur le serveur. Un service de Windows, le spouleur, envoie ensuite les documents un par un à l’imprimante. Si un document est en erreur ou si le spouleur est arrêté, plus personne n’imprime.',
  compare: () => [
    ['🧾', 'La file d’attente', 'La liste des documents à imprimer. Visible dans printmanagement.msc.'],
    ['⚠️', 'Un document bloqué', 'Il est en « Erreur » et retient tous les suivants. On l’annule.'],
    ['⚙️', 'Le spouleur d’impression', 'Le service Windows qui envoie les documents. Arrêté, les documents ne partent plus.'],
    ['📋', 'La console Services', 'services.msc : on y voit si le spouleur est « En cours d’exécution », et on peut le démarrer.'],
    ['🔍', 'Regarder l’imprimante d’abord', 'Allumée ? Du papier ? Un message à l’écran ? Dix secondes qui évitent de chercher au mauvais endroit.'],
  ],
  paths: (v) => [
    { goal: 'Vérifier l’imprimante', clic: ['son panneau', '☰ Menu', 'Toner', 'OK'], raccourci: 'pas de raccourci : on lit son écran' },
    PATHS.pm,
    ...(v.cause === 'spooler' ? [PATHS.services] : []),
  ],
  notes: () => [
    'Plusieurs personnes ne peuvent plus imprimer : le problème n’est sans doute pas sur un seul PC.',
    'Commence par l’imprimante (son écran), puis le serveur d’impression SRV-PRINT01.',
    'Règle d’or : répare sans effacer le travail des collègues.',
  ],
  start: () => 'Aller voir l’imprimante →',
  where: (v) => `Service ${v.svcName} · l’imprimante, puis le serveur SRV-PRINT01`,
  memo: (v) => fiche(v),

  sim(v, S) {
    const st = S.st;
    const printer = printerOf(v);
    const panel = printerPanel({ S, printer });
    const mine = { name: v.name, share: v.name, shared: true, driver: v.p.driver, port: v.pip, ip: v.pip, location: v.svcName, queue: v.queue.map((d) => ({ ...d })) };
    const model = printModel(v, { printers: [mine], spooler: v.cause === 'spooler' ? '' : RUN });
    st.mine = mine; st.model = model;
    const srv = printServer({ S, model });
    const tabsBar = h('div', { class: 'machines' });
    const wrap = h('div', {}, tabsBar, panel.el, srv.el);
    function showMachine(m) {
      panel.el.hidden = m !== 'prn'; srv.el.hidden = m !== 'srv';
      tabsBar.replaceChildren(
        h('button', { class: m === 'prn' ? 'on' : '', onclick: () => showMachine('prn') }, '🖨️ L’imprimante'),
        h('button', { class: m === 'srv' ? 'on' : '', onclick: () => showMachine('srv') }, '🖥️ Serveur SRV-PRINT01'));
      S.emit('machine', { m });
    }
    showMachine('prn');
    return wrap;
  },
  react(e, v, st, S) {
    const job = v.cause === 'job';
    if (e.type === 'pp-see' && e.key === 'toner' && !st.tonerOk) { st.tonerOk = true; S.coach('Toner à 75 %, écran « Prêt », pas d’erreur : l’imprimante va bien. Les documents sont coincés AVANT elle, sur le serveur. Passe sur « 🖥️ Serveur SRV-PRINT01 ».'); }
    if (e.type === 'machine' && e.m === 'srv' && !st.tonerOk) S.coach('D’abord, vérifie l’imprimante elle-même : son écran, son toner (☰ Menu › Toner).');
    if (e.type === 'app-open' && e.id === 'services' && viaOk(e.via, v.route)) (st.opened ||= {}).services = true;
    if (deskCoach(e, v, st, S, job ? { pm: '« Gestion de l’impression »' } : { pm: '« Gestion de l’impression »', services: 'la console « Services »' })) return;
    if (e.type === 'app-open' && e.id === 'pm' && viaOk(e.via, v.route) && job && !st.found) S.coach(`Regarde la ligne de ${v.name} : son état et son nombre de tâches. Touche-la deux fois › « Ouvrir la file d’attente… ».`);
    if (e.type === 'app-open' && e.id === 'services' && viaOk(e.via, v.route) && !st.fixed) S.coach(job ? 'Les services du serveur tournent tous. Le problème est ailleurs : regarde la file d’attente de l’imprimante.' : 'Voici tous les services du serveur. Cherche celui qui gère les impressions (son nom parle d’impression).');
    if (e.type === 'pm-spooler-down' && !job) {
      if (!st.found) { st.found = true; S.coach(`Trouvé : le service « Spouleur d’impression » ne tourne plus. C’est lui qui fait passer les documents. Démarre-le dans la console Services (${svcRoute(v)}).`); }
      else if (!st.fixed) S.coach(`Le spouleur est toujours arrêté. Console Services (${svcRoute(v)}) › Spouleur d’impression › Démarrer.`);
    }
    if (e.type === 'pm-queue' && job && e.printer === st.mine && !st.fixed) { st.found = true; S.coach('Voilà la file : le premier document est en « Erreur » et bloque tous ceux derrière lui. Touche-le, puis encore : « Annuler ».'); }
    if (e.type === 'pm-queue' && e.printer !== st.mine) S.coach(`Cette imprimante-là marche. Celle du ticket, c’est ${v.name}.`);
    if (e.type === 'q-cancel') {
      const hit = e.docs.some((d) => d.stuck);
      if (e.all) S.coach(hit ? 'Ça débloque… mais tu as aussi effacé les documents des collègues : ils devront tout relancer. La prochaine fois, annule seulement le document en « Erreur ».' : 'Tout est effacé.');
      else if (!hit) S.coach('Ce document-là n’était pas bloqué : son propriétaire devra le relancer. Celui qui bloque est marqué « Erreur ».');
      else S.coach('Document bloqué annulé ✓ Regarde : les autres sortent un par un.');
      if (hit) { st.fixed = true; st.all = e.all; }
    }
    if (e.type === 'svc-select' && e.svc === st.model.spooler && !job && e.svc.state !== RUN) S.coach('C’est lui : la colonne « État » est vide, il est arrêté. Touche-le encore › « Démarrer » (ou le lien à gauche).');
    if (e.type === 'svc-select' && e.svc !== st.model.spooler && !st.fixed) S.coach(job ? 'Les services tournent tous normalement ici. Le problème est dans la file d’attente.' : `« ${e.svc.name} » n’a rien à voir avec l’impression. Cherche celui qui gère les impressions.`);
    if (e.type === 'svc-action' && e.svc === st.model.spooler) {
      if (e.action === 'stop') S.coach('Oups : sans spouleur, plus rien ne s’imprime ! Redémarre-le vite.');
      else if (!job) { st.fixed = true; S.coach('Le spouleur tourne ✓ Retourne dans « Gestion de l’impression » : la file se vide toute seule.'); }
      else S.coach('Redémarrer le spouleur ne suffit pas : le document abîmé est toujours en tête de file. Il faut l’annuler.');
    }
    if (e.type === 'q-empty' && e.printer === st.mine && st.fixed) { st.empty = true; S.coach(st.all ? 'File vide. (Les collègues devront relancer leurs documents.)' : 'File vide : tous les documents sont sortis ✓ Personne n’a perdu son travail.'); }
  },
  objectives: [
    {
      text: 'Commence par l’imprimante : est-elle en panne ? Regarde son écran et son toner.',
      solution: '🖨️ ☰ Menu › ▼ ▼ Toner › OK.',
      hints: ['Touche « ☰ Menu » sur l’imprimante.', 'Avec ▼, choisis « Toner », puis OK.'],
      done: (e) => e.type === 'pp-see' && e.key === 'toner',
    },
    { ...openObj('pm', '« Gestion de l’impression »', PATHS.pm), text: (v) => (v.route === 'clic' ? 'Sur le serveur : ouvre « Gestion de l’impression » en cliquant (Gestionnaire de serveur › Outils).' : 'Sur le serveur : ouvre « Gestion de l’impression » avec ⊞ Windows + R.') },
    {
      text: (v) => `Trouve pourquoi les documents de ${v.name} ne sortent pas.`,
      solution: (v) => (v.cause === 'job' ? `Imprimantes › ${v.name} (état « Erreur ») › Ouvrir la file d’attente : le 1ᵉʳ document est en « Erreur - Impression ».` : 'Imprimantes › message ⛔ : le service Spouleur d’impression n’est pas en cours d’exécution.'),
      hints: [(v) => `Dans la console : SRV-PRINT01 › Imprimantes. Regarde la ligne de ${v.name}.`, (v) => (v.cause === 'job' ? 'Ouvre sa file d’attente (touche-la deux fois › « Ouvrir la file d’attente… »).' : 'Lis bien le message en rouge : quel service ne tourne plus ?')],
      done: (e, v, st) => (e.type === 'pm-queue' || e.type === 'pm-spooler-down') && !!st.found,
    },
    {
      text: 'Répare la cause, sans effacer le travail des collègues.',
      solution: (v) => (v.cause === 'job' ? `Dans la file : touche « ${v.bad.doc} » (Erreur), puis encore › Annuler › Oui.` : `${svcRoute(v)} › Spouleur d’impression › Démarrer.`),
      hints: [(v) => (v.cause === 'job' ? 'Le document qui bloque est marqué « Erreur ». Les autres attendent derrière lui.' : `Ouvre la console Services (${svcRoute(v)}).`), (v) => (v.cause === 'job' ? 'Touche-le, puis encore : « Annuler ». Seulement lui !' : 'Cherche « Spouleur d’impression » dans la liste, touche-le deux fois › Démarrer.')],
      done: (e, v, st) => (e.type === 'q-cancel' || e.type === 'svc-action') && !!st.fixed,
    },
    {
      text: 'Vérifie : la file d’attente se vide (les documents sortent).',
      solution: (v) => `Gestion de l’impression › ${v.name} : « Prêt », 0 tâche.`,
      hints: ['Attends quelques secondes : les documents sortent un par un.', (v) => `Regarde la colonne « Tâches » de ${v.name} (ou sa file d’attente).`],
      done: (e, v, st) => e.type === 'q-empty' && !!st.empty,
    },
  ],
  quizzes: [
    {
      after: 0,
      q: () => 'L’imprimante dit « Prêt » et le toner est à 75 %. Qu’est-ce que ça t’apprend ?',
      options: () => [
        { t: 'Que l’imprimante va bien : le problème est avant elle (le serveur)', ok: true, f: 'Oui ! On élimine les causes une par une, en partant de l’appareil.' },
        { t: 'Qu’il faut changer l’imprimante', f: 'Non : elle est prête et a du toner. Elle attend juste qu’on lui envoie quelque chose.' },
        { t: 'Rien du tout', f: 'Si : on sait maintenant que l’imprimante n’est pas en cause. C’est déjà la moitié du diagnostic !' },
      ],
    },
    {
      after: 3,
      q: (v) => (v.cause === 'job' ? 'Pourquoi annuler SEULEMENT le document bloqué ?' : 'Que fait le service « Spouleur d’impression » ?'),
      options: (v) => (v.cause === 'job' ? [
        { t: 'Pour que les collègues n’aient pas à relancer leurs impressions', ok: true, f: 'Exactement : leurs documents étaient bons, ils attendaient juste leur tour.' },
        { t: 'Parce qu’on n’a pas le droit d’annuler les autres', f: 'L’administrateur peut tout annuler… mais ce serait faire perdre du travail aux autres pour rien.' },
        { t: 'Ça ne change rien', f: 'Si : « Annuler tous les documents » efface aussi le travail des collègues.' },
      ] : [
        { t: 'Il range les documents dans la file et les envoie à l’imprimante, un par un', ok: true, f: 'Oui : c’est la « caissière » de l’impression. Sans lui, la file reste bloquée.' },
        { t: 'Il donne une adresse IP à l’imprimante', f: 'Non, ça c’est le réseau (DHCP ou adresse fixe).' },
        { t: 'Il installe les pilotes', f: 'Non : il gère la file d’attente des documents.' },
      ]),
    },
  ],
  lesson: (v) => [
    'D’abord l’imprimante (écran, toner, papier), puis le serveur d’impression.',
    'Gestion de l’impression › Imprimantes : état « Erreur » ? Ouvre la file d’attente et annule SEULEMENT le document en erreur.',
    'Message « spouleur pas en cours d’exécution » : console Services (Gestionnaire de serveur › Outils, ou ⊞ + R services.msc) › Spouleur d’impression › Démarrer.',
    `Aujourd’hui, c’était : ${CAUSES[v.cause]}.`,
  ],
  flemme: (v) => (v.cause === 'job' ? 'Écran de l’imprimante › printmanagement.msc › file d’attente › annuler le document en Erreur.' : 'Écran de l’imprimante › printmanagement.msc › services.msc › Spouleur d’impression › Démarrer.'),
});

function fiche(v) {
  return h('div', { class: 'fiche' }, h('b', {}, '📋 À savoir'),
    [['Imprimante', v.name], ['Serveur d’impression', 'SRV-PRINT01'], ['Qui est touché', 'tout le service']].map(([k, x]) => h('div', {}, h('span', {}, k), h('code', {}, x))),
    h('div', { class: 'q' }, h('span', {}, 'L’imprimante va bien ?'), h('code', {}, '? (son écran)')),
    h('div', { class: 'q' }, h('span', {}, 'La cause'), h('code', {}, '? (sur le serveur)')));
}
