// Île Imprimantes · Zone 6 · Les copieurs multifonctions : la page web du TASKalfa, les codes par service,
// les quotas couleur, le carnet d'adresses, le relevé des compteurs, et le boss « la facture couleur explose ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { h, plVariant, plDevices, plDesk, ewsObj, loginObj, plCoach, dname, flow, exObj, rint, PATH_EWS } from './imprimantes-common.js';

const W = 'Ton PC, et le copieur de l’étage';
const sim2 = (v, S, o, ex) => { const d = plDesk({ S, v, devs: structuredClone(v.devs), panels: ['copier'], ...o }); S.st.desk = d; S.st.dev = d.world.devices.find((x) => x.id === 'copier'); return ex ? h('div', {}, d.el, exercises(S, ex).el) : d.el; };
const acctOf = (st, id) => st.dev.acct.list.find((a) => a.id === id);
const navObj = (page, label) => ({ text: `Va dans la rubrique « ${label} ».`, solution: `Page web › ${label} (connexion Admin).`, hints: ['Les rubriques sont dans la barre bleue de la page web.', 'Connexion : identifiants d’usine (étiquette).'], done: (e) => e.type === 'kx-page' && e.page === page });
const variant = (fn) => () => { const v = plVariant(5); v.devs = plDevices(v, { copier: 'ta2553' }, { copier: fn?.pre?.(v) || {} }); return fn?.post ? fn.post(v) : v; };

// ========== 1. Le tableau de bord du copieur ==========
const panneau = mission({
  id: 'imprimantes-z6-panneau', island: 'imprimantes', zone: 6, n: 1, minutes: 9,
  title: 'Le tableau de bord du copieur',
  words: ['multifonction', 'toner'],
  variant: variant(),
  ticket: (v) => ({ from: 'Sam Durand (ton chef d’équipe)', service: 'Support informatique', host: v.host, category: 'Imprimantes › Inventaire', subject: 'Point sur le copieur', message: `Fais-moi un point rapide sur le copieur ${dname(v.devs.copier)} (${v.devs.copier.ip}) : le toner le plus bas, et ses compteurs.`, short: 'Page web du copieur : consommables et compteurs.', solved: 'Le point est fait.' }),
  intro: () => '🧭 La page d’ACCUEIL du copieur (sa page web) montre tout d’un coup d’œil : l’état, les CONSOMMABLES (toners noir, cyan, magenta, jaune) et les COMPTEURS (pages noir et blanc, pages couleur). Le loueur facture d’après ces compteurs.',
  schema: () => flow([['🌐', 'Page web', 'Accueil'], ['🎨', 'Toners', 'K C M Y'], ['🔢', 'Compteurs', 'N&B, couleur']], 2),
  kid: () => 'La page d’accueil du copieur montre l’état, le niveau des toners et les compteurs de pages. On la consulte pour commander un toner avant qu’il soit vide. On y relève aussi les pages à transmettre au loueur, qui facture à la page.',
  compare: () => [
    ['🎨', 'Toner', 'Quatre couleurs : noir, cyan, magenta, jaune. On commande vers 10 à 15 %.'],
    ['🔢', 'Compteur', 'Pages noir et blanc et pages couleur, depuis la mise en service.'],
  ],
  paths: () => [PATH_EWS],
  notes: () => ['K = noir, C = cyan, M = magenta, Y = jaune.'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) {
    const d = v.devs.copier, low = Object.entries(d.toner).sort((a, b) => a[1] - b[1])[0];
    const names = { K: 'noir', C: 'cyan', M: 'magenta', Y: 'jaune' };
    return sim2(v, S, {}, [{ id: 'ask', kind: 'ask', title: '📊 Le point', questions: [
      { q: 'La couleur de toner la plus basse :', a: [names[low[0]], low[0].toLowerCase()], ph: 'noir, cyan…', why: `${names[low[0]]} : ${low[1]} %.` },
      { q: 'Total couleur (compteur) :', a: [String(d.counters.color)], ph: 'nombre', why: 'Accueil › Compteurs.' }] }]);
  },
  react(e, v, st, S) { if (plCoach(e, v, st, S)) return; if (e.type === 'web-go' && e.ok && e.site === 'copier') S.coach('L’accueil : consommables et compteurs. Réponds sous l’écran.'); },
  objectives: [ewsObj('copier', 'la page web du copieur'), exObj('ask', 'Note le toner le plus bas et le compteur couleur.', 'Accueil › Consommables, Compteurs.')],
  lesson: () => ['Accueil de la page web : toners et compteurs.', 'Le loueur facture d’après les compteurs.'],
  flemme: () => 'http://IP › Accueil.',
});

// ========== 2. Les codes par service ==========
const codes = mission({
  id: 'imprimantes-z6-codes', island: 'imprimantes', zone: 6, n: 2, minutes: 13,
  title: 'Un code par service',
  words: ['codecompte'],
  variant: variant({ post: (v) => { v.a = { id: String(rint(10, 99)) + '01', name: v.svcs[0][0] }; v.b = { id: String(rint(10, 99)) + '02', name: v.svcs[1][0] }; return v; } }),
  ticket: (v) => ({ from: 'La direction', service: 'Direction', host: v.host, category: 'Imprimantes › Copieur', subject: 'Qui imprime quoi ?', message: `On veut savoir combien chaque service copie et imprime. Sur le copieur ${dname(v.devs.copier)} (${v.devs.copier.ip}) : active la comptabilité des tâches, crée les comptes « ${v.a.name} » (ID ${v.a.id}) et « ${v.b.name} » (ID ${v.b.id}), et refuse les travaux sans code.`, short: 'Comptabilité des tâches : activer, 2 comptes, refuser les inconnus ; puis tester sur l’écran.', solved: 'Chaque service a son code.' }),
  intro: () => '🧭 La COMPTABILITÉ DES TÂCHES : chaque service tape son ID DE COMPTE sur l’écran (ou le pilote l’envoie) ; le copieur compte ses pages. « Travaux inconnus : Refuser » = sans code, rien ne sort.',
  schema: () => flow([['🔢', 'ID de compte', 'par service'], ['📊', 'Compteurs', 'par service'], ['🚫', 'Sans code', 'refusé']], 2),
  kid: () => 'Avec la comptabilité du copieur, chaque service a un code à taper avant de copier. Le copieur compte les pages par service, et la facture peut être partagée. On règle aussi ce qui se passe sans code : ici, le copieur refuse.',
  compare: () => [
    ['🎫', 'ID de compte', 'Le code du service. À taper sur l’écran, ou à enregistrer dans le pilote du PC.'],
  ],
  paths: () => [PATH_EWS],
  notes: () => ['Page web › Gestion › Comptabilité des tâches.'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) { return sim2(v, S); },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S)) return;
    if (e.type === 'kx-page' && e.page === 'acct') S.coach('Coche « Comptabilité des tâches activée », crée les deux comptes (＋ Ajouter un compte), puis « Travaux sans ID : Refuser ».');
    if (e.type === 'kx-acct' && e.what === 'list') S.coach('Compte enregistré ✓');
    if (e.type === 'machine' && e.m === 'copier' && st.dev.acct.on) S.coach('L’écran demande un ID de compte : tape celui d’un service, puis OK, puis fais une copie.');
    if (e.type === 'kp-login' && !e.ok) S.coach('ID inconnu : vérifie les comptes dans la page web.');
  },
  objectives: [ewsObj('copier', 'la page web du copieur'), navObj('acct', 'Gestion › Comptabilité des tâches'),
    { text: 'Active la comptabilité, crée les deux comptes, refuse les inconnus.', solution: (v) => `☑ Comptabilité activée › ＋ ${v.a.id} ${v.a.name} › ＋ ${v.b.id} ${v.b.name} › Travaux sans ID : Refuser.`, hints: ['« ＋ Ajouter un compte » : l’ID et le nom, puis Enregistrer.', 'La liste « Travaux sans ID de compte » : Refuser.'], done: (e, v, st) => e.type === 'kx-acct' && st.dev.acct.on && st.dev.acct.unknown === 'deny' && !!acctOf(st, v.a.id) && !!acctOf(st, v.b.id) },
    { text: 'Sur l’écran du copieur : connecte-toi avec un code et fais une copie.', solution: (v) => `Onglet du copieur › ${v.a.id} › OK › Copie › ◆ Départ.`, hints: ['L’onglet « 🖨️ Le copieur ».', 'Tape l’ID, OK, puis Copie › Départ.'], done: (e) => e.type === 'kp-copy' && e.ok && !!e.acct }],
  lesson: () => ['Comptabilité des tâches : un ID par service.', 'Inconnus : Refuser.'],
  flemme: () => 'Comptabilité › comptes › Refuser.',
});

// ========== 3. Les quotas couleur ==========
const quotas = mission({
  id: 'imprimantes-z6-quotas', island: 'imprimantes', zone: 6, n: 3, minutes: 11,
  title: 'Limiter la couleur',
  words: ['quota', 'codecompte'],
  variant: variant({ pre: (v) => ({ acct: { on: true, unknown: 'deny', list: [{ id: '1101', name: 'Communication', colorLimit: '', bw: 4210, color: 9870 }, { id: '1102', name: 'Accueil', colorLimit: '', bw: 1830, color: 2410 }, { id: '1103', name: v.svcs[0][0], colorLimit: '', bw: 6120, color: 380 }] } }), post: (v) => { v.lim = [300, 500, 800][rint(0, 2)]; return v; } }),
  ticket: (v) => ({ from: 'La direction', service: 'Direction', host: v.host, category: 'Imprimantes › Copieur', subject: 'Trop de couleur', message: `Sur le copieur ${dname(v.devs.copier)} (${v.devs.copier.ip}) : la Communication garde la couleur, mais limitée à ${v.lim} pages. L’Accueil n’a plus droit à la couleur du tout.`, short: 'Comptes : Communication limite, Accueil refuser la couleur.', solved: 'La couleur est sous contrôle.' }),
  intro: () => '🧭 Chaque compte peut avoir une RESTRICTION COULEUR : sans limite, une LIMITE de pages, ou REFUSER. Au-delà, le copieur refuse la couleur (le noir et blanc marche toujours).',
  schema: (v) => flow([['🎨', 'Communication', `${v.lim} pages`], ['🚫', 'Accueil', 'pas de couleur'], ['⚫', 'Noir et blanc', 'toujours OK']], 1),
  kid: () => 'Une page couleur coûte souvent bien plus cher qu’une page noire. On peut limiter la couleur par compte : un nombre de pages, ou une interdiction. Le noir et blanc reste possible, donc personne n’est bloqué dans son travail.',
  compare: () => [
    ['🔢', 'Limite', 'Un nombre maximum de pages couleur pour ce compte.'],
    ['🚫', 'Refuser', 'Aucune page couleur pour ce compte.'],
  ],
  paths: () => [PATH_EWS],
  notes: () => ['Comptabilité des tâches › touche un compte › Restriction couleur.'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) { return sim2(v, S); },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S)) return;
    if (e.type === 'kx-page' && e.page === 'acct') S.coach('Touche le compte Communication, puis « Limite de pages ». Puis Accueil : « Refuser l’utilisation ».');
    if (e.type === 'kx-acct' && e.what === 'list') { const c = acctOf(st, '1101'), a = acctOf(st, '1102'); S.coach(+c.colorLimit === v.lim && a.colorLimit === 'deny' ? 'Les deux restrictions sont en place ✓' : 'Enregistré. Vérifie les deux comptes.'); }
  },
  objectives: [ewsObj('copier', 'la page web du copieur'), navObj('acct', 'Gestion › Comptabilité des tâches'),
    { text: (v) => `Communication : limite à ${v.lim} pages couleur.`, solution: (v) => `Compte Communication › Limite de pages › ${v.lim} › Enregistrer.`, hints: ['Touche la ligne Communication.', 'Restriction couleur : « Limite de pages », puis le nombre.'], done: (e, v, st) => e.type === 'kx-acct' && +acctOf(st, '1101')?.colorLimit === v.lim },
    { text: 'Accueil : plus de couleur.', solution: 'Compte Accueil › Refuser l’utilisation › Enregistrer.', hints: ['Touche la ligne Accueil.', '« Refuser l’utilisation ».'], done: (e, v, st) => e.type === 'kx-acct' && acctOf(st, '1102')?.colorLimit === 'deny' }],
  lesson: () => ['Restriction couleur par compte : limite ou refus.', 'Le noir et blanc reste permis.'],
  flemme: () => 'Compte › Restriction couleur.',
});

// ========== 4. Le carnet d'adresses ==========
const carnet = mission({
  id: 'imprimantes-z6-carnet', island: 'imprimantes', zone: 6, n: 4, minutes: 10,
  title: 'Le carnet d’adresses du copieur',
  words: ['carnet'],
  variant: variant({ post: (v) => { v.c1 = { name: v.u.full, mail: `${v.u.login}@entreprise.fr` }; v.c2 = { name: v.u2.full, mail: `${v.u2.login}@entreprise.fr` }; return v; } }),
  ticket: (v) => ({ from: v.u.full, service: v.svcName, host: v.host, category: 'Imprimantes › Scan', subject: 'Scanner vers ma boîte mail', message: `Je voudrais scanner vers mon e-mail (${v.c1.mail}) depuis le copieur (${v.devs.copier.ip}), et ma collègue ${v.u2.full} aussi (${v.c2.mail}). On n’est pas dans la liste.`, short: 'Ajouter deux contacts e-mail dans le carnet d’adresses.', solved: 'Les deux contacts sont dans le carnet.' }),
  intro: () => '🧭 Le CARNET D’ADRESSES du copieur : les destinations des scans (adresses e-mail, dossiers partagés). On le remplit depuis la page web, plus confortable que l’écran tactile.',
  schema: () => flow([['📒', 'Carnet', 'page web'], ['✉️', 'Contacts', 'e-mail'], ['📤', 'Écran', 'Envoyer']], 1),
  kid: () => 'Le carnet d’adresses du copieur contient les destinations des scans : adresses e-mail et dossiers. Une fois le contact enregistré, la personne touche son nom sur l’écran. Une faute dans l’adresse, et les scans n’arrivent jamais.',
  compare: () => [
    ['📒', 'Carnet d’adresses', 'Se remplit dans la page web du copieur, plus vite que sur son écran.'],
  ],
  paths: () => [PATH_EWS],
  notes: () => ['Page web › Carnet d’adresses › ＋ Ajouter un contact.', 'Adresse : prénom.nom@entreprise.fr'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) { return sim2(v, S); },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S)) return;
    if (e.type === 'kx-page' && e.page === 'book') S.coach('＋ Ajouter un contact : le nom et l’adresse e-mail (le dossier SMB, ce sera pour la zone Scanner).');
    if (e.type === 'kx-book') S.coach(`Contact enregistré ✓ (${e.book.length} dans le carnet)`);
    if (e.type === 'machine' && e.m === 'copier') S.coach('Touche « Envoyer » : les contacts apparaissent.');
  },
  objectives: [ewsObj('copier', 'la page web du copieur'), navObj('book', 'Carnet d’adresses'),
    { text: 'Ajoute les deux contacts e-mail.', solution: (v) => `＋ ${v.c1.name} (${v.c1.mail}) › ＋ ${v.c2.name} (${v.c2.mail}).`, hints: ['« ＋ Ajouter un contact », nom et e-mail, Enregistrer.', (v) => `Les adresses : ${v.c1.mail} et ${v.c2.mail}.`], done: (e, v) => e.type === 'kx-book' && [v.c1, v.c2].every((c) => e.book.some((b) => b.mail?.toLowerCase() === c.mail.toLowerCase())) },
    { text: 'Vérifie sur l’écran : « Envoyer » les montre.', solution: 'Onglet du copieur › Envoyer.', hints: ['L’onglet « 🖨️ Le copieur ».', 'La tuile « Envoyer ».'], done: (e) => e.type === 'machine' && e.m === 'copier' }],
  lesson: () => ['Le carnet d’adresses se remplit depuis la page web.', 'Les contacts apparaissent dans « Envoyer ».'],
  flemme: () => 'Carnet › ＋ contact.',
});

// ========== 5. Le relevé des compteurs ==========
const releve = mission({
  id: 'imprimantes-z6-releve', island: 'imprimantes', zone: 6, n: 5, minutes: 9,
  title: 'Le relevé de fin de mois',
  words: ['codecompte'],
  variant: variant({ pre: (v) => ({ acct: { on: true, unknown: 'deny', list: [{ id: '2201', name: v.svcs[0][0], colorLimit: '', bw: rint(1500, 6000), color: rint(100, 900) }, { id: '2202', name: v.svcs[1][0], colorLimit: 500, bw: rint(1500, 6000), color: rint(100, 500) }] } }) }),
  ticket: (v) => ({ from: 'La comptabilité', service: 'Comptabilité', host: v.host, category: 'Imprimantes › Facture', subject: 'Relevé pour le loueur', message: `Fin du mois : le loueur veut le relevé du copieur (${v.devs.copier.ip}) : total noir et blanc, total couleur. Et la compta veut les pages couleur du service ${v.svcs[0][0]}.`, short: 'Lire les compteurs totaux et ceux d’un compte.', solved: 'Le relevé est envoyé.' }),
  intro: () => '🧭 Le RELEVÉ DES COMPTEURS : le loueur facture au nombre de pages (le noir et blanc et la couleur n’ont pas le même prix). Les totaux sont sur l’accueil ; le détail par service dans la comptabilité des tâches.',
  schema: () => flow([['🔢', 'Totaux', 'Accueil'], ['👥', 'Par service', 'Comptabilité']], 1),
  kid: () => 'Beaucoup de copieurs sont loués avec un prix par page. Chaque mois, on relève les compteurs pour vérifier la facture. Le total vient de l’accueil de la page web. Le détail par service vient de la comptabilité.',
  compare: () => [
    ['🔢', 'Relevé', 'Compteur de ce mois moins compteur du mois dernier = pages à payer.'],
  ],
  paths: () => [PATH_EWS],
  notes: () => ['Accueil : totaux. Comptabilité des tâches : colonne « Compteurs N&B / couleur ».'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) {
    const d = v.devs.copier;
    return sim2(v, S, {}, [{ id: 'ask', kind: 'ask', title: '🔢 Le relevé', questions: [
      { q: 'Total noir et blanc :', a: [String(d.counters.bw)], ph: 'nombre', why: 'Accueil › Compteurs.' }, { q: 'Total couleur :', a: [String(d.counters.color)], ph: 'nombre', why: 'Accueil › Compteurs.' },
      { q: `Pages couleur du service ${v.svcs[0][0]} :`, a: [String(d.acct.list[0].color)], ph: 'nombre', why: 'Comptabilité des tâches : 2ᵉ nombre de sa ligne.' }] }]);
  },
  react(e, v, st, S) { if (plCoach(e, v, st, S)) return; if (e.type === 'kx-page' && e.page === 'acct') S.coach('La dernière colonne : noir et blanc / couleur, par service.'); },
  objectives: [ewsObj('copier', 'la page web du copieur'), navObj('acct', 'Gestion › Comptabilité des tâches'), exObj('ask', 'Note les trois nombres.', 'Accueil (totaux) et Comptabilité (par service).')],
  lesson: () => ['Totaux : Accueil.', 'Par service : Comptabilité des tâches.'],
  flemme: () => 'Accueil + Comptabilité.',
});

// ========== 6. 👑 La facture couleur explose ==========
const boss = mission({
  id: 'imprimantes-z6-boss', island: 'imprimantes', zone: 6, n: 6, minutes: 15, boss: true,
  title: 'La facture couleur explose',
  words: ['quota', 'codecompte'],
  variant: variant({ pre: (v) => ({ copyColor: 'color', acct: { on: true, unknown: 'allow', list: [{ id: '3301', name: v.svcs[0][0], colorLimit: 300, bw: 5200, color: 290 }, { id: '3302', name: 'Communication', colorLimit: '', bw: 2100, color: 14800 }] } }) }),
  ticket: (v) => ({ from: 'La direction', service: 'Direction', host: v.host, category: 'Imprimantes › Facture', subject: 'Facture couleur x3 !', message: `La facture couleur du copieur (${v.devs.copier.ip}) a triplé. Règles de l’entreprise : copie en noir et blanc par défaut, pas de travail sans code, Communication limitée à 1000 pages couleur.`, short: 'Trouver et corriger 3 réglages : copie par défaut, travaux inconnus, quota Communication.', solved: 'La couleur est sous contrôle.' }),
  intro: () => '🧭 Trois endroits à vérifier : la COPIE PAR DÉFAUT (Périphérique › Copie), les TRAVAUX SANS CODE (Comptabilité), et la RESTRICTION COULEUR de chaque compte.',
  schema: (v, st) => flow([['🎨', 'Copie par défaut', st.d ? 'N&B ✓' : 'couleur'], ['🚪', 'Sans code', st.u ? 'refusé ✓' : 'autorisé'], ['📈', 'Communication', st.q ? '1000 ✓' : 'sans limite']], [st.d, st.u, st.q].filter(Boolean).length),
  kid: () => 'Une facture couleur qui grimpe vient souvent de trois réglages : la couleur est le choix par défaut, le copieur accepte les copies sans code, et aucun quota n’existe. On corrige les trois, sinon la hausse continue.',
  compare: () => [
    ['🎨', 'Couleur sans contrôle', 'Couleur par défaut, sans code, sans limite.'],
  ],
  paths: () => [PATH_EWS],
  notes: () => ['Périphérique › Copie : Sélection couleur.', 'Comptabilité des tâches : travaux sans ID, restrictions.'],
  start: () => 'Aller au bureau →',
  where: () => W,
  state: () => ({}),
  sim(v, S) { return sim2(v, S); },
  react(e, v, st, S) {
    if (plCoach(e, v, st, S)) return;
    const d = st.dev; if (!d) return; st.d = d.copyColor === 'bw'; st.u = d.acct.unknown === 'deny'; st.q = +acctOf(st, '3302')?.colorLimit === 1000;
    if (e.type === 'kx-copydef') S.coach(st.d ? 'Copie en noir et blanc par défaut ✓' : 'La règle : noir et blanc par défaut.');
    if (e.type === 'kx-acct') S.coach(`${st.u ? 'Sans code : refusé ✓' : 'Les travaux sans code passent encore.'} ${st.q ? 'Communication limitée ✓' : ''}`);
  },
  objectives: [ewsObj('copier', 'la page web du copieur'), loginObj(),
    { text: 'Copie : noir et blanc par défaut.', solution: 'Périphérique › Copie › Sélection couleur : Noir et blanc › Envoyer.', hints: ['La rubrique « Périphérique › Copie ».', '« Noir et blanc ».'], done: (e, v, st) => e.type === 'kx-copydef' && st.dev.copyColor === 'bw' },
    { text: 'Refuse les travaux sans code.', solution: 'Comptabilité des tâches › Travaux sans ID : Refuser.', hints: ['La rubrique « Gestion › Comptabilité des tâches ».', 'La liste « Travaux sans ID de compte ».'], done: (e, v, st) => e.type === 'kx-acct' && st.dev.acct.unknown === 'deny' },
    { text: 'Limite la Communication à 1000 pages couleur.', solution: 'Compte Communication › Limite de pages › 1000 › Enregistrer.', hints: ['Touche la ligne Communication.', 'Restriction couleur : « Limite de pages », 1000.'], done: (e, v, st) => e.type === 'kx-acct' && +acctOf(st, '3302')?.colorLimit === 1000 }],
  lesson: () => ['Noir et blanc par défaut, codes obligatoires, quotas.', 'Les trois ensemble tiennent la facture.'],
  flemme: () => 'Copie N&B › Refuser › quota.',
});

export const IMPR_Z6 = [panneau, codes, quotas, carnet, releve, boss];
