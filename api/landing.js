/* Pages par pays, type et marque, préparées côté serveur (ex. /immobilier/villas/senegal). */
const { SITE, esc, clip, template, rest, head, send } = require('./_seo');
const { slug, typeSlug, inCountry, SECTIONS, resolve, match, heading } = require('./_facets');

const PER = { 'location-vacances': '/ mois', 'location-vehicules': '/ jour' };
const CUR = { XOF: 'FCFA', EUR: '€', USD: '$', MAD: 'MAD' };
const money = (n, cur) => `${Number(n).toLocaleString('fr-FR').replace(/[  ]/g, ' ')} ${CUR[cur] || cur}`;
const img = (u, w) => (u && u.includes('images.unsplash.com') ? u.replace(/([?&])w=\d+/, '$1w=' + w) : u);

/* Même carte que sur le reste du site (assets/listings.js) */
function card(l) {
  const a = l.amen || [];
  const detail = l.kind === 'location-vacances' ? `<span class="title">${l.beds} chambres · ${l.guests} voyageurs</span>${a.length ? `<span class="title amen-line">${a.slice(0, 3).map((x) => `<span>${esc(x)}</span>`).join(' · ')}${a.length > 3 ? ` · <span>+${a.length - 3}</span>` : ''}</span>` : ''}`
    : l.kind === 'immobilier' ? (l.area ? `<span class="title" data-area="${l.area}" data-beds="${l.beds || 0}">${l.beds ? l.beds + ' chambres · ' : ''}${l.area} m²</span>` : '')
    : l.kind === 'location-vehicules' ? `<span class="title">${l.driver ? 'Avec chauffeur' : 'Sans chauffeur'}</span>`
    : (l.year ? `<span class="title">${l.year} · ${Number(l.km || 0).toLocaleString('fr-FR')} km</span>` : '');
  return `<article class="listing">
      <div class="pic">
        <img src="${esc(img((l.images || [])[0], 900))}" alt="${esc(l.title)}, ${esc(l.place)}" loading="lazy">
        <button type="button" class="fav" data-id="${esc(l.id)}" aria-label="Sauvegarder" aria-pressed="false"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg></button>
      </div>
      <span class="price"><span data-amount="${l.amount}" data-cur="${l.cur}">${esc(money(l.amount, l.cur))}</span>${PER[l.kind] ? `<span class="per"> ${PER[l.kind]}</span>` : ''}</span>
      <a class="title stretch" href="/annonce?id=${encodeURIComponent(l.id)}">${esc(l.title)} · ${esc(l.place)}</a>
      ${detail}
    </article>`;
}

module.exports = async (req, res) => {
  const section = String(req.query.section || '');
  const segs = [req.query.a, req.query.b].filter(Boolean).map((s) => String(s).toLowerCase());
  const S = SECTIONS[section];
  let all = [];
  try { all = S ? await rest(`listings?kind=eq.${section}&status=eq.published&select=*&order=created_at.desc&limit=1000`) : []; } catch (e) { all = []; }
  const f = S && resolve(section, segs, all);
  let html = template('landing').replace('{{PAGE}}', esc(section));
  if (!f) {
    html = head(html, { title: 'Page introuvable — Ophir Club', description: 'Cette page n’existe pas.', url: `${SITE}/${section}`, noindex: true });
    html = html.replace('<!--CONTENT-->', `<section class="wrap stack" style="gap:16px;padding:80px 0"><h1 class="h1-sm serif">Page introuvable</h1><p class="lead">Aucune annonce ne correspond à cette adresse.</p><p><a class="link-u" href="/${S ? section : ''}">Voir toutes les annonces</a></p></section>`);
    return send(res, html, 404, 300);
  }
  /* Adresse non canonique (ex. pays avant type) : redirection permanente */
  const want = '/' + [section, ...segs].join('/');
  if (want !== f.path) { res.statusCode = 308; res.setHeader('Location', f.path); return res.end(); }

  const list = all.filter((l) => match(l, f));
  const h1 = heading(section, f);
  const url = SITE + f.path;
  const n = list.length;
  const places = [...new Set(list.map((l) => l.place.split(',').pop().trim()))].slice(0, 5);
  /* Fourchette de prix en dollars américains (taux de référence ; les prix exacts sont sur chaque annonce) */
  const TO_XOF = { XOF: 1, EUR: 655.957, USD: 606, MAD: 59.7 };
  const usd = (v) => { const x = v / 606, p = Math.pow(10, Math.max(0, Math.floor(Math.log10(x)) - 2)); return `${(Math.round(x / p) * p).toLocaleString('fr-FR').replace(/[  ]/g, ' ')} $`; };
  const amounts = list.map((l) => Number(l.amount) * (TO_XOF[l.cur] || 1));
  const range = amounts.length ? (amounts.length > 1 ? `de ${usd(Math.min(...amounts))} à ${usd(Math.max(...amounts))}` : usd(amounts[0])) : '';
  const intro = n
    ? `${f.type ? `${n} annonce${n > 1 ? 's' : ''} de ${f.type.toLowerCase()}` : f.brand ? `${n} annonce${n > 1 ? 's' : ''} ${f.brand}` : `${n} ${n > 1 ? S.nouns : S.noun}`} ${S.verb}${f.country ? ' ' + inCountry(f.country) : ' en Afrique'} sur Ophir Club${places.length ? ', à ' + places.join(', ') : ''}.${range ? ` Prix : ${range}${PER[section] ? ' ' + PER[section] : ''}.` : ''} Annonces publiées par des agences, des concessionnaires et des particuliers vérifiés.`
    : `Aucune annonce pour le moment. Revenez bientôt, ou parcourez toutes nos annonces.`;
  const description = clip(intro, 160);

  /* Liens pour affiner : autres types / marques dans ce pays, autres pays pour ce type */
  const pool = all.filter((l) => !f.country || l.country === f.country);
  const facetLinks = [];
  if (!f.type && !f.brand) {
    const seen = new Map(); pool.forEach((l) => seen.set(l.type, (seen.get(l.type) || 0) + 1));
    [...seen].sort((a, b) => b[1] - a[1]).forEach(([t, c]) => facetLinks.push([`/${section}/${typeSlug(t)}${f.country ? '/' + slug(f.country) : ''}`, `${t}`, c]));
    if (!S.home) {
      const sb = new Map(); pool.filter((l) => l.brand).forEach((l) => sb.set(l.brand, (sb.get(l.brand) || 0) + 1));
      [...sb].sort((a, b) => b[1] - a[1]).forEach(([b, c]) => facetLinks.push([`/${section}/${slug(b)}${f.country ? '/' + slug(f.country) : ''}`, b, c]));
    }
  }
  const countryLinks = [];
  if (!f.country) {
    const sc = new Map(); list.forEach((l) => sc.set(l.country, (sc.get(l.country) || 0) + 1));
    const base = f.type ? typeSlug(f.type) : f.brand ? slug(f.brand) : '';
    [...sc].sort((a, b) => b[1] - a[1]).forEach(([c, k]) => countryLinks.push([`/${section}/${base ? base + '/' : ''}${slug(c)}`, c, k]));
  } else {
    const sc = new Map(); all.filter((l) => l.country !== f.country && (!f.type || l.type === f.type) && (!f.brand || l.brand === f.brand)).forEach((l) => sc.set(l.country, (sc.get(l.country) || 0) + 1));
    const base = f.type ? typeSlug(f.type) : f.brand ? slug(f.brand) : '';
    [...sc].sort((a, b) => b[1] - a[1]).slice(0, 12).forEach(([c, k]) => countryLinks.push([`/${section}/${base ? base + '/' : ''}${slug(c)}`, c, k]));
  }
  const chips = (title, items) => items.length ? `<div class="lp-links"><h2>${title}</h2><ul>${items.map(([href, label, c]) => `<li><a href="${href}">${esc(label)}</a> <span class="muted">(${c})</span></li>`).join('')}</ul></div>` : '';

  /* Fil d'Ariane */
  const crumbs = [['Ophir Club', '/'], [S.name, `/${section}`]];
  if ((f.type || f.brand) && f.country) crumbs.push([f.type || f.brand, `/${section}/${f.type ? typeSlug(f.type) : slug(f.brand)}`]);
  crumbs.push([h1, f.path]);
  const filterUrl = `/${section}?${[f.type ? 'type=' + typeSlug(f.type) : '', f.brand ? 'marque=' + slug(f.brand) : '', f.country ? 'q=' + encodeURIComponent(f.country) : ''].filter(Boolean).join('&')}`;

  const content = `
<section class="wrap stack lp-head">
  <nav class="lp-crumbs" aria-label="Fil d’Ariane">${crumbs.map(([t, h], i) => i === crumbs.length - 1 ? `<span>${esc(t)}</span>` : `<a href="${h}">${esc(t)}</a><span aria-hidden="true">/</span>`).join('')}</nav>
  <h1 class="h1-sm serif">${esc(h1)}</h1>
  <p class="lead lp-intro">${esc(intro)}</p>
  ${n ? `<a class="link-u lp-filter" href="${filterUrl}">Filtrer et trier ces annonces</a>` : `<a class="btn" href="/${section}">Voir toutes les annonces</a>`}
</section>
${n ? `<section class="wrap"><div class="listings" id="lp-list">${list.map(card).join('')}</div></section>` : ''}
<section class="wrap lp-more">
  ${chips(f.country ? `Par type ${inCountry(f.country)}` : 'Par type', facetLinks)}
  ${chips(f.country ? 'Ailleurs en Afrique' : 'Par pays', countryLinks)}
</section>`;

  const jsonld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'CollectionPage', name: h1, description, url, inLanguage: 'fr', isPartOf: { '@type': 'WebSite', name: 'Ophir Club', url: SITE + '/' } },
    { '@type': 'BreadcrumbList', itemListElement: crumbs.map(([t, h], i) => ({ '@type': 'ListItem', position: i + 1, name: t, item: SITE + h })) },
    { '@type': 'ItemList', numberOfItems: n, itemListElement: list.slice(0, 50).map((l, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/annonce?id=${encodeURIComponent(l.id)}`, name: l.title })) }
  ] };
  html = head(html, { title: `${h1} — Ophir Club`, description, url, image: n ? img(list[0].images && list[0].images[0], 1200) : undefined, jsonld, noindex: !n });
  html = html.replace('<!--CONTENT-->', content);
  send(res, html, 200, 600);
};
module.exports.card = card;
