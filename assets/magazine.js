/* Ophir Club — articles du Magazine (contenu de démonstration, rédigé par Ophir Club).
   Chaque article s'ouvre sur /article?a=<slug>. */
(function () {
  const U = (id, w) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w || 1200}&q=75`;

  window.OPHIR_MAG = [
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

  window.ophirMagDate = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString(window.OPHIR_LOCALE || 'fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }).replace('.', '');
  window.ophirMagImg = U;
})();

/* Grille du Magazine : un grand article à gauche, des articles côte à côte à droite */
window.ophirMagGrid = function (box, list) {
  const url = (a) => '/article?a=' + a.slug;
  const [lead, ...rest] = list;
  box.innerHTML = `
    <a class="mag-lead" href="${url(lead)}">
      <img src="${ophirMagImg(lead.img, 1600)}" alt="${lead.alt}" loading="lazy">
      <span class="mag-lead-text">
        <span class="mag-date">${ophirMagDate(lead.date)} · ${lead.cat}</span>
        <span class="mag-lead-title serif">${lead.title}</span>
        <span class="mag-lead-sum">${lead.summary}</span>
      </span>
    </a>
    <div class="mag-side">
      ${rest.map((a) => `
      <a class="mag-item" href="${url(a)}">
        <span class="pic"><img src="${ophirMagImg(a.img, 800)}" alt="${a.alt}" loading="lazy"></span>
        <span class="mag-date">${ophirMagDate(a.date)} · ${a.cat}</span>
        <span class="mag-title">${a.title}</span>
      </a>`).join('')}
    </div>`;
};
