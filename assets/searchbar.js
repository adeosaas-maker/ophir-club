/* Ophir Club — fourchette de prix de la barre de recherche (curseur double + saisie à la main).
   Montants stockés en FCFA, affichés dans la devise choisie.
   Usage : const price = ophirPriceRange('Immobilier'); price.get() → { min, max } ; price.set(min, max). */
window.ophirPriceRange = function (kind) {
  const RANGES = {
    'Immobilier': { min: 150e6, max: 5e9, step: 25e6 },
    'Automobiles': { min: 50e6, max: 1e9, step: 5e6 },
    'Location': { min: 1.3e6, max: 30e6, step: 250e3 }
  };
  const priceBox = document.getElementById('price-range');
  const [lo, hi] = priceBox.querySelectorAll('input');
  const fill = priceBox.querySelector('.fill');
  const out = document.getElementById('price-out');
  const minIn = document.getElementById('price-min-in');
  const maxIn = document.getElementById('price-max-in');
  let R = RANGES.Immobilier;
  let minV = null, maxV = null; // null = sans limite
  const rate = () => (((window.OPHIR_CONFIG || {}).rates || {})[ophirCurrency()] || 1);
  const unit = () => ophirCurSymbol(ophirCurrency());
  const clamp = (v) => Math.min(R.max, Math.max(R.min, v));
  const fmt = (vXof) => {
    const v = vXof / rate();
    const [n, suf] = v >= 1e9 && (window.OPHIR_LANG || 'fr') === 'fr' ? [v / 1e9, ' Md'] : v >= 1e9 && window.OPHIR_LANG === 'en' ? [v / 1e9, 'bn'] : v >= 1e6 ? [v / 1e6, window.OPHIR_LANG === 'en' ? 'M' : ' M'] : v >= 1e3 ? [v / 1e3, ' k'] : [v, ''];
    return n.toLocaleString(window.OPHIR_LOCALE || 'fr-FR', { maximumFractionDigits: n >= 100 ? 0 : n >= 10 ? 1 : 2 }) + suf;
  };
  function parseAmount(str) {
    const cc = ophirCurrency(), sym = ophirCurSymbol(cc).toLowerCase().replace(/\s/g, '');
    let t = str.toLowerCase().replace(/[\s\u202f\u00a0]/g, '').split(sym).join('').split(cc.toLowerCase()).join('').replace(/fcfa|cfa|xof|mad|dh|eur|€|usd|\$/g, '');
    if (!t) return null;
    let mult = 1;
    if (/(md|mds|milliards?|bn|b)$/.test(t)) { mult = 1e9; t = t.replace(/(md|mds|milliards?|bn|b)$/, ''); }
    else if (/(m|millions?)$/.test(t)) { mult = 1e6; t = t.replace(/(m|millions?)$/, ''); }
    else if (/k$/.test(t)) { mult = 1e3; t = t.slice(0, -1); }
    t = t.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
    const n = Number(t);
    if (!t || !isFinite(n) || n < 0) return NaN;
    return Math.round(n * mult * rate());
  }
  /* En anglais, $ et € se placent devant le montant ($1.5M) */
  const pre = () => ophirCurBefore(ophirCurrency());
  const money = (v) => (pre() ? unit() + fmt(v) : fmt(v) + ' ' + unit());
  function summary(none) {
    if (minV == null && maxV == null) return none;
    if (maxV == null) return 'Dès ' + money(minV);
    if (minV == null) return 'Jusqu’à ' + money(maxV);
    return pre() ? money(minV) + ' – ' + money(maxV) : fmt(minV) + ' – ' + fmt(maxV) + ' ' + unit();
  }
  function render() {
    lo.value = clamp(minV ?? R.min);
    hi.value = clamp(maxV ?? R.max);
    const pa = (lo.value - R.min) / (R.max - R.min) * 100, pb = (hi.value - R.min) / (R.max - R.min) * 100;
    fill.style.left = pa + '%';
    fill.style.width = Math.max(0, pb - pa) + '%';
    lo.style.zIndex = pa > 90 ? 3 : 1;
    out.textContent = summary('Prix');
    document.getElementById('price-label').textContent = summary('Prix');
    if (document.activeElement !== minIn) minIn.value = minV == null ? '' : fmt(minV);
    if (document.activeElement !== maxIn) maxIn.value = maxV == null ? '' : fmt(maxV);
    document.querySelectorAll('[data-unit]').forEach((el) => { el.textContent = unit(); });
    document.querySelector('[data-clear=min]').hidden = minV == null;
    document.querySelector('[data-clear=max]').hidden = maxV == null;
    const any = minV != null || maxV != null;
    document.getElementById('price-clear').hidden = !any;
    document.getElementById('sb-price').classList.toggle('has-value', any);
    lo.setAttribute('aria-valuetext', minV == null ? 'Sans minimum' : fmt(minV) + ' ' + unit());
    hi.setAttribute('aria-valuetext', maxV == null ? 'Sans maximum' : fmt(maxV) + ' ' + unit());
  }
  lo.addEventListener('input', () => {
    if (+lo.value > +hi.value - R.step) lo.value = +hi.value - R.step;
    minV = +lo.value <= R.min ? null : +lo.value;
    render();
  });
  hi.addEventListener('input', () => {
    if (+hi.value < +lo.value + R.step) hi.value = +lo.value + R.step;
    maxV = +hi.value >= R.max ? null : +hi.value;
    render();
  });
  function commit(which) {
    const inp = which === 'min' ? minIn : maxIn;
    const v = parseAmount(inp.value);
    inp.parentElement.classList.toggle('invalid', Number.isNaN(v));
    inp.setAttribute('aria-invalid', Number.isNaN(v));
    if (Number.isNaN(v)) return;
    if (which === 'min') minV = v; else maxV = v;
    if (minV != null && maxV != null && minV > maxV) [minV, maxV] = [maxV, minV];
    render();
  }
  [['min', minIn], ['max', maxIn]].forEach(([w, inp]) => {
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
    inp.addEventListener('blur', () => commit(w));
  });
  document.querySelectorAll('[data-clear]').forEach((x) => x.addEventListener('click', () => {
    if (x.dataset.clear === 'min') { minV = null; minIn.value = ''; minIn.focus(); } else { maxV = null; maxIn.value = ''; maxIn.focus(); }
    render();
  }));
  function setupRange(cat) {
    R = RANGES[cat] || RANGES.Immobilier;
    [lo, hi].forEach((inp) => { inp.min = R.min; inp.max = R.max; inp.step = R.step; });
    render();
  }
  setupRange(kind);
  document.addEventListener('ophir:currency', () => render());

  /* Fenêtre du prix : s'ouvre vers le bas, se ferme en touchant à côté */
  const pWrap = document.getElementById('sb-price');
  const pBtn = document.getElementById('price-btn');
  const pPanel = document.getElementById('price-panel');
  function openPrice(on) {
    pPanel.hidden = !on;
    pBtn.setAttribute('aria-expanded', on);
    pWrap.classList.toggle('open', on);
    if (on) minIn.focus();
  }
  pBtn.addEventListener('click', () => openPrice(pPanel.hidden));
  document.getElementById('price-clear').addEventListener('click', () => { minV = null; maxV = null; render(); pBtn.focus(); });
  document.addEventListener('pointerdown', (e) => { if (!pPanel.hidden && !pWrap.contains(e.target)) openPrice(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pPanel.hidden) { openPrice(false); pBtn.focus(); } });

  return {
    get: () => ({ min: minV, max: maxV }),
    set: (a, b) => { minV = a; maxV = b; render(); },
    close: () => openPrice(false)
  };
};
