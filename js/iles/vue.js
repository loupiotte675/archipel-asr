// L'écran d'une île en plein écran : la vue 3D, le bouton de retour, l'ambiance et la carte des missions.
import { creerIle } from './socle.js';
import { h } from '../ui.js';
import { mode3d, niveau3d, retenirNiveau } from '../reglage3d.js';

const AMB = [['jour', '☀️', 'Jour'], ['soir', '🌇', 'Soir'], ['nuit', '🌙', 'Nuit']];
let choix = 0; // gardée tant que le jeu est ouvert, jamais écrite dans la sauvegarde

// el : la section #ile. Rend { pause(oui), photo, zones(liste), cadrer, fermer }, ou lève une erreur si la 3D est impossible.
export async function ouvrir(el, id, { titre, zones, carte, retour, onPick, fond }) {
  const { default: decor } = await import(`./decors/${id}.js`), q = new URLSearchParams(location.search);
  const canvas = h('canvas', { class: 'ile-vue', role: 'img', 'aria-label': `L’île ${titre} en 3D` });
  const bouton = h('button', { class: 'amb', type: 'button' });
  if (q.get('amb')) choix = Math.max(0, AMB.findIndex((a) => a[0] === q.get('amb')));
  const dire = () => { const [k, i, t] = AMB[choix]; el.dataset.amb = k; bouton.replaceChildren(h('span', { 'aria-hidden': 'true' }, i), t); bouton.setAttribute('aria-label', `Ambiance : ${t}. Toucher pour changer.`); };
  dire();
  el.classList.remove('prete');
  el.replaceChildren(canvas, h('header', { class: 'topbar' }, h('button', { class: 'amb retour', type: 'button', onclick: retour }, '← Carte'), h('span', { class: 'brand' }, titre), bouton), carte);
  let scene;
  try { scene = creerIle(canvas, decor, { zones, onPick, amb: AMB[choix][0], mesurer: !q.has('fin') && mode3d() === 'auto', niveau: niveau3d(), auNiveau: retenirNiveau, fond, pret: () => el.classList.add('prete') }); } catch (e) { el.replaceChildren(); throw e; }
  bouton.onclick = () => { choix = (choix + 1) % 3; dire(); scene.ambiance(AMB[choix][0]); };
  if (q.has('fin')) window.__ile = scene;
  return { pause: (oui) => scene.setActive(!oui), photo: scene.photo, zones: scene.fanions, cadrer: scene.cadrer, fermer: () => { scene.detruire(); el.replaceChildren(); el.classList.remove('prete'); if (window.__ile === scene) delete window.__ile; } };
}
