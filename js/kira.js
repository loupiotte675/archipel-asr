// Kira, la coach qui accompagne le joueur (la même que dans l'appli d'anglais). Dessin original à facettes, aucune photo.
const VISAGES = {
  sourire: '<path d="M41 61q9 8 18 0" fill="none" stroke="#b5433f" stroke-width="2.6" stroke-linecap="round"/>',
  joie: '<path d="M40 59h20q-2 11-10 11t-10-11z" fill="#a83a38"/><path d="M42 59h16l-1 3.4H43z" fill="#fff"/>',
};
export function kiraSvg(humeur = 'sourire') {
  const yeux = humeur === 'joie' ? '<path d="M35 48q4-5 8 0M57 48q4-5 8 0" fill="none" stroke="#2a1b14" stroke-width="2.6" stroke-linecap="round"/>'
    : '<ellipse cx="39" cy="48" rx="3" ry="3.7" fill="#2a1b14"/><ellipse cx="61" cy="48" rx="3" ry="3.7" fill="#2a1b14"/><circle cx="40" cy="46.6" r="1.1" fill="#fff"/><circle cx="62" cy="46.6" r="1.1" fill="#fff"/>';
  return `<svg viewBox="0 0 100 100" role="img" aria-label="Kira"><g>
    <path d="M0 0h100v100H0z" fill="#bfe8dc"/><path d="M0 100L100 30v70z" fill="#a9ddcd"/>
    <path d="M24 40Q22 10 50 9t27 31l7 60H15z" fill="#3f2517"/><path d="M50 9q-28 1-26 31l-9 60h16z" fill="#4e2f1f"/>
    <path d="M12 100q3-19 27-22h22q24 3 27 22z" fill="#1fa37e"/><path d="M12 100q3-19 27-22l11 22z" fill="#27b58d"/>
    <path d="M42 66h16v13q-8 8-16 0z" fill="#e2ad86"/>
    <path d="M30 42q0-20 20-20t20 20-9 27q-5 6-11 6t-11-6q-9-7-9-27z" fill="#f3c9a7"/><path d="M50 22q20 0 20 20t-9 27q-5 6-11 6z" fill="#ecbd98"/>
    <path d="M50 17Q32 19 29 47q-6-16 2-27 8-9 19-9 12 0 20 10 7 11 1 26-3-28-21-30z" fill="#5f3a26"/><path d="M50 17q18 2 21 30 6-15-1-26Q62 11 50 11z" fill="#4a2b1c"/>
    <path d="M29 47q-5 22 0 43l-11 4q-3-30 6-52zM71 47q5 22 0 43l11 4q3-30-6-52z" fill="#5a3623"/>
    <path d="M34 41q5-4 10-1M56 40q5-3 10 1" fill="none" stroke="#4a2b1c" stroke-width="2.2" stroke-linecap="round"/>${yeux}
    <path d="M50 49l-2.5 7h4" fill="none" stroke="#d1976f" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="34" cy="57" r="4" fill="#ef9f8c" opacity=".55"/><circle cx="66" cy="57" r="4" fill="#ef9f8c" opacity=".55"/>${VISAGES[humeur]}</g></svg>`;
}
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
