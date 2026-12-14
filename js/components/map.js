/* =========================================================
   map.js: small helper around Leaflet.js
   ---------------------------------------------------------
   Leaflet is an open-source JavaScript library for maps
   (saved in vendor/leaflet). The map images ("tiles") come
   from OpenStreetMap's own tile server. Free, no API key.
   CSS turns them grey (or dark on the dashboard) to match
   our design: see .map .leaflet-tile-pane in cards.css.

   OPTIONAL: CARTO's grey map style now needs a free key
   (carto.com/basemaps/apikey). Paste it below to use it;
   leave it empty to use OpenStreetMap.
   ========================================================= */

window.CC = window.CC || {};

var CARTO_KEY = '';   // optional, e.g. 'abc123...'

CC.map = {

  /* Create a map inside the element with this id.
     Returns null if Leaflet could not load (e.g. offline). */
  create: function (elementId, options) {
    options = options || {};
    var el = document.getElementById(elementId);
    if (typeof L === 'undefined') {
      el.innerHTML = '<div class="map__fallback"><p>The map needs an internet connection. All the information is still listed on this page.</p></div>';
      return null;
    }

    var map = L.map(el, { scrollWheelZoom: false })   // page scroll won't zoom the map by accident
      .setView([CC.REGION.lat, CC.REGION.lng], options.zoom || CC.REGION.zoom);

    var osmCredit = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

    if (CARTO_KEY) {
      // CARTO's own grey / dark styles (needs the free key above)
      var style = options.dark ? 'dark_all' : 'light_all';
      L.tileLayer('https://basemaps.cartocdn.com/rastertiles/' + style + '/{z}/{x}/{y}{r}.png?key=' + CARTO_KEY, {
        maxZoom: 19,
        attribution: osmCredit + ' &copy; <a href="https://carto.com/attributions">CARTO</a>'
      }).addTo(map);
    } else {
      // OpenStreetMap's standard tiles: free, no key. Their usage policy
      // asks every request to say which website it comes from (the
      // "Referer" header), so we set the referrer policy explicitly.
      el.classList.add(options.dark ? 'map--osm-dark' : 'map--osm');
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        referrerPolicy: 'strict-origin-when-cross-origin',
        attribution: osmCredit
      }).addTo(map);
    }

    return map;
  },

  /* Add a coloured marker. `kind` matches a .pin--kind CSS class */
  pin: function (map, lat, lng, kind, popupHTML, pulse) {
    if (!map) return null;
    var icon = L.divIcon({
      className: '',
      html: '<div class="pin pin--' + kind + (pulse ? ' pin--pulse' : '') + '"></div>',
      iconSize: [18, 18],
      iconAnchor: [9, 9]
    });
    var marker = L.marker([lat, lng], { icon: icon }).addTo(map);
    if (popupHTML) marker.bindPopup(popupHTML);
    return marker;
  },

  /* Zoom the map so every point is visible */
  fit: function (map, points) {
    if (!map || !points.length) return;
    map.fitBounds(L.latLngBounds(points.map(function (p) { return [p.lat, p.lng]; })), { padding: [40, 40], maxZoom: 14 });
  },

  /* OpenStreetMap directions link from the user (if known) to a place */
  directionsUrl: function (to, from) {
    var route = (from ? from.lat + ',' + from.lng : '') + ';' + to.lat + ',' + to.lng;
    return 'https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=' + encodeURIComponent(route);
  }
};
