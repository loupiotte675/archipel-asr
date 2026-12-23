// Île Téléphonie · Zone 6 · Menu vocal et horaires : le SVI (« tapez 1… »), les horaires d'ouverture, les jours fériés,
// les messages enregistrés (format WAV), et le boss « fermé pour les fêtes ».
import { mission } from '../engine.js';
import { callSchema } from '../schema.js';
import { exercises } from '../sim/exercises.js';
import { wazoPortal, mobile } from '../sim/phone.js';
import { telVariant, telPbx, telPC, wazoSite, machines, siteObj, siteCoach, exObj, WAZO, PATH_WAZO } from './telephonie-common.js';
import { h, pick } from '../ui.js';

const SAM = 'Sam Durand (ton chef d’équipe)';
const wzObj = siteObj('wazo', 'Wazo', `https://${WAZO}`);
const wzCoach = (e, v, st, S, hello) => siteCoach(e, v, st, S, 'wazo', 'Wazo', hello);
const GRP = (v, name, ext, svc) => ({ name, ext, strategy: 'Sonner tous en même temps', ring: 20, members: v.users.filter((u) => u.service === svc).map((u) => u.id), fallback: '' });
const groups = (v) => [GRP(v, 'Accueil', '600', 'Accueil'), GRP(v, 'Comptabilité', '620', 'Comptabilité'), GRP(v, 'Commercial', '630', 'Commercial')];
const ssch = (v, st, l2 = '') => callSchema({ phones: [{ name: 'Accueil', l1: '600', state: 'neutral', link: 'ok' }, { name: 'Commercial', l1: '630', state: 'neutral', link: 'ok' }], wazo: { l1: WAZO, l2, state: st.ok ? 'ok' : 'neutral' }, trunk: 'ok', ext: { name: 'Un client', l1: v.dids[0], state: st.ok ? 'ok' : 'neutral' }, flow: 'incoming' });
// Moments d'appel pour le portable (2026-2027).
const W = {
  mar10: ['mardi 15/12 à 10 h', { day: 'mar', time: '10:00', date: '15/12' }],
  mar19: ['mardi 15/12 à 19 h', { day: 'mar', time: '19:00', date: '15/12' }],
  sam10: ['samedi 19/12 à 10 h', { day: 'sam', time: '10:00', date: '19/12' }],
  noel: ['vendredi 25/12 à 10 h', { day: 'ven', time: '10:00', date: '25/12' }],
  jan1: ['vendredi 01/01 à 10 h', { day: 'ven', time: '10:00', date: '01/01' }],
  asc: ['jeudi 06/05 à 10 h', { day: 'jeu', time: '10:00', date: '06/05' }],
  pent: ['lundi 17/05 à 10 h', { day: 'lun', time: '10:00', date: '17/05' }],
};
const whenIdx = (whens, key) => whens.findIndex((w) => w === W[key]);

function sSim(v, S, { whens = null, setup, uploads } = {}) {
  const st = S.st;
  const pbx = telPbx(v);
  pbx.groups.push(...groups(v));
  if (uploads) pbx.uploads = uploads;
  setup?.(pbx);
  st.pbx = pbx;
  const wz = wazoPortal({ S, pbx });
  const pc = telPC({ S, v, sites: [wazoSite(v, wz.el)] });
  const mob = mobile({ S, pbx, whens });
  return machines(S, [{ id: 'pc', label: '💻 Ton PC', el: pc.el }, { id: 'mob', label: '📱 Ton portable', el: mob.el }], 'pc').el;
}

// ========== 1. Le menu vocal (SVI) ==========
const svi = mission({
  id: 'telephonie-z6-svi', island: 'telephonie', zone: 6, n: 1, minutes: 13,
  title: '« Tapez 1, tapez 2… »',
  words: ['svi', 'groupeappel'],
  variant: () => telVariant(),
  ticket: (v) => ({ from: 'Direction', service: 'Direction', host: 'Wazo', category: 'Téléphonie › Menu vocal', subject: 'Un menu vocal pour le standard', message: `L’accueil passe sa journée à transférer des appels. Mets un menu vocal sur le numéro principal (dans Wazo, c’est celui qui arrive à l’accueil) : touche 1 = Commercial, touche 2 = Comptabilité. Sans touche, ça sonne à l’accueil. Le message d’accueil s’appelle accueil.wav.`, short: 'Créer le menu vocal (touches 1, 2, sans touche), le mettre sur le numéro principal, tester.', solved: 'Le menu vocal oriente les clients.' }),
  intro: () => '🧭 Un SVI (Serveur Vocal Interactif) joue un message, puis chaque touche envoie l’appel vers un groupe, une personne… N’oublie jamais « sans touche » : beaucoup de gens ne tapent rien.',
  schema: (v, st) => ssch(v, st, st.ok ? 'menu vocal ✓' : ''),
  kid: () => 'Un SVI (serveur vocal interactif) est le menu « tapez 1, tapez 2 ». Chaque touche envoie vers un service. Il faut toujours prévoir une destination pour ceux qui n’appuient sur rien, sinon leur appel est coupé.',
  compare: () => [
    ['🎙️', 'Le message', 'Le fichier son joué au début (accueil.wav).'],
    ['🔢', 'Les touches', '1 → Commercial, 2 → Comptabilité.'],
    ['⌛', 'Sans touche', 'Une destination pour ceux qui ne tapent rien.'],
  ],
  paths: () => [PATH_WAZO, { goal: 'Créer le menu', clic: ['SVI', '＋ CRÉER', 'Général : nom, numéro, son des menus', 'Menu Interactif : les touches', 'CRÉER'], raccourci: ['même chemin'] }, { goal: 'Le brancher', clic: ['Appels entrants', 'numéro principal', 'Destination : le menu'], raccourci: ['même chemin'] }],
  notes: () => ['Numéros des menus vocaux : 700 à 799.', 'Les groupes existent déjà : Accueil 600, Comptabilité 620, Commercial 630.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) { return sSim(v, S, { setup: (pbx) => pbx.incalls.push({ did: v.dids[0], dest: 'group:600' }) }); },
  react(e, v, st, S) {
    if (wzCoach(e, v, st, S, 'SVI › ＋ CRÉER.')) return;
    if (e.type === 'wz-ivr-saved') {
      const m = e.ivr;
      const ok = m.choices['1'] === 'group:630' && m.choices['2'] === 'group:620' && m.timeout === 'group:600' && m.sound === 'accueil.wav';
      if (ok) { st.ivr = m.ext; S.coach(`Menu ${m.ext} ✓ Maintenant, Appels entrants : le numéro principal doit aller vers le menu.`); }
      else S.coach(!m.timeout ? 'Et ceux qui ne tapent rien ? Choisis une destination « sans touche ».' : 'Vérifie : message accueil.wav, 1 → Commercial, 2 → Comptabilité, sans touche → Accueil.');
    }
    if (e.type === 'wz-incall-saved' && st.ivr) { if (st.pbx.incalls.find((i) => i.did === v.dids[0])?.dest === `ivr:${st.ivr}`) { st.set = true; S.coach('Branché ✓ Teste : appelle, et tape 1.'); } }
    if (e.type === 'mob-call' && e.res?.viaIvr && e.res.key === '1' && e.res.group?.ext === '630') { st.ok = true; S.coach('Touche 1 → Commercial ✓'); }
  },
  objectives: [wzObj,
    { type: 'cmd', text: 'Crée le menu vocal.', solution: 'SVI › ＋ › Standard, 700, accueil.wav, 1 → Commercial, 2 → Comptabilité, sans touche → Accueil', hints: ['Un numéro libre entre 700 et 799.', 'N’oublie pas « sans touche ».'], done: (e, v, st) => e.type === 'wz-ivr-saved' && !!st.ivr },
    { type: 'cmd', text: 'Mets le menu sur le numéro principal.', solution: (v) => `Appels entrants › ${v.dids[0]} › Destination : SVI Standard (700) › ENREGISTRER`, hints: ['Appels entrants.'], done: (e, v, st) => e.type === 'wz-incall-saved' && !!st.set },
    { text: 'Teste : appelle le numéro principal, tape 1.', solution: (v) => `📱 ${v.dids[0]} › touche 1`, hints: ['Le portable te demandera quelle touche taper.'], done: (e, v, st) => e.type === 'mob-call' && !!st.ok }],
  quizzes: [{ after: 4, q: () => 'Un client tape 5 (rien n’est prévu). Que se passe-t-il ?', options: () => [{ t: 'Il va vers la destination « sans touche / mauvaise touche »', ok: true, f: 'Oui : d’où l’importance de la remplir.' }, { t: 'Il est raccroché d’office', f: 'Seulement si « sans touche » est vide !' }] }],
  lesson: () => ['SVI : message + touches + « sans touche ».', 'Le brancher dans Appels entrants.', 'Tester chaque touche.'],
  flemme: () => 'SVI › ＋, puis Appels entrants.',
});

// ========== 2. Les horaires ==========
const hours = mission({
  id: 'telephonie-z6-horaires', island: 'telephonie', zone: 6, n: 2, minutes: 12,
  title: 'Fermé le soir',
  words: ['horaires'],
  variant: () => telVariant(),
  ticket: (v) => ({ from: 'Accueil', service: 'Accueil', host: 'Wazo', category: 'Téléphonie › Plages horaires', subject: 'Ça sonne la nuit !', message: 'Bonjour, le numéro principal sonne même le soir et le week-end, dans un bureau vide. On voudrait : ouvert du lundi au vendredi, 8 h 30 – 18 h. En dehors, le message ferme.wav.', short: 'Créer l’horaire, le mettre sur le numéro principal, tester ouvert et fermé.', solved: 'Le standard ferme le soir et le week-end.' }),
  intro: () => '🧭 Un HORAIRE dit quand l’entreprise est ouverte. On l’accroche à un appel entrant : en dehors des heures, l’appel va vers la destination « fermé » (souvent un message).',
  schema: (v, st) => ssch(v, st, st.ok ? 'horaire ✓' : ''),
  kid: () => 'Une plage horaire dit à Wazo quand l’entreprise est ouverte. Dehors, l’appel part vers un message de fermeture ou une messagerie. Elle doit être reliée au numéro d’appel entrant, sinon elle n’a aucun effet.',
  compare: () => [
    ['🕘', 'L’horaire', 'Jours + heures d’ouverture.'],
    ['🔒', 'Si fermé', 'Où va l’appel en dehors (message ferme.wav).'],
    ['📲', 'Appel entrant', 'C’est là qu’on choisit l’horaire à appliquer.'],
  ],
  paths: () => [PATH_WAZO, { goal: 'Créer l’horaire', clic: ['Plages horaires', '＋ CRÉER', 'nom, destination hors périodes d’ouverture, jours, heures', 'CRÉER'], raccourci: ['même chemin'] }, { goal: 'L’appliquer', clic: ['Appels entrants', 'numéro principal', 'Horaire'], raccourci: ['même chemin'] }],
  notes: () => ['Pour tester, ton portable peut choisir le moment de l’appel (🗓️ en haut).'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) { return sSim(v, S, { whens: [W.mar10, W.mar19, W.sam10], setup: (pbx) => pbx.incalls.push({ did: v.dids[0], dest: 'group:600' }) }); },
  react(e, v, st, S) {
    if (wzCoach(e, v, st, S, 'Plages horaires › ＋ CRÉER.')) return;
    if (e.type === 'wz-sched-saved') { const s = e.sched; const ok = ['lun', 'mar', 'mer', 'jeu', 'ven'].every((d) => s.days.includes(d)) && !s.days.includes('sam') && !s.days.includes('dim') && s.from === '08:30' && s.to === '18:00' && s.closedDest === 'sound:ferme.wav'; if (ok) { st.sched = s.name; S.coach('Horaire ✓ Accroche-le au numéro principal (Appels entrants).'); } else S.coach('Vérifie : lundi→vendredi, 08:30–18:00, si fermé : message ferme.wav.'); }
    if (e.type === 'wz-incall-saved' && st.sched && st.pbx.incalls.find((i) => i.did === v.dids[0])?.schedule === st.sched) { st.set = true; S.coach('Accroché ✓ Teste deux moments : un mardi à 10 h, et un soir ou un samedi.'); }
    if (e.type === 'mob-call' && st.set) { if (e.res?.reached === 'group') st.open = true; if (e.res?.reached === 'sound') st.closed = true; st.ok = st.open && st.closed; S.coach(st.ok ? 'Ouvert en journée, fermé en dehors ✓' : e.res?.reached === 'sound' ? 'Fermé ✓ Teste aussi un moment d’ouverture.' : 'Ouvert ✓ Teste aussi un moment de fermeture.'); }
  },
  objectives: [wzObj,
    { type: 'cmd', text: 'Crée l’horaire des bureaux.', solution: 'Plages horaires › ＋ › lun–ven, 08:30–18:00, destination hors périodes d’ouverture : ferme.wav', hints: ['Les jours sont des cases à cocher.'], done: (e, v, st) => e.type === 'wz-sched-saved' && !!st.sched },
    { type: 'cmd', text: 'Applique-le au numéro principal.', solution: (v) => `Appels entrants › ${v.dids[0]} › Plage horaire : Bureaux › ENREGISTRER`, hints: ['Appels entrants.'], done: (e, v, st) => e.type === 'wz-incall-saved' && !!st.set },
    { text: 'Teste un moment ouvert et un moment fermé.', solution: '📱 🗓️ mardi 10 h, puis mardi 19 h', hints: ['Le choix 🗓️ en haut du portable.'], done: (e, v, st) => e.type === 'mob-call' && !!st.ok }],
  quizzes: [{ after: 4, q: () => 'Il est 18 h 00 pile. C’est…', options: () => [{ t: 'Fermé (18:00 est l’heure de fermeture)', ok: true, f: 'Oui : ouvert de 08:30 jusqu’à 18:00 (exclu).' }, { t: 'Ouvert', f: 'Non : à 18:00, c’est fini.' }] }],
  lesson: () => ['Plages horaires : jours + heures + si fermé.', 'S’applique dans Appels entrants.', 'Tester ouvert ET fermé.'],
  flemme: () => 'Plages horaires › ＋, puis Appels entrants › Plage horaire.',
});

// ========== 3. Les jours fériés ==========
const holidays = mission({
  id: 'telephonie-z6-feries', island: 'telephonie', zone: 6, n: 3, minutes: 10,
  title: 'Le pont de l’Ascension',
  words: ['horaires'],
  variant: () => telVariant(),
  ticket: (v) => ({ from: 'Direction', service: 'Direction', host: 'Wazo', category: 'Téléphonie › Jours fériés', subject: 'Jours fériés de mai 2027', message: 'En mai 2027, l’entreprise est fermée les jours fériés : le 1er mai (samedi), le 8 mai (samedi), l’Ascension (jeudi 6 mai) et le lundi de Pentecôte (17 mai). Ajoute-les dans l’horaire « Bureaux ».', short: 'Ajouter les jours fériés à l’horaire, tester un jour férié.', solved: 'Les jours fériés sont fermés.' }),
  intro: () => '🧭 Un jour férié tombe un jour ouvré (lundi…vendredi) : sans réglage, le standard sonnerait dans le vide. On les ajoute dans l’horaire, au format JJ/MM.',
  schema: (v, st) => ssch(v, st),
  kid: () => 'Un jour férié tombe souvent un jour où l’horaire dit « ouvert ». Il faut donc l’ajouter à la liste des fériés dans Wazo. Oublié, les clients entendent sonner dans des bureaux vides. À refaire chaque année.',
  compare: () => [
    ['📅', 'Jour férié', 'Fermé toute la journée.'],
    ['✍️', 'Format', 'JJ/MM, séparés par des virgules : 01/05, 06/05…'],
    ['🤔', 'Utile ?', 'Un férié un samedi ne change rien (déjà fermé), mais l’ajouter ne gêne pas.'],
  ],
  paths: () => [PATH_WAZO, { goal: 'Ajouter les fériés', clic: ['Plages horaires', 'Bureaux', 'Jours fériés', 'ENREGISTRER'], raccourci: ['même chemin'] }],
  notes: () => ['Seuls les fériés en semaine changent vraiment quelque chose.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) {
    const el = sSim(v, S, { whens: [W.mar10, W.asc, W.pent], setup: (pbx) => { pbx.schedules.push({ name: 'Bureaux', days: ['lun', 'mar', 'mer', 'jeu', 'ven'], from: '08:30', to: '18:00', holidays: [], closedDest: 'sound:ferme.wav' }); pbx.incalls.push({ did: v.dids[0], dest: 'group:600', schedule: 'Bureaux' }); } });
    const ex = exercises(S, [{ id: 'sort', kind: 'sort', title: '📅 Ça change quelque chose ?', cats: [{ id: 'y', label: '✅ Indispensable (en semaine)' }, { id: 'n', label: '➖ Déjà fermé (week-end)' }], items: [{ t: 'Jeudi 6 mai (Ascension)', cat: 'y', why: 'Un jeudi : sinon ça sonnerait.' }, { t: 'Lundi 17 mai (Pentecôte)', cat: 'y', why: 'Un lundi.' }, { t: 'Samedi 1er mai', cat: 'n', why: 'Samedi : déjà fermé.' }, { t: 'Samedi 8 mai', cat: 'n', why: 'Samedi : déjà fermé.' }] }]);
    return h('div', {}, el, ex.el);
  },
  react(e, v, st, S) {
    if (wzCoach(e, v, st, S, 'Plages horaires › Bureaux.')) return;
    if (e.type === 'wz-sched-saved') { const hd = e.sched.holidays || []; if (hd.includes('06/05') && hd.includes('17/05')) { st.set = true; S.coach('Jours fériés ✓ Teste : appelle le jeudi 6 mai.'); } else S.coach('Il manque des jours en semaine (Ascension, Pentecôte).'); }
    if (e.type === 'mob-call' && st.set && e.res?.reached === 'sound' && ['06/05', '17/05'].includes(e.when?.date)) { st.ok = true; S.coach('Férié = fermé ✓'); }
  },
  objectives: [wzObj,
    { type: 'cmd', text: 'Ajoute les jours fériés de mai.', solution: 'Plages horaires › Bureaux › Jours fériés : 01/05, 06/05, 08/05, 17/05', hints: ['Format JJ/MM, avec des virgules.'], done: (e, v, st) => e.type === 'wz-sched-saved' && !!st.set },
    { text: 'Teste : appelle un jour férié en semaine.', solution: '📱 🗓️ jeudi 06/05', hints: ['Le choix 🗓️ du portable.'], done: (e, v, st) => e.type === 'mob-call' && !!st.ok },
    exObj('sort', 'Range les jours.', 'Jeudi et lundi : indispensables.')],
  quizzes: [{ after: 3, q: () => 'Faut-il refaire les jours fériés chaque année ?', options: () => [{ t: 'Oui pour ceux qui bougent (Pâques, Ascension, Pentecôte)', ok: true, f: 'Oui : 25/12 ne bouge pas, mais l’Ascension change chaque année.' }, { t: 'Non, jamais', f: 'Si : certains changent de date.' }] }],
  lesson: () => ['Jours fériés : dans l’horaire, format JJ/MM.', 'Les fériés « mobiles » changent chaque année.', 'Tester un férié en semaine.'],
  flemme: () => 'Plages horaires › Jours fériés : JJ/MM.',
});

// ========== 4. Les messages enregistrés ==========
const sons = mission({
  id: 'telephonie-z6-sons', island: 'telephonie', zone: 6, n: 4, minutes: 10,
  title: 'Le nouveau message d’accueil',
  words: ['svi'],
  variant: () => telVariant(),
  ticket: (v) => ({ from: 'Communication', service: 'Communication', host: 'Wazo', category: 'Téléphonie › Message', subject: 'Nouveau message d’accueil 2027', message: 'Bonjour, une comédienne a enregistré le nouveau message d’accueil. On vous l’a envoyé en deux formats (MP3 et WAV). Il doit remplacer l’ancien dans le menu vocal du standard.', short: 'Téléverser le bon format, le mettre dans le menu vocal, tester.', solved: 'Le nouveau message est en place.' }),
  intro: () => '🧭 Wazo joue des fichiers son : accueil, fermeture, attente. Il n’accepte que le WAV, 8 kHz, mono (la « qualité téléphone »). Un MP3 est refusé.',
  schema: (v, st) => ssch(v, st),
  kid: () => 'Wazo lit les messages dans un format précis : du WAV en 8 kHz, mono. C’est la qualité du téléphone classique. Un fichier MP3 ou un enregistrement de studio est refusé, ou se lit mal. On le convertit avant de l’envoyer.',
  compare: () => [
    ['🔊', 'WAV 8 kHz mono', 'Le format attendu. 8 kHz = 8 000 mesures du son par seconde.'],
    ['🎵', 'MP3', 'Refusé : il faudrait le convertir.'],
    ['🎙️', 'Le menu vocal', 'Le nouveau son doit y être choisi. L’envoyer dans Sons ne suffit pas.'],
  ],
  paths: () => [PATH_WAZO, { goal: 'Téléverser', clic: ['Sons', 'Fichier', '⬆ Téléverser'], raccourci: ['même chemin'] }, { goal: 'L’utiliser', clic: ['SVI', 'Standard', 'Son des menus'], raccourci: ['même chemin'] }],
  notes: () => ['Pour convertir un MP3 en WAV 8 kHz mono : un logiciel comme Audacity.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) {
    return sSim(v, S, { uploads: [['accueil-2027.mp3', 'MP3 · 44 kHz · stéréo'], ['accueil-2027.wav', 'WAV · 8 kHz · mono']], setup: (pbx) => { pbx.ivrs.push({ name: 'Standard', ext: '700', sound: 'accueil.wav', timeout: 'group:600', choices: { 1: 'group:630', 2: 'group:620' } }); pbx.incalls.push({ did: v.dids[0], dest: 'ivr:700' }); } });
  },
  react(e, v, st, S) {
    if (wzCoach(e, v, st, S, 'Sons : téléverse le nouveau message.')) return;
    if (e.type === 'wz-sound-bad') S.coach('Refusé : un MP3. Prends le WAV.');
    if (e.type === 'wz-sound-added') { st.up = true; S.coach('Téléversé ✓ Maintenant, SVI › Standard › Son des menus.'); }
    if (e.type === 'wz-ivr-saved' && e.ivr.sound === 'accueil-2027.wav') { st.set = true; S.coach('Le menu joue le nouveau message ✓ Teste un appel.'); }
    if (e.type === 'mob-call' && st.set && (e.res?.steps || []).some((s) => s[1].includes('accueil-2027.wav'))) { st.ok = true; S.coach('On entend le nouveau message ✓'); }
  },
  objectives: [wzObj,
    { type: 'cmd', text: 'Téléverse le nouveau message (bon format).', solution: 'Sons › accueil-2027.wav › ⬆ Téléverser', hints: ['WAV, pas MP3.'], done: (e, v, st) => e.type === 'wz-sound-added' && !!st.up },
    { type: 'cmd', text: 'Mets-le dans le menu vocal Standard.', solution: 'SVI › Standard › Son des menus : accueil-2027.wav › ENREGISTRER', hints: ['SVI.'], done: (e, v, st) => e.type === 'wz-ivr-saved' && !!st.set },
    { text: 'Teste un appel.', solution: (v) => `📱 ${v.dids[0]}`, hints: ['Le déroulé dit quel message est joué.'], done: (e, v, st) => e.type === 'mob-call' && !!st.ok }],
  quizzes: [{ after: 4, q: () => 'Pourquoi 8 kHz suffit au téléphone ?', options: () => [{ t: 'La voix au téléphone n’a pas besoin de plus (le codec G.711 est en 8 kHz)', ok: true, f: 'Oui : plus de qualité ne s’entendrait pas.' }, { t: 'Pour faire des économies', f: 'Pas vraiment : c’est la qualité du réseau téléphonique.' }] }],
  lesson: () => ['Sons : WAV 8 kHz mono.', 'MP3 refusé : convertir.', 'SVI › Son des menus.'],
  flemme: () => 'Sons › WAV, puis SVI.',
});

// ========== 5. 👑 Boss : fermé pour les fêtes ==========
const boss = mission({
  id: 'telephonie-z6-boss', island: 'telephonie', zone: 6, n: 9, boss: true, minutes: 18,
  title: 'Fermé pour les fêtes',
  words: ['svi', 'horaires'],
  variant: () => telVariant(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: 'Wazo', category: 'Téléphonie › Fêtes', subject: 'Les fêtes de fin d’année', message: 'L’entreprise est fermée le vendredi 25/12 et le vendredi 01/01. Ces jours-là, les clients doivent entendre le message fermeture-fetes.wav (la com l’a envoyé). Le reste du temps, le menu vocal habituel. Et vérifie le menu vocal : un client s’est plaint d’avoir été raccroché au nez.', short: 'Son de fermeture, jours fériés, et réparer le « sans touche » du menu.', solved: 'Le standard est prêt pour les fêtes.' }),
  intro: () => '👑 Le boss du standard : sons, horaires, jours fériés, menu vocal. Teste chaque cas avec le portable.',
  schema: (v, st) => ssch(v, st),
  kid: () => 'Avant une fermeture, on prépare trois choses : le message, les jours fériés dans l’horaire, et le menu vocal. Puis on teste en appelant de l’extérieur. Sans test, on découvre l’erreur quand les clients se plaignent.',
  compare: () => [
    ['🔊', 'Le son', 'fermeture-fetes.wav (WAV !).'],
    ['📅', 'Les fériés', '25/12 et 01/01 dans l’horaire.'],
    ['⌛', 'Le menu', 'Le « sans touche » était vide : l’appel était coupé.'],
  ],
  paths: () => [PATH_WAZO],
  notes: () => ['Teste : un mardi à 10 h (menu), le 25/12 (fermé), et un appel sans touche.'],
  start: () => 'Aller sur mon PC →',
  where: () => 'Ton PC · tu pars du bureau',
  sim(v, S) {
    return sSim(v, S, { whens: [W.mar10, W.noel, W.jan1, W.mar19], uploads: [['fermeture-fetes.mp3', 'MP3 · 44 kHz · stéréo'], ['fermeture-fetes.wav', 'WAV · 8 kHz · mono']], setup: (pbx) => {
      pbx.ivrs.push({ name: 'Standard', ext: '700', sound: 'accueil.wav', timeout: '', choices: { 1: 'group:630', 2: 'group:620' } });
      pbx.schedules.push({ name: 'Bureaux', days: ['lun', 'mar', 'mer', 'jeu', 'ven'], from: '08:30', to: '18:00', holidays: [], closedDest: 'sound:ferme.wav' });
      pbx.incalls.push({ did: v.dids[0], dest: 'ivr:700', schedule: 'Bureaux' });
      S.st.check = () => { const sc = pbx.schedules[0], m = pbx.ivrs[0]; return ['25/12', '01/01'].every((d) => sc.holidays.includes(d)) && sc.closedDest === 'sound:fermeture-fetes.wav' && !!m.timeout; };
    } });
  },
  react(e, v, st, S) {
    if (wzCoach(e, v, st, S, 'Commence par Sons, puis Plages horaires, puis SVI.')) return;
    if (e.type === 'wz-sound-bad') S.coach('MP3 refusé : prends le WAV.');
    if (['wz-sound-added', 'wz-sched-saved', 'wz-ivr-saved'].includes(e.type)) { st.fixed = st.check(); if (st.fixed) S.coach('Tout est réglé ✓ Teste : 25/12, puis un mardi sans taper de touche.'); }
    if (e.type === 'mob-call' && st.fixed) {
      if (e.when?.date === '25/12' || e.when?.date === '01/01') { if (e.res?.sound === 'fermeture-fetes.wav') st.t1 = true; }
      if (e.res?.viaIvr === undefined && e.res?.reached !== 'sound' && (e.res?.steps || []).some((s) => s[1].includes('Aucune touche'))) st.t2 = true;
      st.ok = st.t1 && st.t2;
      S.coach(st.ok ? 'Les deux tests sont bons ✓' : `Tests : fêtes ${st.t1 ? '✓' : '…'} · sans touche ${st.t2 ? '✓' : '…'}`);
    }
  },
  objectives: [wzObj,
    { type: 'cmd', text: 'Règle le son, les jours fériés et le menu.', solution: 'Sons › fermeture-fetes.wav ; Plages horaires › Bureaux › fériés 25/12, 01/01, si fermé : fermeture-fetes.wav ; Menu Standard › sans touche : Groupe Accueil', hints: ['Trois pages : Sons, Plages horaires, SVI.'], done: (e, v, st) => ['wz-sound-added', 'wz-sched-saved', 'wz-ivr-saved'].includes(e.type) && !!st.fixed },
    { text: 'Teste : le 25/12, puis un mardi sans taper de touche.', solution: '📱 🗓️ vendredi 25/12 ; 📱 🗓️ mardi 10 h › (aucune)', hints: ['Le choix 🗓️ du portable.'], done: (e, v, st) => e.type === 'mob-call' && !!st.ok }],
  quizzes: [{ after: 3, q: () => 'Le message de fermeture des fêtes : on le laisse toute l’année ?', options: () => [{ t: 'Non : en janvier, on remet le message de fermeture normal', ok: true, f: 'Oui : sinon en juillet, on souhaite « joyeuses fêtes ».' }, { t: 'Oui, ça ne gêne pas', f: 'Si : le soir en juillet, on entendrait « joyeuses fêtes » !' }] }],
  lesson: () => ['Sons (WAV), Plages horaires (fériés, si fermé), Menu (sans touche).', 'Tester chaque cas.', 'Penser à remettre le message normal après.'],
  flemme: () => 'Son WAV, fériés, sans touche.',
});

export const TEL_Z6 = [svi, hours, holidays, sons, boss];
