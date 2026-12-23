// Île Hacking éthique · Zone 3 · Scanner avec nmap : les machines, les ports, les versions, le port caché, fermer une porte,
// et le boss « la ronde complète ».
import { pirate, lab, hkSim, goKali, cmd, fix, toWeb, back, exObj, choose, sort, ask, Q, nm, used, pick, rint, shuffle, NET } from './hk-common.js';

const mk = (ip, name, ports, mac) => ({ ip: `${NET}.${ip}`, name, mac, os: 'Linux embarqué', ports: () => ports.map(([port, svc, ver]) => ({ port, svc, ver, state: 'open' })) });
const RNG = `${NET}.0/24`;

const hosts = pirate({
  z: 3, n: 1, id: 'machines', title: 'Qui est à la maison ?', min: 10, words: ['nmap', 'scan'],
  v: () => ({ x: rint(100, 180), k: pick(['camera-hall', 'borne-inconnue', 'raspberry']), p: rint(60, 90) }),
  tk: ['Une machine inconnue sur le labo ?', `Fais la liste des machines allumées sur ${RNG}. La liste officielle : passerelle, srv-web, imprimante, kali. Y a-t-il un intrus ?`, 'nmap -sn.', 'L’intrus est identifié.'],
  intro: `NMAP est la lampe torche du réseau. Première question : quelles machines sont allumées ? nmap -sn ${RNG} (« s n » = sans regarder les ports). Chaque « Nmap scan report for… » est une machine. En bas : « (N hosts up) ». On scanne UNIQUEMENT le réseau écrit dans l’autorisation.`,
  flow: [['🔦', 'nmap -sn', RNG], ['🏠', 'Host is up', 'allumée'], ['❓', 'Inconnue', 'à vérifier']],
  kid: 'Tu passes dans la rue et tu sonnes à chaque maison : si quelqu’un répond, il y a du monde.',
  cmp: [['🔔', '-sn', 'Sonner sans entrer.'], ['🏠', 'Host is up', '« Oui ? »'], ['📋', 'Liste officielle', 'La liste des habitants.']],
  work: [`nmap -sn ${RNG}`], notes: ['/24 = les adresses de .0 à .255.', 'Côté défense, on fait ce tour régulièrement : on ne protège pas ce qu’on ne connaît pas.'],
  sim: (v, S) => hkSim(S, lab(v, { hosts: [mk(v.p, 'imprimante', [[9100, 'jetdirect', '']]), mk(v.x, v.k, [[80, 'http', '']])] }), [ask('q', '🏠 Le compte', ['Combien de machines allumées ?', 5, 'La dernière ligne : « … hosts up ».', 'un nombre'], ['Nom de la machine en trop :', v.k, 'Compare avec la liste du ticket.', 'un nom'], ['Son adresse IP :', `${NET}.${v.x}`, 'Entre parenthèses, après son nom.', NET + '.…']), choose('d', '🛡️ Et maintenant ?', Q('Que fait-on de l’intrus ?', 'On demande à qui il est, et on l’isole si personne ne sait', [['On l’attaque', 'Non : d’abord comprendre à qui il est.'], ['On l’ignore', 'Un appareil inconnu peut être une porte dérobée.']]))]),
  obj: [goKali, cmd('Cherche les machines allumées.', `nmap -sn ${RNG}`, (e) => nm(e, '-sn', /hosts up/)), exObj('q', 'Trouve l’intrus.', (v) => `5 · ${v.k} · ${NET}.${v.x}`), exObj('d', 'Décide.', 'Trouver le propriétaire, isoler sinon.')],
  lesson: ['nmap -sn réseau = qui est allumé.', 'On compare avec la liste officielle.', 'Seulement dans le périmètre.'], fl: 'Sonner à chaque maison de la rue.',
});

const SVC = { 21: ['ftp', 'vsftpd', '3.0.3', 'vsftpd'], 25: ['smtp', 'Postfix smtpd', '3.7.11', 'postfix'], 3306: ['mysql', 'MariaDB', '10.11.6', 'mariadb'], 5432: ['postgresql', 'PostgreSQL DB', '15.8', 'postgresql'], 6379: ['redis', 'Redis key-value store', '7.0.15', 'redis'] };
export const P = (port, extra = {}) => ({ port, svc: SVC[port][0], prod: SVC[port][1], ver: SVC[port][2], proc: SVC[port][3], pkg: SVC[port][3], ...extra });

const ports = pirate({
  z: 3, n: 2, id: 'ports', title: 'Les portes de la maison', min: 10, words: ['port', 'scan', 'nmap'],
  v: () => ({ p: shuffle([21, 25, 3306, 5432, 6379]).slice(0, 2).sort((a, b) => a - b) }),
  tk: ['Quelles portes sont ouvertes sur srv-web ?', 'srv-web est un site web. Liste ses ports ouverts et dis-moi lesquels n’ont rien à faire là.', 'nmap srv-web.', 'On sait quoi fermer.'],
  intro: 'Un port = une porte numérotée, un service derrière chacune. nmap srv-web essaie les 1 000 portes les plus courantes. « open » = quelqu’un répond ; « closed » = personne ; « filtered » = un pare-feu bloque la question. À connaître : 21 FTP, 22 SSH, 25 mail, 80/443 web, 3306 et 5432 bases de données, 6379 Redis.',
  flow: [['🔦', 'nmap srv-web', ''], ['🚪', 'open', 'un service'], ['🧱', 'filtered', 'pare-feu']],
  kid: 'Tu fais le tour de la maison et tu essaies chaque porte et fenêtre, sans entrer. Tu notes celles qui s’ouvrent.',
  cmp: [['🚪', 'open', 'La porte s’ouvre.'], ['🔒', 'closed', 'Il y a un mur à la place.'], ['🧱', 'filtered', 'Un gardien t’empêche d’approcher.']],
  work: ['nmap srv-web'], notes: ['Une base de données ne doit JAMAIS être visible de tout le réseau : seul le site doit lui parler.'],
  sim: (v, S) => hkSim(S, lab(v, { ports: v.p.map((n) => P(n)) }), [ask('q', '🚪 Le compte', ['Combien de ports ouverts ?', 4, 'Compte les lignes « open ».', 'un nombre'], ['Le plus grand numéro de port ouvert ?', v.p[1], 'La dernière ligne du tableau.', 'un nombre']), sort('tri', '🧹 Sur un serveur web, visible de tous ?', { oui: '✅ Normal', non: '🚫 À fermer' }, [['80 (http)', 'oui', 'C’est son métier.'], ...v.p.map((n) => [`${n} (${SVC[n][0]})`, 'non', 'Ce n’est pas du web : à fermer ou à réserver au serveur lui-même.']), ['443 (https)', 'oui', 'Le web chiffré.']])]),
  obj: [goKali, cmd('Regarde les portes de srv-web.', 'nmap srv-web', (e) => nm(e, /22\/tcp/) && /srv-web|\.\d+$/.test(e.line) && !/-sn/.test(e.line)), exObj('q', 'Compte.', (v) => `4 · ${v.p[1]}`), exObj('tri', 'Dis ce qu’il faut fermer.', 'Garder 80 et 443, fermer le reste.')],
  lesson: ['nmap machine = les 1 000 ports courants.', 'open, closed, filtered.', 'Pas de base de données visible.'], fl: 'Essayer chaque porte et fenêtre, sans entrer.',
});

const versions = pirate({
  z: 3, n: 3, id: 'versions', title: 'L’âge de la serrure', min: 10, words: ['version', 'nmap'],
  v: () => ({ w: pick(['1.18.0', '1.20.2', '1.22.0']), p: pick([21, 25, 3306]) }),
  tk: ['Quelles versions tournent sur srv-web ?', 'Pour savoir si une faille connue nous concerne, il me faut les versions exactes des services de srv-web.', 'nmap -sV.', 'Les versions sont notées.'],
  intro: 'Savoir qu’une porte est ouverte ne suffit pas : quelle serrure, et de quand ? nmap -sV srv-web (V = version) parle un peu avec chaque service pour le reconnaître. Avec le nom ET la version, on peut chercher dans une base de failles (la zone suivante).',
  flow: [['🚪', 'Port 80', ''], ['🏷️', '-sV', 'nginx 1.xx'], ['🗂️', 'Base des failles', '']],
  kid: 'La marque est écrite sur la serrure, avec l’année. Un modèle de 2010 ? Tout le monde sait déjà comment l’ouvrir.',
  cmp: [['🏷️', 'Version', 'L’année gravée sur la serrure.'], ['🔍', '-sV', 'S’approcher pour la lire.']],
  work: ['nmap -sV srv-web'], notes: ['Debian corrige parfois une faille SANS changer le premier numéro : on vérifie aussi sur le serveur (dpkg -l).', 'Pour un seul port : nmap -sV -p 80 srv-web.'],
  sim: (v, S) => { const w = lab(v, { ports: [P(v.p)] }); w.W.pkgs.installed.set('nginx', v.w); return hkSim(S, w, [ask('q', '🏷️ Les étiquettes', ['Version de nginx :', v.w, 'Colonne VERSION, ligne 80/tcp.', 'x.y.z'], [`Quel logiciel est derrière le port ${v.p} ?`, [SVC[v.p][1], SVC[v.p][1].split(' ')[0], `${SVC[v.p][1]} ${SVC[v.p][2]}`], `Colonne VERSION, ligne ${v.p}/tcp.`, 'un logiciel'])]); },
  obj: [goKali, cmd('Demande les versions.', 'nmap -sV srv-web', (e) => nm(e, /VERSION/, /nginx \d/)), exObj('q', 'Note les versions.', (v) => `${v.w} · ${SVC[v.p][1]}`)],
  lesson: ['-sV = la version des services.', 'Nom + version = on cherche les failles.', 'On confirme sur le serveur.'], fl: 'L’année gravée sur la serrure.',
});

const cache = pirate({
  z: 3, n: 4, id: 'cache', title: 'La trappe sous le tapis', min: 11, words: ['scan', 'port'],
  v: () => ({ p: pick([31337, 48080, 50022, 27999]) }),
  tk: ['On soupçonne un port caché', 'Le scan normal de srv-web ne montre rien d’étrange. Pourtant, le pare-feu voit du trafic bizarre. Cherche plus loin.', 'nmap -p-.', 'La trappe est trouvée.'],
  intro: 'Sans option, nmap ne regarde que 1 000 portes sur 65 535. Pour TOUTES les regarder : nmap -p- srv-web (« -p » = ports, « - » = tous). C’est plus long, mais une porte dérobée se cache presque toujours sur un numéro inhabituel. Pour en savoir plus sur une seule porte : nmap -sV -p numéro srv-web.',
  flow: [['🔦', '1 000 ports', 'le scan normal'], ['🔭', '-p-', 'les 65 535'], ['🕳️', 'Un port étrange', '']],
  kid: 'Tu as vérifié les portes et les fenêtres. Mais as-tu soulevé le tapis ? Il y a peut-être une trappe.',
  cmp: [['🚪', 'Scan normal', 'Les portes et fenêtres.'], ['🧶', '-p-', 'Soulever tous les tapis.'], ['🕳️', 'Port inhabituel', 'La trappe.']],
  work: ['nmap srv-web', 'nmap -p- srv-web', 'nmap -sV -p (numéro) srv-web'], notes: ['Un port inconnu n’est pas toujours un pirate : c’est parfois un vieil outil oublié. Mais il faut savoir.'],
  sim: (v, S) => hkSim(S, lab(v, { ports: [{ port: v.p, proc: 'vieil-outil', svc: 'unknown', prod: 'Outil de prise en main (2014), sans mot de passe', ver: '', hid: true }] }), [ask('q', '🕳️ La trappe', ['Numéro du port caché :', v.p, 'nmap -p- srv-web', 'un nombre']), choose('d', '🛡️ La suite', Q('C’est un vieil outil sans mot de passe. Que fait-on ?', 'On l’arrête et on le désinstalle, puis on rescanne', [['On change son numéro de port', 'Cacher la trappe sous un autre tapis ne la ferme pas.'], ['On ne touche à rien', 'N’importe qui sur le réseau peut entrer.']]))]),
  obj: [goKali, cmd('Fais d’abord un scan normal.', 'nmap srv-web', (e) => nm(e, /80\/tcp/)), cmd('Regarde TOUTES les portes.', 'nmap -p- srv-web', (e, v) => nm(e, '-p', new RegExp(`${v.p}/tcp`)), '-p- : tous les ports.'), exObj('q', 'Donne le numéro.', (v) => String(v.p)), cmd('Demande ce qu’il y a derrière cette porte.', (v) => `nmap -sV -p ${v.p} srv-web`, (e, v) => nm(e, '-sV', new RegExp(`${v.p}/tcp`), /VERSION/)), exObj('d', 'Décide.', 'Arrêter, désinstaller, rescanner.')],
  lesson: ['nmap seul = 1 000 ports.', '-p- = les 65 535.', 'Changer de port ne protège pas.'], fl: 'La trappe sous le tapis.',
});

const fermer = pirate({
  z: 3, n: 5, id: 'fermer', title: 'Fermer la porte de derrière', min: 13, words: ['surfaceattaque', 'systemctl', 'remediation'],
  v: () => ({ p: pick([21, 25, 6379]) }),
  tk: [(v) => `Le service ${SVC[v.p][0]} de srv-web ne sert plus`, (v) => `Le port ${v.p} (${SVC[v.p][0]}) est ouvert sur srv-web, mais plus personne ne s’en sert. Ferme-le pour de bon et prouve-le.`, 'Scanner, arrêter, rescanner.', 'Une porte de moins.'],
  intro: (v) => `Le réflexe de toute l’île : TROUVER → RÉPARER → VÉRIFIER. 1) nmap srv-web : la porte est ouverte. 2) sur srv-web : sudo systemctl disable --now ${SVC[v.p][3]} (disable = ne redémarre plus avec le serveur, --now = s’arrête tout de suite). 3) retour sur Kali (exit), et on refait nmap : la porte a disparu.`,
  flow: [['🔦', 'Trouver', 'nmap'], ['🔧', 'Réparer', 'disable --now'], ['✅', 'Vérifier', 'nmap']],
  kid: 'La porte de derrière ne sert plus depuis des années ? On ne met pas une plus grosse serrure : on la mure.',
  cmp: [['🧱', 'disable --now', 'Murer la porte.'], ['😴', 'stop seulement', 'Fermer… mais elle se rouvre au prochain démarrage.'], ['✅', 'Rescanner', 'Pousser le mur pour vérifier.']],
  work: (v) => ['nmap srv-web', 'ssh admin@srv-web', `sudo systemctl disable --now ${SVC[v.p][3]}`, 'exit', 'nmap srv-web'], notes: ['Avant d’arrêter un service en vrai : on demande qui s’en sert, et on prévient.', 'Encore mieux : désinstaller le paquet (sudo apt remove).'],
  sim: (v, S) => hkSim(S, lab(v, { ports: [P(v.p)] })),
  obj: [goKali, cmd('Trouve : vois le port ouvert.', 'nmap srv-web', (e, v) => nm(e, new RegExp(`${v.p}/tcp +open`))), toWeb, fix((v) => `Répare : arrête ${SVC[v.p][3]}, et pour toujours.`, (v) => `sudo systemctl disable --now ${SVC[v.p][3]}`, (st, v) => { const s = st.W.svcs[SVC[v.p][3]]; return !s || (s.active !== 'active' && !s.enabled); }, 'Il faut disable ET arrêter (--now).'), back, cmd('Vérifie : le port a disparu du scan.', 'nmap srv-web', (e, v) => nm(e, /80\/tcp/) && !e.out.includes(`${v.p}/tcp  `) && !new RegExp(`^${v.p}/tcp +open`, 'm').test(e.out))],
  lesson: ['Trouver, réparer, vérifier.', 'disable --now = arrêté pour toujours.', 'Un service inutile = une porte à murer.'], fl: 'Murer la porte de derrière.',
});

const boss = pirate({
  z: 3, n: 6, id: 'boss', boss: true, title: 'La ronde complète', min: 18, words: ['scan', 'parefeuhote', 'preuve'],
  v: () => ({ p: pick([3306, 5432]), x: rint(110, 190) }),
  tk: ['Contrôle complet du labo, avec preuves', (v) => `Fais la liste des machines, garde le scan de srv-web dans avant.txt, puis cache sa base de données (port ${v.p}) derrière le pare-feu SANS l’arrêter : le site en a besoin. Garde apres.txt.`, 'Avant, réparation, après.', 'La base est protégée.'],
  intro: (v) => `Pour garder un scan : nmap -sV -oN avant.txt srv-web (-oN = écrire dans un fichier). La base doit continuer à tourner pour le site : on ne l’arrête pas, on met un garde. Sur srv-web : sudo ufw deny ${v.p}, puis sudo ufw allow 22 et sudo ufw enable. Depuis Kali, le port devient « filtered ». diff avant.txt apres.txt montre ce qui a changé.`,
  flow: [['📸', 'avant.txt', '-oN'], ['🧱', 'ufw', 'le garde'], ['📸', 'apres.txt', ''], ['🔀', 'diff', 'la preuve']],
  kid: 'Photo de la pièce avant, on range, photo après. En comparant les deux photos, tout le monde voit le travail fait.',
  cmp: [['📸', '-oN fichier', 'La photo.'], ['💂', 'ufw deny', 'Un garde devant la porte.'], ['🔀', 'diff', 'Le jeu des différences.']],
  work: (v) => [`nmap -sn ${RNG}`, 'nmap -sV -oN avant.txt srv-web', 'ssh admin@srv-web', `sudo ufw deny ${v.p}`, 'sudo ufw allow 22', 'sudo ufw enable', 'exit', 'nmap -sV -oN apres.txt srv-web', 'diff avant.txt apres.txt'], notes: ['Avant ufw enable à distance, TOUJOURS sudo ufw allow 22 : sinon tu t’enfermes dehors.'],
  sim: (v, S) => hkSim(S, lab(v, { ports: [P(v.p)], hosts: [mk(v.x, 'imprimante', [[9100, 'jetdirect', '']])] }), [ask('q', '🏠 L’inventaire', ['Combien de machines allumées dans le labo ?', 4, 'Dernière ligne de nmap -sn.', 'un nombre']), choose('d', '📋 Le bilan', Q('Pourquoi un pare-feu plutôt que d’arrêter la base ?', 'Le site en a besoin, mais les autres machines non', [['C’est plus rapide', 'Ce n’est pas la raison.']]), Q('Que veut dire « filtered » ?', 'Un pare-feu ne laisse pas passer la question', [['Le service est arrêté', 'Non : il tourne toujours, pour le site.']]))]),
  obj: [goKali, cmd('Liste les machines du labo.', `nmap -sn ${RNG}`, (e) => nm(e, '-sn', /hosts up/)), exObj('q', 'Compte-les.', '4'), fix('Garde le scan de départ dans avant.txt.', 'nmap -sV -oN avant.txt srv-web', (st, v) => new RegExp(`${v.p}/tcp +open`).test(st.K.fs.get('/home/kali/avant.txt')?.content || '')), toWeb, fix('Mets le garde (sans oublier d’autoriser SSH), puis allume le pare-feu.', (v) => `sudo ufw deny ${v.p} && sudo ufw allow 22 && sudo ufw enable`, (st, v) => st.W.ufw.on && st.W.ufw.deny.has(v.p) && !st.W.ufw.deny.has(22)), back, fix('Garde le nouveau scan dans apres.txt.', 'nmap -sV -oN apres.txt srv-web', (st, v) => new RegExp(`${v.p}/tcp +filtered`).test(st.K.fs.get('/home/kali/apres.txt')?.content || '')), { ...cmd('Compare les deux.', 'diff avant.txt apres.txt', () => false), done: (e) => e.type === 'lx-run' && e.cmds?.includes('diff') && /filtered/.test(e.out) }, exObj('d', 'Explique ton choix.', 'La base sert au site · un pare-feu bloque.')],
  lesson: ['-oN garde la preuve.', 'ufw deny cache un port sans arrêter le service.', 'diff avant / après = la preuve du travail.'], fl: 'La photo avant et la photo après.',
});
export const HK_Z3 = [hosts, ports, versions, cache, fermer, boss];
