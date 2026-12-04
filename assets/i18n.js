/* Ophir Club — traduction de l'interface (français → anglais).
   Le site est écrit en français ; quand l'anglais est choisi, les textes affichés sont remplacés
   à la volée grâce au dictionnaire ci-dessous (y compris les textes ajoutés après le chargement).
   Pour ajouter une traduction : ajouter une ligne « 'texte français': 'English text' ». */
(function () {
  let lang = 'fr';
  try { lang = localStorage.getItem('ophir-lang') === 'en' ? 'en' : 'fr'; } catch (e) { /* stockage indisponible */ }
  window.OPHIR_LANG = lang;
  window.OPHIR_LOCALE = lang === 'en' ? 'en-US' : 'fr-FR';
  document.documentElement.lang = lang;
  if (lang !== 'en') return;

  const D = {
    /* En-tête, menus */
    'Vendre avec nous': 'Sell with us', 'Pour les professionnels': 'For professionals', 'Agences et concessionnaires': 'Agencies and dealers',
    'Tarifs': 'Pricing', 'Solutions publicitaires': 'Advertising solutions', 'Devenir partenaire': 'Become a partner', 'Annuaire des agences': 'Agency directory',
    'Se connecter ou s’inscrire': 'Log in or sign up', 'Immobilier': 'Real estate', 'Types de biens': 'Property types', 'Villas': 'Villas',
    'Appartements': 'Apartments', 'Riads': 'Riads', 'Penthouses': 'Penthouses', 'Résidences de prestige': 'Prestige residences',
    'Automobiles': 'Cars', 'Marques': 'Brands', 'Catégories': 'Categories', 'SUV de luxe': 'Luxury SUVs', 'Berlines': 'Sedans',
    'Sportives': 'Sports cars', 'Voitures de collection': 'Classic cars', 'Agences': 'Agencies', 'Magazine': 'Magazine', 'Contact': 'Contact',
    'Découvrir': 'Discover', 'Newsletter hebdomadaire': 'Weekly newsletter', 'Le Magazine': 'The Magazine', 'Trouver une agence': 'Find an agency',
    'Acheter en toute sécurité': 'Buying safely', 'Aide et FAQ': 'Help & FAQ', 'À propos': 'About', 'Préférences': 'Preferences',
    'Langue': 'Language', 'Français': 'Français', 'English': 'English', 'Devise': 'Currency', 'Franc CFA (FCFA)': 'CFA franc (FCFA)',
    'Dirham (MAD)': 'Dirham (MAD)', 'Euro (€)': 'Euro (€)', 'Dollar ($)': 'Dollar ($)', 'Unité de surface': 'Area unit',
    'Mètres carrés (m²)': 'Square metres (m²)', 'Hectares (ha)': 'Hectares (ha)', 'Pieds carrés (ft²)': 'Square feet (ft²)', 'Acres (ac)': 'Acres (ac)',
    'Terminé': 'Done', '[Prix du bien]': '[Property price]', 'Se déconnecter': 'Log out', 'Se connecter': 'Log in', '← Retour à l’accueil': '← Back to home',
    'Ouvrir le menu': 'Open menu', 'Ophir Club, accueil': 'Ophir Club, home', 'Passer en mode sombre': 'Switch to dark mode',
    'Passer en mode clair': 'Switch to light mode', 'Changer de thème': 'Change theme', 'Menu': 'Menu', 'Fermer le menu': 'Close menu',
    'Compte et catégories': 'Account and categories', 'Informations': 'Information', 'Fermer': 'Close', 'Menu principal': 'Main menu',

    /* Accueil */
    'L’exception africaine, réunie en un seul lieu.': 'Africa’s finest, all in one place.',
    'Villas d’exception et voitures de prestige · Partout en Afrique': 'Exceptional villas and prestige cars · Across Africa',
    'Biens à la une': 'Featured properties', 'Bien précédent': 'Previous property', 'Bien suivant': 'Next property',
    'Piscine face à l’océan au coucher du soleil': 'Ocean-view pool at sunset', 'Villa contemporaine blanche avec piscine': 'White contemporary villa with pool',
    'Patio de riad avec bassin': 'Riad courtyard with pool', 'Villas, penthouses, domaines': 'Villas, penthouses, estates',
    'Sportives, SUV de prestige, collection': 'Sports cars, prestige SUVs, classics', 'À la une': 'Featured', 'Annonces d’exemple': 'Sample listings',
    'Vidéo': 'Video', 'Nouveau': 'New', 'Promoteur': 'Developer', 'Sauvegarder': 'Save', 'Tous les articles': 'All articles',
    'Les plus beaux biens, chaque semaine.': 'The finest properties, every week.',
    'Recevez notre sélection et les nouveautés du marché africain du luxe.': 'Get our selection and the latest from Africa’s luxury market.',
    'Adresse e-mail': 'Email address', 'vous@exemple.com': 'you@example.com', 'Vous ne trouvez pas votre réponse ?': 'Can’t find your answer?', 'Adresse e-mail du compte': 'Account email address', 'S’abonner à la newsletter': 'Subscribe to the newsletter', 'S’abonner': 'Subscribe',
    'Merci, vous êtes inscrit à la newsletter.': 'Thank you, you are subscribed to the newsletter.', 'Vous êtes déjà inscrit. Merci !': 'You are already subscribed. Thank you!',

    /* Pied de page */
    'OPHIR CLUB': 'OPHIR CLUB', 'FAQ': 'FAQ', 'Conditions': 'Terms', 'Vie privée': 'Privacy', 'CATÉGORIES': 'CATEGORIES', 'CATALOGUE': 'CATALOGUE',
    'Toutes les destinations': 'All destinations', 'Toutes les marques': 'All brands', 'Toutes les agences': 'All agencies', 'ENTREPRISES': 'BUSINESS',
    'RÉGLAGES': 'SETTINGS', 'Réseaux sociaux': 'Social media',

    /* Catalogue */
    'Immobilier de prestige': 'Prestige real estate', 'Automobiles de prestige': 'Prestige cars',
    'Villas, appartements, riads et penthouses d’exception, partout en Afrique.': 'Exceptional villas, apartments, riads and penthouses across Africa.',
    'SUV de luxe, berlines et sportives de prestige, proposées par des concessionnaires et des particuliers vérifiés.': 'Luxury SUVs, sedans and sports cars from verified dealers and private sellers.',
    'Lieu': 'Location', 'Ville, quartier, pays': 'City, neighbourhood, country', 'Type de bien': 'Property type', 'Tous les types': 'All types',
    'Tout prix': 'Any price', 'Budget': 'Budget', 'Tous les prix': 'All prices', 'Minimum': 'Minimum', 'Maximum': 'Maximum', 'Rechercher': 'Search',
    'Sans minimum': 'No minimum', 'Sans maximum': 'No maximum', 'Effacer le prix': 'Clear price', 'Fourchette de prix': 'Price range',
    'Prix minimum': 'Minimum price', 'Prix maximum': 'Maximum price', 'Supprimer le minimum': 'Remove minimum', 'Supprimer le maximum': 'Remove maximum',
    'Ex. 250 M, 1,5 Md ou 300 000 000': 'E.g. 250M, 1.5bn or 300,000,000', 'Marque': 'Brand', 'Toutes les marques': 'All brands', 'Catégorie': 'Category',
    'Toutes les catégories': 'All categories', 'Trier par': 'Sort by', 'Trier': 'Sort', 'Plus récents': 'Newest', 'Prix croissant': 'Price: low to high',
    'Prix décroissant': 'Price: high to low', 'Aucune annonce ne correspond.': 'No listings match.', 'Élargissez vos critères ou': 'Broaden your search or',
    'Effacer les filtres': 'Clear filters', 'Aucun bien disponible': 'No properties available', 'Aucune voiture disponible': 'No cars available',
    'Retirer ce filtre': 'Remove this filter',
    'Annonces d’exemple · les biens réels arriveront avec les premiers partenaires. Les prix convertis dans une autre devise sont indicatifs.': 'Sample listings · real properties will arrive with our first partners. Prices converted into another currency are indicative.',

    /* Titres d'annonces */
    'Villa face à l’océan': 'Oceanfront villa', 'Villa d’architecte': 'Architect-designed villa', 'Riad contemporain': 'Contemporary riad',
    'Villa sur l’océan': 'Villa on the ocean', 'Domaine au calme': 'Peaceful estate', 'Villa face à la mer': 'Sea-view villa', 'Villa de plage': 'Beach villa',
    'Penthouse sur le Nil': 'Penthouse on the Nile', 'Penthouse vue mer': 'Sea-view penthouse', 'Résidence avec jardin': 'Residence with garden',
    'Villa les pieds dans l’eau': 'Waterfront villa', 'Appartement de standing': 'Upscale apartment', 'Penthouse panoramique': 'Panoramic penthouse',
    'Appartement avec terrasse': 'Apartment with terrace', 'Appartement d’exception': 'Exceptional apartment',
    'Mercedes-Benz Classe S 580': 'Mercedes-Benz S-Class 580', 'Mercedes-Benz Classe E Coupé': 'Mercedes-Benz E-Class Coupé',

    /* Magazine */
    'Art de vivre': 'Lifestyle', 'Guide': 'Guide', 'Automobile': 'Automotive', 'Architecture': 'Architecture', 'Marché': 'Market',
    'Les plus belles villas face à l’océan, de l’Atlantique à l’océan Indien': 'The finest oceanfront villas, from the Atlantic to the Indian Ocean',
    'Toits-terrasses, piscines à débordement et architecture contemporaine : ce qui fait une grande villa de bord de mer aujourd’hui.': 'Roof terraces, infinity pools and contemporary architecture: what makes a great seaside villa today.',
    'Acheter depuis l’étranger : les étapes clés pour la diaspora': 'Buying from abroad: key steps for the diaspora',
    'Vérifier le titre, choisir un notaire, sécuriser le paiement : la méthode pour acheter sereinement à distance.': 'Checking the title, choosing a notary, securing payment: how to buy remotely with peace of mind.',
    'Berlines d’exception : celles qui font tourner les têtes': 'Exceptional sedans that turn heads',
    'Confort, discrétion et prestige : pourquoi la grande berline reste la voiture des décideurs.': 'Comfort, discretion and prestige: why the large sedan remains the car of decision-makers.',
    'Le riad, une tradition réinventée par les architectes d’aujourd’hui': 'The riad, a tradition reinvented by today’s architects',
    'Patio, bassin et lumière zénithale : comment le riad traditionnel inspire les maisons contemporaines.': 'Courtyard, pool and overhead light: how the traditional riad inspires contemporary homes.',
    'Investir dans l’immobilier de prestige : ce qu’il faut savoir': 'Investing in prestige real estate: what you need to know',
    'Emplacement, liquidité, frais et fiscalité : les questions à se poser avant d’investir.': 'Location, liquidity, costs and tax: the questions to ask before investing.',
    'Piscine à débordement face à la mer': 'Infinity pool facing the sea', 'Salon contemporain baigné de lumière': 'Light-filled contemporary living room',
    'Berline de luxe noire devant un immeuble': 'Black luxury sedan in front of a building', 'Appartement moderne avec cuisine ouverte': 'Modern apartment with open kitchen',
    '← Le Magazine': '← The Magazine', 'Par la rédaction Ophir Club': 'By the Ophir Club editorial team', 'À lire aussi': 'Read next',
    '← Retour au Magazine': '← Back to the Magazine', 'Cet article est introuvable.': 'This article could not be found.',

    /* Agences */
    'Annuaire': 'Directory', 'Agences et concessionnaires': 'Agencies and dealers', 'Ville': 'City', 'Nom': 'Name', 'Ville ou pays': 'City or country',
    'Nom de l’agence': 'Agency name', 'Ordre alphabétique': 'Alphabetical', 'Nombre d’annonces': 'Number of listings', 'Logo': 'Logo',
    '[Agence partenaire]': '[Partner agency]', '[Concessionnaire partenaire]': '[Partner dealer]', 'Voir le numéro': 'Show number', 'Message': 'Message',
    'Toutes les catégories ': 'All categories', 'Annuaire d’exemple · les fiches réelles arriveront avec les premiers partenaires.': 'Sample directory · real listings will arrive with our first partners.',

    /* Contact */
    'Parlons de votre projet.': 'Let’s talk about your project.',
    'Acheteur, agence ou concessionnaire : écrivez-nous, nous vous répondons sous 24 heures ouvrées.': 'Buyer, agency or dealer: write to us, we reply within one business day.',
    'Je suis acheteur': 'I’m a buyer', 'Je suis professionnel': 'I’m a professional', 'Merci, votre message est bien envoyé.': 'Thank you, your message has been sent.',
    'Un membre de l’équipe vous répond sous 24 heures ouvrées, par e-mail ou sur WhatsApp.': 'A team member will reply within one business day, by email or WhatsApp.',
    'Envoyer un autre message': 'Send another message', 'Nom complet': 'Full name', 'Téléphone ou WhatsApp': 'Phone or WhatsApp',
    'Agence ou entreprise': 'Agency or company', 'Sujet': 'Subject', 'Je cherche un bien immobilier': 'I’m looking for a property',
    'Je cherche une voiture': 'I’m looking for a car', 'Question sur une annonce': 'Question about a listing', 'Signaler un problème': 'Report a problem',
    'Autre demande': 'Other request', 'Publier mes annonces': 'Publish my listings', 'Tarifs et abonnements': 'Pricing and plans',
    'Devenir membre fondateur': 'Become a founding member', 'Partenariat ou presse': 'Partnership or press',
    'J’accepte qu’Ophir Club utilise ces informations pour répondre à ma demande (': 'I agree that Ophir Club may use this information to answer my request (',
    'vie privée': 'privacy', 'Envoyer le message': 'Send message', 'Écrivez-nous': 'Write to us', 'Acheteurs et questions générales': 'Buyers and general questions',
    'Agences, concessionnaires et partenariats': 'Agencies, dealers and partnerships', 'Appelez-nous': 'Call us', 'Écrire sur WhatsApp': 'Message on WhatsApp',
    'Notre adresse': 'Our address', 'Suivez-nous': 'Follow us', 'Formulaire de contact': 'Contact form', 'Vous êtes': 'You are', 'Prénom Nom': 'First and last name',
    'Nom de la société': 'Company name', 'Nos coordonnées': 'Our contact details',
    'Décrivez ce que vous recherchez : ville, budget, type de bien ou de véhicule…': 'Describe what you are looking for: city, budget, type of property or vehicle…',
    'Parlez-nous de votre agence : ville, nombre de biens, type de clientèle…': 'Tell us about your agency: city, number of properties, type of clients…',
    '[e-mail de contact]': '[contact email]', '[e-mail partenaires]': '[partners email]', '[numéro de téléphone]': '[phone number]',
    '[Jours et horaires d’ouverture]': '[Opening days and hours]', '[Adresse du siège]': '[Head office address]', '[Quartier, ville]': '[Area, city]',
    '[Pays]': '[Country]', '[Carte]': '[Map]', 'Ne pas remplir': 'Do not fill in',

    /* Connexion */
    'Bon retour': 'Welcome back', 'Rejoindre le club': 'Join the club',
    'Connectez-vous pour retrouver vos favoris et vos échanges avec les vendeurs.': 'Log in to find your saved items and your conversations with sellers.',
    'Créez votre compte en une minute pour sauvegarder des biens et contacter les vendeurs.': 'Create your account in a minute to save properties and contact sellers.',
    'Créer un compte': 'Create an account', 'Créer mon compte': 'Create my account', 'Continuer avec Google': 'Continue with Google',
    'Continuer avec un numéro de téléphone': 'Continue with a phone number', 'ou par e-mail': 'or with email', 'Acheteur': 'Buyer',
    'Agence immobilière': 'Real estate agency', 'Concessionnaire automobile': 'Car dealer', 'Vendeur particulier': 'Private seller',
    'Téléphone (WhatsApp de préférence)': 'Phone (WhatsApp preferred)',
    'Les vendeurs pourront vous rappeler. Vous pourrez aussi vous connecter avec ce numéro.': 'Sellers will be able to call you back. You can also log in with this number.',
    'Mot de passe': 'Password', 'Afficher': 'Show', 'Masquer': 'Hide', 'Rester connecté': 'Stay logged in', 'Mot de passe oublié ?': 'Forgot your password?',
    'En créant un compte, vous acceptez nos': 'By creating an account, you accept our', 'conditions d’utilisation': 'terms of use', 'et notre': 'and our',
    'politique de confidentialité': 'privacy policy', 'Vous êtes un professionnel ?': 'Are you a professional?', 'Découvrir nos offres': 'See our plans',
    'Un souci pour vous connecter ?': 'Trouble logging in?', 'Nous contacter': 'Contact us',
    'Enregistrez vos biens favoris, recevez les nouveautés et contactez directement les vendeurs.': 'Save your favourite properties, get the latest listings and contact sellers directly.',
    'Connexion ou inscription': 'Log in or sign up', 'Indicatif du pays': 'Country code', 'Rechercher un pays': 'Search for a country',
    '8 caractères minimum': '8 characters minimum', 'Aucun pays trouvé': 'No country found',

    /* Vendre */
    'Publier une annonce · choisissez votre profil': 'Publish a listing · choose your profile',
    'Vendez devant les acheteurs du monde entier.': 'Sell to buyers around the world.',
    'Diaspora, investisseurs étrangers, expatriés et fortunes locales, réunis sur une seule plateforme.': 'Diaspora, foreign investors, expatriates and local high-net-worth buyers, together on one platform.',
    'Agences immobilières : abonnement mensuel, annonces multiples, page agence dans l’annuaire.': 'Real estate agencies: monthly subscription, multiple listings, agency page in the directory.',
    'Concessionnaires : mêmes formules, avec fiches véhicules détaillées (marque, modèle, kilométrage, options).': 'Dealers: same plans, with detailed vehicle sheets (brand, model, mileage, options).',
    'Particuliers : une annonce à l’unité, idéale pour la diaspora qui vend un bien au pays.': 'Private sellers: one listing at a time, ideal for the diaspora selling a property back home.',
    'Maison contemporaine avec piscine et chaises longues': 'Contemporary house with pool and sun loungers',
    'Présentez votre marque': 'Showcase your brand', 'Une vitrine de prestige qui valorise votre agence autant que vos biens.': 'A prestige showcase that highlights your agency as much as your properties.',
    'Présentation soignée des annonces': 'Carefully presented listings', 'Photos HD et vidéos illimitées': 'Unlimited HD photos and videos',
    'Votre logo sur chaque annonce': 'Your logo on every listing', 'Promouvez vos annonces': 'Promote your listings',
    'Touchez les acheteurs là où ils sont : en Afrique, en Europe, en Amérique et dans le Golfe.': 'Reach buyers where they are: in Africa, Europe, the Americas and the Gulf.',
    'Annonces en français et en anglais': 'Listings in French and English', 'Relais sur nos réseaux et notre newsletter': 'Featured on our social media and newsletter',
    'Places en tête des résultats': 'Top spots in search results', 'Mesurez vos résultats': 'Measure your results',
    'Suivez les vues, les demandes et l’origine de vos acheteurs, annonce par annonce.': 'Track views, enquiries and where your buyers come from, listing by listing.',
    'Rapport sur les annonces et les contacts': 'Report on listings and contacts', 'Pays d’origine des acheteurs': 'Buyers’ countries of origin',
    'Vos annonces les plus performantes': 'Your best-performing listings',
    'Offre de lancement : 3 à 6 mois offerts aux 20 premières agences, dès 5 biens publiés. Badge « Membre fondateur » et réduction à vie. Aucune commission sur vos ventes.': 'Launch offer: 3 to 6 months free for the first 20 agencies, from 5 published properties. “Founding member” badge and a lifetime discount. No commission on your sales.',
    'Particulier': 'Private seller', 'FCFA / bien': 'FCFA / property', 'Une annonce, en ligne 3 mois': 'One listing, online for 3 months',
    'Photos et vidéo': 'Photos and video', 'Contacts par e-mail et WhatsApp': 'Contacts by email and WhatsApp', 'Essentiel': 'Essential',
    'FCFA / mois': 'FCFA / month', 'Jusqu’à 10 annonces': 'Up to 10 listings', 'Logo sur chaque annonce': 'Logo on every listing',
    'Prestige · le plus choisi': 'Prestige · most popular', 'Jusqu’à 30 annonces': 'Up to 30 listings', 'Page agence dans l’annuaire': 'Agency page in the directory',
    'Meilleur classement': 'Better ranking', 'Tableau de bord': 'Dashboard', 'Élite': 'Elite', 'Annonces illimitées': 'Unlimited listings',
    '2 biens épinglés en tête': '2 properties pinned at the top', 'Une vidéo relayée par mois': 'One video promoted per month', 'Rapport mensuel': 'Monthly report',
    'Options': 'Options', 'Annonce en tête des résultats': 'Listing at the top of results', '25 000 FCFA / sem.': '25,000 FCFA / week',
    'Bannière en page d’accueil': 'Home page banner', '100 000 FCFA / sem.': '100,000 FCFA / week', 'Newsletter acheteurs': 'Buyer newsletter',
    '30 000 FCFA': '30,000 FCFA', 'Tournage vidéo ou drone': 'Video or drone shoot', '150 000 – 300 000 FCFA': '150,000 – 300,000 FCFA',
    'Seuils d’admission': 'Admission thresholds', 'dès 150 M FCFA (≈ 230 000 €)': 'from 150M FCFA (≈ €230,000)', 'dès 50 M FCFA (≈ 76 000 €)': 'from 50M FCFA (≈ €76,000)',
    'Ils nous font confiance': 'They trust us', '[Logo partenaire]': '[Partner logo]',

    /* Pages d'information (menu) */
    'Ophir Club en un coup d’œil': 'Ophir Club at a glance', 'Conditions d’utilisation': 'Terms of use', 'Conditions d’achat': 'Terms of purchase',
    'Politique de confidentialité': 'Privacy policy', 'Demande de suppression des données': 'Data deletion request', 'Contactez-nous': 'Contact us',
    'Informations Ophir Club': 'Ophir Club information', 'Questions fréquentes': 'Frequently asked questions',

    /* Messages des formulaires */
    'Entrez une adresse e-mail valide.': 'Enter a valid email address.', 'Indiquez votre nom complet.': 'Enter your full name.',
    'Votre message est un peu court : précisez votre demande.': 'Your message is a bit short: please give more detail.',
    'Cochez la case d’accord pour que nous puissions vous répondre.': 'Tick the consent box so we can reply.', 'Cochez la case de confirmation.': 'Tick the confirmation box.',
    'L’envoi a échoué. Réessayez dans un instant.': 'Sending failed. Please try again in a moment.', 'Une erreur est survenue. Réessayez dans un instant.': 'Something went wrong. Please try again in a moment.',
    'Le site n’est pas encore relié à sa base de données. Réessayez bientôt.': 'The site is not connected to its database yet. Please try again soon.',
    'E-mail ou mot de passe incorrect.': 'Incorrect email or password.', 'Le mot de passe doit contenir au moins 8 caractères.': 'The password must be at least 8 characters long.',
    'Entrez d’abord votre adresse e-mail ci-dessus.': 'First enter your email address above.',
    'Si un compte existe pour cette adresse, vous allez recevoir un lien pour choisir un nouveau mot de passe.': 'If an account exists for this address, you will receive a link to choose a new password.',
    'La connexion avec Google n’est pas encore activée.': 'Google sign-in is not enabled yet.',
    'La connexion par numéro de téléphone arrive bientôt. Utilisez votre e-mail pour le moment.': 'Phone number sign-in is coming soon. Please use your email for now.',
    'Compte créé. Ouvrez l’e-mail de confirmation que nous venons de vous envoyer pour l’activer.': 'Account created. Open the confirmation email we just sent you to activate it.'
  };

  const COUNTRY = { 'Sénégal': 'Senegal', 'Côte d’Ivoire': 'Côte d’Ivoire', 'Maroc': 'Morocco', 'Nigeria': 'Nigeria', 'Kenya': 'Kenya', 'Afrique du Sud': 'South Africa', 'Égypte': 'Egypt', 'Tunisie': 'Tunisia', 'Tanzanie': 'Tanzania', 'Ghana': 'Ghana', 'Rwanda': 'Rwanda', 'Maurice': 'Mauritius' };
  const PLACE = { 'Le Cap': 'Cape Town', 'Le Caire': 'Cairo', 'Île Maurice': 'Mauritius', 'Grand Baie, Île Maurice': 'Grand Baie, Mauritius', 'Zamalek, Le Caire': 'Zamalek, Cairo', 'Clifton, Le Cap': 'Clifton, Cape Town' };
  const MONTH = { janv: 'Jan', févr: 'Feb', mars: 'Mar', avr: 'Apr', mai: 'May', juin: 'Jun', juil: 'Jul', août: 'Aug', sept: 'Sep', oct: 'Oct', nov: 'Nov', déc: 'Dec' };
  const tr1 = (t) => D[t] || PLACE[t] || COUNTRY[t];
  const amount = (s) => s.replace(/(\d+(?:,\d+)?) Md\b/g, '$1bn').replace(/(\d+(?:,\d+)?) M\b/g, '$1M').replace(/(\d+(?:,\d+)?) k\b/g, '$1k');

  const RULES = [
    [/^(\d+) biens? disponibles?$/, (m, n) => `${n} ${n === '1' ? 'property' : 'properties'} available`],
    [/^(\d+) voitures? disponibles?$/, (m, n) => `${n} ${n === '1' ? 'car' : 'cars'} available`],
    [/^(\d+) résultats?$/, (m, n) => `${n} ${n === '1' ? 'result' : 'results'}`],
    [/^(\d+) chambres · (.+)$/, (m, n, a) => `${n} bedrooms · ${a}`],
    [/^Prix indicatif\. Prix fixé par le vendeur : (.+)$/, (m, p) => `Indicative price. Seller’s price: ${p}`],
    [/^(Immobilier|Automobiles) · \[N\] annonces$/, (m, c) => `${tr1(c)} · [N] listings`],
    [/^Dès (.+)$/, (m, p) => `From ${amount(p)}`],
    [/^Jusqu’à (.+)$/, (m, p) => `Up to ${amount(p)}`],
    [/^(Français|English) · (.+)$/, (m, l, rest) => `English · ${rest}`],
    [/^(\d{1,2}) ([a-zéû]+)\.? (\d{4}) · (.+)$/, (m, d, mo, y, c) => `${MONTH[mo] || mo} ${d}, ${y} · ${tr1(c) || c}`],
    [/^([A-Z][a-z]{2} \d{2}, \d{4}) · (.+)$/, (m, d, c) => `${d} · ${tr1(c) || c}`],
    // « Titre · Lieu » (annonces) et « Lieu · Pays » (annuaire)
    [/^(.+?) · (.+)$/, (m, a, b) => (tr1(a) || tr1(b) || PLACE[b]) ? `${tr1(a) || a} · ${tr1(b) || PLACE[b] || b}` : null],
    // « Titre, Lieu » (textes alternatifs des photos)
    [/^(.+?), (.+)$/, (m, a, b) => (tr1(a) || PLACE[b]) ? `${tr1(a) || a}, ${PLACE[b] || b}` : null],
    [/^(.+ – .+ (FCFA|MAD|€|\$))$/, (m, p) => amount(p)]
  ];

  function translate(text) {
    const t = text.replace(/\s+/g, ' ').trim();
    if (!t || !/[A-Za-zÀ-ÿ]/.test(t)) return null;
    let out = tr1(t);
    if (!out) for (const [re, fn] of RULES) { const m = t.match(re); if (m) { out = fn(...m); if (out) break; } }
    if (!out || out === t) return null;
    const lead = text.match(/^\s*/)[0], trail = text.match(/\s*$/)[0];
    return lead + out + trail;
  }
  const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  const SKIP = 'script,style,[data-dd="country"] .dd-list';
  function walk(root) {
    if (root.nodeType === 3) { fixText(root); return; }
    if (root.nodeType !== 1 || root.closest(SKIP)) return;
    fixAttrs(root);
    root.querySelectorAll('*').forEach(fixAttrs);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) fixText(n);
  }
  function fixText(n) {
    if (!n.parentElement || n.parentElement.closest(SKIP)) return;
    const r = translate(n.nodeValue);
    if (r !== null && r !== n.nodeValue) n.nodeValue = r;
  }
  function fixAttrs(el) {
    if (el.closest(SKIP)) return;
    ATTRS.forEach((a) => { const v = el.getAttribute(a); if (v) { const r = translate(v); if (r !== null && r !== v) el.setAttribute(a, r); } });
  }

  function start() {
    document.title = translate(document.title) || document.title.replace('Immobilier de prestige', 'Prestige real estate').replace('Automobiles de prestige', 'Prestige cars');
    walk(document.body);
    new MutationObserver((list) => list.forEach((m) => {
      if (m.type === 'characterData') fixText(m.target);
      else if (m.type === 'attributes') fixAttrs(m.target);
      else m.addedNodes.forEach(walk);
    })).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });

    /* Pages longues encore rédigées uniquement en français */
    const FR_ONLY = ['a-propos', 'faq', 'conditions', 'conditions-achat', 'confidentialite', 'suppression-donnees', 'acheter-en-toute-securite', 'solutions-publicitaires', 'article'];
    if (FR_ONLY.includes(document.body.dataset.page)) {
      const main = document.querySelector('main');
      const note = document.createElement('p');
      note.className = 'lang-note';
      note.textContent = 'This page is currently available in French only.';
      const target = main.querySelector('.info-main, .article') || main;
      target.prepend(note);
    }
  }
  document.addEventListener('ophir:ready', () => setTimeout(start, 0));
})();
