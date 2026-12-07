/* Ophir Club — cartes interactives (MapLibre GL + fonds OpenFreeMap : gratuits, sans clé ni cookie).
   La bibliothèque n'est chargée que lorsqu'une carte est affichée. */
(function () {
  const LIB = 'https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl';
  const STYLE = 'https://tiles.openfreemap.org/styles/positron';
  let loading = null;
  function load() {
    if (window.maplibregl) return Promise.resolve(window.maplibregl);
    if (loading) return loading;
    loading = new Promise((resolve, reject) => {
      const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = LIB + '.css'; document.head.appendChild(css);
      const s = document.createElement('script'); s.src = LIB + '.js'; s.async = true;
      s.onload = () => (window.maplibregl ? resolve(window.maplibregl) : (loading = null, reject(new Error('CARTE_INDISPONIBLE'))));
      s.onerror = () => { loading = null; reject(new Error('CARTE_INDISPONIBLE')); };
      document.head.appendChild(s);
    });
    return loading;
  }

  /* Coordonnées connues (quartiers et villes du site, puis capitales) pour placer une annonce sans position précise */
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, ' ').trim();
  const PLACES = {
    'almadies': [14.745, -17.513], 'ngor': [14.749, -17.517], 'dakar': [14.693, -17.447], 'saly': [14.447, -17.017], 'petite cote': [14.447, -17.017],
    'cocody': [5.360, -3.990], 'plateau abidjan': [5.323, -4.020], 'abidjan': [5.345, -4.024], 'assinie': [5.140, -3.270],
    'ikoyi': [6.452, 3.437], 'victoria island': [6.428, 3.421], 'lagos': [6.524, 3.379], 'abuja': [9.076, 7.398],
    'east legon': [5.637, -0.159], 'accra': [5.604, -0.187],
    'palmeraie': [31.672, -7.954], 'marrakech': [31.629, -7.981], 'anfa': [33.590, -7.664], 'casablanca': [33.573, -7.589], 'rabat': [34.020, -6.841], 'tanger': [35.759, -5.834],
    'clifton': [-33.938, 18.377], 'camps bay': [-33.951, 18.377], 'le cap': [-33.925, 18.424], 'johannesburg': [-26.204, 28.047], 'sandton': [-26.107, 28.057],
    'karen': [-1.320, 36.708], 'nairobi': [-1.286, 36.817], 'shela': [-2.297, 40.917], 'lamu': [-2.272, 40.902], 'mombasa': [-4.043, 39.668],
    'kiyovu': [-1.948, 30.061], 'kigali': [-1.944, 30.062], 'nungwi': [-5.726, 39.298], 'zanzibar': [-6.165, 39.202], 'dar es salaam': [-6.792, 39.208],
    'zamalek': [30.062, 31.220], 'le caire': [30.044, 31.236], 'hammamet': [36.400, 10.616], 'tunis': [36.806, 10.181],
    'grand baie': [-20.018, 57.580], 'ile maurice': [-20.348, 57.552], 'port louis': [-20.161, 57.501],
    'libreville': [0.416, 9.467], 'douala': [4.051, 9.768], 'yaounde': [3.848, 11.502], 'kinshasa': [-4.441, 15.266], 'brazzaville': [-4.263, 15.242],
    'pointe noire': [-4.778, 11.863], 'luanda': [-8.839, 13.289], 'lome': [6.131, 1.223], 'cotonou': [6.365, 2.418], 'bamako': [12.639, -8.003],
    'ouagadougou': [12.371, -1.520], 'niamey': [13.512, 2.112], 'conakry': [9.641, -13.578], 'freetown': [8.484, -13.234], 'monrovia': [6.301, -10.797],
    'banjul': [13.454, -16.579], 'bissau': [11.864, -15.598], 'praia': [14.933, -23.513], 'nouakchott': [18.073, -15.958], 'alger': [36.754, 3.059],
    'tripoli': [32.887, 13.191], 'khartoum': [15.501, 32.560], 'addis abeba': [9.030, 38.740], 'djibouti': [11.589, 43.145], 'kampala': [0.348, 32.583],
    'lusaka': [-15.388, 28.322], 'harare': [-17.829, 31.053], 'maputo': [-25.969, 32.573], 'gaborone': [-24.628, 25.923], 'windhoek': [-22.560, 17.066],
    'antananarivo': [-18.879, 47.508], 'victoria seychelles': [-4.620, 55.455], 'sao tome': [0.336, 6.727], 'malabo': [3.755, 8.781], 'ndjamena': [12.134, 15.056],
    'bangui': [4.394, 18.558], 'lilongwe': [-13.963, 33.774], 'maseru': [-29.316, 27.486], 'mbabane': [-26.305, 31.136], 'bujumbura': [-3.361, 29.359], 'moroni': [-11.702, 43.256],
    'asmara': [15.322, 38.925], 'mogadiscio': [2.047, 45.318], 'djouba': [4.859, 31.571]
  };
  const COUNTRY = {
    'senegal': 'dakar', 'cote d ivoire': 'abidjan', 'nigeria': 'lagos', 'ghana': 'accra', 'maroc': 'casablanca', 'afrique du sud': 'johannesburg', 'kenya': 'nairobi',
    'rwanda': 'kigali', 'tanzanie': 'dar es salaam', 'egypte': 'le caire', 'tunisie': 'tunis', 'maurice': 'port louis', 'gabon': 'libreville', 'cameroun': 'douala',
    'rd congo': 'kinshasa', 'congo': 'brazzaville', 'angola': 'luanda', 'togo': 'lome', 'benin': 'cotonou', 'mali': 'bamako', 'burkina faso': 'ouagadougou', 'niger': 'niamey',
    'guinee': 'conakry', 'sierra leone': 'freetown', 'liberia': 'monrovia', 'gambie': 'banjul', 'guinee bissau': 'bissau', 'cap vert': 'praia', 'mauritanie': 'nouakchott',
    'algerie': 'alger', 'libye': 'tripoli', 'soudan': 'khartoum', 'ethiopie': 'addis abeba', 'djibouti': 'djibouti', 'ouganda': 'kampala', 'zambie': 'lusaka', 'zimbabwe': 'harare',
    'mozambique': 'maputo', 'botswana': 'gaborone', 'namibie': 'windhoek', 'madagascar': 'antananarivo', 'seychelles': 'victoria seychelles', 'sao tome et principe': 'sao tome',
    'guinee equatoriale': 'malabo', 'tchad': 'ndjamena', 'centrafrique': 'bangui', 'malawi': 'lilongwe', 'lesotho': 'maseru', 'eswatini': 'mbabane', 'burundi': 'bujumbura',
    'comores': 'moroni', 'erythree': 'asmara', 'somalie': 'mogadiscio', 'soudan du sud': 'djouba'
  };
  /* Décalage stable (quelques centaines de mètres) pour que les biens d'une même ville ne se superposent pas */
  const jitter = (id) => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) | 0; return [((h & 0xff) / 255 - 0.5) * 0.03, (((h >> 8) & 0xff) / 255 - 0.5) * 0.03]; };
  function guess(place, country) {
    const p = norm(place).replace(/-/g, ' ');
    const keys = Object.keys(PLACES).sort((a, b) => b.length - a.length);
    const k = keys.find((x) => p.includes(x)) || COUNTRY[norm(country).replace(/-/g, ' ')];
    return k ? PLACES[k] : null;
  }
  /* Position d'une annonce : précise si le vendeur l'a placée, sinon approximative (ville) */
  function position(l) {
    if (l.lat != null && l.lng != null) return { lat: l.lat, lng: l.lng, exact: true };
    const g = guess(l.place, l.country);
    if (!g) return null;
    const [a, b] = jitter(l.id);
    return { lat: g[0] + a, lng: g[1] + b, exact: false };
  }

  function base(el, opts) {
    return load().then((ml) => {
      const map = new ml.Map(Object.assign({ container: el, style: STYLE, attributionControl: { compact: true }, cooperativeGestures: !!opts.cooperative }, opts.view));
      map.addControl(new ml.NavigationControl({ showCompass: false }), 'top-right');
      return { ml, map };
    });
  }

  /* Carte d'une annonce : zone approximative (cercle), pour préserver l'adresse exacte */
  function show(el, l) {
    const pos = position(l);
    if (!pos) return Promise.resolve(null);
    return base(el, { cooperative: true, view: { center: [pos.lng, pos.lat], zoom: 13 } }).then(({ map }) => {
      map.on('load', () => {
        const pts = []; const r = 0.006;
        for (let i = 0; i <= 48; i++) { const t = (i / 48) * Math.PI * 2; pts.push([pos.lng + r * Math.cos(t) / Math.cos(pos.lat * Math.PI / 180), pos.lat + r * Math.sin(t)]); }
        map.addSource('zone', { type: 'geojson', data: { type: 'Feature', geometry: { type: 'Polygon', coordinates: [pts] } } });
        map.addLayer({ id: 'zone-fill', type: 'fill', source: 'zone', paint: { 'fill-color': '#161616', 'fill-opacity': 0.08 } });
        map.addLayer({ id: 'zone-line', type: 'line', source: 'zone', paint: { 'line-color': '#161616', 'line-width': 1.5 } });
      });
      return map;
    });
  }

  /* Carte des résultats : une étiquette de prix par annonce ; un clic ouvre l'annonce */
  function listings(el, items, opts) {
    const o = opts || {};
    const pts = items.map((l) => ({ l, pos: position(l) })).filter((x) => x.pos);
    return base(el, { view: { center: [10, 5], zoom: 2.4 } }).then(({ ml, map }) => {
      const markers = pts.map(({ l, pos }) => {
        const a = document.createElement('a');
        a.className = 'map-pin'; a.href = '/annonce?id=' + encodeURIComponent(l.id);
        a.textContent = o.label ? o.label(l) : l.title;
        a.title = l.title + ' · ' + l.place;
        return new ml.Marker({ element: a, anchor: 'bottom' }).setLngLat([pos.lng, pos.lat]).addTo(map);
      });
      if (pts.length) {
        const b = new ml.LngLatBounds();
        pts.forEach(({ pos }) => b.extend([pos.lng, pos.lat]));
        map.fitBounds(b, { padding: 60, maxZoom: 12, duration: 0 });
      }
      return { map, markers };
    });
  }

  /* Choix de l'emplacement (espace pro) : clic ou déplacement du repère ; recherche d'adresse */
  function picker(el, start, onChange) {
    const init = start && start.lat != null ? [start.lng, start.lat] : (guess(start && start.place, start && start.country) || [14.69, -17.45]).slice().reverse();
    return base(el, { view: { center: init, zoom: start && start.lat != null ? 14 : 11 } }).then(({ ml, map }) => {
      const marker = new ml.Marker({ draggable: true, color: '#161616' });
      const set = (lngLat, fly) => {
        marker.setLngLat(lngLat).addTo(map);
        if (fly) map.flyTo({ center: lngLat, zoom: Math.max(map.getZoom(), 14) });
        const p = marker.getLngLat(); onChange({ lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6) });
      };
      if (start && start.lat != null) marker.setLngLat([start.lng, start.lat]).addTo(map);
      map.on('click', (e) => set(e.lngLat));
      marker.on('dragend', () => { const p = marker.getLngLat(); onChange({ lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6) }); });
      return {
        map,
        /* Recentre sur la ville saisie tant qu'aucun repère n'est placé */
        center: (place, country) => { if (marker._map) return; const g = guess(place, country); if (g) map.jumpTo({ center: [g[1], g[0]], zoom: 11 }); },
        search: async (q) => {
          const r = await fetch('https://photon.komoot.io/api/?limit=1&q=' + encodeURIComponent(q)).then((x) => x.json()).catch(() => null);
          const f = r && r.features && r.features[0];
          if (!f) return false;
          set(f.geometry.coordinates, true);
          return true;
        },
        clear: () => { marker.remove(); onChange(null); }
      };
    });
  }

  window.ophirMap = { load, position, show, listings, picker };
})();
