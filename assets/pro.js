/* Ophir Club — espace pro : éléments communs (connexion obligatoire, offres de mise en avant, libellés). */
(function () {
  /* Publicité ciblée (prix fixés en FCFA dans la base, affichés en dollars américains) */
  window.OPHIR_BOOSTS = {
    top: { name: 'Publicité ciblée', text: 'Votre annonce est mise en avant auprès des acheteurs dont les critères de recherche lui correspondent.', points: ['Première place dans les recherches correspondantes', 'Plus de vues et de demandes', 'Facturée à la semaine'], prices: { 7: 25000, 14: 50000, 28: 100000 } }
  };
  /* Formules mensuelles (prix fixés en FCFA dans la base, affichés en dollars américains) */
  window.OPHIR_PLANS = {
    essentiel: { name: 'Essentiel', price: 112000, limit: 10, top: 0, une: 0, team: 1, stats: 0, page: false },
    prestige: { name: 'Prestige', price: 193000, limit: 30, top: 0, une: 0, team: 3, stats: 90, page: true },
    elite: { name: 'Élite', price: 375000, limit: null, top: 0, une: 0, team: 10, stats: 365, page: true }
  };
  window.OPHIR_LISTING_PRICE = 130000; // particulier : une annonce, 3 mois
  window.OPHIR_TEAM_FREE = 1; // comptes utilisateurs sans formule (le titulaire seul)
  /* Comptes utilisateurs, titulaire compris */
  window.ophirTeamLabel = (n) => (n == null ? 'Comptes utilisateurs illimités' : n === 1 ? '1 compte utilisateur' : `${n} comptes utilisateurs`);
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
  /* Cartes des formules (espace pro et page « Vendre avec nous ») */
  window.ophirPlanCards = function (current, want) {
    const plan = { plan: current };
    const CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    const li = (t) => `<li>${CHECK}<span>${t}</span></li>`;
    return [
      `<article class="boost">
        <h2>Particulier</h2>
        <p class="muted">Une annonce à l’unité, idéale pour vendre un bien ou un véhicule.</p>
        <ul>${li('Une annonce en ligne pendant 3 mois')}${li('Photos, description et demandes')}${li('Publicité ciblée en option')}</ul>
        <p class="boost-price"><span data-usd="${OPHIR_LISTING_PRICE}">${ophirUsd(OPHIR_LISTING_PRICE)}</span> <small class="muted">/ annonce</small></p>
        <a href="/pro/annonce" class="btn-ghost">Déposer une annonce</a>
      </article>`,
      ...Object.entries(OPHIR_PLANS).map(([k, P]) => `
      <article class="boost${k === 'prestige' ? ' featured' : ''}${k === want ? ' wanted' : ''}" data-plan="${k}">
        ${k === 'prestige' ? '<span class="boost-tag">Le plus choisi</span>' : ''}
        <h2>${P.name}</h2>
        <p class="muted">${k === 'essentiel' ? 'Pour publier un portefeuille de départ, avec un seul compte professionnel.' : k === 'prestige' ? 'Pour gérer davantage d’annonces et présenter votre activité dans l’annuaire.' : 'Pour un portefeuille étendu, avec toute votre équipe.'}</p>
        <ul>
          ${li(P.limit ? `Jusqu’à ${P.limit} annonces en ligne` : 'Annonces illimitées')}
          ${li(ophirTeamLabel(P.team))}
          ${P.page ? li('Page de l’agence dans l’annuaire') : ''}
          ${li('Demandes des acheteurs incluses')}
          ${li(P.stats === 365 ? 'Statistiques avancées sur 12 mois, avec export' : P.stats ? 'Statistiques avancées sur 90 jours' : 'Statistiques de vos annonces')}
          ${li('Publicité ciblée en option')}
          ${li('Photos et vidéos professionnelles sur devis')}
          ${li('Aucune commission sur vos ventes')}
        </ul>
        <p class="boost-price"><span data-usd="${P.price}">${ophirUsd(P.price)}</span> <small class="muted">/ mois</small></p>
        <button type="button" class="btn${k === 'prestige' ? '' : '-ghost'}" data-buy="${k}">${plan.plan === k ? 'Renouveler' : 'Choisir'}</button>
      </article>`)
    ].join('');
  };
  /* « Choisir » : connecté → commande puis paiement ; sinon → inscription puis retour aux formules */
  window.ophirBindPlanCards = function (box, msgEl) {
    box.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-buy]');
      if (!b) return;
      const k = b.dataset.buy;
      const session = window.ophirDb ? (await ophirDb.auth.getSession()).data.session : null;
      if (!session) { location.href = '/connexion?next=' + encodeURIComponent('/pro/formule?formule=' + k) + '#inscription'; return; }
      const acc = await ophirAccount();
      if (!acc.seller) { location.href = '/compte?vendre=1#profil'; return; }
      if (acc.team_role === 'editeur') { location.href = '/pro?ok=droits'; return; }
      b.disabled = true;
      const { data, error } = await ophirDb.from('orders').insert({ product: k, days: 30, amount: OPHIR_PLANS[k].price }).select('id').single();
      if (error) { b.disabled = false; if (msgEl) ophirForm(document.createElement('form'), msgEl, 'Une erreur est survenue. Réessayez dans un instant.', true); return; }
      location.href = '/paiement?commande=' + data.id;
    });
  };
  /* Espace vendeur : un compte acheteur est redirigé vers « Mon compte » */
  /* Compte : au nom de qui on agit (titulaire, ou entreprise dont on est membre) et avec quels droits */
  window.ophirAccount = async function () {
    const none = { owner: null, team_role: 'titulaire', seller: false, company: null, owner_role: null };
    if (!window.ophirDb) return none;
    try { const { data } = await ophirDb.rpc('my_account'); return data || none; } catch (e) { return none; }
  };
  /* Espace vendeur : un compte acheteur est redirigé vers « Mon compte ».
     user.owner = compte au nom duquel on agit ; user.teamRole = 'titulaire' | 'admin' | 'editeur' ;
     manager = false pour un éditeur (pas de paiement, de formule, de profil ni d'équipe) */
  window.ophirRequireSeller = async function (opts) {
    const user = await ophirRequireUser();
    if (!user) return null;
    const acc = await ophirAccount();
    if (!acc.seller) { location.replace('/compte?vendre=1#profil'); return null; }
    user.owner = acc.owner || user.id;
    user.teamRole = acc.team_role;
    user.manager = acc.team_role !== 'editeur';
    user.company = acc.company;
    user.ownerRole = acc.owner_role;
    if (opts && opts.manager && !user.manager) { location.replace('/pro?ok=droits'); return null; }
    return user;
  };
  window.OPHIR_STATUS = { published: 'En ligne', draft: 'Brouillon', paused: 'En pause', pending: 'En attente de paiement' };
  window.OPHIR_KIND_LABEL = { immobilier: 'Immobilier', automobiles: 'Automobiles', 'location-vacances': 'Maison de luxe', 'location-vehicules': 'Location véhicule' };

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
