// Île Hacking éthique · Zone 2 · Le repérage : whois, DNS, le site vitrine, les métadonnées, les en-têtes du site,
// et le boss « la sauvegarde oubliée ». On ne lit que ce qui est public, puis on réduit ce qui dépasse.
import { pirate, lab, hkSim, goKali, cmd, tried, fix, toWeb, back, exObj, act, openWeb, choose, sort, ask, Q, h, used, pick, rint, somePeople, kf, addD, addF, NET } from './hk-common.js';
import { pages } from '../sim/hksites.js';

const DOM = 'entreprise.example';
const whois = pirate({
  z: 2, n: 1, id: 'whois', title: 'La plaque sur la porte', min: 10, words: ['reconnaissance', 'whois'],
  v: () => ({ j: rint(10, 27), m: pick([['01', 'janvier'], ['02', 'février'], ['03', 'mars']]), r: pick(['Nomdomaine Express', 'Bureau des Noms', 'DomaineFacile']) }),
  tk: ['Que dit la fiche de notre nom de domaine ?', `Regarde la fiche publique de ${DOM} : qui est le bureau d’enregistrement, et quand le nom expire-t-il ?`, 'whois.', 'La date est surveillée.'],
  intro: `Le REPÉRAGE, c’est lire ce que tout le monde peut voir, sans toucher aux machines. Chaque nom de domaine a une fiche publique : whois ${DOM}. On y trouve le bureau d’enregistrement (« Registrar »), la date d’expiration (« Expiry »), et parfois un contact. Un nom oublié qui expire peut être racheté par un pirate, qui reçoit alors tes mails !`,
  flow: [['🌐', DOM, 'le nom'], ['📇', 'whois', 'la fiche'], ['📅', 'Expiration', 'à surveiller']],
  kid: 'Sur l’immeuble, une plaque dit qui est le propriétaire. Tout le monde peut la lire sans entrer.',
  cmp: [['📇', 'whois', 'La plaque sur l’immeuble.'], ['📅', 'Expiration', 'La fin du bail.'], ['👀', 'Repérage', 'Regarder la maison depuis le trottoir.']],
  work: [`whois ${DOM}`], notes: ['On active le renouvellement automatique du domaine, avec DEUX personnes prévenues.', 'Pour un particulier, le nom du propriétaire est souvent caché, et c’est très bien.'],
  sim: (v, S) => hkSim(S, lab(v, { net: { whois: { [DOM]: `Domain Name: ${DOM}\nRegistrar: ${v.r}\nCreation Date: 2015-0${rint(2, 9)}-14\nExpiry Date: 2027-${v.m[0]}-${v.j}\nRegistrant: Entreprise\nTech Email: informatique@${DOM}\nName Server: ns1.hebergeur.example\n` } } }), [
    ask('q', '📇 La fiche', ['Bureau d’enregistrement (Registrar) :', v.r, 'Ligne « Registrar ».', 'un nom'], ['Le nom expire en 2027, quel mois ?', [v.m[1], v.m[0], `${+v.m[0]}`], 'Ligne « Expiry Date » : année-mois-jour.', 'un mois']),
    choose('d', '🛡️ Côté défense', Q('Comment éviter de perdre le nom ?', 'Le renouvellement automatique et une alerte à deux personnes', [['Attendre le mail du bureau', 'Un mail se perd, surtout si la personne est partie.']]), Q('Pourquoi mettre informatique@… et pas le mail d’une personne ?', 'Moins d’infos pour un arnaqueur, et ça marche encore si elle part', [['Parce que c’est plus court', 'Ce n’est pas la raison.']]))]),
  obj: [goKali, cmd('Lis la fiche du domaine.', `whois ${DOM}`, (e) => used(e, 'whois') && /Registrar/.test(e.out)), exObj('q', 'Donne le bureau et le mois.', (v) => `${v.r} · ${v.m[1]}`), exObj('d', 'Choisis la bonne défense.', 'Renouvellement automatique · adresse de service.')],
  lesson: ['whois = la fiche publique d’un domaine.', 'Domaine expiré = mails volés.', 'Adresse de service, pas un nom.'], fl: 'La plaque sur l’immeuble.',
});

const dns = pirate({
  z: 2, n: 2, id: 'dns', title: 'L’annuaire parle trop', min: 11, words: ['dns', 'mx', 'spf'],
  v: () => ({ s: pick(['vieux-site', 'test', 'demo', 'ancien-crm']), n: rint(40, 90) }),
  tk: ['Que raconte notre DNS ?', (v) => `Interroge le DNS de ${DOM} : où arrivent les mails ? Et ${v.s}.${DOM}, un nom que personne ne connaît, existe-t-il encore ?`, 'dig.', 'Le DNS est nettoyé.'],
  intro: (v) => `L’outil dig interroge l’annuaire DNS. dig ${DOM} MX +short = qui reçoit les mails (…outlook.com = Microsoft 365). dig ${DOM} TXT +short = les notes, dont SPF. dig nom +short = l’adresse d’un nom. Les vieux noms oubliés (test, demo…) mènent souvent à un vieux serveur jamais mis à jour : c’est ce que cherche un pirate.`,
  flow: [['📖', 'DNS', 'l’annuaire'], ['📬', 'MX', 'les mails'], ['🏚️', 'Vieux noms', 'oubliés']],
  kid: 'Dans l’annuaire du quartier, il reste le numéro d’une vieille cabane que plus personne ne ferme à clé.',
  cmp: [['📬', 'MX', 'L’adresse de la boîte aux lettres.'], ['📝', 'TXT / SPF', 'La liste des facteurs autorisés.'], ['🏚️', 'Vieux nom', 'La cabane oubliée.']],
  work: (v) => [`dig ${DOM} MX +short`, `dig ${DOM} TXT +short`, `dig ${v.s}.${DOM} +short`], notes: ['Interroger le DNS est public : tout le monde le fait, sans arrêt.', 'Une fois par an, on relit la liste des noms DNS et on supprime les morts.'],
  sim: (v, S) => hkSim(S, lab(v, { net: { zone: { [DOM]: { A: ['203.0.113.10'], MX: ['0 entreprise-example.mail.protection.outlook.com.'], TXT: ['"v=spf1 include:spf.protection.outlook.com -all"'], NS: ['ns1.hebergeur.example.'] }, [`www.${DOM}`]: { A: ['203.0.113.10'] }, [`${v.s}.${DOM}`]: { A: [`203.0.113.${v.n}`] } } } }), [
    ask('ip', '🏚️ Le vieux nom', [`Adresse de ${v.s}.${DOM} :`, `203.0.113.${v.n}`, `dig ${v.s}.${DOM} +short`, '203.0.113.…']),
    choose('q', '📖 Ce qu’on apprend', Q('Où sont les boîtes mail ?', 'Chez Microsoft 365', [['Sur un serveur dans les locaux', 'Le MX finit par outlook.com.']]), Q('Que faire du vieux nom ?', 'Vérifier à quoi il sert, puis couper le serveur et supprimer le nom', [['Le laisser, personne ne le connaît', 'Un pirate essaie des centaines de noms par minute.'], ['Le scanner tout de suite', 'Non : 203.0.113.x n’est pas dans notre autorisation !']]))]),
  obj: [goKali, cmd('Demande où arrivent les mails (MX).', `dig ${DOM} MX +short`, (e) => /outlook\.com/.test(e.out)), cmd('Lis les notes TXT.', `dig ${DOM} TXT +short`, (e) => /spf1/.test(e.out)), cmd((v) => `Cherche l’adresse de ${v.s}.${DOM}.`, (v) => `dig ${v.s}.${DOM} +short`, (e, v) => e.out.includes(`203.0.113.${v.n}`)), exObj('ip', 'Note l’adresse du vieux nom.', (v) => `203.0.113.${v.n}`), exObj('q', 'Réponds.', 'Microsoft 365 · couper et supprimer.')],
  lesson: ['dig nom MX / TXT / A.', 'Le DNS est public.', 'On supprime les vieux noms.'], fl: 'La cabane oubliée dans l’annuaire.',
});

const vitrine = pirate({
  z: 2, n: 3, id: 'vitrine', title: 'La vitrine trop bavarde', min: 11, words: ['reconnaissance', 'osint', 'hameconnage'],
  v: () => { const [a, b] = somePeople(2); return { a, b, soft: pick(['ComptaFacile 9', 'PaieExpress 12', 'GestiPro 7']), fw: pick(['MurDeFeu 200', 'PorteBlindée X5']) }; },
  tk: ['Que peut apprendre un inconnu sur notre site ?', 'Lis notre site vitrine comme le ferait un pirate : noms, format des adresses mail, logiciels utilisés.', 'Lire le site.', 'La vitrine est nettoyée.'],
  intro: 'Un pirate commence souvent par LIRE : la page « équipe » (des noms), « contact » (le format des mails : prenom.nom@…), les offres d’emploi (les logiciels et le matériel). Ça s’appelle l’OSINT : le renseignement à partir de sources ouvertes. Avec ça, il fabrique un faux mail très crédible. Ouvre le site du labo et fais le tour des pages.',
  flow: [['👥', 'Équipe', 'des noms'], ['📧', 'Contact', 'le format'], ['💼', 'Emploi', 'les logiciels']],
  kid: 'Si tu écris sur ta porte « Je pars en vacances le 3, la clé est chez Paul », un voleur n’a plus rien à deviner.',
  cmp: [['👥', 'Page équipe', 'Les noms sur la porte.'], ['💼', 'Offre d’emploi', '« Chez nous, la serrure est une X5. »'], ['🧩', 'OSINT', 'Assembler les petits morceaux.']],
  sites: [['Site vitrine', `www.${DOM}`]], notes: ['Rien n’est secret ici, mais l’ensemble aide beaucoup un arnaqueur.', 'Dans une offre d’emploi, on écrit « un pare-feu » plutôt que la marque et le modèle.'],
  sim: (v, S) => { const p = (...t) => t.map((x) => h('p', {}, x)); const mail = (u) => u.email || `${u.first}.${u.last}`.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s/g, '-') + `@${DOM}`;
    return hkSim(S, lab(v), [ask('q', '🧩 Les morceaux', ['Quel logiciel est cité dans l’offre d’emploi ?', [v.soft, v.soft.replace(/ \d+$/, '')], 'Page « Emploi ».', 'un logiciel'], ['Quel modèle de pare-feu ?', [v.fw], 'Page « Emploi ».', 'un modèle']), sort('tri', '🧹 On garde ou on enlève ?', { g: '✅ On garde', e: '🧽 On enlève' }, [['Le téléphone de l’accueil', 'g', 'Les clients en ont besoin.'], ['Le modèle exact du pare-feu', 'e', 'Un candidat n’en a pas besoin, un pirate oui.'], ['La version du logiciel de compta', 'e', 'Elle dit quelles failles essayer.'], ['Les horaires d’ouverture', 'g', 'Utile aux clients.'], ['Les dates d’absence du comptable', 'e', 'Parfait pour une arnaque au faux virement.']])],
      [pages(S, { id: 'vit', host: `www.${DOM}`, title: 'Site vitrine', sub: 'Entreprise', P: [{ id: 'accueil', t: 'Accueil', body: () => p('Bienvenue chez Entreprise, depuis 1998.', 'Ouvert du lundi au vendredi, 9 h – 18 h.') }, { id: 'equipe', t: 'Équipe', body: () => p(`${v.a.first} ${v.a.last}, comptable (absence du 23 au 30 décembre)`, `${v.b.first} ${v.b.last}, responsable commercial`) }, { id: 'contact', t: 'Contact', body: () => p('Accueil : 01 99 00 12 34', `${v.b.first} : ${mail(v.b)}`) }, { id: 'emploi', t: 'Emploi', body: () => p('Nous cherchons un technicien informatique.', `Vous connaissez ${v.soft} et le pare-feu ${v.fw}.`) }] })]); },
  obj: [openWeb('vit', 'Site vitrine', `www.${DOM}`), act('Lis la page Équipe.', 'Onglet Équipe', 'hk-page', (e) => e.id === 'equipe'), act('Lis la page Contact.', 'Onglet Contact', 'hk-page', (e) => e.id === 'contact'), act('Lis la page Emploi.', 'Onglet Emploi', 'hk-page', (e) => e.id === 'emploi'), exObj('q', 'Note ce que tu as appris.', (v) => `${v.soft} · ${v.fw}`), exObj('tri', 'Décide ce qu’il faut enlever du site.', 'On enlève modèles, versions et absences.')],
  lesson: ['OSINT = apprendre en lisant ce qui est public.', 'Pas de modèles ni de versions en ligne.', 'Moins on en dit, moins le faux mail est crédible.'], fl: '« La clé est chez Paul » écrit sur la porte.',
});

const meta = pirate({
  z: 2, n: 4, id: 'meta', title: 'L’étiquette oubliée', min: 11, words: ['metadonnees', 'exiftool'],
  v: () => { const [a] = somePeople(1); return { a, soft: pick(['Bureautix 2019', 'TraitTexte 14', 'PDFator 3.1']) }; },
  tk: ['Notre plaquette PDF en dit-elle trop ?', 'La plaquette publique plaquette.pdf est sur Kali. Regarde ses informations cachées, puis nettoie-la avant de la remettre en ligne.', 'exiftool.', 'La plaquette est propre.'],
  intro: 'Un fichier transporte des MÉTADONNÉES : l’auteur, le logiciel et sa version, le dossier d’origine, et pour une photo l’appareil et parfois le lieu GPS. exiftool plaquette.pdf les affiche. exiftool -all= plaquette.pdf les efface. On vérifie toujours après.',
  flow: [['📄', 'plaquette.pdf', 'publique'], ['🏷️', 'Métadonnées', 'cachées'], ['🧽', '-all=', 'effacer']],
  kid: 'Tu offres un cadeau, mais tu as laissé l’étiquette avec le prix et le nom du magasin.',
  cmp: [['🏷️', 'Métadonnées', 'L’étiquette oubliée.'], ['🔍', 'exiftool', 'Retourner le cadeau pour la voir.'], ['✂️', '-all=', 'Couper l’étiquette.']],
  work: ['ls', 'exiftool plaquette.pdf', 'exiftool -all= plaquette.pdf', 'exiftool plaquette.pdf'], notes: ['Dans Word : Fichier › Informations › Vérifier l’absence de problèmes › Inspecter le document.', 'Les réseaux sociaux enlèvent souvent le GPS des photos, mais pas un envoi par mail.'],
  sim: (v, S) => { const u = `${v.a.first[0]}${v.a.last}`.toLowerCase(); return hkSim(S, lab(v, { kali: (K) => { kf(K, 'plaquette.pdf', '%PDF-1.7 (plaquette)\n', { size: 248000, meta: { Author: `${v.a.first} ${v.a.last}`, 'Creator Tool': v.soft, 'Create Date': '2026:11:18 17:42:10', 'Original Path': `C:\\Users\\${u}\\Documents\\clients\\plaquette.docx` } }); } }), [ask('q', '🏷️ L’étiquette', ['Quel logiciel a créé le fichier ?', v.soft, 'Ligne « Creator Tool ».', 'un logiciel'], ['Quel nom de session Windows voit-on dans le chemin ?', u, 'Ligne « Original Path » : C:\\Users\\…', 'un identifiant'])]); },
  obj: [goKali, cmd('Affiche les informations cachées.', 'exiftool plaquette.pdf', (e) => /Author/.test(e.out)), exObj('q', 'Note ce qu’un pirate y apprend.', 'Lignes Creator Tool et Original Path.'), fix('Efface les métadonnées.', 'exiftool -all= plaquette.pdf', (st) => !st.K.fs.get('/home/kali/plaquette.pdf')?.meta), cmd('Vérifie qu’il n’y a plus rien.', 'exiftool plaquette.pdf', (e, v, st) => used(e, 'exiftool') && !/-all/.test(e.line) && /aucune métadonnée/.test(e.out))],
  lesson: ['Un fichier transporte des infos cachées.', 'exiftool lit, -all= efface.', 'On nettoie AVANT de publier.'], fl: 'L’étiquette du prix laissée sur le cadeau.',
});

const entete = pirate({
  z: 2, n: 5, id: 'entete', title: 'Le site qui donne sa version', min: 13, words: ['entete', 'reconnaissance'],
  tk: ['Notre serveur web annonce sa version', 'Vérifie ce que srv-web dit de lui-même, puis fais-le taire et contrôle le résultat.', 'curl -I, puis nginx.', 'Le serveur est discret.'],
  intro: 'À chaque visite, un site envoie des EN-TÊTES invisibles. curl -I http://srv-web les montre. « Server: nginx/1.22.1 » donne la version exacte : le pirate n’a plus qu’à chercher ses failles. Réparer sur srv-web : sudo nano /etc/nginx/nginx.conf, ajouter server_tokens off; dans le bloc http { … }, puis sudo nginx -t (vérifier) et sudo systemctl reload nginx.',
  flow: [['👀', 'curl -I', 'les en-têtes'], ['🤐', 'server_tokens off;', 'se taire'], ['🔁', 'reload', 'puis vérifier']],
  kid: 'Le gardien dit à chaque visiteur : « Bonjour, ma serrure est un modèle de 2015 ! » On lui apprend à dire seulement bonjour.',
  cmp: [['📢', 'Server: nginx/1.22.1', 'Le gardien trop bavard.'], ['🤐', 'server_tokens off;', '« Dis juste bonjour. »'], ['🔁', 'reload', 'Lui donner la nouvelle consigne.']],
  work: ['curl -I http://srv-web', 'ssh admin@srv-web', 'sudo nano /etc/nginx/nginx.conf', 'server_tokens off;', 'sudo nginx -t', 'sudo systemctl reload nginx', 'exit', 'curl -I http://srv-web'], notes: ['Cacher la version ne répare rien : il faut AUSSI mettre à jour. C’est juste une aide de moins pour l’attaquant.'],
  sim: (v, S) => { const w = lab(v, { web: (X) => { X.webApplied = false; } }); w.W.svcs.nginx.apply = (x) => { x.webApplied = true; }; w.W.svcs.nginx.check = (x) => (/server_tokens\s+off\s*$/m.test(x.fs.get('/etc/nginx/nginx.conf').content) ? ['nginx: [emerg] il manque le « ; » après server_tokens off'] : null); return hkSim(S, w); },
  obj: [goKali, cmd('Regarde les en-têtes du site.', 'curl -I http://srv-web', (e) => /nginx\/1/.test(e.out)), toWeb, fix('Ajoute la ligne « server_tokens off; » dans le bloc http.', 'sudo nano /etc/nginx/nginx.conf', (st) => /http\s*\{[^]*server_tokens\s+off\s*;[^]*\}/.test(st.W.fs.get('/etc/nginx/nginx.conf').content), 'sudo nano /etc/nginx/nginx.conf, une ligne sous « http { », puis Ctrl+O et Ctrl+X.'), fix('Recharge nginx.', 'sudo systemctl reload nginx', (st) => st.W.webApplied && st.W.svcs.nginx.active === 'active' && /server_tokens/.test(st.W.fs.get('/etc/nginx/nginx.conf').content)), back, cmd('Vérifie : la version a disparu.', 'curl -I http://srv-web', (e) => used(e, 'curl') && /Server: nginx\n/.test(e.out))],
  lesson: ['curl -I = les en-têtes.', 'server_tokens off; puis reload.', 'Se taire ne remplace pas la mise à jour.'], fl: 'Le gardien qui donne le modèle de sa serrure.',
});

const boss = pirate({
  z: 2, n: 6, id: 'boss', boss: true, title: 'La sauvegarde oubliée', min: 16, words: ['reconnaissance', 'robots', 'preuve'],
  v: () => ({ d: pick(['sauvegarde', 'ancien', 'export']), f: pick(['clients-2026.sql', 'base-boutique.sql', 'comptes.sql']), n: rint(1200, 4800) }),
  tk: ['Un fichier sensible traîne-t-il sur le site ?', 'Cherche sur srv-web (labo) ce qui ne devrait pas être en ligne. Si tu trouves, retire-le et vérifie.', 'robots.txt, puis on suit la piste.', 'Le fichier n’est plus en ligne.'],
  intro: 'Le fichier robots.txt dit à Google quels dossiers ignorer. Mais tout le monde peut le lire : écrire « Disallow: /secret/ », c’est montrer du doigt la cachette. Suis la piste : curl http://srv-web/robots.txt, puis ouvre le dossier cité. Pour réparer : sur srv-web, le site est dans /var/www/site. On DÉPLACE le fichier hors du site (sudo mv … /root/), et on vérifie avec curl.',
  flow: [['🤖', 'robots.txt', 'la piste'], ['📂', 'Le dossier', 'visible'], ['🗄️', 'mv', 'hors du site'], ['✅', '404', '']],
  kid: 'Sur la porte du placard : « Ne regardez surtout pas ici, il y a les cadeaux. » Que fait tout le monde ?',
  cmp: [['🤖', 'robots.txt', 'Le panneau « Ne regardez pas ici ».'], ['📂', 'Dossier listé', 'Le placard sans porte.'], ['🗄️', '/root', 'L’armoire fermée à clé.']],
  work: (v) => ['curl http://srv-web/robots.txt', 'curl http://srv-web/(le dossier)/', 'ssh admin@srv-web', `sudo mv /var/www/site/(dossier)/(fichier) /root/`, 'exit', 'curl http://srv-web/(dossier)/(fichier)'], notes: ['On regarde juste assez pour prouver le problème : on ne télécharge pas toute la base des clients.', 'Si le fichier a été en ligne, il faut aussi prévenir le responsable : des données ont pu fuiter (RGPD).'],
  sim: (v, S) => hkSim(S, lab(v, { web: (X) => { X.listing = true; addF(X, '/var/www/site/robots.txt', `User-agent: *\nDisallow: /${v.d}/`); addF(X, `/var/www/site/${v.d}/${v.f}`, `-- Export de la table clients : ${v.n} lignes\nINSERT INTO clients VALUES (1, 'client-test-1', '…');\n-- (contenu masqué)`); } }), [
    ask('q', '🔎 La preuve', ['Nom du fichier trouvé :', v.f, `curl http://srv-web/${v.d}/`, 'nom.ext'], ['Combien de lignes de clients ?', v.n, 'La première ligne du fichier le dit.', 'un nombre']),
    choose('d', '🛡️ Après', Q('Le fichier était en ligne depuis un mois. Que fait-on, en plus de le retirer ?', 'On prévient le responsable et on lit les journaux du site', [['Rien, il est retiré', 'Quelqu’un l’a peut-être déjà pris.'], ['On l’ajoute dans robots.txt', 'Ce serait montrer la cachette, encore.']]))]),
  obj: [goKali, cmd('Lis robots.txt.', 'curl http://srv-web/robots.txt', (e) => /Disallow/.test(e.out)), cmd('Ouvre le dossier « caché ».', (v) => `curl http://srv-web/${v.d}/`, (e, v) => /Index of/.test(e.out)), cmd('Regarde juste le début du fichier trouvé.', (v) => `curl http://srv-web/${v.d}/${v.f}`, (e) => /Export de la table/.test(e.out)), exObj('q', 'Note la preuve.', (v) => `${v.f} · ${v.n}`), toWeb, fix('Sors le fichier du site.', (v) => `sudo mv /var/www/site/${v.d}/${v.f} /root/`, (st, v) => !st.W.fs.has(`/var/www/site/${v.d}/${v.f}`)), back, tried('Vérifie : le fichier n’est plus en ligne (404).', (v) => `curl http://srv-web/${v.d}/${v.f}`, (e, v) => e.line.includes(v.f) && /404/.test(e.out)), exObj('d', 'Dis ce qu’on fait après.', 'Prévenir et lire les journaux.')],
  lesson: ['robots.txt ne protège rien.', 'Jamais de sauvegarde dans le dossier du site.', 'Trouvé, retiré, vérifié, signalé.'], fl: 'Le panneau « ne regardez pas ici ».',
});
export const HK_Z2 = [whois, dns, vitrine, meta, entete, boss];
