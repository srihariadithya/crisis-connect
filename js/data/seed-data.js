/* =========================================================
   seed-data.js: STARTING DATA for the demo
   ---------------------------------------------------------
   We have no backend server (this is a front-end project), so
   the first time the site opens, store.js copies this data into
   the browser's localStorage. After that, every page reads and
   writes localStorage, so all pages share the same live data.

   All places are real areas of Coimbatore, but the incidents,
   teams, shelters and numbers are DEMO DATA, not real events.
   ========================================================= */

window.CC = window.CC || {};

/* Where the demo region is (map centre) */
CC.REGION = {
  name: 'Coimbatore',
  lat: 11.0035,
  lng: 76.9700,
  zoom: 12
};

/* ---------- The five disaster types from our pseudocode menu ---------- */
CC.DISASTER_TYPES = [
  { id: 'flood',      name: 'Flood',           icon: 'waves',          desc: 'Rising water, waterlogging, people stranded' },
  { id: 'earthquake', name: 'Earthquake',      icon: 'activity',       desc: 'Tremors, cracked or collapsed buildings' },
  { id: 'cyclone',    name: 'Cyclone',         icon: 'tornado',        desc: 'Very strong winds, fallen trees and poles' },
  { id: 'fire',       name: 'Fire',            icon: 'flame',          desc: 'Fire, smoke, explosion or gas fire' },
  { id: 'other',      name: 'Other emergency', icon: 'triangle-alert', desc: 'Medical, gas leak, accident or anything else' }
];

CC.SEVERITY = {
  critical: { name: 'Critical', weight: 100 },
  high:     { name: 'High',     weight: 60 },
  moderate: { name: 'Moderate', weight: 30 },
  low:      { name: 'Low',      weight: 10 }
};

/* Progress tracking stages (PPT: on the way → reached → resolved) */
CC.STATUS_FLOW = ['reported', 'on-the-way', 'reached', 'resolved'];
CC.STATUS_NAMES = {
  'reported':   'Reported',
  'on-the-way': 'Help on the way',
  'reached':    'Team reached',
  'resolved':   'Resolved'
};

CC.NEEDS = [
  { id: 'rescue',   name: 'Rescue',       icon: 'ship' },
  { id: 'medical',  name: 'Medical help', icon: 'ambulance' },
  { id: 'food',     name: 'Food',         icon: 'package' },
  { id: 'water',    name: 'Water',        icon: 'droplet' },
  { id: 'shelter',  name: 'Shelter',      icon: 'house' },
  { id: 'medicine', name: 'Medicine',     icon: 'pill' }
];

/* ---------- Emergency services (used to find the NEAREST help) ----------
   `handles` lists which disaster types each centre responds to. */
CC.HELP_CENTRES = [
  { id: 'hc1', name: 'Fire & Rescue Station, Gandhipuram', kind: 'Fire & rescue', lat: 11.0183, lng: 76.9665, phone: '101', handles: ['fire', 'flood', 'earthquake', 'cyclone'] },
  { id: 'hc2', name: 'Fire & Rescue Station, Peelamedu',   kind: 'Fire & rescue', lat: 11.0275, lng: 77.0190, phone: '101', handles: ['fire', 'flood', 'earthquake', 'cyclone'] },
  { id: 'hc3', name: 'Fire & Rescue Station, Kuniamuthur', kind: 'Fire & rescue', lat: 10.9608, lng: 76.9545, phone: '101', handles: ['fire', 'flood', 'earthquake', 'cyclone'] },
  { id: 'hc4', name: 'Flood Rescue Unit, Singanallur',     kind: 'Boat rescue',   lat: 10.9985, lng: 77.0330, phone: '1070', handles: ['flood', 'cyclone'] },
  { id: 'hc5', name: 'Emergency Hospital, Town Hall',      kind: 'Medical',       lat: 10.9940, lng: 76.9625, phone: '108', handles: ['other', 'earthquake', 'fire'] },
  { id: 'hc6', name: 'Emergency Hospital, Saravanampatti', kind: 'Medical',       lat: 11.0770, lng: 77.0010, phone: '108', handles: ['other', 'earthquake', 'fire'] },
  { id: 'hc7', name: 'Police Control Room, RS Puram',      kind: 'Police',        lat: 11.0085, lng: 76.9500, phone: '100', handles: ['other', 'cyclone'] },
  { id: 'hc8', name: 'District Emergency Operations Centre', kind: 'Disaster control', lat: 11.0005, lng: 76.9620, phone: '1077', handles: ['flood', 'earthquake', 'cyclone', 'fire', 'other'] }
];

/* ---------- Response teams the dispatcher can assign ---------- */
CC.SEED_TEAMS = [
  { id: 't1', name: 'Boat Team Alpha',      kind: 'Boat rescue', icon: 'ship',      available: false },
  { id: 't2', name: 'Boat Team Bravo',      kind: 'Boat rescue', icon: 'ship',      available: true  },
  { id: 't3', name: 'Fire Tender 1',        kind: 'Fire',        icon: 'flame',     available: false },
  { id: 't4', name: 'Fire Tender 2',        kind: 'Fire',        icon: 'flame',     available: true  },
  { id: 't5', name: 'Ambulance 108-07',     kind: 'Medical',     icon: 'ambulance', available: true  },
  { id: 't6', name: 'Ambulance 108-12',     kind: 'Medical',     icon: 'ambulance', available: true  },
  { id: 't7', name: 'Search & Rescue Unit', kind: 'Rescue',      icon: 'users',     available: false },
  { id: 't8', name: 'Tree Clearing Crew',   kind: 'Rescue',      icon: 'route',     available: true  }
];

/* ---------- Resources (PPT: ambulances, boats, food, water, medicine) ---------- */
CC.SEED_RESOURCES = [
  { id: 'r1', name: 'Ambulances',      icon: 'ambulance', unit: 'vehicles', total: 12,   available: 7 },
  { id: 'r2', name: 'Rescue boats',    icon: 'ship',      unit: 'boats',    total: 6,    available: 3 },
  { id: 'r3', name: 'Food packets',    icon: 'package',   unit: 'packets',  total: 4000, available: 2650 },
  { id: 'r4', name: 'Drinking water',  icon: 'droplet',   unit: 'litres',   total: 9000, available: 5200 },
  { id: 'r5', name: 'Medicine kits',   icon: 'pill',      unit: 'kits',     total: 500,  available: 180 }
];

/* ---------- Relief shelters ---------- */
CC.SEED_SHELTERS = [
  { id: 's1', name: 'Corporation School, Perur',        area: 'Perur',          lat: 10.9765, lng: 76.9175, capacity: 300, occupied: 268, needs: ['water', 'blankets', 'medicine'], facilities: ['Kitchen', 'Medical desk'] },
  { id: 's2', name: 'Community Hall, Ukkadam',          area: 'Ukkadam',        lat: 10.9905, lng: 76.9600, capacity: 220, occupied: 120, needs: ['food'],                        facilities: ['Kitchen', 'Wheelchair access'] },
  { id: 's3', name: 'Marriage Hall, Singanallur',       area: 'Singanallur',    lat: 11.0010, lng: 77.0270, capacity: 400, occupied: 150, needs: [],                              facilities: ['Kitchen', 'Medical desk', 'Wheelchair access'] },
  { id: 's4', name: 'Government College Hall, RS Puram', area: 'RS Puram',      lat: 11.0110, lng: 76.9480, capacity: 350, occupied: 342, needs: ['baby supplies', 'water'],     facilities: ['Medical desk'] },
  { id: 's5', name: 'Indoor Stadium, Peelamedu',        area: 'Peelamedu',      lat: 11.0240, lng: 77.0080, capacity: 600, occupied: 210, needs: ['blankets'],                   facilities: ['Kitchen', 'Medical desk', 'Wheelchair access', 'Pet area'] },
  { id: 's6', name: 'Panchayat Hall, Kovaipudur',       area: 'Kovaipudur',     lat: 10.9440, lng: 76.9320, capacity: 160, occupied: 40,  needs: ['food', 'medicine'],           facilities: ['Kitchen'] }
];

/* ---------- Incidents already reported when the demo starts ----------
   `minutesAgo` is turned into a real timestamp by store.js.        */
CC.SEED_INCIDENTS = [
  { id: 'CC-1041', type: 'flood', severity: 'critical', status: 'on-the-way', teamId: 't1', minutesAgo: 38,
    location: { label: 'Near Noyyal river bridge, Perur', lat: 10.9748, lng: 76.9205 },
    details: 'River overflowing into houses. Family of 6 including 2 children stranded on a rooftop.', people: 6, needs: ['rescue', 'food'] },
  { id: 'CC-1042', type: 'fire', severity: 'high', status: 'reached', teamId: 't3', minutesAgo: 55,
    location: { label: 'Textile godown, Gandhipuram 5th Street', lat: 11.0195, lng: 76.9690 },
    details: 'Smoke coming from a closed godown. Shops next to it are being evacuated.', people: 0, needs: [] },
  { id: 'CC-1043', type: 'flood', severity: 'moderate', status: 'reported', teamId: null, minutesAgo: 12,
    location: { label: 'Lanka Corner underpass, Ukkadam', lat: 10.9952, lng: 76.9640 },
    details: 'Underpass flooded, a car is stuck with 2 people inside. Water is at door level.', people: 2, needs: ['rescue'] },
  { id: 'CC-1044', type: 'other', severity: 'high', status: 'reported', teamId: null, minutesAgo: 6,
    location: { label: 'Apartment block, Saravanampatti', lat: 11.0790, lng: 76.9985 },
    details: 'Strong gas smell on the 3rd floor. Residents have opened windows and gone outside.', people: 40, needs: ['medical'] },
  { id: 'CC-1045', type: 'cyclone', severity: 'low', status: 'on-the-way', teamId: 't7', minutesAgo: 70,
    location: { label: 'Main road, Vadavalli', lat: 11.0258, lng: 76.9045 },
    details: 'Strong winds uprooted a big tree. It is blocking the road; nobody is hurt.', people: 0, needs: [] },
  { id: 'CC-1040', type: 'earthquake', severity: 'moderate', status: 'resolved', teamId: null, minutesAgo: 190,
    location: { label: 'Old building, Podanur', lat: 10.9640, lng: 76.9860 },
    details: 'Cracks in an old wall after a mild tremor. Engineers checked the building.', people: 14, needs: ['shelter'] }
];

/* ---------- Alerts broadcast by authorities ---------- */
CC.SEED_ALERTS = [
  { id: 'a1', type: 'flood', severity: 'high', area: 'Perur & Sundakkamuthur', language: 'English', minutesAgo: 45,
    message: 'Noyyal river level is rising. Families living near the river should move to the Perur shelter now.' },
  { id: 'a2', type: 'flood', severity: 'moderate', area: 'Ukkadam & Town Hall', language: 'English', minutesAgo: 120,
    message: 'Heavy rain expected tonight. Avoid underpasses and do not drive through flooded roads.' }
];

/* ---------- Volunteering ---------- */
CC.SKILLS = [
  { id: 'firstaid',  name: 'First aid',         icon: 'ambulance' },
  { id: 'cooking',   name: 'Cooking',           icon: 'flame' },
  { id: 'driving',   name: 'Driving',           icon: 'route' },
  { id: 'packing',   name: 'Packing & sorting', icon: 'package' },
  { id: 'language',  name: 'Translation',       icon: 'megaphone' },
  { id: 'childcare', name: 'Child care',        icon: 'heart-handshake' },
  { id: 'general',   name: 'General help',      icon: 'hand-heart' }
];

CC.SEED_TASKS = [
  { id: 'v1', title: 'Pack food kits',                place: 'Relief centre, Town Hall',      lat: 10.9940, lng: 76.9610, skills: ['packing', 'general'],  when: 'Today, 4 to 8 pm',     slots: 20, filled: 13 },
  { id: 'v2', title: 'Sort donated supplies',         place: 'Indoor Stadium, Peelamedu',     lat: 11.0240, lng: 77.0080, skills: ['packing', 'general'],  when: 'Tomorrow, 9 am to 1 pm', slots: 15, filled: 4 },
  { id: 'v3', title: 'Distribute drinking water',     place: 'Corporation School, Perur',     lat: 10.9765, lng: 76.9175, skills: ['driving', 'general'],  when: 'Today, 5 to 9 pm',     slots: 8,  filled: 6 },
  { id: 'v4', title: 'First aid desk support',        place: 'Government College Hall, RS Puram', lat: 11.0110, lng: 76.9480, skills: ['firstaid'],       when: 'Night shift, 8 pm to 2 am', slots: 4, filled: 1 },
  { id: 'v5', title: 'Community kitchen',             place: 'Community Hall, Ukkadam',       lat: 10.9905, lng: 76.9600, skills: ['cooking', 'general'],  when: 'Tomorrow, 6 to 11 am', slots: 10, filled: 7 },
  { id: 'v6', title: 'Shelter help desk (Tamil/Hindi)', place: 'Marriage Hall, Singanallur',  lat: 11.0010, lng: 77.0270, skills: ['language'],            when: 'Today, 2 to 6 pm',     slots: 3,  filled: 1 },
  { id: 'v7', title: "Children's play corner",        place: 'Indoor Stadium, Peelamedu',     lat: 11.0240, lng: 77.0080, skills: ['childcare'],           when: 'Tomorrow, 10 am to 4 pm', slots: 5, filled: 2 }
];

/* Supplies that donors and NGOs can pledge (user story 18) */
CC.SEED_NEEDS = [
  { id: 'n1', item: 'Drinking water', icon: 'droplet', unit: 'litres',  needed: 2000, pledged: 1150, shelterId: 's1' },
  { id: 'n2', item: 'Blankets',       icon: 'house',   unit: 'blankets', needed: 300, pledged: 90,   shelterId: 's5' },
  { id: 'n3', item: 'Baby supplies',  icon: 'heart-handshake', unit: 'kits', needed: 60, pledged: 12, shelterId: 's4' },
  { id: 'n4', item: 'Medicine kits',  icon: 'pill',    unit: 'kits',    needed: 120,  pledged: 75,   shelterId: 's6' }
];
