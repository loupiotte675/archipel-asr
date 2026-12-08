// Petits outils pour fabriquer l'interface.

export function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat(Infinity)) {
    if (k == null || k === false) continue;
    e.append(k.nodeType ? k : document.createTextNode(String(k)));
  }
  return e;
}

// Fenêtre par-dessus l'écran. Renvoie la fonction qui la ferme.
export function modal(content, { parent = document.body, onDismiss } = {}) {
  const box = h('div', { class: 'modal card', role: 'dialog', 'aria-modal': 'true' }, content);
  const back = h('div', { class: 'modal-back' }, box);
  if (onDismiss) back.addEventListener('click', (e) => { if (e.target === back) onDismiss(); });
  parent.append(back);
  return () => back.remove();
}

export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const shuffle = (a) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
