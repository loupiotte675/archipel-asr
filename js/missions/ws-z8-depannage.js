// Île Windows Server · Zone 8 · Dépannage : l'étendue DHCP pleine (APIPA), l'enregistrement DNS en double, l'annuaire
// arrêté (NTDS), le quota plein, l'horloge qui bloque Kerberos, et le boss « le lundi noir ».
import { pick, rint, flow, exObj, wmission, wsWorld, wsSim, openTool, openPs, act, look, ran, tk, paths, psPaths, scope, findScope, findZone, scopeSize, scopeUsed, fillLeases, rec, resolve, DOM } from './ws-common.js';

const CAT = 'Dépannage';
const low = (t) => String(t || '').toLowerCase();
// Une étendue LAN pleine à craquer (100 baux pour 100 adresses).
function fullWorld(v, o = {}) {
  const { E, W } = wsWorld(v, { roles: ['ad-ds', 'dns', 'fs', 'dhcp'], ...o });
  W.dhcp.installed = true; W.dhcp.authorized = true;
  const s = scope({ name: 'LAN-Siege', start: '192.168.10.100', end: '192.168.10.199' }); s.opts = { 3: W.gw, 6: [W.ip], 15: DOM };
  fillLeases(s, 100); W.dhcp.scopes.push(s);
  return { E, W };
}
const scopeOk = (st) => { const s = findScope(st.W, '192.168.10.0'); return !!s && scopeSize(s) > scopeUsed(s) && s.end === '192.168.10.220'; };
// Un doublon : srv-app01 a deux adresses, la bonne et une faute de frappe.
const dupWorld = (W, good, bad) => { const z = findZone(W, DOM); z.recs = z.recs.filter((r) => r.name !== 'srv-app01'); z.recs.push(rec('srv-app01', 'A', good), rec('srv-app01', 'A', bad)); };
const dnsOk = (st, good) => { const z = findZone(st.W, DOM); const a = z.recs.filter((r) => r.name === 'srv-app01' && r.type === 'A'); return a.length === 1 && a[0].data === good; };

// ========== 1. Étendue pleine ==========
const full = wmission({
  id: 'ws-z8-full', zone: 8, n: 1, minutes: 13,
  title: 'Plus une seule adresse',
  words: ['apipa', 'etendue'],
  ticket: (v) => tk(v, CAT, 'Les nouveaux PC n’ont pas de réseau', 'Ce matin, les PC des stagiaires affichent une adresse en 169.254.x.x et n’ont accès à rien. Les autres marchent. Trouve pourquoi. (Les adresses de 192.168.10.200 à 192.168.10.220 sont libres, aucun appareil ne les utilise.)', 'Agrandir l’étendue.', 'Tout le monde a une adresse.'),
  intro: () => '🧭 Une adresse 169.254.x.x (APIPA) = le PC n’a reçu AUCUNE réponse du DHCP. Si les autres PC marchent, le DHCP vit… mais son étendue est peut-être PLEINE. Regarde l’utilisation de l’étendue (console DHCP, ou Get-DhcpServerv4ScopeStatistics). Solutions : agrandir la plage (Propriétés, ou Set-DhcpServerv4Scope -ScopeId … -EndRange …), ou raccourcir la durée du bail.',
  schema: () => flow([['💻', '169.254.x.x', 'pas de réponse'], ['🎫', 'Étendue', '100 / 100'], ['📏', 'Agrandir', '.200 → .220']], 1),
  kid: () => 'Un nouveau PC reçoit une adresse en 169.254 : aucun serveur DHCP ne lui a répondu. Les autres marchent, donc le service tourne. L’étendue est sans doute pleine. On regarde son taux d’utilisation, puis on agrandit la plage sans toucher aux adresses fixes.',
  compare: () => [
    ['📊', 'Étendue pleine', 'Console DHCP › Statistiques : 100 % utilisé.'],
    ['⚠️', '169.254', 'L’adresse que Windows prend quand personne ne répond.'],
  ],
  paths: () => paths('dhcp', ['L’étendue : utilisation', 'Propriétés…', 'Adresse IP de fin', 'OK'], ['Get-DhcpServerv4ScopeStatistics', 'Set-DhcpServerv4Scope -ScopeId 192.168.10.0 -EndRange 192.168.10.220']),
  notes: () => ['Après la correction : ipconfig /renew sur le PC (ou débrancher / rebrancher).'],
  sim(v, S) { const { E, W } = fullWorld(v); return wsSim(S, E, W, ['dhcp'], [{ id: 'q', kind: 'choose', title: '🤷 Le PC sans numéro', questions: [{ q: 'Une adresse 169.254.x.x veut dire…', options: [{ t: 'Le PC n’a reçu aucune adresse du DHCP', ok: true }, { t: 'Le PC a une adresse fixe', f: 'Non : c’est Windows qui s’est donné une adresse « de secours ».' }] }] }]); },
  objectives: [exObj('q', 'Réponds.', 'Aucune réponse du DHCP.'), openTool('dhcp'), look('Regarde l’utilisation de l’étendue.', ['Clic sur l’étendue : Utilisation.', 'Get-DhcpServerv4ScopeStatistics'], (e) => e.type === 'dhcp-view' && e.part === 's', 'get-dhcpserverv4scopestatistics'), act('Agrandis l’étendue jusqu’à .220.', ['Propriétés… › Adresse IP de fin.', 'Set-DhcpServerv4Scope -ScopeId 192.168.10.0 -EndRange 192.168.10.220'], 'dhcp-scope', (e, v, st) => scopeOk(st), 'Les adresses libres sont dans le ticket.')],
  lesson: () => ['169.254 = pas de DHCP.', 'Étendue pleine = agrandir ou bail plus court.'],
  flemme: () => '169.254 + les autres OK = étendue pleine.',
});

// ========== 2. Doublon DNS ==========
const dup = wmission({
  id: 'ws-z8-dns', zone: 8, n: 2, minutes: 12,
  title: 'Une fois sur deux',
  words: ['enrega', 'nslookup'],
  variant: () => ({ bad: pick(['192.168.10.41', '192.168.10.114', '192.168.10.140']) }),
  ticket: (v) => tk(v, CAT, 'Ça marche une fois sur deux', 'L’application sur SRV-APP01 marche… une fois sur deux. L’étiquette collée sur le serveur dit : IP 192.168.10.14. Regarde ce que le DNS répond pour srv-app01, et répare.', 'Supprimer le mauvais enregistrement.', 'Ça marche à chaque fois.'),
  intro: () => '🧭 « Une fois sur deux » = souvent DEUX enregistrements A pour le même nom : le DNS donne l’un, puis l’autre (le tourniquet). Regarde la zone (console DNS, ou Get-DnsServerResourceRecord -ZoneName entreprise.local -Name srv-app01), puis supprime le MAUVAIS : clic sur la ligne › Supprimer, ou Remove-DnsServerResourceRecord -ZoneName entreprise.local -Name srv-app01 -RRType A -RecordData <mauvaise IP> -Force.',
  schema: () => flow([['🔤', 'srv-app01', ''], ['🔀', '2 enregistrements A', 'bon + faux'], ['🗑️', 'Supprimer le faux', '']], 1),
  kid: () => 'Une application marche une fois sur deux. Dans le DNS, le même nom a deux adresses, dont une ancienne. Le serveur les donne à tour de rôle. On supprime la mauvaise, puis on vide le cache DNS des PC.',
  compare: () => [
    ['🔢', 'Deux enregistrements', 'Le même nom, deux adresses IP.'],
    ['🗑️', 'Supprimer', 'Celui de l’ancienne adresse, après vérification.'],
  ],
  paths: () => paths('dns', ['entreprise.local', 'La ligne fausse', 'Supprimer'], ['Get-DnsServerResourceRecord -ZoneName entreprise.local -Name srv-app01', 'Remove-DnsServerResourceRecord -ZoneName entreprise.local -Name srv-app01 -RRType A -RecordData … -Force']),
  notes: () => ['Resolve-DnsName srv-app01 doit ne plus donner qu’UNE adresse.'],
  sim(v, S) { const { E, W } = wsWorld(v); dupWorld(W, '192.168.10.14', v.bad); return wsSim(S, E, W, ['dns'], [{ id: 'q', kind: 'ask', title: '🔀 Le faux numéro', questions: [{ q: 'Adresse FAUSSE de srv-app01 :', a: [v.bad], ph: '192.168…', why: v.bad }] }]); },
  objectives: [openTool('dns'), look('Regarde les enregistrements de srv-app01.', ['Zones de recherche directes › entreprise.local.', 'Get-DnsServerResourceRecord -ZoneName entreprise.local -Name srv-app01'], 'dns-view', ['get-dnsserverresourcerecord', 'resolve-dnsname']), exObj('q', 'Note la fausse adresse.', (v) => v.bad), act('Supprime le mauvais enregistrement.', ['La ligne fausse › Supprimer.', 'Remove-DnsServerResourceRecord … -RecordData … -Force'], 'dns-rec', (e, v, st) => e.action === 'del' && dnsOk(st, '192.168.10.14'), 'Garde 192.168.10.14 (l’étiquette du serveur).')],
  lesson: () => ['Une fois sur deux = doublon.', 'Supprimer le faux.'],
  flemme: () => 'Une fois sur deux = doublon DNS.',
});

// ========== 3. NTDS arrêté ==========
const ntds = wmission({
  id: 'ws-z8-ntds', zone: 8, n: 3, minutes: 11,
  title: 'L’annuaire s’est endormi',
  words: ['dcdiag', 'servicesmsc'],
  ticket: (v) => tk(v, CAT, 'Connexions très lentes', 'Depuis une heure, les connexions et les recherches de comptes sont lentes, comme si SRV-DC01 ne répondait plus pour l’annuaire. Fais le bilan de santé du DC et répare.', 'dcdiag, puis démarrer NTDS.', 'L’annuaire répond.'),
  intro: () => '🧭 Les services AD DS tournent dans le service NTDS (« Services de domaine Active Directory »). S’il est arrêté, le DC ne sert plus l’annuaire : les autres DC compensent, mais tout ralentit. dcdiag le montre (test Services). Puis : Get-Service NTDS, et Start-Service NTDS.',
  schema: () => flow([['🩺', 'dcdiag', 'Services : échec'], ['⚙️', 'NTDS', 'arrêté'], ['▶️', 'Start-Service', '']], 1),
  kid: () => 'Le serveur est allumé et répond au ping, mais l’annuaire ne marche plus : le service NTDS est arrêté. Les connexions passent alors par l’autre contrôleur de domaine, en plus lent. dcdiag le montre. On redémarre le service et on cherche pourquoi il s’est arrêté.',
  compare: () => [
    ['🖥️', 'Le DC', 'Allumé, ce qui ne prouve pas que l’annuaire marche.'],
    ['⚙️', 'NTDS', 'Le service d’Active Directory.'],
  ],
  paths: () => psPaths(['dcdiag', 'Get-Service NTDS', 'Start-Service NTDS']),
  notes: () => ['Si NTDS ne démarre pas : le journal « Directory Service » de l’Observateur d’événements dit pourquoi.'],
  sim(v, S) { const { E, W } = wsWorld(v); const svc = { __t: 'Service', Name: 'NTDS', DisplayName: 'Services de domaine Active Directory', Status: 'Stopped', StartType: 'Automatic' }; E.services.push(svc); Object.defineProperty(W, 'ntdsDown', { get: () => svc.Status !== 'Running', configurable: true }); return wsSim(S, E, W, []); },
  objectives: [openPs, ran('Lance le bilan de santé.', 'dcdiag', (e) => e.cmds.includes('dcdiag'), 'dcdiag'), act('Démarre le service de l’annuaire.', 'Start-Service NTDS', 'ps-svc', (e, v, st) => low(e.name) === 'ntds' && st.E.services.find((s) => s.Name === 'NTDS').Status === 'Running', 'Le nom court du service : NTDS.')],
  lesson: () => ['NTDS = le service de l’annuaire.', 'dcdiag › Start-Service NTDS.'],
  flemme: () => 'dcdiag, puis Start-Service NTDS.',
});

// ========== 4. Quota plein ==========
const qfull = wmission({
  id: 'ws-z8-quota', zone: 8, n: 4, minutes: 11,
  title: 'Impossible d’enregistrer',
  words: ['quota', 'fsrm'],
  variant: () => ({ gb: pick([10, 20]), add: 5 }),
  ticket: (v) => tk(v, CAT, '« Espace disque insuffisant »', `Depuis ce matin, personne ne peut plus enregistrer dans D:\\Partages\\Commun : « espace disque insuffisant ». Pourtant le disque D: a 400 Go libres. La direction accepte de donner ${v.add} Go de plus à ce dossier.`, 'Trouver le quota et l’augmenter.', 'On peut enregistrer à nouveau.'),
  intro: () => '🧭 « Espace insuffisant » alors que le disque est vide ? Pense au QUOTA : le dossier a atteint sa limite. FSRM › Quotas montre le % utilisé ; clic sur le quota pour changer la limite. En PowerShell : Get-FsrmQuota, puis Set-FsrmQuota -Path D:\\Partages\\Commun -Size …GB.',
  schema: () => flow([['💾', 'Disque', '400 Go libres'], ['📏', 'Quota', '100 %'], ['➕', 'Augmenter', '']], 1),
  kid: () => 'Une personne lit « Espace insuffisant » alors que le disque du serveur est presque vide. Son dossier a atteint son quota, la limite de taille fixée. On vérifie dans FSRM, l’outil qui gère les quotas. On nettoie ou on augmente la limite, avec l’accord du responsable.',
  compare: () => [
    ['💽', 'Le disque', 'Il a encore de la place.'],
    ['📏', 'Le quota', 'La limite du dossier est atteinte.'],
  ],
  paths: () => paths('fsrm', ['Quotas', 'Clic sur le quota', 'Nouvelle limite'], ['Get-FsrmQuota', 'Set-FsrmQuota -Path D:\\Partages\\Commun -Size …GB']),
  notes: () => ['Avant d’augmenter, on peut aussi faire le ménage (vieux fichiers, doublons) avec le service.'],
  sim(v, S) { const { E, W } = wsWorld(v, { roles: ['fs', 'fsrm'] }); W.fs.quotas.push({ path: 'D:\\Partages\\Commun', limit: v.gb, used: v.gb, hard: true }, { path: 'D:\\Partages\\Scans', limit: 50, used: 12, hard: true }); return wsSim(S, E, W, ['fsrm'], [{ id: 'q', kind: 'ask', title: '📏 L’étagère', questions: [{ q: 'Limite actuelle du quota de Commun (Go) :', a: [String(v.gb)], ph: 'Go', why: `${v.gb} Go` }] }]); },
  objectives: [openTool('fsrm'), look('Regarde les quotas.', ['FSRM › Quotas.', 'Get-FsrmQuota'], (e) => e.type === 'app-open' && e.id === 'fsrm', 'get-fsrmquota'), exObj('q', 'Note la limite.', (v) => String(v.gb)), act('Augmente la limite comme accordé.', ['Clic sur le quota › Limite.', 'Set-FsrmQuota -Path D:\\Partages\\Commun -Size …GB'], 'fsrm-quota', (e, v) => low(e.path) === low('D:\\Partages\\Commun') && Math.round(e.limit) === v.gb + v.add, 'Ancienne limite + ce que la direction accorde.')],
  lesson: () => ['Disque libre mais « plein » = quota.', 'Get-FsrmQuota, Set-FsrmQuota.'],
  flemme: () => 'Disque libre mais refus = quota.',
});

// ========== 5. L'horloge ==========
const clock = wmission({
  id: 'ws-z8-time', zone: 8, n: 5, minutes: 11,
  title: 'Accès refusé pour tout le monde',
  words: ['kerberos', 'w32time'],
  variant: () => ({ m: rint(6, 9) }),
  ticket: (v) => tk(v, CAT, 'Plus personne n’ouvre l’appli', 'Plus personne n’arrive à ouvrir l’application de SRV-APP01 : « Accès refusé ». Les mots de passe sont bons, rien n’a changé côté comptes. Tu es connecté sur SRV-APP01. Vérifie son heure.', 'Horloge décalée : resynchroniser.', 'L’application s’ouvre.'),
  intro: () => '🧭 « Accès refusé » pour TOUT LE MONDE avec de bons mots de passe : pense à l’heure ! Au-delà de 5 minutes d’écart avec le DC, Kerberos refuse tout. w32tm /query /status montre le décalage ; w32tm /resync remet à l’heure.',
  schema: () => flow([['⌚', 'Horloge', '+7 min'], ['🎫', 'Kerberos', 'refuse'], ['🔄', 'w32tm /resync', '']], 1),
  kid: () => 'Tout le monde a « accès refusé » avec de bons mots de passe. Kerberos, qui vérifie les connexions, refuse plus de 5 minutes d’écart entre deux machines. On compare l’heure du serveur à celle du contrôleur de domaine, puis on resynchronise.',
  compare: () => [
    ['🎫', 'Kerberos', 'Le système de connexion du domaine.'],
    ['🕐', 'L’heure', 'w32tm /query /status montre l’écart.'],
  ],
  paths: () => psPaths(['w32tm /query /status', 'w32tm /resync']),
  notes: () => ['Une VM peut prendre l’heure de son hôte Hyper-V : dans un domaine, on décoche souvent cette synchronisation.'],
  sim(v, S) { const { E, W } = wsWorld(v, { host: 'SRV-APP01', roles: ['iis'], w: { ip: '192.168.10.14', timeOk: false, skew: `+00:0${v.m}:${rint(10, 59)}` } }); return wsSim(S, E, W, [], [{ id: 'q', kind: 'ask', title: '⌚ La montre', questions: [{ q: 'Décalage (en minutes, sans les secondes) :', a: [String(v.m)], ph: 'minutes', why: `${v.m} minutes` }] }]); },
  objectives: [openPs, ran('Lis le décalage de l’horloge.', 'w32tm /query /status', (e) => e.cmds.includes('w32tm') && /\/query|\/status/i.test(e.line), 'w32tm /query /status'), exObj('q', 'Note le décalage.', (v) => String(v.m)), act('Remets le serveur à l’heure.', 'w32tm /resync', 'w32-resync', (e) => e.ok)],
  lesson: () => ['Accès refusé pour tous = l’heure ?', '5 minutes max.', 'w32tm /resync.'],
  flemme: () => 'w32tm /resync',
});

// ========== 6. 👑 Le lundi noir ==========
const boss = wmission({
  id: 'ws-z8-boss', zone: 8, n: 6, boss: true, minutes: 18,
  title: 'Le lundi noir',
  words: ['apipa', 'enrega', 'kerberos'],
  variant: () => ({ bad: pick(['192.168.10.41', '192.168.10.140']) }),
  ticket: (v) => tk(v, CAT, 'Tout va mal', 'Lundi, 8 h 30, trois appels : 1) les PC des nouveaux ont une adresse 169.254 (les adresses .200 à .220 sont libres) ; 2) l’application de SRV-APP01 (étiquette : 192.168.10.14) marche une fois sur deux ; 3) SRV-DC01 a une heure fausse. Répare les trois.', 'Trois pannes, trois outils.', 'La semaine peut commencer.'),
  intro: () => '👑 Tout ce que tu as vu : l’étendue DHCP pleine (agrandir jusqu’à .220), le doublon DNS (supprimer la mauvaise adresse de srv-app01), l’horloge (w32tm /resync). Console DHCP, console DNS, et PowerShell.',
  schema: () => flow([['🎫', 'DHCP', 'plein'], ['🔀', 'DNS', 'doublon'], ['⌚', 'Heure', 'décalée']], 1),
  kid: () => 'Trois pannes en même temps : plus d’adresses, un nom qui répond mal, une horloge décalée. On les traite une par une, en vérifiant après chaque réparation. Changer plusieurs choses à la fois empêche de savoir ce qui a marché.',
  compare: () => [
    ['🔢', 'DHCP', 'Étendue pleine : agrandir.'],
    ['🌐', 'DNS', 'Doublon : supprimer la mauvaise adresse.'],
    ['🕐', 'Heure', 'Décalage : w32tm /resync.'],
  ],
  paths: () => paths('dhcp', ['DHCP : Propriétés › fin .220', 'DNS : supprimer le doublon', 'Démarrer › Windows PowerShell › w32tm /resync'], ['Set-DhcpServerv4Scope -ScopeId 192.168.10.0 -EndRange 192.168.10.220', 'Remove-DnsServerResourceRecord -ZoneName entreprise.local -Name srv-app01 -RRType A -RecordData … -Force', 'w32tm /resync']),
  notes: () => ['Commence par ce qui touche le plus de monde.'],
  sim(v, S) { const { E, W } = fullWorld(v, { w: { timeOk: false, skew: '+00:08:12' } }); dupWorld(W, '192.168.10.14', v.bad); return wsSim(S, E, W, ['dhcp', 'dns']); },
  objectives: [openTool('dhcp'), act('Agrandis l’étendue jusqu’à .220.', ['DHCP › l’étendue › Propriétés.', 'Set-DhcpServerv4Scope -ScopeId 192.168.10.0 -EndRange 192.168.10.220'], 'dhcp-scope', (e, v, st) => scopeOk(st)), act('Supprime le doublon DNS de srv-app01.', ['DNS › entreprise.local › la ligne fausse › Supprimer.', 'Remove-DnsServerResourceRecord … -RecordData … -Force'], 'dns-rec', (e, v, st) => dnsOk(st, '192.168.10.14')), act('Remets SRV-DC01 à l’heure.', ['Démarrer › Windows PowerShell › w32tm /resync.', 'w32tm /resync'], 'w32-resync', (e) => e.ok)],
  lesson: () => ['Une panne après l’autre.', 'Le bon outil pour chacune.'],
  flemme: () => 'Une panne à la fois, vérifier à chaque fois.',
});

export const WS_Z8 = [full, dup, ntds, qfull, clock, boss];
void resolve;
