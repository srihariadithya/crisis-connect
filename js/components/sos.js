/* =========================================================
   sos.js: ONE-TAP SOS (user story 02)
   ---------------------------------------------------------
   A red button on every page. It opens a confirm dialog,
   reads the GPS location and sends a critical report in one
   step. If GPS fails, the SOS is still sent without exact
   coordinates and the person is told to call 112.
   ========================================================= */

window.CC = window.CC || {};

CC.sos = (function () {
  var dialog;

  var DIALOG_HTML =
    '<dialog class="dialog" id="sos-dialog" aria-labelledby="sos-title">' +
      '<div class="dialog__head">' +
        '<h2 id="sos-title">Send SOS</h2>' +
        '<button class="icon-btn" type="button" data-close aria-label="Close"><i data-icon="x"></i></button>' +
      '</div>' +
      '<div class="dialog__body">' +
        '<p>This sends your GPS location to the nearest response team as a <strong>critical emergency</strong>. Use it only when you need help now.</p>' +
        '<div class="sos-status" id="sos-status" aria-live="assertive"></div>' +
        '<div class="dialog__actions">' +
          '<button class="btn btn--danger btn--block" type="button" id="sos-send"><i data-icon="siren"></i>Send SOS with my location</button>' +
          '<a class="btn btn--secondary btn--block" href="tel:112"><i data-icon="phone"></i>Call 112 instead</a>' +
          '<a class="btn btn--ghost btn--block" href="report.html">Report with full details</a>' +
        '</div>' +
      '</div>' +
    '</dialog>';

  function setStatus(icon, text, spinning) {
    document.getElementById('sos-status').innerHTML =
      CC.icon(icon, spinning ? 'spin' : '') + '<span>' + text + '</span>';
  }

  function send(location) {
    var incident = CC.incidents.create({
      type: 'other',
      severity: 'critical',
      source: 'sos',
      location: location,
      details: 'One-tap SOS. Person needs help immediately.',
      people: 1,
      needs: ['rescue']
    });
    setStatus('circle-check', 'SOS ' + incident.id + ' sent. Opening live tracking…');
    setTimeout(function () {
      window.location.href = 'report.html?track=' + incident.id;
    }, 1200);
  }

  function onSend() {
    var button = document.getElementById('sos-send');
    button.disabled = true;
    setStatus('loader-circle', 'Finding your location…', true);

    CC.location.get()
      .then(function (point) {
        send({ label: 'GPS location (±' + point.accuracy + ' m)', lat: point.lat, lng: point.lng });
      })
      .catch(function (err) {
        // Still send the SOS: help without a location is better than no help
        setStatus('triangle-alert', err.message + ' Sending SOS without GPS. Please also call 112.');
        setTimeout(function () {
          send({ label: 'Location not shared, call back needed', lat: CC.REGION.lat, lng: CC.REGION.lng, approximate: true });
        }, 1800);
      });
  }

  function init() {
    // Floating button
    var fab = document.createElement('button');
    fab.className = 'sos-fab';
    fab.type = 'button';
    fab.setAttribute('aria-haspopup', 'dialog');
    fab.innerHTML = '<i data-icon="siren"></i>SOS';
    document.body.appendChild(fab);

    // Dialog
    document.body.insertAdjacentHTML('beforeend', DIALOG_HTML);
    dialog = document.getElementById('sos-dialog');

    fab.addEventListener('click', function () {
      document.getElementById('sos-status').innerHTML = '';
      document.getElementById('sos-send').disabled = false;
      dialog.showModal();             // native <dialog>: traps focus, Esc closes
    });
    dialog.querySelector('[data-close]').addEventListener('click', function () { dialog.close(); });
    document.getElementById('sos-send').addEventListener('click', onSend);
  }

  return { init: init };
})();
