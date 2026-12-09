// Les 6 premiers caractères d'une adresse MAC (l'« OUI ») disent qui a fabriqué la carte réseau.
// Un petit site « annuaire des fabricants », comme les vrais sites de recherche MAC.
import { h, pick, rint } from '../ui.js';

// Préfixes réels (registre IEEE).
export const OUI = {
  '805EC0': { vendor: 'Yealink (Xiamen) Network Technology', kind: 'Téléphone de bureau Yealink' },
  '3CD92B': { vendor: 'Hewlett Packard', kind: 'Imprimante HP' },
  '008077': { vendor: 'Brother Industries', kind: 'Imprimante Brother' },
  'F01898': { vendor: 'Apple, Inc.', kind: 'iPhone ou Mac' },
  'B827EB': { vendor: 'Raspberry Pi Foundation', kind: 'Petit ordinateur Raspberry Pi' },
  'FCECDA': { vendor: 'Ubiquiti Inc', kind: 'Borne ou switch UniFi' },
  'F8BC12': { vendor: 'Dell Inc.', kind: 'PC Dell' },
  '00155D': { vendor: 'Microsoft Corporation', kind: 'Machine virtuelle Hyper-V' },
  '000C29': { vendor: 'VMware, Inc.', kind: 'Machine virtuelle VMware' },
};
export const hex12 = (t) => String(t).toUpperCase().replace(/[^0-9A-F]/g, '');
export const vendorOf = (mac) => OUI[hex12(mac).slice(0, 6)] || null;
export const sameMac = (a, b) => hex12(a).length === 12 && hex12(a) === hex12(b);

// Fabriquer une MAC d'un fabricant donné, écrite à la façon Windows (AA-BB-CC-DD-EE-FF).
const hx = () => rint(0, 255).toString(16).toUpperCase().padStart(2, '0');
export function macFrom(prefix) {
  const p = hex12(prefix);
  return [p.slice(0, 2), p.slice(2, 4), p.slice(4, 6), hx(), hx(), hx()].join('-');
}
export const randomOui = (except = []) => pick(Object.keys(OUI).filter((k) => !except.includes(k)));

// Les autres façons d'écrire la même MAC.
export const macStyles = (mac) => {
  const p = hex12(mac).match(/../g);
  return { windows: p.join('-'), unifi: p.join(':').toLowerCase(), arp: p.join('-').toLowerCase(), cisco: [p[0] + p[1], p[2] + p[3], p[4] + p[5]].join('.').toLowerCase() };
};

// Le site web : on tape une MAC (ou son début), il répond le fabricant.
export function ouiSite(S) {
  const input = h('input', { placeholder: 'ex. 80-5E-C0-…  ou  80:5e:c0:…', autocomplete: 'off', spellcheck: 'false' });
  const res = h('div');
  const go = (e) => {
    e?.preventDefault();
    const p = hex12(input.value).slice(0, 6);
    if (p.length < 6) { res.replaceChildren(h('p', { class: 'oui-res none' }, 'Tape au moins les 6 premiers caractères de l’adresse MAC.')); S.emit('oui-lookup', { prefix: p, vendor: null, short: true }); return; }
    const o = OUI[p];
    res.replaceChildren(o
      ? h('div', { class: 'oui-res' }, h('small', {}, `Préfixe ${p.match(/../g).join(':')}`), h('br'), h('b', {}, o.vendor))
      : h('div', { class: 'oui-res none' }, h('small', {}, `Préfixe ${p.match(/../g).join(':')}`), h('br'), h('b', {}, 'Fabricant inconnu'), h('p', {}, 'Vérifie que tu as recopié les 6 premiers caractères de la bonne MAC.')));
    S.emit('oui-lookup', { prefix: p, vendor: o?.vendor || null });
  };
  return h('div', { class: 'oui-site' },
    h('h3', {}, '🔎 MAC Vendor Lookup'),
    h('p', {}, 'Recherche du fabricant d’une carte réseau à partir de son adresse MAC (les 6 premiers caractères suffisent).'),
    h('form', { onsubmit: go }, input, h('button', {}, 'Rechercher')),
    res);
}
