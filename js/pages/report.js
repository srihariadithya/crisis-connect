/* =========================================================
   report.js: the emergency report flow
   ---------------------------------------------------------
   This file follows our PPT algorithm step by step:
     01 Start → 02 Menu → 03 Select type → 04 Check type
     05 Instructions → 06 Location + details → 07 Nearest help
     08 Send alert → 09 Safety info → 10/11 Monitor → 12 Stop
   The "Algorithm trace" panel highlights the running step.
   ========================================================= */

(function () {
  var u = CC.utils;

  /* Everything the user has entered so far */
  var state = {
    type: null,        // 'flood', 'fire'...
    point: null,       // { lat, lng }
    pointSource: '',   // 'gps' or 'map'
    photo: null,       // small JPEG as text (data URL)
    incidentId: null
  };

  var pickMap = null;
  var pickMarker = null;
  var simulating = false;

  /* ---------- The 12 algorithm steps from our PPT (slide 8) ---------- */
  var ALGORITHM = [
    'Start',
    'Display the main menu',
    'Get the disaster type from the user',
    'Check the selected disaster type',
    'Display the emergency instructions',
    "Get the user's location and details",
    'Identify the nearest emergency service',
    'Send an emergency alert to the team',
    'Display safety and evacuation info',
    'Check whether the emergency is resolved',
    'If not resolved, keep monitoring',
    'If resolved, show completion; stop'
  ];

  /* current = step being run now; errorStep = step that failed */
  function trace(current, errorStep) {
    document.getElementById('trace-list').innerHTML = ALGORITHM.map(function (text, i) {
      var n = i + 1;
      var cls = n === errorStep ? 'is-error' : n < current ? 'is-done' : n === current ? 'is-current' : '';
      return '<li class="' + cls + '"' + (n === current ? ' aria-current="step"' : '') + '>' +
        '<span class="trace__n">' + String(n).padStart(2, '0') + '</span><span>' + text + '</span></li>';
    }).join('');
  }

  /* ---------- Switching between the 5 stages ---------- */
  function showStage(n, quiet) {
    [1, 2, 3, 4, 5].forEach(function (i) {
      document.getElementById('stage-' + i).hidden = i !== n;
    });

    u.$$('#stepper li').forEach(function (li) {
      var s = Number(li.dataset.stage);
      li.className = s < n ? 'is-done' : s === n ? 'is-current' : '';
    });

    if (n === 2) setupPickMap();
    if (quiet) return;                         // first page load: don't scroll

    // Bring the new stage into view and move keyboard focus to its title
    document.getElementById('stepper').scrollIntoView({ behavior: 'smooth', block: 'start' });
    var stage = document.getElementById('stage-' + n);
    var focusTarget = stage.tagName === 'FORM' ? stage.querySelector('h2') : stage;
    focusTarget.setAttribute('tabindex', '-1');
    focusTarget.focus({ preventScroll: true });
  }

  /* Show or hide the red error message of a field */
  function setError(fieldId, hasError) {
    document.getElementById(fieldId).classList.toggle('has-error', hasError);
    return hasError;
  }

  /* =====================================================
     STAGE 1: MENU + VALIDATION (steps 02, 03, 04)
     ===================================================== */
  function buildTypeMenu() {
    document.getElementById('type-choices').innerHTML = CC.DISASTER_TYPES.map(function (t) {
      return '<label class="choice">' +
        '<input type="radio" name="type" value="' + t.id + '">' +
        '<span class="choice__card">' + CC.icon(t.icon) +
          '<span class="choice__title">' + t.name + '</span>' +
          '<span class="choice__desc">' + t.desc + '</span></span>' +
      '</label>';
    }).join('');

    // Picking a type clears the old error
    document.getElementById('type-choices').addEventListener('change', function () {
      setError('type-field', false);
      trace(4);
    });
  }

  function onTypeSubmit(event) {
    event.preventDefault();                     // stop the page from reloading
    var checked = document.querySelector('input[name="type"]:checked');
    var value = checked ? checked.value : '';

    // IF disasterType is valid ...
    var isValid = CC.DISASTER_TYPES.some(function (t) { return t.id === value; });

    if (!isValid) {
      // ELSE: DISPLAY "Invalid disaster type", "Please select again"
      setError('type-field', true);
      trace(3, 4);
      return;
    }

    state.type = value;
    renderInstructions();
    trace(6);                                  // steps 04 + 05 done, now 06
    showStage(2);
  }

  /* Step 05: show the right instructions for the chosen disaster */
  function renderInstructions() {
    var type = u.type(state.type);
    var tips = CC.SAFETY_GUIDES[state.type].during.slice(0, 3);
    document.getElementById('instant-instructions').innerHTML =
      '<h3>' + CC.icon(type.icon) + 'Do this now: ' + type.name + '</h3>' +
      '<ul>' + tips.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>';
  }

  /* =====================================================
     STAGE 2: LOCATION + DETAILS (step 06)
     ===================================================== */
  function buildNeeds() {
    document.getElementById('needs-choices').innerHTML = CC.NEEDS.map(function (n) {
      return '<label class="pill"><input type="checkbox" name="needs" value="' + n.id + '">' +
        '<span>' + CC.icon(n.icon) + n.name + '</span></label>';
    }).join('');
  }

  function setupPickMap() {
    if (pickMap) { pickMap.invalidateSize(); return; }     // already created
    pickMap = CC.map.create('pick-map', { zoom: 12 });
    if (!pickMap) return;
    // Tap/click on the map = drop a pin there
    pickMap.on('click', function (e) {
      setPoint({ lat: e.latlng.lat, lng: e.latlng.lng }, 'map');
    });
    if (state.point) setPoint(state.point, state.pointSource);
  }

  function setPoint(point, source) {
    state.point = { lat: point.lat, lng: point.lng };
    state.pointSource = source;
    setError('location-field', false);

    var status = document.getElementById('gps-status');
    status.textContent = (source === 'gps' ? 'GPS location found' + (point.accuracy ? ' (±' + point.accuracy + ' m)' : '') : 'Pin dropped on the map') +
      ': ' + point.lat.toFixed(4) + ', ' + point.lng.toFixed(4);
    if (!CC.location.inRegion(point)) {
      status.textContent += '. You are outside the Coimbatore demo area, so the nearest demo help centre may be far away.';
    }

    if (pickMap) {
      if (pickMarker) pickMarker.remove();
      pickMarker = CC.map.pin(pickMap, point.lat, point.lng, 'you');
      pickMap.setView([point.lat, point.lng], Math.max(pickMap.getZoom(), 14));
    }
  }

  function onGpsClick() {
    var btn = document.getElementById('gps-btn');
    var status = document.getElementById('gps-status');
    btn.disabled = true;
    status.textContent = 'Finding your location…';

    CC.location.get()
      .then(function (point) { setPoint(point, 'gps'); })
      .catch(function (err) { status.textContent = err.message; })
      .finally(function () { btn.disabled = false; });
  }

  /* Photos from phones are huge (3 to 5 MB). We shrink them with a
     <canvas> to max 480 px wide so they fit in localStorage. */
  function onPhotoChange(event) {
    var file = event.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, 480 / img.width);
        var canvas = document.createElement('canvas');
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        state.photo = canvas.toDataURL('image/jpeg', 0.6);
        var preview = document.getElementById('photo-preview');
        preview.src = state.photo;
        preview.alt = 'Preview of your photo';
        preview.hidden = false;
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function onDetailsSubmit(event) {
    event.preventDefault();

    var label = document.getElementById('location-label').value.trim();
    var details = document.getElementById('details').value.trim();
    var severity = document.querySelector('input[name="severity"]:checked');
    var people = document.getElementById('people').value;
    var contact = document.getElementById('contact').value.trim();
    var mapWorks = typeof L !== 'undefined';

    // Validate every field, then stop if any failed
    var errors = [
      setError('location-field', !state.point && (mapWorks || label.length < 3)),
      setError('details-field', details.length < 10),
      setError('severity-field', !severity),
      setError('people-field', people === '' || Number(people) < 0 || Number(people) > 5000),
      setError('contact-field', contact !== '' && !/^[6-9]\d{9}$/.test(contact))
    ];

    if (errors.indexOf(true) !== -1) {
      var firstError = document.querySelector('#stage-2 .has-error');
      firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
      CC.toast('Check the highlighted fields', 'error');
      return;
    }

    // Steps 07 + 08: find the nearest help and send the alert
    var location = state.point
      ? { label: label || (state.pointSource === 'gps' ? 'GPS location' : 'Pinned location'), lat: state.point.lat, lng: state.point.lng }
      : { label: label, lat: CC.REGION.lat, lng: CC.REGION.lng, approximate: true };

    var incident = CC.incidents.create({
      type: state.type,
      severity: severity.value,
      location: location,
      details: details,
      people: people,
      needs: u.$$('input[name="needs"]:checked').map(function (c) { return c.value; }),
      photo: state.photo,
      contact: contact
    });

    state.incidentId = incident.id;
    renderSent(incident);
    renderSafety(incident);
    trace(9);
    showStage(3);
    CC.toast('Alert sent to the response team');
  }

  /* =====================================================
     STAGE 3: HELP IDENTIFIED + ALERT SENT (07, 08)
     ===================================================== */
  function renderSent(incident) {
    var centre = u.byId(CC.HELP_CENTRES, incident.centreId);
    var km = incident.location.approximate ? null : u.distanceKm(incident.location, centre);

    document.getElementById('sent-id').textContent = 'Report ' + incident.id + ' · ' + u.type(incident.type).name;
    document.getElementById('sent-to').innerHTML =
      'Your alert went to the nearest team that handles this emergency: <strong>' + centre.name + '</strong>' +
      (km !== null ? ', ' + u.formatDistance(km) + ' away.' : '. Your exact location was not shared, so they may call you.');

    var call = document.getElementById('call-centre');
    call.href = 'tel:' + centre.phone;
    call.innerHTML = CC.icon('phone') + 'Call ' + centre.kind.toLowerCase() + ' (' + centre.phone + ')';

    // Map showing you, the help centre and the line between
    setTimeout(function () {
      var map = CC.map.create('sent-map', { zoom: 13 });
      if (!map) return;
      CC.map.pin(map, incident.location.lat, incident.location.lng, incident.severity, '<strong>You</strong>' + u.escape(incident.location.label), true);
      CC.map.pin(map, centre.lat, centre.lng, 'centre', '<strong>' + centre.name + '</strong>' + centre.kind);
      L.polyline([[incident.location.lat, incident.location.lng], [centre.lat, centre.lng]], { color: '#0B32CF', weight: 3, dashArray: '6 8' }).addTo(map);
      CC.map.fit(map, [incident.location, centre]);
    }, 50);
  }

  /* =====================================================
     STAGE 4: SAFETY + EVACUATION (step 09)
     ===================================================== */
  function renderSafety(incident) {
    var guide = CC.SAFETY_GUIDES[incident.type];
    var list = function (items) { return '<ul>' + items.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>'; };

    document.getElementById('safety-cols').innerHTML =
      '<div class="panel"><h3>While you wait</h3>' + list(guide.during) + '</div>' +
      '<div class="panel"><h3>After it passes</h3>' + list(guide.after) + '</div>';

    // Evacuation: nearest shelter that still has space
    var shelters = CC.db.all('shelters')
      .filter(function (s) { return s.occupied < s.capacity; })
      .map(function (s) { return { shelter: s, km: u.distanceKm(incident.location, s) }; })
      .sort(function (a, b) { return a.km - b.km; });

    var box = document.getElementById('shelter-pick');
    if (!shelters.length) {
      box.innerHTML = '<p>All demo shelters are full. Call 1077 for the district control room.</p>';
      return;
    }
    var best = shelters[0];
    var free = best.shelter.capacity - best.shelter.occupied;
    box.innerHTML =
      '<h3>' + CC.icon('house') + 'Nearest shelter with space</h3>' +
      '<p><strong>' + best.shelter.name + '</strong> is ' + u.formatDistance(best.km) + ' away, with ' + free + ' places free.</p>' +
      '<div class="shelter-pick__actions">' +
        '<a class="btn btn--secondary btn--sm" target="_blank" rel="noopener" href="' + CC.map.directionsUrl(best.shelter, incident.location.approximate ? null : incident.location) + '">' + CC.icon('navigation') + 'Directions</a>' +
        '<a class="btn btn--ghost btn--sm" href="shelters.html">See all shelters</a>' +
      '</div>';
  }

  /* =====================================================
     STAGE 5: MONITOR UNTIL RESOLVED (10, 11, 12)
     ===================================================== */
  function renderTrack() {
    var view = document.getElementById('track-view');

    // No report chosen → list this device's reports
    if (!state.incidentId) {
      var mine = CC.db.getValue('myReports', [])
        .map(function (id) { return CC.db.get('incidents', id); })
        .filter(Boolean);

      if (!mine.length) {
        view.innerHTML = '<div class="empty"><p>You have not sent a report from this device yet.</p><br>' +
          '<a class="btn btn--primary" href="report.html">' + CC.icon('siren') + 'Report an emergency</a></div>';
        return;
      }
      view.innerHTML = '<p class="muted" style="margin-bottom:var(--space-4)">Reports sent from this device:</p><div class="my-reports">' +
        mine.map(function (inc) {
          return '<a class="my-report" href="report.html?track=' + inc.id + '"><span><strong>' + inc.id + '</strong> · ' + u.type(inc.type).name +
            ' · ' + u.timeAgo(inc.createdAt) + '</span>' + u.statusBadge(inc.status) + '</a>';
        }).join('') + '</div>';
      return;
    }

    var inc = CC.db.get('incidents', state.incidentId);
    if (!inc) {
      view.innerHTML = '<div class="empty">Report ' + u.escape(state.incidentId) + ' was not found. It may have been cleared by a demo reset.</div>';
      return;
    }

    var team = inc.teamId ? CC.db.get('teams', inc.teamId) : null;
    var centre = u.byId(CC.HELP_CENTRES, inc.centreId);
    var currentIndex = CC.STATUS_FLOW.indexOf(inc.status);
    var resolved = inc.status === 'resolved';

    // Step 10: check if resolved → step 12 (stop) or step 11 (keep monitoring)
    trace(resolved ? 13 : 11);

    var icons = { 'reported': 'radio-tower', 'on-the-way': 'route', 'reached': 'map-pin', 'resolved': 'shield-check' };
    var timeline = CC.STATUS_FLOW.map(function (status, i) {
      var update = inc.updates.filter(function (x) { return x.status === status; }).pop();
      var cls = i < currentIndex || resolved ? 'is-done' : i === currentIndex ? 'is-now' : '';
      return '<li class="' + cls + '"><span class="timeline__dot">' + CC.icon(icons[status]) + '</span>' +
        '<div><strong>' + CC.STATUS_NAMES[status] + '</strong>' +
        '<small>' + (update ? u.clock(update.time) + ' · ' + u.escape(update.note) : 'Waiting') + '</small></div></li>';
    }).join('');

    view.innerHTML =
      '<div class="track-head">' +
        '<div><h3>' + inc.id + ' · ' + u.type(inc.type).name + '</h3>' +
        '<p>' + u.escape(inc.location.label) + ' · sent ' + u.timeAgo(inc.createdAt) + ' to ' + centre.name + '</p></div>' +
        u.statusBadge(inc.status) +
      '</div>' +
      '<div class="track-body">' +
        (resolved
          ? '<div class="resolved-banner"><h3>Emergency resolved</h3><p>The response team has closed this report. Stay safe, and follow the after-care advice on the Alerts page.</p></div>'
          : '<p class="notice" style="margin-bottom:var(--space-5)">' + CC.icon('refresh-cw') + '<span>Monitoring live. This page updates by itself when the response team changes the status' + (team ? '. <strong>' + team.name + '</strong> is assigned' : '') + '.</span></p>') +
        '<ol class="timeline" role="list">' + timeline + '</ol>' +
        '<div class="track-actions">' +
          (inc.markedSafe
            ? '<span class="badge badge--resolved">You marked yourself safe</span>'
            : '<button class="btn btn--lime btn--sm" type="button" id="safe-btn">' + CC.icon('shield-check') + 'Mark me safe</button>') +
          (resolved
            ? '<a class="btn btn--primary btn--sm" href="report.html">' + CC.icon('plus') + 'Report another emergency</a>'
            : '<a class="btn btn--secondary btn--sm" target="_blank" href="dashboard.html?focus=' + inc.id + '">' + CC.icon('layout-dashboard') + 'Open responder view</a>' +
              '<button class="btn btn--ghost btn--sm" type="button" id="simulate-btn"' + (simulating ? ' disabled' : '') + '>' + CC.icon('refresh-cw') + (simulating ? 'Demo running…' : 'Run demo response') + '</button>') +
        '</div>' +
      '</div>';

    var safeBtn = document.getElementById('safe-btn');
    if (safeBtn) safeBtn.addEventListener('click', function () { markSafe(inc); });
    var simBtn = document.getElementById('simulate-btn');
    if (simBtn) simBtn.addEventListener('click', function () { simulate(inc.id); });
  }

  /* User story 05: mark myself safe and tell my family */
  function markSafe(inc) {
    CC.db.update('incidents', inc.id, { markedSafe: true });
    var text = 'I am safe. I reported an emergency (' + inc.id + ') through Crisis Connect and help has been informed.';
    if (navigator.share) {
      navigator.share({ title: 'I am safe', text: text }).catch(function () {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(function () {
        CC.toast('Message copied. Paste it to your family.');
      });
    }
  }

  /* DEMO ONLY: plays the responder's part, so the live tracking
     can be shown on one screen. In real use, responders update
     the status from the dashboard. */
  function simulate(id) {
    simulating = true;
    renderTrack();

    function nextStep() {
      var inc = CC.db.get('incidents', id);
      if (!inc || inc.status === 'resolved') { simulating = false; renderTrack(); return; }

      if (inc.status === 'reported') {
        var team = CC.incidents.suggestTeam(inc);
        if (team) CC.incidents.assignTeam(id, team.id);
        else CC.incidents.setStatus(id, 'on-the-way', 'A team is on the way');
      } else {
        CC.incidents.setStatus(id, CC.incidents.nextStatus(inc.status));
      }
      setTimeout(nextStep, 3500);
    }
    setTimeout(nextStep, 1500);
  }

  /* =====================================================
     START (step 01): set everything up
     ===================================================== */
  function init() {
    buildTypeMenu();
    buildNeeds();

    document.getElementById('stage-1').addEventListener('submit', onTypeSubmit);
    document.getElementById('stage-2').addEventListener('submit', onDetailsSubmit);
    document.getElementById('gps-btn').addEventListener('click', onGpsClick);
    document.getElementById('photo').addEventListener('change', onPhotoChange);

    // "Back" and "Next" buttons
    u.$$('[data-back]').forEach(function (b) {
      b.addEventListener('click', function () { trace(3); showStage(Number(b.dataset.back)); });
    });
    u.$$('[data-goto]').forEach(function (b) {
      b.addEventListener('click', function () {
        var n = Number(b.dataset.goto);
        if (n === 5) renderTrack();
        showStage(n);
      });
    });

    // Clear field errors as soon as the user types
    ['details', 'people', 'contact', 'location-label'].forEach(function (id) {
      document.getElementById(id).addEventListener('input', function () {
        this.closest('.field').classList.remove('has-error');
      });
    });
    u.$$('input[name="severity"]').forEach(function (r) {
      r.addEventListener('change', function () { setError('severity-field', false); });
    });

    // Monitoring loop (step 11): re-check whenever data changes + every 20 s
    CC.db.onChange(function (key) {
      if (key === 'incidents' && !document.getElementById('stage-5').hidden) renderTrack();
    });
    setInterval(function () {
      if (!document.getElementById('stage-5').hidden) renderTrack();
    }, 20000);

    // Phones: keep the trace panel folded so the form comes first
    if (window.matchMedia('(max-width: 1039px)').matches) {
      document.querySelector('.trace details').removeAttribute('open');
    }

    // Opened from SOS or a tracking link? (report.html?track=CC-1046)
    var trackId = u.query('track');
    if (trackId || window.location.hash === '#track') {
      state.incidentId = trackId;
      renderTrack();
      if (!trackId) trace(10);
      [1, 2, 3, 4].forEach(function (i) { document.getElementById('stage-' + i).hidden = true; });
      document.getElementById('stage-5').hidden = false;
      u.$$('#stepper li').forEach(function (li) { li.className = li.dataset.stage === '5' ? 'is-current' : 'is-done'; });
      return;
    }

    trace(3);        // 01 Start + 02 Menu are done; waiting for 03
    showStage(1, true);
  }

  init();
})();
