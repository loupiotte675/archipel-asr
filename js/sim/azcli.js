// La commande « az » (Azure CLI) simulée, à poser sur un serveur Linux : azCli(X, { vms, groups, … }). Rien ne sort de l'appli.
const OPT = { g: 'resource-group', n: 'name', l: 'location', o: 'output', d: 'show-details' };
const table = (rows) => { const k = Object.keys(rows[0] || {}); if (!k.length) return ''; const w = k.map((c) => Math.max(c.length, ...rows.map((r) => String(r[c]).length))); const L = (f) => k.map((c, i) => f(c, i).padEnd(w[i])).join('  ').trimEnd(); return [L((c) => c), L((c, i) => '-'.repeat(w[i])), ...rows.map((r) => L((c) => String(r[c])))].join('\n') + '\n'; };
export function azCli(X, o = {}) {
  const Z = X.az = { log: false, sub: 'Entreprise - Production', groups: [], vms: [], nsg: {}, stores: [], jobs: [], ...o };
  const etat = { running: 'VM running', stopped: 'VM stopped', deallocated: 'VM deallocated' };
  (X.ext ??= {}).az = ({ a, O, E, S }) => {
    const L = a.map((t) => t.replace(/^\x01/, '')); const mots = [], q = {};
    for (let i = 0; i < L.length; i++) { const m = L[i].match(/^--?([\w-]+)$/); if (m) { const k = OPT[m[1]] || m[1]; const n = L[i + 1]; if (n != null && !/^--?[a-z]/i.test(n)) { q[k] = n; i++; } else q[k] = true; } else mots.push(L[i]); }
    const c = mots.join(' '); const out = (rows) => O(q.output === 'table' ? table(rows) : JSON.stringify(rows, null, 2) + '\n');
    const need = (...ks) => { const m = ks.filter((k) => !q[k] || q[k] === true); return m.length ? E(`the following arguments are required: ${m.map((k) => `--${k}${{ name: '/-n', 'resource-group': '/-g', location: '/-l' }[k] || ''}`).join(', ')}`, 2) : null; };
    const ev = (action, d = {}) => S.emit('az', { action, ...d });
    if (!c) return O('Azure CLI (simulée). Exemples : az login, az group list -o table, az vm list -d -o table\n');
    if (c === 'login') { Z.log = true; ev('login'); return O(`${q['use-device-code'] ? 'To sign in, use a web browser to open the page https://microsoft.com/devicelogin and enter the code K7M2QX9PL to authenticate.\n\n' : ''}Abonnement trouvé :\n${table([{ Name: Z.sub, State: 'Enabled', IsDefault: 'True' }])}`); }
    if (c === 'logout') { Z.log = false; return O(''); }
    if (!Z.log) return E("Please run 'az login' to setup account.");
    if (c === 'account show' || c === 'account list') return out([{ Name: Z.sub, State: 'Enabled', IsDefault: 'True' }]);
    const G = Z.groups.find((g) => g.name.toLowerCase() === String(q['resource-group'] || q.name).toLowerCase());
    if (c === 'group list') return out(Z.groups.map((g) => ({ Name: g.name, Location: g.loc, Status: 'Succeeded' })));
    if (c === 'group create') { const n = need('name', 'location'); if (n) return n; if (!/^(francecentral|westeurope|northeurope|eastus|germanywestcentral)$/i.test(q.location)) return E(`(LocationNotAvailableForResourceGroup) The provided location '${q.location}' is not available for resource group.`); if (!G) Z.groups.push({ name: q.name, loc: q.location.toLowerCase() }); return out([{ Location: q.location, Name: q.name }]); }
    if (c === 'vm list') return out(Z.vms.filter((m) => !q['resource-group'] || m.rg.toLowerCase() === String(q['resource-group']).toLowerCase()).map((m) => (q['show-details'] ? { Name: m.name, ResourceGroup: m.rg, PowerState: etat[m.state], PublicIps: m.pub || '', Location: 'francecentral', Size: m.size } : { Name: m.name, ResourceGroup: m.rg, Location: 'francecentral' })));
    if (/^vm (start|stop|deallocate|restart|show|resize)$/.test(c)) {
      const n = need('resource-group', 'name'); if (n) return n;
      const m = Z.vms.find((x) => x.name.toLowerCase() === String(q.name).toLowerCase() && x.rg.toLowerCase() === String(q['resource-group']).toLowerCase());
      if (!m) return E(`(ResourceNotFound) The Resource 'Microsoft.Compute/virtualMachines/${q.name}' under resource group '${q['resource-group']}' was not found.`, 3);
      const op = mots[1]; if (op === 'show') return out([{ Name: m.name, ResourceGroup: m.rg, Size: m.size }]);
      if (op === 'resize') { if (!q.size || q.size === true) return E('the following arguments are required: --size', 2); m.size = q.size; } else m.state = { start: 'running', restart: 'running', stop: 'stopped', deallocate: 'deallocated' }[op];
      ev(op, { name: m.name }); return O(op === 'stop' ? "About to power off the specified VM...\nIt will continue to be billed. To deallocate a VM, run: az vm deallocate.\n" : '');
    }
    if (c === 'network nsg rule list') { const n = need('resource-group', 'nsg-name'); if (n) return n; const N = Z.nsg[q['nsg-name']]; return N ? out([...N].sort((x, y) => x.p - y.p).map((r) => ({ Name: r.n, Priority: r.p, SourceAddressPrefixes: r.src, Access: r.a, Protocol: 'Tcp', Direction: 'Inbound', DestinationPortRanges: r.port }))) : E(`(ResourceNotFound) The Resource 'networkSecurityGroups/${q['nsg-name']}' was not found.`, 3); }
    if (c === 'network nsg rule delete') { const n = need('resource-group', 'nsg-name', 'name'); if (n) return n; const N = Z.nsg[q['nsg-name']]; if (!N) return E('(ResourceNotFound)', 3); Z.nsg[q['nsg-name']] = N.filter((r) => r.n !== q.name); return O(''); }
    if (c === 'storage account list') return out(Z.stores.map((s) => ({ Name: s.name, ResourceGroup: s.rg, Sku: s.sku, PublicBlob: s.pub ? 'True' : 'False' })));
    if (c === 'backup job list') return out(Z.jobs.map((j) => ({ Item: j[0], Operation: j[1], Status: j[2], Time: j[3] })));
    if (c === 'resource list') return out(Z.vms.map((m) => ({ Name: m.name, ResourceGroup: m.rg, Type: 'virtualMachines' })));
    return E(`'${c}' is misspelled or not recognized by the system.`, 2);
  };
  return Z;
}
