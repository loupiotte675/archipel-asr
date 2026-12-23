// Île Supervision · Zone 3 · Trop d'alertes : la fatigue, le mode maintenance, la sourdine avec une raison,
// le seuil mal choisi, la fausse alerte « hors ligne », et le boss « 214 alertes ».
import { pick, flow, exObj, smission, supSim, supModel, openNj, openAl, evt, state, tk, paths, al, alDisk, alSvc, alOff, metric, CH, v6 } from './sup-common.js';
const CAT = 'Trop d’alertes';
const SRV = 'Serveurs - Standard', PC = 'Postes - Standard';

const fatigue = smission({
  id: 'sup-z3-fatigue', zone: 3, n: 1, minutes: 9, title: 'Le garçon qui criait au loup', words: ['fatiguealerte', 'faussealerte'],
  variant: () => ({ ...v6(), n: pick([180, 200, 240]) }),
  ticket: (v) => tk(v, CAT, 'Plus personne ne lit les alertes', `L’équipe reçoit ${v.n} alertes par jour. Hier, la vraie panne du serveur était au milieu, et personne ne l’a vue. Explique ce qui se passe, puis filtre la liste pour ne voir que les critiques.`, 'Comprendre la fatigue d’alerte, filtrer.', 'La vraie panne est visible.'),
  intro: () => '🧭 Trop d’alertes, c’est comme pas d’alerte : on ne les lit plus. C’est la fatigue d’alerte. La règle : chaque alerte doit demander une action. Si on ne fait jamais rien quand elle arrive, il faut la régler ou la supprimer.',
  schema: () => flow([['🔔🔔🔔', 'Trop', ''], ['🙈', 'On n’écoute plus', ''], ['💥', 'La vraie panne', 'ratée']], -1),
  kid: () => 'Trop d’alertes inutiles, et l’équipe ne les lit plus : on appelle cela la fatigue d’alerte. Le jour d’une vraie panne, elle passe inaperçue au milieu des autres. Chaque alerte doit demander une action. Sinon, on corrige sa condition ou on la supprime.',
  compare: () => [
    ['🔕', 'La fausse alerte', 'Elle ne demande rien à faire.'],
    ['🔴', 'La vraie panne', 'Perdue dans la liste.'],
    ['😴', 'La fatigue', 'On ferme les alertes sans les lire.'],
  ],
  paths: () => paths('nj', ['📈 Supervision › Alertes', 'le filtre › Gravité : Critique']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: (m) => { m.devices.slice(0, 6).forEach((d, i) => m.mon.alerts.push(al(`b${i}`, d.id, 'cpu', 'Processeur au-dessus de 90 %', 'low', { count: 30 + i }), al(`c${i}`, d.id, 'info', 'Mise à jour installée', 'low'))); m.mon.alerts.splice(7, 0, alOff('a1', m.devices[7])); } }), exs: [{ id: 'q', kind: 'choose', title: '🐺 La règle', questions: [{ q: 'Une alerte arrive 30 fois par jour, et on ne fait jamais rien. Que faire ?', options: [{ t: 'La régler mieux, ou la supprimer.', ok: true }, { t: 'La laisser, on ne sait jamais.', f: 'Elle cache les vraies pannes.' }, { t: 'La passer en critique pour qu’on la lise.', f: 'Encore plus de bruit : pire !' }] }] }] }); },
  objectives: [exObj('q', 'Que faire d’une alerte inutile ?', 'La régler ou la supprimer'), openNj(), evt('Filtre : seulement les alertes critiques.', '📈 Supervision › Alertes › le filtre › Gravité : Critique.', 'mon-filter', (e) => e.show === 'crit', 'La liste déroulante au-dessus du tableau.'), openAl('Ouvre la vraie panne.', 'La seule ligne restante : SRV-FIC01.', 'a1')],
  lesson: () => ['Trop d’alertes = aucune alerte.', 'Une alerte = une action.', 'Filtrer par gravité.'], flemme: () => 'Une alerte = une action à faire.',
});

const maint = smission({
  id: 'sup-z3-maint', zone: 3, n: 2, minutes: 10, title: 'Travaux en cours', words: ['modemaintenance', 'fenetremaint'],
  ticket: () => tk(null, CAT, 'Mise à jour de SRV-DC01', 'Tu vas redémarrer SRV-DC01 pour ses mises à jour. Sans précaution, l’astreinte recevra « serveur hors ligne ». Active le mode maintenance, redémarre, attends son retour, puis RETIRE le mode maintenance.', 'Couper les alertes pendant les travaux.', 'Mis à jour, sans réveiller personne.'),
  intro: () => '🧭 Mode maintenance : les alertes de CET appareil sont coupées pendant que tu travailles dessus. Le piège : oublier de le retirer. Un serveur oublié en maintenance peut tomber en panne sans que personne soit prévenu.',
  schema: () => flow([['🔧', 'Maintenance', 'activer'], ['⟳', 'Travaux', 'redémarrer'], ['🔔', 'Retirer', 'ne pas oublier !']], -1),
  kid: () => 'Avant de redémarrer un serveur, on le met en mode maintenance dans NinjaOne. Les alertes sont suspendues pendant ce temps, et l’équipe sait que l’arrêt est voulu. À la fin, on retire le mode. Oublié, il laisse le serveur sans surveillance.',
  compare: () => [
    ['🛠️', 'Mode maintenance', 'Suspend les alertes d’un appareil, pour une durée choisie.'],
    ['🔄', 'Redémarrer', 'L’intervention prévue.'],
    ['⚠️', 'Retirer', 'À ne pas oublier : sinon, une vraie panne reste invisible.'],
  ],
  paths: () => paths('nj', ['Appareils › SRV-DC01', 'Actions › Mode maintenance', '⟳ Redémarrer', 'Actions › Quitter le mode maintenance']),
  sim(v, S) { return supSim(S, { model: supModel(v) }); },
  objectives: [openNj(), evt('Active le mode maintenance sur SRV-DC01.', 'Appareils › SRV-DC01 › Actions ▾ › Mode maintenance.', 'nj-maint', (e) => e.id === 's1' && e.on), evt('Redémarre-le et attends son retour.', '⟳ Redémarrer › Redémarrer. Il revient en quelques secondes.', 'nj-online', (e, v, st) => e.id === 's1' && st.B.devices[6].maintenance, 'Le bouton ⟳ Redémarrer en haut de la fiche.'), evt('Retire le mode maintenance.', 'Actions ▾ › Quitter le mode maintenance.', 'nj-maint', (e) => e.id === 's1' && !e.on)],
  lesson: () => ['Avant les travaux : mode maintenance.', 'Seulement cet appareil.', 'Le retirer à la fin.'], flemme: () => 'Maintenance, travail, retirer la maintenance.',
});

const sourdine = smission({
  id: 'sup-z3-sourdine', zone: 3, n: 3, minutes: 10, title: 'Couper une alerte, avec une raison', words: ['sourdine'],
  ticket: (v) => tk(v, CAT, 'Une grosse copie en cours', `${v.who.full} copie 80 Go de vidéos sur ${v.who.host} jusqu’à ce soir : l’alerte disque va sonner sans arrêt. Mets CETTE alerte en sourdine pour 4 heures, en écrivant la raison.`, 'Mettre en sourdine proprement.', 'Silence, mais pas pour toujours.'),
  intro: () => '🧭 La sourdine coupe UNE alerte pour un temps limité ; elle revient toute seule ensuite. Le mode maintenance coupe TOUT l’appareil. On écrit toujours la raison : dans deux heures, un collègue se demandera pourquoi c’est coupé.',
  schema: () => flow([['🔕', 'Une alerte', ''], ['⏳', '4 heures', 'pas toujours'], ['📝', 'La raison', 'pour les collègues']], -1),
  kid: () => 'Mettre une alerte en sourdine coupe une seule alerte, pour un temps limité. C’est utile quand le problème est connu et qu’une pièce est commandée. On écrit toujours la raison et une date de fin. Sinon, personne ne saura pourquoi l’alerte est muette.',
  compare: () => [
    ['🔕', 'Sourdine', 'Une seule alerte est coupée.'],
    ['🛠️', 'Maintenance', 'Toutes les alertes de l’appareil sont suspendues.'],
    ['📝', 'La raison', '« Disque commandé, livraison le 12 ».'],
  ],
  paths: () => paths('nj', ['📈 Supervision › Alertes › l’alerte', '🔕 Mettre en sourdine', '4 heures + la raison', 'Couper cette alerte']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: (m) => { const d = m.devices[0]; d.disks[0].free = 16; m.mon.alerts.push(alDisk('a1', d, { count: 12 })); } }) }); },
  objectives: [openNj(), openAl('Ouvre l’alerte du disque.', 'Supervision › Alertes › la ligne.', 'a1'), evt('Mets-la en sourdine 4 heures, avec la raison.', '🔕 Mettre en sourdine › 4 heures › la raison › Couper cette alerte.', 'mon-mute', (e) => e.id === 'a1' && e.min === 240, 'Choisis bien 4 heures : pas 7 jours.')],
  lesson: () => ['Sourdine : une alerte, un temps.', 'Toujours une raison.', 'Maintenance : tout l’appareil.'], flemme: () => 'Une alerte, une raison, une date de fin.',
});

const seuil = smission({
  id: 'sup-z3-seuil', zone: 3, n: 4, minutes: 12, title: 'Le seuil mal choisi', words: ['seuil', 'faussealerte'],
  variant: () => ({ ...v6(), size: pick([2000, 4000]) }),
  ticket: (v) => tk(v, CAT, 'Une alerte pour rien', `SRV-FIC01 a un disque de ${v.size} Go. L’alerte « moins de 10 % » sonne, alors qu’il reste ${v.size * 0.09} Go ! Calcule ce que valent 10 %, puis corrige la condition « Disque serveur » : prévenir sous 60 Go.`, 'Passer un seuil de % en Go.', 'L’alerte sonnera au bon moment.'),
  intro: () => '🧭 Le même seuil ne va pas à tout le monde. 10 % d’un PC de 237 Go = 24 Go : il est temps d’agir. 10 % de 4 000 Go = 400 Go : on est tranquille pour des mois. Sur les gros disques, on compte en Go.',
  schema: () => flow([['🖥', '10 % d’un PC', '24 Go'], ['🗄️', '10 % d’un serveur', 'des centaines de Go'], ['📏', 'En Go', 'le bon seuil']], -1),
  kid: () => 'La même limite ne convient pas à toutes les machines. Un gros serveur de fichiers à 90 % a encore des centaines de gigaoctets libres. Un PC à 90 % est presque plein. On crée une condition différente pour les gros disques.',
  compare: () => [
    ['💻', 'Le PC', 'Limite en pourcentage.'],
    ['🖥️', 'Le gros serveur', 'Limite en gigaoctets.'],
    ['📏', 'Le bon seuil', 'Il laisse le temps d’agir, sans alerter pour rien.'],
  ],
  paths: () => paths('nj', ['📈 Supervision › Conditions', 'Disque serveur', 'Seuil 60 · Unité Go', 'Enregistrer']),
  sim(v, S) { v.ten = v.size / 10; return supSim(S, { model: supModel(v, { setup: (m) => { const d = m.devices[7]; d.disks[1] = { letter: 'D:', size: v.size, free: v.size * 0.09 }; m.mon.conds.push({ name: 'Disque serveur', policy: SRV, kind: 'disk', thr: 10, unit: '%', service: '', dur: 0, sev: 'high', channel: CH[2], ticket: false, script: '— aucune —', on: true }); m.mon.alerts.push(al('a1', 's2', 'disk', 'Espace disque faible sur D:', 'high', { value: `${v.size * 0.09} Go libres sur ${v.size} Go`, count: 24 })); } }), exs: [{ id: 'q', kind: 'ask', title: '🧮 10 %, c’est combien ?', questions: [{ q: `10 % de ${v.size} Go = ? Go`, a: [String(v.ten), `${v.ten} go`], ph: 'Go', why: `${v.size} ÷ 10` }] }] }); },
  objectives: [exObj('q', 'Calcule 10 % du disque.', (v) => `${v.ten} Go`), openNj(), evt('Ouvre la condition « Disque serveur ».', 'Supervision › Conditions.', 'mon-cond-open', (e) => e.name === 'Disque serveur'), evt('Change le seuil : moins de 60 Go.', 'Seuil 60 › Unité Go › Enregistrer.', 'mon-cond-save', (e) => e.ok && !e.isNew && e.name === 'Disque serveur' && e.thr === 60 && e.unit === 'Go', 'Change le nombre ET l’unité.')],
  lesson: () => ['Un seuil par sorte d’appareil.', 'Gros disque : en Go.', 'Une fausse alerte se corrige.'], flemme: () => 'Un seuil par type de machine.',
});

const portable = smission({
  id: 'sup-z3-portable', zone: 3, n: 5, minutes: 11, title: 'Les PC éteints le soir', words: ['faussealerte', 'condition'],
  ticket: () => tk(null, CAT, '40 alertes à 18 h', 'Chaque soir à 18 h, l’équipe reçoit une alerte « hors ligne » par PC éteint. Une condition a été mise sur les postes par erreur. Corrige-la : elle doit concerner les serveurs, pas les postes.', 'Corriger la stratégie d’une condition.', 'Les soirées sont calmes.'),
  intro: () => '🧭 L’alerte est vraie (le PC est bien éteint), mais elle ne sert à rien : c’est normal. On ne la coupe pas chaque soir : on corrige la condition. Ici, elle est sur la mauvaise stratégie.',
  schema: () => flow([['🌆', '18 h', 'PC éteints'], ['🔔', '40 alertes', 'inutiles'], ['🛠️', 'La stratégie', 'serveurs']], -1),
  kid: () => 'Une alerte « hors ligne » sur des PC portables sonne tous les soirs, quand les gens rentrent chez eux. Elle ne sert à rien. On la retire de la policy des postes et on la garde sur celle des serveurs. Une condition doit être posée au bon endroit.',
  compare: () => [
    ['💻', 'Les postes', 'Hors ligne chaque soir : normal.'],
    ['🖥️', 'Les serveurs', 'Hors ligne : jamais normal.'],
    ['🛠️', 'Corriger', 'Changer la policy, pas fermer les alertes une par une.'],
  ],
  paths: () => paths('nj', ['📈 Supervision › Conditions', 'Appareil éteint', `Stratégie : ${SRV}`, 'Enregistrer']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: (m) => { m.mon.conds[1] = { ...m.mon.conds[1], name: 'Appareil éteint', policy: PC, sev: 'high', channel: CH[2] }; } }), exs: [{ id: 'q', kind: 'choose', title: '🌆 Tous les soirs à 18 h', questions: [{ q: 'La bonne correction :', options: [{ t: 'Mettre la condition sur les serveurs seulement.', ok: true }, { t: 'Mettre les alertes en sourdine chaque soir.', f: 'Tu le ferais tous les jours de l’année.' }, { t: 'Demander aux gens de laisser leur PC allumé.', f: 'On règle l’outil, on ne change pas la vie des gens pour lui.' }] }] }] }); },
  objectives: [exObj('q', 'Choisis la bonne correction.', 'Condition sur les serveurs'), openNj(), evt('Ouvre la condition « Appareil éteint ».', 'Supervision › Conditions.', 'mon-cond-open', (e) => e.name === 'Appareil éteint'), evt('Passe-la sur la stratégie des serveurs.', `Stratégie : ${SRV} › Enregistrer.`, 'mon-cond-save', (e) => e.ok && !e.isNew && e.ckind === 'offline' && e.policy === SRV)],
  lesson: () => ['Vraie mais inutile : à corriger.', 'La bonne stratégie.', 'On règle l’outil, pas les gens.'], flemme: () => 'Hors ligne : sur la policy des serveurs.',
});

const boss = smission({
  id: 'sup-z3-boss', zone: 3, n: 6, minutes: 16, boss: true, title: '👑 Faire taire le bruit', words: ['fatiguealerte', 'sourdine', 'modemaintenance'],
  ticket: (v) => tk(v, CAT, 'Le grand nettoyage', `Trois bruits à traiter. 1) SRV-DC01 est en travaux ce matin : mode maintenance. 2) ${v.people[0].host} copie des vidéos : sourdine de 4 heures sur son alerte disque, avec la raison. 3) « Processeur au maximum » sonne au moindre pic : 90 % pendant 15 min.`, 'Le bon remède pour chaque bruit.', 'Il ne reste que les vraies alertes.'),
  intro: () => '🧭 Boss ! Trois bruits, trois remèdes : travaux → maintenance ; temporaire → sourdine ; toujours faux → corriger la condition.',
  schema: () => flow([['🚧', 'Travaux', 'maintenance'], ['⏳', 'Temporaire', 'sourdine'], ['🛠️', 'Toujours faux', 'condition']], -1),
  kid: () => 'Trois alertes inutiles, trois réponses différentes. Un problème connu en attente : sourdine. Une intervention prévue : maintenance. Une règle mal réglée : on corrige la condition. Se tromper de réponse cache une vraie panne ou laisse le bruit revenir.',
  compare: () => [
    ['🔕', 'Sourdine', 'Problème connu, une seule alerte.'],
    ['🛠️', 'Maintenance', 'Travaux prévus, tout l’appareil.'],
    ['📏', 'Condition', 'La règle est mauvaise : on la change.'],
  ],
  paths: () => paths('nj', ['SRV-DC01 › Actions › Mode maintenance', 'l’alerte disque › 🔕 4 heures', 'Conditions › Processeur au maximum › 15']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: (m) => { const d = m.devices[0]; d.disks[0].free = 18; m.mon.conds[2].dur = 0; m.mon.alerts.push(al('b1', 's1', 'info', 'Mises à jour en cours', 'low'), alDisk('a1', d, { count: 19 }), al('b2', 'p3', 'cpu', 'Processeur au-dessus de 90 %', 'low', { count: 41 })); } }) }); },
  objectives: [openNj(), evt('SRV-DC01 : mode maintenance.', 'Appareils › SRV-DC01 › Actions ▾ › Mode maintenance.', 'nj-maint', (e) => e.id === 's1' && e.on), evt('L’alerte disque : sourdine 4 heures, avec la raison.', 'Supervision › Alertes › Espace disque › 🔕 › 4 heures.', 'mon-mute', (e) => e.id === 'a1' && e.min === 240), evt('« Processeur au maximum » : pendant 15 minutes.', 'Supervision › Conditions › Processeur au maximum › 15 › Enregistrer.', 'mon-cond-save', (e) => e.ok && !e.isNew && e.ckind === 'cpu' && e.dur === 15 && e.thr === 90)],
  lesson: () => ['Travaux : maintenance.', 'Temporaire : sourdine.', 'Toujours faux : corriger.'], flemme: () => 'Sourdine, maintenance ou condition : choisir la bonne.',
});
export const SUP_Z3 = [fatigue, maint, sourdine, seuil, portable, boss];
