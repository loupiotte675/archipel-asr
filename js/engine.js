// Le moteur commun de toutes les missions. Toujours le même déroulé :
// Ticket → Schéma → Simulateur (avec objectifs, indices, questions) → Bilan.
import { h, modal, shuffle } from './ui.js';
import { ajusterTextes } from './schema.js';
import { get as stored, lireEnCours, garderEnCours, oublierEnCours } from './store.js';
import { expertOn, setExpert, aidesDe, poserAides, finirExpert } from './expert.js';

/*
Une mission se décrit avec :
  id, island, zone, title, minutes, words: [ids du carnet]
  variant()            → v : les détails qui changent à chaque partie (noms, adresses…)
  ticket(v)            → { from, service, host, category, subject, message }
  schema(v, st)        → dessin SVG (st = état de la mission, qui change pendant le jeu)
  notes(v)             → 2-3 phrases sous le schéma
  kid(v)               → « Pour comprendre » : la vraie chose, 2 à 4 phrases
  start(v)             → texte du bouton qui ouvre le simulateur
  where(v)             → titre au-dessus des objectifs (« Sur le PC de Julie »)
  sim(v, S)            → l'élément du simulateur. S.emit(type, data) signale une action,
                         S.st est l'état partagé, S.coach(texte) affiche un conseil, S.setInput = fonction (facultatif)
  objectives: [{ text, done(e, v, st) → vrai quand l'action e réussit l'objectif, hints: [2 indices], solution, type?: 'cmd' }]
  quizzes: [{ after: n° d'objectif, q(v, late), options(v) → [{ t, ok?, f }] }]
  lesson(v)            → 3 lignes du bilan
  flemme(v)            → 1 ligne du bilan en mode flemme
*/
// La consigne des missions : repliée par défaut sur téléphone, le choix du joueur est gardé.
const FOLD_KEY = 'archipel-consigne-repliee';
const foldPref = () => { try { const x = localStorage.getItem(FOLD_KEY); if (x !== null) return x === '1'; } catch { /* rien */ } return matchMedia('(max-width: 700px)').matches; };

const conseil = (texte) => h('div', { class: 'coach conseil' }, typeof texte === 'string' ? texte.replace(/^🧭\s*/, '') : texte);
const fete = () => h('div', { class: 'confettis', 'aria-hidden': 'true' }, ...Array.from({ length: 22 }, (_, i) => h('i', { style: `left:${(i * 4.6 + 2).toFixed(1)}%;--d:${((i * 37) % 60) / 100}s;--r:${(i * 83) % 360}deg;background:${['#f0b22a', '#2f8fd6', '#1fa37e', '#e8604c', '#8a6be0'][i % 5]}` })));

// Après « Remettre le simulateur au début » : le message affiché dans la mission relancée.
let vientDeRemettre = false;

export function mission(def) {
  return { ...def, flemme: true, start: (root, ctx) => run(root, ctx, def) };
}

// Les détails tirés au hasard (noms, adresses…) viennent d'une graine : la même graine redonne exactement la même mission.
export function avecGraine(graine, f) {
  const vrai = Math.random; let a = graine >>> 0;
  Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { return f(); } finally { Math.random = vrai; }
}

function run(root, ctx, def) {
  // Mission quittée au milieu : on la reprend, sauf si elle a changé depuis (mise à jour de l'appli).
  let repris = lireEnCours(def.id, ctx.flemme);
  if (repris && (repris.done?.length !== def.objectives.length || repris.asked?.length !== (def.quizzes?.length || 0))) repris = null;
  const graine = repris?.graine ?? ctx.graine ?? Math.floor(Math.random() * 4294967296);
  const v = avecGraine(graine, () => def.variant());
  // Une partie en cliquant, la suivante avec le raccourci (et ainsi de suite). ?route=clic|raccourci pour tester.
  const played = stored().missions[def.id]?.done || 0;
  v.route = new URLSearchParams(location.search).get('route') || repris?.route || (played % 2 ? 'raccourci' : 'clic');
  const st = { ...(avecGraine(graine ^ 0x5bd1e995, () => def.state?.(v)) || {}) };
  const done = repris ? [...repris.done] : def.objectives.map(() => false);
  const hint = def.objectives.map(() => 0);
  const asked = repris ? [...repris.asked] : def.quizzes?.map(() => false) || [];
  let dur = !!repris?.dur; // la solution a été montrée : la mission reviendra plus vite en révision
  const queue = [];
  let coach = '', finished = false, quizOpen = false;
  let relancee = false; // la mission a été relancée : l'ancien simulateur (minuteries en cours) ne compte plus
  const remis = vientDeRemettre; vientDeRemettre = false;
  let expert = !ctx.flemme && expertOn(), aides = repris ? aidesDe(def.id) : 0;
  const aide = () => { if (expert) { aides++; poserAides(def.id, aides); } };
  const etapes = () => (ctx.flemme ? ['Mission', 'Bilan'] : expert ? ['Ticket', 'Mission', 'Bilan'] : ['Ticket', 'Schéma', 'Mission', 'Bilan']);
  let phases = etapes();
  let phase = phases[0];
  const garder = () => { if (!relancee && !finished && phase !== 'Ticket') garderEnCours(def.id, ctx.flemme, { graine, route: v.route, phase, done: [...done], asked: [...asked], ex: [...S.exFaits], dur }); };

  const steps = h('div', { class: 'steps', 'aria-hidden': 'true' });
  const head = h('header', { class: 'm-head' },
    h('button', { class: 'btn ghost', onclick: ctx.onExit }, '✕ Quitter'),
    h('div', { class: 'm-title' }, (ctx.flemme ? '😴 Mode flemme · ' : '') + `${ctx.islandName} · ${ctx.zoneLabel || `Zone ${def.zone + 1}`}` + (def.boss ? ' · 👑 Boss' : ''), h('b', {}, def.title)),
    steps);
  const body = h('div', { class: 'm-body' });
  root.replaceChildren(head, body);

  function go(p) {
    const i = phases.indexOf(p);
    steps.replaceChildren(...phases.map((_, k) => h('i', { class: k < i ? 'done' : k === i ? 'on' : '' })));
    body.replaceChildren(...VIEWS[p]().filter(Boolean));
    root.scrollTop = 0;
    phase = p; garder();
  }

  let t = def.ticket(v);
  const ticketCard = (status) => h('div', { class: 'ticket card' },
    h('div', { class: 't-top' }, h('span', {}, `Ticket n° ${v.ticket || 2000 + def.zone * 137 + (def.n || 0) * 11}`), h('span', { class: 'pill' + (status === 'Résolu' ? ' ok' : '') }, status)),
    h('dl', { class: 't-fields' },
      h('dt', {}, 'Demandeur'), h('dd', {}, t.from),
      t.service ? [h('dt', {}, 'Service'), h('dd', {}, t.service)] : null,
      t.host ? [h('dt', {}, 'Poste'), h('dd', {}, t.host)] : null,
      h('dt', {}, 'Catégorie'), h('dd', {}, t.category)),
    h('div', { class: 't-subject' }, `Objet : ${t.subject}`),
    h('div', { class: 't-msg' }, t.message));
  const schemaCard = () => { if (!def.schema) return null; const el = h('div', { class: 'schema card', html: def.schema(v, st) }); requestAnimationFrame(() => ajusterTextes(el)); return el; };

  // « Pour comprendre » : chaque notion : ce que c'est, où on la voit, la panne typique.
  const compareCard = () => def.compare ? h('div', { class: 'compare' }, h('h3', {}, '💡 Pour comprendre'),
    def.kid ? h('p', { class: 'cmp-intro' }, def.kid(v)) : null,
    def.compare(v).map(([ico, word, like]) => h('div', { class: 'cmp-row' }, h('span', { class: 'cmp-ico' }, ico), h('b', {}, word), h('span', {}, like)))) : null;
  // « Deux façons d'y aller » : le chemin en cliquant et le raccourci, celui du jour mis en avant.
  const way = (s) => (Array.isArray(s) ? s.join(' → ') : s);
  const ROUTE = { clic: '🖱️ En cliquant', raccourci: '⌨️ Raccourci' };
  const pathsCard = (title = '🧭 Deux façons d’y aller', past = false) => def.paths ? h('div', { class: 'paths' }, h('h3', {}, title),
    def.paths(v).map((p) => [h('div', { class: 'path-goal' }, p.goal),
      ['clic', 'raccourci'].map((r) => h('div', { class: 'path-way' + (r === v.route ? ' today' : '') }, h('span', { class: 'tag' }, ROUTE[r] + ' :'), h('span', {}, way(p[r]))))]),
    h('p', { class: 'path-today' }, past ? `Tu viens de t’entraîner ${v.route === 'clic' ? 'en cliquant' : 'avec le raccourci'}. La prochaine fois : ${v.route === 'clic' ? 'le raccourci' : 'en cliquant'}.` : v.route === 'clic' ? 'Aujourd’hui, tu t’entraînes en cliquant. La prochaine fois : le raccourci.' : 'Aujourd’hui, tu t’entraînes avec le raccourci. La prochaine fois : en cliquant.')) : null;

  // ---------- Objectifs, indices, conseils ----------
  const objList = h('ol', { class: 'obj' });
  const hintBox = h('div');
  const coachLine = h('p', { class: 'coach-line' });
  const quizBox = h('div');
  const current = () => done.findIndex((d) => !d);
  const S = {
    st, v,
    emit(type, data = {}) {
      if (relancee) return;
      const e = { type, ...data };
      def.react?.(e, v, st, S); // conseils personnalisés selon ce que fait le joueur
      def.objectives.forEach((o, i) => { if (!done[i] && o.done(e, v, st)) complete(i); });
    },
    coach(text) { coach = text; refresh(); },
    setInput: null,
    fait: (i) => !!done[i],
    fini: (i) => done.slice(0, i).every(Boolean), // les étapes avant i sont-elles toutes faites ?
    exFaits: repris?.ex ? [...repris.ex] : [], // exercices terminés, gardés si on quitte au milieu
    exFait(id) { if (!S.exFaits.includes(id)) S.exFaits.push(id); garder(); },
  };

  function refresh() {
    const cur = current();
    const lvl = cur >= 0 ? hint[cur] : 0;
    // En Expert : l'étape et le conseil restent cachés tant qu'on n'a pas demandé d'aide.
    objList.replaceChildren(...def.objectives.map((o, i) => h('li', { class: done[i] ? 'done' : i === cur ? 'now' : '' }, expert && !done[i] && (i !== cur || !lvl) ? (i === cur ? 'À toi de trouver la suite.' : 'Étape cachée') : typeof o.text === 'function' ? o.text(v, st) : o.text)));
    coachLine.textContent = coach;
    coachLine.hidden = !coach || (expert && cur >= 0 && !lvl);
    const niv = expert ? lvl - 1 : lvl; // en Expert, la première aide montre seulement l'étape
    if (cur < 0 || niv <= 0) { hintBox.replaceChildren(); return; }
    const o = def.objectives[cur];
    const val = (x) => (typeof x === 'function' ? x(v, st) : x);
    const sol = val(o.solution);
    hintBox.replaceChildren(h('div', { class: 'hint' },
      niv <= 2 ? `💡 ${val(val(o.hints)[niv - 1])}` : (o.type === 'cmd' ? ['💡 La commande à taper : ', h('code', {}, sol)] : `✅ La solution : ${sol}`),
      niv === 3 && o.type === 'cmd' && S.setInput ? h('div', {}, h('button', { class: 'btn', onclick: () => S.setInput(sol) }, '⌨️ L’écrire pour moi')) : null));
  }
  function moreHint() { const cur = current(); if (cur < 0) return; const max = expert ? 4 : 3; if (hint[cur] < max) { hint[cur]++; aide(); } if (hint[cur] === max && !dur) { dur = true; garder(); } refresh(); }

  function complete(i) {
    if (done[i]) return;
    done[i] = true;
    garder();
    refresh();
    def.quizzes?.forEach((q, k) => { if (q.after === i && !asked[k]) queue.push(k); });
    setTimeout(nextQuiz, 700);
  }
  function maybeFinish() {
    if (relancee || finished || quizOpen || !done.every(Boolean)) return;
    const left = asked.findIndex((a) => !a);
    if (left >= 0) { queue.push(left); nextQuiz(true); return; }
    finished = true;
    oublierEnCours(def.id, ctx.flemme);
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
            a.ok ? h('button', { class: 'btn primary big', onclick: () => { asked[k] = true; garder(); quizOpen = false; quizBox.replaceChildren(); nextQuiz(); } }, done.every(Boolean) ? 'Continuer →' : 'Je continue →') : null));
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
    aide();
    let close = () => {};
    close = modal([schemaCard(), h('button', { class: 'btn big', onclick: () => close() }, 'Fermer')], { parent: root, onDismiss: () => close() });
  }

  // « Remettre au début » : le simulateur redevient neuf (mêmes noms, mêmes adresses), les étapes validées restent.
  function relancer(toutRefaire) {
    if (finished) return;
    if (toutRefaire) oublierEnCours(def.id, ctx.flemme); else { garder(); vientDeRemettre = true; }
    relancee = true;
    ctx.replay();
  }
  function demanderRemise() {
    if (finished) return;
    const n = done.filter(Boolean).length;
    let close = () => {};
    close = modal([
      h('h2', {}, '🔄 Remettre au début ?'),
      h('p', {}, 'Tous les appareils et réglages de cette mission redeviennent comme au départ. ', n ? h('b', {}, `Tu gardes ${n > 1 ? `tes ${n} étapes validées` : 'ton étape validée'}.`) : 'Tu peux réessayer tranquillement.'),
      h('button', { class: 'btn primary big', onclick: () => { close(); relancer(false); } }, 'Remettre le simulateur au début'),
      n ? h('button', { class: 'btn big', onclick: () => { close(); relancer(true); } }, 'Refaire toute la mission') : null,
      h('button', { class: 'btn ghost big', onclick: () => close() }, 'Annuler'),
      h('p', { class: 'muted small' }, 'Le reste de ta progression ne bouge pas.'),
    ], { parent: root, onDismiss: () => close() });
  }

  const VIEWS = {
    Ticket: () => [
      ticketCard('Nouveau'),
      expert ? conseil('Mode Expert : tu as le ticket, à toi de jouer. 💡 et 🗺️ restent là si tu bloques, le bilan les compte.') : conseil(def.intro?.(v) || 'Tu es le technicien. Avant de toucher à quoi que ce soit, regardons le schéma.'),
      h('label', { class: 'expert-choix card' }, h('input', { type: 'checkbox', checked: expert, onchange: (e) => { expert = e.target.checked; setExpert(expert); t = def.ticket(v); phases = etapes(); go('Ticket'); } }), h('span', {}, h('b', {}, '🎓 Mode Expert'), h('small', {}, 'Seulement le ticket, sans les étapes.'))),
      expert ? h('button', { class: 'btn primary big', onclick: () => go('Mission') }, 'Commencer →') : h('button', { class: 'btn primary big', onclick: () => go('Schéma') }, 'Voir le schéma →'),
    ],
    'Schéma': () => [
      schemaCard(),
      def.compare ? compareCard() : def.kid ? h('div', { class: 'kid' }, h('b', {}, '💡 Pour comprendre'), h('p', {}, def.kid(v))) : null,
      pathsCard(),
      h('ul', { class: 'legend' }, def.notes(v).map((n) => h('li', {}, n))),
      h('button', { class: 'btn primary big', onclick: () => go('Mission') }, def.start?.(v) || 'Commencer →'),
    ],
    Mission: () => {
      const simEl = def.sim(v, S);
      if (repris) { S.exFaits.forEach((id) => S.emit('ex-done', { id })); coach = remis ? '🔄 Le simulateur est remis au début.' : ''; }
      refresh();
      const reprise = repris && done.some(Boolean) ? h('div', { class: 'reprise card' },
        h('p', {}, h('b', {}, remis ? '🔄 Simulateur remis au début.' : '↩️ On reprend où tu en étais.'), ` ${done.filter(Boolean).length} étape${done.filter(Boolean).length > 1 ? 's' : ''} sur ${done.length} déjà validée${done.filter(Boolean).length > 1 ? 's' : ''}.${S.exFaits.length < done.filter(Boolean).length ? ' Le simulateur, lui, repart du début : refais vite un réglage si la suite en a besoin.' : ''}`),
        h('button', { class: 'btn', onclick: () => { oublierEnCours(def.id, ctx.flemme); ctx.replay(); } }, 'Recommencer la mission')) : null;
      // À la reprise, les questions pas encore posées reviennent.
      if (repris) setTimeout(() => { if (!root.contains(simEl)) return; def.quizzes?.forEach((q, k) => { if (done[q.after] && !asked[k]) queue.push(k); }); nextQuiz(); }, 700);
      return [
        reprise,
        expert ? h('div', { class: 'flemme-banner expert-banner' }, h('b', {}, `🎓 « ${t.subject} » · ${t.from}`), h('span', {}, t.message)) : null,
        ctx.flemme ? h('div', { class: 'flemme-banner' }, `😴 Ticket : « ${t.subject} » (${t.from}). ${t.short || ''}`) : null,
        (() => {
          // Consigne repliable : repliée, on ne voit que l'objectif en cours (et le message du coach).
          const card = h('div', { class: 'objectives card' + (foldPref() ? ' folded' : '') });
          const fold = h('button', { class: 'btn ghost icon fold-btn', type: 'button' });
          const setFold = (on) => { card.classList.toggle('folded', on); fold.textContent = on ? '▾' : '▴'; fold.setAttribute('aria-label', on ? 'Voir toute la consigne' : 'Replier la consigne'); fold.setAttribute('aria-expanded', String(!on)); };
          fold.onclick = () => { const on = !card.classList.contains('folded'); setFold(on); try { localStorage.setItem(FOLD_KEY, on ? '1' : '0'); } catch { /* rien */ } };
          setFold(card.classList.contains('folded'));
          card.append(
            h('div', { class: 'obj-head' }, h('h3', {}, def.where?.(v) || 'Ta mission'),
              h('button', { class: 'btn ghost icon', type: 'button', 'aria-label': 'Indice', title: 'Indice', onclick: moreHint }, '💡'),
              def.schema ? h('button', { class: 'btn ghost icon', type: 'button', 'aria-label': 'Schéma', title: 'Schéma', onclick: showSchema }, '🗺️') : null,
              h('button', { class: 'btn ghost icon', type: 'button', 'aria-label': 'Remettre le simulateur au début', title: 'Remettre le simulateur au début', onclick: demanderRemise }, '🔄'),
              fold),
            h('div', { class: 'obj-more', hidden: expert },
              def.memo ? h('div', { class: 'memo' }, def.memo(v)) : null,
              def.paths ? h('details', { class: 'paths-mini' }, h('summary', {}, '🧭 Les deux façons d’y aller'), pathsCard('')) : null),
            objList, coachLine, hintBox);
          return card;
        })(),
        simEl,
        quizBox,
      ];
    },
    Bilan: () => {
      const added = ctx.complete({ dur, aides: expert ? aides : null });
      if (expert) finirExpert(def.id, aides);
      const newWords = added.length ? h('p', { class: 'new-words muted' }, `📖 Nouveau dans ton carnet : ${added.join(', ')}.`) : null;
      if (ctx.flemme) return [
        h('div', { class: 'done-head' }, h('div', { class: 'big-emoji' }, '😴✅'), h('h2', {}, 'C’est fait !')),
        h('p', { class: 'flemme-line card learned' }, def.flemme(v)),
        newWords,
        conseil(ctx.suivante?.() ? 'Bien joué. Tu peux t’arrêter là, ou en revoir une autre.' : 'C’est tout pour aujourd’hui, et c’est très bien.'),
        ctx.suivante?.() ? h('button', { class: 'btn big', onclick: ctx.suivante().go }, `🔁 Revoir aussi : ${ctx.suivante().title}`) : null,
        h('button', { class: 'btn primary big', onclick: ctx.onExit }, '🗺️ Retour à la carte'),
      ];
      return [
        h('div', { class: 'done-head card' + (def.boss ? ' boss' : '') }, fete(), h('div', { class: 'big-emoji' }, def.boss ? '👑' : '✅'), h('h2', {}, 'Mission réussie'), h('p', { class: 'muted' }, t.solved || ''),
          ctx.avance ? (() => { const a = ctx.avance(); return h('div', { class: 'isl-prog' }, h('div', { class: 'bar' }, h('i', { style: `width:${(a.n / a.t) * 100}%` })), h('small', { class: 'muted' }, a.n >= a.t ? `👑 Île ${a.ile} terminée !` : `${a.ile} : ${a.n} mission${a.n > 1 ? 's' : ''} sur ${a.t}`)); })() : null),
        expert ? h('div', { class: 'card expert-bilan' }, h('b', {}, aides ? `🎓 Expert : ${aides} aide${aides > 1 ? 's' : ''} demandée${aides > 1 ? 's' : ''}` : '🎓 Expert : sans aucune aide !'), h('span', {}, aides ? 'Essaie de faire mieux la prochaine fois.' : 'Tu sais le faire seul, comme au travail.')) : null,
        conseil(def.boss ? 'Boss terminé. Refais cette zone dans quelques jours, ça restera.' : 'Refais-la dans quelques jours, ça restera.'),
        ticketCard('Résolu'),
        h('div', { class: 'learned card' }, h('b', {}, 'Ce que tu viens de faire'), h('ol', {}, def.lesson(v).map((l) => h('li', {}, l)))),
        pathsCard('🧭 Les deux chemins à retenir', true),
        newWords,
        ctx.next?.retour ? h('button', { class: 'btn primary big', onclick: ctx.next.go }, ctx.next.retour) : ctx.next ? h('button', { class: 'btn primary big', onclick: ctx.next.go }, `Mission suivante : ${ctx.next.boss ? '👑 ' : ''}${ctx.next.title} →`) : null,
        h('div', { class: 'row' },
          h('button', { class: 'btn', onclick: ctx.replay }, '🔁 Rejouer (autre variante)'),
          h('button', { class: 'btn' + (ctx.next ? '' : ' primary'), onclick: ctx.onExit }, '🗺️ Retour à la carte')),
      ];
    },
  };

  go(repris && phases.includes(repris.phase) && repris.phase !== 'Bilan' ? repris.phase : phases[0]);
}

// Petit outil pour écrire du code dans les textes : c('ipconfig')
export const c = (t) => h('code', {}, t);
