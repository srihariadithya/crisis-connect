/* =========================================================
   layout.js: builds the header, footer and SOS button
   ---------------------------------------------------------
   Instead of copy-pasting the same navbar into 6 HTML files,
   we write it ONCE here and insert it into every page.
   This idea is called DRY: "Don't Repeat Yourself".
   Each page only needs:
     <body data-page="home">  <div id="site-header"></div> ...
   ========================================================= */

window.CC = window.CC || {};

CC.layout = (function () {

  var PAGES = [
    { id: 'home',      href: 'index.html',     name: 'Home' },
    { id: 'report',    href: 'report.html',    name: 'Report emergency' },
    { id: 'dashboard', href: 'dashboard.html', name: 'Dashboard' },
    { id: 'shelters',  href: 'shelters.html',  name: 'Shelters' },
    { id: 'alerts',    href: 'alerts.html',    name: 'Alerts & safety' },
    { id: 'volunteer', href: 'volunteer.html', name: 'Volunteer' }
  ];

  /* Our logo: a blue tile with a white "plus" (help) and a lime dot (signal) */
  var LOGO =
    '<svg viewBox="0 0 32 32" aria-hidden="true">' +
      '<rect width="32" height="32" rx="6" fill="#0B32CF"/>' +
      '<circle cx="20" cy="12" r="7" fill="#D4DC2E"/>' +
      '<path d="M9 16h14M16 9v14" stroke="#fff" stroke-width="4" stroke-linecap="round"/>' +
    '</svg>';

  function headerHTML(current) {
    var links = PAGES.map(function (p) {
      var active = p.id === current ? ' aria-current="page"' : '';
      return '<a href="' + p.href + '"' + active + '>' + p.name + '</a>';
    }).join('');

    return '' +
      '<a class="skip-link" href="#main">Skip to content</a>' +
      '<header class="site-header">' +
        '<div class="container site-header__inner">' +
          '<a class="brand" href="index.html" aria-label="Crisis Connect home">' + LOGO +
            '<span class="brand__name">Crisis Connect</span></a>' +
          '<nav class="nav" id="main-nav" aria-label="Main">' + links + '</nav>' +
          '<div class="header-actions">' +
            '<a class="btn btn--call" href="tel:112"><i data-icon="phone"></i>Call 112</a>' +
            '<button class="menu-toggle" type="button" aria-controls="main-nav" aria-expanded="false" aria-label="Open menu">' +
              '<i data-icon="menu"></i></button>' +
          '</div>' +
        '</div>' +
      '</header>';
  }

  function footerHTML() {
    var helplines = CC.HELPLINES.map(function (h) {
      return '<a class="helpline" href="tel:' + h.number + '">' +
        '<span class="helpline__num">' + h.number + '</span>' +
        '<span class="helpline__name">' + h.name + '</span></a>';
    }).join('');

    var links = PAGES.map(function (p) {
      return '<a href="' + p.href + '">' + p.name + '</a>';
    }).join('');

    return '' +
      '<footer class="site-footer on-dark">' +
        '<div class="photo-strip" style="background-image:url(assets/images/strip-blue.jpg)" role="img" aria-label="Collage of relief work: shelters, supplies and rescue teams"></div>' +
        '<div class="container footer-main">' +
          '<div class="footer-brand">' +
            '<a class="brand" href="index.html">' + LOGO + '<span class="brand__name">Crisis Connect</span></a>' +
            '<p>One place for people, rescue teams and authorities during floods, earthquakes, cyclones, fires and other emergencies.</p>' +
          '</div>' +
          '<div><h2 class="footer-title">Emergency helplines</h2><div class="helplines">' + helplines + '</div></div>' +
          '<div><h2 class="footer-title">Pages</h2><nav class="footer-links" aria-label="Footer">' + links + '</nav></div>' +
        '</div>' +
        '<div class="container footer-bottom">' +
          '<span>A Team ResQTech project · Software Development Practices. Incidents, teams and shelters shown are demo data for the Coimbatore area.</span>' +
          '<button type="button" id="reset-demo">Reset demo data</button>' +
        '</div>' +
      '</footer>';
  }

  /* Mobile menu: show/hide the nav and keep aria-expanded correct */
  function setupMenu() {
    var toggle = document.querySelector('.menu-toggle');
    var nav = document.getElementById('main-nav');
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open);
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      toggle.innerHTML = CC.icon(open ? 'x' : 'menu');
    });
    // Escape key closes the menu
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) toggle.click();
    });
  }

  function setupReset() {
    document.getElementById('reset-demo').addEventListener('click', function () {
      if (confirm('Reset all demo data? Your reports, volunteer profile and changes will be cleared.')) {
        CC.db.reset();
        window.location.reload();
      }
    });
  }

  /* Runs on every page */
  function init() {
    var page = document.body.dataset.page;
    document.getElementById('site-header').outerHTML = headerHTML(page);
    document.getElementById('site-footer').outerHTML = footerHTML();
    setupMenu();
    setupReset();
    CC.sos.init();
    CC.renderIcons();
  }

  return { init: init };
})();

/* "defer" scripts run after the HTML is parsed, so the page is ready */
CC.layout.init();
