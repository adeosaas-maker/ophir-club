/* Ophir Club — scripts partagés */
(function () {
  'use strict';

  /* ---------- Thème clair / sombre ---------- */
  /* Mode clair par défaut ; on ne mémorise que le choix fait avec le bouton.
     (Nouvelle clé : les anciennes valeurs enregistrées automatiquement sont ignorées.) */
  const THEME_KEY = 'ophir-mode';
  function getTheme() {
    try { return localStorage.getItem(THEME_KEY) || 'light'; } catch (e) { return 'light'; }
  }
  function setTheme(t, save) {
    document.documentElement.setAttribute('data-theme', t);
    if (save) { try { localStorage.setItem(THEME_KEY, t); } catch (e) { /* stockage indisponible */ } }
    document.querySelectorAll('[data-theme-toggle]').forEach((b) => {
      b.setAttribute('aria-label', t === 'light' ? 'Passer en mode sombre' : 'Passer en mode clair');

    });
  }

  /* ---------- Devise (dollar américain par défaut ; le choix du visiteur est mémorisé) ----------
     28 devises : celles de JamesEdition, plus le franc CFA et le dirham marocain.
     Noms et symboles donnés par le navigateur dans la langue du visiteur (Intl), triés par ordre alphabétique. */
  const CUR_CODES = ['AED', 'AUD', 'BRL', 'CAD', 'CHF', 'CZK', 'DKK', 'EUR', 'GBP', 'HKD', 'HUF', 'INR', 'JPY', 'KRW', 'MAD', 'MXN', 'MYR', 'NOK', 'NZD', 'PLN', 'RUB', 'SAR', 'SEK', 'SGD', 'TRY', 'USD', 'XOF', 'ZAR'];
  const LANG = window.OPHIR_LANG || 'fr', LOC = window.OPHIR_LOCALE || 'fr-FR';
  const CUR_NAME_FIX = {
    fr: { USD: 'Dollar américain', XOF: 'Franc CFA', AED: 'Dirham des Émirats arabes unis', MAD: 'Dirham marocain' },
    en: { USD: 'US Dollar', XOF: 'CFA Franc', AED: 'UAE Dirham', MAD: 'Moroccan Dirham' },
    es: { USD: 'Dólar estadounidense', XOF: 'Franco CFA', MAD: 'Dírham marroquí' },
    pt: { USD: 'Dólar americano', XOF: 'Franco CFA', MAD: 'Dirham marroquino' },
    de: { USD: 'US-Dollar', XOF: 'CFA-Franc', MAD: 'Marokkanischer Dirham' },
    it: { USD: 'Dollaro statunitense', XOF: 'Franco CFA', MAD: 'Dirham marocchino' }
  };
  /* Noms de secours si le navigateur ne connaît pas Intl.DisplayNames */
  const CUR_FALLBACK = { AED: 'Dirham des Émirats arabes unis', AUD: 'Dollar australien', BRL: 'Réal brésilien', CAD: 'Dollar canadien', CHF: 'Franc suisse', CZK: 'Couronne tchèque', DKK: 'Couronne danoise', EUR: 'Euro', GBP: 'Livre sterling', HKD: 'Dollar de Hong Kong', HUF: 'Forint hongrois', INR: 'Roupie indienne', JPY: 'Yen japonais', KRW: 'Won sud-coréen', MXN: 'Peso mexicain', MYR: 'Ringgit malaisien', NOK: 'Couronne norvégienne', NZD: 'Dollar néo-zélandais', PLN: 'Zloty polonais', RUB: 'Rouble russe', SAR: 'Riyal saoudien', SEK: 'Couronne suédoise', SGD: 'Dollar de Singapour', TRY: 'Livre turque', ZAR: 'Rand sud-africain' };
  const curName = (code) => {
    const fix = (CUR_NAME_FIX[LANG] || {})[code];
    if (fix) return fix;
    try { const n = new Intl.DisplayNames([LANG], { type: 'currency' }).of(code); return n ? n.charAt(0).toUpperCase() + n.slice(1) : code; } catch (e) { return CUR_FALLBACK[code] || code; }
  };
  const CUR_LABEL = Object.fromEntries(CUR_CODES.map((c) => [c, `${curName(c)} (${c})`]));
  const CUR_OPTIONS = Object.values(CUR_LABEL).sort((a, b) => { try { return a.localeCompare(b, LANG, { sensitivity: 'base' }); } catch (e) { return a < b ? -1 : 1; } });
  const curOptionsAttr = () => JSON.stringify(CUR_OPTIONS).replace(/'/g, '&#39;');
  function getCurrency() {
    try { const c = localStorage.getItem('ophir-currency'); return CUR_LABEL[c] ? c : 'USD'; } catch (e) { return 'USD'; }
  }
  window.ophirCurrency = getCurrency;
  window.OPHIR_CUR_LABEL = CUR_LABEL;
  /* Mise en forme d'un montant dans une devise (le franc CFA s'écrit « FCFA ») */
  /* Chaque appel à Intl est protégé : un navigateur ancien (Safari sur un vieil iPhone, par exemple)
     ne doit jamais bloquer le site ; à défaut, le montant s'affiche avec le code de la devise. */
  const NF = {};
  const nf = (code) => {
    if (NF[code] !== undefined) return NF[code];
    try { NF[code] = new Intl.NumberFormat(LOC, { style: 'currency', currency: code, currencyDisplay: 'symbol', minimumFractionDigits: 0, maximumFractionDigits: 0 }); } catch (e) { NF[code] = null; }
    return NF[code];
  };
  const nbsp = (t) => String(t).replace(/[  ]/g, ' ');
  const plain = (v) => { try { return nbsp(Math.round(v).toLocaleString(LOC)); } catch (e) { return String(Math.round(v)); } };
  window.ophirMoney = (v, code) => {
    if (code === 'XOF') return plain(v) + ' FCFA';
    const f = nf(code);
    try { if (f) return nbsp(f.format(Math.round(v))); } catch (e) { /* repli ci-dessous */ }
    return plain(v) + ' ' + code;
  };
  window.ophirCurSymbol = (code) => {
    if (code === 'XOF') return 'FCFA';
    try { const f = nf(code); return (f && f.formatToParts && (f.formatToParts(1).find((p) => p.type === 'currency') || {}).value) || code; } catch (e) { return code; }
  };
  window.ophirCurBefore = (code) => {
    if (code === 'XOF') return false;
    try { const f = nf(code); if (!f || !f.formatToParts) return false; const parts = f.formatToParts(1).map((p) => p.type); return parts.indexOf('currency') < parts.indexOf('integer'); } catch (e) { return false; }
  };
  /* Prix d'une annonce dans la devise choisie par le visiteur.
     amount : prix fixé par le vendeur ; cur : sa devise. Les taux (config.js, puis /api/rates) valent une unité en FCFA. */
  window.ophirPrice = function (amount, cur) {
    const rates = (window.OPHIR_CONFIG || {}).rates || {};
    const to = getCurrency();
    const from = cur || 'XOF';
    let v = amount;
    if (from !== to) {
      v = amount * (rates[from] || 1) / (rates[to] || 1);
      const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 3)); // 4 chiffres significatifs
      v = Math.round(v / p) * p;
    }
    return { text: ophirMoney(v, to), converted: from !== to, original: ophirMoney(amount, from) };
  };
  /* Tarifs d'Ophir Club (fixés en FCFA) : toujours affichés en dollars américains */
  window.ophirUsd = function (xof) {
    const usd = (((window.OPHIR_CONFIG || {}).rates || {}).USD) || 606;
    return ophirMoney(xof / usd, 'USD');
  };
  /* Taux du jour : remplacent les valeurs de secours, puis les prix sont recalculés */
  try {
    fetch('/api/rates').then((r) => (r.ok ? r.json() : null)).then((j) => {
      if (!j || !j.rates || !window.OPHIR_CONFIG) return;
      const cur = window.OPHIR_CONFIG.rates;
      const changed = Object.keys(j.rates).some((k) => !cur[k] || Math.abs(j.rates[k] / cur[k] - 1) > 0.001);
      Object.assign(cur, j.rates);
      if (changed) document.dispatchEvent(new CustomEvent('ophir:currency', { detail: { code: getCurrency(), rates: true } }));
    }).catch(() => {});
  } catch (e) { /* hors ligne */ }

  /* ---------- Unité de surface ---------- */
  const UNIT_LABEL = { m2: 'Mètres carrés (m²)', ha: 'Hectares (ha)', ft2: 'Pieds carrés (ft²)', ac: 'Acres (ac)' };
  const UNIT_DEF = { m2: [1, 'm²'], ha: [10000, 'ha'], ft2: [0.09290304, 'ft²'], ac: [4046.8564224, 'ac'] };
  function getUnit() {
    try { const u = localStorage.getItem('ophir-unit'); return UNIT_LABEL[u] ? u : 'm2'; } catch (e) { return 'm2'; }
  }
  window.ophirUnit = getUnit;
  // Surface stockée en m², affichée dans l'unité choisie
  /* Unité de surface choisie : [m² par unité, symbole] */
  window.ophirUnitDef = () => UNIT_DEF[getUnit()];
  window.ophirArea = function (m2) {
    const [per, sym] = UNIT_DEF[getUnit()];
    const v = m2 / per;
    const digits = v >= 100 ? 0 : v >= 10 ? 1 : 2;
    return v.toLocaleString(window.OPHIR_LOCALE || 'fr-FR', { maximumFractionDigits: digits }) + ' ' + sym;
  };

  /* ---------- Supabase ---------- */
  const cfg = window.OPHIR_CONFIG || {};
  const sb = (cfg.supabaseUrl && cfg.supabaseKey && window.supabase)
    ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey)
    : null;
  window.ophirDb = sb;

  /* ---------- Icônes ---------- */
  const ICON = {
    sun: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/></svg>',
    moon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
    theme: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor"/></svg>',
    user: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    menu: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>',
    close: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    chevron: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'
  };

  /* Icônes du menu ☰ (trait fin) */
  const svg = (d) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const DI = {
    user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),
    home: svg('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
    car: svg('<path d="M2.5 15.5v-2.2c0-.5.3-.9.8-1l2.4-.6 2.4-3.1c.4-.5 1-.8 1.6-.8h4.9c.6 0 1.1.3 1.5.7l2.6 3.2 2 .5c.5.1.8.5.8 1v2.3c0 .3-.2.5-.5.5h-1.6"/><path d="M8.9 15.5h6.2"/><path d="M5.2 15.5H3"/><circle cx="7" cy="15.8" r="1.9"/><circle cx="17" cy="15.8" r="1.9"/><path d="M6 11.7h12.6"/><path d="M12 8.3v3.4"/>'),
    tag: svg('<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>'),
    receipt: svg('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>'),
    mega: svg('<path d="M3 10v4h3l7 4V6L6 10z"/><path d="M16 9a4 4 0 0 1 0 6"/>'),
    mail: svg('<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 7l9 6 9-6"/>'),
    book: svg('<path d="M3 5c3-1 6-1 9 1v14c-3-2-6-2-9-1z"/><path d="M21 5c-3-1-6-1-9 1v14c3-2 6-2 9-1z"/>'),
    building: svg('<rect x="4" y="3" width="10" height="18"/><path d="M14 9h6v12h-6"/><path d="M7 7h1M10 7h1M7 11h1M10 11h1M7 15h1M10 15h1"/>'),
    shield: svg('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>'),
    palm: svg('<path d="M12 21v-9"/><path d="M12 12c-1-3-4-4.5-7.5-4 1.5-2 5-2.5 7.5 0 2.5-2.5 6-2 7.5 0-3.5-.5-6.5 1-7.5 4z"/><path d="M12 12c-2.5-.5-5 .5-6.5 3M12 12c2.5-.5 5 .5 6.5 3"/><path d="M8 21h8"/>'),
    key: svg('<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l2 2M14 9l2 2"/>'),
    globe: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>')
  };

  /* ---------- En-tête et pied de page ---------- */

  /* ---------- Menus déroulants de la barre de catégories ---------- */
  const MEGA = {
    immobilier: { href: '/immobilier', label: 'Immobilier', groups: [
      ['Types de biens', [['Villas', '/immobilier?type=villas'], ['Appartements', '/immobilier?type=appartements'], ['Riads', '/immobilier?type=riads'], ['Penthouses', '/immobilier?type=penthouses'], ['Résidences de prestige', '/immobilier?type=residences']]]
    ] },
    automobiles: { href: '/automobiles', label: 'Automobiles', groups: [
      ['Marques', [['Mercedes-Benz', '/automobiles?marque=mercedes-benz'], ['Range Rover', '/automobiles?marque=range-rover'], ['Porsche', '/automobiles?marque=porsche'], ['BMW', '/automobiles?marque=bmw'], ['Bentley', '/automobiles?marque=bentley'], ['Lamborghini', '/automobiles?marque=lamborghini']]],
      ['Catégories', [['SUV de luxe', '/automobiles?type=suv'], ['Berlines', '/automobiles?type=berlines'], ['Sportives', '/automobiles?type=sportives'], ['Voitures de collection', '/automobiles?type=collection']]]
    ] },
    location: { href: '/location', label: 'Location', pages: ['location', 'location-vacances', 'location-vehicules'], groups: [
      ['', [['Maisons de vacances', '/location-vacances'], ['Véhicule', '/location-vehicules']]]
    ] }
  };
  function megaItem(key) {
    const m = MEGA[key];
    return `<div class="mega" data-mega>
      <a href="${m.href}" class="mega-trigger" aria-haspopup="true" aria-expanded="false" aria-controls="mega-${key}"${(m.pages || [key]).includes(document.body.dataset.page) ? ' aria-current="page"' : ''}>${m.label}</a>
      <div class="mega-panel" id="mega-${key}" hidden>
        <div class="mega-cols">${m.groups.map(([t, links]) => `<div class="mega-col">${t ? `<p class="mega-title">${t}</p>` : ''}${links.map(([l, h]) => `<a href="${h}">${l}</a>`).join('')}</div>`).join('')}</div>
      </div>
    </div>`;
  }
  function initDrawer() {
    const drawer = document.getElementById('drawer');
    if (!drawer) return;
    const UNIT_SHORT = { m2: 'm²', ha: 'ha', ft2: 'ft²', ac: 'ac' };
    const prefs = () => { drawer.querySelector('[data-drawer-prefs]').textContent = `${(window.OPHIR_LANGS || {})[window.OPHIR_LANG] || 'English'} · ${getCurrency()} · ${UNIT_SHORT[getUnit()]}`; };
    prefs();
    document.addEventListener('ophir:currency', prefs);
    document.addEventListener('ophir:unit', prefs);
    const veil = document.querySelector('.drawer-veil');
    const opener = document.querySelector('[data-drawer-open]');
    /* Au doigt ou à la souris, le focus va sur le panneau lui-même (sans cadre) ; au clavier (event.detail === 0), sur le premier lien */
    const set = (on, kb) => {
      drawer.hidden = !on; veil.hidden = !on;
      opener.setAttribute('aria-expanded', on);
      document.documentElement.classList.toggle('no-scroll', on);
      if (on) (kb ? drawer.querySelector('a') : drawer).focus({ preventScroll: true });
      else if (kb) opener.focus();
    };
    opener.addEventListener('click', (e) => set(true, e.detail === 0));
    document.querySelectorAll('[data-drawer-close]').forEach((b) => b.addEventListener('click', (e) => set(false, e.detail === 0)));
    const modal = document.querySelector('.prefs');
    const mveil = document.querySelector('.prefs-veil');
    const setPrefs = (on) => {
      modal.hidden = !on; mveil.hidden = !on;
      document.documentElement.classList.toggle('no-scroll', on);
      if (on) modal.querySelector('.dd-trigger').focus();
    };
    drawer.querySelector('[data-prefs-open]').addEventListener('click', () => {
      drawer.hidden = true; veil.hidden = true; opener.setAttribute('aria-expanded', false);
      setPrefs(true);
    });
    document.querySelectorAll('[data-prefs-close]').forEach((b) => b.addEventListener('click', () => setPrefs(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden && !document.querySelector('.prefs .dd.open')) setPrefs(false); });
    drawer.addEventListener('click', (e) => { if (e.target.closest('a')) { drawer.hidden = true; veil.hidden = true; opener.setAttribute('aria-expanded', false); document.documentElement.classList.remove('no-scroll'); } });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !drawer.hidden) set(false, true); });
  }
  /* En-tête transparent par-dessus la grande photo (accueil), plein dès qu'on défile */
  function initOverlayHeader() {
    if (!document.body.hasAttribute('data-overlay-header')) return;
    const h = document.querySelector('.site-header');
    const upd = () => h.classList.toggle('solid', window.scrollY > 40 || !!h.querySelector('.mega-panel:not([hidden])'));
    upd();
    window.addEventListener('scroll', upd, { passive: true });
    h.addEventListener('mouseover', upd); h.addEventListener('mouseout', () => setTimeout(upd, 260));
  }
  function initMega() {
    const items = [...document.querySelectorAll('[data-mega]')];
    if (!items.length) return;
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const setOpen = (it, on) => {
      it.querySelector('.mega-panel').hidden = !on;
      it.querySelector('.mega-trigger').setAttribute('aria-expanded', on);
    };
    const closeAll = (except) => items.forEach((it) => { if (it !== except) setOpen(it, false); });
    items.forEach((it) => {
      let tOpen, tClose;
      if (canHover) {
        // s'ouvre après un court survol, se ferme peu après la sortie
        it.addEventListener('mouseenter', () => { clearTimeout(tClose); tOpen = setTimeout(() => { closeAll(it); setOpen(it, true); }, 180); });
        it.addEventListener('mouseleave', () => { clearTimeout(tOpen); tClose = setTimeout(() => setOpen(it, false), 220); });
      }
      // clavier : flèche bas ouvre le menu
      it.querySelector('.mega-trigger').addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); closeAll(it); setOpen(it, true); const a = it.querySelector('.mega-panel a'); if (a) a.focus(); }
      });
      it.addEventListener('focusout', (e) => { if (!it.contains(e.relatedTarget)) setOpen(it, false); });
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });
    document.addEventListener('pointerdown', (e) => { if (!e.target.closest('[data-mega]')) closeAll(); });
  }

  function renderHeader(el) {
    const full = el.dataset.nav === 'full';
    const page = document.body.dataset.page || '';
    el.outerHTML = `
<header class="site-header">
  <div class="hdr-row">
    <div class="wrap top">
      <div class="hdr-left">
        ${full ? `<button type="button" class="icon-btn hdr-burger" data-drawer-open aria-label="Ouvrir le menu" aria-expanded="false" aria-controls="drawer">${ICON.menu}</button>` : ''}
        <a href="/" class="logo" aria-label="Ophir Club, accueil"><span aria-hidden="true">Ophir Club</span></a>
      </div>
      <div class="header-actions">
        ${full ? `<a href="/vendre" class="plain hdr-hide-sm"${page === 'vendre' ? ' aria-current="page"' : ''}>Vendre avec nous</a>` : '<a href="/" class="plain">← Retour à l’accueil</a>'}
        <button type="button" class="icon-btn" data-theme-toggle aria-label="Changer de thème"><span class="ti ti-moon">${ICON.moon}</span><span class="ti ti-sun">${ICON.sun}</span></button>
        ${page === 'connexion' ? '' : `<a href="/connexion" class="btn-ghost hdr-login" data-account-link>${ICON.user}<span>Se connecter ou s’inscrire</span></a>`}
      </div>
    </div>
  </div>
  ${full ? `<div class="hdr-row">
    <nav class="wrap cat-nav" aria-label="Catégories">
      ${megaItem('immobilier')}
      ${megaItem('automobiles')}
      ${megaItem('location')}
      <a href="/acheter-en-toute-securite"${page === 'acheter-en-toute-securite' ? ' aria-current="page"' : ''}>Acheter en toute sécurité</a>
      <a href="/agences"${page === 'agences' ? ' aria-current="page"' : ''}>Agences</a>
      <a href="/magazine"${page === 'magazine' || page === 'article' ? ' aria-current="page"' : ''}>Magazine</a>
      <a href="/contact"${page === 'contact' ? ' aria-current="page"' : ''}>Contact</a>
    </nav>
  </div>` : ''}
</header>
${full ? `<div class="drawer-veil" data-drawer-close hidden></div>
<aside class="drawer" id="drawer" aria-label="Menu" tabindex="-1" hidden>
  <div class="drawer-head">
    <a href="/" class="logo" aria-label="Ophir Club, accueil"><span aria-hidden="true">Ophir Club</span></a>
    <button type="button" class="icon-btn" data-drawer-close aria-label="Fermer le menu">${ICON.close}</button>
  </div>
  <nav class="drawer-group" aria-label="Compte et catégories">
    <a href="/connexion" data-drawer-account>${DI.user}<span>Se connecter ou s’inscrire</span></a>
    <a href="/immobilier">${DI.home}<span>Immobilier</span></a>
    <a href="/automobiles">${DI.car}<span>Automobiles</span></a>
  </nav>
  <nav class="drawer-group" aria-labelledby="dg-rent">
    <p class="drawer-title" id="dg-rent">Location</p>
    <a href="/location-vacances">${DI.palm}<span>Maisons de vacances</span></a>
    <a href="/location-vehicules">${DI.key}<span>Location véhicule</span></a>
  </nav>
  <nav class="drawer-group" aria-labelledby="dg-pro">
    <p class="drawer-title" id="dg-pro">Professionnels</p>
    <a href="/vendre">${DI.tag}<span>Vendre avec nous</span></a>
    <a href="/solutions-publicitaires">${DI.mega}<span>Solutions publicitaires</span></a>
  </nav>
  <nav class="drawer-group" aria-labelledby="dg-disc">
    <p class="drawer-title" id="dg-disc">Découvrir</p>
    <a href="/agences">${DI.building}<span>Agences</span></a>
    <a href="/magazine">${DI.book}<span>Magazine</span></a>
    <a href="/#newsletter">${DI.mail}<span>Newsletter</span></a>
    <a href="/acheter-en-toute-securite">${DI.shield}<span>Acheter en toute sécurité</span></a>
  </nav>
  <nav class="drawer-group drawer-plain" aria-label="Informations">
    <a href="/faq">FAQ</a>
    <a href="/a-propos">À propos</a>
    <a href="/contact">Contact</a>
  </nav>
  <button type="button" class="drawer-settings" data-prefs-open>${DI.globe}<span data-drawer-prefs></span></button>
</aside>
<div class="prefs-veil" data-prefs-close hidden></div>
<div class="prefs" role="dialog" aria-modal="true" aria-labelledby="prefs-title" hidden>
  <div class="prefs-head">
    <h2 id="prefs-title" class="serif">Préférences</h2>
    <button type="button" class="icon-btn" data-prefs-close aria-label="Fermer">${ICON.close}</button>
  </div>
  <div class="field">Langue<div class="dd" data-dd data-pref="lang" data-label="Langue" data-value="${(window.OPHIR_LANGS || {})[window.OPHIR_LANG] || 'English'}" data-options='["English","Français","Español","Português","Deutsch","Italiano"]'></div></div>
  <div class="field">Devise<div class="dd" data-dd data-pref="currency" data-label="Devise" data-value="${CUR_LABEL[getCurrency()]}" data-options='${curOptionsAttr()}'></div></div>
  <div class="field">Unité de surface<div class="dd" data-dd data-pref="unit" data-label="Unité de surface" data-value="${UNIT_LABEL[getUnit()]}" data-options='["Mètres carrés (m²)","Hectares (ha)","Pieds carrés (ft²)","Acres (ac)"]'></div></div>
  <button type="button" class="btn" data-prefs-close>Terminé</button>
</div>` : ''}`;
  }

  function renderFooter(el) {
    el.outerHTML = `
<footer class="site-footer">
  <div class="wrap cols">
    <div class="col"><h3>OPHIR CLUB</h3><a href="/a-propos">À propos</a><a href="/magazine">Magazine</a><a href="/vendre">Vendre avec nous</a><a href="/solutions-publicitaires">Solutions publicitaires</a><a href="/contact">Contact</a></div>
    <div class="col"><h3>ACHETER</h3><a href="/immobilier">Immobilier</a><a href="/automobiles">Automobiles</a><a href="/location-vacances">Maisons de vacances</a><a href="/location-vehicules">Location véhicule</a><a href="/agences">Agences</a></div>
    <div class="col"><h3>AIDE</h3><a href="/faq">FAQ</a><a href="/acheter-en-toute-securite">Acheter en toute sécurité</a><a href="/conditions">Conditions d’utilisation</a><a href="/conditions-achat">Conditions d’achat</a><a href="/confidentialite">Confidentialité</a></div>
    <div class="col" id="reglages"><h3>RÉGLAGES</h3>
      <div class="field" style="font-size:12px;color:#9A9A96">Langue<div class="dd" data-dd data-pref="lang" data-name="lang" data-label="Langue" data-value="${(window.OPHIR_LANGS || {})[window.OPHIR_LANG] || 'English'}" data-options='["English","Français","Español","Português","Deutsch","Italiano"]'></div></div>
      <div class="field" style="font-size:12px;color:#9A9A96">Devise<div class="dd" data-dd id="dd-currency" data-pref="currency" data-name="currency" data-label="Devise" data-value="${CUR_LABEL[getCurrency()]}" data-options='${curOptionsAttr()}'></div></div>
      <div class="field" style="font-size:12px;color:#9A9A96">Unité de surface<div class="dd" data-dd id="dd-unit" data-pref="unit" data-name="unit" data-label="Unité de surface" data-value="${UNIT_LABEL[getUnit()]}" data-options='["Mètres carrés (m²)","Hectares (ha)","Pieds carrés (ft²)","Acres (ac)"]'></div></div>
    </div>
  </div>
  <div class="wrap bottom">
    <span>© ${new Date().getFullYear()} Ophir Club</span>
    <nav class="social" aria-label="Réseaux sociaux">
      <a href="${(cfg.social || {}).instagram || '#'}">Instagram</a>
      <a href="${(cfg.social || {}).linkedin || '#'}">LinkedIn</a>
      <a href="${(cfg.social || {}).facebook || '#'}">Facebook</a>
      <a href="${(cfg.social || {}).tiktok || '#'}">TikTok</a>
      <a href="${(cfg.social || {}).youtube || '#'}">YouTube</a>
    </nav>
  </div>
</footer>`;
  }

  /* ---------- Listes déroulantes ---------- */
  const AFRICA = new Set(['Afrique du Sud', 'Algérie', 'Angola', 'Bénin', 'Botswana', 'Burkina Faso', 'Burundi', 'Cameroun', 'Cap-Vert', 'Centrafrique', 'Comores', 'Congo', 'Côte d’Ivoire', 'Djibouti', 'Égypte', 'Érythrée', 'Eswatini', 'Éthiopie', 'Gabon', 'Gambie', 'Ghana', 'Guinée', 'Guinée équatoriale', 'Guinée-Bissau', 'Kenya', 'Lesotho', 'Liberia', 'Libye', 'Madagascar', 'Malawi', 'Mali', 'Maroc', 'Maurice', 'Mauritanie', 'Mozambique', 'Namibie', 'Niger', 'Nigeria', 'Ouganda', 'RD Congo', 'Rwanda', 'São Tomé-et-Príncipe', 'Sénégal', 'Seychelles', 'Sierra Leone', 'Somalie', 'Soudan', 'Soudan du Sud', 'Tanzanie', 'Tchad', 'Togo', 'Tunisie', 'Zambie', 'Zimbabwe']);
  /* codes ISO dans le même ordre que COUNTRIES : servent au drapeau (lettres sur les systèmes sans drapeaux emoji) */
  const ISO = 'AF ZA AL DZ DE AD AO AG SA AR AM AU AT AZ BS BH BD BB BE BZ BJ BT BY MM BO BA BW BR BN BG BF BI KH CM CA CV CF CL CN CY CO KM CG KP KR CR CI HR CU DK DJ DM EG AE EC ER ES EE SZ US ET FJ FI FR GA GM GE GH GR GD GP GT GN GQ GW GY GF HT HN HK HU IN ID IQ IR IE IS IL IT JM JP JO KZ KE KG KI XK KW RE LA LS LV LB LR LY LI LT LU MK MG MY MW MV ML MT MA MQ MU MR YT MX FM MD MC MN ME MZ NA NR NP NI NE NG NO NC NZ OM UG UZ PK PW PS PA PG PY NL PE PH PL PF PR PT QA CD DO CZ RO GB RU RW KN SM VC LC SB SV WS ST SN RS SC SL SG SK SI SO SD SS LK SE CH SR SY TJ TW TZ TD TH TL TG TO TT TN TM TR TV UA UY VU VA VE VN YE ZM ZW'.split(' ');
  const flag = (iso) => iso ? iso.replace(/./g, (ch) => String.fromCodePoint(127397 + ch.charCodeAt(0))) : '';
  const COUNTRIES = 'Afghanistan +93|Afrique du Sud +27|Albanie +355|Algérie +213|Allemagne +49|Andorre +376|Angola +244|Antigua-et-Barbuda +1|Arabie saoudite +966|Argentine +54|Arménie +374|Australie +61|Autriche +43|Azerbaïdjan +994|Bahamas +1|Bahreïn +973|Bangladesh +880|Barbade +1|Belgique +32|Belize +501|Bénin +229|Bhoutan +975|Biélorussie +375|Birmanie +95|Bolivie +591|Bosnie-Herzégovine +387|Botswana +267|Brésil +55|Brunei +673|Bulgarie +359|Burkina Faso +226|Burundi +257|Cambodge +855|Cameroun +237|Canada +1|Cap-Vert +238|Centrafrique +236|Chili +56|Chine +86|Chypre +357|Colombie +57|Comores +269|Congo +242|Corée du Nord +850|Corée du Sud +82|Costa Rica +506|Côte d’Ivoire +225|Croatie +385|Cuba +53|Danemark +45|Djibouti +253|Dominique +1|Égypte +20|Émirats arabes unis +971|Équateur +593|Érythrée +291|Espagne +34|Estonie +372|Eswatini +268|États-Unis +1|Éthiopie +251|Fidji +679|Finlande +358|France +33|Gabon +241|Gambie +220|Géorgie +995|Ghana +233|Grèce +30|Grenade +1|Guadeloupe +590|Guatemala +502|Guinée +224|Guinée équatoriale +240|Guinée-Bissau +245|Guyana +592|Guyane française +594|Haïti +509|Honduras +504|Hong Kong +852|Hongrie +36|Inde +91|Indonésie +62|Irak +964|Iran +98|Irlande +353|Islande +354|Israël +972|Italie +39|Jamaïque +1|Japon +81|Jordanie +962|Kazakhstan +7|Kenya +254|Kirghizistan +996|Kiribati +686|Kosovo +383|Koweït +965|La Réunion +262|Laos +856|Lesotho +266|Lettonie +371|Liban +961|Liberia +231|Libye +218|Liechtenstein +423|Lituanie +370|Luxembourg +352|Macédoine du Nord +389|Madagascar +261|Malaisie +60|Malawi +265|Maldives +960|Mali +223|Malte +356|Maroc +212|Martinique +596|Maurice +230|Mauritanie +222|Mayotte +262|Mexique +52|Micronésie +691|Moldavie +373|Monaco +377|Mongolie +976|Monténégro +382|Mozambique +258|Namibie +264|Nauru +674|Népal +977|Nicaragua +505|Niger +227|Nigeria +234|Norvège +47|Nouvelle-Calédonie +687|Nouvelle-Zélande +64|Oman +968|Ouganda +256|Ouzbékistan +998|Pakistan +92|Palaos +680|Palestine +970|Panama +507|Papouasie-Nouvelle-Guinée +675|Paraguay +595|Pays-Bas +31|Pérou +51|Philippines +63|Pologne +48|Polynésie française +689|Porto Rico +1|Portugal +351|Qatar +974|RD Congo +243|République dominicaine +1|République tchèque +420|Roumanie +40|Royaume-Uni +44|Russie +7|Rwanda +250|Saint-Kitts-et-Nevis +1|Saint-Marin +378|Saint-Vincent-et-les-Grenadines +1|Sainte-Lucie +1|Salomon +677|Salvador +503|Samoa +685|São Tomé-et-Príncipe +239|Sénégal +221|Serbie +381|Seychelles +248|Sierra Leone +232|Singapour +65|Slovaquie +421|Slovénie +386|Somalie +252|Soudan +249|Soudan du Sud +211|Sri Lanka +94|Suède +46|Suisse +41|Suriname +597|Syrie +963|Tadjikistan +992|Taïwan +886|Tanzanie +255|Tchad +235|Thaïlande +66|Timor oriental +670|Togo +228|Tonga +676|Trinité-et-Tobago +1|Tunisie +216|Turkménistan +993|Turquie +90|Tuvalu +688|Ukraine +380|Uruguay +598|Vanuatu +678|Vatican +39|Venezuela +58|Viêt Nam +84|Yémen +967|Zambie +260|Zimbabwe +263'
    .split('|').map((x, n) => { const i = x.lastIndexOf(' '); return { label: x.slice(0, i), code: x.slice(i + 1), iso: ISO[n] }; });

  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  let openDd = null;

  function closeDd(dd, focusTrigger) {
    if (!dd) return;
    dd.classList.remove('open');
    dd.querySelector('.dd-panel').hidden = true;
    dd.querySelector('.dd-trigger').setAttribute('aria-expanded', 'false');
    if (focusTrigger) dd.querySelector('.dd-trigger').focus();
    if (openDd === dd) openDd = null;
  }

  function initDropdown(dd, n) {
    /* « country » : pays avec indicatif ; « country-name » : tous les pays ; « country-africa » : les 54 pays d'Afrique */
    const kind = dd.dataset.dd;
    const isCountry = kind === 'country' || kind === 'country-name' || kind === 'country-africa';
    const items = kind === 'country' ? COUNTRIES
      : kind === 'country-name' ? COUNTRIES.map((c) => ({ label: c.label }))
      : kind === 'country-africa' ? COUNTRIES.filter((c) => AFRICA.has(c.label)).map((c) => ({ label: c.label }))
      : JSON.parse(dd.dataset.options || '[]').map((o) => ({ label: o }));
    const label = dd.dataset.label || '';
    /* data-placeholder : aucun choix par défaut */
    const placeholder = dd.dataset.placeholder || '';
    let value = dd.dataset.value || (placeholder ? '' : isCountry ? 'Sénégal' : items[0].label);
    const id = 'dd' + n;

    dd.innerHTML = `
<button type="button" class="dd-trigger" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}" aria-label="${label}"><span></span>${ICON.chevron}</button>
<div class="dd-panel" hidden>
  ${isCountry ? '<input type="search" class="dd-search" placeholder="Rechercher un pays" aria-label="Rechercher un pays">' : ''}
  <div class="dd-list" role="listbox" id="${id}" aria-label="${label}"></div>
</div>
<input type="hidden" name="${dd.dataset.name || ''}">`;

    const trigger = dd.querySelector('.dd-trigger');
    const panel = dd.querySelector('.dd-panel');
    const list = dd.querySelector('.dd-list');
    const search = dd.querySelector('.dd-search');
    const hidden = dd.querySelector('input[type=hidden]');

    function current() { return items.find((i) => i.label === value) || items[0]; }
    function paint() {
      if (placeholder && !items.some((i) => i.label === value)) {
        trigger.querySelector('span').textContent = placeholder;
        trigger.classList.add('placeholder');
        hidden.value = ''; dd.dataset.value = '';
        return;
      }
      trigger.classList.remove('placeholder');
      const c = current();
      /* data-dial : on n'affiche que le pays ; son indicatif est inscrit automatiquement au début du champ téléphone */
      const dial = dd.dataset.dial != null;
      trigger.querySelector('span').textContent = dial ? flag(c.iso) : c.code ? `${c.label} ${c.code}` : c.label;
      if (dial) trigger.title = c.label;
      if (dial && c.code) {
        const tel = dd.closest('form')?.querySelector('input[type=tel]');
        if (tel) {
          const prev = dd.dataset.code || '';
          const rest = prev && tel.value.startsWith(prev) ? tel.value.slice(prev.length).trim() : tel.value.replace(/^\+\d+\s*/, '').trim();
          tel.value = `${c.code} ${rest}`;
          dd.dataset.code = c.code;
        }
      }
      hidden.value = c.code ? c.code : c.label;
      dd.dataset.value = c.label;
    }
    function renderList(q) {
      const nq = norm(q || '');
      const shown = items.filter((i) => !nq || norm(i.label).includes(nq) || (i.code || '').includes(nq));
      list.innerHTML = shown.length
        ? shown.map((i) => `<button type="button" class="dd-option" role="option" aria-selected="${i.label === value}" data-v="${i.label.replace(/"/g, '&quot;')}">${dd.dataset.dial != null ? `<span class="dd-name"><span class="flag">${flag(i.iso)}</span>${i.label}</span>` : i.label}${i.code ? `<span class="code">${i.code}</span>` : ''}</button>`).join('')
        : '<p class="dd-empty">Aucun pays trouvé</p>';
    }
    function open() {
      if (openDd && openDd !== dd) closeDd(openDd);
      renderList('');
      if (search) search.value = '';
      panel.hidden = false;
      dd.classList.add('open');
      trigger.setAttribute('aria-expanded', 'true');
      openDd = dd;
      const sel = list.querySelector('[aria-selected="true"]');
      if (sel) sel.scrollIntoView({ block: 'nearest' });
      (search || sel || list.querySelector('.dd-option'))?.focus();
    }

    trigger.addEventListener('click', () => (dd.classList.contains('open') ? closeDd(dd) : open()));
    list.addEventListener('click', (e) => {
      const b = e.target.closest('.dd-option');
      if (!b) return;
      value = b.dataset.v;
      paint();
      closeDd(dd, true);
      dd.dispatchEvent(new CustomEvent('dd:change', { detail: { value } }));
    });
    if (search) search.addEventListener('input', () => renderList(search.value));
    panel.addEventListener('keydown', (e) => {
      const opts = [...list.querySelectorAll('.dd-option')];
      const i = opts.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); (opts[i + 1] || opts[0])?.focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); (opts[i - 1] || search || opts[opts.length - 1])?.focus(); }
    });
    dd.ophirSetValue = (v) => { if (items.some((i) => i.label === v)) { value = v; paint(); } };
    dd.ophirSetOptions = (labels, selected) => {
      items.length = 0;
      labels.forEach((l) => items.push({ label: l }));
      value = labels.includes(selected) ? selected : items[0].label;
      paint();
    };
    paint();
  }

  // Fermer en touchant à l'extérieur, ou avec Échap
  document.addEventListener('pointerdown', (e) => { if (openDd && !openDd.contains(e.target)) closeDd(openDd); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && openDd) closeDd(openDd, true); });

  /* ---------- Session ---------- */
  async function paintAccount() {
    if (!sb) return;
    const { data } = await sb.auth.getSession();
    if (!data.session) return;
    /* Connecté : « Mon compte » pour un acheteur, « Espace pro » pour un vendeur */
    let buyer = true, avatar = null, admin = false;
    try { const { data: acc } = await sb.rpc('my_account'); buyer = !(acc && acc.seller); avatar = acc && acc.avatar; admin = !!(acc && acc.admin); } catch (e) {}
    const paintAvatar = (url) => document.querySelectorAll('[data-account-link]').forEach((a) => {
      const old = a.querySelector('.hdr-avatar');
      if (old) old.remove();
      const icon = a.querySelector('svg');
      if (icon) icon.style.display = url ? 'none' : '';
      if (url) { const i = document.createElement('img'); i.className = 'hdr-avatar'; i.src = url; i.alt = ''; a.prepend(i); }
    });
    document.querySelectorAll('[data-account-link], [data-drawer-account]').forEach((a) => {
      /* Administrateur : l'en-tête mène à l'administration (qui garde un lien vers son compte) */
      a.href = admin ? '/admin' : buyer ? '/compte' : '/pro';
      a.querySelector('span').textContent = admin ? 'Administration' : buyer ? 'Mon compte' : 'Espace pro';
    });
    paintAvatar(avatar);
    document.addEventListener('ophir:avatar', (e) => paintAvatar(e.detail));
  }

  /* ---------- Bloc newsletter réutilisable : <section data-newsletter></section> ---------- */
  function initNewsletters() {
    document.querySelectorAll('[data-newsletter]').forEach((box) => {
      if (box.dataset.ready) return;
      box.dataset.ready = '1';
      box.innerHTML = `
  <div class="stack" style="flex:1 1 420px;gap:16px">
    <h2 class="h2 serif">Les plus beaux biens, chaque semaine.</h2>
    <p class="lead">Recevez notre sélection et les nouveautés du marché africain du luxe.</p>
  </div>
  <form class="stack" style="flex:1 1 420px;gap:16px" novalidate>
    <label class="field muted" style="font-size:13px">Adresse e-mail<input class="input" type="email" name="email" required autocomplete="email" placeholder="vous@exemple.com"></label>
    <button type="submit" class="btn">S’abonner à la newsletter</button>
    <p class="form-msg" role="status" hidden></p>
  </form>`;
      const form = box.querySelector('form'), msg = box.querySelector('.form-msg');
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = form.email.value.trim();
        if (!/^\S+@\S+\.\S+$/.test(email)) return ophirForm(form, msg, 'Entrez une adresse e-mail valide.', true);
        if (ophirNeedsDb(msg)) return;
        form.querySelector('[type=submit]').disabled = true;
        const { error } = await sb.from('newsletter_subscribers').insert({ email });
        if (error && error.code !== '23505') return ophirForm(form, msg, ophirTooMany(error) ? OPHIR_TOO_MANY : 'Une erreur est survenue. Réessayez dans un instant.', true);
        form.reset();
        ophirForm(form, msg, error ? 'Vous êtes déjà inscrit. Merci !' : 'Merci, vous êtes inscrit à la newsletter.');
      });
    });
  }

  /* ---------- Aide formulaires ---------- */
  /* Vérification anti-robots (Cloudflare Turnstile) : active seulement si une clé publique est indiquée dans config.js.
     Le contrôle reste invisible pour un visiteur normal ; il n'apparaît qu'en cas de doute. Chaque jeton ne sert qu'une fois. */
  window.ophirCaptcha = function (box) {
    const key = (window.OPHIR_CONFIG || {}).turnstileSiteKey;
    if (!key || !box) return { get: async () => undefined, reset() {} };
    let id = null, token = null, waiting = [];
    const ready = window.turnstile ? Promise.resolve() : (window._ophirTs = window._ophirTs || new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true; s.onload = resolve; s.onerror = resolve;
      document.head.appendChild(s);
    }));
    ready.then(() => {
      if (!window.turnstile) return;
      id = window.turnstile.render(box, {
        sitekey: key, appearance: 'interaction-only', language: window.OPHIR_LANG || 'auto', size: 'flexible',
        callback: (t) => { token = t; waiting.splice(0).forEach((w) => w(t)); },
        'expired-callback': () => { token = null; },
        'error-callback': () => { token = null; }
      });
    });
    return {
      get: () => token ? Promise.resolve(token) : new Promise((resolve) => { waiting.push(resolve); setTimeout(() => resolve(null), 20000); }),
      reset() { token = null; if (id != null && window.turnstile) window.turnstile.reset(id); }
    };
  };
  window.OPHIR_CAPTCHA_FAIL = 'Vérification anti-robots : patientez un instant puis réessayez.';
  /* Limite anti-robots atteinte (la base refuse avec TROP_DE_MESSAGES) */
  window.ophirTooMany = (error) => /TROP_DE_MESSAGES/.test((error && error.message) || '');
  window.OPHIR_TOO_MANY = 'Trop d’envois depuis votre connexion. Réessayez dans une heure.';
  window.ophirForm = function (form, msgEl, text, isError) {
    msgEl.textContent = text;
    msgEl.className = 'form-msg' + (isError ? ' error' : '');
    msgEl.hidden = !text;
    const btn = form.querySelector('[type=submit]');
    if (btn) btn.disabled = false;
  };
  window.ophirNeedsDb = function (msgEl) {
    if (sb) return false;
    msgEl.hidden = false;
    msgEl.className = 'form-msg error';
    msgEl.textContent = 'Le site n’est pas encore relié à sa base de données. Réessayez bientôt.';
    return true;
  };


  /* ---------- Animation des grands titres : les mots montent un à un ---------- */
  function animateTitle(h) {
    if (!h || h.dataset.tw || h.closest('[hidden]')) return;
    h.dataset.tw = '1';
    /* Seulement les titres faits de texte (et de retours à la ligne) */
    if ([...h.childNodes].some((n) => n.nodeType === 1 && n.tagName !== 'BR')) return;
    let i = 0;
    const frag = document.createDocumentFragment();
    h.childNodes.forEach((n) => {
      if (n.nodeType !== 3) { frag.appendChild(n.cloneNode()); return; }
      n.textContent.split(/( +)/).forEach((part) => {
        if (!part) return;
        if (/^ +$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
        const w = document.createElement('span'); w.className = 'tw';
        const inner = document.createElement('span'); inner.textContent = part; inner.style.setProperty('--i', i++);
        w.appendChild(inner); frag.appendChild(w);
      });
    });
    h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim());
    h.textContent = '';
    h.appendChild(frag);
    h.style.setProperty('--n', i);
    if (h.parentElement) h.parentElement.style.setProperty('--n', i);
    h.classList.add('tw-on');
  }
  function initTitles() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const go = () => {
      document.querySelectorAll('main h1').forEach(animateTitle);
      /* Titres ajoutés plus tard (page d'une annonce, d'un article…) */
      const main = document.querySelector('main');
      if (main) new MutationObserver(() => setTimeout(() => main.querySelectorAll('h1:not([data-tw])').forEach(animateTitle), 40))
        .observe(main, { childList: true, subtree: true });
    };
    /* Attendre la traduction de la page avant de découper les mots */
    const html = document.documentElement;
    const ready = () => setTimeout(go, 30);
    if (!html.classList.contains('i18n-pending')) return ready();
    const mo = new MutationObserver(() => { if (!html.classList.contains('i18n-pending')) { mo.disconnect(); ready(); } });
    mo.observe(html, { attributes: true, attributeFilter: ['class'] });
  }

  /* ---------- Démarrage ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    const h = document.getElementById('site-header');
    if (h) renderHeader(h);
    const setHdr = () => { const hh = document.querySelector('.site-header'); if (hh) document.documentElement.style.setProperty('--hdr', hh.offsetHeight + 'px'); };
    setHdr();
    window.addEventListener('resize', setHdr);
    /* Hauteur de l'en-tête recalculée quand la ligne des catégories se replie (page d'une annonce) */
    document.addEventListener('animationend', (e) => { if (e.animationName === 'hdr-row-out') setHdr(); });
    const f = document.getElementById('site-footer');
    if (f) renderFooter(f);
    const nav = document.getElementById('info-nav');
    if (nav) {
      const page = document.body.dataset.page || '';
      nav.innerHTML = [
        ['a-propos', '/a-propos', 'À propos'],
        ['vendre', '/vendre', 'Vendre avec nous'],
        ['acheter-en-toute-securite', '/acheter-en-toute-securite', 'Acheter en toute sécurité'],
        ['solutions-publicitaires', '/solutions-publicitaires', 'Solutions publicitaires'],
        ['conditions', '/conditions', 'Conditions d’utilisation'],
        ['conditions-achat', '/conditions-achat', 'Conditions d’achat'],
        ['confidentialite', '/confidentialite', 'Confidentialité'],
        ['suppression-donnees', '/suppression-donnees', 'Suppression des données'],
        ['faq', '/faq', 'FAQ'],
        ['contact', '/contact', 'Contact']
      ].map(([k, href, label]) => `<a href="${href}"${k === page ? ' aria-current="page"' : ''}>${label}</a>`).join('');
      const cur = nav.querySelector('[aria-current]');
      if (cur && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = cur.offsetLeft - 24;
    }
    setTheme(getTheme());
    initMega();
    initDrawer();
    initOverlayHeader();
    document.querySelectorAll('[data-theme-toggle]').forEach((b) =>
      b.addEventListener('click', () => setTheme(document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light', true)));
    document.querySelectorAll('[data-dd]').forEach((dd, n) => initDropdown(dd, n));
    /* Listes ajoutées après le chargement (formulaires construits en JavaScript) */
    let ddCount = 1000;
    window.ophirInitDd = (root) => (root || document).querySelectorAll('[data-dd]').forEach((dd) => { if (!dd.querySelector('.dd-trigger')) initDropdown(dd, ddCount++); });
    /* Réglages (bas de page et fenêtre Préférences) : chaque changement est appliqué partout */
    const prefDds = (k) => [...document.querySelectorAll(`[data-pref="${k}"]`)];
    const syncPref = (k, value, from) => prefDds(k).forEach((d) => { if (d !== from && d.ophirSetOptions) d.ophirSetOptions(JSON.parse(d.dataset.options), value); });
    prefDds('currency').forEach((d) => d.addEventListener('dd:change', (e) => {
      const code = Object.keys(CUR_LABEL).find((k) => CUR_LABEL[k] === e.detail.value) || 'USD';
      try { localStorage.setItem('ophir-currency', code); } catch (err) { /* stockage indisponible */ }
      syncPref('currency', e.detail.value, d);
      document.dispatchEvent(new CustomEvent('ophir:currency', { detail: { code } }));
    }));
    prefDds('unit').forEach((d) => d.addEventListener('dd:change', (e) => {
      const code = Object.keys(UNIT_LABEL).find((k) => UNIT_LABEL[k] === e.detail.value) || 'm2';
      try { localStorage.setItem('ophir-unit', code); } catch (err) { /* stockage indisponible */ }
      syncPref('unit', e.detail.value, d);
      document.dispatchEvent(new CustomEvent('ophir:unit', { detail: { code } }));
    }));
    prefDds('lang').forEach((d) => d.addEventListener('dd:change', (e) => {
      const LG = window.OPHIR_LANGS || { fr: 'Français' };
      const code = Object.keys(LG).find((k) => LG[k] === e.detail.value) || 'en';
      if (code === (window.OPHIR_LANG || 'en')) return;
      try { localStorage.setItem('ophir-language', code); } catch (err) { /* stockage indisponible */ }
      location.reload();
    }));
    paintAccount();
    if (new URLSearchParams(location.search).get('bienvenue')) {
      const t = document.createElement('p'); t.className = 'toast'; t.setAttribute('role', 'status');
      t.textContent = 'Bienvenue sur Ophir Club : votre compte est confirmé.';
      document.body.appendChild(t); setTimeout(() => t.classList.add('out'), 5000); setTimeout(() => t.remove(), 5600);
      history.replaceState(null, '', location.pathname + location.hash);
    }
    initNewsletters();
    /* Chiffres fixes du site en dollars américains : tarifs (fixés en FCFA, convertis au taux du jour) et seuils (en dollars) */
    window.ophirPaintUsd = (root) => {
      (root || document).querySelectorAll('[data-usd]').forEach((el) => { el.textContent = ophirUsd(+el.dataset.usd); });
      (root || document).querySelectorAll('[data-usd-amt]').forEach((el) => { el.textContent = ophirMoney(+el.dataset.usdAmt, 'USD'); });
    };
    try { ophirPaintUsd(); } catch (e) { /* ne bloque jamais la page */ }
    document.addEventListener('ophir:currency', () => { try { ophirPaintUsd(); } catch (e) {} });
    document.dispatchEvent(new Event('ophir:ready'));
    initTitles();
  });
})();
