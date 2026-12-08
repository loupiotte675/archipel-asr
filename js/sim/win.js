// Briques d'interface Windows 10 : fenêtres, barre des tâches, boîtes de dialogue, champs d'adresse IP.
import { h } from '../ui.js';

export const ICONS = {
  cmd: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="0.5" y="1.5" width="15" height="13" fill="#0c0c0c" stroke="#777"/><rect x="0.5" y="1.5" width="15" height="2.5" fill="#c6c6c6"/><path d="M3 7l2.5 2L3 11" stroke="#ddd" fill="none"/><path d="M7 11h4" stroke="#ddd"/></svg>',
  net: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="1" y="2" width="11" height="8" rx="1" fill="#2d7dd2"/><rect x="2" y="3" width="9" height="6" fill="#9cd0ff"/><rect x="5" y="10" width="3" height="2" fill="#666"/><path d="M12 12h3v3h-3z" fill="#3a3"/><path d="M8 12v1.5h4" stroke="#555" fill="none"/></svg>',
  adapter: '<svg width="44" height="44" viewBox="0 0 44 44"><rect x="4" y="6" width="30" height="22" rx="2" fill="#2d7dd2"/><rect x="6" y="8" width="26" height="18" fill="#9cd0ff"/><rect x="15" y="28" width="8" height="5" fill="#777"/><rect x="10" y="33" width="18" height="3" rx="1" fill="#999"/><path d="M34 30h6v8h-6z" fill="#4a4"/><path d="M28 34h6" stroke="#555" stroke-width="2"/></svg>',
  windows: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M1 3l6-1v6H1zM8 2l7-1v7H8zM1 9h6v6l-6-1zM8 9h7v7l-7-1z" fill="#fff"/></svg>',
  folder: '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M1 3h5l1.5 1.5H15V14H1z" fill="#f2c94c"/><path d="M1 6h14v8H1z" fill="#f7d774"/></svg>',
  server: '<svg width="16" height="16" viewBox="0 0 16 16"><rect x="3" y="1" width="10" height="14" rx="1" fill="#5b6770"/><rect x="5" y="3" width="6" height="1.5" fill="#cfd6dc"/><rect x="5" y="6" width="6" height="1.5" fill="#cfd6dc"/><circle cx="8" cy="12" r="1" fill="#3ddc72"/></svg>',
};

// Une fenêtre Windows 10 (barre de titre blanche, boutons à droite).
export function winFrame({ title, icon = '', body, cls = '', dialog = false, onClose }) {
  const ctl = dialog
    ? h('span', { class: 'ctl' }, h('span', { class: 'x', onclick: onClose }, '✕'))
    : h('span', { class: 'ctl' }, h('span', {}, '—'), h('span', {}, '☐'), h('span', { class: 'x', onclick: onClose }, '✕'));
  return h('div', { class: `win ${dialog ? 'dlg' : ''} ${cls}` },
    h('div', { class: 'win-title' }, icon ? h('span', { class: 'ico', html: icon }) : null, h('span', { class: 'ttl' }, title), ctl),
    body);
}

// Un petit bureau Windows : une fenêtre visible à la fois, et la barre des tâches pour passer de l'une à l'autre.
export function desktop(apps, { start } = {}) {
  const stage = h('div', { class: 'desk-stage' });
  const bar = h('div', { class: 'taskbar' });
  const el = h('div', { class: 'desk' }, stage, bar);
  const layers = h('div', { class: 'desk-layers' });
  let current = null;
  function show(id) {
    current = id;
    for (const a of apps) a.el.hidden = a.id !== id;
    bar.replaceChildren(
      h('span', { class: 'tb-start', html: ICONS.windows }),
      ...apps.map((a) => h('button', { class: 'tb-app' + (a.id === id ? ' on' : ''), title: a.title, onclick: () => show(a.id) }, h('span', { html: a.icon }), h('span', { class: 'tb-lbl' }, a.short || a.title))));
  }
  stage.append(...apps.map((a) => a.el), layers);
  show(start || apps[0].id);
  return {
    el, show, get current() { return current; },
    // Ouvre une boîte de dialogue par-dessus les fenêtres. Renvoie la fonction qui la ferme.
    openDialog(dlgEl) { const wrap = h('div', { class: 'desk-dialog' }, dlgEl); layers.append(wrap); wrap.scrollIntoView({ block: 'nearest' }); return () => wrap.remove(); },
  };
}

// Petite boîte de message Windows (information, avertissement, erreur). Renvoie une promesse : le bouton choisi.
export function msgBox(desk, { title, text, icon = 'info', buttons = ['OK'] }) {
  const ico = { info: 'ℹ️', warn: '⚠️', err: '⛔', ask: '❓' }[icon];
  return new Promise((resolve) => {
    const close = desk.openDialog(winFrame({
      title, dialog: true, cls: 'msgbox', onClose: () => { close(); resolve(null); },
      body: h('div', { class: 'win-body dlg-body' },
        h('div', { class: 'wmsg-txt' }, h('span', { class: 'wmsg-ico' }, ico), h('div', {}, text)),
        h('div', { class: 'brow end' }, buttons.map((b, i) => btn(b, () => { close(); resolve(b); }, { primary: i === 0 })))),
    }));
  });
}

export const btn = (label, onclick, opts = {}) => h('button', { class: 'wbtn' + (opts.primary ? ' def' : ''), type: 'button', onclick, disabled: opts.disabled }, label);

// Champ d'adresse IP à 4 cases, comme dans Windows.
export function ipField(value = '', { onFocus } = {}) {
  const parts = value ? value.split('.') : ['', '', '', ''];
  const boxes = parts.map((p) => h('input', { class: 'ipo', inputmode: 'decimal', value: p, 'aria-label': 'octet', autocomplete: 'off' }));
  const clean = (t) => { const d = t.replace(/\D/g, '').slice(0, 3); return d && +d > 255 ? '255' : d; };
  boxes.forEach((b, i) => {
    b.addEventListener('input', () => {
      const raw = b.value;
      // Un point (ou une adresse collée en entier) remplit les cases suivantes, comme dans Windows.
      if (/[.,]/.test(raw)) {
        const pieces = raw.split(/[.,]/);
        b.value = clean(pieces[0]);
        if (pieces.length === 2 && pieces[1] === '') { if (b.value) boxes[i + 1]?.focus(); return; }
        let k = i + 1;
        for (const p of pieces.slice(1)) { if (!boxes[k]) break; boxes[k].value = clean(p); k++; }
        boxes[Math.min(k - 1, 3)].focus();
        return;
      }
      const d = raw.replace(/\D/g, '');
      b.value = clean(d);
      if (d.length > 3 && boxes[i + 1]) { boxes[i + 1].value = clean(d.slice(3)); boxes[i + 1].focus(); return; }
      if (b.value.length === 3) boxes[i + 1]?.focus();
    });
    b.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !b.value) boxes[i - 1]?.focus();
    });
    b.addEventListener('focus', () => { onFocus?.(); b.select(); });
  });
  const el = h('span', { class: 'ipf' }, boxes.flatMap((b, i) => (i ? [h('span', { class: 'dot' }, '.'), b] : [b])));
  return {
    el,
    get value() { const v = boxes.map((b) => b.value.trim()); return v.every((x) => x === '') ? '' : v.join('.'); },
    set value(t) { const p = t ? t.split('.') : ['', '', '', '']; boxes.forEach((b, i) => { b.value = p[i] ?? ''; }); },
    set disabled(d) { el.classList.toggle('off', d); boxes.forEach((b) => { b.disabled = d; }); },
    focus() { boxes[0].focus(); },
  };
}

export const validIp = (t) => /^(\d{1,3})(\.\d{1,3}){3}$/.test(t) && t.split('.').every((x) => +x <= 255);
