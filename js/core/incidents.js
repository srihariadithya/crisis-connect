/* =========================================================
   incidents.js: the RULES for emergency reports
   ---------------------------------------------------------
   Report page, SOS button and dashboard all use these
   functions, so the logic is written once and shared.
   ========================================================= */

window.CC = window.CC || {};

CC.incidents = {

  /* ALGORITHM STEP 07: identify the nearest emergency service.
     Only centres that handle this disaster type are checked,
     then we keep the one with the smallest distance. */
  nearestHelp: function (type, point) {
    if (!point) return null;
    var best = null;
    CC.HELP_CENTRES.forEach(function (centre) {
      if (centre.handles.indexOf(type) === -1) return;   // can't handle this type
      var km = CC.utils.distanceKm(point, centre);
      if (!best || km < best.km) best = { centre: centre, km: km };
    });
    return best;
  },

  /* ALGORITHM STEP 08: create the report and "send the alert".
     In a real system this would go to a server; here it is
     saved to the shared store, so the dashboard receives it. */
  create: function (data) {
    var now = Date.now();
    var nearest = CC.incidents.nearestHelp(data.type, data.location);
    var incident = {
      id: CC.db.nextIncidentId(),
      type: data.type,
      severity: data.severity || 'high',
      status: 'reported',
      teamId: null,
      location: data.location,          // { label, lat, lng }
      details: data.details || '',
      people: Number(data.people) || 0,
      needs: data.needs || [],
      photo: data.photo || null,
      contact: data.contact || '',
      source: data.source || 'form',    // 'form' or 'sos'
      centreId: nearest ? nearest.centre.id : 'hc8',
      createdAt: now,
      updates: [{ status: 'reported', time: now, note: 'Alert sent to ' + (nearest ? nearest.centre.name : 'District Emergency Operations Centre') }]
    };
    CC.db.add('incidents', incident);

    // Remember which reports came from THIS device (for tracking)
    var mine = CC.db.getValue('myReports', []);
    mine.unshift(incident.id);
    CC.db.setValue('myReports', mine);

    return incident;
  },

  /* PROGRESS TRACKING: move a report to a new status */
  setStatus: function (id, status, note) {
    var incident = CC.db.get('incidents', id);
    if (!incident) return null;

    incident.updates.push({ status: status, time: Date.now(), note: note || CC.STATUS_NAMES[status] });

    // When the emergency is resolved, the team becomes free again
    if (status === 'resolved' && incident.teamId) {
      CC.db.update('teams', incident.teamId, { available: true });
    }
    return CC.db.update('incidents', id, { status: status, updates: incident.updates });
  },

  /* Dispatcher assigns a team → status becomes "Help on the way" */
  assignTeam: function (id, teamId) {
    var team = CC.db.get('teams', teamId);
    CC.db.update('teams', teamId, { available: false });
    CC.db.update('incidents', id, { teamId: teamId });
    return CC.incidents.setStatus(id, 'on-the-way', team.name + ' is on the way');
  },

  /* Which kind of team fits each disaster type best */
  TEAM_FOR_TYPE: { flood: 'Boat rescue', fire: 'Fire', earthquake: 'Rescue', cyclone: 'Rescue', other: 'Medical' },

  /* Suggest a free team: the right kind first, otherwise any free team */
  suggestTeam: function (incident) {
    var free = CC.db.all('teams').filter(function (t) { return t.available; });
    var wanted = CC.incidents.TEAM_FOR_TYPE[incident.type];
    return free.find(function (t) { return t.kind === wanted; }) || free[0] || null;
  },

  /* Next status in the flow, or null if already resolved */
  nextStatus: function (status) {
    var i = CC.STATUS_FLOW.indexOf(status);
    return i < CC.STATUS_FLOW.length - 1 ? CC.STATUS_FLOW[i + 1] : null;
  }
};
