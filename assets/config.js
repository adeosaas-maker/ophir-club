/*
  Configuration publique d'Ophir Club.
  La clé Supabase « publishable » (ou « anon ») est faite pour être visible dans le navigateur :
  la sécurité des données repose sur les règles RLS définies dans supabase/migrations.
  Ne mettez JAMAIS ici la clé « service_role » / « secret ».
*/
window.OPHIR_CONFIG = {
  supabaseUrl: 'https://apluidqufaadstaenhhz.supabase.co',
  supabaseKey: 'sb_publishable_30AHN-ln4AtIBq7QtRRIFQ_bC7BXk9D',   // clé publique : protégée par les règles RLS
  // Vérification anti-robots Cloudflare Turnstile : clé « site » (publique). Vide = désactivée.
  // La clé « secrète » se colle uniquement dans Supabase (Authentication → Attack Protection), jamais ici.
  turnstileSiteKey: '0x4AAAAAAGhaQOFuM4u12mwu',
  contact: {
    email: 'contact@ophirclub.com',
    partnersEmail: 'partenaires@ophirclub.com',
    phone: '',       // ex. +221 77 000 00 00
    whatsapp: '',    // ex. 221770000000 (sans + ni espaces)
    address: '',     // ex. Rue X, Almadies<br>Dakar, Sénégal
    hours: ''        // ex. Lun – ven · 9 h – 18 h
  },
  social: { instagram: '', linkedin: '', facebook: '', tiktok: '', youtube: '' },
  // Taux de conversion : combien de francs CFA pour 1 unité de chaque devise.
  // Valeurs de secours : le site les remplace chaque jour par les taux du marché (/api/rates). L'euro est fixe (parité officielle).
  rates: { AED: 165.012, AUD: 398.883, BRL: 106.723, CAD: 425.886, CHF: 710.912, CZK: 26.902, DKK: 87.6368, EUR: 655.957, GBP: 786.197, HKD: 77.3544, HUF: 1.7757, INR: 6.50931, JPY: 3.7701, KRW: 0.459494, MAD: 59.6954, MXN: 30.6551, MYR: 144.819, NOK: 61.0499, NZD: 326.034, PLN: 147.525, RUB: 7.31704, SAR: 161.601, SEK: 58.3995, SGD: 467.867, TRY: 11.8896, USD: 606.006, XOF: 1, ZAR: 34.8109 },
  ratesUpdated: '2026-12-06',
  // Mentions de l'émetteur sur les factures : à compléter quand la société sera immatriculée.
  invoiceIssuer: { name: 'Ophir Club', legalForm: '', registration: '', taxId: '', address: '', country: '', email: 'contact@ophirclub.com', vatRate: 0, vatNote: 'TVA non applicable' }
};
