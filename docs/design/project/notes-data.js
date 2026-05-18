// Mock notes for the Notes landing draft.
//
// Notes are now a first-class behavior (`note`). They carry:
//   - visibility:  'global' | 'local'   per-note explicit setting
//   - parent:      id of the list they belong to (null = standalone)
//   - labels:      [{ name, color, forceGlobal }] — tags can force-global
//
// Default visibility on creation:
//   - standalone note → 'global'
//   - note created inside a list-flavored parent → 'local' (or the
//     parent list's defaultNoteVisibility, if set)
//
// What shows up in the global Notes view:
//   visibility === 'global' || labels.some(l => l.forceGlobal)
//
// Parent lists used by the mock set
const NOTE_PARENTS = [
  { id: 'pVac',  name: 'Vacation 2026',  defaultVisibility: 'local'  },
  { id: 'pStd',  name: 'Stand-ups',      defaultVisibility: 'local'  },
  { id: 'pSrd',  name: 'Sourdough log',  defaultVisibility: 'local'  },
  { id: 'pThe',  name: 'Therapy',        defaultVisibility: 'local'  },
  { id: 'pRfc',  name: 'RFCs',           defaultVisibility: 'local'  },
  { id: 'pIns',  name: 'Insurance',      defaultVisibility: 'global' }, // opinionated
];

// Critical tag is the one with the force-global override turned on.
const CRITICAL = { name: 'Critical', color: 'crimson', forceGlobal: true };

const MOCK_NOTES = [
  {
    id: 'n1', name: 'Doctor visit · May 8',
    sub: 'Annual physical, Dr. Patel',
    body: 'BP 118/76. Lab work ordered — fasting CMP, lipid, A1C. Switched from generic ibuprofen to brand version, see if joint pain settles.',
    labels: [{ name: 'Health', color: 'crimson' }],
    attachments: 2, people: 2,
    updated: '2d', pinned: true,
    visibility: 'global', parent: null,
  },
  {
    id: 'n2', name: 'Lisbon trip · ideas',
    sub: '',
    body: 'LX Factory Sunday brunch. Tram 28 early morning before crowds. Time Out Market for dinner with the cousins. Day trip Sintra → Cabo da Roca.',
    labels: [{ name: 'Travel', color: 'sky' }],
    attachments: 1, people: 0,
    updated: '3d', pinned: true,
    visibility: 'local', parent: 'pVac',
  },
  {
    id: 'n3', name: 'Aiden quote',
    sub: '',
    body: '"Mama, gravity is the rule that makes everything fall except balloons."',
    labels: [{ name: 'Family', color: 'rose' }],
    attachments: 0, people: 1,
    updated: '5d', pinned: true,
    visibility: 'global', parent: null,
  },
  {
    id: 'n4', name: 'Stand-up · May 13',
    sub: 'Weds team sync',
    body: 'Migrations land Thu morning. Karim out Fri. RFC owners due EOW. Followup w/ Lin re: pricing copy.',
    labels: [{ name: 'Work',   color: 'sky' }],
    attachments: 0, people: 3,
    updated: '1d', pinned: false,
    visibility: 'local', parent: 'pStd',
  },
  {
    id: 'n5', name: 'Sourdough loaf · 014',
    sub: 'Hydration tweak run',
    body: 'Bumped to 78% hydration. Bulk 4h @ 76°F. Pre-shape rest 25m. Cold proof 16h. Crumb tighter than 013 — try 80% next.',
    labels: [{ name: 'Kitchen', color: 'mustard' }],
    attachments: 3, people: 0,
    updated: '6d', pinned: false,
    visibility: 'local', parent: 'pSrd',
  },
  {
    id: 'n6', name: 'Plumber called',
    sub: 'Mon morning',
    body: 'Eli — Northgate Plumbing. Said the cartridge needs replacing, not the whole valve. ~$180 parts + labor. Available Thu after 2.',
    labels: [{ name: 'Maintenance', color: 'stone' }],
    attachments: 0, people: 1,
    updated: '4d', pinned: false,
    visibility: 'global', parent: null,
  },
  {
    id: 'n7', name: 'Books to read',
    sub: '',
    body: 'The Overstory · Powers\nBabel · Kuang\nThe Master and Margarita\nThe Worlds I See · Fei-Fei Li',
    labels: [],
    attachments: 0, people: 0,
    updated: '1w', pinned: false,
    visibility: 'global', parent: null,
  },
  {
    id: 'n8', name: 'Therapist · prep',
    sub: 'Questions for Tue',
    body: 'Sleep onset still bad on weeks I skip morning walks. Bring up sertraline dose review. Family visit anxiety — script?',
    labels: [{ name: 'Health',  color: 'crimson' }, CRITICAL],
    attachments: 0, people: 0,
    updated: '12h', pinned: false,
    visibility: 'local', parent: 'pThe', // local — but Critical tag forces global
  },
  {
    id: 'n9', name: 'Aiden · birthday ideas',
    sub: 'Turns 6 in July',
    body: 'Lego dino set. Magnetic tile add-on pack. Bike helmet (current one too small). Day at the aquarium with cousins.',
    labels: [{ name: 'Family', color: 'rose' }],
    attachments: 0, people: 2,
    updated: '2w', pinned: false,
    visibility: 'global', parent: null,
  },
  {
    id: 'n10', name: 'Refill insurance card',
    sub: '',
    body: 'Group # 4427-08. Member ID on the old card photo. Call Aetna or do online — try online first.',
    labels: [{ name: 'Health',  color: 'crimson' }, CRITICAL],
    attachments: 1, people: 0,
    updated: '3w', pinned: false,
    visibility: 'global', parent: 'pIns',
  },
  {
    id: 'n11', name: 'RFC · tile persistence',
    sub: 'pd-ui-tiles M2',
    body: 'In-memory v1 lossy on reload — fine for prototype. M2 needs per-item rows. Schema sketch in the doc, will pair w/ Karim Mon.',
    labels: [{ name: 'Work',   color: 'sky' }],
    attachments: 1, people: 1,
    updated: '4d', pinned: false,
    visibility: 'local', parent: 'pRfc',
  },
  {
    id: 'n12', name: 'House inspection · Mar 20',
    sub: 'Cedar Ave',
    body: 'Crawlspace moisture flagged, recommend dehumidifier. Roof has 4-6 years. Panel up to code. Quote: $11.5k for HVAC retrofit.',
    labels: [{ name: 'Maintenance', color: 'stone' }],
    attachments: 4, people: 1,
    updated: '7w', pinned: false,
    visibility: 'global', parent: null,
  },
];

// Derived: which notes show up in the global Notes view by default
const isShownGlobally = (n) =>
  n.visibility === 'global' ||
  (n.labels || []).some(l => l.forceGlobal);

const GLOBAL_NOTES = MOCK_NOTES.filter(isShownGlobally);

// Counts for the "Within:" picker
const PARENT_COUNTS = (() => {
  const out = {};
  MOCK_NOTES.forEach(n => {
    if (n.parent) out[n.parent] = (out[n.parent] || 0) + 1;
  });
  return out;
})();
const STANDALONE_COUNT = MOCK_NOTES.filter(n => !n.parent).length;
const GLOBAL_COUNT     = GLOBAL_NOTES.length;
const ALL_COUNT        = MOCK_NOTES.length;
const OVERRIDE_COUNT   = MOCK_NOTES.filter(n =>
  n.visibility === 'local' && (n.labels || []).some(l => l.forceGlobal)).length;

// helper for legacy callers using `note.label`
const primaryLabel = (n) => (n.labels && n.labels[0]) || null;

Object.assign(window, {
  MOCK_NOTES, GLOBAL_NOTES, NOTE_PARENTS, CRITICAL,
  isShownGlobally, primaryLabel,
  PARENT_COUNTS, STANDALONE_COUNT, GLOBAL_COUNT, ALL_COUNT, OVERRIDE_COUNT,
});
