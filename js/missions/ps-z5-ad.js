// Île PowerShell · Zone 5 · Active Directory : trouver un compte, filtrer par service, déverrouiller,
// créer des comptes depuis un CSV, désactiver les inactifs, et le boss « le changement de service ».
import { pick, rint, shuffle, flow, exObj, pmission, psWorld, psSim, openPs, psCoach, run, did, cmdIs, lineHas, addFile, tk, PATH_PS, psPath, accounts, userOf, NOW, DAY, DEPTS } from './ps-common.js';

const CAT = 'Active Directory';

// ========== 1. Trouver un compte ==========
const trouver = pmission({
  id: 'ps-z5-trouver', zone: 5, n: 1, minutes: 10,
  title: 'Retrouver le login',
  words: ['ad', 'login'],
  variant: (v0) => ({ k: rint(0, 13) }),
  ticket: (v) => { const a = accounts(v)[v.k]; return tk(v, CAT, `Le login de ${a.full}`, `Le prestataire de paie demande le login (SamAccountName) de ${a.full} et son service (Department) dans l’AD. Je ne connais que son nom de famille : ${a.last}.`, 'Chercher un compte AD par un filtre.', 'Le prestataire a ses infos.'); },
  intro: () => '🧭 Get-ADUser lit les comptes Active Directory. Si on connaît le login : Get-ADUser -Identity lpetit. Sinon, on FILTRE : Get-ADUser -Filter "Surname -eq \'Petit\'" (Surname = nom de famille, GivenName = prénom). Par défaut, peu de propriétés sont affichées : -Properties Department ajoute le service.',
  schema: () => flow([['🔎', 'Get-ADUser', '-Filter "Surname -eq …"'], ['➕', '-Properties', 'Department'], ['🪪', 'Login + service', '']], -1),
  kid: () => 'Au secrétariat de l’école, on cherche la fiche d’un élève par son nom de famille, puis on lit sa classe.',
  compare: () => [['🗂️', 'Get-ADUser', 'Le fichier des élèves.'], ['🔎', '-Filter', 'Chercher par nom.'], ['➕', '-Properties', 'Les détails de la fiche.']],
  paths: () => [PATH_PS, psPath('Chercher le compte', ["Get-ADUser -Filter \"Surname -eq 'Nom'\" -Properties Department"])],
  notes: () => ['Le module ActiveDirectory est présent sur les contrôleurs de domaine, ou sur un PC avec les outils RSAT.'],
  sim(v, S) { const E = psWorld(v); const a = accounts(v)[v.k]; return psSim(S, E, [{ id: 'q', kind: 'ask', title: '🪪 La fiche', questions: [{ q: 'Son login (SamAccountName) :', a: [a.sam], ph: 'login', why: a.sam }, { q: 'Son service (Department) :', a: [a.dep], ph: 'service', why: a.dep }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); if (e.type === 'ps-run' && cmdIs(e, 'get-aduser') && !e.err && !/-prop/i.test(e.line) && !st.cP) { st.cP = true; S.coach('Le service n’est pas affiché par défaut : ajoute -Properties Department.'); } },
  objectives: [openPs, run((v) => `Trouve le compte de ${accounts(v)[v.k].last} avec son service.`, (v) => `Get-ADUser -Filter "Surname -eq '${accounts(v)[v.k].last}'" -Properties Department`, (e, v) => cmdIs(e, 'get-aduser') && e.out.some((x) => x.SamAccountName === accounts(v)[v.k].sam && x.Department)), exObj('q', 'Réponds.', (v) => `${accounts(v)[v.k].sam} ; ${accounts(v)[v.k].dep}.`)],
  lesson: () => ['Get-ADUser -Identity / -Filter.', '-Properties pour plus d’infos.'],
  flemme: () => 'Le fichier des élèves.',
});

// ========== 2. Filtrer par service ==========
const service = pmission({
  id: 'ps-z5-service', zone: 5, n: 2, minutes: 11,
  title: 'Tout le service',
  words: ['ad'],
  variant: () => ({ dep: pick(['Compta', 'Commercial', 'RH', 'Informatique', 'Logistique']) }),
  ticket: (v) => tk(v, CAT, `Les comptes du service ${v.dep}`, `Le responsable du service ${v.dep} veut la liste des comptes de son équipe : nom et login seulement. Combien de personnes ?`, 'Filtrer les comptes par service.', 'Le responsable a sa liste.'),
  intro: () => '🧭 Le filtre AD marche avec toutes les propriétés : Get-ADUser -Filter "Department -eq \'Compta\'" -Properties Department. Puis on garde les colonnes utiles : | Select-Object Name, SamAccountName. Les guillemets : doubles " " autour du filtre, simples \' \' autour de la valeur.',
  schema: () => flow([['🗂️', 'Get-ADUser', '-Filter Department'], ['✂️', 'Select-Object', 'Name, SamAccountName'], ['🔢', '.Count', '']], -1),
  kid: () => 'Demander au secrétariat : « Donne-moi tous les élèves de la classe de CM2 », juste avec leur nom.',
  compare: () => [['🔎', '-Filter', 'Tous les CM2.']],
  paths: (v) => [PATH_PS, psPath('Le service', [`Get-ADUser -Filter "Department -eq '${v.dep}'" -Properties Department | Select-Object Name, SamAccountName`])],
  notes: () => ['Group-Object Department donne le nombre de personnes de CHAQUE service d’un coup.'],
  sim(v, S) { const E = psWorld(v); const n = E.users.filter((u) => u.Department === v.dep).length; return psSim(S, E, [{ id: 'q', kind: 'ask', title: '👥 L’équipe', questions: [{ q: `Combien de comptes au service ${v.dep} ?`, a: [String(n)], ph: 'nombre', why: String(n) }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run((v) => `Liste les comptes du service ${v.dep} (nom et login).`, (v) => `Get-ADUser -Filter "Department -eq '${v.dep}'" -Properties Department | Select-Object Name, SamAccountName`, (e, v, st) => cmdIs(e, 'get-aduser', 'select-object') && e.out.length === st.E.users.filter((u) => u.Department === v.dep).length && e.out.every((x) => x.__h && x.__h.length === 2)), exObj('q', 'Réponds.', 'Compte les lignes.')],
  lesson: () => ['-Filter "Prop -eq \'valeur\'".', 'Puis Select-Object.'],
  flemme: () => 'La classe de CM2.',
});

// ========== 3. Déverrouiller ==========
const verrou = pmission({
  id: 'ps-z5-verrou', zone: 5, n: 3, minutes: 10,
  title: 'Le compte bloqué',
  words: ['ad', 'verrouillage'],
  ticket: (v) => tk(v, CAT, 'Quelqu’un est bloqué', 'L’accueil a un appel : « je suis bloqué, trop d’essais de mot de passe ». La personne a raccroché avant de dire son nom ! Trouve QUI est verrouillé dans l’AD et déverrouille son compte.', 'Trouver et déverrouiller un compte.', 'Le compte est débloqué.'),
  intro: () => '🧭 Search-ADAccount cherche les comptes « à problème » : -LockedOut (verrouillés), -AccountDisabled (désactivés), -AccountInactive (pas connectés depuis longtemps). Puis Unlock-ADAccount -Identity <login>. Astuce de pro : Search-ADAccount -LockedOut | Unlock-ADAccount fait les deux d’un coup.',
  schema: () => flow([['🔒', 'Search-ADAccount', '-LockedOut'], ['🪪', 'Le login', ''], ['🔓', 'Unlock-ADAccount', '']], -1),
  kid: () => 'Au parc, le gardien regarde quel vélo est encore attaché au poteau, puis l’ouvre avec sa clé.',
  compare: () => [['🔎', 'Search-ADAccount', 'Le gardien qui fait le tour.'], ['🔓', 'Unlock-ADAccount', 'La clé.']],
  paths: () => [PATH_PS, psPath('Trouver et débloquer', ['Search-ADAccount -LockedOut', 'Unlock-ADAccount -Identity <login>'])],
  notes: () => ['Si le compte se reverrouille tout de suite : un vieux mot de passe est enregistré quelque part (téléphone, lecteur réseau).'],
  sim(v, S) { const E = psWorld(v); const u = E.odd.lock; return psSim(S, E, [{ id: 'q', kind: 'ask', title: '🔒 Le bloqué', questions: [{ q: 'Le login verrouillé :', a: [u.SamAccountName], ph: 'login', why: u.SamAccountName }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run('Trouve le compte verrouillé.', 'Search-ADAccount -LockedOut', (e, v, st) => cmdIs(e, 'search-adaccount') && lineHas(e, /-locked/i)), did('Déverrouille-le.', (v) => `Unlock-ADAccount -Identity ${accounts(v)[v.odd[2]].sam}`, 'ps-ad', (e, v, st) => e.action === 'unlock' && e.sam === st.E.odd.lock.SamAccountName && !st.E.odd.lock.LockedOut, 'Unlock-ADAccount -Identity <le login trouvé>'), exObj('q', 'Note le login dans le ticket.', (v) => accounts(v)[v.odd[2]].sam)],
  lesson: () => ['Search-ADAccount -LockedOut.', 'Unlock-ADAccount.'],
  flemme: () => 'Le vélo attaché.',
});

// ========== 4. Créer depuis un CSV ==========
const csv = pmission({
  id: 'ps-z5-csv', zone: 5, n: 4, minutes: 15,
  title: 'Trois arrivées d’un coup',
  words: ['ad', 'csv', 'boucle'],
  variant: () => { const pool = [['Inès', 'Garnier'], ['Hugo', 'Lambert'], ['Chloé', 'Rousseau'], ['Nathan', 'Fontaine'], ['Manon', 'Chevalier'], ['Théo', 'Blanc'], ['Jade', 'Mercier']]; const n = shuffle(pool).slice(0, 3).map(([p, nm]) => ({ p, nm, login: (p[0] + nm).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), dep: pick(['Compta', 'Commercial', 'RH']) })); return { n }; },
  ticket: (v) => tk(v, CAT, 'Trois nouveaux lundi', 'Les RH ont mis les 3 arrivées de lundi dans C:\\Scripts\\nouveaux.csv (Prenom;Nom;Login;Service). Crée les 3 comptes en une seule fois, ACTIVÉS, avec le mot de passe provisoire de l’entreprise.', 'Créer des comptes AD depuis un CSV.', 'Les 3 comptes sont prêts.'),
  intro: () => '🧭 La force de PowerShell : faire 3 (ou 300) comptes en une ligne. 1) Le mot de passe provisoire dans une variable sécurisée : $mdp = Read-Host -AsSecureString (on le tape, il est caché). 2) Import-Csv … | ForEach-Object { New-ADUser … } : pour chaque ligne, $_ est la ligne en cours, $_.Prenom sa colonne Prenom. -Enabled $true active le compte (il FAUT un mot de passe pour ça).',
  schema: () => flow([['🔑', '$mdp', 'Read-Host -AsSecureString'], ['📊', 'Import-Csv', ''], ['🔁', 'ForEach-Object', 'New-ADUser'], ['✅', '3 comptes', '']], -1),
  kid: () => 'La machine à badges de la cantine : tu lui donnes la liste de la classe, elle fabrique un badge pour chaque élève.',
  compare: () => [['🏭', 'ForEach-Object + New-ADUser', 'La machine à badges.'], ['📊', 'Le CSV', 'La liste de la classe.']],
  paths: () => [PATH_PS, psPath('Créer les comptes', ['$mdp = Read-Host -AsSecureString', "Import-Csv C:\\Scripts\\nouveaux.csv -Delimiter ';' | ForEach-Object { New-ADUser -Name \"$($_.Prenom) $($_.Nom)\" -GivenName $_.Prenom -Surname $_.Nom -SamAccountName $_.Login -Department $_.Service -AccountPassword $mdp -Enabled $true }"])],
  notes: () => ['Ajoute -ChangePasswordAtLogon $true : la personne choisira son propre mot de passe à la 1re connexion.', '"$($_.Prenom) $($_.Nom)" colle prénom et nom avec un espace.'],
  sim(v, S) { const E = psWorld(v); addFile(E, 'C:\\Scripts\\nouveaux.csv', 'Prenom;Nom;Login;Service\n' + v.n.map((x) => `${x.p};${x.nm};${x.login};${x.dep}`).join('\n') + '\n', NOW - DAY); return psSim(S, E, [{ id: 'q', kind: 'choose', title: '🔑 Le mot de passe', questions: [{ q: 'Sans -AccountPassword, que devient le compte ?', options: [{ t: 'Il est créé DÉSACTIVÉ', ok: true, f: 'Oui : l’AD refuse d’activer un compte sans mot de passe.' }, { t: 'Il est créé sans mot de passe et actif', f: 'Non : ce serait une faille, l’AD refuse.' }] }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); if (e.type === 'ps-ad' && e.action === 'new' && !e.enabled) S.coach(`${e.sam} est créé mais DÉSACTIVÉ (il manque -AccountPassword $mdp ou -Enabled $true). Tu peux le réparer : Set-ADAccountPassword puis Enable-ADAccount, ou le supprimer et recommencer.`); },
  objectives: [openPs, run('Mets le mot de passe provisoire dans $mdp.', '$mdp = Read-Host -AsSecureString', (e, v, st) => st.E.vars.mdp?.__t === 'SecureString', 'Read-Host -AsSecureString (ou ConvertTo-SecureString … -AsPlainText -Force).'),
    did('Crée les 3 comptes depuis le CSV, activés.', "Import-Csv C:\\Scripts\\nouveaux.csv -Delimiter ';' | ForEach-Object { New-ADUser -Name \"$($_.Prenom) $($_.Nom)\" -GivenName $_.Prenom -Surname $_.Nom -SamAccountName $_.Login -Department $_.Service -AccountPassword $mdp -Enabled $true }", 'ps-run', (e, v, st) => !e.err && v.n.every((x) => { const u = userOf(st.E, x.login); return u && u.Enabled && u.Department === x.dep && u.Name === `${x.p} ${x.nm}`; }), 'Import-Csv … -Delimiter \';\' | ForEach-Object { New-ADUser … $_.Login … }'), exObj('q', 'Réponds.', 'Désactivé.')],
  lesson: () => ['Import-Csv | ForEach-Object { New-ADUser }.', '$_.Colonne.', '-AccountPassword + -Enabled $true.'],
  flemme: () => 'La machine à badges.',
});

// ========== 5. Les inactifs ==========
const inactifs = pmission({
  id: 'ps-z5-inactifs', zone: 5, n: 5, minutes: 12,
  title: 'Les fantômes',
  words: ['ad'],
  ticket: (v) => tk(v, CAT, 'Audit de sécurité : comptes fantômes', 'L’audit demande : aucun compte ACTIF ne doit rester sans connexion depuis plus de 90 jours. Trouve-les et DÉSACTIVE-les (on ne supprime pas : on désactive).', 'Trouver les inactifs et les désactiver.', 'Plus de fantôme actif.'),
  intro: () => '🧭 Un compte qui ne sert plus mais reste ACTIF est une porte ouverte pour un pirate. Search-ADAccount -AccountInactive -TimeSpan 90 -UsersOnly liste ceux sans connexion depuis 90 jours. Disable-ADAccount les désactive (sans rien effacer). On peut enchaîner : … | Disable-ADAccount.',
  schema: () => flow([['👻', 'Search-ADAccount', '-AccountInactive -TimeSpan 90'], ['👀', 'Vérifier', ''], ['⛔', 'Disable-ADAccount', '']], -1),
  kid: () => 'Les badges de la piscine des gens qui ne viennent plus depuis 3 mois : on les désactive, au cas où quelqu’un les trouverait par terre.',
  compare: () => [['👻', 'Compte inactif', 'Le badge oublié.'], ['⛔', 'Désactiver', 'Le badge ne marche plus, mais la fiche reste.']],
  paths: () => [PATH_PS, psPath('Trouver et désactiver', ['Search-ADAccount -AccountInactive -TimeSpan 90 -UsersOnly', 'Search-ADAccount -AccountInactive -TimeSpan 90 -UsersOnly | Disable-ADAccount'])],
  notes: () => ['Avant de désactiver en masse, vérifie qu’il n’y a pas un compte de service (utilisé par un logiciel) dans la liste.'],
  sim(v, S) { const E = psWorld(v); return psSim(S, E, [{ id: 'q', kind: 'ask', title: '👻 Le fantôme', questions: [{ q: 'Le login du compte inactif qui était encore ACTIF :', a: [E.odd.old.SamAccountName], ph: 'login', why: E.odd.old.SamAccountName }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs, run('Liste les comptes inactifs depuis 90 jours.', 'Search-ADAccount -AccountInactive -TimeSpan 90 -UsersOnly', (e) => cmdIs(e, 'search-adaccount') && lineHas(e, /-accountinactive/i) && lineHas(e, /90/)),
    did('Désactive le fantôme encore actif.', 'Search-ADAccount -AccountInactive -TimeSpan 90 -UsersOnly | Disable-ADAccount', 'ps-ad', (e, v, st) => e.action === 'disable' && !st.E.odd.old.Enabled, 'Disable-ADAccount -Identity <login>, ou … | Disable-ADAccount.'), exObj('q', 'Réponds.', 'Le compte actif de la liste.')],
  lesson: () => ['-AccountInactive -TimeSpan 90.', 'Désactiver, pas supprimer.'],
  flemme: () => 'Le badge de piscine.',
});

// ========== 6. Boss : le changement de service ==========
const boss = pmission({
  id: 'ps-z5-boss', zone: 5, n: 6, minutes: 15, boss: true,
  title: 'Changement de service',
  words: ['ad', 'gg'],
  variant: () => ({ k: pick([0, 1, 2, 3, 4]), to: pick(['Commercial', 'Logistique', 'Direction']) }),
  ticket: (v) => { const a = accounts(v)[v.k]; return tk(v, CAT, `${a.full} change de service`, `À partir de lundi, ${a.full} (login ${a.sam}) quitte le service ${a.dep} pour rejoindre ${v.to}. Mets à jour : 1) son service (Department) dans l’AD, 2) ses groupes : retire-le de GG_${a.dep}, ajoute-le à GG_${v.to}.`, 'Modifier un compte et ses groupes.', 'Le changement est fait.'); },
  intro: () => '🧭 Set-ADUser -Identity <login> -Department <service> modifie une propriété. Pour les groupes : Add-ADGroupMember -Identity <groupe> -Members <login> (ajouter) et Remove-ADGroupMember (retirer). Vérifie avec Get-ADGroupMember <groupe>. Retirer l’ancien groupe est important : sinon il garde l’accès aux dossiers de son ancien service !',
  schema: () => flow([['✏️', 'Set-ADUser', '-Department'], ['➖', 'Remove-ADGroupMember', 'ancien'], ['➕', 'Add-ADGroupMember', 'nouveau']], -1),
  kid: () => 'Changer de club de sport : on change la fiche, on rend l’ancienne carte, on reçoit la nouvelle.',
  compare: () => [['✏️', 'Set-ADUser', 'Changer la fiche.'], ['🎫', 'Les groupes', 'Les cartes d’accès aux clubs.']],
  paths: (v) => { const a = accounts(v)[v.k]; return [PATH_PS, psPath('Le changement', [`Set-ADUser -Identity ${a.sam} -Department ${v.to}`, `Remove-ADGroupMember -Identity GG_${a.dep} -Members ${a.sam}`, `Add-ADGroupMember -Identity GG_${v.to} -Members ${a.sam}`])]; },
  notes: () => ['Remove-ADGroupMember demande une confirmation sur un vrai serveur : -Confirm:$false l’évite dans un script.'],
  sim(v, S) { const E = psWorld(v); return psSim(S, E, [{ id: 'q', kind: 'choose', title: '🎫 Pourquoi retirer ?', questions: [{ q: 'Pourquoi retirer l’ancien groupe ?', options: [{ t: 'Sinon il garde l’accès aux dossiers de l’ancien service', ok: true, f: 'Oui : le principe du moindre privilège.' }, { t: 'Ce n’est pas utile, ça ne gêne pas', f: 'Si : il verrait encore les données de l’ancien service.' }] }] }]); },
  react(e, v, st, S) { psCoach(e, v, st, S); },
  objectives: [openPs,
    did((v) => `Change son service en ${v.to}.`, (v) => `Set-ADUser -Identity ${accounts(v)[v.k].sam} -Department ${v.to}`, 'ps-ad', (e, v, st) => e.action === 'set' && e.sam === accounts(v)[v.k].sam && e.prop === 'Department' && e.value === v.to),
    did('Retire-le de l’ancien groupe.', (v) => `Remove-ADGroupMember -Identity GG_${accounts(v)[v.k].dep} -Members ${accounts(v)[v.k].sam}`, 'ps-ad', (e, v, st) => e.action === 'removegroup' && e.group === `GG_${accounts(v)[v.k].dep}` && e.sam === accounts(v)[v.k].sam),
    did('Ajoute-le au nouveau groupe.', (v) => `Add-ADGroupMember -Identity GG_${v.to} -Members ${accounts(v)[v.k].sam}`, 'ps-ad', (e, v, st) => e.action === 'addgroup' && e.group === `GG_${v.to}` && e.sam === accounts(v)[v.k].sam), exObj('q', 'Réponds.', 'L’accès aux anciens dossiers.')],
  lesson: () => ['Set-ADUser.', 'Remove- / Add-ADGroupMember.', 'Retirer l’ancien accès.'],
  flemme: () => 'Le club de sport.',
});

export const PS_Z5 = [trouver, service, verrou, csv, inactifs, boss];
