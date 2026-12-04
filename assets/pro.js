/* Ophir Club — espace pro : éléments communs (connexion obligatoire, offres de mise en avant, libellés). */
(function () {
  /* Offres de mise en avant (prix en FCFA ; la base applique les mêmes prix) */
  window.OPHIR_BOOSTS = {
    top: { name: 'En tête des résultats', text: 'Votre annonce apparaît en premier dans sa catégorie.', points: ['Première place dans les résultats', 'Plus de vues et de demandes'], prices: { 7: 25000, 30: 90000 } },
    une: { name: 'À la une', text: 'Votre annonce est présentée sur la page d’accueil.', points: ['Section « À la une » de l’accueil', 'Visibilité auprès de tous les visiteurs'], prices: { 7: 100000, 30: 350000 } },
    premium: { name: 'Premium', text: 'Les deux offres réunies, avec le badge Premium.', points: ['À la une + en tête des résultats', 'Badge « Premium » sur l’annonce', 'Le meilleur rapport visibilité / prix'], prices: { 30: 400000 } }
  };
  /* Formules mensuelles (prix en FCFA ; la base applique les mêmes règles) */
  window.OPHIR_PLANS = {
    essentiel: { name: 'Essentiel', price: 50000, limit: 10, top: 0, une: 0 },
    prestige: { name: 'Prestige', price: 150000, limit: 30, top: 2, une: 0 },
    elite: { name: 'Élite', price: 350000, limit: null, top: 2, une: 1 }
  };
  window.OPHIR_LISTING_PRICE = 75000; // particulier : une annonce, 3 mois
  /* Nom d'une commande, quel que soit le produit */
  window.ophirProductName = (p) => (OPHIR_BOOSTS[p] ? OPHIR_BOOSTS[p].name
    : p === 'annonce' ? 'Publication d’une annonce'
    : OPHIR_PLANS[p] ? 'Formule ' + OPHIR_PLANS[p].name : p);
  /* Formule en cours : { plan, until, limit, live, top_left, une_left } */
  window.ophirMyPlan = async function () {
    const empty = { plan: null, until: null, limit: null, live: 0, top_left: 0, une_left: 0 };
    if (!window.ophirDb) return empty;
    try { const { data } = await ophirDb.rpc('my_plan'); return data || empty; } catch (e) { return empty; }
  };
  /* Paiement de la publication d'une annonce (particulier) : réutilise la commande en attente s'il y en a une */
  window.ophirPayListing = async function (listingId) {
    const { data: open } = await ophirDb.from('orders').select('id').eq('listing_id', listingId).eq('product', 'annonce').eq('status', 'en attente').limit(1);
    if (open && open.length) return open[0].id;
    const { data, error } = await ophirDb.from('orders').insert({ listing_id: listingId, product: 'annonce', days: 90, amount: OPHIR_LISTING_PRICE }).select('id').single();
    return error ? null : data.id;
  };
  window.OPHIR_STATUS = { published: 'En ligne', draft: 'Brouillon', paused: 'En pause', pending: 'En attente de paiement' };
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
