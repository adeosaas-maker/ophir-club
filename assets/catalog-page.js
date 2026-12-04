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
  const PANEL = !!document.getElementById('filters-modal'); // panneau « Filtres » (Maison de luxe à louer)
  const FILTERS = (PANEL ? [] : HOME
    ? [['type', 'dd-type', 'Type', (l) => l.type]]
    : [['marque', 'dd-marque', 'Marque', (l) => l.brand],
       ['type', 'dd-type', 'Catégorie', (l) => l.type]])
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
  /* Filtres du panneau */
  const TYPES = PANEL ? JSON.parse(ddOf('dd-type').dataset.options).slice(1) : [];
  let types = (qs.get('type') || '').split(',').map((v) => TYPES.find((t) => slug(t) === v)).filter(Boolean);
  let beds = Number(qs.get('chambres')) || 0;
  let exact = qs.get('exact') === '1';
  let baths = Number(qs.get('sdb')) || 0;
  let guests = Number(qs.get('voyageurs')) || 0;
  let amin = Number(qs.get('surface_min')) || null; // en m²
  let amax = Number(qs.get('surface_max')) || null;
  const AREAS = [100, 200, 300, 400, 500, 750, 1000];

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
    let list = ALL.filter((l) => vals.every(({ val, all, get }) => !val || val === all || get(l) === val));
    if (types.length) list = list.filter((l) => types.includes(l.type));
    if (beds) list = list.filter((l) => exact ? l.beds === beds : l.beds >= beds);
    if (baths) list = list.filter((l) => (l.baths || 0) >= baths);
    if (guests) list = list.filter((l) => (l.guests || 0) >= guests);
    if (amin) list = list.filter((l) => (l.area || 0) >= amin);
    if (amax) list = list.filter((l) => (l.area || 0) <= amax);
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
    types.forEach((t) => chips.push(['type:' + t, t]));
    if (dest) chips.push(['destination', DEST_LABEL[dest] || dest]);
    if (q) chips.push(['q', `« ${q} »`]);
    if (pmin || pmax) {
      const f = (v) => ophirPrice(v, 'XOF').text;
      chips.push(['prix', pmin && pmax ? `${f(pmin)} – ${f(pmax)}` : pmin ? `Dès ${f(pmin)}` : `Jusqu’à ${f(pmax)}`]);
    }
    if (beds) chips.push(['beds', exact ? `${beds} chambre${beds > 1 ? 's' : ''}` : `${beds} chambre${beds > 1 ? 's' : ''} et +`]);
    if (baths) chips.push(['baths', `${baths} salle${baths > 1 ? 's' : ''} de bains et +`]);
    if (guests) chips.push(['guests', `${guests} voyageurs et +`]);
    if (amin || amax) chips.push(['surface', amin && amax ? `${ophirArea(amin)} – ${ophirArea(amax)}` : amin ? `Dès ${ophirArea(amin)}` : `Jusqu’à ${ophirArea(amax)}`]);
    const AMEN_LABEL = {};
    document.querySelectorAll('[data-amen]').forEach((b) => { AMEN_LABEL[slug(b.dataset.amen)] = b.dataset.amen; b.setAttribute('aria-pressed', amen.includes(slug(b.dataset.amen))); });
    amen.forEach((a) => chips.push(['amen:' + a, AMEN_LABEL[a] || a]));
    const chipHtml = chips.map(([k, label]) => `<button type="button" class="chip" data-chip="${k}">${label}<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg><span class="sr-only">Retirer ce filtre</span></button>`).join('');
    const chipBox = document.getElementById('cat-chips');
    chipBox.innerHTML = chipHtml;
    chipBox.hidden = !chips.length;
    if (PANEL) {
      const fbtn = document.querySelector('[data-filters-open] .filters-count');
      const n = chips.filter(([k]) => k !== 'q' && k !== 'destination').length;
      fbtn.textContent = n; fbtn.hidden = !n;
      document.getElementById('fp-selected').innerHTML = chipHtml;
      document.getElementById('fp-n').textContent = `(${chips.length})`;
      document.getElementById('fp-selected-sec').hidden = !chips.length;
      document.getElementById('fp-show').textContent = list.length ? `Afficher ${list.length} bien${list.length > 1 ? 's' : ''}` : 'Aucun bien';
      paintPanel();
    }

    /* Adresse partageable */
    const p = new URLSearchParams();
    vals.forEach(({ param, val, all }) => { if (val && val !== all) p.set(param, param === 'chambres' || param === 'voyageurs' ? parseInt(val, 10) : slug(val)); });
    if (types.length) p.set('type', types.map(slug).join(','));
    if (beds) p.set('chambres', beds);
    if (beds && exact) p.set('exact', '1');
    if (baths) p.set('sdb', baths);
    if (guests) p.set('voyageurs', guests);
    if (amin) p.set('surface_min', amin);
    if (amax) p.set('surface_max', amax);
    if (dest) p.set('destination', dest);
    if (q) p.set('q', q);
    if (pmin) p.set('min', pmin);
    if (pmax) p.set('max', pmax);
    if (amen.length) p.set('commodites', amen.join(','));
    if (sort !== SORTS[0]) p.set('tri', slug(sort));
    history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : ''));
  }

  /* ---------- Panneau « Filtres » (modèle JamesEdition) ---------- */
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
  const svg = (k) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
  const MORE = '<button type="button" class="fp-more" aria-expanded="false"><span>Voir plus</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>';
  const PR = { min: 1.3e6, max: 30e6, step: 250e3 }; // fourchette du curseur, en FCFA (≈ 2 000 € à 45 000 € par mois)
  const CUR_SIGN = { XOF: 'FCFA', MAD: 'MAD', EUR: '€', USD: '$' };
  const rate = () => (((window.OPHIR_CONFIG || {}).rates || {})[ophirCurrency()] || 1);
  let fpLo, fpHi, fpMin, fpMax;

  function areaOptions(which) {
    return [which === 'min' ? 'Minimum' : 'Maximum', ...AREAS.map((v) => ophirArea(v))];
  }
  function paintPanel() {
    document.querySelectorAll('#fp-types input').forEach((c) => { c.checked = types.includes(c.value); });
    [['beds', beds], ['baths', baths], ['guests', guests]].forEach(([k, v]) => {
      document.querySelectorAll(`[data-seg="${k}"] button`).forEach((b) => b.setAttribute('aria-checked', +b.dataset.v === v));
    });
    document.getElementById('fp-exact').checked = exact;
    /* Prix */
    const clamp = (v) => Math.min(PR.max, Math.max(PR.min, v));
    fpLo.value = clamp(pmin ?? PR.min); fpHi.value = clamp(pmax ?? PR.max);
    const pa = (fpLo.value - PR.min) / (PR.max - PR.min) * 100, pb = (fpHi.value - PR.min) / (PR.max - PR.min) * 100;
    const fill = document.querySelector('#fp-range .fill');
    fill.style.left = pa + '%'; fill.style.width = Math.max(0, pb - pa) + '%';
    fpLo.style.zIndex = pa > 90 ? 3 : 1;
    const show = (v) => Math.round(v / rate()).toLocaleString(window.OPHIR_LOCALE || 'fr-FR');
    if (document.activeElement !== fpMin) fpMin.value = pmin == null ? '' : show(pmin);
    if (document.activeElement !== fpMax) fpMax.value = pmax == null ? '' : show(pmax);
    document.querySelector('[data-fp-clear=min]').hidden = pmin == null;
    document.querySelector('[data-fp-clear=max]').hidden = pmax == null;
    document.querySelectorAll('[data-fp-cur]').forEach((el) => { el.textContent = CUR_SIGN[ophirCurrency()] || 'FCFA'; });
    /* Surface */
    const ai = (v) => (v ? AREAS.indexOf(v) + 1 : 0);
    const dmin = ddOf('dd-amin'), dmax = ddOf('dd-amax');
    const omin = areaOptions('min'), omax = areaOptions('max');
    dmin.ophirSetOptions(omin, omin[ai(amin)]); dmax.ophirSetOptions(omax, omax[ai(amax)]);
    dmin.classList.toggle('has-value', !!amin); dmax.classList.toggle('has-value', !!amax);
  }

  function initPanel(removeChip, clearAll, apply) {
    const fm = document.getElementById('filters-modal');
    const veil = document.querySelector('.fp-veil');
    const opener = document.querySelector('[data-filters-open]');
    const setF = (on) => {
      fm.hidden = !on; veil.hidden = !on;
      document.documentElement.classList.toggle('no-scroll', on);
      if (on) { fm.querySelector('.fp-body').scrollTop = 0; fm.querySelector('.fp-head .icon-btn').focus(); } else opener.focus();
    };
    opener.addEventListener('click', () => setF(true));
    document.querySelectorAll('[data-filters-close]').forEach((b) => b.addEventListener('click', () => setF(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !fm.hidden && !fm.querySelector('.dd.open')) setF(false); });

    /* Types (cases à cocher) */
    const tbox = document.getElementById('fp-types');
    tbox.innerHTML = TYPES.map((t) => `<label class="fp-check"><input type="checkbox" value="${t}"><span>${t}</span></label>`).join('') + (TYPES.length > 3 ? MORE : '');
    tbox.addEventListener('change', (e) => {
      const c = e.target.closest('input'); if (!c) return;
      types = c.checked ? [...types, c.value] : types.filter((t) => t !== c.value);
      apply();
    });

    /* Commodités par groupe, avec icônes */
    document.getElementById('fp-amen').innerHTML = AMEN_GROUPS.map(([title, items]) => `<section class="fp-sec"><h3>${title}</h3><div class="fp-amen" data-more="5">${items.map(([label, ic]) => `<button type="button" class="fp-pill" aria-pressed="false" data-amen="${label}">${svg(ic)}<span>${label}</span></button>`).join('')}${items.length > 5 ? MORE : ''}</div></section>`).join('');
    fm.querySelectorAll('[data-more]').forEach((box) => {
      const n = +box.dataset.more;
      const kids = () => [...box.children].filter((c) => !c.classList.contains('fp-more'));
      const fold = (open) => {
        kids().forEach((c, i) => { c.hidden = !open && i >= n; });
        const m = box.querySelector('.fp-more'); if (!m) return;
        m.setAttribute('aria-expanded', open); m.querySelector('span').textContent = open ? 'Voir moins' : 'Voir plus';
      };
      fold(false);
      const m = box.querySelector('.fp-more');
      if (m) m.addEventListener('click', () => fold(m.getAttribute('aria-expanded') !== 'true'));
    });
    document.getElementById('fp-amen').addEventListener('click', (e) => {
      const b = e.target.closest('[data-amen]'); if (!b) return;
      const a = slug(b.dataset.amen);
      amen = amen.includes(a) ? amen.filter((x) => x !== a) : [...amen, a];
      apply();
    });
    /* Ouvrir « Voir plus » si une commodité masquée est déjà choisie */
    fm.querySelectorAll('[data-amen][hidden]').forEach((b) => { if (amen.includes(slug(b.dataset.amen))) b.parentElement.querySelector('.fp-more').click(); });

    /* Chambres, salles de bains, voyageurs */
    fm.querySelectorAll('[data-seg]').forEach((g) => g.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const v = +b.dataset.v;
      if (g.dataset.seg === 'beds') beds = v; else if (g.dataset.seg === 'baths') baths = v; else guests = v;
      apply();
    }));
    document.getElementById('fp-exact').addEventListener('change', (e) => { exact = e.target.checked; apply(); });

    /* Prix : curseur double + saisie */
    [fpLo, fpHi] = document.querySelectorAll('#fp-range input');
    fpMin = document.getElementById('fp-min'); fpMax = document.getElementById('fp-max');
    [fpLo, fpHi].forEach((i) => { i.min = PR.min; i.max = PR.max; i.step = PR.step; });
    fpLo.addEventListener('input', () => { if (+fpLo.value > +fpHi.value - PR.step) fpLo.value = +fpHi.value - PR.step; pmin = +fpLo.value <= PR.min ? null : +fpLo.value; apply(); });
    fpHi.addEventListener('input', () => { if (+fpHi.value < +fpLo.value + PR.step) fpHi.value = +fpLo.value + PR.step; pmax = +fpHi.value >= PR.max ? null : +fpHi.value; apply(); });
    const parse = (str) => {
      let t = str.toLowerCase().replace(/[\s  ]/g, '').replace(/fcfa|cfa|xof|mad|dh|eur|€|usd|\$/g, '');
      if (!t) return null;
      let mult = 1;
      if (/m$/.test(t)) { mult = 1e6; t = t.slice(0, -1); } else if (/k$/.test(t)) { mult = 1e3; t = t.slice(0, -1); }
      t = t.replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.');
      const n = Number(t);
      return t && isFinite(n) && n >= 0 ? Math.round(n * mult * rate()) : NaN;
    };
    [['min', fpMin], ['max', fpMax]].forEach(([w, inp]) => {
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
      inp.addEventListener('blur', () => {
        const v = parse(inp.value);
        inp.parentElement.classList.toggle('invalid', Number.isNaN(v));
        if (Number.isNaN(v)) return;
        if (w === 'min') pmin = v; else pmax = v;
        if (pmin != null && pmax != null && pmin > pmax) [pmin, pmax] = [pmax, pmin];
        apply();
      });
    });
    fm.querySelectorAll('[data-fp-clear]').forEach((x) => x.addEventListener('click', () => {
      if (x.dataset.fpClear === 'min') pmin = null; else pmax = null;
      apply();
    }));

    /* Surface habitable */
    ddOf('dd-amin').addEventListener('dd:change', (e) => { const i = areaOptions('min').indexOf(e.detail.value); amin = i > 0 ? AREAS[i - 1] : null; if (amin && amax && amin > amax) amax = null; apply(); });
    ddOf('dd-amax').addEventListener('dd:change', (e) => { const i = areaOptions('max').indexOf(e.detail.value); amax = i > 0 ? AREAS[i - 1] : null; if (amin && amax && amin > amax) amin = null; apply(); });

    document.getElementById('fp-selected').addEventListener('click', removeChip);
    document.getElementById('filters-clear').addEventListener('click', () => clearAll(true));
  }

  document.addEventListener('ophir:ready', () => {
    /* Barre de recherche (page Immobilier) : lieu + type + budget */
    const form = document.getElementById('search-form');
    const price = form && window.ophirPriceRange ? ophirPriceRange(KIND === 'automobiles' ? 'Automobiles' : KIND === 'location-vacances' ? 'Location' : 'Immobilier') : null;
    const syncBar = () => {
      if (!form) return;
      form.q.value = q;
      if (price) price.set(pmin, pmax);
      if (PANEL) {
        const tdd = ddOf('dd-type');
        tdd.ophirSetOptions(optionsOf('dd-type'), types.length === 1 ? types[0] : 'Type');
        if (types.length > 1) tdd.querySelector('.dd-trigger span').textContent = `${types.length} types`;
        tdd.classList.toggle('has-value', types.length > 0);
        const bo = optionsOf('dd-beds');
        ddOf('dd-beds').ophirSetOptions(bo, beds ? bo[beds] : bo[0]);
      }
    };
    if (form) {
      syncBar();
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        q = form.q.value.trim();
        if (price) { const v = price.get(); pmin = v.min; pmax = v.max; price.close(); }
        if (PANEL) { const t = ddOf('dd-type').dataset.value; if (t !== 'Type' || types.length < 2) types = t === 'Type' ? [] : [t]; const bi = optionsOf('dd-beds').indexOf(ddOf('dd-beds').dataset.value); beds = bi > 0 ? bi : 0; }
        render();
        document.getElementById('cat-count').scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
    FILTERS.forEach(([, id]) => ddOf(id).addEventListener('dd:change', render));
    if (PANEL) {
      ddOf('dd-type').addEventListener('dd:change', (e) => { types = e.detail.value === 'Type' ? [] : [e.detail.value]; syncBar(); render(); });
      ddOf('dd-beds').addEventListener('dd:change', (e) => { const i = optionsOf('dd-beds').indexOf(e.detail.value); beds = i > 0 ? i : 0; exact = false; render(); });
    }
    if (sortDd) sortDd.addEventListener('dd:change', render);
    const removeChip = (e) => {
      const c = e.target.closest('[data-chip]');
      if (!c) return;
      const k = c.dataset.chip;
      if (k === 'destination') dest = '';
      if (k === 'q') q = '';
      if (k === 'prix') { pmin = null; pmax = null; }
      if (k === 'beds') { beds = 0; exact = false; }
      if (k === 'baths') baths = 0;
      if (k === 'guests') guests = 0;
      if (k === 'surface') { amin = null; amax = null; }
      if (k.startsWith('type:')) types = types.filter((t) => t !== k.slice(5));
      if (k.startsWith('amen:')) amen = amen.filter((a) => a !== k.slice(5));
      syncBar();
      render();
    };
    document.getElementById('cat-chips').addEventListener('click', removeChip);
    const clearAll = (keepText) => {
      FILTERS.forEach(([, id, all]) => ddOf(id).ophirSetOptions(optionsOf(id), all));
      if (!keepText) { dest = ''; q = ''; }
      pmin = null; pmax = null; amen = [];
      types = []; beds = 0; exact = false; baths = 0; guests = 0; amin = null; amax = null;
      syncBar();
      render();
    };
    document.getElementById('cat-reset').addEventListener('click', () => clearAll(false));
    if (PANEL) initPanel(removeChip, clearAll, () => { syncBar(); render(); });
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
