// Île Windows Server · Zone 3 · DNS : un enregistrement A, un alias CNAME, la zone inversée et le PTR, les redirecteurs,
// corriger une adresse et vider le cache, et le boss « l'intranet introuvable ».
import { pick, rint, flow, exObj, wmission, wsWorld, wsSim, openTool, act, look, tk, paths, findZone, resolve, rec, DOM } from './ws-common.js';

const CAT = 'DNS';
const rv = (z) => z.split('.').slice(0, 3).reverse().join('.') + '.in-addr.arpa';
const has = (W, zone, name, type, data) => { const z = findZone(W, zone); return !!z && z.recs.some((r) => r.name.toLowerCase() === name && r.type === type && (data == null || r.data.toLowerCase() === data.toLowerCase())); };
const dnsTip = 'Console DNS : déplie le serveur › Zones de recherche directes › entreprise.local.';

// ========== 1. Enregistrement A ==========
const recA = wmission({
  id: 'ws-z3-a', zone: 3, n: 1, minutes: 10,
  title: 'Un nom pour le nouveau serveur',
  words: ['enrega', 'zonedns'],
  variant: () => ({ name: pick(['srv-app02', 'srv-web01', 'srv-sql01', 'srv-rds01']), ip: `192.168.10.${rint(40, 60)}` }),
  ticket: (v) => tk(v, CAT, 'Le serveur n’a pas de nom', `Le serveur ${v.name.toUpperCase()} (IP fixe ${v.ip}) est installé, mais « ping ${v.name} » ne répond pas : le DNS ne le connaît pas. Ajoute-le.`, 'Créer un enregistrement A.', 'Le nom répond.'),
  intro: () => '🧭 Le DNS est le carnet d’adresses du réseau : un NOM → une ADRESSE IP. Une ligne « nom → IPv4 » s’appelle un enregistrement A. Console DNS › Zones de recherche directes › entreprise.local › Nouvel hôte (A). En PowerShell : Add-DnsServerResourceRecordA -ZoneName entreprise.local -Name srv-… -IPv4Address ….',
  schema: () => flow([['🔤', 'srv-…', 'le nom'], ['📒', 'Enregistrement A', 'carnet'], ['🔢', '192.168…', 'l’adresse']], -1),
  kid: () => 'Le DNS est l’annuaire du réseau : il donne l’adresse IP qui correspond à un nom. Un enregistrement A associe un nom à une adresse. Quand on installe un serveur avec une adresse fixe, on vérifie que le sien existe. Sinon, il répond par son adresse mais pas par son nom.',
  compare: () => [
    ['📁', 'Zone DNS', 'La liste des noms d’un domaine, comme entreprise.local.'],
    ['🔢', 'Enregistrement A', 'srv-web01 = 192.168.10.40'],
  ],
  paths: () => paths('dns', ['Zones de recherche directes › entreprise.local', 'Nouvel hôte (A)…', 'Nom, adresse IP', 'Ajouter un hôte'], ['Add-DnsServerResourceRecordA -ZoneName entreprise.local -Name … -IPv4Address …']),
  notes: () => ['Les PC du domaine s’enregistrent tout seuls (DNS dynamique). Les serveurs en IP fixe aussi, en général — sauf quand ça rate.'],
  sim(v, S) { const { E, W } = wsWorld(v); return wsSim(S, E, W, ['dns']); },
  objectives: [openTool('dns'), act('Crée l’enregistrement A.', ['entreprise.local › Nouvel hôte (A)…', 'Add-DnsServerResourceRecordA -ZoneName entreprise.local -Name … -IPv4Address …'], 'dns-rec', (e, v) => e.action === 'add' && e.rtype === 'A' && e.name === v.name && e.data === v.ip, dnsTip)],
  lesson: () => ['DNS = nom → IP.', 'Enregistrement A.', 'Add-DnsServerResourceRecordA.'],
  flemme: () => 'Enregistrement A : nom vers adresse IP.',
});

// ========== 2. Alias CNAME ==========
const cname = wmission({
  id: 'ws-z3-cname', zone: 3, n: 2, minutes: 10,
  title: 'Le surnom',
  words: ['cname'],
  variant: () => ({ alias: pick(['intranet', 'compta', 'rh', 'wiki']), target: pick(['srv-app01', 'srv-fic01']) }),
  ticket: (v) => tk(v, CAT, 'Une adresse facile', `Les gens doivent pouvoir taper « ${v.alias} » dans le navigateur pour arriver sur le site qui tourne sur ${v.target.toUpperCase()}. Crée l’alias.`, 'Créer un alias CNAME.', 'L’adresse facile marche.'),
  intro: () => '🧭 Un alias CNAME est un second NOM qui renvoie vers un autre nom : intranet → srv-app01.entreprise.local. Le jour où le site déménage, on change seulement l’alias. Console DNS › entreprise.local › Nouvel alias (CNAME). En PowerShell : Add-DnsServerResourceRecordCName -ZoneName entreprise.local -Name intranet -HostNameAlias srv-app01.entreprise.local.',
  schema: () => flow([['🏷️', 'intranet', 'l’alias'], ['➡️', 'CNAME', 'renvoie'], ['🖥️', 'srv-app01', 'le vrai nom']], -1),
  kid: () => 'Un CNAME est un second nom qui renvoie vers un premier. intranet peut renvoyer vers srv-web01. Si le serveur change d’adresse, on corrige seulement son enregistrement A, et l’alias suit. On ne met jamais d’adresse IP dans un CNAME.',
  compare: () => [
    ['➡️', 'CNAME', 'intranet renvoie vers srv-web01.'],
    ['🔢', 'Enregistrement A', 'srv-web01 renvoie vers l’adresse IP.'],
  ],
  paths: () => paths('dns', ['entreprise.local', 'Nouvel alias (CNAME)…', 'Nom de l’alias, nom complet de la cible', 'OK'], ['Add-DnsServerResourceRecordCName -ZoneName entreprise.local -Name … -HostNameAlias ….entreprise.local']),
  notes: () => ['La cible d’un CNAME s’écrit en nom complet (FQDN) : srv-app01.entreprise.local.'],
  sim(v, S) { const { E, W } = wsWorld(v); return wsSim(S, E, W, ['dns']); },
  objectives: [openTool('dns'), act('Crée l’alias.', ['entreprise.local › Nouvel alias (CNAME)…', 'Add-DnsServerResourceRecordCName -ZoneName entreprise.local -Name … -HostNameAlias …'], 'dns-rec', (e, v) => e.action === 'add' && e.rtype === 'CNAME' && e.name === v.alias && e.data === `${v.target}.${DOM}`, 'La cible en nom complet : srv-….entreprise.local.')],
  lesson: () => ['CNAME = un nom qui renvoie vers un autre nom.', 'Cible en nom complet.'],
  flemme: () => 'CNAME : nom vers nom.',
});

// ========== 3. Zone inversée + PTR ==========
const reverse = wmission({
  id: 'ws-z3-rev', zone: 3, n: 3, minutes: 13,
  title: 'L’annuaire à l’envers',
  words: ['ptr', 'zonedns'],
  variant: () => ({ name: pick(['srv-sav01', 'srv-ged01', 'srv-pki01']), last: rint(61, 79) }),
  ticket: (v) => tk(v, CAT, 'nslookup d’une IP échoue', `Quand on tape « nslookup 192.168.10.${v.last} », le DNS ne sait pas répondre : il n’y a même pas de zone inversée pour le réseau des serveurs. Crée la zone inversée du réseau de SRV-DC01, puis ajoute ${v.name} (192.168.10.${v.last}) avec son pointeur PTR.`, 'Zone inversée et PTR.', 'L’IP donne le nom.'),
  intro: () => '🧭 La zone INVERSÉE fait l’inverse : une IP → un nom. Elle se nomme avec le réseau à l’envers : 192.168.10 → 10.168.192.in-addr.arpa. Une ligne de cette zone = un pointeur PTR. Console : Zones de recherche inversées › Nouvelle zone (ID réseau : les 3 premiers octets). Puis Nouvel hôte (A) avec la case « Créer un pointeur PTR associé ». En PowerShell : Add-DnsServerPrimaryZone -NetworkId "192.168.10.0/24" -ReplicationScope Domain, puis Add-DnsServerResourceRecordA … -CreatePtr.',
  schema: () => flow([['🔢', '192.168.10.x', 'l’IP'], ['🔁', 'Zone inversée', '10.168.192.in-addr.arpa'], ['🔤', 'PTR', 'le nom']], -1),
  kid: () => 'Une zone inversée fait le contraire : elle donne le nom à partir de l’adresse IP. Elle contient des enregistrements PTR. Les journaux et certains outils s’en servent pour afficher des noms. Sans elle, nslookup affiche souvent « Unknown » comme nom de serveur.',
  compare: () => [
    ['🔄', 'Zone inversée', 'Créée à partir du réseau : 192.168.10.'],
    ['🏷️', 'PTR', '192.168.10.40 = srv-web01'],
  ],
  paths: () => paths('dns', ['Zones de recherche inversées › Nouvelle zone…', 'ID réseau', 'entreprise.local › Nouvel hôte (A) + ☑ PTR'], ['Add-DnsServerPrimaryZone -NetworkId "192.168.10.0/24" -ReplicationScope Domain', 'Add-DnsServerResourceRecordA -ZoneName entreprise.local -Name … -IPv4Address … -CreatePtr']),
  notes: () => ['Le réseau de SRV-DC01 : son adresse IP sans le dernier nombre (Serveur local).'],
  sim(v, S) { const { E, W } = wsWorld(v); return wsSim(S, E, W, ['dns'], [{ id: 'q', kind: 'ask', title: '🔁 Le nom à l’envers', questions: [{ q: 'Nom de la zone inversée du réseau 192.168.10.0 :', a: ['10.168.192.in-addr.arpa'], ph: '….in-addr.arpa', why: '10.168.192.in-addr.arpa' }] }]); },
  objectives: [exObj('q', 'Écris le nom de la zone.', '10.168.192.in-addr.arpa'), openTool('dns'), act('Crée la zone inversée du réseau des serveurs.', ['Zones de recherche inversées › Nouvelle zone… › ID réseau 192.168.10.', 'Add-DnsServerPrimaryZone -NetworkId "192.168.10.0/24" -ReplicationScope Domain'], 'dns-zone', (e) => e.reverse && e.name === '10.168.192.in-addr.arpa', 'Le réseau de SRV-DC01 : 192.168.10.'), act('Ajoute le serveur avec son PTR.', ['Nouvel hôte (A) + ☑ Créer un pointeur PTR.', 'Add-DnsServerResourceRecordA … -CreatePtr'], 'dns-rec', (e, v, st) => has(st.W, DOM, v.name, 'A', `192.168.10.${v.last}`) && has(st.W, '10.168.192.in-addr.arpa', String(v.last), 'PTR'), 'La case PTR (ou -CreatePtr) écrit dans la zone inversée.')],
  lesson: () => ['Zone inversée = IP → nom.', 'Réseau à l’envers + in-addr.arpa.', 'PTR, -CreatePtr.'],
  flemme: () => 'PTR : adresse IP vers nom.',
});

// ========== 4. Redirecteurs ==========
const fwd = wmission({
  id: 'ws-z3-fwd', zone: 3, n: 4, minutes: 10,
  title: 'Demander plus loin',
  words: ['redirecteur', 'fai'],
  variant: () => ({ a: `203.0.113.${rint(10, 49)}`, b: `203.0.113.${rint(50, 99)}` }),
  ticket: (v) => tk(v, CAT, 'Internet lent à répondre', `Notre fournisseur d’accès nous demande d’utiliser ses serveurs DNS : ${v.a} et ${v.b}. Configure-les sur SRV-DC01 pour les noms qu’il ne connaît pas (les sites Internet).`, 'Configurer les redirecteurs.', 'Les sites Internet répondent vite.'),
  intro: () => '🧭 Le DNS de l’entreprise connaît entreprise.local, mais pas les sites Internet. Pour eux, il demande à des REDIRECTEURS (souvent les DNS du fournisseur d’accès). Console DNS › Redirecteurs › Modifier. En PowerShell : Set-DnsServerForwarder -IPAddress …, … (Get-DnsServerForwarder pour vérifier). Les PC, eux, gardent le DNS du contrôleur de domaine !',
  schema: () => flow([['💻', 'PC', 'site.example ?'], ['🏛️', 'DNS interne', 'je ne sais pas'], ['🌐', 'Redirecteur', 'je sais']], -1),
  kid: () => 'Le DNS interne connaît les noms de l’entreprise, pas ceux d’Internet. Pour les autres, il demande à un redirecteur, un serveur DNS extérieur. S’il ne répond pas, les noms internes marchent mais les sites web deviennent lents ou introuvables.',
  compare: () => [
    ['🏢', 'DNS interne', 'Répond pour entreprise.local.'],
    ['🌍', 'Redirecteur', 'Répond pour le reste. Console DNS › Propriétés du serveur.'],
  ],
  paths: () => paths('dns', ['Redirecteurs', 'Modifier…', 'Les deux adresses', 'OK'], ['Set-DnsServerForwarder -IPAddress …, …', 'Get-DnsServerForwarder']),
  notes: () => ['Sans redirecteur, le serveur utilise les « indications de racine » : ça marche, mais c’est plus lent.'],
  sim(v, S) { const { E, W } = wsWorld(v); return wsSim(S, E, W, ['dns']); },
  objectives: [openTool('dns'), act('Configure les deux redirecteurs.', ['Redirecteurs › Modifier… › les deux adresses.', 'Set-DnsServerForwarder -IPAddress …, …'], 'dns-fwd', (e, v) => e.ips.includes(v.a) && e.ips.includes(v.b), 'Les deux adresses sont dans le ticket, séparées par une virgule.')],
  lesson: () => ['Redirecteur = à qui demander pour Internet.', 'Les PC gardent le DNS du DC.'],
  flemme: () => 'Noms Internet introuvables : vérifier le redirecteur.',
});

// ========== 5. Corriger et vider le cache ==========
const fix = wmission({
  id: 'ws-z3-fix', zone: 3, n: 5, minutes: 12,
  title: 'Le serveur a déménagé',
  words: ['enrega', 'cachedns'],
  variant: () => ({ name: pick(['srv-fic01', 'srv-imp01']), ip: `192.168.10.${rint(80, 95)}` }),
  ticket: (v) => tk(v, CAT, 'Nouvelle adresse', `On a changé l’adresse de ${v.name.toUpperCase()} : c’est maintenant ${v.ip}. Le DNS donne encore l’ancienne. Corrige l’enregistrement, puis vide le cache du serveur DNS pour qu’il oublie l’ancienne réponse.`, 'Modifier un enregistrement et vider le cache.', 'Le nom donne la nouvelle adresse.'),
  intro: () => '🧭 Pour corriger un enregistrement : console DNS › entreprise.local › clic sur la ligne › Modifier les données. En PowerShell, on supprime puis on recrée : Remove-DnsServerResourceRecord -ZoneName entreprise.local -Name … -RRType A -Force, puis Add-DnsServerResourceRecordA …. Ensuite, le serveur garde peut-être l’ancienne réponse en mémoire : on vide son cache (serveur › Effacer le cache, ou Clear-DnsServerCache). Sur un PC : ipconfig /flushdns.',
  schema: () => flow([['📒', 'Ancienne IP', 'fausse'], ['✏️', 'Corriger', 'nouvelle IP'], ['🧹', 'Vider le cache', 'oublier']], -1),
  kid: () => 'Un serveur a changé d’adresse, mais le DNS donne encore l’ancienne. On corrige l’enregistrement A. Les PC gardent l’ancienne réponse en mémoire, dans leur cache. On la vide avec ipconfig /flushdns, sinon on croit que la correction n’a pas marché.',
  compare: () => [
    ['✏️', 'Modifier', 'L’enregistrement A dans la console DNS.'],
    ['🧹', 'Cache', 'La mémoire DNS du PC : ipconfig /flushdns.'],
  ],
  paths: () => paths('dns', ['entreprise.local › la ligne', 'Modifier les données', 'Serveur › Effacer le cache'], ['Remove-DnsServerResourceRecord -ZoneName entreprise.local -Name … -RRType A -Force', 'Add-DnsServerResourceRecordA -ZoneName entreprise.local -Name … -IPv4Address …', 'Clear-DnsServerCache']),
  notes: () => ['Resolve-DnsName srv-fic01 vérifie la réponse du DNS.'],
  sim(v, S) { const { E, W } = wsWorld(v); W.dns.cache = 1; return wsSim(S, E, W, ['dns']); },
  objectives: [openTool('dns'), act('Corrige l’adresse de l’enregistrement.', ['La ligne › Modifier › nouvelle adresse.', 'Remove-DnsServerResourceRecord … puis Add-DnsServerResourceRecordA …'], 'dns-rec', (e, v, st) => has(st.W, DOM, v.name, 'A', v.ip) && !findZone(st.W, DOM).recs.some((r) => r.name === v.name && r.type === 'A' && r.data !== v.ip), 'Il ne doit rester QUE la nouvelle adresse.'), act('Vide le cache du serveur DNS.', ['Clic sur le serveur › Effacer le cache.', 'Clear-DnsServerCache'], 'dns-cache', () => true)],
  lesson: () => ['Corriger l’enregistrement.', 'Vider le cache (serveur et PC).'],
  flemme: () => 'Corriger le A, puis ipconfig /flushdns.',
});

// ========== 6. 👑 L'intranet introuvable ==========
const boss = wmission({
  id: 'ws-z3-boss', zone: 3, n: 6, boss: true, minutes: 15,
  title: 'L’intranet a déménagé',
  words: ['cname', 'enrega', 'ptr'],
  variant: () => ({ ip: `192.168.10.${rint(62, 79)}` }),
  ticket: (v) => tk(v, CAT, 'intranet ne répond plus', `Le site intranet a été déplacé sur le nouveau serveur SRV-WEB01 (IP ${v.ip}), et l’ancien serveur est éteint. Les gens tapent toujours « intranet ». Fais en sorte que « intranet » mène au nouveau serveur, et que SRV-WEB01 ait aussi son PTR.`, 'A, PTR, et l’alias à changer.', 'intranet répond.'),
  intro: () => '👑 Regarde la zone : vers quoi pointe l’alias intranet ? SRV-WEB01 a-t-il un enregistrement A ? Il faut : 1) l’enregistrement A de srv-web01 (avec PTR : la zone inversée existe), 2) changer la cible de l’alias intranet vers srv-web01.entreprise.local. PowerShell : Get-DnsServerResourceRecord -ZoneName entreprise.local, Add-DnsServerResourceRecordA … -CreatePtr, Remove-DnsServerResourceRecord … -RRType CName -Force, Add-DnsServerResourceRecordCName ….',
  schema: () => flow([['🏷️', 'intranet', '→ ancien serveur'], ['➕', 'A + PTR', 'srv-web01'], ['🔀', 'Alias', '→ srv-web01']], 1),
  kid: () => 'L’intranet passe sur un nouveau serveur. On crée l’enregistrement A du nouveau, puis on change la cible du CNAME intranet. Les gens gardent la même adresse web. On teste avec nslookup, après avoir vidé le cache.',
  compare: () => [
    ['🔢', 'A srv-web01', 'L’adresse du nouveau serveur.'],
    ['➡️', 'CNAME intranet', 'Il renvoie maintenant vers ce serveur.'],
  ],
  paths: () => paths('dns', ['Nouvel hôte (A) srv-web01 + ☑ PTR', 'intranet › Modifier les données'], ['Add-DnsServerResourceRecordA -ZoneName entreprise.local -Name srv-web01 -IPv4Address … -CreatePtr', 'Remove-DnsServerResourceRecord -ZoneName entreprise.local -Name intranet -RRType CName -Force', 'Add-DnsServerResourceRecordCName -ZoneName entreprise.local -Name intranet -HostNameAlias srv-web01.entreprise.local']),
  notes: () => ['Resolve-DnsName intranet doit donner l’adresse de SRV-WEB01.'],
  sim(v, S) { const { E, W } = wsWorld(v); findZone(W, DOM).recs.push(rec('intranet', 'CNAME', `srv-app01.${DOM}`)); W.dns.zones.push({ name: '10.168.192.in-addr.arpa', reverse: true, ad: true, recs: [rec('10', 'PTR', `srv-dc01.${DOM}`), rec('12', 'PTR', `srv-fic01.${DOM}`)] }); return wsSim(S, E, W, ['dns']); },
  objectives: [openTool('dns'), look('Regarde la zone entreprise.local.', ['Zones de recherche directes › entreprise.local.', 'Get-DnsServerResourceRecord -ZoneName entreprise.local'], 'dns-view', 'get-dnsserverresourcerecord'), act('Crée srv-web01 avec son PTR.', ['Nouvel hôte (A) + ☑ PTR.', 'Add-DnsServerResourceRecordA … -CreatePtr'], 'dns-rec', (e, v, st) => has(st.W, DOM, 'srv-web01', 'A', v.ip) && has(st.W, '10.168.192.in-addr.arpa', v.ip.split('.')[3], 'PTR')), act('Fais pointer intranet vers srv-web01.', ['intranet › Modifier les données › srv-web01.entreprise.local.', 'Remove-… -RRType CName puis Add-DnsServerResourceRecordCName …'], 'dns-rec', (e, v, st) => resolve(st.W, `intranet.${DOM}`)?.ip === v.ip, 'La cible de l’alias doit être srv-web01.entreprise.local (et srv-web01 doit exister).')],
  lesson: () => ['Lire la zone d’abord.', 'A + PTR, puis l’alias.', 'Resolve-DnsName pour vérifier.'],
  flemme: () => 'A du nouveau serveur, puis CNAME, puis test.',
});

export const WS_Z3 = [recA, cname, reverse, fwd, fix, boss];
