// Île Linux · Zone 1 · Fichiers et dossiers : créer (mkdir, touch), copier / déplacer (cp, mv), supprimer (rm), chercher
// (find, grep), modifier avec nano, et le boss « le grand rangement ».
import { pick, rint, flow, exObj, lmission, lxWorld, lxSim, connect, run, ranCmd, state, used, tk, paths, addD, addF, SRV } from './lx-common.js';

const CAT = 'Fichiers et dossiers';
const PROJ = ['chantier-nord', 'salon-2027', 'audit-qualite', 'refonte-site'];

// ========== 1. Créer ==========
const mk = lmission({
  id: 'lx-z1-creer', zone: 1, n: 1, minutes: 10,
  title: 'Les nouvelles étagères',
  words: ['mkdir', 'chemin'],
  variant: () => ({ p: pick(PROJ) }),
  ticket: (v) => tk(v, CAT, 'Dossier pour un projet', `Crée sur ${SRV} le dossier /srv/projets/${v.p}, avec dedans deux sous-dossiers : docs et photos, et un fichier vide LISEZMOI.txt.`, 'mkdir et touch.', 'Le dossier du projet est prêt.'),
  intro: () => '🧭 mkdir = créer un dossier (mkdir -p /a/b/c crée aussi les dossiers parents qui manquent). touch fichier = créer un fichier vide. On peut donner plusieurs noms d’un coup : mkdir docs photos. Pas d’espaces ni d’accents dans les noms : utilise - ou _.',
  schema: () => flow([['📁', 'mkdir -p', 'le dossier'], ['📂', 'docs photos', 'les sous-dossiers'], ['📄', 'touch', 'le fichier']], -1),
  kid: () => 'mkdir crée un dossier, touch crée un fichier vide. Avec -p, mkdir crée aussi les dossiers intermédiaires qui manquent. Sans -p, on obtient « No such file or directory ». On évite les espaces dans les noms : ils compliquent toutes les commandes.',
  compare: () => [
    ['📁', 'mkdir', 'Créer un ou plusieurs dossiers.'],
    ['📄', 'touch', 'Créer un fichier vide.'],
    ['➕', '-p', 'Créer aussi les dossiers parents.'],
  ],
  paths: (v) => paths([`mkdir -p /srv/projets/${v.p}`, `cd /srv/projets/${v.p}`, 'mkdir docs photos', 'touch LISEZMOI.txt']),
  notes: () => ['Ici /srv/projets appartient au groupe « users » dont admin fait partie : pas besoin de sudo.'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { addD(X, '/srv/projets', { group: 'users', mode: 0o775 }); addD(X, '/srv/projets/archives', { group: 'users', mode: 0o775 }); } })); },
  objectives: [connect(), state('Crée le dossier du projet.', (v) => `mkdir -p /srv/projets/${v.p}`, (X, v) => X.fs.get(`/srv/projets/${v.p}`)?.dir), state('Crée les sous-dossiers docs et photos.', (v) => `mkdir /srv/projets/${v.p}/docs /srv/projets/${v.p}/photos`, (X, v) => X.fs.get(`/srv/projets/${v.p}/docs`)?.dir && X.fs.get(`/srv/projets/${v.p}/photos`)?.dir), state('Crée le fichier LISEZMOI.txt.', (v) => `touch /srv/projets/${v.p}/LISEZMOI.txt`, (X, v) => X.fs.get(`/srv/projets/${v.p}/LISEZMOI.txt`)?.dir === false, 'Le nom exact : LISEZMOI.txt (majuscules comprises).')],
  lesson: () => ['mkdir (-p) = dossier.', 'touch = fichier vide.', 'Pas d’espaces dans les noms.'],
  flemme: () => 'mkdir -p, touch.',
});

// ========== 2. Copier, déplacer, renommer ==========
const cp = lmission({
  id: 'lx-z1-copier', zone: 1, n: 2, minutes: 11,
  title: 'Le déménagement',
  words: ['cpmv', 'cheminrel'],
  variant: () => ({ f: pick(['tarifs', 'planning', 'contacts']), y: pick([2025, 2026]) }),
  ticket: (v) => tk(v, CAT, 'Ranger les fichiers', `Dans /home/admin : 1) fais une COPIE de sauvegarde de ${v.f}.csv appelée ${v.f}.csv.bak, 2) DÉPLACE le fichier rapport-${v.y}.pdf dans le dossier /srv/archives.`, 'cp et mv.', 'Tout est rangé.'),
  intro: () => '🧭 cp source destination = copier (l’original reste). mv source destination = déplacer (l’original part) ; mv sert AUSSI à renommer (mv ancien nouveau). Pour un dossier entier : cp -r. Attention : si la destination existe déjà, elle est écrasée sans prévenir.',
  schema: () => flow([['📄', 'cp', 'une copie'], ['🚚', 'mv', 'déplacer'], ['🏷️', 'mv', 'renommer']], -1),
  kid: () => 'cp copie un fichier : l’original reste. mv le déplace ou le renomme. Avant de modifier un réglage, on fait toujours une copie en .bak. Attention : les deux commandes remplacent un fichier du même nom sans demander.',
  compare: () => [
    ['📄', 'cp', 'Copier. cp -r pour un dossier entier.'],
    ['➡️', 'mv', 'Déplacer ou renommer.'],
    ['.bak', 'Copie de secours', 'cp fichier fichier.bak avant toute modification.'],
  ],
  paths: (v) => paths([`cp ${v.f}.csv ${v.f}.csv.bak`, `mv rapport-${v.y}.pdf /srv/archives/`]),
  notes: () => ['Avant de modifier un fichier de réglages, on en fait TOUJOURS une copie .bak : on peut revenir en arrière.'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { addF(X, `/home/admin/${v.f}.csv`, 'nom;valeur\nA;1\nB;2\n', { owner: 'admin', group: 'admin' }); addF(X, `/home/admin/rapport-${v.y}.pdf`, 'PDF', { owner: 'admin', group: 'admin', size: 240000 }); addD(X, '/srv/archives', { group: 'users', mode: 0o775 }); } }), [{ id: 'q', kind: 'choose', title: '🚚 cp ou mv ?', questions: [{ q: 'Après « mv a.txt b.txt », combien de fichiers ?', options: [{ t: 'Un seul : b.txt', ok: true }, { t: 'Deux : a.txt et b.txt', f: 'Ça, c’est cp. mv renomme : a.txt devient b.txt.' }] }] }]); },
  objectives: [connect(), state('Fais la copie .bak.', (v) => `cp ${v.f}.csv ${v.f}.csv.bak`, (X, v) => X.fs.has(`/home/admin/${v.f}.csv.bak`) && X.fs.has(`/home/admin/${v.f}.csv`), 'cp garde l’original.'), state('Déplace le rapport dans /srv/archives.', (v) => `mv rapport-${v.y}.pdf /srv/archives/`, (X, v) => X.fs.has(`/srv/archives/rapport-${v.y}.pdf`) && !X.fs.has(`/home/admin/rapport-${v.y}.pdf`), 'mv : l’original doit disparaître de /home/admin.'), exObj('q', 'Réponds.', 'Un seul.')],
  lesson: () => ['cp = copier.', 'mv = déplacer ou renommer.', '.bak avant de modifier.'],
  flemme: () => 'cp copie, mv déplace ou renomme.',
});

// ========== 3. Supprimer ==========
const rm = lmission({
  id: 'lx-z1-supprimer', zone: 1, n: 3, minutes: 10,
  title: 'Pas de corbeille',
  words: ['rm', 'joker'],
  variant: () => ({ n: rint(3, 6) }),
  ticket: (v) => tk(v, CAT, 'Fichiers temporaires', `Le dossier /srv/appli/tmp est plein de fichiers .tmp inutiles. Supprime TOUS les fichiers .tmp, mais garde le fichier config.ini qui est à côté. Puis supprime le dossier vide /srv/appli/ancien.`, 'rm *.tmp et rmdir.', 'Le ménage est fait.'),
  intro: () => '🧭 rm fichier = supprimer. ATTENTION : sous Linux il n’y a PAS de corbeille, c’est définitif. Le joker * remplace « n’importe quoi » : rm *.tmp supprime tous les fichiers qui finissent par .tmp. Avant, vérifie avec ls *.tmp ce qui va partir. rmdir supprime un dossier VIDE ; rm -r supprime un dossier et tout son contenu (très dangereux).',
  schema: () => flow([['👀', 'ls *.tmp', 'vérifier'], ['🗑️', 'rm *.tmp', 'supprimer'], ['📁', 'rmdir', 'dossier vide']], -1),
  kid: () => 'rm supprime tout de suite, sans corbeille. Une erreur est définitive, sauf si on a une sauvegarde. Avec le signe *, on peut viser plusieurs fichiers d’un coup. On lance donc d’abord ls avec le même motif, pour voir ce qui sera supprimé.',
  compare: () => [
    ['🗑️', 'rm', 'Supprime un fichier. rm -r supprime un dossier et tout son contenu.'],
    ['*️⃣', '*', 'Remplace n’importe quels caractères : *.log.'],
    ['👀', 'ls d’abord', 'Même motif, mais sans danger.'],
  ],
  paths: () => paths(['cd /srv/appli/tmp', 'ls *.tmp', 'rm *.tmp', 'rmdir /srv/appli/ancien']),
  notes: () => ['La commande la plus dangereuse : sudo rm -rf /  (efface tout le serveur). Ne la tape jamais.', 'rm -i demande une confirmation pour chaque fichier.'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { addD(X, '/srv/appli/tmp', { owner: 'admin', group: 'admin' }); for (let i = 1; i <= v.n; i++) addF(X, `/srv/appli/tmp/sess-${1000 + i * 7}.tmp`, 'x', { owner: 'admin', group: 'admin' }); addF(X, '/srv/appli/tmp/config.ini', '[appli]\nport=8080\n', { owner: 'admin', group: 'admin' }); addD(X, '/srv/appli/ancien', { owner: 'admin', group: 'admin' }); X.fs.get('/srv/appli').owner = 'admin'; } }), [{ id: 'q', kind: 'choose', title: '🗑️ Le joker', questions: [{ q: 'Que supprime « rm *.tmp » ?', options: [{ t: 'Tous les fichiers qui finissent par .tmp', ok: true }, { t: 'Le fichier qui s’appelle « *.tmp »', f: '* est un joker : il remplace n’importe quel début de nom.' }, { t: 'Tout le dossier', f: 'Non : seulement ce qui finit par .tmp.' }] }] }]); },
  objectives: [connect(), exObj('q', 'Réponds.', 'Tous les .tmp.'), state('Supprime les fichiers .tmp (et seulement eux).', 'rm /srv/appli/tmp/*.tmp', (X) => ![...X.fs.keys()].some((k) => k.startsWith('/srv/appli/tmp/') && k.endsWith('.tmp')) && X.fs.has('/srv/appli/tmp/config.ini'), 'config.ini doit rester.'), state('Supprime le dossier vide ancien.', 'rmdir /srv/appli/ancien', (X) => !X.fs.has('/srv/appli/ancien'))],
  lesson: () => ['Pas de corbeille.', '* = joker.', 'ls avant rm.'],
  flemme: () => 'ls motif, vérifier, puis rm motif.',
});

// ========== 4. Chercher ==========
const find = lmission({
  id: 'lx-z1-chercher', zone: 1, n: 4, minutes: 11,
  title: 'Le fichier perdu',
  words: ['find', 'grep'],
  variant: () => ({ dir: pick(['compta', 'rh', 'commercial']), port: pick([8080, 8443, 9090]) }),
  ticket: (v) => tk(v, CAT, 'Où est le fichier ?', `Quelqu’un a rangé le fichier budget-2027.xlsx quelque part dans /srv. Dis-moi dans quel dossier il est. Et dans le fichier /etc/appli/appli.conf, quel est le port configuré (la ligne « port ») ?`, 'find et grep.', 'Le fichier est retrouvé.'),
  intro: () => '🧭 find /dossier -name "nom" = chercher un fichier par son nom (dans le dossier et tous ses sous-dossiers ; on peut utiliser le joker * : -name "*.xlsx"). grep mot fichier = afficher les lignes d’un fichier qui contiennent ce mot (grep -i : sans faire attention aux majuscules ; grep -r : dans tout un dossier).',
  schema: () => flow([['🔍', 'find', 'par le nom'], ['📄', 'grep', 'dans le texte'], ['🎯', 'Trouvé', '']], -1),
  kid: () => 'find cherche des fichiers par leur nom. grep cherche un texte à l’intérieur des fichiers. On utilise find quand on connaît le nom, grep quand on connaît un mot du contenu. Sans sudo, certains dossiers renvoient « Permission denied ».',
  compare: () => [
    ['🔍', 'find', 'find /srv -name "*.pdf" : par le nom.'],
    ['📝', 'grep', 'grep -r "mot" /etc : par le contenu.'],
  ],
  paths: () => paths(['find /srv -name "budget*"', 'grep port /etc/appli/appli.conf']),
  notes: () => ['find / -name … cherche dans TOUT le serveur, mais affiche plein de « Permission non accordée » : ajoute sudo, ou cherche dans un dossier plus précis.'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { for (const d of ['compta', 'rh', 'commercial']) { addD(X, `/srv/partage/${d}/2026`, { group: 'users' }); addF(X, `/srv/partage/${d}/2026/notes.txt`, 'notes', { group: 'users' }); } addF(X, `/srv/partage/${v.dir}/2026/budget-2027.xlsx`, 'xlsx', { group: 'users', size: 88000 }); addF(X, '/etc/appli/appli.conf', `# Réglages de l’appli\nnom=Gestion\nport=${v.port}\nlog=/var/log/appli.log\n`); } }), [{ id: 'q', kind: 'ask', title: '🔍 Trouvé ?', questions: [{ q: 'Dossier qui contient budget-2027.xlsx :', a: [`/srv/partage/${v.dir}/2026`, `/srv/partage/${v.dir}/2026/`], ph: '/srv/…', why: `/srv/partage/${v.dir}/2026` }, { q: 'Port configuré :', a: [String(v.port)], ph: 'nombre', why: String(v.port) }] }]); },
  objectives: [connect(), run('Cherche le fichier dans /srv.', 'find /srv -name "budget*"', (e) => used(e, 'find') && /\/srv/.test(e.line) && /budget/.test(e.out || '')), run('Cherche la ligne du port.', 'grep port /etc/appli/appli.conf', (e) => used(e, 'grep') && /appli\.conf/.test(e.line) && /port=/.test(e.out || '')), exObj('q', 'Réponds.', (v) => `/srv/partage/${v.dir}/2026 · ${v.port}`)],
  lesson: () => ['find = par le nom.', 'grep = dans le texte.', '* marche avec find.'],
  flemme: () => 'find = le nom, grep = le contenu.',
});

// ========== 5. Modifier avec nano ==========
const nano = lmission({
  id: 'lx-z1-nano', zone: 1, n: 5, minutes: 12,
  title: 'Le stylo du serveur',
  words: ['nano', 'cpmv'],
  variant: () => ({ old: pick([8080, 8000]), port: pick([8443, 9443]), mail: pick(['support', 'alertes', 'info']) }),
  ticket: (v) => tk(v, CAT, 'Changer un réglage', `Dans /etc/appli/appli.conf : fais d’abord une copie appli.conf.bak, puis change le port ${v.old} en ${v.port} et ajoute une ligne « contact=${v.mail}@entreprise.example ». Le fichier appartient à root.`, 'cp, puis sudo nano.', 'Le réglage est changé.'),
  intro: () => '🧭 nano fichier = ouvrir un fichier texte pour le modifier, directement dans le terminal. On se déplace avec les flèches, on tape. Ctrl + O = enregistrer (O comme « Output »), puis Entrée ; Ctrl + X = quitter. Les fichiers de /etc appartiennent à root : sudo nano /etc/… sinon l’enregistrement est refusé. Et avant : une copie .bak !',
  schema: () => flow([['📄', 'cp … .bak', 'la copie'], ['✏️', 'sudo nano', 'modifier'], ['💾', 'Ctrl+O, Ctrl+X', 'enregistrer']], -1),
  kid: () => 'nano est un éditeur de texte simple, dans la fenêtre du terminal. On l’utilise pour changer un réglage dans /etc. Il faut sudo, sinon l’enregistrement est refusé. On fait une copie du fichier avant de le modifier.',
  compare: () => [
    ['✏️', 'nano', 'sudo nano /etc/fichier'],
    ['💾', 'Ctrl + O', 'Enregistrer, puis Entrée.'],
    ['🚪', 'Ctrl + X', 'Quitter.'],
  ],
  paths: (v) => paths(['sudo cp /etc/appli/appli.conf /etc/appli/appli.conf.bak', 'sudo nano /etc/appli/appli.conf', `port=${v.port}`, `contact=${v.mail}@entreprise.example`, 'Ctrl + O, Ctrl + X']),
  notes: () => ['Ici, les boutons « ^O Écrire » et « ^X Quitter » en bas de nano font la même chose que les touches.', 'Il existe aussi vi / vim, plus puissant mais plus difficile. nano suffit.'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { addF(X, '/etc/appli/appli.conf', `# Réglages de l’appli\nnom=Gestion\nport=${v.old}\nlog=/var/log/appli.log\n`); } })); },
  objectives: [connect(), state('Fais la copie appli.conf.bak.', 'sudo cp /etc/appli/appli.conf /etc/appli/appli.conf.bak', (X, v) => (X.fs.get('/etc/appli/appli.conf.bak')?.content || '').includes(`port=${v.old}`), 'Le dossier /etc/appli appartient à root : sudo cp …'), state('Change le port.', (v) => `sudo nano /etc/appli/appli.conf › port=${v.port}`, (X, v) => /^port=(\d+)$/m.test(X.fs.get('/etc/appli/appli.conf')?.content || '') && (X.fs.get('/etc/appli/appli.conf').content.match(/^port=(\d+)$/m)[1] === String(v.port)), 'sudo nano, change la ligne, Ctrl + O pour enregistrer.'), state('Ajoute la ligne contact.', (v) => `contact=${v.mail}@entreprise.example`, (X, v) => new RegExp(`^contact=${v.mail}@entreprise\\.example\\s*$`, 'm').test(X.fs.get('/etc/appli/appli.conf')?.content || ''))],
  lesson: () => ['.bak d’abord.', 'sudo nano pour /etc.', 'Ctrl+O enregistre, Ctrl+X quitte.'],
  flemme: () => 'cp en .bak, sudo nano, Ctrl+O, Ctrl+X.',
});

// ========== 6. 👑 Le grand rangement ==========
const boss = lmission({
  id: 'lx-z1-boss', zone: 1, n: 6, boss: true, minutes: 15,
  title: 'Le grand rangement',
  words: ['mkdir', 'rm', 'find'],
  variant: () => ({ y: pick([2024, 2025]), n: rint(2, 4), m: rint(2, 4) }),
  ticket: (v) => tk(v, CAT, 'Ménage dans /srv/depot', `Dans /srv/depot c’est le bazar. 1) Crée le dossier /srv/depot/archives-${v.y}. 2) Déplace dedans tous les fichiers qui contiennent ${v.y} dans leur nom. 3) Supprime tous les fichiers .log du dossier. 4) Dans notes.txt, remplace la ligne « statut=a-ranger » par « statut=range ».`, 'mkdir, mv, rm, nano.', 'Le dépôt est rangé.'),
  intro: () => '👑 Tout ce que tu as vu : mkdir, mv avec le joker (mv *2024* archives-2024/), rm *.log (après un ls *.log), et nano pour modifier une ligne. Pas de corbeille : vérifie avant de supprimer.',
  schema: () => flow([['📁', 'mkdir', 'archives'], ['🚚', 'mv *année*', 'ranger'], ['🗑️', 'rm *.log', 'nano notes']], -1),
  kid: () => 'Ranger un dossier de serveur, c’est créer un dossier d’archives, y déplacer les anciens fichiers et supprimer ceux qui ne servent plus. On vérifie avec ls à chaque étape. Un motif trop large déplace ou supprime plus que prévu.',
  compare: () => [
    ['📁', 'mkdir', 'Créer le dossier d’archives.'],
    ['➡️', 'mv *2024*', 'Déplacer tous les fichiers dont le nom contient 2024.'],
    ['🗑️', 'rm *.log', 'Supprimer les fichiers qui finissent par .log.'],
  ],
  paths: (v) => paths(['cd /srv/depot', `mkdir archives-${v.y}`, `mv *${v.y}* archives-${v.y}/`, 'ls *.log', 'rm *.log', 'nano notes.txt']),
  notes: () => ['Le joker *2024* veut dire : « n’importe quoi, puis 2024, puis n’importe quoi ».'],
  sim(v, S) { return lxSim(S, lxWorld(v, { setup: (X) => { addD(X, '/srv/depot', { owner: 'admin', group: 'admin' }); for (let i = 1; i <= v.n; i++) addF(X, `/srv/depot/bilan-${v.y}-0${i}.pdf`, 'pdf', { owner: 'admin', group: 'admin' }); addF(X, '/srv/depot/bilan-2026-01.pdf', 'pdf', { owner: 'admin', group: 'admin' }); for (let i = 1; i <= v.m; i++) addF(X, `/srv/depot/import-${i}.log`, 'log', { owner: 'admin', group: 'admin' }); addF(X, '/srv/depot/notes.txt', 'responsable=Sam Durand\nstatut=a-ranger\n', { owner: 'admin', group: 'admin' }); } })); },
  objectives: [connect(), state('Crée le dossier archives.', (v) => `mkdir /srv/depot/archives-${v.y}`, (X, v) => X.fs.get(`/srv/depot/archives-${v.y}`)?.dir), state('Range les fichiers de l’année dedans.', (v) => `mv /srv/depot/*${v.y}* /srv/depot/archives-${v.y}/`, (X, v) => ![...X.fs.keys()].some((k) => k.startsWith('/srv/depot/bilan-' + v.y)) && [...X.fs.keys()].filter((k) => k.startsWith(`/srv/depot/archives-${v.y}/`)).length === v.n && X.fs.has('/srv/depot/bilan-2026-01.pdf'), 'Seulement les fichiers de l’année du ticket. Le fichier 2026 reste.'), state('Supprime les .log.', 'rm /srv/depot/*.log', (X) => ![...X.fs.keys()].some((k) => k.startsWith('/srv/depot/') && k.endsWith('.log'))), state('Mets à jour notes.txt.', 'nano /srv/depot/notes.txt › statut=range', (X) => /^statut=range\s*$/m.test(X.fs.get('/srv/depot/notes.txt')?.content || '') && !/a-ranger/.test(X.fs.get('/srv/depot/notes.txt').content))],
  lesson: () => ['mkdir, mv *…*, rm *.log.', 'ls avant rm.', 'nano pour une ligne.'],
  flemme: () => 'mkdir, mv, rm, avec ls avant chaque étape.',
});

export const LX_Z1 = [mk, cp, rm, find, nano, boss];
