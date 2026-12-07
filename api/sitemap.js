/* Plan du site : pages publiques, annonces en ligne et articles du Magazine. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { SITE, rest } = require('./_seo');
const { allPaths, SECTIONS } = require('./_facets');

const PAGES = ['/', '/immobilier', '/automobiles', '/location', '/location-vacances', '/location-vehicules', '/agences', '/magazine',
  '/vendre', '/solutions-publicitaires', '/a-propos', '/faq', '/contact', '/acheter-en-toute-securite'];

module.exports = async (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const urls = PAGES.map((p) => ({ loc: SITE + p, lastmod: today, freq: p === '/' ? 'daily' : 'weekly' }));
  try {
    const rows = await rest('listings?status=eq.published&select=id,updated_at,kind,country,type,brand&order=updated_at.desc&limit=5000');
    /* Pages par pays, type et marque qui ont au moins une annonce */
    Object.keys(SECTIONS).forEach((k) => allPaths(k, rows.filter((r) => r.kind === k)).sort().forEach((p) => urls.push({ loc: SITE + p, lastmod: today, freq: 'daily' })));
    rows.forEach((r) => urls.push({ loc: `${SITE}/annonce?id=${encodeURIComponent(r.id)}`, lastmod: String(r.updated_at).slice(0, 10), freq: 'weekly' }));
    /* Pages vitrines des agences */
    const ags = await rest('agencies?published=eq.true&slug=not.is.null&select=slug');
    ags.forEach((g) => urls.push({ loc: `${SITE}/agences/${encodeURIComponent(g.slug)}`, lastmod: today, freq: 'weekly' }));
  } catch (e) { /* base indisponible : on publie au moins les pages fixes */ }
  try {
    const ctx = { window: {} };
    vm.runInNewContext(fs.readFileSync(path.join(process.cwd(), 'assets', 'magazine.js'), 'utf8'), ctx);
    (ctx.window.OPHIR_MAG || []).forEach((a) => urls.push({ loc: `${SITE}/article?a=${encodeURIComponent(a.slug)}`, lastmod: a.date, freq: 'monthly' }));
  } catch (e) {}
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + urls.map((u) => `  <url><loc>${u.loc.replace(/&/g, '&amp;')}</loc><lastmod>${u.lastmod}</lastmod><changefreq>${u.freq}</changefreq></url>`).join('\n')
    + '\n</urlset>\n';
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400');
  res.end(xml);
};
