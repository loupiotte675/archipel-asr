// L'appel d'un utilisateur au support : on choisit ses questions, la personne répond, on prend des notes.
// phoneCall({ S, who: { name, service, host }, opening, questions: [{ id, q, a, note?, kind?: 'open'|'closed'|'bad' }], mood? })
// Évènements : call-ask { id, kind, note }, call-note { text } (une note écrite à la main).
import { h } from '../ui.js';

export function phoneCall({ S, who, opening, questions, mood = '🙂' }) {
  const asked = new Set();
  const notes = [];
  const chat = h('div', { class: 'call-chat', 'aria-live': 'polite' });
  const qs = h('div', { class: 'call-qs' });
  const pad = h('ul', { class: 'call-pad' });
  const say = (who2, text) => { chat.append(h('div', { class: 'call-b ' + who2 }, text)); chat.scrollTop = chat.scrollHeight; };
  function drawQs() {
    qs.replaceChildren(...questions.map((x) => h('button', { class: 'call-q' + (asked.has(x.id) ? ' done' : ''), type: 'button', disabled: asked.has(x.id), onclick: () => ask(x) }, x.q)));
  }
  function drawPad() { pad.replaceChildren(...(notes.length ? notes.map((n) => h('li', {}, n)) : [h('li', { class: 'muted' }, 'Rien encore. Pose tes questions.')])); }
  function ask(x) {
    asked.add(x.id);
    say('me', x.q);
    setTimeout(() => { say('them', typeof x.a === 'function' ? x.a() : x.a); if (x.note) { notes.push(x.note); drawPad(); } S.emit('call-ask', { id: x.id, kind: x.kind || 'open', note: x.note || null }); }, 250);
    drawQs();
  }
  const free = h('input', { class: 'call-in', placeholder: 'Ajouter une note à la main…', 'aria-label': 'Note' });
  const el = h('div', { class: 'call' },
    h('div', { class: 'call-head' }, h('span', { class: 'call-dot' }), h('b', {}, `📞 Appel en cours · ${who.name}`), h('small', {}, [who.service, who.host].filter(Boolean).join(' · ')), h('span', { class: 'call-mood' }, mood)),
    chat,
    h('div', { class: 'call-cols' },
      h('div', {}, h('h4', {}, '❓ Ce que tu peux demander'), qs),
      h('div', {}, h('h4', {}, '📝 Tes notes'), pad, h('form', { class: 'call-form', onsubmit: (e) => { e.preventDefault(); const t = free.value.trim(); if (!t) return; notes.push(t); free.value = ''; drawPad(); S.emit('call-note', { text: t }); } }, free, h('button', { class: 'btn', type: 'submit' }, '＋')))));
  say('them', opening);
  drawQs(); drawPad();
  return { el, notes, asked, setMood: (m) => { el.querySelector('.call-mood').textContent = m; }, say };
}
