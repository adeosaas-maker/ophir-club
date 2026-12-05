/* Ophir Club — outils communs aux pages rendues côté serveur (référencement).
   Lecture publique uniquement : la clé « publishable » est la même que dans le navigateur, protégée par les règles RLS. */
const fs = require('fs');
const path = require('path');

const SITE = 'https://ophirclub.com';
const SUPABASE_URL = 'https://apluidqufaadstaenhhz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_30AHN-ln4AtIBq7QtRRIFQ_bC7BXk9D';
const DEFAULT_IMG = 'https://images.unsplash.com/photo-1757924382007-7b3228526d09?auto=format&fit=crop&w=1200&h=630&q=80';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };

function template(name) {
  return fs.readFileSync(path.join(process.cwd(), 'templates', name + '.html'), 'utf8');
}

/* Lecture d'une table publique via l'API REST de Supabase */
async function rest(query) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${query}`, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } });
  if (!r.ok) throw new Error('Supabase ' + r.status);
  return r.json();
}

/* Remplace le titre, la description et ajoute canonique, aperçu de partage et données structurées */
function head(html, { title, description, url, image, type, jsonld, noindex }) {
  const tags = [
    `<link rel="canonical" href="${esc(url)}">`,
    '<meta property="og:site_name" content="Ophir Club">',
    `<meta property="og:type" content="${type || 'website'}">`,
    '<meta property="og:locale" content="fr_FR">',
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta property="og:image" content="${esc(image || DEFAULT_IMG)}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    noindex ? '<meta name="robots" content="noindex">' : '',
    jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>` : ''
  ].filter(Boolean).join('\n');
  return html
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(description)}">\n${tags}`);
}

function send(res, html, status, maxAge) {
  res.statusCode = status || 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', `public, max-age=0, s-maxage=${maxAge == null ? 300 : maxAge}, stale-while-revalidate=86400`);
  res.end(html);
}

module.exports = { SITE, DEFAULT_IMG, esc, clip, template, rest, head, send };
