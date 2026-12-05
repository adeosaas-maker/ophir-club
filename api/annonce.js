/* Page d'une annonce, préparée côté serveur pour les moteurs de recherche et les aperçus de partage.
   Le navigateur affiche ensuite la page complète comme avant (même gabarit, même script). */
const { SITE, esc, clip, template, rest, head, send } = require('./_seo');

const SECTION = { immobilier: 'Immobilier', automobiles: 'Automobiles', 'location-vacances': 'Maison de luxe', 'location-vehicules': 'Location véhicule' };
const PER = { 'location-vacances': ' / mois', 'location-vehicules': ' / jour' };
const CUR = { XOF: 'FCFA', EUR: '€', USD: '$', MAD: 'MAD' };
const price = (l) => `${Number(l.amount).toLocaleString('fr-FR').replace(/\u202f/g, ' ')} ${CUR[l.cur] || l.cur}${PER[l.kind] || ''}`;
const img = (u) => (u && /images\.unsplash\.com/.test(u) ? u.replace(/([?&])w=\d+/, '$1w=1200') : u);

module.exports = async (req, res) => {
  const id = String((req.query && req.query.id) || '').slice(0, 40);
  let html = template('annonce');
  let l = null;
  if (/^[a-z0-9-]+$/i.test(id)) {
    try { [l] = await rest(`listings?id=eq.${encodeURIComponent(id)}&status=eq.published&select=*`); } catch (e) { l = null; }
  }
  if (!l) {
    /* Annonce introuvable (ou d'exemple) : la page reste utilisable, mais n'est pas indexée */
    html = head(html, { title: 'Annonce — Ophir Club', description: 'Annonce Ophir Club.', url: `${SITE}/annonce`, noindex: true });
    return send(res, html, 200, 60);
  }
  const home = l.kind === 'immobilier' || l.kind === 'location-vacances';
  const url = `${SITE}/annonce?id=${encodeURIComponent(l.id)}`;
  const facts = home
    ? [l.beds && `${l.beds} chambre${l.beds > 1 ? 's' : ''}`, l.baths && `${l.baths} salle${l.baths > 1 ? 's' : ''} de bains`, l.area && `${l.area} m²`].filter(Boolean)
    : [l.brand, l.year, l.km != null && l.kind === 'automobiles' && `${Number(l.km).toLocaleString('fr-FR')} km`].filter(Boolean);
  const title = `${l.title} · ${l.place} — Ophir Club`;
  const description = clip(`${l.title} à ${l.place}, ${l.country} : ${price(l)}${facts.length ? ' · ' + facts.join(' · ') : ''}. ${l.description || ''}`, 160);
  const images = (l.images || []).map(img).filter(Boolean);
  const offer = { '@type': 'Offer', price: Number(l.amount), priceCurrency: l.cur === 'XOF' ? 'XOF' : l.cur, availability: 'https://schema.org/InStock', url };
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      home
        ? { '@type': 'RealEstateListing', name: l.title, description: clip(l.description, 500), url, image: images, datePosted: l.created_at,
            offers: offer, about: { '@type': l.type === 'Appartements' || l.type === 'Penthouses' ? 'Apartment' : 'House', name: l.title,
              numberOfRooms: l.beds || undefined, floorSize: l.area ? { '@type': 'QuantitativeValue', value: l.area, unitCode: 'MTK' } : undefined,
              address: { '@type': 'PostalAddress', addressLocality: l.place, addressCountry: l.country } } }
        : { '@type': 'Car', name: l.title, description: clip(l.description, 500), url, image: images, brand: l.brand ? { '@type': 'Brand', name: l.brand } : undefined,
            modelDate: l.year ? String(l.year) : undefined, mileageFromOdometer: l.km != null ? { '@type': 'QuantitativeValue', value: l.km, unitCode: 'KMT' } : undefined, offers: offer },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Ophir Club', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: SECTION[l.kind], item: `${SITE}/${l.kind}` },
        { '@type': 'ListItem', position: 3, name: l.title, item: url }
      ] }
    ]
  };
  html = head(html, { title, description, url, image: images[0], type: 'product', jsonld });
  /* Contenu lisible avant l'exécution du script (remplacé ensuite par la page complète) */
  const preview = `<article class="fi-ssr">
    <p class="muted">${esc(SECTION[l.kind])} · ${esc(l.country)}</p>
    <h1 class="serif">${esc(l.title)}</h1>
    <p><strong>${esc(price(l))}</strong>${facts.length ? ' · ' + facts.map(esc).join(' · ') : ''}</p>
    <p>${esc(l.place)}, ${esc(l.country)}</p>
    ${images[0] ? `<img src="${esc(images[0])}" alt="${esc(l.title)}" width="1200" height="800">` : ''}
    ${l.description ? `<p>${esc(l.description).replace(/\n+/g, '<br>')}</p>` : ''}
    ${(l.amen || []).length ? `<ul>${l.amen.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
  </article>`;
  html = html.replace(/<p class="muted" id="fi-loading"[^>]*>[^<]*<\/p>/, preview);
  send(res, html);
};
