// Ingrédients partagés pour fabriquer des missions variées.
import { pick, rint, shuffle } from '../ui.js';
import { randomMac, randomLL } from '../sim/netpc.js';

const PEOPLE = [['Julie', 'Martin'], ['Karim', 'Benali'], ['Sophie', 'Leroy'], ['Thomas', 'Petit'], ['Inès', 'Moreau'], ['Lucas', 'Garnier'], ['Nadia', 'Roux'], ['Hugo', 'Faure'], ['Camille', 'Blanc'], ['Yanis', 'Girard'], ['Léa', 'Lopez'], ['Antoine', 'Mercier']];
const SERVICES = [['Comptabilité', 'COMPTA'], ['Ressources humaines', 'RH'], ['Accueil', 'ACCUEIL'], ['Commercial', 'COM'], ['Logistique', 'LOG']];
const NETS = [['192.168.1', 1], ['192.168.10', 254], ['10.0.0', 1], ['172.16.5', 1]];

export const plain = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function people(n) {
  return shuffle(PEOPLE).slice(0, n).map(([first, last]) => ({ first, last, full: `${first} ${last}`, login: plain(`${first}.${last}`) }));
}

export function office() {
  const [service, code] = pick(SERVICES);
  return { service, code, host: `PC-${code}-${String(rint(1, 24)).padStart(2, '0')}`, ticket: rint(1200, 4800) };
}

// Un réseau d'entreprise : box/routeur, serveur (contrôleur de domaine + DNS), adresses libres.
export function lanNet() {
  const [net, g] = pick(NETS);
  const used = new Set([g, 10]);
  const free = (a, b) => { let x; do x = rint(a, b); while (used.has(x)); used.add(x); return `${net}.${x}`; };
  return {
    net, mask: '255.255.255.0', gw: `${net}.${g}`, dc: `${net}.10`, free,
    mac: randomMac(), ll: randomLL(), apipa: `169.254.${rint(1, 254)}.${rint(1, 254)}`,
  };
}

// Le monde réseau classique autour d'un PC (à compléter selon la mission).
export function officeWorld(v, extra = {}) {
  return {
    suffix: 'entreprise.local',
    dhcp: { up: true, server: v.gw, lease: { ip: v.ip, mask: v.mask, gw: v.gw, dns: [v.dc] } },
    hosts: { [v.gw]: { name: 'box', ttl: 64 }, [v.dc]: { name: 'SRV-DC01', ttl: 128 }, ...(v.colIp ? { [v.colIp]: { ttl: 128 } } : {}) },
    internet: true,
    wan: ['80.10.236.1', '193.253.84.94'],
    dnsServers: { [v.dc]: { name: 'srv-dc01.entreprise.local', internal: true } },
    records: { 'srv-dc01.entreprise.local': v.dc, 'intranet.entreprise.local': v.intranet || v.dc },
    ...extra,
  };
}
