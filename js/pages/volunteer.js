/* =========================================================
   volunteer.js: Register → Match → Help (PPT slide 5)
   User stories 17 (volunteer) and 18 (donor / NGO pledges)
   ========================================================= */

(function () {
  var u = CC.utils;

  /* Areas of the demo region with their map position */
  var AREAS = [
    { name: 'Gandhipuram',    lat: 11.0168, lng: 76.9674 },
    { name: 'RS Puram',       lat: 11.0089, lng: 76.9504 },
    { name: 'Town Hall',      lat: 10.9935, lng: 76.9610 },
    { name: 'Ukkadam',        lat: 10.9925, lng: 76.9614 },
    { name: 'Peelamedu',      lat: 11.0262, lng: 77.0040 },
    { name: 'Singanallur',    lat: 10.9988, lng: 77.0320 },
    { name: 'Saravanampatti', lat: 11.0780, lng: 76.9997 },
    { name: 'Kuniamuthur',    lat: 10.9636, lng: 76.9532 },
    { name: 'Perur',          lat: 10.9760, lng: 76.9140 },
    { name: 'Vadavalli',      lat: 11.0255, lng: 76.9050 },
    { name: 'Podanur',        lat: 10.9637, lng: 76.9856 }
  ];

  function profile() { return CC.db.getValue('volunteer', null); }
  function myTasks() { return CC.db.getValue('myTasks', []); }   // [{ id, done }]

  /* ---------- Step 1: REGISTER ---------- */
  function buildForm() {
    document.getElementById('v-area').insertAdjacentHTML('beforeend',
      AREAS.map(function (a) { return '<option>' + a.name + '</option>'; }).join(''));
    document.getElementById('skill-choices').innerHTML = CC.SKILLS.map(function (s) {
      return '<label class="pill"><input type="checkbox" name="skills" value="' + s.id + '"><span>' + CC.icon(s.icon) + s.name + '</span></label>';
    }).join('');

    // Fill the form when editing an existing profile
    var p = profile();
    if (p) {
      document.getElementById('v-name').value = p.name;
      document.getElementById('v-area').value = p.area;
      p.skills.forEach(function (id) { document.querySelector('input[name="skills"][value="' + id + '"]').checked = true; });
      p.when.forEach(function (w) { document.querySelector('input[name="when"][value="' + w + '"]').checked = true; });
    }

    // Remove an error as soon as the user fixes that field
    document.getElementById('register-form').addEventListener('input', function (e) {
      var field = e.target.closest('.field');
      if (field) field.classList.remove('has-error');
    });
  }

  function onRegister(e) {
    e.preventDefault();
    var name = document.getElementById('v-name').value.trim();
    var area = document.getElementById('v-area').value;
    var skills = u.$$('input[name="skills"]:checked').map(function (c) { return c.value; });
    var when = u.$$('input[name="when"]:checked').map(function (c) { return c.value; });

    var bad = [
      toggle('name-field', name.length < 2),
      toggle('area-field', !area),
      toggle('skills-field', !skills.length),
      toggle('when-field', !when.length)
    ];
    if (bad.indexOf(true) !== -1) {
      document.querySelector('#register-form .has-error').scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    CC.db.setValue('volunteer', { name: name, area: area, skills: skills, when: when, joinedAt: Date.now() });
    CC.toast('Registered. Here are tasks that match your skills');
    showView();
    window.scrollTo({ top: document.getElementById('match-section').offsetTop - 80, behavior: 'smooth' });
  }

  function toggle(id, isBad) {
    document.getElementById(id).classList.toggle('has-error', isBad);
    return isBad;
  }

  /* ---------- Step 2: MATCH ----------
     Score = number of matching skills (more is better),
     then sort nearer tasks first. Tasks with no matching
     skill are not shown. */
  function matchedTasks(p) {
    var home = AREAS.find(function (a) { return a.name === p.area; });
    var taken = myTasks().map(function (t) { return t.id; });

    return CC.db.all('tasks')
      .filter(function (t) { return taken.indexOf(t.id) === -1; })
      .map(function (t) {
        var matches = t.skills.filter(function (s) { return p.skills.indexOf(s) !== -1; });
        return { task: t, matches: matches, km: u.distanceKm(home, t) };
      })
      .filter(function (m) { return m.matches.length > 0; })
      .sort(function (a, b) { return b.matches.length - a.matches.length || a.km - b.km; });
  }

  function renderProfile(p) {
    var skillTags = p.skills.map(function (id) { return '<span class="tag">' + u.byId(CC.SKILLS, id).name + '</span>'; }).join('');
    document.getElementById('profile-card').innerHTML =
      '<div><h2>Hi, ' + u.escape(p.name) + '</h2><p>' + u.escape(p.area) + ' · free on ' + p.when.join(', ').toLowerCase() + '</p>' +
      '<div class="profile-card__tags">' + skillTags + '</div></div>' +
      '<button class="btn btn--secondary btn--sm" type="button" id="edit-profile">' + CC.icon('user') + 'Edit profile</button>';
    document.getElementById('edit-profile').addEventListener('click', function () {
      document.getElementById('register-section').hidden = false;
      document.getElementById('match-section').hidden = true;
    });
  }

  function renderTasks(p) {
    var list = matchedTasks(p);
    var box = document.getElementById('task-list');
    if (!list.length) {
      box.innerHTML = '<li class="empty">No open tasks match your skills right now. Add "General help" to your skills to see more tasks.</li>';
      return;
    }
    box.innerHTML = list.map(function (m) {
      var t = m.task;
      var full = t.filled >= t.slots;
      var skills = t.skills.map(function (s) {
        return '<span class="tag' + (m.matches.indexOf(s) !== -1 ? ' is-match' : '') + '">' + u.byId(CC.SKILLS, s).name + '</span>';
      }).join('');
      return '<li class="task">' +
        '<div class="task__head"><h3>' + t.title + '</h3><span class="task__match">' + m.matches.length + ' skill match' + (m.matches.length > 1 ? 'es' : '') + '</span></div>' +
        '<div class="task__info"><span>' + CC.icon('map-pin') + t.place + '</span><span>' + CC.icon('route') + u.formatDistance(m.km) + ' from ' + u.escape(p.area) + '</span><span>' + CC.icon('clock') + t.when + '</span></div>' +
        '<div class="task__skills">' + skills + '</div>' +
        '<div class="task__foot">' +
          '<div class="task__slots"><span>' + t.filled + ' of ' + t.slots + ' volunteers</span><div class="meter"><div class="meter__fill" style="width:' + Math.round(t.filled / t.slots * 100) + '%"></div></div></div>' +
          (full ? '<span class="badge badge--low">Full</span>'
                : '<button class="btn btn--primary btn--sm" type="button" data-accept="' + t.id + '">' + CC.icon('check') + 'Accept task</button>') +
        '</div></li>';
    }).join('');
  }

  /* ---------- Step 3: HELP ---------- */
  function renderMyTasks() {
    var mine = myTasks();
    var box = document.getElementById('my-tasks');
    if (!mine.length) {
      box.innerHTML = '<li class="empty">Tasks you accept appear here.</li>';
      return;
    }
    box.innerHTML = mine.map(function (m) {
      var t = CC.db.get('tasks', m.id);
      return '<li class="my-task' + (m.done ? ' is-done' : '') + '">' +
        '<strong>' + t.title + '</strong><small>' + t.place + ' · ' + t.when + '</small>' +
        (m.done
          ? '<span class="badge badge--resolved">Done. Thank you!</span>'
          : '<div class="my-task__actions">' +
              '<button class="btn btn--lime btn--sm" type="button" data-done="' + t.id + '">' + CC.icon('circle-check') + 'Mark done</button>' +
              '<button class="btn btn--ghost btn--sm" type="button" data-withdraw="' + t.id + '">Withdraw</button>' +
            '</div>') +
      '</li>';
    }).join('');
  }

  function accept(id) {
    var t = CC.db.get('tasks', id);
    if (t.filled >= t.slots) return;
    CC.db.update('tasks', id, { filled: t.filled + 1 });
    CC.db.setValue('myTasks', myTasks().concat([{ id: id, done: false }]));
    CC.toast('Task accepted: ' + t.title);
  }

  function withdraw(id) {
    var t = CC.db.get('tasks', id);
    CC.db.update('tasks', id, { filled: Math.max(0, t.filled - 1) });
    CC.db.setValue('myTasks', myTasks().filter(function (m) { return m.id !== id; }));
    CC.toast('You withdrew from ' + t.title);
  }

  function markDone(id) {
    CC.db.setValue('myTasks', myTasks().map(function (m) { return m.id === id ? { id: id, done: true } : m; }));
    CC.toast('Marked as done. Thank you for helping');
  }

  /* ---------- Donor / NGO pledges ---------- */
  function renderNeeds() {
    document.getElementById('needs-grid').innerHTML = CC.db.all('needs').map(function (n) {
      var shelter = CC.db.get('shelters', n.shelterId);
      var pct = Math.min(100, Math.round(n.pledged / n.needed * 100));
      var met = n.pledged >= n.needed;
      return '<div class="panel need' + (met ? ' is-met' : '') + '">' +
        '<div class="need__head">' + CC.icon(n.icon) + '<h3>' + n.item + '</h3></div>' +
        '<p class="need__where">For ' + shelter.name + '</p>' +
        '<div class="need__nums"><span><strong>' + u.number(n.pledged) + '</strong> of ' + u.number(n.needed) + ' ' + n.unit + ' pledged</span><span>' + pct + '%</span></div>' +
        '<div class="meter"><div class="meter__fill" style="width:' + pct + '%"></div></div>' +
        (met
          ? '<span class="badge badge--resolved">Need met. Thank you!</span>'
          : '<form data-need="' + n.id + '" novalidate>' +
              '<label class="visually-hidden" for="q-' + n.id + '">Quantity</label>' +
              '<input class="input" id="q-' + n.id + '" type="number" min="1" placeholder="Quantity">' +
              '<label class="visually-hidden" for="o-' + n.id + '">Your name or organisation</label>' +
              '<input class="input" id="o-' + n.id + '" type="text" maxlength="60" placeholder="Name / NGO">' +
              '<button class="btn btn--secondary btn--sm" type="submit">' + CC.icon('heart-handshake') + 'Pledge</button>' +
            '</form>') +
      '</div>';
    }).join('');
  }

  function pledge(form) {
    var n = CC.db.get('needs', form.dataset.need);
    var qty = parseInt(form.querySelector('input[type="number"]').value, 10);
    var who = form.querySelector('input[type="text"]').value.trim();
    if (!qty || qty < 1) { CC.toast('Enter how many ' + n.unit + ' you can give', 'error'); return; }
    if (!who) { CC.toast('Enter your name or organisation', 'error'); return; }
    CC.db.update('needs', n.id, { pledged: n.pledged + qty });
    CC.toast(who + ' pledged ' + qty + ' ' + n.unit + ' of ' + n.item.toLowerCase());
  }

  /* ---------- Which view to show ---------- */
  function showView() {
    var p = profile();
    document.getElementById('register-section').hidden = !!p;
    document.getElementById('match-section').hidden = !p;
    if (p) {
      renderProfile(p);
      renderTasks(p);
      renderMyTasks();
    }
  }

  /* ---------- Events (event delegation again) ---------- */
  document.getElementById('register-form').addEventListener('submit', onRegister);

  document.getElementById('match-section').addEventListener('click', function (e) {
    var a = e.target.closest('[data-accept]');
    var d = e.target.closest('[data-done]');
    var w = e.target.closest('[data-withdraw]');
    if (a) accept(a.dataset.accept);
    if (d) markDone(d.dataset.done);
    if (w) withdraw(w.dataset.withdraw);
  });

  document.getElementById('needs-grid').addEventListener('submit', function (e) {
    e.preventDefault();
    pledge(e.target);
  });

  CC.db.onChange(function (key) {
    if (key === 'needs') renderNeeds();
    if (key === 'tasks' || key === 'myTasks' || key === 'volunteer') showView();
  });

  buildForm();
  showView();
  renderNeeds();
})();
