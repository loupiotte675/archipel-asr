// Île Hacking éthique · Zone 5 · Les mots de passe : l'empreinte, l'attaque par dictionnaire, le sel, la politique,
// l'attaque en ligne contre fail2ban, et le boss « la liste volée ».
import { pirate, lab, hkSim, goKali, cmd, tried, fix, toWeb, back, cfg, exObj, openWeb, choose, sort, ask, Q, kf, used, pick, rint, shuffle, somePeople, sha256, MOTS, LISTE } from './hk-common.js';
import { consoleLabo, CONSOLE } from '../sim/hksites.js';

const id = (u) => u.first.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '');
const FAIBLES = ['Soleil2026', 'azerty123', 'Bonjour123', 'Marseille', 'doudou', 'Printemps2026!', 'Toulouse31'].filter((m) => MOTS.includes(m));
const FORTS = ['tortue-violon-orage-cerise', 'lampe-cactus-dimanche-bleu', 'girafe-tambour-neige-citron', 'moulin-requin-samedi-vert'];
const SITE = [['Console du labo', CONSOLE]];
const JOHN = `john --wordlist=${LISTE} hashes.txt`;
const people = () => { let l; do l = somePeople(4); while (new Set(l.map(id)).size < 4); return l; };

const hash = pirate({
  z: 5, n: 1, id: 'empreinte', title: 'La machine à confiture', min: 11, words: ['hachage', 'motdepasse'],
  v: () => ({ m: pick(['bonjour', 'soleil', 'marseille', 'chocolat']) }),
  tk: ['Comment un serveur garde-t-il un mot de passe ?', 'Un collègue pense que le serveur garde les mots de passe « en clair ». Montre-lui ce qu’est une empreinte.', 'sha256sum.', 'Le collègue a compris.'],
  intro: (v) => `Un serveur sérieux ne garde PAS ton mot de passe, mais son EMPREINTE (hash) : un calcul à sens unique. echo -n "${v.m}" | sha256sum la calcule (-n = sans retour à la ligne). Même mot = toujours la même empreinte. Une seule lettre changée = une empreinte totalement différente. Et on ne peut pas revenir en arrière.`,
  flow: [['🔤', 'mot de passe', ''], ['⚙️', 'SHA-256', 'sens unique'], ['🧬', 'empreinte', '64 caractères']],
  kid: 'Des fraises deviennent de la confiture. À partir du pot, impossible de refaire les fraises. Mais si quelqu’un fait la même recette, il obtient la même confiture.',
  cmp: [['🍓', 'Mot de passe', 'Les fraises.'], ['🍯', 'Empreinte', 'Le pot de confiture.'], ['↩️', 'Revenir en arrière', 'Impossible.']],
  work: (v) => [`echo -n "${v.m}" | sha256sum`, `echo -n "${v.m[0].toUpperCase() + v.m.slice(1)}" | sha256sum`], notes: ['Dans la vraie vie, on n’utilise pas SHA-256 seul pour les mots de passe : on prend bcrypt ou Argon2, volontairement LENTS.', 'Un site qui t’envoie ton ancien mot de passe par mail le garde en clair : fuis.'],
  sim: (v, S) => hkSim(S, lab(v), [ask('q', '🧬 L’empreinte', [`Les 6 premiers caractères de l’empreinte de « ${v.m} » (en minuscules) :`, sha256(v.m).slice(0, 6), `echo -n "${v.m}" | sha256sum`, '6 caractères']), choose('d', '🧠 Compris ?', Q('À la connexion, que compare le serveur ?', 'L’empreinte de ce que tu tapes avec celle qu’il garde', [['Le mot de passe avec celui de sa liste', 'Il n’a pas le mot de passe, seulement l’empreinte.']]), Q('Avec une majuscule en plus, l’empreinte…', 'change complètement', [['change d’un seul caractère', 'Regarde les deux résultats : rien ne se ressemble.']]))]),
  obj: [goKali, cmd('Calcule l’empreinte du mot.', (v) => `echo -n "${v.m}" | sha256sum`, (e, v) => e.out.includes(sha256(v.m)), 'N’oublie pas le -n et les guillemets.'), cmd('Refais-le avec une majuscule au début.', (v) => `echo -n "${v.m[0].toUpperCase() + v.m.slice(1)}" | sha256sum`, (e, v) => e.out.includes(sha256(v.m[0].toUpperCase() + v.m.slice(1)))), exObj('q', 'Recopie le début de la première empreinte.', (v) => sha256(v.m).slice(0, 6)), exObj('d', 'Réponds.', 'Les deux empreintes · tout change.')],
  lesson: ['On garde l’empreinte, pas le mot de passe.', 'Sens unique.', 'Pour de vrai : bcrypt ou Argon2.'], fl: 'La confiture : impossible de refaire les fraises.',
});

const dico = pirate({
  z: 5, n: 2, id: 'dictionnaire', title: 'Le trousseau des clés courantes', min: 12, words: ['john', 'dictionnaire', 'hachage'],
  v: () => { const L = people(), f = shuffle(FAIBLES).slice(0, 2); return { l: L.map((u, i) => [id(u), i < 2 ? f[i] : FORTS[i]]) }; },
  tk: ['Nos mots de passe sont-ils solides ?', 'La direction autorise un test sur quatre empreintes (hashes.txt, sur Kali). Lesquelles tombent avec une simple liste de mots connus ?', 'john --wordlist.', 'Les mots faibles sont connus.'],
  intro: `On ne peut pas inverser une empreinte… mais on peut DEVINER : on calcule l’empreinte de chaque mot d’une liste et on compare. C’est l’attaque par DICTIONNAIRE. ${JOHN} le fait en une seconde. john --show hashes.txt réaffiche ce qui est tombé.`,
  flow: [['📖', 'Liste de mots', ''], ['⚙️', 'Empreinte', 'de chaque mot'], ['🟰', 'Comparer', 'trouvé !']],
  kid: 'Le voleur ne sait pas fabriquer ta clé. Mais il a un trousseau avec les 1 000 clés les plus vendues : si la tienne est banale, elle est dedans.',
  cmp: [['🗝️', 'Dictionnaire', 'Le trousseau des clés courantes.'], ['💪', 'Force brute', 'Essayer toutes les clés possibles : très long.'], ['🐢', 'Phrase de passe', 'Une clé que personne ne vend.']],
  work: ['cat hashes.txt', JOHN, 'john --show hashes.txt'], notes: ['Ajouter 2026 ou « ! » à la fin ne trompe personne : les listes le savent.', 'On ne montre pas le mot de passe trouvé à tout le monde : on demande à la personne d’en changer.'],
  sim: (v, S) => hkSim(S, lab(v, { kali: (K) => kf(K, 'hashes.txt', v.l.map(([u, p]) => `${u}:${sha256(p)}\n`).join('')) }), [ask('q', '🗝️ Le résultat', ['Combien de mots de passe sont tombés ?', 2, 'La ligne « 2g … DONE ».', 'un nombre'], [`Le mot de passe de ${v.l[0][0]} :`, v.l[0][1], `Cherche (${v.l[0][0]}) dans le résultat.`, 'le mot']), sort('tri', '💪 Solide ou non ?', { s: '🐢 Solide', f: '🥚 Fragile' }, [['tortue-violon-orage-cerise', 's', 'Quatre mots au hasard : long et facile à retenir.'], ['Entreprise2026', 'f', 'Le nom de la société et l’année : dans toutes les listes.'], ['P@ssw0rd!', 'f', 'Les remplacements a→@ et o→0 sont connus.'], ['Le mot de passe unique d’un gestionnaire', 's', 'Long et au hasard.'], ['Le prénom du chien', 'f', 'Il est sur les réseaux sociaux.']])]),
  obj: [goKali, cmd('Regarde le fichier d’empreintes.', 'cat hashes.txt', (e) => /[0-9a-f]{64}/.test(e.out)), cmd('Lance l’attaque par dictionnaire.', JOHN, (e) => used(e, 'john') && /DONE/.test(e.out)), cmd('Réaffiche ce qui est tombé.', 'john --show hashes.txt', (e) => used(e, 'john') && /2 password hashes cracked/.test(e.out)), exObj('q', 'Note le résultat.', (v) => `2 · ${v.l[0][1]}`), exObj('tri', 'Range : solide ou fragile ?', 'Long et au hasard = solide.')],
  lesson: ['Dictionnaire = essayer les mots connus.', 'Long et au hasard = solide.', 'Un gestionnaire de mots de passe aide.'], fl: 'Le trousseau des clés les plus vendues.',
});

const SELS = ['k7', 'q2', 'z9', 'm4'];
const sel = pirate({
  z: 5, n: 3, id: 'sel', title: 'La pincée de sel', min: 11, words: ['sel', 'hachage'],
  v: () => { const L = people(); return { l: L.map(id), m: pick(FAIBLES) }; },
  tk: ['Deux personnes ont-elles le même mot de passe ?', 'Compare les deux bases de comptes : ancienne.txt et nouvelle.txt. Pourquoi la nouvelle est-elle mieux ?', 'Avec et sans sel.', 'Le sel est compris.'],
  intro: 'Sans précaution, deux personnes avec le même mot de passe ont la MÊME empreinte : si l’une tombe, l’autre aussi. La parade : le SEL, quelques caractères au hasard, différents pour chacun, mélangés avant le calcul. Le fichier contient alors sel$empreinte. Le pirate doit tout recalculer pour chaque personne.',
  flow: [['🔤', 'mot de passe', ''], ['🧂', '+ sel', 'au hasard'], ['🧬', 'empreinte', 'unique']],
  kid: 'Deux enfants font le même gâteau. Chacun ajoute une épice secrète différente : les deux gâteaux n’ont plus le même goût.',
  cmp: [['🧂', 'Sel', 'L’épice différente pour chacun.'], ['👯', 'Sans sel', 'Deux gâteaux identiques.'], ['🐌', 'bcrypt / Argon2', 'Un four très lent, exprès.']],
  work: ['cat ancienne.txt', 'cat nouvelle.txt', `john --wordlist=${LISTE} nouvelle.txt`], notes: ['Le sel n’est pas secret : il est rangé à côté. Il oblige juste à refaire tout le travail pour chaque compte.', 'Le sel ne sauve pas un mot de passe nul : john trouve quand même « azerty ».'],
  sim: (v, S) => { const pw = [v.m, FORTS[0], v.m, FORTS[1]]; return hkSim(S, lab(v, { kali: (K) => { kf(K, 'ancienne.txt', v.l.map((u, i) => `${u}:${sha256(pw[i])}\n`).join('')); kf(K, 'nouvelle.txt', v.l.map((u, i) => `${u}:${SELS[i]}$${sha256(SELS[i] + pw[i])}\n`).join('')); } }), [ask('q', '👯 Les jumeaux', [`Dans ancienne.txt, qui a la même empreinte que ${v.l[0]} ?`, v.l[2], 'Compare le début des empreintes.', 'un prénom']), choose('d', '🧂 Le sel', Q('Dans nouvelle.txt, voit-on encore les jumeaux ?', 'Non, leurs empreintes sont différentes', [['Oui', 'Compare après le signe $.']]), Q('John trouve quand même leur mot de passe. Pourquoi ?', 'Il est dans la liste : le sel ralentit, il ne rend pas un mot faible solide', [['Le sel est cassé', 'Non : il a fait son travail.']]))]); },
  obj: [goKali, cmd('Lis l’ancienne base.', 'cat ancienne.txt', (e) => used(e, 'cat') && /ancienne/.test(e.line)), exObj('q', 'Trouve les jumeaux.', (v) => v.l[2]), cmd('Lis la nouvelle base.', 'cat nouvelle.txt', (e) => used(e, 'cat') && /nouvelle/.test(e.line)), cmd('Attaque la nouvelle base.', `john --wordlist=${LISTE} nouvelle.txt`, (e) => used(e, 'john') && /different salts/.test(e.out)), exObj('d', 'Conclus.', 'Non · le mot est dans la liste.')],
  lesson: ['Sel = du hasard, différent pour chacun.', 'Il cache les mots de passe identiques.', 'Il ne sauve pas « azerty ».'], fl: 'L’épice secrète de chaque gâteau.',
});

const politique = pirate({
  z: 5, n: 4, id: 'politique', title: 'La règle qui change tout', min: 13, words: ['politiquemdp', 'mfa', 'john'],
  v: () => { const L = people(); return { l: L.map(id), f: shuffle(FAIBLES).slice(0, 4) }; },
  tk: ['Les quatre mots de passe tombent en une seconde', 'Prouve le problème avec john, change la règle dans la console du labo, puis relance l’attaque sur les nouvelles empreintes.', 'Trouver, réparer, vérifier.', 'Plus rien ne tombe.'],
  intro: 'La recommandation actuelle : LONG plutôt que compliqué (au moins 14 caractères, une phrase de passe), et REFUSER les mots connus. On ne force plus à changer tous les 3 mois : les gens ajoutent juste 1, 2, 3… On change quand il y a une raison (une fuite). Dans la console du labo, règle la longueur et l’interdiction, puis relance john.',
  flow: [['🔨', 'john', '4 sur 4'], ['📏', '14 + liste interdite', ''], ['🔨', 'john', '0 sur 4']],
  kid: 'Un cadenas à 3 chiffres s’ouvre en cinq minutes. Un cadenas à 14 chiffres, il faut plus que ta vie entière.',
  cmp: [['📏', 'Longueur', 'Le nombre de roues du cadenas.'], ['🚫', 'Liste interdite', '« 0000 » refusé.'], ['🔁', 'Changer tous les 3 mois', '0001, 0002, 0003…']],
  work: [JOHN], sites: SITE, notes: ['Dans Entra ID : « Protection par mot de passe » interdit les mots connus et le nom de l’entreprise.'],
  sim: (v, S) => { const st = S.st; st.cfg = { len: 8, ban: false }; const w = lab(v, { kali: (K) => kf(K, 'hashes.txt', v.l.map((u, i) => `${u}:${sha256(v.f[i])}\n`).join('')) }); const upd = () => { const ok = st.cfg.len >= 14 && st.cfg.ban; kf(w.K, 'hashes.txt', v.l.map((u, i) => `${u}:${sha256(ok ? FORTS[i] : st.cfg.ban ? `Zz${i}ert-${v.f[i]}` : v.f[i])}\n`).join('')); }; return hkSim(S, w, [choose('q', '📏 La bonne règle', Q('Quelle est la meilleure règle ?', '14 caractères, mots connus refusés, MFA', [['8 caractères avec un symbole, à changer tous les mois', 'Les gens écrivent P@ssw0rd1, puis P@ssw0rd2…']]))], [consoleLabo(S, st, [{ id: 'len', label: 'Longueur minimum', opts: [[8, '8 caractères'], [14, '14 caractères']] }, { id: 'ban', label: 'Refuser les mots de passe connus', detail: 'Les comptes du labo changent de mot de passe à chaque nouvelle règle.', opts: [[false, 'Non'], [true, 'Oui']] }], upd)]); },
  obj: [goKali, cmd('Trouve : combien tombent ?', JOHN, (e) => used(e, 'john') && /^4g/m.test(e.out)), exObj('q', 'Choisis la bonne règle.', '14 caractères, mots connus refusés, MFA.'), openWeb('console', 'Console du labo', CONSOLE), cfg('Passe la longueur minimum à 14.', 'len', 14, 'Longueur minimum › 14 caractères'), cfg('Refuse les mots de passe connus.', 'ban', true, 'Refuser les mots de passe connus › Oui'), cmd('Vérifie : relance john, plus rien ne doit tomber.', JOHN, (e) => used(e, 'john') && /^0g/m.test(e.out))],
  lesson: ['Long plutôt que compliqué.', 'Refuser les mots connus.', 'Changer après une fuite, pas tous les mois.'], fl: 'Un cadenas à 14 roues.',
});

const enligne = pirate({
  z: 5, n: 5, id: 'enligne', title: 'Le videur de la boîte', min: 14, words: ['hydra', 'fail2ban', 'forcebrute'],
  v: () => { const [u] = somePeople(1); return { u: id(u), m: pick(FAIBLES) }; },
  tk: ['Peut-on deviner un compte SSH de srv-web ?', (v) => `Teste (c’est autorisé) si le compte ${v.u} résiste à une liste de mots connus en SSH. Puis mets une protection et recommence.`, 'hydra, puis fail2ban.', 'L’attaque est bloquée.'],
  intro: (v) => `En ligne, on frappe à la vraie porte : hydra -l ${v.u} -P ${LISTE} ssh://srv-web (-l = le compte, -P = la liste). C’est lent et BRUYANT : chaque essai s’écrit dans /var/log/auth.log. La parade : fail2ban, qui bannit une adresse après quelques échecs. Sur srv-web : sudo apt install fail2ban -y.`,
  flow: [['🔨', 'hydra', 'trop d’essais'], ['📜', 'auth.log', 'tout est noté'], ['🚫', 'fail2ban', 'banni']],
  kid: 'Quelqu’un essaie 30 mots de passe à l’entrée. Au cinquième, le videur le met dehors pour la soirée.',
  cmp: [['🔨', 'hydra', 'Celui qui essaie tout.'], ['📜', 'auth.log', 'Le carnet du videur.'], ['🚫', 'fail2ban', 'Le videur.'], ['📱', 'MFA', 'Même avec le mot de passe, il faut le bracelet.']],
  work: (v) => [`hydra -l ${v.u} -P ${LISTE} ssh://srv-web`, 'ssh admin@srv-web', 'sudo grep Failed /var/log/auth.log', 'sudo apt install fail2ban -y', 'exit', `hydra -l ${v.u} -P ${LISTE} ssh://srv-web`], notes: ['Le mieux pour SSH : une clé, et plus de mot de passe du tout.', 'Un pirate malin essaie UN mot de passe sur TOUS les comptes (« password spraying ») : le verrouillage ne suffit pas, la MFA si.'],
  sim: (v, S) => hkSim(S, lab(v, { web: (X) => { X.pw = { [v.u]: v.m }; } }), [ask('q', '🔨 Trouvé', [`Le mot de passe de ${v.u} :`, v.m, 'La ligne [22][ssh].', 'le mot']), choose('d', '📱 La MFA', Q('Le pirate a le bon mot de passe, mais la MFA est active. Que se passe-t-il ?', 'Il reste bloqué : il n’a pas le téléphone', [['Il entre quand même', 'Il lui manque la deuxième preuve.']]), Q('Tu reçois une demande MFA que tu n’as pas faite. Que fais-tu ?', 'Je refuse, et je change mon mot de passe', [['J’accepte pour que ça s’arrête', 'C’est exactement ce que le pirate attend !']], 'Quelqu’un a déjà ton mot de passe.'))]),
  obj: [goKali, cmd('Teste le compte avec la liste.', (v) => `hydra -l ${v.u} -P ${LISTE} ssh://srv-web`, (e) => used(e, 'hydra') && /1 valid password found/.test(e.out)), exObj('q', 'Note le mot de passe trouvé.', (v) => v.m), toWeb, cmd('Regarde les traces laissées.', 'sudo grep Failed /var/log/auth.log', (e) => /Failed password/.test(e.out)), fix('Installe fail2ban.', 'sudo apt install fail2ban -y', (st) => st.W.svcs.fail2ban?.active === 'active'), back, tried('Vérifie : relance la même attaque.', (v) => `hydra -l ${v.u} -P ${LISTE} ssh://srv-web`, (e, v, st) => e.cmds?.includes('hydra') && st.W.banned), exObj('d', 'Et avec la MFA ?', 'Il reste bloqué · je refuse.')],
  lesson: ['En ligne = lent, bruyant, noté.', 'fail2ban bannit après quelques échecs.', 'MFA inattendue : on refuse.'], fl: 'Le videur, son carnet et le bracelet.',
});

const boss = pirate({
  z: 5, n: 6, id: 'boss', boss: true, title: 'La liste volée', min: 18, words: ['hachage', 'mfa', 'politiquemdp'],
  v: () => { const L = people(), f = shuffle(FAIBLES).slice(0, 2); return { l: L.map((u, i) => [id(u), i === 1 || i === 3 ? f[(i - 1) / 2] : FORTS[i]]) }; },
  tk: ['Une liste d’empreintes a fuité', 'Une copie de notre ancienne base (fuite.txt) circule. Trouve qui est en danger, protège tout le monde, puis vérifie sur srv-web que le compte trouvé ne passe plus.', 'Qui est en danger ? On protège, on vérifie.', 'La fuite ne sert plus à rien.'],
  intro: `Tout ce que tu as appris, en vrai : 1) john --wordlist=${LISTE} fuite.txt : qui tombe ? 2) dans la console : obliger TOUS les comptes à changer (les autres tomberont plus tard), activer la MFA et la nouvelle règle. 3) hydra sur srv-web avec le compte trouvé : il ne doit plus passer.`,
  flow: [['💧', 'fuite.txt', ''], ['🔨', 'john', 'qui tombe ?'], ['🔁', 'Changer + MFA', ''], ['✅', 'hydra', 'ne passe plus']],
  kid: 'On a volé le double de toutes les clés de l’immeuble. On ne change pas seulement la serrure du voisin : on change toutes les serrures.',
  cmp: [['💧', 'Fuite', 'Le double des clés volé.'], ['🔁', 'Tout le monde change', 'Toutes les serrures.'], ['📱', 'MFA', 'Un gardien en plus de la serrure.']],
  work: (v) => [`john --wordlist=${LISTE} fuite.txt`, `hydra -l (compte) -P ${LISTE} ssh://srv-web`], sites: SITE, notes: ['Le même mot de passe sur un site privé ? À changer là-bas aussi : les pirates réessaient partout.', 'Des données personnelles ont fuité : le responsable a 72 heures pour prévenir la CNIL.'],
  sim: (v, S) => { const st = S.st; st.cfg = { reset: false, mfa: false, len: 8 }; const w = lab(v, { web: (X) => { X.pw = Object.fromEntries(v.l); }, kali: (K) => kf(K, 'fuite.txt', v.l.map(([u, p]) => `${u}:${sha256(p)}\n`).join('')) });
    return hkSim(S, w, [ask('q', '💧 En danger', ['Combien de comptes tombent tout de suite ?', 2, 'La ligne « 2g ».', 'un nombre'], ['Un des deux comptes qui tombent :', [v.l[1][0], v.l[3][0]], 'Entre parenthèses dans le résultat.', 'un prénom']), choose('d', '🧠 Qui doit changer ?', Q('Qui change son mot de passe ?', 'Tout le monde : la fuite contient toutes les empreintes', [['Seulement les deux trouvés', 'Avec du temps, d’autres tomberont.']]), Q('Que dire aux deux personnes ?', 'Changez-le, et partout où vous l’avez réutilisé', [['Rien, pour ne pas les vexer', 'Elles doivent changer sur leurs autres sites aussi.']]))],
      [consoleLabo(S, st, [{ id: 'reset', label: 'Changement obligatoire pour tous', opts: [[false, 'Non'], [true, 'Oui']] }, { id: 'mfa', label: 'MFA pour tous', opts: [[false, 'Désactivée'], [true, 'Activée']] }, { id: 'len', label: 'Longueur minimum', opts: [[8, '8'], [14, '14']] }], () => { w.W.pw = st.cfg.reset ? Object.fromEntries(v.l.map(([u], i) => [u, FORTS[(i + 1) % 4]])) : Object.fromEntries(v.l); })]); },
  obj: [goKali, cmd('Trouve qui est en danger.', `john --wordlist=${LISTE} fuite.txt`, (e) => used(e, 'john') && /^2g/m.test(e.out)), exObj('q', 'Note le résultat.', (v) => `2 · ${v.l[1][0]} ou ${v.l[3][0]}`), exObj('d', 'Décide.', 'Tout le monde change, partout.'), openWeb('console', 'Console du labo', CONSOLE), cfg('Oblige tout le monde à changer.', 'reset', true, 'Changement obligatoire pour tous › Oui'), cfg('Active la MFA.', 'mfa', true, 'MFA pour tous › Activée'), cfg('Passe la longueur à 14.', 'len', 14, 'Longueur minimum › 14'), cmd('Vérifie sur srv-web avec un des comptes trouvés.', (v) => `hydra -l ${v.l[1][0]} -P ${LISTE} ssh://srv-web`, (e, v, st) => used(e, 'hydra') && /0 valid password found/.test(e.out) && st.cfg.reset && (e.line.includes(v.l[1][0]) || e.line.includes(v.l[3][0])))],
  lesson: ['Fuite = tout le monde change.', 'MFA + phrases de passe longues.', 'On vérifie que l’ancien ne marche plus.'], fl: 'Le double des clés volé : on change toutes les serrures.',
});
export const HK_Z5 = [hash, dico, sel, politique, enligne, boss];
