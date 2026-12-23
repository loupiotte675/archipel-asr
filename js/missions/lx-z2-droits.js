// Île Linux · Zone 2 · Les droits : lire rwx (ls -l), chmod en chiffres, chown, rendre un script exécutable,
// le dossier partagé d'un groupe, et le boss « le coffre de la direction ».
import { pick, rint, flow, exObj, lmission, lxWorld, lxSim, connect, run, state, used, tk, paths, addD, addF, somePeople } from './lx-common.js';

const CAT = 'Les droits';
const DEPS = ['compta', 'rh', 'commercial'];
const oct = (m) => (m & 0o777).toString(8);
const RWX = (m) => [6, 3, 0].map((s) => ((m >> s) & 4 ? 'r' : '-') + ((m >> s) & 2 ? 'w' : '-') + ((m >> s) & 1 ? 'x' : '-')).join('');
const addUser = (X, login, groups = []) => { X.users[login] = { uid: 1001 + Object.keys(X.users).length, groups: [login], home: `/home/${login}`, shell: '/bin/bash', locked: false, pw: true }; X.groups[login] = []; for (const g of groups) (X.groups[g] = X.groups[g] || []).push(login); addD(X, `/home/${login}`, { owner: login, group: login, mode: 0o750 }); };

// ========== 1. Lire les droits ==========
const MODES = [0o640, 0o644, 0o660, 0o600];
const read = lmission({
  id: 'lx-z2-lire', zone: 2, n: 1, minutes: 11,
  title: 'Les trois cadenas',
  words: ['rwx', 'ugo'],
  variant: () => { const [p] = somePeople(1); return { p, dep: pick(DEPS), mode: pick(MODES) }; },
  ticket: (v) => tk(v, CAT, 'Qui peut lire ce fichier ?', `Le fichier /srv/partage/${v.dep}/salaires.ods est sensible. À qui appartient-il, à quel groupe, et que peuvent faire les membres du groupe et les autres ?`, 'ls -l et lire les droits.', 'On sait qui peut lire.'),
  intro: () => '🧭 ls -l montre les droits au début de la ligne : -rw-r----- . Le 1er caractère : - = fichier, d = dossier. Puis 3 groupes de 3 lettres : le PROPRIÉTAIRE (u), le GROUPE (g), les AUTRES (o). r = lire, w = écrire (modifier), x = exécuter (ou entrer, pour un dossier), - = pas le droit. Ensuite viennent le nom du propriétaire et celui du groupe.',
  schema: () => flow([['👤', 'u : rw-', 'le propriétaire'], ['👥', 'g : r--', 'le groupe'], ['🌍', 'o : ---', 'les autres']], -1),
  kid: () => 'Chaque fichier Linux a trois séries de droits : le propriétaire, le groupe et les autres. Pour chacun : lire (r), écrire (w), exécuter (x). On les voit au début de la ligne avec ls -l. « Permission denied » veut presque toujours dire qu’un de ces droits manque.',
  compare: () => [
    ['👤', 'u', 'Le propriétaire.'],
    ['👥', 'g', 'Les membres du groupe.'],
    ['🌍', 'o', 'Tous les autres comptes.'],
    ['🔑', 'r w x', 'Lire, écrire, exécuter. Un - = droit absent.'],
  ],
  paths: (v) => paths([`ls -l /srv/partage/${v.dep}`]),
  notes: () => ['root passe outre tous les droits : il peut tout lire.'],
  sim(v, S) { const g = v.mode & 0o070, o = v.mode & 0o007; const w = lxWorld(v, { setup: (X) => { addUser(X, v.p.login, [v.dep]); addD(X, `/srv/partage/${v.dep}`, { group: v.dep, mode: 0o775 }); addF(X, `/srv/partage/${v.dep}/salaires.ods`, 'ods', { owner: v.p.login, group: v.dep, mode: v.mode, size: 48213 }); addF(X, `/srv/partage/${v.dep}/planning.ods`, 'ods', { owner: 'admin', group: v.dep, mode: 0o664, size: 12002 }); } });
    return lxSim(S, w, [{ id: 'q', kind: 'ask', title: '🔐 Les cadenas', questions: [{ q: 'Propriétaire du fichier :', a: [v.p.login], ph: 'login', why: v.p.login }, { q: 'Groupe du fichier :', a: [v.dep], ph: 'groupe', why: v.dep }] }, { id: 'c', kind: 'choose', title: '🔑 Qui peut quoi ?', questions: [{ q: 'Les membres du groupe peuvent…', options: [{ t: 'lire et modifier', ok: g === 0o060, f: `Regarde les lettres 5 à 7 : ${RWX(v.mode).slice(3, 6)}.` }, { t: 'seulement lire', ok: g === 0o040, f: `Regarde les lettres 5 à 7 : ${RWX(v.mode).slice(3, 6)}.` }, { t: 'rien', ok: g === 0, f: `Regarde les lettres 5 à 7 : ${RWX(v.mode).slice(3, 6)}.` }] }, { q: 'Les autres (ni propriétaire, ni groupe) peuvent…', options: [{ t: 'lire', ok: o === 0o004, f: `Les 3 dernières lettres : ${RWX(v.mode).slice(6)}.` }, { t: 'rien', ok: o === 0, f: `Les 3 dernières lettres : ${RWX(v.mode).slice(6)}.` }] }] }]); },
  objectives: [connect(), run('Affiche les droits du dossier.', (v) => `ls -l /srv/partage/${v.dep}`, (e, v) => used(e, 'ls') && /-[a-z]*l/.test(e.line) && /salaires/.test(e.out || '')), exObj('q', 'Note le propriétaire et le groupe.', (v) => `${v.p.login} · ${v.dep}`), exObj('c', 'Dis qui peut quoi.', (v) => RWX(v.mode))],
  lesson: () => ['- ou d, puis u g o.', 'r lire, w écrire, x exécuter.', 'Puis propriétaire et groupe.'],
  flemme: () => 'Propriétaire, groupe, autres : rwx.',
});

// ========== 2. chmod en chiffres ==========
const chmod = lmission({
  id: 'lx-z2-chmod', zone: 2, n: 2, minutes: 11,
  title: 'Le code du cadenas',
  words: ['chmod', 'octal'],
  variant: () => ({ f: pick(['acces-bdd.txt', 'cle-api.txt', 'compte-sauvegarde.txt']), share: pick([0o640, 0o600]) }),
  ticket: (v) => tk(v, CAT, 'Mot de passe lisible par tous', `Le fichier /srv/scripts/${v.f} contient un mot de passe, et TOUT LE MONDE peut le lire. Mets-lui les droits ${v.share === 0o600 ? '600 (seul le propriétaire lit et écrit)' : '640 (le propriétaire lit et écrit, le groupe lit, les autres rien)'}.`, 'chmod.', 'Le secret est protégé.'),
  intro: () => '🧭 chmod change les droits. Le plus simple : 3 chiffres, un pour u, un pour g, un pour o. On additionne : r = 4, w = 2, x = 1. rw- = 4+2 = 6, r-- = 4, rwx = 7, --- = 0. Donc chmod 640 fichier = rw-r----- . On peut aussi écrire en lettres : chmod o-r (enlever la lecture aux autres), chmod u+x (donner l’exécution au propriétaire).',
  schema: () => flow([['4', 'r', 'lire'], ['2', 'w', 'écrire'], ['1', 'x', 'exécuter']], -1),
  kid: () => 'chmod change les droits avec trois chiffres : propriétaire, groupe, autres. Lire vaut 4, écrire 2, exécuter 1, et on additionne. 640 : le propriétaire lit et écrit, le groupe lit, les autres n’ont rien. 777 donne tout à tout le monde : ce n’est jamais une bonne réparation.',
  compare: () => [
    ['🔢', '640', 'rw- pour le propriétaire, r-- pour le groupe, --- pour les autres.'],
    ['6', 'rw-', '4 + 2 : lire et écrire.'],
    ['0', '---', 'Aucun droit.'],
  ],
  paths: (v) => paths([`ls -l /srv/scripts/${v.f}`, `chmod ${oct(v.share)} /srv/scripts/${v.f}`]),
  notes: () => ['Les codes à connaître : 644 (fichier normal), 600 (secret), 755 (script ou dossier), 700 (dossier privé), 770 (dossier d’équipe).'],
  sim(v, S) { const w = lxWorld(v, { setup: (X) => { addD(X, '/srv/scripts', { owner: 'admin', group: 'admin', mode: 0o755 }); addF(X, `/srv/scripts/${v.f}`, 'utilisateur=svc_sauvegarde\nmotdepasse=Exemple-Invente-42\n', { owner: 'admin', group: 'admin', mode: 0o644 }); } });
    return lxSim(S, w, [{ id: 'q', kind: 'ask', title: '🔢 Calcule', questions: [{ q: 'rwxr-xr-x en chiffres :', a: ['755'], ph: '3 chiffres', why: '7 (4+2+1), 5 (4+1), 5 (4+1).' }, { q: 'rw-rw---- en chiffres :', a: ['660'], ph: '3 chiffres', why: '6 (4+2), 6 (4+2), 0.' }] }]); },
  objectives: [connect(), exObj('q', 'Calcule les codes.', '755 · 660'), state('Protège le fichier.', (v) => `chmod ${oct(v.share)} /srv/scripts/${v.f}`, (X, v) => (X.fs.get(`/srv/scripts/${v.f}`)?.mode & 0o777) === v.share, 'Le code est dans le ticket.')],
  lesson: () => ['r4 w2 x1, on additionne.', 'u g o = 3 chiffres.', '600 = secret.'],
  flemme: () => 'r = 4, w = 2, x = 1.',
});

// ========== 3. chown ==========
const chown = lmission({
  id: 'lx-z2-chown', zone: 2, n: 3, minutes: 11,
  title: 'Changer de propriétaire',
  words: ['chown', 'ugo'],
  variant: () => { const [p] = somePeople(1); return { p, dep: pick(DEPS), proj: pick(['catalogue-2027', 'appel-offres', 'inventaire']) }; },
  ticket: (v) => tk(v, CAT, 'Impossible d’écrire dans le dossier', `${v.p.full} (${v.p.login}) ne peut rien enregistrer dans /srv/projets/${v.proj} : quelqu’un l’a créé avec sudo, donc il appartient à root. Donne le dossier (et tout son contenu) à ${v.p.login}, groupe ${v.dep}.`, 'sudo chown -R.', 'Le dossier est à la bonne personne.'),
  intro: () => '🧭 chown utilisateur:groupe fichier = changer le propriétaire ET le groupe. -R = dans tout le dossier (récursif). Seul root peut le faire : sudo chown -R sophie:compta /srv/projets/x . Piège classique : quand on crée un dossier avec sudo, il appartient à root, et personne d’autre ne peut écrire dedans.',
  schema: () => flow([['👑', 'root:root', 'avant'], ['🔁', 'sudo chown -R', ''], ['👤', 'login:groupe', 'après']], -1),
  kid: () => 'Chaque fichier appartient à un compte et à un groupe. Si on crée un fichier avec sudo, il appartient à root, et la personne ne peut plus le modifier. chown change le propriétaire. Avec -R, il s’applique à tout le contenu du dossier.',
  compare: () => [
    ['👤', 'chown', 'sudo chown compte:groupe fichier'],
    ['🔁', '-R', 'Pour le dossier et tout ce qu’il contient. Bien vérifier le chemin.'],
  ],
  paths: (v) => paths([`ls -l /srv/projets`, `sudo chown -R ${v.p.login}:${v.dep} /srv/projets/${v.proj}`]),
  notes: () => ['chgrp groupe fichier ne change que le groupe.'],
  sim(v, S) { const w = lxWorld(v, { setup: (X) => { addUser(X, v.p.login, [v.dep]); addD(X, '/srv/projets', { group: 'users', mode: 0o775 }); addD(X, `/srv/projets/${v.proj}`, { mode: 0o755 }); addD(X, `/srv/projets/${v.proj}/brouillons`, { mode: 0o755 }); addF(X, `/srv/projets/${v.proj}/sommaire.odt`, 'odt'); addF(X, `/srv/projets/${v.proj}/brouillons/v1.odt`, 'odt'); } });
    return lxSim(S, w); },
  objectives: [connect(), run('Regarde à qui appartient le dossier.', 'ls -l /srv/projets', (e, v) => used(e, 'ls') && /l/.test(e.line) && (e.out || '').includes(v.proj)), state('Donne le dossier et son contenu.', (v) => `sudo chown -R ${v.p.login}:${v.dep} /srv/projets/${v.proj}`, (X, v) => [...X.fs.keys()].filter((k) => k === `/srv/projets/${v.proj}` || k.startsWith(`/srv/projets/${v.proj}/`)).every((k) => X.fs.get(k).owner === v.p.login && X.fs.get(k).group === v.dep), 'N’oublie pas -R, pour tout le contenu, et sudo.')],
  lesson: () => ['chown user:groupe.', '-R = tout le dossier.', 'Créé avec sudo = à root.'],
  flemme: () => 'sudo chown -R compte:groupe dossier',
});

// ========== 4. Exécutable ==========
const exe = lmission({
  id: 'lx-z2-exec', zone: 2, n: 4, minutes: 10,
  title: 'Le bouton marche',
  words: ['executable', 'chmod'],
  variant: () => ({ s: pick(['nettoyage.sh', 'rapport.sh', 'verif-disque.sh']) }),
  ticket: (v) => tk(v, CAT, 'Le script ne se lance pas', `J’ai copié le script /srv/scripts/${v.s} sur le serveur, mais « ./${v.s} » répond « Permission non accordée ». Rends-le exécutable et lance-le.`, 'chmod +x puis ./script.', 'Le script tourne.'),
  intro: () => '🧭 Sous Linux, un fichier n’est PAS un programme juste parce qu’il finit par .sh : il lui faut le droit x (exécuter). chmod +x script.sh (ou chmod 755). Puis on le lance avec ./script.sh (le ./ veut dire « celui qui est ICI », dans le dossier courant) ou avec son chemin complet.',
  schema: () => flow([['📄', 'rw-', 'pas x'], ['➕', 'chmod +x', ''], ['▶️', './script.sh', 'il tourne']], -1),
  kid: () => 'Un script doit avoir le droit d’exécution (x) pour être lancé. Un fichier copié ou créé avec un éditeur ne l’a pas. On obtient alors « Permission denied ». chmod +x l’ajoute. Pour lancer un script du dossier courant, on écrit ./ devant son nom.',
  compare: () => [
    ['▶️', 'x', 'Le droit d’exécuter.'],
    ['📍', './', '« Dans ce dossier ». Sans ./, Linux répond « command not found ».'],
  ],
  paths: (v) => paths(['cd /srv/scripts', `./${v.s}`, `chmod +x ${v.s}`, `./${v.s}`]),
  notes: () => ['Un script commence par la ligne #!/bin/bash (le « shebang ») : elle dit quel programme doit le lire.'],
  sim(v, S) { const w = lxWorld(v, { setup: (X) => { addD(X, '/srv/scripts', { owner: 'admin', group: 'admin', mode: 0o755 }); addF(X, `/srv/scripts/${v.s}`, '#!/bin/bash\n# Script d’exemple\necho "Début : $(date +%F)"\necho "Tout est en ordre."\n', { owner: 'admin', group: 'admin', mode: 0o644 }); } });
    return lxSim(S, w, [{ id: 'q', kind: 'choose', title: '▶️ ./', questions: [{ q: 'Que veut dire le ./ devant ./nettoyage.sh ?', options: [{ t: 'Le fichier qui est dans le dossier où je suis', ok: true }, { t: 'Lancer en administrateur', f: 'Non, ça c’est sudo.' }, { t: 'Supprimer le fichier', f: 'Non : . = ici, / = dedans.' }] }] }]); },
  objectives: [connect(), state('Rends le script exécutable.', (v) => `chmod +x /srv/scripts/${v.s}`, (X, v) => ((X.fs.get(`/srv/scripts/${v.s}`)?.mode || 0) & 0o100) > 0), act2('Lance-le.', (v) => `./${v.s}`), exObj('q', 'Réponds.', 'Le fichier d’ici.')],
  lesson: () => ['x = exécutable.', 'chmod +x.', './script.sh.'],
  flemme: () => 'chmod +x script.sh, puis ./script.sh',
});
function act2(text, sol) { return { text, solution: sol, type: 'cmd', hints: ['./ puis le nom du script, depuis /srv/scripts (ou son chemin complet).', 'Il faut d’abord le droit x.'], done: (e, v) => e.type === 'lx-script' && e.ok && e.path === `/srv/scripts/${v.s}` }; }

// ========== 5. Le dossier d'équipe ==========
const team = lmission({
  id: 'lx-z2-equipe', zone: 2, n: 5, minutes: 12,
  title: 'La salle de l’équipe',
  words: ['chgrp', 'octal'],
  variant: () => ({ dep: pick(DEPS) }),
  ticket: (v) => tk(v, CAT, 'Dossier réservé à l’équipe', `Le dossier /srv/partage/${v.dep} doit être réservé au groupe ${v.dep} : les membres du groupe peuvent tout faire (lire, écrire, entrer), les autres RIEN. Il appartient à root. Règle son groupe et ses droits.`, 'chgrp puis chmod 770.', 'Seule l’équipe entre.'),
  intro: () => '🧭 Pour un dossier d’équipe : le groupe du dossier = l’équipe (sudo chgrp compta /srv/partage/compta), puis les droits 770 (rwx pour le propriétaire, rwx pour le groupe, rien pour les autres). Pour un DOSSIER, x veut dire « avoir le droit d’entrer dedans » : sans x, même avec r, on ne peut pas y aller.',
  schema: () => flow([['👥', 'chgrp', 'le groupe'], ['🔢', 'chmod 770', 'rwxrwx---'], ['🚫', 'Les autres', 'dehors']], -1),
  kid: () => 'Sur un dossier, le droit x permet d’y entrer. Avec 770, le propriétaire et le groupe ont tous les droits, les autres aucun. On met les personnes de l’équipe dans le groupe. Une personne ajoutée au groupe doit se reconnecter pour que ça marche.',
  compare: () => [
    ['📁', 'x sur un dossier', 'Le droit d’y entrer.'],
    ['👥', '770', 'Tout pour le propriétaire et le groupe.'],
    ['🚫', '---', 'Rien pour les autres.'],
  ],
  paths: (v) => paths([`ls -ld /srv/partage/${v.dep}`, `sudo chgrp ${v.dep} /srv/partage/${v.dep}`, `sudo chmod 770 /srv/partage/${v.dep}`]),
  notes: () => ['ls -ld dossier montre les droits du dossier lui-même (et pas son contenu).', 'Pour que les nouveaux fichiers prennent aussi le groupe : chmod g+s (le « setgid »). On le verra plus tard.'],
  sim(v, S) { const w = lxWorld(v, { setup: (X) => { X.groups[v.dep] = X.groups[v.dep] || []; addD(X, `/srv/partage/${v.dep}`, { mode: 0o755 }); addF(X, `/srv/partage/${v.dep}/a-lire.txt`, 'Bienvenue', { group: 'root' }); } });
    return lxSim(S, w, [{ id: 'q', kind: 'choose', title: '🚪 Le x', questions: [{ q: 'Un dossier en r-- pour toi (pas de x). Tu peux…', options: [{ t: 'voir les noms, mais pas entrer ni ouvrir', ok: true }, { t: 'tout faire', f: 'Sans x, on ne peut pas entrer dans un dossier.' }, { t: 'tout supprimer', f: 'Non : il faudrait w ET x.' }] }] }]); },
  objectives: [connect(), state('Mets le groupe de l’équipe.', (v) => `sudo chgrp ${v.dep} /srv/partage/${v.dep}`, (X, v) => X.fs.get(`/srv/partage/${v.dep}`)?.group === v.dep), state('Mets les droits 770.', (v) => `sudo chmod 770 /srv/partage/${v.dep}`, (X, v) => (X.fs.get(`/srv/partage/${v.dep}`)?.mode & 0o777) === 0o770), exObj('q', 'Réponds.', 'Voir les noms seulement.')],
  lesson: () => ['chgrp = le groupe.', '770 = l’équipe seulement.', 'x sur un dossier = entrer.'],
  flemme: () => 'chown pour le groupe, chmod 770.',
});

// ========== 6. 👑 Le coffre de la direction ==========
const boss = lmission({
  id: 'lx-z2-boss', zone: 2, n: 6, boss: true, minutes: 15,
  title: 'Le coffre de la direction',
  words: ['chmod', 'chown', 'executable'],
  variant: () => { const [p] = somePeople(1); return { p }; },
  ticket: (v) => tk(v, CAT, 'Les dossiers de la direction', `1) Le dossier /srv/partage/direction doit appartenir à ${v.p.login} (${v.p.full}), groupe direction, droits 770. 2) Le fichier budget.ods dedans : le groupe doit pouvoir le MODIFIER, les autres rien (660). 3) Le script /srv/scripts/export.sh doit être exécutable ; lance-le pour vérifier.`, 'chown, chmod, +x.', 'Le coffre est fermé.'),
  intro: () => '👑 Tout ce que tu as vu : ls -l pour lire, sudo chown -R user:groupe, chmod en chiffres (r4 w2 x1), chmod +x et ./script.sh.',
  schema: () => flow([['🏷️', 'chown', 'direction'], ['🔢', '770 / 660', 'chmod'], ['▶️', '+x', 'export.sh']], -1),
  kid: () => 'Un dossier inaccessible a souvent deux causes : le mauvais propriétaire et les mauvais droits. On lit d’abord avec ls -l, puis on corrige avec chown et chmod. On teste ensuite avec le compte de la personne, pas avec root, qui a accès à tout.',
  compare: () => [
    ['👤', 'chown', 'Le bon propriétaire et le bon groupe.'],
    ['🔢', '770', 'Tout pour l’équipe, rien pour les autres.'],
    ['▶️', '+x', 'Le script peut s’exécuter.'],
  ],
  paths: (v) => paths([`sudo chown -R ${v.p.login}:direction /srv/partage/direction`, 'sudo chmod 770 /srv/partage/direction', 'sudo chmod 660 /srv/partage/direction/budget.ods', 'chmod +x /srv/scripts/export.sh', '/srv/scripts/export.sh']),
  notes: () => ['Ordre conseillé : d’abord le propriétaire (chown), ensuite les droits (chmod).'],
  sim(v, S) { const w = lxWorld(v, { setup: (X) => { addUser(X, v.p.login, ['direction']); addD(X, '/srv/partage/direction', { mode: 0o755 }); addF(X, '/srv/partage/direction/budget.ods', 'ods', { mode: 0o644 }); addD(X, '/srv/scripts', { owner: 'admin', group: 'admin', mode: 0o755 }); addF(X, '/srv/scripts/export.sh', '#!/bin/bash\necho "Export terminé."\n', { owner: 'admin', group: 'admin', mode: 0o644 }); } });
    return lxSim(S, w); },
  objectives: [connect(), state('Le dossier : propriétaire et groupe.', (v) => `sudo chown -R ${v.p.login}:direction /srv/partage/direction`, (X, v) => X.fs.get('/srv/partage/direction')?.owner === v.p.login && X.fs.get('/srv/partage/direction').group === 'direction'), state('Le dossier : droits 770.', 'sudo chmod 770 /srv/partage/direction', (X) => (X.fs.get('/srv/partage/direction')?.mode & 0o777) === 0o770), state('Le budget : 660, groupe direction.', 'sudo chmod 660 /srv/partage/direction/budget.ods', (X) => (X.fs.get('/srv/partage/direction/budget.ods')?.mode & 0o777) === 0o660 && X.fs.get('/srv/partage/direction/budget.ods').group === 'direction', 'Le groupe du fichier doit aussi être direction (chown -R sur le dossier le fait).'), { text: 'Rends le script exécutable et lance-le.', solution: 'chmod +x /srv/scripts/export.sh puis /srv/scripts/export.sh', type: 'cmd', hints: ['chmod +x, puis le chemin complet du script.', 'Il faut d’abord le x.'], done: (e) => e.type === 'lx-script' && e.ok && e.path === '/srv/scripts/export.sh' }],
  lesson: () => ['chown puis chmod.', '770 dossier, 660 fichier d’équipe.', '+x pour un script.'],
  flemme: () => 'ls -l, chown, chmod, puis tester.',
});

export const LX_Z2 = [read, chmod, chown, exe, team, boss];
