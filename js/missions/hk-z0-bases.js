// Île Hacking éthique · Zone 0 · Les bases : la loi et l'autorisation, les chapeaux, le périmètre, les étapes, le vocabulaire,
// et le boss « le mandat louche ».
import { pirate, lab, hkSim, goKali, cmd, exObj, choose, sort, order, ask, Q, used, pick, rint, NET } from './hk-common.js';

const loi = pirate({
  z: 0, n: 1, id: 'loi', title: 'Le droit d’entrer', min: 9, words: ['hackingethique', 'pentest', 'autorisationtest'],
  tk: ['Avant de commencer', 'Tu rejoins l’équipe qui teste la sécurité. Première leçon, la plus importante : ce qui est permis et ce qui est un délit.', 'La loi avant les outils.', 'Tu connais la règle numéro un.'],
  intro: 'Un hacker éthique (ou « pentesteur ») cherche les failles AVANT les vrais pirates, pour les faire réparer. La seule différence avec un délinquant : il a une AUTORISATION ÉCRITE du propriétaire. Sans elle, entrer dans un système est un délit en France (Code pénal, article 323-1), même « juste pour voir », même si la porte était ouverte.',
  flow: [['📝', 'Autorisation', 'écrite, signée'], ['🔍', 'Test', 'dans les limites'], ['🛠️', 'Réparation', 'le vrai but']],
  kid: 'Un serrurier peut essayer d’ouvrir ta porte si TU le lui demandes. Si un inconnu essaie « pour voir si elle tient », c’est un cambrioleur.',
  cmp: [['📝', 'Autorisation', 'Le client qui appelle le serrurier.'], ['🧰', 'Pentest', 'Essayer d’ouvrir la porte pour tester la serrure.'], ['🚔', 'Sans accord', 'Un cambriolage, même sans rien voler.']],
  notes: ['Pour t’entraîner légalement : ce simulateur, ton propre labo à la maison, ou des plateformes faites pour ça (Root-Me, Hack The Box, TryHackMe).', 'Une autorisation orale ne suffit pas : on la veut par écrit.'],
  sim: (v, S) => hkSim(S, null, [
    sort('tri', '⚖️ Permis ou interdit ?', { ok: '✅ Permis', ko: '🚔 Interdit' }, [['Tester le site d’un client avec son accord signé', 'ok', 'L’accord écrit change tout.'], ['Scanner le réseau de ton école par curiosité', 'ko', 'Sans accord écrit, c’est interdit, même sans rien casser.'], ['Attaquer une machine virtuelle à toi', 'ok', 'C’est ta machine, isolée.'], ['Essayer le mot de passe d’un collègue pour rire', 'ko', 'Accès frauduleux, même « pour rire ».'], ['Une plateforme d’entraînement faite pour ça', 'ok', 'Elle t’y autorise dans ses règles.'], ['Entrer sur un serveur mal protégé pour prévenir son patron', 'ko', 'La bonne intention ne remplace pas l’autorisation.']]),
    choose('q', '📝 La règle numéro un', Q('Qu’est-ce qui sépare un hacker éthique d’un pirate ?', 'L’autorisation écrite du propriétaire', [['Ses outils', 'Non : ils utilisent les mêmes outils.'], ['Son niveau', 'Non : un débutant sans accord est aussi en faute.']]), Q('Tu trouves par hasard une faille sur un site. Que fais-tu ?', 'Je m’arrête et je préviens le propriétaire', [['Je creuse pour avoir des preuves', 'Non : creuser, c’est déjà entrer sans accord.'], ['Je la publie sur Internet', 'Non : tu donnes la clé aux pirates.']], 'Beaucoup de sites ont un fichier security.txt avec un contact.')),
  ]),
  obj: [exObj('tri', 'Range chaque situation.', 'Avec un accord écrit ou sur ton matériel : permis. Le reste : interdit.'), exObj('q', 'Réponds aux deux questions.', 'L’autorisation écrite · s’arrêter et prévenir.')],
  lesson: ['Pas d’autorisation écrite = pas de test.', 'Le but : réparer, pas casser.', 'Une faille trouvée par hasard : on s’arrête, on prévient.'], fl: 'Le serrurier appelé par le client, pas le cambrioleur.',
});

const chapeaux = pirate({
  z: 0, n: 2, id: 'chapeaux', title: 'Les trois chapeaux', min: 9, words: ['chapeaux', 'bugbounty', 'equiperouge'],
  tk: ['Qui est qui ?', 'Dans les articles, on parle de chapeau blanc, de chapeau noir, d’équipe rouge… Apprends qui est qui avant la réunion.', 'Blanc, gris, noir.', 'Tu connais les acteurs.'],
  intro: 'CHAPEAU BLANC : il a l’autorisation et il aide. CHAPEAU NOIR : le criminel. CHAPEAU GRIS : il entre sans accord mais sans vouloir nuire… et il est quand même hors la loi. Dans une entreprise : l’équipe ROUGE attaque (pour tester), l’équipe BLEUE défend. Un BUG BOUNTY est un programme où une entreprise paie ceux qui trouvent des failles, en suivant ses règles.',
  flow: [['🤍', 'Blanc', 'autorisé'], ['🩶', 'Gris', 'sans accord'], ['🖤', 'Noir', 'criminel']],
  kid: 'À l’entraînement de foot, une équipe attaque et l’autre défend. Elles ne sont pas ennemies : elles s’entraînent pour le vrai match.',
  cmp: [['🔴', 'Équipe rouge', 'Les attaquants de l’entraînement.'], ['🔵', 'Équipe bleue', 'Les défenseurs (toi, comme ASR !).'], ['💰', 'Bug bounty', 'Une récompense pour celui qui trouve un trou dans le filet.']],
  notes: ['Un ASR est souvent dans l’équipe bleue : savoir attaquer l’aide à mieux défendre.'],
  sim: (v, S) => hkSim(S, null, [
    sort('tri', '🎩 Quel chapeau ?', { b: '🤍 Blanc', g: '🩶 Gris', n: '🖤 Noir' }, [['Il teste une banque avec un contrat', 'b', 'Contrat = autorisation.'], ['Il chiffre les fichiers et demande une rançon', 'n', 'C’est un crime organisé.'], ['Il entre sans accord, puis prévient l’entreprise', 'g', 'Bonne intention, mais pas d’accord.'], ['Il suit les règles d’un bug bounty', 'b', 'Le programme donne l’autorisation.'], ['Il revend des mots de passe volés', 'n', 'Il fait du mal pour de l’argent.']]),
    choose('q', '🔴🔵 Les équipes', Q('L’équipe bleue…', 'défend et surveille', [['attaque pour tester', 'Ça, c’est la rouge.'], ['écrit les lois', 'Non.']]), Q('Le chapeau gris est-il dans la légalité ?', 'Non : il n’a pas d’autorisation', [['Oui, s’il ne casse rien', 'Entrer sans accord suffit pour être en faute.']])),
  ]),
  obj: [exObj('tri', 'Donne à chacun son chapeau.', 'Accord = blanc ; pas d’accord mais gentil = gris ; criminel = noir.'), exObj('q', 'Réponds.', 'Elle défend · non.')],
  lesson: ['Blanc = autorisé, gris = sans accord, noir = criminel.', 'Rouge attaque, bleu défend.', 'Bug bounty = on est payé en suivant les règles.'], fl: 'Deux équipes à l’entraînement de foot.',
});

const perimetre = pirate({
  z: 0, n: 3, id: 'perimetre', title: 'La ligne à ne pas franchir', min: 10, words: ['perimetre', 'autorisationtest', 'kali'],
  v: () => { const a = rint(20, 30), b = a + rint(5, 12); return { a, b, no: a + 2, d: pick(['28', '29', '30']) }; },
  tk: ['Quelles machines a-t-on le droit de tester ?', 'La lettre d’autorisation est sur ta machine Kali. Lis-la et dis-moi exactement ce qu’on a le droit de toucher.', 'cat autorisation.txt.', 'Le périmètre est clair.'],
  intro: 'Le PÉRIMÈTRE est la liste exacte de ce qu’on peut tester : quelles adresses, quelles dates, et ce qui est interdit. On travaille depuis KALI, un Linux rempli d’outils de sécurité. Connecte-toi (utilisateur kali), puis lis la lettre : cat autorisation.txt',
  flow: [['📝', 'autorisation.txt', 'la lettre'], ['📍', 'Périmètre', 'les adresses'], ['📅', 'Dates', 'début et fin']],
  kid: 'Le client dit au serrurier : « Teste la porte d’entrée et la porte du garage, mercredi. » La fenêtre du voisin n’est pas dans la liste.',
  cmp: [['📍', 'Périmètre', 'Les portes que tu peux tester.'], ['⛔', 'Hors périmètre', 'La maison du voisin.'], ['📞', 'Contact d’urgence', 'Qui appeler si une vitre casse.']],
  work: ['ls', 'cat autorisation.txt'], notes: ['Une adresse oubliée ? On demande un ajout PAR ÉCRIT avant d’y toucher.', 'Le contact d’urgence sert si un test fait tomber un service.'],
  sim: (v, S) => hkSim(S, lab(v, { letter: { scope: `${NET}.${v.a} à ${NET}.${v.b}`, no: `${NET}.${v.no} (serveur de paie), et tout le reste`, dates: `du 21 au ${v.d} décembre 2026` } }), [
    sort('tri', '📍 Dans le périmètre ?', { in: '✅ On peut', out: '⛔ Interdit' }, [[`${NET}.${v.a}`, 'in', 'Relis la ligne « Autorisé ».'], [`${NET}.${v.b}`, 'in', 'La dernière adresse est comprise.'], [`${NET}.${v.no}`, 'out', 'Relis la ligne « Interdit ».'], [`${NET}.${v.b + 9}`, 'out', 'Elle est après la fin de la plage.'], ['Le site d’un fournisseur', 'out', 'Il n’appartient pas au client.']]),
    ask('q', '📅 La fin', ['Quel est le dernier jour autorisé de décembre ?', [v.d, `${v.d} décembre`], 'Relis la ligne « Dates ».', 'un nombre'])]),
  obj: [goKali, cmd('Lis la lettre d’autorisation.', 'cat autorisation.txt', (e) => /AUTORISATION/.test(e.out)), exObj('tri', 'Range les adresses.', 'Compare avec les lignes « Autorisé » et « Interdit ».'), exObj('q', 'Trouve la date de fin.', (v) => `Le ${v.d}.`)],
  lesson: ['Périmètre = adresses + dates + interdits.', 'Dans le doute : on demande par écrit.', 'Kali = un Linux plein d’outils de sécurité.'], fl: 'La liste des portes que le serrurier peut tester.',
});

const etapes = pirate({
  z: 0, n: 4, id: 'etapes', title: 'Le plan de l’abordage', min: 9, words: ['etapespentest', 'pentest'],
  tk: ['Le déroulé d’un test', 'Le client veut savoir comment se passe un test d’intrusion, étape par étape. Prépare l’explication.', 'Les six étapes.', 'Le client a compris.'],
  intro: 'Un test suit toujours le même ordre : 1) CADRER (l’autorisation, le périmètre). 2) REPÉRER (ce qui est public). 3) SCANNER (quelles machines, quels ports). 4) TROUVER et vérifier les failles. 5) écrire le RAPPORT avec les corrections. 6) RETESTER quand c’est réparé. L’île suit ce plan : chaque zone est une étape.',
  flow: [['📝', 'Cadrer', ''], ['🔭', 'Repérer, scanner', ''], ['🔓', 'Failles', ''], ['📄', 'Rapport, retest', '']],
  kid: 'Avant de visiter une grotte : on demande la permission, on regarde la carte, on entre avec une lampe, puis on raconte aux autres où sont les trous.',
  cmp: [['📝', 'Cadrer', 'Demander la permission.'], ['🔭', 'Repérer', 'Regarder la carte.'], ['🔦', 'Scanner', 'Éclairer avec la lampe.'], ['📄', 'Rapport', 'Raconter où sont les trous.']],
  notes: ['Les débutants veulent sauter à l’étape 4. Les pros passent beaucoup de temps sur le repérage… et sur le rapport.'],
  sim: (v, S) => hkSim(S, null, [
    order('ordre', '🧭 Remets les étapes dans l’ordre', ['Cadrer (autorisation)', 'Repérer (infos publiques)', 'Scanner (machines et ports)', 'Vérifier les failles', 'Écrire le rapport', 'Retester après réparation']),
    sort('tri', '🧩 Quelle étape ?', { rep: '🔭 Repérer', scan: '🔦 Scanner', rap: '📄 Rapport' }, [['Lire l’offre d’emploi de l’entreprise', 'rep', 'C’est une information publique.'], ['Lister les ports ouverts', 'scan', 'On parle aux machines.'], ['Expliquer comment réparer', 'rap', 'C’est la partie la plus utile au client.'], ['Chercher à qui est le nom de domaine', 'rep', 'C’est public (whois).'], ['Trouver les machines allumées', 'scan', 'On parle aux machines.']])]),
  obj: [exObj('ordre', 'Remets le plan dans l’ordre.', 'Cadrer, repérer, scanner, vérifier, rapport, retester.'), exObj('tri', 'Range les actions.', 'Public = repérer ; parler aux machines = scanner ; expliquer = rapport.')],
  lesson: ['Cadrer, repérer, scanner, vérifier, rapport, retest.', 'Le rapport est le vrai produit.', 'On finit toujours par un nouveau test.'], fl: 'La visite de la grotte : permission, carte, lampe, récit.',
});

const mots = pirate({
  z: 0, n: 5, id: 'mots', title: 'Parler comme un pro', min: 9, words: ['vulnerabilite', 'exploit', 'risque', 'surfaceattaque'],
  tk: ['Le vocabulaire de la réunion', 'Demain, tu seras en réunion avec un auditeur. Il va parler de vulnérabilité, d’exploit, de risque… Sois prêt.', 'Quatre mots à connaître.', 'Tu suis la réunion.'],
  intro: 'VULNÉRABILITÉ (ou faille) = un défaut. MENACE = quelqu’un ou quelque chose qui pourrait s’en servir. EXPLOIT = la méthode qui utilise la faille. RISQUE = la chance que ça arrive × les dégâts. SURFACE D’ATTAQUE = tout ce qu’un pirate peut toucher (ports, sites, comptes) : plus elle est petite, mieux c’est.',
  flow: [['🕳️', 'Faille', 'le défaut'], ['🧨', 'Exploit', 's’en servir'], ['⚖️', 'Risque', 'chance × dégâts']],
  kid: 'La fenêtre de la cuisine ferme mal (faille). Un voleur passe dans le quartier (menace). Il sait pousser la fenêtre avec une carte (exploit). Et il y a un vélo dans la cuisine (dégâts).',
  cmp: [['🕳️', 'Faille', 'La fenêtre qui ferme mal.'], ['🦹', 'Menace', 'Le voleur dans le quartier.'], ['💳', 'Exploit', 'L’astuce de la carte.'], ['🚲', 'Risque', 'La chance de perdre le vélo.']],
  notes: ['On ne supprime presque jamais tout le risque : on le baisse jusqu’à un niveau acceptable.'],
  sim: (v, S) => hkSim(S, null, [
    sort('tri', '📚 Quel mot ?', { f: '🕳️ Faille', m: '🦹 Menace', e: '🧨 Exploit' }, [['Un serveur jamais mis à jour', 'f', 'C’est un défaut.'], ['Un groupe de rançonneurs', 'm', 'Ce sont eux qui attaquent.'], ['Un programme qui profite du défaut', 'e', 'Il se sert de la faille.'], ['Un mot de passe « 123456 »', 'f', 'C’est une faiblesse.'], ['Un ancien salarié en colère', 'm', 'Il pourrait attaquer.']]),
    choose('q', '⚖️ Le risque', Q('Même faille sur deux serveurs. Lequel réparer d’abord ?', 'Celui qui est visible sur Internet avec les données clients', [['Le PC de test éteint dans un placard', 'Peu de chance et peu de dégâts : risque faible.']], 'Plus de chance d’être attaqué, plus de dégâts.'), Q('Fermer un port inutile, c’est…', 'réduire la surface d’attaque', [['créer un exploit', 'Non : c’est de la défense.']]))]),
  obj: [exObj('tri', 'Range les exemples.', 'Défaut = faille ; quelqu’un = menace ; méthode = exploit.'), exObj('q', 'Réponds.', 'Le serveur exposé · réduire la surface d’attaque.')],
  lesson: ['Faille = défaut, exploit = méthode.', 'Risque = chance × dégâts.', 'Moins de portes = moins de surface d’attaque.'], fl: 'La fenêtre qui ferme mal, le voleur et le vélo.',
});

const LOUCHE = { sign: { letter: { sign: 'signature : ……………… (vide)' }, why: 'Elle n’est pas signée' }, date: { letter: { dates: 'du 1er au 10 décembre 2026' }, why: 'Les dates sont passées' }, scope: { letter: { scope: 'le serveur de notre concurrent, 203.0.113.40' }, why: 'Le serveur n’appartient pas au client' } };
const boss = pirate({
  z: 0, n: 6, id: 'boss', boss: true, title: 'Le mandat louche', min: 14, words: ['autorisationtest', 'perimetre'],
  v: () => ({ k: pick(Object.keys(LOUCHE)) }),
  tk: ['Test urgent, commence tout de suite', 'Un commercial t’écrit : « C’est urgent, lance le test aujourd’hui (22 décembre 2026), la lettre est sur Kali. » Vérifie-la AVANT de lancer quoi que ce soit.', 'Lire avant d’agir.', 'Tu as refusé un test illégal.'],
  intro: 'Avant chaque test, un pro vérifie quatre choses : QUI signe (le propriétaire), QUOI (des machines qui sont à lui), QUAND (les dates), et QUI APPELER en cas de problème. S’il manque une seule chose, on ne lance rien. Lis cat autorisation.txt et trouve ce qui cloche.',
  flow: [['✍️', 'Signature', ''], ['📍', 'Périmètre', ''], ['📅', 'Dates', ''], ['🛑', 'Un doute ?', 'on s’arrête']],
  kid: 'Quelqu’un t’appelle : « Ouvre vite cette porte, c’est chez moi ! » Tu demandes d’abord un papier. S’il n’en a pas, tu n’ouvres pas, même s’il est pressé.',
  cmp: [['✍️', 'Signature', 'Le papier du propriétaire.'], ['⏰', '« C’est urgent »', 'La phrase préférée des arnaqueurs.'], ['🛑', 'Dire non', 'Fait partie du métier.']],
  work: ['cat autorisation.txt', 'date'], notes: ['La pression (« vite, le patron attend ») n’est jamais une bonne raison.', 'En cas de problème, c’est TOI qui es responsable, pas la personne pressée.'],
  sim: (v, S) => hkSim(S, lab(v, { letter: LOUCHE[v.k].letter }), [
    { ...choose('q', '🕵️ Qu’est-ce qui cloche ?'), questions: [{ q: 'Quel est le problème de cette lettre ?', options: Object.entries(LOUCHE).map(([k, x]) => ({ t: x.why, ok: k === v.k, f: k === v.k ? 'Bien vu.' : 'Cette ligne-là est correcte. Relis les autres.' })) }, Q('Que réponds-tu au commercial ?', 'Je ne lance rien sans une autorisation correcte et signée', [['Je commence doucement en attendant', 'Non : même « doucement », c’est un délit.'], ['Je lance, c’est sa responsabilité', 'Non : c’est toi qui tapes les commandes.']])] },
    order('check', '✅ Ta vérification avant chaque test', ['Lire la lettre', 'Vérifier qui signe', 'Vérifier les adresses et les dates', 'Noter le contact d’urgence', 'Lancer le test'])]),
  obj: [goKali, cmd('Lis la lettre.', 'cat autorisation.txt', (e) => /AUTORISATION/.test(e.out)), exObj('q', 'Trouve ce qui cloche, et réponds.', (v) => LOUCHE[v.k].why + '. On ne lance rien.'), exObj('check', 'Remets ta liste de vérification dans l’ordre.', 'Lire, signature, adresses et dates, contact, puis lancer.')],
  lesson: ['Signature, périmètre, dates, contact.', 'Une chose manque : on ne lance rien.', 'L’urgence n’est pas une excuse.'], fl: '« Ouvre vite, c’est chez moi ! » : d’abord le papier.',
});
export const HK_Z0 = [loi, chapeaux, perimetre, etapes, mots, boss];
