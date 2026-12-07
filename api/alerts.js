/* Ophir Club — envoi quotidien des alertes acheteurs (déclenché par Vercel Cron).
   Variables d'environnement (Vercel) : CRON_SECRET, ALERTS_SECRET (son empreinte est dans la base), BREVO_API_KEY,
   BREVO_LIST_ID (liste Brevo des abonnés à la newsletter, synchronisée au même passage).
   Sans clé Brevo, rien n'est envoyé et les alertes restent en attente pour le prochain passage. */
const SUPABASE_URL = 'https://apluidqufaadstaenhhz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_30AHN-ln4AtIBq7QtRRIFQ_bC7BXk9D';
const SITE = 'https://ophirclub.com';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CUR = { XOF: 'FCFA', EUR: '€', USD: '$', MAD: 'MAD' };
const price = (l) => `${Number(l.amount).toLocaleString('fr-FR').replace(/ /g, ' ')} ${CUR[l.cur] || l.cur}`;

async function rpc(name, args) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args)
  });
  if (!r.ok) throw new Error(`${name} ${r.status}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

function email(a) {
  const items = a.listings.map((l) => `
    <tr><td style="padding:0 0 22px">
      <a href="${SITE}/annonce?id=${encodeURIComponent(l.id)}" style="color:#111;text-decoration:none">
        ${l.image ? `<img src="${esc(l.image)}" alt="" width="520" style="display:block;width:100%;max-width:520px;height:auto;border:0">` : ''}
        <p style="margin:12px 0 2px;font:500 17px Arial,sans-serif">${esc(price(l))}</p>
        <p style="margin:0;font:15px Arial,sans-serif;color:#555">${esc(l.title)} · ${esc(l.place)}, ${esc(l.country)}</p>
      </a></td></tr>`).join('');
  return `<!doctype html><html><body style="margin:0;background:#f7f6f3">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
  <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;padding:32px 20px">
    <tr><td style="padding:0 0 8px;font:700 22px Georgia,serif;letter-spacing:.06em">OPHIR CLUB</td></tr>
    <tr><td style="padding:0 0 24px;font:15px Arial,sans-serif;color:#333">Bonjour${a.full_name ? ' ' + esc(a.full_name.split(' ')[0]) : ''},<br>
      ${a.listings.length > 1 ? 'De nouvelles annonces correspondent' : 'Une nouvelle annonce correspond'} à votre alerte « ${esc(a.label)} ».</td></tr>
    ${items}
    <tr><td style="padding:12px 0 0;font:12px Arial,sans-serif;color:#888">Vous recevez cet e-mail car vous avez créé une alerte sur ophirclub.com.
      <a href="${SITE}/alertes?stop=${a.token}" style="color:#888">Supprimer cette alerte</a> · <a href="${SITE}/compte#alertes" style="color:#888">Gérer mes alertes</a></td></tr>
  </table></td></tr></table></body></html>`;
}

/* Clé Brevo : le nom attendu est BREVO_API_KEY (BREVO_API_KE est aussi accepté) */
const BREVO_KEY = () => process.env.BREVO_API_KEY || process.env.BREVO_API_KE || '';

module.exports = async (req, res) => {
  const auth = req.headers.authorization || '';
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) { res.statusCode = 401; return res.end('Non autorisé'); }
  if (!process.env.ALERTS_SECRET) { res.statusCode = 200; return res.end('Alertes non configurées'); }
  /* Durées de conservation de la politique de confidentialité : journaux anti-abus */
  try { await rpc('purge_old_logs', { secret: process.env.ALERTS_SECRET }); } catch (e) { /* on continue avec les alertes */ }
  if (!BREVO_KEY()) { res.statusCode = 200; return res.end('Alertes en attente : clé Brevo manquante'); }
  /* Abonnés à la newsletter : ajoutés à la liste Brevo (BREVO_LIST_ID), pour envoyer la newsletter depuis Brevo */
  let synced = 0;
  const listId = Number(process.env.BREVO_LIST_ID);
  if (listId) {
    try {
      const subs = await rpc('newsletter_to_sync', { secret: process.env.ALERTS_SECRET });
      const done = [];
      for (const sub of subs || []) {
        const r = await fetch('https://api.brevo.com/v3/contacts', {
          method: 'POST',
          headers: { 'api-key': BREVO_KEY(), 'Content-Type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ email: sub.email, listIds: [listId], updateEnabled: true, emailBlacklisted: false })
        });
        if (r.ok) done.push(sub.id);
      }
      if (done.length) await rpc('newsletter_mark_synced', { secret: process.env.ALERTS_SECRET, ids: done });
      synced = done.length;
    } catch (e) { /* on réessaiera demain */ }
  }
  /* Désinscriptions, dans les deux sens */
  let removed = 0, unsubscribed = 0;
  if (listId) {
    const H = { 'api-key': BREVO_KEY(), 'Content-Type': 'application/json', accept: 'application/json' };
    /* Retirés depuis l'administration du site : retirés aussi de la liste Brevo, puis supprimés du site */
    try {
      const gone = await rpc('newsletter_to_remove', { secret: process.env.ALERTS_SECRET }) || [];
      if (gone.length) {
        const r = await fetch(`https://api.brevo.com/v3/contacts/lists/${listId}/contacts/remove`, { method: 'POST', headers: H, body: JSON.stringify({ emails: gone.map((g) => g.email) }) });
        /* 400 : adresses déjà absentes de la liste, le retrait est donc acquis */
        if (r.ok || r.status === 400) { await rpc('newsletter_purge', { secret: process.env.ALERTS_SECRET, ids: gone.map((g) => g.id) }); removed = gone.length; }
      }
    } catch (e) { /* on réessaiera demain */ }
    /* Désinscrits côté Brevo (lien de désinscription d'une newsletter, ou retirés de la liste) : supprimés du site */
    try {
      const since = new Date(Date.now() - 3 * 864e5).toISOString();
      const out = [];
      for (let offset = 0; offset < 20000; offset += 1000) {
        const r = await fetch(`https://api.brevo.com/v3/contacts?limit=1000&offset=${offset}&modifiedSince=${encodeURIComponent(since)}`, { headers: H });
        if (!r.ok) break;
        const j = await r.json();
        const list = j.contacts || [];
        list.forEach((c) => { if (c.email && (c.emailBlacklisted || !(c.listIds || []).includes(listId))) out.push(c.email); });
        if (list.length < 1000) break;
      }
      if (out.length) unsubscribed = await rpc('newsletter_unsubscribed', { secret: process.env.ALERTS_SECRET, emails: out }) || 0;
    } catch (e) { /* on réessaiera demain */ }
  }
  const due = await rpc('alerts_due', { secret: process.env.ALERTS_SECRET });
  const sent = [];
  for (const a of due || []) {
    const r = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': BREVO_KEY(), 'Content-Type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender: { name: 'Ophir Club', email: 'no-reply@ophirclub.com' },
        to: [{ email: a.email }],
        subject: a.listings.length > 1 ? `${a.listings.length} nouvelles annonces pour votre alerte` : 'Une nouvelle annonce pour votre alerte',
        htmlContent: email(a),
        headers: { 'List-Unsubscribe': `<${SITE}/alertes?stop=${a.token}>` }
      })
    });
    if (r.ok) sent.push(a.id);
  }
  if (sent.length) await rpc('alerts_mark_sent', { secret: process.env.ALERTS_SECRET, ids: sent });
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ alerts: (due || []).length, sent: sent.length, newsletter_synced: synced, newsletter_removed: removed, newsletter_unsubscribed: unsubscribed }));
};
