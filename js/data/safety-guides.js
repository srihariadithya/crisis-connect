/* =========================================================
   safety-guides.js: what to do BEFORE, DURING and AFTER
   each disaster, plus India's emergency helplines.
   This is plain text inside the site, so the guides still
   work when the internet is down (user story 06).
   Advice follows general public guidance from India's
   National Disaster Management Authority (ndma.gov.in).
   ========================================================= */

window.CC = window.CC || {};

/* Helplines checked against india.gov.in and NDMA lists */
CC.HELPLINES = [
  { number: '112',  name: 'National emergency (police, fire, ambulance)' },
  { number: '108',  name: 'Ambulance' },
  { number: '101',  name: 'Fire & rescue' },
  { number: '100',  name: 'Police' },
  { number: '1078', name: 'NDMA disaster helpline' },
  { number: '1070', name: 'State relief commissioner' },
  { number: '1077', name: 'District control room' }
];

CC.SAFETY_GUIDES = {
  flood: {
    before: [
      'Keep a go-bag ready: drinking water, dry food, torch, power bank, medicines and copies of ID documents in a waterproof cover.',
      'Know the way to the nearest shelter on higher ground.',
      'Move valuables, documents and electrical items to a higher shelf or floor.'
    ],
    during: [
      'Move to higher ground or an upper floor immediately if water is rising.',
      'Do not walk, swim or drive through moving flood water. Even shallow water can knock you down or sweep a car away.',
      'Switch off electricity and gas at the main switch if water is entering your home.',
      'Stay away from electric poles, fallen wires and open drains.'
    ],
    after: [
      'Return home only when officials say it is safe.',
      'Drink only boiled, bottled or chlorinated water.',
      'Do not touch electrical equipment while wet; get wiring checked first.',
      'Clean and disinfect everything that touched flood water.'
    ]
  },
  earthquake: {
    before: [
      'Fix heavy furniture, shelves and gas cylinders firmly to the wall.',
      'Find the safe spots in each room: under a strong table, against an inside wall.',
      'Keep a torch, whistle and first aid kit where you can reach them in the dark.'
    ],
    during: [
      'DROP to your hands and knees, take COVER under a strong table, and HOLD ON until the shaking stops.',
      'Stay away from windows, glass, mirrors and hanging objects.',
      'If you are outside, move to an open area away from buildings, trees and power lines.',
      'Do not use lifts or run down the stairs while the ground is shaking.'
    ],
    after: [
      'Expect aftershocks. Drop, cover and hold on again if they come.',
      'Check yourself and others for injuries; give first aid if you can.',
      'If you smell gas, open windows, leave the building and do not use switches or flames.',
      'Stay out of damaged buildings.'
    ]
  },
  cyclone: {
    before: [
      'Follow India Meteorological Department (IMD) warnings on radio, TV or official apps.',
      'Charge your phone and power bank; store drinking water and dry food for a few days.',
      'Tie down or bring inside anything loose that the wind could throw.'
    ],
    during: [
      'Stay indoors, away from windows. Shelter in the strongest room of the house.',
      'If officials tell you to evacuate, leave early and go to the nearest shelter.',
      'If the wind suddenly stops, stay inside. It may be the eye of the cyclone, and the wind will return from the other side.',
      'Switch off the main power supply if wires are damaged.'
    ],
    after: [
      'Wait for the official all-clear before going outside.',
      'Stay away from fallen trees, poles and loose power lines; report them.',
      'Use only safe drinking water.'
    ]
  },
  fire: {
    before: [
      'Keep a fire extinguisher at home and learn how to use it.',
      'Do not overload electrical sockets; switch off the gas regulator after cooking.',
      'Know two ways out of every room and building you use often.'
    ],
    during: [
      'Get out first, then call 101. Do not stop to collect belongings.',
      'Stay low under the smoke (crawl if you need to) and cover your nose and mouth with a cloth.',
      'Touch a door with the back of your hand before opening it. If it is hot, use another way out.',
      'Never use the lift. If your clothes catch fire: stop, drop and roll.'
    ],
    after: [
      'Do not go back inside until firefighters say it is safe.',
      'Get medical help for burns or smoke inhalation, even if they look small.',
      'Tell responders if anyone is still missing.'
    ]
  },
  other: {
    before: [
      'Save 112 and your family contacts on your phone, and write them on paper too.',
      'Keep a basic first aid kit and know where it is.',
      'Share your live location with family when travelling in bad weather.'
    ],
    during: [
      'Stay calm, move away from the danger and call 112.',
      'Share your exact location: a landmark, street name or GPS pin.',
      'For a gas leak: do not switch on lights or use flames; open windows and leave.',
      'Give first aid only if you know how and it is safe for you.'
    ],
    after: [
      'Follow instructions from the responders on site.',
      'Let your family know you are safe.',
      'Write down what happened while you remember it. It helps the authorities.'
    ]
  }
};
