// Île Hacking éthique · Zone 6 · Les sites web : la question du site à sa base, l'injection SQL, le XSS, l'accès mal protégé,
// lire les attaques dans le journal, et le boss « la boutique percée ». Tout se passe dans la boutique factice du labo.
import { pirate, lab, hkSim, goKali, cmd, toWeb, cfg, web, exObj, act, openWeb, choose, sort, ask, Q, addF, used, pick, rint, somePeople, NET } from './hk-common.js';
import { boutique, consoleLabo, SHOP, CONSOLE } from '../sim/hksites.js';

const BOUT = [['Boutique du labo', SHOP]], CONS = [['Console du labo', CONSOLE]];
const goShop = openWeb('shop', 'Boutique du labo', SHOP), goCons = openWeb('console', 'Console du labo', CONSOLE);
const INJ = "' OR '1'='1", XSS = "<script>alert('coucou')</script>";
const REG = { sql: { id: 'sql', label: 'Requêtes préparées', detail: 'La saisie est rangée à part : elle ne peut plus changer la question.', opts: [[false, 'Désactivées'], [true, 'Activées']] }, xss: { id: 'xss', label: 'Échappement du texte affiché', detail: 'Les signes < et > sont montrés comme du texte, jamais exécutés.', opts: [[false, 'Désactivé'], [true, 'Activé']] }, idor: { id: 'idor', label: 'Vérifier à qui est la commande', detail: 'À chaque page, le serveur contrôle le propriétaire.', opts: [[false, 'Non'], [true, 'Oui']] }, hide: { id: 'hide', label: 'Cacher le bouton dans la page', detail: 'Change seulement ce qu’on voit.', opts: [[false, 'Non'], [true, 'Oui']] } };
const shopV = () => { const [a, b] = somePeople(2); return { a, b, o: rint(1040, 1090) }; };
// holes : les failles présentes ; regs : les réglages de la console
function shopSim(v, S, holes, regs, exs) {
  const st = S.st; st.shop = { sql: false, xss: false, idor: false, ...Object.fromEntries(holes.map((k) => [k, true])) }; st.cfg = Object.fromEntries(regs.map((k) => [k, false]));
  st.me = { mail: 'client-test@labo.example', pw: 'tortue-violon', name: 'Client Test', order: v.o };
  st.orders = { [v.o]: { who: 'Client Test', what: '1 clavier, 29 €', addr: '1 rue du Labo' }, [v.o + 1]: { who: `${v.a.first} ${v.a.last}`, what: '1 écran, 149 €', addr: '12 rue des Lilas' }, [v.o - 1]: { who: `${v.b.first} ${v.b.last}`, what: '2 casques, 90 €', addr: '4 place du Port' } };
  const sites = [boutique(S, st)]; if (regs.length) sites.push(consoleLabo(S, st, regs.map((k) => REG[k]), (id, val) => { if (id in st.shop) st.shop[id] = holes.includes(id) && !val; }));
  return hkSim(S, lab(v), exs, sites);
}
const login = web('Connecte-toi normalement avec le compte de test.', 'Connexion › client-test@labo.example · tortue-violon', 'login', 'Le compte de test est écrit dans l’onglet « Ma commande ».');

const question = pirate({
  z: 6, n: 1, id: 'question', title: 'La question du site', min: 11, words: ['sql', 'requete'], v: shopV,
  tk: ['Comment un site vérifie-t-il un mot de passe ?', 'Avant d’attaquer un site, comprends comment il parle à sa base de données. Utilise la boutique du labo.', 'Regarder la requête.', 'Le dialogue est compris.'],
  intro: 'Quand tu te connectes, le site pose une QUESTION à sa base de données, en langage SQL : SELECT * FROM clients WHERE mail = \'toi\' AND mdp = \'…\'. Les apostrophes marquent le début et la fin de ta saisie. Dans la boutique, regarde la question changer pendant que tu tapes. Puis essaie de taper une seule apostrophe ( \' ) comme adresse : le site se trompe et affiche une erreur. C’est le signe d’une faille.',
  flow: [['⌨️', 'Ta saisie', ''], ['📝', 'La question SQL', ''], ['🗄️', 'La base', 'répond']],
  kid: 'Tu donnes un mot au serveur du restaurant, et il recopie tout sur le bon de commande, sans réfléchir. Même si tu écris n’importe quoi.',
  cmp: [['📝', 'Requête SQL', 'Le bon de commande.'], ['❜', 'Apostrophe', 'Le trait qui dit « fin du nom du plat ».'], ['👨‍🍳', 'Base de données', 'Le cuisinier : il fait ce qui est écrit.']],
  sites: BOUT, notes: ['Un site ne doit jamais montrer une erreur technique au visiteur : elle aide l’attaquant.'],
  sim: (v, S) => shopSim(v, S, ['sql'], [], [choose('q', '📝 La question', Q('À quoi servent les apostrophes dans la question ?', 'À entourer ce que tu as tapé', [['À décorer', 'Elles disent où ta saisie commence et finit.']]), Q('L’erreur SQL après une apostrophe veut dire…', 'que le site mélange ta saisie avec sa question', [['que le mot de passe est faux', 'Un mauvais mot de passe donne « incorrect », pas une erreur SQL.']]))]),
  obj: [goShop, login, web('Déconnecte-toi, puis tape une seule apostrophe comme adresse.', "Connexion › Se déconnecter › adresse : ' › Se connecter", 'sqlerr', "Juste le signe ' dans la case adresse."), exObj('q', 'Explique.', 'Entourer la saisie · le site mélange.')],
  lesson: ['Un site parle à sa base en SQL.', 'Une erreur après une apostrophe = signe de faille.', 'On cache les erreurs techniques.'], fl: 'Le serveur qui recopie tout sur le bon de commande.',
});

const sqli = pirate({
  z: 6, n: 2, id: 'injection', title: 'L’ordre glissé dans le bon', min: 13, words: ['sqli', 'sql'], v: shopV,
  tk: ['Peut-on entrer sans mot de passe ?', 'Vérifie si la page de connexion de la boutique du labo craint l’injection SQL. Si oui, corrige et prouve que c’est réglé.', 'Injecter, corriger, retester.', 'L’injection ne passe plus.'],
  intro: `L’INJECTION SQL : on ferme l’apostrophe soi-même et on ajoute un bout de question. En adresse, tape ${INJ} : la question devient « … ou bien 1 = 1 ». C’est toujours vrai, donc la base dit oui ! Réparer : des REQUÊTES PRÉPARÉES, où la question part d’abord, et ta saisie ensuite, dans une boîte à part.`,
  flow: [['💉', INJ, ''], ['🗄️', 'Toujours vrai', 'ça ouvre'], ['📦', 'Requête préparée', 'ça bloque']],
  kid: 'Sur le bon tu écris : « une pizza, ET DONNE-MOI LA CAISSE ». Le cuisinier obéit. Avec un bon à cases, tout ce que tu écris est juste un nom de pizza… qui n’existe pas.',
  cmp: [['💉', 'Injection', '« … et donne-moi la caisse. »'], ['📋', 'Requête préparée', 'Le bon avec des cases.'], ['🧱', 'Filtrer quelques mots', 'Interdire le mot « caisse » : on dira « tiroir ».']],
  sites: [...BOUT, ...CONS], notes: ['En PHP : prepare() et execute(). En Python : cursor.execute(question, valeurs). Tous les langages le font.', 'Hors de ce labo, essayer ça sur un site est un délit, même sans rien voler.'],
  sim: (v, S) => shopSim(v, S, ['sql'], ['sql', 'hide'], [choose('q', '📦 La vraie réparation', Q('Pourquoi la requête préparée bloque-t-elle l’attaque ?', 'La saisie reste une simple valeur, jamais un ordre', [['Elle interdit les apostrophes', 'Non : monsieur D’Amico doit pouvoir se connecter !']]))]),
  obj: [goShop, web('Attaque : entre sans mot de passe.', `Connexion › adresse : ${INJ} › Se connecter`, 'sqli'), goCons, cfg('Répare : active les requêtes préparées.', 'sql', true, 'Requêtes préparées › Activées'), web('Vérifie : la même attaque ne passe plus.', `Boutique › Connexion (déconnecte-toi) › ${INJ}`, 'sqli-blocked', 'Reviens sur la boutique, déconnecte-toi, et recommence la même saisie.'), exObj('q', 'Explique la réparation.', 'La saisie reste une valeur.')],
  lesson: ["' OR '1'='1 = toujours vrai.", 'Réparer = requêtes préparées.', 'On reteste la même attaque.'], fl: '« Une pizza, et donne-moi la caisse. »',
});

const xss = pirate({
  z: 6, n: 3, id: 'xss', title: 'Le mot collé sur la vitrine', min: 12, words: ['xss', 'cookie'], v: shopV,
  tk: ['Le champ de recherche est-il sûr ?', 'Le champ de recherche de la boutique réaffiche ce qu’on tape. Vérifie qu’on ne peut pas y glisser du code, corrige si besoin.', 'Tester, corriger, retester.', 'Le texte reste du texte.'],
  intro: `Le XSS : le site affiche ta saisie SANS la nettoyer, et le navigateur l’exécute comme si elle venait du site. Le test classique : ${XSS} dans la recherche. Si une fenêtre s’ouvre, la faille est là. Un pirate enverrait un lien piégé pour voler la SESSION de la victime. Réparer : ÉCHAPPER le texte (< devient &lt;) avant de l’afficher.`,
  flow: [['⌨️', '<script>', 'dans la recherche'], ['🪟', 'Exécuté', 'chez la victime'], ['🧽', 'Échappé', 'juste du texte']],
  kid: 'La boutique colle sur sa vitrine tous les mots des clients. Un malin écrit « Entrée gratuite, passez par derrière », et les gens croient que ça vient de la boutique.',
  cmp: [['📝', 'XSS', 'Le faux panneau sur la vraie vitrine.'], ['🍪', 'Cookie de session', 'Le ticket de vestiaire de la victime.'], ['🧽', 'Échapper', 'Mettre le mot sous verre : on le lit, il n’agit plus.']],
  sites: [...BOUT, ...CONS], notes: ['Injection SQL = on trompe la BASE. XSS = on trompe le NAVIGATEUR d’un autre visiteur.', 'En plus : une politique CSP et des cookies « HttpOnly ».'],
  sim: (v, S) => shopSim(v, S, ['xss'], ['xss'], [sort('tri', '🎯 Qui est trompé ?', { b: '🗄️ La base (SQL)', n: '🌐 Le navigateur (XSS)' }, [["' OR '1'='1", 'b', 'On change la question SQL.'], ['<script>…</script>', 'n', 'Du code pour le navigateur.'], ['Un lien piégé vole la session d’un client', 'n', 'Le code tourne chez la victime.'], ['On lit toute la table des clients', 'b', 'C’est la base qui parle.']])]),
  obj: [goShop, web('Fais d’abord une recherche normale.', 'clavier › Rechercher', 'search'), web('Attaque : glisse du code dans la recherche.', XSS, 'xss'), goCons, cfg('Répare : active l’échappement.', 'xss', true, 'Échappement du texte affiché › Activé'), web('Vérifie : le code s’affiche, mais ne tourne plus.', `Boutique › ${XSS}`, 'xss-blocked', 'Reviens sur la boutique et refais la même recherche.'), exObj('tri', 'SQL ou XSS ?', 'La base = SQL, le navigateur = XSS.')],
  lesson: ['XSS = du code affiché sans être nettoyé.', 'La victime est un autre visiteur.', 'Réparer = échapper le texte.'], fl: 'Le faux panneau collé sur la vraie vitrine.',
});

const idor = pirate({
  z: 6, n: 4, id: 'idor', title: 'Le casier du voisin', min: 12, words: ['idor', 'moindreprivilege'], v: shopV,
  tk: ['Un client peut-il voir la commande d’un autre ?', 'Connecte-toi à la boutique avec le compte de test et regarde ta commande. Que se passe-t-il si on change le numéro dans l’adresse ?', 'Changer un chiffre.', 'Chacun voit ses commandes.'],
  intro: 'L’adresse finit par commande?id=1050. Et si on tape 1051 ? Si le site affiche la commande d’un AUTRE, il a oublié de vérifier à qui elle est. On appelle ça un IDOR, ou « contrôle d’accès cassé » : la faille numéro 1 des sites web selon l’OWASP. Pas besoin d’outil, juste de changer un chiffre dans la barre d’adresse. Réparer : le SERVEUR vérifie le propriétaire à chaque page.',
  flow: [['🔢', '?id=1050', 'ta commande'], ['➕', '?id=1051', 'celle d’un autre'], ['🙅', '403', 'réparé']],
  kid: 'À la piscine, ta clé porte le numéro 50. Tu essaies le casier 51… et elle l’ouvre aussi !',
  cmp: [['🔑', 'Connecté', 'Tu as bien le droit d’être à la piscine.'], ['🗄️', 'Autorisé', 'Mais seulement à ouvrir TON casier.'], ['🙈', 'Cacher le bouton', 'Effacer le numéro du casier : il s’ouvre quand même.']],
  sites: [...BOUT, ...CONS], notes: ['Des vraies fuites de milliers de factures sont venues de là.', 'Cacher un lien n’est pas une protection : l’adresse marche toujours.'],
  sim: (v, S) => shopSim(v, S, ['idor'], ['hide', 'idor'], [ask('q', '🗄️ La preuve', [`Quel client a passé la commande ${v.o + 1} ?`, [`${v.a.first} ${v.a.last}`, v.a.last, v.a.first], 'Change le numéro à la fin de l’adresse, dans la barre d’Edge.', 'un nom']), choose('d', '🙈 La fausse réparation', Q('Cacher le bouton « Ma commande » suffit-il ?', 'Non : l’adresse marche toujours', [['Oui', 'Tu viens de passer par l’adresse, sans bouton.']]))]),
  obj: [goShop, login, web('Attaque : ouvre la commande suivante (+1) par la barre d’adresse.', (v) => `https://${SHOP}/commande?id=${v.o + 1}`, 'idor', 'Dans la barre d’adresse, change le dernier chiffre puis Entrée.'), exObj('q', 'Note la preuve.', (v) => `${v.a.first} ${v.a.last}`), goCons, cfg('Répare : fais vérifier le propriétaire.', 'idor', true, 'Vérifier à qui est la commande › Oui'), web('Vérifie : la commande du voisin est refusée.', (v) => `https://${SHOP}/commande?id=${v.o + 1}`, 'idor-blocked', 'Retape la même adresse.'), exObj('d', 'Déjoue le piège.', 'Non, l’adresse marche toujours.')],
  lesson: ['Connecté ne veut pas dire autorisé.', 'Le serveur vérifie à chaque page.', 'Cacher un bouton ne protège pas.'], fl: 'La clé 50 qui ouvre aussi le casier 51.',
});

const journalM = pirate({
  z: 6, n: 5, id: 'journal', title: 'Les traces dans le sable', min: 13, words: ['journal', 'sqli', 'xss'],
  v: () => ({ ip: `203.0.113.${rint(60, 220)}`, n: rint(4, 8), k: pick([200, 403]) }),
  tk: ['A-t-on attaqué le site cette nuit ?', 'Passe côté défenseur : dans le journal de srv-web (/var/log/nginx/access.log), trouve qui a essayé une injection SQL, combien de fois, et si ça a marché.', 'grep dans access.log.', 'L’attaque est documentée.'],
  intro: 'Un site note CHAQUE visite dans access.log : l’adresse IP, l’heure, la page, le code réponse. Une injection laisse des traces : grep OR /var/log/nginx/access.log. Un XSS aussi : grep script … Le nombre après la page dit le résultat : 200 = la page a répondu, 403 = refusé, 404 = introuvable. Pour compter : grep -c.',
  flow: [['📜', 'access.log', ''], ['🔍', 'grep OR', 'l’injection'], ['🔢', '200 / 403', 'réussi ?']],
  kid: 'Le matin, sur la plage, tu lis les traces de pas : qui est venu, d’où, et s’il est entré dans la cabane.',
  cmp: [['👣', 'access.log', 'Les traces dans le sable.'], ['🔍', 'grep', 'La loupe.'], ['🚪', '200 / 403', 'La porte s’est ouverte, ou pas.']],
  work: ['ssh admin@srv-web', 'sudo grep OR /var/log/nginx/access.log', 'sudo grep -c OR /var/log/nginx/access.log'], notes: ['Un 200 sur une attaque ne prouve pas qu’elle a réussi, mais il FAUT aller vérifier.', 'On garde les journaux au moins six mois, sur une autre machine : un pirate efface ses traces.'],
  sim: (v, S) => hkSim(S, lab(v, { web: (X) => { const L = []; const l = (ip, i, p, c) => L.push(`${ip} - - [22/Dec/2026:03:${String(10 + i).padStart(2, '0')}:05 +0100] "GET ${p} HTTP/1.1" ${c} ${c === 200 ? 5120 : 162}`); for (let i = 0; i < 9; i++) { l(`198.51.100.${rint(3, 50)}`, i, pick(['/', '/produits', '/contact', '/panier']), 200); if (i < v.n) l(v.ip, i, `/connexion?mail='+OR+'1'='1&essai=${i + 1}`, v.k); } addF(X, '/var/log/nginx/access.log', L.join('\n') + '\n', { group: 'adm', mode: 0o640 }); } }), [
    ask('q', '👣 Les traces', ['Adresse IP de l’attaquant :', v.ip, 'Le début de la ligne.', '203.0.113.…'], ['Combien d’essais ?', v.n, 'grep -c compte les lignes.', 'un nombre'], ['Quel code a répondu le site ?', v.k, 'Le nombre après HTTP/1.1".', 'un nombre']),
    choose('d', '🧭 La suite', { q: `Le site a répondu ${v.k}. Que fait-on ?`, options: [{ t: 'La page a répondu : on vérifie d’urgence la page de connexion et la base', ok: v.k === 200, f: v.k === 200 ? 'Oui : c’est peut-être passé.' : 'Ici, les essais ont été refusés (403).' }, { t: 'C’est refusé : on garde la preuve et on vérifie que la page est bien corrigée', ok: v.k === 403, f: v.k === 403 ? 'Oui : pas de panique, mais on note.' : 'Relis : 200 n’est pas un refus.' }] }, Q('Bloquer cette adresse IP suffit-il ?', 'Non : l’attaquant peut en changer, il faut corriger la page', [['Oui', 'Il reviendra avec une autre adresse dans la minute.']]))]),
  obj: [goKali, toWeb, cmd('Cherche les injections SQL.', 'sudo grep OR /var/log/nginx/access.log', (e, v) => used(e, 'grep') && e.out.includes(v.ip)), cmd('Compte-les.', 'sudo grep -c OR /var/log/nginx/access.log', (e, v) => used(e, 'grep') && e.out.trim() === String(v.n)), exObj('q', 'Note les traces.', (v) => `${v.ip} · ${v.n} · ${v.k}`), exObj('d', 'Décide.', (v) => (v.k === 200 ? 'Vérifier d’urgence · corriger la page.' : 'Garder la preuve · corriger la page.'))],
  lesson: ['access.log note chaque visite.', 'grep OR, grep script : les traces d’attaque.', 'On corrige la page, pas seulement l’IP.'], fl: 'Les traces de pas sur la plage.',
});

const boss = pirate({
  z: 6, n: 6, id: 'boss', boss: true, title: 'La boutique percée', min: 20, words: ['sqli', 'xss', 'idor'], v: shopV,
  tk: ['Test complet de la boutique avant l’ouverture', 'La boutique ouvre lundi. Le test est autorisé, sur le labo. Trouve les trois failles, fais-les corriger, et reteste chacune.', 'Trois failles, trois réparations, trois contrôles.', 'La boutique peut ouvrir.'],
  intro: `Tu connais les trois attaques. Dans la boutique : 1) la connexion (${INJ}), 2) la recherche (<script>…), 3) le numéro de commande dans l’adresse. Puis répare dans la console et refais les trois. Astuce : connecte-toi avec le compte de test pour la troisième.`,
  flow: [['🔍', '3 attaques', ''], ['🔧', '3 réparations', ''], ['✅', '3 retests', '']],
  kid: 'Avant l’ouverture, tu fais le tour du magasin comme un voleur, puis tu répares comme un serrurier, puis tu refais le tour.',
  cmp: [['💉', 'SQL', 'L’ordre glissé dans le bon.'], ['📝', 'XSS', 'Le faux panneau.'], ['🗄️', 'IDOR', 'Le casier du voisin.']],
  sites: [...BOUT, ...CONS], notes: ['L’OWASP publie la liste des 10 familles de failles web : le « Top 10 ». Tu viens d’en pratiquer trois.'],
  sim: (v, S) => shopSim(v, S, ['sql', 'xss', 'idor'], ['sql', 'xss', 'idor', 'hide'], [sort('tri', '🔧 Quelle réparation ?', { s: '📦 Requêtes préparées', x: '🧽 Échapper le texte', i: '🙅 Vérifier le propriétaire' }, [['On entre sans mot de passe', 's', 'La question SQL a été changée.'], ['Une fenêtre surgit dans la page', 'x', 'Le navigateur a exécuté du code.'], ['On lit la facture d’un autre', 'i', 'Personne n’a vérifié à qui elle est.'], ['Un lien piégé vole une session', 'x', 'C’est du XSS.']])]),
  obj: [goShop, web('Trouve la faille de la connexion.', `Connexion › ${INJ}`, 'sqli'), web('Trouve la faille de la recherche.', XSS, 'xss'), { ...login, text: 'Déconnecte-toi, puis entre avec le compte de test.' }, web('Trouve la faille des commandes.', (v) => `https://${SHOP}/commande?id=${v.o + 1}`, 'idor'), exObj('tri', 'Associe chaque problème à sa réparation.', 'SQL = préparées, XSS = échapper, IDOR = vérifier.'), goCons, cfg('Répare la connexion.', 'sql', true, 'Requêtes préparées › Activées'), cfg('Répare la recherche.', 'xss', true, 'Échappement › Activé'), cfg('Répare les commandes.', 'idor', true, 'Vérifier à qui est la commande › Oui'), web('Reteste les commandes.', (v) => `https://${SHOP}/commande?id=${v.o + 1}`, 'idor-blocked', 'Tu dois être connecté avec le compte de test (pas administrateur).'), web('Reteste la connexion.', `Se déconnecter › ${INJ}`, 'sqli-blocked'), web('Reteste la recherche.', XSS, 'xss-blocked')],
  lesson: ['SQL : requêtes préparées.', 'XSS : échapper. IDOR : vérifier le propriétaire.', 'Chaque réparation a son retest.'], fl: 'Voleur, serrurier, puis voleur encore.',
});
export const HK_Z6 = [question, sqli, xss, idor, journalM, boss];
