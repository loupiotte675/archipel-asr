// Île Réseau · Zone 4 · Tester une connexion : ipconfig /all de A à Z, ping du plus proche au plus loin,
// tracert pour voir où ça bloque, Test-NetConnection pour tester une « porte » (un port) d'un serveur.
import { mission } from '../engine.js';
import { lan } from '../schema.js';
import { exercises } from '../sim/exercises.js';
import { sameMac } from '../sim/oui.js';
import { buildPC, baseVariant, either } from './reseau-z2-mac.js';
import { people, officeWorld, openObj, deskCoach, PATHS, de } from './common.js';
import { h, pick, rint, shuffle } from '../ui.js';

const CMDP = PATHS.cmd, PSP = PATHS.ps;
const SAM = 'Sam Durand (ton chef d’équipe)';
const num = (t) => parseInt(String(t).replace(/[^\d]/g, ''), 10);
const ipIs = (want) => (t) => t.trim().replace(/\s/g, '') === want;
const cmdOpen = openObj('cmd', 'l’invite de commandes', CMDP);
const psOpen = openObj('ps', 'Windows PowerShell', PSP);
const consoleOpen = either(cmdOpen, psOpen); // clic : invite de commandes · raccourci : PowerShell
const consoleCoach = (e, v, st, S) => deskCoach(e, v, st, S, v.route === 'clic' ? { cmd: 'l’invite de commandes' } : { ps: 'Windows PowerShell' });

// ========== 1. ipconfig /all de A à Z ==========
const ipall = mission({
  id: 'reseau-z4-ipall', island: 'reseau', zone: 4, n: 1, minutes: 12,
  title: 'ipconfig /all de A à Z',
  words: ['ipconfigall', 'dhcp', 'dns', 'passerelle'],
  variant: () => baseVariant(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: v.host, category: 'Formation › Réseau',
    subject: 'Lire ipconfig /all sans paniquer', message: `ipconfig /all, c’est la carte d’identité complète du réseau d’un PC. Sur le PC ${de(v.user.first)}, lis-la ligne par ligne et remplis la fiche : je veux que tu saches où regarder sans chercher.`,
    short: 'Lire chaque ligne utile d’ipconfig /all.', solved: 'Tu sais lire ipconfig /all de A à Z.' }),
  intro: () => '🧭 ipconfig /all fait peur : plein de lignes ! En vrai, une dizaine seulement comptent. On les apprend une par une.',
  schema: (v) => lan({ gw: v.gw, routerSub: 'passerelle + DHCP', a: { name: v.host, l1: v.ip, l2: 'ipconfig /all', state: 'neutral' }, b: { kind: 'server', name: 'SRV-DC01', l1: v.dc, l2: 'DNS', state: 'neutral' } }),
  kid: () => 'ipconfig /all affiche toute la configuration réseau du PC. C’est la première commande à demander quand quelqu’un dit « je n’ai plus Internet ». Elle montre d’où vient l’adresse, par où le PC sort, et quel serveur il interroge pour les noms.',
  compare: () => [
    ['🔢', 'Adresse physique', 'L’adresse MAC de la carte réseau.'],
    ['📮', 'DHCP activé · Serveur DHCP · Bail', '« Oui » = adresse automatique. On voit le serveur qui l’a donnée, et jusqu’à quand (le bail).'],
    ['🚪', 'Passerelle · Serveurs DNS', 'La sortie vers Internet (la box), et le serveur qui traduit les noms en adresses.'],
  ],
  paths: (v) => [v.route === 'clic' ? CMDP : PSP, { goal: 'Lire', clic: ['ipconfig /all', 'remonter en haut', 'lire ligne par ligne'], raccourci: 'pareil (ipconfig marche aussi dans PowerShell)' }],
  notes: () => ['ipconfig /all marche dans l’invite de commandes ET dans PowerShell.', 'Bail obtenu / Bail expirant : la durée du « prêt » de l’adresse.'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const { net } = buildPC(v, S, { world: officeWorld(v), show: ['cmd', 'ps'] });
    const ex = exercises(S, [{ id: 'fiche', kind: 'ask', title: '📋 La fiche du PC', intro: 'Tout est dans ipconfig /all. Fais défiler la fenêtre si besoin.', questions: [
      { q: 'Le modèle de la carte réseau (ligne « Description ») :', a: (t) => /i219|intel/i.test(t), sol: 'Intel(R) Ethernet Connection I219-LM', ph: '…', why: 'Sous « Carte Ethernet Ethernet », la ligne « Description ».', ok: 'Une carte Intel.' },
      { q: 'L’adresse physique (MAC) :', a: (t) => sameMac(t, v.mac), sol: v.mac, ph: 'XX-XX-…', why: 'La ligne « Adresse physique ».', ok: 'Sa carte d’identité.' },
      { q: 'L’adresse est-elle automatique ? (DHCP activé : oui / non)', a: ['oui'], ph: 'oui ou non', why: 'La ligne « DHCP activé ».', ok: 'Oui : donnée par le DHCP.' },
      { q: 'Quel serveur a donné l’adresse ? (Serveur DHCP)', a: ipIs(v.gw), sol: v.gw, ph: '…', why: 'La ligne « Serveur DHCP ». Ici, c’est la passerelle qui fait DHCP.', ok: 'La passerelle fait aussi serveur DHCP.' },
      { q: 'Le bail dure combien de jours ? (compare « obtenu » et « expirant »)', a: (t) => num(t) === 8, sol: '8', ph: 'un nombre', why: 'Compare les dates de « Bail obtenu » et « Bail expirant ».', ok: '8 jours : ensuite le PC redemande.' },
      { q: 'Le serveur DNS (l’annuaire) :', a: ipIs(v.dc), sol: v.dc, ph: '…', why: 'La ligne « Serveurs DNS ».', ok: 'Le contrôleur de domaine fait annuaire.' }] }]);
    return h('div', {}, net.el, ex.el);
  },
  react(e, v, st, S) {
    if (consoleCoach(e, v, st, S)) return;
    if (e.type === 'app-open' && (e.id === 'cmd' || e.id === 'ps')) S.coach('Tape ipconfig /all.');
    if (e.type === 'ipconfig' && e.all) S.coach('Remonte en haut de la fenêtre, puis remplis la fiche ligne par ligne.');
    if (e.type === 'ipconfig' && !e.all) S.coach('Sans /all, il manque des lignes (MAC, DHCP, DNS…). Ajoute /all.');
  },
  objectives: [
    consoleOpen,
    { type: 'cmd', text: 'Affiche toute la configuration IP.', solution: 'ipconfig /all', hints: ['ipconfig avec l’option qui montre tout.', 'ipconfig /all'], done: (e) => e.type === 'ipconfig' && e.all },
    { text: 'Remplis la fiche du PC.', solution: (v) => `I219 · ${v.mac} · oui · ${v.gw} · 8 jours · ${v.dc}.`, hints: ['Chaque question donne le nom de la ligne à chercher.', 'Fais défiler la fenêtre vers le haut.'], done: (e) => e.type === 'ex-done' && e.id === 'fiche' },
  ],
  quizzes: [{ after: 2, q: () => 'Que fait le PC quand son bail arrive à la fin ?', options: () => [
    { t: 'Il redemande son adresse au serveur DHCP (souvent la même)', ok: true, f: 'Oui : il renouvelle son « prêt ». En vrai, il le fait même dès la moitié du bail.' },
    { t: 'Il perd Internet pour toujours', f: 'Non : il redemande simplement une adresse.' },
    { t: 'Il prend une adresse au hasard', f: 'Non : c’est toujours le DHCP qui donne l’adresse.' }] }],
  lesson: () => ['ipconfig /all : Description (carte) · Adresse physique (MAC) · DHCP activé · Adresse IPv4 · Bail · Passerelle · Serveur DHCP · Serveurs DNS.', 'Il marche dans l’invite de commandes et dans PowerShell.'],
  flemme: () => 'ipconfig /all : MAC, DHCP, bail, passerelle, DNS. Tout y est.',
});

// ========== 2. ping, du plus proche au plus loin ==========
const ping = mission({
  id: 'reseau-z4-ping', island: 'reseau', zone: 4, n: 2, minutes: 12,
  title: 'ping, du plus proche au plus loin',
  words: ['ping', 'passerelle', 'dns'],
  variant: () => baseVariant(),
  ticket: (v) => ({ from: SAM, service: 'Support informatique', host: v.host, category: 'Formation › Réseau',
    subject: 'La méthode du ping', message: `Quand « Internet ne marche pas », un bon technicien teste du plus proche au plus loin : le PC lui-même, la box, Internet, puis un nom. Fais-le sur le PC ${de(v.user.first)}, et essaie les options -n et -t.`,
    short: 'Tester du plus proche au plus loin avec ping, et connaître -n et -t.', solved: 'Tu sais où regarder quand « Internet ne marche pas ».' }),
  intro: () => '🧭 Le ping envoie un message et attend la réponse. On commence tout près, puis on s’éloigne : le premier qui ne répond pas montre où est la panne.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: st.gw ? 'répond ✓' : 'la box', a: { name: v.host, l1: v.ip, l2: st.loop ? '127.0.0.1 ✓' : '', state: st.loop ? 'ok' : 'neutral' }, b: { kind: 'server', name: 'Internet', l1: '8.8.8.8', l2: st.net ? 'répond ✓' : '', state: st.net ? 'ok' : 'neutral' } }),
  kid: () => 'La commande ping envoie un message à une adresse et attend la réponse. On teste du plus proche au plus loin : le PC, la box, Internet, puis un nom de site. Le premier test qui échoue indique où chercher. Attention : certains appareils ne répondent pas au ping, même quand ils marchent.',
  compare: () => [
    ['🖥️', '127.0.0.1', 'Le PC lui-même. S’il répond, les composants réseau de Windows marchent. Le câble n’est pas testé.'],
    ['🚪', 'La passerelle (la box)', 'Si elle répond, le câble et le réseau du bureau marchent.'],
    ['🌍', '8.8.8.8 puis google.fr', '8.8.8.8 répond = Internet marche. google.fr aussi = le DNS (les noms) marche.'],
  ],
  paths: () => [CMDP, { goal: 'Les options', clic: ['ping -n 2 … : seulement 2 essais', 'ping -t … : sans s’arrêter (Ctrl+C pour stopper)'], raccourci: 'pareil' }],
  notes: () => ['Ordre : 127.0.0.1 → la passerelle → 8.8.8.8 → google.fr.', 'Le premier qui ne répond pas = l’endroit de la panne.', '-n 2 : 2 pings · -t : en continu (Ctrl+C pour arrêter).'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const { net } = buildPC(v, S, { world: officeWorld(v), show: ['cmd'] });
    const ex = exercises(S, [
      { id: 'ordre', kind: 'order', title: '🪜 Du plus proche au plus loin', items: ['127.0.0.1 (le PC lui-même)', 'La passerelle (la box)', '8.8.8.8 (Internet)', 'google.fr (un nom : le DNS)'] },
      { id: 'diag', kind: 'choose', title: '🩺 Le diagnostic', questions: [
        { q: '127.0.0.1 ✓ · la box ✓ · 8.8.8.8 ✗. Où est la panne ?', options: shuffle([{ t: 'Après la box : la connexion Internet (l’opérateur)', ok: true, f: 'Oui : le bureau va bien jusqu’à la box ; c’est après qu’on perd tout.' }, { t: 'Le câble du PC', f: 'Non : la box répond, donc le câble va bien.' }, { t: 'Le DNS', f: 'Le DNS sert pour les noms. Ici même une adresse (8.8.8.8) ne répond pas.' }]) },
        { q: '8.8.8.8 ✓ mais « ping google.fr » : « impossible de trouver l’hôte ». Où est la panne ?', options: shuffle([{ t: 'Le DNS (l’annuaire)', ok: true, f: 'Oui : Internet marche (8.8.8.8 répond), mais le nom ne se traduit pas en adresse.' }, { t: 'La box', f: 'Non : on sort sur Internet (8.8.8.8 répond).' }, { t: 'Le site Google est en panne', f: '« Impossible de trouver l’hôte » = le nom n’a pas été traduit. C’est le DNS.' }]) },
      ] },
    ]);
    return h('div', {}, net.el, ex.el);
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, { cmd: 'l’invite de commandes' })) return;
    if (e.type === 'app-open' && e.id === 'cmd' && !st.loop) S.coach('Étape 1 : le PC lui-même. Tape ping 127.0.0.1');
    if (e.type !== 'ping') return;
    if (e.ip === '127.0.0.1' && e.ok) { st.loop = true; S.coach('Le PC se répond ✓ Étape 2 : la passerelle (ipconfig te donne son adresse).'); }
    else if (e.gw && e.ok) { st.gw = true; S.coach('La box répond ✓ Étape 3 : Internet, avec une adresse : ping 8.8.8.8'); }
    else if (e.ip === '8.8.8.8' && e.ok && !st.opt) { st.net = true; S.coach('Internet répond ✓ Étape 4 : un nom, pour tester le DNS : ping google.fr'); }
    else if (e.name && e.ok && e.internet && !st.opt) { st.name = true; S.coach('Le DNS marche aussi ✓ Maintenant les options : ping -n 2 8.8.8.8, puis ping -t 8.8.8.8.'); }
  },
  objectives: [
    cmdOpen,
    { type: 'cmd', text: 'Ping le PC lui-même.', solution: 'ping 127.0.0.1', hints: ['L’adresse « moi-même » : 127.0.0.1.', 'ping 127.0.0.1'], done: (e) => e.type === 'ping' && e.ip === '127.0.0.1' && e.ok },
    { type: 'cmd', text: 'Ping la passerelle (la box).', solution: (v) => `ping ${v.gw}`, hints: ['ipconfig donne l’adresse de la « Passerelle par défaut ».', (v) => `ping ${v.gw}`], done: (e) => e.type === 'ping' && e.gw && e.ok },
    { type: 'cmd', text: 'Ping Internet avec une adresse, puis avec un nom.', solution: 'ping 8.8.8.8 · ping google.fr', hints: ['8.8.8.8 = le DNS de Google, toujours allumé.', 'Puis un nom : ping google.fr'], done: (e, v, st) => { if (e.type === 'ping' && e.ok && e.ip === '8.8.8.8') st.n1 = true; if (e.type === 'ping' && e.ok && e.name && e.internet) st.n2 = true; return !!(st.n1 && st.n2); } },
    { type: 'cmd', text: 'Essaie les options : 2 pings seulement, puis un ping sans fin.', solution: 'ping -n 2 8.8.8.8 · ping -t 8.8.8.8', hints: ['-n suivi d’un nombre = combien de pings.', '-t = sans s’arrêter.'], done: (e, v, st) => { if (e.type === 'cmd' && /^ping .*-n\s+\d/.test(e.line)) st.o1 = true; if (e.type === 'cmd' && /^ping .*-t\b/.test(e.line)) st.o2 = true; const ok = !!(st.o1 && st.o2); if (ok) st.opt = true; return ok; } },
    { text: 'Range les étapes et fais le diagnostic.', solution: '127.0.0.1 → box → 8.8.8.8 → google.fr. Panne après la box = opérateur ; nom introuvable = DNS.', hints: ['Du plus proche au plus loin.', 'Le premier qui ne répond pas montre la panne.'], done: (e) => e.type === 'ex-done' && e.id === 'diag' },
  ],
  quizzes: [{ after: 4, q: () => 'À quoi sert ping -t, en vrai ?', options: () => [
    { t: 'Surveiller en continu pendant qu’on rebranche ou redémarre quelque chose', ok: true, f: 'Oui : on le laisse tourner, et on voit à quel moment ça revient (Ctrl+C pour arrêter).' },
    { t: 'Aller plus vite', f: 'Non : il envoie simplement les pings sans s’arrêter.' },
    { t: 'Tester le DNS', f: 'Non : c’est un ping normal, mais qui ne s’arrête pas.' }] }],
  lesson: () => ['Du plus proche au plus loin : 127.0.0.1 → la passerelle → 8.8.8.8 → google.fr.', 'Le premier qui ne répond pas montre où est la panne.', 'ping -n 2 = 2 essais · ping -t = en continu (Ctrl+C).'],
  flemme: () => 'ping 127.0.0.1 → passerelle → 8.8.8.8 → google.fr. Le premier qui échoue = la panne.',
});

// ========== 3. tracert : où ça bloque ? ==========
const tracert = mission({
  id: 'reseau-z4-tracert', island: 'reseau', zone: 4, n: 3, minutes: 12,
  title: 'tracert : où ça bloque ?',
  words: ['tracert', 'ping', 'wan'],
  variant: () => ({ ...baseVariant(), op: pick(['Orange Business', 'SFR Business', 'Bouygues Telecom Entreprises']) }),
  ticket: (v) => ({ from: v.user.full, service: v.service, host: v.host, category: 'Réseau › Internet',
    subject: 'Plus d’Internet pour tout le bureau', message: 'Bonjour, depuis 10 h plus personne n’a Internet. Les dossiers partagés marchent encore. On appelle qui ?',
    short: 'Trouver avec tracert jusqu’où ça passe, pour savoir qui appeler.', solved: 'La panne est chez l’opérateur, après son premier routeur : ticket ouvert chez lui.' }),
  intro: () => '🧭 tracert montre tous les routeurs traversés pour aller jusqu’à une adresse. Là où les réponses s’arrêtent, c’est là que ça bloque.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: 'la box ✓', a: { name: v.host, l1: v.ip, l2: '', state: 'neutral' }, b: { kind: 'server', name: 'Internet', l1: '8.8.8.8', l2: st.seen ? `coupé chez ${v.op}` : '?', state: 'bad' } }),
  kid: () => 'tracert affiche un par un les routeurs traversés jusqu’à une adresse. On s’en sert quand Internet est coupé, pour savoir si la panne est chez nous ou chez l’opérateur. Si la box répond et que tout s’arrête après, la panne est chez l’opérateur.',
  compare: () => [
    ['1️⃣', 'Saut 1', 'Ta box (la passerelle).'],
    ['2️⃣…', 'Sauts suivants', 'Les routeurs de l’opérateur, puis d’Internet.'],
    ['⏱️', '« Délai d’attente dépassé » (* * *)', 'Ce routeur ne répond pas. Un seul au milieu n’est pas grave. Si plus rien ne répond après, la panne est à cet endroit.'],
  ],
  paths: () => [CMDP, { goal: 'Suivre le chemin', clic: ['tracert 8.8.8.8', 'lire les sauts', 'le dernier qui répond'], raccourci: 'pareil' }],
  notes: (v) => [`Les adresses de l’opérateur (${v.op}) commencent souvent par 80. ou 193. ici.`, 'tracert = ping saut par saut. Plus lent : patience !'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {
    const world = officeWorld(v, { internet: false, wanReach: 1 });
    const { net } = buildPC(v, S, { world, show: ['cmd'] });
    const ex = exercises(S, [
      { id: 'hop', kind: 'ask', title: '📍 Le chemin suivi', questions: [
        { q: 'Combien de sauts répondent ?', a: (t) => num(t) === 2, sol: '2', ph: 'un nombre', why: 'Compte les lignes avec des temps (ms), avant les « * ».', ok: 'La box, puis un routeur de l’opérateur.' },
        { q: 'L’adresse du dernier saut qui répond :', a: ipIs(world.wan[0]), sol: world.wan[0], ph: '…', why: 'La dernière ligne avec des temps en ms, juste avant les « Délai d’attente dépassé ».', ok: 'Le premier routeur de l’opérateur.' }] },
      { id: 'who', kind: 'choose', title: '📞 Qui appeler ?', questions: [{ q: 'La box répond, le 1ᵉʳ routeur de l’opérateur aussi, puis plus rien. Qui appeler ?', options: shuffle([
        { t: `L’opérateur (${v.op}), en donnant le résultat du tracert`, ok: true, f: 'Oui : la panne est chez lui. Le tracert est la preuve à joindre au ticket.' },
        { t: 'Le fabricant des PC', f: 'Non : les PC et le bureau marchent (la box répond).' },
        { t: 'Personne, il faut redémarrer tous les PC', f: 'Non : le problème est après la box, les PC n’y sont pour rien.' }]) }] },
    ]);
    return h('div', {}, net.el, ex.el);
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, { cmd: 'l’invite de commandes' })) return;
    if (e.type === 'app-open' && e.id === 'cmd' && !st.p) S.coach('D’abord un ping de la box, puis de 8.8.8.8.');
    if (e.type === 'ping' && e.gw && e.ok) S.coach('La box répond ✓ Et Internet ? ping 8.8.8.8');
    if (e.type === 'ping' && e.ip === '8.8.8.8' && !e.ok) { st.p = true; S.coach('Internet ne répond pas. Mais où ça bloque ? tracert 8.8.8.8 (patience, c’est lent).'); }
    if (e.type === 'tracert') { st.seen = true; S.coach('Lis les sauts : lesquels répondent (des temps en ms) ? Où ça s’arrête ? Réponds sous le PC.'); }
  },
  objectives: [
    cmdOpen,
    { type: 'cmd', text: 'Constate : la box répond, Internet non.', solution: (v) => `ping ${v.gw} · ping 8.8.8.8`, hints: ['Deux pings : la passerelle, puis 8.8.8.8.', 'ipconfig donne l’adresse de la passerelle.'], done: (e, v, st) => { if (e.type === 'ping' && e.gw && e.ok) st.a = true; if (e.type === 'ping' && e.ip === '8.8.8.8' && !e.ok) st.b = true; return !!(st.a && st.b); } },
    { type: 'cmd', text: 'Suis le chemin jusqu’à 8.8.8.8.', solution: 'tracert 8.8.8.8', hints: ['La commande qui montre chaque routeur traversé.', 'tracert 8.8.8.8'], done: (e) => e.type === 'tracert' && e.target === '8.8.8.8' },
    { text: 'Lis où ça s’arrête.', solution: (v) => '2 sauts répondent ; le dernier : 80.10.236.1 (opérateur).', hints: ['Compte les lignes avec des « ms ».', 'Le dernier avant les « * ».'], done: (e) => e.type === 'ex-done' && e.id === 'hop' },
    { text: 'Décide qui appeler.', solution: (v) => `${v.op}, avec le tracert.`, hints: ['La panne est après le dernier qui répond.', 'Ce routeur-là n’est pas à nous.'], done: (e) => e.type === 'ex-done' && e.id === 'who' },
  ],
  quizzes: [{ after: 3, q: () => 'Si seul le saut 1 (la box) répondait, puis plus rien ?', options: () => [
    { t: 'La panne serait entre la box et l’opérateur : la ligne ou la box elle-même', ok: true, f: 'Oui : on redémarre la box, on vérifie la fibre ; si rien ne change, on appelle l’opérateur.' },
    { t: 'Le PC est en panne', f: 'Non : la box répond, donc le PC et le bureau vont bien.' },
    { t: 'Le DNS est en panne', f: 'tracert vers une adresse (8.8.8.8) n’utilise pas le DNS.' }] }],
  lesson: (v) => ['tracert 8.8.8.8 montre chaque routeur traversé.', 'La panne est juste après le dernier saut qui répond.', `Ici : box ✓, ${v.op} ✓ (1ᵉʳ routeur), puis plus rien → ticket chez ${v.op}, tracert en pièce jointe.`],
  flemme: () => 'tracert 8.8.8.8 : la panne est après le dernier saut qui répond.',
});

// ========== 5. Test du port (Test-NetConnection) ==========
const port = mission({
  id: 'reseau-z4-port', island: 'reseau', zone: 4, n: 5, minutes: 13,
  title: 'Test du port',
  words: ['port', 'ping'],
  variant: () => ({ ...baseVariant(), appN: rint(11, 19), app: pick([{ soft: 'le logiciel de compta', port: 1433, what: 'SQL Server' }, { soft: 'le logiciel de gestion', port: 8443, what: 'le service web' }]) }),
  ticket: (v) => ({ from: v.user.full, service: v.service, host: v.host, category: 'Applications › Connexion',
    subject: `${v.app.soft[0].toUpperCase() + v.app.soft.slice(1)} ne se connecte plus`, message: `Bonjour, ${v.app.soft} affiche « impossible de joindre le serveur SRV-APP01 ». Pourtant les dossiers partagés de ce serveur marchent. Merci de regarder !`,
    short: 'Vérifier si le serveur répond, puis si la bonne « porte » (le port) est ouverte.', solved: `Le serveur répond, mais le port ${v.app.port} est fermé : escaladé à l’admin du serveur avec la preuve.` }),
  intro: () => '🧭 Un serveur rend plusieurs services, chacun sur un numéro de port. Le ping dit si le serveur répond ; Test-NetConnection dit si UN port précis est ouvert.',
  schema: (v, st) => lan({ gw: v.gw, routerSub: 'la box', a: { name: v.host, l1: v.ip, l2: '', state: 'neutral' }, b: { kind: 'server', name: 'SRV-APP01', l1: `${v.net}.${v.appN}`, l2: st.closed ? `port ${v.app.port} fermé` : `port ${v.app.port} ?`, state: st.closed ? 'bad' : 'neutral' } }),
  kid: () => 'L’adresse IP désigne la machine, le port désigne le service qui tourne dessus. Un serveur peut répondre au ping alors que son application est arrêtée ou bloquée par le pare-feu. Pour le savoir, on teste le port précis de l’application.',
  compare: () => [
    ['📣', 'ping', 'Dit seulement que la machine répond.'],
    ['🔢', 'Un port', 'Le numéro d’un service : 445 = dossiers partagés, 443 = sites web sécurisés, 3389 = Bureau à distance, 1433 = SQL Server.'],
    ['⌨️', 'Test-NetConnection -Port', 'Commande PowerShell qui teste UN port. TcpTestSucceeded : True = ouvert, False = fermé ou bloqué.'],
  ],
  paths: () => [PSP, { goal: 'Tester une porte', clic: ['Test-NetConnection SRV-APP01 -Port 1433', 'lire TcpTestSucceeded'], raccourci: 'pareil (ou le raccourci tnc)' }],
  notes: () => ['Test-NetConnection (ou tnc) se tape dans PowerShell, pas dans l’invite de commandes.', 'Ports à connaître : 80 http · 443 https · 445 partages · 3389 bureau à distance · 53 DNS.'],
  start: () => 'Aller sur le PC →',
  where: (v) => `Sur le PC ${de(v.user.first)} · tu pars du bureau`,
  sim(v, S) {

    const world = officeWorld(v);
    world.hosts[`${v.net}.${v.appN}`] = { name: 'SRV-APP01', ttl: 128, ports: [445, 135, 3389] };
    world.records['srv-app01.entreprise.local'] = `${v.net}.${v.appN}`;
    const { net } = buildPC(v, S, { world, show: ['cmd', 'ps'] });
    const ex = exercises(S, [{ id: 'verdict', kind: 'choose', title: '🩺 Le verdict', questions: [{ q: `D’après TES tests (ping, port ${v.app.port}, port 445), que conclus-tu ?`, options: shuffle([
      { t: `Le serveur va bien, mais ${v.app.what} (port ${v.app.port}) est arrêté ou bloqué par le pare-feu du serveur`, ok: true, f: 'Oui : on transmet à l’admin du serveur, avec le résultat du test en preuve.' },
      { t: 'Le serveur est éteint', f: 'Non : il répond au ping et le port 445 est ouvert.' },
      { t: 'Le PC de l’utilisateur a un problème de câble', f: 'Non : le PC joint le serveur (ping, port 445).' }]) }] }]);
    return h('div', {}, net.el, ex.el);
  },
  react(e, v, st, S) {
    if (deskCoach(e, v, st, S, { ps: 'Windows PowerShell' })) return;
    if (e.type === 'app-open' && e.id === 'cmd') S.coach('Test-NetConnection ne marche que dans PowerShell. Ouvre plutôt Windows PowerShell.');
    if (e.type === 'app-open' && e.id === 'ps' && !st.ping) S.coach('D’abord : le serveur répond-il ? ping srv-app01');
    if (e.type === 'ping' && e.ok && /srv-app01/.test(e.target)) { st.ping = true; S.coach(`Le serveur répond ✓ Et le port ${v.app.port} ? Test-NetConnection srv-app01 -Port ${v.app.port}`); }
    if (e.type === 'tnc' && e.port === v.app.port && !e.ok) { st.closed = true; S.coach(`TcpTestSucceeded : False → la porte ${v.app.port} est fermée. Compare avec une porte qui marche : -Port 445 (les dossiers partagés).`); }
    if (e.type === 'tnc' && e.port === 445 && e.ok) S.coach('445 : True ✓ Le serveur accepte d’autres portes. Fais ton verdict sous le PC.');
    if (e.type === 'tnc' && !e.port) S.coach(`Sans -Port, c’est juste un ping. Ajoute -Port ${v.app.port}.`);
    if (e.type === 'cmd' && !e.ps && /test-netconnection|tnc/.test(e.line)) S.coach('L’invite de commandes ne connaît pas Test-NetConnection : c’est une commande PowerShell.');
  },
  objectives: [
    psOpen,
    { type: 'cmd', text: 'Vérifie que le serveur répond.', solution: 'ping srv-app01', hints: ['Le ping marche aussi dans PowerShell.', 'ping srv-app01'], done: (e) => e.type === 'ping' && e.ok && /srv-app01/.test(e.target) },
    { type: 'cmd', text: (v) => `Teste la porte ${v.app.port} du serveur.`, solution: (v) => `Test-NetConnection srv-app01 -Port ${v.app.port}`, hints: ['Test-NetConnection, le nom du serveur, puis -Port et le numéro.', (v) => `Test-NetConnection srv-app01 -Port ${v.app.port}`], done: (e, v) => e.type === 'tnc' && e.port === v.app.port },
    { type: 'cmd', text: 'Compare avec la porte des dossiers partagés (445).', solution: 'Test-NetConnection srv-app01 -Port 445', hints: ['Même commande, autre numéro.', 'Test-NetConnection srv-app01 -Port 445'], done: (e) => e.type === 'tnc' && e.port === 445 && e.ok },
    { text: 'Rends ton verdict.', solution: (v) => `Serveur OK, port ${v.app.port} fermé : escalade à l’admin du serveur.`, hints: ['Le serveur répond-il ? Toutes ses portes sont-elles fermées ?', 'Une seule porte fermée = ce service-là.'], done: (e) => e.type === 'ex-done' && e.id === 'verdict' },
  ],
  quizzes: [{ after: 3, q: () => 'Dans le résultat, quelle ligne dit si la porte est ouverte ?', options: () => [
    { t: 'TcpTestSucceeded', ok: true, f: 'Oui : True = ouverte, False = fermée.' },
    { t: 'PingSucceeded', f: 'Ça, c’est le ping (le serveur). Le port, c’est TcpTestSucceeded.' },
    { t: 'RemoteAddress', f: 'C’est juste l’adresse du serveur.' }] }],
  lesson: (v) => ['ping = le serveur répond · Test-NetConnection serveur -Port n = le port n est-il ouvert ?', 'TcpTestSucceeded : True = ouverte · False = fermée (service arrêté ou pare-feu).', `Ici : SRV-APP01 répond, 445 ouvert, ${v.app.port} fermé → admin du serveur.`],
  flemme: () => 'Test-NetConnection serveur -Port 443 (PowerShell) : TcpTestSucceeded True/False.',
});

export const RESEAU_Z4 = [ipall, ping, tracert, port];
