/* Ophir Club — synchronisation de la newsletter avec Brevo (liste BREVO_LIST_ID), utilisée par /api/alerts (chaque matin)
   et par /api/newsletter-sync (bouton de l'administration). rpc : appel des fonctions protégées par le secret des alertes. */
async function syncNewsletter(rpc, key) {
  const secret = process.env.ALERTS_SECRET;
  if (!key || !secret) return { error: 'Brevo non configuré' };
  /* Vérifie d'abord la clé et la liste, pour donner une erreur claire */
  const listCheck = Number(process.env.BREVO_LIST_ID);
  let info = null;
  if (listCheck) {
    try {
      const r = await fetch(`https://api.brevo.com/v3/contacts/lists/${listCheck}`, { headers: { 'api-key': key, accept: 'application/json' } });
      if (r.status === 401) return { error: 'Clé Brevo refusée : vérifiez la clé API dans Vercel.' };
      if (r.status === 404) return { error: `Liste Brevo n° ${listCheck} introuvable.` };
      if (r.ok) { const j = await r.json(); info = { name: j.name, total: j.uniqueSubscribers != null ? j.uniqueSubscribers : j.totalSubscribers }; }
    } catch (e) { return { error: 'Brevo ne répond pas pour le moment.' }; }
  } else return { error: 'Numéro de liste Brevo manquant.' };
  /* Abonnés à la newsletter : ajoutés à la liste Brevo (BREVO_LIST_ID), pour envoyer la newsletter depuis Brevo */
  let synced = 0;
  const listId = Number(process.env.BREVO_LIST_ID);
  if (listId) {
    try {
      const subs = await rpc('newsletter_to_sync', { secret: secret });
      const done = [];
      for (const sub of subs || []) {
        const r = await fetch('https://api.brevo.com/v3/contacts', {
          method: 'POST',
          headers: { 'api-key': key, 'Content-Type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({ email: sub.email, listIds: [listId], updateEnabled: true, emailBlacklisted: false })
        });
        if (r.ok) done.push(sub.id);
      }
      if (done.length) await rpc('newsletter_mark_synced', { secret: secret, ids: done });
      synced = done.length;
    } catch (e) { /* on réessaiera demain */ }
  }
  /* Désinscriptions, dans les deux sens */
  let removed = 0, unsubscribed = 0;
  if (listId) {
    const H = { 'api-key': key, 'Content-Type': 'application/json', accept: 'application/json' };
    /* Retirés depuis l'administration du site : retirés aussi de la liste Brevo, puis supprimés du site */
    try {
      const gone = await rpc('newsletter_to_remove', { secret: secret }) || [];
      if (gone.length) {
        const r = await fetch(`https://api.brevo.com/v3/contacts/lists/${listId}/contacts/remove`, { method: 'POST', headers: H, body: JSON.stringify({ emails: gone.map((g) => g.email) }) });
        /* 400 : adresses déjà absentes de la liste, le retrait est donc acquis */
        if (r.ok || r.status === 400) { await rpc('newsletter_purge', { secret: secret, ids: gone.map((g) => g.id) }); removed = gone.length; }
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
      if (out.length) unsubscribed = await rpc('newsletter_unsubscribed', { secret: secret, emails: out }) || 0;
    } catch (e) { /* on réessaiera demain */ }
  }
  return { list: listId || null, listName: info && info.name, listTotal: info && info.total, synced, removed, unsubscribed };
}
module.exports = { syncNewsletter };
