// Île Téléphonie · Zone 4 · « Un seul numéro pour l'accueil » : dans Wazo, activer une messagerie, créer un groupe
// d'appel (les bons membres, un numéro libre dans la plage des groupes), le renvoi si personne ne répond, puis
// l'appel entrant (numéro public → groupe). On teste depuis un portable, comme un client.
import { mission } from '../engine.js';
import { callSchema } from '../schema.js';
import { wazoPortal, mobile, num } from '../sim/phone.js';
import { telVariant, telPbx, telPC, wazoSite, machines, wazoDeskCoach, openWazoObj, PATH_WAZO, WAZO } from './telephonie-common.js';
import { h, pick } from '../ui.js';
import { de } from './common.js';

const isGroupExt = (x) => /^6\d\d$/.test(String(x));

export default mission({
  id: 'telephonie-z4-groupe',
  island: 'telephonie', zone: 5, n: 1, minutes: 11,
  title: 'Un seul numéro pour l’accueil',
  words: ['groupeappel', 'sda', 'messagerie', 'ipbx'],

  variant() {
    const t = telVariant();
    const acc = t.users.filter((u) => u.service === 'Accueil');
    const resp = pick(acc);
    const dir = pick(t.users.filter((u) => u.service === 'Direction'));
    return { ...t, acc, resp, dir, did: t.dids[0] };
  },
  ticket: (v) => ({
    from: `${v.dir.first} ${v.dir.last}`, service: 'Direction', category: 'Téléphonie › Accueil',
    subject: 'Les clients n’arrivent pas à nous joindre',
    message: [`Bonjour, notre numéro principal (le standard, celui qui finit par 00) ne sonne nulle part ! Je voudrais qu’il fasse sonner TOUS les postes de l’accueil en même temps. Et si personne ne décroche, que le client puisse laisser un message sur la messagerie ${de(v.resp.first)} ${v.resp.last}, qui est responsable de l’accueil. Merci !`, fiche(v)],
    short: 'Groupe d’appel « Accueil » + messagerie si personne ne répond + numéro public vers le groupe.',
    solved: 'Le numéro principal fait sonner tout l’accueil, et la messagerie prend le relais.',
  }),
  intro: () => '🧭 Tout se règle dans le portail Wazo, sur ton PC (tu pars du bureau). Pour tester, tu appelleras comme un client, avec ton portable.',
  schema: (v, st) => callSchema({
    phones: [{ name: `Accueil · ${v.acc[0].first}`, l1: v.acc[0].ext, state: st.groupOk ? 'ok' : 'neutral', link: 'ok' }, { name: `Accueil · ${v.acc[1].first}`, l1: v.acc[1].ext, state: st.groupOk ? 'ok' : 'neutral', link: 'ok' }],
    wazo: { l1: st.groupOk ? `groupe ${st.groupOk.ext} ✓` : 'pas de groupe', l2: st.incallOk ? 'n° principal → groupe ✓' : 'n° principal → ?', state: st.incallOk ? 'ok' : 'bad' },
    trunk: 'ok', ext: { name: 'Un client', l1: 'n° principal', state: st.tested ? 'ok' : 'neutral' }, flow: st.incallOk ? 'incoming' : null,
  }),
  kid: () => 'Le client appelle UN numéro. Wazo regarde où l’envoyer (l’appel entrant), fait sonner tous les postes de l’accueil (le groupe), et si personne ne décroche, le répondeur prend le message (la messagerie).',
  compare: () => [
    ['📲', 'Le numéro public (SDA)', 'L’adresse de la boutique écrite sur la vitrine : c’est celle que les clients connaissent.'],
    ['🚦', 'L’appel entrant', 'Le panneau à l’entrée qui dit « Clients : par ici, vers l’accueil ».'],
    ['🔔', 'Le groupe d’appel', 'La sonnette qui sonne dans tout l’accueil en même temps : le premier libre répond.'],
    ['📼', 'La messagerie', 'Le cahier à l’entrée : si personne n’est là, le client laisse un mot.'],
  ],
  paths: () => [PATH_WAZO],
  notes: () => [
    'Règle des numéros de groupes : 600 à 699 (un numéro libre : regarde les groupes qui existent déjà).',
    'Les membres : tous ceux du service Accueil (la liste des utilisateurs a une colonne « Service »).',
    'Dans un groupe, « si personne ne répond » ne propose QUE les messageries déjà activées : active-la d’abord.',
    'L’appel entrant relie le numéro public au groupe. Puis on teste avec le portable, comme un client.',
  ],
  start: () => 'Aller sur mon PC →',
  where: () => 'Sur ton PC (portail Wazo) · et ton portable pour tester',
  memo: (v) => fiche(v),

  sim(v, S) {
    const st = S.st;
    const pbx = telPbx(v);
    const com = pbx.users.filter((u) => u.service === 'Commercial');
    pbx.groups.push({ name: 'Commercial', ext: '600', strategy: 'Sonner tous en même temps', ring: 20, members: com.map((u) => u.id), fallback: '' });
    pbx.incalls.push({ did: v.dids[1], dest: 'group:600' });
    st.pbx = pbx;
    st.accIds = v.acc.map((u) => u.id);
    const wz = wazoPortal({ S, pbx, services: [] });
    const pc = telPC({ S, v, sites: [wazoSite(v, wz.el)] });
    const mob = mobile({ S, pbx });
    return machines(S, [{ id: 'pc', label: '💻 Ton PC', el: pc.el }, { id: 'mob', label: '📱 Ton portable', el: mob.el }], 'pc').el;
  },
  react(e, v, st, S) {
    const resp = `vm:${v.resp.id}`;
    if (wazoDeskCoach(e, v, st, S)) return;
    if (e.type === 'web-go' && e.ok && e.site === 'wazo' && st.wazoOpen && !st.vmOk) S.coach(`Voici Wazo. Commence par la messagerie ${de(v.resp.first)} : Utilisateurs › ${v.resp.first} › onglet « Messagerie ».`);
    if (e.type === 'wz-utab' && e.tab === 'vm' && e.user.id === v.resp.id && !st.vmOk) S.coach(`Coche « Activer », choisis un code secret de 4 chiffres (que tu donneras à ${v.resp.first}), puis Enregistrer.`);
    if (e.type === 'wz-vm-saved') {
      if (e.user.id !== v.resp.id) S.coach(`Ce n’est pas la messagerie ${de(v.resp.first)}, responsable de l’accueil.`);
      else if (e.user.vm) { st.vmOk = true; S.coach('Messagerie activée ✓ Maintenant, le groupe : menu 👥 « Groupes d’appel » › ＋ Ajouter.'); }
      else S.coach('La case « Activer » n’est pas cochée.');
    }
    if (e.type === 'wz-page' && e.page === 'groups' && !st.groupOk) S.coach('Regarde les groupes existants : leurs numéros commencent par 6. Choisis un numéro libre, puis « ＋ Ajouter ».');
    if (e.type === 'wz-group-bad' && e.err === 'taken') S.coach('Ce numéro est déjà pris. Choisis un numéro libre entre 600 et 699.');
    if (e.type === 'wz-group-add')S.coach('Nom « Accueil », un numéro libre en 6xx, stratégie « tous en même temps », les membres du service Accueil, et la messagerie si personne ne répond.');
    if (e.type === 'wz-group-saved') {
      const g = e.group, ids = [...g.members].sort().join(), want = [...st.accIds].sort().join();
      const missing = st.accIds.filter((id) => !g.members.includes(id)).length, extra = g.members.filter((id) => !st.accIds.includes(id)).length;
      if (g.name === 'Commercial') S.coach('Attention, tu as modifié le groupe du service Commercial ! Remets-le comme avant, et crée un NOUVEAU groupe pour l’accueil.');
      else if (!isGroupExt(g.ext)) S.coach(`Le numéro ${g.ext} ne suit pas la règle : les groupes sont entre 600 et 699. Touche le groupe pour le corriger.`);
      else if (ids !== want) S.coach(missing ? `Il manque ${missing > 1 ? `${missing} personnes` : 'quelqu’un'} de l’accueil dans le groupe. Regarde la colonne « Service » des utilisateurs. Touche le groupe pour corriger.` : `${extra > 1 ? `${extra} membres ne sont` : 'Un membre n’est'} pas de l’accueil. Touche le groupe pour corriger.`);
      else if (g.strategy !== 'Sonner tous en même temps') S.coach('La direction veut que TOUS les postes sonnent en même temps. Change la stratégie.');
      else if (g.fallback !== resp) S.coach(st.vmOk ? `Si personne ne répond : choisis la messagerie ${de(v.resp.first)}. Touche le groupe pour corriger.` : `Si personne ne répond, il faut la messagerie ${de(v.resp.first)}… qui n’est pas encore activée. Active-la d’abord (Utilisateurs › ${v.resp.first} › Messagerie), puis reviens.`);
      else S.coach('Groupe prêt ✓ Il reste à y envoyer les appels des clients : menu 📲 « Appels entrants » › ＋ Ajouter.');
      const ok = isGroupExt(g.ext) && ids === want && g.strategy === 'Sonner tous en même temps' && g.name !== 'Commercial';
      st.groupOk = ok ? g : st.groupOk === g ? null : st.groupOk;
      st.fbOk = ok && g.fallback === resp;
      if (st.incallOk && st.groupOk) st.incallOk = st.pbx.incalls.some((i) => num(i.did) === num(v.did) && i.dest === `group:${st.groupOk.ext}`);
    }
    if (e.type === 'wz-incall-add') S.coach(`Choisis le numéro principal (celui qui finit par 00), et comme destination ton groupe.`);
    if (e.type === 'wz-incall-saved') {
      const i = e.incall;
      if (num(i.did) !== num(v.did)) S.coach(`Ce n’est pas le numéro principal (${v.did}). Touche la ligne pour corriger.`);
      else if (!st.groupOk || i.dest !== `group:${st.groupOk.ext}`) S.coach('La destination doit être le groupe de l’accueil (pas une seule personne). Touche la ligne pour corriger.');
      else { st.incallOk = true; S.coach(`C’est branché ✓ Teste comme un client : passe sur « 📱 Ton portable » et appelle le ${v.did}.`); }
    }
    if (e.type === 'mob-call') {
      const r = e.res;
      if (num(e.num) !== num(v.did)) S.coach(`Ce n’est pas le numéro principal. Appelle le ${v.did}.`);
      else if (r.reached === 'group' && r.group === st.groupOk) { st.tested = true; S.coach(st.vmTested ? 'Les deux cas marchent ✓' : 'Ça sonne à l’accueil ✓ Maintenant, rappelle et choisis « Personne ne décroche » : la messagerie doit répondre.'); }
      else if (r.reached === 'vm' && r.vmOf === v.resp.id) { st.vmTested = true; S.coach(st.tested ? 'Les deux cas marchent ✓' : 'La messagerie répond ✓ Rappelle aussi en choisissant « Quelqu’un décroche ».'); }
      else if (!st.incallOk) S.coach('L’appel n’arrive pas au groupe de l’accueil : vérifie l’appel entrant dans Wazo.');
      else if (r.reached === 'none') S.coach(`Personne ne décroche… et rien ne prend le relais. Dans le groupe : « si personne ne répond » → messagerie ${de(v.resp.first)}.`);
    }
  },
  objectives: [
    openWazoObj(),
    {
      text: (v) => `Active la messagerie ${de(v.resp.first)} ${v.resp.last}.`,
      solution: (v) => `Utilisateurs › ${v.resp.first} ${v.resp.last} › onglet Messagerie › ☑ Activer › code (4 chiffres) › Enregistrer.`,
      hints: [(v) => `Dans « Utilisateurs », touche ${v.resp.first} ${v.resp.last}.`, 'Onglet « Messagerie » : coche « Activer » et donne un code secret de 4 chiffres.'],
      done: (e, v, st) => e.type === 'wz-vm-saved' && !!st.vmOk,
    },
    {
      text: 'Crée le groupe d’appel de l’accueil : les bons membres, un numéro libre de la plage des groupes.',
      solution: (v) => { let x = 601; return `Groupes d’appel › ＋ Ajouter › Nom Accueil · Numéro ${x} · Sonner tous en même temps · Membres : ${v.acc.map((u) => u.first).join(', ')}.`; },
      hints: ['Menu 👥 « Groupes d’appel ». Le groupe Commercial a déjà le 600 : prends un numéro libre entre 600 et 699.', 'Les membres : tous ceux dont le service est « Accueil » (regarde la liste des utilisateurs).'],
      done: (e, v, st) => e.type === 'wz-group-saved' && !!st.groupOk,
    },
    {
      text: (v) => `Si personne ne répond : la messagerie ${de(v.resp.first)}.`,
      solution: (v) => `Dans le groupe › Si personne ne répond › Destination : Messagerie ${de(v.resp.first)} ${v.resp.last} › Enregistrer.`,
      hints: ['C’est en bas du formulaire du groupe (touche le groupe pour le modifier).', 'Seules les messageries ACTIVÉES apparaissent dans la liste.'],
      done: (e, v, st) => e.type === 'wz-group-saved' && !!st.fbOk,
    },
    {
      text: 'Envoie le numéro principal vers le groupe (appel entrant).',
      solution: (v) => `Appels entrants › ＋ Ajouter › ${v.did} › Destination : Groupe Accueil › Enregistrer.`,
      hints: ['Menu 📲 « Appels entrants ».', 'Le numéro public est dans le ticket. La destination : ton nouveau groupe.'],
      done: (e, v, st) => e.type === 'wz-incall-saved' && !!st.incallOk,
    },
    {
      text: 'Teste avec ton portable : quelqu’un décroche.',
      solution: (v) => `📱 Ton portable › ${num(v.did)} › 📞 › « Quelqu’un décroche ».`,
      hints: ['Passe sur l’onglet « 📱 Ton portable ».', (v) => `Tape ${v.did} et touche 📞.`],
      done: (e, v, st) => e.type === 'mob-call' && !!st.tested,
    },
    {
      text: 'Teste encore : personne ne décroche → la messagerie répond.',
      solution: (v) => `📱 ${num(v.did)} › 📞 › « Personne ne décroche ».`,
      hints: ['Rappelle le même numéro.', 'Cette fois, choisis « Personne ne décroche ».'],
      done: (e, v, st) => e.type === 'mob-call' && !!st.vmTested,
    },
  ],
  quizzes: [
    {
      after: 2,
      q: () => 'Pourquoi un groupe d’appel plutôt que le numéro d’une seule personne ?',
      options: () => [
        { t: 'Si une personne est absente ou occupée, une autre peut répondre', ok: true, f: 'Oui : le client n’attend pas, le premier poste libre décroche.' },
        { t: 'Parce que ça coûte moins cher', f: 'Non, le prix est le même. C’est pour ne pas rater d’appels.' },
        { t: 'Parce qu’un numéro public ne peut pas aller vers une personne', f: 'Il peut, mais si elle est absente, l’appel est perdu.' },
      ],
    },
    {
      after: 4,
      q: () => 'Un client appelle le numéro principal. Dans quel ordre Wazo travaille-t-il ?',
      options: () => [
        { t: 'Appel entrant → groupe (tous sonnent) → messagerie si personne ne décroche', ok: true, f: 'Exactement : le panneau d’entrée, la sonnette de l’accueil, puis le cahier pour laisser un mot.' },
        { t: 'Messagerie → groupe → appel entrant', f: 'Non : on n’envoie pas le client sur le répondeur avant d’avoir fait sonner les postes !' },
        { t: 'Il sonne au hasard dans l’entreprise', f: 'Non : c’est l’appel entrant qui décide où va le numéro.' },
      ],
    },
  ],
  lesson: (v) => [
    `Wazo › Utilisateurs › ${v.resp.first} › Messagerie : activer (code 4 chiffres).`,
    'Groupes d’appel › ＋ : nom, numéro libre (6xx), « tous en même temps », les membres du service, « si personne ne répond » → messagerie.',
    `Appels entrants › ＋ : ${v.did} → le groupe.`,
    'Toujours tester les deux cas : quelqu’un décroche, personne ne décroche.',
  ],
  flemme: (v) => `Messagerie ${de(v.resp.first)} › groupe Accueil 6xx › non-réponse → messagerie › ${v.did} → groupe › 2 appels de test.`,
});

function fiche(v) {
  return h('div', { class: 'fiche' }, h('b', {}, '📋 À savoir'),
    [['Responsable accueil', `${v.resp.first} ${v.resp.last}`], ['Règle des groupes', 'numéros 600 à 699'], ['Portail Wazo', `https://${WAZO}`]].map(([k, x]) => h('div', {}, h('span', {}, k), h('code', {}, x))),
    h('div', { class: 'q' }, h('span', {}, 'Numéro principal'), h('code', {}, '? (dans Wazo, celui qui finit par 00)')),
    h('div', { class: 'q' }, h('span', {}, 'Membres du groupe'), h('code', {}, '? (tout le service Accueil)')),
    h('div', { class: 'q' }, h('span', {}, 'Numéro du groupe'), h('code', {}, '? (libre entre 600 et 699)')));
}
