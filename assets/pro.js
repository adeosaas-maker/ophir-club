/* Ophir Club — espace pro : éléments communs (connexion obligatoire, offres de mise en avant, libellés). */
(function () {
  /* Offres de mise en avant (prix en FCFA ; la base applique les mêmes prix) */
  window.OPHIR_BOOSTS = {
    top: { name: 'En tête des résultats', text: 'Votre annonce apparaît en premier dans sa catégorie.', points: ['Première place dans les résultats', 'Plus de vues et de demandes'], prices: { 7: 25000, 30: 90000 } },
    une: { name: 'À la une', text: 'Votre annonce est présentée sur la page d’accueil.', points: ['Section « À la une » de l’accueil', 'Visibilité auprès de tous les visiteurs'], prices: { 7: 100000, 30: 350000 } },
    premium: { name: 'Premium', text: 'Les deux offres réunies, avec le badge Premium.', points: ['À la une + en tête des résultats', 'Badge « Premium » sur l’annonce', 'Le meilleur rapport visibilité / prix'], prices: { 30: 400000 } }
  };
  window.OPHIR_STATUS = { published: 'En ligne', draft: 'Brouillon', paused: 'En pause' };
  window.OPHIR_KIND_LABEL = { immobilier: 'Immobilier', automobiles: 'Automobiles', 'location-vacances': 'Maison de luxe à louer', 'location-vehicules': 'Location véhicule' };

  /* Date courte dans la langue choisie */
  window.ophirDate = (d) => new Date(d).toLocaleDateString(window.OPHIR_LOCALE || 'fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

  /* Utilisateur connecté, sinon renvoi vers la connexion (puis retour ici) */
  window.ophirRequireUser = async function () {
    if (!window.ophirDb) return null;
    const { data } = await ophirDb.auth.getSession();
    if (!data.session) {
      location.replace('/connexion?next=' + encodeURIComponent(location.pathname + location.search));
      return null;
    }
    return data.session.user;
  };
})();
