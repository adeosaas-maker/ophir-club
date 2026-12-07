/* Ophir Club — pages Immobilier et Automobiles : filtres, tri et liste des annonces.
   Les filtres se lisent et s'écrivent dans l'adresse (ex. /immobilier?type=villas&pays=senegal). */
(function () {
  const KIND = document.body.dataset.catalog; // 'immobilier', 'automobiles', 'location-vacances' ou 'location-vehicules'
  const HOME = KIND === 'immobilier' || KIND === 'location-vacances';
  const RENT = KIND.startsWith('location');
  let ALL = []; // rempli depuis la base au démarrage (repli : catalogue d'exemple)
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
  const SALE = KIND === 'immobilier';
  const AREAS = SALE ? [100, 200, 300, 500, 750, 1000, 1500, 2000] : [100, 200, 300, 400, 500, 750, 1000];
  /* Immobilier : terrain minimum et titre foncier (informations déclarées par le vendeur) */
  const LANDS = [250, 500, 1000, 2000, 5000, 10000];
  let land = Number(qs.get('terrain_min')) || null;
  let titled = qs.get('titre') === '1';

  const toXof = (l) => l.amount * ((((window.OPHIR_CONFIG || {}).rates || {})[l.cur]) || 1);
  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const DEST_LABEL = { dakar: 'Dakar', abidjan: 'Abidjan', lagos: 'Lagos', accra: 'Accra', marrakech: 'Marrakech', casablanca: 'Casablanca', 'le-caire': 'Le Caire', hammamet: 'Hammamet', 'le-cap': 'Le Cap', nairobi: 'Nairobi', zanzibar: 'Zanzibar', kigali: 'Kigali', maurice: 'Île Maurice' };

  const L = window.ophirListings;
  let shown = [], mapOn = false, mapObj = null;
  const card = (l) => L.card(l);
  const paintDynamic = (box) => L.paint(box);

  /* ---------- Vue carte et alertes ---------- */
  const priceShort = (l) => ophirPrice(l.amount, l.cur).text.replace(/\s?(FCFA|XOF)$/, ' F');
  function paintMap() {
    const el = document.getElementById('cat-map');
    if (!el || !window.ophirMap) return;
    if (mapObj) { mapObj.markers.forEach((m) => m.remove()); mapObj.map.remove(); mapObj = null; }
    el.innerHTML = '';
    ophirMap.listings(el, shown, { label: priceShort }).then((o) => { mapObj = o; })
      .catch(() => { el.innerHTML = '<p class="muted map-off">La carte ne peut pas s’afficher pour le moment.</p>'; });
  }
  function criteria() {
    const c = {};
    const t = types.length === 1 ? types[0] : (FILTERS.find(([p]) => p === 'type') ? ddOf(FILTERS.find(([p]) => p === 'type')[1]).dataset.value : null);
    if (t && !['Type', 'Catégorie'].includes(t)) c.type = t;
    const br = FILTERS.find(([p]) => p === 'marque'); if (br) { const v = ddOf(br[1]).dataset.value; if (v && v !== 'Marque') c.brand = v; }
    if (dest) c.dest = dest;
    if (q) c.q = q;
    if (pmin) c.min = pmin;
    if (pmax) c.max = pmax;
    if (beds) c.beds = beds;
    return c;
  }
  function alertLabel(c) {
    const SEC = { immobilier: 'Immobilier', automobiles: 'Automobiles', 'location-vacances': 'Maison de luxe', 'location-vehicules': 'Location véhicule' };
    const parts = [c.type || SEC[KIND]];
    if (c.brand) parts.push(c.brand);
    if (c.dest) parts.push(DEST_LABEL[c.dest] || c.dest);
    if (c.q) parts.push(`« ${c.q} »`);
    if (c.min || c.max) { const f = (v) => ophirPrice(v, 'XOF').text; parts.push(c.min && c.max ? `${f(c.min)} – ${f(c.max)}` : c.min ? `dès ${f(c.min)}` : `jusqu’à ${f(c.max)}`); }
    if (c.beds) parts.push(`${c.beds} ch. et +`);
    return parts.join(' · ').slice(0, 200);
  }
  function initTools() {
    const bar = document.querySelector('.cat-bar');
    if (!bar) return;
    const tools = document.createElement('div');
    tools.className = 'cat-tools';
    tools.innerHTML = `${HOME ? `<div class="seg-mini" role="group" aria-label="Affichage"><button type="button" aria-pressed="true" data-view="list">Liste</button><button type="button" aria-pressed="false" data-view="map">Carte</button></div>` : ''}
      <button type="button" class="btn-ghost sm cat-alert" id="cat-alert"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0"/></svg><span>Créer une alerte</span></button>`;
    bar.appendChild(tools);
    const list = document.getElementById('cat-list');
    const mapEl = document.createElement('div'); mapEl.id = 'cat-map'; mapEl.className = 'map-box cat-map'; mapEl.hidden = true;
    list.insertAdjacentElement('afterend', mapEl);
    tools.addEventListener('click', async (e) => {
      const v = e.target.closest('[data-view]');
      if (v) {
        mapOn = v.dataset.view === 'map';
        tools.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', b === v));
        list.hidden = mapOn; mapEl.hidden = !mapOn;
        if (mapOn) paintMap();
        return;
      }
      const a = e.target.closest('#cat-alert');
      if (!a || !window.ophirDb) return;
      const { data: sess } = await ophirDb.auth.getSession();
      if (!sess.session) { location.href = '/connexion?next=' + encodeURIComponent(location.pathname + location.search); return; }
      const c = criteria();
      a.disabled = true;
      const { error } = await ophirDb.from('saved_searches').insert({ kind: KIND, criteria: c, label: alertLabel(c) });
      a.disabled = false;
      a.querySelector('span').textContent = error ? (/TROP_D_ALERTES/.test(error.message || '') ? 'Limite de 20 alertes atteinte' : 'Réessayez') : 'Alerte créée';
      if (!error) { a.classList.add('done'); a.insertAdjacentHTML('afterend', '<a href="/compte#alertes" class="link-u cat-alert-link">Gérer mes alertes</a>'); a.disabled = true; }
    });
  }

  function render() {
    const vals = FILTERS.map(([param, id, all, get]) => ({ param, val: ddOf(id).dataset.value, all, get }));
    let list = ALL.filter((l) => vals.every(({ val, all, get }) => !val || val === all || get(l) === val));
    if (types.length) list = list.filter((l) => types.includes(l.type));
    if (beds) list = list.filter((l) => exact ? l.beds === beds : l.beds >= beds);
    if (baths) list = list.filter((l) => (l.baths || 0) >= baths);
    if (guests) list = list.filter((l) => (l.guests || 0) >= guests);
    if (land) list = list.filter((l) => (l.land || 0) >= land);
    if (titled) list = list.filter((l) => l.legal === 'Titre foncier');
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
      : (a, b) => (b.top - a.top) || (b.added - a.added)); // « En tête des résultats » d'abord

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
    shown = list; if (mapOn) paintMap();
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
    if (land) chips.push(['land', `Terrain dès ${ophirArea(land)}`]);
    if (titled) chips.push(['titled', 'Titre foncier']);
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
    if (land) p.set('terrain_min', land);
    if (titled) p.set('titre', '1');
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
  const { ICON, AMEN_GROUPS } = window.ophirListings;
  const svg = (k) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
  const MORE = '<button type="button" class="fp-more" aria-expanded="false"><span>Voir plus</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>';
  /* Fourchette du curseur de prix, en FCFA : location ≈ 2 000 € à 45 000 € par mois ; vente ≈ 150 000 € à 7,5 M€ */
  const PR = SALE ? { min: 100e6, max: 5e9, step: 25e6 } : { min: 1.3e6, max: 30e6, step: 250e3 };
  const rate = () => (((window.OPHIR_CONFIG || {}).rates || {})[ophirCurrency()] || 1);
  let fpLo, fpHi, fpMin, fpMax;

  function areaOptions(which) {
    return [which === 'min' ? 'Minimum' : 'Maximum', ...AREAS.map((v) => ophirArea(v))];
  }
  const landOptions = () => ['Indifférent', ...LANDS.map((v) => 'Dès ' + ophirArea(v))];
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
    document.querySelectorAll('[data-fp-cur]').forEach((el) => { el.textContent = ophirCurSymbol(ophirCurrency()); });
    /* Surface */
    const ai = (v) => (v ? AREAS.indexOf(v) + 1 : 0);
    const dmin = ddOf('dd-amin'), dmax = ddOf('dd-amax');
    const omin = areaOptions('min'), omax = areaOptions('max');
    dmin.ophirSetOptions(omin, omin[ai(amin)]); dmax.ophirSetOptions(omax, omax[ai(amax)]);
    dmin.classList.toggle('has-value', !!amin); dmax.classList.toggle('has-value', !!amax);
    const dl = ddOf('dd-land');
    if (dl) { const ol = landOptions(); dl.ophirSetOptions(ol, ol[land ? LANDS.indexOf(land) + 1 : 0]); dl.classList.toggle('has-value', !!land); }
    const tc = document.getElementById('fp-titled'); if (tc) tc.checked = titled;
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
      const cc = ophirCurrency(), sym = ophirCurSymbol(cc).toLowerCase().replace(/\s/g, '');
      let t = str.toLowerCase().replace(/[\s\u202f\u00a0]/g, '').split(sym).join('').split(cc.toLowerCase()).join('').replace(/fcfa|cfa|xof|mad|dh|eur|€|usd|\$/g, '');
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

    /* Terrain et titre foncier (immobilier) */
    if (ddOf('dd-land')) ddOf('dd-land').addEventListener('dd:change', (e) => { const i = landOptions().indexOf(e.detail.value); land = i > 0 ? LANDS[i - 1] : null; apply(); });
    if (document.getElementById('fp-titled')) document.getElementById('fp-titled').addEventListener('change', (e) => { titled = e.target.checked; apply(); });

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
        if (ddOf('dd-beds')) { const bo = optionsOf('dd-beds'); ddOf('dd-beds').ophirSetOptions(bo, beds ? bo[beds] : bo[0]); }
      }
    };
    if (form) {
      syncBar();
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        q = form.q.value.trim();
        if (price) { const v = price.get(); pmin = v.min; pmax = v.max; price.close(); }
        if (PANEL) { const t = ddOf('dd-type').dataset.value; if (t !== 'Type' || types.length < 2) types = t === 'Type' ? [] : [t]; if (ddOf('dd-beds')) { const bi = optionsOf('dd-beds').indexOf(ddOf('dd-beds').dataset.value); beds = bi > 0 ? bi : 0; } }
        render();
        document.getElementById('cat-count').scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
    FILTERS.forEach(([, id]) => ddOf(id).addEventListener('dd:change', render));
    if (PANEL) {
      ddOf('dd-type').addEventListener('dd:change', (e) => { types = e.detail.value === 'Type' ? [] : [e.detail.value]; syncBar(); render(); });
      if (ddOf('dd-beds')) ddOf('dd-beds').addEventListener('dd:change', (e) => { const i = optionsOf('dd-beds').indexOf(e.detail.value); beds = i > 0 ? i : 0; exact = false; render(); });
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
      if (k === 'land') land = null;
      if (k === 'titled') titled = false;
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
      types = []; beds = 0; exact = false; baths = 0; guests = 0; amin = null; amax = null; land = null; titled = false;
      syncBar();
      render();
    };
    document.getElementById('cat-reset').addEventListener('click', () => clearAll(false));
    if (PANEL) initPanel(removeChip, clearAll, () => { syncBar(); render(); });
    L.bindFavs(document.getElementById('cat-list'));
    initTools();
    document.addEventListener('ophir:currency', render);
    document.addEventListener('ophir:unit', render);
    document.getElementById('cat-count').textContent = '…';
    L.list(KIND).then((list) => { ALL = list; render(); });
  });
})();
