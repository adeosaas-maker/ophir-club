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
    essentiel: { name: 'Essentiel', price: 50000, limit: 10, top: 0, une: 0, team: 1 },
    prestige: { name: 'Prestige', price: 150000, limit: 30, top: 2, une: 0, team: 3 },
    elite: { name: 'Élite', price: 350000, limit: null, top: 2, une: 1, team: null }
  };
  window.OPHIR_LISTING_PRICE = 75000; // particulier : une annonce, 3 mois
  window.OPHIR_TEAM_FREE = 1; // agence ou concessionnaire sans formule : membres d'équipe
  window.ophirTeamLabel = (n) => (n == null ? 'Membres d’équipe illimités' : n === 1 ? '1 membre d’équipe' : `${n} membres d’équipe`);
  /* Campagnes publicitaires : types proposés et champs demandés pour chacun (« ! » = obligatoire).
     Les types « display » s'affichent automatiquement sur le site aux dates prévues ; les autres sont réalisés par l'équipe. */
  window.OPHIR_CAMPAIGN_TYPES = {
    banniere: { name: 'Bannière', text: 'Une bannière sobre en page d’accueil ou en tête des pages de catégorie.', display: true,
      fields: ['placements!', 'kinds', 'countries', 'dates!', 'link!', 'image!', 'mobile_image', 'headline'] },
    sponsorise: { name: 'Annonce sponsorisée', text: 'Votre bien ou votre marque présenté parmi les résultats, signalé comme sponsorisé.', display: true,
      fields: ['listing', 'kinds', 'countries', 'dates!', 'link', 'image', 'headline', 'body'] },
    rubrique: { name: 'Parrainage de rubrique', text: '« L’immobilier à Lagos, présenté par… » : votre logo en tête d’une catégorie ou d’un pays.', display: true,
      fields: ['kinds!', 'countries', 'dates!', 'logo!', 'link!', 'headline'] },
    video: { name: 'Vidéo dans la bannière', text: 'Un film court, sans le son, diffusé dans les emplacements publicitaires.', display: true,
      fields: ['placements!', 'kinds', 'countries', 'dates!', 'link!', 'video!', 'image', 'headline'] },
    habillage: { name: 'Habillage du site', text: 'Votre univers de marque sur l’ensemble d’Ophir Club, pour un lancement ou un temps fort.',
      fields: ['dates!', 'link', 'image', 'brief!'] },
    stories: { name: 'Stories vidéo verticales', text: 'Des vidéos verticales pensées pour le téléphone.',
      fields: ['dates!', 'video', 'link', 'brief!'] },
    article: { name: 'Article sponsorisé', text: 'Un contenu ou un guide signé dans le Magazine Ophir Club.',
      fields: ['dates', 'link', 'image', 'brief!'] },
    reseaux: { name: 'Réseaux sociaux', text: 'Vos biens et votre marque relayés sur nos comptes Instagram, Facebook, LinkedIn et TikTok.',
      fields: ['listing', 'dates', 'link', 'image', 'brief!'] },
    tournage: { name: 'Tournage vidéo ou drone', text: 'Un film de votre bien réalisé par nos équipes. À partir de 150 000 FCFA.',
      fields: ['listing', 'dates', 'brief!'] },
    programme: { name: 'Lancement de programme immobilier', text: 'Une page dédiée et des mises en avant pour un nouveau programme.',
      fields: ['kinds', 'countries', 'dates', 'link', 'image', 'brief!'] }
  };
  window.OPHIR_CAMPAIGN_STATUS = { brouillon: 'Brouillon', en_etude: 'En cours d’étude', devis: 'Devis à valider', payee: 'Confirmée', suspendue: 'Suspendue', refusee: 'Refusée', annulee: 'Annulée' };
  /* Statut affiché : une campagne confirmée est « programmée », « en ligne » ou « terminée » selon ses dates */
  window.ophirCampaignState = (c) => {
    if (c.status !== 'payee') return { key: c.status, label: OPHIR_CAMPAIGN_STATUS[c.status] };
    const today = new Date().toISOString().slice(0, 10);
    if (c.end_date && c.end_date < today) return { key: 'terminee', label: 'Terminée' };
    if (c.start_date && c.start_date > today) return { key: 'programmee', label: 'Programmée' };
    return { key: 'en_ligne', label: OPHIR_CAMPAIGN_TYPES[c.type] && OPHIR_CAMPAIGN_TYPES[c.type].display ? 'En ligne' : 'En cours' };
  };
  window.ophirCampaignPill = (k) => ({ brouillon: '', en_etude: 'pill-pending', devis: 'pill-boost', en_ligne: 'pill-published', programmee: 'pill-published', terminee: '', suspendue: 'pill-paused', refusee: 'pill-paused', annulee: '' }[k] || '');
  /* Nom d'une commande, quel que soit le produit */
  window.ophirProductName = (p) => (OPHIR_BOOSTS[p] ? OPHIR_BOOSTS[p].name
    : p === 'annonce' ? 'Publication d’une annonce'
    : p === 'campagne' ? 'Campagne publicitaire'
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
        <ul>${li('Une annonce en ligne pendant 3 mois')}${li('Photos, description et demandes')}${li('Mises en avant en option')}</ul>
        <p class="boost-price"><span data-amount="${OPHIR_LISTING_PRICE}" data-cur="XOF"></span> <small class="muted">/ annonce</small></p>
        <a href="/pro/annonce" class="btn-ghost">Déposer une annonce</a>
      </article>`,
      ...Object.entries(OPHIR_PLANS).map(([k, P]) => `
      <article class="boost${k === 'prestige' ? ' featured' : ''}${k === want ? ' wanted' : ''}" data-plan="${k}">
        ${k === 'prestige' ? '<span class="boost-tag">Le plus choisi</span>' : ''}
        <h2>${P.name}</h2>
        <p class="muted">${k === 'essentiel' ? 'Pour démarrer avec plusieurs annonces.' : k === 'prestige' ? 'Pour les agences actives, avec de la visibilité chaque mois.' : 'Pour les grandes agences et concessionnaires.'}</p>
        <ul>
          ${li(P.limit ? `Jusqu’à ${P.limit} annonces en ligne` : 'Annonces illimitées')}
          ${P.top ? li(`${P.top} mises en avant « En tête » par mois`) : ''}
          ${P.une ? li(`${P.une} mise en avant « À la une » par mois`) : ''}
          ${li(ophirTeamLabel(P.team))}
          ${k !== 'essentiel' ? li('Page agence dans l’annuaire') : ''}
          ${li('Mises en avant supplémentaires en option')}
        </ul>
        <p class="boost-price"><span data-amount="${P.price}" data-cur="XOF"></span> <small class="muted">/ mois</small></p>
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
