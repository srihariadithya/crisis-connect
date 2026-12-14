/* =========================================================
   dashboard.js: command centre for authorities & responders
   User stories covered: 07 prioritise, 08/09 assign + update
   status, 11 live map, 12 broadcast alerts, 14 resources,
   16 shelter capacity, 20 response report.
   ========================================================= */

(function () {
  var u = CC.utils;
  var view = 'active';                         // which tab is open
  var typeFilter = 'all';
  var focusId = u.query('focus');              // dashboard.html?focus=CC-1046
  var map = CC.map.create('dash-map', { dark: true });
  var markerLayer = map ? L.layerGroup().addTo(map) : null;
  var markers = {};                            // incident id → map marker

  /* ---------- KPI numbers ---------- */
  function renderKpis(incidents) {
    var active = incidents.filter(function (i) { return i.status !== 'resolved'; });
    var waiting = active.filter(function (i) { return i.status === 'reported'; });
    var critical = active.filter(function (i) { return i.severity === 'critical'; });
    var freeTeams = CC.db.all('teams').filter(function (t) { return t.available; });
    var resolved = incidents.length - active.length;

    var kpi = function (num, label, cls) {
      return '<div class="kpi ' + (cls || '') + '"><div class="kpi__num">' + num + '</div><div class="kpi__label">' + label + '</div></div>';
    };
    document.getElementById('kpis').innerHTML =
      kpi(active.length, 'Active incidents') +
      kpi(critical.length, 'Critical', critical.length ? 'kpi--sos' : '') +
      kpi(waiting.length, 'Waiting for a team', waiting.length ? 'kpi--lime' : '') +
      kpi(freeTeams.length + '/' + CC.db.all('teams').length, 'Teams free') +
      kpi(resolved, 'Resolved');

    document.getElementById('tab-active').textContent = 'Active (' + active.length + ')';
    document.getElementById('tab-resolved').textContent = 'Resolved (' + resolved + ')';
  }

  /* ---------- Incident queue (sorted by priority) ---------- */
  function actionsHTML(inc) {
    if (inc.status === 'resolved') return '';
    if (inc.status === 'reported') {
      var free = CC.db.all('teams').filter(function (t) { return t.available; });
      if (!free.length) return '<span class="hint">No free teams. Resolve another incident first.</span>';
      var suggested = CC.incidents.suggestTeam(inc);
      var options = free.map(function (t) {
        return '<option value="' + t.id + '"' + (suggested && t.id === suggested.id ? ' selected' : '') + '>' + t.name + ' (' + t.kind + ')</option>';
      }).join('');
      return '<label class="visually-hidden" for="team-' + inc.id + '">Team for ' + inc.id + '</label>' +
        '<select class="select" id="team-' + inc.id + '">' + options + '</select>' +
        '<button class="btn btn--lime btn--sm" data-action="assign" data-id="' + inc.id + '">' + CC.icon('route') + 'Assign team</button>';
    }
    var next = CC.incidents.nextStatus(inc.status);
    return '<button class="btn btn--lime btn--sm" data-action="advance" data-id="' + inc.id + '">' +
      CC.icon(next === 'resolved' ? 'circle-check' : 'map-pin') + 'Mark ' + CC.STATUS_NAMES[next].toLowerCase() + '</button>';
  }

  function incidentHTML(inc, rank) {
    var type = u.type(inc.type);
    var team = inc.teamId ? CC.db.get('teams', inc.teamId) : null;
    var tags = inc.needs.map(function (n) { return '<span class="tag">' + u.byId(CC.NEEDS, n).name + '</span>'; });
    if (inc.people) tags.unshift('<span class="tag">' + inc.people + ' people</span>');
    (inc.resources || []).forEach(function (r) { tags.push('<span class="tag tag--need">' + r.qty + ' ' + r.name.toLowerCase() + ' sent</span>'); });
    if (inc.markedSafe) tags.push('<span class="badge badge--resolved">Reporter marked safe</span>');

    return '<li class="inc inc--' + (inc.status === 'resolved' ? 'resolved' : inc.severity) + (inc.id === focusId ? ' is-focus' : '') + '" id="inc-' + inc.id + '">' +
      '<div class="inc__rank">' + (inc.status === 'resolved' ? CC.icon('circle-check') : '#' + rank) + '</div>' +
      '<div>' +
        '<div class="inc__head">' +
          '<div class="inc__title">' + CC.icon(type.icon) + type.name + ' · ' + u.escape(inc.location.label) + '</div>' +
          u.severityBadge(inc.severity) + u.statusBadge(inc.status) +
          '<span class="inc__meta">' + inc.id + ' · ' + u.timeAgo(inc.createdAt) + (inc.source === 'sos' ? ' · one-tap SOS' : '') + (team ? ' · ' + team.name : '') + '</span>' +
        '</div>' +
        '<p class="inc__details">' + u.escape(inc.details) + '</p>' +
        (tags.length ? '<div class="inc__tags">' + tags.join('') + '</div>' : '') +
        (inc.photo ? '<img class="inc__photo" src="' + inc.photo + '" alt="Photo sent with report ' + inc.id + '">' : '') +
      '</div>' +
      '<div class="inc__actions">' + actionsHTML(inc) +
        '<button class="btn btn--ghost btn--sm" data-action="locate" data-id="' + inc.id + '">' + CC.icon('map-pin') + 'Show on map</button>' +
        (inc.contact ? '<a class="btn btn--ghost btn--sm" href="tel:' + u.escape(inc.contact) + '">' + CC.icon('phone') + 'Call reporter</a>' : '') +
      '</div>' +
    '</li>';
  }

  function renderQueue(incidents) {
    var list = incidents
      .filter(function (i) { return view === 'active' ? i.status !== 'resolved' : i.status === 'resolved'; })
      .filter(function (i) { return typeFilter === 'all' || i.type === typeFilter; })
      .sort(function (a, b) {
        return view === 'active' ? u.priority(b) - u.priority(a) : b.createdAt - a.createdAt;
      });

    document.getElementById('queue').innerHTML = list.length
      ? list.map(function (inc, i) { return incidentHTML(inc, i + 1); }).join('')
      : '<li class="empty">' + (view === 'active' ? 'No active incidents for this filter. All clear.' : 'No resolved incidents yet.') + '</li>';
  }

  /* ---------- Map markers ---------- */
  function renderMap(incidents) {
    if (!map) return;
    markerLayer.clearLayers();
    markers = {};
    incidents.forEach(function (inc) {
      var kind = inc.status === 'resolved' ? 'resolved' : inc.severity;
      var popup = '<strong>' + inc.id + ' · ' + u.type(inc.type).name + '</strong>' + u.escape(inc.location.label) + '<br>' + CC.STATUS_NAMES[inc.status];
      var m = CC.map.pin(map, inc.location.lat, inc.location.lng, kind, popup, inc.severity === 'critical' && inc.status !== 'resolved');
      markerLayer.addLayer(m);
      markers[inc.id] = m;
    });
    CC.db.all('shelters').forEach(function (s) {
      markerLayer.addLayer(CC.map.pin(map, s.lat, s.lng, 'shelter', '<strong>' + s.name + '</strong>' + (s.capacity - s.occupied) + ' places free'));
    });
    CC.HELP_CENTRES.forEach(function (c) {
      markerLayer.addLayer(CC.map.pin(map, c.lat, c.lng, 'centre', '<strong>' + c.name + '</strong>' + c.kind + ' · ' + c.phone));
    });
  }

  /* ---------- Teams ---------- */
  function renderTeams(incidents) {
    document.getElementById('teams').innerHTML = CC.db.all('teams').map(function (t) {
      var job = incidents.find(function (i) { return i.teamId === t.id && i.status !== 'resolved'; });
      return '<li><span>' + CC.icon(t.icon) + '<strong>' + t.name + '</strong>' +
        '<small>' + t.kind + (job ? ' · on ' + job.id + ', ' + u.escape(job.location.label) : '') + '</small></span>' +
        (t.available ? '<span class="badge badge--resolved">Free</span>' : '<span class="badge badge--on-the-way">Busy</span>') + '</li>';
    }).join('');
  }

  /* ---------- Resources ---------- */
  function renderResources(incidents) {
    var active = incidents.filter(function (i) { return i.status !== 'resolved'; });
    var options = active.map(function (i) { return '<option value="' + i.id + '">' + i.id + ' · ' + u.type(i.type).name + '</option>'; }).join('');

    document.getElementById('resource-list').innerHTML = CC.db.all('resources').map(function (r) {
      var pct = Math.round(r.available / r.total * 100);
      return '<div class="res">' +
        '<div class="res__head">' + CC.icon(r.icon) + r.name + '</div>' +
        '<div class="res__num">' + u.number(r.available) + ' <small>of ' + u.number(r.total) + ' ' + r.unit + ' available</small></div>' +
        '<div class="meter' + (pct < 25 ? ' meter--full' : pct < 50 ? ' meter--warn' : '') + '"><div class="meter__fill" style="width:' + pct + '%"></div></div>' +
        (active.length && r.available > 0
          ? '<form data-resource="' + r.id + '">' +
              '<label class="visually-hidden" for="qty-' + r.id + '">Quantity of ' + r.name + '</label>' +
              '<input class="input" id="qty-' + r.id + '" type="number" min="1" max="' + r.available + '" value="1">' +
              '<label class="visually-hidden" for="to-' + r.id + '">Send to incident</label>' +
              '<select class="select" id="to-' + r.id + '">' + options + '</select>' +
              '<button class="btn btn--secondary btn--sm" type="submit">' + CC.icon('package') + 'Allocate</button>' +
            '</form>'
          : '<p class="hint">' + (r.available ? 'No active incidents.' : 'Out of stock.') + '</p>') +
      '</div>';
    }).join('');
  }

  function allocate(form) {
    var r = CC.db.get('resources', form.dataset.resource);
    var qty = parseInt(form.querySelector('input').value, 10);
    var incidentId = form.querySelector('select').value;
    if (!qty || qty < 1 || qty > r.available) {
      CC.toast('Enter a quantity from 1 to ' + r.available, 'error');
      return;
    }
    CC.db.update('resources', r.id, { available: r.available - qty });
    var inc = CC.db.get('incidents', incidentId);
    var sent = (inc.resources || []).concat([{ name: r.name, qty: qty }]);
    CC.db.update('incidents', incidentId, { resources: sent });
    CC.toast(qty + ' ' + r.name.toLowerCase() + ' allocated to ' + incidentId);
  }

  /* ---------- Shelter capacity (shelter manager) ---------- */
  function renderShelters() {
    document.getElementById('shelter-admin').innerHTML = CC.db.all('shelters').map(function (s) {
      var pct = Math.round(s.occupied / s.capacity * 100);
      return '<li>' +
        '<div class="shelter-admin__row"><strong>' + s.name + '</strong><span>' + s.occupied + '/' + s.capacity + '</span></div>' +
        '<div class="meter' + (pct >= 95 ? ' meter--full' : pct >= 80 ? ' meter--warn' : '') + '"><div class="meter__fill" style="width:' + Math.min(pct, 100) + '%"></div></div>' +
        '<div class="stepper-btns" role="group" aria-label="Update ' + s.name + '">' +
          '<button type="button" data-shelter="' + s.id + '" data-change="-10">−10 left</button>' +
          '<button type="button" data-shelter="' + s.id + '" data-change="10">+10 arrived</button>' +
        '</div></li>';
    }).join('');
  }

  /* ---------- Response report (user story 20) ---------- */
  function renderReport(incidents) {
    var dispatchTimes = [];
    incidents.forEach(function (inc) {
      var sent = inc.updates.find(function (x) { return x.status === 'on-the-way'; });
      if (sent) dispatchTimes.push((sent.time - inc.createdAt) / 60000);
    });
    var avg = dispatchTimes.length
      ? Math.round(dispatchTimes.reduce(function (a, b) { return a + b; }, 0) / dispatchTimes.length)
      : 0;
    var people = incidents.reduce(function (sum, i) { return sum + (i.people || 0); }, 0);

    var counts = CC.DISASTER_TYPES.map(function (t) {
      return { name: t.name, n: incidents.filter(function (i) { return i.type === t.id; }).length };
    });
    var max = Math.max.apply(null, counts.map(function (c) { return c.n; }).concat([1]));

    document.getElementById('report-stats').innerHTML =
      '<div class="report-stat"><span>Average time to send a team</span><strong>' + avg + ' min</strong></div>' +
      '<div class="report-stat"><span>People affected (reported)</span><strong>' + u.number(people) + '</strong></div>' +
      '<div class="report-stat"><span>Total reports</span><strong>' + incidents.length + '</strong></div>' +
      '<div class="bars" aria-label="Reports by disaster type">' + counts.map(function (c) {
        return '<div class="bar"><span>' + c.name + '</span><div class="bar__track"><div class="bar__fill" style="width:' + (c.n / max * 100) + '%"></div></div><span>' + c.n + '</span></div>';
      }).join('') + '</div>';
  }

  /* ---------- Draw everything ---------- */
  function renderAll() {
    var incidents = CC.db.all('incidents');
    renderKpis(incidents);
    renderQueue(incidents);
    renderMap(incidents);
    renderTeams(incidents);
    renderResources(incidents);
    renderShelters();
    renderReport(incidents);
  }

  /* ---------- Event listeners ----------
     EVENT DELEGATION: instead of adding a listener to every button
     (they are re-drawn all the time), we add ONE listener to the
     list and check which button was clicked using data-action. */
  document.getElementById('queue').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-action]');
    if (!btn) return;
    var id = btn.dataset.id;

    if (btn.dataset.action === 'assign') {
      var teamId = document.getElementById('team-' + id).value;
      CC.incidents.assignTeam(id, teamId);
      CC.toast(CC.db.get('teams', teamId).name + ' assigned to ' + id);
    }
    if (btn.dataset.action === 'advance') {
      var inc = CC.db.get('incidents', id);
      var next = CC.incidents.nextStatus(inc.status);
      CC.incidents.setStatus(id, next);
      CC.toast(id + ': ' + CC.STATUS_NAMES[next]);
    }
    if (btn.dataset.action === 'locate' && markers[id]) {
      map.setView(markers[id].getLatLng(), 15);
      markers[id].openPopup();
      document.getElementById('dash-map').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });

  document.getElementById('resource-list').addEventListener('submit', function (e) {
    e.preventDefault();
    allocate(e.target);
  });

  document.getElementById('shelter-admin').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-shelter]');
    if (!btn) return;
    var s = CC.db.get('shelters', btn.dataset.shelter);
    var occupied = Math.min(s.capacity, Math.max(0, s.occupied + Number(btn.dataset.change)));
    CC.db.update('shelters', s.id, { occupied: occupied });
  });

  // Tabs
  u.$$('.queue .tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      view = tab.dataset.view;
      u.$$('.queue .tab').forEach(function (t) { t.setAttribute('aria-pressed', t === tab); });
      renderQueue(CC.db.all('incidents'));
    });
  });

  // Type filter
  var filter = document.getElementById('type-filter');
  var bcType = document.getElementById('bc-type');
  CC.DISASTER_TYPES.forEach(function (t) {
    filter.insertAdjacentHTML('beforeend', '<option value="' + t.id + '">' + t.name + '</option>');
    bcType.insertAdjacentHTML('beforeend', '<option value="' + t.id + '">' + t.name + '</option>');
  });
  filter.addEventListener('change', function () {
    typeFilter = filter.value;
    renderQueue(CC.db.all('incidents'));
  });

  /* ---------- Broadcast form (user story 12) ---------- */
  var msg = document.getElementById('bc-msg');
  msg.addEventListener('input', function () {
    document.getElementById('bc-count').textContent = msg.value.length;
    document.getElementById('bc-msg-field').classList.remove('has-error');
  });
  document.getElementById('bc-area').addEventListener('input', function () {
    document.getElementById('bc-area-field').classList.remove('has-error');
  });

  document.getElementById('broadcast-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var area = document.getElementById('bc-area').value.trim();
    var text = msg.value.trim();
    var bad1 = area.length < 2;
    var bad2 = text.length < 15;
    document.getElementById('bc-area-field').classList.toggle('has-error', bad1);
    document.getElementById('bc-msg-field').classList.toggle('has-error', bad2);
    if (bad1 || bad2) return;

    CC.db.add('alerts', {
      id: 'a' + Date.now(),
      type: bcType.value,
      severity: document.getElementById('bc-severity').value,
      area: area,
      language: document.getElementById('bc-lang').value,
      message: text,
      createdAt: Date.now()
    });
    e.target.reset();
    document.getElementById('bc-count').textContent = '0';
    CC.toast('Alert broadcast to ' + area);
  });

  /* ---------- Clock ---------- */
  function tick() {
    document.getElementById('clock').textContent = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  /* ---------- Start ---------- */
  renderAll();
  tick();
  setInterval(tick, 1000);
  setInterval(function () { renderQueue(CC.db.all('incidents')); }, 30000);  // refresh "x min ago"

  CC.db.onChange(function (key) {
    if (key === 'incidents' || key === 'teams' || key === 'resources' || key === 'shelters') renderAll();
  });

  // Opened from a report's "responder view" link → highlight that card
  if (focusId) {
    var card = document.getElementById('inc-' + focusId);
    if (card) {
      setTimeout(function () { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 300);
      if (markers[focusId]) markers[focusId].openPopup();
    }
  }
})();
