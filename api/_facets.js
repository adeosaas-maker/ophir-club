/* Ophir Club — pages par pays, type et marque (ex. /immobilier/villas/senegal) : vocabulaire et découpage. */
const slug = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const TYPE_SLUG = { 'Résidences de prestige': 'residences', 'SUV de luxe': 'suv', 'Voitures de collection': 'collection' };
const typeSlug = (t) => TYPE_SLUG[t] || slug(t);

/* « au Sénégal », « en Côte d’Ivoire », « à Maurice », « aux Seychelles » */
const AUX = ['Seychelles', 'Comores'];
const A = ['Maurice', 'Madagascar', 'São Tomé-et-Príncipe', 'Djibouti', 'Cap-Vert'];
const EN = ['Afrique du Sud', 'Algérie', 'Angola', 'Côte d’Ivoire', 'Égypte', 'Érythrée', 'Eswatini', 'Éthiopie', 'Gambie', 'Guinée', 'Guinée équatoriale', 'Guinée-Bissau',
  'Libye', 'Mauritanie', 'Namibie', 'Ouganda', 'RD Congo', 'Centrafrique', 'Sierra Leone', 'Somalie', 'Tanzanie', 'Tunisie', 'Zambie'];
const inCountry = (c) => (AUX.includes(c) ? `aux ${c}` : A.includes(c) ? `à ${c}` : EN.includes(c) ? `en ${c}` : `au ${c}`);

const SECTIONS = {
  immobilier: { name: 'Immobilier', home: true, rent: false, all: 'Immobilier de prestige', noun: 'bien', nouns: 'biens', verb: 'à vendre' },
  'location-vacances': { name: 'Maison de luxe', home: true, rent: true, all: 'Maisons de luxe à louer', noun: 'maison', nouns: 'maisons', verb: 'à louer' },
  automobiles: { name: 'Automobiles', home: false, rent: false, all: 'Voitures de luxe à vendre', noun: 'voiture', nouns: 'voitures', verb: 'à vendre' },
  'location-vehicules': { name: 'Location véhicule', home: false, rent: true, all: 'Location de voitures de luxe', noun: 'véhicule', nouns: 'véhicules', verb: 'à louer' }
};

/* Lit les segments d'adresse : chaque segment est un pays, un type ou une marque présents dans les annonces */
function resolve(section, segs, listings) {
  const S = SECTIONS[section];
  if (!S || !segs.length || segs.length > 2) return null;
  const countries = new Map(listings.map((l) => [slug(l.country), l.country]));
  const types = new Map(listings.map((l) => [typeSlug(l.type), l.type]));
  const brands = new Map(S.home ? [] : listings.filter((l) => l.brand).map((l) => [slug(l.brand), l.brand]));
  const f = {};
  for (const s of segs) {
    if (!f.country && countries.has(s)) f.country = countries.get(s);
    else if (!f.type && !f.brand && types.has(s)) f.type = types.get(s);
    else if (!f.brand && !f.type && brands.has(s)) f.brand = brands.get(s);
    else return null;
  }
  /* Ordre canonique : type ou marque, puis pays */
  const canon = [f.type ? typeSlug(f.type) : f.brand ? slug(f.brand) : null, f.country ? slug(f.country) : null].filter(Boolean);
  return { ...f, path: `/${section}/${canon.join('/')}` };
}

function match(l, f) {
  return (!f.country || l.country === f.country) && (!f.type || l.type === f.type) && (!f.brand || l.brand === f.brand);
}

/* Titre de la page : « Villas à vendre au Sénégal », « Location de voitures de luxe au Maroc »… */
function heading(section, f) {
  const S = SECTIONS[section];
  const where = f.country ? ' ' + inCountry(f.country) : '';
  if (f.type) return `${f.type} ${S.verb}${where}`;
  if (f.brand) return `${f.brand} ${S.verb}${where}`;
  return `${S.all}${where}`;
}

/* Toutes les pages non vides d'une rubrique (pour le plan du site) */
function allPaths(section, listings) {
  const S = SECTIONS[section];
  const set = new Set();
  listings.forEach((l) => {
    const c = slug(l.country), t = typeSlug(l.type);
    set.add(`/${section}/${c}`); set.add(`/${section}/${t}`); set.add(`/${section}/${t}/${c}`);
    if (!S.home && l.brand) { const b = slug(l.brand); set.add(`/${section}/${b}`); set.add(`/${section}/${b}/${c}`); }
  });
  return [...set];
}

module.exports = { slug, typeSlug, inCountry, SECTIONS, resolve, match, heading, allPaths };
