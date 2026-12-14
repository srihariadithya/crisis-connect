/* =========================================================
   shelters.js: shelter finder (PPT feature 06, story 04)
   ========================================================= */

(function () {
  var u = CC.utils;
  var me = CC.location.last();        // last known GPS location (or null)
  var filter = 'all';
  var map = CC.map.create('shelter-map');
  var layer = map ? L.layerGroup().addTo(map) : null;
  var markers = {};

  /* Each filter is a small test function */
  var FILTERS = {
    all:    function () { return true; },
    space:  function (s) { return s.occupied < s.capacity; },
    needs:  function (s) { return s.needs.length > 0; },
    access: function (s) { return s.facilities.indexOf('Wheelchair access') !== -1; }
  };

  function render() {
    var shelters = CC.db.all('shelters').filter(FILTERS[filter]);

    // Distance from me, then sort nearest first (if location is known)
    shelters.forEach(function (s) { s.km = me ? u.distanceKm(me, s) : null; });
    if (me) shelters.sort(function (a, b) { return a.km - b.km; });

    var free = shelters.reduce(function (sum, s) { return sum + Math.max(0, s.capacity - s.occupied); }, 0);
    document.getElementById('summary').textContent = shelters.length + ' shelters · ' + u.number(free) + ' places free';

    var list = document.getElementById('shelter-list');
    if (!shelters.length) {
      list.innerHTML = '<li class="empty">No shelters match this filter. Choose "All shelters".</li>';
    } else {
      list.innerHTML = shelters.map(function (s) {
        var left = s.capacity - s.occupied;
        var pct = Math.round(s.occupied / s.capacity * 100);
        var needs = s.needs.map(function (n) { return '<span class="tag tag--need">Needs ' + n + '</span>'; }).join('');
        var facilities = s.facilities.map(function (f) { return '<span class="tag">' + f + '</span>'; }).join('');

        return '<li class="shelter" id="sh-' + s.id + '">' +
          '<div class="shelter__head"><div><h2>' + s.name + '</h2><p class="shelter__area">' + s.area + '</p></div>' +
            (s.km !== null ? '<span class="shelter__dist">' + u.formatDistance(s.km) + '</span>' : '') + '</div>' +
          '<div class="shelter__cap"><span>' + s.occupied + ' of ' + s.capacity + ' people</span>' +
            (left > 0 ? '<span>' + left + ' places free</span>' : '<span class="full">Full</span>') + '</div>' +
          '<div class="meter' + (pct >= 95 ? ' meter--full' : pct >= 80 ? ' meter--warn' : '') + '"><div class="meter__fill" style="width:' + Math.min(pct, 100) + '%"></div></div>' +
          '<div class="shelter__tags">' + needs + facilities + '</div>' +
          '<div class="shelter__actions">' +
            '<a class="btn btn--primary btn--sm" target="_blank" rel="noopener" href="' + CC.map.directionsUrl(s, me) + '">' + CC.icon('navigation') + 'Directions</a>' +
            '<button class="btn btn--secondary btn--sm" type="button" data-show="' + s.id + '">' + CC.icon('map-pin') + 'Show on map</button>' +
          '</div>' +
        '</li>';
      }).join('');
    }

    renderMap(shelters);
  }

  function renderMap(shelters) {
    if (!map) return;
    layer.clearLayers();
    markers = {};
    shelters.forEach(function (s) {
      var m = CC.map.pin(map, s.lat, s.lng, 'shelter', '<strong>' + s.name + '</strong>' + Math.max(0, s.capacity - s.occupied) + ' places free');
      layer.addLayer(m);
      markers[s.id] = m;
    });
    if (me) layer.addLayer(CC.map.pin(map, me.lat, me.lng, 'you', '<strong>You</strong>'));
    CC.map.fit(map, shelters.concat(me && CC.location.inRegion(me) ? [me] : []));
  }

  /* "Show on map" → zoom to it and highlight the card */
  document.getElementById('shelter-list').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-show]');
    if (!btn || !markers[btn.dataset.show]) return;
    u.$$('.shelter').forEach(function (el) { el.classList.remove('is-active'); });
    document.getElementById('sh-' + btn.dataset.show).classList.add('is-active');
    map.setView(markers[btn.dataset.show].getLatLng(), 15);
    markers[btn.dataset.show].openPopup();
    if (window.innerWidth < 1000) document.getElementById('shelter-map').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  u.$$('input[name="filter"]').forEach(function (radio) {
    radio.addEventListener('change', function () { filter = radio.value; render(); });
  });

  document.getElementById('near-btn').addEventListener('click', function () {
    var status = document.getElementById('near-status');
    status.textContent = 'Finding your location…';
    CC.location.get()
      .then(function (point) {
        me = point;
        status.textContent = CC.location.inRegion(point)
          ? 'Sorted by distance from you.'
          : 'Sorted by distance, but you are outside the Coimbatore demo area.';
        render();
      })
      .catch(function (err) { status.textContent = err.message; });
  });

  render();
  CC.db.onChange(function (key) { if (key === 'shelters') render(); });
})();
