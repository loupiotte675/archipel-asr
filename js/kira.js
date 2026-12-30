// Kira, la coach qui accompagne le joueur : personnage inventé, mêmes images que dans l'appli d'anglais.
// Les paupières (couleur prise sur la joue) se ferment de temps en temps : elle cligne des yeux.
export const kiraImg = '<span class="vit"><img src="img/kira.webp" alt="Kira" width="320" height="320" decoding="async"><i class="paupiere" style="left:41.7%;top:40.1%;--peau:rgb(232,173,135)"></i><i class="paupiere" style="left:59.5%;top:40.2%;--peau:rgb(232,172,138)"></i></span>';
const auHasard = (l) => l[Math.floor(Math.random() * l.length)];
export const bravo = (boss) => auHasard(boss
  ? ['Boss terminé ! Tu as tout enchaîné, sans filet.', 'Et voilà, le boss est à toi. Belle journée de travail !', 'Boss réussi ! Cette zone, tu la connais.']
  : ['Bien joué ! C’est comme ça qu’on apprend.', 'Et une de plus. Tu avances bien.', 'Propre ! Le ticket est fermé.', 'Super. Ton collègue peut retravailler.', 'Bravo ! Refais-la dans quelques jours, ça restera.']);
// Le mot du jour, selon ce que le joueur a déjà fait. Jamais de reproche.
export function motDuJour({ jours, faites, revoir, reprise, premiere }) {
  if (premiere) return 'Salut, moi c’est Kira, ta coach ! On commence par l’île Réseau ?';
  if (reprise) return 'Ta mission t’attend là où tu l’as laissée.';
  if (jours >= 2) return 'Content de te revoir ! Je t’ai gardé la place dans le bateau.'.replace('Content', 'Contente');
  if (revoir) return `${revoir > 1 ? `${revoir} petites révisions` : 'Une petite révision'}, et ta mémoire te dira merci.`;
  if (faites >= 100) return `${faites} missions, déjà ! On va où aujourd’hui ?`;
  return auHasard(['On largue les amarres ?', 'Choisis une île, je conduis le bateau.', 'Une mission, et on verra après.']);
}
