/* =========================================================
   toast.js: small pop-up messages at the bottom of the screen
   Usage: CC.toast('Report sent')  or  CC.toast('Failed', 'error')
   ========================================================= */

window.CC = window.CC || {};

CC.toast = function (message, type) {
  var region = document.querySelector('.toast-region');
  if (!region) {
    region = document.createElement('div');
    region.className = 'toast-region';
    region.setAttribute('role', 'status');        // screen readers announce it
    region.setAttribute('aria-live', 'polite');
    document.body.appendChild(region);
  }

  var toast = document.createElement('div');
  toast.className = 'toast' + (type === 'error' ? ' toast--error' : '');
  toast.innerHTML = CC.icon(type === 'error' ? 'octagon-alert' : 'circle-check') +
                    '<span>' + CC.utils.escape(message) + '</span>';
  region.appendChild(toast);

  // Remove the toast after 4 seconds
  setTimeout(function () { toast.remove(); }, 4000);
};
