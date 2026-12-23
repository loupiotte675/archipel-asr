// Île Hacking éthique · Zone 1 · Ton labo : isoler le réseau, découvrir Kali, le mettre à jour, ses outils, le carnet de preuves,
// et le boss « le labo prêt à naviguer ».
import { pirate, lab, hkSim, goKali, cmd, tried, fix, exObj, choose, sort, order, ask, Q, used, pick, rint, NET, LISTE, MOTS } from './hk-common.js';

const isole = pirate({
  z: 1, n: 1, id: 'isole', title: 'La piscine fermée', min: 11, words: ['labo', 'hostonly', 'vm'],
  tk: ['Le labo est-il bien isolé ?', 'Avant de jouer avec des outils d’attaque, vérifie que ton labo ne peut pas toucher le réseau de l’entreprise ni Internet.', 'ip a, puis ping.', 'Le labo est fermé.'],
  intro: `Un labo = des machines virtuelles sur un réseau FERMÉ. Dans l’hyperviseur, trois modes : PONT (la VM est sur le vrai réseau : dangereux), NAT (elle sort sur Internet par ton PC), RÉSEAU PRIVÉ ou « host-only » (elle ne parle qu’au labo : parfait). On vérifie : ip a (mon adresse), ping -c 2 srv-web (le labo répond), ping -c 2 192.168.10.10 (l’entreprise ne doit PAS répondre).`,
  flow: [['🐉', 'Kali', NET + '.50'], ['🔒', 'Réseau privé', 'fermé'], ['🎯', 'srv-web', 'la cible']],
  kid: 'Pour apprendre à nager, on va dans une piscine, pas au milieu de l’océan. Le réseau privé, c’est la piscine avec ses bords.',
  cmp: [['🏊', 'Réseau privé', 'La piscine : tu restes dedans.'], ['🚿', 'NAT', 'La piscine avec un tuyau vers la rivière.'], ['🌊', 'Pont', 'Tu nages directement dans l’océan.']],
  work: ['ip a', 'ping -c 2 srv-web', 'ping -c 2 192.168.10.10'], notes: ['Dans Hyper-V : commutateur « privé » ou « interne ». Dans VirtualBox : « Réseau privé hôte ».', 'On passe en NAT seulement le temps de télécharger les mises à jour.'],
  sim: (v, S) => hkSim(S, lab(v), [sort('tri', '🔌 Quel mode ?', { p: '🔒 Privé', n: '🚿 NAT', b: '🌊 Pont' }, [['Attaquer une machine vulnérable', 'p', 'Une machine vulnérable ne doit jamais voir Internet.'], ['Télécharger les mises à jour de Kali', 'n', 'Il faut sortir sur Internet, sans être visible.'], ['La VM reçoit une adresse du vrai réseau', 'b', 'C’est le mode qui mélange tout.']])]),
  obj: [goKali, cmd('Affiche l’adresse de Kali.', 'ip a', (e) => used(e, 'ip') && /192\.168\.56/.test(e.out)), cmd('Vérifie que la cible du labo répond.', 'ping -c 2 srv-web', (e) => used(e, 'ping') && / 0% /.test(e.out)), tried('Vérifie que le réseau de l’entreprise (192.168.10.10) ne répond PAS.', 'ping -c 2 192.168.10.10', (e) => used(e, 'ping') && /192\.168\.10\.10/.test(e.line) && /100% /.test(e.out), 'Ici, 100 % de perte est une bonne nouvelle !'), exObj('tri', 'Choisis le bon mode.', 'Attaquer = privé, télécharger = NAT, vrai réseau = pont.')],
  lesson: ['Labo = réseau privé, fermé.', 'Jamais de machine vulnérable en mode pont.', 'On vérifie avec ping.'], fl: 'Apprendre à nager dans la piscine, pas dans l’océan.',
});

const kali = pirate({
  z: 1, n: 2, id: 'kali', title: 'Le coffre à outils', min: 10, words: ['kali', 'distribution'],
  tk: ['Fais connaissance avec Kali', 'Note la version de Kali et de son noyau pour la fiche du labo, et vérifie avec quel compte tu travailles.', 'os-release, uname, whoami.', 'La fiche du labo est remplie.'],
  intro: 'Kali est une distribution Linux (de la famille Debian, comme sur l’île Linux) livrée avec des centaines d’outils de sécurité. Les commandes de base sont les mêmes : cat /etc/os-release (la version), uname -r (le noyau), whoami (mon compte). On travaille avec le compte kali, pas en root : sudo seulement quand un outil en a besoin.',
  flow: [['🐧', 'Debian', 'la base'], ['🧰', '+ outils', 'sécurité'], ['🐉', 'Kali', '']],
  kid: 'Une camionnette normale, mais avec tous les outils du serrurier déjà rangés dedans.',
  cmp: [['🚐', 'Debian', 'La camionnette.'], ['🧰', 'Kali', 'La même, avec les outils dedans.'], ['🔑', 'sudo', 'La clé du compartiment fermé.']],
  work: ['cat /etc/os-release', 'uname -r', 'whoami'], notes: ['Kali n’est pas fait pour être ton ordinateur de tous les jours.', 'Avoir Kali ne rend pas hacker, comme avoir un four ne rend pas cuisinier.'],
  sim: (v, S) => { const w = lab(v); v.ver = v.ver || '2026.4'; return hkSim(S, w, [ask('q', '📋 La fiche', ['Version de Kali :', w.K.os.ver, 'Cherche VERSION_ID.', '20…'], ['Kali est basé sur quelle distribution ?', ['debian'], 'La même que sur l’île Linux.', 'un nom'])]); },
  obj: [goKali, cmd('Affiche la version du système.', 'cat /etc/os-release', (e) => /VERSION_ID/.test(e.out)), cmd('Affiche la version du noyau.', 'uname -r', (e) => used(e, 'uname') && /kali/.test(e.out)), cmd('Affiche ton compte.', 'whoami', (e) => used(e, 'whoami')), exObj('q', 'Remplis la fiche.', '2026.4 · Debian')],
  lesson: ['Kali = Debian + outils de sécurité.', 'On travaille en kali, pas en root.', 'Les commandes Linux restent les mêmes.'], fl: 'La camionnette du serrurier.',
});

const maj = pirate({
  z: 1, n: 3, id: 'maj', title: 'Aiguiser les outils', min: 10, words: ['apt', 'upgrade'],
  v: () => ({ t: pick(['nmap', 'john', 'hydra']) }),
  tk: [(v) => `${v.t} est en retard d’une version`, (v) => `Le labo est passé en NAT le temps des mises à jour. Mets Kali à jour, puis donne-moi la nouvelle version de ${v.t}.`, 'apt update puis upgrade.', 'Kali est à jour.'],
  intro: 'Un outil trop vieux rate les failles récentes. Comme sur Debian : sudo apt update (relire le catalogue), puis sudo apt upgrade (installer les nouveautés, répondre O). Pour voir la version installée : dpkg -l nom.',
  flow: [['📒', 'apt update', 'le catalogue'], ['📦', 'apt upgrade', 'installer'], ['🔎', 'dpkg -l', 'vérifier']],
  kid: 'Avant un chantier, on aiguise ses outils. Un tournevis usé abîme la vis et te fait croire que la porte est bloquée.',
  cmp: [['📒', 'update', 'Regarder le catalogue.'], ['📦', 'upgrade', 'Changer les pièces usées.'], ['🔎', 'dpkg -l', 'Lire l’étiquette de l’outil.']],
  work: (v) => ['sudo apt update', 'sudo apt upgrade -y', `dpkg -l ${v.t}`], notes: ['Après les mises à jour, on remet le labo en réseau privé.', 'Prends un point de contrôle de la VM avant une grosse mise à jour.'],
  sim: (v, S) => { const nv = { nmap: '7.96', john: '1.9.1', hydra: '9.6' }[v.t]; return hkSim(S, lab(v, { kali: (K) => { K.pkgs.repo[v.t].newver = nv; } }), [ask('q', '🔎 L’étiquette', [`Nouvelle version de ${v.t} :`, nv, `Regarde la 3e colonne de dpkg -l ${v.t}, après la mise à jour.`, 'x.y'])]); },
  obj: [goKali, cmd('Relis le catalogue.', 'sudo apt update', (e) => used(e, 'apt') && /update/.test(e.line)), fix('Installe les mises à jour (réponds O).', 'sudo apt upgrade -y', (st, v) => !st.K.pkgs.repo[v.t].newver, 'sudo apt upgrade, puis O.'), cmd((v) => `Vérifie la version de ${v.t}.`, (v) => `dpkg -l ${v.t}`, (e, v, st) => used(e, 'dpkg') && e.line.includes(v.t) && !st.K.pkgs.repo[v.t].newver), exObj('q', 'Donne la nouvelle version.', 'La 3e colonne de dpkg -l.')],
  lesson: ['apt update puis apt upgrade.', 'Un vieil outil rate les failles récentes.', 'NAT pour télécharger, puis retour en privé.'], fl: 'Aiguiser ses outils avant le chantier.',
});

const outils = pirate({
  z: 1, n: 4, id: 'outils', title: 'Le bon outil pour le bon trou', min: 11, words: ['nmap', 'john', 'dictionnaire'],
  tk: ['L’inventaire des outils', 'Vérifie que les outils de base sont là, et regarde la liste de mots de passe connus : combien de lignes ?', 'which et wc -l.', 'La caisse à outils est complète.'],
  intro: `Les grands classiques : NMAP (trouver les machines et les ports), JOHN (tester la solidité d’empreintes de mots de passe, hors ligne), HYDRA (tester des connexions, en ligne), WIRESHARK / TCPDUMP (écouter le réseau), EXIFTOOL (lire les infos cachées d’un fichier). which nom dit où est un outil. Les LISTES DE MOTS sont dans /usr/share/wordlists. wc -l fichier compte les lignes.`,
  flow: [['🔦', 'nmap', 'les portes'], ['🔨', 'john', 'les empreintes'], ['📖', 'wordlists', 'mots connus']],
  kid: 'Dans la caisse : une lampe (nmap), un trousseau de clés courantes (la liste de mots), un stéthoscope (tcpdump). On prend l’outil qui va avec le travail.',
  cmp: [['🔦', 'nmap', 'La lampe.'], ['🗝️', 'Liste de mots', 'Le trousseau des clés les plus vendues.'], ['🩺', 'tcpdump', 'Le stéthoscope.']],
  work: ['which nmap john hydra', 'ls /usr/share/wordlists', `head -n 5 ${LISTE}`, `wc -l ${LISTE}`], notes: ['La vraie liste la plus connue, rockyou, contient 14 millions de mots de passe volés en 2009. Si le tien est dedans, change-le.'],
  sim: (v, S) => hkSim(S, lab(v), [ask('q', '📖 La liste', ['Combien de lignes dans la liste ?', MOTS.length, `wc -l ${LISTE}`, 'un nombre']), sort('tri', '🧰 Quel outil ?', { n: '🔦 nmap', j: '🔨 john', t: '🩺 tcpdump' }, [['Voir les ports ouverts', 'n', 'nmap éclaire les portes.'], ['Tester des empreintes volées, hors ligne', 'j', 'john travaille sur un fichier.'], ['Écouter ce qui passe sur le câble', 't', 'tcpdump écoute.'], ['Trouver les machines allumées', 'n', 'nmap -sn.']])]),
  obj: [goKali, cmd('Vérifie où est nmap.', 'which nmap', (e) => used(e, 'which') && /nmap/.test(e.out)), cmd('Regarde le début de la liste de mots.', `head -n 5 ${LISTE}`, (e) => /123456/.test(e.out)), cmd('Compte ses lignes.', `wc -l ${LISTE}`, (e) => used(e, 'wc') && new RegExp(`\\b${MOTS.length}\\b`).test(e.out)), exObj('q', 'Donne le nombre de lignes.', String(MOTS.length)), exObj('tri', 'Associe le besoin et l’outil.', 'Ports et machines = nmap, empreintes = john, écoute = tcpdump.')],
  lesson: ['nmap, john, hydra, tcpdump, exiftool.', 'which = où est l’outil.', 'Un mot de passe dans une liste connue = porte ouverte.'], fl: 'La lampe, le trousseau et le stéthoscope.',
});

const carnet = pirate({
  z: 1, n: 5, id: 'carnet', title: 'Le journal de bord', min: 11, words: ['preuve', 'redaction', 'pointcontrole'],
  v: () => ({ c: pick(['alpha', 'boreal', 'corail', 'delta']) }),
  tk: [(v) => `Prépare le dossier de la mission « ${v.c} »`, (v) => `Crée le dossier de travail mission-${v.c} avec un sous-dossier preuves, et commence tes notes. Sans notes, pas de rapport.`, 'mkdir -p, echo >>.', 'Le journal est ouvert.'],
  intro: (v) => `Un pentesteur note TOUT : l’heure, la commande, le résultat. Un dossier par mission : mkdir -p mission-${v.c}/preuves. Pour ajouter une ligne à un fichier : echo "texte" >> fichier (deux chevrons = ajouter ; un seul > EFFACE et remplace). Et avant de commencer, on prend un POINT DE CONTRÔLE des VM : si une cible casse, on revient en arrière en une minute.`,
  flow: [['📸', 'Point de contrôle', 'avant'], ['📁', 'Dossier', 'mission/preuves'], ['📝', 'notes.txt', 'tout noter']],
  kid: 'Le capitaine écrit dans son journal de bord : l’heure, le cap, le temps. Si le bateau se perd, on relit le journal.',
  cmp: [['📝', 'notes.txt', 'Le journal du capitaine.'], ['➕', '>>', 'Écrire une ligne de plus.'], ['🧨', '>', 'Arracher la page et recommencer.'], ['📸', 'Point de contrôle', 'La sauvegarde du jeu vidéo.']],
  work: (v) => [`mkdir -p mission-${v.c}/preuves`, `echo "09h30 debut" >> mission-${v.c}/notes.txt`, `cat mission-${v.c}/notes.txt`], notes: ['Les preuves contiennent des données sensibles : on les garde chiffrées et on les efface à la fin de la mission.'],
  sim: (v, S) => hkSim(S, lab(v), [choose('q', '📝 Les notes', Q('Quelle commande AJOUTE une ligne sans effacer ?', 'echo "…" >> notes.txt', [['echo "…" > notes.txt', 'Un seul chevron remplace tout le fichier !']]), Q('Une cible du labo ne démarre plus après un test. Que fais-tu ?', 'Je reviens au point de contrôle', [['Je réinstalle tout', 'Trop long : le point de contrôle est fait pour ça.']]))]),
  obj: [goKali, fix('Crée le dossier de la mission et son sous-dossier preuves.', (v) => `mkdir -p mission-${v.c}/preuves`, (st, v) => st.K.fs.has(`/home/kali/mission-${v.c}/preuves`)), fix('Écris une première ligne dans notes.txt (dans le dossier de la mission).', (v) => `echo "09h30 debut du test" >> mission-${v.c}/notes.txt`, (st, v) => (st.K.fs.get(`/home/kali/mission-${v.c}/notes.txt`)?.content || '').trim().length > 3), cmd('Relis tes notes.', (v) => `cat mission-${v.c}/notes.txt`, (e) => used(e, 'cat') && /notes/.test(e.line)), exObj('q', 'Réponds.', '>> ajoute · le point de contrôle.')],
  lesson: ['Un dossier par mission, avec les preuves.', '>> ajoute, > remplace.', 'Point de contrôle avant de tester.'], fl: 'Le journal de bord du capitaine.',
});

const boss = pirate({
  z: 1, n: 6, id: 'boss', boss: true, title: 'Prêt à lever l’ancre', min: 15, words: ['labo', 'perimetre', 'preuve'],
  v: () => ({ c: pick(['ecume', 'falaise', 'granit']) }),
  tk: ['Contrôle complet du labo avant la mission', (v) => `Demain, on commence la mission « ${v.c} ». Vérifie tout : l’autorisation, l’isolement, un outil à jour, et le dossier de travail (mission-${v.c}/preuves).`, 'La liste avant le départ.', 'Le labo est prêt.'],
  intro: (v) => `La liste du départ : 1) lire l’autorisation (cat autorisation.txt) 2) vérifier que le labo est fermé (ping -c 2 192.168.10.10 doit échouer) 3) mettre à jour (sudo apt update, sudo apt upgrade -y) 4) créer mission-${v.c}/preuves 5) copier l’autorisation dedans (cp).`,
  flow: [['📝', 'Accord', ''], ['🔒', 'Isolé', ''], ['📦', 'À jour', ''], ['📁', 'Dossier', '']],
  kid: 'Avant de décoller, le pilote lit sa liste à voix haute, même s’il l’a déjà faite mille fois.',
  cmp: [['✈️', 'Liste de contrôle', 'Celle du pilote.'], ['🔒', 'Isolement', 'Les portes de l’avion fermées.'], ['📁', 'Dossier', 'Le carnet de vol.']],
  work: (v) => ['cat autorisation.txt', 'ping -c 2 192.168.10.10', 'sudo apt update', 'sudo apt upgrade -y', `mkdir -p mission-${v.c}/preuves`, `cp autorisation.txt mission-${v.c}/`], notes: ['Garder l’autorisation avec les preuves te protège si on te pose des questions plus tard.'],
  sim: (v, S) => hkSim(S, lab(v, { kali: (K) => { K.pkgs.repo.nmap.newver = '7.96'; } }), [order('ordre', '✈️ La liste du départ', ['Lire l’autorisation', 'Vérifier que le labo est isolé', 'Prendre un point de contrôle', 'Lancer les outils', 'Noter les résultats'])]),
  obj: [goKali, cmd('Lis l’autorisation.', 'cat autorisation.txt', (e) => /AUTORISATION/.test(e.out)), tried('Vérifie l’isolement : 192.168.10.10 ne doit pas répondre.', 'ping -c 2 192.168.10.10', (e) => used(e, 'ping') && /192\.168\.10\./.test(e.line) && /100% /.test(e.out)), cmd('Relis le catalogue des paquets.', 'sudo apt update', (e) => used(e, 'apt') && /update/.test(e.line)), fix('Installe les mises à jour.', 'sudo apt upgrade -y', (st) => !st.K.pkgs.repo.nmap.newver), fix('Crée le dossier de la mission et ses preuves.', (v) => `mkdir -p mission-${v.c}/preuves`, (st, v) => st.K.fs.has(`/home/kali/mission-${v.c}/preuves`)), fix('Copie l’autorisation dans le dossier de la mission.', (v) => `cp autorisation.txt mission-${v.c}/`, (st, v) => st.K.fs.has(`/home/kali/mission-${v.c}/autorisation.txt`)), exObj('ordre', 'Remets la liste dans l’ordre.', 'Accord, isolement, point de contrôle, outils, notes.')],
  lesson: ['Accord, isolement, mises à jour, dossier.', 'L’autorisation reste avec les preuves.', 'La même liste, à chaque fois.'], fl: 'La liste du pilote avant le décollage.',
});
export const HK_Z1 = [isole, kali, maj, outils, carnet, boss];
