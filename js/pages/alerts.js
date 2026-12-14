/* =========================================================
   alerts.js: alerts & safety page (PPT feature 05)
   User stories 01 (nearby alerts), 06 (offline guides),
   12 (broadcasts), 19 (weather + seismic early warnings).
   ========================================================= */

(function () {
  var u = CC.utils;
  var guideType = 'flood';

  /* ---------- 1. Broadcast alerts from the dashboard ---------- */
  function renderBroadcasts() {
    var alerts = CC.db.all('alerts').sort(function (a, b) { return b.createdAt - a.createdAt; });
    var box = document.getElementById('broadcasts');
    if (!alerts.length) {
      box.innerHTML = '<li class="empty">No active alerts for the demo region.</li>';
      return;
    }
    box.innerHTML = alerts.map(function (a) {
      var type = u.type(a.type);
      return '<li class="broadcast broadcast--' + a.severity + '">' +
        '<span class="broadcast__icon">' + CC.icon(type.icon) + '</span>' +
        '<div>' +
          '<div class="broadcast__top"><span class="broadcast__area">' + u.escape(a.area) + '</span>' + u.severityBadge(a.severity) + '<span class="tag">' + type.name + '</span><span class="tag">' + u.escape(a.language) + '</span></div>' +
          '<p class="broadcast__msg">' + u.escape(a.message) + '</p>' +
          '<p class="broadcast__meta">Issued ' + u.timeAgo(a.createdAt) + ' by the District Emergency Operations Centre</p>' +
        '</div></li>';
    }).join('');
  }

  /* ---------- 2. Weather (Open-Meteo API) ---------- */
  function loadWeather(point, placeName) {
    var box = document.getElementById('weather');
    box.innerHTML = '<div class="skeleton"></div>';

    CC.weather.get(point.lat, point.lng)
      .then(function (w) {
        var days = w.days.map(function (d) {
          var name = new Date(d.date + 'T12:00').toLocaleDateString('en-IN', { weekday: 'short' });
          return '<div class="wx-day"><strong>' + name + '</strong>Rain ' + d.rain + ' mm<br>Wind ' + Math.round(d.wind) + ' km/h<br>Max ' + Math.round(d.maxTemp) + '°C</div>';
        }).join('');

        var warnings = w.warnings.length
          ? '<div class="warn-list">' + w.warnings.map(function (x) {
              return '<div class="warn warn--' + x.severity + '"><strong>' + x.title + '</strong><span>' + x.text + '</span></div>';
            }).join('') + '</div>'
          : '<p class="ok-line">' + CC.icon('circle-check') + 'No heavy rain, gale or heat warnings for the next 3 days.</p>';

        box.innerHTML =
          '<div class="wx-now"><span class="wx-now__temp">' + w.current.temp + '°</span>' +
          '<div><div class="wx-now__desc">' + CC.weather.describe(w.current.code) + ' · ' + placeName + '</div>' +
          '<div class="wx-now__meta">Wind ' + w.current.wind + ' km/h · Rain now ' + w.current.rain + ' mm</div></div></div>' +
          warnings +
          '<div class="wx-days">' + days + '</div>' +
          '<p class="source">' + (w.fromCache ? 'Offline. Showing data saved ' + u.timeAgo(w.fetchedAt) + '. ' : 'Live from ') +
          '<a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> · updated ' + u.clock(w.fetchedAt) + '. Rain thresholds follow IMD categories.</p>';
      })
      .catch(function () {
        box.innerHTML = '<p class="notice notice--warn">' + CC.icon('wifi-off') + '<span>Could not reach the weather service. Check your internet connection and reload the page.</span></p>';
      });
  }

  /* ---------- 3. Earthquakes (USGS API) ---------- */
  function loadQuakes() {
    var box = document.getElementById('quakes');
    box.innerHTML = '<div class="skeleton"></div>';

    CC.quakes.recent()
      .then(function (data) {
        var list = data.list.length
          ? '<ul class="quake-list" role="list">' + data.list.slice(0, 6).map(function (q) {
              return '<li class="quake">' +
                '<span class="quake__mag quake__mag--' + CC.quakes.level(q.magnitude) + '">' + q.magnitude.toFixed(1) + '</span>' +
                '<div><div class="quake__place">' + u.escape(q.place) + '</div>' +
                '<div class="quake__meta">' + u.timeAgo(q.time) + ' · depth ' + q.depth + ' km · <a href="' + q.url + '" target="_blank" rel="noopener">USGS details</a></div></div>' +
              '</li>';
            }).join('') + '</ul>'
          : '<p class="ok-line">' + CC.icon('circle-check') + 'No earthquakes of magnitude 3.5 or more near India in the last 7 days.</p>';

        box.innerHTML = list +
          '<p class="source">' + (data.fromCache ? 'Offline. Showing data saved ' + u.timeAgo(data.fetchedAt) + '. ' : 'Live from ') +
          '<a href="https://earthquake.usgs.gov/" target="_blank" rel="noopener">USGS</a>, magnitude 3.5+, last 7 days.</p>';
      })
      .catch(function () {
        box.innerHTML = '<p class="notice notice--warn">' + CC.icon('wifi-off') + '<span>Could not reach the earthquake service. Check your internet connection and press Refresh.</span></p>';
      });
  }

  /* ---------- 4. Safety guides with tabs ---------- */
  function renderTabs() {
    document.getElementById('guide-tabs').innerHTML = CC.DISASTER_TYPES.map(function (t) {
      var selected = t.id === guideType;
      return '<button class="tab" role="tab" type="button" data-type="' + t.id + '" aria-selected="' + selected + '" aria-controls="guide" tabindex="' + (selected ? 0 : -1) + '">' +
        CC.icon(t.icon) + t.name + '</button>';
    }).join('');
  }

  function renderGuide() {
    var g = CC.SAFETY_GUIDES[guideType];
    var col = function (title, items, cls) {
      return '<div class="guide__col ' + (cls || '') + '"><h3>' + title + '</h3><ol>' +
        items.map(function (i) { return '<li>' + i + '</li>'; }).join('') + '</ol></div>';
    };
    var panel = document.getElementById('guide');
    panel.setAttribute('aria-label', u.type(guideType).name + ' safety guide');
    panel.innerHTML = col('Before', g.before) + col('During', g.during, 'guide__col--during') + col('After', g.after);
  }

  function selectGuide(type) {
    guideType = type;
    renderTabs();
    renderGuide();
  }

  document.getElementById('guide-tabs').addEventListener('click', function (e) {
    var tab = e.target.closest('[data-type]');
    if (tab) selectGuide(tab.dataset.type);
  });

  // Arrow keys move between tabs (standard keyboard pattern for tabs)
  document.getElementById('guide-tabs').addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    var ids = CC.DISASTER_TYPES.map(function (t) { return t.id; });
    var i = ids.indexOf(guideType) + (e.key === 'ArrowRight' ? 1 : -1);
    selectGuide(ids[(i + ids.length) % ids.length]);
    document.querySelector('[data-type="' + guideType + '"]').focus();
  });

  document.getElementById('print-guide').addEventListener('click', function () { window.print(); });

  /* ---------- 5. Helplines ---------- */
  document.getElementById('help-grid').innerHTML = CC.HELPLINES.map(function (h, i) {
    return '<a class="help-card' + (i === 0 ? ' help-card--main' : '') + '" href="tel:' + h.number + '">' +
      '<span class="help-card__num">' + h.number + '</span><span>' + h.name + '</span></a>';
  }).join('');

  /* ---------- Start ---------- */
  renderBroadcasts();
  CC.db.onChange(function (key) { if (key === 'alerts') renderBroadcasts(); });

  // Weather: use the last known GPS location, otherwise the demo region
  var last = CC.location.last();
  if (last) loadWeather(last, 'your location');
  else loadWeather(CC.REGION, CC.REGION.name);

  document.getElementById('wx-locate').addEventListener('click', function () {
    CC.location.get()
      .then(function (p) { loadWeather(p, 'your location'); })
      .catch(function (err) { CC.toast(err.message, 'error'); });
  });

  loadQuakes();
  document.getElementById('eq-refresh').addEventListener('click', loadQuakes);

  // ?type=fire opens that guide directly
  var t = u.query('type');
  selectGuide(CC.SAFETY_GUIDES[t] ? t : 'flood');
})();
