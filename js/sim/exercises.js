// Exercices interactifs pour les leçons (zones 0) et les calculs : c'est le joueur qui trouve la réponse.
// exercises(S, list) → { el }. Chaque exercice terminé envoie S.emit('ex-done', { id }) ; une erreur : 'ex-wrong'.
// Types :
//   sort   : { cats: [{ id, label }], items: [{ t, cat, why }] }        → toucher un élément, puis sa case
//   order  : { items: ['1er', '2e', …], labels?: { top, bottom } }       → toucher dans le bon ordre
//   binary : { values: [n…], mode: 'bits' | 'num' }                      → allumer les lampes / lire les lampes
//   ask    : { questions: [{ q, a: ['réponse'…] | (txt) => bool, ph, why, unit }] } → écrire la valeur trouvée
//   choose : { questions: [{ q, options: [{ t, ok, f }] }] }              → choisir la bonne réponse
import { h, shuffle } from '../ui.js';

export const norm = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim();
const WEIGHTS = [128, 64, 32, 16, 8, 4, 2, 1];

export function exercises(S, list) {
  const el = h('div', { class: 'ex-wrap' });
  el.__ex = list; // pour les tests automatiques
  const state = list.map((x) => !!S.exFaits?.includes(x.id)); // mission reprise : les exercices déjà faits restent faits
  function draw() {
    const cur = state.findIndex((d) => !d);
    el.replaceChildren(...list.map((x, i) => {
      if (state[i]) return h('div', { class: 'ex-card done' }, h('b', {}, `✓ ${x.title}`));
      if (i !== cur) return h('div', { class: 'ex-card locked' }, h('span', {}, `🔒 ${x.title}`));
      return card(x, i);
    }));
  }
  function finish(i) {
    state[i] = true;
    S.exFait?.(list[i].id);
    S.emit('ex-done', { id: list[i].id });
    draw();
    el.querySelector('.ex-card:not(.done):not(.locked)')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function card(x, i) {
    const fb = h('p', { class: 'ex-fb', hidden: true });
    const say = (t, ok) => { fb.hidden = !t; fb.textContent = t || ''; fb.className = 'ex-fb' + (ok ? ' ok' : ''); };
    const wrong = (why, data = {}) => { say(why || 'Pas tout à fait. Relis l’explication et réessaie.', false); S.emit('ex-wrong', { id: x.id, ...data }); };
    const body = KINDS[x.kind](x, { done: () => finish(i), wrong, say });
    return h('div', { class: 'ex-card' }, h('h3', {}, x.title), x.intro ? h('p', { class: 'ex-intro' }, x.intro) : null, x.extra ? x.extra() : null, body, fb);
  }
  draw();
  return { el };
}

const KINDS = {
  sort(x, { done, wrong, say }) {
    let sel = null;
    const placed = new Set();
    const pool = h('div', { class: 'ex-pool' });
    const bins = h('div', { class: 'ex-bins' });
    const items = shuffle(x.items);
    function draw() {
      pool.replaceChildren(...items.filter((it) => !placed.has(it)).map((it) => h('button', { class: 'ex-chip' + (sel === it ? ' sel' : ''), onclick: () => { sel = it; say(''); draw(); } }, it.t)));
      bins.replaceChildren(...x.cats.map((c) => h('button', { class: 'ex-bin' + (sel ? ' ready' : ''), onclick: () => drop(c) },
        h('b', {}, c.label), h('div', { class: 'ex-in' }, items.filter((it) => placed.has(it) && it.cat === c.id).map((it) => h('span', { class: 'ex-chip ok' }, it.t))))));
    }
    function drop(c) {
      if (!sel) return say('Touche d’abord une étiquette, puis la case où elle va.');
      if (sel.cat !== c.id) { const s = sel; sel = null; draw(); return wrong(s.why ? `« ${s.t} » ne va pas dans « ${c.label} ». ${s.why}` : `« ${s.t} » ne va pas dans « ${c.label} ».`, { item: s.t }); }
      placed.add(sel); sel = null; say(''); draw();
      if (placed.size === items.length) done();
    }
    draw();
    return h('div', {}, h('p', { class: 'ex-how' }, 'Touche une étiquette, puis la case où elle va.'), pool, bins);
  },

  order(x, { done, wrong, say }) {
    let k = 0;
    const got = h('ol', { class: 'ex-got' });
    const pool = h('div', { class: 'ex-pool' });
    const items = shuffle(x.items);
    function draw() {
      got.replaceChildren(...x.items.slice(0, k).map((t) => h('li', {}, t)));
      pool.replaceChildren(...items.filter((t) => !x.items.slice(0, k).includes(t)).map((t) => h('button', { class: 'ex-chip', onclick: () => tap(t) }, t)));
    }
    function tap(t) {
      if (t !== x.items[k]) return wrong(x.why?.(k, t) || `Pas encore « ${t} ». Qu’est-ce qui vient ${k ? `juste après « ${x.items[k - 1]} »` : 'en premier'} ?`, { item: t });
      k++; say(''); draw();
      if (k === x.items.length) done();
    }
    draw();
    return h('div', {}, x.labels?.top ? h('p', { class: 'ex-how' }, x.labels.top) : h('p', { class: 'ex-how' }, 'Touche les étiquettes dans le bon ordre.'), got, pool, x.labels?.bottom ? h('p', { class: 'ex-how' }, x.labels.bottom) : null);
  },

  binary(x, { done, wrong, say }) {
    let k = 0, lamps = [];
    const wrap = h('div');
    function draw() {
      const n = x.values[k];
      const bits = WEIGHTS.map((w) => !!(n & w));
      if (x.mode === 'num') lamps = bits;
      else lamps = WEIGHTS.map(() => false);
      const row = h('div', { class: 'ex-lamps' });
      const total = h('span', { class: 'ex-total' });
      const field = h('input', { class: 'ex-input', inputmode: 'numeric', placeholder: 'le nombre', 'aria-label': 'Le nombre' });
      const drawLamps = () => {
        row.replaceChildren(...WEIGHTS.map((w, i) => h('button', { class: 'ex-lamp' + (lamps[i] ? ' on' : ''), disabled: x.mode === 'num', onclick: () => { lamps[i] = !lamps[i]; drawLamps(); } },
          h('span', { class: 'bulb' }, lamps[i] ? '💡' : '⚫'), h('b', {}, lamps[i] ? '1' : '0'), h('small', {}, w))));
        total.textContent = x.mode === 'bits' ? `Total des lampes allumées : ${WEIGHTS.reduce((a, w, i) => a + (lamps[i] ? w : 0), 0)}` : '';
      };
      drawLamps();
      const check = () => {
        const got = x.mode === 'bits' ? WEIGHTS.reduce((a, w, i) => a + (lamps[i] ? w : 0), 0) : parseInt(field.value, 10);
        if (got !== n) return wrong(x.mode === 'bits' ? `Tes lampes font ${got}, pas ${n}. Astuce : commence par la plus grosse lampe qui « rentre » dans ${n}.` : 'Ce n’est pas ça. Additionne les nombres écrits sous les lampes allumées (💡).', { got, want: n });
        say(`✓ ${n} = ${bits.map((b) => (b ? 1 : 0)).join('')}`, true);
        k++;
        if (k === x.values.length) done(); else setTimeout(draw, 900);
      };
      wrap.replaceChildren(
        h('p', { class: 'ex-q' }, x.mode === 'bits' ? `Allume les lampes pour écrire ${n}` : 'Quel nombre ces lampes écrivent-elles ?', h('small', { class: 'muted' }, `  (${k + 1}/${x.values.length})`)),
        row, x.mode === 'bits' ? total : field,
        h('button', { class: 'btn primary', onclick: check }, 'Vérifier'));
    }
    draw();
    return wrap;
  },

  ask(x, { done, wrong, say }) {
    let k = 0;
    const wrap = h('div');
    function draw() {
      const q = x.questions[k];
      const field = h('input', { class: 'ex-input', placeholder: q.ph || 'ta réponse', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Ta réponse' });
      const check = (e) => {
        e?.preventDefault();
        const t = field.value;
        const ok = typeof q.a === 'function' ? q.a(t) : q.a.some((a) => norm(a) === norm(t));
        if (!ok) return wrong(typeof q.why === 'function' ? q.why(t) : q.why, { q: k, got: t });
        say(`✓ ${q.ok || 'Exact.'}`, true);
        k++;
        if (k === x.questions.length) done(); else setTimeout(draw, 900);
      };
      wrap.replaceChildren(h('form', { class: 'ex-ask', onsubmit: check },
        h('p', { class: 'ex-q' }, q.q, x.questions.length > 1 ? h('small', { class: 'muted' }, `  (${k + 1}/${x.questions.length})`) : null),
        h('div', { class: 'ex-row' }, field, q.unit ? h('span', {}, q.unit) : null, h('button', { class: 'btn primary', type: 'submit' }, 'Vérifier'))));
    }
    draw();
    return wrap;
  },

  choose(x, { done, wrong, say }) {
    let k = 0;
    const wrap = h('div');
    function draw() {
      const q = x.questions[k];
      wrap.replaceChildren(h('p', { class: 'ex-q' }, q.q, x.questions.length > 1 ? h('small', { class: 'muted' }, `  (${k + 1}/${x.questions.length})`) : null),
        h('div', { class: 'quiz-opts' }, shuffle(q.options).map((o) => h('button', {
          class: 'btn', onclick: (ev) => {
            if (!o.ok) { ev.currentTarget.classList.add('wrong'); return wrong(o.f, { q: k }); }
            ev.currentTarget.classList.add('right'); say(`✓ ${o.f || 'Exact.'}`, true);
            k++;
            if (k === x.questions.length) done(); else setTimeout(draw, 1100);
          },
        }, o.t))));
    }
    draw();
    return wrap;
  },
};

// Les objectifs qui suivent une liste d'exercices (un objectif par exercice).
export const exObjectives = (list) => list.map((x) => ({
  text: x.goal || x.title,
  hints: x.hints || ['Relis le petit texte au-dessus de l’exercice : la réponse s’appuie dessus.', 'Reviens au schéma (🗺️) et aux comparaisons du début.'],
  solution: x.solution || 'Prends ton temps : chaque erreur affiche une explication.',
  done: (e) => e.type === 'ex-done' && e.id === x.id,
}));
