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
  // L'euro est fixe (parité officielle) ; le dollar et le dirham sont à mettre à jour régulièrement.
  rates: { XOF: 1, EUR: 655.957, USD: 606.5, MAD: 60.65 },
  ratesUpdated: '2026-12-04',
  // Mentions de l'émetteur sur les factures : à compléter quand la société sera immatriculée.
  invoiceIssuer: { name: 'Ophir Club', legalForm: '', registration: '', taxId: '', address: '', country: '', email: 'contact@ophirclub.com', vatRate: 0, vatNote: 'TVA non applicable' }
};
