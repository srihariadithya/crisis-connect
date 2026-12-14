# Crisis Connect

**Multi-disaster management & emergency response.** One place for people, rescue teams and authorities during floods, earthquakes, cyclones, fires and other emergencies.

A front-end project for *Software Development Practices* by **Team ResQTech**, built with plain HTML, CSS and JavaScript (no frameworks, no build step).

![Crisis Connect home page](docs/screenshot-home.jpg)

## What it does

| Page | What you can do |
| --- | --- |
| **Home** (`index.html`) | See the live situation, the core features and how a report moves from start to resolved |
| **Report emergency** (`report.html`) | Report an emergency in 5 stages that follow our algorithm, with a live **Algorithm trace** panel; then track it until it is resolved |
| **Dashboard** (`dashboard.html`) | Incidents ranked by priority, live map, assign teams, update status, allocate resources, broadcast alerts, update shelter capacity |
| **Shelters** (`shelters.html`) | Find shelters with space, sorted by distance, with supply needs and directions |
| **Alerts & safety** (`alerts.html`) | Authority alerts, live weather warnings, recent earthquakes near India, safety guides, emergency helplines |
| **Volunteer** (`volunteer.html`) | Register skills → get matched to nearby tasks → help; donors and NGOs pledge supplies |

A red **SOS** button on every page sends a critical report with your GPS location in one tap.

![Report page with the algorithm trace](docs/screenshot-report.jpg)

## How the report flow follows our algorithm

`Start → Display menu → Get disaster type → Check type (invalid → select again) → Show instructions → Get location & details → Find nearest help → Send alert → Show safety & evacuation info → Monitor until resolved → Completion message → Stop`

The nearest help centre is found with the **Haversine formula**; the dashboard ranks incidents with a **priority score** (severity + waiting time + people affected + a boost if no team is assigned yet).

## Run it

1. Open this folder in VS Code.
2. Install the **Live Server** extension.
3. Right-click `index.html` → **Open with Live Server**.

Or open it online: `https://<your-username>.github.io/crisis-connect/` (GitHub Pages).

The map and live weather / earthquake data need internet. Open the site through Live Server or GitHub Pages, not by double-clicking the file: OpenStreetMap's tile servers refuse map requests from `file://` pages. Safety guides and helplines work offline.

**Tip:** open `report.html` and `dashboard.html` side by side. When the dashboard assigns a team or changes a status, the citizen's tracking page updates live.

## Built with

- **HTML5:** semantic tags, accessible forms, `<dialog>`, `<details>`
- **CSS3:** custom properties (design tokens), Grid, Flexbox, `clamp()`, media queries, masks for the torn-paper edges
- **JavaScript (ES6):** DOM, events, `localStorage` as a small database, `fetch` with `async/await`, Geolocation, FileReader + canvas

**Free, keyless APIs and libraries**

- [Leaflet](https://leafletjs.com/): interactive maps (in `vendor/leaflet`, BSD-2 licence)
- [OpenStreetMap](https://www.openstreetmap.org/copyright) map tiles (no key), made grey with a CSS filter to match the design. Optional: paste a free [CARTO](https://carto.com/basemaps/apikey/) key into `js/components/map.js` for CARTO's grey style
- [Open-Meteo](https://open-meteo.com/): weather forecast for heavy rain, wind and heat warnings (IMD rainfall categories)
- [USGS Earthquake API](https://earthquake.usgs.gov/fdsnws/event/1/): earthquakes of magnitude 3.5+ near India
- Browser Geolocation API: GPS for SOS, reports and shelters

## Folder structure

```
crisis-connect/
├── *.html              one file per page
├── css/
│   ├── base/           variables (design tokens), reset, typography
│   ├── layout/         grid, header, footer
│   ├── components/     buttons, cards, forms, SOS + toasts
│   └── pages/          styles for one page each
├── js/
│   ├── data/           demo data + safety guides
│   ├── core/           helpers, localStorage store, incident rules
│   ├── api/            GPS, weather, earthquakes
│   ├── components/     icons, header/footer, SOS, toasts, map
│   └── pages/          logic for one page each
├── assets/             fonts and images
├── vendor/leaflet/     map library
└── docs/               README screenshots
```

## Demo data

Incidents, response teams, help centres and shelters are **demo data** for areas of Coimbatore, stored in your browser's `localStorage`. Use **Reset demo data** in the footer to start fresh. Emergency helpline numbers (112, 108, 101, 100, 1078, 1070, 1077) are real Indian numbers.

## Credits

Fonts: Bebas Neue and Archivo (SIL Open Font Licence). Icons: [Lucide](https://lucide.dev/) (ISC licence). Disaster photos are illustrative AI-enhanced assets from our project presentation.

Made by **Team ResQTech**
