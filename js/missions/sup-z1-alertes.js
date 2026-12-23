// Île Supervision · Zone 1 · Traiter une alerte dans NinjaOne : lire, prendre en charge, réparer (service, disque),
// faire un ticket, l'alerte qui revient, et le boss « lundi, 8 heures ».
import { pick, flow, exObj, smission, supSim, supModel, openNj, openAl, evt, state, tk, paths, al, alDisk, alSvc, alOff, metric, v6 } from './sup-common.js';
const CAT = 'Traiter une alerte';
const NET = 'Nettoyage disque (Temp, corbeille, DISM)';
const svcOk = (st, i, n) => st.B.devices[i].services.find((s) => s.name === n).status === 'Running';

const charge = smission({
  id: 'sup-z1-charge', zone: 1, n: 1, minutes: 9, title: '« Je m’en occupe »', words: ['priseencharge'],
  ticket: (v) => tk(v, CAT, 'Qui s’en occupe ?', `Hier, deux techniciens ont réparé le même PC sans le savoir. Aujourd’hui, une alerte est arrivée sur ${v.people[0].host}. Ouvre-la et montre à l’équipe que c’est toi qui t’en charges.`, 'Prendre une alerte en charge.', 'L’équipe sait que tu t’en occupes.'),
  intro: () => '🧭 Premier geste sur une alerte : « Prendre en charge ». Elle reste ouverte, mais tes collègues voient ton nom. Sans ça, deux personnes font le même travail, ou pire, chacun croit que l’autre s’en occupe.',
  schema: () => flow([['🔔', 'Nouvelle', 'personne'], ['👤', 'Prise en charge', 'ton nom'], ['✔', 'Fermée', 'réparée']], -1),
  kid: () => 'Prendre une alerte en charge, c’est indiquer dans l’outil qu’on s’en occupe. Les autres le voient et ne font pas le même travail. Si on oublie, deux techniciens réparent le même PC, ou chacun croit que l’autre le fait.',
  compare: () => [
    ['🙋', 'Prendre en charge', 'Un bouton sur l’alerte. Ton nom apparaît.'],
    ['⚠️', 'Sans le dire', 'Deux personnes agissent en même temps, parfois l’une contre l’autre.'],
    ['❓', 'Chacun croit', 'Personne n’agit, et l’alerte reste ouverte.'],
  ],
  paths: () => paths('nj', ['📈 Supervision', 'Alertes', 'l’alerte', '👤 Prendre en charge']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: (m) => { const [a, b] = m.devices; a.disks[0].free = 15; m.mon.alerts.push(alDisk('a1', a), al('a2', b.id, 'reboot', 'Redémarrage en attente depuis 3 jours', 'low', { state: 'ack', by: 'Nadia Colin' })); } }) }); },
  objectives: [openNj(), openAl((v) => `Ouvre l’alerte de ${v.people[0].host}.`, '📈 Supervision › Alertes › la ligne du PC.', 'a1'), evt('Prends-la en charge.', 'Bouton « 👤 Prendre en charge ».', 'mon-ack', (e) => e.id === 'a1')],
  lesson: () => ['Premier geste : prendre en charge.', 'L’équipe voit ton nom.', 'Pas de travail en double.'], flemme: () => 'D’abord prendre en charge, ensuite réparer.',
});

const service = smission({
  id: 'sup-z1-service', zone: 1, n: 2, minutes: 11, title: 'Un service s’est arrêté', words: ['alerte', 'serviceswin'],
  ticket: (v) => tk(v, CAT, 'Service arrêté', `Une alerte dit que le spouleur d’impression est arrêté sur ${v.people[0].host}. Prends l’alerte en charge, puis redémarre le service à distance, sans déranger la personne.`, 'Réparer depuis l’alerte.', 'La personne imprime de nouveau.'),
  intro: () => '🧭 L’alerte donne le nom de l’appareil : touche-le pour ouvrir sa fiche. Puis >_ Outils › Services › Démarrer. Quand la cause a disparu, l’alerte se ferme toute seule. Fermer l’alerte à la main ne répare rien.',
  schema: () => flow([['🔔', 'Alerte', 'lire'], ['🖥', 'La fiche', '>_ Outils'], ['▶', 'Démarrer', 'l’alerte se ferme']], -1),
  kid: () => 'L’alerte dit qu’un service Windows est arrêté. On redémarre le service, et l’alerte se ferme toute seule au contrôle suivant. La fermer à la main sans réparer cache seulement le problème. Si le service s’arrête encore, on cherche pourquoi.',
  compare: () => [
    ['⚙️', 'La cause', 'Le service arrêté.'],
    ['🔔', 'L’alerte', 'Le signal. Il disparaît quand la cause est réglée.'],
    ['⚠️', 'Fermer à la main', 'L’alerte disparaît, la panne reste.'],
  ],
  paths: () => paths('nj', ['📈 Supervision › Alertes › l’alerte', '👤 Prendre en charge', 'le nom du PC', '>_ Outils › Services', 'Spooler › Démarrer']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: (m) => { m.mon.alerts.push(alSvc('a1', m.devices[0], 'Spooler', 'Spouleur d’impression')); } }) }); },
  objectives: [openNj(), evt('Prends l’alerte en charge.', 'L’alerte › 👤 Prendre en charge.', 'mon-ack', (e) => e.id === 'a1'), state('Redémarre le service depuis la fiche du PC.', 'Nom du PC › >_ Outils › Services › Spooler › Démarrer.', (st) => svcOk(st, 0, 'Spooler'), 'Dans l’alerte, le nom du PC est un lien vers sa fiche.')],
  lesson: () => ['De l’alerte à la fiche en un clic.', 'Réparer la cause.', 'L’alerte se ferme toute seule.'], flemme: () => 'Réparer la cause, l’alerte se ferme seule.',
});

const disque = smission({
  id: 'sup-z1-disque', zone: 1, n: 3, minutes: 11, title: 'Le disque déborde', words: ['alerte', 'seuil'],
  variant: () => ({ ...v6(), free: pick([9, 12, 15]) }),
  ticket: (v) => tk(v, CAT, 'Disque presque plein', `${v.people[0].host} a presque rempli son disque. Relève combien il reste, lance le nettoyage à distance, puis vérifie que l’alerte s’est fermée.`, 'Nettoyer un disque depuis une alerte.', 'Le disque respire.'),
  intro: () => '🧭 Un disque plein bloque Windows : plus de mises à jour, plus d’enregistrement. Depuis la fiche : ▶ Exécuter › « Nettoyage disque » : il vide les fichiers temporaires et la corbeille. Ensuite, on revient aux alertes vérifier.',
  schema: () => flow([['📉', 'Presque plein', ''], ['🧹', 'Nettoyage', '▶ Exécuter'], ['✔', 'Vérifier', 'l’alerte fermée']], -1),
  kid: () => 'Un disque presque plein ralentit Windows et bloque les mises à jour. Avant d’en acheter un plus grand, on supprime ce qui ne sert à rien : fichiers temporaires, anciennes installations, corbeille. On vérifie ensuite l’espace libre. On ne supprime jamais les documents de la personne.',
  compare: () => [
    ['💽', 'Le disque', 'Sous 10 % libres, les problèmes commencent.'],
    ['🧹', 'Le nettoyage', 'Le script de NinjaOne ou le Nettoyage de disque de Windows.'],
    ['✔', 'Vérifier', 'L’espace libre est remonté, l’alerte se ferme.'],
  ],
  paths: () => paths('nj', ['l’alerte › le nom du PC', '▶ Exécuter › Nettoyage disque', '📈 Supervision › Alertes']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: (m) => { const d = m.devices[0]; d.disks[0].free = v.free; m.mon.alerts.push(alDisk('a1', d)); } }), exs: [{ id: 'q', kind: 'ask', title: '📏 La place', questions: [{ q: 'Combien de Go libres au départ ?', a: [String(v.free), `${v.free} go`], ph: 'Go', why: `${v.free} Go` }] }] }); },
  objectives: [openNj(), openAl('Ouvre l’alerte du disque.', '📈 Supervision › Alertes › Espace disque.', 'a1'), exObj('q', 'Relève la place restante.', (v) => `${v.free} Go`), evt('Lance le nettoyage sur ce PC.', `Le nom du PC › ▶ Exécuter › ${NET}.`, 'nj-script', (e) => e.id === 'p1' && e.ok && /Nettoyage/.test(e.name)), evt('Retourne voir les alertes : elle s’est fermée.', '📈 Supervision.', ['nj-page', 'mon-page'], (e) => e.page === 'mon' || e.tab === 'alerts')],
  lesson: () => ['Lire la mesure.', 'Nettoyer avant d’agrandir.', 'Toujours vérifier après.'], flemme: () => 'Nettoyer, puis vérifier l’espace libre.',
});

const ticket = smission({
  id: 'sup-z1-ticket', zone: 1, n: 4, minutes: 11, title: 'De l’alerte au ticket', words: ['alerte', 'sla'],
  ticket: () => tk(null, CAT, 'Garder une trace', 'Un disque de SRV-FIC01 annonce des erreurs : il faut commander une pièce, ça prendra deux jours. Prends l’alerte en charge, crée le ticket depuis l’alerte, puis passe-le « En attente prestataire ».', 'Créer un ticket depuis l’alerte.', 'Le suivi est écrit.'),
  intro: () => '🧭 Une alerte réparée en 2 minutes n’a pas besoin de ticket. Mais si ça dure (pièce à commander, prestataire), il faut un ticket : il garde l’histoire, le délai et le responsable. Depuis l’alerte, le ticket est déjà rempli.',
  schema: () => flow([['🔔', 'Alerte', 'ce qui arrive'], ['🎫', 'Ticket', 'ce qu’on fait'], ['⏳', 'En attente', 'le prestataire']], -1),
  kid: () => 'Certaines alertes demandent plusieurs jours : une pièce à commander, un prestataire à attendre. On crée alors un ticket depuis l’alerte. Il garde l’historique et montre où on en est. Sans ticket, l’équipe oublie pourquoi l’alerte est toujours ouverte.',
  compare: () => [
    ['🔔', 'Alerte', 'Le signal automatique.'],
    ['🎫', 'Ticket', 'Le suivi : qui, quoi, depuis quand.'],
    ['⏳', 'En attente', 'Statut quand on dépend de quelqu’un d’autre.'],
  ],
  paths: () => paths('nj', ['l’alerte de SRV-FIC01', '👤 Prendre en charge', '🎫 Créer un ticket', 'Gestion des tickets › le ticket › Statut']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: (m) => { m.mon.alerts.push(al('a1', 's2', 'event', 'Erreurs sur le disque D: (évènement 7)', 'high', { value: '14 erreurs en 24 h', count: 14, cause: 'Un disque qui fait des erreurs va lâcher : on le remplace avant.' })); } }) }); },
  objectives: [openNj(), evt('Prends l’alerte de SRV-FIC01 en charge.', 'L’alerte › 👤 Prendre en charge.', 'mon-ack', (e) => e.id === 'a1'), evt('Crée le ticket depuis l’alerte.', 'Bouton « 🎫 Créer un ticket ».', 'mon-to-ticket', (e) => e.id === 'a1'), evt('Passe le ticket « En attente prestataire ».', 'Gestion des tickets › le ticket › Statut › Enregistrer.', 'nj-ticket-saved', (e) => e.status === 'En attente prestataire')],
  lesson: () => ['Ça dure : un ticket.', 'Créé depuis l’alerte, déjà rempli.', 'Un statut qui dit la vérité.'], flemme: () => 'Travail long = ticket créé depuis l’alerte.',
});

const revient = smission({
  id: 'sup-z1-revient', zone: 1, n: 5, minutes: 11, title: 'L’alerte qui revient toujours', words: ['alerte', 'causeracine'],
  variant: () => ({ ...v6(), n: pick([9, 11, 14]) }),
  ticket: (v) => tk(v, CAT, 'Encore elle !', 'L’alerte « Processeur » de SRV-FIC01 est fermée chaque matin par un collègue, et elle revient chaque jour. Regarde combien de fois elle s’est déclenchée et à quelle heure elle monte, trouve la cause, puis ouvre un ticket.', 'Chercher la cause, pas l’alerte.', 'La vraie cause est trouvée.'),
  intro: () => '🧭 Une alerte qui revient n’est pas « encore cette alerte » : c’est une cause jamais réparée. On regarde le nombre de déclenchements, l’heure sur la courbe, et on cherche ce qui tourne à cette heure-là.',
  schema: () => flow([['🔁', 'Elle revient', ''], ['🕐', 'À quelle heure ?', 'la courbe'], ['🎯', 'La cause', '']], -1),
  kid: () => 'Une alerte qui revient chaque jour à la même heure a une cause précise. La fermer chaque matin ne sert à rien. On regarde l’historique, on note l’heure, et on cherche ce qui se passe à ce moment : une sauvegarde, une tâche programmée. Puis on corrige la cause.',
  compare: () => [
    ['❌', 'Fermer l’alerte', 'Elle reviendra demain.'],
    ['🔎', 'La cause', 'Ce qui la déclenche à chaque fois.'],
    ['🕐', 'L’heure', 'Le meilleur indice : on la compare aux tâches planifiées.'],
  ],
  paths: () => paths('nj', ['📈 Supervision › Alertes', 'l’alerte de SRV-FIC01', '🎫 Créer un ticket']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: (m) => { const s = [6, 5, 7, 9, 98, 97, 24, 8]; m.devices[7].metrics = [metric('Processeur', s, { line: 90 })]; m.mon.alerts.push(al('a1', 's2', 'cpu', 'Processeur au-dessus de 90 %', 'mid', { value: '98 %', count: v.n, series: s, line: 90, unit: '%', max: 100, labels: ['00 h', '03 h', '06 h', '09 h', '12 h', '15 h', '18 h', '21 h'], cause: 'Processus en tête : « Analyse antivirus complète », planifiée tous les jours à 12 h.' })); } }), exs: [{ id: 'q', kind: 'ask', title: '🔁 L’enquête', questions: [{ q: 'Nombre de déclenchements en 24 h :', a: [String(v.n)], ph: 'nombre', why: 'Ligne « Déclenchements ».' }, { q: 'À quelle heure la courbe monte-t-elle au-dessus du seuil ?', a: ['12', '12 h', '12h', '12:00', '12h00', 'midi'], ph: 'heure', why: '12 h' }] },
    { id: 'c', kind: 'choose', title: '🎯 Que faire ?', questions: [{ q: 'L’analyse antivirus complète du serveur tourne à midi. La bonne réparation :', options: [{ t: 'La déplacer la nuit.', ok: true }, { t: 'Désactiver l’antivirus du serveur.', f: 'Jamais : le serveur serait sans protection.' }, { t: 'Continuer à fermer l’alerte.', f: 'L’alerte disparaît, la cause reste.' }] }] }] }); },
  objectives: [openNj(), openAl('Ouvre l’alerte de SRV-FIC01.', '📈 Supervision › Alertes › SRV-FIC01.', 'a1'), exObj('q', 'Mène l’enquête.', (v) => `${v.n} fois · 12 h`), exObj('c', 'Choisis la vraie réparation.', 'Analyse déplacée la nuit'), evt('Ouvre un ticket depuis l’alerte.', '🎫 Créer un ticket.', 'mon-to-ticket', (e) => e.id === 'a1')],
  lesson: () => ['Elle revient = cause jamais réparée.', 'L’heure donne la piste.', 'Un ticket pour le vrai travail.'], flemme: () => 'Même heure chaque jour = chercher la tâche planifiée.',
});

const boss = smission({
  id: 'sup-z1-boss', zone: 1, n: 6, minutes: 15, boss: true, title: '👑 Lundi, 8 heures', words: ['alerte', 'priseencharge'],
  ticket: (v) => tk(v, CAT, 'Trois alertes d’un coup', `Lundi matin. SRV-FIC01 ne partage plus les fichiers (tout le monde est bloqué), ${v.people[0].host} n’imprime plus, et ${v.people[1].host} a son disque presque plein. Traite-les dans le bon ordre : le serveur d’abord.`, 'Trois réparations, le serveur en premier.', 'Tout le monde travaille.'),
  intro: () => '🧭 Boss ! Le serveur d’abord : c’est lui qui bloque tout le monde. Ensuite le PC qui n’imprime plus, puis le disque.',
  schema: () => flow([['📁', 'SRV-FIC01', 'tout le monde'], ['🖨️', 'Spouleur', '1 personne'], ['💽', 'Disque', 'pas encore bloqué']], -1),
  kid: () => 'Plusieurs alertes arrivent en même temps. On traite d’abord le serveur, car il bloque tout le monde, puis le service d’un seul PC, puis le disque qui se remplit. On prend chaque alerte en charge avant d’agir, pour que l’équipe suive.',
  compare: () => [
    ['🔴', 'Le serveur', 'Tout le monde est bloqué.'],
    ['🟠', 'Le spouleur', 'Le service d’impression : une personne ne peut plus imprimer.'],
    ['🔵', 'Le disque', 'Pas encore de panne : en dernier.'],
  ],
  paths: () => paths('nj', ['SRV-FIC01 › Outils › Services › LanmanServer', 'le PC › Services › Spooler', 'l’autre PC › Exécuter › Nettoyage disque']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: (m) => { const [a, b] = m.devices; b.disks[0].free = 13; m.mon.alerts.push(alDisk('a3', b), alSvc('a2', a, 'Spooler', 'Spouleur d’impression', 'mid'), alSvc('a1', m.devices[7], 'LanmanServer', 'Serveur (partages de fichiers)', 'crit')); } }) }); },
  objectives: [openNj(), state('Remets en route le partage de fichiers de SRV-FIC01.', 'SRV-FIC01 › >_ Outils › Services › LanmanServer › Démarrer.', (st) => svcOk(st, 7, 'LanmanServer'), 'L’alerte critique d’abord. Le service s’appelle LanmanServer.'), state((v) => `Relance le spouleur de ${v.people[0].host}.`, '>_ Outils › Services › Spooler › Démarrer.', (st) => svcOk(st, 0, 'Spooler')), state((v) => `Nettoie le disque de ${v.people[1].host}.`, `▶ Exécuter › ${NET}.`, (st) => st.B.devices[1].disks[0].free > 30)],
  lesson: () => ['Le plus de monde bloqué d’abord.', 'Une réparation à la fois.', 'Les alertes se ferment seules.'], flemme: () => 'Combien de personnes sont bloquées ?',
});
export const SUP_Z1 = [charge, service, disque, ticket, revient, boss];
