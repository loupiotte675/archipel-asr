// Île Sauvegarde · Zone 3 · Sauvegarder un serveur : l'image, le nouveau serveur, la fenêtre de nuit, la place sur
// le NAS, la sauvegarde avant une grosse intervention, et le boss « le serveur de la compta ».
import { pick, flow, exObj, bmission, bkSim, bkModel, openNj, evt, state, tk, paths, somePeople, devOf, NAS } from './bk-common.js';

const CAT = 'Sauvegarder un serveur';
const v6 = () => ({ people: somePeople(6) });
const planOf = (st, name) => st.B.backup.plans.find((p) => p.name === name);
const newSrv = (m, name, role) => { const d = { ...devOf(m, 'SRV-DC01'), id: 'n1', name, ip: '192.168.10.20', fields: { Rôle: role }, activities: [], alerts: [], backup: { plan: null, jobs: [], points: [] } }; m.devices.push(d); return d; };
const night = (t) => { const [hh] = t.split(':').map(Number); return hh >= 20 || hh < 6; };
const lastOk = (st, host) => { const j = devOf(st.B, host).backup.jobs[0]; return j && j.status === 'ok' && /Aujourd’hui/.test(j.date); };

// ========== 1. L'image ==========
const image = bmission({
  id: 'bk-z3-image', zone: 3, n: 1, minutes: 10,
  title: 'Tout le disque d’un coup',
  words: ['imagebk'],
  variant: v6,
  ticket: () => tk({}, CAT, 'Pourquoi une image pour les serveurs ?', 'Un stagiaire demande pourquoi les serveurs ont une sauvegarde « Image » et pas seulement leurs dossiers. Regarde le type de sauvegarde de SRV-DC01 dans NinjaOne, puis explique-lui.', 'Comprendre la sauvegarde image.', 'Le stagiaire a compris.'),
  intro: () => '🧭 Une sauvegarde image copie le disque ENTIER : Windows, les rôles (Active Directory, DNS, DHCP…), les programmes, les réglages et les données. Si le serveur meurt, on reconstruit tout d’un coup, sur une nouvelle machine ou une machine virtuelle, au lieu de tout réinstaller pendant des jours. Pour un poste, les dossiers suffisent souvent : on réinstalle un PC neuf en une heure.',
  schema: () => flow([['💽', 'Image', 'tout le disque'], ['💥', 'Panne', 'serveur mort'], ['🖥', 'Restauration', 'tout revient']], -1),
  kid: () => 'Au lieu de noter seulement tes devoirs, tu photocopies ton cartable entier : livres, trousse, cahiers. Si tu le perds, tu as tout d’un coup.',
  compare: () => [['🎒', 'Image', 'Le cartable entier photocopié.'], ['📄', 'Fichiers', 'Juste les devoirs.'], ['⚡', 'Reconstruction', 'Un nouveau cartable identique.']],
  paths: () => paths('nj', ['Appareils', 'SRV-DC01', 'onglet Sauvegarde']),
  sim(v, S) { return bkSim(S, { model: bkModel(v), exs: [{ id: 'q', kind: 'choose', title: '💽 Pour le stagiaire', questions: [
    { q: 'Que contient l’image de SRV-DC01 ?', options: [{ t: 'Tout : Windows, Active Directory, réglages et données.', ok: true }, { t: 'Seulement les documents partagés.', f: 'Image = le disque entier.' }] },
    { q: 'Le serveur meurt : avec l’image, on…', options: [{ t: 'Reconstruit le serveur d’un coup, même sur une autre machine.', ok: true }, { t: 'Réinstalle Windows puis tout reconfigure à la main.', f: 'C’est justement ce que l’image évite.' }] }] }] }); },
  objectives: [openNj(), evt('Ouvre la fiche Sauvegarde de SRV-DC01.', 'Appareils › SRV-DC01 › onglet Sauvegarde.', 'nj-tab', (e) => e.id === 's1' && e.tab === 'backup'), exObj('q', 'Explique au stagiaire.', 'Tout le disque · reconstruire d’un coup')],
  lesson: () => ['Image = tout le disque.', 'On reconstruit d’un coup.', 'Indispensable pour un serveur.'],
  flemme: () => 'Le cartable entier photocopié.',
});

// ========== 2. Le nouveau serveur ==========
const nouveau = bmission({
  id: 'bk-z3-nouveau', zone: 3, n: 2, minutes: 10,
  title: 'Le serveur oublié',
  words: ['planbk'],
  variant: () => ({ ...v6(), srv: pick(['SRV-APP01', 'SRV-ERP01', 'SRV-PAIE01']) }),
  ticket: (v) => tk(v, CAT, `${v.srv} n’est pas sauvegardé !`, `Le serveur ${v.srv} (logiciel métier) a été installé il y a un mois… et n’a jamais été sauvegardé. Ajoute-le au plan des serveurs, puis lance sa première sauvegarde tout de suite.`, 'Attribuer le plan, sauvegarder.', 'Le serveur est protégé.'),
  intro: () => '🧭 Un nouvel appareil n’est pas sauvegardé tout seul : il faut l’ajouter à un plan. On ouvre le plan « Serveurs - Image », on coche le serveur, on enregistre. Puis on lance la première sauvegarde à la main (« ▶ Sauvegarder maintenant ») au lieu d’attendre la nuit : la première est complète, donc longue.',
  schema: () => flow([['🆕', 'Nouveau serveur', 'sans plan'], ['☑️', 'Cocher', 'dans le plan'], ['▶', 'Première sauvegarde', 'tout de suite']], -1),
  kid: () => 'Un nouvel élève arrive : il faut l’inscrire sur la liste de la cantine, sinon il n’aura pas de repas.',
  compare: () => [['📋', 'Plan', 'La liste de la cantine.'], ['☑️', 'Cocher', 'Inscrire l’élève.'], ['🍽️', 'Première sauvegarde', 'Son premier repas.']],
  paths: (v) => paths('nj', ['💾 Sauvegarde', 'Plans', 'Serveurs - Image', `cocher ${v.srv}`, 'Enregistrer', `${v.srv} › ▶ Sauvegarder maintenant`]),
  sim(v, S) { return bkSim(S, { model: bkModel(v, { setup: (m) => newSrv(m, v.srv, 'Logiciel métier') }) }); },
  objectives: [openNj(), state((v) => `Ajoute ${v.srv} au plan « Serveurs - Image ».`, 'Plans › Serveurs - Image › cocher le serveur › Enregistrer.', (st) => planOf(st, 'Serveurs - Image').devices.includes('n1')),
    state((v) => `Lance la première sauvegarde de ${v.srv} : elle doit réussir.`, 'Fiche du serveur › Sauvegarde › ▶ Sauvegarder maintenant.', (st, v) => lastOk(st, v.srv), 'Sans plan, le bouton refuse : ajoute-le d’abord au plan.')],
  lesson: () => ['Nouveau = pas sauvegardé.', 'Le cocher dans un plan.', 'Lancer la première tout de suite.'],
  flemme: () => 'Inscrire le nouvel élève à la cantine.',
});

// ========== 3. La nuit ==========
const nuit = bmission({
  id: 'bk-z3-nuit', zone: 3, n: 3, minutes: 10,
  title: 'Le serveur rame à midi',
  words: ['fenetre'],
  variant: v6,
  ticket: () => tk({}, CAT, 'Le serveur de fichiers rame tous les midis', 'Tous les jours vers midi, ouvrir un fichier sur le serveur prend une éternité. Le plan « Serveurs - Image » a été réglé à 12:00 par erreur. Déplace la sauvegarde des serveurs la nuit, quand personne ne travaille.', 'Changer l’heure du plan.', 'Le serveur ne rame plus à midi.'),
  intro: () => '🧭 Une sauvegarde lit beaucoup le disque et utilise le réseau : pendant ce temps, le serveur répond plus lentement. On la place dans la « fenêtre de sauvegarde » : la nuit pour les serveurs (ils restent allumés), par exemple 22:00. Pour les PC, c’est l’inverse : ils sont éteints la nuit, donc on les sauvegarde à midi.',
  schema: () => flow([['☀️', '12:00', 'tout le monde travaille'], ['🌙', '22:00', 'personne'], ['💾', 'Sauvegarde', 'tranquille']], -1),
  kid: () => 'On passe l’aspirateur dans la classe le soir, quand les élèves sont partis, pas pendant la dictée.',
  compare: () => [['🧹', 'Sauvegarde', 'L’aspirateur.'], ['📝', 'Midi', 'Pendant la dictée (gênant).'], ['🌙', 'La nuit', 'Classe vide.']],
  paths: () => paths('nj', ['💾 Sauvegarde', 'Plans', 'Serveurs - Image', 'Heure : 22:00', 'Enregistrer']),
  sim(v, S) { return bkSim(S, { model: bkModel(v, { setup: (m) => { m.backup.plans[1].sched.time = '12:00'; } }) }); },
  objectives: [openNj(), evt('Ouvre le plan des serveurs.', 'Sauvegarde › Plans › Serveurs - Image.', 'bk-plan-open', (e) => e.name === 'Serveurs - Image'),
    state('Place la sauvegarde la nuit (entre 20:00 et 06:00).', 'Heure : 22:00 (par exemple) › Enregistrer.', (st) => { const p = planOf(st, 'Serveurs - Image'); return p.sched.freq === 'daily' && night(p.sched.time); })],
  lesson: () => ['Sauvegarde = serveur plus lent.', 'Serveurs : la nuit.', 'PC : à midi.'],
  flemme: () => 'L’aspirateur le soir.',
});

// ========== 4. La place sur le NAS ==========
const place = bmission({
  id: 'bk-z3-place', zone: 3, n: 4, minutes: 12,
  title: 'Le NAS est plein',
  words: ['retention', 'nas'],
  variant: () => ({ ...v6(), inc: pick([4, 5, 6]) }),
  ticket: (v) => tk(v, CAT, 'NAS plein : sauvegardes en échec', `Le NAS déborde : le plan « Serveurs - Image » garde 365 jours de copies. La complète de SRV-FIC01 fait 412 Go et chaque nuit ajoute environ ${v.inc} Go. Calcule la place pour 30 jours, puis règle la conservation à 30 jours.`, 'Calculer, régler la conservation.', 'Le NAS a de la place.'),
  intro: () => '🧭 La place utilisée ≈ la complète + une incrémentale par jour gardé. 412 Go + 30 × 5 Go = 562 Go. Garder 365 jours sur un NAS de bureau le remplit vite. La conservation est un compromis : assez long pour revenir en arrière, assez court pour tenir sur le stockage (le cloud peut garder plus longtemps).',
  schema: () => flow([['📦', 'Complète', '412 Go'], ['➕', 'Incrémentales', '× jours gardés'], ['💾', 'Total', 'doit tenir']], -1),
  kid: () => 'Ton album photo a 100 pages. Si tu colles 3 photos par jour et que tu ne retires jamais les vieilles, il est plein en un mois.',
  compare: () => [['📒', 'NAS', 'L’album.'], ['📷', 'Incrémentale', 'Les photos du jour.'], ['🗑️', 'Rétention', 'Retirer les plus vieilles.']],
  paths: () => paths('nj', ['💾 Sauvegarde', 'Plans', 'Serveurs - Image', 'Conserver : 30', 'Enregistrer']),
  sim(v, S) { return bkSim(S, { model: bkModel(v, { setup: (m) => { m.backup.plans[1].keep = 365; } }), exs: [{ id: 'q', kind: 'ask', title: '🧮 Le calcul', questions: [{ q: `Place pour 30 jours : 412 Go + 30 × ${v.inc} Go = ? (en Go)`, a: [String(412 + 30 * v.inc), `${412 + 30 * v.inc} Go`, `${412 + 30 * v.inc}go`], ph: 'Go', why: `${412 + 30 * v.inc} Go` }] }] }); },
  objectives: [openNj(), exObj('q', 'Fais le calcul.', (v) => `${412 + 30 * v.inc} Go`), state('Règle la conservation du plan des serveurs à 30 jours.', 'Plans › Serveurs - Image › Conserver : 30 › Enregistrer.', (st) => planOf(st, 'Serveurs - Image').keep === 30)],
  lesson: () => ['Place ≈ complète + incrémentales.', 'Rétention = compromis.', 'Surveiller le NAS.'],
  flemme: () => 'L’album photo plein.',
});

// ========== 5. Avant l'intervention ==========
const avant = bmission({
  id: 'bk-z3-avant', zone: 3, n: 5, minutes: 9,
  title: 'Une copie avant de toucher',
  words: ['imagebk'],
  variant: () => ({ ...v6(), srv: pick(['SRV-FIC01', 'SRV-DC01']) }),
  ticket: (v) => tk(v, CAT, `Mise à niveau de ${v.srv} ce soir`, `Ce soir, tu fais une grosse mise à jour sur ${v.srv}. La dernière sauvegarde date d’hier soir. Avant de commencer, fais une copie toute fraîche.`, 'Sauvegarder maintenant.', 'Une copie d’avant l’intervention existe.'),
  intro: () => '🧭 Règle d’or : avant une grosse intervention (mise à jour majeure, migration, changement de disque), on lance une sauvegarde à la main et on vérifie qu’elle a RÉUSSI. Si ça tourne mal, on revient à l’état d’avant en restaurant cette copie.',
  schema: () => flow([['▶', 'Sauvegarder', 'maintenant'], ['✔', 'Vérifier', 'réussie ?'], ['🔧', 'Intervenir', 'l’esprit tranquille']], -1),
  kid: () => 'Avant de couper les cheveux de ta poupée, tu prends une photo. Si c’est raté, au moins tu sais comment c’était.',
  compare: () => [['📸', 'Sauvegarde avant', 'La photo d’avant.'], ['✂️', 'Intervention', 'La coupe.'], ['⏪', 'Restauration', 'Revenir comme sur la photo.']],
  paths: (v) => paths('nj', [v.srv, 'onglet Sauvegarde', '▶ Sauvegarder maintenant', 'vérifier ✔']),
  sim(v, S) { return bkSim(S, { model: bkModel(v) }); },
  objectives: [openNj(), state((v) => `Lance une sauvegarde de ${v.srv} maintenant : elle doit réussir.`, 'Fiche du serveur › Sauvegarde › ▶ Sauvegarder maintenant.', (st, v) => lastOk(st, v.srv))],
  lesson: () => ['Avant de toucher : sauvegarder.', 'Vérifier qu’elle a réussi.', 'Le filet de sécurité.'],
  flemme: () => 'La photo d’avant la coupe.',
});

// ========== 6. Boss ==========
const boss = bmission({
  id: 'bk-z3-boss', zone: 3, n: 6, minutes: 14, boss: true,
  title: '👑 Le serveur de la compta',
  words: ['imagebk', 'regle321', 'fenetre'],
  variant: v6,
  ticket: () => tk({}, CAT, 'SRV-COMPTA01 arrive en production', `Le nouveau serveur SRV-COMPTA01 part en production demain. Un collègue a commencé : il a créé le plan « Compta - Serveur » (type image) mais en local seulement, à 13:00. Corrige le plan pour qu’il respecte 3-2-1 (NAS ${NAS} + cloud) et tourne la nuit, ajoute-y SRV-COMPTA01, puis lance sa première sauvegarde.`, 'Corriger le plan, l’attribuer, sauvegarder.', 'SRV-COMPTA01 est protégé.'),
  intro: () => '🧭 Boss ! Un plan mal réglé, c’est presque aussi grave que pas de plan : une copie seulement au bureau, et une sauvegarde qui ralentit tout le monde en pleine journée. Corrige, attribue, et vérifie la première sauvegarde.',
  schema: () => flow([['🔀', 'Hybride', 'NAS + cloud'], ['🌙', 'La nuit', ''], ['☑️', 'SRV-COMPTA01', 'coché'], ['▶', 'Première', 'réussie']], -1),
  kid: () => 'Ton copain a commencé à monter la tente, mais à l’envers et sans les sardines. Tu la remets droit, tu plantes les sardines, et tu vérifies qu’elle tient.',
  compare: () => [['⛺', 'Le plan à corriger', 'La tente à l’envers.'], ['📌', '3-2-1', 'Les sardines.'], ['✔', 'La première sauvegarde', 'Vérifier qu’elle tient.']],
  paths: () => paths('nj', ['💾 Sauvegarde', 'Plans', 'Compta - Serveur', 'Hybride + NAS · 22:00 · cocher SRV-COMPTA01', 'Enregistrer', 'SRV-COMPTA01 › ▶ Sauvegarder maintenant']),
  sim(v, S) { return bkSim(S, { model: bkModel(v, { setup: (m) => { newSrv(m, 'SRV-COMPTA01', 'Comptabilité'); m.backup.plans.push({ name: 'Compta - Serveur', type: 'image', include: [], exclude: [], dest: 'local', nas: NAS, sched: { freq: 'daily', time: '13:00', day: 'Dimanche' }, keep: 30, devices: [] }); } }) }); },
  objectives: [openNj(),
    state('Le plan « Compta - Serveur » respecte 3-2-1.', `Destination : Hybride, chemin ${NAS}.`, (st) => { const p = planOf(st, 'Compta - Serveur'); return p.dest === 'hybrid' && /^\\\\nas01\\sauvegardes\\?$/i.test(p.nas); }),
    state('Il tourne la nuit.', 'Heure : 22:00 (entre 20:00 et 06:00).', (st) => night(planOf(st, 'Compta - Serveur').sched.time)),
    state('SRV-COMPTA01 est dans ce plan.', 'Coche SRV-COMPTA01 › Enregistrer.', (st) => planOf(st, 'Compta - Serveur').devices.includes('n1')),
    state('Sa première sauvegarde a réussi.', 'SRV-COMPTA01 › Sauvegarde › ▶ Sauvegarder maintenant.', (st) => lastOk(st, 'SRV-COMPTA01') && devOf(st.B, 'SRV-COMPTA01').backup.plan === 'Compta - Serveur')],
  lesson: () => ['Un plan mal réglé = danger.', '3-2-1 et la nuit.', 'Vérifier la première sauvegarde.'],
  flemme: () => 'La tente remise droit.',
});

export const BK_Z3 = [image, nouveau, nuit, place, avant, boss];
