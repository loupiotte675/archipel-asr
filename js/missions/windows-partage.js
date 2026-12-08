// Île Windows & GPO · Zone 4 · « Un dossier pour le service » : partager un dossier (Partage avancé) et donner les droits NTFS au groupe.
import { mission } from '../engine.js';
import { shareSchema } from '../schema.js';
import { fileServer, effective } from '../sim/fileserver.js';
import { winPC } from '../sim/winpc.js';
import { people } from './common.js';
import { h, pick, rint } from '../ui.js';

const SVCS = [['QUALITE', 'Qualité', 'Qualite'], ['MARKETING', 'Marketing', 'Marketing'], ['ACHATS', 'Achats', 'Achats'], ['JURIDIQUE', 'Juridique', 'Juridique']];
const inh = (who) => ({ who, allow: ['Contrôle total', 'Modification', 'Lecture et exécution', 'Affichage du contenu du dossier', 'Lecture', 'Écriture'], deny: [], inherited: true });
const baseNtfs = () => [inh('Administrateurs'), inh('Système'), { ...inh('CREATEUR PROPRIETAIRE') }];

export default mission({
  id: 'windows-z4-partage',
  island: 'windows', zone: 3, minutes: 9,
  title: 'Un dossier pour le service',
  words: ['partage', 'ntfs', 'droits'],

  variant() {
    const [boss, u] = people(2);
    const [code, name, folder] = pick(SVCS);
    return { boss, u, code, name, folder, group: `GG_${code}`, path: `\\\\SRV-FS01\\${folder}`, ticket: rint(1200, 4800) };
  },
  ticket: (v) => ({
    from: v.boss.full, service: v.name, category: 'Fichiers › Droits d’accès',
    subject: `Dossier partagé pour le service ${v.name}`,
    message: [`Bonjour, le dossier « ${v.folder} » a été créé sur le serveur de fichiers, mais personne ne peut l’ouvrir. Tout le service ${v.name} doit pouvoir y lire ET y enregistrer des fichiers. Les autres services, non. Merci !`, fiche(v)],
    short: `Partager D:\\Partages\\${v.folder}, puis donner « Modification » au groupe ${v.group}.`,
    solved: `Le service ${v.name} peut lire et écrire dans ${v.path}.`,
  }),
  intro: () => '🧭 Deux machines : le serveur de fichiers SRV-FS01 (pour régler), et le PC d’une personne du service (pour tester).',
  schema: (v, st) => shareSchema({
    user: `PC de ${v.u.first}`, group: v.group, folder: v.folder, server: 'SRV-FS01',
    share: st.shareWrite ? { state: 'ok', sub: 'partagé, Modifier ✓' } : st.shared ? { state: 'half', sub: 'partagé, Lecture seule' } : { state: 'bad', sub: 'pas partagé' },
    ntfs: st.ntfsOk ? { state: 'ok', sub: `${v.group} : Modification ✓` } : { state: 'bad', sub: 'groupe absent' },
  }),
  kid: (v) => `Pour atteindre le dossier depuis son PC, ${v.u.first} doit passer deux portes. La 1re, c’est le PARTAGE : la porte d’entrée depuis le réseau. La 2e, c’est la sécurité NTFS : la serrure du dossier lui-même. Si une des deux portes dit « tu peux seulement regarder », alors on peut seulement regarder. C’est toujours la porte la plus stricte qui gagne.`,
  notes: (v) => [
    `Le dossier D:\\Partages\\${v.folder} existe sur SRV-FS01, mais il n’est pas partagé : depuis le réseau, il est invisible.`,
    'Attention au piège : par défaut, un nouveau partage donne seulement « Lecture » à Tout le monde. Il faut au moins « Modifier ».',
    `Ensuite, onglet Sécurité (NTFS) : on donne « Modification » au groupe ${v.group}. Les autres services n’ont pas ce groupe, donc pas d’accès.`,
  ],
  start: () => 'Aller sur le serveur de fichiers →',
  where: () => 'Serveur de fichiers SRV-FS01, puis le PC d’une personne du service',
  memo: (v) => fiche(v),

  sim(v, S) {
    const st = S.st;
    const model = {
      server: 'SRV-FS01', drive: 'D:', root: 'Partages', domain: 'ENTREPRISE',
      folders: [
        { name: 'Compta', shared: true, shareName: 'Compta', share: [{ who: 'Tout le monde', allow: ['Contrôle total', 'Modifier', 'Lecture'], deny: [] }], ntfs: [...baseNtfs(), { who: 'GG_COMPTA', allow: ['Modification', 'Lecture et exécution', 'Affichage du contenu du dossier', 'Lecture', 'Écriture'], deny: [] }], files: ['Factures 2026', 'Bilan 2025.xlsx'] },
        { name: v.folder, shared: false, shareName: '', share: [], ntfs: baseNtfs(), files: [] },
        { name: 'RH', shared: true, shareName: 'RH', share: [{ who: 'Tout le monde', allow: ['Contrôle total', 'Modifier', 'Lecture'], deny: [] }], ntfs: [...baseNtfs(), { who: 'GG_RH', allow: ['Modification', 'Lecture et exécution', 'Affichage du contenu du dossier', 'Lecture', 'Écriture'], deny: [] }], files: ['Contrats', 'Plannings'] },
      ],
      principals: [v.group, 'GG_COMPTA', 'GG_RH', 'Tout le monde', 'Utilisateurs authentifiés', 'Utilisateurs du domaine', 'Administrateurs', 'Admins du domaine'].map((name) => ({ name, kind: 'group' }))
        .concat([{ name: v.u.login, kind: 'user' }, { name: v.boss.login, kind: 'user' }]),
    };
    st.model = model;
    const target = model.folders[1];
    st.target = target;
    const me = [v.u.login, v.group, 'Tout le monde', 'Utilisateurs authentifiés', 'Utilisateurs du domaine'];
    st.me = me;
    const srv = fileServer({ S, model });
    const pc = { host: `PC-${v.code.slice(0, 5)}-${String(rint(1, 9)).padStart(2, '0')}`, user: v.u.login, domain: 'ENTREPRISE', drives: [] };
    const openPath = (path) => {
      const m = /^\\\\([^\\]+)\\([^\\]+)\\?$/.exec(path.trim());
      if (!m || m[1].toLowerCase() !== 'srv-fs01') return { error: 'notfound' };
      const f = model.folders.find((x) => x.shared && x.shareName.toLowerCase() === m[2].toLowerCase());
      if (!f) return { error: 'notfound' };
      const e = effective(f, me);
      if (!e.read) return { error: 'denied' };
      return { files: f.files, writable: e.write };
    };
    const win = winPC({ S, pc, apps: ['explorer', 'cmd'], start: 'explorer', openPath });
    const tabsBar = h('div', { class: 'machines' });
    const wrap = h('div', {}, tabsBar, srv.el, win.el);
    function showMachine(m) {
      srv.el.hidden = m !== 'srv'; win.el.hidden = m !== 'pc';
      tabsBar.replaceChildren(
        h('button', { class: m === 'srv' ? 'on' : '', onclick: () => showMachine('srv') }, '🖥️ Serveur SRV-FS01'),
        h('button', { class: m === 'pc' ? 'on' : '', onclick: () => { showMachine('pc'); win.refresh(); } }, `💻 PC de ${v.u.first}`));
      S.emit('machine', { m });
    }
    showMachine('srv');
    return wrap;
  },
  react(e, v, st, S) {
    const f = st.target;
    const eff = effective(f, st.me);
    st.shared = f.shared && f.shareName.toLowerCase() === v.folder.toLowerCase();
    st.shareWrite = st.shared && eff.shareWrite;
    const g = f.ntfs.find((a) => a.who.toLowerCase() === v.group.toLowerCase());
    st.ntfsOk = !!g && g.allow.includes('Modification');
    const tooWide = f.ntfs.some((a) => /^(tout le monde|utilisateurs du domaine|utilisateurs authentifiés)$/i.test(a.who) && a.allow.some((p) => ['Modification', 'Contrôle total', 'Lecture', 'Lecture et exécution'].includes(p)));
    st.tooWide = tooWide;

    if (e.type === 'fs-select' && e.folder !== f) S.coach(`Ce dossier-là est déjà réglé. C’est « ${v.folder} » qu’il faut partager.`);
    if (e.type === 'fs-select' && e.folder === f && !st.shared) S.coach('C’est le bon dossier. Touche-le encore › Propriétés › onglet « Partage ».');
    if (e.type === 'fs-props' && e.folder === f && e.tab === 'Partage' && !st.shared) S.coach('Clique sur « Partage avancé… ».');
    if (e.type === 'fs-share-adv' && !st.shared) S.coach('Coche « Partager ce dossier ». Le nom du partage se remplit tout seul. Puis regarde les « Autorisations ».');
    if (e.type === 'fs-share-perms-open') S.coach('Par défaut, « Tout le monde » a seulement « Lecture ». Coche « Modifier » dans la colonne Autoriser, puis OK.');
    if (e.type === 'fs-shared' && e.folder === f) {
      if (!st.shared) S.coach(`Le nom du partage doit être « ${v.folder} ».`);
      else if (!st.shareWrite) S.coach('Partagé ✓ mais en LECTURE seule : le service ne pourra pas enregistrer. Rouvre Partage avancé › Autorisations › coche « Modifier ».');
      else S.coach('Partagé ✓ avec « Modifier ». Maintenant, la 2e porte : onglet « Sécurité » › Modifier… › Ajouter le groupe.');
    }
    if (e.type === 'fs-props' && e.tab === 'Sécurité' && e.folder === f && !st.ntfsOk) S.coach(`Regarde : ${v.group} n’est pas dans la liste. Clique sur « Modifier… » pour l’ajouter.`);
    if (e.type === 'fs-sec-edit') S.coach(`« Ajouter… », tape ${v.group}, « Vérifier les noms », OK. Puis coche « Modification » dans Autoriser.`);
    if (e.type === 'fs-add-principal' && /^(tout le monde|utilisateurs)/i.test(e.name)) S.coach(`Attention : « ${e.name} », c’est beaucoup trop de monde ! Le ticket dit : seulement le service. Prends le groupe ${v.group}.`);
    if (e.type === 'fs-ntfs-saved') {
      if (tooWide) S.coach('Il y a un groupe trop large (Tout le monde / Utilisateurs…). Les autres services pourraient entrer. Retire-le (Modifier… › Supprimer).');
      else if (st.ntfsOk) S.coach(`Les deux portes sont ouvertes pour ${v.group} ✓ Passe sur « 💻 PC de ${v.u.first} » pour tester.`);
      else if (g) S.coach(`${v.group} est là, mais il lui faut « Modification » (pas seulement Lecture), pour pouvoir enregistrer.`);
    }
    if (e.type === 'ex-open') {
      if (!e.ok && e.error === 'notfound') S.coach(st.shared ? `Vérifie l’orthographe : ${v.path}` : 'Introuvable : le dossier n’est pas encore partagé. Retourne sur le serveur.');
      if (!e.ok && e.error === 'denied') S.coach('« Accès refusé » : la porte NTFS est fermée pour ce groupe. Retourne sur le serveur, onglet Sécurité.');
      if (e.ok) S.coach('Le dossier s’ouvre ✓ Essaie maintenant d’écrire : « 📁+ Nouveau dossier ».');
    }
    if (e.type === 'ex-write' && !e.ok) S.coach('Accès refusé pour écrire : une des deux portes est en « lecture seule ». Vérifie les autorisations du PARTAGE (Partage avancé › Autorisations › Modifier).');
    if (e.type === 'ex-write' && e.ok) S.coach(`${v.u.first} peut lire et écrire ✓ Et une personne d’un autre service aurait « Accès refusé ».`);
  },
  objectives: [
    {
      text: 'Partage le dossier (Partage avancé).',
      solution: (v) => `Dossier ${v.folder} › Propriétés › Partage › Partage avancé… › coche « Partager ce dossier » › OK.`,
      hints: [(v) => `Touche le dossier « ${v.folder} », puis encore une fois : Propriétés.`, 'Onglet « Partage » › bouton « Partage avancé… » › coche « Partager ce dossier ».'],
      done: (e, v, st) => e.type === 'fs-shared' && st.shared,
    },
    {
      text: 'Autorise « Modifier » dans les autorisations du partage.',
      solution: 'Partage avancé… › Autorisations › Tout le monde › Autoriser « Modifier » › OK › OK.',
      hints: ['Le bouton « Autorisations » est dans la fenêtre « Partage avancé ».', 'Pour « Tout le monde », coche « Modifier » dans la colonne Autoriser.'],
      done: (e, v, st) => e.type === 'fs-shared' && st.shareWrite,
    },
    {
      text: 'Onglet Sécurité : donne « Modification » au groupe du service.',
      solution: (v) => `Propriétés › Sécurité › Modifier… › Ajouter… › ${v.group} › Vérifier les noms › OK › coche Autoriser « Modification » › OK.`,
      hints: ['Onglet « Sécurité », bouton « Modifier… », puis « Ajouter… ».', (v) => `Tape ${v.group}, « Vérifier les noms », OK. Puis coche « Modification ».`],
      done: (e, v, st) => e.type === 'fs-ntfs-saved' && st.ntfsOk && !st.tooWide,
    },
    {
      text: 'Sur le PC : ouvre le dossier partagé et crée un dossier dedans.',
      solution: (v) => `PC de ${v.u.first} › Explorateur › barre d’adresse : ${v.path} › Entrée › « Nouveau dossier ».`,
      hints: [(v) => `Passe sur « 💻 PC de ${v.u.first} » (bouton en haut).`, (v) => `Dans la barre d’adresse de l’Explorateur, tape ${v.path} puis Entrée.`],
      done: (e) => e.type === 'ex-write' && e.ok,
    },
  ],
  quizzes: [
    {
      after: 1,
      q: (v) => `Imagine : le partage dit « Lecture », le NTFS dit « Modification ». Que peut faire ${v.u.first} ?`,
      options: () => [
        { t: 'Seulement lire', ok: true, f: 'Oui ! La porte la plus stricte gagne : ici, c’est le partage, en lecture.' },
        { t: 'Lire et écrire', f: 'Non : la porte du partage ne laisse que regarder. La plus stricte gagne.' },
        { t: 'Rien du tout', f: 'Si, lire est possible : les deux portes laissent au moins regarder.' },
      ],
    },
    {
      after: 3,
      q: (v) => `Pourquoi donner le droit au groupe ${v.group} plutôt qu’à chaque personne ?`,
      options: () => [
        { t: 'Quand quelqu’un arrive ou part, on change juste le groupe, pas le dossier', ok: true, f: 'Exactement. On règle le dossier une fois pour toutes ; ensuite on gère seulement qui est dans le groupe.' },
        { t: 'Parce que Windows refuse les personnes seules', f: 'Windows accepte une personne seule, mais c’est vite ingérable avec 20 dossiers et 50 personnes.' },
        { t: 'Pour que ce soit plus rapide à ouvrir', f: 'La vitesse ne change pas. C’est une question d’organisation.' },
      ],
    },
  ],
  lesson: (v) => [
    'Propriétés › Partage › Partage avancé : « Partager ce dossier », et Autorisations « Modifier » (par défaut : Lecture seule !).',
    `Propriétés › Sécurité › Modifier… › Ajouter ${v.group} › « Modification ».`,
    'Partage + NTFS = deux portes : c’est la plus stricte qui gagne. On teste toujours depuis le PC.',
  ],
  flemme: (v) => `Partage avancé (Modifier) › Sécurité : ${v.group} en Modification › test ${v.path}.`,
});

function fiche(v) {
  return h('div', { class: 'fiche' }, h('b', {}, '📋 Ce qu’il faut faire'),
    [['Dossier', `D:\\Partages\\${v.folder}`], ['Nom du partage', v.folder], ['Groupe du service', v.group], ['Droit voulu', 'lire + écrire'], ['Chemin réseau', v.path]]
      .map(([k, x]) => h('div', {}, h('span', {}, k), h('code', {}, x))));
}
