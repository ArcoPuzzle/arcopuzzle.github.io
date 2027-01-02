// Draft copy, edit here
const DELIVERY = 'Permit Delivery'; // draft name of a reward parcel; rename here
const DELIVERIES = 'Permit Deliveries'; // its plural
const FESTIVE_DELIVERY = DELIVERY.replace(/^\S+/, 'Festive'); // the milk and cookies envelope

// Badges added with the New Year, draft: the badges table holds the same words (migration 0027)
export const NEW_BADGES = [
  { id: 'new-year-27', name: 'New Year 2027', description: 'Was here for the first days of 2027.', art: 'new-year-27', colour: '#7a2f86', style: 'ticket' },
  { id: 'first-landmark-module', name: 'First Landmark, Module', description: 'The first player ever to receive a Landmark module.', art: 'first-landmark-module', colour: '#c08a1e', style: 'plaque' },
  { id: 'first-landmark-resident', name: 'First Landmark, Resident', description: 'The first player ever to receive a Landmark resident.\nMay you find it in your heart to one day stop hating carolers.', art: 'first-landmark-resident', colour: '#c08a1e', style: 'plaque' },
];

export const COPY = {
  wordmark: 'Arco',
  tabGenerate: 'Sandbox',
  wordmarkTitle: 'Back to the title screen',
  titleTagline: 'A daily puzzle in concrete.',
  titleMenu: 'Main menu',
  movedLine: 'Arco has moved to a new address, so please sign in again. Forgot your password? Your recovery code still works.', // draft (Run L1A): once per browser, signed out, after an old link
  titleAbout: 'About and feedback', // draft
  titleRedeem: 'Redeem a code', // draft: small link under About and feedback
  aboutTitle: 'About Arco', // draft
  aboutLine1: 'Arco is a small building game made by Ken. Stack brutalist concrete modules on a round plinth, run water and power to the people who live there, and see whether it all stands.', // draft
  aboutLine2: 'There is a new Daily puzzle each day, an Arcology to grow over time, and a Sandbox where anything you build can be exported as interlocking STL files for a 3D printer.', // draft
  aboutLine3: 'Arco is in beta, so things will change. Feedback of any kind helps.', // draft
  aboutFeedback: 'Send feedback', // draft
  aboutFeedbackSoon: 'Feedback form coming soon', // draft
  noteClose: 'Close', // draft
  firstDailyTitle: 'Your first Daily', // draft
  firstDailyLine1: 'Each Daily gives you one chance to sign a resident. Open the application on your results, or later from your Collection, to see who applied.', // draft (Run M14: says where else to find it)
  firstDailyLine2: 'Only one resident can be signed per Daily, even when several apply.', // draft
  firstDailyLine3: 'A resident you sign joins your Collection, and you can give them a home in your Arcology.', // draft
  firstDailyClose: 'Got it', // draft
  firstDailyHelp: 'More about the Daily', // draft: link to the Daily help page
  titleHelp: 'Handbook', // draft: main menu button (renamed from Help, Run E1)
  helpTitle: 'Handbook', // draft: help book heading (Run E1)
  helpSearch: 'Search help', // draft
  helpBack: 'Back', // draft: returns to the page before a link
  helpClose: 'Close', // draft
  helpContents: 'Handbook pages', // draft: contents list label (Run E1)
  helpResults: 'Search results', // draft
  helpPictures: { bracket: 'A top floor stepping out one cell on a bracket', service: 'Lines up through a service floor to a plaza, and through a service wall into a courtyard' }, // draft: picture captions
  helpNoResults: 'Nothing found. Try one shorter word.', // draft
  helpOpenArcology: 'Handbook: the Arcology', // draft: "?" hover on the Arcology
  helpOpenCollection: 'Handbook: the Collection', // draft: "?" hover on the Collection
  titleDaily: 'Daily Puzzle',
  titleArcology: 'Arcology',
  titleCollection: 'Collection',
  titleSignIn: 'Sign in',
  titleSignUp: 'Sign up',
  titleDailyDone: 'Done · next in {time}',
  accountConfirmPassword: 'Confirm password', // draft: sign up, the password typed again
  accountPasswordMismatch: 'The passwords do not match.',
  passwordShow: 'Show password',
  passwordHide: 'Hide password',
  puzzleComplete: 'Puzzle complete · next in {time}', // draft: top of the puzzle panel once today's Daily is done
  titleStreak: 'Streak {streak}',
  titleProfileLabel: '{username}, player {playerId}',
  titleDimWidth: '4 bays',
  titleDimHeight: '3 floors',
  titleBeta: 'BETA',
  titleBetaLabel: 'Beta, version {version}',
  versionLine: 'Arco {version} beta',
  collectionLocked: 'Sign in to keep a Collection',
  arcologyLocked: 'Sign in to build your Arcology',
  saveNeedsAccount: 'Sign in to save to your Collection',
  tabPuzzle: 'Puzzle',
  tabCollection: 'Collection',
  tabDrawing: 'Drawing',
  tabFrost: 'Frost Line', // draft (Run FL1): top bar tab while the event is open
  tabArcology: 'Arcology',
  viewMenu: 'View',
  profile: 'Profile',
  toolsTab: 'Tools',
  inspectTab: 'Inspect',
  comingSoon: 'Coming soon',
  viewPersp: 'Perspective',
  viewSkip: 'Skip build animation',
  timeOfDay: 'Time of day',
  timeDay: 'Day',
  timeDusk: 'Dusk',
  timeNight: 'Night',
  viewDecor: 'Decor',
  viewFlows: 'Show lines',
  viewPorts: 'Ports',

  generateTitle: 'Generate',
  scale: 'Scale',
  scaleUnit: 'Unit',
  scaleBlock: 'Block',
  scaleMega: 'Megastructure',
  density: 'Density',
  height: 'Height',
  daring: 'Cantilevers',
  themeMix: 'Industry and gardens',
  low: 'Low',
  mid: 'Mid',
  high: 'High',
  off: 'Off',
  services: 'Services',
  categories: 'Categories',
  advanced: 'Advanced',
  buildWith: 'Build with',
  show: 'Show',
  catSocial: 'Social',
  catNature: 'Nature',
  catIndustrial: 'Industrial',
  catWalled: 'Walled City',
  catUtilities: 'Utilities',
  seed: 'Seed',
  newSeed: 'New seed',
  allowUnstable: 'Allow unstable',
  generate: 'Generate',
  generating: 'Generating',

  collectionTitle: 'Collection',
  sortCategory: 'Sort by category',
  sortFamily: 'Sort by family',
  sortFootprint: 'Sort by footprint',
  sortSaved: 'Newest saved first',
  exportSelectedStl: 'Export selected',
  archiveHint: 'Click a card to show it. Ctrl or Shift click picks several for one export.',
  showroomEmptyTitle: 'Nothing on show yet', // draft (Run L1B)
  showroomEmptyText: 'Pick a card on the left to see it here. New residents and pieces come from the Daily.', // draft (Run L1B)
  showroomEmptyDaily: 'Play the Daily', // draft (Run L1B)
  archiveEmptyTitle: 'The drawer is empty',
  archiveEmptyText: 'Click a module on the plinth and press Save. It lands here, ready to place again or print.',
  placeInBuild: 'Place in Build',
  placeRefused: 'This module cannot be placed right now.',
  placeRefusedWhy: "Can't place: {reason}",
  placeNothingUnder: 'nothing underneath',
  collectionExport: 'Export file',
  collectionImport: 'Import file',
  collectionRemove: 'Remove',
  collectionCapped: 'The Collection holds 200 modules. Remove one to save another.',
  collectionFull: 'Could not write to browser storage (full or blocked). Your modules stay until you close this page. Use Export file to keep them.',
  collectionImported: 'modules added from the file',
  collectionBadFile: 'That file is not an Arco collection.',

  buildTitle: 'Build',
  searchModules: 'Search',
  catAll: 'All',
  catBase: 'Base',
  growTitle: 'Grow',
  growSize: 'Zone size',
  growHere: 'Grow here',
  growAll: 'Grow everything',
  growReplace: 'Replace roof clutter',
  growCleared: 'roof pieces replaced',
  growNothingHere: 'Nothing could grow here',
  growHereHint: 'Point at the structure, then click or press Enter to grow inside the green zone. Esc stops.',
  growNoneHere: 'Nothing fits in this zone with seed',
  buildSeed: 'edited by hand',
  buildPicked: 'Click or drop on the plinth to place. R rotates, Esc puts it down.',
  buildMoving: 'Click a new spot to move it. R rotates, Esc or right-click puts it back.',
  buildMovingPuzzle: 'Click a new spot to move it, or the tray to return it. R rotates, Esc or right-click puts it back.',
  buildSelectFirst: 'Click a module on the plinth first.',
  growWorking: 'Growing',
  growAdded: 'modules added, seed',
  growNone: 'Nothing more fits with seed',
  // Sandbox tray and saved builds, all draft
  sandboxAmenitiesTab: 'Amenities', // draft
  sandboxNoAmenities: 'No amenities yet. Every one you collect or save shows up here.', // draft
  sandboxNoOwned: 'No pieces yet. Every one you collect or save shows up here.', // draft
  sandboxSignedOut: 'Sign in to build with the pieces you own.', // draft
  sandboxNoMatch: 'Nothing here matches.', // draft
  sandboxSavesTitle: 'Saved builds', // draft
  sandboxSavesSignIn: 'Sign in to keep up to {count} builds.', // draft
  sandboxSignIn: 'Sign in', // draft
  sandboxSlot: 'Build {slot}', // draft
  sandboxSlotEmpty: 'Empty', // draft
  sandboxSlotPiece: '{count} piece', // draft
  sandboxSlotPieces: '{count} pieces', // draft
  sandboxSlotSave: 'Save', // draft
  sandboxSlotOpen: 'Open', // draft
  sandboxSlotDelete: 'Delete', // draft
  sandboxConfirmSave: 'Save over build {slot}? What it holds now is lost.', // draft
  sandboxConfirmOpen: 'Open this build? It replaces what is on the plinth.', // draft
  sandboxConfirmDelete: 'Delete build {slot}?', // draft
  sandboxNothingToSave: 'There is nothing to save yet.', // draft
  sandboxSaving: 'Saving...', // draft
  sandboxOpening: 'Opening...', // draft
  sandboxSaved: 'Saved to build {slot}.', // draft
  sandboxOpened: 'Build {slot} is open.', // draft
  sandboxOpenedPart: 'Opened. {count} pieces from it no longer exist.', // draft
  sandboxDeleted: 'Build {slot} deleted.', // draft
  sandboxUnreadable: 'This build cannot be opened.', // draft
  sandboxSaveErrors: {
    offline: 'The server did not answer. Try again.', // draft
    server: 'Something went wrong. Try again.', // draft
    'too-large': 'This build is too big to save.', // draft
    'bad-build': 'This build cannot be saved.', // draft
    'no-build': 'That build is empty.', // draft
  },
  buildEmpty: 'Save a module first. It will show up here.',
  confirmDelete: 'Delete',
  confirmDeleteModule: 'Delete this module?',
  clear: 'Clear',
  confirmClear: 'Clear everything you placed? Locked pieces stay.',
  confirmClearResidents: 'Move every resident out and back to the tray? This cannot be undone.', // draft
  confirmClearArcology: 'Clear every piece off the plinth? The Core stays, and Ctrl Z brings them back.', // draft
  backToGenerated: 'Back to generated',
  resetPuzzle: 'Reset puzzle',
  loadingPuzzle: 'Making the puzzle...',
  loadingStructure: 'Building the site...',
  loadingShaders: 'Preparing the view...',
  loadingReady: 'Ready.',
  loadingStart: 'Start',
  loadingPar: 'Par',
  confirmReset: 'Put the puzzle back to its start?',
  confirmLowSubmit: 'Submit at {percent}% of par? Only your first result today goes on the board.', // draft: first ranked Daily far below par
  confirmLowSubmitOk: 'Submit anyway', // draft
  cancel: 'Cancel',
  rotate: 'Rotate',
  remove: 'Delete',
  returnToTray: 'Return to tray',
  anchorNote: 'This piece anchors the site (a core, the ground floor, or under one), so it stays put.',
  restsOnNote: 'Resting on this piece: {names}. Move or return that first.',
  anchorChip: 'Anchor',
  siteChip: 'Site piece',
  siteCard: 'Site · -3',
  tagTips: { // draft: short hover tips on tags
    site: 'Part of the starting site. Moving or turning it costs 1 point; returning it to the tray costs 3.',
    anchor: 'Holds the site up, so it cannot be moved, turned or returned.',
    core: 'Part of the plinth. It cannot be moved or removed.',
    manual: 'A line you drew yourself, not one laid automatically.',
    siteCard: 'A site piece you returned to the tray. Returning it cost 3 points.',
  },
  demolishTitle: 'Remove this site piece? Removing a site piece costs 3 points (demolition).',
  demolishOk: 'Remove',
  demolishSkip: "Don't ask again today",

  drawingTitle: 'Drawing',
  viewAxon: 'Axonometric',
  viewPlan: 'Plan',
  viewElevation: 'Elevation',
  showLoads: 'Load paths',
  showCenters: 'Centers of mass',
  showConnectors: 'Connectors',
  showServices: 'Water and power',
  showWalking: 'Walking',
  walkNearest: 'Nearest',
  walkSteps: 'steps',
  walkStep: 'step',
  walkStepFree: 'step-free',
  walkWithSteps: 'with steps',
  walkFromPlinthFree: 'Step-free from the plinth',
  walkFromPlinthSteps: 'Reached from the plinth by steps',
  walkUnreached: 'Cannot be walked to from the plinth',
  keyPass: 'Pass',
  keyWarn: 'Warning',
  keyFail: 'Fail',

  family: 'Family',
  category: 'Category',
  needs: 'Needs',
  connections: 'Connections',
  walking: 'Walking',
  residents: 'Residents',
  passLabel: 'Services',
  statChips: { houses: 'Houses {count}', power: 'Makes {value} power', water: 'Gives {value} water', inUse: '{sent}/{supply} {need} in use', height: 'Floor {floor}: {value}', heightTitle: 'Height bonus', head: 'Head {value}', lift: 'Lifts {floors} floors', light: 'Lights {cells} cells' }, // draft: what a piece gives
  placeCost: 'Costs {bricks}', // draft: on the inspector's facts line
  outputRelay: 'Relay: reach {reach}, carries {carries}',
  outputPipeReach: 'Pipes: head {head}, {bends} bends', // draft
  outputBuiltInLift: 'Built-in pump: lifts water up to {floors} floors.', // draft: the water main's lift (Run M10)
  outputJoinedMain: 'Water source (pumped), joined to the Water main: gives its {water} units of water, lifts it up to {floors} floors, pipes up to {bends} bends.', // draft: a pump joined to a Water main (Run M13B)
  outputWireReach: 'Wires: {cells} cells, {bends} bends', // draft
  bridgeRow: 'Counts as a bridge', // draft
  bridgeAbout: "An arch counts as a bridge when it's the only link between two buildings and nothing with walls is built on top. Open pieces like planters or a market are fine.", // draft
  bridgeWorks: 'It is the only link between two buildings, with nothing walled on top.', // draft: why an arch counts as a bridge
  bridgeReasons: { 'built-on': '{piece} is built on top.', linked: 'The buildings also connect elsewhere.', same: 'Both ends rest on the same building.', 'one-side': 'One end has no building to rest on.' }, // draft: why an arch is not a bridge
  passPower: 'Pass-through (power)',
  passWater: 'Pass-through (water)',
  portCardKinds: { 'power-source': 'Power source', 'power-relay': 'Power relay', power: 'Power in', 'water-source': 'Water source', 'water-out': 'Water out', 'water-in': 'Water in', line: 'Line hook' },
  portCardLines: '{used} of {capacity} lines',
  portCardTo: 'To {names}',
  portCardNone: 'Nothing connected',
  portCardFacts: { supply: 'Output', heightBonus: 'Height bonus', floor: 'Floor', reach: 'Reach', reachGiven: 'Reach given', throughput: 'Carrying', demand: 'Demand', status: 'Status', units: 'Water', head: 'Head', received: 'Received', flowing: 'Flowing' },
  portCardUnits: { units: 'units', cells: 'cells' },
  portCardStatus: { full: 'Fully powered', partial: 'Partly powered', dry: 'Not powered', none: 'No demand' },
  portCardGravity: 'gravity',
  cellsUnit: 'cells',
  cellUnit: 'cell',
  needsPlaced: 'Water and power show once the module is placed.',
  noPorts: 'No string ports',
  of: 'of',
  portPower: 'Power in',
  portWaterIn: 'Water in',
  portWaterOut: 'Water out',
  portPumpedSource: 'Water source (pumped)',
  portLine: 'Line',
  yes: 'Yes',
  no: 'No',
  ruleCarries: 'Carries modules above',
  warmthLine: 'Gives warmth within {cells} {cells|cell|cells}', // draft (Run FL1)
  ruleCarriesPenthouse: 'Only rain catchers and solar panels', // draft (Run FL1)
  ruleGround: 'Ground only',
  ruleSpans: 'Spans a gap',
  ruleRails: 'Rails on its sides',
  variantRecord: 'Variant record',
  mask: 'Facade mask',
  profiles: 'Profiles',
  roof: 'Roof',
  printTitle: 'Print',
  duplicate: 'Duplicate',
  showLines: 'Show lines',
  showLinesTitle: 'Show every port and line (L)',
  plainLines: 'Plain lines', // draft: Arcology build drawer toggle
  plainLinesTitle: 'Plain lines: no colours or stripes on lines, ports only on the piece you point at (L)', // draft
  wireCut: 'Cut',
  lineHintDrawing: 'Click to bend the line, click a lit port to finish. Backspace or right-click takes back a bend, Esc cancels.',
  lineHintDrawn: 'Cut removes this line. Delete works too.',
  lineHintAuto: 'Cut removes this line, and it stays cut. Delete works too.',
  lineReadoutLength: 'Length {used} / {limit} · Bends {bends} / {bendLimit}',
  lineReadoutHead: 'Head {used} / {limit} · Bends {bends} / {bendLimit}',
  headExplain: 'Head is how far water can be pushed: each cell of pipe across uses 1 head, each floor up uses 2, and going down is free.', // draft: the game's rule (HEAD_PER_CELL, HEAD_PER_STORY_UP)
  lineNoLimit: '?',
  lineRefused: 'Not placed:',
  lineDone: 'Line drawn.',
  linePickedUp: 'Line picked up. Click a port to put its end down, or Esc or right-click to put it back.',
  wireWorking: 'Re-routing...',
  wireCutDone: 'Cut. That pair stays unconnected.',
  wireRemoved: 'Manual string removed.',
  wireRefused: 'Not connected:',
  wireBlocked: 'Blocked',
  wireReach: 'reach',
  wireHead: 'head',
  wireClimbs: 'needs a pump to climb',
  wireTypes: { power: 'Wire', water: 'Pipe', line: 'Line' },
  wireManual: 'manual',
  wireIdle: 'no power through it',
  wireTo: 'to',
  connectFromHere: 'Connect from here',
  portFree: 'free',
  wireReasons: {
    'missing-port': 'That port is gone or covered',
    incompatible: 'Those ports do not match (power source or relay to Power in, water out to water in, line to line)',
    'same-port': 'That is the same port',
    'same-part': 'Both ends are on one part',
    'port-full': 'That port is full',
    'pair-cap': 'Those two ports have all the lines they can take',
    'too-long': 'Too long',
    blocked: 'Blocked by a wall',
    'no-route': 'No route along the walls',
    'not-level': 'A line has to run about level',
    'not-power': 'That part takes no power there',
    'not-water': 'That part takes no water there',
    loop: 'The water would run in a loop',
    'too-short': 'Too short',
    plinth: 'It would run into the plinth',
    'not-straight': 'Pipes run straight up, down or sideways along a surface',
    'off-surface': 'Bends and hops have to sit on a wall',
    'hop-too-long': 'That hop is too wide',
    'too-many-bends': 'Too many bends',
    'over-budget': 'Out of wire length',
    'out-of-head': 'Not enough head',
    'gravity-climb': 'Gravity water cannot climb',
    'grille-only': 'Lines can only pass through the grille', // draft
    'pass-blocked': 'Something is blocking the other side', // draft
  },
  lineBlockedBy: "Blocked by the {name}'s wall",
  unselect: 'Unselect',
  saveSkin: 'Save skin', // draft: saves the selected piece's look as a design
  placeAnother: 'Place another', // draft: Arcology, picks up one more of the selected piece
  duplicatePicked: 'Click or drop on the plinth to place a copy. R rotates, Esc stops.',
  exportModule: 'Export this module',
  exportSelection: 'Export selection',
  exportEverything: 'Export everything (plates)',
  inspectorNone: 'Click a module to inspect it.',
  inspectorArcology: 'Your Arcology', // draft: right panel heading in the Arcology with nothing selected
  inspectorNoneArcology: 'Click a piece to inspect it.', // draft: the Arcology says piece, like its tray
  arcologyPieces: 'Pieces', // draft: Arcology piece count
  // draft: hover explanations for check and stat names
  termHelp: {
    Stability: 'Whether the structure stands on its own, checked by weight and balance.',
    Printability: 'Whether each part can print on a home 3D printer without supports.',
    'Connector fit': 'How the pegs and sockets between printed parts fit together.',
    'Tipping margin': 'How far the weight can shift before the piece tips over. Bigger is safer.',
    'Critical joint': 'The joint closest to failing.',
    Height: 'From the plinth to the top of the tallest piece.',
  },
  supplyTitle: 'Supply', // draft
  supplyNeeded: 'Needed', // draft
  supplySupplied: 'Supplied', // draft
  supplyBuildings: 'Buildings', // draft: supply split, every non-plot piece
  supplyPlots: 'Plots', // draft
  conditionMet: 'Met', // draft: something a piece needs that has no figures
  conditionMissing: 'Missing', // draft
  structure: 'Structure',
  modules: 'Modules',
  heightLabel: 'Height',
  role: 'Role',
  placement: 'Placement',
  theme: 'Theme',
  footprint: 'Footprint',
  stories: 'Stories',
  floorLabel: 'Floor',
  floorOne: 'Floor {floor}',
  floorRange: 'Floors {first} to {last}',
  size: 'Size',
  stability: 'Stability',
  printability: 'Printability',
  connectorFit: 'Connector fit',
  tippingMargin: 'Tipping margin',
  critical: 'Critical joint',
  saved: 'Saved to collection',
  savedAlready: 'Already in the collection',
  exportStl: 'Export STL',
  checking: 'Checking',
  water: 'Water',
  waterOf: 'of',
  waterFull: 'full',
  waterPartial: 'partial',
  waterDry: 'dry',
  waterShortBy: 'out of head by',
  waterNoRoute: 'no route',
  waterNoWall: 'no wall route',
  waterNoHead: 'out of head',
  waterEmpty: 'source empty',
  waterNoPort: 'no free port',
  powered: 'Powered',
  notPowered: 'Not powered',
  power: 'Power',
  powerOf: 'of',
  powerPartial: 'partial',
  powerShortBy: 'out of reach by',
  powerOutOfReach: 'out of reach',
  powerNoRoute: 'no route',
  powerEmpty: 'source empty',
  powerRelayFull: 'relay at throughput',
  powerNoPort: 'no free port',
  powerBlocked: 'blocked by module',
  powerMakes: 'Makes',
  powerUnits: 'power',
  relayPasses: 'Relay: passes',
  relayIdle: 'Relay: not fed',
  pumpRuns: 'Pump runs',
  pumpOff: 'Pump off: not fully powered',
  chipFull: 'Full',
  chipPartial: 'Partial',
  chipDry: 'Dry',
  chipPowered: 'Powered',
  chipPartlyPowered: 'Partly powered',
  chipNotPowered: 'Not powered',
  chipWantShort: 'Basic met', // draft: basic need met, a resident's extra want not
  whyWantShort: 'The basic need is met, but not the extra a resident here wants.', // draft
  whyWaterNoRoute: 'No pipe route reaches it.',
  whyWaterNoWall: 'No pipe route along the walls reaches it.',
  whyWaterEmpty: 'The water feeding it has run out.',
  whyWaterNoPort: 'No free water port nearby.',
  whyWaterNoHead: 'Too high for the water pressure.',
  whyWaterShortBy: 'Not enough pressure, short by',
  whyPowerNoRoute: 'No cable route reaches it.',
  whyPowerEmpty: 'The power feeding it has run out.',
  whyPowerRelayFull: 'The relay feeding it is at full load.',
  whyPowerNoPort: 'No free Power in port nearby.',
  whyPowerBlocked: 'Another module blocks the cable.',
  whyPowerShortBy: 'Out of reach by',
  whyCells: 'cells.',
  whyPowerOutOfReach: 'Out of reach of every power source.',
  whyPumpRuns: 'Its pump runs.',
  whyPumpOff: 'Its pump is off until fully powered.',
  whyRelayIdle: 'Its junction box has no power.',
  whyNearestRelay: 'The nearest relay',
  whyCellsAway: 'cells away',
  whyRelayNoPower: 'has no power.',
  whyRelayAtLoad: 'is at full load.',
  whyRelayNoCable: 'has power, but no cable from it reaches here.',
  pass: 'Pass',
  warn: 'Warning',
  fail: 'Fail',
  none: 'None',
  limit: 'limit',
  degrees: 'deg',
  placementRules: 'Placement rules',
  stabilityOk: 'Load sits inside its support',
  printFits: 'Prints on the A1 Mini without supports',
  modulesFail: 'modules fail',
  ruleOverhang: 'Overhang',
  ruleBridge: 'Bridge',
  ruleWall: 'Wall',
  ruleNameSize: 'Fits the bed',
  ruleNameBase: 'Base on the bed',
  ruleNameSolid: 'One watertight piece',
  bed: 'Bed',

  physics: 'Physics',
  section: 'Section',
  effects: 'Effects',
  weatherEffects: 'Weather and snowfall', // draft (Run E4; was Weather on Ladder rungs)
  sectionHorizontal: 'Horizontal',
  sectionVertical: 'Vertical',
  physicsLoading: 'Loading physics',
  physicsStands: 'Everything stayed up.',
  physicsFell: 'Modules that fell:',

  exportSelected: 'Selected modules',
  exportAll: 'Whole structure',
  exportCoupon: 'Fit test coupon',
  clearance: 'Clearance (mm)',
  clearanceTitle: 'Gap left between pegs and sockets so printed parts fit. Raise it if parts are too tight.', // draft: hover on Clearance
  exportNote: 'Parts are packed on 180 mm plates with their pegs.',
  exportBrackets: 'Brackets and the floors they carry may need print supports.',
  exportNothing: 'Select a module first.',
  exportOversize: 'too large for the bed',
  fitLoose: 'No connectors, rests in place',
  fitMeasured: 'Measured gap, setting',
  exportWorking: 'Building STL',
  assembly: 'Assembly steps',
  assemblyStep: 'Step',
  assemblyOf: 'of',
  assemblyPrev: 'Back',
  assemblyNext: 'Next',
  assemblyClose: 'Close',
  assemblyBlocked: 'No valid order. This module is blocked:',
  peg: 'peg',
  pegs: 'pegs',
  plate: 'plate',
  plates: 'plates',

  legendTitle: 'Controls',
  legendOrbit: 'Orbit',
  legendOrbitKeys: 'Drag, or one finger',
  legendZoom: 'Zoom',
  legendZoomKeys: 'Scroll, or pinch',
  legendPan: 'Move up and down',
  legendPanKeys: 'Right drag, Shift + drag, or two fingers',
  legendFrame: 'Frame a module',
  legendFrameKeys: 'Double click it',
  legendReset: 'Reset view',
  legendResetKeys: 'Double click empty space, or Home',
  legendSelect: 'Select',
  legendSelectKeys: 'Click, or tap',
  legendMulti: 'Select several',
  legendMultiKeys: 'Shift click',
  legendPlace: 'Place a saved module',
  legendPlaceKeys: 'Drag its card, or click it then the plinth',
  legendGrowHere: 'Grow here',
  legendGrowHereKeys: 'Click or Enter, Esc stops',
  legendRotate: 'Rotate a part',
  legendRotateKeys: 'R',
  legendLevel: 'Place under something',
  legendLevelKeys: 'Point at a side face; Q down, E up',
  legendUndo: 'Undo, redo',
  legendUndoKeys: 'Ctrl Z, Ctrl Y',
  legendDelete: 'Delete a part',
  legendDeleteKeys: 'Delete, or the Build button',
  legendTakeAway: 'Remove a part at once',
  legendTakeAwayKeys: 'Shift right click; in a puzzle it goes back to the tray',

  limitReached: 'That is the most modules Arco will draw at once.',
  budget: 'Budget',
  budgetFixed: 'Fixed',
  budgetCustom: 'Custom',
  budgetFantasy: 'Fantasy',
  budgetCap: 'Module cap',
  budgetOf: 'of',
  budgetGrows: 'each Grow adds',
  budgetTo: 'to',
  budgetReached: 'That is the budget',
  unstableNote: 'This one will not stand. Turn on Physics to watch.',
  loadFailed: 'Something failed to load. Reload the page to try again.',
  titleBlockGrid: 'Grid',
  titleBlockSeed: 'Seed',
  residentsTitle: 'Residents',
  residentTitle: 'Resident',
  newResident: 'New resident',
  newResidentAdded: 'joined the Residents box.',
  residentNotPlaced: 'Not placed yet',
  residentNotPlacedShort: 'waiting',
  residentLevel: 'Level',
  residentOf: 'of',
  residentPrev: 'Previous resident in this home',
  residentNext: 'Next resident in this home',
  residentNeeds: 'Needs',
  residentWants: 'Wants',
  residentHates: 'Hates',
  residentDream: 'Dream',
  residentNoHates: 'Nothing',
  residentHappy: 'Perfectly happy',
  residentMove: 'Move',
  residentSave: 'Save',
  residentBack: 'Back to tray',
  residentAmenities: 'Amenities', // draft: resident inspector toggle for the served-by chips
  residentAmenitiesTitle: 'Show which amenities serve this resident', // draft
  residentBackDone: 'is back in the Residents box.',
  residentsCleared: 'Everyone is back in the Residents box.', // draft
  residentSearch: 'Search by name', // draft
  residentRarityLabel: 'Rarity', // draft
  residentRarityAll: 'All rarities', // draft
  residentTabsLabel: 'Residents', // draft
  residentTabs: { housed: 'Housed', unhoused: 'Unhoused', perks: 'With perks' }, // draft
  residentPins: 'Pins', // draft
  residentPinsTitle: 'Show or hide the pins over each home', // draft
  showMore: 'Show more', // draft
  deskLoading: 'Loading', // draft
  residentSaved: 'Saved to the Collection.',
  residentAlreadySaved: 'Already in the Collection.',
  residentStoreCapped: 'You can keep 100 residents. Remove one to save another.',
  residentStoreFull: 'Could not write to browser storage (full or blocked). This resident stays until you close this page.',
  residentPlacing: 'Click a green home. Esc cancels.',
  residentMoving: 'Drop them on a green home. Esc puts them back.',
  residentNoRoom: 'That home has no room.',
  needWater: 'Water',
  needPower: 'Power',
  needMet: 'covered',
  needNotMet: 'not covered',
  needBasicMet: 'basic covered', // draft: basic need covered, the extra want not
  needSupplyOf: '{got} of {need}', // draft: a resident's water or power in the Arcology
  traitMet: 'Done',
  traitNotMet: 'Not done',
  traitTriggered: 'Triggered',
  traitClear: 'Clear',
  traitIgnored: 'Ignored', // draft: a triggered hate something lets them ignore
  traitHate: 'HATE', // draft (Run M12): a want or hate an effect turns into a hate
  hateTriggeredBy: 'Triggered by {source}', // draft (Run M12): what makes the line a hate
  hateSourcePiece: "{piece}'s {fn}", // draft (Run M12): a piece and its trait, such as Laundromat's Billboard
  hateIgnored: 'Ignored for now', // draft (Run M12): a Shrine or Mediator lets them ignore it
  hatedByTitle: 'Hated by', // draft (Run M12): inspector section, residents this piece makes hate a line
  residentsCollection: 'Residents',
  residentsCollectionEmpty: 'Save a resident from the Resident drawer to keep them here.',
  residentRemove: 'Remove resident',
  confirmDeleteResident: 'Remove this resident?',
  guestMergeAsk: (count) => `Add the ${count} ${count === 1 ? 'item' : 'items'} you saved while signed out to this account?`, // draft
  guestMergeOk: 'Add to account', // draft
  puzzleTitle: 'Puzzle',
  puzzleDaily: 'Daily',
  puzzleInfinite: 'Infinite',
  puzzleKind: 'Puzzle type',
  puzzleNumber: 'Daily',
  puzzleResidents: 'residents',
  puzzleSeed: 'Seed',
  puzzleWeekdays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  puzzleDifficulty: { easy: 'Easy', medium: 'Medium', hard: 'Hard' },
  puzzlePlaysAs: 'Plays as',
  puzzleWeekPick: 'Plays as',
  puzzleWeekAny: 'Any day',
  puzzleMissing: "Today's Daily is not here yet. Infinite works in the meantime.",
  puzzlePlayInfinite: 'Play Infinite',
  puzzleNew: 'New puzzle',
  puzzleConfirmNew: 'Start a new puzzle? This one is lost.',
  puzzleLoadingDaily: "Loading today's puzzle.",
  puzzleLoadingInfinite: 'Making a puzzle. This takes a few seconds.',
  puzzleLoadFailed: 'The puzzle failed to load. Try again.',
  puzzleSubmit: 'Submit',
  residentInArcology: 'In Arcology', // draft: label of the home icon on an owned resident card while they live there
  perksView: 'Perks', // draft: Collection button, a card per perk
  perksViewBack: 'Residents', // draft: back to the resident cards
  perksViewEmpty: 'No perks among these residents yet.', // draft
  applySkinFixed: 'Skins do not change how your {family} looks.', // draft: Apply as skin, only pieces no design reshapes
  applySkin: 'Apply as skin', // draft: Collection button, a saved design onto an owned Arcology piece
  applySkinNone: 'No {family} piece of this size is in your Arcology yet.', // draft
  applySkinSignIn: 'Sign in to put skins on your Arcology pieces.', // draft
  applySkinPick: 'Wear it on:', // draft: heading over the owned pieces to choose from
  applySkinGroup: '{family}, {rarity}, {copies} built or held', // draft: one owned piece choice
  applySkinBasic: '{name}: the selected one, or the first on your plinth', // draft: a basic piece choice; one piece wears it
  idPerks: 'Perks', // draft: label read out for the perk tags on the ID card front
  residentRent: 'Rent {rent}', // draft: a deployed Arcology resident's rent on their card
  residentUnhoused: 'Unhoused', // draft: the rent line of an Arcology resident with no home
  arcologyNoRentYet: '0 until water and power are on', // draft: rent slot on a housed resident's card while a need is unmet
  puzzleSubmitBlocked: "Can't submit: {reason}", // draft: a locked Submit says which check fails
  puzzleScoring: 'Scoring.',
  puzzleReady: 'Ready to submit',
  puzzleNoneLeft: 'None of these are left in the tray.',
  puzzleLockedHint: 'Anchors stay put. Move, turn or return the rest.',
  // Why Submit is off
  puzzleProblems: {
    'bad-layout': 'The layout could not be read',
    'unknown-piece': 'A piece is not from the tray',
    'over-count': 'Too many of one piece',
    'anchor-moved': 'An anchor was moved',
    'bad-wire': 'A manual string breaks the string rules',
    placement: 'A piece does not fit where it is',
    'site-broken': 'A site piece lost its footing',
    'site-on-plinth': 'A moved site piece sits on the plinth',
    unstable: 'The structure does not stand',
    'not-a-home': 'A resident is not in a home',
    'home-full': 'A home has too many residents',
    'unknown-resident': 'Someone here is not part of this puzzle',
  },
  // Draft: a blocked Submit names the rule and the line or module it fails on
  puzzleProblemDetails: {
    'bad-wire': '{type} {number} breaks a line rule: {rule}',
    placement: 'Placement check failed on the {name}: {reason}',
    'site-broken': 'Placement check failed on the site {name}: {reason}',
    unstable: 'Stability check failed: the {name} does not stand',
  },
  scoreLabel: 'Points',
  scorePts: 'pts',
  scoreReadout: '{points} pts · {percent}%', // draft: readout under the score bar cursor
  scoreReadoutLabel: '{points} points, {percent}% of par',
  scoreParFlag: 'Par {points}', // draft: label on the par flag
  parReached: 'Par reached', // score exactly at par
  parBeaten: 'Par beaten', // score above par
  scoreHelp: 'How points work',
  scoreRulesTitle: 'How points work',
  scoreRules: {
    needMet: 'Each need covered (water, power)',
    needMissed: 'Each need not covered',
    wantMet: 'Each want done',
    wantMissed: 'Each want not done',
    hateTriggered: 'Each hate triggered',
    dreamMet: 'A dream done',
    happy: 'Perfectly happy: every want, no hate, the dream',
    unusedPiece: 'Each tray piece left unused, up to +10',
    demolition: 'Each site piece returned to the tray (demolition)',
    siteMove: 'Each site piece moved or turned',
  },
  scoreOfPar: 'of par',
  scoreUnused: 'unused pieces',
  scoreDemolition: 'demolition',
  scoreSiteMove: 'site piece moved',
  scoreFestive: 'festive piece placed',
  resultsTitle: 'Results',
  resultsPoints: 'points',
  resultsPar: 'Par',
  resultsShare: 'Copy result',
  resultsShareButton: 'Share',
  resultsShared: 'Short result copied.',
  resultsCopied: 'Copied.',
  resultsCopyFailed: 'Could not copy. Select the text and copy it.',
  resultsShowPar: 'Show par',
  resultsHidePar: 'Back to my layout',
  resultsParTitle: 'Par breakdown',
  resultsViewingPar: 'Viewing par',
  resultsParLoading: 'Scoring par...',
  resultsClose: 'Close',
  resultsUnplaced: 'Not placed',
  resultsStreak: 'Streak',
  resultsWins: 'Wins',
  resultsBest: 'Best',
  resultsPlayed: 'Played',
  resultsSaveFailed: 'Could not write to browser storage, so this result is not kept.',
  resultsShareTitle: 'Arco',
  resultsUnusedLine: 'Unused pieces',
  resultsDemolitionLine: 'Site pieces removed (demolition)',
  resultsSiteMoveLine: 'Site pieces moved',
  resultsFestiveLine: 'Festive pieces placed',
  frostRewardCookies: '{name} came for the cookies and is in your Collection.',
  frostRewardMilk: `The Pool of Milk brought a festive ${DELIVERY}. It is in your Collection.`,
  seedPacketNote: 'There was a seed packet in the box: {crop}. It is in your seed tin.', // draft (Run E1)
  festiveNeedsSupply: { milk: 'The roll only comes if the pool has all its water when you submit.', cookies: 'The roll only comes if the oven has all its power when you submit.' }, // draft (Run P1)
  festiveNoSupply: { milk: 'The roll comes even if it has no water.', cookies: 'The roll comes even if it has no power.' },
  // In the inspector, as the supply stands now; draft
  festiveStanding: {
    milk: { on: "Watered: you'll get a festive module roll when you submit.", off: 'Not watered: no festive roll yet.' },
    cookies: { on: "Powered: you'll get a festive resident roll when you submit.", off: 'Not powered: no festive roll yet.' },
  },
  festiveDry: { milk: 'No festive roll this time: the Pool of Milk did not have all its water.', cookies: 'No festive roll this time: the Mountain of Cookies did not have all its power.' }, // draft (Run P1)
  festiveEnvelope: FESTIVE_DELIVERY, // draft
  festiveFrom: { milk: 'from the Pool of Milk', cookies: 'from the Mountain of Cookies' }, // draft
  festiveWaitingNote: `Your ${FESTIVE_DELIVERY} is waiting, unopened, in your Collection.`, // draft
  festiveOpenedDelivery: `${FESTIVE_DELIVERY} opened. The piece is in your Collection.`, // draft
  festiveArrival: '{name} came for the cookies and has joined your Collection.', // draft
  frostRewardHeld: 'Your Collection is full, so the festive extra is held for you. It moves in when there is room.', // draft
  frostRewardHeldResident: '{name} came for the cookies. Your Collection is full, so they are held for you until there is room.', // draft
  // Frost Line special modules (Run E3, draft)
  specialTitle: 'Special module', // draft
  specialLevels: { placed: 'Placed', running: 'Running', full: 'Full' }, // draft
  specialLevelTips: { placed: 'Decoration with its Frost Line tag.', running: 'Its core needs are met.', full: 'The whole chain is met.' }, // draft
  specialRunningNeeds: 'Running needs', // draft
  specialFullNeeds: 'Full needs', // draft
  specialNotPlaced: 'Not placed', // draft
  specialBonus: '{level}: residents within {reach} cells get +{happy} happiness; the nearest {serves} count it as {group}.', // draft
  specialGroups: { leisure: 'a leisure amenity', social: 'a social amenity', park: 'a playground', lookout: 'a lookout' }, // draft
  specialNeeds: {
    power: 'Power', water: 'Water', lit: 'A light reaches it', warm: 'Warmth from a heat source', cold: 'No heat source in range', snow: 'Snow within {cells} cells',
    edge: 'On the plinth edge', nolights: 'No festive lights within {cells} cells', floor: 'Floor {floor} or higher', near: '{piece} within {cells} cells',
    crowd: '{count} residents living within {cells} cells', inside: 'A {kind} living inside', kind: 'A {kind} living in it or within {cells} cells',
    insideNamed: '{kind} living inside', kindOr: 'A {kind} or an {piece} within {cells} cells', kindNamed: '{kind} living in it or within {cells} cells', grows: '{crop} growing in it', planted: '{crop} growing within {cells} cells',
  }, // draft
  // The same needs in a word or two, on the tray card (Run FL4, draft)
  specialNeedsShort: { power: 'Power', water: 'Water', lit: 'Light', warm: 'Warmth', cold: 'No heat', snow: 'Snow', edge: 'Plinth edge', nolights: 'No lights', floor: 'Floor {floor}+', near: '{piece}', crowd: '{count} residents', inside: 'A {kind}', kind: 'A {kind}', named: '{kind}', grows: '{crop}', planted: '{crop}' },
  // A festive kind in running text; named ones take no article (Run FL1)
  festiveKindRunning: { snowman: 'snowman', gingerbread: 'gingerbread', caroler: 'caroler', skater: 'skater', mallsanta: 'mall Santa', elf: 'elf', nutcracker: 'nutcracker', humbug: 'the Humbug', santa: 'Santa' }, // draft
  festiveKindNamed: ['humbug', 'santa'], // kinds with a proper name
  // A line under a festive resident's ID card fields, for kinds that have one (Run FL1)
  festiveKindNotes: { humbug: 'Insists he has never stolen a holiday in his life. Keep an eye on your string lights.' }, // draft
  // Special modules in the Arcology (Run B1, draft): each effect as a name and a line
  effectsAt: 'At {level}',
  effectsNow: 'Now',
  effectEvery: 'every resident',
  effectFestive: 'festive residents',
  effectHigh: 'residents on floor {floor} or higher',
  effectInstead: 'It replaces the +{value}, it does not add.',
  effectGroups: { leisure: 'leisure', social: 'social', park: 'play', lookout: 'lookout', food: 'food', culture: 'culture' },
  festiveKindPlurals: { elf: 'elves', gingerbread: 'gingerbread residents', skater: 'ice skaters', snowman: 'snowmen' },
  effectNames: {
    rent: 'Rent', perResident: 'Busy floor', shoppers: 'Shoppers', floors: 'Altitude', crops: 'Winter garden', snow: 'Snowed in', quiet: 'Solitude', post: 'Post round',
    happy: 'Cheer', serves: 'Amenity', audience: 'Full house', calm: 'Soft focus', companions: 'Companions', santaslist: "Santa's list", visit: 'A visitor',
  },
  specialEffects: {
    rent: '+{value} Bricks of rent.',
    perResident: '+{value} {value|Brick|Bricks} for {who} within {cells} {cells|cell|cells}, up to {upTo}.',
    perResidents: '+{value} Bricks for every {per} residents within {cells} {cells|cell|cells}, up to {upTo} residents.',
    shoppers: '+{value} {value|Brick|Bricks} for each resident it serves.',
    floors: '+{value} {value|Brick|Bricks} for each floor up it stands, up to {upTo} floors.',
    floorsPer: '+{value} {value|Brick|Bricks} for every {per} floors up it stands, up to {upTo} floors.',
    crops: '+{value} {value|Brick|Bricks} for each winter crop growing within {cells} {cells|cell|cells}, up to {upTo}.',
    snow: '+{value} {value|Brick|Bricks} for each snowy piece within {cells} {cells|cell|cells}, up to {upTo}. A running Snow machine counts as all of them.',
    quiet: '+{value} Bricks, less {less} for each other resident within {cells} {cells|cell|cells}.',
    post: '+{value} {value|Brick|Bricks} for each resident within {cells} {cells|cell|cells} of its Post office, up to {upTo}.',
    happy: '+{value} happiness for {who} within {cells} {cells|cell|cells}.',
    serves: 'Counts as a {groups} amenity for the nearest {count} residents within {cells} {cells|cell|cells}.',
    audience: '+{value} happiness for each resident it serves.',
    calm: 'Residents within {cells} {cells|cell|cells} ignore one hate.',
    companions: 'Its Reindeer stable, Elf bunkhouse and Toy assembly line within {near} cells each do more.',
    visit: 'Once filed: +{chance}% to the chance of {who} joining you on each rung you finish.',
    santaslist: `Once filed, you are on Santa's list: everyone has Holiday spirit during the Frost Line (+{spirit}% signing and ${DELIVERY} chances), and yours stays after it ends.`, // draft
  },
  elvesAtWork: "Elves at work ({count}): +{percent}% to the Workshop's bonuses", // draft
  elvesAtWorkNote: "Each elf living in the Workshop, its stable, bunkhouse or assembly line adds {each}% to its Rent, Busy floor and Cheer, up to {most} elves.", // draft
  specialSpare: 'Another of these earns the rent and happiness. This one still counts as an amenity.',
  companionTitle: 'Workshop companion',
  companionLines: {
    reindeerstable: "Within {near} cells of a Full Santa's Workshop: +{rent} Bricks, and residents within {cells} {cells|cell|cells} of it get +{happy} happiness.",
    elfbunkhouse: "Within {near} cells of a Full Santa's Workshop: +{rent} Bricks. It houses {elves} more elf.",
    toyassembly: "Within {near} cells of a Full Santa's Workshop: +{rent} Bricks, and it no longer counts as industry for its neighbours.",
  },
  bricksSpecials: 'Special modules', // draft: Bricks ledger line
  luckNames: { frostline: 'Frost Line tags' }, // draft: chance lines that are not a perk
  santasListDaily: `You are on Santa's list, so your Holiday spirit stays: +{spirit}% on every signing chance and on the ${DELIVERY}.`, // draft
  specialMet: 'Met', // draft
  specialMissing: 'Missing', // draft
  boardTitle: "Today's board",
  boardYou: 'You: #{rank} of {total}',
  boardEmpty: 'No results yet.',
  boardLoading: 'Sending your result...',
  boardSignIn: 'Sign in or sign up to save this score and put it on the board.',
  boardSignInButton: 'Sign in',
  boardSignUpButton: 'Sign up',
  boardAlready: 'Only your first result today counts on the board.',
  boardOffline: "Can't reach the server right now.",
  boardRetrying: 'The server is slow to answer. Trying again...', // draft
  boardUnsent: 'The server did not answer, so your result may not be saved yet.', // draft
  boardTryAgain: 'Try again', // draft
  boardRefused: 'The board did not take this result.',
  boardClosed: 'This Daily closed at midnight Eastern, so it is saved on this device only.',
  accountSignIn: 'Sign in',
  accountSignUp: 'Sign up',
  accountUsername: 'Username',
  accountPassword: 'Password',
  accountUsernameHint: '2 to 20 letters, digits or marks like :D or <3. No spaces, accents, emoji, or # @ / \\ ` ".',
  accountPasswordHint: 'At least 8 characters.',
  accountOptional: 'Arco works without an account. Signing in keeps your residents, your Collection and your Arcology, and puts your Daily on the board.', // draft (Run L1B)
  accountWorking: 'One moment...',
  accountSignOut: 'Sign out',
  accountDelete: 'Delete my account',
  accountDeleteAsk: 'This removes your account, results and saved items for good. Enter your password to confirm.',
  accountDeleteConfirm: 'Delete for good',
  accountCancel: 'Cancel',
  accountDeleted: 'Account deleted.',
  accountChangeName: 'Change username',
  accountChangePassword: 'Change password',
  accountNewUsername: 'New username',
  accountCurrentPassword: 'Current password',
  accountNewPassword: 'New password',
  accountSave: 'Save',
  accountRenameHint: 'You can change it once a day. Your old name is free for others at once.',
  accountRenameWait: 'You can change it again after {when}.',
  accountRenamed: 'Username changed.',
  accountPasswordChanged: 'Password changed. Other devices are signed out.',
  accountViewProfile: 'View profile',
  accountBoards: 'Leaderboards',
  accountFriends: 'Friends',
  accountSettings: 'Settings',
  accountRedeem: 'Redeem promotional code', // draft (Run FL3): account menu
  codeKicker: 'Promotional code', // draft
  codeTitle: 'Redeem a code', // draft
  codeIntro: 'Type your code. Capitals and spaces do not matter.', // draft
  codeLabel: 'Promotional code', // draft
  codeRedeem: 'Redeem', // draft
  codeWorking: 'Checking the code.', // draft
  codeSignIn: 'Sign in first. What a code gives is kept on your account.', // draft
  codeDoneTitle: 'Code redeemed', // draft
  codeDone: 'These are yours to keep.', // draft
  codeDoneBadge: 'These are yours to keep. Happy New Year.', // New Year 2027, draft
  codeBadge: 'Badge', // New Year 2027, draft
  codeSample: 'A sample from the test page. Nothing is saved.', // draft
  codeModule: 'Festive module', // draft
  codeNewYearModule: 'New Year module', // New Year 2027, draft
  stallSkinKind: 'Market stall skin', // New Year 2027, draft
  stallSkinNote: 'Changes the look of this stall only. Its size, ports and traits stay.', // New Year 2027, draft: under a market stall's skin cards
  perkEventTags: { newyear27: 'New Year special' }, // New Year 2027, draft: beside a perk only its residents bring
  perkEventTips: { newyear27: 'A special perk. Only New Year residents have it.' }, // New Year 2027, draft
  stallNames: { newyear27: 'Market stall, New Year' }, // New Year 2027, draft: an owned market stall in an event's look
  codeResident: 'Festive resident', // draft
  codeNewYearResident: 'New Year resident', // New Year 2027, draft
  codeErrors: { // draft: why a code gave nothing
    'code-wrong': 'That code does not match any we know. Check the spelling and try again.',
    'code-used': 'You have already redeemed this code. Each one works once per account.',
    'code-ended': 'This code has ended and can no longer be redeemed.',
    'code-early': 'This code is not open yet. Try again a little later.',
    'code-slow': 'That is a lot of tries. Wait ten minutes, then try again.',
    'code-full': 'Your Collection is full. Make room, then redeem the code. It is still unused.',
  },
  coreSkinKind: 'Core skin', // draft: a skin for the Arcology Core
  coreSkinNames: { frostline: 'Frost Line', newyear27: 'New Year, with sign', newyear: 'New Year, without sign' }, // draft: shown bold in the event's blue
  coreSkinAbout: {
    newyear27: 'A skin for a market stall you own, any size: crates of rockets, sparklers, bunting, paper lanterns and a 2027 sign. Select the stall in your Arcology to put it on.',
    newyear: 'A skin for a market stall you own, any size: crates of rockets, sparklers, bunting and paper lanterns, for any year. Select the stall in your Arcology to put it on.',
    frostline: 'A skin for your Arcology Core: string lights, a wreath over the door, a little snow and a small tree beside it. Select the Core in your Arcology to put it on.' }, // draft
  coreSkinNote: 'Changes the look of the Core only; its ports and supply stay.', // draft: under the Core's skin cards
  fromLine: 'From a {source}', // draft: where a piece or skin came from
  sourceNames: { promo: 'promotional code' }, // draft
  settingsKicker: 'Settings',
  settingsGame: 'Game', // draft
  settingsControls: 'On-screen controls', // draft
  settingsControlsNote: 'Undo, Redo, zoom and Reset view as buttons at the bottom of the screen, for a trackpad or no scroll wheel.', // draft
  controlsBar: 'On-screen controls', // draft
  controlsUndo: 'Undo', // draft
  controlsRedo: 'Redo', // draft
  controlsZoom: 'Zoom', // draft
  controlsReset: 'Reset view', // draft
  controlsTurn: 'Turn', // draft (Run L1B): shown while a piece is held
  controlsTurnTitle: 'Turn the piece you hold', // draft
  controlsLower: 'Lower', // draft
  controlsLowerTitle: 'Place it one level lower', // draft
  controlsHigher: 'Higher', // draft
  controlsHigherTitle: 'Place it one level higher', // draft
  controlsBend: 'Undo bend', // draft: while a line is drawn
  controlsBendTitle: 'Take back the last bend', // draft
  controlsCancel: 'Cancel', // draft
  controlsCancelTitle: 'Put down what you hold, or drop the line you are drawing', // draft
  controlsMove: 'Move', // draft: one placed piece is selected
  controlsMoveTitle: 'Pick up the selected piece to move it', // draft
  controlsResetTitle: 'Reset the view, like double clicking empty space', // draft
  friendsKicker: 'Friends',
  friendsCount: '{count} of {max}',
  friendsToday: 'Today',
  friendsNotPlayed: 'Not yet',
  friendsEmpty: "No friends yet. Open a player's profile and press Add friend.",
  friendsSignedOut: 'Sign in to keep a friends list.',
  friendsBoard: 'Friends board',
  boardsPlayer: 'Player',
  settingsDanger: 'Danger zone',
  settingsSignedOut: 'Sign in to change your name, password and account.',
  // Player signature pick (draft for Ken)
  signKicker: 'Signature',
  signTitle: 'Pick your signature',
  signText: 'You sign every form with it. Click the one you like, then confirm.', // draft (Run M14: says how to pick)
  signCardLabel: 'Use this signature',
  signReroll: 'Reroll',
  signConfirm: 'Confirm',
  signBack: 'Back',
  signWarning: "This signature is yours for good. You can't change it later.",
  signFailed: 'Your signature did not save. Try again.',
  // Recovery codes (draft for Ken)
  recoveryKicker: 'Recovery code',
  recoveryTitle: 'Your recovery code',
  recoveryWarning: 'Write this down. It is the only way back into your account if you forget your password.',
  recoveryCopy: 'Copy',
  recoveryCopied: 'Copied.',
  recoveryCopyFailed: 'Copy did not work here. Write it down instead.',
  recoverySaved: 'I saved it',
  recoveryContinue: 'Continue',
  recoveryForgot: 'Forgot password?',
  recoveryBack: 'Back to sign in',
  recoveryCodeLabel: 'Recovery code',
  recoveryFormHint: 'Enter your username, the recovery code you saved and a new password. Other devices will be signed out.',
  recoverySubmit: 'Set new password',
  recoverySection: 'Recovery code',
  recoverySettingsHint: 'Your recovery code gets you back in if you forget your password. A new one replaces the old one.',
  recoverySettingsNone: 'You do not have a recovery code yet. Make one now.',
  recoveryMake: 'Make a new recovery code',
  recoveryAskTitle: 'Make your recovery code',
  recoveryAskText: 'Your account has no recovery code yet. It is the only way back in if you forget your password. Enter your password to make one.',
  recoveryAskMake: 'Make my code',
  recoveryAskLater: 'Later',
  // How to play (draft for Ken); {name} is filled from config
  tutorialOpen: 'How to play',
  tutorialKicker: 'How to play',
  tutorialBack: 'Back',
  tutorialNext: 'Next',
  tutorialClose: 'Close',
  tutorialStep: 'Card {index} of {count}',
  // Arcology (Run F3), all draft
  arcologyHelpKicker: 'How the Arcology works',
  arcologyHelpCards: {
    residents: { title: 'Residents pay rent', text: 'Move residents from your Collection into homes. Each one housed pays rent in Bricks, more for rarer residents. Rent follows happiness at the last filing: everyone starts at 5, each unmet want or hate takes 1 off and boosts add theirs. At 5 they pay full rent, each point under 5 takes 15% off (never below half), and points over 5 add up to 25% more.' }, // draft (Run M6)
    bricks: { title: 'Bricks', text: 'Bricks are space to build, not money. You start with {base}, rent adds more, and nothing piles up over time. Every piece uses Bricks while it stands, by its size in cells. Homes use 3 more for each resident they hold.' },
    pieces: { title: 'Owned and basic pieces', text: `Basic pieces are always there and always cost the same. Each one looks a little different where it stands, but never gains ports. Pieces from ${DELIVERIES} are yours, and the rarer they are, the more they cost. Every tray card shows its price.` },
    supply: { title: 'The Core and supply', text: 'The Core in the middle of your plinth is fixed, fed by the pump and solar panels at the east edge. Its water and power ports face them, and the space in front of them stays clear. It gives enough water and power for {coreSlots} residents. Each home needs 1 of each for every resident it holds, sent along the lines you draw. A home that gets less counts as having none. For more, place a water main or generator room ({sourceBricks} Bricks, enough for {sourceSlots} residents each), each with three outlets, and draw a line to it. A water main sits only on the plinth; its built-in pump lifts water up to {mainLift} floors, and higher needs a pump. A scrappy solar panel or water catcher is cheap, gives 1 and has one outlet.' },
    filing: { title: 'Filing plans', text: 'Everything is a draft until you file it. Filing checks each resident against their wants and hates. One who is unhappy gets a notice and leaves at midnight Eastern, whatever you change after.' },
    perks: { title: 'New perks', text: 'Some residents come with a perk: Common ones sometimes, Rare ones usually, Landmark and Exotic always. A perk starts working once that resident is housed in plans you have filed, and shows as a tag on their card. The Active perks list shows each one at work and who it comes from.' },
    skins: { title: 'Skins', text: 'Pick an owned piece and press Change skin to wear one of your saved designs of the same kind and size, or press Apply as skin on a saved design in the Collection. A skin changes the look and which faces join, never the ports or what the piece does.' },
  },
  brickWord: 'Brick', // draft: Build tray card cost after the number, one
  bricksWord: 'Bricks', // draft: Build tray card cost after the number, more than one
  arcologyBrick: '{count} Brick',
  arcologyHelpSpend: '-{count} Bricks', // draft
  arcologyHelpExample: { name: 'Ada Vance', perk: 'lucky', value: 2, from: 'From Ada Vance' }, // draft: the perks card's example
  arcologyHelpSkinDrawer: 'Skins', // draft
  arcologyBricks: '{count} Bricks',
  // Frost Line festive module names (Run E1, draft)
  festiveModuleNames: { hearth: 'Hearth', stringlights: 'String lights', snowfence: 'Snow fence', cocoastand: 'Hot cocoa stand', chimneystack: 'Chimney stack', igloo: 'Igloo', gingerbreadhouse: 'Gingerbread house', elfbunkhouse: 'Elf bunkhouse', icerink: 'Ice rink', postoffice: 'Post office', boilerroom: 'Boiler room', reindeerstable: 'Reindeer stable', toyassembly: 'Toy assembly line', treeplaza: 'Christmas tree plaza', cookies: 'Mountain of Cookies', milk: 'Pool of Milk', toystore: 'Tinker & Tock Toys', snowglobe: 'Snow globe pavilion', candycane: 'Candy cane grove', humbugcave: "The Humbug's Cave", skilodge: 'Ski lodge', nutcracker: 'Nutcracker theatre', gingerbreadmansion: 'Gingerbread Mansion', icepalace: 'Ice Palace', toyfactory: 'Toy Factory', workshop: "Santa's Workshop", snowmachine: 'Snow machine' },
  arcologyBasicNames: { home: 'Home', studio: 'Studio', farm: 'Planter', plot: 'Farm plot', hydro: 'Scrappy hydroponic', hydrofull: 'Hydroponic', block: 'Block', infill: 'Infill block', slab: 'Slab', stair: 'Stair', pump: 'Pump', relay: 'Relay', power: 'Generator room', water: 'Water main', scrapsolar: 'Scrappy solar panel', scrapwater: 'Scrappy water catcher', solararray: 'Solar array', cistern: 'Rain cistern', scraplamp: 'Scrappy lamp',
    bridge1: 'Bridge, 1 cell', bridge2: 'Bridge, 2 cells', bridge3: 'Bridge, 3 cells', arch1: 'Arch, 1 cell', arch2: 'Arch, 2 cells', arch3: 'Arch, 3 cells', steps: 'Stairs', fins: 'Concrete fins', curve: 'Curved support', bracket: 'Bracket', brise: 'Brise-soleil', panel: 'Textured panel', servicewall: 'Service wall', servicefloor: 'Service floor', pilotis: 'Pilotis',
    pergola: 'Pergola', trellis: 'Trellis fin', gardenstairs: 'Garden stairs' },
  arcologyFile: 'File plans',
  arcologyUnfiledOne: '1 unfiled resident', // draft
  arcologyUnfiled: '{count} unfiled residents', // draft
  unfiledMoods: { need: 'A need is missing', happy: 'Perfectly happy', mixed: 'Needs met, but a want is missing or a hate is near' }, // draft: unfiled row states
  unfiledMoodIcons: { need: '!', happy: '\u2713', mixed: '~' }, // row state marks
  // Draft: drawn lines that carry nothing, by type, one and many
  arcologyBlocked: { water: ['1 pipe is blocked', '{count} pipes are blocked'], power: ['1 wire is blocked', '{count} wires are blocked'], line: ['1 line is blocked', '{count} lines are blocked'] },
  arcologyRevert: 'Revert to last filed',
  arcologyHow: 'How the Arcology works',
  arcologyNoticesTitle: 'Notices',
  arcologyLeaves: 'Leaves at midnight',
  arcologyLoading: 'Opening your Arcology',
  arcologyStarting: 'Laying out your first pieces',
  arcologyAddingCore: 'Adding the Core to your Arcology',
  arcologyUpdatingPorts: 'Updating the ports on your Arcology',
  arcologyCoreName: 'Arcology Core',
  arcologyCoreChip: 'Fixed',
  arcologyCoreNote: 'The Core is part of the plinth. It cannot be moved or removed. The pump and solar panels at the east edge feed it.',
  arcologyCoreRefused: 'The Core is fixed to the plinth.',
  arcologyLoadFailed: "Couldn't load your Arcology. Try again in a moment.",
  arcologyScoring: 'Checking residents',
  arcologyScoreSlow: 'Not filed: checking residents took longer than {seconds} seconds. Your plan is unchanged; try Filing again.', // draft: the resident check timed out
  arcologyScoreError: 'Not filed: the resident check stopped with an error. Your plan is unchanged; try Filing again.', // draft: the resident scorer threw
  arcologyScoreChanged: 'Not filed: the plan changed while residents were being checked. File again when it settles.', // draft: the score is for another plan
  arcologyDraft: 'Draft, not filed yet',
  arcologyErrorCode: 'The server refused it ({code}).', // draft: an answer with no words of its own
  arcologySaved: 'All changes saved.', // draft
  arcologySaveFailed: 'Not saved to your account yet. {reason} Your changes are kept in this browser and saving is tried again.', // draft
  arcologyDraftHint: 'Your changes save as a draft while you build. File plans to move your residents in and start their rent.', // draft (Run L1B)
  arcologyFiledAt: 'Filed {date}',
  arcologyFiled: 'Plans filed.',
  arcologyFiledNotices: 'Plans filed. Notices given: {names}.',
  arcologyConfirmRevert: 'Put back the last filed plans?',
  arcologyErrors: {
    'over-bricks': 'Over your Bricks. Take out a basic piece or house another resident.',
    'over-copies': 'More copies placed than you own.',
    'not-owned': 'One of these residents is no longer yours.',
    'not-a-home': 'A resident is in something that is not a home.',
    'home-full': 'A home has more residents than it has room for.',
    'unknown-piece': 'A piece is not one of yours.',
    'bad-skin': 'A skin uses a design you no longer have.',
    'core-moved': 'The Core moved from its spot. Reload the Arcology and file again.',
    'old-ports': 'This Arcology was saved by an older version of the site. Reload the page and try again.',
    'bad-facts': 'Still checking residents. Try again in a moment.',
    'too-large': 'These plans are too big to file.',
    'bad-plan': 'Something in this plan could not be read.', // draft
    'bad-json': 'The plan did not arrive whole. Try again.', // draft
    'no-arcology': 'No Arcology was found for this account. Reload the page.', // draft
    'unknown-crop': 'A plot holds a crop you have not found yet.', // draft
    'wet-crop': 'A water crop is planted in a dry plot.', // draft
    'not-a-plot': 'Something is planted on a piece that is not a plot.', // draft
    'plot-locked': 'A placed plot or garden piece is not unlocked yet.', // draft
    'signed-out': 'You are signed out. Sign in again; your changes are kept in this browser.', // draft
    offline: 'The server did not answer. Try again in a moment.', // draft
    server: 'The server had a problem. Try again in a moment.', // draft
  },
  arcologyOwnedTab: 'Owned',
  arcologyBasicTab: 'Basic',
  arcologyDecorTab: 'Decor',
  plotLocked: 'Unlocks at {count} discoveries',
  pieceLater: 'Unlocks later', // draft: tooltip on a piece locked until a later update
  gardenButton: 'Garden',
  gardenKeyTitle: 'Tend plots one after another (G)',
  gardenTitle: 'Garden',
  gardenAll: 'All',
  gardenTier: 'Tier {tier}',
  gardenSearch: 'Find a seed',
  gardenNoSeeds: 'No seeds match.',
  gardenUnknown: 'Unknown seedling',
  gardenSeedlingReady: 'Grown. Click to record it in the Field Journal',
  gardenPausedShort: 'Paused, short of water',
  gardenLeft: '{time} left',
  gardenNow: 'under a minute',
  gardenMinutes: '{count} min',
  gardenHours: '{hours} h',
  gardenHoursMinutes: '{hours} h {minutes} min',
  gardenRefused: { taken: 'That slot is already planted.', unknown: 'That seed is not in the Field Journal yet.', wet: 'That crop grows only in a hydroponic.', soil: 'That crop grows only in soil.', none: '' },
  // draft: Garden mode seed tin and Field Journal book (Run T10 UI)
  gardenRemove: 'Remove plant', // draft (Run L1B): bubble on a tapped plant
  gardenRemoveAsk: 'Remove {name}? The plant and its growth are lost.', // draft
  gardenRemoveYes: 'Remove', // draft
  gardenTinTitle: 'Seed tin',
  gardenTinHelpTouch: 'Tap a packet, then a slot. Tap a plant to remove it. Tap another plot to tend it.', // draft (Run L1B): with on-screen controls on
  gardenTinHelp: 'Click a packet, then a slot. Right-click clears. Arrows or Tab change plot, Esc leaves.',
  gardenTierFilter: 'Tier',
  gardenConditionFilter: 'Condition',
  gardenAllTiers: 'All tiers',
  gardenAllConditions: 'All conditions',
  gardenHasCondition: 'Has a condition',
  gardenNoCondition: 'No condition',
  gardenConditionNames: { open: 'Open light', partial: 'Partial shade', shade: 'Shade', ground: 'Ground', low: 'Low up', high: 'High up', planter: 'Planter', farmplot: 'Farm plot', hydro: 'Hydroponic' },
  gardenConditionNotes: {
    open: 'Nothing stands anywhere above the plot.',
    partial: 'Something stands above the plot, and at least two of its sides are open.',
    shade: 'Something stands above the plot, and at least three of its four sides are closed in.',
    ground: 'The plot sits on the plinth, floor 1.',
    low: 'The plot sits on floor 2, 3 or 4.',
    high: 'The plot sits on floor 5 or higher.',
    planter: 'The plot is a planter.',
    farmplot: 'The plot is a farm plot on the plinth.',
    hydro: 'The plot is a hydroponic, Scrappy or full. Wet crops grow only here.',
  },
  gardenResidentsSoon: 'Resident assignment: coming soon',
  gardenRibbons: 'Journal sections',
  gardenSections: { plot: 'This plot', plants: 'Plants', conditions: 'Conditions', finds: 'Discoveries' },
  gardenNoPlot: 'No plot to tend.',
  gardenEmptySlot: 'Empty slot',
  gardenSlotReady: 'ready',
  gardenJoinedTitle: '{type}, {count} joined',
  gardenCrossLine: '{child}: {parents}',
  gardenCrossesLabel: 'Crosses you know',
  gardenStarterNote: 'A starter seed. Every other crop is grown from these.',
  gardenBookmark: '{name} in hand. Opens its page',
  plotTitle: 'Garden',
  plotTend: 'Tend',
  plotGrown: 'Grown',
  plotStages: { seedling: 'Sprouting', middle: 'Growing', grown: 'Grown' },
  plotEmpty: '{count} empty',
  plotSeedlings: 'Unknown seedlings: {count}',
  plotSeedlingsReady: 'Unknown seedlings: {count}, ready to record',
  plotPaused: 'Paused, short of water',
  plotPausedNote: 'Growth is paused until this plot has water again. Nothing is lost.',
  claimFound: 'New in the Field Journal: {name}',
  claimMissed: 'The seedling did not take. Replant one of its neighbours to try {name} again.',
  claimFailed: 'Could not record the seedling. Try again in a moment.',
  claimRefused: { 'not-grown': 'The seedling is still growing.', tried: 'These neighbours already tried. Replant one of them to try again.', 'no-seedling': 'That slot has no seedling to record.' },
  journalButton: 'Field Journal',
  farmJournalTip: 'Field Journal', // draft: notebook tooltip in the farming corner
  farmGardenTip: 'Garden mode', // draft: trowel tooltip
  farmNoPlots: 'Place a planter or farm plot first', // draft: trowel with no plots, its label and note
  farmJournalCoverTop: 'Field', // draft: on the notebook label
  farmJournalCoverBottom: 'Journal',
  journalTitle: 'Field Journal',
  journalCount: '{found} of {total} crops found',
  journalGrowTime: '{time} grow time', // draft: under the tier on a Collection crop card
  journalLikedBy: 'Liked by {names}',
  journalContents: 'Contents', // draft: Field Journal book, first page
  journalDiscoveries: 'Discoveries',
  journalProgress: 'Progress',
  journalMilestones: 'Milestones',
  journalNone: 'Nothing found yet. Grow crops side by side and something new may sprout between them.',
  journalFoundOf: '{found} of {total} found',
  journalNextMany: '{count} more discoveries to the next milestone',
  journalNextOne: '1 more discovery to the next milestone',
  journalAllReached: 'Every milestone reached',
  journalMilestoneItem: '{count} found: {name}',
  journalMilestoneDone: 'Unlocked',
  journalMilestoneLeft: '{count} more needed',
  journalGrows: 'Grows in {time}',
  journalFoundOn: 'Found {date}',
  journalRecipe: 'Grown from {parents}',
  journalAnd: 'and',
  journalLight: { open: 'in open light', partial: 'in partial shade', shade: 'in shade' },
  journalWinterTier: 'Winter seed · {name}', // draft (Run E1)
  winterTierNames: { 1: 'Common', 2: 'Rare', 3: 'Top', 4: 'Legend' }, // draft (Run E1)
  journalWinter: { warm: 'in the warmth of a heat source', lights: 'near string lights', snow: 'near snow (a snow fence, igloo or ice rink)' }, // draft: winter cross conditions (Run E1)
  journalHeight: { ground: 'on the ground', low: 'low up', high: 'high up' },
  journalPlot: { planter: 'in a planter', farmplot: 'in a farm plot', hydro: 'in a hydroponic', soil: 'in a planter or farm plot' }, // soil: draft, a cross whose twin grows in a hydroponic (Run M8)
  cropGrows: { soil: 'Soil only', water: 'Water only', both: 'Water or soil' }, // draft: where a crop grows, in the Field Journal (Run M8)
  journalTierLine: 'Tier {tier} · {name}',
  journalTierHeading: 'Tier {tier} · {name}', // draft: tier heading in the book
  tierNames: { 1: 'Field crops', 2: 'Kitchen garden', 3: 'Market garden', 4: 'Specialty', 5: 'Heirloom' }, // draft: one name per crop tier
  journalPrevPage: 'Previous page',
  journalNextPage: 'Next page',
  journalCloseBook: 'Close the Field Journal',
  plotLikedBy: 'Liked by {names}. A grown plant within {cells} {cells|cell|cells} of their home makes them a little happier.',
  plotTypeNames: { planter: 'Planter', farmplot: 'Farm plot', hydro: 'Scrappy hydroponic', hydrofull: 'Hydroponic', planterbox: 'Planter box' },
  crops: {
    wheat: { name: 'Wheat' },
    bean: { name: 'Runner bean' },
    mint: { name: 'Mint' },
    duckweed: { name: 'Duckweed', about: 'Tiny round leaves that float in a mat and double in days.' }, // draft (Run M8)
    waterspinach: { name: 'Water spinach', about: 'Hollow stems and soft leaves that trail across still water.' }, // draft
    barley: { name: 'Barley' },
    pea: { name: 'Pea' },
    basil: { name: 'Basil' },
    oat: { name: 'Oat' },
    lentil: { name: 'Lentil' },
    chive: { name: 'Chive' },
    rye: { name: 'Rye' },
    clover: { name: 'Clover' },
    watermint: { name: 'Water mint', about: 'Mint grown with its roots in water. Sharper, with purple stems.' }, // draft
    azolla: { name: 'Azolla', about: 'A floating fern that turns rust red in bright light.' }, // draft
    corn: { name: 'Corn' },
    squash: { name: 'Squash' },
    tomato: { name: 'Tomato' },
    lettuce: { name: 'Lettuce' },
    carrot: { name: 'Carrot' },
    sunflower: { name: 'Sunflower' },
    rice: { name: 'Rice' },
    onion: { name: 'Onion' },
    strawberry: { name: 'Strawberry' },
    potato: { name: 'Potato' },
    pakchoi: { name: 'Pak choi', about: 'Thick white stalks and dark leaves, quick in a tray or a bed.' }, // draft
    arrowhead: { name: 'Arrowhead', about: 'Leaves shaped like arrowheads over a small edible corm.' }, // draft
    waterchestnut: { name: 'Water chestnut', about: 'Tall hollow reeds with crisp corms at the roots.' }, // draft
    watercelery: { name: 'Water celery', about: 'Feathery leaves with a celery smell, grown in running water.' }, // draft
    pepper: { name: 'Pepper' },
    sage: { name: 'Sage' },
    ginger: { name: 'Ginger' },
    mushroom: { name: 'Mushroom' },
    kale: { name: 'Kale' },
    eggplant: { name: 'Eggplant' },
    melon: { name: 'Melon' },
    lavender: { name: 'Lavender' },
    watercress: { name: 'Watercress' },
    sorghum: { name: 'Sorghum' },
    tea: { name: 'Tea' },
    mizuna: { name: 'Mizuna', about: 'Saw-edged leaves with a mild mustard bite.' }, // draft
    lemongrass: { name: 'Lemongrass', about: 'Tall lemon-scented stalks that grow in clumps.' }, // draft
    taro: { name: 'Taro', about: 'Big heart-shaped leaves on purple stems over a starchy root.' }, // draft
    cattail: { name: 'Cattail', about: 'Tall reeds topped with brown seed heads.' }, // draft
    saffron: { name: 'Saffron' },
    wasabi: { name: 'Wasabi' },
    truffle: { name: 'Truffle' },
    vanilla: { name: 'Vanilla' },
    cacao: { name: 'Cacao' },
    lotus: { name: 'Lotus' },
    apple: { name: 'Apple' },
    wildrice: { name: 'Wild rice', about: 'A tall water grass with long dark grains.' }, // draft
    waterlily: { name: 'Water lily', about: 'Flat round pads and white flowers that close at night.' }, // draft
    moonflower: { name: 'Moonflower' },
    goldrice: { name: 'Golden rice' },
    dragonfruit: { name: 'Dragon fruit' },
    starfruit: { name: 'Star fruit' },
    giantlily: { name: 'Giant water lily', about: 'Pads with turned-up rims, wide enough to rest a bucket on.' }, // draft
    // Frost Line winter seeds (Run E1, draft)
    holly: { name: 'Holly', about: 'Glossy spiked leaves and clusters of red berries.' },
    peppermint: { name: 'Peppermint', about: 'A cool herb that spreads wherever it is let.' },
    snowdrop: { name: 'Snowdrop', about: 'Small white bells that open while the ground is still cold.' },
    wintercabbage: { name: 'Winter cabbage', about: 'Tight blue-green heads that sweeten after a frost.' },
    poinsettia: { name: 'Poinsettia', about: 'Red leaves round a small yellow flower, happiest somewhere warm.' },
    mistletoe: { name: 'Mistletoe', about: 'Pale berries in a round green clump, hung under the lights.' },
    chestnut: { name: 'Chestnut', about: 'A broad tree whose nuts come in spiny cases.' },
    cranberry: { name: 'Cranberry', about: 'A low vine with tart red berries, grown in water.' },
    candycane: { name: 'Candy cane', about: 'Striped stems that hook over at the top.' },
    gingerbreadroot: { name: 'Gingerbread root', about: 'A brown root that smells of spice when it is pulled.' },
    sugarplum: { name: 'Sugarplum tree', about: 'Purple fruit dusted white, as if it had been out in the snow.' },
  },
  arcologyOwnedPrice: '{perCell} a cell',
  arcologyOwnedPriceBase: '{base} plus {perCell} a cell',
  arcologyRentPercent: '{rent}, {percent}%', // draft: a ledger rent line below or above full rent (Run M6)
  arcologyRentNote: 'Rent follows happiness at the last filing. A score of 5 pays full rent, each point under 5 takes 15% off (never below half), and points over 5 add up to 25% more.', // draft (Run M6)
  happyWant: 'Wants {trait}: {points}', // draft: happiness breakdown lines (Run M6)
  happyHate: 'Hates {trait}: {points}', // draft
  happyBoost: '{source} ({by}): {points}', // draft
  happyBoostOwn: '{source}: {points}', // draft
  happyFavourite: 'Their favourite: {points}', // draft: the named amenity itself meets a want (Arcology)
  happyLike: 'Grown {crop} nearby: {points}', // draft
  happySnow: { igloo: 'Living in an igloo in the snow (Snow machine): {points}', snowman: 'A snowman in the snow (Snow machine): {points}' }, // draft: a running Snow machine's boosts
  snowMachineOff: 'No power, so the snow is off. It needs {power} power to snow.', // draft: inspector, an unpowered Snow machine
  happyScore: 'Happiness: {score}', // draft
  happyRent: 'Rent: {percent}%', // draft
  happyRentStep: 'The next point adds {step}% rent', // draft (Run FL2)
  happyRentPaid: 'Paying {percent}% until the next filing', // draft
  arcologyNoBricks: 'Costs {cost}', // draft
  cardPlaced: 'Already placed', // draft: hover on a card whose every copy stands
  arcologyOwnedEmpty: `No owned pieces yet. Open a ${DELIVERY} in the Collection.`,
  arcologyOverdrawn: 'Bricks are below 0. Get back to 0 or more to file.', // draft
  arcologyBricksLabel: 'Bricks',
  arcologyHoused: 'Housed residents', // draft: row under Modules in Your Arcology
  arcologyPending: 'On notice', // draft: row shown only while someone is on notice
  arcologyBreakdownTitle: 'Where the Bricks come from',
  arcologyBase: 'Base allowance',
  arcologyRentLine: 'Rent, {name}',
  arcologyDreamRentLine: 'Dream bonus, {name}', // draft
  arcologyTidyRentLine: 'Clear of cable clutter, {name}', // draft
  clutterRentDetail: 'While their home stays clear of it they pay {rent} Bricks more rent.', // draft: Arcology only
  arcologyCapacity: 'Capacity',
  arcologyUsed: 'Used',
  arcologyCostsTitle: 'Basic pieces',
  arcologyRentTitle: 'Rent by rarity',
  arcologySkinDesign: 'Design {number}',
  arcologyOwnedTitle: 'Owned pieces',
  arcologySkin: 'Skin',
  arcologySkinDefault: 'Default',
  arcologySkinNone: 'No saved designs of this kind and size yet.',
  arcologySkinLegacy: 'Legacy', // draft: a legacy Studio or Home look card (Run M7)
  arcologySkinLegacyOpen: 'Show the legacy looks', // draft
  arcologySkinLegacyClose: 'Hide the legacy looks', // draft
  badgeEarned: 'You earned a badge: {name}', // draft
  happyHelp: 'Happiness breakdown', // draft: the ? beside a resident's rent (Run M7)
  perksAll: 'All active perks', // draft: the ? in the Active perks header (Run M7)
  perksSheetClose: 'Close', // draft
  badgeEarnedClose: 'Close', // draft
  arcologySkinNoneHere: 'There are currently no skins for this piece.', // draft: Skin drawer, a piece with no skins at all (Run M8)
  arcologySlabSkins: { solid: 'Solid', panelled: 'Panelled', gallery: 'Gallery', sleeves: 'Round sleeves', grille: 'Grille strip', breeze: 'Breeze block screen', brick: 'Brick with vent', edgeslot: 'Edge slot', doubleslot: 'Double edge slot', sidegrille: 'One side grille', fullgrate: 'Full grate' }, // draft: built-in skins of the basic slab, infill block, stair tower, service wall and service floor
  arcologyRelaySkins: { relay: 'Relay', tower: 'Relay with tower' }, // draft: the basic relay's built-in skins (Run M13)
  arcologySkinRefused: { 'no-fit': 'That design is for another kind or size of piece.', fixed: 'Skins do not change how this piece looks.' }, // draft: a skin that can't go on the piece
  arcologySkinBlocked: 'Something is built against its {face}, where this design has a balcony or inset.', // draft: a skin refused by a neighbour
  faceNames: ['east face', 'north face', 'west face', 'south face', 'roof'], // draft: world faces by side, then the top
  arcologySkinNote: 'Changes the look of this piece only; ports and use stay.', // draft
  arcologyFormerTitle: 'Former residents',
  tutorialPorts: {
    'power-source': { name: 'Power source', line: 'Power starts here.' },
    'power-relay': { name: 'Power relay', line: 'Sends power out along wires, never into its own piece.' },
    power: { name: 'Power in', line: 'Takes power into the piece and never passes it on.' },
    'water-source': { name: 'Water source', line: 'Water starts here.' },
    'water-out': { name: 'Water out', line: 'Passes on water that came in.' },
    'water-in': { name: 'Water in', line: 'Takes water into the piece.' },
  },
  // Phone card (draft for Ken)
  // First visit on a phone or tablet, all draft (Run L1B)
  deviceNoteKicker: 'Arco beta',
  tabletNoteTitle: 'Arco plays best on a computer, but it works here too.',
  tabletContinue: 'Continue',
  phoneNoteTitle: 'We strongly recommend opening Arco on a tablet or computer.',
  phoneNoteText: 'Phone play is being reworked.',
  phoneCopyLink: 'Copy the link',
  phoneLinkCopied: 'Link copied. Open it on a tablet or computer.',
  phoneShareLink: 'Send it to myself',
  phoneContinue: 'Continue anyway',
  // First touch on a device, all draft (Run L1B)
  touchTipText: 'Touchscreen detected. Tip: turn on on-screen controls.',
  touchTipWhere: 'You can change this any time in Settings, under your profile at the top right.',
  touchTipOn: 'Turn on on-screen controls',
  touchTipDone: 'On-screen controls are on',
  touchTipClose: 'Not now',
  // Milk or cookies on a Daily's tray, once per Daily; draft
  festiveTips: {
    milk: 'Place the Pool of Milk and submit: it costs {points} points, but brings you a festive module. It uses {water} water if you connect it.',
    cookies: 'Place the Mountain of Cookies and submit: it costs {points} points, but brings you a festive resident. It uses {power} power if you connect it.',
  },
  festiveTipClose: 'Got it',
  // What milk and cookies are, on the tray card and in the inspector; draft
  festiveAbout: {
    milk: `A small concrete pool brimming with milk, with a cookie to dunk. It takes up a cell, nothing can rest on it, and it asks for {water} water, which your homes may need. Placing it costs {points} points. Submit with it standing and you get a festive module roll: a ${DELIVERY}, sometimes with winter seeds.`,
    cookies: 'A small oven burst open under a mountain of cookies. It takes up a cell, nothing can rest on it, and it asks for {power} power, which your homes may need. Placing it costs {points} points. Submit with it standing and you get a festive resident roll.',
  },
  // Feedback (draft for Ken)
  feedbackOpen: 'Report a bug or idea',
  boardAll: 'All boards',
  pageClose: 'Close',
  profileKicker: 'Player sheet',
  profileLoading: 'Fetching the sheet...',
  profileMissing: 'No player has that number.',
  profileOffline: "Can't reach the server right now.",
  profileName: 'Player',
  profileNumber: 'No.',
  profileJoined: 'Joined',
  profileLastDaily: 'Last daily',
  profileNever: 'None yet',
  profileShowcase: 'Showcase',
  profileShowcaseEmpty: 'Empty slot',
  profileRecord: 'Record',
  profileStreak: 'Current streak',
  profileBestStreak: 'Best streak',
  profileWins: 'Wins',
  profilePlayed: 'Played',
  profileAverage: 'Average',
  profileBest: 'Best',
  profileDays: 'days',
  profileDay: 'day',
  profilePuzzles: 'puzzles', // draft
  profilePuzzle: 'puzzle', // draft
  profileWinsNote: 'at par or better',
  profileOfPar: 'of par',
  profileRecent: 'Last 7 dailies',
  profileRecentEmpty: 'No dailies yet.',
  profileAtPar: 'At par or better',
  profileBadges: 'Badge case',
  profileBadgesEmpty: 'No badges yet.',
  profileGranted: 'Granted {date}',
  profileOpenBadge: 'Open {name}',
  profileAddFriend: 'Add friend',
  profileRemoveFriend: 'Remove friend',
  profileFriendAdded: 'Added to your friends.',
  profileFriendRemoved: 'Removed from your friends.',
  profileYours: 'Your sheet',
  profileChangeAvatar: 'Change avatar',
  profileChooseShowcase: 'Choose showcase',
  profileAccount: 'Account settings',
  profileFriends: 'Friends',
  profileShare: 'Copy link',
  profileShared: 'Link copied.',
  profileAvatarHint: 'Pick one of your residents.', // draft
  profileAvatarNone: 'No residents yet. Sign one from a puzzle first.', // draft
  profileAvatarSearch: 'Search by name', // draft
  profilePeg: 'Grey peg',
  profileShowcaseHint: 'Pick up to 3. None picked shows your newest 3.',
  profileShowcaseBack: 'Earlier badges', // draft: showcase picker page arrow (Run M8)
  profileShowcaseNext: 'More badges', // draft: showcase picker page arrow (Run M8)
  profileSave: 'Save',
  profileSaved: 'Saved.',
  profileAvatarAlt: 'Avatar of {name}',
  boardsKicker: 'Boards',
  boardsLoading: 'Fetching the board...',
  boardsToday: 'Today',
  boardsFriends: 'Friends',
  boardsRank: 'Rank',
  boardsNumber: 'No.',
  boardsScore: 'Score',
  boardsDaysHead: 'Days',
  boardsWinsHead: 'Wins',
  boardsAverageHead: 'Average',
  boardsSignInRank: 'Sign in to see your rank',
  boardsNoRank: 'You are not on this board yet.',
  boardsFriendsSignedOut: "Sign in to see your friends' scores.",
  boardsPrev: '←',
  boardsNext: '→',
  boardsPrevLabel: 'Previous 10',
  boardsNextLabel: 'Next 10',
  boardsRange: '{from} to {to} of {total}',
  boardsStreak: 'Best streak',
  boardsWins: 'Wins',
  boardsAverage: 'Average',
  boardsAverageNote: 'Players with 10 or more dailies.',
  boardsFind: 'Find a player',
  boardsFindHint: '6 digits, like 000-002',
  boardsFindGo: 'Open',
  boardsFindBad: 'Type a 6 digit player number.',
  boardsDays: '{value} d',
  accountErrors: {
    'bad-avatar': 'That avatar could not be saved.',
    'bad-showcase': 'Pick up to 3 badges.',
    'not-owned': 'You do not hold that badge.',
    'bad-username': 'Use 2 to 20 letters, digits or marks, with at least one letter or digit. No spaces or # @ / \\ ` ".',
    'rename-too-soon': 'You can change your username once a day.',
    'bad-ticket': 'That took too long. Try again.',
    'blocked-username': "That username isn't allowed. Please choose another.",
    'username-taken': 'That username is taken.',
    'bad-password': 'Use at least 8 characters.',
    'wrong-login': 'Wrong username or password.',
    'wrong-password': 'Wrong password.',
    'wrong-recovery': 'Wrong username or recovery code.',
    'too-many': 'Too many tries. Wait a few minutes and try again.',
    'signed-out': 'You were signed out. Sign in again.',
    'not-set-up': 'Accounts are not set up on the server yet.',
    offline: "Can't reach the server right now.",
    'friends-full': 'Your friends list is full (100 players).',
    'friend-self': 'That is you.',
    server: 'Something went wrong on the server.',
  },
  // Trait labels; {name} marks a parameter
  traits: {
    'want:high': 'Floor {floor} or higher',
    'want:low': 'Floor {floor} or lower',
    'want:outward': 'A wall that looks out',
    'want:calm': 'No industry within {cells} {cells|cell|cells}',
    'want:amenity': 'A {type} within {steps} {steps|step|steps}',
    'want:amenityCells': 'A {type} within {cells} {cells|cell|cells}',
    'want:farm': 'A farm within {cells} {cells|cell|cells}',
    'want:stepfree': 'A step-free way home',
    'want:alone': 'Lives alone',
    'want:roommate': 'A roommate',
    'want:neighbour': 'A neighbour next door',
    'want:community': 'Two or more neighbours',
    'want:nextto': 'Next to {resident}',
    'want:water': 'Extra water',
    'want:power': 'Extra power',
    'want:lit': 'A lit outdoor area',
    'want:stay': 'To stay in their home',
    'want:move': 'A new home',
    'want:warm': 'A warm home',
    'want:cocoa': 'Hot cocoa or a canteen nearby',
    'want:sheltered': 'Shelter from the blizzard above floor {floor}',
    'hate:industry': 'Industry or smoke within {cells} {cells|cell|cells}',
    'hate:noise': 'A noisy room next door',
    'hate:disposal': 'Disposal within {cells} {cells|cell|cells}',
    'hate:heights': 'Being above floor {floor}',
    'hate:ground': 'Ground floor',
    'hate:stairs': 'Stairs only',
    'hate:walk': 'More than {steps} {steps|step|steps} to the plinth',
    'hate:dark': 'The dark',
    'hate:glare': 'Floodlight glare',
    'hate:cables': 'Cable clutter',
    'hate:crowding': 'More than {homes} {homes|home|homes} next door',
    'hate:view': 'No view',
    'hate:amenity': 'A {type} within {steps} {steps|step|steps}',
    'hate:amenityCells': 'A {type} within {cells} {cells|cell|cells}',
    'hate:feud': '{resident} nearby',
    'hate:warm': 'Warmth',
    'hate:carolers': 'Carolers nearby',
    'hate:stringlights': 'String lights nearby',
    'hate:plaza': 'The tree plaza',
    'hate:flood': 'Meltwater on floor {floor}',
    'dream:tall': 'A building with at least {floors} {floors|floor|floors}',
    'dream:bridge': 'A bridge to another building',
    'dream:garden': 'A garden on the roof',
    'dream:market': 'A market in the building',
    'dream:mentorlibrary': 'A powered library within 3 cells and 3 or more residents within 3 cells',
    'dream:mentorschool': 'A school within 3 cells and a lookout within 4',
    'dream:collectorrarities': 'Special pieces of 3 different rarities within 4 cells',
    'dream:collectorfamilies': '4 different amenities within 4 cells',
    'dream:hermittower': 'Floor 6 or higher, alone on the floor, with a shrine within 3 cells',
    'dream:hermitretreat': 'A penthouse with a farm within 2 cells and nobody within 3',
    'dream:alchemistsprings': 'Two different water sources and a farm within 3 cells',
    'dream:alchemistbaths': 'A bathhouse and a well within 3 cells',
    'dream:mayorhomes': '6 or more powered homes within 4 cells',
    'dream:mayornightlife': 'A powered arcade or noodle bar within 3 cells',
    'dream:ratundercroft': 'A ground floor home beside or under stacked shacks, no amenity within 3 cells',
    'dream:ratshanties': '3 or more stacked shacks within 3 cells',
    'dream:cartovista': 'A lookout within 2 cells and a wall open for 3 cells',
    'dream:cartosummit': 'A penthouse on floor 5 or higher',
  },
  // draft: what each need, want, hate and dream asks for, with no status; shown on click
  conditionCounts: 'The highlighted piece counts.', // draft: under a condition that holds
  planFilePending: 'Plan file pending', // draft: under a met dream that waits for the next filing
  traitDetails: {
    'need:water': 'All the water the home needs must arrive through pipes from a water source. Water climbs only as high as its head allows.',
    'need:power': 'All the power the home needs must arrive through wires from a power source or a relay. A wire can run only so far before it needs a relay.',
    'want:high': 'Part of the home is on floor {floor} or higher. Floor 1 is the level on the plinth.',
    'want:low': 'Part of the home is on floor {floor} or lower. Floor 1 is the level on the plinth.',
    'want:outward': 'At least one side wall of the home looks straight out over {outward} free {outward|cell|cells}, with no piece in the way. In the Arcology they also hate a Billboard within 3 cells.',
    'want:calm': 'No industry within {cells} {cells|cell|cells}, counted in cell steps on any axis, floors included. Industry: smokestack, chimney, tank farm, conveyor gantry, cooling block, generator room, disposal.',
    'want:amenity': 'A {type} the home can walk to in {steps} {steps|step|steps} or fewer.',
    'want:amenityCells': 'A {type} within {cells} {cells|cell|cells}, measured in a straight line from the nearest part of the home, floors included.',
    'want:farm': 'A rooftop farm within {cells} {cells|cell|cells}, measured in a straight line from the nearest part of the home, floors included. In the Arcology a Canteen counts too, and a Planted support counts as half.',
    'want:stepfree': 'A way to walk from the home down to the plinth with no stairs.',
    'want:alone': 'Nobody else lives in this home.',
    'want:roommate': 'At least one other resident lives in this home.',
    'want:neighbour': 'Someone lives in a home touching this one, on any side, above or below.',
    'want:community': 'At least {community} {community|person|people} live in homes touching this one, on any side, above or below.',
    'want:nextto': '{resident} lives in a home touching this one, on any side, above or below. Sharing this home does not count.',
    'want:water': 'The home\'s pipes bring at least half a unit more water than it needs.',
    'want:power': 'The home\'s wires bring at least half a unit more power than it needs.',
    'want:lit': 'A powered outdoor light reaches the centre of one of the home\'s cells, measured in a straight line from the lamp. In the Arcology, a piece with its own lamp lights from its edges.',
    'want:stay': 'They stay in the home they started in. In the Arcology: a home of the same kind as the one they had in their puzzle.',
    'want:move': 'They move to a different home from the one they started in. In the Arcology: a different kind of home from the one they had in their puzzle.',
    'want:warm': 'Part of the home is in the warmth of a heat source: a hearth, chimney stack, boiler room, generator room or bathhouse, or a neighbour with Warm hands.',
    'want:cocoa': 'A hot cocoa stand or a canteen within 4 cells, measured in a straight line from the nearest part of the home.',
    'want:sheltered': 'Blizzard: a home that reaches above floor {floor} needs warmth from a heat source or a snow fence within {cells} {cells|cell|cells}. Homes at floor {floor} or lower are out of the wind.',
    'hate:industry': 'Industry or smoke within {cells} {cells|cell|cells}, counted in cell steps on any axis, floors included. Counts: smokestack, chimney, vent stack, tank farm, conveyor gantry, cooling block, generator room, disposal.',
    'hate:noise': 'A generator room, power room, pump room or Scrappy lamp touching the home, on any side, above or below. In the Arcology they also hate a neighbour with the Musician perk within 2 cells.',
    'hate:disposal': 'A disposal piece within {cells} {cells|cell|cells}, counted in cell steps on any axis, floors included.',
    'hate:heights': 'Every floor of the home is above floor {floor}. Floor 1 is the level on the plinth.',
    'hate:ground': 'All of the home is on floor 1, the plinth level.',
    'hate:stairs': 'The only way from the home down to the plinth uses stairs.',
    'hate:walk': 'The walk from the home down to the plinth takes more than {steps} {steps|step|steps}.',
    'hate:dark': 'No powered outdoor light reaches the centre of any of the home\'s cells, measured in a straight line from the lamp. In the Arcology, a piece with its own lamp lights from its edges.',
    'hate:glare': 'A powered floodlight with a clear line of sight to the home, within {floodCells} {floodCells|cell|cells} and {glareLevels} {glareLevels|floor|floors} up or down, never straight above or below. A piece in between blocks it.',
    'hate:cables': 'Dislikes more than one cable nearby (within {cableCells} {cableCells|cell|cells}). Water pipes do not count.',
    'hate:crowding': 'More than {homes} {homes|home|homes} touch this one, on any side, above or below, lived in or not.',
    'hate:view': 'No side wall of the home looks straight out over {outward} free {outward|cell|cells}. In the Arcology they also hate a Billboard within 3 cells.',
    'hate:amenity': 'A {type} the home can walk to in {steps} {steps|step|steps} or fewer.',
    'hate:amenityCells': 'A {type} within {cells} {cells|cell|cells}, measured in a straight line from the nearest part of the home, floors included.',
    'hate:feud': '{resident} lives in this home or in a home touching it, on any side, above or below.',
    'hate:warm': 'Any part of the home is in the warmth of a heat source.',
    'hate:carolers': 'A Caroler lives within 2 cells.',
    'hate:stringlights': 'String lights stand within 2 cells.',
    'hate:plaza': 'A Christmas tree plaza stands within 3 cells.',
    'hate:flood': 'Thaw: the lowest floor of the home is floor {floor}, where the meltwater collects.',
    'dream:tall': 'The home\'s building reaches floor {floors} or higher. A building is every piece the same tower holds up. A bridge joins no buildings: its part over the gap counts for both ends.',
    'dream:bridge': 'A walkway, bridge or conveyor gantry touches both this home\'s building and a different building.',
    'dream:garden': 'A garden sits in this home\'s building above floor 1. In the Arcology and Infinite a planter, farm plot or hydroponic counts too.',
    'dream:market': 'A market is part of this home\'s building, held up by the same tower. On a bridge, a market over the gap counts for the buildings at both ends.',
    'dream:mentorlibrary': 'A powered library within {library} {library|cell|cells}, and {residents} or more other residents housed within {residentCells} {residentCells|cell|cells}, measured in a straight line from the nearest part of the home.',
    'dream:mentorschool': 'A school within {school} {school|cell|cells} and a lookout within {lookout} {lookout|cell|cells}, measured in a straight line from the nearest part of the home.',
    'dream:collectorrarities': 'Special pieces of {rarities} different {rarities|rarity|rarities} within {cells} {cells|cell|cells}, measured in a straight line from the nearest part of the home.',
    'dream:collectorfamilies': '{families} different {families|kind|kinds} of amenity within {cells} {cells|cell|cells}, measured in a straight line from the nearest part of the home.',
    'dream:hermittower': 'Part of the home is on floor {floor} or higher with no other resident on that floor, and a shrine is within {shrine} {shrine|cell|cells} in a straight line.',
    'dream:hermitretreat': 'A penthouse (nothing above, something below) with a farm within {farm} {farm|cell|cells} and no other resident within {alone} {alone|cell|cells}, measured in a straight line from the nearest part of the home.',
    'dream:alchemistsprings': '{sources} different {sources|kind|kinds} of water source and a farm within {cells} {cells|cell|cells}, measured in a straight line from the nearest part of the home.',
    'dream:alchemistbaths': 'A bathhouse within {bathhouse} {bathhouse|cell|cells} and a well within {well} {well|cell|cells}, measured in a straight line from the nearest part of the home.',
    'dream:mayorhomes': '{homes} or more fully powered homes within {cells} {cells|cell|cells}, this one included, measured in a straight line from the nearest part of the home.',
    'dream:mayornightlife': 'A powered arcade or noodle bar within {cells} {cells|cell|cells}, measured in a straight line from the nearest part of the home.',
    'dream:ratundercroft': 'A home on floor 1 with stacked shacks beside or above it, and no amenity within {amenity} {amenity|cell|cells} in a straight line.',
    'dream:ratshanties': '{shacks} or more stacked shacks within {cells} {cells|cell|cells}, this home included, measured in a straight line from the nearest part of the home.',
    'dream:cartovista': 'A lookout within {lookout} {lookout|cell|cells} in a straight line, and a side wall that looks out over {reach} free {reach|cell|cells}.',
    'dream:cartosummit': 'A penthouse (nothing above, something below) reaching floor {floor} or higher.',
  },
  // Old floor rule wording (lowest floor), for accounts kept on it until OLD_FLOOR_UNTIL
  floorOld: {
    traitDetails: {
      'want:high': 'The home\'s lowest floor is floor {floor} or higher. Floor 1 is the level on the plinth.',
      'want:low': 'Every floor of the home is floor {floor} or lower. Floor 1 is the level on the plinth.',
      'hate:heights': 'The home\'s lowest floor is above floor {floor}. Floor 1 is the level on the plinth.',
      'hate:ground': 'The home sits on floor 1, the level on the plinth.',
      'dream:hermittower': 'The home\'s lowest floor is {floor} or higher, no other resident lives on that floor, and a shrine is within {shrine} {shrine|cell|cells} in a straight line.',
      'dream:cartosummit': 'A penthouse (nothing above, something below) whose lowest floor is {floor} or higher.',
    },
    perkDown: { hermit: 'Must be the only resident on their floor.' },
    perkReasons: { 'floor-shared': 'Another resident lives on their floor.' },
  },
  // Plain reasons, by the evaluation's reason code
  reasons: {
    'no-home': 'Not placed yet.',
    'perk-served': 'A neighbour stands in for it.',
    'special-served': 'A special module nearby stands in for it.', // draft (Run E3)
    'special-home': 'Set aside at their own special module.', // draft (Run B1)
    'sun-terrace': 'A sun terrace next door.',
    'perk-met': 'Done.',
    'perk-unmet': 'Not done.',
    'perk-triggered': 'Triggered.',
    'perk-clear': 'Clear.',
    full: 'Fully supplied.',
    partial: 'Only part of what the home needs arrives. Add another pipe or wire from a source with some to spare.',
    none: 'Nothing reaches the home. Draw a pipe or wire to it from a source or a relay.',
    'no-water': 'No water reaches the home. Draw a pipe to it from a water source high enough to push water up to it.',
    'no-power': 'No power reaches the home. Draw a wire to it from a power source or a relay.',
    'water:none': 'No water reaches the home. Draw a pipe to it from a water source high enough to push water up to it.',
    'water:partial': 'Only part of the water the home needs arrives. Add another pipe from a source with water to spare.',
    'power:none': 'No power reaches the home. Draw a wire to it from a power source or a relay.',
    'power:partial': 'Only part of the power the home needs arrives. Add another wire from a source or relay with power to spare.',
    'high-enough': 'The home is high enough.',
    'too-low': 'The home is too low. Move it up to the floor named above, or stack it on another piece.',
    'low-enough': 'The home is low enough.',
    'too-high': 'The home is too high. Move it down to the floor named above or lower.',
    'has-outward-wall': 'A wall looks out over open space.',
    'no-outward-wall': 'Every side wall has a piece in front of it within the distance above. Move the home to an edge, or clear the cells in front of one wall.',
    'no-industry-near': 'No industry close by.',
    'industry-near': 'Industry is within the range above. Move the home or the industry farther apart.',
    'amenity-near': 'Close enough on foot.',
    'amenity-far': 'Too far on foot. Move the home nearer one, or place one closer.',
    'amenity-unreachable': 'No way to walk there. Join the home to it with floors, stairs or walkways.',
    'amenity-close': 'One is within the range above.',
    'category-near': 'A working amenity of the same kind is within its range.', // draft: Arcology stand-in (Run F4)
    'amenity-away': 'None within the range above. Place one closer, or move the home nearer one.',
    'farm-close': 'A farm is close enough.',
    'farm-away': 'No farm within the range above. Place a rooftop farm closer, or move the home nearer one.',
    'canteen-served': 'A Canteen feeds them.',
    'step-free': 'There is a step-free route.',
    'stairs-only': 'The only way down to the plinth uses stairs. Give the home a way down with no stairs.',
    unreachable: 'There is no way to walk from the home down to the plinth. Join it to the ground with stairs or walkways.',
    alone: 'Nobody else lives here.',
    'shares-home': 'Someone else lives here. Move one of them to a different home.',
    'has-roommate': 'Someone else lives here.',
    'lives-alone': 'Nobody else lives here. Move another resident into this home.',
    'has-neighbour': 'Someone lives next door.',
    'no-neighbour': 'Nobody lives in a home touching this one. House someone beside, above or below it.',
    'in-community': 'Two or more people live next door.',
    'too-few-neighbours': 'Fewer than two people live in the homes touching this one. House more residents beside, above or below it.',
    'too-few-homes': 'Fewer than two homes touching this one are lived in. House residents in more of them.',
    'next-to-friend': 'They live in the next home.',
    'friend-same-home': 'They share this home. Move one of them into a home touching the other\'s.',
    'friend-away': 'They live too far apart. Move one of them into a home touching the other\'s.',
    'extra-water': 'More water than the home needs.',
    'no-extra-water': 'No water to spare. Add another pipe from a source with water left over.',
    'extra-power': 'More power than the home needs.',
    'no-extra-power': 'No power to spare. Add another wire from a source or relay with power left over.',
    'lit-outside': 'A powered light reaches the home.',
    'dark-outside': 'No powered light reaches the home. Place a lamp post or floodlight within its reach and wire it to power.',
    stayed: 'Still in the home they started in. Move them to a different home.',
    moved: 'They moved. Put them back in the home they started in.',
    'same-kind': 'This home is the same kind as the one they had in their puzzle.', // draft
    'other-kind': 'This home is a different kind from the one they had in their puzzle.', // draft
    'industry-or-smoke-near': 'Industry or smoke is within the range above. Move the home or those pieces farther apart.',
    'clear-air': 'No industry or smoke close by.',
    'noisy-room-adjacent': 'A generator room, power room or pump room touches the home. Move one of them so they no longer touch.',
    quiet: 'No noisy room next door.',
    'disposal-near': 'Disposal is within the range above. Move the home or the disposal farther apart.',
    'no-disposal-near': 'No disposal close by.',
    'ground-floor': 'The home is on floor 1. Raise it onto another piece.',
    'off-the-ground': 'The home is off the ground.',
    'long-walk': 'The walk down to the plinth is too long. Give the home a shorter way down.',
    'short-walk': 'A short walk to the plinth.',
    floodlit: 'A powered floodlight has a clear line of sight to the home. Move them apart, put a piece in between, or cut the floodlight\'s power.',
    'no-floodlight': 'No floodlight on the home.',
    'cables-on-home': 'A wire is connected to the home. Cut that wire to clear it.',
    'no-cables': 'No wires on the home.',
    'cable-clutter': 'More than one wire runs close to the home. Reroute or cut one of them.',
    'few-cables': 'At most one wire runs close to the home.',
    crowded: 'Too many homes touch this one. Move a neighbouring home away, or move this home.',
    'room-to-breathe': 'Few enough homes next door.',
    'no-view': 'No side wall looks out over open space. Move the home to an edge, or clear the cells in front of one wall.',
    'has-view': 'A wall looks out.',
    'rival-near': 'They live in this home or one touching it. Move one of them farther away.',
    'rival-away': 'They live far enough away.',
    warm: 'Warm.',
    cold: 'No heat source reaches the home.',
    'too-warm': 'A heat source reaches the home.',
    'cool-enough': 'Cool enough.',
    'cocoa-near': 'Hot cocoa nearby.',
    'cocoa-away': 'No cocoa stand or canteen within 4 cells.',
    'carolers-near': 'A Caroler lives nearby.',
    'no-carolers': 'No carolers nearby.',
    'string-lights-near': 'String lights nearby.',
    'no-string-lights': 'No string lights nearby.',
    'plaza-near': 'The tree plaza is in sight.',
    'no-plaza': 'No tree plaza nearby.',
    sheltered: 'Sheltered from the wind.',
    'below-the-wind': 'Low enough to be out of the wind.',
    exposed: 'Exposed to the blizzard. Bring a heat source or a snow fence close, or move lower.',
    flooded: 'The home is on the flooded floor. Move them higher.',
    'above-the-water': 'Above the meltwater.',
    'tall-enough': 'The building is tall enough.',
    'too-short': 'The building is too short. Stack more pieces on it until it reaches the floor named above.',
    bridged: 'A bridge joins another building.',
    'no-bridge': 'No bridge yet. Place a walkway, bridge or conveyor gantry touching this building and a different one.',
    'roof-garden': 'A garden sits on a roof.',
    'no-roof-garden': 'No garden above floor 1 in this building. Place a garden on one of its roofs.',
    'has-market': 'There is a market in it.',
    'no-market': 'No market in this building. Place a market touching the home or any piece joined to it.',
    'dream-come-true': 'All of it is here.',
    'dream-not-yet': 'Not all of it yet. Check each part of the description above.',
  },
  rarityNames: { common: 'Common', rare: 'Rare', landmark: 'Landmark', exotic: 'Exotic', event: 'Event' },
  residentSources: { promo: 'Promotional code', daily: 'Daily puzzle', infinite: 'Infinite', sandbox: 'Sandbox' },
  cardPersonality: 'Personality',
  cardBuild: 'Build',
  cardBars: { head: 'Head size', height: 'Height', build: 'Build' },
  cardMetres: '{value} m',
  cardHeads: { '0.9': 'Small', '1': 'Average', '1.1': 'Large' },
  cardBuilds: { slim: 'Slim', medium: 'Medium', stout: 'Stout' },
  cardClothing: 'Clothing',
  cardBottom: 'Lower clothing',
  cardItemColour: 'Item colour',
  cardAccessory: 'Accessory',
  cardHeld: 'Held item',
  cardFeatures: { none: 'None', glasses: 'Glasses', sunglasses: 'Sunglasses', cap: 'Cap', beanie: 'Beanie', bun: 'Bun', ponytail: 'Ponytail', headphones: 'Headphones', tophat: 'Top hat', buckethat: 'Bucket hat', muffs: 'Earmuffs', bobble: 'Bobble hat', gumdrops: 'Gumdrop buttons', swirl: 'Icing swirl', hairbow: 'Hair bow', elfhat: 'Pointed hat', shako: 'Shako', bearskin: 'Bearskin', crown: 'Crown', santahat: 'Santa hat', starglasses: 'Star glasses' },
  cardCarried: { none: 'Nothing', bag: 'Bag', backpack: 'Backpack', briefcase: 'Briefcase', umbrella: 'Umbrella', book: 'Book', coffee: 'Coffee', shopping: 'Shopping', newspaper: 'Newspaper', plant: 'Plant', dog: 'Dog', guitar: 'Guitar', bicycle: 'Bicycle', balloon: 'Balloon', scarf: 'Scarf', toolbox: 'Toolbox', broom: 'Broom', cane: 'Candy cane', lantern: 'Lantern', lollipop: 'Lollipop', songbook: 'Songbook', skates: 'Ice skates', present: 'Present', hammer: 'Toy hammer', sabre: 'Sabre', staff: 'Staff', eggnog: 'Eggnog', bauble: 'Bauble', handbell: 'Hand bell and sack', sparklers: 'Two lit sparklers', sparklerrocket: 'Lit sparkler and a firework rocket' },
  // Festive looks in the File (draft)
  cardGarment: '{colour} {garment}',
  cardGarments: { scarf: 'scarf', bow: 'bow tie', icing: 'icing', coat: 'coat', jacket: 'jacket', tunic: 'tunic', suit: 'suit', fur: 'fur' },
  cardColours: {
    '#C23A2E': 'Red', '#2A7AB0': 'Blue', '#3F8F5A': 'Green', '#8E5AA8': 'Purple', '#D97A2B': 'Orange', '#2F9E9E': 'Teal', '#E0B030': 'Yellow', '#D4688A': 'Pink',
    '#2E5A46': 'Dark green', '#8A2F36': 'Burgundy', '#2F4A7A': 'Navy', '#6A3F78': 'Plum', '#B5772E': 'Ochre', '#2F7F7F': 'Teal', '#5A4436': 'Brown', '#9A4A6A': 'Berry',
    '#3F9F8A': 'Sea green', '#D9583A': 'Coral', '#F0EFE8': 'White',
    '#A82C34': 'Crimson', '#2A5AA0': 'Royal blue', '#2F7A50': 'Green', '#7A3A80': 'Purple', '#1F6F78': 'Dark teal', '#B5662A': 'Copper',
    '#2F6B46': 'Dark green', '#A52F3A': 'Crimson', '#6FAE4A': 'Light green', '#D0503A': 'Coral',
    '#B5605A': 'Faded red', '#7A2C3C': 'Maroon', '#D48F8C': 'Faded pink', '#7FAE3E': 'Green', '#FBF7EF': 'White', '#2A2A2C': 'Black',
  },
  cardShape: 'Shape',
  cardShapes: { shoulders: 'Broad shoulders', base: 'Wide base', straight: 'Straight' },
  cardPattern: 'Pattern',
  cardPatterns: { stripes: 'Stripes', dots: 'Dots' },
  cardNone: 'None',
  cardLooks: 'Looks seed',
  cardRange: '{value} (range {min} to {max})',
  cardDetails: 'Details',
  cardEquip: 'Equip to profile',
  cardEquipped: 'Equipped',
  idHeading: 'Arco resident',
  idName: 'Name',
  idIssued: 'Issued',
  idSource: 'Source',
  idClass: 'Class',
  idSex: 'Sex',
  idSignature: 'Signature',
  idStampRing: 'Arco resident registry',
  idStampCentre: 'Admitted',
  idStampVisitor: 'Visitor',
  idLabel: 'Resident ID of {name}',
  fileHeading: 'File',
  permitHeading: 'Arcology works permit', // draft: perk card title
  permitLabel: 'Works permit of {name}', // draft: read out for the perk card
  permitClass: 'Class {tier}', // draft: tier letter from the rarity
  permitHolder: 'Holder', // draft
  permitNumber: 'Permit no.', // draft
  permitValid: 'Valid', // draft
  permitValidWhere: 'In the Arcology', // draft
  permitEndorsements: 'Endorsements', // draft: heading over the perks
  permitRestriction: 'Restriction: {text}', // draft: a perk's downside
  permitOffice: 'Issued by the Arcology housing office. Not transferable.', // draft: small print
  cardEquipDone: 'Now your profile picture.',
  deliveryName: DELIVERY,
  rewardTitle: 'Offers',
  rewardMaths: 'Base {base} + happiness {bonus}, times {multiplier}{spirit} = {chance}',
  rewardMathsSpirit: ', Holiday spirit +{value}',
  rewardDeliveryMaths: `${DELIVERY}: {base}, times {multiplier}{spirit} = {chance}`,
  rewardRoll: 'Rolled {roll}',
  rewardOffer: 'Offer',
  rewardNoOffer: 'No offer',
  rewardWon: `${DELIVERY} won`,
  rewardMissed: `No ${DELIVERY}`,
  rewardPickHint: 'Pick one. The rest expire at midnight Eastern.',
  rewardNone: 'Nothing this time.',
  rewardTake: 'Take {name}',
  rewardTakeDelivery: `Take the ${DELIVERY}`,
  rewardTaken: '{name} joined your Collection.',
  rewardTakenHeld: '{name} signed. Your Collection is full, so they are held for you until there is room.', // draft
  rewardTakenDelivery: `The ${DELIVERY} is in your Collection.`,
  rewardPicked: 'Picked: {name}.',
  rewardExpired: 'These offers expired at midnight Eastern.',
  rewardWorking: 'Sending...',
  rewardErrors: { 'already-picked': 'A pick was already made for this Daily.', 'reward-expired': 'These offers expired at midnight Eastern.', 'collection-full': 'Your Collection is full.', 'delivery-held': 'This one is waiting for room. Open another first.', 'bad-choice': 'That offer is not open.', offline: 'The server is not answering. Try again in a moment.', server: 'Something went wrong. Try again.' },
  sectionResidents: 'Residents',
  sectionDeliveries: `${DELIVERIES} and Packages`,
  sectionPieces: 'Owned pieces',
  sectionDesigns: 'Saved designs',
  sectionVisitors: 'Visitors',
  sectionFormer: 'Former residents',
  sectionCount: '{count} of {cap}',
  sectionEmpty: 'None yet.',
  emptyResidents: 'No residents yet. Finish a Daily and sign one from the application.', // draft
  emptyResidentsFiltered: 'No residents match these filters.', // draft
  waitingRoom: 'Waiting for room', // draft
  waitingRoomDeliveries: `Open a ${DELIVERY} to make room. They never lapse, and the oldest moves in first.`, // draft
  waitingRoomResidents: 'Residents move in by themselves, oldest first, when someone leaves your Collection.', // draft
  emptyDeliveries: `No ${DELIVERIES} waiting. A scored Daily can bring one.`, // draft
  emptyPieces: `No owned pieces yet. Open a ${DELIVERY} to get one.`, // draft
  emptyFormer: 'No former residents. Residents who leave are listed here.', // draft
  ownedSignIn: 'Sign in to see what you own.',
  ownedLoading: 'Loading...',
  deliveryCard: DELIVERY,
  deliveryArrived: 'Arrived {date}',
  waitingFromDaily: 'from Daily #{number}', // draft: on a waiting reward's picture
  waitingFrom: { ladder: 'from the Ladder', gift: 'from a gift' }, // draft
  waitingExpires: 'Expires {day}\n{time} ET', // draft: stamped on the signing sheet, two lines
  waitingKeeps: 'Does not expire', // draft
  giftTagFrom: 'From', // draft: the present's tag
  deliveryOpen: 'Open',
  deliveryOpenNext: 'Open next', // draft
  deliveryOpening: 'Opening...',
  deliveryOpened: '{name} added to Owned pieces.',
  revealLabel: `${DELIVERY}: {name}`, // draft
  revealOdds: '{percent}%', // draft
  revealClose: 'Close', // draft
  skipAnimation: 'Skip animation', // draft: on touch, under a reward sequence
  revealCollection: 'See in Collection', // draft
  revealArcology: 'Go to Arcology', // draft
  revealRarity: 'Rarity', // draft
  revealSpecial: 'Special', // draft
  revealPorts: 'Ports', // draft
  revealNeeds: 'Needs', // draft
  revealNone: 'None', // draft
  revealAmenity: '{name} function', // draft
  revealNothing: 'Nothing', // draft
  revealPortCount: '{count} {port}', // draft
  pieceFootprint: 'Footprint {fp}',
  perkLine: '{type} +{size}',
  perkNames: { rent: 'Rent', upkeep: 'Upkeep', morale: 'Morale' },
  quirkNames: { weathered: 'Weathered', patched: 'Patched', stained: 'Stained' },
  noticeStamp: 'Notice to vacate',
  weirdoStamp: 'Weirdo',
  weirdoTip: "Issued before a rule change. Their wants and hates can't all be met, so they will never leave over it.",
  // Frost Line (Run E1): all draft
  newYearStamp: ['New Year', '2027'], // New Year 2027, draft: two lines inside the round stamp
  newYearStampTip: 'Issued during the New Year festivities of 2027.', // New Year 2027, draft
  ghostDogStamp: 'Ghost dog', // draft
  ghostDogTip: 'Filed with a dog that was never there. A clerical error from the first Frost Line, kept on record.', // draft
  newYearEditionTip: 'Arrived with the New Year 2027 code.', // New Year 2027, draft
  editionTip: 'First edition: found during the first Frost Line.',
  frostTag: 'Frost Line', // the tag on festive residents, modules and crops
  eventNames: { frostline: 'Frost Line', newyear27: 'New Year' }, // draft (Run FL5): events by id, on cards and in the Collection filter
  eventEditions: { frostline: 'Winter 26', newyear27: '2027' }, // draft (Run FL5): follows the name on cards and the ID
  // Frost Line shelf and desk (Run E1, draft)
  fanResident: 'RESIDENT', // draft (Run FL2): lettering on the menu's fanned cards
  fanModule: 'MODULE',
  fanSeed: 'SEEDS',
  titleGiftWaiting: 'A gift is waiting', // draft (Run FL2): the red dot's label
  titleFrost: 'Frost Line', // main menu entry while the event is open
  titleFrostNote: 'WINTER 26',
  titleEvents: 'Events', // draft (Run FL1): the same entry when no event is open
  // The card on the main menu when the event opens, all draft (Run L1B)
  whatsNewKicker: "What's new",
  whatsNewTitle: 'The Frost Line is here',
  whatsNewText: 'A winter event with a new puzzle to climb every day, festive residents and an Exchange.',
  whatsNewOpen: 'Go to Events',
  whatsNewClose: 'Close',
  frostShelfTitle: 'The shelf', // spoken label of the shelf screen
  // Shelf, Beta file and desk (Run FL2): all draft
  shelfBack: 'Back',
  betaFileLabel: 'BETA · 2026',
  betaFileStamp: 'FIRST EDITION',
  betaFileOpen: 'Open the Beta file',
  competitionsFile: 'COMPETITIONS',
  competitionsSoon: 'Coming soon',
  competitionsLabel: 'Competitions, coming soon',
  betaTitle: 'The beta, 2026',
  betaTimeline: 'How it got here',
  betaMilestones: [
    ['Nov 15', 'The first plinth, the first generated building and the first check that it would stand.'],
    ['Dec 1', 'The friends beta opens with the sandbox, the Daily, accounts, boards and badges.'],
    ['Dec 8', 'The Arcology: residents sign on, move in and pay rent in Bricks.'],
    ['Dec 9', 'Farm plots, seeds and the first discovered crosses.'],
    ['Dec 11', 'Learn the basics, twelve short hands-on chapters.'],
    ['Dec 23', 'Rent starts to follow how happy each resident is.'],
    ['Dec 26', 'The Handbook, with a page on every part of the game.'],
    [null, 'The Frost Line, the first event on this shelf.', 'frostline'], // dated from FROST_LINE_START
  ],
  betaStats: 'So far',
  betaPlayers: 'players',
  betaDailies: 'Dailies played',
  betaBest: 'best Daily',
  betaStatsNone: 'The counts could not be read just now.',
  betaNoteTitle: 'Thank you',
  betaNote: [
    'Arco started as a way to make small concrete buildings I would want to print. You are the people who turned it into a game.',
    'You found the lines that went nowhere, the residents nobody could please and the pieces that floated. Most of what works now works because one of you wrote in about it.',
    'Thank you for all of your help.',
  ],
  betaNoteSign: 'Ken',
  frostPreview: 'Preview', // draft (Run L1B): on the file of an account that sees the event early
  frostFileOpen: 'Open the Frost Line file',
  frostFileName: 'The Frost Line',
  frostFileEdition: 'Winter 26',
  frostDeskTitle: 'The Frost Line',
  frostLadderTitle: 'The Ladder',
  frostLadderSoon: 'The Ladder is still being built. Its rungs will be clipped here when it opens.',
  // Ladder (Run E2)
  ladderRung: 'Rung {number}',
  ladderDone: '{points} pts · {percent}% of par',
  ladderPlay: 'Play',
  ladderReplay: 'Play again',
  ladderWaiting: 'Opens when you finish the rung above',
  ladderLocked: 'Opens on {date}',
  ladderTomorrow: 'Tomorrow', // draft (Run FL4): the next day's tile
  ladderHeld: 'Finish {count} rungs to unlock', // draft (Run FL4): a Special build rung
  ladderPickHidden: 'Rung {number}, {state}', // draft (Run FL4)
  ladderPages: { back: 'Previous page', on: 'Next page' }, // draft (Run FL4)
  ladderSignIn: 'Sign in to climb the Ladder. Your rungs and snowflakes are kept on your account.',
  ladderLoading: 'Unclipping the rungs...',
  ladderFailed: 'The Ladder could not be loaded. Try again in a moment.',
  ladderOpening: 'Laying out the rung', // draft (Run FL4): on the dimmed desk
  ladderClosed: 'The Ladder is closed.',
  ladderEnded: 'The Frost Line has ended. Your rungs are kept here.', // draft: the clipboard after the event
  ladderEndedNone: 'The Frost Line has ended. No rungs were climbed.', // draft
  ladderTestNote: 'Test page: every rung is open and nothing is saved.',
  ladderIntroTitle: 'RUNG {number} · {weather}',
  ladderIntroLine: 'FROST LINE LADDER · {residents} RESIDENTS',
  ladderReplayNote: 'Replay saved. Your best on this rung is {points} pts ({percent}% of par). Rewards come once per rung.',
  testRewardsNote: 'Test page: sample rewards, nothing was saved.', // draft (Run FL1)
  testRewardsDelivery: `Test page: a sample ${DELIVERY} has nothing inside.`, // draft (Run FL1)
  rungRewardsLabel: 'Rung rewards', // draft
  rungFlakes: '{count} snowflakes earned', // draft
  rungFlakeOne: '1 snowflake earned', // draft
  rungSeedNew: 'New winter seed. Find it in the Festive plants tin on the Frost Line desk.',
  rungSeedKnown: 'You already had this seed. It is in the Festive plants tin on the Frost Line desk.', // draft
  ladderRefused: 'The rung could not be saved.',
  ladderLockedNow: 'This rung is not open for you yet.',
  ladderShareTitle: 'Frost Line rung',
  weatherCardStart: 'Start the rung',
  weatherCardHandbook: 'Weather cards in the Handbook',
  weatherCardKicker: 'Weather card',
  timeLocked: 'The Long night keeps it at night on this rung.', // draft (Run FL2)
  weatherNames: { lightsnow: 'Light snow', snowstorm: 'Snowstorm', coldsnap: 'Cold snap', longnight: 'Long night', blizzard: 'Blizzard', thaw: 'Thaw', special: 'Special build' },
  weatherRules: {
    lightsnow: ['Some residents want a warm home.', 'Wells and rain catchers make half their water unless they are warm.'],
    snowstorm: ['Solar panels are snowed over and make nothing unless they are warm.', 'Wind turbines make half again.'],
    coldsnap: ['Water lines freeze.', 'A water line carries nothing unless an end piece is warm or a bend point sits in the warmth.'],
    longnight: ['Solar panels make half their power.', 'Some residents want a lit outdoor area. String lights count.'],
    blizzard: ['Homes that reach above floor {above} are exposed.', 'Their residents need warmth or a snow fence within {shelter} cell.'],
    thaw: ['Rain catchers make double.', 'Meltwater collects on floor {floor}: residents there hate it.'],
    special: ['This rung is built around one special module: {special}.', 'Running it scores points and helps its neighbours, but it needs room, pieces and residents of its own. You may not please everyone.'], // draft (Run E3)
  },
  snowflakesLabel: 'Snowflakes',
  snowflakesTest: 'Unlimited on the test page',
  snowflakesExplainer: 'Snowflakes are earned on the Ladder and melt when the Frost Line ends. They are only for the Exchange.',
  snowflakesSignIn: 'Sign in to keep snowflakes.',
  frostExchangeTitle: 'The Exchange', // draft (Run E4; was Exchange order form)
  frostContactTitle: 'Contact sheet',
  frostContactResidents: 'Festive residents: {found} of {total}',
  frostContactModules: 'Festive modules: {found} of {total}',
  frostSeedTitle: 'Festive plants',
  frostTagsTitle: 'Gifts',
  frostTagsSoon: 'Gift tags come later. Each one will send a festive roll to another player.',
  // The Exchange and gift tags (Run E4), all draft
  exchangeServes: 'For {specials}',
  exchangeSeed: '{crop} seed packet',
  exchangeTag: 'One more gift tag',
  exchangePriceLabel: '{price} snowflakes',
  exchangeOrder: 'Order',
  exchangeOwned: 'Owned',
  exchangeKnown: 'In your seed tin',
  exchangeYes: 'Order',
  exchangeNo: 'Cancel',
  exchangeDone: '{item} is in your Collection.',
  exchangeSeedDone: 'The {crop} seed packet is in your seed tin.',
  exchangeTagDone: 'One more gift tag is on your desk.',
  exchangeTestDone: 'Test page: nothing was ordered or spent.',
  exchangeFailed: 'The Exchange could not be reached. Try again in a moment.',
  exchangeSignIn: 'Sign in to order from the Exchange.',
  exchangeErrors: { short: 'You do not have enough snowflakes for that.', owned: 'You already have a Snow machine.', known: 'That seed is already in your seed tin.', 'collection-full': 'Your Collection is full.', 'event-closed': 'The Exchange is closed.', 'bad-item': 'That line is not on the form.' },
  exchangeClosed: 'CLOSED',
  exchangeClosedNote: 'The Exchange closed with the Frost Line. Snowflakes melted with it.',
  giftTagsCount: '{left} of {total} gifts left',
  giftTo: 'Player id or username',
  giftKinds: { resident: 'A festive resident', delivery: `A festive ${DELIVERY}` },
  giftSend: 'Send gift',
  giftSent: 'Sent to {name}. They will find an envelope on their desk.',
  giftSentList: 'Sent',
  giftSentRow: '{kind} to {name}',
  giftReceived: 'Envelopes for you',
  giftLetters: 'Envelopes and sent gifts ({count})', // draft (Run FL2)
  giftLettersNew: '{count} to open', // draft (Run FL2)
  giftGreeting: '{sender} sent you a gift', // draft (Run FL2): the Collection's pop-up
  giftGreetingLine: `It is under your ${DELIVERIES}, still wrapped.`, // draft
  giftGreetingShow: 'Take me to it', // draft
  giftGreetingLater: 'Later', // draft
  giftCard: 'A gift', // draft: the wrapped present in the Collection
  giftUnwrap: 'Unwrap', // draft
  giftNone: 'No envelopes yet.',
  giftFrom: 'From {name}',
  giftOpen: 'Open',
  giftSceneFrom: 'A gift from {name}', // draft: over the opening scene
  giftResident: '{name} is in your Collection.',
  giftDelivery: `A festive ${DELIVERY} is in your Collection.`,
  giftErrors: { 'no-player': 'No player has that id or username.', 'gift-self': 'You cannot send a gift to yourself.', 'already-sent': 'You have already sent this player a gift.', 'no-tags': 'You have no gift tags left.', 'bad-kind': `Pick a resident or a ${DELIVERY}.`, 'event-closed': 'Gifts closed with the Frost Line.' },
  giftFailed: 'The gift could not be sent. Try again in a moment.',
  giftOpenFailed: 'The envelope could not be opened. Try again in a moment.',
  giftCollectionFull: 'Your Collection is full. Make room, then open it again.',
  giftSignIn: 'Sign in to send and receive gifts.',
  giftTestNote: `Test page: nothing is sent, and the envelope is a sample. Refresh to switch between a resident and a ${DELIVERY}.`,
  giftTestSent: 'Test page: nothing was sent.',
  giftTestFrom: 'A test player',
  frostBadgeTitle: 'Badge',
  frostBadgeNote: 'Play a Daily or a rung while the Frost Line runs to claim it.',
  // The desk (Run FL2): all draft
  badgeClaim: 'Claim',
  badgeClaimed: 'Claimed. It is on your profile.',
  badgeTestClaimed: 'Test page: claimed for this visit only.',
  badgeSignIn: 'Sign in to claim the badge.',
  badgeFailed: 'The badge could not be claimed. Try again in a moment.',
  deskUnwrap: 'Unwrap: {item}',
  deskSkip: 'Click to skip',
  ladderPickRung: 'Rung {number}, {weather}, {state}',
  ladderStates: { done: 'finished', open: 'open', waiting: 'waiting', held: 'locked', locked: 'locked' },
  ladderSchedule: "The weather doesn't follow a schedule: a gentle first day can be followed by the storm of the season. Rungs stay open until the Frost Line ends, so if one doesn't feel right today, come back to it.",
  ladderFlakeMark: '{percent}% of par',
  contactOwned: 'Owned: {count}',
  contactOpen: 'Look through the photos',
  exchangeOpen: 'Open the Exchange',
  exchangePrevious: 'Previous page',
  exchangeNext: 'Next page',
  // The catalogue (Run FL4): all draft
  exchangeCover: 'Winter Catalogue · Issue 1 · Winter 26',
  exchangeCoverLines: [['Make it snow!', 'p.{headline}'], ["Santa's Workshop:", 'the big one, p.{specials}'], ['Stocking fillers', 'from {price}']],
  exchangeOpenCover: 'Open the catalogue',
  exchangeIndex: 'Index',
  exchangeTabs: { cover: 'Cover', headline: 'Snow', festive: 'Festive', special: 'Specials', street: 'The street', back: 'Back pages' },
  exchangePages: 'Pages {first} and {last}',
  exchangePriceShort: '{price} snowflakes, {more} more than you have',
  exchangeMore: '{more} more',
  exchangeOwnedCount: 'Owned x{count}',
  exchangeYours: 'Your snowflakes',
  exchangeSize: '{size} cells',
  exchangeSizeFloors: '{size}, {floors} floors',
  exchangeNeedHome: 'Power and water for whoever lives there',
  exchangeNeedPower: 'Needs {power} power',
  exchangeSnowTitle: 'Better in the snow',
  exchangeSnowLine: 'Things that come into their own once the machine is running.',
  exchangeSnowNotes: { igloo: 'A warmer welcome with snow outside.', snowfence: 'Keeps the drift off the neighbours.', icerink: 'Floodlit, and never short of ice.', snowman: 'Happier with a white roof and no hearth.' },
  exchangeSnowman: 'A Snowman for company',
  exchangeNotForSale: 'Not for sale: signs on the Ladder',
  exchangeFestiveTitle: 'Festive modules',
  exchangeTiers: { 1: 'Stocking fillers', 2: 'By the fire', 3: 'Under the tree', 4: 'The big boxes', 6: 'Too big to wrap' },
  exchangeBigLine: 'The big one. Clear a corner.',
  exchangeRecipe: "What you'll need",
  exchangeSpecialTitle: 'Special modules',
  exchangeSpecialLine: 'Each does more once its needs are met.',
  exchangeStreetTitle: 'Shop the street',
  exchangeStreetLine: 'Everything with a tag on it can be yours.',
  exchangeStreetSigns: { toystore: 'TINKER & TOCK', cocoastand: 'COCOA', postoffice: 'POST' },
  exchangeAdsTitle: 'Residents looking for a home',
  exchangeAdsLine: 'Residents are never sold. They sign on the Ladder or arrive in a gift.',
  exchangeAds: {
    snowman: 'Quiet, tidy, melts under pressure. No hearths.', gingerbread: 'Freshly baked. Sweet neighbours preferred.', caroler: 'Sings. Yes, every evening. Yes, that one too.',
    skater: 'Seeks rink within gliding distance.', mallsanta: 'Off duty. Do not ask about presents.', elf: 'Small, busy, brings own hammer.',
    nutcracker: 'Upright character. Strong jaw. Likes theatre.', humbug: 'Wants no lights, no songs, no visitors.', santa: 'Works one night a year. Needs a big door.',
  },
  exchangeAdPrices: { snowman: 'One cold room', gingerbread: 'One warm oven', caroler: 'An audience', skater: 'Ice, daily', mallsanta: 'Peace and quiet', elf: 'A top bunk', nutcracker: 'A stage door', humbug: 'To be left alone', santa: 'Milk and cookies' },
  exchangeSeedsTitle: 'Winter seeds and a gift tag',
  exchangeSmallPrint: 'Small print: snowflakes melt when the Frost Line ends. Spend them before they do.',
  exchangeNotes: {
    snowmachine: 'Covers your Arcology in snow while it has power. Igloos and snowmen do much better, and everything counts as in the snow.',
    workshop: "A score bonus on rungs, never on Dailies. Rent and happiness in your Arcology. Filed at Running: a better chance of Santa on each rung. Filed at Full: Santa's list, so you keep the Holiday spirit everyone has during the event.", // draft
    toystore: 'A shop window that wants a light on it. An assembly line nearby keeps the shelves full.',
    snowglobe: 'A pavilion under glass. Light it, then give it real snow.',
    candycane: 'A striped grove that needs water, and candy cane growing in its bed.',
    humbugcave: 'For the plinth edge, away from every festive light. The Humbug would like it quiet.',
    skilodge: 'Floor 4 or higher, with a hearth near. Snow and an ice rink finish it.',
    nutcracker: 'A theatre that needs power and an audience close by.',
    gingerbreadmansion: 'Baked, iced and lived in. Keep a hearth near and plant sweets round it.',
    icepalace: 'Keep it cold. Warmth is the one thing it cannot have.',
    toyfactory: 'Power in, toys out. It likes a bunkhouse and a Post office close.',
    hearth: 'Warms everything within {warmth} cells.',
    chimneystack: 'A tall stack that warms everything within {warmth} cells.',
    boilerroom: 'The strongest heat there is: {warmth} cells all round.',
    stringlights: 'A run of small bulbs. Lights what is near and counts for a Long night.',
    snowfence: 'Low slats that shelter the homes beside them in a Blizzard.',
    cocoastand: 'A food stand with something hot in every cup.',
    igloo: 'A small round home that does best in the snow.',
    gingerbreadhouse: 'A home with an iced roof and gumdrop trim.',
    elfbunkhouse: 'Bunks for a whole shift of elves.',
    icerink: 'Somewhere to play, floodlit until late.',
    postoffice: 'Sorts the winter post. One more gift for you to send while it stands.',
    reindeerstable: 'Neighbours within {reach} cells are a little happier for the visit.',
    toyassembly: 'Industry, but a cheerful kind.',
    treeplaza: 'A lit tree on an open plaza. Homes within {reach} cells are happier.',
    tag: 'One more gift to send to another player.',
  },
  tinTiers: { 1: 'Common', 2: 'Rare', 3: 'Top', 4: 'Legend' },
  tinStates: { found: 'Found', starter: 'Starter', locked: 'Locked' },
  tinStateNotes: { found: 'In your seed tin', starter: 'Comes in seed packets', locked: 'Found by crossing other winter plants' },
  tinOpen: 'Open the tin',
  frostUnknown: 'Not found yet',
  frostBack: 'Back to the shelf',
  frostClose: 'Close',
  moduleTestWhatsNew: "Show the What's new card", // draft (Run L1B)
  moduleTestCode: 'Try the code {code}', // New Year 2027, draft
  moduleTestBadge: 'Badge: {name}', // New Year 2027, draft
  moduleTestShelf: 'Open the Frost Line shelf',
  frostTagResident: 'Frost Line: +{bonus}% signing chance while housed. Residents and winter crops share one {most}% limit.', // draft
  frostTagCrop: 'Frost Line: +{bonus}% signing chance while growing. Residents and winter crops share one {most}% limit.', // draft
  frostTagDormant: 'Frost Line, returns next winter',
  // Perks (0.4, Run F4a): all draft
  perkTitle: 'Perks',
  perkNameOf: {
    plumber: 'Plumber', electrician: 'Electrician', pipefitter: 'Pipefitter', lineworker: 'Lineworker', frugal: 'Frugal', watersaver: 'Water Saver',
    tinkerer: 'Tinkerer', steady: 'Steady Earner', mason: 'Mason', gardener: 'Gardener', scavenger: 'Scavenger', neighbour: 'Good Neighbour', host: 'Host',
    storyteller: 'Storyteller', lucky: 'Lucky', courier: "Courier's Friend", appraiser: 'Appraiser', nightshift: 'Night Shift', recluse: 'Recluse',
    greenthumb: 'Green Thumb', siphon: 'Siphon', overclocker: 'Overclocker', earlyriser: 'Early Riser', nightowl: 'Night Owl', chatterbox: 'Chatterbox',
    musician: 'Musician', guardian: 'Guardian', dogowner: 'Dog Owner', foreman: 'Foreman', engineer: 'Engineer', mediator: 'Mediator', landlord: 'Landlord',
    hydrologist: 'Hydrologist', retired: 'Retired Engineer', patron: 'Patron', benefactor: 'Benefactor', superintendent: 'Superintendent',
    chiefengineer: 'Chief Engineer', elder: 'Elder', celebrity: 'Celebrity', headliner: 'Headliner', mentor: 'The Mentor', collector: 'The Collector',
    hermit: 'The Hermit Saint', alchemist: 'The Alchemist', nightmayor: 'The Night Mayor', ratking: 'The Rat King', cartographer: 'The Cartographer',
    preference: 'Housing preference',
    carols: 'Carols', warmhands: 'Warm hands', hotcocoa: 'Hot cocoa', chimneysweep: 'Chimney sweep', bellringer: 'Bell ringer', snowangel: 'Snow angel',
    icesculptor: 'Ice sculptor', giftwrapper: 'Gift wrapper', toymaker: 'Toymaker', reindeerwhisperer: 'Reindeer whisperer', eggnog: 'Smells of eggnog',
    heist: 'Holiday heist', sleighbells: 'Sleigh bells',
    freshstart: 'Fresh start', // New Year 2027, draft
    // Run B2, draft
    cheerful: 'Cheerful', stargazer: 'Stargazer', doorkeeper: 'Doorkeeper', shopkeeper: 'Shopkeeper', florist: 'Florist', draughtproofer: 'Draughtproofer', leakfixer: 'Leak Fixer',
    bookkeeper: 'Bookkeeper', bookclub: 'Book Club', towncrier: 'Town Crier', quartermaster: 'Quartermaster', mistletoe: 'Mistletoe', snowshoveller: 'Snow shoveller',
    // Range perks, draft
    busybody: 'Busybody', birdwatcher: 'Birdwatcher', meterreader: 'Meter Reader', junkdealer: 'Junk Dealer', stonecarver: 'Stone Carver', caretaker: 'Caretaker', townplanner: 'Town Planner', wreathmaker: 'Wreath maker', partyhost: 'Party host',
  },
  perkUp: {
    plumber: '+{head} head on pumps within 3 cells.', electrician: 'Relays within 2 cells reach +{reach} {reach|cell|cells} further.',
    pipefitter: 'Pipes ending at their home allow +{bends} {bends|bend|bends}.', lineworker: 'Wires ending at their home allow +{bends} {bends|bend|bends}.',
    frugal: 'Their home needs {power} less power.', watersaver: 'Their home needs {water} less water.', tinkerer: 'Relays touching their home carry +{lines} {lines|line|lines}.',
    steady: '+{rent}% rent, at least +{least} {least|Brick|Bricks}.', mason: '+{bricks} {bricks|Brick|Bricks} of capacity for every {pieces} decor pieces within 2 cells (at most +{most}).',
    gardener: 'Farms within 3 cells cost {bricks} {bricks|Brick|Bricks} less (at least 1).', scavenger: 'Owned Common pieces cost {bricks} {bricks|Brick|Bricks} less (at least 1).',
    neighbour: 'Residents within 2 cells are a little happier (+{happy}).', host: 'Counts as a social amenity for the nearest neighbour within 2 cells.',
    storyteller: 'Commons within 2 cells are a little happier (+{happy}).', lucky: '+{offer}% offer chance in the Daily.',
    courier: `+{delivery}% ${DELIVERY} chance in the Daily.`, appraiser: `${DELIVERY} pieces come rarer more often (+{odds}% odds).`,
    nightshift: '+{rent}% rent.', recluse: '+{rent}% rent.', greenthumb: 'Farms within 3 cells count twice for farm wants.',
    siphon: 'Farms within 3 cells count twice for farm wants.', overclocker: '+{head} head on pumps touching their home.', earlyriser: '+{rent}% rent.',
    nightowl: '+{rent}% rent.', chatterbox: 'Residents within 2 cells are happier (+{happy}).', musician: 'Counts as a leisure amenity for neighbours within 2 cells.',
    guardian: 'Their home holds one more Common (a ward).', dogowner: 'Counts as a small park for neighbours within 2 cells.',
    foreman: 'Basic pieces cost {share}% less (taken off their total, rounded down).', engineer: '+{head} head on every pump.',
    mediator: 'Residents within 2 cells ignore one triggered hate.',
    freshstart: 'Other residents within 2 cells ignore one of their triggered hates.', // New Year 2027, draft
    landlord: 'Their own rent +{perResident} {perResident|Brick|Bricks} for each resident within 2 cells.',
    hydrologist: 'Gravity water from sources touching their home can climb 1 story.', retired: 'Wires ending at their home have no bend limit.',
    patron: 'Residents within 3 cells reach amenities {amenity} {amenity|cell|cells} further.', benefactor: 'Every resident pays +{rentAll}% rent, at least +1 Brick each (at most +{limit} {limit|Brick|Bricks} in all).',
    superintendent: 'Each filing, one Common or Rare who would get a notice gets a warning instead.', chiefengineer: 'Every relay reaches +{reach} {reach|cell|cells} further.',
    elder: 'Their home holds two more Commons (wards).', celebrity: '+{offerAll}% offer chance for everyone in the Daily.',
    headliner: '+{offerAll}% offer chance for everyone in the Daily.', mentor: 'Perk upsides of residents within 3 cells are {boost}% stronger.',
    collector: `${DELIVERY} pieces come rarer much more often (+{odds}% odds).`, hermit: '+{rent}% rent.',
    alchemist: 'Water sources touching their home give +{supply} water; farms within 3 cells count twice for farm wants.',
    nightmayor: 'Neighbours within 4 cells with powered homes are happier (+{happy}).', ratking: 'Every basic piece costs {bricks} {bricks|Brick|Bricks} less (at least 1).',
    cartographer: `Trade {trade} unopened ${DELIVERY} {trade|parcel|parcels} to reveal a Pattern (when Patterns arrive).`,
    preference: 'Housed in their preferred type: happier (+{happy}) and perks +{boost}%.',
    carols: 'Residents within 2 cells are a little happier (+{happy}).', warmhands: 'Counts as warmth for neighbours within 1 cell.',
    hotcocoa: 'Counts as a food amenity for the nearest neighbour within 2 cells.', chimneysweep: 'They and neighbours within 1 cell ignore one triggered hate, such as smoke.',
    bellringer: 'Their own rent +{perResident} {perResident|Brick|Bricks} for each resident next door.', snowangel: 'Happier (+{happy}) with nothing built above.',
    icesculptor: 'Decor pieces within 2 cells count twice for a Mason.', giftwrapper: '+{tags} gift {tags|tag|tags} (when gifts arrive).',
    toymaker: 'Counts as a play amenity for the nearest neighbour within 2 cells.', reindeerwhisperer: 'Reindeer stables within 3 cells lift residents twice as much.',
    eggnog: 'Pays +{rent} {rent|Brick|Bricks} of rent, +{food} more for each food amenity within 2 cells and +{cocoa} for each Hot cocoa stand.', sleighbells: 'Every festive resident within {reach} {reach|cell|cells} gets +{happy} happiness (no limit), and every resident within {reach} {reach|cell|cells} pays +{rent} {rent|Brick|Bricks} of rent (no limit).', heist: 'Eyes up every festive piece and festive resident within 2 cells: +{happy} happiness for each, at most +{most}.',
    // Run B2, draft
    cheerful: 'Always a little happier (+{happy}).', stargazer: 'Happier (+{happy}) on floor {floor} or higher.',
    doorkeeper: 'Pays +{pays} {pays|Brick|Bricks} of rent.', shopkeeper: 'Pays +{pays} {pays|Brick|Bricks} of rent.',
    florist: 'Pays +{pays} {pays|Brick|Bricks} of rent for each planter or plot within 2 cells, up to {most}.',
    draughtproofer: 'Homes touching theirs need {power} less power.', leakfixer: 'Homes touching theirs need {water} less water.',
    bookkeeper: 'The {collects} nearest residents within 2 cells each pay +{gift} {gift|Brick|Bricks} of rent.', bookclub: 'Counts as a library or school for neighbours within 2 cells.',
    towncrier: 'Residents within 4 cells are a little happier (+{happy}).', quartermaster: '+{capacity} {capacity|Brick|Bricks} of capacity.',
    mistletoe: 'They and residents within 1 cell are a little happier (+{happy}).', snowshoveller: 'Pays +{pays} {pays|Brick|Bricks} of rent for each snowy piece within 2 cells, up to {most}.',
    // Range perks, draft
    busybody: 'Happier (+{happy}) for every {per} {per|resident|residents} within 3 cells, up to {most} {most|time|times}.', birdwatcher: 'Happier (+{happy}) for each farm, planter or plot within 3 cells, up to {most}.',
    meterreader: 'Pays +{pays} {pays|Brick|Bricks} of rent for each pump or relay within 3 cells, up to {most}.', junkdealer: 'Pays +{pays} {pays|Brick|Bricks} of rent for each industry piece within 2 cells, up to {most}.',
    stonecarver: 'Decor pieces within 3 cells count twice for a Mason (never more, even with an Ice sculptor).', caretaker: 'The {homes} nearest homes within 2 cells need {power} less power.',
    townplanner: '+{capacity} {capacity|Brick|Bricks} of capacity for each kind of amenity within 4 cells, up to {most}.',
    wreathmaker: 'Pays +{pays} {pays|Brick|Bricks} of rent for each festive piece within 3 cells, up to {most}.', partyhost: 'Festive residents within 3 cells are a little happier (+{happy}).',
  },
  perkDown: {
    nightshift: 'Neighbours within 1 cell are less happy.', recluse: 'Hates any resident within 2 cells.', greenthumb: 'Their home needs +1 water.',
    siphon: 'Industry pieces within 3 cells cost 1 Brick more.', overclocker: 'Each of those pumps needs +1 power.', earlyriser: 'Wants an outward-facing wall.',
    nightowl: 'Needs a home with nothing above it.', chatterbox: 'Wants 2 or more residents within 2 cells.', musician: 'Neighbours within 2 cells who hate a noisy room next door hate them too.',
    guardian: 'Their home needs +1 power and +1 water.', dogowner: 'Needs a ground floor home or a terrace within 2 cells.',
    landlord: 'Works only if every want was done at the last filing.', elder: 'Their home needs +1 power and +1 water.',
    celebrity: 'Needs a leisure amenity touching their home; hates more than 4 residents within 2 cells.', headliner: 'Must live in a penthouse (nothing above).',
    collector: 'Their own rent is halved.', hermit: 'Must be alone on one of their floors.', alchemist: 'Those farms need +1 power.',
    nightmayor: 'Their home needs +1 power.', ratking: 'Pays no rent; residents within 1 cell are unhappy.',
    snowangel: 'Needs a home with nothing above it.',
    doorkeeper: 'Needs a ground floor home.', shopkeeper: 'Needs an amenity touching their home.', // draft
    junkdealer: 'Residents within 2 cells are a little less happy.', // draft
  },
  perkReasons: {
    'something-above': 'Something is built above their home.', 'no-ground-or-terrace': 'Not on the ground floor and no terrace within 2 cells.',
    'wants-unmet': 'Not every want was done at the last filing.', 'no-leisure': 'No leisure amenity touches their home.',
    'not-penthouse': 'Their home is not a penthouse.', 'floor-shared': 'Each of their floors is shared.', 'not-deployed': 'Not housed in the Arcology.',
    'too-low': 'Their home is below floor 4.', 'not-ground': 'Their home is not on the ground floor.', 'no-amenity': 'No amenity touches their home.',
    'no-plots': 'No planter or plot within 2 cells.', 'no-snowy': 'No snowy piece within 2 cells.', // draft
    'no-greens': 'No farm, planter or plot within 3 cells.', 'no-meters': 'No pump or relay within 3 cells.', 'no-industry': 'No industry piece within 2 cells.', 'no-amenities': 'No amenity within 4 cells.',
    'no-festive': 'No festive piece within 3 cells.', 'few-residents': 'Fewer than 2 residents within 3 cells.', // draft
    outside: 'Perks work only in the Arcology.',
  },
  perkKinds: { utility: 'Utility', economy: 'Economy', social: 'Social', luck: 'Luck', 'trade-off': 'Trade-offs', unique: 'Unique', pieces: 'Pieces' },
  perkRoll: 'Rolled {value} (range {low} to {high}) · {band}', // draft
  perkRollBands: { low: 'low roll', mid: 'mid roll', high: 'high roll' }, // draft
  perkRollFixed: 'Fixed at {value}', // draft: a perk whose range is one value
  perkFrom: 'From {name}',
  perkFromLine: '{perk} from {name}',
  perkActive: 'Active',
  perkOff: 'Not active',
  perkInactive: 'not active. {reason}',
  perkNextFilingShort: 'next filing',
  perkUntilMidnightShort: 'until midnight',
  perkValues: {
    head: '+{value} head', reach: '+{value} reach', bends: '+{value} {value|bend|bends}', power: '{value} less power', water: '{value} less water', lines: '+{value} {value|line|lines}',
    rent: '+{value}% rent', bricks: '{value} {value|Brick|Bricks} off', happy: '+{value} happiness', offer: '+{value}% offer chance', delivery: `+{value}% ${DELIVERY} chance`,
    odds: '+{value}% odds', wards: '+{value} {value|ward|wards}', share: '{value}% off basic pieces', perResident: '+{value} rent per neighbour', amenity: '+{value} {value|cell|cells} amenity reach',
    rentAll: '+{value}% rent from all', offerAll: '+{value}% offer chance for all', boost: '+{value}% perks', supply: '+{value} water',
    pays: '+{value} rent', collects: '+1 rent from {value}', capacity: '+{value} capacity', // draft
  },
  perkNextFiling: 'Counts from your next filing.',
  perkUntilMidnight: 'Until midnight (notice).',
  perksNone: 'No perks at work yet. A perk starts once its resident is housed and the plans are filed.', // draft: second sentence added
  activePerksTitle: 'Active perks',
  perksHide: 'Hide active perks', // draft: minus button on the Active perks panel
  perksShow: 'Show active perks', // draft: plus button on the closed panel
  perkGroupLine: '{perk}: {names}', // draft: a grouped perk row, the residents after its name (Run M8)
  perksGroupShow: 'Show each resident', // draft: + on a grouped perk row (Run M8)
  perksGroupHide: 'Hide each resident', // draft: minus on an opened grouped perk row (Run M8)
  perksSearch: 'Search perks or residents', // draft: search box in the All active perks panel (Run M8)
  perksNoMatch: 'No perks match.', // draft: the search finds nothing (Run M8)
  perkPreference: { shacks: 'stacked shacks', studios: 'a studio', penthouse: 'a penthouse' },
  perkPreferenceLine: 'Prefers {type}',
  perkPreferenceActive: '{line}: active', // draft
  cardOutputTip: 'Earning {bricks} now', // draft
  utilityBoostShort: '+{percent}%', // draft: a utility's boost on a card, the sentence on hover
  perkTraits: { 'want:chatterbox': 'Company: 2 or more residents within 2 cells', 'hate:recluse': 'Any resident within 2 cells', 'hate:celebrity': 'More than 4 residents within 2 cells', 'hate:musician': 'A musician nearby', 'want:earlyriser': 'An outward-facing wall', 'hate:nightmarket': 'A night market right next door', 'hate:billboard': 'A billboard in the view', 'hate:latenight': 'A late night food stall right next door', 'hate:neon': 'Neon signs right next door', 'hate:overdrive': 'A generator room on overdrive nearby', 'hate:twinrotor': 'A twin rotor turbine right next door' },
  temperamentTitle: 'Temperament',
  temperamentWords: { 'half-met': 'Easygoing', 'all-needs': 'Particular', 'perfectly-happy': 'Proud', 'no-hates': 'Touchy' },
  temperamentRules: { 'half-met': 'Stays while at least half of their needs and wants are covered or done.', 'all-needs': 'Stays only while every need is covered and every want is done.', 'perfectly-happy': 'Stays only while perfectly happy.', 'no-hates': 'Stays while none of their hates is triggered.' },
  temperamentHidden: 'The exact rule shows after a happy filing or a notice.',
  moduleFunctionNames: { service: 'Service', community: 'Community', flagship: 'Flagship', bargain: 'Bargain', readingroom: 'Reading room', shrineofcalm: 'Shrine of calm', kitchengarden: 'Kitchen garden', bathsteam: 'Bath steam', nightmarket: 'Night market', pumpcore: 'Pump core', relaycore: 'Relay core', prefab: 'Prefab', lamp: 'Lamp', greenwall: 'Green wall', billboard: 'Billboard', landmarkview: 'Landmark view',
    soupkitchen: 'Soup kitchen', latenight: 'Late night', nightclinic: 'Night clinic', dispensary: 'Dispensary', hotspring: 'Hot spring', afterschool: 'After school', neon: 'Neon', rooftopcourt: 'Rooftop court', shaded: 'Shaded', panorama: 'Panorama', greywater: 'Greywater', express: 'Express', repairshop: 'Repair shop', gossip: 'Gossip',
    condenser: 'Condenser', growlights: 'Grow lights', selfcleaning: 'Self-cleaning', tracker: 'Tracker', tallmast: 'Tall mast', overflow: 'Overflow', warmlight: 'Warm light', searchlight: 'Searchlight', solarlamp: 'Solar lamp', quietpump: 'Quiet', booster: 'Booster', longline: 'Long line', splitter: 'Splitter', cleanburn: 'Clean burn', overdrive: 'Overdrive', teagarden: 'Tea garden', seedexchange: 'Seed exchange', planterlip: 'Planter lip', twinrotor: 'Twin rotor' }, // Run M2 and M3 signature traits: draft
  moduleFunctionLines: {
    service: 'Serves residents, with no extra effect.',
    community: 'Costs 0 Bricks to place. Serves 1 fewer resident.',
    flagship: 'Serves {capacity} more {capacity|resident|residents}. Costs {bricks} more {bricks|Brick|Bricks} to place.',
    bargain: 'Costs half the usual Bricks to place (50% off, rounded down).', // draft: Run M3 number added
    readingroom: 'Perks of residents it serves are {percent}% stronger.',
    shrineofcalm: 'Cancels one hate for residents within {reach} {reach|cell|cells}.',
    kitchengarden: 'Counts as a farm for the farm want of residents within {reach} {reach|cell|cells}.',
    bathsteam: 'Residents it serves are a little happier (+{happy} happiness). Needs {water} more water.', // draft: Run M3 number added
    nightmarket: 'Earns {rent} {rent|Brick|Bricks} per resident served instead of 1. Residents within 1 cell hate the noise.',
    relaycore: 'Has a power relay port.',
    prefab: 'Pieces touching it cost {cut} {cut|Brick|Bricks} less (at least 1).',
    lamp: 'Has a light that needs no power. Homes it reaches count as lit (within {radius} {radius|cell|cells} of its edges).', // draft: Run M3 number added
    billboard: 'Earns {rent} more {rent|Brick|Bricks} of rent. Residents within {reach} {reach|cell|cells} who want an outward wall or a view hate it.',
    landmarkview: 'Counts as a lookout for residents within {reach} {reach|cell|cells}.',
    soupkitchen: 'Serves 1 more resident for each farm or planter within {cells} {cells|cell|cells}, up to {upTo} more.', // Run M2 signature traits: draft
    latenight: 'Counts as a light for residents within {lit} {lit|cell|cells}. Residents within 1 cell hate the noise.',
    nightclinic: 'Counts as a light for residents within {lit} {lit|cell|cells}. Serves {capacity} more.',
    dispensary: 'Care amenities within {cells} {cells|cell|cells} serve {capacity} more. A second Dispensary adds nothing.',
    hotspring: 'Serves {capacity} more. Needs {water} more water.',
    afterschool: 'Perks of residents it serves are {percent}% stronger.',
    neon: 'Counts as a light for residents within {lit} {lit|cell|cells}. Residents within 1 cell hate it.',
    rooftopcourt: 'Serves {capacity} more while nothing is built above it.',
    shaded: 'Serves {capacity} more with a planter within {cells} {cells|cell|cells}.',
    panorama: 'Counts as a lookout for residents within {reach} {reach|cell|cells}.',
    greywater: 'Has a water source port that gives {spring} water.',
    express: 'Reaches {range} {range|cell|cells} further.',
    repairshop: 'Pieces touching it cost {cut} {cut|Brick|Bricks} less (at least 1).',
    gossip: 'Residents it serves are a little happier (+{happy} happiness).', // draft: Run M3 number added
    condenser: 'Has a water source port that gives {spring} water.',
    growlights: 'Plots within {cells} {cells|cell|cells} count as open light.',
    selfcleaning: 'Takes {water} water through its inlet. Washed by water that needs no pump, it makes {clean}% more power.',
    tracker: 'Makes {percent}% more power while nothing stands within 1 cell above or beside it.',
    tallmast: 'Extra floors for its height bonus: {floors}.',
    overflow: 'Has a second water source port that gives {spring} more water.',
    warmlight: 'Lights homes but never causes glare.',
    searchlight: 'Lights {light} {light|cell|cells} further. Glare reaches {glare} {glare|cell|cells} further.',
    solarlamp: 'Needs no power.',
    quietpump: 'Never counts as noise.',
    booster: 'Pump head +{head}. Needs {power} more power.',
    longline: 'Wires reach {reach} {reach|cell|cells} further.',
    splitter: 'Extra lines it carries: {lines}.',
    cleanburn: 'Never counts as industry or smoke.',
    overdrive: 'Makes {power} more power. Residents within {cells} {cells|cell|cells} hate it.',
    teagarden: 'Has a built-in planter box with {slots} {slots|seed slot|seed slots}.',
    seedexchange: 'Planters and plots within {cells} {cells|cell|cells} cost {cut} {cut|Brick|Bricks} less (at least 1).',
    planterlip: 'Has a built-in planter box with {slots} {slots|seed slot|seed slots} that is always watered. Gives {less} less water.',
    twinrotor: 'Makes {percent}% more power. Residents within {noise} {noise|cell|cells} hate the noise.',
  },
  // Extra traits and piece details (Run P1): all draft
  traitNames: {
    smalllet: 'Small let', porchlamp: 'Porch lamp', easybuild: 'Easy build', pleasant: 'Pleasant spot', lowdraw: 'Low draw', neatlines: 'Neat lines',
    goodaddress: 'Good address', courtyard: 'Courtyard', thickwalls: 'Thick walls', cistern: 'Hidden cistern', battery: 'Battery room', pantry: 'Pantry', gamescorner: 'Games corner', cabletray: 'Cable tray',
    finestaddress: 'Finest address', grandsquare: 'Grand square', everythingclose: 'Everything close', servicecore: 'Service core', cookout: 'Cookout',
    emberglow: 'Ember glow', festivecheer: 'Festive cheer', winterlet: 'Winter let', snowproud: 'Snow proud', favouritehome: 'Favourite home',
    // Run B2, draft
    doorstep: 'Tidy doorstep', cardtable: 'Card table', driptray: 'Drip tray', sparefuse: 'Spare fuse', fairlet: 'Fair let', quickbuild: 'Quick build', leanbuild: 'Lean build', brightlamp: 'Bright lamp',
    frontsteps: 'Front steps', readingnook: 'Reading nook', primelet: 'Prime let', bargainbuild: 'Bargain build', quietquarter: 'Quiet quarter', tinsel: 'Tinsel', mulledwelcome: 'Mulled welcome',
  },
  traitLines: {
    smalllet: 'Earns {rent} {rent|Brick|Bricks} of rent on its own.',
    porchlamp: 'Has a light that needs no power. Homes within {lamp} cells of its edges count as lit.',
    easybuild: 'Costs {cut} {cut|Brick|Bricks} less to place (at least 1).',
    pleasant: 'Residents within {cells} {cells|cell|cells} are a little happier (+{happy} happiness).',
    lowdraw: 'Needs {less} less water and {less} less power, where it uses them.',
    neatlines: 'Its lines may bend {bends} more {bends|time|times}.',
    goodaddress: 'Residents within {cells} {cells|cell|cells} pay {perResident} more {perResident|Brick|Bricks} of rent each, up to {upTo} residents.',
    courtyard: 'Residents within {cells} {cells|cell|cells} are happier (+{happy} happiness).',
    thickwalls: 'Cancels one hate for residents within {cells} {cells|cell|cells}.',
    cistern: 'Homes and amenities touching it need {less} less water.',
    battery: 'Homes and amenities touching it need {less} less power.',
    pantry: 'Counts as a food place for residents within {cells} {cells|cell|cells}.',
    gamescorner: 'Counts as a leisure place for residents within {cells} {cells|cell|cells}.',
    cabletray: 'Lines on it and on pieces touching it may bend {bends} more {bends|time|times}.',
    finestaddress: 'Residents within {cells} {cells|cell|cells} pay {perResident} more {perResident|Brick|Bricks} of rent each, up to {upTo} residents.',
    grandsquare: 'Residents within {cells} {cells|cell|cells} are much happier (+{happy} happiness).',
    everythingclose: 'Counts as food, leisure and company for residents within {cells} {cells|cell|cells}.',
    servicecore: 'Homes and amenities in the 3x3x3 block around it need {less} less water and power, down to a minimum of {least}. Lines from ports inside that block can bend {bends} more {bends|time|times}.', // draft
    cookout: 'Has a barbecue. Counts as food and company for residents within {cells} {cells|cell|cells}, and they are much happier (+{happy} happiness).',
    emberglow: 'Warms everything within {warmth} cells.',
    festivecheer: 'Festive residents within {cells} {cells|cell|cells} are happier (+{happy} happiness).',
    winterlet: 'Festive residents within {cells} {cells|cell|cells} pay {perResident} more {perResident|Brick|Bricks} of rent each, up to {upTo} residents.',
    snowproud: 'With snow near it, residents within {cells} {cells|cell|cells} are happier (+{happy} happiness).',
    // Run B2, draft
    doorstep: 'Residents within {cells} {cells|cell|cells} pay {perResident} more {perResident|Brick|Bricks} of rent each, up to {upTo} residents.',
    cardtable: 'Counts as a leisure place for residents within {cells} {cells|cell|cells}.',
    driptray: 'Homes and amenities touching it need {less} less water.',
    sparefuse: 'Homes and amenities touching it need {less} less power.',
    fairlet: 'Earns {rent} {rent|Brick|Bricks} of rent on its own.',
    quickbuild: 'Costs {cut} {cut|Brick|Bricks} less to place (at least 1).',
    leanbuild: 'Needs {less} less water and {less} less power, where it uses them.',
    brightlamp: 'Has a strong light that needs no power. Homes within {lamp} cells of its edges count as lit.',
    frontsteps: 'Counts as company for residents within {cells} {cells|cell|cells}.',
    readingnook: 'Counts as a library or school for residents within {cells} {cells|cell|cells}.',
    primelet: 'Earns {rent} {rent|Brick|Bricks} of rent on its own.',
    bargainbuild: 'Costs {cut} {cut|Brick|Bricks} less to place (at least 1).',
    quietquarter: 'Cancels one hate for residents within {cells} {cells|cell|cells}.',
    tinsel: 'Festive residents within {cells} {cells|cell|cells} are much happier (+{happy} happiness).',
    mulledwelcome: 'Counts as company for festive residents within {cells} {cells|cell|cells}.',
  },
  // A touch trait widened by a Service core on the same piece, draft
  traitBuffed: '{name} (Buffed)',
  traitBuffedLine: '{effect} (Range buffed by Service Core)',
  traitLinesBuffed: {
    cistern: 'Homes and amenities in the 3x3x3 block around it need {less} less water.',
    battery: 'Homes and amenities in the 3x3x3 block around it need {less} less power.',
    driptray: 'Homes and amenities in the 3x3x3 block around it need {less} less water.',
    sparefuse: 'Homes and amenities in the 3x3x3 block around it need {less} less power.',
    cabletray: 'Lines on it and on pieces in the 3x3x3 block around it can bend {bends} more {bends|time|times}.',
    prefab: 'Pieces in the 3x3x3 block around it cost {cut} {cut|Brick|Bricks} less (at least 1).',
    repairshop: 'Pieces in the 3x3x3 block around it cost {cut} {cut|Brick|Bricks} less (at least 1).',
  },
  roleFavourite: '{kind} residents love living here (+{happy} happiness).',
  roleFavouriteKinds: { gingerbread: 'Gingerbread', elf: 'Elf', snowman: 'Snowman' },
  // What a piece does in the Arcology and the Sandbox, by family (Run S1, draft)
  pieceAbout: {
    servicewall: 'A full block that pipes and cables can go through, in one face and out the opposite one. Click an opening and the line goes straight through. Passing through counts as one bend.',
    servicefloor: 'A thin floor that pipes and cables can go up through, held by full pieces on two opposite sides. Click the grille and the line goes straight through. Passing through counts as one bend.',
    bracket: 'A concrete support fixed to the side of a building. It carries the cell beside it, so a floor can step out over open air.',
    buttress: 'Carries bridges, balconies and full pieces on its flat top. It leans on a wall, or stands alone as a pillar.',
    balcony: 'Sits on a roof, or on the side of a full piece or an arch at any floor above the ground.',
    infill: 'Plain concrete to fill a gap, blank or with a window or two or a door. It turns, stacks and carries pieces like a full cell.',
  },
  roleFarm: 'Counts as a farm for residents who want one.',
  roleIndustry: 'Counts as industry for homes near it.',
  roleStructure: 'A structural piece. The Mason perk counts it.',
  rentHome: 'Each resident who lives here pays rent.',
  rentTraits: 'Its traits add to your rent.',
  pieceNeeds: 'Needs {list}.',
  cardTraits: '+{count}',
  frostTagModule: `Frost Line: +{bonus}% ${DELIVERY} chance while it stands, until the Frost Line closes (+{most}% at most).`,
  moduleFunctionShort: '{name}',
  utilityBoostLine: '{percent}% more {stat}',
  utilityBoostNames: { water: 'Strong flow', power: 'High output', head: 'Strong lift', reach: 'Far reach', light: 'Bright light' }, // draft: a utility's rarity boost as a trait
  traitsTitle: 'Traits · {count}', // draft: piece detail section title
  traitSums: { serves: 'serves {value}', range: '{value} range', water: '{value} water needed', power: '{value} power needed', both: '{value} water and power needed', boost: '{value}% {stat}', makes: '{value} power made', head: '{value} pump head', rent: '{value} rent', rentEach: '{value} rent each nearby', happy: '{value} happiness nearby', bends: '{value} line bends', brick: '{value} Brick to place', bricks: '{value} Bricks to place', free: 'free to place', bargain: 'half price' }, // draft: traits added up, closed Traits section
  traitTiers: { common: 'Common', strong: 'Strong', top: 'Top', festive: 'Festive' }, // draft: trait tags
  utilityStats: { water: 'water', power: 'power', head: 'pump head', reach: 'wire reach', light: 'light range' },
  serveBarLabel: '{served} of {capacity} served', // draft: serving bar, for screen readers
  serveSegTips: { base: 'One place', bonus: 'Bonus place', removed: 'Place taken away by its function' }, // draft
  whoServed: "Who's served ({count})", // draft: closed row under the serving bar
  cardCapacity: 'Serves up to {count}', // draft: card capacity number, for screen readers
  cardCopiesLeft: 'Copies left: {count}', // draft (Run M2): an owned tray card's copies, in its tooltip
  gantryHolds: 'One end {first}, the other {second}.', // draft: status line while a gantry is held
  gantryHold: { floor: 'rests on the {name}', wall: 'joins the {name} wall', none: 'has nothing to hold it' }, // draft
  gantryPlinth: 'plinth', // draft
  serviceUnmet: {
    water: 'Needs water', power: 'Needs power', staff: 'Needs {count} {count|resident|residents} nearby', ground: 'Needs a ground floor or terrace', open: 'Needs nothing built above it',
    quiet: 'Too close to industry', farm: 'Needs a farm or planter within {cells} {cells|cell|cells}', lit: 'Needs a light within {cells} {cells|cell|cells}, or a stronger one that reaches it', high: 'Needs to be on floor {floor} or higher',
    walk: 'Needs a way down: the plinth, steps, a ramp, a bridge or a terrace', nextto: 'Needs a working {category} amenity within {cells} {cells|cell|cells}',
  }, // draft: amenity Output when a requirement is missing (Run F4 extras)
  serviceCategoryNames: { care: 'Care', food: 'Food', learning: 'Learning', leisure: 'Leisure', services: 'Services', spirit: 'Spirit', social: 'Social' }, // social: draft, tag only
  amenityLine: '{category} · serves residents within {range} {range|cell|cells}, {rent} each, up to {capacity}',
  amenityShort: '{category} · {range} {range|cell|cells} · up to {capacity}',
  amenityRange: 'Range {range} {range|cell|cells}', // draft: amenity inspector, Service section
  amenityUpTo: 'Up to {rent}', // draft: amenity output before it is placed
  amenityServed: '{served} of {capacity} served', // draft: next to the serving bar
  amenitySections: { service: 'Service', fn: 'Function', output: 'Output', needs: 'Needs' }, // draft: amenity inspector section titles
  amenityRentOne: '+1 Brick',
  amenityRentMany: '+{count} Bricks',
  needsLine: 'Needs {list}',
  needsNothing: 'Needs nothing',
  needsAnd: ' and ',
  needsWords: {
    water: 'water', power: 'power', staff: '{count} {count|resident|residents} nearby', ground: 'a ground floor or terrace', open: 'nothing built above it',
    quiet: 'no industry within {cells} {cells|cell|cells}', farm: 'a farm or planter within {cells} {cells|cell|cells}', lit: 'a light within {cells} {cells|cell|cells} or a stronger one that reaches it', high: 'floor {floor} or higher',
    walk: 'a way down to the plinth', nextto: 'a working {category} amenity within {cells} {cells|cell|cells}',
  }, // draft: Needs line (Run F4 extras)
  standInType: '(any {category} amenity counts)', // draft: Arcology amenity wants and hates, after the line
  standInDetail: 'Any {category} amenity counts.', // draft: the same, after the longer description
  rangeModifierNames: { wide: 'Wide reach', long: 'Long reach', close: 'Close-knit' }, // draft: amenity range modifiers
  rangeModifierEffects: { wide: 'Range 1 cell longer', long: 'Range 2 cells longer; needs power', close: 'Range 1 cell shorter; serves 1 more resident' }, // draft
  bricksServices: 'Services',
  countsStructural: 'Counts as structural', // draft: inspector note on pieces the Mason counts
  bricksPerks: 'Perks', // draft: Bricks ledger line for perk capacity (Mason)
  specialNames: { highlift: 'High-lift pump', twinturbine: 'Twin turbine', copperrelay: 'Copper relay', plantedsupport: 'Planted support', rainroof: 'Rain-catcher roof', sunterrace: 'Sun terrace', leanshacks: 'Lean shacks', packedshacks: 'Packed shacks' },
  specialLines: { highlift: 'More head.', twinturbine: 'More power.', copperrelay: '+2 wire reach.', plantedsupport: 'Counts as half a farm (quirk).', rainroof: 'A cap that also collects a little water.', sunterrace: 'Counts as an outward sunlit wall for neighbours.', leanshacks: 'Needs less power and water.', packedshacks: 'Holds one more resident, needs more.' },
  amenityFunctionNames: { library: 'Library', clinic: 'Clinic', school: 'School', shrine: 'Shrine', canteen: 'Canteen', bathhouse: 'Bathhouse' },
  amenityFunctionLines: { library: 'Perk upsides of residents within {reach} {reach|cell|cells} are {boost}% stronger.', clinic: 'The {covers} nearest residents within {reach} {reach|cell|cells} get one extra filing before a notice.', school: 'Each Common within {reach} {reach|cell|cells} adds +{offer}% offer chance in the Daily.', shrine: 'Residents within {reach} {reach|cell|cells} ignore one triggered hate.', canteen: 'Counts as a farm for food wants within {reach} {reach|cell|cells}.', bathhouse: 'Residents within {reach} {reach|cell|cells} are happier (+{happy}); needs +1 water.' },
  amenityWeak: 'weak',
  applicationKicker: 'Arcology Housing Office', // draft
  applicationTitle: 'Tenancy Application', // draft
  applicationFormNo: 'Form {number}', // draft
  applicationDaily: 'Daily', // draft
  applicationRung: 'Rung', // draft
  applicationOne: 'You may sign one.', // draft
  applicationNotSanta: "Santa doesn't count", // draft: handwritten beside it
  applicationNotHumbug: "The Humbug doesn't count", // draft
  applicationNotSpecial: "The special module doesn't count", // draft
  applicationNotSantaSpecial: "Santa and the special module don't count", // draft
  applicationNotHumbugSpecial: "The Humbug and the special module don't count", // draft
  applicationExtra: 'Extra', // draft: the paper tab on a block beside the one signing
  // Santa's visit, and the Humbug's after him (draft)
  visitNames: { santa: 'Santa', humbug: 'The Humbug' },
  visitTerms: { base: 'Base {value}', residents: '+ festive residents ({count}) {value}', modules: '+ festive modules ({count}) {value}', perks: '+ festive perks ({count}) {value}', workshop: "+ Santa's Workshop, {level} {value}", carolers: '- carolers ({count}) {value}', stringlights: '- string lights ({count}) {value}' },
  visitRows: { base: 'Base', residents: 'Festive residents housed', modules: 'Festive modules placed', perks: 'Festive perks on housed residents', workshop: "Santa's Workshop", carolers: 'Carolers housed', stringlights: 'String lights placed' },
  visitTag: '{name} · {value} next rung',
  visitTagLabel: '{name}, {value} chance on your next rung. Show how it is worked out',
  visitFrom: 'Worked out from your filed Arcology, and rolled once on each rung you finish for the first time. What you file between rungs counts for the next one.',
  visitTotal: 'Chance on your next rung',
  visitHow: 'How to raise it',
  visitTasks: { residents: 'House festive residents: {count} of {most}', modules: 'Place festive modules: {count} of {most}', perks: 'House residents with festive perks: {count}', perksNote: 'Each adds {common}% on a Common, {rare}% on a Rare, {landmark}% on a Landmark and {exotic}% on an Exotic (stacks).', carolers: 'No carolers housed: {count} now, each takes {hate}% off', stringlights: 'No string lights placed: {count} now, each takes {hate}% off' },
  visitWorkshop: { none: "Santa's Workshop: not placed", placed: "Santa's Workshop: Placed, not Running", running: "Santa's Workshop: Running", full: "Santa's Workshop: Full" },
  visitRule: "Santa and the Humbug are one per account. If one joins you another way, such as cookies or a gift, that's the one.",
  visitDone: 'Done',
  applicationApplicant: 'Applicant', // draft
  applicationScore: 'Score', // draft
  applicationOfPar: 'of par', // draft
  applicationPrint: 'Each line shows the chance a resident agrees to move in: their base chance, plus happiness and any Arcology perks, times your score against par. Results are final and kept on file. One resident may move in per form; the rest lapse at midnight Eastern.', // draft
  applicationBase: 'Base {value}', // draft
  applicationHappy: '+ happiness {value}', // draft
  applicationLevel: '+ {level} {value}', // draft (Run E3): a special module's level on the form
  specialFormMark: 'FL', // draft: the mark in a special module's portrait box on the form
  specialSigned: '{name} is in your Collection, with its starter kit: {kit}.', // draft
  specialDelivered: 'Delivered', // draft
  specialKitSeed: 'a {crop} seed packet', // draft
  applicationPerk: '+ perks {value}', // draft
  applicationSpirit: 'Holiday spirit +{value}',
  applicationPerkNamed: '+ {name} {value}', // draft: one perk's luck on the form
  applicationApproved: 'Approved', // draft
  applicationAccept: 'Accept', // draft
  applicationMovedIn: 'Moved in', // draft
  applicationBonus: 'Bonus slip', // draft
  applicationOpenNow: 'Open now', // draft
  applicationKeep: 'Keep for later', // draft
  applicationKept: 'In your Collection, unopened', // draft
  applicationHeld: 'Held: your Collection is full', // draft
  specialPacked: `{name} and its starter kit: {kit}. Your Collection is full, so the pieces wait as ${DELIVERIES}.`, // draft
  applicationOpened: 'Opened', // draft
  applicationExpiry: `Approved residents you do not accept lapse at midnight Eastern. A ${DELIVERY} never lapses.`, // draft
  applicationExpirySpecial: `Approved residents and special modules you do not sign lapse at midnight Eastern. A ${DELIVERY} never lapses.`, // draft
  applicationOpen: 'Open your Tenancy Application', // draft
  applicationWaiting: 'Waiting for you', // draft
  rewardsEnvelope: 'Puzzle rewards', // draft: the results screen's envelope
  debugTitle: 'Animation replays', // draft: debug page, linked from nowhere
  debugSpeed: 'Speed', // draft
  debugReplay: 'Replay', // draft
  debugForm: 'Tenancy Application', // draft
  debugApproved: 'Approved', // draft
  debugVoid: 'Void', // draft
  debugEnvelope: 'Envelope', // draft
  debugApplication: 'Full application', // draft
  debugSlip: `${DELIVERY} slip`, // draft
  debugSign: 'Sign here', // draft
  debugDap: 'Dap-up', // draft
  debugReveal: `${DELIVERY} reveal`, // draft
  debugPiece: 'Module', // draft: reveal test module picker
  debugPieces: { small: '1x1 Home', long: '1x2 Studio', busy: 'Gym (busy)', open: 'Playground (no walls)', tall: 'Lookout (odd shape)', noodle: 'Noodle stall 1x1', noodleTall: 'Noodle stall 1x1x2' }, // draft: reveal test modules
  debugResidents: 'Residents', // draft
  debugGallery: 'Resident gallery', // draft
  debugNotice: 'Notice to vacate', // draft
  debugPermits: 'Works permits', // draft
  debugClose: 'Close', // draft
  linesCoveredOne: '1 line removed: its port was covered', // draft: a neighbour covered a port with a line
  linesCovered: '{count} lines removed: their ports were covered', // draft
  moduleTestTitle: 'Module test', // draft: module test page, linked from nowhere
  moduleTestNote: 'Nothing here is saved or sent.', // draft
  moduleTestFold: 'Fold the test box', // draft: test box header button
  moduleTestUnfold: 'Open the test box', // draft: test box header button, folded
  moduleTestReset: 'Reset plinth', // draft
  moduleTestSupply: 'Unlimited supply', // draft
  moduleTestInstant: 'Grow instantly', // draft
  moduleTestSandboxTab: 'Sandbox', // draft: tray tab with the Sandbox families
  filterRarity: 'Rarity', // draft: Collection filter bar
  filterPerk: 'Perk', // draft
  filterEvent: 'Event', // draft (Run FL5)
  filterAnyEvent: 'Events', // draft (Run FL5): pieces from any event
  emptyPiecesFiltered: 'No owned pieces from this event.', // draft (Run FL5)
  filterPlace: 'Where', // draft
  filterSort: 'Sort', // draft
  filterAny: 'Any', // draft
  filterAll: 'All', // draft
  filterHasPerk: 'Has a perk', // draft
  filterNoPerk: 'No perk', // draft
  filterSearch: 'Search perks', // draft
  filterPlaces: { arcology: 'In the Arcology', collection: 'In the Collection' }, // draft
  filterSorts: { newest: 'Newest', oldest: 'Oldest', rarity: 'Rarity', perk: 'Perk', place: 'Where' }, // draft
  applicationSignHere: 'Sign here', // draft: the line an approved resident is signed for on
  applicationSignFor: 'Sign for {name}', // draft: the sign line read out
  applicationCard: 'Tenancy Application', // draft
  applicationCardNote: 'Daily #{number}, open until midnight Eastern', // draft
  applicationCardRung: 'Rung {number}, open until midnight Eastern', // draft
  resultsBreakdown: 'Points breakdown', // draft
  moveInText: '{name} moved in!', // draft
  rewardMathsLuck: 'Base {base} + happiness {bonus} + perks {luck}, times {multiplier}{spirit} = {chance}',
  rewardPerkLine: 'Arcology perks: +{luck}',
  arcologyDiscounts: 'Perk discounts',
  arcologyExtraBricks: 'Perk extra Bricks',
  arcologyForeman: 'Foreman',
  arcologyGraced: '{name} was covered by a clinic: one more filing to recover.',
  arcologyWarned: '{name} got a warning instead of a notice: one more filing to recover.',
  // Admin stats page (Run M14), seen by #000-002 only; draft
  admin: {
    title: 'Arco admin',
    signInLead: 'Sign in with the admin account.',
    username: 'Username',
    password: 'Password',
    signIn: 'Sign in',
    signOut: 'Sign out',
    refused: 'This page is not available for this account.',
    offline: 'The server did not answer. Try again in a moment.',
    wrongSignIn: 'That username and password did not match.',
    loading: 'Loading',
    overviewTab: 'Overview',
    playersTab: 'Players',
    dailiesUntil: 'Dailies generated until {date}', // draft (Run FL2)
    dailiesNone: 'No Daily is generated for tomorrow.', // draft
    dailiesShort: 'Days of Dailies left: {days}. Generate more before they run out.', // draft
    accounts: 'Accounts',
    activeToday: 'Active today',
    activeWeek: 'Active, last 7 days',
    dailiesPlayed: 'Dailies played',
    averagePercent: 'Average par',
    arcologiesFiled: 'Arcologies filed',
    returningNext: 'Came back the next day',
    returningWeek: 'Came back within 7 days',
    ofPlayers: '{back} of {asked}',
    residentsSigned: 'Residents signed',
    frostTitle: 'Frost Line',
    frostOpensIn: 'Frost Line opens in {hours} h {minutes} min', // draft (Run L1A)
    frostOpen: 'Frost Line is open', // draft
    frostGrace: 'Frost Line is in its last week', // draft
    frostEnded: 'Frost Line has ended', // draft
    frostOff: 'Frost Line is off: FROST_LINE is not set to auto or on', // draft
    frostPreview: 'Preview: open now for {ids}', // draft (Run L1B)
    rungs: 'Ladder rungs climbed',
    climbers: 'Players on the Ladder',
    flakesEarned: 'Snowflakes earned',
    flakesSpent: 'Snowflakes spent',
    orders: 'Exchange orders',
    gifts: 'Gifts sent',
    daysTitle: 'Last 30 days',
    dayColumns: ['Day', 'Sign-ups', 'Active', 'Dailies', 'Avg par'],
    search: 'Name or player id',
    more: 'Show more',
    noPlayers: 'No accounts match.',
    listLine: 'Dailies {played}, seen {seen}',
    playerId: 'Player id',
    back: 'All players',
    joined: 'Joined',
    lastSeen: 'Last seen',
    never: 'Not yet',
    daysActive: 'Days active',
    streak: 'Streak',
    bestStreak: 'Best streak',
    wins: 'At or over par',
    best: 'Best par',
    dailiesTitle: 'Dailies',
    dailyColumns: ['Day', 'Score', 'Par'],
    noDailies: 'No Dailies yet.',
    residentsTitle: 'Residents',
    residentsGone: 'Moved out',
    piecesTitle: 'Modules owned',
    none: 'None',
    arcologyTitle: 'Arcology',
    noArcology: 'Not opened yet.',
    notFiled: 'Not filed yet.',
    pieces: 'Pieces',
    housed: 'Residents housed',
    rent: 'Resident rent',
    capacity: 'Capacity',
    rentNote: 'Rent before perk effects and service rent.',
    filedAt: 'Last filed',
    badgesTitle: 'Badges',
    ladderTitle: 'Ladder',
    noRungs: 'No rungs climbed.',
    rungColumns: ['Rung', 'Par', 'Snowflakes'],
    balance: 'Snowflakes: {earned} earned, {spent} spent',
  },
};
