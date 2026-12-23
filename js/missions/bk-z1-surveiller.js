// Île Sauvegarde · Zone 1 · Surveiller les sauvegardes : le statut d'un PC, lire une erreur, relancer, le PC éteint
// (Wake on LAN), l'avertissement (fichiers ignorés), et le boss « le lundi des sauvegardes ».
import { pick, flow, exObj, bmission, bkSim, bkModel, openNj, evt, state, tk, paths, somePeople, devOf, DAYS, NAS } from './bk-common.js';

const CAT = 'Surveiller les sauvegardes';
const v6 = () => { const people = somePeople(6); return { people, who: people[0], who2: people[1], who3: people[2] }; };
const VEILLE = 'Le PC était éteint ou en veille à l’heure prévue (12:30).';
const fail = (d, err = VEILLE) => { d.backup.jobs.unshift({ date: `${DAYS[0]} 12:30`, type: 'Fichiers', status: 'fail', size: '—', err }); };
const lastOk = (st, host) => devOf(st.B, host).backup.jobs[0].status === 'ok' && /Aujourd’hui/.test(devOf(st.B, host).backup.jobs[0].date);

// ========== 1. Le statut ==========
const statut = bmission({
  id: 'bk-z1-statut', zone: 1, n: 1, minutes: 9,
  title: 'Mon PC est-il sauvegardé ?',
  words: ['pointrestau'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Est-ce que mes fichiers sont en sécurité ?', `Bonjour, je travaille sur un gros dossier et j’ai peur de tout perdre. Mon PC (${v.who.host}) est-il bien sauvegardé ? Quand a eu lieu la dernière sauvegarde ?`, 'Regarder la fiche Sauvegarde du PC.', 'La personne est rassurée.', v.who),
  intro: () => '🧭 Pour répondre à « suis-je sauvegardé ? », on ouvre la fiche de l’appareil dans NinjaOne, onglet Sauvegarde : le plan appliqué, la destination, la prochaine sauvegarde et l’historique (date, statut, taille). La dernière ligne « ✔ Réussie » donne l’heure de la copie la plus récente.',
  schema: () => flow([['🖥', 'L’appareil', 'dans NinjaOne'], ['💾', 'Onglet Sauvegarde', ''], ['✔', 'Dernière réussie', 'la date']], -1),
  kid: () => 'Tu regardes sur ton carnet de santé la date du dernier vaccin.',
  compare: () => [['📒', 'Historique', 'Le carnet de santé.'], ['✔', 'Dernière réussie', 'Le dernier vaccin.'], ['📅', 'Prochaine', 'Le prochain rendez-vous.']],
  paths: (v) => paths('nj', ['Appareils (ou la recherche)', v.who.host, 'onglet Sauvegarde']),
  sim(v, S) { return bkSim(S, { model: bkModel(v), exs: [{ id: 'q', kind: 'ask', title: '📅 La réponse', questions: [{ q: 'Date et heure de la dernière sauvegarde réussie (jj/mm/aaaa hh:mm) :', a: [`${DAYS[0]} 12:30`], ph: 'jj/mm/aaaa hh:mm', why: `${DAYS[0]} 12:30` }, { q: 'Nom du plan appliqué :', a: ['Postes - Documents', 'postes - documents'], ph: 'nom du plan', why: 'Postes - Documents' }] }] }); },
  objectives: [openNj(), evt((v) => `Ouvre la fiche de ${v.who.host}, onglet Sauvegarde.`, 'Appareils › le PC › onglet Sauvegarde.', ['nj-tab', 'bk-dev'], (e, v) => (e.type === 'bk-dev' ? e.name === v.who.host : e.tab === 'backup' && e.id === 'p1')), exObj('q', 'Réponds à la personne.', `${DAYS[0]} 12:30 · Postes - Documents`)],
  lesson: () => ['Fiche › onglet Sauvegarde.', 'Le plan, la destination, l’historique.', 'La dernière ✔ = la copie la plus récente.'],
  flemme: () => 'Le carnet de santé.',
});

// ========== 2. Lire l'erreur ==========
const ERRS = [
  { err: `Espace insuffisant sur ${NAS} (il reste 3 Go, il en faut 9).`, ok: 'Le NAS est plein : il faut libérer de la place ou réduire la conservation.', bad: ['Le serveur était éteint.', 'Le mot de passe a expiré.'] },
  { err: `Accès refusé à ${NAS} : identifiants incorrects.`, ok: 'Le mot de passe du compte qui écrit sur le NAS a changé.', bad: ['Le NAS est plein.', 'Le serveur était éteint.'] },
];
const echec = bmission({
  id: 'bk-z1-echec', zone: 1, n: 2, minutes: 10,
  title: 'Lire le message d’erreur',
  words: ['nas'],
  variant: () => ({ ...v6(), e: pick(ERRS) }),
  ticket: (v) => tk(v, CAT, 'SRV-FIC01 : sauvegarde en échec', 'Alerte NinjaOne : la sauvegarde de cette nuit du serveur de fichiers SRV-FIC01 est en échec. Ouvre le détail de l’échec et trouve la cause.', 'Ouvrir l’échec, lire le détail.', 'La cause est connue.'),
  intro: () => '🧭 Un échec a toujours un message. Dans l’historique, clique sur la ligne ✖ Échec pour lire le détail. Les causes les plus fréquentes : la machine était éteinte, la destination est pleine, le mot de passe pour écrire sur le NAS a changé, ou Internet était coupé. On lit AVANT de relancer : relancer sans comprendre redonne le même échec.',
  schema: () => flow([['✖', 'Échec', 'cliquer la ligne'], ['📝', 'Détail', 'la cause'], ['🔧', 'Réparer', 'puis relancer']], -1),
  kid: () => 'Le facteur n’a pas pu livrer ton colis : il a laissé un avis. On lit l’avis avant de rappeler la poste.',
  compare: () => [['📮', 'Message d’erreur', 'L’avis de passage.'], ['📦', 'NAS plein', 'La boîte aux lettres pleine.'], ['🔑', 'Accès refusé', 'La mauvaise clé.']],
  paths: () => paths('nj', ['Appareils', 'SRV-FIC01', 'onglet Sauvegarde', 'la ligne ✖ Échec']),
  sim(v, S) {
    const m = bkModel(v, { setup: (mm) => { const d = devOf(mm, 'SRV-FIC01'); d.backup.jobs[0] = { date: `${DAYS[1]} 22:00`, type: 'Image', status: 'fail', size: '—', err: v.e.err }; d.alerts.push('Sauvegarde en échec'); } });
    return bkSim(S, { model: m, exs: [{ id: 'q', kind: 'choose', title: '🔎 La cause', questions: [{ q: 'Pourquoi la sauvegarde a-t-elle échoué ?', options: [{ t: v.e.ok, ok: true }, ...v.e.bad.map((t) => ({ t, f: 'Relis le détail de l’échec.' }))] }] }] });
  },
  objectives: [openNj(), evt('Ouvre le détail de la sauvegarde en échec.', 'SRV-FIC01 › Sauvegarde › clic sur la ligne ✖ Échec.', 'bk-job', (e) => e.id === 's2' && e.status === 'fail'), exObj('q', 'Quelle est la cause ?', (v) => v.e.ok)],
  lesson: () => ['Lire le détail avant de relancer.', 'Éteint, plein, mot de passe, Internet.', 'Réparer la cause.'],
  flemme: () => 'L’avis de passage du facteur.',
});

// ========== 3. Relancer ==========
const relancer = bmission({
  id: 'bk-z1-relancer', zone: 1, n: 3, minutes: 9,
  title: 'Relancer à la main',
  words: ['fenetre'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Sauvegarde ratée ce midi', `La sauvegarde de midi du PC de ${v.who.full} (${v.who.host}) a échoué. La personne est revenue de pause et son PC est allumé. Vérifie la cause, puis relance la sauvegarde tout de suite.`, 'Lire la cause, sauvegarder maintenant.', 'Le PC a une copie du jour.'),
  intro: () => '🧭 Les postes sont sauvegardés à 12 h 30 : c’est la « fenêtre » où ils sont allumés sans être trop utilisés. Si le PC était en veille à ce moment-là, la sauvegarde échoue. Une fois le PC allumé, « ▶ Sauvegarder maintenant » relance la copie sans attendre demain.',
  schema: () => flow([['💤', 'En veille', 'à 12:30'], ['✖', 'Échec', ''], ['▶', 'Sauvegarder maintenant', ''], ['✔', 'Réussie', '']], -1),
  kid: () => 'Tu as raté le bus de 8 h parce que tu dormais. Pas besoin d’attendre demain : on t’emmène en voiture.',
  compare: () => [['🚌', 'Planification', 'Le bus de 8 h.'], ['💤', 'Veille', 'Tu dormais.'], ['🚗', 'Sauvegarder maintenant', 'La voiture.']],
  paths: (v) => paths('nj', [v.who.host, 'onglet Sauvegarde', 'lire l’échec', '▶ Sauvegarder maintenant']),
  sim(v, S) { return bkSim(S, { model: bkModel(v, { setup: (mm) => fail(devOf(mm, v.who.host)) }) }); },
  objectives: [openNj(), evt('Lis la cause de l’échec.', 'Fiche du PC › Sauvegarde › clic sur la ligne ✖ Échec.', 'bk-job', (e) => e.id === 'p1' && e.status === 'fail'),
    state('Relance la sauvegarde : elle doit réussir.', '▶ Sauvegarder maintenant.', (st, v) => lastOk(st, v.who.host))],
  lesson: () => ['12:30 = la fenêtre des postes.', 'Veille = échec.', '▶ Sauvegarder maintenant.'],
  flemme: () => 'Le bus raté et la voiture.',
});

// ========== 4. Le PC éteint ==========
const eteint = bmission({
  id: 'bk-z1-eteint', zone: 1, n: 4, minutes: 10,
  title: 'Le PC éteint',
  words: ['fenetre'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'PC jamais sauvegardé depuis 2 jours', `Le PC de ${v.who.full} (${v.who.host}) n’a pas été sauvegardé depuis deux jours : la personne l’éteint en partant déjeuner. Elle est en congé aujourd’hui, son PC est éteint. Réveille-le à distance, puis lance la sauvegarde.`, 'Wake on LAN, puis sauvegarder.', 'Le PC a une copie du jour.'),
  intro: () => '🧭 Un PC éteint ne peut rien faire : ni sauvegarde, ni correctifs. NinjaOne peut le réveiller à distance (Actions › Wake on LAN) : un autre appareil du bureau lui envoie un « paquet magique » sur le réseau. Une fois en ligne, on lance la sauvegarde. Et on règle le problème de fond : prévenir la personne, ou changer l’heure du plan.',
  schema: () => flow([['⏻', 'Éteint', 'hors ligne'], ['📣', 'Wake on LAN', 'Actions ▾'], ['🟢', 'En ligne', ''], ['▶', 'Sauvegarder', '']], -1),
  kid: () => 'Ton copain dort et ne répond pas au téléphone. Tu sonnes à sa porte pour le réveiller, puis tu lui donnes ton message.',
  compare: () => [['😴', 'PC éteint', 'Le copain qui dort.'], ['🔔', 'Wake on LAN', 'La sonnette.'], ['💾', 'Sauvegarde', 'Le message.']],
  paths: (v) => paths('nj', [v.who.host, 'Actions ▾ › Wake on LAN', 'onglet Sauvegarde', '▶ Sauvegarder maintenant']),
  sim(v, S) { return bkSim(S, { model: bkModel(v, { setup: (mm) => { const d = devOf(mm, v.who.host); d.online = false; d.lastSeen = 'hier 12:05'; d.wol = true; fail(d, 'Le PC était éteint à l’heure prévue (12:30).'); fail(d, 'Le PC était éteint à l’heure prévue (12:30).'); d.backup.jobs[1].date = `${DAYS[1]} 12:30`; } }) }); },
  objectives: [openNj(), evt('Réveille le PC à distance.', 'Fiche du PC › Actions ▾ › Wake on LAN.', 'nj-wol', (e) => e.id === 'p1' && e.ok),
    state('Puis sauvegarde-le : elle doit réussir.', 'Onglet Sauvegarde › ▶ Sauvegarder maintenant.', (st, v) => lastOk(st, v.who.host), 'Si NinjaOne dit « hors ligne », réveille-le d’abord.')],
  lesson: () => ['Éteint = rien ne marche.', 'Wake on LAN pour le réveiller.', 'Puis sauvegarder.'],
  flemme: () => 'Sonner chez le copain qui dort.',
});

// ========== 5. L'avertissement ==========
const avert = bmission({
  id: 'bk-z1-avert', zone: 1, n: 5, minutes: 10,
  title: 'Réussie… avec un avertissement',
  words: ['sauvegarde'],
  variant: () => ({ ...v6(), pst: pick(['Archives 2025.pst', 'Archives mails.pst', 'Ancien Outlook.pst']) }),
  ticket: (v) => tk(v, CAT, 'Sauvegarde en orange', `La sauvegarde de ${v.who.host} est en avertissement depuis une semaine. Trouve quel fichier est ignoré et pourquoi.`, 'Lire les fichiers ignorés.', 'On sait ce qui manque.'),
  intro: () => '🧭 ⚠ Avertissement : la sauvegarde a marché, MAIS certains fichiers ont été ignorés, souvent parce qu’ils étaient ouverts et verrouillés (une archive Outlook .pst, une base de données). Ce fichier n’est donc PAS protégé. On lit la liste, puis on règle : fermer Outlook à midi, ou exclure le fichier s’il est sauvegardé autrement.',
  schema: () => flow([['⚠', 'Avertissement', ''], ['📄', 'Fichiers ignorés', 'cliquer la ligne'], ['🔒', 'Ouvert / verrouillé', 'pas copié']], -1),
  kid: () => 'Tu ranges ta chambre, mais ton frère est assis sur le coffre à jouets : tu ne peux pas le ranger. Tout le reste est rangé, sauf le coffre.',
  compare: () => [['🧸', 'Fichier verrouillé', 'Le coffre où ton frère est assis.'], ['⚠', 'Avertissement', '« Presque tout est rangé ».'], ['✔', 'Réussie', 'Tout est rangé.']],
  paths: (v) => paths('nj', [v.who.host, 'onglet Sauvegarde', 'la ligne ⚠ Avertissement']),
  sim(v, S) {
    const m = bkModel(v, { setup: (mm) => { const d = devOf(mm, v.who.host); d.backup.jobs.forEach((j) => { j.status = 'warn'; j.skipped = [`C:\\Users\\${v.who.login}\\Documents\\Outlook\\${v.pst} (fichier ouvert par Outlook, verrouillé)`]; }); } });
    return bkSim(S, { model: m, exs: [{ id: 'q', kind: 'ask', title: '📄 Le fichier', questions: [{ q: 'Nom du fichier ignoré (avec son extension) :', a: [v.pst, v.pst.toLowerCase()], ph: 'nom.ext', why: v.pst }] }, { id: 'q2', kind: 'choose', title: '🔒 Pourquoi', questions: [{ q: 'Pourquoi est-il ignoré ?', options: [{ t: 'Il était ouvert par Outlook (verrouillé) pendant la sauvegarde.', ok: true }, { t: 'Il est trop gros.', f: 'Lis la raison entre parenthèses.' }, { t: 'Il est infecté.', f: 'Lis la raison entre parenthèses.' }] }] }] });
  },
  objectives: [openNj(), evt('Ouvre le détail de l’avertissement.', 'Fiche du PC › Sauvegarde › clic sur la ligne ⚠.', 'bk-job', (e) => e.id === 'p1' && e.status === 'warn'), exObj('q', 'Note le fichier ignoré.', (v) => v.pst), exObj('q2', 'Pourquoi ?', 'Ouvert par Outlook')],
  lesson: () => ['⚠ = des fichiers pas protégés.', 'Souvent : ouverts, verrouillés.', 'Lire la liste, régler la cause.'],
  flemme: () => 'Le coffre à jouets occupé.',
});

// ========== 6. Boss ==========
const boss = bmission({
  id: 'bk-z1-boss', zone: 1, n: 6, minutes: 15, boss: true,
  title: '👑 Le lundi des sauvegardes',
  words: ['fenetre', 'nas'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Trois sauvegardes à remettre d’aplomb', `Lundi matin, trois soucis : 1) ${v.who.host} a raté sa sauvegarde (en veille, mais rallumé depuis) → relance-la ; 2) ${v.who2.host} est éteint depuis vendredi → réveille-le et sauvegarde-le ; 3) SRV-FIC01 est en échec → trouve la cause.`, 'Trois appareils, trois traitements.', 'Tout est vert (ou la cause est connue).'),
  intro: () => '🧭 Boss ! Le tableau de bord, puis chaque appareil : lire l’échec, choisir le bon geste (relancer, réveiller, réparer). Ne relance pas le serveur à l’aveugle : lis d’abord.',
  schema: () => flow([['💤', 'Veille', 'relancer'], ['⏻', 'Éteint', 'Wake on LAN + relancer'], ['📦', 'Serveur', 'lire la cause']], -1),
  kid: () => 'Trois élèves en retard : un qui a raté le bus (on l’emmène), un qui dort encore (on le réveille), et un dont on doit lire le mot d’excuse.',
  compare: () => [['🚗', 'Relancer', 'Emmener celui qui a raté le bus.'], ['🔔', 'Wake on LAN', 'Réveiller celui qui dort.'], ['📝', 'Lire l’erreur', 'Le mot d’excuse.']],
  paths: (v) => paths('nj', ['💾 Sauvegarde › Tableau de bord', `${v.who.host} › ▶ Sauvegarder maintenant`, `${v.who2.host} › Actions › Wake on LAN › ▶`, 'SRV-FIC01 › la ligne ✖']),
  sim(v, S) {
    const m = bkModel(v, { setup: (mm) => {
      fail(devOf(mm, v.who.host));
      const d2 = devOf(mm, v.who2.host); d2.online = false; d2.lastSeen = 'vendredi 17:58'; d2.wol = true; fail(d2, 'Le PC était éteint à l’heure prévue (12:30).');
      devOf(mm, 'SRV-FIC01').backup.jobs[0] = { date: `${DAYS[1]} 22:00`, type: 'Image', status: 'fail', size: '—', err: `Espace insuffisant sur ${NAS} (il reste 3 Go, il en faut 9).` };
    } });
    return bkSim(S, { model: m, exs: [{ id: 'q', kind: 'choose', title: '📦 SRV-FIC01', questions: [{ q: 'Pourquoi le serveur a-t-il échoué ?', options: [{ t: 'Le NAS est plein.', ok: true }, { t: 'Le serveur était éteint.', f: 'Lis le détail de l’échec du serveur.' }, { t: 'Il était en veille.', f: 'Un serveur ne se met pas en veille : lis le détail.' }] }] }] });
  },
  objectives: [openNj(),
    state((v) => `${v.who.host} : sauvegarde relancée et réussie.`, '▶ Sauvegarder maintenant.', (st, v) => lastOk(st, v.who.host)),
    state((v) => `${v.who2.host} : réveillé, puis sauvegardé.`, 'Actions ▾ › Wake on LAN, puis ▶ Sauvegarder maintenant.', (st, v) => lastOk(st, v.who2.host)),
    evt('SRV-FIC01 : ouvre le détail de l’échec.', 'SRV-FIC01 › Sauvegarde › ligne ✖.', 'bk-job', (e) => e.id === 's2' && e.status === 'fail'),
    exObj('q', 'Pourquoi le serveur a échoué ?', 'Le NAS est plein')],
  lesson: () => ['Lire avant d’agir.', 'Veille : relancer ; éteint : réveiller.', 'Serveur : réparer la cause.'],
  flemme: () => 'Les trois élèves en retard.',
});

export const BK_Z1 = [statut, echec, relancer, eteint, avert, boss];
