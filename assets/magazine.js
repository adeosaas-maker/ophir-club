/* Ophir Club — articles du Magazine. Chaque article s'ouvre sur /article?a=<slug>.
   Champs : slug, cat, date (AAAA-MM-JJ), title, summary, img (identifiant Unsplash ou adresse complète d'une photo libre de droits),
   alt, credit (auteur et licence de la photo), body (paragraphes et { h: 'intertitre' }), sources ([{ title, url }]).
   draft: true → brouillon : absent du site, visible seulement avec ?apercu=1 pour relecture avant publication. */
(function () {
  const U = (id, w) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w || 1200}&q=75`;

  const ALL = [
    {
      slug: 'acheter-une-villa-a-dakar-depuis-l-etranger',
      draft: true,
      cat: 'Guide',
      date: '2026-12-07',
      title: 'Acheter une villa à Dakar depuis l’étranger : les étapes et les frais en 2026',
      summary: 'Titre foncier, notaire, droits d’enregistrement : ce qu’il faut savoir avant d’acheter aux Almadies, à Ngor ou à Fann quand on vit hors du Sénégal.',
      img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0d/Pointe_des_Almadies_-_Senegal.jpg/1920px-Pointe_des_Almadies_-_Senegal.jpg',
      alt: 'La pointe des Almadies, à Dakar, face à l’océan Atlantique',
      credit: 'Pointe des Almadies, Dakar. Photo : Jeff Attaway, licence CC BY 2.0, via Wikimedia Commons.',
      body: [
        'Les Almadies, Ngor, Fann ou le Plateau attirent chaque année des acheteurs de la diaspora et des investisseurs étrangers. Bonne nouvelle : au Sénégal, un étranger peut acheter les mêmes biens résidentiels qu’un Sénégalais (appartement, villa, terrain), sans visa particulier ni obligation de résidence. La condition décisive n’est pas la nationalité de l’acheteur, mais le titre attaché au bien.',
        { h: 'Le titre foncier, la seule vraie garantie' },
        'Encadré par la loi n° 2011-07 du 30 mars 2011 sur la propriété foncière, le titre foncier est le seul titre de propriété définitif et inattaquable au Sénégal. Il peut être vendu, transmis et hypothéqué.',
        'D’autres documents circulent sur le marché et ne donnent pas la pleine propriété. Le bail emphytéotique, souvent appelé simplement « bail », permet d’occuper un terrain de l’État pour une longue durée, généralement de 18 à 99 ans. La délibération municipale n’accorde qu’un droit d’usage sur une parcelle du domaine national. Une arnaque fréquente consiste justement à présenter une délibération ou une lettre d’attribution comme s’il s’agissait d’une propriété : n’engagez aucune somme avant d’avoir vu le titre foncier.',
        { h: 'Le notaire, une étape obligatoire' },
        'Toute vente d’un bien doté d’un titre foncier se fait devant notaire, pour les Sénégalais comme pour les étrangers. Choisissez vous-même votre notaire, plutôt que celui proposé par le vendeur. Il vérifie que le vendeur est bien le propriétaire inscrit, que le bien est libre de toute hypothèque ou litige, rédige l’acte, puis fait inscrire votre nom au livre foncier.',
        'Pour un achat à distance, demandez que le prix transite par la comptabilité du notaire et ne soit versé au vendeur qu’une fois votre droit inscrit. Ne payez jamais en espèces ni sur un compte personnel communiqué par message.',
        { h: 'Les frais à prévoir en plus du prix' },
        'Pour un bien déjà immatriculé, les droits d’enregistrement représentent environ 5 % de la valeur du bien, auxquels s’ajoutent environ 1 % de formalités foncières et les honoraires du notaire, calculés selon un barème dégressif (d’environ 4,5 % à 1 % selon les tranches). Au total, les coûts d’acquisition d’un bien ancien avec un titre foncier en règle se situent le plus souvent entre 8 et 12 % du prix.',
        'Le régime est différent pour un logement neuf vendu par un promoteur, qui peut être soumis à la TVA : faites chiffrer l’ensemble des frais par votre notaire avant de signer.',
        { h: 'Combien de temps compter ?' },
        'Une fois l’acte signé et les droits payés, l’inscription au livre foncier prend en général de quelques semaines à quelques mois. Gardez une copie de chaque document et demandez au notaire l’état des droits à jour, qui confirme que le bien est bien à votre nom.',
        { h: 'Les vérifications sur place' },
        'Le titre foncier ne dispense pas des règles d’urbanisme : vérifiez le permis de construire et la conformité de la villa, surtout si elle a été agrandie. En bord de mer, renseignez-vous sur les restrictions liées au littoral. Si vous ne pouvez pas vous déplacer, faites visiter le bien par un proche ou un professionnel de confiance, et faites contrôler les limites du terrain par un géomètre agréé.',
        { h: 'Sur Ophir Club' },
        'Sur chaque annonce immobilière, la situation juridique indiquée par le vendeur (titre foncier, bail, délibération) apparaît dans les caractéristiques, et l’encadré « Acheter depuis l’étranger » rappelle les étapes essentielles. Ces informations sont déclarées par le vendeur : demandez toujours une copie du titre et faites-la vérifier par votre notaire.',
        'Cet article donne des repères généraux, à jour en décembre 2026. Il ne remplace pas le conseil d’un notaire ou d’un avocat, qui reste indispensable avant tout engagement.'
      ],
      sources: [
        { title: 'Investir dans l’immobilier au Sénégal : prix, rendements et cadre légal (Les Afriques, septembre 2026)', url: 'https://lesafriques.com/2026/09/investir-dans-limmobilier-au-senegal-prix-rendements-et-cadre-legal-2026/' },
        { title: 'Les titres de propriété au Sénégal (Au Sénégal)', url: 'https://www.au-senegal.com/les-titres-de-propriete-au-senegal,13788.html?lang=fr' },
        { title: 'Foreigners’ property rights in Senegal (The Africanvestor, 2026)', url: 'https://theafricanvestor.com/blogs/news/senegal-foreigner-rights' },
        { title: 'Buying a property in Senegal (Expat.com)', url: 'https://www.expat.com/en/guide/africa/senegal/12214-accommodation-in-dakar.html' },
        { title: 'Fiscalité immobilière au Sénégal pour les Français (Cyril Jarnias)', url: 'https://www.cyriljarnias.com/immobilier-international/investir-immobilier-senegal/fiscalite-immobiliere-au-senegal-pour-les-francais/' },
        { title: 'Achat immobilier à Dakar pour la diaspora : procédure, frais, pièges (Kolonell, juin 2026)', url: 'https://kolonell.com/fr/blog/achat-immobilier-dakar-diaspora-guide-procedure-2026' },
        { title: 'Sécurité foncière au Sénégal : le guide pour éviter les pièges (Seneweb)', url: 'https://www.seneweb.com/en/news/Contribution/land-tenure-security-in-senegal-the-complete-guide-to-avoid-the-pitfalls-by-marieme-diagne-ndiaye_n_491919.html' },
        { title: 'What foreigners can buy in Dakar (The Africanvestor, 2026)', url: 'https://theafricanvestor.com/blogs/news/dakar-foreigner' }
      ]
    },
    {
      slug: 'villas-face-a-l-ocean',
      cat: 'Art de vivre',
      date: '2026-12-02',
      title: 'Les plus belles villas face à l’océan, de l’Atlantique à l’océan Indien',
      summary: 'Toits-terrasses, piscines à débordement et architecture contemporaine : ce qui fait une grande villa de bord de mer aujourd’hui.',
      img: '1543489822-c49534f3271f',
      alt: 'Piscine à débordement face à la mer',
      body: [
        'Du littoral atlantique aux îles de l’océan Indien, l’Afrique offre certains des plus beaux rivages du monde. Les villas qui les bordent ont un point commun : elles s’effacent derrière le paysage.',
        { h: 'La vue avant tout' },
        'Les architectes privilégient de grandes baies vitrées, des volumes ouverts et des terrasses en continuité avec le salon. La piscine à débordement prolonge la ligne d’horizon et devient le cœur de la maison.',
        { h: 'Des matériaux pensés pour la mer' },
        'Pierre locale, bois traités, enduits à la chaux : les matériaux sont choisis pour résister au sel, au vent et au soleil, tout en gardant la maison fraîche sans dépendre entièrement de la climatisation.',
        { h: 'Ce qu’il faut vérifier avant d’acheter' },
        'Une villa en bord de mer demande des vérifications particulières : distance réglementaire au rivage, protection contre l’érosion, état des fondations et coût d’entretien annuel. Faites-vous accompagner par un professionnel local avant tout engagement.'
      ]
    },
    {
      slug: 'acheter-depuis-l-etranger',
      cat: 'Guide',
      date: '2026-11-28',
      title: 'Acheter depuis l’étranger : les étapes clés pour la diaspora',
      summary: 'Vérifier le titre, choisir un notaire, sécuriser le paiement : la méthode pour acheter sereinement à distance.',
      img: '1757924461488-ef9ad0670978',
      alt: 'Salon contemporain baigné de lumière',
      body: [
        'Acheter un bien sur le continent quand on vit à Paris, Londres ou Montréal est devenu courant. C’est aussi l’achat où la prudence compte le plus, car on ne peut pas tout voir soi-même.',
        { h: '1. Définir son projet' },
        'Résidence pour les vacances, retour au pays ou investissement locatif : la réponse change la ville, le type de bien et le budget à prévoir, frais d’acquisition compris.',
        { h: '2. Vérifier le titre de propriété' },
        'C’est l’étape essentielle. Demandez une copie du titre et faites-la vérifier auprès du service officiel du pays, avec un état des droits qui montre les éventuelles hypothèques ou litiges.',
        { h: '3. S’entourer de professionnels' },
        'Un notaire ou un avocat local sécurise l’acte et le paiement. Un proche ou un professionnel de confiance peut visiter le bien pour vous, en vidéo si besoin.',
        { h: '4. Payer par un circuit sûr' },
        'Ne versez jamais d’acompte avant d’avoir vu le bien et ses documents. Passez par le compte du notaire et conservez les justificatifs de transfert de vos fonds.',
        'Retrouvez tous nos conseils sur la page Acheter en toute sécurité.'
      ]
    },
    {
      slug: 'berlines-d-exception',
      cat: 'Automobile',
      date: '2026-11-25',
      title: 'Berlines d’exception : celles qui font tourner les têtes',
      summary: 'Confort, discrétion et prestige : pourquoi la grande berline reste la voiture des décideurs.',
      img: '1522255272218-7ac5249be344',
      alt: 'Berline de luxe noire devant un immeuble',
      body: [
        'Face à la vague des SUV, la grande berline n’a rien perdu de son prestige. Elle reste la voiture des chefs d’entreprise, des diplomates et de ceux qui aiment voyager à l’arrière.',
        { h: 'Le confort avant la puissance' },
        'Suspension pilotée, sièges massants, insonorisation poussée : ces voitures sont pensées pour les longs trajets comme pour les embouteillages des grandes villes.',
        { h: 'Bien acheter d’occasion' },
        'Sur une berline de luxe, l’historique d’entretien compte autant que le kilométrage. Vérifiez la carte grise, le numéro de châssis et, pour un véhicule importé, les documents de dédouanement.'
      ]
    },
    {
      slug: 'le-riad-reinvente',
      cat: 'Architecture',
      date: '2026-11-20',
      title: 'Le riad, une tradition réinventée par les architectes d’aujourd’hui',
      summary: 'Patio, bassin et lumière zénithale : comment le riad traditionnel inspire les maisons contemporaines.',
      img: '1750859464437-b66433efd869',
      alt: 'Patio de riad avec bassin',
      body: [
        'Le riad est né d’une idée simple : une maison tournée vers l’intérieur, organisée autour d’un patio planté. Des siècles plus tard, cette idée inspire toujours les architectes.',
        { h: 'Un microclimat au cœur de la maison' },
        'Le patio, souvent agrémenté d’un bassin, rafraîchit naturellement les pièces qui l’entourent. Une leçon de confort que les maisons contemporaines redécouvrent.',
        { h: 'Tradition et confort moderne' },
        'Les riads rénovés conservent zellige, tadelakt et bois sculpté, tout en ajoutant piscine, toit-terrasse aménagé et équipements actuels.'
      ]
    },
    {
      slug: 'investir-dans-le-prestige',
      cat: 'Marché',
      date: '2026-11-14',
      title: 'Investir dans l’immobilier de prestige : ce qu’il faut savoir',
      summary: 'Emplacement, liquidité, frais et fiscalité : les questions à se poser avant d’investir.',
      img: '1741764014072-68953e93cd48',
      alt: 'Appartement moderne avec cuisine ouverte',
      body: [
        'L’immobilier haut de gamme attire de plus en plus d’investisseurs sur le continent. Comme tout investissement, il demande de bien comprendre le marché avant de se lancer.',
        { h: 'L’emplacement, toujours' },
        'Dans le haut de gamme, quelques quartiers concentrent la demande. Un bien bien situé se revend ou se loue plus facilement qu’un bien exceptionnel mal placé.',
        { h: 'Penser à la revente dès l’achat' },
        'Le marché du luxe est plus étroit : il peut falloir du temps pour trouver un acheteur. Prévoyez un horizon d’investissement long.',
        { h: 'Frais et fiscalité' },
        'Droits d’enregistrement, honoraires, impôts locaux, fiscalité des loyers et de la plus-value : les règles varient d’un pays à l’autre. Faites-vous conseiller avant d’acheter.'
      ]
    }
  ];

  window.OPHIR_MAG_ALL = ALL;
  window.OPHIR_MAG = ALL.filter((a) => !a.draft).sort((a, b) => b.date.localeCompare(a.date));

  window.ophirMagDate = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString(window.OPHIR_LOCALE || 'fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }).replace('.', '');
  window.ophirMagImg = (img, w) => (/^https?:\/\//.test(img) ? img : U(img, w));
})();

/* Grille du Magazine : un grand article à gauche, des articles côte à côte à droite */
window.ophirMagGrid = function (box, list) {
  const url = (a) => '/article?a=' + a.slug;
  const [lead, ...rest] = list;
  box.innerHTML = `
    <a class="mag-lead" href="${url(lead)}">
      <img src="${ophirMagImg(lead.img, 1600)}" alt="${lead.alt}" loading="lazy">
      <span class="mag-lead-text">
        <span class="mag-lead-title serif">${lead.title}</span>
        <span class="mag-date">${lead.cat} · ${ophirMagDate(lead.date)}</span>
        <span class="mag-lead-sum">${lead.summary}</span>
      </span>
    </a>
    <div class="mag-side">
      ${rest.map((a) => `
      <a class="mag-item" href="${url(a)}">
        <span class="pic"><img src="${ophirMagImg(a.img, 800)}" alt="${a.alt}" loading="lazy"></span>
        <span class="mag-title">${a.title}</span>
        <span class="mag-date">${a.cat} · ${ophirMagDate(a.date)}</span>
      </a>`).join('')}
    </div>`;
};
