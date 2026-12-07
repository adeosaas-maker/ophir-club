/* Article du Magazine, préparé côté serveur (titre, résumé, texte, aperçu de partage, données structurées). */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { SITE, esc, template, head, send } = require('./_seo');

function magazine() {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(process.cwd(), 'assets', 'magazine.js'), 'utf8'), ctx);
  return { list: ctx.window.OPHIR_MAG_ALL || ctx.window.OPHIR_MAG || [], img: ctx.window.ophirMagImg };
}

module.exports = async (req, res) => {
  const slug = String((req.query && req.query.a) || '');
  let html = template('article');
  const { list, img } = magazine();
  const preview = String((req.query && req.query.apercu) || '') === '1';
  const a = list.find((x) => x.slug === slug && (!x.draft || preview));
  if (!a) {
    html = head(html, { title: 'Magazine — Ophir Club', description: 'Le magazine du luxe africain.', url: `${SITE}/magazine`, noindex: true });
    return send(res, html, 404, 60);
  }
  const url = `${SITE}/article?a=${encodeURIComponent(a.slug)}`;
  const image = img(a.img, 1200);
  const jsonld = {
    '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: a.summary, image: [image], datePublished: a.date,
    inLanguage: 'fr', mainEntityOfPage: url, author: { '@type': 'Organization', name: 'Ophir Club' }, publisher: { '@type': 'Organization', name: 'Ophir Club', url: `${SITE}/` }
  };
  html = head(html, { title: `${a.title} — Ophir Club`, description: a.summary, url, image, type: 'article', jsonld: a.draft ? undefined : jsonld, noindex: !!a.draft });
  const body = a.body.map((p) => (typeof p === 'string' ? `<p>${esc(p)}</p>` : `<h2>${esc(p.h)}</h2>`)).join('');
  html = html.replace(/(<main class="wrap article" id="article"[^>]*>)(<\/main>)/,
    `$1<header class="art-head"><p class="mag-date">${esc(a.date)} · ${esc(a.cat)}</p><h1 class="serif">${esc(a.title)}</h1><p class="lead">${esc(a.summary)}</p></header><div class="prose art-body">${body}</div>$2`);
  send(res, html, 200, a.draft ? 0 : 3600);
};
