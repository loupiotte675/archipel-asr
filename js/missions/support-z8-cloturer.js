// Île Support · Zone 8 · Clôturer et expliquer : vérifier avec l'utilisateur, la description publique claire,
// expliquer simplement, l'utilisateur mécontent, Résolu pas Fermé, et le boss « un ticket de A à Z ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { phoneCall } from '../sim/call.js';
import { exObj, machines } from './telephonie-common.js';
import { h } from '../ui.js';
import { SAM, ME, PATH_NJ, PATH_DEV, PATH_TK, svVariant, njModel, njDesk, openNj, njCoach, devObj, devCoach, devOf, newTkObj, tkCoach, tkt, flow, saveObj, noteObj, upName, de2, breakSpooler, JARGON } from './support-common.js';

const desk = (v, S, mod) => njDesk({ S, v, model: njModel(v, mod) });
const PATH_NOTE = { goal: 'Écrire au client', clic: ['menu « Gestion des tickets »', 'le ticket', '✉️ Public', 'Enregistrer'], raccourci: ['Tableau de bord', 'carte « Tickets »', 'le ticket', '✉️ Public', 'Enregistrer'] };
const CLEAR = 'Pour l’utilisateur : des mots de tous les jours, ce qui s’est passé, ce qu’on a fait, ce qu’il doit faire (ou rien).';
const clear = (t) => t.length >= 40 && !JARGON.test(t);
const clearCoach = (e, S) => { if (e.type === 'nj-comment' && !e.priv && !clear(e.text)) { S.coach(JARGON.test(e.text) ? `« ${e.text.match(JARGON)[0]} » : l’utilisateur ne connaît pas ce mot. Dis-le avec des mots de tous les jours.` : 'Un peu court : ce qui s’est passé, ce que tu as fait, ce qu’il doit faire.'); return true; } return false; };
const who = (u) => ({ name: u.full, service: u.service, host: u.host });
function callAndPC(v, S, call, mod) {
  const c = phoneCall({ S, who: who(v.u), ...call });
  const d = desk(v, S, mod);
  S.st.call = c;
  return { c, d, el: machines(S, [{ id: 'call', label: '📞 L’appel', el: c.el }, { id: 'pc', label: '🖥️ Ton PC', el: d.el }], 'call').el };
}
const askObj = (id, text, solution) => ({ text, solution, hints: ['L’onglet « 📞 L’appel ».', solution], done: (e) => e.type === 'call-ask' && e.id === id });

// ========== 1. Vérifier avec l'utilisateur ==========
const verifier = mission({
  id: 'support-z8-verifier', island: 'support', zone: 8, n: 1, minutes: 9,
  title: 'Ça marche chez vous ?',
  words: ['statut'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'NinjaOne', category: 'Formation › Clôture', subject: 'Avant de clôturer', message: `Tu as redémarré le spouleur du PC ${de2(v.u.first)}. Avant de passer le ticket ${v.tk} en Résolu : demande-lui si ça marche (commentaire public avec une question).`, short: 'Demander, attendre la réponse, puis Résolu.', solved: 'Ticket résolu… et vérifié.' }),
  intro: () => '🧭 « Chez moi, ça marche » ne suffit pas : c’est l’utilisateur qui dit si c’est réglé. On lui demande, il répond, ensuite seulement : « Résolu ».',
  schema: (v, st) => flow([['🛠️', 'Réparé', ''], ['❓', 'Ça marche ?', st.asked ? '✓' : ''], ['🙂', 'Oui !', st.yes ? '✓' : ''], ['✅', 'Résolu', st.ok ? '✓' : '']], st.ok ? 3 : st.yes ? 2 : st.asked ? 1 : 0),
  kid: () => 'Avant de clore, on demande à la personne d’essayer elle-même. Ce qui marche sur l’écran du technicien ne marche pas toujours chez elle. Un ticket clos trop vite revient, et la confiance baisse.',
  compare: () => [
    ['💬', 'La question', '« Pouvez-vous essayer maintenant ? Ça marche chez vous ? »'],
    ['✅', 'Résolu', 'Seulement quand la personne a confirmé.'],
  ],
  paths: () => [PATH_NJ, PATH_NOTE],
  notes: () => ['Un commentaire public part par e-mail chez la personne.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) { return desk(v, S, (m) => tkt(m, { id: v.tk, subject: 'Impression - documents bloqués', requester: upName(v.u), device: v.u.id, status: 'En cours', assignee: ME, notes: [{ priv: true, by: ME, text: 'Spouleur redémarré : NinjaOne › Outils › Services.' }] })).el; },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Ouvre le ticket ${v.tk}.`)) return;
    if (e.type === 'nj-comment' && e.id === v.tk && !e.priv) { if (!/\?/.test(e.text)) S.coach('Pose-lui une vraie question, avec un « ? » : « Pouvez-vous réessayer d’imprimer ? »'); else { st.asked = true; setTimeout(() => { st.yes = true; S.coach(`📧 Réponse de ${v.u.first} : « Oui, tout sort, merci ! » Tu peux passer en Résolu.`); }, 600); } }
    if (e.type === 'nj-ticket-saved' && e.id === v.tk && e.status === 'Résolu' && !st.yes) S.coach(`Trop tôt : ${v.u.first} n’a pas encore confirmé. Demande d’abord.`);
    if (e.type === 'nj-ticket-saved' && e.id === v.tk && e.status === 'Fermé') S.coach('« Résolu », pas « Fermé » : la personne peut encore réagir.');
  },
  objectives: [openNj(),
    noteObj((v) => `Demande à ${v.u.first} si ça marche (commentaire PUBLIC avec un « ? »).`, (v) => v.tk, (e) => !e.priv && /\?/.test(e.text), '« Bonjour, j’ai relancé l’impression. Pouvez-vous réessayer ? »', ['« ✉️ Public ».', 'Une question avec un « ? ».']),
    saveObj('Après sa réponse : statut « Résolu ».', (v) => v.tk, (e, v, st) => e.status === 'Résolu' && st.yes, 'Statut « Résolu » › Enregistrer (après le « oui »).')],
  lesson: () => ['C’est l’utilisateur qui dit si c’est réglé.', 'On demande, il répond, puis « Résolu ».'],
  flemme: () => '« Ça marche chez vous ? », puis Résolu.',
});

// ========== 2. La description publique claire ==========
const descpub = mission({
  id: 'support-z8-description', island: 'support', zone: 8, n: 2, minutes: 10,
  title: 'Le message sans jargon',
  words: ['descpublique'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'NinjaOne', category: 'Formation › Clôture', subject: 'Le mot de la fin', message: `Le PC ${de2(v.u.first)} n’avait plus internet : l’adresse IP n’arrivait plus (DHCP). Tu as renouvelé le bail. Choisis le meilleur message, puis écris le tien (public, sans jargon) dans le ticket ${v.tk}.`, short: 'Un message public que tout le monde comprend.', solved: 'La personne a tout compris.' }),
  intro: () => `🧭 ${CLEAR} Pas de « DHCP », « bail », « spouleur » : ces mots, c’est pour la note privée.`,
  schema: (v, st) => flow([['🔒', 'Note privée', 'le technique'], ['✉️', 'Message public', st.ok ? 'clair ✓' : 'sans jargon']], st.ok ? 1 : 0),
  kid: () => 'Le message final est lu par quelqu’un qui n’est pas technicien. Il dit trois choses : ce qui n’allait pas, ce qui a été fait, et s’il y a quelque chose à faire. Les mots techniques vont dans la note privée.',
  compare: () => [
    ['✅', 'Clair', '« Votre imprimante était mal reliée. C’est corrigé, vous pouvez imprimer. »'],
    ['❌', 'Jargon', '« Le port TCP/IP du spouleur était KO » : la personne ne sait pas si elle peut travailler.'],
  ],
  paths: () => [PATH_NJ, PATH_NOTE],
  notes: () => [CLEAR],
  memo: () => CLEAR,
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    const d = desk(v, S, (m) => tkt(m, { id: v.tk, subject: 'Internet - plus de connexion', requester: upName(v.u), device: v.u.id, status: 'En cours', assignee: ME }));
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '✉️ Le meilleur message', questions: [{ q: `Pour ${v.u.first} :`, options: [
      { t: 'Bonjour, votre PC n’arrivait plus à se connecter au réseau. Je l’ai reconnecté à distance : internet remarche. Vous n’avez rien à faire. Bonne journée !', ok: true, f: 'Parfait : clair, rassurant, et il sait qu’il n’a rien à faire.' },
      { t: 'Bail DHCP expiré, ipconfig /renew effectué, IP OK.', f: 'Du jargon : il ne comprendra rien.' }, { t: 'C’est réglé.', f: 'Trop court : qu’est-ce qui était cassé ? Doit-il faire quelque chose ?' }] }] }]);
    return h('div', {}, d.el, ex.el);
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Ouvre le ticket ${v.tk}.`)) return;
    if (clearCoach(e, S)) return;
    if (e.type === 'nj-comment' && e.id === v.tk && !e.priv) { st.ok = true; S.coach('Clair, sans jargon ✓'); }
  },
  objectives: [exObj('q', 'Choisis le meilleur message.', 'Le message clair, sans jargon.'), openNj(),
    noteObj((v) => `Ticket ${v.tk} : message PUBLIC sans jargon (au moins 2 phrases).`, (v) => v.tk, (e) => !e.priv && clear(e.text), '« Bonjour, votre PC n’arrivait plus à se connecter. Je l’ai reconnecté à distance, tout remarche. Vous n’avez rien à faire. »', ['« ✉️ Public ».', CLEAR])],
  lesson: () => [CLEAR, 'Le technique va dans la note privée.'],
  flemme: () => 'Ce qui s’est passé, ce que j’ai fait, rien à faire.',
});

// ========== 3. Expliquer simplement ==========
const expliquer = mission({
  id: 'support-z8-expliquer', island: 'support', zone: 8, n: 3, minutes: 10,
  title: 'Expliquer avec une image',
  words: ['descpublique'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: v.u.full, service: v.u.service, host: v.u.host, category: 'Question', subject: 'Pourquoi redémarrer ?', message: 'Pourquoi vous me demandez toujours de redémarrer mon PC ? Et c’est quoi une mise à jour, au fond ?', short: 'Trouver les bonnes comparaisons, puis répondre avec une image.', solved: 'Une explication qu’on retient.' }),
  intro: () => '🧭 Avec un utilisateur, une phrase simple du quotidien aide à faire passer une idée technique. Courte, juste, puis la consigne.',
  schema: (v, st) => flow([['🤔', 'La question', ''], ['🏠', 'L’image', 'de tous les jours'], ['💡', 'Compris !', st.ok ? '✓' : '']], st.ok ? 2 : 1),
  kid: () => 'Face à un utilisateur, une phrase tirée du quotidien peut aider à faire passer une idée technique. Elle doit rester courte et juste. On finit toujours par dire ce que ça change pour lui et ce qu’il doit faire.',
  compare: () => [
    ['💬', 'Une image simple', 'Une seule, connue de tous, et qui ne déforme pas la réalité.'],
    ['✂️', 'Court', 'Une phrase, puis la consigne : « Redémarrez le PC ce soir. »'],
  ],
  paths: () => [PATH_NJ, PATH_NOTE],
  notes: () => ['« C’est comme… » : la phrase magique.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) {
    const d = desk(v, S, (m) => tkt(m, { id: v.tk, subject: 'Question - pourquoi redémarrer', requester: upName(v.u), status: 'En cours', assignee: ME, type: 'SERVICE_REQUEST' }));
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '🏠 La bonne image', questions: [
      { q: 'Redémarrer le PC, c’est comme…', options: [{ t: 'Ranger son bureau en fin de journée : on repart propre', ok: true, f: 'Oui : tout ce qui traînait en mémoire est rangé.' }, { t: 'Acheter un nouveau bureau', f: 'Non : on ne change rien, on range.' }] },
      { q: 'Une mise à jour, c’est comme…', options: [{ t: 'La révision de la voiture : on change les pièces usées et on bouche les failles', ok: true, f: 'Oui : on corrige et on protège.' }, { t: 'Repeindre la voiture d’une autre couleur', f: 'Non : ce n’est pas pour faire joli.' }] },
      { q: 'Le pare-feu, c’est comme…', options: [{ t: 'Le gardien à l’entrée de l’immeuble', ok: true, f: 'Oui : il laisse entrer les bonnes personnes seulement.' }, { t: 'L’ascenseur', f: 'Non.' }] }] }]);
    return h('div', {}, d.el, ex.el);
  },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Ouvre le ticket ${v.tk}.`)) return;
    if (clearCoach(e, S)) return;
    if (e.type === 'nj-comment' && e.id === v.tk && !e.priv) { if (!/comme/i.test(e.text)) S.coach('Ajoute une image : « C’est comme… ».'); else { st.ok = true; S.coach('Une explication qu’on retient ✓'); } }
  },
  objectives: [exObj('q', 'Trouve les bonnes comparaisons.', 'Ranger le bureau · la révision de la voiture · le gardien.'), openNj(),
    noteObj((v) => `Réponds à ${v.u.first} (public) avec une image : « C’est comme… ».`, (v) => v.tk, (e) => !e.priv && clear(e.text) && /comme/i.test(e.text), '« Redémarrer, c’est comme ranger son bureau le soir : on repart propre. Les mises à jour, c’est comme la révision de la voiture. »', ['« ✉️ Public ».', 'Avec le mot « comme ».'])],
  lesson: () => ['Une image de tous les jours.', 'Court et sans jargon.'],
  flemme: () => '« C’est comme… ».',
});

// ========== 4. L'utilisateur mécontent ==========
const mecontent = mission({
  id: 'support-z8-mecontent', island: 'support', zone: 8, n: 4, minutes: 12,
  title: 'L’utilisateur mécontent',
  words: ['reformuler'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: v.u.full, service: v.u.service, host: v.u.host, category: 'Appel', subject: '« Ça fait 3 jours ! »', message: `${v.u.first} appelle, très énervé(e) : son ticket ${v.tk} traîne depuis 3 jours. Reste calme : montre que tu comprends, reformule, propose une solution avec un délai. Puis confirme par écrit (public, avec l’heure).`, short: 'Calmer, reformuler, proposer avec un délai, confirmer.', solved: 'La colère est retombée : il y a un plan.' }),
  intro: () => '🧭 Une personne en colère veut surtout être ÉCOUTÉE. 1) « Je comprends », 2) reformuler, 3) une solution ET un délai, 4) confirmer par écrit. Jamais « Calmez-vous » ni « Ce n’est pas ma faute ».',
  schema: (v, st) => flow([['🤝', 'Comprendre', st.a ? '✓' : ''], ['🔁', 'Reformuler', st.b ? '✓' : ''], ['⏰', 'Solution + délai', st.c ? '✓' : ''], ['✉️', 'Par écrit', st.d ? '✓' : '']], [st.a, st.b, st.c, st.d].filter(Boolean).length - 1),
  kid: () => 'Une personne mécontente veut d’abord être écoutée. On reconnaît la gêne, on reformule le problème, puis on donne une action et un délai qu’on peut tenir. « Calmez-vous » fait l’effet inverse.',
  compare: () => [
    ['❌', '« Calmez-vous »', 'La personne se sent jugée et s’énerve davantage.'],
    ['✅', '« Je comprends »', 'On reconnaît la gêne, sans accuser un collègue.'],
    ['⏰', 'Un délai', '« Je vous rappelle avant 14 h » : précis, et tenu.'],
  ],
  paths: () => [PATH_NJ, PATH_NOTE],
  notes: () => ['Ne jamais promettre ce qu’on ne peut pas tenir : un délai réaliste.'],
  start: () => 'Décrocher →',
  where: () => 'Au téléphone, et ton PC',
  state: () => ({}),
  sim(v, S) {
    return callAndPC(v, S, { mood: '😡', opening: '« Ça fait TROIS JOURS que mon imprimante ne marche pas ! Personne ne fait rien ! »', questions: [
      { id: 'calm', q: '« Calmez-vous, s’il vous plaît. »', kind: 'bad', a: '« Me calmer ?! C’est ça, votre réponse ?! »' },
      { id: 'a', q: '« Je comprends, trois jours sans imprimer, c’est vraiment pénible. »', a: '« … Oui. Merci de le reconnaître. »', note: 'Personne écoutée' },
      { id: 'blame', q: '« Ce n’est pas moi qui avais votre ticket. »', kind: 'bad', a: '« Je m’en fiche de qui c’était ! »' },
      { id: 'b', q: '« Si je comprends bien : l’imprimante ne sort rien depuis lundi, et personne ne vous a rappelé ? »', a: '« Voilà, exactement. »', note: 'Rien ne sort depuis lundi, pas de rappel' },
      { id: 'c', q: '« Je m’en occupe maintenant, et je vous rappelle avant 14 h. »', a: '« D’accord. Avant 14 h, alors. »', note: 'Promis : rappel avant 14 h' },
    ] }, (m) => tkt(m, { id: v.tk, subject: 'Impression - plus rien ne sort', requester: upName(v.u), status: 'Nouveau', age: 3 })).el;
  },
  react(e, v, st, S) {
    if (e.type === 'call-ask') {
      if (e.kind === 'bad') { st.call?.setMood('🤬'); S.coach(e.id === 'calm' ? '« Calmez-vous » énerve encore plus. Montre d’abord que tu comprends.' : 'Se défendre n’aide pas la personne. On parle de SON problème.'); return; }
      st[e.id] = true;
      st.call?.setMood(st.c ? '🙂' : st.b ? '😐' : '😠');
      if (e.id === 'c' && !(st.a && st.b)) S.coach('Bonne solution ! Mais d’abord : comprendre et reformuler, sinon elle ne t’écoute pas.');
      else if (e.id === 'c') S.coach('Il y a un plan ✓ Confirme-le par écrit dans le ticket (public, avec l’heure).');
      return;
    }
    if (njCoach(e, v, st, S, `Ouvre le ticket ${v.tk}.`)) return;
    if (e.type === 'nj-comment' && e.id === v.tk && !e.priv) { if (!/\d/.test(e.text)) S.coach('Écris l’heure promise : « avant 14 h ».'); else st.d = true; }
  },
  objectives: [askObj('a', 'Montre que tu comprends.', '« Je comprends, trois jours sans imprimer, c’est pénible. »'), askObj('b', 'Reformule.', '« Si je comprends bien : … »'), askObj('c', 'Propose une solution avec un délai.', '« Je m’en occupe maintenant, je vous rappelle avant 14 h. »'), openNj(),
    noteObj((v) => `Confirme par écrit : ticket ${v.tk}, commentaire PUBLIC avec l’heure.`, (v) => v.tk, (e) => !e.priv && /\d/.test(e.text), '« Bonjour, comme convenu, je m’occupe de votre imprimante et je vous rappelle avant 14 h. »', ['Onglet « 🖥️ Ton PC », puis NinjaOne.', '« ✉️ Public », avec l’heure.'])],
  lesson: () => ['Comprendre, reformuler, solution + délai.', 'Jamais « Calmez-vous » ni « ce n’est pas ma faute ».', 'Confirmer par écrit.'],
  flemme: () => 'Je comprends, je reformule, je promets un délai réaliste.',
});

// ========== 5. Résolu, pas Fermé ==========
const resolu = mission({
  id: 'support-z8-resolu', island: 'support', zone: 8, n: 5, minutes: 9,
  title: 'Résolu, pas Fermé',
  words: ['statut', 'noteprivee'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'NinjaOne', category: 'Formation › Clôture', subject: 'La clôture propre', message: `${v.u.first} confirme : Outlook remarche. Clôture le ticket ${v.tk} proprement : la note de fin pour l’équipe (privée), un mot pour ${v.u.first} (public), statut « Résolu ».`, short: 'Note de fin, mot public, Résolu.', solved: 'Ticket clôturé dans les règles.' }),
  intro: () => '🧭 « Résolu » : c’est réglé, mais la personne peut encore répondre (le ticket se rouvre). « Fermé » : plus rien ne bouge, c’est NinjaOne qui le fait tout seul quelques jours plus tard. On met toujours « Résolu ».',
  schema: (v, st) => flow([['🔒', 'Note de fin', st.priv ? '✓' : ''], ['✉️', 'Mot public', st.pub ? '✓' : ''], ['✅', 'Résolu', st.ok ? '✓' : ''], ['🗄️', 'Fermé', 'automatique']], st.ok ? 2 : st.pub && st.priv ? 1 : st.priv || st.pub ? 0 : -1),
  kid: () => '« Résolu » veut dire que le technicien pense avoir réglé le problème : la personne peut encore répondre et rouvrir le ticket. « Fermé » est définitif, et se fait automatiquement après quelques jours. Un technicien met donc « Résolu », pas « Fermé ».',
  compare: () => [
    ['✅', 'Résolu', 'La personne peut encore répondre : le ticket se rouvre.'],
    ['🗄️', 'Fermé', 'Terminé, automatiquement. Si la panne revient, on crée un nouveau ticket.'],
  ],
  paths: () => [PATH_NJ, PATH_NOTE],
  notes: () => ['La note de fin : la cause, ce qui a été fait, le chemin.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC de technicien',
  state: () => ({}),
  sim(v, S) { return desk(v, S, (m) => tkt(m, { id: v.tk, subject: 'Outlook - mot de passe demandé en boucle', requester: upName(v.u), status: 'En cours', assignee: ME })).el; },
  react(e, v, st, S) {
    if (njCoach(e, v, st, S, `Ouvre le ticket ${v.tk}.`)) return;
    if (e.type === 'nj-comment' && e.id === v.tk) { if (e.priv) { if (e.text.length < 30) S.coach('La note de fin : la cause, ce que tu as fait, le chemin.'); else st.priv = true; } else if (clearCoach(e, S)) return; else st.pub = true; }
    if (e.type === 'nj-ticket-saved' && e.id === v.tk) { if (e.status === 'Fermé') S.coach('« Fermé » bloque tout : si le problème revient, impossible de répondre. Remets « Résolu ».'); else if (e.status === 'Résolu') { if (!st.priv || !st.pub) S.coach(`Il manque ${!st.priv ? 'la note de fin (privée)' : 'le mot pour la personne (public)'}.`); else { st.ok = true; S.coach('Clôturé proprement ✓ NinjaOne le fermera tout seul dans quelques jours.'); } } }
  },
  objectives: [openNj(),
    noteObj('Note de fin PRIVÉE : cause, action, chemin.', (v) => v.tk, (e) => e.priv && e.text.length >= 30, '« Identifiants Office corrompus. Supprimés : Gestionnaire d’identification › Identifiants Windows. Outlook OK. »'),
    noteObj((v) => `Un mot PUBLIC pour ${v.u.first}, sans jargon.`, (v) => v.tk, (e) => !e.priv && clear(e.text), '« Bonjour, Outlook ne vous demandera plus votre mot de passe. N’hésitez pas à répondre si ça revient. »'),
    saveObj('Statut « Résolu » (pas Fermé).', (v) => v.tk, (e, v, st) => e.status === 'Résolu' && st.priv && st.pub, 'Statut « Résolu » › Enregistrer.')],
  lesson: () => ['Note de fin privée + mot public + Résolu.', '« Fermé » : automatique, jamais à la main.'],
  flemme: () => 'Note, mot, Résolu.',
});

// ========== 6. 👑 Un ticket de A à Z ==========
const boss = mission({
  id: 'support-z8-boss', island: 'support', zone: 8, n: 6, minutes: 18, boss: true,
  title: 'Un ticket de A à Z',
  words: ['ticket', 'spouleur', 'descpublique'],
  variant: () => svVariant(),
  ticket: (v) => ({ from: v.u.full, service: v.u.service, host: v.u.host, category: 'Appel', subject: 'Le grand final', message: `${v.u.first} appelle. Tout ce que tu as appris : les questions, le ticket, la réparation à distance, le message clair, « Résolu ».`, short: 'De l’appel à la clôture.', solved: 'Un ticket parfait, de A à Z. Bravo, tu es prêt(e) pour le support !' }),
  intro: () => '🧭 Le parcours complet : écouter et questionner, créer le ticket, réparer sans déranger, expliquer simplement, clôturer.',
  schema: (v, st) => flow([['📞', 'Questions', st.q ? '✓' : ''], ['🎫', 'Ticket', st.tk ? '✓' : ''], ['🛠️', 'Réparer', st.fix ? '✓' : ''], ['✉️', 'Expliquer', st.pub ? '✓' : ''], ['✅', 'Résolu', st.ok ? '✓' : '']], [st.q, st.tk, st.fix, st.pub, st.ok].filter(Boolean).length - 1),
  kid: () => 'Un ticket complet enchaîne tout : écouter, créer la fiche, réparer, faire vérifier, expliquer, puis « Résolu ». Si on saute la vérification ou le message, le ticket revient souvent le lendemain.',
  compare: () => [
    ['📞', 'Écouter', 'Les questions ouvertes, puis fermées.'],
    ['🎫', 'Le ticket', 'Objet « élément - symptôme ».'],
    ['🛠️', 'Réparer', 'Outils, sans Remote.'],
    ['✉️', 'Expliquer', CLEAR],
  ],
  paths: () => [PATH_TK, PATH_DEV, { goal: 'Redémarrer le spouleur', clic: ['fiche du PC', '>_ Outils', 'Services', 'Spouleur', 'Démarrer'], raccourci: ['fiche du PC', '>_ Outils', 'Terminal', 'Restart-Service Spooler'] }],
  notes: () => ['Le ticket créé prend un numéro : c’est dans CE ticket qu’on écrit ensuite.'],
  start: () => 'Décrocher →',
  where: () => 'Au téléphone, et ton PC',
  state: () => ({}),
  sim(v, S) {
    return callAndPC(v, S, { opening: '« Bonjour, je n’arrive plus à imprimer… »', questions: [
      { id: 'quoi', q: '« Que se passe-t-il exactement quand vous imprimez ? »', a: '« Le document reste “en attente” et rien ne sort. »', note: 'Documents en attente, rien ne sort' },
      { id: 'qui', q: '« Vos collègues impriment-ils sur la même imprimante ? »', kind: 'closed', a: '« Oui, eux ça marche. »', note: 'Seulement son PC' },
      { id: 'depuis', q: '« Depuis quand ? »', a: '« Depuis ce matin. »', note: 'Depuis ce matin' },
      { id: 'bad', q: '« Vous avez encore touché à quelque chose ? »', kind: 'bad', a: '« Mais non ! Pourquoi vous m’accusez ? »' },
    ] }, (m) => breakSpooler(devOf(m, v.u))).el;
  },
  react(e, v, st, S) {
    if (e.type === 'call-ask') { if (e.kind === 'bad') { st.call?.setMood('😠'); S.coach('Cette question accuse la personne. On reste neutre.'); } else { (st.asked ||= new Set()).add(e.id); if (st.asked.size >= 3) { st.q = true; S.coach('Seulement son PC, depuis ce matin, documents en attente : le spouleur ! Crée le ticket (onglet « 🖥️ Ton PC »).'); } } return; }
    if (njCoach(e, v, st, S, 'Crée le ticket, puis ouvre son PC.')) return;
    if (tkCoach(e, v, st, S)) return;
    if (e.type === 'nj-ticket-created' && e.ok) { st.tkId = e.id; st.tk = true; S.coach(`Ticket #${e.id} créé ✓ Maintenant, son PC.`); return; }
    if (devCoach(e, v, st, S)) return;
    if (e.type === 'nj-remote') S.coach('Pas besoin de Remote : les Outils suffisent, sans la déranger.');
    if (e.type === 'nj-service' && e.id === v.u.id && e.name === 'Spooler' && e.status === 'Running') { st.fix = true; S.coach('Réparé ✓ Explique-lui, dans le ticket, en mots simples.'); }
    if (clearCoach(e, S)) return;
    if (e.type === 'nj-comment' && e.id === st.tkId && !e.priv) st.pub = true;
    if (e.type === 'nj-ticket-saved' && e.id === st.tkId && e.status === 'Fermé') S.coach('« Résolu », jamais « Fermé ».');
    if (e.type === 'nj-ticket-saved' && e.id === st.tkId && e.status === 'Résolu') st.ok = true;
  },
  objectives: [
    { text: 'Pose au moins 3 bonnes questions.', solution: 'Que se passe-t-il ? · Les collègues ? · Depuis quand ?', hints: ['L’onglet « 📞 L’appel ».', 'Pas la question qui accuse.'], done: (e, v, st) => e.type === 'call-ask' && e.kind !== 'bad' && (st.asked?.size || 0) >= 3 },
    openNj(), newTkObj(),
    { text: (v) => `Crée le ticket pour ${v.u.first} (objet « élément - symptôme »).`, solution: (v) => `Objet « Impression - documents bloqués en attente », Demandeur ${upName(v.u)}, Créer.`, hints: ['Objet : élément - symptôme.', 'Le bon demandeur.'], done: (e, v) => e.type === 'nj-ticket-created' && e.ok && e.requester === upName(v.u) },
    devObj(),
    { text: 'Redémarre le spouleur à distance.', solution: (v) => (v.route === 'clic' ? '>_ Outils › Services › Spouleur › Démarrer.' : '>_ Outils › Terminal › Restart-Service Spooler.'), hints: ['>_ Outils.', 'Le spouleur d’impression.'], done: (e, v) => e.type === 'nj-service' && e.id === v.u.id && e.name === 'Spooler' && e.status === 'Running' },
    noteObj('Dans ton ticket : explique-lui (PUBLIC, sans jargon).', (v, st) => st.tkId, (e) => !e.priv && clear(e.text), '« Bonjour, le programme qui envoie vos documents à l’imprimante s’était arrêté. Je l’ai relancé à distance : vous pouvez imprimer. »'),
    saveObj('Statut « Résolu ».', (v, st) => st.tkId, (e) => e.status === 'Résolu', 'Statut « Résolu » › Enregistrer.')],
  lesson: () => ['Écouter, questionner, ticket, réparer, expliquer, clôturer.', 'Toujours sans déranger, toujours clair.'],
  flemme: () => 'Questions, ticket, Outils, message clair, Résolu.',
});

export const SUPPORT_Z8 = [verifier, descpub, expliquer, mecontent, resolu, boss];
