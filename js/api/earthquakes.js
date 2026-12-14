/* =========================================================
   earthquakes.js: live earthquake feed from USGS
   ---------------------------------------------------------
   The US Geological Survey publishes every earthquake in the
   world as free GeoJSON data, with no API key needed. We ask only
   for quakes of magnitude 3.5+ in the last 7 days in a box
   around India and its neighbours (user story 19).
   ========================================================= */

window.CC = window.CC || {};

CC.quakes = {

  url: function () {
    var weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    return 'https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson' +
      '&starttime=' + weekAgo +
      '&minmagnitude=3.5' +
      '&minlatitude=5&maxlatitude=38&minlongitude=66&maxlongitude=98' +
      '&orderby=time&limit=12';
  },

  recent: async function () {
    try {
      var response = await fetch(CC.quakes.url());
      if (!response.ok) throw new Error('Earthquake service replied ' + response.status);
      var data = await response.json();

      // GeoJSON: each quake is a "feature" with properties + geometry
      var list = data.features.map(function (f) {
        return {
          id: f.id,
          magnitude: f.properties.mag,
          place: f.properties.place || 'Unknown location',
          time: f.properties.time,
          url: f.properties.url,
          lng: f.geometry.coordinates[0],
          lat: f.geometry.coordinates[1],
          depth: Math.round(f.geometry.coordinates[2])
        };
      });
      CC.db.setValue('quakeCache', { list: list, fetchedAt: Date.now() });
      return { list: list, fetchedAt: Date.now() };
    } catch (err) {
      var cached = CC.db.getValue('quakeCache', null);
      if (cached) { cached.fromCache = true; return cached; }
      throw err;
    }
  },

  /* Magnitude → how serious it usually is */
  level: function (mag) {
    if (mag >= 6) return 'critical';
    if (mag >= 5) return 'high';
    if (mag >= 4) return 'moderate';
    return 'low';
  }
};
