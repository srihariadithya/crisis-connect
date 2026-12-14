/* =========================================================
   home.js: live parts of the Home page
   (live incident card + numbers strip)
   ========================================================= */

(function () {
  var u = CC.utils;

  function renderLive() {
    // Active incidents, most urgent first (same priority rule as the dashboard)
    var active = CC.db.all('incidents')
      .filter(function (i) { return i.status !== 'resolved'; })
      .sort(function (a, b) { return u.priority(b) - u.priority(a); });

    var list = document.getElementById('live-list');
    if (!active.length) {
      list.innerHTML = '<li class="empty">No active incidents right now.</li>';
    } else {
      list.innerHTML = active.slice(0, 3).map(function (inc) {
        var type = u.type(inc.type);
        return '<li class="live-item live-item--' + inc.severity + '">' +
          CC.icon(type.icon) +
          '<div><div class="live-item__title">' + type.name + ' · ' + u.escape(inc.location.label) + '</div>' +
          '<div class="live-item__meta">' + u.statusBadge(inc.status) + '<span>' + u.timeAgo(inc.createdAt) + '</span></div></div>' +
        '</li>';
      }).join('');
    }

    // Numbers strip
    var teamsFree = CC.db.all('teams').filter(function (t) { return t.available; }).length;
    var bedsFree = CC.db.all('shelters').reduce(function (sum, s) { return sum + Math.max(s.capacity - s.occupied, 0); }, 0);

    setStat('active', active.length);
    setStat('critical', active.filter(function (i) { return i.severity === 'critical'; }).length);
    setStat('teams', teamsFree);
    setStat('beds', u.number(bedsFree));

    document.getElementById('live-updated').textContent = 'Updated ' + u.clock(Date.now());
  }

  function setStat(name, value) {
    document.querySelector('[data-stat="' + name + '"]').textContent = value;
  }

  renderLive();
  CC.db.onChange(renderLive);           // another tab changed data → refresh
  setInterval(renderLive, 30000);       // keep "5 min ago" times fresh
})();
