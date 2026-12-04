/*
  Configuration publique d'Ophir Club.
  La clé Supabase « publishable » (ou « anon ») est faite pour être visible dans le navigateur :
  la sécurité des données repose sur les règles RLS définies dans supabase/migrations.
  Ne mettez JAMAIS ici la clé « service_role » / « secret ».
*/
window.OPHIR_CONFIG = {
  supabaseUrl: '',   // ex. https://xxxxxxxx.supabase.co
  supabaseKey: '',   // ex. sb_publishable_...
  contact: {
    email: '',       // ex. contact@ophirclub.com
    partnersEmail: '',
    phone: '',       // ex. +221 77 000 00 00
    whatsapp: '',    // ex. 221770000000 (sans + ni espaces)
    address: '',     // ex. Rue X, Almadies<br>Dakar, Sénégal
    hours: ''        // ex. Lun – ven · 9 h – 18 h
  },
  social: { instagram: '', linkedin: '', facebook: '', tiktok: '', youtube: '' }
};
