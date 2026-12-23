// Île Supervision · Zone 7 · Tableau de bord et rapports : la santé du parc, la tendance (quand sera-t-il plein ?),
// la disponibilité et le contrat, programmer un rapport, l'expliquer au client, et le boss « la réunion de fin d'année ».
import { pick, flow, exObj, smission, supSim, supModel, openNj, page, evt, tk, paths, al, alDisk, metric, v6 } from './sup-common.js';
const CAT = 'Rapports';
const PER = 'Mois précédent', FIRST = 'Le 1er du mois à 08:00', MON = 'Tous les lundis à 08:00';
const rep = (text, sol, test, hint) => evt(text, sol, 'mon-report-save', (e, v) => e.ok && test(e, v), hint || 'Vérifie le contenu, la période, l’envoi et le destinataire.');

const sante = smission({
  id: 'sup-z7-sante', zone: 7, n: 1, minutes: 10, title: 'Le tour du matin en une minute', words: ['tableaubord', 'supervision'],
  variant: () => ({ ...v6(), off: pick([1, 2]), warn: pick([1, 2]) }),
  ticket: () => tk(null, CAT, 'Comment va le parc ?', 'Chaque matin, on regarde le tableau de bord avant le premier café. Ouvre NinjaOne et relève combien d’appareils sont à surveiller et combien sont hors ligne.', 'Lire le tableau de bord.', 'Tour du matin : fait.'),
  intro: () => '🧭 Le tableau de bord répond en 10 secondes : est-ce que tout va bien ? Vert : sain. Orange : attention requise. Gris : hors ligne. On ne lit pas les détails tout de suite : on cherche d’abord ce qui n’est pas vert.',
  schema: () => flow([['🟢', 'Sain', ''], ['🟠', 'Attention', 'à ouvrir'], ['⚫', 'Hors ligne', 'éteint ou en panne ?']], -1),
  kid: () => 'Chaque matin, le tableau de bord donne l’état du parc en une minute : appareils en ligne, alertes, mises à jour, sauvegardes. S’il est vert, on passe à autre chose. Sinon, on ouvre ce qui demande une action, avant que les appels arrivent.',
  compare: () => [
    ['📊', 'Le tableau de bord', 'La page d’accueil de NinjaOne.'],
    ['🟠', 'Attention requise', 'Des appareils ont besoin d’une action.'],
    ['🕗', 'Le matin', 'Avant le début du travail des autres.'],
  ],
  paths: () => paths('nj', ['Tableau de bord', 'Intégrité du parc']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: (m) => { m.devices.forEach((d) => { d.disks[0].free = Math.max(d.disks[0].free, 40); }); for (let i = 0; i < v.warn; i++) { m.devices[i].disks[0].free = 14; m.mon.alerts.push(alDisk(`a${i}`, m.devices[i])); } for (let i = 0; i < v.off; i++) { m.devices[5 - i].online = false; m.devices[5 - i].lastSeen = 'hier 18:04'; } } }), exs: [{ id: 'q', kind: 'ask', title: '🧭 Le tour du matin', questions: [{ q: 'Combien d’appareils « Attention requise » ?', a: [String(v.warn)], ph: 'nombre', why: 'Le chiffre orange.' }, { q: 'Combien « Hors ligne » ?', a: [String(v.off)], ph: 'nombre', why: 'Le chiffre gris.' }] }] }); },
  objectives: [openNj(), evt('Affiche le tableau de bord.', 'Menu de gauche › ▦ Tableau de bord.', 'nj-page', (e) => e.page === 'dashboard', 'La première icône du menu.'), exObj('q', 'Relève les deux chiffres.', (v) => `${v.warn} · ${v.off}`)],
  lesson: () => ['10 secondes chaque matin.', 'Chercher ce qui n’est pas vert.', 'Ouvrir ensuite seulement.'], flemme: () => 'Tableau de bord d’abord, tickets ensuite.',
});

const tendance = smission({
  id: 'sup-z7-tendance', zone: 7, n: 2, minutes: 12, title: 'Dans combien de jours sera-t-il plein ?', words: ['tendance', 'capacite'],
  variant: () => ({ ...v6(), per: pick([5, 8, 10]), weeks: pick([4, 6]) }),
  ticket: () => tk(null, CAT, 'Prévoir l’achat d’un disque', 'Le disque D: de SRV-FIC01 se remplit lentement. Regarde sa courbe, calcule combien de Go il perd par semaine, puis dans combien de semaines il sera plein.', 'Prévoir avec une tendance.', 'Le disque sera acheté à temps.'),
  intro: () => '🧭 Une alerte dit « c’est presque plein ». Une tendance dit « ce sera plein dans 6 semaines » : on a le temps de commander. Calcul : (place au début − place à la fin) ÷ nombre de semaines = perte par semaine. Puis place restante ÷ perte par semaine.',
  schema: () => flow([['📉', 'La pente', 'Go par semaine'], ['➗', 'Reste ÷ perte', ''], ['📅', 'La date', 'commander avant']], -1),
  kid: () => 'Une tendance sert à prévoir. Si un disque a 200 Go libres et en perd 5 par jour, il sera plein dans 40 jours. On peut donc commander ou nettoyer à temps. Une hausse soudaine est différente : elle montre un problème à chercher tout de suite.',
  compare: () => [
    ['💽', 'La place libre', 'Ce qui reste aujourd’hui.'],
    ['📉', 'La perte', 'Ce qui disparaît chaque jour, en moyenne.'],
    ['🛒', 'Commander', 'Avant la date prévue, en comptant la livraison.'],
  ],
  paths: () => paths('nj', ['Appareils › SRV-FIC01', 'onglet Graphiques', 'Place libre sur D:']),
  sim(v, S) { const end = v.per * v.weeks; v.end = end; const s = [4, 3, 2, 1, 0].map((k) => end + k * v.per); v.start = s[0]; return supSim(S, { model: supModel(v, { setup: (m) => { const d = m.devices[7]; d.disks[1].free = end; d.metrics = [metric('Place libre sur D:', s, { unit: 'Go', labels: ['sem. 1', 'sem. 2', 'sem. 3', 'sem. 4', 'sem. 5'], max: Math.ceil(s[0] * 1.2) }), metric('Processeur', [4, 3, 5, 21, 30, 28, 14, 6])]; } }), exs: [{ id: 'q', kind: 'ask', title: '🧮 La prévision', extra: () => null, questions: [{ q: `La courbe part de ${s[0]} Go (semaine 1). Dernière valeur (semaine 5), en Go :`, a: [String(end), `${end} go`], ph: 'Go', why: 'Écrite sous la courbe.' }, { q: 'Perte par semaine : (début − fin) ÷ 4 = ? Go', a: [String(v.per), `${v.per} go`], ph: 'Go', why: `(${s[0]} − ${end}) ÷ 4` }, { q: 'Plein dans combien de semaines ? (reste ÷ perte)', a: [String(v.weeks), `${v.weeks} semaines`], ph: 'semaines', why: `${end} ÷ ${v.per}` }] }] }); },
  objectives: [openNj(), evt('Ouvre les graphiques de SRV-FIC01.', 'Appareils › SRV-FIC01 › Graphiques.', 'nj-tab', (e) => e.id === 's2' && e.tab === 'graphs'), exObj('q', 'Calcule la prévision.', (v) => `${v.end} Go · ${v.per} Go/semaine · ${v.weeks} semaines`)],
  lesson: () => ['Alerte = maintenant, tendance = demain.', 'Reste ÷ perte par semaine.', 'Commander avant.'], flemme: () => 'Place libre ÷ perte par jour = jours restants.',
});

const contrat = smission({
  id: 'sup-z7-contrat', zone: 7, n: 3, minutes: 11, title: 'Le contrat est-il respecté ?', words: ['disponibilite', 'sla'],
  variant: () => ({ ...v6(), a: pick([20, 25, 30]), plan: pick([120, 180]) }),
  ticket: () => tk(null, CAT, '99,9 % promis au client', 'Le contrat promet 99,9 % par mois sur SRV-FIC01 : 43 minutes de coupure au maximum. Le client dit qu’on a dépassé. Regarde les coupures, et ne compte pas la maintenance prévue.', 'Vérifier une promesse de disponibilité.', 'La réponse au client est juste.'),
  intro: () => '🧭 Dans un contrat (SLA), les travaux annoncés à l’avance ne comptent pas. On additionne seulement les coupures imprévues, et on compare à la limite : 99,9 % sur 30 jours = 43 minutes.',
  schema: () => flow([['🔧', 'Prévue', 'ne compte pas'], ['💥', 'Imprévue', 'compte'], ['⚖️', '43 min', 'la limite']], -1),
  kid: () => 'Un SLA est un engagement écrit sur la qualité d’un service, par exemple 99,9 % de disponibilité par mois. Pour vérifier, on additionne les coupures imprévues. Les maintenances annoncées ne comptent pas, si le contrat le prévoit. On lit donc le contrat avant de calculer.',
  compare: () => [
    ['📅', 'Prévue', 'Maintenance annoncée : en général pas comptée.'],
    ['⚠️', 'Imprévue', 'Une panne : comptée.'],
    ['📜', 'SLA', 'L’engagement écrit dans le contrat.'],
  ],
  paths: () => paths('nj', ['📈 Supervision', 'Disponibilité', 'SRV-FIC01']),
  sim(v, S) { v.sum = v.a + 8; return supSim(S, { model: supModel(v, { setup: (m) => { m.mon.uptime.push({ name: 'SRV-FIC01', days: 30, downs: [{ from: '05/12 22:00', to: `06/12 0${v.plan / 60 - 2}:00`, min: v.plan, why: 'Mises à jour annoncées', planned: true }, { from: '09/12 10:02', to: `09/12 10:${String(2 + v.a).padStart(2, '0')}`, min: v.a, why: 'Service de partage arrêté' }, { from: '16/12 15:40', to: '16/12 15:48', min: 8, why: 'Redémarrage imprévu' }] }); } }), exs: [{ id: 'q', kind: 'ask', title: '➕ Les minutes qui comptent', questions: [{ q: 'Total des coupures imprévues (minutes) :', a: [String(v.sum), `${v.sum} min`], ph: 'minutes', why: `${v.a} + 8` }] }, { id: 'c', kind: 'choose', title: '⚖️ La réponse au client', questions: [{ q: 'La limite est de 43 minutes. Le contrat est…', options: [{ t: 'Respecté : on est sous 43 minutes.', ok: true }, { t: 'Dépassé : il faut ajouter la maintenance.', f: 'Elle était annoncée : elle ne compte pas.' }] }] }] }); },
  objectives: [openNj(), evt('Ouvre les coupures de SRV-FIC01.', 'Supervision › Disponibilité › SRV-FIC01.', 'mon-up-open', (e) => e.name === 'SRV-FIC01'), exObj('q', 'Additionne les coupures imprévues.', (v) => `${v.sum} min`), exObj('c', 'Réponds au client.', 'Respecté')],
  lesson: () => ['99,9 % = 43 min par mois.', 'La maintenance annoncée ne compte pas.', 'Les chiffres calment les disputes.'], flemme: () => 'Additionner seulement les coupures imprévues.',
});

const programmer = smission({
  id: 'sup-z7-programmer', zone: 7, n: 4, minutes: 11, title: 'Le rapport qui part tout seul', words: ['rapportsup', 'disponibilite'],
  variant: () => ({ ...v6(), to: pick(['direction@entreprise.fr', 'gerance@entreprise.fr']) }),
  ticket: (v) => tk(v, CAT, 'Un rapport chaque mois', `La direction veut un rapport de disponibilité du mois précédent, envoyé le 1er de chaque mois à ${v.to}. Programme-le une fois pour toutes.`, 'Programmer un rapport mensuel.', 'Plus jamais oublié.'),
  intro: () => '🧭 Un rapport fait à la main est un rapport oublié. On choisit : le contenu, la période, le moment de l’envoi, le destinataire. La période « mois précédent » va avec un envoi le 1er du mois.',
  schema: () => flow([['📄', 'Contenu', 'disponibilité'], ['📅', 'Le 1er', 'à 08:00'], ['📨', 'Direction', '']], -1),
  kid: () => 'Un rapport peut être envoyé tout seul, chaque mois, à la bonne personne. On le règle une fois : contenu, jour, destinataire. On vérifie le premier envoi. On pense aussi à changer le destinataire quand la personne quitte l’entreprise.',
  compare: () => [
    ['📄', 'Le rapport', 'État du parc, mises à jour, disponibilité.'],
    ['⏰', 'Programmer', 'Une fois par mois, par exemple.'],
    ['📧', 'Le destinataire', 'À tenir à jour.'],
  ],
  paths: () => paths('nj', ['📈 Supervision › Rapports', '＋ Nouveau rapport', 'Disponibilité · Mois précédent · le 1er', 'Enregistrer']),
  sim(v, S) { return supSim(S, { model: supModel(v) }); },
  objectives: [openNj(), page('reports', 'Rapports'), rep((v) => `Programme le rapport de disponibilité mensuel pour ${v.to}.`, (v) => `＋ Nouveau rapport › un nom › Disponibilité › ${PER} › ${FIRST} › ${v.to}.`, (e, v) => e.rtype === 'Disponibilité' && e.period === PER && e.freq === FIRST && e.to === v.to)],
  lesson: () => ['Programmer une fois.', 'Mois précédent + le 1er.', 'Le bon destinataire.'], flemme: () => 'Contenu, fréquence, destinataire, vérifier l’envoi.',
});

const expliquer = smission({
  id: 'sup-z7-expliquer', zone: 7, n: 5, minutes: 11, title: 'Expliquer sans jargon', words: ['rapportsup'],
  variant: () => ({ ...v6(), n: pick([112, 128, 143]), auto: pick([88, 94]) }),
  ticket: () => tk(null, CAT, 'Le client ne comprend rien', 'Le rapport de novembre est arrivé chez le client, qui appelle : « C’est grave, toutes ces alertes ? » Ouvre le rapport, relève deux chiffres, puis choisis la phrase à dire.', 'Traduire un rapport en mots simples.', 'Le client est rassuré.'),
  intro: () => '🧭 Un client ne veut pas des chiffres, il veut savoir : est-ce que ça va ? Est-ce qu’on a été bloqués ? Que faut-il décider ? On dit d’abord la conclusion, ensuite un ou deux chiffres, puis la décision à prendre.',
  schema: () => flow([['✅', 'Conclusion', 'ça va'], ['🔢', 'Deux chiffres', ''], ['👉', 'La décision', 'acheter ?']], -1),
  kid: () => 'Une direction veut savoir trois choses : est-ce que ça va, y a-t-il un risque, que faut-il décider ? On commence par la conclusion, sans sigles. Le détail technique reste dans le rapport. Un tableau de 40 lignes sans conclusion ne sera pas lu.',
  compare: () => [
    ['✅', 'La conclusion', '« Tout va bien, un point à décider. »'],
    ['📋', 'Les analyses', 'En pièce jointe, pour qui veut vérifier.'],
    ['🧭', 'La décision', 'Ce qu’on demande : un achat, une date, un accord.'],
  ],
  paths: () => paths('nj', ['📈 Supervision › Rapports', '📄 Novembre 2026']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: (m) => { m.mon.samples.push({ name: 'Rapport Novembre 2026 - Entreprise', lines: [['Alertes reçues', String(v.n)], ['Réparées automatiquement', String(v.auto), 'ok'], ['Traitées par un technicien', String(v.n - v.auto)], ['Disponibilité des serveurs', '99,96 %', 'ok'], ['PC sans garantie', '4', 'warn']] }); } }), exs: [{ id: 'q', kind: 'ask', title: '🔢 Deux chiffres', questions: [{ q: 'Combien d’alertes réparées automatiquement ?', a: [String(v.auto)], ph: 'nombre', why: `${v.auto}` }, { q: 'Disponibilité des serveurs (en %) :', a: ['99,96', '99.96', '99,96 %', '99,96%'], ph: '99,xx', why: '99,96 %' }] }, { id: 'c', kind: 'choose', title: '🗣️ La phrase à dire', questions: [{ q: 'Au téléphone, tu dis :', options: [{ t: '« Tout va bien : la plupart se réparent seules, et vous n’avez presque pas été coupés. Il faudra décider pour 4 PC sans garantie. »', ok: true }, { t: '« Vos OID SNMP sont nominaux, le SLA est à 99,96. »', f: 'Le client ne comprendra pas un mot.' }, { t: '« Oui, il y en a beaucoup, c’est inquiétant. »', f: 'Faux : la plupart sont réparées sans personne.' }] }] }] }); },
  objectives: [openNj(), evt('Ouvre le rapport de novembre.', 'Supervision › Rapports › Novembre 2026.', 'mon-report-open', (e) => /Novembre/.test(e.name)), exObj('q', 'Relève les deux chiffres.', (v) => `${v.auto} · 99,96 %`), exObj('c', 'Choisis la phrase à dire.', 'La conclusion, deux chiffres, la décision')],
  lesson: () => ['La conclusion d’abord.', 'Un ou deux chiffres.', 'Finir par la décision.'], flemme: () => 'Conclusion, risque, décision.',
});

const boss = smission({
  id: 'sup-z7-boss', zone: 7, n: 6, minutes: 16, boss: true, title: '👑 La réunion de fin d’année', words: ['tendance', 'disponibilite', 'rapportsup'],
  variant: () => ({ ...v6(), per: pick([4, 5]), weeks: pick([8, 10]) }),
  ticket: () => tk(null, CAT, 'Trois questions de la direction', 'Réunion dans une heure. 1) Le disque de SRV-FIC01 tiendra-t-il encore ? 2) A-t-on respecté les 99,9 % (43 min) ? 3) La direction veut la santé du parc chaque lundi, à direction@entreprise.fr', 'Prévoir, vérifier, programmer.', 'La direction est convaincue.'),
  intro: () => '🧭 Boss ! La tendance pour prévoir, la disponibilité pour prouver, le rapport pour ne plus oublier.',
  schema: () => flow([['📉', 'Prévoir', ''], ['⚖️', 'Prouver', ''], ['📨', 'Programmer', '']], -1),
  kid: () => 'Pour une réunion de fin d’année, on prépare trois chiffres : ce qui va manquer bientôt, si le contrat a été respecté, et un rapport régulier pour la suite. Chaque chiffre doit mener à une décision. Sinon, il ne sert pas.',
  compare: () => [
    ['📈', 'Tendance', 'Quand le disque sera plein.'],
    ['📜', 'Disponibilité', 'L’engagement est-il tenu ?'],
    ['📅', 'Rapport', 'Envoyé tout seul chaque mois.'],
  ],
  paths: () => paths('nj', ['SRV-FIC01 › Graphiques', 'Supervision › Disponibilité', 'Supervision › Rapports › ＋']),
  sim(v, S) { const end = v.per * v.weeks; const s = [4, 3, 2, 1, 0].map((k) => end + k * v.per); return supSim(S, { model: supModel(v, { setup: (m) => { const d = m.devices[7]; d.disks[1].free = end; d.metrics = [metric('Place libre sur D:', s, { unit: 'Go', labels: ['sem. 1', 'sem. 2', 'sem. 3', 'sem. 4', 'sem. 5'], max: Math.ceil(s[0] * 1.2) })]; m.mon.uptime.push({ name: 'SRV-FIC01', days: 30, downs: [{ from: '12/12 22:00', to: '13/12 00:00', min: 120, why: 'Mises à jour annoncées', planned: true }, { from: '18/12 09:00', to: '18/12 09:51', min: 51, why: 'Panne du disque' }] }); } }), exs: [
    { id: 'q', kind: 'ask', title: '📉 Question 1', questions: [{ q: `Il perd ${v.per} Go par semaine. Place libre aujourd’hui (Go) :`, a: [String(end), `${end} go`], ph: 'Go', why: 'Sous la courbe.' }, { q: 'Plein dans combien de semaines ?', a: [String(v.weeks), `${v.weeks} semaines`], ph: 'semaines', why: `${end} ÷ ${v.per}` }] },
    { id: 'c', kind: 'choose', title: '⚖️ Question 2', questions: [{ q: 'Les 43 minutes sont-elles respectées ?', options: [{ t: 'Non : 51 minutes imprévues.', ok: true }, { t: 'Oui : c’était de la maintenance.', f: 'Seule la coupure de 120 minutes était annoncée.' }] }] }] }); },
  objectives: [openNj(), evt('Ouvre les graphiques de SRV-FIC01.', 'Appareils › SRV-FIC01 › Graphiques.', 'nj-tab', (e) => e.id === 's2' && e.tab === 'graphs'), exObj('q', '1) Fais la prévision.', (v) => `${v.per * v.weeks} Go · ${v.weeks} semaines`), evt('Ouvre ses coupures.', 'Supervision › Disponibilité › SRV-FIC01.', 'mon-up-open', (e) => e.name === 'SRV-FIC01'), exObj('c', '2) Le contrat est-il respecté ?', 'Non : 51 minutes'), rep('3) Programme la santé du parc, chaque lundi, pour la direction.', `Santé du parc › 7 derniers jours › ${MON} › direction@entreprise.fr.`, (e) => e.rtype === 'Santé du parc' && e.period === '7 derniers jours' && e.freq === MON && e.to === 'direction@entreprise.fr')],
  lesson: () => ['Prévoir avec la tendance.', 'Dire la vérité, même gênante.', 'Programmer pour ne pas oublier.'], flemme: () => 'Prévoir, vérifier, programmer.',
});
export const SUP_Z7 = [sante, tendance, contrat, programmer, expliquer, boss];
