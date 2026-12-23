// Île Support · Zone 2 · Poser les bonnes questions (simulateur : l'appel de l'utilisateur) : les 5 questions,
// ouvertes et fermées, le message exact, la portée, reproduire, et le boss « Plus rien ne marche ! ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { phoneCall } from '../sim/call.js';
import { exObj, machines } from './telephonie-common.js';
import { h } from '../ui.js';
import { PATH_NJ, PATH_DEV, PATH_TK, svVariant, njModel, njDesk, openNj, njCoach, devObj, devCoach, newTkObj, tkCoach, devOf, flow, de2, upName, goodSubject } from './support-common.js';

const FIVE = ['quoi', 'depuis', 'qui', 'change', 'msg'];
const PATH_CALL = { goal: 'Faire raconter la personne', clic: ['une question ouverte : « Que se passe-t-il exactement ? »'], raccourci: ['une question fermée pour vérifier : « C’est seulement dans Excel ? »'] };
const who = (u) => ({ name: u.full, service: u.service, host: u.host });
// L'appel + le PC du technicien, dans deux onglets.
function callAndPC(v, S, call, mod) {
  const c = phoneCall({ S, who: who(v.u), ...call });
  const d = njDesk({ S, v, model: njModel(v, mod) });
  S.st.call = c;
  return { c, d, el: machines(S, [{ id: 'call', label: '📞 L’appel', el: c.el }, { id: 'pc', label: '🖥️ Ton PC', el: d.el }], 'call').el };
}
function badQ(e, st, S) {
  if (e.type !== 'call-ask' || e.kind !== 'bad') return false;
  st.call?.setMood('😠');
  S.coach('Aïe : cette question accuse la personne. Elle se ferme et ne t’aide plus. On reste neutre : « Que s’est-il passé ? » plutôt que « Qu’avez-vous fait ? »');
  return true;
}
const askedAll = (ids) => (e, v, st) => { if (e.type === 'call-ask') (st.asked ||= new Set()).add(e.id); return e.type === 'call-ask' && ids.every((x) => st.asked?.has(x)); };

// ========== 1. Les 5 questions de base ==========
const cinq = mission({
  id: 'support-z2-cinq', island: 'support', zone: 2, n: 1, minutes: 12,
  title: 'Les 5 questions de base',
  words: ['questionouverte'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: `${v.u.full} (au téléphone)`, service: v.u.service, host: v.u.host, category: 'Appel entrant', subject: '« Mon ordinateur fait n’importe quoi »', message: '« Bonjour… mon ordinateur fait n’importe quoi, je n’arrive plus à travailler. »', short: 'Poser les 5 questions de base, puis vérifier la piste dans NinjaOne.', solved: 'Tu as trouvé la piste en posant les bonnes questions.' }),
  intro: () => '🧭 « Il fait n’importe quoi » ne dit rien. Avant de toucher à quoi que ce soit, 5 questions : QUOI exactement ? DEPUIS QUAND ? QUI d’autre ? Qu’est-ce qui a CHANGÉ ? Quel MESSAGE ?',
  schema: (v, st) => flow([['❓', 'Quoi ?', ''], ['🕐', 'Depuis quand ?', ''], ['👥', 'Qui d’autre ?', ''], ['🔄', 'Qu’est-ce qui a changé ?', ''], ['💬', 'Quel message ?', '']], (st.asked?.size || 0) - 1),
  kid: () => 'Avant de toucher au PC, on pose cinq questions : quoi, depuis quand, qui d’autre, qu’est-ce qui a changé, quel message. Les réponses éliminent la plupart des causes. Réparer sans questions, c’est souvent réparer autre chose.',
  compare: () => [
    ['❓', 'Les 5 questions', 'Quoi · depuis quand · qui d’autre · qu’est-ce qui a changé · quel message.'],
    ['🔄', '« Qu’est-ce qui a changé ? »', 'La plus utile : une panne suit souvent un changement récent (mot de passe, mise à jour, déménagement).'],
  ],
  paths: () => [PATH_CALL, PATH_NJ, PATH_DEV],
  notes: () => ['Les 5 questions : quoi, depuis quand, qui d’autre, qu’est-ce qui a changé, quel message exact.', 'Jamais de question qui accuse (« Vous avez fait une bêtise ? »).'],
  memo: () => 'Quoi ? · Depuis quand ? · Qui d’autre ? · Qu’est-ce qui a changé ? · Quel message ?',
  start: () => 'Décrocher →',
  where: (v) => `Au téléphone avec ${v.u.first}`,
  state: () => ({}),
  sim(v, S) {
    const x = callAndPC(v, S, { opening: '« Mon ordinateur fait n’importe quoi, je n’arrive plus à travailler ! »', questions: [
      { id: 'quoi', q: 'Qu’est-ce qui se passe exactement, à l’écran ?', a: 'Quand j’ouvre Excel, il se fige au bout de quelques secondes.', note: 'Quoi : Excel se fige' },
      { id: 'bad', q: 'Vous avez encore fait une bêtise ?', a: 'Euh… non ?! Je n’ai rien fait, moi…', kind: 'bad' },
      { id: 'depuis', q: 'Depuis quand ça arrive ?', a: 'Depuis ce matin. Hier, tout allait bien.', note: 'Depuis : ce matin (hier OK)' },
      { id: 'reboot', q: 'Vous avez essayé de redémarrer ?', a: 'Oui, deux fois. Ça ne change rien.', kind: 'closed', note: 'Redémarré 2 fois : pareil' },
      { id: 'qui', q: 'Vos collègues ont-ils le même problème ?', a: 'Non, il n’y a que moi.', note: 'Qui : seulement cette personne' },
      { id: 'change', q: 'Quelque chose a-t-il changé depuis hier ?', a: 'Ah… si ! Hier soir, j’ai installé un complément PDF pour Excel.', note: 'Changé : complément PDF installé hier soir' },
      { id: 'msg', q: 'Y a-t-il un message ? Pouvez-vous me le lire ?', a: '« Microsoft Excel ne répond pas. »', note: 'Message : « Microsoft Excel ne répond pas »' }] },
      (m) => { devOf(m, v.u).software.push({ name: 'Complément PDF pour Excel', ver: '2.1 (installé hier)', publisher: 'PDF Tools' }); devOf(m, v.u).activities.unshift({ t: 'Hier 19:12', text: 'Logiciel installé : Complément PDF pour Excel' }); });
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '🔎 La piste', questions: [{ q: 'D’après tes notes, la piste la plus probable :', options: [{ t: 'Le complément PDF installé hier soir', ok: true, f: 'Oui : un seul utilisateur, depuis ce matin, juste après une installation.' }, { t: 'Un virus', f: 'Rien ne le montre : on suit les indices, pas la peur.' }, { t: 'Le serveur est en panne', f: 'Non : les collègues n’ont rien.' }] }] }]);
    return h('div', {}, x.el, ex.el);
  },
  react(e, v, st, S) {
    if (badQ(e, st, S)) return;
    if (e.type === 'call-ask' && e.id === 'change') S.coach('Voilà la question magique : « qu’est-ce qui a changé ? ». Une installation la veille au soir…');
    if (njCoach(e, v, st, S, `Trouve le PC ${de2(v.u.first)}, puis regarde ses logiciels.`)) return;
    if (devCoach(e, v, st, S)) return;
    if (e.type === 'nj-tab' && e.tab === 'software') S.coach('Le complément est bien là, installé hier. La piste se confirme.');
  },
  objectives: [
    { text: (v) => `Pose les 5 questions de base à ${v.u.first} (onglet « 📞 L’appel »).`, solution: 'Quoi exactement · Depuis quand · Vos collègues · Qu’est-ce qui a changé · Le message.', hints: ['Relis le mémo : 5 questions.', 'La plus importante : « Quelque chose a-t-il changé ? ».'], done: askedAll(FIVE) },
    exObj('q', 'Choisis la piste la plus probable.', 'Le complément installé hier soir.'),
    openNj('Sur ton PC (onglet « 🖥️ Ton PC ») : '), devObj(),
    { text: 'Vérifie la piste : onglet « Logiciels » de la fiche.', solution: 'Fiche du PC › onglet « Logiciels ».', hints: ['Les onglets sous le nom du PC.', '« Logiciels ».'], done: (e) => e.type === 'nj-tab' && e.tab === 'software' }],
  lesson: () => ['5 questions avant de toucher : quoi, depuis quand, qui, changé, message.', '« Qu’est-ce qui a changé ? » trouve souvent la cause.', 'On vérifie la piste dans NinjaOne (Logiciels, Activités).'],
  flemme: () => 'Quoi · depuis quand · qui · changé · message.',
});

// ========== 2. Ouvertes, fermées, reformuler ==========
const ouvertes = mission({
  id: 'support-z2-ouvertes', island: 'support', zone: 2, n: 2, minutes: 11,
  title: 'Ouvertes, fermées, et reformuler',
  words: ['questionouverte', 'reformuler'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: `${v.u.full} (au téléphone)`, service: v.u.service, host: v.u.host, category: 'Appel entrant', subject: '« Internet ne marche pas »', message: '« Allô ? Internet ne marche pas chez moi ! »', short: 'Questions ouvertes pour comprendre, fermées pour vérifier, puis reformuler.', solved: 'Tu as compris le vrai problème et tu l’as reformulé.' }),
  intro: () => '🧭 Question OUVERTE : la personne raconte (« Que se passe-t-il ? »). Question FERMÉE : oui ou non (« C’est seulement ce site ? »). D’abord ouvrir, ensuite fermer pour vérifier. Puis REFORMULER.',
  schema: (v, st) => flow([['🔓', 'Ouvertes', 'elle raconte'], ['🔒', 'Fermées', 'on vérifie'], ['🔁', 'Reformuler', '« Si je comprends bien… »']], (st.nOpen >= 2 ? 0 : -1) + (st.nClosed >= 2 ? 1 : 0) + (st.ref ? 1 : 0)),
  kid: () => 'Une question ouverte laisse la personne raconter. Une question fermée se répond par oui ou non et vérifie un détail. On commence par l’ouverte, on précise avec des fermées, puis on reformule. La reformulation évite de partir sur une fausse piste.',
  compare: () => [
    ['💬', 'Question ouverte', '« Racontez-moi ce qui se passe » : on récolte beaucoup d’infos.'],
    ['☑️', 'Question fermée', '« Est-ce que le voyant est allumé ? » : on vérifie un point précis.'],
    ['🔁', 'Reformuler', '« Si je comprends bien… » : on vérifie qu’on a compris.'],
  ],
  paths: () => [PATH_CALL, PATH_NJ, PATH_DEV],
  notes: () => ['Ouvertes au début, fermées pour vérifier.', 'La reformulation rassure la personne : elle voit qu’on l’a écoutée.'],
  start: () => 'Décrocher →',
  where: (v) => `Au téléphone avec ${v.u.first}`,
  state: () => ({ nOpen: 0, nClosed: 0 }),
  sim(v, S) {
    const x = callAndPC(v, S, { opening: '« Internet ne marche pas chez moi ! »', questions: [
      { id: 'o1', q: 'Racontez-moi ce que vous essayez de faire.', a: 'Je veux aller sur le site des impôts pour une déclaration de l’entreprise.', note: 'Veut ouvrir le site des impôts', kind: 'open' },
      { id: 'c1', q: 'Google s’ouvre-t-il ?', a: 'Euh… oui, Google marche.', note: 'Google : OK', kind: 'closed' },
      { id: 'o2', q: 'Que voyez-vous à l’écran quand vous essayez ?', a: 'Une page qui tourne, puis « Ce site est inaccessible ».', note: '« Ce site est inaccessible »', kind: 'open' },
      { id: 'c2', q: 'Vos e-mails arrivent-ils ?', a: 'Oui, j’en ai reçu un il y a 2 minutes.', note: 'E-mails : OK', kind: 'closed' },
      { id: 'c3', q: 'C’est seulement ce site-là ?', a: 'Oui… en fait, oui, juste celui-là.', note: 'Seulement ce site', kind: 'closed' },
      { id: 'bad', q: 'Vous êtes sûr d’avoir bien tapé l’adresse ?!', a: 'Oui, je sais taper une adresse, merci…', kind: 'bad' }] });
    const ex = exercises(S, [{ id: 'sort', kind: 'sort', title: '🔓 ou 🔒 ?', cats: [{ id: 'o', label: '🔓 Ouverte' }, { id: 'c', label: '🔒 Fermée' }], items: [
      { t: 'Que se passe-t-il exactement ?', cat: 'o', why: 'La personne raconte.' }, { t: 'Le voyant est-il vert ?', cat: 'c', why: 'Oui ou non.' }, { t: 'Comment faites-vous d’habitude ?', cat: 'o', why: 'Elle explique.' },
      { t: 'Avez-vous redémarré ?', cat: 'c', why: 'Oui ou non.' }, { t: 'Que s’est-il passé juste avant ?', cat: 'o', why: 'Elle raconte.' }, { t: 'C’est seulement sur ce PC ?', cat: 'c', why: 'Oui ou non.' }] },
    { id: 'ref', kind: 'choose', title: '🔁 Reformuler', questions: [{ q: 'La meilleure reformulation :', options: [{ t: 'Si je comprends bien : internet marche, seul le site des impôts ne s’ouvre pas, avec « Ce site est inaccessible ».', ok: true, f: 'Parfait : précis, et la personne peut dire « oui, c’est ça ».' }, { t: 'Donc internet est en panne.', f: 'Non : internet marche (Google, e-mails). Seul un site ne s’ouvre pas.' }, { t: 'D’accord, je regarde.', f: 'Ce n’est pas une reformulation : on n’a rien vérifié.' }] }] }]);
    return h('div', {}, x.el, ex.el);
  },
  react(e, v, st, S) {
    if (badQ(e, st, S)) return;
    if (e.type === 'call-ask') { if (e.kind === 'open') st.nOpen++; if (e.kind === 'closed') st.nClosed++; if (st.nClosed === 1 && st.nOpen === 0) S.coach('Une question fermée dès le début ? Ça marche, mais on apprend plus en laissant d’abord raconter (question ouverte).'); }
    if (e.type === 'ex-done' && e.id === 'ref') { st.ref = true; st.call?.setMood('🙂'); st.call?.say('them', '« Oui, exactement ! »'); }
    if (njCoach(e, v, st, S, `Vérifie que le PC ${de2(v.u.first)} est bien en ligne.`)) return;
    devCoach(e, v, st, S);
  },
  objectives: [exObj('sort', 'Range les 6 questions : ouverte ou fermée.', 'Raconter = ouverte ; oui/non = fermée.'),
    { text: 'Dans l’appel : pose 2 questions ouvertes.', solution: '« Racontez-moi… » et « Que voyez-vous à l’écran ? ».', hints: ['Une question ouverte fait raconter.', 'Celles qui commencent par « Racontez » ou « Que… ».'], done: (e, v, st) => e.type === 'call-ask' && st.nOpen >= 2 },
    { text: 'Puis 2 questions fermées pour vérifier.', solution: '« Google s’ouvre-t-il ? » et « C’est seulement ce site-là ? ».', hints: ['Une question fermée = réponse oui ou non.', 'Vérifie si le reste d’internet marche.'], done: (e, v, st) => e.type === 'call-ask' && st.nClosed >= 2 },
    exObj('ref', 'Choisis la bonne reformulation.', 'Internet marche ; seul le site des impôts ne s’ouvre pas.'),
    openNj('Sur ton PC : '), devObj()],
  lesson: () => ['Ouvertes d’abord : la personne raconte.', 'Fermées ensuite : on vérifie un détail.', 'On reformule : « Si je comprends bien… ».'],
  flemme: () => 'Ouvrir, vérifier, reformuler.',
});

// ========== 3. Le message d'erreur exact ==========
const message = mission({
  id: 'support-z2-message', island: 'support', zone: 2, n: 3, minutes: 11,
  title: 'Le message d’erreur exact',
  words: ['ticket'],
  variant: () => ({ ...svVariant(), code: ['0x800CCC0E', '0x8004010F', '0x80042108'][Math.floor(Math.random() * 3)] }),
  ticket: (v) => ({ from: `${v.u.full} (au téléphone)`, service: v.u.service, host: v.u.host, category: 'Appel entrant', subject: '« Un message bizarre »', message: '« Outlook m’affiche un message bizarre avec plein de chiffres, je ne sais pas quoi faire. »', short: 'Faire lire le message mot pour mot, puis le mettre dans le ticket.', solved: 'Le message exact est dans le ticket.' }),
  intro: () => '🧭 « Un message bizarre » ne sert à rien. Le message EXACT, mot pour mot, avec son code, permet de chercher la solution. On le fait lire, et on le recopie dans le ticket.',
  schema: (v, st) => flow([['💬', '« un message bizarre »', 'inutile'], ['🔍', 'Mot pour mot', v.code], ['🎫', 'Dans le ticket', st.ok ? 'noté' : '…']], st.ok ? 2 : st.read ? 1 : 0),
  kid: () => 'Un message d’erreur exact, avec son code, mène souvent droit à la solution. « Ça affiche une erreur » ne permet de rien chercher. On demande donc de lire le texte mot pour mot ou d’envoyer une capture d’écran, et on le recopie dans le ticket.',
  compare: () => [
    ['💬', 'Le message exact', 'Le texte affiché, recopié mot pour mot.'],
    ['🔢', 'Le code (0x…)', 'Le numéro de l’erreur. On le cherche dans la documentation de l’éditeur.'],
  ],
  paths: () => [PATH_NJ, PATH_TK],
  notes: () => ['« Pouvez-vous me lire le message, mot pour mot ? » ou « Pouvez-vous faire une capture d’écran ? »', 'Le code d’erreur va dans la description du ticket.'],
  start: () => 'Décrocher →',
  where: (v) => `Au téléphone avec ${v.u.first}`,
  state: () => ({}),
  sim(v, S) {
    const x = callAndPC(v, S, { opening: '« Outlook m’affiche un message bizarre avec plein de chiffres. »', questions: [
      { id: 'vague', q: 'Il dit quoi, en gros ?', a: 'Je ne sais pas trop… un truc de serveur ?', kind: 'open' },
      { id: 'msg', q: 'Pouvez-vous me lire le message, mot pour mot, avec les chiffres ?', a: `« Impossible de se connecter au serveur. Code d’erreur ${v.code}. »`, note: `Message : « Impossible de se connecter au serveur » · code ${v.code}` },
      { id: 'when', q: 'Quand apparaît-il ?', a: 'Quand je clique sur « Envoyer/Recevoir ».', note: 'Au clic sur « Envoyer/Recevoir »' },
      { id: 'web', q: 'Pouvez-vous ouvrir vos e-mails dans le navigateur (Outlook sur le web) ?', a: 'Oui, là ça marche.', note: 'Outlook web : OK', kind: 'closed' }] });
    const ex = exercises(S, [{ id: 'ask', kind: 'ask', title: '🔢 Le code', questions: [{ q: 'Le code d’erreur exact :', a: [v.code], ph: '0x…', why: 'Demande à la personne de lire le message mot pour mot.' }] }]);
    return h('div', {}, x.el, ex.el);
  },
  react(e, v, st, S) {
    if (e.type === 'call-ask' && e.id === 'vague') S.coach('Trop vague : « en gros », on n’a pas le code. Demande-lui de LIRE le message, mot pour mot.');
    if (e.type === 'call-ask' && e.id === 'msg') { st.read = true; S.coach('Voilà le message exact, avec son code. Recopie-le tel quel dans le ticket.'); }
    if (njCoach(e, v, st, S, 'Crée le ticket, avec le message exact dans la description.')) return;
    if (tkCoach(e, v, st, S)) return;
    if (e.type === 'nj-ticket-created' && e.ok) { if (e.desc.toUpperCase().includes(v.code.toUpperCase())) { st.ok = true; S.coach('✓ Le code est dans le ticket : n’importe qui pourra chercher la solution.'); } else S.coach(`Ticket créé, mais il manque le code ${v.code} dans la description.`); }
  },
  objectives: [{ text: 'Dans l’appel : obtiens le message exact.', solution: '« Pouvez-vous me lire le message, mot pour mot ? »', hints: ['« En gros » ne suffit pas.', 'Demande de LIRE le message.'], done: (e) => e.type === 'call-ask' && e.id === 'msg' },
    exObj('ask', 'Note le code d’erreur.', (v) => v.code),
    openNj('Sur ton PC : '), newTkObj(),
    { text: 'Crée le ticket : le message et le code exacts dans la description.', solution: (v) => `Objet « Outlook - erreur de connexion », description « Message : Impossible de se connecter au serveur. Code ${v.code}. »`, hints: ['Le code va dans la description publique.', 'Recopie-le tel quel.'], done: (e, v) => e.type === 'nj-ticket-created' && e.ok && e.desc.toUpperCase().includes(v.code.toUpperCase()) && goodSubject(e.subject) }],
  lesson: () => ['On fait lire le message mot pour mot.', 'Le code d’erreur permet de chercher la solution.', 'Il va dans la description du ticket.'],
  flemme: () => 'Message exact + code d’erreur dans le ticket.',
});

// ========== 4. Un seul ou tout le monde ? ==========
const portee = mission({
  id: 'support-z2-portee', island: 'support', zone: 2, n: 4, minutes: 11,
  title: 'Un seul ou tout le monde ?',
  words: ['impact'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: `${v.u.full} (au téléphone)`, service: v.u.service, host: v.u.host, category: 'Appel entrant', subject: '« Mon lecteur S: a disparu »', message: '« Bonjour, je n’ai plus accès au lecteur S:, le dossier partagé du service. »', short: 'Savoir si c’est un seul PC ou tout le monde, puis regarder au bon endroit.', solved: 'Tu as cherché au bon endroit : le serveur.' }),
  intro: () => '🧭 La portée dit OÙ chercher. Une seule personne : son PC ou son compte. Tout un service ou tout le monde : le réseau ou le serveur.',
  schema: (v, st) => flow([['👤', 'Une personne', '→ son PC'], ['👥', 'Tout le service', '→ le serveur'], ['🗄️', 'SRV-FICHIERS', st.srv ? 'hors ligne !' : '?']], st.srv ? 2 : st.scope ? 1 : 0, st.srv ? 2 : -1),
  kid: () => 'Une des premières questions : « est-ce que vos collègues ont le même problème ? ». Si une seule personne est touchée, on cherche sur son PC ou son compte. Si tout le monde l’est, on cherche du côté du serveur ou du réseau, et la priorité monte.',
  compare: () => [
    ['👤', 'Une seule personne', 'Son PC, son câble ou son compte.'],
    ['👥', 'Tout le monde', 'Le serveur, le réseau ou Internet.'],
  ],
  paths: () => [PATH_NJ, PATH_DEV],
  notes: () => ['« Vos collègues ont-ils le même problème ? » : la question qui dit où chercher.', 'Si tout le monde est touché, l’impact est plus grand : la priorité monte.'],
  start: () => 'Décrocher →',
  where: (v) => `Au téléphone avec ${v.u.first}`,
  state: () => ({}),
  sim(v, S) {
    const x = callAndPC(v, S, { opening: '« Je n’ai plus accès au lecteur S:, le dossier partagé du service. »', questions: [
      { id: 'qui', q: 'Vos collègues ont-ils le même problème ?', a: '(elle demande autour d’elle) … Oui, tout le monde ! Personne n’a plus S:.', note: 'Tout le service touché' },
      { id: 'depuis', q: 'Depuis quand ?', a: 'Depuis 10 minutes environ.', note: 'Depuis 10 min' },
      { id: 'other', q: 'Internet et les e-mails marchent-ils ?', a: 'Oui, ça, ça marche.', note: 'Internet + e-mails OK', kind: 'closed' },
      { id: 'reboot', q: 'Redémarrez votre PC, je reste en ligne.', a: '(2 minutes plus tard) Toujours rien.', kind: 'closed', note: 'Redémarrage : rien' }] },
      (m) => { const s = m.devices.find((d) => d.id === 's1'); s.online = false; s.lastSeen = 'il y a 12 min'; });
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '🏘️ Où chercher ?', questions: [{ q: 'Tout le service a perdu S:. Où chercher en premier ?', options: [{ t: 'Le serveur de fichiers (SRV-FICHIERS)', ok: true, f: 'Oui : si tout le monde est touché, la cause est commune, côté serveur ou réseau.' }, { t: 'Le PC de la personne', f: 'Non : tout le service est touché, pas un seul PC.' }, { t: 'Son mot de passe', f: 'Non : tout le monde a le même souci.' }] }] }]);
    return h('div', {}, x.el, ex.el);
  },
  react(e, v, st, S) {
    if (e.type === 'call-ask' && e.id === 'qui') { st.scope = true; S.coach('Tout le service ! Ce n’est donc pas son PC : regarde le serveur de fichiers dans NinjaOne.'); }
    if (e.type === 'call-ask' && e.id === 'reboot' && !st.scope) S.coach('Redémarrer avant de savoir si les collègues sont touchés ? Demande d’abord « qui d’autre ? ».');
    if (njCoach(e, v, st, S, 'Cherche le serveur de fichiers dans les appareils.')) return;
    if (e.type === 'nj-device' && e.id === 's1') { st.srv = true; S.coach('SRV-FICHIERS est hors ligne depuis 12 minutes : voilà pourquoi personne n’a plus S:. Ça s’escalade tout de suite (N2), en priorité Haute.'); }
  },
  objectives: [{ text: 'Dans l’appel : trouve si d’autres personnes sont touchées.', solution: '« Vos collègues ont-ils le même problème ? »', hints: ['La question « qui d’autre ? ».', '« Vos collègues… ».'], done: (e) => e.type === 'call-ask' && e.id === 'qui' },
    exObj('q', 'Choisis où chercher.', 'Le serveur de fichiers.'),
    openNj('Sur ton PC : '),
    { text: (v) => (v.route === 'clic' ? 'Ouvre la fiche de SRV-FICHIERS (menu « Appareils »).' : 'Ouvre la fiche de SRV-FICHIERS (recherche en haut).'), solution: (v) => (v.route === 'clic' ? 'Appareils › SRV-FICHIERS.' : 'Recherche « SRV » puis Entrée.'), hints: ['C’est le serveur qui partage les dossiers.', 'SRV-FICHIERS.'], done: (e, v) => e.type === 'nj-device' && e.id === 's1' && (v.route === 'clic' ? e.via !== 'search' : e.via === 'search') }],
  quizzes: [{ after: 3, q: () => 'Le serveur est hors ligne et tout un service est bloqué. Quelle priorité ?', options: () => [{ t: 'Haute (un service bloqué)', ok: true, f: 'Oui. Et on escalade au N2 tout de suite.' }, { t: 'Basse', f: 'Non : tout un service est bloqué.' }] }],
  lesson: () => ['« Qui d’autre ? » dit où chercher.', 'Une personne : son PC. Tout le monde : le serveur ou le réseau.', 'Plus de monde touché = priorité plus haute.'],
  flemme: () => 'Tout le monde touché → le serveur.',
});

// ========== 5. Reproduire (voir de ses yeux) ==========
const reproduire = mission({
  id: 'support-z2-reproduire', island: 'support', zone: 2, n: 5, minutes: 11,
  title: 'Le voir de ses yeux',
  words: ['remote'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: `${v.u.full} (au téléphone)`, service: v.u.service, host: v.u.host, category: 'Appel entrant', subject: '« Un truc bizarre quand j’enregistre »', message: '« Quand j’enregistre mon document en PDF, il se passe un truc bizarre… je ne sais pas comment l’expliquer. »', short: 'Demander l’accord, puis voir l’écran avec NinjaOne Remote.', solved: 'Tu as vu le problème, avec l’accord de la personne.' }),
  intro: () => '🧭 Quand la personne n’arrive pas à expliquer, on regarde son écran. Mais d’abord, on demande son ACCORD : c’est son écran, il y a peut-être des choses privées.',
  schema: (v, st) => flow([['🙋', 'Accord', st.ok1 ? 'oui ✓' : '?'], ['🔎', 'Trouver le PC', ''], ['🖥️', 'Remote', 'on voit l’écran']], (st.ok1 ? 0 : -1) + (st.dev ? 1 : 0) + (st.rem ? 1 : 0)),
  kid: () => 'Voir la panne à l’écran vaut mieux qu’une longue description. Avec Remote, on voit l’écran de la personne : il faut toujours son accord avant, car des données privées peuvent être ouvertes. Avec Outils, on travaille sur le PC sans voir l’écran.',
  compare: () => [
    ['🙋', 'Demander l’accord', 'On le demande à chaque fois, et on le note dans le ticket.'],
    ['🖥️', 'Remote', 'On voit l’écran et on peut prendre la souris.'],
    ['🛠️', 'Outils', 'Services, terminal, fichiers : sans voir l’écran ni gêner la personne.'],
  ],
  paths: () => [PATH_NJ, PATH_DEV, { goal: 'Voir l’écran', clic: ['fiche du PC', 'bouton « 🖥 Remote »'], raccourci: ['fiche du PC', 'bouton « 🖥 Remote »'] }],
  notes: () => ['Toujours : « Vous êtes d’accord que je me connecte à votre écran ? »', 'Demande de fermer ce qui est privé (e-mails perso, banque) avant.'],
  start: () => 'Décrocher →',
  where: (v) => `Au téléphone avec ${v.u.first}`,
  state: () => ({}),
  sim(v, S) {
    return callAndPC(v, S, { opening: '« Quand j’enregistre en PDF, il se passe un truc bizarre… je ne sais pas l’expliquer. »', questions: [
      { id: 'desc', q: 'Pouvez-vous me décrire ce que vous voyez ?', a: 'C’est… une fenêtre, enfin plusieurs… je ne sais pas.', kind: 'open' },
      { id: 'accord', q: 'Je peux me connecter à votre écran pour regarder avec vous ? Fermez d’abord ce qui est personnel.', a: 'Oui, allez-y. J’ai fermé mes e-mails.', note: 'Accord pour le Remote ✓' },
      { id: 'repro', q: 'Pendant que je regarde, refaites exactement la même chose.', a: 'D’accord, je clique sur Fichier › Enregistrer en PDF…', note: 'Elle refait la manip' }] }).el;
  },
  react(e, v, st, S) {
    if (e.type === 'call-ask' && e.id === 'accord') { st.ok1 = true; S.coach('Accord obtenu. Trouve son PC dans NinjaOne (onglet « 🖥️ Ton PC »), puis « Remote ».'); }
    if (njCoach(e, v, st, S)) return;
    if (devCoach(e, v, st, S)) return;
    if (e.type === 'nj-device' && e.id === v.u.id) st.dev = true;
    if (e.type === 'nj-remote' && e.id === v.u.id) { if (!st.ok1) S.coach('Stop ! Tu n’as pas demandé l’accord de la personne. Retourne dans l’appel et demande-le.'); else { st.rem = true; S.coach('Tu vois son écran : à l’enregistrement, Windows demande où ranger le fichier, et la fenêtre s’ouvre derrière Word. Le mystère est résolu !'); } }
    if (e.type === 'nj-chat') S.coach('La bulle de chat s’ouvre sur son écran. Ici, on l’a déjà au téléphone : pas besoin.');
  },
  objectives: [{ text: 'Dans l’appel : demande l’accord pour voir son écran.', solution: '« Je peux me connecter à votre écran… ? »', hints: ['On ne prend jamais la main sans demander.', 'La question qui commence par « Je peux me connecter… ».'], done: (e) => e.type === 'call-ask' && e.id === 'accord' },
    openNj('Sur ton PC : '), devObj(),
    { text: 'Ouvre la prise en main à distance (« 🖥 Remote »).', solution: 'Fiche du PC › « 🖥 Remote ».', hints: ['Les boutons en haut de la fiche.', '« 🖥 Remote ».'], done: (e, v, st) => e.type === 'nj-remote' && e.id === v.u.id && st.ok1 }],
  quizzes: [{ after: 3, q: () => 'La personne n’est pas à son bureau. Tu peux te connecter à son écran quand même ?', options: () => [{ t: 'Non, j’attends son accord (ou j’utilise « Outils » sans voir l’écran)', ok: true, f: 'Oui : sans accord, pas d’écran. Les Outils (services, terminal) ne montrent pas son écran.' }, { t: 'Oui, c’est mon travail', f: 'Non : c’est son espace de travail. On demande toujours.' }] }],
  lesson: () => ['Quand c’est flou, on regarde l’écran (Remote).', 'Toujours avec l’accord de la personne.', 'Sans accord : les Outils, sans voir l’écran.'],
  flemme: () => 'Accord d’abord, puis Remote.',
});

// ========== 6. 👑 « Plus rien ne marche ! » ==========
const boss = mission({
  id: 'support-z2-boss', island: 'support', zone: 2, n: 6, minutes: 15, boss: true,
  title: '« Plus rien ne marche ! »',
  words: ['questionouverte', 'reformuler', 'ticket'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: `${v.u.full} (au téléphone, très énervé(e))`, service: v.u.service, host: v.u.host, category: 'Appel entrant', subject: '« PLUS RIEN NE MARCHE ! »', message: '« Plus RIEN ne marche ! J’ai une réunion dans 20 minutes, faites quelque chose ! »', short: 'Calmer, questionner, trouver la vraie panne, créer le ticket.', solved: 'Tu as trouvé la vraie panne derrière « plus rien ne marche ».' }),
  intro: () => '🧭 « Plus rien ne marche », c’est presque toujours UNE chose qui ne marche pas. Reste calme, pose les 5 questions, vérifie avec des questions fermées, et reformule.',
  schema: (v, st) => flow([['😡', '« Plus rien ! »', ''], ['❓', 'Questions', `${st.asked?.size || 0}`], ['🎯', 'La vraie panne', st.diag ? 'trouvée' : '?'], ['🎫', 'Ticket', st.ok ? '✓' : '']], st.ok ? 3 : st.diag ? 2 : st.asked?.size ? 1 : 0),
  kid: () => '« Plus rien ne marche » veut presque toujours dire qu’une seule chose est en panne. On garde son calme et on fait préciser, question après question. Souvent, un détail donne la réponse, comme un mot de passe changé la veille.',
  compare: () => [
    ['🙂', 'Rester calme', 'La personne est stressée, pas en colère contre toi.'],
    ['🎯', 'La vraie panne', 'Derrière « plus rien », souvent une seule chose.'],
  ],
  paths: () => [PATH_CALL, PATH_NJ, PATH_TK],
  notes: () => ['Quoi · depuis quand · qui d’autre · qu’est-ce qui a changé · quel message.', 'Un changement de mot de passe le matin = Outlook et Teams gardent souvent l’ancien.'],
  memo: () => 'Quoi ? · Depuis quand ? · Qui d’autre ? · Qu’est-ce qui a changé ? · Quel message ?',
  start: () => 'Décrocher →',
  where: (v) => `Au téléphone avec ${v.u.first}`,
  state: () => ({}),
  sim(v, S) {
    const x = callAndPC(v, S, { mood: '😡', opening: '« Plus RIEN ne marche ! J’ai une réunion dans 20 minutes ! »', questions: [
      { id: 'calm', q: 'Je comprends, on va regarder ensemble. Qu’est-ce qui ne marche pas, exactement ?', a: 'Mes e-mails ! Outlook me redemande sans arrêt mon mot de passe. Et Teams aussi.', note: 'Quoi : Outlook + Teams redemandent le mot de passe', kind: 'open' },
      { id: 'bad', q: 'Calmez-vous, ce n’est pas si grave.', a: 'Pas si grave ?! J’ai une réunion !', kind: 'bad' },
      { id: 'web', q: 'Internet marche-t-il ? Google s’ouvre ?', a: 'Euh… oui, Google marche.', note: 'Internet OK', kind: 'closed' },
      { id: 'depuis', q: 'Depuis quand ?', a: 'Depuis ce matin.', note: 'Depuis ce matin' },
      { id: 'change', q: 'Quelque chose a changé ce matin ?', a: 'Oui, Windows m’a obligé à changer mon mot de passe en arrivant.', note: 'Changé : mot de passe changé ce matin' },
      { id: 'qui', q: 'Vos collègues ont-ils le même souci ?', a: 'Non, ils ont l’air d’aller bien.', note: 'Seulement cette personne' },
      { id: 'msg', q: 'Que dit exactement la fenêtre ?', a: '« Entrez le mot de passe de votre compte ». Je le tape, et elle revient.', note: 'Message : redemande le mot de passe en boucle' }] });
    const ex = exercises(S, [{ id: 'diag', kind: 'choose', title: '🎯 La vraie panne', questions: [{ q: 'Que se passe-t-il vraiment ?', options: [{ t: 'Outlook et Teams gardent l’ancien mot de passe changé ce matin', ok: true, f: 'Oui : tout le reste marche. On met le nouveau mot de passe (ou on vide les identifiants enregistrés).' }, { t: 'Le PC est infecté', f: 'Aucun indice ne le dit.' }, { t: 'Internet est coupé', f: 'Non : Google s’ouvre.' }] }] }]);
    return h('div', {}, x.el, ex.el);
  },
  react(e, v, st, S) {
    if (badQ(e, st, S)) return;
    if (e.type === 'call-ask' && e.id === 'calm') { st.call?.setMood('😟'); S.coach('Bien : tu restes calme et tu fais préciser. Ce n’est plus « plus rien », c’est Outlook et Teams.'); }
    if (e.type === 'ex-done' && e.id === 'diag') { st.diag = true; st.call?.setMood('🙂'); }
    if (njCoach(e, v, st, S, 'Crée le ticket de cet appel.')) return;
    if (tkCoach(e, v, st, S)) return;
    if (e.type === 'nj-ticket-created' && e.ok) { if (!goodSubject(e.subject) || /rien ne marche/i.test(e.subject)) S.coach('Ticket créé, mais l’objet doit dire la VRAIE panne : « Outlook - demande le mot de passe en boucle ».'); else if (e.requester !== upName(v.u)) S.coach(`Ticket créé, mais le demandeur est ${upName(v.u)}.`); else { st.ok = true; S.coach('✓ Ticket propre : la vraie panne, pas « plus rien ne marche ».'); } }
  },
  objectives: [{ text: 'Dans l’appel : pose au moins 4 bonnes questions, dont « qu’est-ce qui a changé ».', solution: 'Exactement quoi · Depuis quand · Qu’est-ce qui a changé · Le message.', hints: ['Reste calme : « Je comprends, on va regarder ensemble ».', 'Le changement de ce matin est la clé.'], done: (e, v, st) => { if (e.type === 'call-ask' && e.kind !== 'bad') (st.asked ||= new Set()).add(e.id); return e.type === 'call-ask' && (st.asked?.size || 0) >= 4 && st.asked.has('change'); } },
    exObj('diag', 'Trouve la vraie panne.', 'L’ancien mot de passe gardé par Outlook et Teams.'),
    openNj('Sur ton PC : '), newTkObj(),
    { text: (v) => `Crée le ticket : la vraie panne dans l’objet, demandeur ${upName(v.u)}.`, solution: 'Objet « Outlook - demande le mot de passe en boucle », le demandeur, une description, Créer.', hints: ['L’objet dit la vraie panne, pas « plus rien ne marche ».', '« Outlook - demande le mot de passe en boucle ».'], done: (e, v) => e.type === 'nj-ticket-created' && e.ok && goodSubject(e.subject) && !/rien ne marche/i.test(e.subject) && e.requester === upName(v.u) }],
  lesson: () => ['Rester calme : la personne est stressée, pas contre toi.', 'Les questions transforment « plus rien » en une vraie panne.', 'L’objet du ticket dit la vraie panne.'],
  flemme: () => '« Plus rien ne marche » = Outlook garde l’ancien mot de passe.',
});

export const SUPPORT_Z2 = [cinq, ouvertes, message, portee, reproduire, boss];
