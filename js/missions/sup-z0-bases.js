// Île Supervision · Zone 0 · Les bases : pourquoi surveiller, les mots (mesure, seuil, alerte), la disponibilité,
// comment on interroge un appareil, lire le tableau de bord, et le boss « le premier matin ».
import { pick, flow, exObj, smission, supSim, supModel, ufSup, openNj, openUf, openAl, page, evt, tk, paths, al, alDisk, alSvc, alOff, metric, v6 } from './sup-common.js';
const CAT = 'Les bases';

const pourquoi = smission({
  id: 'sup-z0-pourquoi', zone: 0, n: 1, minutes: 9, title: 'Savoir avant que ça casse', words: ['supervision', 'alerte'],
  ticket: () => tk(null, CAT, 'À quoi sert la supervision ?', 'Le patron demande pourquoi on paie un outil qui « regarde les machines ». Prépare la réponse, puis montre-lui la liste des alertes dans NinjaOne.', 'Expliquer la supervision, ouvrir les alertes.', 'Le patron a compris.'),
  intro: () => '🧭 Superviser, c’est faire surveiller les appareils par un outil, jour et nuit. Sans supervision, c’est l’utilisateur qui t’apprend la panne, et il est déjà bloqué. Avec, tu vois le disque se remplir trois semaines avant, et tu répares avant que quelqu’un s’en aperçoive.',
  schema: () => flow([['👀', 'L’outil regarde', 'jour et nuit'], ['🔔', 'Il prévient', 'une alerte'], ['🔧', 'Tu répares', 'avant la panne']], -1),
  kid: () => 'La supervision, c’est surveiller les machines automatiquement pour agir avant la panne. Un outil comme NinjaOne vérifie en continu le disque, la mémoire et les services. Il prévient l’équipe quand quelque chose sort de la normale. Sans elle, ce sont les utilisateurs qui annoncent la panne.',
  compare: () => [
    ['🔔', 'Alerte', 'Un message automatique : « disque à 91 % ».'],
    ['📵', 'Sans supervision', 'On découvre le problème quand le travail est déjà bloqué.'],
    ['🔧', 'Avant la panne', 'Nettoyer un disque prend dix minutes. Réparer un serveur arrêté, des heures.'],
  ],
  paths: () => paths('nj', ['📈 Supervision', 'Alertes']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: (m) => { const d = m.devices[0]; d.disks[0].free = 14; m.mon.alerts.push(alDisk('a1', d)); } }), exs: [{ id: 'q', kind: 'choose', title: '💬 Pour le patron', questions: [
    { q: 'Le disque d’un serveur se remplit un peu chaque jour. Que change la supervision ?', options: [{ t: 'On est prévenu avant qu’il soit plein.', ok: true }, { t: 'Le disque ne se remplit plus.', f: 'L’outil prévient. C’est toi qui répares.' }] },
    { q: 'Sans supervision, qui t’apprend la panne ?', options: [{ t: 'L’utilisateur, quand il est déjà bloqué.', ok: true }, { t: 'Le serveur envoie un e-mail tout seul.', f: 'Sans outil réglé pour ça, personne ne prévient.' }] }] }] }); },
  objectives: [exObj('q', 'Prépare la réponse au patron.', 'Prévenu avant · sinon c’est l’utilisateur'), openNj(), page('alerts', 'Alertes')],
  lesson: () => ['Superviser = surveiller jour et nuit.', 'Être prévenu avant la panne.', 'L’outil prévient, toi tu répares.'], flemme: () => 'Savoir avant que ça casse.',
});

const mots = smission({
  id: 'sup-z0-mots', zone: 0, n: 2, minutes: 10, title: 'Mesure, seuil, alerte', words: ['mesure', 'seuil', 'alerte'],
  variant: () => ({ ...v6(), cpu: pick([93, 95, 97]) }),
  ticket: (v) => tk(v, CAT, 'Lire ma première alerte', `Une alerte est arrivée sur ${v.people[0].host}. Range d’abord les mots, puis ouvre l’alerte et relève la mesure et le seuil.`, 'Distinguer mesure, seuil et alerte.', 'Tu sais lire une alerte.'),
  intro: () => '🧭 La mesure : un nombre relevé régulièrement (processeur à 40 %, 96 Go libres). Le seuil : la limite que TU choisis (90 %). L’alerte : le message envoyé quand la mesure dépasse le seuil assez longtemps. Pas de seuil, pas d’alerte.',
  schema: () => flow([['🌡️', 'Mesure', 'un nombre'], ['📏', 'Seuil', 'la limite choisie'], ['🔔', 'Alerte', 'limite dépassée']], -1),
  kid: () => 'Trois mots à ne pas confondre. La mesure est la valeur relevée, par exemple un disque à 91 %. Le seuil est la limite choisie, par exemple 90 %. L’alerte est le message envoyé quand la limite est dépassée. Un seuil mal choisi donne trop d’alertes, ou aucune.',
  compare: () => [
    ['📈', 'Mesure', 'La valeur du moment : 91 %.'],
    ['📏', 'Seuil', 'La limite fixée par l’équipe : 90 %.'],
    ['🔔', 'Alerte', 'Le message envoyé quand on dépasse le seuil.'],
  ],
  paths: () => paths('nj', ['📈 Supervision', 'Alertes', 'l’alerte « Processeur »']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: (m) => { m.mon.alerts.push(al('a1', 'p1', 'cpu', 'Processeur au-dessus du seuil', 'low', { value: `${v.cpu} %`, series: [12, 18, 35, 92, 94, 96, 95, v.cpu], line: 90, unit: '%', max: 100, labels: ['08:00', '08:05', '08:10', '08:15', '08:20', '08:25', '08:30', '08:35'] })); } }), exs: [
    { id: 'sort', kind: 'sort', title: '🏷️ Range les exemples', cats: [{ id: 'm', label: 'Mesure' }, { id: 's', label: 'Seuil' }, { id: 'a', label: 'Alerte' }], items: [{ t: '12 Go libres en ce moment', cat: 'm', why: 'C’est ce qu’on relève.' }, { t: 'Mémoire utilisée : 61 %', cat: 'm', why: 'Un nombre relevé.' }, { t: 'Prévenir sous 10 %', cat: 's', why: 'Une limite choisie.' }, { t: 'Plus de 90 % pendant 15 min', cat: 's', why: 'La limite et la durée choisies.' }, { t: 'E-mail : « SRV-FIC01 hors ligne »', cat: 'a', why: 'Le message envoyé.' }] },
    { id: 'q', kind: 'ask', title: '🔎 Sur l’alerte', questions: [{ q: 'La valeur mesurée (en %) :', a: [String(v.cpu), `${v.cpu} %`, `${v.cpu}%`], ph: 'nombre', why: 'Ligne « Valeur mesurée ».' }, { q: 'Le seuil, la ligne rouge (en %) :', a: ['90', '90 %', '90%'], ph: 'nombre', why: 'La ligne pointillée rouge.' }] }] }); },
  objectives: [exObj('sort', 'Range les exemples.', 'Mesure = relevé · seuil = limite · alerte = message'), openNj(), openAl('Ouvre l’alerte « Processeur au-dessus du seuil ».', '📈 Supervision › Alertes › la ligne.', 'a1'), exObj('q', 'Relève la mesure et le seuil.', (v) => `${v.cpu} · 90`)],
  lesson: () => ['Mesure : ce qu’on relève.', 'Seuil : la limite choisie.', 'Alerte : la limite est dépassée.'], flemme: () => 'Mesure, seuil, alerte.',
});

const dispo = smission({
  id: 'sup-z0-dispo', zone: 0, n: 3, minutes: 11, title: '99 % : c’est bien ou pas ?', words: ['disponibilite'],
  variant: () => ({ ...v6(), min: pick([144, 216, 288]) }),
  ticket: (v) => tk(v, CAT, 'La disponibilité de SRV-FIC01', 'Un fournisseur promet « 99 % de disponibilité ». La direction trouve ça excellent. Calcule ce que ça représente sur 30 jours, puis calcule celle de notre SRV-FIC01.', 'Calculer une disponibilité.', 'La direction sait lire le chiffre.'),
  intro: () => '🧭 Disponibilité = temps en marche ÷ temps total. 30 jours = 720 heures = 43 200 minutes. 99 % veut dire 1 % d’arrêt : 7,2 heures par mois ! 99,9 % : 43 minutes. Chaque « 9 » en plus divise l’arrêt par 10. Les coupures prévues (maintenance) ne comptent pas, en général.',
  schema: () => flow([['99 %', '7,2 h', 'd’arrêt par mois'], ['99,9 %', '43 min', 'par mois'], ['99,99 %', '4 min', 'par mois']], -1),
  kid: () => 'La disponibilité est la part du temps où un service marche. 99 % semble très bien, mais cela fait plus de sept heures d’arrêt par mois. À 99,9 %, on descend à environ 43 minutes. Les arrêts prévus et annoncés sont en général comptés à part.',
  compare: () => [
    ['⏱️', 'Disponibilité', 'Temps de marche divisé par temps total.'],
    ['🔧', 'Maintenance prévue', 'Un arrêt annoncé d’avance.'],
    ['9️⃣', 'Un 9 de plus', 'Dix fois moins de temps d’arrêt, et un coût bien plus élevé.'],
  ],
  paths: () => paths('nj', ['📈 Supervision', 'Disponibilité', 'SRV-FIC01']),
  sim(v, S) { const p = Math.round((1 - v.min / 43200) * 1000) / 10; v.p = String(p).replace('.', ','); const a1 = v.min - 60;
    return supSim(S, { model: supModel(v, { setup: (m) => { m.mon.hidePct = true; m.mon.uptime.push({ name: 'SRV-DC01', days: 30, downs: [] }, { name: 'SRV-FIC01', days: 30, downs: [{ from: '03/12 09:10', to: '03/12 10:10', min: 60, why: 'Coupure de courant' }, { from: '15/12 14:00', to: `15/12 ${14 + Math.floor(a1 / 60)}:${String(a1 % 60).padStart(2, '0')}`, min: a1, why: 'Disque en panne' }] }); } }), exs: [
      { id: 'q1', kind: 'ask', title: '🧮 La promesse du fournisseur', questions: [{ q: '1 % de 720 heures = ? heures', a: ['7,2', '7.2', '7,2 h', '7.2 h', '7,2h'], ph: 'heures', why: '720 ÷ 100' }] },
      { id: 'q2', kind: 'ask', title: '📊 SRV-FIC01', questions: [{ q: 'Total des coupures (en minutes) :', a: [String(v.min), `${v.min} min`], ph: 'minutes', why: 'Additionne les deux durées.' }, { q: `Disponibilité : 100 − (minutes ÷ 43 200 × 100), arrondie au dixième :`, a: [v.p, String(p), `${v.p} %`, `${v.p}%`], ph: '99,x', why: `${v.p} %` }] }] }); },
  objectives: [exObj('q1', 'Calcule l’arrêt permis par « 99 % ».', '7,2 heures par mois'), openNj(), evt('Ouvre les coupures de SRV-FIC01.', '📈 Supervision › Disponibilité › SRV-FIC01.', 'mon-up-open', (e) => e.name === 'SRV-FIC01'), exObj('q2', 'Calcule sa disponibilité.', (v) => `${v.min} min · ${v.p} %`)],
  lesson: () => ['Temps en marche ÷ temps total.', '99 % = 7,2 h d’arrêt par mois.', 'Un 9 de plus = 10 fois moins.'], flemme: () => '99 % = environ 7 heures d’arrêt par mois.',
});

const comment = smission({
  id: 'sup-z0-comment', zone: 0, n: 4, minutes: 10, title: 'Agent, ping ou SNMP ?', words: ['agent', 'icmp', 'snmp'],
  ticket: () => tk(null, CAT, 'Comment surveiller chaque appareil ?', 'On veut surveiller les PC, l’imprimante, l’onduleur et un site web. Choisis la bonne méthode pour chacun, puis va voir la page des équipements sans agent.', 'Choisir la méthode de surveillance.', 'La liste est prête.'),
  intro: () => '🧭 Trois façons de demander « ça va ? ». L’agent : un petit programme installé sur le PC ou le serveur, il voit tout (disque, services). Le SNMP : on pose des questions à un appareil où on ne peut rien installer (imprimante, switch, onduleur). Le ping : on vérifie seulement qu’il répond, sans savoir s’il va bien.',
  schema: () => flow([['🧑‍⚕️', 'Agent', 'voit tout'], ['❓', 'SNMP', 'répond aux questions'], ['🏓', 'Ping', 'vivant ou pas']], -1),
  kid: () => 'Il y a trois façons de surveiller. L’agent est un programme installé sur la machine : il voit tout. Le SNMP est un langage pour interroger une imprimante ou un switch, où l’on ne peut rien installer. Le ping dit seulement si l’appareil répond : il peut répondre alors que le service est en panne.',
  compare: () => [
    ['⚙️', 'Agent', 'PC et serveurs : disque, services, mises à jour.'],
    ['📟', 'SNMP', 'Imprimantes, switchs, onduleurs : toner, ports, batterie.'],
    ['📡', 'Ping', 'Répond ou ne répond pas, rien d’autre.'],
  ],
  paths: () => paths('nj', ['📈 Supervision', 'Équipements réseau']),
  sim(v, S) { return supSim(S, { model: supModel(v), exs: [{ id: 'sort', kind: 'sort', title: '🔌 Quelle méthode ?', cats: [{ id: 'a', label: 'Agent' }, { id: 's', label: 'SNMP' }, { id: 'p', label: 'Ping' }], items: [{ t: 'Un PC Windows', cat: 'a', why: 'On peut y installer un programme.' }, { t: 'Un serveur Windows', cat: 'a', why: 'On veut ses services et ses disques.' }, { t: 'Le toner d’une imprimante', cat: 's', why: 'Pas de programme à installer : on l’interroge.' }, { t: 'La batterie d’un onduleur', cat: 's', why: 'On l’interroge par le réseau.' }, { t: 'Savoir si une adresse répond, rien de plus', cat: 'p', why: 'Le ping suffit.' }] }] }); },
  objectives: [exObj('sort', 'Choisis la méthode pour chacun.', 'PC, serveur = agent · imprimante, onduleur = SNMP · répond ? = ping'), openNj(), page('net', 'Équipements réseau')],
  lesson: () => ['Agent : PC et serveurs.', 'SNMP : imprimantes, switchs, onduleurs.', 'Ping : vivant ou pas, rien de plus.'], flemme: () => 'Agent si on peut installer, sinon SNMP, sinon ping.',
});

const deux = smission({
  id: 'sup-z0-deux', zone: 0, n: 5, minutes: 10, title: 'Deux consoles, deux métiers', words: ['supervision', 'latence'],
  ticket: () => tk(null, CAT, 'Où regarder ?', 'Tu as deux consoles : NinjaOne (les PC et serveurs) et UniFi (le réseau). Fais le tour des deux : relève le graphique d’Internet dans UniFi, puis les mesures de SRV-FIC01 dans NinjaOne.', 'Savoir quelle console regarder.', 'Tu sais où chercher.'),
  intro: () => '🧭 NinjaOne surveille l’intérieur des PC et serveurs : disque, processeur, services. UniFi surveille le chemin entre eux : Internet, passerelle, switchs, Wi-Fi. Quand « tout est lent », on regarde les deux : si Internet va bien et que le serveur est à 100 %, c’est le serveur.',
  schema: () => flow([['🖥', 'NinjaOne', 'les machines'], ['🌐', 'UniFi', 'le réseau'], ['🧩', 'Les deux', 'la vraie cause']], -1),
  kid: () => 'NinjaOne surveille les machines, UniFi surveille le réseau. « Internet est lent » peut venir des deux : un PC surchargé ou une ligne saturée. On regarde les deux consoles avant de conclure. Si une seule personne se plaint, on commence par son PC.',
  compare: () => [
    ['💻', 'NinjaOne', 'PC, serveurs, imprimantes : processeur, disque, services.'],
    ['📶', 'UniFi', 'Internet, switchs, bornes Wi-Fi.'],
    ['⏱️', 'Latence', 'Le temps d’aller-retour sur le réseau, en millisecondes.'],
  ],
  paths: () => paths(['uf', 'nj'], ['UniFi : Dashboard', 'NinjaOne : Appareils › SRV-FIC01 › Graphiques']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: (m) => { m.devices[7].metrics = [metric('Processeur', [4, 3, 5, 88, 97, 98, 96, 95]), metric('Mémoire', [41, 41, 42, 60, 66, 68, 67, 66])]; } }), uf: ufSup(), exs: [{ id: 'q', kind: 'choose', title: '🐢 « Les fichiers s’ouvrent lentement »', questions: [{ q: 'D’après les deux consoles, d’où vient la lenteur ?', options: [{ t: 'De SRV-FIC01 : son processeur est à plus de 90 %.', ok: true }, { t: 'D’Internet : il est très lent.', f: 'La courbe UniFi reste autour de 10 ms : très bien.' }, { t: 'De la mémoire du serveur.', f: 'Autour de 66 % : correct. Regarde le processeur.' }] }] }] }); },
  objectives: [openUf(), openNj('Puis '), evt('Ouvre la fiche de SRV-FIC01, onglet Graphiques.', 'Appareils › SRV-FIC01 › Graphiques.', 'nj-tab', (e) => e.id === 's2' && e.tab === 'graphs'), exObj('q', 'Trouve d’où vient la lenteur.', 'SRV-FIC01, processeur')],
  lesson: () => ['NinjaOne : les machines.', 'UniFi : le réseau.', 'Regarder les deux avant de conclure.'], flemme: () => 'Machine : NinjaOne. Réseau : UniFi.',
});

const boss = smission({
  id: 'sup-z0-boss', zone: 0, n: 6, minutes: 13, boss: true, title: '👑 Le premier matin', words: ['supervision', 'alerte', 'seuil'],
  ticket: (v) => tk(v, CAT, 'À toi la tour de contrôle', 'Sam est en congé : ce matin, c’est toi qui surveilles. Trois alertes t’attendent. Trouve la plus grave, ouvre-la, et dis dans quel ordre tu les traites.', 'Trouver la plus grave, ranger les trois.', 'La tour de contrôle est tenue.'),
  intro: () => '🧭 Boss ! Le matin : on ouvre les alertes, on commence par la plus grave (le plus de monde bloqué), pas par la première de la liste.',
  schema: () => flow([['📋', 'Lire tout', ''], ['🔴', 'La plus grave', 'd’abord'], ['🔢', 'L’ordre', '']], -1),
  kid: () => 'Le matin, on ouvre la liste des alertes et on les trie par gravité. On commence par ce qui bloque le plus de monde, pas par la plus ancienne. Une alerte critique sur un serveur passe avant dix alertes basses sur des PC.',
  compare: () => [
    ['🔴', 'Critique', 'Un service est arrêté pour beaucoup de monde.'],
    ['🔵', 'Basse', 'Pour information, peut attendre.'],
    ['📋', 'La liste', 'Triée par gravité, puis par nombre de personnes touchées.'],
  ],
  paths: () => paths('nj', ['📈 Supervision', 'Alertes', 'l’alerte critique']),
  sim(v, S) { const [a, b] = v.people; v.oa = `${a.host} : disque presque plein`; v.ob = `${b.host} : redémarrage en attente`;
    return supSim(S, { model: supModel(v, { setup: (m) => { const [p1, p2] = m.devices; p1.disks[0].free = 17; m.mon.alerts.push(al('a2', p2.id, 'reboot', 'Redémarrage en attente depuis 3 jours', 'low', { since: 'samedi 12:10' }), alDisk('a1', p1, { since: 'hier 16:40' }), alOff('a3', m.devices[7])); } }), exs: [{ id: 'q', kind: 'order', title: '🔢 L’ordre du matin', items: ['SRV-FIC01 : hors ligne', v.oa, v.ob] }] }); },
  objectives: [openNj(), openAl('Ouvre l’alerte la plus grave.', '📈 Supervision › Alertes › gravité Critique (SRV-FIC01).', 'a3'), exObj('q', 'Range les trois alertes.', 'Serveur hors ligne › disque › redémarrage')],
  lesson: () => ['Lire toute la liste.', 'La gravité avant l’heure.', 'Un serveur bloque tout le monde.'], flemme: () => 'La plus grave d’abord.',
});
export const SUP_Z0 = [pourquoi, mots, dispo, comment, deux, boss];
