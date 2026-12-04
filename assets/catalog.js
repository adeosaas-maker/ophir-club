/* Ophir Club — catalogue d'exemple (en attendant les annonces réelles des partenaires).
   amount + cur : prix fixé par le vendeur, dans sa devise. area en m². */
(function () {
  const U = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=900&q=75`;

  window.OPHIR_CATALOG = {
    immobilier: [
      { id: 'i1', title: 'Villa face à l’océan', place: 'Almadies, Dakar', country: 'Sénégal', dest: 'dakar', type: 'Villas', amount: 850000000, cur: 'XOF', beds: 6, area: 650, badges: ['Vidéo', 'Nouveau'], img: U('1758192838598-a1de4da5dcaf'), added: 16 },
      { id: 'i2', title: 'Villa d’architecte', place: 'Ikoyi, Lagos', country: 'Nigeria', dest: 'lagos', type: 'Villas', amount: 2400000, cur: 'USD', beds: 5, area: 480, badges: ['Vidéo'], img: U('1512917774080-9991f1c4c750'), added: 15 },
      { id: 'i3', title: 'Riad contemporain', place: 'Palmeraie, Marrakech', country: 'Maroc', dest: 'marrakech', type: 'Riads', amount: 9500000, cur: 'MAD', beds: 7, area: 900, badges: ['Promoteur'], img: U('1750859464437-b66433efd869'), added: 14 },
      { id: 'i4', title: 'Villa sur l’océan', place: 'Clifton, Le Cap', country: 'Afrique du Sud', dest: 'le-cap', type: 'Villas', amount: 3900000, cur: 'USD', beds: 6, area: 720, badges: ['Nouveau'], img: U('1599777560450-e462cffc5368'), added: 13 },
      { id: 'i5', title: 'Villa d’architecte', place: 'Cocody, Abidjan', country: 'Côte d’Ivoire', dest: 'abidjan', type: 'Villas', amount: 1300000000, cur: 'XOF', beds: 5, area: 480, badges: [], img: U('1594479125841-ff7800c6afcc'), added: 12 },
      { id: 'i6', title: 'Domaine au calme', place: 'Karen, Nairobi', country: 'Kenya', dest: 'nairobi', type: 'Résidences de prestige', amount: 1650000, cur: 'USD', beds: 6, area: 850, badges: [], img: U('1596178067639-5c6e68aea6dc'), added: 11 },
      { id: 'i7', title: 'Villa face à la mer', place: 'Grand Baie, Île Maurice', country: 'Maurice', dest: 'maurice', type: 'Villas', amount: 2100000, cur: 'USD', beds: 5, area: 560, badges: ['Vidéo'], img: U('1543489822-c49534f3271f'), added: 10 },
      { id: 'i8', title: 'Villa de plage', place: 'Nungwi, Zanzibar', country: 'Tanzanie', dest: 'zanzibar', type: 'Villas', amount: 1200000, cur: 'USD', beds: 4, area: 420, badges: [], img: U('1544984243-ec57ea16fe25'), added: 9 },
      { id: 'i9', title: 'Penthouse sur le Nil', place: 'Zamalek, Le Caire', country: 'Égypte', dest: 'le-caire', type: 'Penthouses', amount: 1800000, cur: 'USD', beds: 4, area: 340, badges: [], img: U('1768144092684-c1a5dd6c7aad'), added: 8 },
      { id: 'i10', title: 'Penthouse vue mer', place: 'Ngor, Dakar', country: 'Sénégal', dest: 'dakar', type: 'Penthouses', amount: 620000000, cur: 'XOF', beds: 4, area: 310, badges: [], img: U('1757924461488-ef9ad0670978'), added: 7 },
      { id: 'i11', title: 'Résidence avec jardin', place: 'East Legon, Accra', country: 'Ghana', dest: 'accra', type: 'Résidences de prestige', amount: 1100000, cur: 'USD', beds: 5, area: 600, badges: [], img: U('1582610116397-edb318620f90'), added: 6 },
      { id: 'i12', title: 'Villa les pieds dans l’eau', place: 'Hammamet', country: 'Tunisie', dest: 'hammamet', type: 'Villas', amount: 1400000, cur: 'EUR', beds: 5, area: 500, badges: [], img: U('1613977257365-aaae5a9817ff'), added: 5 },
      { id: 'i13', title: 'Appartement de standing', place: 'Kiyovu, Kigali', country: 'Rwanda', dest: 'kigali', type: 'Appartements', amount: 650000, cur: 'USD', beds: 3, area: 220, badges: ['Nouveau'], img: U('1741764014072-68953e93cd48'), added: 4 },
      { id: 'i14', title: 'Penthouse panoramique', place: 'Anfa, Casablanca', country: 'Maroc', dest: 'casablanca', type: 'Penthouses', amount: 8900000, cur: 'MAD', beds: 4, area: 340, badges: [], img: U('1758448511322-8bfc73daf606'), added: 3 },
      { id: 'i15', title: 'Appartement avec terrasse', place: 'Plateau, Abidjan', country: 'Côte d’Ivoire', dest: 'abidjan', type: 'Appartements', amount: 260000000, cur: 'XOF', beds: 3, area: 190, badges: [], img: U('1713832139688-79676097edde'), added: 2 },
      { id: 'i16', title: 'Appartement d’exception', place: 'Victoria Island, Lagos', country: 'Nigeria', dest: 'lagos', type: 'Appartements', amount: 900000, cur: 'USD', beds: 3, area: 260, badges: [], img: U('1680416124510-5eae1beca412'), added: 1 }
    ],
    automobiles: [
      { id: 'a1', title: 'Range Rover Autobiography', brand: 'Range Rover', type: 'SUV de luxe', place: 'Abidjan', country: 'Côte d’Ivoire', year: 2024, km: 8000, amount: 95000000, cur: 'XOF', badges: ['Nouveau'], img: U('1555404610-4f6162df064d'), added: 10 },
      { id: 'a2', title: 'Porsche Panamera 4S', brand: 'Porsche', type: 'Berlines', place: 'Dakar', country: 'Sénégal', year: 2023, km: 12000, amount: 110000000, cur: 'XOF', badges: [], img: U('1601929862217-f1bf94503333'), added: 9 },
      { id: 'a3', title: 'Mercedes-AMG GT', brand: 'Mercedes-Benz', type: 'Sportives', place: 'Casablanca', country: 'Maroc', year: 2022, km: 15000, amount: 1650000, cur: 'MAD', badges: [], img: U('1758788047072-db1936ca3722'), added: 8 },
      { id: 'a4', title: 'Rolls-Royce Ghost', brand: 'Rolls-Royce', type: 'Berlines', place: 'Lagos', country: 'Nigeria', year: 2021, km: 22000, amount: 320000, cur: 'USD', badges: ['Vidéo'], img: U('1522255272218-7ac5249be344'), added: 7 },
      { id: 'a5', title: 'Ferrari 458 Italia', brand: 'Ferrari', type: 'Sportives', place: 'Le Caire', country: 'Égypte', year: 2015, km: 31000, amount: 230000, cur: 'USD', badges: [], img: U('1614200179396-2bdb77ebf81b'), added: 6 },
      { id: 'a6', title: 'Mercedes-Benz Classe S 580', brand: 'Mercedes-Benz', type: 'Berlines', place: 'Dakar', country: 'Sénégal', year: 2024, km: 5000, amount: 85000000, cur: 'XOF', badges: ['Nouveau'], img: U('1610099610040-ab19f3a5ec35'), added: 5 },
      { id: 'a7', title: 'BMW M8 Competition', brand: 'BMW', type: 'Sportives', place: 'Johannesburg', country: 'Afrique du Sud', year: 2023, km: 9000, amount: 140000, cur: 'USD', badges: [], img: U('1787178605268-36282fb87172'), added: 4 },
      { id: 'a8', title: 'Ferrari F8 Tributo', brand: 'Ferrari', type: 'Sportives', place: 'Le Cap', country: 'Afrique du Sud', year: 2021, km: 11000, amount: 310000, cur: 'USD', badges: ['Vidéo'], img: U('1581439645268-ea7bbe6bd091'), added: 3 },
      { id: 'a9', title: 'Bentley Bentayga', brand: 'Bentley', type: 'SUV de luxe', place: 'Nairobi', country: 'Kenya', year: 2022, km: 18000, amount: 230000, cur: 'USD', badges: [], img: U('1618418721668-0d1f72aa4bab'), added: 2 },
      { id: 'a10', title: 'Mercedes-Benz Classe E Coupé', brand: 'Mercedes-Benz', type: 'Sportives', place: 'Dakar', country: 'Sénégal', year: 2021, km: 26000, amount: 52000000, cur: 'XOF', badges: [], img: U('1580273916550-e323be2ae537'), added: 1 }
    ]
  };
})();
