// Île Sauvegarde · Zone 8 · Face au rançongiciel : la copie qu'on ne peut pas effacer, le NAS chiffré lui aussi,
// trouver la dernière bonne copie, restaurer le serveur d'avant l'attaque, le poste, et le boss « le lundi noir ».
import { pick, flow, exObj, bmission, bkSim, bkModel, openNj, evt, state, tk, paths, somePeople, devOf, DAYS, NAS } from './bk-common.js';

const CAT = 'Face au rançongiciel';
const v6 = () => { const people = somePeople(6); return { people, who: people[0] }; };
// Le rançongiciel a frappé le serveur à la date d (index dans DAYS) : les copies suivantes contiennent des fichiers chiffrés.
const hit = (m, iDay) => {
  const d = devOf(m, 'SRV-FIC01');
  d.backup.points.forEach((p) => { const day = DAYS.indexOf(p.date.slice(0, 10)); if (day < iDay) p.files = p.files.map((f) => ({ ...f, path: f.path + '.lockd', size: f.size })); });
  d.backup.jobs.forEach((j) => { const day = DAYS.indexOf(j.date.slice(0, 10)); if (day < iDay) { j.status = 'warn'; j.skipped = []; j.err = '⚠ Activité inhabituelle : 1 284 fichiers modifiés (.lockd)'; } });
  d.alerts.push('Sauvegarde : activité inhabituelle (fichiers renommés en .lockd)');
};
const restoredFrom = (st, host, test) => (devOf(st.B, host).restored || []).some(test);

// ========== 1. La copie qu'on ne peut pas effacer ==========
const immuable = bmission({
  id: 'bk-z8-immuable', zone: 8, n: 1, minutes: 10,
  title: 'La copie que le pirate ne peut pas toucher',
  words: ['immuable', 'horsligne', 'rancongiciel'],
  variant: v6,
  ticket: () => tk({}, CAT, 'Nos sauvegardes résisteraient-elles ?', 'Le patron a lu qu’une entreprise voisine a tout perdu : le pirate a chiffré les serveurs ET effacé les sauvegardes. Explique-lui ce qui protège nos copies, puis montre-lui le tableau de bord des sauvegardes.', 'Comprendre immuable et hors ligne.', 'Le patron est rassuré (et informé).'),
  intro: () => '🧭 Les pirates savent que les sauvegardes les empêchent d’être payés : ils cherchent à les détruire d’abord. On se protège avec : une copie IMMUABLE (personne ne peut l’effacer pendant X jours, même avec le mot de passe admin), une copie HORS LIGNE ou dans un cloud séparé (le virus du réseau ne la voit pas), des identifiants de sauvegarde différents de ceux du domaine, avec double authentification (MFA).',
  schema: () => flow([['🔒', 'Immuable', 'ineffaçable'], ['🔌', 'Hors ligne', 'hors d’atteinte'], ['🔑', 'Comptes séparés', '+ MFA']], -1),
  kid: () => 'Un pirate cherche à effacer les sauvegardes avant de demander une rançon. Une copie immuable ne peut être ni modifiée ni supprimée pendant une durée fixée, même par un administrateur. C’est souvent la seule qui survit à l’attaque.',
  compare: () => [
    ['🔒', 'Immuable', 'Verrouillée pendant 30 jours, par exemple.'],
    ['🔌', 'Hors ligne', 'Débranchée du réseau : hors d’atteinte.'],
    ['🔑', 'Comptes séparés', 'Un mot de passe volé sur le domaine n’ouvre pas les sauvegardes.'],
  ],
  paths: () => paths('nj', ['💾 Sauvegarde', 'Tableau de bord']),
  sim(v, S) { return bkSim(S, { model: bkModel(v), exs: [{ id: 'q', kind: 'choose', title: '🛡️ Pour le patron', questions: [
    { q: 'Le pirate a volé le mot de passe administrateur du domaine. Que peut-il faire contre une copie immuable ?', options: [{ t: 'Rien : elle ne peut pas être effacée avant la fin du délai.', ok: true }, { t: 'L’effacer, puisqu’il est administrateur.', f: 'Immuable = même un administrateur ne peut pas l’effacer.' }] },
    { q: 'Le compte de la console de sauvegarde doit être…', options: [{ t: 'Différent des comptes du domaine, avec MFA.', ok: true }, { t: 'Le même que l’administrateur du domaine, c’est plus simple.', f: 'Si le domaine tombe, le pirate aurait aussi les sauvegardes.' }] }] }] }); },
  objectives: [exObj('q', 'Explique au patron.', 'Rien · comptes séparés + MFA'), openNj(), evt('Montre-lui le tableau de bord des sauvegardes.', 'Menu 💾 Sauvegarde.', 'bk-page', (e) => e.tab === 'overview')],
  lesson: () => ['Les pirates visent les sauvegardes.', 'Immuable et hors ligne.', 'Comptes séparés + MFA.'],
  flemme: () => 'Une copie que personne ne peut effacer.',
});

// ========== 2. Le NAS chiffré lui aussi ==========
const nas = bmission({
  id: 'bk-z8-nas', zone: 8, n: 2, minutes: 10,
  title: 'Le NAS chiffré aussi',
  words: ['regle321', 'nas'],
  variant: v6,
  ticket: () => tk({}, CAT, 'Le NAS est chiffré !', `Le rançongiciel a chiffré le serveur de fichiers… et aussi le NAS (${NAS}), qui était accessible depuis le réseau. Où reste-t-il une copie saine ? Vérifie la destination du plan des serveurs, puis réponds.`, 'Comprendre pourquoi le cloud sauve.', 'On sait où est la copie saine.'),
  intro: () => '🧭 Un NAS branché sur le réseau est vu par le virus comme n’importe quel partage : il peut être chiffré aussi. C’est exactement pour ça que la règle 3-2-1 demande UNE copie ailleurs : la copie cloud, séparée, avec ses propres identifiants (et idéalement immuable), reste saine.',
  schema: () => flow([['🖥', 'Serveur', 'chiffré'], ['📦', 'NAS', 'chiffré aussi'], ['☁️', 'Cloud', 'sain']], -1),
  kid: () => 'Un rançongiciel chiffre tout ce qu’il peut atteindre sur le réseau. Le NAS du bureau en fait partie si un PC infecté peut écrire dessus. Ses copies sont alors inutilisables. On restaure depuis le cloud, et on change ensuite les accès au NAS.',
  compare: () => [
    ['📦', 'NAS', 'Sur le même réseau : touché aussi.'],
    ['☁️', 'Cloud', 'Séparé, avec ses propres accès.'],
    ['⚠️', 'Rançongiciel', 'Il chiffre les partages accessibles.'],
  ],
  paths: () => paths('nj', ['💾 Sauvegarde', 'Plans', 'Serveurs - Image']),
  sim(v, S) { return bkSim(S, { model: bkModel(v), exs: [{ id: 'q', kind: 'choose', title: '☁️ La copie saine', questions: [{ q: 'Le serveur et le NAS sont chiffrés. Où reste une copie saine ?', options: [{ t: 'Dans le cloud (la partie « cloud » de l’hybride).', ok: true }, { t: 'Nulle part, tout est perdu.', f: 'Le plan est hybride : une copie part aussi dans le cloud.' }, { t: 'Sur le NAS.', f: 'Le NAS était accessible depuis le réseau : chiffré aussi.' }] }] }] }); },
  objectives: [openNj(), evt('Vérifie la destination du plan des serveurs.', 'Sauvegarde › Plans › Serveurs - Image.', 'bk-plan-open', (e) => e.name === 'Serveurs - Image'), exObj('q', 'Où est la copie saine ?', 'Dans le cloud')],
  lesson: () => ['Un NAS sur le réseau peut être chiffré.', 'Le « 1 » de 3-2-1 sauve.', 'Cloud séparé, identifiants à part.'],
  flemme: () => 'NAS chiffré : restaurer depuis le cloud.',
});

// ========== 3. La dernière bonne copie ==========
const derniere = bmission({
  id: 'bk-z8-derniere', zone: 8, n: 3, minutes: 11,
  title: 'Avant que tout soit chiffré',
  words: ['pointrestau', 'rancongiciel'],
  variant: () => ({ ...v6(), i: pick([2, 3]) }),
  ticket: () => tk({}, CAT, 'Quelle copie est encore saine ?', 'Le serveur de fichiers a été chiffré. Les dernières sauvegardes ont recopié les fichiers chiffrés (.lockd). Trouve la date de la dernière sauvegarde SAINE de SRV-FIC01 (la plus récente sans avertissement « activité inhabituelle »).', 'Lire l’historique, trouver la bonne copie.', 'On sait d’où restaurer.'),
  intro: () => '🧭 La sauvegarde a fidèlement copié… les fichiers chiffrés. Les copies faites après l’attaque sont inutilisables. Dans l’historique, on cherche la dernière copie AVANT l’attaque : les suivantes ont un avertissement « activité inhabituelle » (des milliers de fichiers modifiés d’un coup, renommés en .lockd). C’est de celle-là qu’on restaurera.',
  schema: () => flow([['✔', 'Copie saine', 'avant l’attaque'], ['💥', 'Attaque', ''], ['⚠', 'Copies chiffrées', 'inutilisables']], -1),
  kid: () => 'Les sauvegardes faites après l’attaque contiennent des fichiers déjà chiffrés. Il faut trouver la dernière copie saine, faite juste avant. Un indice : la taille d’une sauvegarde augmente d’un coup, car tous les fichiers ont changé.',
  compare: () => [
    ['⚠️', 'Copies d’après', 'Fichiers chiffrés : inutiles.'],
    ['✔', 'Dernière saine', 'Juste avant le début de l’attaque.'],
    ['🔎', 'Historique', 'Dates et tailles à comparer.'],
  ],
  paths: () => paths('nj', ['SRV-FIC01', 'onglet Sauvegarde', 'Historique : la dernière ✔']),
  sim(v, S) { const good = `${DAYS[v.i]} 22:00`; v.good = good; return bkSim(S, { model: bkModel(v, { setup: (m) => { const d = devOf(m, 'SRV-FIC01'); d.backup.jobs.forEach((j, k) => { j.date = `${DAYS[k + 1]} 22:00`; }); hit(m, v.i); } }), exs: [{ id: 'q', kind: 'ask', title: '✔ La dernière copie saine', questions: [{ q: 'Date et heure de la dernière sauvegarde saine (jj/mm/aaaa hh:mm) :', a: [good], ph: 'jj/mm/aaaa hh:mm', why: good }] }] }); },
  objectives: [openNj(), evt('Ouvre l’historique de SRV-FIC01.', 'Appareils › SRV-FIC01 › onglet Sauvegarde.', 'nj-tab', (e) => e.id === 's2' && e.tab === 'backup'), exObj('q', 'Note la dernière copie saine.', (v) => v.good)],
  lesson: () => ['Les copies d’après sont chiffrées.', 'Chercher la dernière saine.', '« Activité inhabituelle » = alerte.'],
  flemme: () => 'Trouver l’heure de l’attaque, prendre la copie d’avant.',
});

// ========== 4. Restaurer le serveur ==========
const serveur = bmission({
  id: 'bk-z8-serveur', zone: 8, n: 4, minutes: 12,
  title: 'Restaurer le partage d’avant l’attaque',
  words: ['restauration', 'rancongiciel'],
  variant: () => ({ ...v6(), i: pick([2, 3]) }),
  ticket: (v) => tk(v, CAT, 'Restaurer le partage Commun', `SRV-FIC01 a été nettoyé par l’équipe sécurité (SentinelOne). Il faut maintenant remettre TOUT le partage Commun (D:\\Partages\\Commun) depuis la dernière copie saine, à sa place, en REMPLAÇANT les fichiers chiffrés.`, 'Restaurer le dossier entier, en remplaçant.', 'Le partage est revenu.'),
  intro: () => '🧭 Après le nettoyage (jamais avant : sinon le virus rechiffre tout), on restaure le dossier entier depuis la dernière copie saine, à l’emplacement d’origine, avec « Remplacer le fichier actuel » : les fichiers chiffrés ne valent rien, on ne veut pas les garder. On ne paie jamais la rançon.',
  schema: () => flow([['🧹', 'Nettoyé', 'd’abord'], ['✔', 'Dernière saine', ''], ['📁', 'Commun entier', 'Remplacer']], -1),
  kid: () => 'On ne restaure jamais sur une machine encore infectée : tout serait chiffré à nouveau. On nettoie d’abord, puis on restaure le dossier entier depuis la dernière copie saine. Ici, on remplace les fichiers actuels, car ils sont inutilisables.',
  compare: () => [
    ['🧹', 'Nettoyer d’abord', 'Menace supprimée, PC responsable isolé.'],
    ['📁', 'Le dossier entier', 'Avec tous ses sous-dossiers.'],
    ['♻️', 'Remplacer', 'Les fichiers chiffrés n’ont plus de valeur.'],
  ],
  paths: () => paths('nj', ['SRV-FIC01', '↩ Restaurer des fichiers', 'la dernière copie saine', 'D:\\Partages › cocher 📁 Commun', 'Origine · Remplacer', 'Restaurer']),
  sim(v, S) { v.good = `${DAYS[v.i]} 22:00`; return bkSim(S, { model: bkModel(v, { setup: (m) => { const d = devOf(m, 'SRV-FIC01'); d.backup.jobs.forEach((j, k) => { j.date = `${DAYS[k + 1]} 22:00`; }); hit(m, v.i); } }) }); },
  objectives: [openNj(), state('Restaure tout « Commun » depuis la dernière copie saine, en remplaçant.', 'SRV-FIC01 › ↩ Restaurer › la dernière copie sans .lockd › cocher Commun › Origine · Remplacer › Restaurer.', (st, v) => restoredFrom(st, 'SRV-FIC01', (r) => r.date === v.good && r.paths.includes('D:\\Partages\\Commun') && r.dest === 'orig' && r.mode === 'overwrite'), 'Les copies plus récentes contiennent des .lockd : regarde les noms de fichiers.')],
  lesson: () => ['Nettoyer d’abord.', 'La dernière copie saine.', 'Remplacer les fichiers chiffrés.'],
  flemme: () => 'Nettoyer, copie saine, remplacer.',
});

// ========== 5. Le poste ==========
const poste = bmission({
  id: 'bk-z8-poste', zone: 8, n: 5, minutes: 11,
  title: 'Le PC chiffré',
  words: ['restauration'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Mes documents sont tous en .lockd', `Le PC de ${v.who.full} (${v.who.host}) a été chiffré hier vers 14 h et nettoyé ce matin par l’équipe sécurité. Remets tous ses Documents depuis la dernière copie d’avant l’attaque, à leur place, en remplaçant les fichiers chiffrés.`, 'Restaurer les Documents d’avant.', 'La personne retrouve son travail.'),
  intro: () => '🧭 Même méthode pour un poste : attaque hier vers 14 h → la copie d’hier 12 h 30 est encore saine (avant l’attaque) ; celle d’aujourd’hui contient des .lockd. On coche le dossier Documents entier, emplacement d’origine, Remplacer.',
  schema: () => flow([['📅', 'Hier 12:30', 'saine'], ['💥', 'Hier 14:00', 'attaque'], ['📁', 'Documents', 'Remplacer']], -1),
  kid: () => 'Un seul PC est chiffré. On le nettoie ou on le réinstalle, puis on restaure ses documents depuis la dernière copie faite avant l’attaque. L’heure exacte est importante : la copie du lendemain est déjà mauvaise.',
  compare: () => [
    ['✔', 'Hier 12:30', 'Avant l’attaque : saine.'],
    ['⚠', 'Aujourd’hui', 'Après l’attaque : fichiers chiffrés.'],
    ['♻️', 'Remplacer', 'On écrase les fichiers chiffrés.'],
  ],
  paths: (v) => paths('nj', [v.who.host, '↩ Restaurer des fichiers', `${DAYS[1]} 12:30`, `C:\\Users › ${v.who.login} › cocher 📁 Documents`, 'Origine · Remplacer', 'Restaurer']),
  sim(v, S) { return bkSim(S, { model: bkModel(v, { setup: (m) => { const d = devOf(m, v.who.host); d.backup.points[0].files = d.backup.points[0].files.map((f) => ({ ...f, path: f.path + '.lockd' })); d.backup.jobs[0].status = 'warn'; d.backup.jobs[0].err = '⚠ Activité inhabituelle : 312 fichiers modifiés (.lockd)'; } }) }); },
  objectives: [openNj(), state('Restaure tous ses Documents d’avant l’attaque, en remplaçant.', `${DAYS[1]} 12:30 › cocher Documents › Origine · Remplacer › Restaurer.`, (st, v) => restoredFrom(st, v.who.host, (r) => r.date === `${DAYS[1]} 12:30` && r.paths.includes(`C:\\Users\\${v.who.login}\\Documents`) && r.dest === 'orig' && r.mode === 'overwrite'), 'La copie d’aujourd’hui contient déjà des .lockd.')],
  lesson: () => ['La copie d’avant l’attaque.', 'Le dossier entier.', 'Remplacer.'],
  flemme: () => 'La copie d’avant l’heure de l’attaque.',
});

// ========== 6. Boss ==========
const boss = bmission({
  id: 'bk-z8-boss', zone: 8, n: 6, minutes: 16, boss: true,
  title: '👑 Le lundi noir',
  words: ['rancongiciel', 'immuable', 'pointrestau'],
  variant: () => ({ ...v6(), i: pick([2, 3]) }),
  ticket: (v) => tk(v, CAT, 'Rançongiciel : serveur et poste', `Le rançongiciel est entré par le PC de ${v.who.full} (${v.who.host}) hier vers 14 h, puis a chiffré le serveur de fichiers. L’équipe sécurité a tout nettoyé. 1) Trouve la dernière copie saine de SRV-FIC01 et restaure tout Commun (en remplaçant). 2) Restaure les Documents de ${v.who.full} d’avant l’attaque (en remplaçant). 3) Pour la suite : que met-on en place ?`, 'La reprise complète après l’attaque.', 'Tout est revenu, et on se protège mieux.'),
  intro: () => '🧭 Boss final ! La reprise d’un rançongiciel : chaque appareil, sa dernière copie saine, le bon dossier, remplacer. Puis tirer les leçons pour que les sauvegardes résistent la prochaine fois.',
  schema: () => flow([['📁', 'Serveur', 'dernière saine › Commun'], ['🖥', 'Poste', 'hier 12:30 › Documents'], ['🛡️', 'Leçons', 'immuable, MFA']], -1),
  kid: () => 'Un serveur et un PC sont chiffrés. On restaure chacun depuis sa dernière copie saine, en remplaçant les fichiers. Ensuite, on renforce le plan avec une copie immuable. Réparer sans corriger le plan laisse la même faiblesse pour la prochaine attaque.',
  compare: () => [
    ['✔', 'Copies saines', 'Juste avant l’attaque, pour chaque machine.'],
    ['♻️', 'Remplacer', 'Les fichiers chiffrés sont écrasés.'],
    ['🔒', 'Immuable', 'À activer pour la suite.'],
  ],
  paths: (v) => paths('nj', ['SRV-FIC01 › ↩ Restaurer › dernière copie saine › 📁 Commun › Remplacer', `${v.who.host} › ↩ Restaurer › ${DAYS[1]} 12:30 › 📁 Documents › Remplacer`]),
  sim(v, S) {
    v.good = `${DAYS[v.i]} 22:00`;
    return bkSim(S, { model: bkModel(v, { setup: (m) => {
      const s = devOf(m, 'SRV-FIC01'); s.backup.jobs.forEach((j, k) => { j.date = `${DAYS[k + 1]} 22:00`; }); hit(m, v.i);
      const d = devOf(m, v.who.host); d.backup.points[0].files = d.backup.points[0].files.map((f) => ({ ...f, path: f.path + '.lockd' })); d.backup.jobs[0].status = 'warn'; d.backup.jobs[0].err = '⚠ Activité inhabituelle : 312 fichiers modifiés (.lockd)';
    } }), exs: [{ id: 'q', kind: 'choose', title: '🛡️ Pour la suite', questions: [{ q: 'Que met-on en place pour que les sauvegardes résistent la prochaine fois ?', options: [{ t: 'Une copie immuable/hors ligne, des comptes de sauvegarde séparés avec MFA, et des tests réguliers.', ok: true }, { t: 'Rien : on a pu tout restaurer.', f: 'Cette fois. Les pirates visent les sauvegardes : on les protège.' }, { t: 'Payer une assurance, et payer la rançon la prochaine fois.', f: 'On ne paie jamais : rien ne garantit de récupérer les fichiers.' }] }] }] });
  },
  objectives: [openNj(),
    state('Tout « Commun » restauré depuis la dernière copie saine, en remplaçant.', 'SRV-FIC01 › ↩ Restaurer › la copie sans .lockd › Commun › Remplacer.', (st, v) => restoredFrom(st, 'SRV-FIC01', (r) => r.date === v.good && r.paths.includes('D:\\Partages\\Commun') && r.dest === 'orig' && r.mode === 'overwrite')),
    state((v) => `Les Documents de ${v.who.full} restaurés d’avant l’attaque, en remplaçant.`, `${DAYS[1]} 12:30 › Documents › Remplacer.`, (st, v) => restoredFrom(st, v.who.host, (r) => r.date === `${DAYS[1]} 12:30` && r.paths.includes(`C:\\Users\\${v.who.login}\\Documents`) && r.dest === 'orig' && r.mode === 'overwrite')),
    exObj('q', 'Que met-on en place ?', 'Immuable, comptes séparés + MFA, tests')],
  lesson: () => ['Chaque appareil : sa dernière copie saine.', 'Remplacer le chiffré.', 'Protéger les sauvegardes elles-mêmes.'],
  flemme: () => 'Restaurer les deux, puis activer l’immuable.',
});

export const BK_Z8 = [immuable, nas, derniere, serveur, poste, boss];
