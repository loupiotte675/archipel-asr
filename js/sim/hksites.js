// Les sites web du labo (île des pirates), ouverts dans Edge. Tout est faux : rien n'est envoyé nulle part.
//   boutique(S, st) : une petite boutique avec trois failles (injection SQL, XSS, accès sans contrôle) qu'on peut réparer.
//   consoleLabo(S, …) : les réglages de sécurité du labo (console simplifiée).
//   failles(S, liste) : une base de failles inventée. pages(S, …) : un site vitrine à plusieurs pages.
// Évènements : hk-web { act }, hk-fix { id, value }, hk-cve { id }, hk-page { id }
import { h } from '../ui.js';
import { cleanUrl } from './browser.js';

const setAddr = (el, u) => { const a = el.closest('.edge')?.querySelector('.edge-addr'); if (a) a.value = u; };
const field = (label, input) => h('label', { class: 'hk-f' }, label, input);
const inp = (o = {}) => h('input', { autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', type: 'text', ...o });
const SQLI = /['"]\s*(or|\|\|)\s*.*(=|true|1)|['"]\s*(--|#|;)/i;
const SCRIPT = /<\s*(script|img|svg|iframe|body)[^>]*>/i;

export const SHOP = 'boutique.labo.example';
// st.shop = { sql, xss, idor } : vrai = la faille est là ; st.orders = { n°: { who, what, addr } } ; st.me = { mail, pw, name, order }
export function boutique(S, st) {
  const F = st.shop; let who = null, page = 'accueil', q = '', num = null;
  const main = h('div', { class: 'hk-main' });
  const el = h('div', { class: 'hk-site' }, h('div', { class: 'hk-top' }, h('b', {}, '🛍️ Boutique du labo'), h('small', {}, 'faux site d’entraînement')), h('nav', { class: 'hk-nav' }, [['accueil', 'Recherche'], ['connexion', 'Connexion'], ['commande', 'Ma commande']].map(([id, t]) => h('button', { type: 'button', class: 'hk-tab', 'data-p': id, onclick: () => go(id) }, t))), main);
  const see = (label, code) => h('div', { class: 'hk-see' }, h('small', {}, label), h('code', {}, code));
  function go(id, n = null) { page = id; if (id === 'commande') num = n ?? st.me.order; draw(); setAddr(el, `https://${SHOP}/${id === 'accueil' ? '' : id}${id === 'commande' && who ? `?id=${num}` : ''}`); }
  function login(mail, pw) {
    const bad = SQLI.test(mail) || SQLI.test(pw), quote = /'/.test(mail + pw);
    if (F.sql && bad) { who = { name: 'Administrateur', admin: true }; draw(); S.emit('hk-web', { act: 'sqli' }); return; }
    if (F.sql && quote) { draw(h('p', { class: 'hk-err' }, 'Erreur SQL : You have an error in your SQL syntax near \'\'\' (le site a mélangé ta saisie avec sa propre question)')); S.emit('hk-web', { act: 'sqlerr' }); return; }
    if (cleanUrl(mail) === st.me.mail && pw === st.me.pw) { who = { name: st.me.name }; S.emit('hk-web', { act: 'login' }); go('commande'); return; }
    draw(h('p', { class: 'hk-err' }, 'Adresse ou mot de passe incorrect.')); S.emit('hk-web', { act: bad ? 'sqli-blocked' : 'login-ko' });
  }
  const V = {
    accueil() {
      const i = inp({ class: 'hk-q', value: q, placeholder: 'clavier, écran…', 'aria-label': 'Rechercher un produit' });
      const pop = q && F.xss && SCRIPT.test(q);
      return [h('form', { class: 'hk-row', onsubmit: (e) => { e.preventDefault(); q = i.value; draw(); if (SCRIPT.test(q)) S.emit('hk-web', { act: F.xss ? 'xss' : 'xss-blocked' }); else if (q) S.emit('hk-web', { act: 'search', q }); } }, i, h('button', { class: 'btn primary' }, 'Rechercher')),
        q ? h('p', {}, 'Résultats pour : ', pop ? h('i', {}, '(la page a exécuté le code)') : h('b', { class: 'hk-lit' }, q)) : h('p', { class: 'muted' }, 'Clavier 29 € · Écran 149 € · Casque 45 €'),
        pop ? h('div', { class: 'hk-alert', role: 'alert' }, h('b', {}, `${SHOP} indique :`), h('p', {}, (q.match(/alert\(\s*['"]?([^'")]*)/) || [])[1] || '1'), h('small', {}, 'Une fenêtre qui n’a rien à faire là : ton code tourne dans la page.')) : null];
    },
    connexion(err) {
      if (who) return [h('p', {}, 'Connecté : ', h('b', { class: who.admin ? 'hk-admin' : '' }, who.name)), who.admin ? h('p', { class: 'hk-err' }, 'Tableau de bord administrateur : 1 248 clients visibles.') : null, h('button', { type: 'button', class: 'btn hk-out', onclick: () => { who = null; draw(); } }, 'Se déconnecter')];
      const m = inp({ class: 'hk-mail' }), p = inp({ class: 'hk-pw' }); const prev = h('div');
      const show = () => prev.replaceChildren(see('Ce que le site demande à sa base de données :', F.sql ? `SELECT * FROM clients WHERE mail = '${m.value}' AND mdp = '${p.value}'` : `SELECT * FROM clients WHERE mail = ? AND mdp = ?   [ ${JSON.stringify(m.value)} , ${JSON.stringify(p.value)} ]`)); m.oninput = p.oninput = show; show();
      return [h('form', { class: 'hk-form', onsubmit: (e) => { e.preventDefault(); login(m.value, p.value); } }, field('Adresse e-mail', m), field('Mot de passe', p), h('button', { class: 'btn primary hk-login' }, 'Se connecter')), err, prev];
    },
    commande() {
      if (!who) return [h('p', {}, 'Connecte-toi d’abord.'), h('p', { class: 'muted' }, `Compte de test : ${st.me.mail} · ${st.me.pw}`)];
      const o = st.orders[num]; const mine = String(num) === String(st.me.order);
      if (!o) return [h('p', { class: 'hk-err' }, `404 : la commande ${num} n’existe pas.`)];
      if (!mine && !who.admin && !F.idor) return [h('p', { class: 'hk-err' }, '403 : cette commande n’est pas à toi.')];
      return [h('h3', {}, `Commande n° ${num}`), h('p', {}, 'Client : ', h('b', {}, o.who)), h('p', {}, o.what), h('p', {}, 'Livraison : ' + o.addr), h('p', { class: 'muted' }, 'Regarde le numéro dans la barre d’adresse, en haut.')];
    },
  };
  function draw(err) { main.replaceChildren(...V[page](err).filter(Boolean)); el.querySelectorAll('.hk-tab').forEach((b) => b.classList.toggle('on', b.dataset.p === page)); }
  function open(u) {
    const path = u.slice(SHOP.length).replace(/^\//, ''); const m = path.match(/^commande\??(?:id=(\w+))?/);
    page = m ? 'commande' : path.startsWith('connexion') ? 'connexion' : 'accueil'; if (m) num = m[1] || st.me.order; draw();
    if (m && who && !who.admin && m[1] && m[1] !== String(st.me.order) && st.orders[m[1]]) setTimeout(() => S.emit('hk-web', { act: F.idor ? 'idor' : 'idor-blocked', id: m[1] }));
  }
  draw();
  return { id: 'shop', title: 'Boutique du labo', get url() { return `https://${SHOP}/${page === 'accueil' ? '' : page}${page === 'commande' && who ? `?id=${num}` : ''}`; }, el, match: (u) => { if (!u.startsWith(SHOP)) return false; open(u); return true; } };
}

export const CONSOLE = 'console.labo.example';
// items : [{ id, label, detail, opts: [[valeur, texte], …] }] ; les réglages sont dans st.cfg
export function consoleLabo(S, st, items, onFix) {
  const list = h('div', { class: 'hk-main' });
  const draw = () => list.replaceChildren(...items.map((it) => h('div', { class: 'hk-set', 'data-id': it.id }, h('b', {}, it.label), it.detail ? h('small', {}, it.detail) : null,
    h('div', { class: 'hk-row' }, it.opts.map(([val, t]) => h('button', { type: 'button', class: 'btn hk-opt' + (st.cfg[it.id] === val ? ' primary' : ''), 'aria-pressed': String(st.cfg[it.id] === val), onclick: () => { st.cfg[it.id] = val; onFix?.(it.id, val); draw(); S.emit('hk-fix', { id: it.id, value: val }); } }, t))))));
  draw();
  return { id: 'console', title: 'Console du labo', url: `https://${CONSOLE}`, el: h('div', { class: 'hk-site' }, h('div', { class: 'hk-top' }, h('b', {}, '🛡️ Console du labo'), h('small', {}, 'réglages de sécurité (simplifiés)')), list), match: (u) => u === CONSOLE };
}

export const CVEDB = 'failles.example';
export function failles(S, liste) {
  const res = h('div', {}); const i = inp({ class: 'hk-q', placeholder: 'un logiciel (nginx, vsftpd…) ou un numéro', 'aria-label': 'Chercher une faille' });
  const color = (s) => (s >= 9 ? 'crit' : s >= 7 ? 'high' : s >= 4 ? 'med' : 'low');
  const one = (f) => { S.emit('hk-cve', { id: f.id }); res.replaceChildren(h('div', { class: 'hk-set' }, h('b', {}, f.id), h('span', { class: 'hk-score ' + color(f.score) }, `CVSS ${f.score.toFixed(1)}`), h('p', {}, f.what), h('dl', { class: 'hk-dl' }, [['Logiciel', f.soft], ['Versions touchées', f.bad], ['Corrigée dans', f.good], ['Accès nécessaire', f.access], ['Déjà utilisée par des pirates', f.used ? 'OUI' : 'non connue']].map(([a, b]) => [h('dt', {}, a), h('dd', {}, b)]))), h('button', { type: 'button', class: 'btn', onclick: search }, '← Retour')); };
  function search() { const t = i.value.trim().toLowerCase(); const L = liste.filter((f) => !t || `${f.id} ${f.soft} ${f.what}`.toLowerCase().includes(t.split(/[ /]/)[0])); res.replaceChildren(...(L.length ? L.map((f) => h('button', { type: 'button', class: 'hk-cve', onclick: () => one(f) }, h('b', {}, f.id), h('span', {}, ` ${f.soft} · ${f.short}`), h('span', { class: 'hk-score ' + color(f.score) }, f.score.toFixed(1)))) : [h('p', {}, 'Aucune faille connue pour cette recherche.')])); }
  search();
  return { id: 'cve', title: 'Base des failles', url: `https://${CVEDB}`, match: (u) => u === CVEDB, el: h('div', { class: 'hk-site' }, h('div', { class: 'hk-top' }, h('b', {}, '🗂️ Base des failles'), h('small', {}, 'numéros inventés pour l’exercice')), h('div', { class: 'hk-main' }, h('form', { class: 'hk-row', onsubmit: (e) => { e.preventDefault(); search(); } }, i, h('button', { class: 'btn primary' }, 'Chercher')), res)) };
}

// Un site vitrine : P = [{ id, t, body: () => [éléments] }]
export function pages(S, { id, host, title, sub, P }) {
  const main = h('div', { class: 'hk-main' }); let cur = P[0].id;
  const nav = h('nav', { class: 'hk-nav' }, P.map((p) => h('button', { type: 'button', class: 'hk-tab', 'data-p': p.id, onclick: () => go(p.id) }, p.t)));
  function go(k) { cur = k; main.replaceChildren(...P.find((p) => p.id === k).body()); nav.querySelectorAll('.hk-tab').forEach((b) => b.classList.toggle('on', b.dataset.p === k)); setAddr(main, `https://${host}/${k === P[0].id ? '' : k}`); S.emit('hk-page', { id: k }); }
  main.append(...P[0].body()); nav.firstChild.classList.add('on');
  return { id, title, get url() { return `https://${host}/${cur === P[0].id ? '' : cur}`; }, el: h('div', { class: 'hk-site' }, h('div', { class: 'hk-top' }, h('b', {}, title), h('small', {}, sub)), nav, main), match: (u) => u === host || P.some((p) => u === `${host}/${p.id}`) };
}
