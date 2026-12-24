// Île Automatisation : Bash, cron et systemd, Git, Ansible, API, sur srv-lnx01 (tout est simulé, voir js/sim/gitsim.js).
import { ile, addF, addD } from './atl-common.js';
import { lxShell } from '../sim/linux.js';
export * from './atl-common.js';
export { gitOn, ansibleOn, apiOn, yaml } from '../sim/gitsim.js';
export const D = ile({ island: 'autom', prefix: 'au', cat: 'Automatisation', zones: ['Scripts Bash', 'Tâches planifiées', 'Git', 'Ansible : les bases', 'Ansible en équipe', 'API et projets'] });
export const own = { owner: 'admin', group: 'admin' };
export const ls = (re, inc) => (S, e) => re.test(e.line) && !e.err && (!inc || e.out.includes(inc));
export const lu = (S, p) => S.fs.get(p)?.content || '';
export const script = (S, p, t, o = {}) => addF(S, p, t, { ...own, mode: 0o755, ...o });
// Lancer une commande en silence, comme le ferait le planificateur : { out, err, code }
export function joue(X, cmd, cwd = '/home/admin') {
  let r = { out: '', err: '', code: 0 }; const S = { emit: (t, e) => { if (t === 'lx-run') r = e; }, coach() {}, st: {} }; const sv = [X.cwd, X.user, { ...X.env }];
  X.user = 'admin'; const s = lxShell({ S, X, remotes: {} }); X.cwd = cwd; s.run(cmd, { print() {}, clear() {}, setPrompt() {} }, {}); [X.cwd, X.user] = sv; X.env = sv[2]; return r;
}
// ---------- cron ----------
const champ = (t, a, b) => { const o = new Set(); for (const p of t.split(',')) { const m = p.match(/^(\*|\d+(?:-\d+)?)(?:\/(\d+))?$/); if (!m) return null; let [x, y] = m[1] === '*' ? [a, b] : m[1].split('-').map(Number); if (y == null) y = m[2] ? b : x; if (x < a || y > b || x > y) return null; for (let i = x; i <= y; i += +(m[2] || 1)) o.add(i); } return o; };
export function cron(texte) {
  return texte.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#') && !/^\w+=/.test(l)).map((l) => { const t = l.split(/\s+/); const f = t.slice(0, 5), B = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 7]].map(([a, b], i) => champ(f[i] || '', a, b)); return { l, cmd: t.slice(5).join(' '), f, B, ko: B.some((x) => !x) || t.length < 6 }; });
}
const JOUR = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
export function prochains(c, n = 3) { // les n prochains départs après le mardi 22 décembre 2026, 9 h 30
  if (c.ko) return []; const [mi, he, jm, mo, js0] = c.B, js = new Set([...js0].map((x) => x % 7)); const d = new Date(Date.UTC(2026, 11, 22, 9, 31)), o = [];
  for (let k = 0; k < 60 * 24 * 400 && o.length < n; k++, d.setUTCMinutes(d.getUTCMinutes() + 1)) { if (!mo.has(d.getUTCMonth() + 1) || !he.has(d.getUTCHours()) || !mi.has(d.getUTCMinutes())) continue; const a = jm.has(d.getUTCDate()), b = js.has(d.getUTCDay()); if (c.f[2] !== '*' && c.f[4] !== '*' ? a || b : a && b) o.push(`${JOUR[d.getUTCDay()]} ${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')} à ${String(d.getUTCHours()).padStart(2, '0')} h ${String(d.getUTCMinutes()).padStart(2, '0')}`); }
  return o;
}
export const CR = '/var/spool/cron/crontabs/admin';
export const depot = (X, R, o) => { const r = X.git.make(R, o); return r; };
export { addD };
