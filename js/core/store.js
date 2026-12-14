/* =========================================================
   store.js: our mini "database" built on localStorage
   ---------------------------------------------------------
   localStorage saves text in the browser, even after it is
   closed. It only stores strings, so we convert arrays to
   text with JSON.stringify() and back with JSON.parse().

   Because every page of the site reads the same localStorage,
   a report sent on report.html appears on dashboard.html,
   and if both are open in two tabs, the "storage" event
   updates the other tab LIVE.
   ========================================================= */

window.CC = window.CC || {};

(function () {
  var PREFIX = 'crisisConnect.';
  var VERSION = '3';   // change this to force fresh demo data

  /* Collections and the seed data each one starts with */
  var COLLECTIONS = {
    incidents: function () { return withTimes(CC.SEED_INCIDENTS); },
    teams:     function () { return copy(CC.SEED_TEAMS); },
    resources: function () { return copy(CC.SEED_RESOURCES); },
    shelters:  function () { return copy(CC.SEED_SHELTERS); },
    alerts:    function () { return withTimes(CC.SEED_ALERTS); },
    tasks:     function () { return copy(CC.SEED_TASKS); },
    needs:     function () { return copy(CC.SEED_NEEDS); }
  };

  function copy(data) { return JSON.parse(JSON.stringify(data)); }

  /* Converts "minutesAgo" in the seed data into real timestamps */
  function withTimes(list) {
    return copy(list).map(function (item) {
      item.createdAt = Date.now() - item.minutesAgo * 60000;
      delete item.minutesAgo;
      if (item.status) {
        item.updates = [{ status: 'reported', time: item.createdAt, note: 'Report received' }];
        if (item.status !== 'reported') {
          item.updates.push({ status: item.status, time: item.createdAt + 8 * 60000, note: CC.STATUS_NAMES[item.status] });
        }
      }
      return item;
    });
  }

  function read(key, fallback) {
    try {
      var text = localStorage.getItem(PREFIX + key);
      return text ? JSON.parse(text) : fallback;
    } catch (err) {
      return fallback;   // storage blocked or broken → use default
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch (err) {
      console.warn('Could not save to localStorage', err);
    }
    // Tell THIS tab that data changed (other tabs get the "storage" event)
    document.dispatchEvent(new CustomEvent('cc:change', { detail: { key: key } }));
  }

  /* Fill the database with seed data the first time (or after a reset) */
  function seed(force) {
    if (!force && read('version') === VERSION) return;
    Object.keys(COLLECTIONS).forEach(function (name) {
      localStorage.setItem(PREFIX + name, JSON.stringify(COLLECTIONS[name]()));
    });
    localStorage.setItem(PREFIX + 'version', JSON.stringify(VERSION));
  }

  CC.db = {
    /* Get a whole collection, e.g. CC.db.all('incidents') */
    all: function (name) { return read(name, []); },

    save: function (name, list) { write(name, list); },

    get: function (name, id) { return CC.utils.byId(CC.db.all(name), id); },

    /* Add an item to the START of a list */
    add: function (name, item) {
      var list = CC.db.all(name);
      list.unshift(item);
      write(name, list);
      return item;
    },

    /* Change some fields of one item: CC.db.update('teams', 't2', { available: false }) */
    update: function (name, id, changes) {
      var list = CC.db.all(name);
      var item = CC.utils.byId(list, id);
      if (!item) return null;
      Object.assign(item, changes);
      write(name, list);
      return item;
    },

    /* Small single values (my profile, my report ids...) */
    getValue: function (key, fallback) { return read(key, fallback); },
    setValue: function (key, value) { write(key, value); },

    /* Run `callback` whenever data changes, in this tab or another tab */
    onChange: function (callback) {
      document.addEventListener('cc:change', function (e) { callback(e.detail.key); });
      window.addEventListener('storage', function (e) {
        if (e.key && e.key.indexOf(PREFIX) === 0) callback(e.key.slice(PREFIX.length));
      });
    },

    /* Next incident id: CC-1046, CC-1047 ... */
    nextIncidentId: function () {
      var max = CC.db.all('incidents').reduce(function (m, inc) {
        return Math.max(m, parseInt(inc.id.split('-')[1], 10));
      }, 1040);
      return 'CC-' + (max + 1);
    },

    /* Footer button: wipe everything and start the demo fresh */
    reset: function () {
      Object.keys(localStorage)
        .filter(function (k) { return k.indexOf(PREFIX) === 0; })
        .forEach(function (k) { localStorage.removeItem(k); });
      seed(true);
    }
  };

  seed(false);
})();
