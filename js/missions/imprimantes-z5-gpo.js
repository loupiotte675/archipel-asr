// Île Imprimantes · Zone 5 · Le déploiement par GPO : (n°1 : l'imprimante pour tout le service, mission existante),
// par utilisateur ou par ordinateur, le ciblage, retirer une vieille imprimante, vérifier sur le PC, et le boss « le 2ᵉ étage n'a rien ».
import { mission } from '../engine.js';
import { exercises } from '../sim/exercises.js';
import { baseDirectory } from '../sim/aduc.js';
import { gpmc, appliedGpos, GPO_DEFAULTS } from '../sim/gpmc.js';
import { PATHS, openObj, deskCoach, viaOk } from './common.js';
import { machines } from './telephonie-common.js';
import { h, plVariant, plDevices, plDesk, openPrinters, openPs, openCmd, flow, exObj } from './imprimantes-common.js';

const low = (s) => String(s || '').trim().toLowerCase().replace(/\\+$/, '');
const SRV = 'SRV-PRINT01';
const P = (share) => `\\\\${SRV}\\${share}`;
const openGpmc = () => openObj('gpmc', '« Gestion de stratégie de groupe »', PATHS.gpmc);
const gpo = (id, name, ou, printers = [], o = {}) => ({ id, name, links: [{ ou, enabled: true }], user: { drives: [], printers }, computer: {}, ...o });
const pr = (share, o = {}) => ({ action: 'Mettre à jour', path: P(share), default: false, ...o });
const NAMES = { gpmc: '« Gestion de stratégie de groupe »', cmd: 'l’invite de commandes', ps: 'Windows PowerShell', printers: '« Périphériques et imprimantes »' };
const coachAll = (e, v, st, S, keys) => deskCoach(e, v, st, S, Object.fromEntries(keys.map((k) => [k, NAMES[k]])));

// Le monde des GPO : l'annuaire, les GPO, le serveur SRV-DC01 (console GPO) et le PC de l'utilisateur (gpupdate, gpresult, imprimantes).
// o = { groups: [{ id, name }], memberOf: [ids], gpos: (dir) => [...], shares: { share: devKey }, have: [shares déjà là], server: true }
function gpWorld(v, S, o) {
  const st = S.st;
  const other = v.svcs[1];
  const dir = baseDirectory({ services: [{ code: v.code, name: v.svcName }, { code: other[1], name: other[0] }], groups: [{ id: 'gg', name: `GG_${v.code}` }, { id: 'gg2', name: `GG_${other[1]}` }, ...(o.groups || [])],
    users: [{ id: 'u', parent: `ou-${v.code}`, first: v.u.first, last: v.u.last, login: v.u.login, memberOf: ['gg', ...(o.memberOf || [])] }, { id: 'u2', parent: `ou-${other[1]}`, first: v.u2.first, last: v.u2.last, login: v.u2.login, memberOf: ['gg2'] }] });
  const gpos = [...GPO_DEFAULTS(dir), ...o.gpos(dir)];
  st.dir = dir; st.gpos = gpos;
  const devs = structuredClone(v.devs);
  const shareRow = (share, def) => { const d = devs[o.shares[share]]; return { name: P(share), dev: d.id, server: SRV, port: { name: P(share), type: 'share' }, driver: d.driver, default: !!def, prefs: { duplex: 'long', color: 'bw', tray: 'auto', code: '' }, queue: [], gpo: true }; };
  const D = plDesk({ S, v, devs, printers: (o.have || []).map((s) => shareRow(s)), label: `💻 PC de ${v.u.first}`, pcMod: (pc) => { pc.user = v.u.login; pc.drivers = [...new Set(Object.values(devs).map((d) => d.driver))]; }, world: (w) => { w.servers = { [SRV]: { reach: true } }; } });
  const u = () => dir.nodes.find((n) => n.id === 'u');
  const groups = () => ['Utilisateurs du domaine', ...(u().memberOf || []).map((id) => dir.nodes.find((n) => n.id === id)?.name)].filter(Boolean);
  const applied = () => appliedGpos(dir, gpos, u().parent, { names: [v.u.login, u().name, ...groups()] });
  const base = D.world.cmds;
  D.world.cmds = async (line, l, io, fromPs) => {
    if (/^gpupdate\b/.test(l)) {
      io.print('Mise à jour de la stratégie...\n\n'); await io.wait(1300);
      const got = [], bad = [], gone = [];
      for (const g of applied()) for (const p of g.user.printers || []) {
        if (p.target && !groups().some((x) => low(x) === low(p.target))) continue;
        const share = Object.keys(o.shares).find((s) => low(P(s)) === low(p.path));
        if (p.action === 'Supprimer') { const had = D.pc.printers.find((x) => low(x.name) === low(p.path)); if (had) { D.pc.printers = D.pc.printers.filter((x) => x !== had); gone.push(had.name); } continue; }
        if (!share) { bad.push(p.path); continue; }
        let row = D.pc.printers.find((x) => low(x.name) === low(P(share)));
        if (!row) { row = shareRow(share); D.pc.printers.push(row); }
        if (p.default) D.pc.printers.forEach((x) => { x.default = x === row; });
        got.push(row.name);
      }
      io.print('La mise à jour de la stratégie d’ordinateur s’est terminée sans erreur.\n\nLa mise à jour de la stratégie utilisateur s’est terminée sans erreur.\n');
      if (bad.length) io.print(`\nAvertissement : impossible de se connecter à l’imprimante ${bad[0]}.\n`);
      D.pl.refresh(); st.lastGot = got;
      S.emit('gpupdate', { force: /\/force/.test(l), printers: got, bad, gone, applied: applied().map((g) => g.name) });
      return true;
    }
    if (/^gpresult\b/.test(l)) {
      if (!/\/r\b/.test(l)) { io.print('Pour un résumé, tape : gpresult /r\n'); return true; }
      await io.wait(600);
      const ou = dir.nodes.find((n) => n.id === u().parent);
      io.print(`\nDonnées RSOP pour ENTREPRISE\\${v.u.login} sur ${v.host} : mode journalisation\n\nPARAMÈTRES ORDINATEUR\n---------------------\n    Objets Stratégie de groupe appliqués\n    -------------------------------------\n        Default Domain Policy\n\nPARAMÈTRES UTILISATEUR\n----------------------\n    CN=${u().name},OU=${ou.name},OU=Utilisateurs,OU=Entreprise,DC=entreprise,DC=local\n\n    Objets Stratégie de groupe appliqués\n    -------------------------------------\n${applied().map((g) => `        ${g.name}\n`).join('')}\n    L’utilisateur est membre des groupes de sécurité suivants\n    ----------------------------------------------------------\n${groups().map((x) => `        ${x}\n`).join('')}\n`);
      S.emit('gpresult', { applied: applied().map((g) => g.name) });
      return true;
    }
    return base(line, l, io, fromPs);
  };
  if (o.server === false) return D.el;
  const srv = gpmc({ S, dir, gpos, open: ['co', 'co-users'], desk: {} });
  return machines(S, [{ id: 'srv', label: '🖥️ Serveur SRV-DC01', el: srv.el }, { id: 'pc', label: `💻 PC de ${v.u.first}`, el: D.el }], 'srv').el;
}
const variant = (extra) => () => { const v = plVariant(); v.devs = plDevices(v, { office: 'p3145', copier: 'ta2553', hp: 'm404' }); return extra ? extra(v) : v; };
const gpupObj = (text, ok) => ({ type: 'cmd', text, solution: 'Sur le PC : invite de commandes › gpupdate /force.', hints: ['L’onglet du PC, puis l’invite de commandes.', 'gpupdate /force'], done: (e, v, st) => e.type === 'gpupdate' && ok(e, v, st) });
const W2 = (v) => `Serveur SRV-DC01, puis le PC de ${v.u.first}`;

// ========== 2. Par utilisateur ou par ordinateur ? ==========
const quoi = mission({
  id: 'imprimantes-z5-quoi', island: 'imprimantes', zone: 5, n: 2, minutes: 10,
  title: 'Le badge ou la clé du bureau ?',
  words: ['gpoimp', 'configordi'],
  variant: variant((v) => { v.g = `Imprimantes - ${v.svcName}`; return v; }),
  ticket: (v) => ({ from: 'Sam Durand (ton chef d’équipe)', service: 'Support informatique', host: v.host, category: 'Formation', subject: 'Utilisateur ou ordinateur ?', message: `Sur le PC ${v.host}, tape gpresult /r : quelle GPO donne ses imprimantes à ${v.u.first} ? Puis range mes exemples.`, short: 'gpresult /r, puis trier : utilisateur ou ordinateur ?', solved: 'Tu sais choisir entre utilisateur et ordinateur.' }),
  intro: () => '🧭 Une GPO a deux moitiés. CONFIGURATION UTILISATEUR : suit la PERSONNE, sur n’importe quel PC (son imprimante de service). CONFIGURATION ORDINATEUR : reste sur le PC, pour quiconque s’y connecte (le PC de l’accueil, une salle de réunion).',
  schema: () => flow([['🪪', 'Utilisateur', 'suit la personne'], ['🔑', 'Ordinateur', 'reste dans la pièce']], 0),
  kid: () => 'Une GPO peut donner une imprimante à une personne ou à un PC. Côté utilisateur, l’imprimante suit la personne sur tous les PC. Côté ordinateur, elle reste sur ce PC, quelle que soit la personne connectée. Pour une salle partagée, on choisit l’ordinateur.',
  compare: () => [
    ['👤', 'Configuration utilisateur', 'L’imprimante suit la personne.'],
    ['💻', 'Configuration ordinateur', 'L’imprimante reste sur le PC : accueil, salle de réunion.'],
    ['👥', 'Les deux à la fois', 'Certaines équipes demandent les deux cases. Suis la consigne de ton équipe : le risque, ce sont des imprimantes en double.'],
  ],
  paths: () => [PATHS.cmd],
  notes: () => ['gpresult /r : PARAMÈTRES UTILISATEUR › Objets Stratégie de groupe appliqués.'],
  start: () => 'Aller au PC →',
  where: (v) => `Le PC de ${v.u.first}`,
  state: () => ({}),
  sim(v, S) {
    const el = gpWorld(v, S, { server: false, shares: { [`IMP-${v.code}-1`]: 'office' }, gpos: () => [gpo('gimp', v.g, `ou-${v.code}`, [pr(`IMP-${v.code}-1`, { default: true })])], have: [`IMP-${v.code}-1`] });
    return h('div', {}, el, exercises(S, [
      { id: 'ask', kind: 'ask', title: '🪪 gpresult', questions: [{ q: 'La GPO qui donne ses imprimantes :', a: [v.g], ph: 'Imprimantes - …', why: 'PARAMÈTRES UTILISATEUR › Objets Stratégie de groupe appliqués.' }] },
      { id: 'sort', kind: 'sort', title: '🪪 ou 🔑 ?', cats: [{ id: 'u', label: '🪪 Utilisateur' }, { id: 'c', label: '🔑 Ordinateur' }], items: [
        { t: 'L’imprimante du service Compta, pour les comptables', cat: 'u', why: 'Elle suit les comptables partout.' }, { t: 'Le PC de l’accueil, où plusieurs personnes se connectent', cat: 'c', why: 'Elle reste sur ce PC.' },
        { t: 'Une commerciale qui change de bureau chaque jour', cat: 'u', why: 'Son imprimante la suit.' }, { t: 'La salle de réunion du 2ᵉ étage', cat: 'c', why: 'L’imprimante de la salle, pour tous.' },
        { t: 'Le PC de formation des stagiaires', cat: 'c', why: 'Le même pour tous ceux qui s’y connectent.' }] }]).el);
  },
  react(e, v, st, S) {
    if (coachAll(e, v, st, S, ['cmd'])) return;
    if (e.type === 'app-open' && e.id === 'cmd') S.coach('Tape gpresult /r puis Entrée.');
    if (e.type === 'gpresult') S.coach('Regarde la partie PARAMÈTRES UTILISATEUR : les GPO appliquées.');
  },
  objectives: [openCmd(), { type: 'cmd', text: 'Tape gpresult /r.', solution: 'gpresult /r', hints: ['Dans l’invite de commandes.', 'gpresult /r'], done: (e) => e.type === 'gpresult' }, exObj('ask', 'Note la GPO des imprimantes.', (v) => v.g), exObj('sort', 'Range : utilisateur ou ordinateur ?', 'La personne = utilisateur ; la pièce/le PC partagé = ordinateur.')],
  lesson: () => ['Utilisateur : suit la personne.', 'Ordinateur : reste sur le PC (accueil, salle de réunion).'],
  flemme: () => 'Suit la personne = utilisateur ; reste sur le PC = ordinateur.',
});

// ========== 3. Le ciblage ==========
const ciblage = mission({
  id: 'imprimantes-z5-ciblage', island: 'imprimantes', zone: 5, n: 3, minutes: 14,
  title: 'Une GPO, une imprimante par étage',
  words: ['ciblage', 'gpoimp'],
  variant: variant(),
  ticket: (v) => ({ from: 'Sam Durand (ton chef d’équipe)', service: 'Support informatique', host: v.host, category: 'Imprimantes › GPO', subject: 'L’imprimante du 2ᵉ étage', message: `La GPO « Imprimantes - Étages » donne déjà IMP-ETAGE1 au groupe GG_ETAGE1 (ciblage). Ajoute ${P('IMP-ETAGE2')}, ciblée sur GG_ETAGE2. Puis vérifie sur le PC de ${v.u.first} (2ᵉ étage).`, short: 'Nouvelle imprimante partagée avec ciblage GG_ETAGE2, puis gpupdate sur le PC.', solved: 'Chaque étage reçoit son imprimante, avec une seule GPO.' }),
  intro: () => '🧭 Le CIBLAGE AU NIVEAU DE L’ÉLÉMENT (onglet « Commun » d’une préférence) : « cette imprimante, seulement pour les membres de tel groupe ». Une seule GPO pour tout le monde, mais chacun reçoit la sienne.',
  schema: () => flow([['📜', 'Une GPO', 'Étages'], ['1️⃣', 'IMP-ETAGE1', '→ GG_ETAGE1'], ['2️⃣', 'IMP-ETAGE2', '→ GG_ETAGE2']], 2),
  kid: () => 'Le ciblage ajoute une condition à un élément d’une GPO. Une seule GPO peut ainsi contenir toutes les imprimantes, et chaque personne ne reçoit que celle de son étage. Sans ciblage, tout le monde reçoit tout.',
  compare: () => [
    ['🎯', 'Ciblage au niveau de l’élément', 'Onglet « Commun » de l’élément. Condition fréquente : être membre d’un groupe.'],
  ],
  paths: () => [PATHS.gpmc],
  notes: () => ['GPO › Modifier… › Configuration utilisateur › Préférences › Paramètres du Panneau de configuration › Imprimantes › Nouveau › Imprimante partagée › onglet Commun.'],
  start: () => 'Aller sur le serveur →',
  where: W2,
  state: () => ({}),
  sim(v, S) {
    return gpWorld(v, S, { groups: [{ id: 'e1', name: 'GG_ETAGE1' }, { id: 'e2', name: 'GG_ETAGE2' }], memberOf: ['e2'], shares: { 'IMP-ETAGE1': 'hp', 'IMP-ETAGE2': 'office' },
      gpos: () => [gpo('get', 'Imprimantes - Étages', 'co-users', [pr('IMP-ETAGE1', { target: 'GG_ETAGE1' })])] });
  },
  react(e, v, st, S) {
    if (coachAll(e, v, st, S, ['gpmc', 'cmd', 'printers'])) return;
    if (e.type === 'gp-edit') S.coach('Configuration utilisateur › Préférences › Paramètres du Panneau de configuration › Imprimantes. Regarde IMP-ETAGE1, puis touche encore « Imprimantes » › Nouveau › Imprimante partagée.');
    if (e.type === 'gpe-new-printer' && !e.edit) S.coach(`Chemin : ${P('IMP-ETAGE2')}. Puis l’onglet « Commun » : coche le ciblage, groupe GG_ETAGE2.`);
    if (e.type === 'gp-printer-saved') { const p = e.printer; S.coach(low(p.path) !== low(P('IMP-ETAGE2')) ? `Le chemin doit être ${P('IMP-ETAGE2')}.` : !p.target ? 'Sans ciblage, TOUT le monde la recevrait ! Rouvre-la › onglet Commun.' : low(p.target) !== 'gg_etage2' ? 'Mauvais groupe : GG_ETAGE2.' : `Prête ✓ Passe sur le PC de ${v.u.first} : gpupdate /force.`); }
    if (e.type === 'gpupdate') S.coach(e.printers.some((x) => /ETAGE2/i.test(x)) && !e.printers.some((x) => /ETAGE1/i.test(x)) ? 'IMP-ETAGE2 arrive, et pas IMP-ETAGE1 ✓ Le ciblage marche. Vérifie dans Périphériques et imprimantes.' : 'Pas encore la bonne imprimante : vérifie la GPO.');
  },
  objectives: [openGpmc(),
    { text: 'Ajoute IMP-ETAGE2 dans la GPO, ciblée sur GG_ETAGE2.', solution: `Imprimantes - Étages › Modifier… › … › Imprimantes › Nouveau › Imprimante partagée › ${P('IMP-ETAGE2')} › Commun › Ciblage ✓ GG_ETAGE2 › OK.`, hints: ['La GPO est liée à « Utilisateurs ». Touche-la deux fois › Modifier…', 'Onglet « Commun » : coche le ciblage, tape GG_ETAGE2.'], done: (e) => e.type === 'gp-printer-saved' && low(e.printer.path) === low(P('IMP-ETAGE2')) && low(e.printer.target) === 'gg_etage2' && e.printer.action !== 'Supprimer' },
    gpupObj('Sur le PC : applique les GPO.', (e) => e.printers.some((x) => /ETAGE2/i.test(x))), openPrinters()],
  lesson: () => ['Ciblage (onglet Commun) : un élément pour un groupe.', 'Une GPO pour tous, chacun reçoit la sienne.'],
  flemme: () => 'Commun › Ciblage › groupe.',
});

// ========== 4. Retirer une vieille imprimante ==========
const retirer = mission({
  id: 'imprimantes-z5-retirer', island: 'imprimantes', zone: 5, n: 4, minutes: 12,
  title: 'Retirer la vieille imprimante',
  words: ['gpoimp'],
  variant: variant((v) => { v.g = `Imprimantes - ${v.svcName}`; v.old = `IMP-${v.code}-OLD`; v.cur = `IMP-${v.code}-1`; return v; }),
  ticket: (v) => ({ from: `Responsable ${v.svcName}`, service: v.svcName, host: v.host, category: 'Imprimantes › GPO', subject: 'L’ancienne imprimante est partie', message: `L’ancienne ${v.old} est partie à la casse, mais elle apparaît encore sur tous nos PC et les gens impriment dedans pour rien !`, short: 'Dans la GPO, passer l’élément de l’ancienne imprimante en action « Supprimer », puis gpupdate.', solved: 'L’ancienne imprimante disparaît des PC.' }),
  intro: () => '🧭 Effacer l’élément de la GPO NE retire PAS l’imprimante des PC (elle reste installée). Pour la retirer : on garde l’élément, mais on passe son ACTION sur « SUPPRIMER ». Au prochain gpupdate, les PC l’enlèvent.',
  schema: () => flow([['📜', 'GPO', 'action Supprimer'], ['💻', 'PC', 'gpupdate'], ['🗑️', 'Imprimante', 'retirée']], 1),
  kid: () => 'Effacer une imprimante d’une GPO ne l’enlève pas des PC qui l’ont déjà reçue. Il faut régler l’action sur « Supprimer » : au passage suivant, chaque PC retire l’imprimante. On enlève l’élément de la GPO plus tard, quand tous les PC sont passés.',
  compare: () => [
    ['🗑️', 'Action « Supprimer »', 'Retire l’imprimante des PC à la prochaine lecture de la GPO.'],
    ['⚠️', 'Effacer l’élément', 'L’imprimante reste sur les PC, et rien ne la gère plus.'],
  ],
  paths: () => [PATHS.gpmc],
  notes: () => ['GPO › Modifier… › … › Imprimantes › l’élément (deux fois) › Propriétés › Action : Supprimer.'],
  start: () => 'Aller sur le serveur →',
  where: W2,
  state: () => ({}),
  sim(v, S) { return gpWorld(v, S, { shares: { [v.old]: 'hp', [v.cur]: 'office' }, gpos: () => [gpo('gimp', v.g, `ou-${v.code}`, [pr(v.cur, { default: true }), pr(v.old)])], have: [v.cur, v.old] }); },
  react(e, v, st, S) {
    if (coachAll(e, v, st, S, ['gpmc', 'cmd'])) return;
    if (e.type === 'gp-edit') S.coach(`… › Imprimantes : touche ${v.old} deux fois › Propriétés › Action : Supprimer.`);
    if (e.type === 'gp-printer-deleted') S.coach('Tu as effacé l’élément : les PC ne seront pas prévenus, l’imprimante restera chez eux ! Recrée-le (Nouveau › Imprimante partagée) avec l’action « Supprimer ».');
    if (e.type === 'gp-printer-saved' && low(e.printer.path) === low(P(v.old))) S.coach(e.printer.action === 'Supprimer' ? `Action Supprimer ✓ Sur le PC de ${v.u.first} : gpupdate /force.` : 'L’action doit être « Supprimer ».');
    if (e.type === 'gpupdate') S.coach(e.gone.some((x) => low(x) === low(P(v.old))) ? 'L’ancienne imprimante a disparu du PC ✓' : 'Elle est encore là : vérifie l’action dans la GPO.');
  },
  objectives: [openGpmc(),
    { text: 'Passe l’ancienne imprimante en action « Supprimer ».', solution: (v) => `${v.g} › Modifier… › … › Imprimantes › ${v.old} › Propriétés › Action : Supprimer › OK.`, hints: ['La GPO est liée à l’OU du service : touche-la deux fois › Modifier…', 'L’élément de l’ancienne imprimante › Propriétés › Action.'], done: (e, v) => e.type === 'gp-printer-saved' && low(e.printer.path) === low(P(v.old)) && e.printer.action === 'Supprimer' },
    gpupObj('Sur le PC : applique les GPO.', (e, v) => e.gone.some((x) => low(x) === low(P(v.old))))],
  lesson: () => ['Action « Supprimer » : les PC retirent l’imprimante.', 'Effacer l’élément ne la retire pas.'],
  flemme: () => 'Action : Supprimer, puis gpupdate.',
});

// ========== 5. Vérifier sur le PC ==========
const verifier = mission({
  id: 'imprimantes-z5-verifier', island: 'imprimantes', zone: 5, n: 5, minutes: 10,
  title: 'Vérifier sur le PC',
  words: ['gpupdate', 'gpresult'],
  variant: variant((v) => { v.g = `Imprimantes - ${v.svcName}`; v.cur = `IMP-${v.code}-1`; return v; }),
  ticket: (v) => ({ from: v.u.full, service: v.svcName, host: v.host, category: 'Impression', subject: 'Je n’ai pas l’imprimante', message: `Mon collègue a reçu la nouvelle imprimante ${v.cur}, moi non. (Mon PC est resté allumé tout le week-end.)`, short: 'gpupdate /force, gpresult /r, puis Get-Printer.', solved: 'L’imprimante est arrivée.' }),
  intro: () => '🧭 Un PC relit les GPO à l’ouverture de session et toutes les 90 minutes environ. Pour ne pas attendre : GPUPDATE /FORCE. Puis on vérifie : GPRESULT /R (la GPO est appliquée ?) et GET-PRINTER (l’imprimante est là ?).',
  schema: () => flow([['🔄', 'gpupdate /force', 'relire'], ['📋', 'gpresult /r', 'la GPO ?'], ['🖨️', 'Get-Printer', 'l’imprimante ?']], 2),
  kid: () => 'Après avoir modifié une GPO, on vérifie sur un PC. gpupdate relit les règles, gpresult montre celles qui sont appliquées, Get-Printer montre les imprimantes installées. Sans cette vérification, on découvre l’erreur avec les appels du lendemain.',
  compare: () => [
    ['🔄', 'gpupdate /force', 'Relire toutes les GPO maintenant.'],
    ['📋', 'gpresult /r', 'La liste des GPO appliquées ou refusées.'],
    ['🖨️', 'Get-Printer', 'Les imprimantes vraiment installées (PowerShell).'],
  ],
  paths: () => [PATHS.cmd, PATHS.ps],
  notes: () => ['gpupdate /force, puis gpresult /r dans l’invite de commandes.', 'Get-Printer dans PowerShell.'],
  start: () => 'Aller au PC →',
  where: (v) => `Le PC de ${v.u.first}`,
  state: () => ({}),
  sim(v, S) { return gpWorld(v, S, { server: false, shares: { [v.cur]: 'office' }, gpos: () => [gpo('gimp', v.g, `ou-${v.code}`, [pr(v.cur, { default: true })])] }); },
  react(e, v, st, S) {
    if (coachAll(e, v, st, S, ['cmd', 'ps'])) return;
    if (e.type === 'gpupdate') S.coach('Relu ✓ Maintenant gpresult /r : la GPO est-elle dans la liste ?');
    if (e.type === 'gpresult') S.coach('Dernière preuve : PowerShell › Get-Printer.');
    if (e.type === 'ps-printer' && e.cmd === 'get-printer') S.coach('Elle est là ✓');
  },
  objectives: [openCmd(), gpupObj('Force la relecture des GPO.', (e, v) => e.printers.some((x) => low(x) === low(P(v.cur)))),
    { type: 'cmd', text: 'Vérifie les GPO appliquées.', solution: 'gpresult /r', hints: ['Toujours dans l’invite de commandes.', 'gpresult /r'], done: (e) => e.type === 'gpresult' },
    openPs(), { text: 'Liste les imprimantes du PC.', solution: 'Get-Printer', hints: ['Dans PowerShell.', 'Get-Printer'], done: (e) => e.type === 'ps-printer' && e.cmd === 'get-printer' }],
  lesson: () => ['gpupdate /force : relire tout de suite.', 'gpresult /r : les GPO appliquées.', 'Get-Printer : les imprimantes là.'],
  flemme: () => 'gpupdate /force › gpresult /r › Get-Printer.',
});

// ========== 6. 👑 Le 2ᵉ étage n'a rien ==========
const boss = mission({
  id: 'imprimantes-z5-boss', island: 'imprimantes', zone: 5, n: 6, minutes: 16, boss: true,
  title: 'Le service n’a rien reçu',
  words: ['gpoimp', 'filtragesecu', 'unc'],
  variant: variant((v) => { v.g = `Imprimantes - ${v.svcName}`; v.cur = `IMP-${v.code}-1`; v.typo = `\\\\SRV-PRINT1\\IMP-${v.code}-1`; return v; }),
  ticket: (v) => ({ from: `Responsable ${v.svcName}`, service: v.svcName, host: v.host, category: 'Impression', subject: 'Personne n’a l’imprimante', message: `Un collègue a créé la GPO « ${v.g} » pour nous donner ${P(v.cur)}… Personne du service ${v.svcName} ne l’a reçue. Il a dû se tromper quelque part (ou à plusieurs endroits !).`, short: 'Trouver les 3 erreurs de la GPO (lien, chemin, filtrage), corriger, gpupdate.', solved: 'Tout le service reçoit l’imprimante.' }),
  intro: () => '🧭 Une GPO qui ne s’applique pas, on vérifie dans l’ordre : 1) elle est LIÉE à la bonne OU ? 2) le CHEMIN de l’imprimante est exact ? 3) le FILTRAGE DE SÉCURITÉ contient bien les utilisateurs ?',
  schema: (v, st) => flow([['🔗', 'Lien', st.l ? '✓' : '?'], ['🛣️', 'Chemin', st.p ? '✓' : '?'], ['🛡️', 'Filtrage', st.f ? '✓' : '?'], ['💻', 'PC', st.ok ? '✓' : '']], [st.l, st.p, st.f, st.ok].filter(Boolean).length),
  kid: () => 'Si tout un service n’a pas reçu l’imprimante, trois points sont à vérifier : la GPO est-elle liée à la bonne OU, le chemin est-il exact, le groupe est-il autorisé à la recevoir ? On corrige, puis on vérifie sur un PC.',
  compare: () => [
    ['🔗', 'Lien', 'La GPO est-elle liée à l’OU du service, et le lien est-il activé ?'],
    ['📮', 'Chemin', '\\\\serveur\\partage : le nom est-il exact ?'],
    ['🛡️', 'Filtrage', 'Le groupe du service est-il autorisé ?'],
  ],
  paths: () => [PATHS.gpmc],
  notes: () => ['GPO › onglet Étendue : les liens et le filtrage de sécurité.', 'Onglet Paramètres : le chemin.'],
  start: () => 'Aller sur le serveur →',
  where: W2,
  state: () => ({}),
  sim(v, S) {
    const other = v.svcs[1][1];
    return gpWorld(v, S, { shares: { [v.cur]: 'office' }, gpos: () => [gpo('gimp', v.g, `ou-${other}`, [{ action: 'Mettre à jour', path: v.typo, default: true }], { filter: [`GG_${other}`] })] });
  },
  react(e, v, st, S) {
    if (coachAll(e, v, st, S, ['gpmc', 'cmd'])) return;
    const g = st.gpos.find((x) => x.id === 'gimp');
    st.l = g.links.some((l) => l.ou === `ou-${v.code}` && l.enabled);
    st.p = g.user.printers.some((p) => low(p.path) === low(P(v.cur)) && p.action !== 'Supprimer');
    st.f = (g.filter || ['Utilisateurs authentifiés']).some((x) => ['utilisateurs authentifiés', `gg_${v.code}`.toLowerCase()].includes(x.toLowerCase()));
    if (e.type === 'gp-linked') S.coach(st.l ? 'Liée à l’OU du service ✓ (tu peux supprimer le lien vers l’autre service).' : 'Ce n’est pas l’OU du service.');
    if (e.type === 'gp-printer-saved') S.coach(st.p ? 'Chemin corrigé ✓' : `Relis le chemin : ${P(v.cur)}.`);
    if (e.type === 'gp-filter') S.coach(st.f ? 'Le filtrage contient le service ✓' : `Le filtrage doit contenir GG_${v.code} (ou « Utilisateurs authentifiés »).`);
    if (e.type === 'gpupdate') { st.ok = e.printers.some((x) => low(x) === low(P(v.cur))); S.coach(st.ok ? 'L’imprimante est arrivée ✓' : !st.l ? 'Rien : la GPO n’est toujours pas liée à l’OU du service.' : !st.f ? 'Rien : le filtrage de sécurité exclut le service.' : !st.p ? `Le PC n’a pas trouvé ${e.bad[0] || 'l’imprimante'} : le chemin est faux.` : 'Rien…'); }
  },
  objectives: [openGpmc(),
    { text: 'Lie la GPO à l’OU du service.', solution: (v) => `OU ${v.svcName} (deux fois) › Lier un objet de stratégie de groupe existant… › ${v.g} › OK.`, hints: ['Onglet Étendue de la GPO : où est-elle liée ?', 'Sur l’OU du service : « Lier un objet de stratégie de groupe existant… ».'], done: (e, v, st) => e.type === 'gp-linked' && st.l },
    { text: 'Corrige le chemin de l’imprimante.', solution: (v) => `Modifier… › … › Imprimantes › l’élément › Propriétés › ${P(v.cur)}.`, hints: ['Onglet Paramètres de la GPO : lis le chemin lettre par lettre.', (v) => `Le serveur s’appelle ${SRV}.`], done: (e, v, st) => e.type === 'gp-printer-saved' && st.p },
    { text: 'Corrige le filtrage de sécurité.', solution: (v) => `GPO › Étendue › Filtrage de sécurité › Ajouter… › GG_${v.code}.`, hints: ['Onglet Étendue, en bas : Filtrage de sécurité.', (v) => `Il contient GG d’un autre service. Ajoute GG_${v.code}.`], done: (e, v, st) => e.type === 'gp-filter' && st.f },
    gpupObj('Sur le PC : gpupdate /force, l’imprimante doit arriver.', (e, v) => e.printers.some((x) => low(x) === low(P(v.cur))))],
  lesson: () => ['GPO qui ne s’applique pas : lien, chemin, filtrage.', 'Puis gpupdate /force pour vérifier.'],
  flemme: () => 'Lien › chemin › filtrage › gpupdate.',
});

export const IMPR_Z5 = [quoi, ciblage, retirer, verifier, boss];
