// Simulateur de l'« Invite de commandes » de Windows 10.
import { h, wait } from '../ui.js';

const ICON = `<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="0.5" y="1.5" width="15" height="13" fill="#0c0c0c" stroke="#777"/><rect x="0.5" y="1.5" width="15" height="2.5" fill="#c6c6c6"/><path d="M3 7l2.5 2L3 11" stroke="#ddd" fill="none"/><path d="M7 11h4" stroke="#ddd"/></svg>`;

export const PS_ICON = `<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="0.5" y="1.5" width="15" height="13" rx="1.5" fill="#012456" stroke="#3b6aa8"/><path d="M3.5 5l3 2.5-3 2.5" stroke="#fff" stroke-width="1.3" fill="none"/><path d="M7.5 11h4.5" stroke="#fff" stroke-width="1.3"/></svg>`;

export function createCmd({ user, onCommand, ps = false }) {
  let prompt = `${ps ? "PS " : ""}C:\\Users\\${user}>`;
  const out = h('pre', { class: 'cmd-out' });
  const input = h('input', {
    class: 'cmd-in', type: 'text', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off',
    spellcheck: 'false', enterkeyhint: 'send', 'aria-label': 'Tape une commande',
  });
  const promptEl = h('span', { class: 'cmd-prompt' }, prompt);
  const form = h('form', { class: 'cmd-line', onsubmit: submit }, promptEl, input);
  const body = h('div', { class: 'cmd-body' + (ps ? ' ps' : ''), onclick: () => { if (!getSelection().toString()) input.focus({ preventScroll: true }); } }, out, form);
  const titleBar = h('div', { class: 'win-title', html: `${ps ? PS_ICON : ICON}<span>${ps ? 'Windows PowerShell' : 'Invite de commandes'}</span><span class="ctl"><span>&#x2014;</span><span>&#x2610;</span><span>&#x2715;</span></span>` });
  const el = h('div', { class: 'win' }, titleBar, body);

  const hist = [];
  let hi = 0, busy = false, cleared = false;
  const scroll = () => { body.scrollTop = body.scrollHeight; };
  const io = {
    print(t) { out.append(t); scroll(); },
    clear() { out.textContent = ''; cleared = true; },
    setPrompt(p) { prompt = p; promptEl.textContent = p; },
    wait,
  };
  io.print(ps ? 'Windows PowerShell\nCopyright (C) Microsoft Corporation. Tous droits réservés.\n\n' : 'Microsoft Windows [version 10.0.19045.5247]\n(c) Microsoft Corporation. Tous droits réservés.\n\n');

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const raw = input.value;
    input.value = '';
    io.print(prompt + (io.secret ? '' : raw) + '\n');
    if (raw.trim()) { hist.push(raw); hi = hist.length; }
    busy = true; cleared = false;
    form.classList.add('busy'); input.readOnly = true;
    try { await onCommand(raw.trim(), io); } finally {
      busy = false;
      form.classList.remove('busy'); input.readOnly = false;
      if (raw.trim() && !cleared && !io.noBlank) io.print('\n');
      scroll();
    }
  }
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' && hi > 0) { input.value = hist[--hi]; e.preventDefault(); }
    if (e.key === 'ArrowDown') { hi = Math.min(hist.length, hi + 1); input.value = hist[hi] || ''; e.preventDefault(); }
  });

  return {
    el, io, body,
    focus: () => input.focus({ preventScroll: true }),
    setInput(text) { input.value = text; input.focus({ preventScroll: true }); },
  };
}
