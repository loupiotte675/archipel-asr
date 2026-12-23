// Île Téléphonie · Zone 5 · Groupes, messagerie et renvois : stratégies de sonnerie, messagerie (*98), renvois,
// « ne pas déranger », et le boss « personne ne répond à l'accueil ». (La mission 1 est telephonie-groupe.js.)
import { mission } from '../engine.js';
import { callSchema } from '../schema.js';
import { exercises } from '../sim/exercises.js';
import { yealink, wazoPortal, mobile } from '../sim/phone.js';
import { telVariant, telPbx, telPC, wazoSite, machines, siteObj, siteCoach, exObj, fname, deskPhone, WAZO, PATH_WAZO } from './telephonie-common.js';
import { de } from './common.js';
import { h, pick, shuffle } from '../ui.js';

const wzObj = siteObj('wazo', 'Wazo', `https://${WAZO}`);
const wzCoach = (e, v, st, S, hello) => siteCoach(e, v, st, S, 'wazo', 'Wazo', hello);
const accGroup = (v) => ({ name: 'Accueil', ext: '600', strategy: 'Sonner tous en même temps', ring: 20, members: v.users.filter((u) => u.service === 'Accueil').map((u) => u.id), fallback: '' });
const vG = () => { const t = telVariant(); const acc = t.users.filter((u) => u.service === 'Accueil'); return { ...t, acc }; };
const gsch = (v, st, o = {}) => callSchema({ phones: (o.people || v.acc).slice(0, 2).map((u) => ({ name: `${u.first}`, l1: u.ext, state: st.ok ? 'ok' : 'neutral', link: 'ok' })), wazo: { l1: WAZO, l2: o.w2 || '', state: 'ok' }, trunk: 'ok', ext: { name: 'Un client', l1: o.did || v.dids[0], state: st.ok ? 'ok' : 'neutral' }, flow: 'incoming' });

// PC + Wazo, et au choix : le téléphone d'une personne (tel), le portable (mob).
function gSim(v, S, { tel = null, mob = false, setup } = {}) {
  const st = S.st;
  const pbx = telPbx(v);
  setup?.(pbx);
  st.pbx = pbx;
  const wz = wazoPortal({ S, pbx });
  const pc = telPC({ S, v, sites: [wazoSite(v, wz.el)] });
  const tabs = [{ id: 'pc', label: '💻 Ton PC', el: pc.el }];
  if (tel) { const p = deskPhone(tel); pbx.phones.push(p); const y = yealink({ S, phone: p, pbx }); st.tel = y; tabs.push({ id: 'tel', label: `☎️ Poste ${de(tel.first)}`, el: y.el }); }
  if (mob) tabs.push({ id: 'mob', label: '📱 Ton portable', el: mobile({ S, pbx }).el });
  st.refresh = () => { st.tel?.refresh?.(); wz.refresh?.(); };
  return tabs.length > 1 ? machines(S, tabs, 'pc').el : pc.el;
}
const STRAT = [['🔔', 'Tous en même temps', 'Tout le monde sonne : le premier qui décroche gagne. Bruyant, mais rapide.'], ['➡️', 'Chacun son tour (linéaire)', 'D’abord le 1ᵉʳ, puis le 2ᵉ… Pratique quand il y a une personne principale.'], ['🎲', 'Au hasard', 'Répartit les appels entre tout le monde.']];

// ========== 2. Les stratégies de sonnerie ==========
const strat = mission({
  id: 'telephonie-z5-strategie', island: 'telephonie', zone: 5, n: 2, minutes: 10,
  title: 'Le vacarme de l’accueil',
  words: ['groupeappel'],
  variant: () => vG(),
  ticket: (v) => ({ from: fname(v.acc[0]), service: 'Accueil', host: 'Wazo', category: 'Téléphonie › Groupe', subject: 'Tous les téléphones sonnent en même temps !', message: 'Bonjour, à chaque appel, les trois téléphones de l’accueil sonnent en même temps. C’est un vacarme, et on décroche parfois à deux ! On préférerait que ça sonne chez l’une, puis chez la suivante, chacun son tour.', short: 'Passer le groupe Accueil en « chacun son tour », et tester.', solved: 'L’accueil sonne chacun son tour.' }),
  intro: () => '🧭 Un groupe d’appel a une STRATÉGIE : comment il fait sonner ses membres. Tous en même temps, chacun son tour, ou au hasard.',
  schema: (v, st) => gsch(v, st),
  kid: () => 'La stratégie d’un groupe dit dans quel ordre les postes sonnent. Tous ensemble : rapide, mais bruyant dans un même bureau. Chacun son tour : plus calme, mais l’attente est plus longue si les premiers ne répondent pas.',
  compare: () => STRAT,
  paths: () => [PATH_WAZO, { goal: 'Changer la stratégie', clic: ['Groupes d’appels', 'Accueil', 'Stratégie de sonnerie', 'ENREGISTRER'], raccourci: ['même chemin'] }],
  notes: () => ['La durée de sonnerie (en secondes) : combien de temps le groupe sonne avant de passer à « si personne ne répond ».'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) {
    const el = gSim(v, S, { mob: true, setup: (pbx) => { pbx.groups.push(accGroup(v)); pbx.incalls.push({ did: v.dids[0], dest: 'group:600' }); } });
    const ex = exercises(S, [{ id: 'q', kind: 'choose', title: '🔔 Quelle stratégie ?', questions: [
      { q: 'Un service après-vente de 6 personnes : chacun doit recevoir à peu près autant d’appels.', options: [{ t: 'Au hasard', ok: true, f: 'Oui : ça répartit.' }, { t: 'Chacun son tour', f: 'Non : le 1ᵉʳ recevrait presque tout.' }, { t: 'Tous en même temps', f: 'Non : 6 téléphones qui sonnent ensemble…' }] },
      { q: 'Une standardiste principale, et deux collègues en renfort.', options: [{ t: 'Chacun son tour', ok: true, f: 'Oui : elle d’abord, les autres si elle est occupée.' }, { t: 'Au hasard', f: 'Non : elle doit passer en premier.' }, { t: 'Tous en même temps', f: 'Non.' }] }] }]);
    return h('div', {}, el, ex.el);
  },
  react(e, v, st, S) {
    if (wzCoach(e, v, st, S, 'Groupes d’appels › Accueil.')) return;
    if (e.type === 'wz-group-saved') { if (/linéaire/.test(e.group.strategy)) { st.set = true; S.coach('Chacun son tour ✓ Teste avec ton portable (numéro principal).'); } else S.coach('Ce n’est pas « chacun son tour ».'); }
    if (e.type === 'mob-call' && e.res?.group && /linéaire/.test(e.res.group.strategy)) { st.ok = true; S.coach('Tu vois dans le déroulé : « d’abord …, puis … » ✓'); }
  },
  objectives: [wzObj,
    { type: 'cmd', text: 'Passe le groupe Accueil en « chacun son tour ».', solution: 'Groupes d’appels › Accueil › Stratégie : Chacun son tour (linéaire) › ENREGISTRER', hints: ['Groupes d’appels, le groupe Accueil.'], done: (e, v, st) => e.type === 'wz-group-saved' && !!st.set },
    { text: 'Teste : appelle le numéro principal depuis ton portable.', solution: (v) => `📱 ${v.dids[0]}`, hints: ['Le numéro principal arrive au groupe Accueil (Appels entrants).'], done: (e, v, st) => e.type === 'mob-call' && !!st.ok },
    exObj('q', 'Choisis la bonne stratégie.', 'Au hasard ; chacun son tour.')],
  quizzes: [{ after: 4, q: () => 'Dans « chacun son tour », qui sonne en premier ?', options: () => [{ t: 'Le premier membre de la liste', ok: true, f: 'Oui : l’ordre de la liste compte.' }, { t: 'Celui qui a le moins d’appels', f: 'Non, ça c’est une autre stratégie (« le moins récent »).' }] }],
  lesson: () => ['Stratégie : tous / chacun son tour / au hasard.', 'Groupes d’appels › Stratégie.', 'Tester depuis l’extérieur.'],
  flemme: () => 'Groupe › Stratégie : chacun son tour.',
});

// ========== 3. La messagerie (*98) ==========
const vm = mission({
  id: 'telephonie-z5-messagerie', island: 'telephonie', zone: 5, n: 3, minutes: 10,
  title: 'Le répondeur',
  words: ['messagerie'],
  variant() { const t = vG(); const me = pick(t.users.filter((u) => u.service === 'Commercial')); return { ...t, me }; },
  ticket: (v) => ({ from: fname(v.me), service: v.me.service, host: `TEL-${v.me.ext}`, category: 'Téléphonie › Messagerie', subject: 'Je n’ai pas de répondeur', message: 'Bonjour, quand je ne réponds pas, mes clients tombent dans le vide. Je voudrais une messagerie vocale. Et comment j’écoute mes messages ?', short: 'Activer sa messagerie (code à 4 chiffres), puis tester *98 depuis son téléphone.', solved: 'La messagerie est active.' }),
  intro: () => '🧭 La messagerie vocale s’active dans Wazo, par utilisateur, avec un code secret de 4 chiffres. Pour écouter ses messages : *98 depuis son téléphone.',
  schema: (v, st) => gsch(v, st, { people: [v.me] }),
  kid: () => 'La messagerie enregistre un message quand la personne ne répond pas. Elle s’active pour chaque utilisateur dans Wazo, avec un code pour l’écouter. Si elle n’est pas activée, l’appel sonne sans fin ou se coupe.',
  compare: () => [
    ['📼', 'La messagerie', 'Le répondeur : activée par utilisateur dans Wazo.'],
    ['🔢', 'Le code', '4 chiffres, que tu donnes à la personne (pas par e-mail en clair !).'],
    ['⭐', '*98', 'Depuis son poste : écouter ses messages.'],
  ],
  paths: () => [PATH_WAZO, { goal: 'Activer', clic: ['Utilisateurs', 'la personne', 'Messagerie vocale', '☑ Activer + code', 'ENREGISTRER'], raccourci: ['même chemin'] }, { goal: 'Tester', clic: ['sur son téléphone : *98', 'Envoyer'], raccourci: ['même chose'] }],
  notes: () => ['*98 : un raccourci « étoile » de Wazo. Il y en a d’autres (*10 = mes renvois…).'],
  start: () => 'Aller sur mon PC →',
  where: (v) => `Ton PC, et le téléphone ${de(v.me.first)}`,
  sim(v, S) { return gSim(v, S, { tel: v.me, setup: (pbx) => { const u = pbx.users.find((x) => x.id === v.me.id); u.vm = false; u.msgs = 2; } }); },
  react(e, v, st, S) {
    if (wzCoach(e, v, st, S, `Utilisateurs › ${v.me.first} › onglet « Messagerie ».`)) return;
    if (e.type === 'wz-vm-saved') { if (e.user.id === v.me.id && e.user.vm) { st.set = true; S.coach('Messagerie activée ✓ Va sur son téléphone : *98, Envoyer.'); } else if (e.user.id !== v.me.id) S.coach('Ce n’est pas la bonne personne.'); }
    if (e.type === 'ph-call' && e.num === '*98') { if (e.res.ok) { st.ok = true; S.coach('La messagerie répond ✓'); } else S.coach('« Pas de messagerie » : elle n’est pas encore activée dans Wazo.'); }
  },
  objectives: [wzObj,
    { type: 'cmd', text: (v) => `Active la messagerie ${de(v.me.first)} (code à 4 chiffres).`, solution: (v) => `Utilisateurs › ${fname(v.me)} › Messagerie › ☑ Activer › code › ENREGISTRER`, hints: ['Onglet « Messagerie » de la personne.'], done: (e, v, st) => e.type === 'wz-vm-saved' && !!st.set },
    { text: 'Teste *98 depuis son téléphone.', solution: '☎️ *98 › Envoyer', hints: ['Les touches * et 9 et 8.'], done: (e, v, st) => e.type === 'ph-call' && !!st.ok }],
  quizzes: [{ after: 3, q: () => 'Comment donner le code de messagerie à la personne ?', options: () => [{ t: 'De vive voix (ou à changer à la 1ʳᵉ écoute)', ok: true, f: 'Oui : un code, ça ne se laisse pas traîner.' }, { t: 'Par e-mail à tout le service', f: 'Non !' }] }],
  lesson: () => ['Messagerie : Utilisateur › Messagerie › Activer + code.', '*98 pour écouter.', 'Code secret : jamais en clair à tout le monde.'],
  flemme: () => 'Messagerie › Activer, puis *98.',
});

// ========== 4. Les renvois ==========
const fwd = mission({
  id: 'telephonie-z5-renvois', island: 'telephonie', zone: 5, n: 4, minutes: 11,
  title: 'Si je ne réponds pas…',
  words: ['renvoi'],
  variant() { const t = vG(); const svc = pick(['Commercial', 'Comptabilité']); const [me, col] = shuffle(t.users.filter((u) => u.service === svc)); return { ...t, me, col }; },
  ticket: (v) => ({ from: fname(v.me), service: v.me.service, host: 'Wazo', category: 'Téléphonie › Renvoi', subject: 'Renvoi vers un collègue', message: `Bonjour, je suis souvent en rendez-vous. Quand je ne décroche pas, je voudrais que l’appel aille chez ${v.col.first} ${v.col.last}. Mais quand je suis là, ça doit sonner chez moi d’abord ! (Pour tester, mon numéro direct est dans Wazo.)`, short: 'Renvoi « si pas de réponse » vers le collègue, puis tester.', solved: 'Le renvoi marche.' }),
  intro: () => '🧭 Trois renvois : IMMÉDIAT (tout part ailleurs, ça ne sonne plus du tout), SI OCCUPÉ, SI PAS DE RÉPONSE. Choisir le bon, c’est tout le travail.',
  schema: (v, st) => gsch(v, st, { people: [v.me, v.col], did: v.dids[2] }),
  kid: () => 'Un renvoi envoie l’appel vers un autre numéro. Il existe trois cas : toujours, si la ligne est occupée, ou si personne ne répond. L’erreur classique est de choisir « immédiat » au lieu de « si pas de réponse » : le téléphone ne sonne plus jamais.',
  compare: () => [
    ['⏩', 'Immédiat', 'Ça ne sonne plus du tout chez soi.'],
    ['📞', 'Si occupé', 'Quand on est déjà en ligne.'],
    ['⏳', 'Si pas de réponse', 'Ça sonne d’abord, puis ça part ailleurs.'],
  ],
  paths: () => [PATH_WAZO, { goal: 'Régler le renvoi', clic: ['Utilisateurs', 'la personne', 'Renvois', 'Si pas de réponse', 'ENREGISTRER'], raccourci: ['même chemin'] }],
  notes: () => ['Le renvoi immédiat est le piège classique : la personne ne reçoit plus AUCUN appel.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) {
    const el = gSim(v, S, { mob: true, setup: (pbx) => { pbx.incalls.push({ did: v.dids[2], dest: `user:${v.me.id}` }); pbx.users.forEach((u) => { if (u.id === v.me.id) u.vm = false; }); } });
    const ex = exercises(S, [{ id: 'sort', kind: 'sort', title: '↪️ Quel renvoi ?', cats: [{ id: 'imm', label: '⏩ Immédiat' }, { id: 'na', label: '⏳ Si pas de réponse' }, { id: 'busy', label: '📞 Si occupé' }], items: [
      { t: 'En congés trois semaines', cat: 'imm', why: 'Personne ne décrochera : inutile de faire sonner.' }, { t: 'Souvent en réunion', cat: 'na', why: 'Ça sonne d’abord, au cas où.' }, { t: 'Déjà au téléphone avec un client', cat: 'busy', why: 'Le 2ᵉ appel part chez un collègue.' }] }]);
    return h('div', {}, el, ex.el);
  },
  react(e, v, st, S) {
    if (wzCoach(e, v, st, S, `Utilisateurs › ${v.me.first} › onglet « Renvois ».`)) return;
    if (e.type === 'wz-fwd-saved' && e.user.id === v.me.id) {
      if (e.fwd.always) S.coach('Attention : le renvoi IMMÉDIAT, ça ne sonne plus du tout chez la personne. Ce n’est pas la demande !');
      else if (e.fwd.noanswer === String(v.col.ext)) { st.set = true; S.coach('Renvoi si pas de réponse ✓ Teste : appelle son numéro direct, et choisis « personne ne décroche ».'); }
      else S.coach(`Le renvoi « si pas de réponse » doit aller au poste ${de(v.col.first)} (son numéro est dans « Utilisateurs »).`);
    }
    if (e.type === 'mob-call' && e.num === v.dids[2].replace(/\s/g, '')) {
      if (!e.answer && (e.res?.steps || []).some((s) => s[1].includes(`renvoi vers le ${v.col.ext}`))) { st.ok = true; S.coach(`Personne ne décroche… puis ça sonne chez ${v.col.first} ✓`); }
      else if (e.answer) S.coach('Là, ça décroche directement. Pour tester le renvoi, choisis « personne ne décroche ».');
    }
  },
  objectives: [wzObj,
    { type: 'cmd', text: (v) => `Renvoi « si pas de réponse » vers ${v.col.first}.`, solution: (v) => `Utilisateurs › ${fname(v.me)} › Renvois › Si pas de réponse : ${v.col.ext} › ENREGISTRER`, hints: ['Onglet « Renvois ».', 'PAS le renvoi immédiat.'], done: (e, v, st) => e.type === 'wz-fwd-saved' && !!st.set },
    { text: 'Teste : son numéro direct, personne ne décroche.', solution: (v) => `📱 ${v.dids[2]} › Personne ne décroche`, hints: ['Onglet 📱.'], done: (e, v, st) => e.type === 'mob-call' && !!st.ok },
    exObj('sort', 'Range les situations.', 'Congés = immédiat ; réunion = pas de réponse ; en ligne = occupé.')],
  quizzes: [{ after: 4, q: () => 'Un collègue se plaint : « mon téléphone ne sonne plus jamais ». Tu regardes…', options: () => [{ t: 'S’il a un renvoi immédiat (↪️ dans la liste)', ok: true, f: 'Oui : ou « ne pas déranger » (🔕).' }, { t: 'Le trunk', f: 'Non : l’interne non plus ne sonne pas.' }] }],
  lesson: () => ['Immédiat / si occupé / si pas de réponse.', 'Utilisateur › Renvois.', 'Tester en simulant « personne ne décroche ».'],
  flemme: () => 'Renvois › si pas de réponse.',
});

// ========== 5. Ne pas déranger ==========
const dnd = mission({
  id: 'telephonie-z5-dnd', island: 'telephonie', zone: 5, n: 5, minutes: 9,
  title: 'Le téléphone muet',
  words: ['dnd'],
  variant() { const t = vG(); const me = pick(t.users.filter((u) => u.service !== 'Direction')); return { ...t, me }; },
  ticket: (v) => ({ from: fname(v.me), service: v.me.service, host: `TEL-${v.me.ext}`, category: 'Téléphonie › Ne sonne plus', subject: 'Mon téléphone ne sonne plus', message: 'Bonjour, depuis ce matin personne n’arrive à me joindre, mon téléphone ne sonne jamais. Pourtant je peux appeler ! J’ai peut-être appuyé sur un bouton…', short: 'Trouver le « ne pas déranger » et l’enlever.', solved: 'Le téléphone sonne de nouveau.' }),
  intro: () => '🧭 « Ne pas déranger » (DND) : le téléphone ne sonne plus, mais on peut toujours appeler. Une touche du téléphone l’active… et parfois par erreur. On le voit dans Wazo (🔕) et sur l’écran du téléphone.',
  schema: (v, st) => gsch(v, st, { people: [v.me] }),
  kid: () => 'DND veut dire « Do Not Disturb », ne pas déranger. Activé, le téléphone ne sonne plus. C’est souvent un appui involontaire sur la touche, et la personne croit que son téléphone est en panne. On regarde l’écran avant tout le reste.',
  compare: () => [
    ['🔕', 'DND', 'Le téléphone ne sonne plus (les appels vont à la messagerie, ou nulle part).'],
    ['☎️', 'Sur le téléphone', 'La touche « DND » sous l’écran.'],
    ['🖥️', 'Dans Wazo', 'Utilisateur › Renvois › ☐ Ne pas déranger.'],
  ],
  paths: () => [{ goal: 'Enlever le DND', clic: ['Wazo', 'Utilisateurs (🔕)', 'la personne', 'Renvois', '☐ Ne pas déranger', 'ENREGISTRER'], raccourci: ['sur le téléphone : touche DND'] }],
  notes: () => ['Le « ne pas déranger » du téléphone et celui de Wazo, c’est le même réglage.'],
  start: () => 'Aller voir le téléphone →',
  where: (v) => `Le téléphone ${de(v.me.first)}, et ton PC`,
  sim(v, S) { return gSim(v, S, { tel: v.me, setup: (pbx) => { pbx.users.find((x) => x.id === v.me.id).dnd = true; } }); },
  react(e, v, st, S) {
    if (wzCoach(e, v, st, S, 'La liste des utilisateurs : cherche l’icône 🔕.')) return;
    const off = () => { st.ok = true; st.refresh?.(); S.coach('« Ne pas déranger » enlevé ✓ Le téléphone sonne de nouveau.'); };
    if (e.type === 'ph-dnd' && !e.on) { if (v.route === 'raccourci') off(); else { st.ok = true; S.coach('Ça marche aussi ! (Aujourd’hui on voulait le faire par Wazo, mais c’est réglé.)'); } }
    if (e.type === 'wz-fwd-saved' && e.user.id === v.me.id && !e.dnd) off();
  },
  objectives: [{ type: 'cmd', text: (v) => (v.route === 'clic' ? 'Enlève le « ne pas déranger » dans Wazo.' : 'Enlève le « ne pas déranger » sur le téléphone.'), solution: (v) => (v.route === 'clic' ? `Wazo › Utilisateurs › ${fname(v.me)} › Renvois › ☐ Ne pas déranger › ENREGISTRER` : 'Touche DND sous l’écran'), hints: [(v) => (v.route === 'clic' ? 'L’icône 🔕 dans la liste des utilisateurs.' : 'Regarde l’écran : 🔕, et les touches dessous.')], done: (e, v, st) => ['ph-dnd', 'wz-fwd-saved'].includes(e.type) && !!st.ok }],
  quizzes: [{ after: 1, q: () => '« Je peux appeler, mais personne ne me joint. » Deux suspects :', options: () => [{ t: 'Ne pas déranger, ou un renvoi immédiat', ok: true, f: 'Oui : 🔕 ou ↪️ dans Wazo.' }, { t: 'Le câble ou le PoE', f: 'Non : il peut appeler, donc le réseau marche.' }] }],
  lesson: () => ['DND = ne sonne plus, mais appelle.', 'Touche DND, ou Wazo › Renvois.', '🔕 et ↪️ : les deux suspects.'],
  flemme: () => 'Touche DND, ou Wazo › Renvois.',
});

// ========== 6. 👑 Boss : personne ne répond à l'accueil ==========
const boss = mission({
  id: 'telephonie-z5-boss', island: 'telephonie', zone: 5, n: 9, boss: true, minutes: 18,
  title: 'Personne ne répond à l’accueil',
  words: ['groupeappel', 'messagerie', 'dnd'],
  variant() { const t = vG(); const [a, b, c] = shuffle(t.acc); return { ...t, a, b, c }; },
  ticket: (v) => ({ from: 'Direction', service: 'Direction', host: 'Wazo', category: 'Téléphonie › Accueil', subject: 'Des clients furieux', message: `Des clients disent que le numéro principal sonne dans le vide. L’accueil est pourtant là (${[v.a, v.b, v.c].map((u) => u.first).join(', ')}). Il faut que ça sonne chez les trois, et si personne ne décroche, que le client puisse laisser un message (messagerie ${de(v.a.first)}).`, short: 'DND, renvoi immédiat, et rien si personne ne répond : tout réparer.', solved: 'L’accueil répond, et la messagerie prend le relais.' }),
  intro: () => '👑 Le boss des groupes : regarde la liste des utilisateurs (🔕, ↪️), le groupe, et ce qui se passe si personne ne répond.',
  schema: (v, st) => gsch(v, st, { people: [v.a, v.b] }),
  kid: () => 'L’accueil ne répond plus, pour trois raisons : un poste en « ne pas déranger », un poste renvoyé ailleurs, et aucune messagerie en fin de parcours. On vérifie chaque membre du groupe, puis ce qui se passe quand personne ne décroche.',
  compare: () => [
    ['🔕', 'DND', 'Un membre ne sonne pas.'],
    ['↪️', 'Renvoi immédiat', 'Un membre envoie tout ailleurs.'],
    ['📼', 'Si personne ne répond', 'Le groupe doit finir sur une messagerie (activée !).'],
  ],
  paths: () => [PATH_WAZO],
  notes: () => ['La messagerie doit être activée AVANT de pouvoir la choisir dans le groupe.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) {
    return gSim(v, S, { mob: true, setup: (pbx) => {
      pbx.groups.push(accGroup(v)); pbx.incalls.push({ did: v.dids[0], dest: 'group:600' });
      const U = (id) => pbx.users.find((x) => x.id === id);
      U(v.b.id).dnd = true; U(v.c.id).fwd = { always: '0612345678' }; U(v.a.id).vm = false;
      S.st.check = () => { const g = pbx.groups[0]; const okM = [v.a, v.b, v.c].every((x) => { const u = U(x.id); return !u.dnd && !u.fwd?.always && g.members.includes(u.id); }); return okM && g.fallback === `vm:${v.a.id}` && U(v.a.id).vm; };
    } });
  },
  react(e, v, st, S) {
    if (wzCoach(e, v, st, S, 'Regarde la liste des utilisateurs : 🔕 et ↪️ sont des indices.')) return;
    if (['wz-fwd-saved', 'wz-vm-saved', 'wz-group-saved'].includes(e.type)) { st.fixed = st.check(); if (st.fixed) S.coach('Tout est réparé ✓ Teste deux fois : quelqu’un décroche, puis personne ne décroche.'); }
    if (e.type === 'mob-call' && e.res?.group) {
      if (e.answer && e.res.reached === 'group') st.t1 = true;
      if (!e.answer && e.res.reached === 'vm') st.t2 = true;
      st.ok = st.fixed && st.t1 && st.t2;
      S.coach(st.ok ? 'Les deux tests sont bons ✓' : `Test ${e.answer ? '« décroche »' : '« personne ne décroche »'} fait.${st.fixed ? '' : ' Mais tout n’est pas encore réparé.'}`);
    }
  },
  objectives: [wzObj,
    { type: 'cmd', text: 'Répare : DND, renvoi immédiat, messagerie au bout du groupe.', solution: (v) => `${v.b.first} › Renvois › ☐ DND ; ${v.c.first} › Renvois › immédiat vide ; ${v.a.first} › Messagerie › Activer ; Groupe Accueil › Si personne ne répond : messagerie ${de(v.a.first)}`, hints: ['🔕 et ↪️ dans la liste des utilisateurs.', 'Active la messagerie avant de la choisir dans le groupe.'], done: (e, v, st) => ['wz-fwd-saved', 'wz-vm-saved', 'wz-group-saved'].includes(e.type) && !!st.fixed },
    { text: 'Teste deux fois depuis ton portable.', solution: (v) => `📱 ${v.dids[0]} : quelqu’un décroche, puis personne ne décroche`, hints: ['Deux appels.'], done: (e, v, st) => e.type === 'mob-call' && !!st.ok }],
  quizzes: [{ after: 3, q: () => 'Pourquoi finir un groupe sur une messagerie ?', options: () => [{ t: 'Pour qu’aucun client ne tombe dans le vide', ok: true, f: 'Oui.' }, { t: 'Pour que l’accueil travaille moins', f: 'Non !' }] }],
  lesson: () => ['Groupe : membres disponibles (pas de 🔕 ni ↪️).', 'Toujours une destination « si personne ne répond ».', 'Tester les deux cas.'],
  flemme: () => 'DND, renvoi, messagerie au bout.',
});

export const TEL_Z5 = [strat, vm, fwd, dnd, boss];
