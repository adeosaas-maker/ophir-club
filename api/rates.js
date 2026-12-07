/* Ophir Club — taux de change du jour (valeur d'une unité de chaque devise en FCFA), mis en cache 12 h par Vercel.
   Source : open.er-api.com (gratuit, sans clé). L'euro reste à sa parité fixe avec le franc CFA. */
const CODES = ['AED', 'AUD', 'BRL', 'CAD', 'CHF', 'CZK', 'DKK', 'EUR', 'GBP', 'HKD', 'HUF', 'INR', 'JPY', 'KRW', 'MAD', 'MXN', 'MYR', 'NOK', 'NZD', 'PLN', 'RUB', 'SAR', 'SEK', 'SGD', 'TRY', 'USD', 'XOF', 'ZAR'];
module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  try {
    const r = await fetch('https://open.er-api.com/v6/latest/USD');
    const j = await r.json();
    const xof = j && j.rates && j.rates.XOF;
    if (!xof) throw new Error('taux indisponibles');
    const rates = {};
    CODES.forEach((c) => { if (j.rates[c]) rates[c] = +(xof / j.rates[c]).toPrecision(7); });
    rates.XOF = 1; rates.EUR = 655.957;
    res.setHeader('Cache-Control', 'public, s-maxage=43200, stale-while-revalidate=86400');
    res.end(JSON.stringify({ rates, updated: j.time_last_update_utc || null }));
  } catch (e) {
    res.statusCode = 503;
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ error: 'indisponible' }));
  }
};
