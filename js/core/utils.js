/* =========================================================
   utils.js: small helper functions used by every page
   ========================================================= */

window.CC = window.CC || {};

CC.utils = {

  /* Shortcuts for finding elements, like jQuery's $ */
  $: function (selector, root) { return (root || document).querySelector(selector); },
  $$: function (selector, root) { return Array.from((root || document).querySelectorAll(selector)); },

  /* SECURITY: anything typed by a user is "escaped" before we put
     it into innerHTML, so <script> tags show as text and never run.
     This prevents an attack called XSS (cross-site scripting). */
  escape: function (text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  /* Haversine formula: straight-line distance in km between two
     GPS points on the Earth (a sphere of radius 6371 km). */
  distanceKm: function (a, b) {
    var R = 6371;
    var toRad = function (deg) { return deg * Math.PI / 180; };
    var dLat = toRad(b.lat - a.lat);
    var dLng = toRad(b.lng - a.lng);
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  },

  /* 1.234 → "1.2 km", 0.4 → "400 m" */
  formatDistance: function (km) {
    if (km < 1) return Math.round(km * 1000 / 10) * 10 + ' m';
    return (km < 10 ? km.toFixed(1) : Math.round(km)) + ' km';
  },

  /* Timestamp → "5 min ago" */
  timeAgo: function (time) {
    var mins = Math.round((Date.now() - time) / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return mins + ' min ago';
    var hours = Math.floor(mins / 60);
    if (hours < 24) return hours + ' h ' + (mins % 60) + ' min ago';
    return Math.floor(hours / 24) + ' days ago';
  },

  /* Timestamp → "4:35 pm" */
  clock: function (time) {
    return new Date(time).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  },

  /* 2650 → "2,650" in Indian number format */
  number: function (n) { return Number(n).toLocaleString('en-IN'); },

  /* Finds an item in a list by its id */
  byId: function (list, id) {
    return list.find(function (item) { return item.id === id; });
  },

  /* Reads ?track=CC-1046 style values from the address bar */
  query: function (name) {
    return new URLSearchParams(window.location.search).get(name);
  },

  /* Disaster type id → full type object (name + icon) */
  type: function (id) {
    return CC.utils.byId(CC.DISASTER_TYPES, id) || CC.DISASTER_TYPES[4];
  },

  /* Badge HTML for a severity or a status */
  severityBadge: function (sev) {
    return '<span class="badge badge--' + sev + '">' + CC.SEVERITY[sev].name + '</span>';
  },
  statusBadge: function (status) {
    return '<span class="badge badge--' + status + '">' + CC.STATUS_NAMES[status] + '</span>';
  },

  /* PRIORITY SCORE (user story 07: prioritise by severity)
     severity weight (10 to 100)
     + waiting time (half a point per minute, max 40)
     + people affected (max 20)
     + 50 if no team has been sent yet (it needs action first).
     Higher score = handle first. */
  priority: function (incident) {
    if (incident.status === 'resolved') return -1;
    var waitingMinutes = (Date.now() - incident.createdAt) / 60000;
    return CC.SEVERITY[incident.severity].weight +
           Math.min(waitingMinutes / 2, 40) +
           Math.min(incident.people || 0, 20) +
           (incident.status === 'reported' ? 50 : 0);
  }
};
