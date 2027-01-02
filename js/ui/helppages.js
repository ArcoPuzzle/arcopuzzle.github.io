import {
  POINTS, ARCOLOGY_BASE_BRICKS, ARCOLOGY_SHELTER_PER_SLOT, ARCOLOGY_RENT, ARCOLOGY_DREAM_RENT, ARCOLOGY_MAIN_LIFT, ARCOLOGY_PUMP_HEAD, HEAD_PER_STORY_UP,
  HAPPY_SCORE_START, HAPPY_SCORE_WANT, HAPPY_SCORE_HATE, RENT_DROP_PER_POINT, RENT_FLOOR_PERCENT, RENT_BONUS_PERCENT, RENT_SOFT_STEPS, PERK_CHANCE,
  OFFER_BASE, DELIVERY_CHANCE, OWNED_CAPS, SYNC_CAPS, SERVICE_RANGE, AMENITY_NEAR_CELLS, PLOT_TYPES, CROP_PITY_TRIES, CROP_CHANCE,
  RESIDENT_LIKE_BOOST, FAVOURITE_AMENITY_BOOST, ARCOLOGY_SLOT_DEMAND, ARCOLOGY_SOURCE_BRICKS, ARCOLOGY_WATER_SUPPLY,
  WEATHER_RULES, FESTIVE_MODULES, SPECIAL_BONUS, SPECIAL_RUNG, SNOW_MACHINE, CABLE_CLUTTER_CELLS, CABLE_CLUTTER_RENT, GLARE_LEVELS,
  GIFT_TAGS, EXCHANGE_PRICES, FROST_LINE, PUZZLE_UNIT_SCALE, SANTA_VISIT, ELVES_AT_WORK, HOLIDAY_SPIRIT, FROST_SPECIALS, SPECIAL_NEAR_CELLS,
} from '../config.js';
import { flakeMarks } from '../core/ladder.js';
import { rentStep } from '../core/happyscore.js';
import { traitInfo } from './piecedetails.js';

// Help pages as data: each section can later become one tutorial card. All text is draft.
// Text: {name} fills a number from helpValues; [[page|label]] links another page, [[page#section|label]] a section.

const RENT_SOFT_AT = HAPPY_SCORE_START + RENT_BONUS_PERCENT.length; // the score the softer steps start at
const RENT_DEEP_AT = RENT_SOFT_AT * 10; // a score well past the last mark

const percent = (share) => `${Math.round(share * 100)}%`;

// A stored date as Feb 3
const dayName = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

// Numbers the pages name, read from config
export const helpValues = () => ({
  visitBase: SANTA_VISIT.base, visitResident: SANTA_VISIT.resident, visitResidents: SANTA_VISIT.residentsMost, visitModule: SANTA_VISIT.module, visitModules: SANTA_VISIT.modulesMost, visitPlaced: SANTA_VISIT.workshop.placed, visitRunning: SANTA_VISIT.workshop.running, visitHate: SANTA_VISIT.hate,
  serviceCoreLine: traitInfo('servicecore').effect,
  elfCells: FROST_SPECIALS.workshop.running.find((need) => need.kind === 'elf').cells, companionCells: SPECIAL_NEAR_CELLS, elfEach: Math.round(ELVES_AT_WORK.each * 100), elfMost: ELVES_AT_WORK.most, spirit: Math.round(HOLIDAY_SPIRIT * 100),
  eventEnd: dayName(FROST_LINE.end), eventGrace: dayName(FROST_LINE.grace),
  needMet: POINTS.needMet, needMissed: Math.abs(POINTS.needMissed), wantMet: POINTS.wantMet, wantMissed: Math.abs(POINTS.wantMissed),
  hateTriggered: Math.abs(POINTS.hateTriggered), dreamMet: POINTS.dreamMet, happyBonus: POINTS.happy, unusedPiece: POINTS.unusedPiece,
  unusedCap: POINTS.unusedCap, demolition: Math.abs(POINTS.demolition), siteMove: Math.abs(POINTS.siteMove),
  baseBricks: ARCOLOGY_BASE_BRICKS, shelter: ARCOLOGY_SHELTER_PER_SLOT, rentCommon: ARCOLOGY_RENT.common, rentRare: ARCOLOGY_RENT.rare,
  rentLandmark: ARCOLOGY_RENT.landmark, rentExotic: ARCOLOGY_RENT.exotic, dreamRentExotic: ARCOLOGY_DREAM_RENT.exotic,
  happyStart: HAPPY_SCORE_START, happyWant: HAPPY_SCORE_WANT, happyHate: HAPPY_SCORE_HATE, rentDrop: RENT_DROP_PER_POINT,
  rentFloor: RENT_FLOOR_PERCENT, rentTop: RENT_BONUS_PERCENT[RENT_BONUS_PERCENT.length - 1] - 100,
  rentHalf: rentStep(RENT_SOFT_AT), rentQuarter: Math.round(rentStep(RENT_DEEP_AT) * 100) / 100, rentSoft: RENT_SOFT_STEPS[1][0],
  perkCommon: percent(PERK_CHANCE.common), perkRare: percent(PERK_CHANCE.rare),
  offerCommon: percent(OFFER_BASE.common), offerExotic: percent(OFFER_BASE.exotic), deliveryChance: percent(DELIVERY_CHANCE),
  capResidents: OWNED_CAPS.residents, capPieces: OWNED_CAPS.pieces, capDeliveries: OWNED_CAPS.deliveries, capDesigns: SYNC_CAPS.collection,
  mainLift: ARCOLOGY_MAIN_LIFT, pumpHead: ARCOLOGY_PUMP_HEAD.smallpump, headPerStory: HEAD_PER_STORY_UP,
  pumpFloors: Math.floor(ARCOLOGY_PUMP_HEAD.smallpump / HEAD_PER_STORY_UP), joinedFloors: ARCOLOGY_MAIN_LIFT + Math.floor(ARCOLOGY_PUMP_HEAD.smallpump / HEAD_PER_STORY_UP),
  slotNeed: ARCOLOGY_SLOT_DEMAND.water, sourceBricks: ARCOLOGY_SOURCE_BRICKS.water, sourceSlots: ARCOLOGY_WATER_SUPPLY.tank / ARCOLOGY_SLOT_DEMAND.water,
  rangeSpirit: SERVICE_RANGE.spirit, rangeLeisure: SERVICE_RANGE.leisure, nearCells: AMENITY_NEAR_CELLS,
  planterSlots: PLOT_TYPES.planter.slots, plotSlots: PLOT_TYPES.farmplot.slots, hydroSlots: PLOT_TYPES.hydro.slots, hydroUnlock: PLOT_TYPES.hydro.unlock,
  hydrofullUnlock: PLOT_TYPES.hydrofull.unlock, rareChance: percent(CROP_CHANCE[4]), pityTries: CROP_PITY_TRIES,
  likeBoost: RESIDENT_LIKE_BOOST, favouriteBoost: FAVOURITE_AMENITY_BOOST,
  coldWater: percent(WEATHER_RULES.lightsnow.coldWater), windShare: percent(WEATHER_RULES.snowstorm.wind - 1), nightSolar: percent(WEATHER_RULES.longnight.solar),
  blizzardFloor: WEATHER_RULES.blizzard.above, shelterCells: WEATHER_RULES.blizzard.shelter, floodFloor: WEATHER_RULES.thaw.floor, thawRain: WEATHER_RULES.thaw.rain,
  hearthWarmth: FESTIVE_MODULES.hearth.warmth, flakeOne: flakeMarks()[0][0], flakeTwo: flakeMarks()[1][0], flakeThree: flakeMarks()[2][0], flakesOne: flakeMarks()[0][1], flakesTwo: flakeMarks()[1][1], flakesThree: flakeMarks()[2][1],
  specialNeeds: SPECIAL_RUNG.needs, specialRunning: POINTS.specialRunning, specialFull: POINTS.specialFull, runningReach: SPECIAL_BONUS.running.reach, runningServes: SPECIAL_BONUS.running.serves, fullReach: SPECIAL_BONUS.full.reach, fullServes: SPECIAL_BONUS.full.serves,
  cableCells: CABLE_CLUTTER_CELLS, clutterRent: CABLE_CLUTTER_RENT, glareLevels: GLARE_LEVELS,
  treatCost: Math.abs(POINTS.festivePiece), treatWater: FESTIVE_MODULES.milk.water * PUZZLE_UNIT_SCALE.water, treatPower: FESTIVE_MODULES.cookies.power * PUZZLE_UNIT_SCALE.power, giftTags: GIFT_TAGS.base, priceLow: EXCHANGE_PRICES.festive.common, priceMachine: EXCHANGE_PRICES.snowmachine, priceWorkshop: EXCHANGE_PRICES.workshop, priceTag: EXCHANGE_PRICES.tag,
  snowPower: FESTIVE_MODULES[SNOW_MACHINE.fv].power, snowIgloo: SNOW_MACHINE.igloo, snowSnowman: SNOW_MACHINE.snowman,
});

// Kept after the event: the list is for everyone who earned it
const SANTAS_LIST_PAGE = {
  id: 'santaslist', title: 'Santa\'s Workshop', words: 'santa santas list holiday spirit workshop elf elves running full frost line',
  sections: [
    { id: 'levels', heading: 'What it does', text: [
      'During the Frost Line it gives a score bonus on rungs, never on Dailies. In your [[arcology|Arcology]] it brings rent and happiness at any time.',
      'Running needs power, warmth and an elf or an Elf bunkhouse within {elfCells} cells. Full needs all of that, plus the Reindeer stable, Elf bunkhouse and Toy assembly line within {companionCells} cells and Santa living inside.',
      'Filed at Running, it gives a better chance of Santa joining you on each rung you finish.',
    ] },
    { id: 'elves', heading: 'Elves at work', text: [
      'Each elf living in the Workshop, its stable, its bunkhouse or its assembly line adds {elfEach}% to the Workshop\'s Rent, Busy floor and Cheer, up to {elfMost} elves.',
    ] },
    { id: 'list', heading: 'Santa\'s list', text: [
      'During the Frost Line everyone has Holiday spirit: {spirit}% on top of every resident\'s signing chance and every Permit Delivery chance, on Dailies and rungs. On Special build rungs the special module\'s signing chance gets it too.',
      'File your plans with the Workshop at Full and you are on Santa\'s list: your Holiday spirit stays after the Frost Line ends, for as long as the filed plans keep the Workshop at Full.',
      'Holiday spirit never changes a score.',
    ] },
  ],
};

export const HELP_PAGES = [
  {
    id: 'start', title: 'Getting started', words: 'begin new first menu daily arcology collection sandbox',
    sections: [
      { id: 'what', heading: 'What Arco is', text: [
        'Arco is a set of small concrete buildings on a round plinth. You place pieces, draw water and power lines between them, and find homes for residents who each want different things.',
        'There are four places to play, all reached from the main menu: the [[daily|Daily]], your [[arcology|Arcology]], the [[collection|Collection]] and the [[sandbox|Sandbox]].',
      ] },
      { id: 'first', heading: 'A good first hour', text: [
        'Start with How to play on the main menu: four short lessons that walk through placing pieces, lines and residents.',
        'Then play the [[daily|Daily]]. When it is scored you may be offered a resident to sign. Signed residents go to your [[collection|Collection]], and from there into your [[arcology|Arcology]].',
      ] },
      { id: 'controls', heading: 'Moving around', text: [
        'Drag to turn the camera, scroll to zoom and right drag or Shift + drag to pan. Click a piece to inspect it. R turns the piece you are placing, and Esc stops placing.',
        'The Controls list in the bottom right shows every key and mouse action. Undo is Ctrl Z and redo is Ctrl Y, and Settings can add on-screen Undo, Redo, zoom and Reset view buttons. Double click empty space to reset the view.',
      ] },
    ],
  },
  {
    id: 'daily', title: 'The Daily', words: 'puzzle par score points sign signing offer application permit delivery reward midnight',
    sections: [
      { id: 'goal', heading: 'The goal', text: [
        'Every day there is one new puzzle, the same for everyone. You get a site, a tray of pieces and a list of residents. Give each resident a home that meets their needs and as many of their wants as you can, away from the things they hate.',
        'A new Daily starts at midnight Eastern time.',
      ] },
      { id: 'score', heading: 'Score', text: [
        'Each resident adds points: +{needMet} for each need met and -{needMissed} for each need missed, +{wantMet} for each want met and -{wantMissed} for each want missed, -{hateTriggered} for each hate nearby and +{dreamMet} for a dream. A resident with every want met, no hate and their dream met if they have one adds +{happyBonus} more.',
        'Each tray piece you leave unused adds +{unusedPiece}, up to +{unusedCap}. Taking a piece the site came with off the plinth costs {demolition}, and moving or turning one costs {siteMove}.',
      ] },
      { id: 'par', heading: 'Par', text: [
        'Par is a score the game found itself for that day. The score bar shows your points as a share of par, with a flag at par. Beating par is not needed, but it raises your chances of an offer.',
        'After scoring, Show par lays out the layout behind par so you can compare.',
      ] },
      { id: 'signing', heading: 'Signing a resident', text: [
        'A scored Daily gives you one chance to sign a resident. The application on your results shows each resident\'s chance: a base by rarity ({offerCommon} for a Common, down to {offerExotic} for an Exotic), plus happiness and any [[residents#perks|perks]], times your score against par.',
        'Only one resident can be signed per Daily, even when several are approved. Approved residents you do not accept lapse at midnight Eastern.',
        'Signed residents join your [[collection|Collection]], and you can give them a home in your [[arcology|Arcology]].',
      ] },
      { id: 'delivery', heading: 'Permit Deliveries', text: [
        'A scored Daily can also bring a Permit Delivery, a parcel with one piece inside. The base chance is {deliveryChance}, times your score against par. A Permit Delivery never lapses: open it in the [[collection|Collection]] whenever you like.',
      ] },
    ],
  },
  {
    id: 'residents', title: 'Residents', words: 'needs wants hates dreams happiness rent perks notices leave rarity common rare landmark exotic',
    sections: [
      { id: 'needs', heading: 'Needs, wants, hates and dreams', text: [
        'Needs come first: water and power reaching their home along the lines you draw. A home that gets less than it needs counts as having none.',
        'Wants are things they would like nearby, such as an amenity, light or company. Hates are things they do not want nearby. Hover a line on a resident card for exactly what counts and how it is measured.',
        'An Exotic resident also has a dream, often a tall building or a special view. Rarer residents bring more wants and hates.',
        'Two hates reach only so far. Cable clutter counts wires within {cableCells} cell of the home. Floodlight glare reaches homes on the light\'s floor or {glareLevels} floor above or below it, never straight above or below the light. In the [[arcology|Arcology]], a resident who dislikes cable clutter pays {clutterRent} Bricks more rent while their home is clear of it.',
      ] },
      { id: 'amenities', heading: 'Named amenities', text: [
        'A want can name one amenity, such as an arcade. In the [[arcology|Arcology]] any working amenity of the same kind in reach meets it, and the line says so. The named amenity itself is their favourite and adds +{favouriteBoost} happiness.',
      ] },
      { id: 'happiness', heading: 'Happiness and rent', text: [
        'In the [[arcology|Arcology]] each resident starts at {happyStart}. Each unmet want takes {happyWant} off, each hate nearby takes {happyHate} off, and boosts add theirs. Boosts come from perks, functions on owned pieces, a favourite amenity (+{favouriteBoost}) and a liked crop in reach (+{likeBoost}).',
        'Rent follows happiness at your last filing. At {happyStart} a resident pays full rent. Each point under that takes {rentDrop}% off, never below {rentFloor}%, and the first three points over it add up to {rentTop}% more. Past that each point still adds rent, but less: {rentHalf}% until {rentSoft}% rent, then {rentQuarter}%. There is no limit.',
        'The ? beside a resident\'s rent shows their breakdown, line by line.',
      ] },
      { id: 'perks', heading: 'Perks', text: [
        'Some residents come with a perk: Commons {perkCommon} of the time, Rares {perkRare}, and Landmarks and Exotics always. A perk works once its resident is housed in plans you have filed.',
        'Hover a perk on a card, in the inspector or in Active perks to see where it reaches: a green outline on the plinth, the pieces it touches and the residents it helps, even with resident pins turned off.',
      ] },
      { id: 'notices', heading: 'Notices', text: [
        'When you file plans, each resident is checked against their wants and hates. One who is too unhappy to stay gets a notice and leaves at midnight Eastern, whatever you change after. Former residents are listed in the [[collection|Collection]].',
        'How much a resident puts up with depends on their temperament. A Common stays while about half of what they ask for is met. Rarer residents each have a rule of their own, from staying while half is met to staying only while perfectly happy. Their card shows the exact rule after a happy filing or a notice.',
        'Before you file, the unfiled list beside File plans shows who changed: red when a need is missing, green when they are perfectly happy, and yellow for anything in between.',
      ] },
    ],
  },
  {
    id: 'building', title: 'Building', words: 'modules pieces ports lines pipes wires water power pump lift head main bridge stairs arch walk',
    sections: [
      { id: 'modules', heading: 'Pieces and modules', text: [
        'Every piece sits on a grid of cells, one story tall per level. Pieces stack and join where their faces meet. A piece that would float or overhang too far is refused, and the inspector says why.',
        'Some pieces take nothing on top: roofs, pieces lower than a full story, and the penthouse, which carries only rain catchers and solar panels.',
      ] },
      { id: 'ports', heading: 'Ports and lines', text: [
        'Ports are the small fittings on a piece: blue for water in and out, yellow for power. Click a port to start a line, click to add a bend, and click a lit port to finish. Backspace takes back a bend and Esc cancels.',
        'Each line has a length and bend limit, shown while you draw. Select a line and press Cut, or Delete, to remove it. L shows every port and line.',
      ] },
      { id: 'water', heading: 'Water, pumps and lift', text: [
        'Water runs downhill for free. Going up spends head: {headPerStory} for every story it rises. A pump gives {pumpHead} head, enough for {pumpFloors} floors, and needs power.',
        'In the [[arcology|Arcology]] the Water main has its own pump that lifts its water up to {mainLift} floors. Place a pump straight against a Water main outlet and the two join: the main pipes into the pump and water rises up to {joinedFloors} floors. Moving either piece undoes the join.',
      ] },
      { id: 'power', heading: 'Power', text: [
        'Power comes from the Core, solar panels and generator rooms, along the lines you draw. A relay passes power on to pieces further away.',
      ] },
      { id: 'walking', heading: 'Bridges, stairs and arches', text: [
        'Bridges join two pieces across a gap, stairs join one floor to the next, and arches let a path pass under. In the [[arcology|Arcology]] they are in the Decor tab and count as decor pieces for the Mason perk.',
        'While you hold a piece that needs another one, such as an arch, stairs or a bracket, boxes show what it needs: green where it is there, red where it is missing. They go away once the piece is placed.',
      ] },
      { id: 'brackets', heading: 'Brackets', picture: 'bracket', text: [
        'Arcology only. A bracket is a concrete support fixed to the side of a building. It carries the cell beside it, so a floor can step out over open air. Find it in the Decor tab.',
        'Each bracket reaches one cell out, and you can stack as high as you like on the floor it carries. A piece wider than one cell can step out too if at least half of it rests on real support. A piece one cell wide can also rest on brackets alone if both of its ends are held, and a long one, such as a bridge, needs no bracket in the middle.',
        'A bracket must hang off something that stands on its own, so no bracket can hang off a floor that another bracket carries.',
      ] },
      { id: 'servicepieces', heading: 'Service walls and floors', picture: 'service', text: [
        'Arcology only. Water and power start low, so lines often run up the outside. A service floor lets them come up through a raised plaza, and a service wall lets them into a courtyard whose only way in is an arch. Find both in the Decor tab.',
        'Click an opening once, on either side, and the line goes through it by the nearest open part. Passing through counts as one bend.',
        'A service wall is a full block: place and stack it like any other. A service floor is a thin floor level with the tops of the pieces beside it. It needs full pieces on two opposite sides, carries pieces like a slab, and leaves the space under it open. Each piece has four more looks under Skin.',
      ] },
    ],
  },
  {
    id: 'arcology', title: 'The Arcology', words: 'bricks capacity filing file plans amenities services traits functions skins core supply',
    sections: [
      { id: 'bricks', heading: 'Bricks and capacity', text: [
        'Bricks are space to build, not money. You start with {baseBricks}, and every housed resident adds rent: {rentCommon} for a Common up to {rentExotic} for an Exotic at full rent. Nothing piles up over time.',
        'Every piece uses Bricks while it stands, by its size in cells, and homes use {shelter} more for each resident they hold. Click the Bricks bar for the full breakdown.',
        'Bricks are your capacity: the pieces standing may use up to that many and no more. Take a piece out and its Bricks are free again at once. If rent falls and you go over, nothing is taken away, but you cannot file until you are back under.',
      ] },
      { id: 'pieces', heading: 'Basic and owned pieces', text: [
        'Basic pieces are always in the tray, as many as you have Bricks for, and always cost the same. They carry no functions.',
        'Owned pieces come from [[daily#delivery|Permit Deliveries]]. You can place as many of each as you own, rarer ones cost more Bricks, and some carry [[arcology#traits|functions]]. Taking one out puts it back in your tray.',
      ] },
      { id: 'filing', heading: 'Filing plans', text: [
        'Everything is a draft until you press File plans. The draft saves as you build, and Revert to last filed puts the last filed plans back.',
        'Filing first checks the plans: they must fit your Bricks, use no more copies than you own, and give every resident a home with room for them. If something is wrong, a line says what and nothing changes.',
        'Then it checks each resident\'s needs, wants and hates and sets their rent. A resident pays rent only while their water and power needs are met. See [[residents#notices|notices]] for what happens to an unhappy one.',
      ] },
      { id: 'supply', heading: 'The Core and supply', text: [
        'The Core in the middle of the plinth is fixed and supplies your first homes. Draw water and power lines from its ports to each home; every resident needs {slotNeed} of each. For more, place a Water main or a generator room ({sourceBricks} Bricks, enough for {sourceSlots} residents each) and draw lines from it. See [[building#water|water and lift]].',
      ] },
      { id: 'amenities', heading: 'Amenities and services', text: [
        'Amenities such as a gym, clinic or shrine serve homes within their range, from {rangeSpirit} cells for spirit up to {rangeLeisure} for leisure. Some need water or power to work, and the inspector lists what is missing.',
      ] },
      { id: 'traits', heading: 'Traits and functions', text: [
        'Owned pieces can carry a function, such as a grow light or a quiet room, that changes what is nearby. Rarer pieces have stronger ones. The inspector shows each function and its reach.',
        'Every owned piece also has traits, fixed when you get it: one small trait on a Common piece, a strong and a small one on a Rare, two strong and two or three small on a Landmark, sometimes with a top trait, and a top trait and two strong ones on an Exotic. A function counts as one of them. Frost Line pieces carry one festive trait more. Traits only work in the Arcology, for the piece itself and what stands close to it.',
        'Hover a trait with a dotted underline on a placed piece to see its range, the homes and pieces it affects and the residents it reaches.',
        'Service core: {serviceCoreLine} It also widens the other traits on its piece that work by touch to the same block; those read (Buffed).',
      ] },
      { id: 'skins', heading: 'Skins', text: [
        'Pick an owned piece and press Change skin to wear one of your saved designs of the same kind and size. A skin changes the look and which faces join, never the ports or what the piece does, and it never blocks building on top.',
        'Basic slabs and the basic relay have built-in skins of their own, and some events give a skin for the Core.',
      ] },
    ],
  },
  {
    id: 'collection', title: 'The Collection', words: 'cards rarity rarities common rare landmark exotic badges showcase designs owned pieces deliveries former',
    sections: [
      { id: 'cards', heading: 'Cards', text: [
        'The Collection keeps everything you own: residents, unopened [[daily#delivery|Permit Deliveries]], owned pieces, saved designs, visitors and former residents. It holds up to {capResidents} residents, {capPieces} owned pieces, {capDeliveries} deliveries and {capDesigns} saved designs.',
        'Search and sort at the top. Click a card for its details.',
      ] },
      { id: 'rarities', heading: 'Rarities', text: [
        'Residents and pieces come in four rarities: Common, Rare, Landmark and Exotic. Rarer residents pay more rent and want more. Rarer pieces cost more Bricks and carry stronger functions.',
      ] },
      { id: 'badges', heading: 'Badges and showcase', text: [
        'Badges mark things you have done. Pick up to 3 for the showcase on your profile. With none picked it shows your newest 3.',
      ] },
    ],
  },
  {
    id: 'farming', title: 'Farming', words: 'planter plot farm hydroponic hydroponics crops seeds water soil cross breeding field journal grow',
    sections: [
      { id: 'beds', heading: 'Planters, plots and hydroponics', text: [
        'A planter sits on a roof and has {planterSlots} slots. A farm plot sits on the plinth and has {plotSlots}. A scrappy hydroponic ({hydroSlots} slots) opens after {hydroUnlock} discoveries and a full hydroponic after {hydrofullUnlock}. All of them need water, and hydroponics need power too.',
      ] },
      { id: 'crops', heading: 'Water and soil crops', text: [
        'Most crops grow in soil. Water crops grow only in a hydroponic, and a few grow in both. A crop stops growing while its bed is short of water.',
        'Press Garden in the Arcology to tend every bed in turn: pick a seed packet, then click a slot. Crops grow in real time, also while you are away.',
      ] },
      { id: 'cross', heading: 'Cross-breeding', text: [
        'Leave a slot empty next to grown crops. When its neighbours match a known cross, a ? seedling sprouts there. Some crosses also need open light, shade or a certain height.',
        'Click a grown ? to find out what it is. The rarest crosses succeed {rareChance} of the time, and try number {pityTries} always works.',
      ] },
      { id: 'journal', heading: 'The Field Journal', text: [
        'The Field Journal lists every crop you have found and the crosses you know. Pick a seed there and click a slot to plant it.',
        'Some residents like a crop. A liked crop in reach counts as +{likeBoost} happiness.',
      ] },
    ],
  },
  {
    id: 'sandbox', title: 'Sandbox and printing', words: 'sandbox generate print stl export physics stands clearance plates coupon',
    sections: [
      { id: 'sandbox', heading: 'The Sandbox', text: [
        'The Sandbox has no score and no limits. Generate a structure or build your own: every Arcology Basic and Decor piece is in the tray, and so is every piece you own or have saved, as many of each as you like. Amenities have a tab of their own that fills as you collect them.',
        'Traits of owned pieces show on the piece but do nothing here. Save the modules you like to your [[collection|Collection]] as designs, and use those designs as [[arcology#skins|skins]].',
        'Saved builds keeps up to three structures on your account, with their lines and residents, so you can come back to them.',
      ] },
      { id: 'checks', heading: 'Will it stand?', text: [
        'The checks panel tests stability, printability and how the connectors fit. Physics drops the whole structure and lists any piece that falls.',
      ] },
      { id: 'print', heading: 'Printing', text: [
        'Export STL writes the selected pieces or the whole structure as parts packed on 180 mm plates, with pegs so they lock together. Print the fit test coupon first and set the clearance to suit your printer.',
        'Print files leave out drawn-only details such as pipes and lettering.',
      ] },
    ],
  },
  {
    id: 'ladder', title: 'The Frost Line', event: 'frostline', words: 'ladder frost line winter event rung rungs weather card snow snowflakes warmth heat exchange catalogue gifts badge promotional code',
    sections: [
      { id: 'about', heading: 'The winter event', text: [
        'The Frost Line is a winter event. Open Events on the main menu and pick its file to reach the desk, where the Ladder, the Exchange, gifts, the badge and the rest are waiting. Click a parcel to unwrap it.',
        'New rungs open until {eventEnd}. After that there is one more week, until {eventGrace}, to finish rungs, spend snowflakes and send gifts. A wrapped gift can be opened at any time, also after the event.',
      ] },
      { id: 'treats', heading: 'Milk and cookies', text: [
        'Some Dailies in the event also offer a Pool of Milk or a Mountain of Cookies on the tray. It is optional: leaving it there costs nothing, and placing it costs {treatCost} points.',
        'The Pool of Milk asks for {treatWater} water and the Mountain of Cookies for {treatPower} power. Each takes up a cell and nothing can rest on it, so it can also cost you room and supply your homes need.',
        'If it stands with all its water or power when you submit, the milk brings a festive module roll (a Permit Delivery, sometimes with winter seeds) and the cookies bring a festive resident roll, once per Daily. Without its full supply no roll comes (Dailies before December 31 did not ask for it). You need to be signed in. If your [[collection|Collection]] is full, the extra is held for you until there is room.',
      ] },
      { id: 'climb', heading: 'Climbing the Ladder', text: [
        'While the Frost Line runs, one rung of the Ladder opens each day. Rungs are winter puzzles, often with festive residents and more residents than a Daily. You find the Ladder on the clipboard on the Frost Line desk.',
        'Climb them in order: finishing a rung opens the next one that is open by date straight away. Every opened rung stays playable until the event ends, and each player gets the rungs in their own order. A locked rung is waiting for its day, for the rung before it, or, for a Special build, for {specialNeeds} finished ordinary rungs.',
        'The weather doesn\'t follow a schedule: a gentle first day can be followed by the storm of the season. Rungs stay open until the Frost Line ends, so if one doesn\'t feel right today, come back to it.',
      ] },
      { id: 'rewards', heading: 'Rewards and snowflakes', text: [
        'A finished rung rewards you like a [[daily#signing|Daily]]: residents apply by happiness and you sign one (Santa and a special module don\'t count), there is a Permit Delivery roll and a roll for a winter seed packet. Each rung rewards you once.',
        'Holiday spirit adds {spirit}% to every resident\'s signing chance, to a special module\'s, and to the Permit Delivery chance, on rungs and on Dailies, for everyone while the Frost Line runs. It has its own entry on each line of the Tenancy Application and never changes a score. After the event only players on [[santaslist|Santa\'s list]] keep it.',
        'A rung also pays snowflakes: {flakesOne} at {flakeOne}% of par, {flakesTwo} at {flakeTwo}% and {flakesThree} at {flakeThree}%, once per rung. Replaying for a better score keeps your best, but pays no more. Spend them at the Exchange.',
      ] },
      { id: 'visit', heading: 'Santa and the Humbug', text: [
        'Santa can join you on any rung you finish for the first time. His chance is worked out from your filed [[arcology|Arcology]] and shown on the rung\'s Tenancy Application, beside the residents. He does not use up the one signing.',
        'It starts at {visitBase}%. Each festive resident housed adds {visitResident}% (up to {visitResidents}%), each festive module placed adds {visitModule}% (up to {visitModules}%), and festive perks on housed residents add more, by rarity. Santa\'s Workshop adds {visitPlaced}% when Placed and {visitRunning}% when Running. The paper tag on the Ladder\'s clip shows the chance for your next rung and how to raise it.',
        'Once Santa is yours, the Humbug may come instead, with the same rows. Each caroler housed and each set of string lights placed takes {visitHate}% off. Both are one per account: if one joins you another way, such as cookies or a gift, that\'s the one.',
      ] },
      { id: 'exchange', heading: 'The Exchange', text: [
        'The Exchange is the catalogue on the desk. It sells festive modules from {priceLow} {priceLow|snowflake|snowflakes}, special modules, the Snow machine ({priceMachine}), Santa\'s Workshop ({priceWorkshop}), winter seed packets and one more gift tag ({priceTag}). What you order goes to your [[collection|Collection]], and seeds go to your seed tin.',
        'Residents are never sold. Festive residents sign on the Ladder, come for the cookies in a Daily, arrive in a gift or come with a promotional code. Snowflakes melt when the Frost Line ends, but everything you ordered is yours to keep.',
      ] },
      { id: 'gifts', heading: 'Gifts', text: [
        'You start with {giftTags} gift tags. Each sends one gift to another player, by player id or username: a festive resident or a festive Permit Delivery. You can send each player one gift.',
        'Santa, a Gift wrapper, a Post office placed in your filed plans and the tag in the Exchange each add tags. Gifts sent to you wait on the desk and in your [[collection|Collection]].',
      ] },
      { id: 'badge', heading: 'The badge', text: [
        'Play a Daily or finish a rung while the Frost Line runs, then press Claim on the desk to get the Frost Line badge. It is yours to keep.',
      ] },
      { id: 'code', heading: 'The code FROSTLINE26', text: [
        'You can redeem a code from two places: Redeem a code at the bottom of the main menu, or Redeem promotional code in the account menu, at the top right of any puzzle, the Sandbox, your Collection or your Arcology. Enter FROSTLINE26 there while signed in. It gives a festive module, a festive resident and the Frost Line skin for your Core, once per account, while the Frost Line runs.',
      ] },
      { id: 'warmth', heading: 'Warmth', text: [
        'Warmth spreads from heat sources: a hearth warms cells within {hearthWarmth} cells, a chimney stack and a boiler room further, and the generator room and bathhouse a little. A piece is warm when warmth reaches any of its cells.',
      ] },
      { id: 'lightsnow', heading: 'Light snow', text: [
        'Some residents want a warm home. Wells and rain catchers that are not warm make {coldWater} of their water.',
      ] },
      { id: 'snowstorm', heading: 'Snowstorm', text: [
        'Solar panels are snowed over and make nothing unless they are warm. Wind turbines make {windShare} more.',
      ] },
      { id: 'coldsnap', heading: 'Cold snap', text: [
        'Water lines freeze. A drawn water line carries nothing unless one of its end pieces is warm or one of its bend points sits in a warm cell.',
      ] },
      { id: 'longnight', heading: 'Long night', text: [
        'Solar panels make {nightSolar} of their power. Some residents want a lit outdoor area, and string lights count as a light.',
      ] },
      { id: 'blizzard', heading: 'Blizzard', text: [
        'Every home that reaches above floor {blizzardFloor} is exposed. Its residents need warmth or a snow fence within {shelterCells} cell. Homes at floor {blizzardFloor} or lower are out of the wind.',
      ] },
      { id: 'thaw', heading: 'Thaw', text: [
        'Rain catchers make {thawRain} times their water. Meltwater collects on floor {floodFloor}: residents whose home starts there count it as a hate.',
      ] },
      { id: 'special', heading: 'Special build', text: [
        'A Special build rung is built around one special module, with its companion pieces in the tray and the residents it needs. Running it scores points, but it takes room and residents that others may want. It opens once you have finished {specialNeeds} ordinary rungs.',
      ] },
      { id: 'specials', heading: 'Special modules', text: [
        'A special module works at three levels. Placed, it is decoration with its Frost Line tag. Running, its core needs are met: it adds {specialRunning} points, residents within {runningReach} cells get a little happier, and the nearest {runningServes} count it as an amenity. Full, its whole chain is met: {specialFull} points, a reach of {fullReach} cells and {fullServes} residents served. Those numbers are for puzzles.',
        'In the Arcology each special module has effects of its own, such as rent, happiness or an amenity role, listed for Running and for Full in the inspector, the Collection and the Exchange. If you place two of the same kind, only the better one earns rent and happiness; both still count as an amenity.',
        'Santa\'s Workshop is the strongest. It has [[santaslist|a page of its own]].',
        'The card and the inspector list each need as met or missing; hover a need to see the pieces and residents behind it.',
        'A special module in a finished rung applies like a resident: its chance comes from its level instead of happiness, and par and Holiday spirit count as usual. It does not use up the one signing, so you can sign a resident and the module from the same rung. Signing it also brings its starter kit: one companion piece or seed packet from its Full needs. An approved module you do not sign lapses at midnight Eastern, like a resident.',
      ] },
      { id: 'snowmachine', heading: 'The Snow machine', text: [
        'The Snow machine comes from the Exchange, one per player. While it has {snowPower} power it covers your Arcology in snow: every piece counts as in the snow, anyone living in an igloo gets +{snowIgloo} happiness, and so does a snowman (+{snowSnowman}, so a snowman in an igloo gets both).',
        'It needs no water. It is not industry and makes no smoke or noise, so nobody minds living next to it. Without power it stays placed, but the snow and its effects are off.',
      ] },
    ],
  },
  {
    id: 'faq', title: 'FAQ', words: 'questions help why problem',
    sections: [
      { id: 'leave', heading: 'Why did a resident leave?', text: [
        'They were unhappy when you last filed plans, so they got a notice and left at midnight Eastern. See [[residents#notices|notices]].',
      ] },
      { id: 'dry', heading: 'Why does a home say it has no water?', text: [
        'Either no line reaches it, or the water ran out of head on the way up. A home that gets less than it needs counts as having none. See [[building#water|water and lift]].',
      ] },
      { id: 'sign', heading: 'Why can I only sign one resident?', text: [
        'Each Daily allows one signing, even when several residents are approved. See [[daily#signing|signing]].',
      ] },
      { id: 'blocked', heading: 'Why can I not place a piece here?', text: [
        'The cell may be taken, the piece may have nothing under it, or it may face an amenity\'s entrance. The note \"Can\'t place\" says which.',
      ] },
      { id: 'saved', heading: 'Is my work saved?', text: [
        'Signed in, your Collection, Arcology and Daily results are kept on your account. Designs you save while signed out stay on this device, and you can add them to your account when you sign in.',
      ] },
    ],
  },
  SANTAS_LIST_PAGE,
];
