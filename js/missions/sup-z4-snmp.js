// Île Supervision · Zone 4 · SNMP : comprendre, ajouter une imprimante (v2c), lire ses capteurs, un onduleur (v3),
// activer SNMP sur le matériel UniFi, et le boss « la baie sous surveillance ».
import { pick, flow, exObj, smission, supSim, supModel, ufSup, openNj, openUf, page, evt, tk, paths, PRN, UPS, SWV, v6 } from './sup-common.js';
const CAT = 'SNMP';
const add = (text, sol, ip, ver, hint) => evt(text, sol, 'mon-net-add', (e) => e.ok && e.ip === ip && e.ver === ver, hint || 'L’IP, la version et le mot de passe SNMP sont dans le ticket. Majuscules et tirets comptent.');
const ctl = evt('Dans UniFi : Settings › Control Plane.', '⚙ Settings › Control Plane.', 'uf-settings', (e) => e.page === 'control', 'L’engrenage ⚙ dans le menu de gauche, puis « Control Plane ».');

const quoi = smission({
  id: 'sup-z4-quoi', zone: 4, n: 1, minutes: 10, title: 'Poser des questions au matériel', words: ['snmp', 'oid', 'communaute'],
  ticket: () => tk(null, CAT, 'C’est quoi, SNMP ?', 'Un stagiaire demande comment NinjaOne connaît le niveau de toner d’une imprimante où rien n’est installé. Prépare l’explication, puis montre-lui un équipement déjà surveillé.', 'Comprendre SNMP.', 'Le stagiaire a compris.'),
  intro: () => '🧭 SNMP : l’outil pose une question par le réseau (port UDP 161), l’appareil répond. Chaque question a un numéro, l’OID (par exemple : « quel est le niveau de toner ? »). La communauté, c’est le mot de passe de la version v2c ; elle voyage en clair. La version v3 a un utilisateur et chiffre tout.',
  schema: () => flow([['🖥', 'NinjaOne', 'demande l’OID'], ['📨', 'UDP 161', 'le réseau'], ['🖨️', 'L’appareil', 'répond']], -1),
  kid: () => 'Au restaurant, tu commandes « le numéro 12 ». Le cuisinier sait ce que c’est. L’OID, c’est le numéro sur le menu.',
  compare: () => [['🔢', 'OID', 'Le numéro sur le menu.'], ['🗝️', 'Communauté', 'Le mot de passe dit à voix haute.'], ['🤫', 'v3', 'Le mot de passe chuchoté.']],
  paths: () => paths('nj', ['📈 Supervision', 'Équipements réseau', 'IMP-ACCUEIL']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: (m) => { const p = PRN(); m.mon.net.push({ name: p.name, ip: p.ip, ver: 'v2c', kind: p.kind, values: p.values }); } }), exs: [{ id: 'q', kind: 'choose', title: '🎓 Pour le stagiaire', questions: [{ q: 'L’OID, c’est…', options: [{ t: 'Le numéro de la question posée à l’appareil.', ok: true }, { t: 'L’adresse IP de l’appareil.', f: 'L’IP dit OÙ demander, l’OID dit QUOI demander.' }] }, { q: 'Quelle version chiffre les échanges ?', options: [{ t: 'SNMP v3.', ok: true }, { t: 'SNMP v2c.', f: 'En v2c, la communauté passe en clair sur le réseau.' }] }] }] }); },
  objectives: [exObj('q', 'Réponds au stagiaire.', 'OID = numéro de la question · v3 chiffre'), openNj(), evt('Ouvre IMP-ACCUEIL dans les équipements.', 'Supervision › Équipements réseau › IMP-ACCUEIL.', 'mon-net-open', (e) => e.name === 'IMP-ACCUEIL')],
  lesson: () => ['SNMP : questions, réponses.', 'OID : le numéro de la question.', 'v3 : chiffré.'], flemme: () => 'Le numéro 12 au restaurant.',
});

const imprimante = smission({
  id: 'sup-z4-imprimante', zone: 4, n: 2, minutes: 11, title: 'Surveiller une imprimante', words: ['snmp', 'communaute'],
  variant: () => ({ ...v6(), ip: `192.168.10.${pick([40, 41, 42])}`, com: pick(['Lecture-7Kp', 'Suivi-3Rt', 'Impr-9Xm']) }),
  ticket: (v) => tk(v, CAT, 'Ajouter IMP-ACCUEIL', `L’imprimante de l’accueil (${v.ip}) tombe à court de toner sans prévenir. Ajoute-la dans NinjaOne en SNMP v2c. Sa communauté en lecture seule : ${v.com}`, 'Ajouter un équipement en SNMP v2c.', 'L’imprimante est surveillée.'),
  intro: () => '🧭 Il faut trois choses : l’adresse IP, la version, la communauté. Elle doit être « lecture seule » : on lit, on ne change rien. « public » est la valeur d’usine : on la change toujours.',
  schema: () => flow([['📍', 'IP', 'où'], ['🔢', 'v2c', 'comment'], ['🗝️', 'Communauté', 'lecture seule']], -1),
  kid: () => 'Pour lire le journal du voisin, il te faut son adresse, et la permission de lire. Pas de gribouiller dessus !',
  compare: () => [['🏠', 'L’IP', 'L’adresse du voisin.'], ['👀', 'Lecture seule', 'Lire sans gribouiller.'], ['🔓', '« public »', 'La clé sous le paillasson.']],
  paths: () => paths('nj', ['📈 Supervision › Équipements réseau', '＋ Ajouter un équipement', 'IP · v2c · communauté', 'Tester et ajouter']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: (m) => { m.mon.lan = [PRN({ ip: v.ip, community: v.com })]; } }) }); },
  objectives: [openNj(), page('net', 'Équipements réseau'), evt((v) => `Ajoute l’imprimante ${v.ip} en SNMP v2c.`, (v) => `＋ Ajouter › ${v.ip} › v2c › ${v.com} › Tester et ajouter.`, 'mon-net-add', (e, v) => e.ok && e.ip === v.ip)],
  lesson: () => ['IP, version, communauté.', 'Lecture seule.', 'Jamais « public ».'], flemme: () => 'Lire sans gribouiller.',
});

const capteurs = smission({
  id: 'sup-z4-capteurs', zone: 4, n: 3, minutes: 10, title: 'Lire les capteurs', words: ['oid', 'snmp'],
  variant: () => ({ ...v6(), t: pick([4, 6, 8]), d: pick([2, 3]) }),
  ticket: () => tk(null, CAT, 'Que disent les appareils ?', 'Deux équipements sont marqués « À regarder ». Ouvre chacun, relève la valeur en rouge, puis dis ce qu’il faut commander.', 'Lire des valeurs SNMP.', 'Les pièces sont commandées à temps.'),
  intro: () => '🧭 Un onduleur est une grosse batterie : il garde le serveur allumé pendant une coupure de courant. Si son autonomie tombe à 2 minutes, la batterie est usée. Un toner sous 10 % : on commande tout de suite.',
  schema: () => flow([['⚠', 'À regarder', ''], ['🔎', 'La valeur', 'en rouge'], ['📦', 'Commander', 'avant la panne']], -1),
  kid: () => 'La jauge de la gourde est basse : tu la remplis avant la randonnée, pas au milieu de la montagne.',
  compare: () => [['🥤', 'Le toner', 'La gourde presque vide.'], ['🔋', 'L’onduleur', 'La lampe de poche de secours.'], ['⛰️', 'La panne', 'Le milieu de la montagne.']],
  paths: () => paths('nj', ['📈 Supervision › Équipements réseau', 'IMP-ACCUEIL', 'OND-BAIE']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: (m) => { const p = PRN(), u = UPS(); p.values[0] = { ...p.values[0], val: `${v.t} %`, bad: true }; u.values[1] = { ...u.values[1], val: `${v.d} min`, bad: true }; m.mon.net.push(...[p, u].map((x) => ({ name: x.name, ip: x.ip, ver: x.ver, kind: x.kind, values: x.values }))); } }), exs: [{ id: 'q', kind: 'ask', title: '🔎 Les valeurs en rouge', questions: [{ q: 'IMP-ACCUEIL, toner noir (en %) :', a: [String(v.t), `${v.t} %`, `${v.t}%`], ph: '%', why: `${v.t} %` }, { q: 'OND-BAIE, autonomie restante (en minutes) :', a: [String(v.d), `${v.d} min`, `${v.d} minutes`], ph: 'minutes', why: `${v.d} min` }] }, { id: 'c', kind: 'choose', title: '📦 Que commander ?', questions: [{ q: 'La batterie est « chargée à 100 % » mais ne tient que quelques minutes :', options: [{ t: 'Elle est usée : une batterie neuve.', ok: true }, { t: 'Tout va bien, elle est pleine.', f: 'Pleine mais toute petite : elle ne tiendra pas la coupure.' }] }] }] }); },
  objectives: [openNj(), evt('Ouvre IMP-ACCUEIL.', 'Supervision › Équipements réseau › IMP-ACCUEIL.', 'mon-net-open', (e) => e.name === 'IMP-ACCUEIL'), evt('Ouvre OND-BAIE.', '‹ Équipements réseau › OND-BAIE.', 'mon-net-open', (e) => e.name === 'OND-BAIE'), exObj('q', 'Relève les deux valeurs.', (v) => `${v.t} % · ${v.d} min`), exObj('c', 'Que commander pour l’onduleur ?', 'Une batterie neuve')],
  lesson: () => ['Lire la valeur, pas juste la couleur.', '100 % chargée peut être usée.', 'Commander avant la panne.'], flemme: () => 'La gourde avant la montagne.',
});

const v3 = smission({
  id: 'sup-z4-v3', zone: 4, n: 4, minutes: 12, title: 'La version chiffrée', words: ['snmpv3', 'snmp'],
  variant: () => ({ ...v6(), auth: pick(['Auth-Baie-2026', 'Auth-Nord-4471']), priv: pick(['Priv-Baie-2026', 'Priv-Nord-8832']) }),
  ticket: (v) => tk(v, CAT, 'Ajouter l’onduleur', `L’onduleur OND-BAIE (192.168.10.45) n’accepte que SNMP v3. Utilisateur : supervision. Clé d’authentification : ${v.auth}. Clé de chiffrement : ${v.priv}`, 'Ajouter un équipement en SNMP v3.', 'L’onduleur est surveillé, en secret.'),
  intro: () => '🧭 En v3, il faut un utilisateur et deux clés : l’authentification (SHA) prouve qui tu es, le chiffrement (AES) cache la conversation. C’est la version à choisir quand l’appareil la connaît.',
  schema: () => flow([['👤', 'Utilisateur', 'supervision'], ['🪪', 'SHA', 'prouve qui'], ['🔒', 'AES', 'cache tout']], -1),
  kid: () => 'Pour entrer au club secret : ton nom, ta carte de membre, et ensuite on parle en langage codé.',
  compare: () => [['🪪', 'SHA', 'La carte de membre.'], ['🔒', 'AES', 'Le langage codé.'], ['📢', 'v2c', 'Tout le monde entend.']],
  paths: () => paths('nj', ['📈 Supervision › Équipements réseau', '＋ Ajouter un équipement', 'Version : SNMP v3', 'utilisateur + 2 clés', 'Tester et ajouter']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: (m) => { m.mon.lan = [UPS({ v3: { user: 'supervision', auth: v.auth, priv: v.priv } })]; } }) }); },
  objectives: [openNj(), page('net', 'Équipements réseau'), add('Ajoute OND-BAIE en SNMP v3.', '192.168.10.45 › SNMP v3 › supervision › les deux clés › Tester et ajouter.', '192.168.10.45', 'v3')],
  lesson: () => ['v3 : utilisateur + 2 clés.', 'SHA prouve, AES cache.', 'À préférer quand c’est possible.'], flemme: () => 'Le club secret.',
});

const unifiSnmp = smission({
  id: 'sup-z4-unifi', zone: 4, n: 5, minutes: 13, title: 'Ouvrir la porte côté UniFi', words: ['snmp', 'communaute'],
  variant: () => ({ ...v6(), com: pick(['Reseau-5Lm', 'Switch-8Qz', 'Baie-2Vn']) }),
  ticket: (v) => tk(v, CAT, 'Le switch ne répond pas', `On veut voir SW-Bureau (192.168.10.2) dans NinjaOne, mais il ne répond pas : SNMP est éteint sur le matériel UniFi. Active-le dans UniFi (v2c, communauté ${v.com}), puis ajoute le switch dans NinjaOne.`, 'Activer SNMP puis ajouter le switch.', 'Le switch est surveillé.'),
  intro: () => '🧭 Deux côtés à régler : l’appareil doit accepter de répondre (SNMP activé), et l’outil doit poser la question (même communauté). « Pas de réponse » veut souvent dire que le premier côté est éteint. UniFi refuse « public » : tant mieux.',
  schema: () => flow([['⚙', 'UniFi', 'Enable SNMP'], ['🗝️', 'Même communauté', ''], ['📈', 'NinjaOne', 'ajouter']], -1),
  kid: () => 'Tu sonnes chez ton ami, personne ne répond : la sonnette est débranchée. Il faut d’abord la rebrancher chez lui.',
  compare: () => [['🔌', 'Activer SNMP', 'Rebrancher la sonnette.'], ['🔔', 'Ajouter', 'Sonner.'], ['🤐', 'Pas de réponse', 'La sonnette débranchée.']],
  paths: () => paths(['uf', 'nj'], ['UniFi : ⚙ Settings › Control Plane › SNMP', 'NinjaOne : Supervision › Équipements réseau › ＋']),
  sim(v, S) { const uf = ufSup(); return supSim(S, { uf, model: supModel(v, { setup: (m) => { m.mon.lan = [{ name: 'SW-Bureau', ip: '192.168.10.2', kind: 'Switch', values: SWV, snmp: () => uf.mon.snmp }]; } }) }); },
  objectives: [openUf(), ctl, evt((v) => `Active SNMP v2c avec la communauté ${v.com}.`, 'Enable SNMP › v2c › la communauté › Apply SNMP.', 'uf-snmp-save', (e, v) => e.ok && e.on && e.ver === 'v2c' && e.community === v.com, 'La case « Enable SNMP » doit être cochée.'), openNj('Puis '), add('Ajoute SW-Bureau (192.168.10.2).', 'Supervision › Équipements réseau › ＋ › 192.168.10.2 › v2c › la même communauté.', '192.168.10.2', 'v2c')],
  lesson: () => ['Deux côtés : l’appareil et l’outil.', 'Pas de réponse : SNMP éteint ?', 'La même communauté des deux côtés.'], flemme: () => 'La sonnette débranchée.',
});

const boss = smission({
  id: 'sup-z4-boss', zone: 4, n: 6, minutes: 16, boss: true, title: '👑 La baie sous surveillance', words: ['snmpv3', 'oid'],
  variant: () => ({ ...v6(), user: 'supervision', auth: pick(['Cle-Reseau-71', 'Cle-Baie-938']), priv: pick(['Code-Reseau-15', 'Code-Baie-624']) }),
  ticket: (v) => tk(v, CAT, 'Tout en v3', `L’assurance exige que tout soit chiffré. 1) Dans UniFi, active SNMP v3 : utilisateur supervision, authentification ${v.auth}, chiffrement ${v.priv}. 2) Dans NinjaOne, retire SW-Bureau (il est en v2c). 3) Ajoute-le de nouveau en v3.`, 'Passer le switch en SNMP v3.', 'Plus rien ne passe en clair.'),
  intro: () => '🧭 Boss ! L’ordre compte : l’appareil d’abord (UniFi), puis l’outil (NinjaOne). Les deux clés doivent être identiques des deux côtés.',
  schema: () => flow([['⚙', 'UniFi', 'v3 + clés'], ['🗑️', 'Retirer', 'l’ancien v2c'], ['➕', 'Ajouter', 'en v3']], -1),
  kid: () => 'On change la serrure de la porte, on jette l’ancienne clé, puis on donne la nouvelle clé au gardien.',
  compare: () => [['🚪', 'UniFi', 'La nouvelle serrure.'], ['🗑️', 'Retirer', 'Jeter l’ancienne clé.'], ['🗝️', 'Ajouter', 'La nouvelle clé au gardien.']],
  paths: () => paths(['uf', 'nj'], ['UniFi : Settings › Control Plane › SNMP v3', 'NinjaOne : SW-Bureau › Retirer', '＋ Ajouter › v3']),
  sim(v, S) { const uf = ufSup({ setup: (m) => { Object.assign(m.mon.snmp, { on: true, community: 'Ancien-2024' }); } }); return supSim(S, { uf, model: supModel(v, { setup: (m) => { m.mon.net.push({ name: 'SW-Bureau', ip: '192.168.10.2', ver: 'v2c', kind: 'Switch', values: SWV }); m.mon.lan = [{ name: 'SW-Bureau', ip: '192.168.10.2', kind: 'Switch', values: SWV, snmp: () => uf.mon.snmp }]; } }) }); },
  objectives: [openUf(), evt('Dans UniFi, active SNMP v3 avec les bonnes clés.', '⚙ Settings › Control Plane › v3 › supervision › les deux clés › Apply SNMP.', 'uf-snmp-save', (e, v) => e.ok && e.on && e.ver === 'v3' && e.v3.user === v.user && e.v3.auth === v.auth && e.v3.priv === v.priv), openNj('Puis '), evt('Retire l’ancien SW-Bureau.', 'Supervision › Équipements réseau › SW-Bureau › Retirer cet équipement.', 'mon-net-del', (e) => e.ip === '192.168.10.2'), add('Ajoute-le de nouveau, en v3.', '＋ Ajouter › 192.168.10.2 › v3 › supervision › les deux clés.', '192.168.10.2', 'v3')],
  lesson: () => ['L’appareil d’abord, l’outil ensuite.', 'Mêmes clés des deux côtés.', 'v3 : rien en clair.'], flemme: () => 'La nouvelle serrure.',
});
export const SUP_Z4 = [quoi, imprimante, capteurs, v3, unifiSnmp, boss];
