// Le moteur commun de toutes les missions. Toujours le même déroulé :
// Ticket → Schéma → Simulateur (avec objectifs, indices, questions) → Bilan.
import { h, modal, shuffle } from './ui.js';

/*
Une mission se décrit avec :
  id, island, zone, title, minutes, words: [ids du carnet]
  variant()            → v : les détails qui changent à chaque partie (noms, adresses…)
  ticket(v)            → { from, service, host, category, subject, message }
  schema(v, st)        → dessin SVG (st = état de la mission, qui change pendant le jeu)
  notes(v)             → 2-3 phrases sous le schéma
  kid(v)               → « Pour comprendre » : une image simple
  start(v)             → texte du bouton qui ouvre le simulateur
  where(v)             → titre au-dessus des objectifs (« Sur le PC de Julie »)
  sim(v, S)            → l'élément du simulateur. S.emit(type, data) signale une action,
                         S.st est l'état partagé, S.coach(texte) affiche un conseil, S.setInput = fonction (facultatif)
  objectives: [{ text, done(e, v, st) → vrai quand l'action e réussit l'objectif, hints: [2 indices], solution, type?: 'cmd' }]
  quizzes: [{ after: n° d'objectif, q(v, late), options(v) → [{ t, ok?, f }] }]
  lesson(v)            → 3 lignes du bilan
  flemme(v)            → 1 ligne du bilan en mode flemme
*/
export function mission(def) {
  return { ...def, flemme: true, start: (root, ctx) => run(root, ctx, def) };
}

function run(root, ctx, def) {
  const v = def.variant();
  const st = { ...(def.state?.(v) || {}) };
  const done = def.objectives.map(() => false);
  const hint = def.objectives.map(() => 0);
  const asked = def.quizzes?.map(() => false) || [];
  const queue = [];
  let coach = '', finished = false, quizOpen = false;
  const phases = ctx.flemme ? ['Mission', 'Bilan'] : ['Ticket', 'Schéma', 'Mission', 'Bilan'];

  const steps = h('div', { class: 'steps', 'aria-hidden': 'true' });
  const head = h('header', { class: 'm-head' },
    h('button', { class: 'btn ghost', onclick: ctx.onExit }, '✕ Quitter'),
    h('div', { class: 'm-title' }, (ctx.flemme ? '😴 Mode flemme · ' : '') + `${ctx.islandName} · Zone ${def.zone + 1}`, h('b', {}, def.title)),
    steps);
  const body = h('div', { class: 'm-body' });
  root.replaceChildren(head, body);

  function go(p) {
    const i = phases.indexOf(p);
    steps.replaceChildren(...phases.map((_, k) => h('i', { class: k < i ? 'done' : k === i ? 'on' : '' })));
    body.replaceChildren(...VIEWS[p]().filter(Boolean));
    root.scrollTop = 0;
  }

  const t = def.ticket(v);
  const ticketCard = (status) => h('div', { class: 'ticket card' },
    h('div', { class: 't-top' }, h('span', {}, `Ticket n° ${v.ticket || 2000 + def.zone * 137}`), h('span', { class: 'pill' + (status === 'Résolu' ? ' ok' : '') }, status)),
    h('dl', { class: 't-fields' },
      h('dt', {}, 'Demandeur'), h('dd', {}, t.from),
      t.service ? [h('dt', {}, 'Service'), h('dd', {}, t.service)] : null,
      t.host ? [h('dt', {}, 'Poste'), h('dd', {}, t.host)] : null,
      h('dt', {}, 'Catégorie'), h('dd', {}, t.category)),
    h('div', { class: 't-subject' }, `Objet : ${t.subject}`),
    h('div', { class: 't-msg' }, t.message));
  const schemaCard = () => def.schema ? h('div', { class: 'schema card', html: def.schema(v, st) }) : null;

  // ---------- Objectifs, indices, conseils ----------
  const objList = h('ol', { class: 'obj' });
  const hintBox = h('div');
  const coachLine = h('p', { class: 'coach-line' });
  const quizBox = h('div');
  const current = () => done.findIndex((d) => !d);
  const S = {
    st, v,
    emit(type, data = {}) {
      const e = { type, ...data };
      def.react?.(e, v, st, S); // conseils personnalisés selon ce que fait le joueur
      def.objectives.forEach((o, i) => { if (!done[i] && o.done(e, v, st)) complete(i); });
    },
    coach(text) { coach = text; refresh(); },
    setInput: null,
  };

  function refresh() {
    const cur = current();
    objList.replaceChildren(...def.objectives.map((o, i) => h('li', { class: done[i] ? 'done' : i === cur ? 'now' : '' }, o.text)));
    coachLine.textContent = coach;
    coachLine.hidden = !coach;
    const lvl = cur >= 0 ? hint[cur] : 0;
    if (cur < 0 || lvl === 0) { hintBox.replaceChildren(); return; }
    const o = def.objectives[cur];
    const val = (x) => (typeof x === 'function' ? x(v, st) : x);
    const sol = val(o.solution);
    hintBox.replaceChildren(h('div', { class: 'hint' },
      lvl <= 2 ? `💡 ${val(val(o.hints)[lvl - 1])}` : (o.type === 'cmd' ? ['💡 La commande à taper : ', h('code', {}, sol)] : `✅ La solution : ${sol}`),
      lvl === 3 && o.type === 'cmd' && S.setInput ? h('div', {}, h('button', { class: 'btn', onclick: () => S.setInput(sol) }, '⌨️ L’écrire pour moi')) : null));
  }
  function moreHint() { const cur = current(); if (cur < 0) return; hint[cur] = Math.min(3, hint[cur] + 1); refresh(); }

  function complete(i) {
    if (done[i]) return;
    done[i] = true;
    refresh();
    def.quizzes?.forEach((q, k) => { if (q.after === i && !asked[k]) queue.push(k); });
    setTimeout(nextQuiz, 700);
  }
  function maybeFinish() {
    if (finished || quizOpen || !done.every(Boolean)) return;
    const left = asked.findIndex((a) => !a);
    if (left >= 0) { queue.push(left); nextQuiz(true); return; }
    finished = true;
    setTimeout(() => go('Bilan'), 900);
  }

  // ---------- Questions (sous le simulateur, pour pouvoir relire l'écran) ----------
  function nextQuiz(late = false) {
    if (quizOpen) return;
    const k = queue.shift();
    if (k == null || asked[k]) { maybeFinish(); return; }
    quizOpen = true;
    const q = def.quizzes[k];
    const fb = h('div');
    const opts = shuffle(q.options(v)).map((a) => {
      const b = h('button', {
        class: 'btn', onclick: () => {
          b.classList.add(a.ok ? 'right' : 'wrong');
          fb.replaceChildren(h('div', { class: 'feedback' + (a.ok ? ' ok' : '') }, a.f,
            a.ok ? h('button', { class: 'btn primary big', onclick: () => { asked[k] = true; quizOpen = false; quizBox.replaceChildren(); nextQuiz(); } }, done.every(Boolean) ? 'Continuer →' : 'Je continue →') : null));
          if (a.ok) opts.forEach((o) => { o.disabled = true; });
          fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        },
      }, a.t);
      return b;
    });
    const card = h('div', { class: 'card quiz' }, h('h2', {}, '🤔 Une question'), h('p', {}, q.q(v, late || done.every(Boolean), st)), h('div', { class: 'quiz-opts' }, opts), fb);
    quizBox.replaceChildren(card);
    card.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }

  function showSchema() {
    let close = () => {};
    close = modal([schemaCard(), h('button', { class: 'btn big', onclick: () => close() }, 'Fermer')], { parent: root, onDismiss: () => close() });
  }

  const VIEWS = {
    Ticket: () => [
      ticketCard('Nouveau'),
      h('p', { class: 'coach' }, def.intro?.(v) || '🧭 Tu es le technicien. Avant de toucher à quoi que ce soit, regardons le schéma.'),
      h('button', { class: 'btn primary big', onclick: () => go('Schéma') }, 'Voir le schéma →'),
    ],
    'Schéma': () => [
      schemaCard(),
      def.kid ? h('div', { class: 'kid' }, h('b', {}, '🧒 Pour comprendre'), h('p', {}, def.kid(v))) : null,
      h('ul', { class: 'legend' }, def.notes(v).map((n) => h('li', {}, n))),
      h('button', { class: 'btn primary big', onclick: () => go('Mission') }, def.start?.(v) || 'Commencer →'),
    ],
    Mission: () => {
      const simEl = def.sim(v, S);
      refresh();
      return [
        ctx.flemme ? h('div', { class: 'flemme-banner' }, `😴 Ticket : « ${t.subject} » (${t.from}). ${t.short || ''}`) : null,
        h('div', { class: 'objectives card' },
          h('h3', {}, def.where?.(v) || 'Ta mission'),
          def.memo ? h('div', { class: 'memo' }, def.memo(v)) : null,
          objList, coachLine, hintBox,
          h('div', { class: 'tools' },
            h('button', { class: 'btn', onclick: moreHint }, '💡 Indice'),
            def.schema ? h('button', { class: 'btn', onclick: showSchema }, '🗺️ Schéma') : null)),
        simEl,
        quizBox,
      ];
    },
    Bilan: () => {
      const added = ctx.complete();
      const newWords = added.length ? h('p', { class: 'new-words muted' }, `📖 Nouveau dans ton carnet : ${added.join(', ')}.`) : null;
      if (ctx.flemme) return [
        h('div', { class: 'done-head' }, h('div', { class: 'big-emoji' }, '😴✅'), h('h2', {}, 'C’est fait !')),
        h('p', { class: 'flemme-line card learned' }, def.flemme(v)),
        newWords,
        h('p', { class: 'coach' }, 'C’est tout pour aujourd’hui, et c’est très bien.'),
        h('button', { class: 'btn primary big', onclick: ctx.onExit }, '🗺️ Retour à la carte'),
      ];
      return [
        h('div', { class: 'done-head' }, h('div', { class: 'big-emoji' }, '✅'), h('h2', {}, 'Mission réussie'), h('p', { class: 'muted' }, t.solved || '')),
        ticketCard('Résolu'),
        h('div', { class: 'learned card' }, h('b', {}, 'Ce que tu viens de faire'), h('ol', {}, def.lesson(v).map((l) => h('li', {}, l)))),
        newWords,
        h('div', { class: 'row' },
          h('button', { class: 'btn', onclick: ctx.replay }, '🔁 Rejouer (autre variante)'),
          h('button', { class: 'btn primary', onclick: ctx.onExit }, '🗺️ Retour à la carte')),
      ];
    },
  };

  go(phases[0]);
}

// Petit outil pour écrire du code dans les textes : c('ipconfig')
export const c = (t) => h('code', {}, t);
