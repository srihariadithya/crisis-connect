/* =========================================================
   location.js: GPS using the browser's Geolocation API
   ---------------------------------------------------------
   navigator.geolocation is built into every browser (no API
   key). The browser ASKS the user for permission first.
   It only works on https:// or localhost (and file:// in
   Chrome). This is a browser security rule.
   ========================================================= */

window.CC = window.CC || {};

CC.location = {

  /* Returns a Promise. A Promise is a value that arrives LATER:
     .then() runs on success, .catch() runs on failure.        */
  get: function () {
    return new Promise(function (resolve, reject) {
      if (!('geolocation' in navigator)) {
        reject(new Error('Your browser does not support location.'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        function (position) {
          var point = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: Math.round(position.coords.accuracy)   // metres
          };
          CC.db.setValue('lastLocation', point);   // remember it for next time
          resolve(point);
        },
        function (error) {
          var messages = {
            1: 'Location permission was blocked. Allow it in the address bar, or type your location.',
            2: 'Your location could not be found. Type a landmark instead.',
            3: 'Finding your location took too long. Try again or type a landmark.'
          };
          reject(new Error(messages[error.code] || 'Location is not available.'));
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    });
  },

  /* Last known location, if the user shared it before */
  last: function () { return CC.db.getValue('lastLocation', null); },

  /* Is this point inside our demo region (within 40 km)? */
  inRegion: function (point) {
    return CC.utils.distanceKm(point, CC.REGION) <= 40;
  }
};
