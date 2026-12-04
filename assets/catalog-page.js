/* Ophir Club — pages Immobilier et Automobiles : filtres, tri et liste des annonces.
   Les filtres se lisent et s'écrivent dans l'adresse (ex. /immobilier?type=villas&pays=senegal). */
(function () {
  const KIND = document.body.dataset.catalog; // 'immobilier', 'automobiles', 'location-vacances' ou 'location-vehicules'
  const HOME = KIND === 'immobilier' || KIND === 'location-vacances';
  const RENT = KIND.startsWith('location');
  const ALL = (window.OPHIR_CATALOG || {})[KIND] || [];
  const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  /* Filtres disponibles : [nom du paramètre, id du menu, libellé « tous », fonction qui lit la valeur d'une annonce] */
  const TYPE_SLUGS = { residences: 'Résidences de prestige', suv: 'SUV de luxe', collection: 'Voitures de collection' };
  const FILTERS = (HOME
    ? [['type', 'dd-type', 'Tous les types', (l) => l.type], ['chambres', 'dd-beds', 'Toutes les chambres', null], ['voyageurs', 'dd-guests', 'Tous les voyageurs', null]]
    : [['marque', 'dd-marque', 'Toutes les marques', (l) => l.brand],
       ['type', 'dd-type', 'Toutes les catégories', (l) => l.type]])
    .filter(([, id]) => document.getElementById(id));

  const qs = new URLSearchParams(location.search);
  const ddOf = (id) => document.getElementById(id);
  const optionsOf = (id) => JSON.parse(ddOf(id).dataset.options);

  /* Valeur initiale des menus d'après l'adresse (avant leur création par app.js) */
  FILTERS.forEach(([param, id]) => {
    const v = qs.get(param);
    if (!v) return;
    const match = optionsOf(id).find((o) => slug(o) === v || slug(o) === slug(TYPE_SLUGS[v] || '') || slug(o).startsWith(v));
    if (match) ddOf(id).dataset.value = match;
  });
  const SORTS = ['Plus récents', 'Prix croissant', 'Prix décroissant'];
  const sortDd = ddOf('dd-sort');
  if (sortDd && qs.get('tri')) { const s = SORTS.find((o) => slug(o) === qs.get('tri')); if (s) sortDd.dataset.value = s; }

  /* Filtres venus de la recherche ou des menus, sans menu dédié : destination, texte, prix */
  let dest = qs.get('destination') || '';
  let q = (qs.get('q') || '').trim();
  let pmin = Number(qs.get('min')) || null;   // en FCFA
  let pmax = Number(qs.get('max')) || null;
  let amen = (qs.get('commodites') || '').split(',').filter(Boolean); // commodités choisies (en slug)

  const toXof = (l) => l.amount * ((((window.OPHIR_CONFIG || {}).rates || {})[l.cur]) || 1);
  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const DEST_LABEL = { dakar: 'Dakar', abidjan: 'Abidjan', lagos: 'Lagos', accra: 'Accra', marrakech: 'Marrakech', casablanca: 'Casablanca', 'le-caire': 'Le Caire', hammamet: 'Hammamet', 'le-cap': 'Le Cap', nairobi: 'Nairobi', zanzibar: 'Zanzibar', kigali: 'Kigali', maurice: 'Île Maurice' };

  let favs = [];
  try { favs = JSON.parse(localStorage.getItem('ophir-favs') || '[]'); } catch (e) {}

  function card(l) {
    const detail = KIND === 'location-vacances'
      ? `<span class="title">${l.beds} chambres · ${l.guests} voyageurs</span>${(l.amen || []).length ? `<span class="title amen-line">${l.amen.slice(0, 3).map((a) => `<span>${a}</span>`).join(' · ')}${l.amen.length > 3 ? ` · <span>+${l.amen.length - 3}</span>` : ''}</span>` : ''}`
      : KIND === 'immobilier'
      ? `<span class="title" data-area="${l.area}" data-beds="${l.beds}"></span>`
      : KIND === 'location-vehicules'
      ? `<span class="title">${l.driver ? 'Avec chauffeur' : 'Sans chauffeur'}</span>`
      : `<span class="title">${l.year} · ${l.km.toLocaleString(window.OPHIR_LOCALE || 'fr-FR')} km</span>`;
    return `<article class="listing">
      <div class="pic">
        <img src="${l.img}" alt="${l.title}, ${l.place}" loading="lazy">
        ${l.badges.length ? `<div class="badges">${l.badges.map((b) => `<span>${b}</span>`).join('')}</div>` : ''}
        <button type="button" class="fav" data-id="${l.id}" aria-label="Sauvegarder" aria-pressed="${favs.includes(l.id)}">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>
        </button>
      </div>
      <span class="price"><span data-amount="${l.amount}" data-cur="${l.cur}"></span>${RENT ? `<span class="per"> ${KIND === 'location-vacances' ? '/ mois' : '/ jour'}</span>` : ''}</span>
      <span class="title">${l.title} · ${l.place}</span>
      ${detail}
    </article>`;
  }

  function paintDynamic(box) {
    box.querySelectorAll('[data-amount]').forEach((el) => {
      const p = ophirPrice(+el.dataset.amount, el.dataset.cur);
      el.textContent = p.text;
      el.title = p.converted ? 'Prix indicatif. Prix fixé par le vendeur : ' + p.original : '';
    });
    box.querySelectorAll('[data-area]').forEach((el) => {
      el.textContent = el.dataset.beds + ' chambres · ' + ophirArea(+el.dataset.area);
    });
  }

  function render() {
    const vals = FILTERS.map(([param, id, all, get]) => ({ param, val: ddOf(id).dataset.value, all, get }));
    let list = ALL.filter((l) => vals.every(({ val, all, get, param }) => {
      if (!val || val === all) return true;
      if (param === 'chambres') return l.beds >= parseInt(val, 10);
      if (param === 'voyageurs') return (l.guests || 0) >= parseInt(val, 10);
      return get(l) === val;
    }));
    if (dest) list = list.filter((l) => l.dest === dest);
    if (q) { const nq = norm(q); list = list.filter((l) => norm(`${l.title} ${l.place} ${l.country} ${l.brand || ''} ${l.type}`).includes(nq)); }
    if (pmin) list = list.filter((l) => toXof(l) >= pmin);
    if (pmax) list = list.filter((l) => toXof(l) <= pmax);
    if (amen.length) list = list.filter((l) => amen.every((a) => (l.amen || []).some((x) => slug(x) === a)));
    const sort = (sortDd && sortDd.dataset.value) || SORTS[0];
    list.sort(sort === 'Prix croissant' ? (a, b) => toXof(a) - toXof(b)
      : sort === 'Prix décroissant' ? (a, b) => toXof(b) - toXof(a)
      : (a, b) => b.added - a.added);

    const box = document.getElementById('cat-list');
    const WORDS = {
      immobilier: ['bien disponible', 'biens disponibles', 'Aucun bien disponible'],
      automobiles: ['voiture disponible', 'voitures disponibles', 'Aucune voiture disponible'],
      'location-vacances': ['bien à louer', 'biens à louer', 'Aucun bien à louer'],
      'location-vehicules': ['voiture à louer', 'voitures à louer', 'Aucune voiture à louer']
    };
    const word = WORDS[KIND];
    document.getElementById('cat-count').textContent = list.length ? `${list.length} ${list.length > 1 ? word[1] : word[0]}` : word[2];
    box.innerHTML = list.map(card).join('');
    document.getElementById('cat-empty').hidden = list.length > 0;
    paintDynamic(box);

    /* Pastilles des filtres sans menu */
    const chips = [];
    if (dest) chips.push(['destination', DEST_LABEL[dest] || dest]);
    if (q) chips.push(['q', `« ${q} »`]);
    if (pmin || pmax) {
      const f = (v) => ophirPrice(v, 'XOF').text;
      chips.push(['prix', pmin && pmax ? `${f(pmin)} – ${f(pmax)}` : pmin ? `Dès ${f(pmin)}` : `Jusqu’à ${f(pmax)}`]);
    }
    const AMEN_LABEL = {};
    document.querySelectorAll('[data-amen]').forEach((b) => { AMEN_LABEL[slug(b.dataset.amen)] = b.dataset.amen; b.setAttribute('aria-pressed', amen.includes(slug(b.dataset.amen))); });
    amen.forEach((a) => chips.push(['amen:' + a, AMEN_LABEL[a] || a]));
    const fbtn = document.querySelector('[data-filters-open] .filters-count');
    if (fbtn) {
      const gv = ddOf('dd-guests') && ddOf('dd-guests').dataset.value;
      const n = amen.length + (gv && gv !== 'Tous les voyageurs' ? 1 : 0);
      fbtn.textContent = n; fbtn.hidden = !n;
    }
    const chipBox = document.getElementById('cat-chips');
    chipBox.innerHTML = chips.map(([k, label]) => `<button type="button" class="chip" data-chip="${k}">${label}<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg><span class="sr-only">Retirer ce filtre</span></button>`).join('');
    chipBox.hidden = !chips.length;

    /* Adresse partageable */
    const p = new URLSearchParams();
    vals.forEach(({ param, val, all }) => { if (val && val !== all) p.set(param, param === 'chambres' || param === 'voyageurs' ? parseInt(val, 10) : slug(val)); });
    if (dest) p.set('destination', dest);
    if (q) p.set('q', q);
    if (pmin) p.set('min', pmin);
    if (pmax) p.set('max', pmax);
    if (amen.length) p.set('commodites', amen.join(','));
    if (sort !== SORTS[0]) p.set('tri', slug(sort));
    history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : ''));
  }

  document.addEventListener('ophir:ready', () => {
    /* Barre de recherche (page Immobilier) : lieu + type + budget */
    const form = document.getElementById('search-form');
    const price = form && window.ophirPriceRange ? ophirPriceRange(KIND === 'automobiles' ? 'Automobiles' : KIND === 'location-vacances' ? 'Location' : 'Immobilier') : null;
    const syncBar = () => { if (!form) return; form.q.value = q; if (price) price.set(pmin, pmax); };
    if (form) {
      syncBar();
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        q = form.q.value.trim();
        if (price) { const v = price.get(); pmin = v.min; pmax = v.max; price.close(); }
        render();
        document.getElementById('cat-count').scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
    FILTERS.forEach(([, id]) => ddOf(id).addEventListener('dd:change', render));
    if (sortDd) sortDd.addEventListener('dd:change', render);
    document.getElementById('cat-chips').addEventListener('click', (e) => {
      const c = e.target.closest('[data-chip]');
      if (!c) return;
      if (c.dataset.chip === 'destination') dest = '';
      if (c.dataset.chip === 'q') q = '';
      if (c.dataset.chip === 'prix') { pmin = null; pmax = null; }
      if (c.dataset.chip.startsWith('amen:')) amen = amen.filter((a) => a !== c.dataset.chip.slice(5));
      syncBar();
      render();
    });
    document.getElementById('cat-reset').addEventListener('click', () => {
      FILTERS.forEach(([, id, all]) => ddOf(id).ophirSetOptions(optionsOf(id), all));
      dest = ''; q = ''; pmin = null; pmax = null; amen = [];
      syncBar();
      render();
    });
    /* Fenêtre « Filtres » (voyageurs, commodités) */
    const fm = document.getElementById('filters-modal');
    if (fm) {
      const veil = document.querySelector('[data-filters-close].prefs-veil');
      const setF = (on) => { fm.hidden = !on; veil.hidden = !on; document.documentElement.classList.toggle('no-scroll', on); if (on) fm.querySelector('.dd-trigger').focus(); };
      document.querySelector('[data-filters-open]').addEventListener('click', () => setF(true));
      document.querySelectorAll('[data-filters-close]').forEach((b) => b.addEventListener('click', () => setF(false)));
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !fm.hidden && !fm.querySelector('.dd.open')) setF(false); });
      document.getElementById('amen-grid').addEventListener('click', (e) => {
        const b = e.target.closest('[data-amen]');
        if (!b) return;
        const a = slug(b.dataset.amen);
        amen = amen.includes(a) ? amen.filter((x) => x !== a) : [...amen, a];
        render();
      });
      document.getElementById('filters-clear').addEventListener('click', () => {
        amen = [];
        const g = ddOf('dd-guests'); g.ophirSetOptions(optionsOf('dd-guests'), 'Tous les voyageurs');
        render();
      });
    }
    document.getElementById('cat-list').addEventListener('click', (e) => {
      const b = e.target.closest('.fav');
      if (!b) return;
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', on);
      favs = on ? [...favs, b.dataset.id] : favs.filter((x) => x !== b.dataset.id);
      try { localStorage.setItem('ophir-favs', JSON.stringify(favs)); } catch (e2) {}
    });
    document.addEventListener('ophir:currency', render);
    document.addEventListener('ophir:unit', render);
    render();
  });
})();
