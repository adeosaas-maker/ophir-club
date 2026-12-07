/* Ophir Club — « Synchroniser avec Brevo maintenant » (administration, onglet Newsletter).
   Réservé aux administrateurs : le jeton de connexion Supabase est vérifié avant toute action. */
const { syncNewsletter } = require('./_brevo');
const SUPABASE_URL = 'https://apluidqufaadstaenhhz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_30AHN-ln4AtIBq7QtRRIFQ_bC7BXk9D';

async function rpc(name, args, token) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token || SUPABASE_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args || {})
  });
  if (!r.ok) throw new Error(`${name} ${r.status}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  const send = (code, obj) => { res.statusCode = code; res.end(JSON.stringify(obj)); };
  if (req.method !== 'POST') return send(405, { error: 'Méthode non autorisée' });
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return send(401, { error: 'Connexion requise' });
  let acc = null;
  try { acc = await rpc('my_account', {}, token); } catch (e) { return send(401, { error: 'Connexion requise' }); }
  if (!acc || !acc.admin) return send(403, { error: 'Accès réservé à l’administration' });
  const key = process.env.BREVO_API_KEY || process.env.BREVO_API_KE || '';
  const out = await syncNewsletter((n, a) => rpc(n, a), key);
  send(out.error ? 502 : 200, out);
};
