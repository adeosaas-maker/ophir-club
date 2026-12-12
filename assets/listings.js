/* Ophir Club — annonces : lecture dans la base (Supabase), avec repli sur le catalogue d'exemple,
   et rendu des cartes partagé par l'accueil, les catalogues, la page d'une annonce et l'espace pro. */
(function () {
  const KINDS = ['immobilier', 'automobiles', 'location-vacances', 'location-vehicules'];
  const PER = { 'location-vacances': '/ mois', 'location-vehicules': '/ jour' };
  const active = (t) => !!t && new Date(t).getTime() > Date.now();
  const db = () => window.ophirDb || null;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* Ligne de la base → annonce */
  function fromRow(r) {
    const premium = active(r.premium_until);
    /* Une annonce d'exemple (sans propriétaire) n'est jamais « Nouveau » */
    const badges = (r.badges || []).filter((b) => r.owner_id || b !== 'Nouveau');
    if (premium && !badges.includes('Premium')) badges.unshift('Premium');
    if (!badges.includes('Nouveau') && Date.now() - new Date(r.created_at).getTime() < 14 * 864e5 && r.owner_id) badges.push('Nouveau');
    return {
      id: r.id, kind: r.kind, owner: r.owner_id, status: r.status,
      title: r.title, description: r.description || '', place: r.place, country: r.country, dest: r.dest || '',
      type: r.type, brand: r.brand || '', amount: Number(r.amount), cur: r.cur,
      beds: r.beds, baths: r.baths, guests: r.guests, area: r.area, land: r.land_area, legal: r.legal_status, year: r.year, km: r.km, driver: r.driver,
      amen: r.amen || [], images: r.images || [], img: (r.images || [])[0] || '', badges,
      added: new Date(r.created_at).getTime(), updated: new Date(r.updated_at || r.created_at).getTime(), views: r.views || 0,
      paidUntil: r.paid_until, featuredUntil: r.featured_until, topUntil: r.top_until, premiumUntil: r.premium_until,
      featured: active(r.featured_until) || premium, top: active(r.top_until) || premium, premium,
      plans: r.plans || [], tour: r.tour_url || '', lat: r.lat, lng: r.lng
    };
  }
  /* Catalogue d'exemple (si la base ne répond pas) */
  function fromStatic(kind) {
    const C = window.OPHIR_CATALOG || {};
    const ks = kind ? [kind] : KINDS;
    return ks.flatMap((k) => (C[k] || []).map((l) => ({ ...l, kind: k, images: [l.img], amen: l.amen || [], description: '', added: l.added, featured: false, top: false })));
  }

  async function list(kind) {
    const sb = db();
    if (!sb) return fromStatic(kind);
    try {
      let q = sb.from('listings').select('*').eq('status', 'published');
      if (kind) q = q.eq('kind', kind);
      const [{ data, error }, logos] = await Promise.all([q.order('created_at', { ascending: false }).limit(500), sellerLogos()]);
      return error || !data ? fromStatic(kind) : data.map(fromRow).map((l) => (logos[l.owner] ? { ...l, logo: logos[l.owner].logo, seller: logos[l.owner].name, verified: !!logos[l.owner].verified } : l));
    } catch (e) { return fromStatic(kind); }
  }
  /* Logos des agences et concessionnaires (une seule lecture par page) */
  let logosP = null;
  function sellerLogos() {
    const sb = db();
    if (!sb) return Promise.resolve({});
    if (!logosP) logosP = Promise.resolve(sb.rpc('seller_logos')).then(({ data }) => Object.fromEntries((data || []).map((r) => [r.owner_id, r])), () => ({}));
    return logosP;
  }
  async function get(id) {
    const sb = db();
    if (sb) {
      try {
        const { data } = await sb.from('listings').select('*').eq('id', id).maybeSingle();
        if (data) return fromRow(data);
      } catch (e) {}
    }
    return fromStatic().find((l) => l.id === id) || null;
  }
  /* Annonces mises en avant pour l'accueil : « À la une » d'abord, puis les plus récentes */
  async function featured(n) {
    const all = await list();
    const f = all.filter((l) => l.featured).sort(() => Math.random() - 0.5);
    const by = (k) => all.filter((l) => !l.featured && l.kind === k);
    const rest = [...by('immobilier').slice(0, 3), ...by('automobiles').slice(0, 1), ...by('immobilier').slice(3), ...by('location-vacances'), ...by('automobiles').slice(1)];
    return [...f, ...rest].slice(0, n);
  }

  /* Images Unsplash : on demande la bonne largeur */
  const img = (url, w) => (url || '').includes('images.unsplash.com') ? url.replace(/([?&])w=\d+/, '$1w=' + w) : url;

  function favs() { try { return JSON.parse(localStorage.getItem('ophir-favs') || '[]'); } catch (e) { return []; } }

  /* Ligne de détail sous le titre */
  function detail(l) {
    if (l.kind === 'location-vacances') {
      const a = l.amen || [];
      return `<span class="spec">${l.beds} chambres · ${l.guests} voyageurs</span>${a.length ? `<span class="spec amen-line">${a.slice(0, 3).map((x) => `<span>${esc(x)}</span>`).join(' · ')}${a.length > 3 ? ` · <span>+${a.length - 3}</span>` : ''}</span>` : ''}`;
    }
    if (l.kind === 'immobilier') return l.area ? `<span class="spec" data-area="${l.area}" data-beds="${l.beds || 0}"></span>` : '';
    if (l.kind === 'location-vehicules') return `<span class="spec">${l.driver ? 'Avec chauffeur' : 'Sans chauffeur'}</span>`;
    return l.year ? `<span class="spec">${l.year} · ${(l.km || 0).toLocaleString(window.OPHIR_LOCALE || 'fr-FR')} km</span>` : '';
  }
  function card(l, opts) {
    const o = opts || {};
    const f = favs();
    return `<article class="listing">
      <div class="pic">
        <img src="${esc(img(l.img, 900))}" alt="${esc(l.title)}, ${esc(l.place)}" loading="lazy">
      </div>
      <a class="title stretch" id="lt-${esc(l.id)}" href="/annonce?id=${encodeURIComponent(l.id)}">${esc(l.title)} · ${esc(l.place)}</a>
      ${detail(l)}
      <div class="price-row">
        <span class="price"><span data-amount="${l.amount}" data-cur="${l.cur}"></span>${PER[l.kind] ? `<span class="per"> ${PER[l.kind]}</span>` : ''}</span>
        ${o.noFav ? '' : `<button type="button" class="fav" data-id="${esc(l.id)}" aria-label="Sauvegarder" aria-describedby="lt-${esc(l.id)}" aria-pressed="${f.includes(l.id)}">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>
        </button>`}
      </div>
      ${l.badges && l.badges.length ? `<span class="badges">${l.badges.map((b) => `<span${b === 'Premium' ? ' class="b-premium"' : ''}>${esc(b)}</span>`).join(' · ')}</span>` : ''}
      ${l.logo || l.verified ? `<span class="card-logo">${l.logo ? `<img src="${esc(l.logo)}" alt="${esc(l.seller || '')}" loading="lazy">` : ''}${l.verified ? verifiedBadge(!l.logo) : ''}</span>` : ''}
    </article>`;
  }
  /* Badge « Agence vérifiée » (documents contrôlés par Ophir Club) */
  const VERIFIED_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2l2.4 1.8 3-.2.9 2.9 2.5 1.7-1 2.8 1 2.8-2.5 1.7-.9 2.9-3-.2L12 22l-2.4-1.8-3 .2-.9-2.9-2.5-1.7 1-2.8-1-2.8 2.5-1.7.9-2.9 3 .2z"/><path d="M8 12.2l2.7 2.7L16.2 9.4" fill="none" stroke="var(--bg, #fff)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function verifiedBadge(withText) {
    return `<span class="verified" title="Agence vérifiée : documents contrôlés par Ophir Club">${VERIFIED_SVG}${withText !== false ? '<span>Agence vérifiée</span>' : '<span class="sr-only">Agence vérifiée</span>'}</span>`;
  }
  /* Prix (devise choisie) et surfaces (unité choisie) */
  function paint(box) {
    box.querySelectorAll('[data-amount]').forEach((el) => {
      const p = ophirPrice(+el.dataset.amount, el.dataset.cur);
      el.textContent = p.text;
      el.title = p.converted ? 'Prix indicatif. Prix fixé par le vendeur : ' + p.original : '';
    });
    box.querySelectorAll('[data-area]').forEach((el) => {
      el.textContent = (+el.dataset.beds ? el.dataset.beds + ' chambres · ' : '') + ophirArea(+el.dataset.area);
    });
  }
  /* Favoris (cœur) sur une liste de cartes */
  function bindFavs(box) {
    box.addEventListener('click', (e) => {
      const b = e.target.closest('.fav');
      if (!b) return;
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', on);
      const list = favs();
      const next = on ? [...list, b.dataset.id] : list.filter((x) => x !== b.dataset.id);
      try { localStorage.setItem('ophir-favs', JSON.stringify(next)); } catch (e2) {}
    });
  }

  /* Commodités (maisons) par groupe, avec leur icône */
  const ICON = {
    sea: '<path d="M3 16c2 0 2-1.5 4.5-1.5S10 16 12 16s2-1.5 4.5-1.5S19 16 21 16M3 20c2 0 2-1.5 4.5-1.5S10 20 12 20s2-1.5 4.5-1.5S19 20 21 20M8 11a4 4 0 0 1 8 0M12 4v2M5.6 6.6l1.4 1.4M18.4 6.6L17 8"/>',
    lagoon: '<path d="M3 17c2 0 2-1.5 4.5-1.5S10 17 12 17s2-1.5 4.5-1.5S19 17 21 17M7 13V8M7 8c-2 0-3 1-3 2M7 8c2 0 3 1 3 2M7 8c0-2-1-3-2-3M7 8c0-2 1-3 2-3"/>',
    pano: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 12h18M9 5v14M15 5v14"/>',
    mountain: '<path d="M3 19l6.5-10 4 6 2.5-3.5L21 19z"/><path d="M8 11.5l1.5 1 1.5-1"/>',
    city: '<path d="M3 20h18M5 20V10h5v10M10 20V4h8v16M13 8h2M13 12h2M13 16h2M7 13h1M7 16h1"/>',
    pool: '<path d="M8 16V5a2 2 0 0 1 4 0M16 16V5a2 2 0 0 0-2-2M8 8h8M8 12h8M3 19c2 0 2-1.5 4.5-1.5S10 19 12 19s2-1.5 4.5-1.5S19 19 21 19"/>',
    beach: '<path d="M12 4a8 8 0 0 1 8 8H4a8 8 0 0 1 8-8zM12 12v8M7 20h10"/>',
    garden: '<circle cx="12" cy="9" r="5"/><path d="M12 14v7M12 17l-2.5-2M12 16l2.5-2"/>',
    terrace: '<path d="M12 3l8 5H4zM12 8v5M5 21l2-8h10l2 8M7 17h10"/>',
    jacuzzi: '<path d="M3 13h18v3a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4zM8 9.5a1.5 1.5 0 1 0 0-.01M13 7a1.5 1.5 0 1 0 0-.01M16.5 10a1 1 0 1 0 0-.01"/>',
    parking: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M10 16V8h3a2.5 2.5 0 0 1 0 5h-3"/>',
    grill: '<path d="M4 10h16a8 8 0 0 1-16 0zM9 17l-2 4M15 17l2 4M9 6c0-1 1-1.5 1-3M14 6c0-1 1-1.5 1-3"/>',
    clim: '<rect x="3" y="4" width="18" height="8" rx="1.5"/><path d="M6 9h12M8 15v1.5M12 15v4M16 15v1.5"/>',
    wifi: '<path d="M4.5 10a11 11 0 0 1 15 0M7.5 13.5a6.5 6.5 0 0 1 9 0M10.5 17a2 2 0 0 1 3 0"/><circle cx="12" cy="19.5" r=".6"/>',
    gym: '<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>',
    cinema: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
    lift: '<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M9 10l3-3 3 3M9 14l3 3 3-3"/>',
    kitchen: '<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M4 9h16M8 6h.01M11 6h.01M8 13v4"/>',
    staff: '<circle cx="12" cy="7.5" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0M10.5 13.5L12 16l1.5-2.5"/>',
    chef: '<path d="M7 14a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17.6 6.05 4 4 0 0 1 17 14zM7 14v6h10v-6M10 17h4"/>',
    shield: '<path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
    bell: '<path d="M4 18h16M5.5 18a6.5 6.5 0 0 1 13 0M12 11.5V9M10 9h4"/>',
    car: '<path d="M5 15l1.6-5.2A2 2 0 0 1 8.5 8.5h7a2 2 0 0 1 1.9 1.3L19 15M4 15h16v4H4zM7 19v1.5M17 19v1.5M7.5 17h.01M16.5 17h.01"/>'
  };
  const AMEN_GROUPS = [
    ['Vue', [['Vue mer', 'sea'], ['Vue sur le lagon', 'lagoon'], ['Vue panoramique', 'pano'], ['Vue sur la montagne', 'mountain'], ['Vue sur la ville', 'city']]],
    ['Extérieur', [['Piscine', 'pool'], ['Accès plage', 'beach'], ['Jardin', 'garden'], ['Terrasse', 'terrace'], ['Jacuzzi', 'jacuzzi'], ['Parking', 'parking'], ['Cuisine extérieure', 'grill']]],
    ['Intérieur', [['Climatisation', 'clim'], ['Wi-Fi', 'wifi'], ['Salle de sport', 'gym'], ['Cinéma privé', 'cinema'], ['Ascenseur', 'lift'], ['Cuisine ouverte', 'kitchen']]],
    ['Services', [['Personnel de maison', 'staff'], ['Chef privé', 'chef'], ['Sécurité 24h/24', 'shield'], ['Conciergerie', 'bell'], ['Chauffeur', 'car']]]
  ];
  const amenIcon = (name, size) => {
    const hit = AMEN_GROUPS.flatMap(([, items]) => items).find(([n]) => n === name);
    return hit ? `<svg width="${size || 20}" height="${size || 20}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[hit[1]]}</svg>` : '';
  };

  window.ophirListings = { verifiedBadge, ICON, AMEN_GROUPS, amenIcon, KINDS, PER, list, get, featured, fromRow, img, card, paint, bindFavs, esc, active };
})();
