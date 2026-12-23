// Île Supervision · Zone 2 · Créer des conditions dans NinjaOne : disque, processeur (durée), service avec
// réparation automatique, serveur hors ligne, gravité et canal, et le boss « le nouveau client ».
import { pick, flow, exObj, smission, supSim, supModel, openNj, page, evt, tk, paths, CH, SCRIPTS, COND, v6 } from './sup-common.js';
const CAT = 'Conditions et seuils';
const PC = 'Postes - Standard', SRV = 'Serveurs - Standard';
const save = (text, sol, test, hint) => evt(text, sol, 'mon-cond-save', (e, v) => e.ok && test(e, v), hint);
const none = (m) => { m.mon.conds = []; };

const disque = smission({
  id: 'sup-z2-disque', zone: 2, n: 1, minutes: 11, title: 'Prévenir avant que le disque soit plein', words: ['condition', 'seuil'],
  variant: () => ({ ...v6(), thr: pick([10, 12, 15]) }),
  ticket: (v) => tk(v, CAT, 'Créer la condition « disque »', `Personne n’a été prévenu quand un PC a rempli son disque. Crée une condition sur les postes (${PC}) : prévenir quand il reste moins de ${v.thr} % de place libre. Gravité moyenne, par e-mail à l’équipe.`, 'Créer une condition d’espace disque.', 'Le prochain disque plein ne surprendra personne.'),
  intro: () => '🧭 Une condition répond à quatre questions : quoi (le disque), à partir de quand (le seuil), sur qui (la stratégie), qui prévenir (le canal). Elle s’applique à TOUS les appareils de la stratégie, même ceux qui arriveront demain.',
  schema: () => flow([['💽', 'Quoi', 'le disque'], ['📏', 'Seuil', 'moins de x %'], ['🖥', 'Sur qui', 'la stratégie'], ['📨', 'Prévenir', 'e-mail']], -1),
  kid: () => 'Une condition est une règle de surveillance : quoi mesurer, quelle limite, quelle gravité. On l’écrit une fois dans une policy et elle s’applique à tous les PC concernés. Avec une limite trop haute, l’alerte arrive quand le disque est déjà plein.',
  compare: () => [
    ['📏', 'Le seuil', 'Assez tôt pour avoir le temps d’agir.'],
    ['🔔', 'L’alerte', 'Créée quand la condition est vraie.'],
    ['📜', 'La stratégie', 'La policy : les réglages communs à un groupe de PC.'],
  ],
  paths: () => paths('nj', ['📈 Supervision', 'Conditions', '＋ Nouvelle condition', 'Remplir', 'Enregistrer']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: none }) }); },
  objectives: [openNj(), page('conds', 'Conditions'), save((v) => `Crée la condition : disque libre inférieur à ${v.thr} %, postes, gravité moyenne, e-mail équipe.`, (v) => `＋ Nouvelle condition › Espace disque libre › ${v.thr} % › ${PC} › Moyenne › ${CH[1]} › Enregistrer.`, (e, v) => e.ckind === 'disk' && e.thr === v.thr && e.unit === '%' && e.policy === PC && e.sev === 'mid' && e.channel === CH[1], 'Vérifie les cinq réglages : type, seuil, stratégie, gravité, canal.')],
  lesson: () => ['Quoi, seuil, sur qui, prévenir qui.', 'Une fois pour tous les postes.', 'Moins de 10 à 15 % : il est temps.'], flemme: () => 'Une condition dans la policy = tous les PC.',
});

const duree = smission({
  id: 'sup-z2-duree', zone: 2, n: 2, minutes: 11, title: 'Pas pour un simple pic', words: ['condition', 'pic'],
  variant: () => ({ ...v6(), dur: pick([10, 15, 20]) }),
  ticket: (v) => tk(v, CAT, 'Trop d’alertes processeur', `La condition « Processeur au maximum » prévient dès la première seconde : 60 alertes par jour ! Un PC qui ouvre Excel monte à 100 % pendant 10 secondes, c’est normal. Corrige-la : seulement si ça dure ${v.dur} minutes.`, 'Ajouter une durée à une condition.', 'Les alertes sont devenues utiles.'),
  intro: () => '🧭 Un processeur à 100 % pendant 10 secondes, c’est un pic : normal. À 100 % pendant 15 minutes, c’est un problème. La case « Pendant (minutes) » fait la différence.',
  schema: () => flow([['⚡', 'Un pic', '10 secondes : normal'], ['⏱️', 'La durée', '15 min'], ['🔔', 'Alerte', 'un vrai souci']], -1),
  kid: () => 'Un processeur à 100 % pendant dix secondes, c’est normal : un programme s’ouvre. À 100 % pendant quinze minutes, c’est un problème. On ajoute donc une durée à la condition. Sans durée, on reçoit des dizaines d’alertes inutiles par jour.',
  compare: () => [
    ['📈', 'Le pic', 'Court et sans conséquence.'],
    ['⚠️', 'Ça dure', 'Le PC est vraiment ralenti.'],
    ['⏱️', 'La durée', '« Pendant 15 minutes » : le réglage qui évite les fausses alertes.'],
  ],
  paths: () => paths('nj', ['📈 Supervision', 'Conditions', 'Processeur au maximum', 'Pendant (minutes)', 'Enregistrer']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: (m) => { m.mon.conds[2].dur = 0; } }), exs: [{ id: 'q', kind: 'choose', title: '⚡ Pic ou problème ?', questions: [{ q: 'Un PC à 100 % pendant 10 secondes, à l’ouverture d’un gros fichier :', options: [{ t: 'Un pic normal : pas d’alerte.', ok: true }, { t: 'Une panne : alerte tout de suite.', f: 'Le processeur travaille, c’est son métier.' }] }] }] }); },
  objectives: [exObj('q', 'Pic ou problème ?', 'Un pic normal'), openNj(), evt('Ouvre la condition « Processeur au maximum ».', '📈 Supervision › Conditions › la ligne.', 'mon-cond-open', (e) => e.name === 'Processeur au maximum'), save((v) => `Règle-la : plus de 90 % pendant ${v.dur} minutes.`, (v) => `Pendant (minutes) : ${v.dur} › Enregistrer.`, (e, v) => !e.isNew && e.ckind === 'cpu' && e.dur === v.dur && e.thr === 90, 'Ne change que la durée.')],
  lesson: () => ['Un pic est normal.', 'La durée filtre les pics.', 'Moins d’alertes, mais des vraies.'], flemme: () => 'Un seuil ET une durée.',
});

const auto = smission({
  id: 'sup-z2-auto', zone: 2, n: 3, minutes: 12, title: 'La réparation automatique', words: ['autoreparation', 'serviceswin'],
  ticket: (v) => tk(v, CAT, 'Le spouleur, encore', 'Dix fois par mois, on relance à la main le service « Spooler » sur des postes. Crée une condition qui le surveille et le redémarre toute seule. S’il est arrêté pendant 3 minutes : gravité basse, tableau de bord, automatisation « Redémarrer le service ».', 'Condition de service + automatisation.', 'Le spouleur se relance tout seul.'),
  intro: () => '🧭 Quand la réparation est toujours la même et sans danger, on la donne à l’outil : la condition lance une automatisation. Personne n’est dérangé, et la trace reste dans Activités. On ne le fait PAS pour une réparation risquée (redémarrer un serveur en pleine journée).',
  schema: () => flow([['⏹', 'Service arrêté', '3 min'], ['🤖', 'Automatisation', 'redémarrer'], ['📋', 'Trace', 'tableau de bord']], -1),
  kid: () => 'Certaines réparations sont toujours les mêmes, comme redémarrer le service d’impression. On peut demander à NinjaOne de lancer le script dès que l’alerte apparaît. On le fait seulement pour une action simple et sans danger. On surveille aussi : si elle se répète souvent, il y a une vraie cause à trouver.',
  compare: () => [
    ['⚙️', 'Automatisation', 'Un script lancé par la condition.'],
    ['📏', 'La condition', 'Le service d’impression est arrêté.'],
    ['⚠️', 'Trop risqué', 'Redémarrer un serveur ou supprimer des données : jamais tout seul.'],
  ],
  paths: () => paths('nj', ['📈 Supervision › Conditions', '＋ Nouvelle condition', 'Service Windows arrêté › Spooler', 'Pendant : 3', 'Automatisation : Redémarrer le service']),
  sim(v, S) { return supSim(S, { model: supModel(v) }); },
  objectives: [openNj(), page('conds', 'Conditions'), save('Crée la condition sur le service Spooler, avec réparation automatique.', `Service Windows arrêté › Spooler › ${PC} › 3 min › Basse › ${CH[0]} › ${SCRIPTS[1]}.`, (e) => e.isNew && e.ckind === 'service' && /^spooler$/i.test(e.service) && e.dur === 3 && e.sev === 'low' && e.channel === CH[0] && e.policy === PC && e.script === SCRIPTS[1], 'Le nom court du service : Spooler. Vérifie aussi la durée et l’automatisation.')],
  lesson: () => ['Toujours la même réparation : automatiser.', 'Sans danger seulement.', 'La trace reste.'], flemme: () => 'Automatiser le simple, jamais le risqué.',
});

const serveur = smission({
  id: 'sup-z2-serveur', zone: 2, n: 4, minutes: 11, title: 'Le serveur qui ne répond plus', words: ['condition', 'gravite'],
  variant: () => ({ ...v6(), dur: pick([5, 10]) }),
  ticket: (v) => tk(v, CAT, 'Surveiller les serveurs', `Si un serveur ne répond plus, toute l’entreprise est bloquée. Crée la condition sur ${SRV} : hors ligne pendant ${v.dur} minutes, gravité critique, SMS + appel d’astreinte, et ticket automatique.`, 'Condition « hors ligne » sur les serveurs.', 'Un serveur muet réveillera quelqu’un.'),
  intro: (v) => `🧭 Un PC éteint le soir, c’est normal : pas d’alerte. Un serveur éteint, jamais ! On met cette condition seulement sur la stratégie des serveurs. ${v.dur} minutes laissent le temps d’un redémarrage après les mises à jour.`,
  schema: () => flow([['🖥', 'PC éteint', 'normal'], ['🗄️', 'Serveur muet', 'critique'], ['📱', 'SMS + appel', 'tout de suite']], -1),
  kid: () => 'Un PC hors ligne, c’est souvent normal : la personne est partie. Un serveur doit toujours répondre. On crée donc une condition « hors ligne » pour les serveurs seulement, en critique. On attend quelques minutes avant d’alerter, pour ne pas réagir à un simple redémarrage.',
  compare: () => [
    ['💻', 'Le PC', 'Éteint le soir : pas d’alerte.'],
    ['🖥️', 'Le serveur', 'Muet depuis 5 minutes : alerte.'],
    ['📱', 'Critique', 'La personne d’astreinte est prévenue tout de suite.'],
  ],
  paths: () => paths('nj', ['📈 Supervision › Conditions', '＋ Nouvelle condition', 'Appareil hors ligne', SRV, 'Critique · SMS · ticket']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: (m) => { m.mon.conds.splice(1, 1); } }) }); },
  objectives: [openNj(), page('conds', 'Conditions'), save((v) => `Crée la condition : serveur hors ligne pendant ${v.dur} min, critique, astreinte, ticket.`, (v) => `Appareil hors ligne › ${SRV} › ${v.dur} › Critique › ${CH[3]} › cocher le ticket.`, (e, v) => e.isNew && e.ckind === 'offline' && e.policy === SRV && e.dur === v.dur && e.sev === 'crit' && e.channel === CH[3] && e.ticket, 'La stratégie des SERVEURS, pas celle des postes. Et la case du ticket.')],
  lesson: () => ['Hors ligne : seulement les serveurs.', 'Quelques minutes pour un redémarrage.', 'Critique = on appelle.'], flemme: () => 'Hors ligne : serveurs seulement, en critique.',
});

const gravite = smission({
  id: 'sup-z2-gravite', zone: 2, n: 5, minutes: 11, title: 'Tout ne peut pas être critique', words: ['gravite', 'canal'],
  ticket: (v) => tk(v, CAT, 'Réveillé pour un disque à 9 %', 'Nadia a été réveillée à 3 h du matin par un SMS : le disque d’un PC était à 9 %. Range d’abord les exemples par gravité, puis corrige la condition « Disque presque plein » : gravité moyenne, e-mail équipe.', 'Choisir la bonne gravité.', 'Nadia dort la nuit.'),
  intro: () => '🧭 Gravité = combien de monde est bloqué, et est-ce que ça peut attendre demain ? Critique : l’entreprise est bloquée, on réveille quelqu’un. Haute : un service bloqué, on s’en occupe dans l’heure. Moyenne : dans la journée. Basse : pour information.',
  schema: () => flow([['🔴', 'Critique', 'on réveille'], ['🟠', 'Haute', 'dans l’heure'], ['🟡', 'Moyenne', 'aujourd’hui'], ['⚪', 'Basse', 'pour info']], -1),
  kid: () => 'La gravité décide comment on est prévenu. Si tout est critique, on reçoit des SMS la nuit pour des broutilles, et on finit par ne plus les lire. On se demande : combien de personnes sont bloquées, et est-ce que ça peut attendre demain ?',
  compare: () => [
    ['🔴', 'Critique', 'L’entreprise est bloquée : SMS ou appel, même la nuit.'],
    ['🟡', 'Moyenne', 'À traiter dans la journée : e-mail.'],
    ['📱', 'Le canal', 'SMS, e-mail, Teams, ou simple affichage.'],
  ],
  paths: () => paths('nj', ['📈 Supervision › Conditions', 'Disque presque plein', 'Moyenne · E-mail équipe', 'Enregistrer']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: (m) => { Object.assign(m.mon.conds[0], { sev: 'crit', channel: CH[3] }); } }), exs: [{ id: 'sort', kind: 'sort', title: '🚦 Quelle gravité ?', cats: [{ id: 'c', label: 'Critique' }, { id: 'm', label: 'Moyenne' }, { id: 'b', label: 'Basse' }], items: [{ t: 'Le serveur de fichiers ne répond plus', cat: 'c', why: 'Tout le monde est bloqué.' }, { t: 'Internet coupé dans tout le bureau', cat: 'c', why: 'Tout le monde est bloqué.' }, { t: 'Un PC a 9 % de place libre', cat: 'm', why: 'À faire dans la journée, personne n’est bloqué.' }, { t: 'Le toner est à 15 %', cat: 'm', why: 'À commander aujourd’hui.' }, { t: 'Une mise à jour s’est bien installée', cat: 'b', why: 'Juste une information.' }] }] }); },
  objectives: [exObj('sort', 'Range par gravité.', 'Tout le monde bloqué = critique'), openNj(), evt('Ouvre la condition « Disque presque plein ».', 'Supervision › Conditions.', 'mon-cond-open', (e) => e.name === 'Disque presque plein'), save('Passe-la en gravité moyenne, par e-mail à l’équipe.', `Moyenne › ${CH[1]} › Enregistrer.`, (e) => !e.isNew && e.ckind === 'disk' && e.sev === 'mid' && e.channel === CH[1])],
  lesson: () => ['Combien de monde est bloqué ?', 'Critique = on réveille.', 'Le canal suit la gravité.'], flemme: () => 'Bloquant et urgent = critique. Le reste attend.',
});

const boss = smission({
  id: 'sup-z2-boss', zone: 2, n: 6, minutes: 16, boss: true, title: '👑 Tout est à régler', words: ['condition', 'gravite', 'seuil'],
  ticket: (v) => tk(v, CAT, 'Aucune surveillance !', `Aucune condition n’existe ici. Crée les trois indispensables. 1) Serveurs hors ligne 5 min : critique, SMS + appel. 2) Serveurs : moins de 50 Go libres sur le disque : haute, Teams. 3) Postes : mémoire au-dessus de 95 % pendant 20 min : basse, tableau de bord.`, 'Trois conditions justes.', 'Tout le parc est surveillé.'),
  intro: () => '🧭 Boss ! Attention à l’unité : sur un gros disque de serveur, on compte en Go. 10 % de 1 000 Go, c’est encore 100 Go : ça sonnerait pour rien.',
  schema: () => flow([['🗄️', 'Hors ligne', 'critique'], ['💽', 'Moins de 50 Go', 'haute'], ['🧠', 'Mémoire', 'basse']], -1),
  kid: () => 'Un pourcentage trompe selon la taille du disque. 10 % d’un disque de 256 Go, c’est 25 Go : il faut agir. 10 % de 4 To, c’est 400 Go : il reste du temps. Pour les gros disques, on fixe donc la limite en gigaoctets.',
  compare: () => [
    ['💻', '10 % d’un PC', 'Environ 25 Go libres.'],
    ['🖥️', '10 % d’un serveur', 'Des centaines de Go libres.'],
    ['📏', 'En Go', 'La limite adaptée aux gros disques.'],
  ],
  paths: () => paths('nj', ['📈 Supervision › Conditions', '＋ Nouvelle condition (trois fois)']),
  sim(v, S) { return supSim(S, { model: supModel(v, { setup: none }) }); },
  objectives: [openNj(), save('1) Serveurs hors ligne 5 min : critique, SMS + appel.', `Appareil hors ligne › ${SRV} › 5 › Critique › ${CH[3]}.`, (e) => e.ckind === 'offline' && e.policy === SRV && e.dur === 5 && e.sev === 'crit' && e.channel === CH[3]),
    save('2) Serveurs, moins de 50 Go libres : haute, Teams.', `Espace disque libre › 50 Go › ${SRV} › Haute › ${CH[2]}.`, (e) => e.ckind === 'disk' && e.policy === SRV && e.thr === 50 && e.unit === 'Go' && e.sev === 'high' && e.channel === CH[2], 'L’unité : Go, pas %.'),
    save('3) Postes, mémoire au-dessus de 95 % pendant 20 min : basse, tableau de bord.', `Mémoire utilisée › 95 › ${PC} › 20 › Basse › ${CH[0]}.`, (e) => e.ckind === 'ram' && e.policy === PC && e.thr === 95 && e.dur === 20 && e.sev === 'low' && e.channel === CH[0])],
  lesson: () => ['Serveurs : hors ligne et Go libres.', 'Gros disque : compter en Go.', 'Le canal suit la gravité.'], flemme: () => 'PC : en %. Gros serveur : en Go.',
});
export const SUP_Z2 = [disque, duree, auto, serveur, gravite, boss];
