// Île Téléphonie · Zone 2 · Wazo au quotidien : le bon numéro interne, retrouver la MAC d'un téléphone (ping + arp -a),
// le départ d'un salarié, l'échange de bureaux, et le boss « le lundi du standard ». (La mission 1 est telephonie-wazo.js.)
import { mission } from '../engine.js';
import { callSchema } from '../schema.js';
import { exercises } from '../sim/exercises.js';
import { wazoPortal, mobile } from '../sim/phone.js';
import { telVariant, telPbx, telPC, wazoSite, machines, siteObj, siteCoach, exObj, fname, WAZO, PATH_WAZO, RANGES, rangeOf, newMac } from './telephonie-common.js';
import { people, plain, de } from './common.js';
import { h, pick, rint, shuffle } from '../ui.js';

const SVCS = RANGES.map((r) => r[0]);
const inRange = (ext, svc) => { const b = rangeOf(svc); return +ext >= b && +ext <= b + 99; };
const freeIn = (v, svc, not = []) => { const b = rangeOf(svc); let x = b; while (v.users.some((u) => +u.ext === x) || not.includes(x)) x++; return x; };
const RULE = `Règle : ${RANGES.map(([s, b]) => `${s} ${String(b)[0]}xx`).join(' · ')}.`;
const wzObj = siteObj('wazo', 'Wazo', `https://${WAZO}`);
const wzCoach = (e, v, st, S, hello) => siteCoach(e, v, st, S, 'wazo', 'Wazo', hello);
const dash = (mac) => mac.toLowerCase().replace(/:/g, '-');
const PATH_ARP = { goal: 'Trouver la MAC d’un appareil par le réseau', clic: ['⊞ Démarrer', 'Invite de commandes', 'ping IP', 'arp -a'], raccourci: ['⊞ Windows + R', 'cmd', 'ping IP', 'arp -a'] };
const simple = (v, st, o = {}) => callSchema({ phones: [{ name: o.name || 'Postes', l1: o.l1 || '', state: st.ok ? 'ok' : 'neutral', link: 'ok' }], wazo: { l1: WAZO, l2: o.w2 || '', state: 'ok' }, trunk: 'ok', ext: { name: 'Extérieur', l1: o.ext || '', state: 'neutral' }, flow: o.flow || null });
// Un téléphone « vu de loin » (pas d'onglet) : il s'enregistre dès que sa MAC est associée.
const farPhone = (mac) => ({ mac, provisioned: true, account: {}, netOk: () => true });

// ========== 2. Le bon numéro ==========
const numero = mission({
  id: 'telephonie-z2-numero', island: 'telephonie', zone: 2, n: 2, minutes: 9,
  title: 'Rangé dans le mauvais tiroir',
  words: ['poste', 'ipbx'],
  variant() {
    const t = telVariant();
    const who = pick(t.users.filter((u) => u.service === 'Commercial'));
    const wrongSvc = pick(['Accueil', 'Comptabilité']);
    const wrong = String(freeIn(t, wrongSvc));
    who.ext = wrong;
    const from = pick(t.users.filter((u) => u.service === wrongSvc));
    return { ...t, who, wrongSvc, wrong, from };
  },
  ticket: (v) => ({ from: fname(v.from), service: v.from.service, host: 'Annuaire', category: 'Téléphonie › Extension', subject: `Le ${v.wrong} n’est pas chez nous !`, message: `Bonjour, dans l’annuaire, le ${v.wrong} est rangé avec notre service (${v.wrongSvc}), mais c’est ${v.who.first} ${v.who.last}, du Commercial ! Les gens se trompent tout le temps. Tu peux lui donner un numéro du Commercial ?`, short: `Donner à ${v.who.first} un numéro libre de la plage Commercial (3xx).`, solved: `${v.who.first} a un numéro du Commercial.` }),
  intro: () => '🧭 Chaque service a sa centaine. Un numéro hors de sa plage crée des erreurs dans l’annuaire et les groupes.',
  schema: (v, st) => simple(v, st, { name: `Poste ${de(v.who.first)}`, l1: st.ok ? st.ext : v.wrong }),
  kid: () => 'Chaque service a sa centaine de numéros. Un numéro donné hors de cette plage crée des erreurs dans l’annuaire et les groupes. On le remplace par un numéro libre de la bonne plage, et on prévient la personne et ses collègues.',
  compare: () => [
    ['🔢', 'La plage du service', 'Ici, 3xx = Commercial.'],
    ['✅', 'Un numéro libre', 'Absent de la liste des utilisateurs Wazo.'],
    ['✏️', 'Modifier le numéro', 'Wazo › Utilisateurs › la personne › Général › Extension.'],
  ],
  paths: () => [PATH_WAZO, { goal: 'Changer le numéro', clic: ['Utilisateurs', 'la personne', 'Général', 'Extension', 'ENREGISTRER'], raccourci: ['même chemin'] }],
  notes: () => [RULE, 'Son téléphone suit tout seul : il est associé par sa MAC, pas par son numéro.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) {
    const st = S.st;
    const pbx = telPbx(v);
    st.pbx = pbx;
    const wz = wazoPortal({ S, pbx, services: SVCS, validate: { edit: (u) => (u.id === v.who.id && !inRange(u.ext, u.service) ? `Le ${u.ext} n’est pas dans la plage du service ${u.service}. ${RULE}` : null) } });
    const pc = telPC({ S, v, sites: [wazoSite(v, wz.el)] });
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '📚 La plage', questions: [{ q: 'Pourquoi ne pas simplement laisser son ancien numéro ?', options: [{ t: 'Le numéro ne dit plus le service : on se trompe en appelant', ok: true, f: 'Oui : la règle de numérotation sert à s’y retrouver.' }, { t: 'Parce que son téléphone ne marcherait plus', f: 'Non : il marche, mais le numéro est mal rangé.' }, { t: 'Parce que Wazo l’interdit', f: 'Non : Wazo accepte, c’est NOTRE règle.' }] }] }]);
    return h('div', {}, pc.el, ex.el);
  },
  react(e, v, st, S) {
    if (wzCoach(e, v, st, S, 'Va dans « Utilisateurs » : regarde les numéros 3xx déjà pris, et trouve une place libre.')) return;
    if (e.type === 'wz-user-open' && e.user.id === v.who.id) S.coach('Onglet Général : change le « Extension », puis ENREGISTRER.');
    if (e.type === 'wz-user-bad' && e.err === 'taken') S.coach('Ce numéro est déjà pris. Choisis une place libre dans les 3xx.');
    if (e.type === 'wz-user-saved' && e.user.id === v.who.id && inRange(e.user.ext, 'Commercial')) { st.ok = true; st.ext = e.user.ext; S.coach(`${v.who.first} a maintenant le ${e.user.ext} ✓ Son téléphone suit tout seul (associé par sa MAC).`); }
  },
  objectives: [wzObj,
    { type: 'cmd', text: (v) => `Donne à ${v.who.first} un numéro libre du Commercial.`, solution: (v) => `Utilisateurs › ${fname(v.who)} › Général › Extension : ${freeIn(v, 'Commercial')} › ENREGISTRER`, hints: ['Le Commercial, c’est les 3xx.', 'Regarde la liste : quels 3xx sont pris ?'], done: (e, v, st) => e.type === 'wz-user-saved' && !!st.ok },
    exObj('q', 'Réponds à la question.', 'Le numéro doit dire le service.')],
  quizzes: [{ after: 2, q: () => 'Après le changement, le téléphone de la personne…', options: () => [{ t: 'Affiche son nouveau numéro, sans rien toucher dessus', ok: true, f: 'Oui : Wazo renvoie la configuration (provisioning).' }, { t: 'Doit être reconfiguré à la main', f: 'Non : il est provisionné par Wazo.' }] }],
  lesson: () => ['Extension = dans la plage du service.', 'Wazo › Utilisateurs › Général › Extension.', 'Le téléphone suit (provisioning par MAC).'],
  flemme: () => 'Wazo › Utilisateurs › Général › un 3xx libre.',
});

// ========== 3. La MAC par le réseau (ping + arp -a) ==========
const arpM = mission({
  id: 'telephonie-z2-arp', island: 'telephonie', zone: 2, n: 3, minutes: 12,
  title: 'Le téléphone au 3ᵉ étage',
  words: ['mac', 'arp', 'provisioning'],
  variant() {
    const t = telVariant();
    const who = pick(t.users.filter((u) => u.service !== 'Direction'));
    who.line.device = null; who.online = false;
    const mac = newMac();
    const ip = t.free(150, 199);
    return { ...t, who, mac, phIp: ip, spare: [newMac(), newMac()] };
  },
  ticket: (v) => ({ from: `${v.who.first} ${v.who.last}`, service: v.who.service, host: 'Salle du 3ᵉ étage', category: 'Téléphonie › Nouveau poste', subject: 'Mon téléphone : Pas de service', message: `Bonjour, mon nouveau bureau est dans la salle du 3ᵉ étage. Mon téléphone neuf affiche « Pas de service ». Je ne peux pas le retourner (il est vissé au mur). Sur l’écran, je lis : IP ${v.phIp}.`, short: 'Trouver la MAC du téléphone depuis le PC (ping + arp -a), puis l’associer dans Wazo.', solved: `Le téléphone ${de(v.who.first)} est associé.` }),
  intro: () => '🧭 Pour associer un téléphone dans Wazo, il faut sa MAC. Ici, impossible de lire l’étiquette… mais on connaît son IP. Le PC peut retrouver la MAC tout seul : ping, puis arp -a.',
  schema: (v, st) => simple(v, st, { name: `Poste ${de(v.who.first)}`, l1: v.who.ext }),
  kid: () => 'Pour associer un téléphone dans Wazo, il faut son adresse MAC. Si on ne peut pas lire l’étiquette, on la trouve à partir de son adresse IP. Un ping suffit pour que le PC apprenne la MAC, et arp -a l’affiche. Cela marche seulement sur le même réseau.',
  compare: () => [
    ['📣', 'ping', 'Le PC contacte l’adresse IP et apprend la MAC au passage.'],
    ['📋', 'arp -a', 'La table du PC : pour chaque IP jointe récemment, la MAC correspondante.'],
    ['✍️', 'Le format', 'Windows écrit 80-5e-c0-…, Wazo écrit 80:5E:C0:… : c’est la même MAC.'],
  ],
  paths: () => [PATH_ARP, PATH_WAZO, { goal: 'Associer', clic: ['Utilisateurs', 'la personne', 'Lignes', 'Périphérique : la MAC', 'ENREGISTRER'], raccourci: ['même chemin'] }],
  notes: () => ['arp -a ne montre que les appareils du MÊME réseau, et seulement ceux à qui le PC a déjà parlé : d’où le ping d’abord.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) {
    const st = S.st;
    const pbx = telPbx(v);
    pbx.devices.push(...[v.mac, ...v.spare].sort().map((mac) => ({ mac, model: 'Yealink T54W' })));
    pbx.phones.push(farPhone(v.mac));
    st.pbx = pbx;
    const wz = wazoPortal({ S, pbx, services: SVCS });
    const pc = telPC({ S, v, sites: [wazoSite(v, wz.el)], world: { hosts: { [v.phIp]: { name: '', ttl: 64, mac: dash(v.mac) } } } });
    const ex = exercises(S, [{ id: 'ask', kind: 'ask', title: '📒 Le carnet', questions: [{ q: 'La MAC du téléphone (comme Windows l’écrit) :', a: [dash(v.mac), v.mac.toLowerCase(), v.mac], ph: 'xx-xx-xx-…', why: 'arp -a, ligne de l’IP du téléphone.', ok: 'Oui.' }] }]);
    return h('div', {}, pc.el, ex.el);
  },
  react(e, v, st, S) {
    if (e.type === 'ping' && e.target === v.phIp) S.coach('Il répond ✓ Maintenant, arp -a : regarde la ligne de son IP.');
    if (e.type === 'arp' && (e.entries || []).some((x) => (x.ip || x[0]) === v.phIp)) { st.arp = true; S.coach('La voilà ! Note la MAC (Windows met des tirets). Puis ouvre Wazo.'); }
    if (wzCoach(e, v, st, S, `Utilisateurs › ${fname(v.who)} › onglet Lignes › Appareil.`)) return;
    if (e.type === 'wz-device-linked' && e.user.id === v.who.id) {
      if (e.mac === v.mac) { st.ok = true; S.coach('Associé ✓ Le téléphone se configure tout seul (provisioning).'); }
      else S.coach('Ce n’est pas la bonne MAC : compare avec la ligne de arp -a (mêmes chiffres, tirets ou deux-points).');
    }
  },
  objectives: [
    { type: 'cmd', text: 'Dans l’invite de commandes : fais un ping de l’IP du téléphone, puis arp -a.', solution: (v) => `ping ${v.phIp}, puis arp -a`, hints: [(v) => (v.route === 'clic' ? '⊞ Démarrer › Invite de commandes.' : '⊞ + R › cmd.'), 'arp -a liste les voisins connus.'], done: (e, v, st) => e.type === 'arp' && !!st.arp },
    exObj('ask', 'Note la MAC du téléphone.', (v) => dash(v.mac)),
    wzObj,
    { type: 'cmd', text: (v) => `Associe ce téléphone à la ligne ${de(v.who.first)}.`, solution: (v) => `Utilisateurs › ${fname(v.who)} › Lignes › Périphérique : ${v.mac} › ENREGISTRER`, hints: ['Onglet Ligne de la personne.', 'Même chiffres que dans arp -a.'], done: (e, v, st) => e.type === 'wz-device-linked' && !!st.ok }],
  quizzes: [{ after: 4, q: () => 'arp -a ne montre pas le téléphone. Pourquoi, le plus souvent ?', options: () => [{ t: 'Le PC ne lui a jamais parlé (pas de ping), ou il est dans un autre réseau', ok: true, f: 'Oui : ARP, c’est seulement les voisins du même réseau.' }, { t: 'Le téléphone n’a pas de MAC', f: 'Non : tout appareil réseau en a une.' }] }],
  lesson: () => ['ping IP, puis arp -a = la MAC.', 'Windows : tirets ; Wazo : deux-points.', 'Wazo › Lignes › Appareil.'],
  flemme: () => 'ping + arp -a → MAC → Wazo › Lignes › Appareil.',
});

// ========== 4. Le départ ==========
const depart = mission({
  id: 'telephonie-z2-depart', island: 'telephonie', zone: 2, n: 4, minutes: 11,
  title: 'Le pot de départ',
  words: ['sda', 'poste'],
  variant() {
    const t = telVariant();
    const svc = pick(['Commercial', 'Comptabilité']);
    const [gone, next] = shuffle(t.users.filter((u) => u.service === svc));
    return { ...t, gone, next, svc };
  },
  ticket: (v) => ({ from: 'Ressources humaines', service: 'Ressources humaines', host: 'Wazo', category: 'Téléphonie › Départ', subject: `Départ ${de(v.gone.first)} ${v.gone.last}`, message: `Bonjour, ${v.gone.first} ${v.gone.last} quitte l’entreprise ce soir. Merci de supprimer son compte téléphone. Ses clients connaissent son numéro direct (tu le trouveras dans Wazo) : à partir de demain, il doit sonner chez ${v.next.first} ${v.next.last}, qui reprend ses dossiers.`, short: 'Rediriger sa SDA vers le collègue, supprimer l’utilisateur, tester.', solved: 'Le numéro direct sonne chez le remplaçant.' }),
  intro: () => '🧭 Un départ, c’est deux choses : supprimer la personne, et ne pas « perdre » son numéro direct. Sinon, ses clients tombent dans le vide.',
  schema: (v, st) => simple(v, st, { name: `Poste ${de(v.next.first)}`, l1: v.next.ext, ext: v.dids[2], flow: st.ok ? 'incoming' : null }),
  kid: () => 'Quand une personne part, son numéro direct est encore connu des clients. On le redirige d’abord vers son remplaçant, puis on supprime l’utilisateur. Dans l’autre ordre, les clients tombent sur un numéro qui ne répond plus.',
  compare: () => [
    ['📲', 'La SDA', 'Son numéro direct public, géré dans « Appels entrants ».'],
    ['↪️', 'Changer la destination', 'La SDA arrive maintenant chez le remplaçant.'],
    ['🗑️', 'Supprimer l’utilisateur', 'Sa ligne disparaît, son téléphone est libéré.'],
  ],
  paths: () => [PATH_WAZO, { goal: 'Rediriger, puis supprimer', clic: ['Appels entrants', 'la SDA', 'Destination', 'ENREGISTRER', 'Utilisateurs › la personne › Supprimer'], raccourci: ['même chemin'] }],
  notes: () => ['Fais la redirection AVANT de supprimer : sinon la SDA pointe vers « utilisateur supprimé ».', 'Teste avec ton portable : appelle la SDA.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) {
    const st = S.st;
    const pbx = telPbx(v);
    pbx.incalls.push({ did: v.dids[2], dest: `user:${v.gone.id}` });
    st.pbx = pbx;
    const wz = wazoPortal({ S, pbx, services: SVCS });
    const pc = telPC({ S, v, sites: [wazoSite(v, wz.el)] });
    const mob = mobile({ S, pbx });
    return machines(S, [{ id: 'pc', label: '💻 Ton PC', el: pc.el }, { id: 'mob', label: '📱 Ton portable', el: mob.el }], 'pc').el;
  },
  react(e, v, st, S) {
    if (wzCoach(e, v, st, S, `Commence par « Appels entrants » : quel numéro arrive chez ${v.gone.first} ?`)) return;
    if (e.type === 'wz-incall-saved') { if (st.pbx.incalls.find((i) => i.did === v.dids[2])?.dest === `user:${v.next.id}`) { st.redir = true; S.coach(`La SDA arrive chez ${v.next.first} ✓ Maintenant, supprime ${v.gone.first} (Utilisateurs › Général).`); } }
    if (e.type === 'wz-user-deleted' && e.user.id === v.gone.id) { st.del = true; S.coach(st.redir ? 'Supprimé ✓ Teste avec ton portable : appelle le numéro direct.' : `Supprimé… mais la SDA pointe vers « utilisateur supprimé » ! Va la rediriger vers ${v.next.first}.`); }
    if (e.type === 'wz-user-deleted' && e.user.id !== v.gone.id) S.coach('Oups, ce n’est pas la bonne personne !');
    if (e.type === 'mob-call') { if (e.res?.reached === 'user' && e.res.user?.id === v.next.id) { st.ok = true; S.coach(`Ça sonne chez ${v.next.first} ✓`); } }
  },
  objectives: [wzObj,
    { type: 'cmd', text: (v) => `Trouve le numéro direct ${de(v.gone.first)} et fais-le arriver chez ${v.next.first}.`, solution: (v) => `Appels entrants › ${v.dids[2]} › Destination : ${fname(v.next)} › ENREGISTRER`, hints: ['Appels entrants, la ligne du numéro direct.', 'Destination : le remplaçant.'], done: (e, v, st) => e.type === 'wz-incall-saved' && !!st.redir },
    { type: 'cmd', text: (v) => `Supprime l’utilisateur ${v.gone.first} ${v.gone.last}.`, solution: (v) => `Utilisateurs › ${fname(v.gone)} › Général › 🗑 Supprimer › Oui`, hints: ['Fiche de la personne, onglet Général.'], done: (e, v, st) => e.type === 'wz-user-deleted' && !!st.del },
    { text: 'Teste : depuis ton portable, appelle ce numéro direct.', solution: (v) => `📱 ${v.dids[2]} › Appeler`, hints: ['Onglet « 📱 Ton portable ».'], done: (e, v, st) => e.type === 'mob-call' && !!st.ok }],
  quizzes: [{ after: 3, q: () => 'Pourquoi rediriger AVANT de supprimer ?', options: () => [{ t: 'Pour qu’aucun appel ne tombe dans le vide entre les deux', ok: true, f: 'Oui : l’ordre compte.' }, { t: 'Parce que Wazo refuse sinon', f: 'Non, Wazo laisse faire… et les clients tombent sur rien.' }] }],
  lesson: () => ['Départ : rediriger la SDA, puis supprimer.', 'Appels entrants › Destination.', 'Toujours tester depuis l’extérieur.'],
  flemme: () => 'Appels entrants › nouvelle destination, puis Supprimer, puis test.',
});

// ========== 5. Changer de bureau ==========
const bureau = mission({
  id: 'telephonie-z2-bureau', island: 'telephonie', zone: 2, n: 5, minutes: 12,
  title: 'On échange les bureaux',
  words: ['mac', 'provisioning'],
  variant() {
    const t = telVariant();
    const svc = pick(['Commercial', 'Comptabilité', 'Accueil']);
    const [a, b] = shuffle(t.users.filter((u) => u.service === svc));
    return { ...t, a, b, macA: a.line.device, macB: b.line.device };
  },
  ticket: (v) => ({ from: `${v.a.first} ${v.a.last}`, service: v.a.service, host: 'Wazo', category: 'Téléphonie › Déménagement', subject: 'On a échangé nos bureaux', message: `Bonjour, ${v.b.first} et moi avons échangé nos bureaux. Les téléphones sont restés vissés aux bureaux. Résultat : quand on m’appelle, ça sonne chez ${v.b.first}, et l’inverse ! On voudrait garder nos numéros.`, short: 'Échanger les téléphones (MAC) des deux lignes dans Wazo.', solved: 'Chacun a son numéro sur son nouveau bureau.' }),
  intro: () => '🧭 Le numéro suit la personne, le téléphone reste sur le bureau. Dans Wazo, on échange les MAC : la ligne de A va sur le téléphone de l’ancien bureau de B, et inversement.',
  schema: (v, st) => callSchema({ phones: [{ name: `Bureau ${de(v.a.first)}`, l1: st.ok ? v.a.ext : v.b.ext, state: st.ok ? 'ok' : 'bad', link: 'ok' }, { name: `Bureau ${de(v.b.first)}`, l1: st.ok ? v.b.ext : v.a.ext, state: st.ok ? 'ok' : 'bad', link: 'ok' }], wazo: { l1: WAZO, l2: '', state: 'ok' }, trunk: 'ok', ext: { name: 'Extérieur', l1: '', state: 'neutral' } }),
  kid: () => 'Quand deux personnes échangent leurs bureaux, les téléphones restent en place mais les numéros suivent les personnes. Dans Wazo, on échange les adresses MAC associées à leurs lignes. Un téléphone déjà associé doit d’abord être libéré.',
  compare: () => [
    ['🏷️', 'La MAC', 'Elle identifie le téléphone, qui reste sur le bureau.'],
    ['👤', 'La ligne', 'Le numéro de la personne : il la suit.'],
    ['🔄', 'L’échange', 'D’abord libérer un téléphone (« aucun »), sinon Wazo ne le propose pas.'],
  ],
  paths: () => [PATH_WAZO, { goal: 'Échanger', clic: ['Périphériques (noter qui a quelle MAC)', 'Utilisateur B › Lignes › aucun', 'Utilisateur A › Lignes › MAC de B', 'Utilisateur B › Lignes › MAC de A'], raccourci: ['même chemin'] }],
  notes: () => ['Un téléphone ne peut être associé qu’à UNE ligne à la fois : Wazo ne propose que les MAC libres.', 'Note les deux MAC avant de commencer (page « Périphériques »).'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) {
    const st = S.st;
    const pbx = telPbx(v);
    st.pbx = pbx;
    const wz = wazoPortal({ S, pbx, services: SVCS });
    const pc = telPC({ S, v, sites: [wazoSite(v, wz.el)] });
    const ex = exercises(S, [{ id: 'order', kind: 'order', title: '🔄 Dans l’ordre', items: ['Noter les deux MAC (page Périphériques)', `Libérer un téléphone (ligne ${de(v.b.first)} : « aucun »)`, `Donner à ${v.a.first} le téléphone ${de(v.b.first)}`, `Donner à ${v.b.first} le téléphone ${de(v.a.first)}`, 'Appel de test'], labels: { top: 'D’abord', bottom: 'À la fin' } }]);
    return h('div', {}, pc.el, ex.el);
  },
  react(e, v, st, S) {
    if (wzCoach(e, v, st, S, 'Va d’abord dans « Périphériques » : note quelle MAC est associée à qui.')) return;
    if (e.type === 'wz-device-linked') {
      const A = st.pbx.users.find((u) => u.id === v.a.id), B = st.pbx.users.find((u) => u.id === v.b.id);
      if (A.line.device === v.macB && B.line.device === v.macA) { st.ok = true; S.coach('Échangé ✓ Chaque téléphone reçoit la nouvelle configuration.'); }
      else if (!e.mac) S.coach('Téléphone libéré ✓ Maintenant, il apparaît dans la liste de l’autre personne.');
      else S.coach(`Continue : ${v.a.first} doit avoir l’ancienne MAC ${de(v.b.first)}, et ${v.b.first} celle ${de(v.a.first)}.`);
    }
  },
  objectives: [wzObj,
    { type: 'cmd', text: (v) => `Échange les téléphones ${de(v.a.first)} et ${v.b.first}.`, solution: (v) => `${v.b.first} › Lignes › aucun ; ${v.a.first} › Lignes › ${v.macB} ; ${v.b.first} › Lignes › ${v.macA}`, hints: ['Commence par libérer un des deux téléphones (« — aucun — »).', 'Ensuite, chacun prend la MAC de l’autre.'], done: (e, v, st) => e.type === 'wz-device-linked' && !!st.ok },
    exObj('order', 'Remets les étapes dans l’ordre.', 'Noter, libérer, A, B, tester.')],
  quizzes: [{ after: 2, q: () => 'Pourquoi ne pas simplement échanger les téléphones de bureau ?', options: () => [{ t: 'On peut aussi ! Mais s’ils sont vissés ou câblés, Wazo est plus rapide', ok: true, f: 'Oui : les deux marchent. En vrai, on choisit le plus simple.' }, { t: 'C’est interdit', f: 'Non.' }] }],
  lesson: () => ['Numéro = la personne ; téléphone = le bureau.', 'Libérer d’abord, puis échanger les MAC.', 'Wazo › Lignes › Appareil.'],
  flemme: () => 'Libérer, puis échanger les MAC dans Wazo.',
});

// ========== 6. 👑 Boss : le lundi du standard ==========
const boss = mission({
  id: 'telephonie-z2-boss', island: 'telephonie', zone: 2, n: 9, boss: true, minutes: 20,
  title: 'Le lundi du standard',
  words: ['poste', 'mac', 'sda'],
  variant() {
    const t = telVariant();
    const taken = new Set(t.users.map((u) => u.first + u.last));
    const nu = people(12).find((p) => !taken.has(p.first + p.last));
    const svc = pick(['Accueil', 'Comptabilité', 'Commercial']);
    const gone = pick(t.users.filter((u) => u.service !== svc && u.service !== 'Direction'));
    const next = pick(t.users.filter((u) => u.service === gone.service && u !== gone));
    const mis = pick(t.users.filter((u) => u.service === 'Direction'));
    const wrongSvc = pick(['Accueil', 'Comptabilité', 'Commercial'].filter((s) => s !== svc));
    mis.ext = String(freeIn(t, wrongSvc, [rangeOf(svc)]));
    return { ...t, nu, svc, gone, next, mis, mac: newMac(), phIp: t.free(150, 199), spare: [newMac(), newMac()] };
  },
  ticket: (v) => ({ from: 'Sam Durand (ton chef d’équipe)', service: 'Support informatique', host: 'Wazo', category: 'Téléphonie › Lundi', subject: 'Trois demandes pour ce matin', message: [`1. ${v.nu.first} ${v.nu.last} arrive au service ${v.svc}. Son téléphone est branché, son écran dit « IP ${v.phIp} ».`, `2. ${v.gone.first} ${v.gone.last} est parti vendredi : supprime-le, et son numéro direct (${v.dids[2]}) va à ${v.next.first}.`, `3. ${v.mis.first} ${v.mis.last} (Direction) a un numéro qui n’est pas dans la plage de la Direction.`].join('\n'), short: 'Créer + associer (arp), départ + SDA, renuméroter.', solved: 'Le standard est à jour.' }),
  intro: () => '👑 Le boss de Wazo : tout ce que tu as appris dans la zone, en une matinée.',
  schema: (v, st) => simple(v, st, { w2: `${[st.a, st.b, st.c].filter(Boolean).length}/3` }),
  kid: () => 'Trois demandes habituelles : créer un poste pour un arrivant, gérer un départ, corriger un numéro mal attribué. Pour chacune, on vérifie avec un appel de test. Une SDA oubliée au départ, et les clients de cette personne sont perdus.',
  compare: () => [
    ['👤', 'Nouveau', 'Numéro libre de la plage + MAC (ping, arp -a).'],
    ['🚪', 'Départ', 'Rediriger la SDA, puis supprimer.'],
    ['🔢', 'Mauvaise plage', 'Général › Extension.'],
  ],
  paths: () => [PATH_WAZO, PATH_ARP],
  notes: () => [RULE],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  memo: (v) => h('div', { class: 'fiche' }, h('b', {}, '📋 À savoir'), [['Nouvel arrivant', `${fname(v.nu)} · ${v.svc}`], ['IP de son téléphone', v.phIp], ['Départ', `${fname(v.gone)} → SDA ${v.dids[2]} à ${v.next.first}`], ['Mal rangé', fname(v.mis)], ['Règle', RULE]].map(([k, x]) => h('div', {}, h('span', {}, k), h('code', {}, x)))),
  sim(v, S) {
    const st = S.st;
    const pbx = telPbx(v);
    pbx.devices.push(...[v.mac, ...v.spare].sort().map((mac) => ({ mac, model: 'Yealink T54W' })));
    pbx.phones.push(farPhone(v.mac));
    pbx.incalls.push({ did: v.dids[2], dest: `user:${v.gone.id}` });
    st.pbx = pbx;
    const validate = {
      user: (u) => (plain(u.first) !== plain(v.nu.first) || plain(u.last) !== plain(v.nu.last) ? 'Vérifie le prénom et le nom.' : u.service !== v.svc ? 'Ce n’est pas son service.' : !inRange(u.ext, u.service) ? `Pas dans la plage du service. ${RULE}` : null),
      edit: (u) => (!inRange(u.ext, u.service) ? `Le ${u.ext} n’est pas dans la plage du service ${u.service}. ${RULE}` : null),
    };
    const wz = wazoPortal({ S, pbx, services: SVCS, validate });
    const pc = telPC({ S, v, sites: [wazoSite(v, wz.el)], world: { hosts: { [v.phIp]: { name: '', ttl: 64, mac: dash(v.mac) } } } });
    st.check = () => {
      const nu = pbx.users.find((u) => plain(u.first) === plain(v.nu.first) && plain(u.last) === plain(v.nu.last));
      st.a = !!nu?.line && nu.line.device === v.mac;
      st.b = !pbx.users.some((u) => u.id === v.gone.id) && pbx.incalls.find((i) => i.did === v.dids[2])?.dest === `user:${v.next.id}`;
      st.c = inRange(pbx.users.find((u) => u.id === v.mis.id)?.ext, 'Direction');
      return st.a && st.b && st.c;
    };
    return pc.el;
  },
  react(e, v, st, S) {
    if (wzCoach(e, v, st, S, 'Trois demandes : fais-les dans l’ordre que tu veux. Pense à rediriger la SDA AVANT de supprimer.')) return;
    if (['wz-user-created', 'wz-device-linked', 'wz-incall-saved', 'wz-user-deleted', 'wz-user-saved'].includes(e.type)) {
      st.ok = st.check();
      S.coach(st.ok ? 'Les trois demandes sont faites ✓' : `Fait : ${[st.a && 'nouvel arrivant', st.b && 'départ', st.c && 'Direction'].filter(Boolean).join(', ') || 'rien encore'}.`);
    }
  },
  objectives: [wzObj,
    { type: 'cmd', text: (v) => `Crée ${v.nu.first} et associe son téléphone (MAC par ping + arp -a).`, solution: (v) => `Utilisateurs › ＋ CRÉER (${v.svc}, ${freeIn(v, v.svc)}) › Lignes › Appareil ${v.mac}`, hints: ['cmd : ping de l’IP du téléphone, puis arp -a.', 'Puis Utilisateurs › ＋ CRÉER, et onglet Lignes.'], done: (e, v, st) => e.type?.startsWith('wz-') && !!st.a },
    { type: 'cmd', text: (v) => `Départ ${de(v.gone.first)} : SDA vers ${v.next.first}, puis suppression.`, solution: (v) => `Appels entrants › ${v.dids[2]} › ${fname(v.next)} ; Utilisateurs › ${fname(v.gone)} › Supprimer`, hints: ['Appels entrants d’abord.'], done: (e, v, st) => e.type?.startsWith('wz-') && !!st.b },
    { type: 'cmd', text: (v) => `Donne à ${v.mis.first} un numéro de la Direction (4xx).`, solution: (v) => `Utilisateurs › ${fname(v.mis)} › Général › un 4xx libre`, hints: ['La Direction, c’est les 4xx.'], done: (e, v, st) => e.type?.startsWith('wz-') && !!st.c }],
  quizzes: [{ after: 4, q: () => 'Quel est le point commun des trois demandes ?', options: () => [{ t: 'Tout se fait dans Wazo, sans toucher aux téléphones', ok: true, f: 'Oui : c’est la force du provisioning.' }, { t: 'Il faut redémarrer Wazo', f: 'Non !' }] }],
  lesson: () => ['Nouveau : numéro libre + MAC.', 'Départ : SDA puis suppression.', 'Numéro hors plage : Général.'],
  flemme: () => 'Créer + MAC, SDA + supprimer, renuméroter.',
});

export const TEL_Z2 = [numero, arpM, depart, bureau, boss];
