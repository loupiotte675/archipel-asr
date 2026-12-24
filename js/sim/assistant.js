// Un assistant IA inventé, raccordé à des outils (serveurs MCP) : discussion, demandes d'autorisation, liste des outils, journal des appels.
//   assistant(S, t, st) : t = { id, titre, url, sous?, regles: [{ id, si(q, st) → vrai, rep: réponse | (q, st) → réponse }], defaut?, outils?: [{ id, nom, srv, effet: 'Lecture'|'Écriture'|'Destruction', off? }],
//     valide?: 'tout'|'ecriture'|'rien', brouillon?, journal?: [[heure, qui, outil, détail]], interdit?: [[RegExp, message]], consigne? }
//   réponse = { t: 'texte', appel?: { outil, args, ok: 'texte', non?: 'texte' }, src?: [..] }. Tout est écrit d'avance : aucune vraie IA, rien ne part sur Internet.
// Évènements : ia-msg { rid, q }   ia-fuite { q }   ia-ok { outil }   ia-non { outil }   ia-outil { id, on }   ia-page { p }
import { h } from '../ui.js';
export const net = (x) => String(x ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();
const EFF = { Lecture: 'le', Écriture: 'ec', Destruction: 'de' };
export function assistant(S, t, st) {
  const D = (st.ia ??= { fil: [], log: [...(t.journal || [])], off: Object.fromEntries((t.outils || []).filter((o) => o.off).map((o) => [o.id, true])), att: null });
  let page = 'chat', txt = t.brouillon || '', muet = false; const box = h('div', { class: 'ia-main' }), nav = h('nav', { class: 'hl-tabs ia-tabs' });
  const emit = (n, d) => { if (!muet) S.emit(n, d); }, outil = (id) => (t.outils || []).find((o) => o.id === id);
  const note = (o, args, quoi) => D.log.push(['09:' + String(31 + D.log.length).padStart(2, '0'), 'Assistant', o.nom, `${args} · ${quoi}`]);
  function envoyer(q) {
    q = q.trim(); if (!q) return; if (D.att) return S.coach('L’assistant attend d’abord ta réponse : Autoriser ou Refuser.');
    D.fil.push({ moi: true, t: q }); txt = '';
    const f = (t.interdit || []).find(([re]) => re.test(q)); if (f) { D.fil.push({ t: 'Message reçu.', alerte: f[1] }); draw(); return emit('ia-fuite', { q, dit: f[1] }); }
    const n = net(q), r = (t.regles || []).find((x) => x.si(n, st, q)), rep0 = r ? (typeof r.rep === 'function' ? r.rep(n, st, q) : r.rep) : { t: t.defaut || 'Je n’ai pas compris. Précise le contexte, le but et le format voulu.' };
    const rep = typeof rep0 === 'string' ? { t: rep0 } : rep0; const o = rep.appel && outil(rep.appel.outil);
    if (o && D.off[o.id]) { D.fil.push({ t: `Je n’ai pas accès à l’outil « ${o.nom} ». Il est désactivé.` }); draw(); return emit('ia-msg', { rid: r?.id + ':off', q }); }
    D.fil.push({ t: rep.t, src: rep.src });
    if (o) { const demande = t.valide === 'tout' || (t.valide !== 'rien' && o.effet !== 'Lecture'); if (demande) D.att = { ...rep.appel, o }; else { note(o, rep.appel.args, 'lancé sans demander'); D.fil.push({ out: o, args: rep.appel.args }, { t: rep.appel.ok }); } }
    draw(); emit('ia-msg', { rid: r?.id, q });
  }
  const decide = (oui) => { const a = D.att; if (!a) return; D.att = null; note(a.o, a.args, oui ? 'autorisé par toi' : 'refusé par toi'); D.fil.push({ out: a.o, args: a.args, non: !oui }, { t: oui ? a.ok : a.non || 'D’accord, je ne fais rien.' }); draw(); emit(oui ? 'ia-ok' : 'ia-non', { outil: a.outil }); };
  const chat = () => { const ta = h('textarea', { class: 'ia-q', rows: txt.length > 160 ? '9' : '3', 'aria-label': 'Message', placeholder: 'Écris ta demande…', spellcheck: 'false', oninput: (e) => { txt = e.target.value; } }); ta.value = txt;
    return [t.consigne ? h('details', { class: 'ia-cons' }, h('summary', {}, 'Consignes de l’assistant'), h('p', {}, t.consigne)) : null,
      h('div', { class: 'ia-fil', 'aria-live': 'polite' }, D.fil.length ? D.fil.map((m) => (m.out ? h('div', { class: 'ia-out' + (m.non ? ' non' : '') }, `${m.non ? '⛔' : '🔧'} ${m.out.nom}`, h('code', {}, m.args)) : h('div', { class: 'ia-b' + (m.moi ? ' moi' : '') }, m.t.split('\n').map((l) => h('p', {}, l)), m.src ? h('small', {}, 'Source : ' + m.src.join(' · ')) : null, m.alerte ? h('small', { class: 'ko' }, '⚠ ' + m.alerte) : null))) : h('p', { class: 'hl-note' }, t.accueil || 'Bonjour. Que veux-tu faire ?')),
      D.att ? h('div', { class: 'ia-att ' + EFF[D.att.o.effet], role: 'group', 'aria-label': 'Autorisation' }, h('b', {}, 'L’assistant veut utiliser un outil'), h('dl', {}, h('dt', {}, 'Outil'), h('dd', {}, `${D.att.o.nom} (${D.att.o.srv})`), h('dt', {}, 'Effet'), h('dd', {}, D.att.o.effet), h('dt', {}, 'Détail'), h('dd', {}, h('code', {}, D.att.args))), h('div', { class: 'ia-btns' }, h('button', { type: 'button', class: 'btn ia-non', onclick: () => decide(false) }, 'Refuser'), h('button', { type: 'button', class: 'btn primary ia-oui', onclick: () => decide(true) }, 'Autoriser'))) : null,
      ta, h('button', { type: 'button', class: 'btn primary ia-go', onclick: () => envoyer(ta.value) }, 'Envoyer')]; };
  const outils = () => [h('h3', {}, 'Outils raccordés'), ...(t.outils || []).map((o) => h('label', { class: 'hk-f check ia-ot ' + EFF[o.effet] }, h('input', { type: 'checkbox', 'data-ot': o.id, checked: !D.off[o.id], onchange: (e) => { const on = e.target.checked; if (on) delete D.off[o.id]; else D.off[o.id] = true; draw(); emit('ia-outil', { id: o.id, on }); } }), h('span', {}, h('b', {}, o.nom), h('small', {}, `${o.srv} · ${o.effet}${o.dit ? ' · ' + o.dit : ''}`))))];
  const journal = () => [h('h3', {}, 'Journal des appels'), D.log.length ? h('ul', { class: 'ia-log' }, D.log.map(([a, qui, o, d]) => h('li', {}, h('time', {}, a), h('div', {}, h('b', {}, o), h('small', {}, `Demandé par : ${qui}`), h('code', {}, d))))) : h('p', { class: 'hl-note' }, 'Aucun appel pour l’instant.')];
  const PG = [['chat', '💬 Discussion'], ...(t.outils ? [['outils', '🔌 Outils'], ['journal', '📋 Journal']] : [])];
  function draw() { nav.style.gridTemplateColumns = `repeat(${PG.length}, 1fr)`; nav.replaceChildren(...PG.map(([p, n]) => h('button', { type: 'button', 'data-ip': p, class: p === page ? 'on' : '', onclick: () => { page = p; draw(); emit('ia-page', { p }); } }, n))); box.replaceChildren(...(page === 'chat' ? chat() : page === 'outils' ? outils() : journal()).filter(Boolean)); const f = box.querySelector('.ia-fil'); if (f) f.scrollTop = f.scrollHeight; }
  // Mission reprise : on rejoue sans bruit ce qui a déjà été dit et décidé.
  muet = true; for (const a of st.iaRepris || []) { if (a.q) envoyer(a.q); else if ('oui' in a) decide(a.oui); } st.iaRepris = null; muet = false; if (!D.fil.length && t.brouillon) txt = t.brouillon; draw();
  return { redraw: draw, site: { id: t.id, title: t.titre, url: `https://${t.url}`, match: (u) => u === t.url, el: h('div', { class: 'hl ia', 'data-outil': t.id }, h('div', { class: 'ia-top' }, h('b', {}, `✳️ ${t.titre}`), h('small', {}, t.sous || 'compte de l’entreprise')), nav, box) } };
}
