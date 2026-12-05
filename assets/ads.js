/* Ophir Club — affichage des campagnes publicitaires payées (bannières, vidéos, annonces sponsorisées, parrainage de rubrique).
   Toujours signalées comme publicité. Une vue est comptée par page et par publicité ; les clics aussi. */
(function () {
  const slug = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KINDS = ['immobilier', 'automobiles', 'location-vacances', 'location-vehicules'];

  /* Contexte de la page : accueil, ou catégorie (+ pays éventuel, dans l'adresse /immobilier/senegal ou ?pays=) */
  const page = document.body.dataset.page;
  const parts = location.pathname.split('/').filter(Boolean);
  const kind = document.body.dataset.catalog || (KINDS.includes(parts[0]) ? parts[0] : null);
  const home = page === 'accueil';
  if (!home && !kind) return;
  const country = kind ? (parts[1] || new URLSearchParams(location.search).get('pays') || '') : '';

  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const fits = (a) => (!kind || !a.kinds.length || a.kinds.includes(kind))
    && (!country || !a.countries.length || a.countries.some((c) => slug(c) === slug(country)));
  const seen = new Set();
  const count = (id, what) => { try { window.ophirDb.rpc('count_ad', { campaign: id, what }).then(() => {}, () => {}); } catch (e) {} };
  const viewed = (id) => { if (!seen.has(id)) { seen.add(id); count(id, 'view'); } };
  const linkAttrs = (a) => a.listing_id ? `href="/annonce?id=${encodeURIComponent(a.listing_id)}"`
    : a.link ? `href="${esc(a.link)}" target="_blank" rel="noopener sponsored"` : '';

  function banner(a) {
    const media = a.video
      ? `<video src="${esc(a.video)}" ${a.image ? `poster="${esc(a.image)}"` : ''} autoplay muted loop playsinline preload="metadata"></video>`
      : `<picture>${a.mobile_image ? `<source media="(max-width: 700px)" srcset="${esc(a.mobile_image)}">` : ''}<img src="${esc(a.image)}" alt="${esc(a.headline || a.advertiser || '')}" loading="lazy"></picture>`;
    return `<aside class="ad-banner" data-ad="${a.id}" aria-label="Publicité">
      <a ${linkAttrs(a)} class="ad-banner-link">${media}
        ${a.headline ? `<span class="ad-banner-text"><strong>${esc(a.headline)}</strong>${a.advertiser ? `<span>${esc(a.advertiser)}</span>` : ''}</span>` : ''}</a>
      <span class="ad-label">Publicité</span>
    </aside>`;
  }
  function native(a) {
    return `<article class="listing ad-native" data-ad="${a.id}">
      <div class="pic">${a.image || a.listing_image ? `<img src="${esc(a.image || a.listing_image)}" alt="" loading="lazy">` : ''}<div class="badges"><span>Sponsorisé</span></div></div>
      <span class="price">${esc(a.headline || a.listing_title || a.advertiser || '')}</span>
      <a class="title stretch" ${linkAttrs(a)}>${esc(a.body || a.listing_place || a.advertiser || '')}</a>
      ${a.advertiser ? `<span class="ad-by">${esc(a.advertiser)}</span>` : ''}
    </article>`;
  }
  function rubrique(a) {
    return `<a class="ad-rubrique" data-ad="${a.id}" ${linkAttrs(a)}><span class="muted">${esc(a.headline || 'Rubrique présentée par')}</span>
      ${a.logo ? `<img src="${esc(a.logo)}" alt="${esc(a.advertiser || '')}">` : `<strong>${esc(a.advertiser || '')}</strong>`}<span class="ad-label">Partenaire</span></a>`;
  }

  /* Vue comptée quand la publicité est réellement à l'écran ; clic compté avant de suivre le lien */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { viewed(e.target.dataset.ad); io.unobserve(e.target); }
  }), { threshold: 0.5 }) : null;
  function watch(root) {
    root.querySelectorAll('[data-ad]').forEach((el) => {
      if (el.dataset.adWatched) return;
      el.dataset.adWatched = '1';
      if (io) io.observe(el); else viewed(el.dataset.ad);
      el.addEventListener('click', (e) => { if (e.target.closest('a')) count(el.dataset.ad, 'click'); });
    });
  }

  document.addEventListener('ophir:ready', async () => {
    if (!window.ophirDb) return;
    let ads = [];
    try { const { data } = await window.ophirDb.rpc('active_ads'); ads = (data || []).filter(fits); } catch (e) { return; }
    if (!ads.length) return;

    /* Bannière (image ou vidéo) : accueil, ou en tête des résultats d'une catégorie */
    const banners = ads.filter((a) => (a.type === 'banniere' || a.type === 'video') && (a.image || a.video) && a.placements.includes(home ? 'accueil' : 'categories'));
    if (banners.length) {
      const anchor = home ? document.querySelector('section[aria-labelledby="une-title"]')
        : document.querySelector('.cat-bar') || document.getElementById('lp-list');
      if (anchor) {
        const box = document.createElement('div');
        box.className = home ? 'wrap ad-slot ad-slot-home' : 'ad-slot';
        box.innerHTML = banner(pick(banners));
        anchor.parentElement.insertBefore(box, anchor);
        watch(box);
      }
    }
    if (home) return;

    /* Parrainage de rubrique : sous le titre de la catégorie */
    const rub = ads.filter((a) => a.type === 'rubrique');
    const h1 = document.querySelector('main h1');
    if (rub.length && h1) {
      const box = document.createElement('div');
      box.innerHTML = rubrique(pick(rub));
      const lead = h1.nextElementSibling && h1.nextElementSibling.matches('p') ? h1.nextElementSibling : h1;
      lead.insertAdjacentElement('afterend', box.firstElementChild);
      watch(h1.parentElement);
    }

    /* Annonce sponsorisée : 3e position des résultats (réinsérée après chaque filtrage) */
    const nat = ads.filter((a) => a.type === 'sponsorise' && (a.image || a.listing_id));
    const list = document.getElementById('cat-list') || document.getElementById('lp-list');
    if (nat.length && list) {
      const chosen = pick(nat);
      const place = () => {
        if (list.querySelector('.ad-native') || list.children.length < 2) return;
        const tmp = document.createElement('div');
        tmp.innerHTML = native(chosen);
        list.insertBefore(tmp.firstElementChild, list.children[2] || null);
        watch(list);
      };
      place();
      new MutationObserver(place).observe(list, { childList: true });
    }
  });
})();
