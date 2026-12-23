// Île Supervision · Zone 8 · L'astreinte : qui est de garde, qui prévenir et comment, l'escalade, l'appel de nuit,
// le compte rendu, et le boss final « la nuit du réveillon ».
import { pick, flow, exObj, smission, supSim, supModel, ufSup, openNj, openUf, openAl, page, evt, state, tk, paths, CH, TEAM, SAM, alSvc, alOff, al, v6 } from './sup-common.js';
const CAT = 'Astreinte';
const up = (st, i, n) => st.B.devices[i].services.find((s) => s.name === n).status === 'Running';

const planning = smission({
  id: 'sup-z8-planning', zone: 8, n: 1, minutes: 10, title: 'Qui est de garde ?', words: ['astreinte'],
  variant: () => { const o = pick([[TEAM[2], TEAM[3], TEAM[1]], [TEAM[3], TEAM[1], TEAM[2]]]); return { ...v6(), o }; },
  ticket: (v) => tk(v, CAT, 'Le planning de janvier', `Mets à jour le planning d’astreinte : du 28/12 au 03/01, ${v.o[0]} ; du 04/01 au 10/01, ${v.o[1]} ; du 11/01 au 17/01, ${v.o[2]}.`, 'Remplir le planning d’astreinte.', 'Chacun sait quand il est de garde.'),
  intro: () => '🧭 L’astreinte : une personne reste joignable le soir et le week-end, chez elle, et n’intervient que si c’est grave. Chacun son tour, une semaine à la fois. Le planning est écrit à l’avance, et l’outil appelle la bonne personne.',
  schema: () => flow([['📅', 'Le planning', ''], ['📱', 'Joignable', 'chez soi'], ['🔁', 'Chacun son tour', '']], -1),
  kid: () => 'L’astreinte, c’est une personne joignable le soir et le week-end pour les pannes graves. L’équipe tourne chaque semaine. Le planning doit être rempli dans l’outil : c’est lui qui décide qui reçoit l’appel. Une semaine vide, et personne n’est prévenu.',
  compare: () => [
    ['📱', 'L’astreinte', 'Être joignable et pouvoir intervenir.'],
    ['🔁', 'Le tour', 'Une personne différente chaque semaine.'],
    ['📋', 'Le planning', 'Vérifié à l’avance, surtout pendant les congés.'],
  ],
  paths: () => paths('nj', ['📈 Supervision', 'Notifications et astreinte', 'Planning d’astreinte', 'Enregistrer le planning']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: (m) => { m.mon.week.forEach((w) => { w.who = TEAM[0]; }); } }) }); },
  objectives: [openNj(), page('oncall', 'Notifications et astreinte'), evt('Remplis les trois semaines et enregistre.', 'Une personne par semaine › Enregistrer le planning.', 'mon-week-save', (e, v) => e.week.every((w, i) => w.who === v.o[i]), 'Relis le ticket : trois semaines, trois noms.')],
  lesson: () => ['Joignable, pas au bureau.', 'Chacun son tour.', 'Écrit à l’avance.'], flemme: () => 'Une personne par semaine, planning sans trou.',
});

const canaux = smission({
  id: 'sup-z8-canaux', zone: 8, n: 2, minutes: 11, title: 'Réveiller, ou laisser un mot', words: ['canal', 'gravite', 'astreinte'],
  ticket: () => tk(null, CAT, 'Qui prévenir la nuit ?', 'En ce moment, la nuit, une alerte critique part… par e-mail. Personne ne lit ses e-mails à 3 h ! Règle la nuit : critique = SMS + appel ; haute = e-mail équipe ; moyenne et basse = tableau de bord.', 'Régler les canaux de nuit.', 'Seule une panne critique réveille.'),
  intro: () => '🧭 Le jour, l’équipe est là : Teams suffit. La nuit, une seule question : est-ce que ça peut attendre 8 h ? Si oui, un e-mail suffit. Si non, on appelle.',
  schema: () => flow([['🌞', 'Jour', 'Teams, e-mail'], ['🌙', 'Nuit, critique', 'SMS + appel'], ['🌙', 'Nuit, le reste', 'attend 8 h']], -1),
  kid: () => 'La nuit, seule une panne critique doit faire sonner un téléphone. Le reste part par e-mail ou reste affiché pour le lendemain. Si tout sonne, la personne d’astreinte dort mal et finit par couper le son. Elle ratera alors la vraie panne.',
  compare: () => [
    ['🔴', 'Critique', 'SMS ou appel, à toute heure.'],
    ['📧', 'Le reste', 'E-mail ou Teams, lu le matin.'],
    ['📊', 'Tableau de bord', 'Pour les informations sans urgence.'],
  ],
  paths: () => paths('nj', ['📈 Supervision', 'Notifications et astreinte', 'colonne « Nuit et week-end »', 'Enregistrer les notifications']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: (m) => { Object.values(m.mon.routes).forEach((r) => { r.night = CH[1]; }); } }) }); },
  objectives: [openNj(), page('oncall', 'Notifications et astreinte'), evt('Règle la colonne « Nuit et week-end ».', `Critique : ${CH[3]} · Haute : ${CH[1]} · Moyenne et Basse : ${CH[0]}.`, 'mon-route-save', (e) => e.routes.crit.night === CH[3] && e.routes.high.night === CH[1] && e.routes.mid.night === CH[0] && e.routes.low.night === CH[0], 'La colonne de droite. Quatre lignes à vérifier.')],
  lesson: () => ['Ça peut attendre 8 h ?', 'Critique : on appelle.', 'Le reste : on note.'], flemme: () => 'Critique : appel. Le reste : demain.',
});

const escalade = smission({
  id: 'sup-z8-escalade', zone: 8, n: 3, minutes: 11, title: 'Et si personne ne répond ?', words: ['escalade', 'astreinte'],
  ticket: () => tk(null, CAT, 'Le téléphone était sur silencieux', `La semaine dernière, la personne de garde dormait et n’a rien entendu. Le serveur est resté éteint 5 heures. Règle l’escalade : sans réponse après 15 minutes, l’outil appelle ${SAM}.`, 'Régler l’escalade d’astreinte.', 'Il y a toujours quelqu’un.'),
  intro: () => '🧭 L’escalade : si la première personne ne prend pas l’alerte en charge à temps, on appelle la suivante. 15 minutes laissent le temps de se réveiller. Prendre en charge arrête l’escalade : c’est pour ça que c’est le premier geste.',
  schema: () => flow([['📱', 'De garde', '0 min'], ['⏳', 'Pas de réponse', '15 min'], ['📱', SAM, 'le suivant']], -1),
  kid: () => 'L’escalade prévient une deuxième personne si la première ne prend pas l’alerte en charge à temps. On fixe un délai, souvent 15 minutes. Dès que quelqu’un prend l’alerte en charge, les appels s’arrêtent. Sans escalade, un téléphone déchargé suffit à rater une panne grave.',
  compare: () => [
    ['1️⃣', 'La première personne', 'Celle qui est d’astreinte.'],
    ['2️⃣', 'L’escalade', 'La suivante, après 15 minutes sans réponse.'],
    ['✋', 'Prendre en charge', 'Arrête les appels suivants.'],
  ],
  paths: () => paths('nj', ['📈 Supervision', 'Notifications et astreinte', 'Sans réponse après : 15 min', `Escalader vers : ${SAM}`]),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: (m) => { m.mon.esc = { after: 60, to: TEAM[0] }; } }), exs: [{ id: 'q', kind: 'choose', title: '✋ Arrêter l’escalade', questions: [{ q: 'Tu es de garde, ton téléphone sonne à 3 h. Premier geste pour que Sam ne soit pas réveillé aussi :', options: [{ t: 'Prendre l’alerte en charge.', ok: true }, { t: 'Réparer d’abord, prévenir ensuite.', f: 'Au bout de 15 minutes, Sam sera appelé pour rien.' }] }] }] }); },
  objectives: [exObj('q', 'Le premier geste, à 3 h ?', 'Prendre en charge'), openNj(), page('oncall', 'Notifications et astreinte'), evt(`Escalade après 15 minutes vers ${SAM}.`, `15 min › ${SAM} › Enregistrer les notifications.`, 'mon-route-save', (e) => e.esc.after === 15 && e.esc.to === SAM)],
  lesson: () => ['Pas de réponse : le suivant.', 'Prendre en charge arrête l’escalade.', 'Il y a toujours quelqu’un.'], flemme: () => '15 minutes sans réponse : personne suivante.',
});

const nuit = smission({
  id: 'sup-z8-nuit', zone: 8, n: 4, minutes: 13, title: '3 h 12, le téléphone sonne', words: ['astreinte', 'priseencharge'],
  ticket: () => tk(null, CAT, 'SMS : SRV-DC01, service DNS arrêté', 'Il est 3 h 12, tu es de garde. Sans DNS, personne ne pourra se connecter à 8 h. Prends en charge, répare, vérifie que l’alerte est fermée, puis garde une trace : crée un ticket.', 'Une intervention de nuit complète.', 'Tu peux te rendormir.'),
  intro: () => '🧭 La nuit, on fait simple : prendre en charge, remettre en marche, vérifier, noter. On ne cherche pas la cause profonde à 3 h du matin, on n’essaie rien de risqué : le reste attend le matin, à tête reposée.',
  schema: () => flow([['👤', 'Prendre', ''], ['▶', 'Relancer', ''], ['✔', 'Vérifier', ''], ['📝', 'Noter', '']], -1),
  kid: () => 'La nuit, le but est de remettre le service en marche, pas de tout réparer. On fait le geste le plus simple et le moins risqué, on vérifie, on note. La cause se cherche le matin, reposé et à plusieurs. Un gros changement à 3 h peut aggraver la panne.',
  compare: () => [
    ['🌙', 'La nuit', 'Rétablir le service, sans risque.'],
    ['🔧', 'Le matin', 'Chercher et corriger la cause.'],
    ['📝', 'Le ticket', 'Ce qui a été fait, avec les heures.'],
  ],
  paths: () => paths('nj', ['📈 Supervision › Alertes › SRV-DC01', '👤 Prendre en charge · 🎫 Créer un ticket', '>_ Outils › Services › DNS › Démarrer']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: (m) => { m.mon.alerts.push(alSvc('a1', m.devices[6], 'DNS', 'Serveur DNS', 'crit', { since: 'aujourd’hui 03:09' })); } }), exs: [{ id: 'q', kind: 'choose', title: '🌙 À 3 h 30', questions: [{ q: 'Le service est reparti. Tu ne sais pas pourquoi il s’est arrêté. Tu…', options: [{ t: 'Notes tout, et tu chercheras la cause demain matin.', ok: true }, { t: 'Réinstalles le serveur tout de suite, seul.', f: 'Fatigué et seul, c’est le meilleur moyen de tout casser.' }] }] }] }); },
  objectives: [openNj(), evt('Prends l’alerte en charge.', 'L’alerte de SRV-DC01 › 👤 Prendre en charge.', 'mon-ack', (e) => e.id === 'a1'), evt('Crée le ticket, pour la trace.', '🎫 Créer un ticket.', 'mon-to-ticket', (e) => e.id === 'a1', 'Dans l’alerte, avant de réparer : le bouton 🎫.'), state('Relance le service DNS de SRV-DC01.', 'SRV-DC01 › >_ Outils › Services › DNS › Démarrer.', (st) => up(st, 6, 'DNS')), exObj('q', 'Que fais-tu ensuite ?', 'Noter, chercher demain')],
  lesson: () => ['Prendre, relancer, vérifier, noter.', 'Rien de risqué la nuit.', 'La cause : demain.'], flemme: () => 'Rétablir, vérifier, noter. La cause attend le matin.',
});

const rendu = smission({
  id: 'sup-z8-rendu', zone: 8, n: 5, minutes: 12, title: 'Raconter la nuit au matin', words: ['postmortem', 'astreinte'],
  variant: () => ({ ...v6(), end: pick(['03:24', '03:31', '03:38']) }),
  ticket: (v) => tk(v, CAT, 'Le compte rendu', `Cette nuit : alerte à 03:09, prise en charge à 03:14, réparée à ${v.end}. Écris le compte rendu : calcule la durée de la panne, range les parties, puis note-le dans le ticket en commentaire privé.`, 'Écrire un compte rendu d’incident.', 'L’équipe du matin sait tout.'),
  intro: () => '🧭 Le compte rendu : ce qui s’est passé, combien de temps, ce qu’on a fait, la cause, et ce qu’on change pour que ça n’arrive plus. On ne cherche pas un coupable : on cherche ce qui améliore le système.',
  schema: () => flow([['🕐', 'Les faits', ''], ['🔧', 'Ce qu’on a fait', ''], ['🎯', 'La cause', ''], ['🛡️', 'La suite', '']], -1),
  kid: () => 'Le matin, on raconte la nuit à l’équipe en trois points : les faits avec les heures, ce qu’on a fait, ce qu’il reste à faire. On ne garde rien pour soi. Sans ce compte rendu, la même panne revient et on recommence de zéro.',
  compare: () => [
    ['🕐', 'Les faits', '« 3 h 12 : partage de fichiers arrêté. »'],
    ['🔧', 'L’action', '« Service redémarré à 3 h 20. »'],
    ['➡️', 'La suite', '« Chercher pourquoi il s’est arrêté. »'],
  ],
  paths: () => paths('nj', ['Gestion des tickets', 'le ticket SRV-DC01', 'commentaire 🔒 Privé', 'Enregistrer']),
  sim(v, S) { v.d = +v.end.slice(3) - 9; return supSim(S, { model: supModel(v, { setup: (m) => { m.tickets.push({ id: 1207, subject: 'SRV-DC01 - Service « Serveur DNS » arrêté', org: 'ent', location: 'Siège', requester: '', device: 's1', type: 'PROBLEM', priority: 'Critique', status: 'En cours', desc: 'Service DNS arrêté pendant la nuit.', notes: [], assignee: 'Alex Dumont' }); } }), exs: [{ id: 'q', kind: 'ask', title: '⏱️ La durée', questions: [{ q: `De 03:09 à ${v.end}, combien de minutes ?`, a: [String(v.d), `${v.d} min`, `${v.d} minutes`], ph: 'minutes', why: `${v.d} min` }] }, { id: 'o', kind: 'order', title: '📝 Les parties du compte rendu', items: ['Ce qui s’est passé, et l’heure', 'Ce qu’on a fait pour réparer', 'La cause trouvée', 'Ce qu’on change pour la suite'] }] }); },
  objectives: [exObj('q', 'Calcule la durée de la panne.', (v) => `${v.d} minutes`), exObj('o', 'Range les parties.', 'Faits › action › cause › suite'), openNj(), evt('Écris le compte rendu dans le ticket, avec la durée (privé).', (v) => `Gestion des tickets › #1207 › commentaire privé, ex. « Panne DNS de ${v.d} min, service relancé. »`, 'nj-comment', (e, v) => e.priv && e.text.includes(String(v.d)), 'Le commentaire privé doit contenir la durée en minutes.')],
  lesson: () => ['Faits, action, cause, suite.', 'Une durée, pas « un moment ».', 'Pas de coupable.'], flemme: () => 'Faits, action, suite.',
});

const boss = smission({
  id: 'sup-z8-boss', zone: 8, n: 6, minutes: 20, boss: true, title: '👑 La nuit du réveillon', words: ['astreinte', 'correlation', 'priseencharge'],
  variant: () => ({ ...v6(), p: pick([14, 16, 20]) }),
  ticket: (v) => tk(v, CAT, '31 décembre, 23 h 40', 'Tu es de garde, et trois alertes arrivent : SRV-FIC01 (partage arrêté), un disque de PC presque plein, un redémarrage en attente. Prends la seule qui ne peut pas attendre, et répare-la. Puis lis dans UniFi ce qui s’est passé à 23 h 38, et raconte.', 'Trier, réparer, comprendre, raconter.', 'Bonne année ! Tu tiens la tour de contrôle.'),
  intro: () => '🧭 Boss final de l’archipel ! Trier (qu’est-ce qui ne peut pas attendre ?), prendre en charge, réparer, comprendre avec le journal, raconter. Tout ce que tu as appris tient dans cette nuit.',
  schema: () => flow([['🚦', 'Trier', ''], ['👤', 'Prendre', ''], ['🔧', 'Réparer', ''], ['📜', 'Comprendre', ''], ['📝', 'Raconter', '']], -1),
  kid: () => 'Une nuit d’astreinte complète : prendre l’alerte en charge, rétablir le service, lire le journal, puis rédiger le compte rendu. L’ordre compte. On prend en charge avant tout, sinon un collègue est réveillé pour rien.',
  compare: () => [
    ['🔧', 'Réparer', 'Remettre le service en marche.'],
    ['📜', 'Le journal', 'Trouver l’heure et l’erreur.'],
    ['📝', 'Raconter', 'Faits, action, suite.'],
  ],
  paths: () => paths(['nj', 'uf'], ['NinjaOne : l’alerte critique › Prendre en charge › Outils › Services', 'UniFi : Insights › 23 h 38']),
  sim(v, S) { const u = ufSup({ setup: (m) => { m.mon.log = [{ t: '31/12 23:39', cat: 'Devices', sev: 'Medium', src: 'SW-Bureau', msg: `Port ${v.p} link up.`, more: 'Le serveur est de nouveau branché.' }, { t: '31/12 23:38', cat: 'Devices', sev: 'High', src: 'SW-Bureau', msg: `Port ${v.p} link down (SRV-FIC01).`, more: 'Micro-coupure : le câble du serveur bouge. Le service de partage n’a pas supporté la coupure.' }, { t: '31/12 21:02', cat: 'Clients', sev: 'Low', src: 'TEL-ACCUEIL', msg: 'Client connected.' }, { t: '31/12 20:15', cat: 'Internet', sev: 'Low', src: 'UCG-Bureau', msg: 'Speed test completed.' }]; } });
    return supSim(S, { uf: u, model: supModel(v, { setup: (m) => { const d = m.devices[0]; d.disks[0].free = 19; m.mon.alerts.push(al('b1', 'p2', 'reboot', 'Redémarrage en attente depuis 3 jours', 'low', { since: 'mardi 12:10' }), { ...al('b2', 'p1', 'disk', 'Espace disque faible sur C:', 'mid', { value: '19 Go libres sur 237 Go', since: 'aujourd’hui 18:20' }) }, alSvc('a1', m.devices[7], 'LanmanServer', 'Serveur (partages de fichiers)', 'crit', { since: 'aujourd’hui 23:38' })); } }), exs: [{ id: 'q', kind: 'ask', title: '📜 La cause', questions: [{ q: 'Quel port du switch a perdu le lien à 23 h 38 ?', a: [String(v.p), `port ${v.p}`], ph: 'numéro', why: `Port ${v.p}` }] }, { id: 'c', kind: 'choose', title: '📝 Ce que tu écris pour demain', questions: [{ q: 'La bonne phrase :', options: [{ t: '« 23 h 38 : le câble de SRV-FIC01 a coupé, le partage s’est arrêté. Relancé. À faire : changer le câble. »', ok: true }, { t: '« Problème de serveur, réglé. »', f: 'Demain, personne ne saura qu’il faut changer le câble.' }] }] }] }); },
  objectives: [openNj(), evt('Prends en charge l’alerte qui ne peut pas attendre.', 'SRV-FIC01, gravité Critique › 👤 Prendre en charge.', 'mon-ack', (e) => e.id === 'a1', 'Les deux autres peuvent attendre 8 h.'), state('Remets le partage en route.', 'SRV-FIC01 › >_ Outils › Services › LanmanServer › Démarrer.', (st) => up(st, 7, 'LanmanServer')), openUf('Puis '), evt('Ouvre dans le journal la ligne de 23:38.', 'Insights : System Log › 31/12 23:38.', 'uf-log-open', (e) => /link down/.test(e.msg)), exObj('q', 'Trouve le port.', (v) => `Port ${v.p}`), exObj('c', 'Écris la trace pour demain.', 'Les faits, l’action, la suite')],
  lesson: () => ['Trier, prendre, réparer.', 'Comprendre avec le journal.', 'Raconter pour demain.'], flemme: () => 'Prendre en charge, rétablir, lire, raconter.',
});
export const SUP_Z8 = [planning, canaux, escalade, nuit, rendu, boss];
