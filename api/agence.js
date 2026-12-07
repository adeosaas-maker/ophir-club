/* Page vitrine d'une agence ou d'un concessionnaire : /agences/nom-de-l-agence (préparée côté serveur pour Google). */
const { SITE, esc, clip, template, rest, head, send } = require('./_seo');
const { card } = require('./landing');

const VERIFIED = '<span class="verified" title="Agence vérifiée : documents contrôlés par Ophir Club"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2l2.4 1.8 3-.2.9 2.9 2.5 1.7-1 2.8 1 2.8-2.5 1.7-.9 2.9-3-.2L12 22l-2.4-1.8-3 .2-.9-2.9-2.5-1.7 1-2.8-1-2.8 2.5-1.7.9-2.9 3 .2z"/><path d="M8 12.2l2.7 2.7L16.2 9.4" fill="none" stroke="var(--bg, #fff)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Agence vérifiée</span></span>';

module.exports = async (req, res) => {
  const slug = String((req.query && req.query.slug) || '').toLowerCase().slice(0, 120);
  let html = template('agence').replace('{{PAGE}}', 'agence');
  let a = null, list = [];
  if (/^[a-z0-9-]+$/.test(slug)) {
    try {
      [a] = await rest(`agencies?slug=eq.${encodeURIComponent(slug)}&published=eq.true&select=id,name,category,city,country,website,logo_url,slug,about,verified_at,owner_id,created_at`);
      if (a) list = await rest(`listings?owner_id=eq.${a.owner_id}&status=eq.published&select=*&order=created_at.desc&limit=200`);
    } catch (e) { a = null; }
  }
  if (!a) {
    html = head(html, { title: 'Agence introuvable — Ophir Club', description: 'Cette agence n’existe pas.', url: `${SITE}/agences`, noindex: true });
    html = html.replace('<!--CONTENT-->', '<section class="wrap stack" style="gap:16px;padding:80px 0;align-items:flex-start"><h1 class="h1-sm serif">Agence introuvable</h1><p class="lead">Cette page n’existe pas ou a été déplacée.</p><a class="btn" href="/agences">Voir toutes les agences</a></section>');
    return send(res, html, 404, 300);
  }
  const url = `${SITE}/agences/${a.slug}`;
  const where = [a.city, a.country].filter(Boolean).join(', ');
  const kindWord = a.category === 'Automobiles' ? 'Concessionnaire automobile' : 'Agence immobilière';
  const description = clip(a.about || `${a.name}, ${kindWord.toLowerCase()}${where ? ' à ' + where : ''}. ${list.length} annonce${list.length > 1 ? 's' : ''} sur Ophir Club.`, 160);
  const site = a.website && /^https?:\/\//.test(a.website) ? a.website : null;
  const jsonld = { '@context': 'https://schema.org', '@type': a.category === 'Automobiles' ? 'AutoDealer' : 'RealEstateAgent', name: a.name, url,
    logo: a.logo_url || undefined, image: a.logo_url || undefined, description: a.about || undefined, sameAs: site ? [site] : undefined,
    address: where ? { '@type': 'PostalAddress', addressLocality: a.city || undefined, addressCountry: a.country || undefined } : undefined };
  html = head(html, { title: `${a.name} — ${kindWord} · Ophir Club`, description, url, image: a.logo_url || undefined, jsonld });
  const since = a.created_at ? new Date(a.created_at).getFullYear() : null;
  const content = `
<section class="wrap ag-head">
  <a href="/agences" class="pro-back">← Annuaire des agences</a>
  <div class="ag-id">
    <div class="ag-logo">${a.logo_url ? `<img src="${esc(a.logo_url)}" alt="${esc(a.name)}">` : `<span>${esc(a.name.slice(0, 2).toUpperCase())}</span>`}</div>
    <div class="stack" style="gap:8px">
      <p class="muted" style="margin:0">${esc(kindWord)}${where ? ` · ${esc(where)}` : ''}</p>
      <h1 class="h1-sm serif" style="margin:0">${esc(a.name)}</h1>
      ${a.verified_at ? VERIFIED : ''}
    </div>
  </div>
  <div class="ag-facts">
    <div><span class="n">${list.length}</span><span>Annonce${list.length > 1 ? 's' : ''} en ligne</span></div>
    ${since ? `<div><span class="n">${since}</span><span>Sur Ophir Club depuis</span></div>` : ''}
  </div>
  ${a.about ? `<div class="ag-about"><h2 class="serif">À propos</h2><p>${esc(a.about).replace(/\n+/g, '<br>')}</p></div>` : ''}
  <div class="ag-actions">
    <button type="button" class="btn" id="ag-phone" data-agency="${a.id}">Voir le numéro</button>
    ${site ? `<a class="btn-ghost" href="${esc(site)}" target="_blank" rel="noopener nofollow">Site web</a>` : ''}
  </div>
</section>
<section class="wrap" style="padding-bottom:72px">
  <h2 class="serif ag-h2">Annonces de ${esc(a.name)}</h2>
  ${list.length ? `<div class="listings" id="lp-list">${list.map(card).join('')}</div>` : '<p class="muted">Aucune annonce en ligne pour le moment.</p>'}
</section>`;
  html = html.replace('<!--CONTENT-->', content);
  send(res, html, 200, 300);
};
