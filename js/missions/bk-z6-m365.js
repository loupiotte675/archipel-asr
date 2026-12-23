// Île Sauvegarde · Zone 6 · Microsoft 365 : pourquoi sauvegarder M365, le mail supprimé, la version OneDrive,
// le fichier OneDrive effacé, l'ancien salarié, et le boss « le départ et la panique ».
import { pick, flow, exObj, bmission, bkSim, bkModel, openNj, bkPage, evt, state, tk, paths, somePeople } from './bk-common.js';

const CAT = 'Microsoft 365';
const v6 = () => { const people = somePeople(6); return { people, who: people[0], boss2: people[1] }; };
const mailOf = (p) => `${p.login}@entreprise.fr`;
const userOf = (st, p) => st.B.backup.m365.users.find((u) => u.mail === mailOf(p));
const SUBJ = ['Contrat signé - Dupuis Bâtiment', 'Bon de commande 7781', 'Devis validé - Atelier Lemoine'];
const m365 = (v, setup) => bkModel(v, { m365: true, setup: (m) => setup?.(m.backup.m365, m) });
const OK = (e) => e.ok;

// ========== 1. Pourquoi ==========
const pourquoi = bmission({
  id: 'bk-z6-pourquoi', zone: 6, n: 1, minutes: 9,
  title: 'Microsoft garde tout, non ?',
  words: ['partagee', 'corbeille365'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Pourquoi sauvegarder Microsoft 365 ?', `${v.who.full} (direction) : « Nos mails et OneDrive sont chez Microsoft, dans le cloud. Pourquoi payer une sauvegarde en plus ? » Prépare la réponse, puis montre-lui l’onglet Microsoft 365 de la sauvegarde NinjaOne.`, 'Comprendre la responsabilité partagée.', 'La direction a compris.'),
  intro: () => '🧭 Responsabilité partagée : Microsoft garantit que le service MARCHE (les serveurs, les pannes), mais tes DONNÉES sont ta responsabilité. Un mail supprimé reste ~30 jours dans les éléments supprimés, un fichier OneDrive ~93 jours dans la corbeille… puis il disparaît. Un compte supprimé (départ d’un salarié) : sa boîte disparaît aussi. Un rançongiciel chiffre OneDrive comme le reste. La sauvegarde M365 garde tout 1 an ou plus.',
  schema: () => flow([['🏢', 'Microsoft', 'le service marche'], ['👤', 'Toi', 'tes données'], ['💾', 'Sauvegarde M365', '1 an']], -1),
  kid: () => 'La banque garantit que le coffre ne s’ouvre pas tout seul. Mais si tu jettes ton bijou à la poubelle toi-même, la banque ne te le rendra pas.',
  compare: () => [['🏦', 'Microsoft', 'La banque : le coffre marche.'], ['💍', 'Tes données', 'Le bijou : à toi d’en prendre soin.'], ['🗑️', 'Corbeille', 'Vidée au bout d’un mois.']],
  paths: () => paths('nj', ['💾 Sauvegarde', 'Microsoft 365']),
  sim(v, S) { return bkSim(S, { model: m365(v), exs: [{ id: 'q', kind: 'choose', title: '☁️ La réponse', questions: [
    { q: 'Qui est responsable de pouvoir récupérer un mail supprimé il y a 3 mois ?', options: [{ t: 'Nous (le client) : Microsoft ne le garde que ~30 jours.', ok: true }, { t: 'Microsoft, pour toujours.', f: 'Les éléments supprimés sont purgés au bout d’environ 30 jours.' }] },
    { q: 'Un salarié part et on supprime son compte. Sa boîte mail…', options: [{ t: 'disparaît (après un court délai) : sauf si on l’a sauvegardée.', ok: true }, { t: 'reste chez Microsoft pour toujours.', f: 'Compte supprimé = boîte supprimée, peu après.' }] }] }] }); },
  objectives: [exObj('q', 'Prépare la réponse.', 'Nous · elle disparaît'), openNj(), bkPage('m365', 'Microsoft 365')],
  lesson: () => ['Microsoft : le service ; nous : les données.', 'Corbeilles limitées dans le temps.', 'Sauvegarde M365 = 1 an.'],
  flemme: () => 'La banque et le bijou jeté.',
});

// ========== 2. Le mail supprimé ==========
const mail = bmission({
  id: 'bk-z6-mail', zone: 6, n: 2, minutes: 10,
  title: 'Le mail introuvable',
  words: ['corbeille365'],
  variant: () => ({ ...v6(), s: pick(SUBJ) }),
  ticket: (v) => tk(v, CAT, 'Mail supprimé il y a deux mois', `J’ai supprimé le mail « ${v.s} » il y a deux mois, et il n’est plus dans les éléments supprimés. J’en ai besoin pour un litige ! Vous pouvez le retrouver ?`, 'Restaurer le mail depuis la sauvegarde M365.', 'Le mail est revenu dans sa boîte.', v.who),
  intro: () => '🧭 Sauvegarde › Microsoft 365 › l’utilisateur › onglet Exchange : on voit tous ses mails sauvegardés, même ceux supprimés depuis longtemps (marqués « supprimé »). « Restaurer » le remet dans sa boîte (un dossier « Restauration »). On laisse « Restaurer vers : sa propre boîte ».',
  schema: () => flow([['👤', 'L’utilisateur', ''], ['✉️', 'Exchange', 'le mail (supprimé)'], ['↩', 'Restaurer', 'dans sa boîte']], -1),
  kid: () => 'Tu as jeté une lettre il y a deux mois. Heureusement, le facteur garde une photocopie de chaque lettre pendant un an.',
  compare: () => [['🗑️', 'Éléments supprimés', 'La poubelle, vidée chaque mois.'], ['📠', 'Sauvegarde M365', 'La photocopie du facteur.'], ['↩', 'Restaurer', 'Te rendre la lettre.']],
  paths: (v) => paths('nj', ['💾 Sauvegarde', 'Microsoft 365', v.who.full, 'Exchange', `« ${v.s} » › Restaurer`]),
  sim(v, S) { return bkSim(S, { model: m365(v, (M) => { M.users[0].mails.unshift({ id: 'x', subject: v.s, from: 'Service juridique client', date: '14/10/2026', folder: 'Boîte de réception', deleted: true }); }) }); },
  objectives: [openNj(), evt((v) => `Ouvre la sauvegarde M365 de ${v.who.full}.`, 'Sauvegarde › Microsoft 365 › clic sur la personne.', 'bk-m365-user', (e, v) => e.mail === mailOf(v.who)),
    evt((v) => `Restaure « ${v.s} » dans sa boîte.`, 'Exchange › Restaurer sur la ligne du mail.', 'bk-m365-restore', (e, v) => OK(e) && e.kind === 'mail' && e.item === v.s && e.to === mailOf(v.who))],
  lesson: () => ['Éléments supprimés : ~30 jours.', 'Sauvegarde M365 : bien plus.', 'Restaurer dans sa boîte.'],
  flemme: () => 'La photocopie du facteur.',
});

// ========== 3. La version OneDrive ==========
const version = bmission({
  id: 'bk-z6-version', zone: 6, n: 3, minutes: 10,
  title: 'La présentation d’avant',
  words: ['pointrestau'],
  variant: v6,
  ticket: (v) => tk(v, CAT, 'Ma présentation a été massacrée', `Un collègue a « amélioré » ma « Présentation client.pptx » (OneDrive) hier et avant-hier… Je veux la version du 18/12, d’avant tout ça.`, 'Choisir la version et restaurer.', 'La bonne version est revenue.', v.who),
  intro: () => '🧭 Pour OneDrive, la sauvegarde garde plusieurs versions de chaque fichier (une par copie). Dans l’onglet OneDrive, on choisit la version voulue dans la liste (par date) puis « Restaurer ». On lit bien la date demandée : la dernière copie contient les modifications qu’on veut annuler.',
  schema: () => flow([['☁️', 'OneDrive', 'le fichier'], ['📅', 'Version', 'du 18/12'], ['↩', 'Restaurer', '']], -1),
  kid: () => 'Ton petit frère a colorié ton dessin. Tu ressors la photocopie faite avant qu’il y touche.',
  compare: () => [['📅', 'Versions', 'Les photocopies datées.'], ['🖍️', 'Dernière copie', 'Déjà coloriée par le frère.'], ['↩', 'Restaurer', 'Ressortir la bonne.']],
  paths: (v) => paths('nj', ['💾 Sauvegarde', 'Microsoft 365', v.who.full, 'OneDrive', 'Présentation client.pptx › version du 18/12/2026', 'Restaurer']),
  sim(v, S) { return bkSim(S, { model: m365(v) }); },
  objectives: [openNj(), evt('Ouvre son onglet OneDrive.', 'Microsoft 365 › la personne › OneDrive.', 'bk-m365-tab', (e) => e.tab === 'drive'),
    evt('Restaure la version du 18/12 de « Présentation client.pptx ».', 'Choisis « Copie du 18/12/2026 » › Restaurer.', 'bk-m365-restore', (e, v) => OK(e) && e.kind === 'file' && /Présentation client/.test(e.item) && e.ver === '18/12/2026' && e.to === mailOf(v.who), 'Change la version dans la liste avant de cliquer « Restaurer ».')],
  lesson: () => ['Plusieurs versions par fichier.', 'Choisir la date.', 'Puis restaurer.'],
  flemme: () => 'La photocopie d’avant le coloriage.',
});

// ========== 4. Le fichier OneDrive effacé ==========
const efface = bmission({
  id: 'bk-z6-efface', zone: 6, n: 4, minutes: 10,
  title: 'Effacé de OneDrive… et de la corbeille',
  words: ['corbeille365', 'synchro'],
  variant: () => ({ ...v6(), f: pick(['Documents\\Tableau de bord RH.xlsx', 'Documents\\Prévisions 2027.xlsx', 'Documents\\Charte graphique.pdf']) }),
  ticket: (v) => tk(v, CAT, 'Fichier OneDrive disparu', `« ${v.f.split('\\')[1]} » a disparu de mon OneDrive. Je crois que je l’ai effacé en faisant du tri sur mon PC, et la corbeille OneDrive a été vidée. Pouvez-vous le retrouver ?`, 'Restaurer le fichier effacé.', 'Le fichier est revenu.', v.who),
  intro: () => '🧭 OneDrive synchronise : un fichier effacé sur le PC est effacé dans OneDrive aussi (c’est le piège de la synchronisation). La corbeille vidée, il ne reste que la sauvegarde M365 : onglet OneDrive, le fichier marqué « supprimé », Restaurer.',
  schema: () => flow([['🖥', 'Effacé sur le PC', ''], ['🔁', 'OneDrive', 'effacé aussi'], ['💾', 'Sauvegarde', 'le garde']], -1),
  kid: () => 'Tu as gommé un mot sur ton cahier, et ta copie carbone s’est gommée aussi. Heureusement, la maîtresse a une photocopie.',
  compare: () => [['🔁', 'Synchro', 'Le papier carbone.'], ['🗑️', 'Corbeille vidée', 'Plus de brouillon.'], ['📠', 'Sauvegarde', 'La photocopie de la maîtresse.']],
  paths: (v) => paths('nj', ['💾 Sauvegarde', 'Microsoft 365', v.who.full, 'OneDrive', `${v.f.split('\\')[1]} (supprimé) › Restaurer`]),
  sim(v, S) { return bkSim(S, { model: m365(v, (M) => { M.users[0].drive.push({ path: v.f, versions: ['19/12/2026', '17/12/2026'], deleted: true }); }) }); },
  objectives: [openNj(), evt((v) => `Restaure « ${v.f.split('\\')[1]} » dans son OneDrive.`, 'Microsoft 365 › la personne › OneDrive › le fichier supprimé › Restaurer.', 'bk-m365-restore', (e, v) => OK(e) && e.kind === 'file' && e.item === v.f && e.to === mailOf(v.who))],
  lesson: () => ['Synchro = l’effacement suit partout.', 'Corbeille vidée : la sauvegarde.', 'Restaurer dans son OneDrive.'],
  flemme: () => 'Le papier carbone gommé.',
});

// ========== 5. L'ancien salarié ==========
const depart = bmission({
  id: 'bk-z6-depart', zone: 6, n: 5, minutes: 11,
  title: 'Le mail de l’ancien salarié',
  words: ['partagee'],
  variant: () => ({ ...v6(), s: pick(SUBJ) }),
  ticket: (v) => tk(v, CAT, 'Il nous faut un mail d’un ancien salarié', `${v.who.full} a quitté l’entreprise il y a 3 mois et son compte Microsoft 365 a été supprimé. Sa responsable, ${v.boss2.full}, a besoin du mail « ${v.s} » qu’il avait reçu. Mets-le dans la boîte de ${v.boss2.full}.`, 'Restaurer vers la boîte d’une autre personne.', 'La responsable a le mail.'),
  intro: () => '🧭 Le compte est supprimé : impossible de restaurer « à sa place ». Mais la sauvegarde M365 a gardé sa boîte ! On choisit « Restaurer vers : [une autre personne] » et le mail arrive chez elle, dans un dossier « Restauration ». (On demande toujours l’accord de la direction : ce sont les mails d’un autre.)',
  schema: () => flow([['👤❌', 'Compte supprimé', ''], ['💾', 'Sauvegarde', 'sa boîte existe'], ['➡️', 'Vers', 'la responsable']], -1),
  kid: () => 'Ton ancien voisin a déménagé, mais il reste un colis pour la famille. Le facteur le donne à la voisine d’à côté, qui s’en occupe.',
  compare: () => [['🏠', 'Compte supprimé', 'Le voisin parti.'], ['📦', 'Le mail', 'Le colis resté.'], ['➡️', 'Autre boîte', 'La voisine qui le garde.']],
  paths: (v) => paths('nj', ['💾 Sauvegarde', 'Microsoft 365', `${v.who.full} (compte supprimé)`, `Restaurer vers : ${v.boss2.full}`, `« ${v.s} » › Restaurer`]),
  sim(v, S) { return bkSim(S, { model: m365(v, (M) => { M.users[0].licensed = false; M.users[0].mails.unshift({ id: 'x', subject: v.s, from: 'Service achats', date: '02/09/2026', folder: 'Boîte de réception' }); }) }); },
  objectives: [openNj(), evt((v) => `Mets « ${v.s} » dans la boîte de ${v.boss2.full}.`, 'Microsoft 365 › l’ancien salarié › Restaurer vers : la responsable › Restaurer sur la ligne du mail.', 'bk-m365-restore', (e, v) => OK(e) && e.kind === 'mail' && e.item === v.s && e.to === mailOf(v.boss2), '« Sa propre boîte » n’existe plus : change « Restaurer vers ».')],
  lesson: () => ['Compte supprimé : la sauvegarde garde tout.', 'Restaurer vers une autre personne.', 'Avec l’accord de la direction.'],
  flemme: () => 'Le colis donné à la voisine.',
});

// ========== 6. Boss ==========
const boss = bmission({
  id: 'bk-z6-boss', zone: 6, n: 6, minutes: 14, boss: true,
  title: '👑 Le départ et la panique',
  words: ['partagee', 'corbeille365'],
  variant: () => { const people = somePeople(6); return { people, who: people[0], boss2: people[1], third: people[2] }; },
  ticket: (v) => tk(v, CAT, 'Deux demandes M365 urgentes', `1) ${v.who.full} est parti et son compte est supprimé : la direction (accord écrit) veut TOUTE sa boîte mail chez ${v.boss2.full}. 2) ${v.third.full} a effacé « Suivi des ventes.xlsx » de son OneDrive et veut la copie du 20/12, dans son propre OneDrive.`, 'Une boîte complète, un fichier daté.', 'Les deux demandes sont traitées.'),
  intro: () => '🧭 Boss ! La boîte complète d’un compte supprimé vers une autre personne (« Restaurer toute la boîte »), et un fichier OneDrive à une date précise chez son propriétaire.',
  schema: () => flow([['📬', 'Boîte complète', '→ la responsable'], ['📄', 'Fichier daté', '→ sa propriétaire']], -1),
  kid: () => 'Tous les cartons du voisin parti vont chez la voisine, et ta copine récupère son dessin d’avant-hier.',
  compare: () => [['📬', 'Toute la boîte', 'Tous les cartons.'], ['➡️', 'Autre personne', 'La voisine.'], ['📅', 'Version du 20', 'Le dessin d’avant-hier.']],
  paths: (v) => paths('nj', ['💾 Sauvegarde › Microsoft 365', `${v.who.full} › Restaurer vers : ${v.boss2.full} › Restaurer toute la boîte`, `${v.third.full} › OneDrive › Suivi des ventes.xlsx › 20/12 › Restaurer`]),
  sim(v, S) { return bkSim(S, { model: m365(v, (M) => { M.users[0].licensed = false; M.users[2].drive[1].deleted = true; }) }); },
  objectives: [openNj(),
    evt((v) => `Toute la boîte de ${v.who.full} est chez ${v.boss2.full}.`, 'L’ancien salarié › Restaurer vers : la responsable › Restaurer toute la boîte.', 'bk-m365-restore', (e, v) => OK(e) && e.kind === 'mailbox' && e.mail === mailOf(v.who) && e.to === mailOf(v.boss2)),
    evt((v) => `La copie du 20/12 de « Suivi des ventes.xlsx » est revenue chez ${v.third.full}.`, 'La personne › OneDrive › Copie du 20/12/2026 › Restaurer.', 'bk-m365-restore', (e, v) => OK(e) && e.kind === 'file' && /Suivi des ventes/.test(e.item) && e.ver === '20/12/2026' && e.to === mailOf(v.third))],
  lesson: () => ['Boîte complète vers une autre personne.', 'Fichier : la bonne version.', 'Toujours avec l’accord.'],
  flemme: () => 'Les cartons et le dessin.',
});

export const BK_Z6 = [pourquoi, mail, version, efface, depart, boss];
