// Grid
export const CELL_MM = 25; // cell width
export const STORY_MM = 25; // story height
export const PLINTH_DIAMETER_CELLS = 12; // plinth width in cells
export const MAX_MODULE_STORIES = 4; // tallest single module
export const MAX_MODULES = 220; // performance cap

// Budget modes
export const BUDGET_HARD_CAP = 400; // most modules a structure may ever hold
export const BUDGET_CUSTOM_MIN = 10; // smallest custom module cap
export const BUDGET_CUSTOM_DEFAULT = 120; // custom cap when none is typed
export const FANTASY_GROW = [8, 30]; // fewest and most modules one fantasy Grow adds

// Grow here tool
export const GROW_ZONE_CELLS = { S: 2, M: 3, L: 4 }; // zone radius in cells per size stop
export const GROW_ZONE_DEFAULT = "M"; // size stop the slider starts on
export const GROW_ZONE_COLOR = 0xa8e6b8; // pastel green zone sphere
export const GROW_ZONE_OPACITY = 0.28; // zone sphere see-through share

// Collection showroom
export const SHOWROOM_IDLE_MS = 3000; // pause before the view eases home
export const SHOWROOM_EASE_MS = 900; // time to ease back to the default angle
export const SHOWROOM_SPIN = 1; // turn speed, one turn in about 60 s

// Opening structure
export const OPENING_UNIT_MIN = 12; // fewest opening modules
export const OPENING_UNIT_MAX = 30; // most opening modules

// Build animation
export const BUILD_MS_PER_MODULE = 350; // one module build time
export const BUILD_TOTAL_MS = 3600; // whole structure stagger span
export const BUILD_STAGGER_MAX_MS = 70; // longest gap between modules

// Stability
export const STABILITY_MARGIN = 1.5; // support inset in mm

// Printability, Bambu Lab A1 Mini
export const BED_MM = 180; // build volume edge
export const MAX_OVERHANG_DEG = 45; // steepest overhang from vertical
export const MAX_BRIDGE_MM = 20; // longest flat bridge
export const MIN_WALL_MM = 1.2; // thinnest wall
export const MIN_BED_CONTACT_MM2 = 60; // smallest flat base area

// Connectors
export const CONNECTOR_CLEARANCE_MM = 0.2; // gap between mating faces
export const CLEARANCE_MIN_MM = 0.05; // lowest clearance setting
export const CLEARANCE_MAX_MM = 0.5; // highest clearance setting
export const CLEARANCE_STEP_MM = 0.05; // clearance setting step
export const RAIL_OFFSET_MM = 6.25; // rail center from face center
export const RAIL_NECK_MM = 4; // dovetail width at face
export const RAIL_DEPTH_MM = 2.5; // dovetail depth
export const RAIL_FLANK_DEG = 30; // flank undercut angle
export const RAIL_LEAD_MM = 0.8; // rail end chamfer
export const PEG_SIZE_MM = 8; // peg square width
export const PEG_LENGTH_MM = 8; // peg length
export const SOCKET_CHAMFER_MM = 0.4; // socket mouth chamfer
export const SIDE_CLEAR_MM = 3; // setback for parts without rails
export const DOCK_LIP_MM = 1.6; // slot floor a bridge rail lands on
export const DOCK_HEAD_MM = [5, 8]; // bridge end block length and height
export const COUPON_DEPTH_MM = 16; // fit test block depth
export const COUPON_HEIGHT_MM = 12; // fit test block height
export const COUPON_SOCKET_BACK_MM = 6; // coupon socket center from the back

// Export plates
export const PLATE_GAP_MM = 4; // spacing between packed parts
export const PLATE_EDGE_MM = 3; // margin at plate edge

// Physics
export const PHYSICS_GRAVITY = 9.81; // gravity in cells per second squared
export const PHYSICS_FRICTION = 0.6; // contact friction
export const PHYSICS_STEP_S = 1 / 120; // simulation step
export const PHYSICS_CONTACT_HZ = 60; // contact stiffness, engine default 30
export const PHYSICS_SETTLE_S = 4; // test simulation length
export const PHYSICS_RUN_MAX_S = 30; // longest run in the browser
export const PHYSICS_MOVE_TOL_CELLS = 0.12; // drift counted as falling

// Camera
export const CAMERA_AZIMUTH_DEG = 35; // three quarter view yaw
export const CAMERA_ELEVATION_DEG = 28; // three quarter view pitch
export const CAMERA_FIT_PADDING = 1.18; // space around the model
export const CAMERA_RISE_RATE = 3.2; // target follow speed
export const CAMERA_ZOOM_MIN = 0.35; // furthest zoom factor
export const CAMERA_ZOOM_MAX = 9; // closest zoom factor

// Effects
export const SMOKE_PARTICLES_MAX = 160; // smoke particle cap
export const SMOKE_PER_EMITTER = 5; // smoke puffs alive per stack
export const STEAM_PER_EMITTER = 4; // steam wisps alive per vent
export const SMOKE_LIFE_S = [5, 8]; // smoke puff life range
export const STEAM_LIFE_S = [2, 3.4]; // steam wisp life range
export const SMOKE_RISE_MM = [22, 34]; // smoke rise over its life
export const STEAM_RISE_MM = [10, 16]; // steam rise over its life
export const SMOKE_DRIFT_MM = 9; // smoke sideways drift over its life
export const SMOKE_SIZE_MM = [2.5, 9]; // smoke puff size, born to faded
export const STEAM_SIZE_MM = [1.6, 5]; // steam wisp size, born to faded
export const SMOKE_ALPHA = 0.16; // smoke puff peak opacity
export const STEAM_ALPHA = 0.12; // steam wisp peak opacity
export const DRIPS_PER_FALL = 2; // droplets per falling sheet
export const DRIPS_MAX = 24; // droplet cap
export const DRIP_CYCLE_S = [2.5, 6]; // seconds between droplets, per droplet
export const DRIP_LIFE_S = 0.5; // droplet flight time
export const DRIP_SPEED_MM = 9; // droplet sideways speed, mm per second
export const DRIP_GRAVITY_MM = 60; // droplet fall, mm per second squared
export const DRIP_SIZE_MM = 0.7; // droplet size
export const DRIP_ALPHA = 0.5; // droplet opacity
export const PARTICLE_LIGHT_SHARE = 0.4; // share of particles kept on the light preset
// Ladder weather particles (Run E2): sparse, small, never over the puzzle; kind fall, glint or drip
// count: points; size: mm; fall: mm per second; wind: sideways mm per second; sway: mm; alpha; color; dim: night shade share
// rim: soft outline colour, so white flakes show on a light backdrop; streak: how long a flake smears along its path
export const WEATHER_PARTICLES = {
  lightsnow: { kind: 'fall', count: 130, size: 3.6, fall: 6, wind: 1.5, sway: 8, alpha: 0.95, color: 0xffffff, rim: 0x8fa9bd },
  snowstorm: { kind: 'fall', count: 620, size: 2.5, fall: 46, wind: 40, sway: 4, alpha: 0.9, color: 0xffffff, rim: 0x7f96aa, streak: 2.4 },
  coldsnap: { kind: 'glint', count: 90, size: 2.6, fall: 0, wind: 0, sway: 0, alpha: 0.95, color: 0xffffff, rim: 0x6fa7cf },
  longnight: { kind: 'fall', count: 60, size: 2, fall: 6, wind: 1, sway: 4, alpha: 0.7, color: 0xf4f8ff, rim: 0x9fb4d8, dim: 0.16 },
  blizzard: { kind: 'fall', count: 560, size: 2.2, fall: 9, wind: 130, sway: 6, alpha: 0.75, color: 0xffffff, rim: 0xa9b9c6, streak: 5 },
  thaw: { kind: 'drip', count: 90, size: 1.9, fall: 0, wind: 0, sway: 0, alpha: 0.85, color: 0xd8eef9, rim: 0x4f86a8, streak: 2.6 },
  snowmachine: { kind: 'fall', count: 110, size: 2, fall: 7, wind: 1.5, sway: 5, alpha: 0.65, color: 0xffffff, rim: 0x9fb2c2 }, // a snowy Arcology (Run E4)
}; // draft
export const DRIP_FALL_MM = 150; // thaw drip gravity, mm per second squared
export const DRIP_WAIT_S = [2.2, 5.5]; // seconds between drips at one spot
// Weather looks (Run FL2). light: as a time of day row; frost: roof edges; lines: rime on pipes and wires; panels: solar panels snow over; wet: puddles and sheen
// haze: colour and strength at the top and the far side; candle: glow of unpowered windows; warmth: heat ranges glow; night: locks the clock; spot: light on the special
export const WEATHER_LOOKS = {
  lightsnow: { light: [0xf6f8ff, 2.3, [-0.45, -0.62, 0.92], 0xf2f7ff, 0xc9d2da, 1.4], frost: 0.65 },
  snowstorm: { light: [0xdfe8f2, 1.5, [-0.45, -0.62, 0.92], 0xdbe6f1, 0xa9b6c2, 1.45], frost: 0.85, panels: true, haze: { color: 0xc3ced8, amount: [0.22, 0.18] } },
  coldsnap: { light: [0xc3dcff, 2.2, [-0.45, -0.62, 0.92], 0xa9cdf5, 0x7f9bc0, 1.35], frost: 1, lines: 0.9 },
  longnight: { night: true, moon: [0xa3b8ec, 0.95, [-0.5, -0.6, 0.85], 0x8fa3d6, 0x3d465e, 1.15], candle: 0.4, warmth: 0.32 }, // moon: brighter than plain night, so the floor reads
  blizzard: { light: [0xe6edf3, 1.2, [-0.45, -0.62, 0.92], 0xe3eaf0, 0xb4bfc9, 1.6], frost: 0.9, haze: { color: 0xd3dbe2, amount: [0.7, 0.62] } },
  thaw: { light: [0xfff0d8, 2.4, [-0.62, -0.45, 0.7], 0xdfeefa, 0xb4bfb8, 1.3], wet: 1 },
  special: { light: [0xfff4e4, 1.7, [-0.45, -0.62, 0.92], 0xf0ece6, 0xb9b5ae, 1.1], spot: { color: 0xffc98a, beam: 0.3, reach: 0.55 } },
}; // draft
export const WEATHER_LOOK_SLOTS = 12; // most heat sources and clear panels the look tells the shader about
export const WEATHER_BOX = { reach: 1.15, stories: 9 }; // particle box: plinth radius share and height in stories
export const WEATHER_GLINT_S = 2.6; // frost glint twinkle period, seconds
export const TURBINE_RPM = 22; // rotor speed
export const TARP_SWAY_MM = 0.5; // tarp sway size

// Time of day, visual only
export const TIMES = ["day", "dusk", "night"]; // slider stops, left to right
// Per time: key colour, key strength, key direction, sky colour, ground colour, fill strength
export const DUSK_LIGHT = [
  0xffa25e,
  2.3,
  [-0.9, -0.32, 0.26],
  0x7f93c4,
  0x6b5448,
  0.95,
];
export const NIGHT_LIGHT = [
  0x8ea6dc,
  0.42,
  [0.35, -0.55, 0.75],
  0x26314f,
  0x15171d,
  0.42,
];
export const WINDOW_GLOW = { day: 0, dusk: 0.55, night: 1 }; // window and lamp glow strength by time
export const WINDOW_LIT_SHARE = 1; // share of windows lit at full power
export const WINDOW_DAY_GLOW = 0.12; // faint warm window tint in daylight, share of the night glow
export const WINDOW_WARM = [
  [1, 0.72, 0.4],
  [1, 0.84, 0.58],
]; // window glow colour range, linear
export const WINDOW_GLOW_STRENGTH = 1.6; // window emissive strength at night
export const SIGN_GLOW_STRENGTH = 0.55; // amenity sign glow, share of its colour
export const LAMP_GLOW_STRENGTH = 2.4; // lamp bulb emissive strength at night
export const TRAIT_LAMP_SHARE = 1; // a trait lamp's bulb and pool, share of a lamp post's
export const TRAIT_POINT_SHARE = 0.65; // real light of a trait lamp, share of a lamp post's
export const BALCONY_POINT_SHARE = { hang: 0.55, post: 0.75, down: 0.6 }; // the same for a balcony's light, by fixture
export const FESTIVE_DAY_GLOW = 0.4; // the plaza tree's lights in daylight, share of night
export const FESTIVE_GLOW_STRENGTH = 1.5; // their emissive strength at night
export const LAMP_DAY_GLOW = 0.5; // lamp bulb glow share in daylight
export const LAMP_WARM = [1, 0.74, 0.28]; // powered lamp and beacon glow colour, linear
export const LAMP_OFF_SHADE = 0.32; // unpowered lamp head brightness, share of its colour
export const FLICKER_SHARE = 0.5; // power share under which lit windows flicker
export const FLICKER_PERIOD_S = [1.6, 4.5]; // seconds between flicker dips, per window
export const FLICKER_OFF_SHARE = 0.14; // share of each period a window is out
export const BEACON_PERIOD_S = 1.8; // beacon blink cycle
export const BEACON_ON_SHARE = 0.35; // share of the cycle a beacon is lit
export const POOL_RADIUS_MM = 26; // lamp light pool radius on the ground
export const POOL_STRENGTH = { day: 0, dusk: 0.35, night: 0.8 }; // light pool opacity by time
export const NIGHT_POINT_LIGHTS = 4; // real point lights at the brightest lamp clusters
export const POINT_LIGHT_STRENGTH = 900; // point light intensity at night
export const POINT_LIGHT_REACH_MM = 110; // point light distance
export const POINT_CLUSTER_MM = 60; // lamps within this join one cluster

// Lights from power and light pieces
export const LIGHT_DEMAND = {
  lamppost: 0.25,
  floodlight: 0.25,
  beacon: 0.25,
  stringlights: 0.25,
}; // power per light
export const LIGHT_RADIUS_CELLS = {
  lamppost: 2,
  floodlight: 3.5,
  stringlights: 1.5,
}; // outdoor light reach in cells
export const STRING_LIGHTS_MAX = 4; // most string light runs per structure
export const STRING_LIGHTS_CHANCE = 0.4; // chance a free line hook starts a run
export const STRING_LIGHTS_SAG = [0.06, 0.12]; // string light sag, share of the span
export const STRING_BULB_GAP_MM = 3; // spacing of bulbs along a run
export const STRING_BULB_MM = 0.55; // bulb radius

// Side drawers

// Toggles
export const LIGHT_CORES_MAX = 4; // cores at or under this: light preset
export const LIGHT_MEMORY_GB_MAX = 4; // memory at or under this: light preset

// Stream on the plinth
export const STREAM_CHANCE = 0.35; // share of seeds with a stream
export const STREAM_LENGTH = [6, 12]; // stream length range in cells, from the rim upstream
export const STREAM_CHANNEL_MM = 14; // stream channel width
export const STREAM_SINK_MM = 3.4; // stream water surface under the deck

// Analysis
export const EXPOSURE_REACH_CELLS = 4; // free cells counted in front of a face

// Strings: physical ports
export const PORT_RAY_OUT_MM = 14; // probe starts this far outside the cell edge
export const PORT_RAY_IN_MM = 13; // probe reaches this far inside the cell edge
export const PORT_RAY_STEP_MM = 0.25; // probe step before refining
export const PORT_TRIES = 8; // seeded spots tried per port
export const PORT_FRONT_MM = 2; // space a port needs in front of it
export const EXTRA_PORT_SHARES = [0.6, 0.3, 0.1]; // base set, one extra, one extra of each
export const EXTRA_POWER_SHARE = 0.5; // chance a single extra port is power, else water
export const PASS_THROUGH_SHARE = 0.25; // share of pass-through candidates that get one
export const PASS_POWER_SHARE = 0.5; // chance a pass-through carries power, else water
export const PORT_FALLBACK_TRIES = 48; // wider tries when a needed port type is missing
export const PORT_FALLBACK_ALONG = [0.1, 0.9]; // spot along a cell edge for fallback tries, share

// Strings: water
export const WATER_QUARTERS = 4; // units are counted in quarters inside the solver
export const WATER_STEP = 0.5; // water and power split between branches in steps of this
export const GRAVITY_HEAD = 3; // head of gravity water, which cannot climb
export const HEAD_PER_CELL = 1; // head spent per cell of level pipe
export const HEAD_PER_STORY_UP = 2; // head spent per story of rise; falling is free
// Water rows: own supply in units (only wells and rain make water), head (null is gravity), throughput (null is none)
export const WATER_SOURCES = {
  rain: [1, null, null],
  spring: [0, null, null],
  tank: [0, null, null],
  roof: [0, null, null],
  pumptank: [0, 8, 6],
  smallpump: [0, 9, 6],
  plantpump: [0, 9, 6],
  pumproom: [0, 20, 12],
  well: [3, 6, 3],
};
export const SOURCE_FAMILIES = {
  raincatcher: "rain",
}; // families that are gravity sources
export const STORE_FAMILIES = {
  spring: "spring",
  tank: "tank",
}; // families that pass water on and make none
export const WATER_SOURCE_FAMILIES = ["well", "raincatcher"]; // the only modules that make water; the Arcology Core too
export const PUMP_KINDS = {
  pumptank: "pumptank",
  smallpump: "smallpump",
  plant: "plantpump",
  pumproom: "pumproom",
  well: "well",
}; // family to pump row
export const DEMAND_PER_CELL = {
  farm: 0.5,
  planter: 0.5,
  greenhouse: 0.5,
  planted: 0.5,
}; // crop beds, units per footprint cell
export const DEMAND_PER_MODULE = {
  housing: 0.25,
  studio: 0.25,
  penthouse: 0.25,
  shacks: 0.25,
  flared: 0.25,
  garden: 0.5,
}; // homes and pools, units per module
export const HUB_INPUTS = 2; // most pipes into one pump or main
export const BASIN_INPUTS = 2; // most pipes into one consumer
export const TRICKLE_ON = false; // surplus falls to lower basins as drawn sheets

// Strings: geometry
export const PIPE_MAX_MM = 8 * 25; // longest pipe, port to port
export const PIPE_RADIUS_MM = 0.85; // pipe radius
export const PIPE_GAP_MM = 0.5; // gap between a pipe and the surface it follows
export const PIPE_CROSS_MAX_MM = 3 * 25; // longest free span across a gap between masses
export const PIPE_CROSS_FACING = 0.5; // a gap span leaves and meets each wall at least this square on
export const BODY_MIN_MM = 8; // solids thinner than this in plan are protrusions pipes may pass
export const STRING_CLEAR_MM = 0.3; // strings keep this far from collider boxes
export const WIRE_MAX_MM = 6 * 25; // longest power wire, port to port
export const LINE_MAX_MM = 3 * 25; // longest plain line, port to port
export const WIRE_SAG = [0.05, 0.13]; // wire sag at mid span, share of the span
export const LINE_SAG = [0.03, 0.08]; // plain line sag at mid span, share of the span
export const CURVE_STEPS = 10; // straight pieces per hanging string
export const CURVE_LIGHT_STEPS = 4; // pieces per hanging string on weak devices
export const WIRE_OUT_MM = 1.2; // cable ends this far off the bracket

// Ports: stems out past the wall
export const PORT_PAST_MM = 1; // stem ends this far past the outer wall face
export const PORT_STEM_MAX_MM = 25; // longest stem of a hand-made port, deep in a recess
export const PORT_STEM_SLACK_MM = 0.5; // a placed stem may end this much further past its wall
export const PORT_SIDE_SLACK_MM = 0.5; // body boxes this close beside a port count
export const PORT_END_SNAP_MM = 0.05; // a line end this close to a port moves to its stem tip
export const PORT_STEM_MM = 1.3; // port stem radius
export const PORT_SKIN_MM = 2.4; // widest skin on a stem end, shown size
export const PORT_SKIN_DEPTH_MM = 0.6; // skin thickness past the stem end
export const PORT_SEAT_MM = 0.8; // solid wall must lie this close under a stem foot
export const PORT_SEAT_RIM_MM = 0.1; // solid wall kept round a stem foot

// Strings: lines drawn by hand
export const WIRE_BUDGET_CELLS = 8; // wire length from the last source or relay, cells
export const WIRE_BENDS = 4; // most pivots on one wire
export const LINE_BUDGET_CELLS = 3; // plain line length, cells
export const LINE_BENDS = 2; // most pivots on one plain line
export const PIPE_LENGTH_CELLS = 12; // longest pipe, cells
export const PIPE_BENDS = 6; // most pivots on one pipe
export const WIRE_CUT_MM = 2.5; // a wire may graze a body up to this deep
export const PIPE_CUT_MM = 0.6; // a pipe may graze a body up to this deep
export const PIPE_SURFACE_MM = 3.5; // a pipe run keeps within this of a surface
export const PIPE_HOP_SAG = 0.015; // sag of a pipe hop at mid span, share of the span
export const DRAW_SAMPLE_MM = 0.5; // sample spacing along a drawn segment
export const PIVOT_OFF_MM = 1.2; // ghost pivot sits this far off the surface
export const WIRE_PIVOT_OFF_MM = 0.5; // a hand-drawn wire pivot sits this close to the surface
export const AXIS_TOL_MM = 0.05; // a pipe run may drift this far off its axis
export const TILT_SLOPE = 0.3; // rise over run past this tints a pipe as up or down
export const SURFACE_STEP_MM = 0.5; // ring spacing when seeking the real wall near a point
export const DRAWABLE_MM = PIVOT_OFF_MM + PIPE_SURFACE_MM; // a pivot a hand could place sits this close to a wall
export const CORNER_SNAP_MM = 1.5; // a pivot this close to a wall edge wraps it
export const CORNER_PROBE_MM = 0.6; // depth under the face where the edge is sought
export const CORNER_STEP_MM = 0.25; // search step toward a wall edge
export const CORNER_NORMAL_MIN = 0.9; // faces this square to an axis can wrap
export const CORNER_STUB_MM = 6; // preview stub drawn round the corner
export const PASS_LOW_MM = 3.2; // parts this low or lower never block a line
export const PASS_SLAB_MM = 3.5; // slabs this thin a line passes through, with a collar
export const PASS_SLAB_SPAN_MM = 8; // a slab spans at least this in plan
export const BODY_TALL_MM = 12.5; // parts this tall make up the main body
export const COLLAR_END_MM = 1.5; // no collar this close to a pipe end
export const GRATE_FINENESS = 2; // service floor grates: bars per direction, times the plain count; bars thin to match
export const SERVICE_PASS_BENDS = 1; // bends a line pays to go through a service wall or floor
export const SERVICE_NEAR_CELLS = 5; // openings this close to a line being drawn light up, cells
export const PASS_PROTRUDE_MM = 4; // parts sticking out less than this past the body never block a line
export const PORT_TIP_NEAR_MM = 2; // a pivot or pipe point this close to a port's stem counts as on a surface
export const PIPE_AXIS_SNAP = 0.2; // drawn pipe snaps straight this close, length share

// Strings: pair caps, counted both ways between the same two ports
export const MAX_WIRES_PER_PAIR = 2; // most power wires between two ports
export const MAX_PIPES_PER_PAIR = 1; // most pipes between two ports
export const MAX_LINES_PER_PAIR = 1; // most plain lines between two ports

// Strings: power
export const POWER_ROOMS = ["powerroom"]; // families wires fan out from

// Strings: plain lines and decor
export const LINE_RISE_MM = 0.6 * 25; // most height difference along a clothesline
export const CLOTHESLINES_MAX = 36; // most clotheslines per structure
export const LAUNDRY_GAP_MM = [2.6, 5.5]; // spacing of laundry along a line
export const LAUNDRY_CHANCE = 0.7; // chance a spot on the line has laundry
export const LAUNDRY_SIZE_MM = [
  [1.4, 3],
  [1.8, 3.6],
]; // laundry width range, drop range
export const LAUNDRY_COLORS = [
  0xe4ded0, 0x9b3d3d, 0x3d5e8a, 0xd9b44a, 0x6f8f5e, 0xc4c4c4, 0xb86040,
]; // washing colors
export const TARP_REACH_MM = 2.3 * 25; // longest tarp edge
export const TARP_RISE_MM = 25; // most height difference between tarp corners
export const TARP_MIN_AREA_MM2 = 60; // smallest tarp in plan
export const TARPS_MAX = 6; // most tarps per structure
export const TARP_COLORS = [0xb5694a, 0xc9a23f, 0x5f9c95]; // terracotta, mustard, faded teal

// Power: units, reach and throughput
// Power sources: supply in units, reach in cells
// Turbine and solar rows: generator guess and reach
export const POWER_SUPPLY = {
  turbine: [2, 6],
  solar: [1, 6],
  generator: [6, 8],
  wheel: [3, 6],
  wheelup: [0, 6],
};
export const FIRST_FLOOR = 1; // the floor resting on the plinth
// Supply by floor, [floor, units], interpolated
export const TURBINE_FLOOR_SUPPLY = [
  [1, 1],
  [2, 1.5],
  [3, 2],
  [5, 2.5],
  [7, 3],
];
export const SOLAR_FLOOR_SUPPLY = [
  [1, 0.5],
  [2, 0.5],
  [3, 1],
  [4, 1],
  [6, 1.5],
];
export const FLOOR_SUPPLY_STEP = 0.5; // floor supply rounded down to this
export const WHEEL_PER_UNIT = 1; // elevated wheel power per unit of gravity water through it
export const WHEEL_UP_CAP = 3; // most power one elevated wheel makes
// Power relays: reach in cells, throughput in units
export const POWER_RELAYS = { powerroom: [12, 8], junction: [6, 3] };
// Power demand per module
export const POWER_DEMAND = {
  housing: 0.5,
  studio: 0.5,
  penthouse: 0.5,
  shacks: 0.5,
  flared: 0.5,
  smokestack: 1,
  chimney: 1,
  cooling: 1,
  tankfarm: 1,
  smallpump: 0.5,
  pumptank: 0.5,
  plantpump: 0.5,
  pumproom: 1,
  well: 0.5,
  hall: 0.5,
  shop: 0.5,
};
export const POWER_FANOUT = [1, 3]; // children a source or relay feeds, seeded
export const POWER_CHILD_FANOUT = [0, 3]; // children a fed consumer passes power on to, seeded
export const MAX_CHAIN_LINKS = 2; // most one-in-one-out links in a row
export const REJOIN_CHANCE = 0.25; // share of branch ends that rejoin a relay higher up
export const POWER_SHORT_REACH = 4; // cells past the reach searched to report a shortfall
export const POWER_JITTER = 0.15; // seeded cells added to a link cost, for variety
export const POWER_OVERBOOK = 1.5; // a tree wires up to this many times its supply; the rest report source empty

// Wires: routing and hang
export const WIRE_SPAN_MAX_MM = 5 * 25; // longest free span between brackets
export const WIRE_SPAN_FACING = 0.1; // a span leaves and meets each bracket at least this square on
export const WIRE_SLACK = [0.015, 0.045]; // extra cable over the route length, share
export const WIRE_CABLES = [1, 3]; // cables strung on one link; the pair cap trims the rest
export const WIRE_BUNDLE_MM = 0.9; // spacing of cables sharing a conduit
export const WIRE_SAMPLE_MM = 1.5; // sample spacing along a conduit check
export const CATENARY_STEPS = 16; // straight pieces per free span

// Residents: rolls and want, hate and dream parameters
export const RESIDENT_WANTS = [1, 4]; // wants per resident
export const RESIDENT_HATES = [0, 2]; // hates per resident
export const RESIDENT_DREAM_CHANCE = 0.5; // share of residents with a dream
export const RESIDENT_ROLL_TRIES = 40; // draws tried before a roll gives up on a slot
export const HIGH_FLOOR = [3, 5]; // high up: home on this floor or higher
export const LOW_FLOOR = [1, 2]; // low down: home on this floor or lower
export const HEIGHTS_FLOOR = [3, 4]; // hates heights: home above this floor
export const INDUSTRY_CELLS = [2, 3]; // away from or near industry: within this many cells
export const DISPOSAL_CELLS = [2, 3]; // near disposal: within this many cells
export const AMENITY_STEPS = [6, 12]; // near an amenity: walking steps
export const LONG_WALK_STEPS = [8, 14]; // long walk: more steps than this to the plinth
export const WALKING_ENABLED = false; // walking traits, drawer and layer; off for now
export const AMENITY_NEAR_CELLS = 4; // near an amenity: straight-line cells while walking is off
export const CROWDING_HOMES = [2, 3]; // crowding: more adjacent homes than this
export const TALL_FLOORS = [4, 6]; // dream: building with at least this many floors
export const EXTRA_SUPPLY = 0.5; // extra water or power: units above the home's demand
export const OUTWARD_REACH_CELLS = 4; // a side face looks out when this many cells are free
export const NOISY_FAMILIES = ["generator", "powerroom", "pumproom"]; // noise when adjacent
export const BRIDGE_FAMILIES = ["walkway", "bridge", "gantry"]; // join masses, never part of one
export const OPEN_TOP_FAMILIES = ['balcony', 'terrace', 'patio', 'garden', 'vent', 'skylight', 'antenna', 'planter', 'smokestack', 'pipes', 'cooling', 'farm', 'market', 'planted', 'smallpump', 'powerroom', 'spring', 'raincatcher', 'well', 'shrine', 'playground', 'teahouse', 'lookout', 'lamppost', 'floodlight']; // measured: no full wall and nothing stacks, so a bridge arch may carry them
export const OPEN_TOP_BASICS = ['farm', 'plot', 'hydro', 'hydrofull', 'pump', 'relay', 'scrapsolar', 'scrapwater', 'scraplamp']; // Arcology basic bodies measured open the same way
export const RESIDENT_RECORD_VERSION = 1; // resident record format
export const RESIDENT_RARITIES = ["common", "rare", "landmark", "exotic"]; // resident rarity tiers; only the server grants above common
export const RARITY_COLOURS = { common: "#7f7d78", rare: "#3d6fd1", landmark: "#b97a0c", exotic: "#c4513a" }; // concrete grey, blueprint blue, deep marigold, brick red; 3:1 on paper and dark
export const TIER_COLOURS = { 1: "#7aa04a", 2: "#3e9488", 3: "#8a6a4a", 4: "#a24d84", 5: "#5b4fa8" }; // crop tiers: leaf green, teal, soil brown, plum, violet; kept apart from the rarity colours
export const DEFAULT_RESIDENT_SOURCE = "daily"; // source of residents saved before the field
export const DEFAULT_RESIDENT_COLLECTED = Date.UTC(2026, 10, 30, 6, 41); // collected time before the field: Nov 30 2026 01:41 Eastern
export const DEFAULT_RESIDENT_RARITY = "common"; // rarity when none is stored
export const RESIDENT_TAG_MAX = 40; // longest event, source or held item id
export const HAPPY_SEGMENTS = 5; // happiness meter segments
export const HAPPY_HATE_COST = 0.25; // meter share lost per triggered hate
export const HAPPY_DREAM_GAIN = 0.2; // meter share gained by a met dream
export const HAPPY_SCORE_START = 5; // Arcology happiness score with nothing missing (Run M6)
export const HAPPY_SCORE_WANT = 1; // points each unmet want takes off
export const HAPPY_SCORE_HATE = 1; // points each triggered hate takes off, once per hate
export const HAPPY_SCORE_FILED_MAX = 50; // largest score a filing may claim, only to refuse a made-up one (Run FL2, was 10)
export const HAPPY_BONUS_PIPS = 3; // gold meter pips above the starting score

// Resident figures: architectural scale people
export const FIGURE_HEIGHT_M = [1.55, 1.9]; // seeded standing height range
export const FIGURE_STORY_M = 3; // a story in real metres, sets the figure scale
export const FIGURE_ACCENTS = [
  0xc8553d, 0x2a7ab0, 0xd9a400, 0x3f8f5a, 0x8e5aa8, 0xd97a2b, 0x2f9e9e,
  0xb8486e,
]; // one seeded accent each
export const FIGURE_BODY_COLOR = 0xeeebe3; // matte off-white
export const FIGURE_DARK_COLOR = 0x5d5a55; // hair and small dark parts
export const AVATAR_GREY = 0x9b9994; // default avatar peg body
export const AVATAR_HEIGHT_M = 1.7; // default avatar height, the middle step
export const FIGURE_BOTTOMS = [
  0x3b4250, 0x6b5a48, 0x4f5d4a, 0x7a7266, 0x2f3a4a, 0x8a6f5a, 0x5a4a5e,
  0xa39a8a,
]; // lower body colours
export const FIGURE_ITEM_COLORS = [
  0xc8553d, 0x2a7ab0, 0xd9a400, 0x3f8f5a, 0x8e5aa8, 0x2f9e9e, 0x6b5a48,
  0x3b4250,
]; // hats, bags and props
export const FIGURE_PATTERN_COLORS = [0xf3efe6, 0x2e2d2b, 0xe7c36a]; // stripe and dot colours
export const FIGURE_PATTERN_SHARE = 0.4; // share of residents with a patterned body
export const FIGURE_FEATURE_NONE_SHARE = 0.15; // share with no head feature
export const FIGURE_FEATURE_WEIGHTS = {
  glasses: 0.45,
  sunglasses: 0.45,
  cap: 1,
  beanie: 1,
  bun: 1,
  ponytail: 1,
  headphones: 1,
}; // head feature odds, glasses rarer
export const FIGURE_ACCESSORY_NONE_SHARE = 0.15; // share with no accessory
export const PIN_RISE_MM = 9; // pin height above a home's top
export const PIN_SPREAD_MM = 6; // gap between pins on one home
export const FIGURE_STAND_OUT_MM = 1.5; // figure stands this far out of its wall

// Puzzle points, fixed and never puzzle dependent
export const POINTS = {
  needMet: 10, // a need met
  needMissed: -15, // a need not met
  wantMet: 8, // a want met
  wantMissed: -4, // a want not met
  hateTriggered: -8, // a hate triggered
  dreamMet: 6, // a dream met
  dreamMissed: 0, // a dream missed
  happy: 20, // every want met, no hate, dream met if any
  unusedPiece: 2, // each tray piece left unused
  unusedCap: 10, // most points from unused pieces
  demolition: -3, // each site piece returned to the tray, placed back or not
  siteMove: -1, // each site piece moved or turned, even back to its spot
  festivePiece: -4, // draft: placing the optional milk or cookies piece in a Daily (Frost Line)
  specialRunning: 10, // draft: a Frost Line special module at Running
  specialFull: 25, // draft: a Frost Line special module at Full, in place of Running's points
};

// Puzzles: content rules, site split, tray, par search
// UI scale
export const UI_REF_HEIGHT = 1000; // window height where the UI is full size
export const UI_MIN_SCALE = 0.68; // smallest UI scale, on short windows (0.78 until Run F3: 1366x768 at 125% fell 112 px short)

// Loading card: share of the bar per stage
export const LOAD_WEIGHTS = { puzzle: 0.5, structure: 0.3, shaders: 0.2 };

export const PUZZLE_FORMAT_VERSION = 1; // puzzle file format
export const DAILY_NEED_SHARE_AFTER = '2026-12-15'; // Dailies dated after this judge basic needs without extra wants
export const DAILY_POWER_FIX_AFTER = '2026-12-16'; // Dailies up to this date keep power passing along chains
export const DAILY_POWER_SUM_AFTER = '2026-12-25'; // Dailies up to this date link one drawn wire per powered piece
export const DAILY_CABLE_CLUTTER_AFTER = '2026-12-22'; // Dailies dated after this judge Cable clutter by wires nearby, not a wire on the home
export const DAILY_BRIDGE_TOPS_AFTER = '2026-12-30'; // Dailies dated after this count bridge cells resting on a tower as part of it
export const DAILY_TOWERS_AFTER = '2026-12-31'; // Dailies dated after this count a piece in every tower that holds it up
export const DAILY_NEAR_RULES_AFTER = '2026-12-27'; // Dailies dated after this use the Run FL1 rules: Cable clutter within 1 cell, glare only near level, nothing on a penthouse
// Old floor rule (lowest floor) for the accounts in Worker setting OLD_FLOOR_ACCOUNTS
export const OLD_FLOOR_SETTING = 'OLD_FLOOR_ACCOUNTS'; // Worker setting: player ids, comma separated
export const OLD_FLOOR_UNTIL = '2026-12-28'; // from this Daily on, every account uses the new floor rule
// Frost Line (Winter 26), the first event: off for everyone until the Worker setting opens it
export const FROST_LINE_START = '2026-12-29'; // the event's first day (Eastern); the one date to change, every other event date follows it
export const FROST_LINE_DAYS = { live: 37, grace: 7 }; // draft: live days, one rung each, then days to finish things
const daysAfter = (date, days) => new Date(Date.parse(`${date}T12:00:00Z`) + days * 86400000).toISOString().slice(0, 10);
export const FROST_LINE = { id: 'frostline', start: FROST_LINE_START, end: daysAfter(FROST_LINE_START, FROST_LINE_DAYS.live - 1), grace: daysAfter(FROST_LINE_START, FROST_LINE_DAYS.live - 1 + FROST_LINE_DAYS.grace), edition: 'winter26' }; // first day, last live day, last grace day
export const FROST_LINE_SETTING = 'FROST_LINE'; // Worker setting: 'on', or 'auto' to open by itself on the start day; unset or anything else is off
export const FROST_PREVIEW_SETTING = 'FROST_LINE_PREVIEW'; // Worker setting: player ids the event is open for before it starts
export const FROST_LINE_ON = 'on'; // the setting value that means on
export const FROST_LINE_AUTO = 'auto'; // the setting value that waits for the start day; MAKEOVER_BADGE closes on it
export const CORE_SKINS = { frostline: { event: 'frostline' } }; // Arcology Core skins by id, each kept for good once given
// New Year 2027: one code, a reveller, a stall skin and a badge; nothing else opens or closes with it
export const NEW_YEAR = { id: 'newyear27', edition: 'newyear27', code: 'HNY2027', badge: 'new-year-27', skin: 'newyear27', skins: ['newyear27', 'newyear'], lastDay: '2027-01-05' }; // event id, card edition, draft code, badge id, built-in stall look, stall skins it gives, last Eastern day of the code
export const PROMO_BADGES = [NEW_YEAR.badge]; // badges a code may give
export const STALL_SKINS = { newyear27: { event: NEW_YEAR.id, family: 'market' }, newyear: { event: NEW_YEAR.id, family: 'market' } }; // market stall looks by id, drawn only: built into a piece (es) or worn as a skin (ek)
export const FROST_TEST_HASH = '#winter26-test'; // the one route to the event test page, linked from nowhere
export const DESK_ITEMS = ['ladder', 'badge', 'gifts', 'exchange', 'contact', 'tin']; // things on the Frost Line desk, wrapped until first opened (Run FL2)
export const deskSetting = (id) => `desk.${id}`; // account setting that keeps an item unwrapped
// Frost Line Ladder (Run E2): weather cards, rung pool, unlocks and snowflakes
export const WEATHER_CARDS = ['lightsnow', 'snowstorm', 'coldsnap', 'longnight', 'blizzard', 'thaw']; // cards the rung pool uses, in pool order
export const WEATHER_LATER = []; // slots kept for later cards; Special build came in Run E3
export const WEATHER_RULES = {
  lightsnow: { mark: 'warm', markShare: 0.34, coldWater: 0.5 }, // a third of residents want warmth; wells and rain catchers make half unless warm
  snowstorm: { coldSolar: 0, wind: 1.5 }, // solar makes nothing unless warm; turbines make half again
  coldsnap: { freeze: true }, // a drawn water line carries nothing unless an end or a bend point is warm
  longnight: { solar: 0.5, mark: 'lit', markShare: 0.34 }, // solar makes half; a third of residents want a lit home
  blizzard: { all: { kind: 'want', id: 'sheltered' }, above: 3, shelter: 1 }, // homes reaching above floor 3 need warmth or a snow fence within 1 cell
  thaw: { rain: 2, all: { kind: 'hate', id: 'flood' }, floor: 1 }, // rain catchers make double; a home on floor 1 floods
  special: {}, // Special build (Run E3): no weather rule, the rung is built around one special module
}; // draft numbers
export const WEATHER_TRAY = { lightsnow: ['hearth'], snowstorm: ['hearth'], coldsnap: ['hearth', 'chimneystack'], longnight: ['stringlights'], blizzard: ['hearth', 'snowfence'], thaw: [] }; // draft: festive pieces each card adds to the tray
export const WEATHER_ROUND = 0.25; // weather-scaled supply rounded down to this
export const LADDER = { event: 'frostline', folder: 'frostline', index: 'ladder', spare: 5, salt: 'frostline-rung', testAccount: 0 }; // rung files under puzzles/, index file name, spare rungs past one a day, seed prefix, the test page's account
export const LADDER_ROW = { residents: 5, hates: [1, 2], dream: 0.6, shareRow: 5, rarityWeek: 5 }; // draft: rung size (a Daily has at most 4), par share and rarity as a Saturday
export const BRIDGE_REST = { family: 'pier', fp: '1x1', h: 2 }; // draft: free pier a bridge end rests on, for bridge dreams (Run FL1)
export const BRIDGE_REST_AFTER = '2026-12-27'; // Dailies after this day get the pier
export const RUNG_RESIDENTS = [[4, 1], [5, 3], [6, 3], [7, 1.5], [8, 1]]; // draft: rung size and its weight, most rungs 5 or 6 (Run FL1)
export const LADDER_FESTIVE_SHARE = [0.4, 1]; // draft: share of a rung's residents who are festive (at least one)
export const SPECIAL_RUNG = { residents: 8, rerolls: 12, tries: 160, reach: 3, floors: 4, after: 7, needs: 3 }; // draft: special build rungs: most residents, seeds tried, placement tries per piece, companion reach in cells, highest z tried, days after the start one may open, ordinary rungs to finish first
export const SNOWFLAKE_STEPS = [[150, 4], [125, 3], [100, 2]]; // percent of the shown par and the snowflakes it pays, best first
export const RUNG_PAR_SHARE = 0.9; // draft: a rung's par as a share of the solver's best (Run FL2)
export const LADDER_SEED_CHANCE = 0.35; // draft: chance a rung brings a winter seed packet at par, scaled by par like a Delivery
export const LADDER_SEED_TIERS = { 1: 0.65, 2: 0.25, 3: 0.08, 4: 0.02 }; // draft: odds of each winter seed tier: Common, Rare, Top, Legend
export const OLD_LOW_ALL_FROM = '2026-12-25'; // from this Daily, old-rule Floor N or lower needs every floor of the home (Run M10A)
export const CABLE_CLUTTER_CELLS = 1; // draft: Cable clutter counts wires within this many cells of the home (Run FL1, was 2)
export const PENTHOUSE_TOP_FAMILIES = ['raincatcher', 'solar']; // the only families that may sit on a penthouse, every tier (Run FL1)
export const GLARE_LEVELS = 1; // draft: glare reaches homes this many floors above or below the light, never its own column (Run FL1)
export const CABLE_CLUTTER_OLD_CELLS = 2; // Cable clutter reach of Dailies up to DAILY_NEAR_RULES_AFTER
export const CABLE_CLUTTER_WEIGHT = 0.5; // draft: roll weight of the Cable clutter hate; other hates weigh 1
export const CABLE_CLUTTER_RENT = 2; // draft: extra Bricks of rent while a housed resident's Cable clutter hate stays clear (Arcology only)
export const CABLE_CLUTTER_MIN = 2; // Cable clutter triggers at this many wires nearby
export const FESTIVE_SUPPLY_FROM = '2026-12-31'; // first Daily whose milk or cookies must be fully supplied for their roll (Run P1)
export const DAILY_GLARE_SIGHT_AFTER = '2026-12-20'; // Dailies dated after this let a solid piece screen a floodlight's glare
export const DAILY_WHOLE_UNITS_AFTER = '2026-12-16'; // Dailies after this date show water and power in whole units
export const PUZZLE_UNIT_SCALE = { water: 4, power: 2 }; // shown puzzle units per solver unit: a housing unit needs 1 of each
export const PUZZLE_GENERATOR_VERSION = 12; // puzzle generator rules; 6 adds Daily rarity, 7 the farm want and named Exotics, 8 the water source rule, 9 par as a weekday share of the best, 10 relays never feed their host, 11 floors judged on every floor a home covers, 12 Cable clutter rolled half as often
export const DAILY_RUNWAY_LEAST = 21; // draft: fewer generated days ahead than this warns on the admin page (Run FL2)
export const DAILY_RUNWAY_PROBE = 14; // day files the admin page asks for at once
export const DAILY_RUNWAY_MAX = 400; // most days ahead the admin page looks
export const DAILY_GRACE_MS = 3600000; // yesterday's Daily is still ranked this long after midnight
export const SUBMIT_CHECK_PERCENT = 50; // draft: a first ranked Daily submit below this share of par asks first

// Accounts server: local wrangler dev, or the deployed Worker
export const API_BASE = {
  dev: "http://127.0.0.1:8787",
  production: "https://arco-api.kencho.workers.dev",
}; // local Worker and the deployed one
export const API_DEV_HOSTS = ["localhost", "127.0.0.1"]; // pages served from here use the dev server
export const PUZZLE_BASE_HEADER = "X-Puzzle-Base"; // local page's daily folder, read by the dev Worker only
export const API_TIMEOUT_MS = 8000; // a request gives up after this
export const API_SUBMIT_TIMEOUT_MS = 30000; // a submit, which may be scored on the server
export const API_RETRY_MS = 700; // pause before a failed read is asked once more
export const SUBMIT_RETRY_MS = [2000, 5000, 10000]; // pauses before a Daily submit that got no answer is sent again
export const SESSION_STORE_KEY = "arco.session"; // sign in token in this browser
export const SYNC_CAPS = { collection: 200, residents: 100 }; // most saved modules and residents an account keeps
export const SYNC_TOMBSTONE_KEY = "arco.sync.deleted"; // deletions waiting to reach the account
export const SYNC_TOMBSTONE_DAYS = 180; // deletions kept this long
export const SYNC_DELAY_MS = 2000; // wait after a change before it is sent
export const PUZZLE_MAX_PIECES = 19; // most modules in the answer
export const PUZZLE_ANSWER = {
  density: 0,
  height: 1,
  daring: 1,
  theme: 1,
  services: "high",
  categories: ["nature", "industrial", "walled", "utilities"],
  waterRule: true,
}; // Generate choices for the answer; amenities come only from traits; water from wells and rain catchers only
export const PUZZLE_RESIDENTS = [2, 4]; // residents per puzzle
export const PUZZLE_PRESET_RESIDENTS = [0, 2]; // residents already living in locked homes
export const PUZZLE_REMOVED = [3, 5]; // answer pieces taken off the site into the tray
export const PUZZLE_SPLIT_TRIES = 12; // removal picks tried until the site stands
export const PUZZLE_SITE = [10, 16]; // site modules
export const PUZZLE_TRAY_PIECES = [4, 7]; // tray pieces, decoys included
export const PUZZLE_DECOYS = [1, 2]; // extra tray pieces beside the answer
export const PUZZLE_DECOY_TRIES = 6; // stand-ins tried per decoy before one fits the caps
export const PUZZLE_AMENITY_TYPES = 2; // amenity types a puzzle's wants may name
// Per-kind caps over site and tray
export const PUZZLE_CAPS = {
  water: {
    families: ["tank", "raincatcher", "spring", "well"],
    max: 4,
    perResident: 1,
  },
  pump: { families: ["smallpump", "pumptank", "pumproom"], max: 2 },
  pumproom: { families: ["pumproom"], max: 1 },
  power: { families: ["turbine", "solar", "generator"], max: 3 },
  generator: { families: ["generator"], max: 1 },
  relay: { families: ["powerroom"], flag: "jb", max: 2 },
  industrial: { category: "industrial", max: 2 },
  amenity: { amenity: true, max: 2 },
  light: { families: ["lamppost", "floodlight"], flag: "bc", max: 2 },
};
export const PUZZLE_UTILITY_EXTRA = 4; // utility and industry pieces together at most residents plus this
// Weekly ramp by the puzzle's Eastern date, Monday first: residents, hates per resident, dream chance
export const PUZZLE_WEEK = [
  { residents: 2, hates: [0, 0], dream: 0 },
  { residents: 2, hates: [0, 1], dream: 0 },
  { residents: 3, hates: [0, 1], dream: 0.2 },
  { residents: 3, hates: [0, 1], dream: 0.35 },
  { residents: 3, hates: [1, 1], dream: 0.5 },
  { residents: 4, hates: [1, 2], dream: 0.6 },
  { residents: 4, hates: [1, 2], dream: 1 },
];
export const PUZZLE_DIFFICULTY = ["easy", "easy", "medium", "medium", "medium", "hard", "hard"]; // label per weekday row, Monday first
export const PUZZLE_TRAIT_SHARE = [0.45, 0.85]; // share of traits the answer satisfies
export const PUZZLE_TRAIT_TRIES = 12; // resident rolls tried per answer
export const PUZZLE_REROLLS = 48; // seeds tried before giving up
export const COMMUNITY_PEOPLE_FROM = '2026-12-08'; // first Daily whose community want counts people
export const PAR_STEPS = 200; // hill-climb steps for par
export const PAR_MAX_BUILDS = 120; // most new layouts par may score in all, its main cost
export const PAR_CLIMB_BUILDS = 8; // new structures the random climb may build
export const PAR_RESIDENT_ROUNDS = 4; // passes trying every resident in every home after the climb
export const PAR_REPLANS = 16; // most resident moves per pass that get lines planned again
export const PAR_NEAR_ROUNDS = 3; // spare pieces par may add beside homes, one per round
export const PAR_NEAR_BUILDS = 30; // most structures that pass may score
export const PAR_PRUNE_ROUNDS = 8; // most pieces par may take away after the climb, one per round
export const PAR_PIECE_SHARE = 0.45; // share of steps that move a tray piece
export const PAR_PLACE_TRIES = 16; // spots tried when placing a piece
export const PAR_POINTS = [60, 700]; // healthy par range
export const PAR_START_SHARE = 0.5; // the empty tray scores at most this share of par
export const PAR_SHARE = [0.85, 0.85, 0.9, 0.9, 0.9, 0.95, 0.95]; // draft: par is the lowest sound layout found at or over this share of the search's best, by weekday, Monday first
export const PAR_HATE_EASE = 0.02; // draft: share taken off par per extra hate a rarer resident brings
export const PAR_SHARE_FLOOR = 0.8; // lowest share par may fall to
export const PIECE_ID_BASE = 1000; // ids of placed tray pieces start here
export const PUZZLE_HOME_FALLBACK = ['housing', 'studio']; // an unknown puzzle home is one of these: Housing unit, Studio

// Collection and Arcology (0.4): every value below is a draft for Ken to tune
export const DAILY_RARITY_ODDS = { rare: 0.15, landmark: 0.04, exotic: 0.004 }; // draft: Daily resident odds on the easiest day
export const DAILY_RARITY_HARD_FACTOR = 1.5; // draft: odds times this on the hardest day, smooth between
export const RARITY_EXTRAS = {
  common: { wants: 0, hates: 0, dream: false },
  rare: { wants: 1, hates: 0, dream: false },
  landmark: { wants: 1, hates: 1, dream: false },
  exotic: { wants: 2, hates: 1, dream: true },
}; // draft: traits a rarity adds to the base roll
export const DEMANDING_DREAM_FLOORS = [6, 7]; // draft: an Exotic dreams of a building this many floors tall
export const OFFER_BASE = { common: 0.1, rare: 0.07, landmark: 0.05, exotic: 0.03 }; // draft: offer chance by rarity
export const HOLIDAY_SPIRIT = 0.05; // resident and Permit Delivery chance on rungs and Dailies during the Frost Line, after the par multiplier; later only on Santa's list
export const OFFER_HAPPY_BONUS = [0, 0, 0.02, 0.04, 0.07, 0.1]; // draft: added offer chance per happiness segment count, 0 to 5
export const OVER_PAR_MULTIPLIER = [[0, 0.25], [50, 0.5], [75, 0.75], [100, 1], [110, 1.25], [125, 1.5]]; // draft: [lowest percent of par, multiplier]
export const OFFER_PAR_FROM = 100; // draft: from this percent of par, offers and Deliveries multiply by par itself, no cap
export const DELIVERY_CHANCE = 0.2; // draft: Delivery chance before the multiplier
export const PERK_TYPES = ['rent', 'upkeep', 'morale']; // draft placeholders: perk kinds
export const PERK_MAGNITUDE = { common: [1, 1], rare: [1, 2], landmark: [2, 3], exotic: [3, 4] }; // draft placeholders: perk size range by rarity
export const TEMPERAMENTS = ['all-needs', 'perfectly-happy', 'no-hates', 'half-met']; // hidden departure rules for Rare, Landmark and Exotic
export const COMMON_TEMPERAMENT = 'threshold'; // Commons leave below a share of needs met
export const COMMON_DEPART_SHARE = 0.5; // draft: share of needs and wants a Common must have met, rounded down
export const COMMON_DEPART_MIN = 1; // fewest needs and wants a Common must have met
export const DELIVERY_RARITY_ODDS = { rare: 0.2, landmark: 0.06, exotic: 0.01 }; // draft: rarity of the module in a Delivery
// Reveal edge glow, stage by stage: grey, blue, marigold, red
export const REVEAL_GLOW = {
  width: [0.06, 0.09, 0.12, 0.16], // glow width, share of the screen's short side
  opacity: [0.35, 0.45, 0.55, 0.7], // glow strength per stage
  riseMs: 800, // grey glow fade in as the sketch starts
  chargeMs: 1000, // charge-up before each pop
  wobble: 0.02, // charge edge bubbling at its end, share of the short side
  bubbleHz: 0.8, // how fast the bubbling shape changes
  bubbleScale: 0.012, // bubble noise detail
  brighten: 0.4, // charge brightens by up to this share
  creep: 0.4, // charge creeps this share of the way to the next width
  shakeMs: 300, // screen shake over the end of the charge
  shakePx: 3, // strongest shake
  snapMs: 120, // pop snaps out in this long
  snapOver: 1.2, // pop peak, times the next stage's width
  settleMs: 450, // spring back to the next stage
  settleUnder: 0.96, // the spring's one small overshoot, times the next width
  shadowSpread: 0.3, // glow spread, share of its width
};
export const DELIVERY_FAMILIES = [
  'core', 'pilotis', 'transfer', 'strut', 'pier', 'buttress', 'housing', 'studio', 'hall', 'penthouse', 'shacks', 'flared', 'shop',
  'walkway', 'bridge', 'stair', 'ramp', 'deck', 'balcony', 'terrace', 'patio', 'garden', 'tank', 'plant', 'vent', 'skylight', 'antenna',
  'brise', 'fins', 'spout', 'panel', 'steps', 'planter', 'podium', 'smokestack', 'pipes', 'tankfarm', 'gantry', 'chimney', 'cooling',
  'solar', 'turbine', 'farm', 'greenhouse', 'market', 'planted', 'pumproom', 'smallpump', 'pumptank', 'watermain', 'powerroom', 'generator',
  'spring', 'raincatcher', 'well', 'disposal', 'arch', 'gym', 'clinic', 'school', 'shrine', 'bathhouse', 'foodstall', 'laundromat',
  'library', 'arcade', 'playground', 'teahouse', 'barber', 'pharmacy', 'workshop', 'courier', 'canteen', 'lookout', 'lamppost', 'floodlight',
]; // draft: families a Delivery may hold, equal odds; stream parts and supports left out
export const PIECE_QUIRKS = ['weathered', 'patched', 'stained']; // placeholders: piece quirks, none rolled yet
export const PIECE_QUIRK_CHANCE = 0; // draft: share of Delivery pieces with a quirk
export const OWNED_CAPS = { residents: 300, pieces: 200, deliveries: 30 }; // Collection caps; former residents have none, designs and visitors use SYNC_CAPS
export const OWNED_PAGE = 60; // full resident records in one request
export const OWNED_SOURCE_DAILY = 'daily'; // owned resident source for a Daily offer
export const REWARD_SEED_MAX = 4294967295; // reward seeds are 32 bit

// Arcology (0.4, Run F3): every value below is a draft for Ken to tune
export const ARCOLOGY_RENT = { common: 8, rare: 12, landmark: 18, exotic: 28 }; // draft: Bricks of capacity a deployed resident adds
export const ARCOLOGY_DREAM_RENT = { common: 2, rare: 3, landmark: 5, exotic: 7 }; // draft: extra Bricks of rent while a housed resident's dream is met (Arcology only)
export const RENT_FULL_PERCENT = 100; // rent percent at the starting score, and before a first filing
export const RENT_DROP_PER_POINT = 15; // rent percent lost per point below the starting score
export const RENT_FLOOR_PERCENT = 50; // least rent percent, however low the score
export const RENT_BONUS_PERCENT = [110, 118, 125]; // rent percent at 1, 2 and 3 points over the start; past the last, RENT_SOFT_STEPS
export const RENT_SOFT_STEPS = [[125, 0.5], [150, 0.25]]; // draft: from this percent on, a point adds this share of the last bonus step; no hard cap (Run FL2)
export const RENT_LEAST = 1; // least rent a housed resident who pays rent pays
export const ARCOLOGY_RENT_PERK_STEP = 0; // draft: rent share moved per rent perk size; 0 until perks are tuned
export const ARCOLOGY_RENT_PERK_LIMIT = 0.25; // most a perk moves rent, either way
export const ARCOLOGY_BRICKS_PER_CELL = 1; // draft: Bricks a basic piece uses per cell of volume
export const ARCOLOGY_UTILITY_FAMILIES = ['generator', 'smallpump', 'powerroom', 'tank']; // basic utilities: power source, pump, relay, tank
export const ARCOLOGY_UTILITY_PER_CELL = 2; // draft: Bricks a basic utility uses per cell of volume
export const ARCOLOGY_SHELTER_PER_SLOT = 3; // draft: extra Bricks per resident a housing piece holds
export const ARCOLOGY_OWNED_PRICE = {
  common: { perCell: 2, base: 0 },
  rare: { perCell: 3, base: 0 },
  landmark: { perCell: 4, base: 8 },
  exotic: { perCell: 5, base: 20 },
}; // draft: owned piece Bricks by rarity, per cell of volume plus a base
export const ARCOLOGY_BASE_BRICKS = 20; // draft: base allowance, the same for everyone
export const ARCOLOGY_STARTER_SPARE = 2; // fewest Bricks the starter leaves spare
export const ARCOLOGY_STARTER_LIMIT = ARCOLOGY_BASE_BRICKS - ARCOLOGY_STARTER_SPARE; // most Bricks the starter may use
export const LOOK_ERA = 4; // look lists as they stand now; raise when one grows (2: made-over Home and Studio; 3: PVC table hydroponics; 4: water main and pump on the surface)
export const SURFACE_ERA = 4; // first look era whose basic pump stands on the surface, no slab (Run M10); older pumps keep it so lines drawn on it stay; the water main has no slab at any era (Run M10A)
export const LOOK_SPAN = 2 ** 32; // a stored look is era * span + its seed
export const HOME_LOOK_FAMILIES = ['housing', 'studio']; // basic pieces with made-over looks (Run M7); a design of one may carry that shape (mo)
export const MIDDLE_PORTS_SHARE = 0.35; // draft: share of newly placed basic Homes and Studios with low ports beside the door
export const PORT_ERA = 1; // source port layout new pieces get; 0 is before Run T9
export const ARCOLOGY_BASIC = [
  { id: 'home', family: 'housing', fp: '1x1', h: 1, seed: 4101, ports: 3 },
  { id: 'studio', family: 'studio', fp: '1x1', h: 1, seed: 4102, ports: 3 },
  { id: 'farm', family: 'farm', fp: '1x1', h: 1, seed: 4103, plot: 'planter' },
  { id: 'plot', family: 'farm', fp: '1x1', h: 1, seed: 4114, plot: 'farmplot' },
  { id: 'hydro', family: 'farm', fp: '1x1', h: 1, seed: 4115, plot: 'hydro' },
  { id: 'hydrofull', family: 'farm', fp: '1x1', h: 1, seed: 4116, plot: 'hydrofull' },
  { id: 'block', family: 'core', fp: '1x1', h: 1, seed: 4104, tab: 'decor' },
  { id: 'infill', family: 'core', fp: '1x2', h: 1, seed: 4141, tab: 'decor' },
  { id: 'slab', family: 'deck', fp: '1x1', h: 1, seed: 4105, tab: 'decor' },
  { id: 'stair', family: 'stair', fp: '1x1', h: 2, seed: 4106, tab: 'decor' },
  { id: 'pump', family: 'smallpump', fp: '1x1', h: 1, seed: 4107 },
  { id: 'relay', family: 'powerroom', fp: '1x1', h: 1, seed: 4108 },
  { id: 'power', family: 'generator', fp: '1x1', h: 1, seed: 4109 },
  { id: 'water', family: 'tank', fp: '1x1', h: 1, seed: 4110 },
  { id: 'scrapsolar', family: 'solar', fp: '1x1', h: 1, seed: 4112, scrappy: true },
  { id: 'scrapwater', family: 'raincatcher', fp: '1x1', h: 1, seed: 4113, scrappy: true },
  { id: 'solararray', family: 'solar', fp: '1x1', h: 1, seed: 4133, mid: true },
  { id: 'cistern', family: 'raincatcher', fp: '1x1', h: 1, seed: 4134, mid: true },
  { id: 'scraplamp', family: 'lamppost', fp: '1x1', h: 1, seed: 4139 },
  { id: 'bridge1', family: 'walkway', fp: '1x3', h: 1, seed: 4120, tab: 'decor' },
  { id: 'bridge2', family: 'walkway', fp: '1x4', h: 1, seed: 4121, tab: 'decor' },
  { id: 'bridge3', family: 'walkway', fp: '1x5', h: 1, seed: 4122, tab: 'decor', later: true },
  { id: 'arch1', family: 'archway', fp: '1x1', h: 1, seed: 4136, tab: 'decor' },
  { id: 'arch2', family: 'archway', fp: '1x2', h: 1, seed: 4137, tab: 'decor' },
  { id: 'arch3', family: 'archway', fp: '1x3', h: 1, seed: 4138, tab: 'decor', later: true },
  { id: 'steps', family: 'steps', fp: '1x1', h: 1, seed: 4123, tab: 'decor' },
  { id: 'fins', family: 'fins', fp: '1x1', h: 1, seed: 4124, tab: 'decor' },
  { id: 'curve', family: 'buttress', fp: '1x1', h: 2, seed: 4125, tab: 'decor' },
  { id: 'bracket', family: 'bracket', fp: '1x1', h: 1, seed: 4143, tab: 'decor', arcologyOnly: true },
  { id: 'brise', family: 'brise', fp: '1x1', h: 1, seed: 4126, tab: 'decor' },
  { id: 'panel', family: 'panel', fp: '1x1', h: 1, seed: 4127, tab: 'decor' },
  { id: 'servicewall', family: 'servicewall', fp: '1x1', h: 1, seed: 4144, tab: 'decor', arcologyOnly: true },
  { id: 'servicefloor', family: 'servicefloor', fp: '1x1', h: 1, seed: 4145, tab: 'decor', arcologyOnly: true },
  { id: 'pilotis', family: 'pilotis', fp: '1x1', h: 1, seed: 4128, tab: 'decor' },
  { id: 'pergola', family: 'deck', fp: '1x1', h: 1, seed: 4130, tab: 'decor', garden: 'pergola', unlock: 10 },
  { id: 'trellis', family: 'fins', fp: '1x1', h: 1, seed: 4131, tab: 'decor', garden: 'trellis', unlock: 20 },
  { id: 'gardenstairs', family: 'steps', fp: '1x1', h: 1, seed: 4132, tab: 'decor', garden: 'stairs', unlock: 30 },
]; // draft: always available pieces, no extra ports; ports: sides that take facade ports, as a mask; scrappy: makeshift tier 1 source; mid: tier 2 source; tab: Decor tab pieces; garden and unlock: Field Journal pieces and the discoveries they wait for; later: locked until a later update
export const ARCOLOGY_TRAY_ORDER = [
  'studio', 'home', 'farm', 'plot', 'hydro', 'hydrofull', 'scrapsolar', 'scrapwater', 'solararray', 'cistern', 'pump', 'relay', 'power', 'water', 'scraplamp',
  'block', 'infill', 'stair', 'slab', 'servicewall', 'servicefloor', 'bridge1', 'bridge2', 'bridge3', 'arch1', 'arch2', 'arch3', 'steps', 'fins', 'curve', 'bracket', 'brise', 'panel', 'pilotis',
  'pergola', 'trellis', 'gardenstairs',
]; // Basic then Decor tab order by piece id (Ken): Studio before Home (Run M5), plots small to large, then supply small to large; Field Journal pieces last (Run G1)
export const SANDBOX_PLAIN = [{ family: 'balcony', fp: '1x2', h: 1, seed: 4142 }]; // pieces the Sandbox tray offers beside every Arcology Basic and Decor piece
export const SANDBOX_SLOTS = 3; // Sandbox builds an account may keep
export const SANDBOX_SAVE_BYTES = 393216; // largest kept build, as JSON
export const SANDBOX_SAVE_RESIDENTS = 60; // most residents kept with a build
export const ARCOLOGY_DECOR_BRICKS = 1; // draft: Bricks of any Decor piece

// Farming plots (Run G1): every value is a draft; slots: per footprint cell, across and along
export const PLOT_TYPES = {
  planter: { slots: 2, rule: 'cap', roof: true, wet: false, bricks: 2, water: 0.5, power: 0, joins: true },
  farmplot: { slots: 3, rule: 'ground', roof: false, wet: false, bricks: 3, water: 1, power: 0, joins: true },
  hydro: { slots: 2, rule: 'cap', roof: true, wet: true, bricks: 3, water: 0.5, power: 0.5, unlock: 5 },
  hydrofull: { slots: 3, rule: 'cap', roof: true, wet: true, bricks: 6, water: 1, power: 1, unlock: 15, joins: true, kind: 'hydro' },
}; // draft: plot types (hydro is the Scrappy hydroponic); unlock: discoveries before the piece may be placed; joins: touching plots of the type draw as one bed; kind: the plot type recipes read it as
export const PLOT_FITTING = {
  planter: { z: 3.9 },
  farmplot: { z: 1.5 },
  hydro: { z: 2.7 },
  hydrofull: { z: 5.0 },
}; // draft: plot ports sit flush on the bed's side wall at this centre height, mm (no fitting or backing); hydroponic ports sit on pipe and wire end fittings (Run M9B)
export const PLOT_FITTING_HALF = [1.7, 1.6]; // frame stays straight this half width round a port spot, and its half height, mm
export const PLOT_PORT_MAX = 4; // most ports of one kind a bed shows
export const PLOT_PORT_ALONG = { 'water-in': 0.28, power: 0.5, 'water-out': 0.72 }; // where each port type sits along a plot side, share
export const PLOT_PORT_KINDS = { planter: ['water-in', 'water-out'], farmplot: ['water-in', 'water-out'], hydro: ['water-in', 'power'], hydrofull: ['water-in', 'water-out', 'power'] }; // port types on every side of a plot
export const PLOT_PORT_SPOTS = {
  hydro: [['water-in', 2, 0.5], ['power', 3, 0.5], ['water-in', 0, 0.5], ['power', 1, 0.5]],
  planter: [['water-in', 2, 0.332], ['water-out', 3, 0.444], ['water-in', 0, 0.3], ['water-in', 1, 0.36], ['water-in', 3, 0.66], ['water-out', 0, 0.52], ['water-out', 1, 0.58], ['water-out', 2, 0.56]],
}; // ports placed by hand: type, side, share along; the planter's first two stay where its lines were drawn before Run G1G
export const BRIDGE_BED_STYLES = 3; // bridge planter looks: plain planks, corner posts, a capped inner wall
export const BRIDGE_WALK_HALF_MM = 2.3; // inlet rule only: a bridge planter's inlet sits at least this plus a fitting half off the middle
export const BRIDGE_BED_SHARE = [0.35, 0.4]; // draft: each bridge bed's width, share of the arch, seeded per run
export const BRIDGE_BED_RAIL_MM = 1.7; // bridge railing inner face from the cell edge (arch inset 0.1 plus rail 1.6)
export const BRIDGE_RIM_MM = [5.2, 5.6]; // draft: bridge bed rim tops over the deck, lowest and highest, under the 6 mm railing top
export const BRIDGE_RIM_STEPS = 4; // seeded rim heights a bridge bed picks from
export const BRIDGE_BED_WALL_MM = [0.8, 0.1, 0.2]; // bridge bed inner wall thickness, most bow, walkway patch thickness
export const BRIDGE_SPLIT = [0.5, 1.4]; // draft: chance a side of a joined row is two beds, gap between them in mm
export const SLOT_RING_REACH = 0.425; // a slot's drawn ring radius, share of the slot pitch
export const BRIDGE_RUN_MAX = 3; // most planters in a row that keep the bridge beds
export const PLOT_OWNED_SLOTS = { ground: 3, raised: 2 }; // owned farm slots per cell, across, on the plinth or raised
export const PLOT_MAX_SLOTS = 54; // most slots one plot stores: a 2x3 owned farm at 3x3 a cell
export const PLOT_LOOK = {
  planter: { half: [7.2, 8.0], wall: [1.1, 1.6], top: [5.6, 7.4], soil: [3.8, 5.0] },
  farmplot: { half: [10.4, 11.6], wall: [0.9, 1.3], top: [2.8, 3.8], soil: [1.9, 2.7] },
  hydro: { half: [7.4, 8.4], wall: [0.6, 0.9], top: [6.5, 7.3], soil: [4.6, 5.4] },
  hydrofull: { half: [9.4, 9.9], wall: [0.5, 0.7], top: [5.6, 6.2], soil: [4.8, 5.2] },
}; // draft, render only: bed half width, wall, rim top and soil top ranges in mm
export const PLOT_BOARD_TURN_DEG = 2.5; // most a planter board turns off square
export const PLOT_WEAR_MAX = 3; // most worn notches on a rim
export const PLOT_TONES = ['wood', 'woodPale', 'woodDark', 'woodGrey']; // wood tones a plot rim picks from
export const PLOT_BED = {
  planter: { wall: 1.0, keep: 0.08, top: 6.4, board: [4.5, 8.5], turn: 1.8, bulge: 1.0, jitter: 0.15, joint: 0.2, stone: 0, stoneEdge: 0, cut: 0.5, inside: [3.5, 6.5], spill: 0.18, lumps: 2, tuft: 0.25, plank: 0.15, brick: 0.15 },
  farmplot: { wall: 1.0, keep: 0.15, top: 3.2, board: [5, 10], turn: 2.2, bulge: 0.45, jitter: 0.12, joint: 0.25, stone: 0.15, stoneEdge: 0.4, cut: 0.5, inside: [1.6, 2.1], spill: 0.22, lumps: 5, tuft: 0.35, plank: 0, brick: 0 },
  hydrofull: { wall: 0.6, keep: 0.1, top: 6.5, cut: 0.5, inside: [2.5, 4.5] },
}; // draft, render only: wall, gap kept off the slots, rim top, board length range, most board turn (deg), bulge and jitter (mm), chances of a joint gap, a stone, stone edging and a chamfered (not rounded) outside corner; inside corner diagonal length range (mm); chances of a spill, a tuft, a loose plank and a brick per side; lumps per cell
export const PLOT_CORNER_SHARE = [0.15, 0.35]; // draft: outside corner chamfer or rounding, diagonal edge as a share of a cell, held off each slot's round area
export const PLOT_SOIL_GAP_MM = 0.3; // a bed's one soil top sits this far under its lowest slot
export const PLOT_MOUND_GAP_MM = 0.12; // a slot's soil mound stops this far under the slot
// Human scale: the Core's door height, which the amenities match; person-sized props are shares of it
export const HUMAN_MM = 11.5; // door height, mm
export const HUMAN_SHARES = { door: 1, doorWide: 0.52, barrel: 0.5, crate: 0.33, benchSeat: 0.25, tableTop: 0.4, chairSeat: 0.25, counter: 0.45, awning: 0.95, bin: 0.4, sacks: 0.2, planter: 0.25 }; // height shares of HUMAN_MM; doorWide is the door width
export const PLOT_HUMAN_SHARES = { crate: 0.33, bucket: 0.25, can: 0.25, bag: 0.2, pot: 0.22, pile: 0.12, trowel: 0.2, fork: 0.2 }; // farming props by height share (tools by length); the rest keep their own size
export const PLOT_HUMAN_SPREAD = [0.92, 1.08]; // seeded size spread round a human-scale prop

export const PLOT_CLUTTER = {
  chance: 0.5, // a prop by an edge cell of a bed
  scale: [1.5, 1.9], // seeded prop size, before shrinking to fit
  light: 0.5, // share of props the light preset draws
  keepMm: 1.2, // clear gap between a prop and a port fitting along the side
  cornerMm: 3.5, // clear distance from a cell corner
  kinds: { pile: 1, bag: 1, can: 1, trowel: 0.7, fork: 0.7, bucket: 1, crate: 0.8, pot: 1, tuft: 1.4, stone: 1.2, leaves: 1, mushroom: 0.6 }, // how often each prop shows
}; // draft, render only: odds and ends round the outside of a bed

// Crops (Run G1): every value is a draft; names and hints are in ui/copy.js
// Row: id, tier, grow minutes, form, leaf colour, accent colour, grown height mm, recipe, grows ('water', 'both', or soil when left out)
// Recipe: near (exact grown neighbours by crop), and optional light, height and plot conditions
export const CROP_STARTERS = ['wheat', 'bean', 'mint', 'duckweed', 'waterspinach']; // a grain, a bean, an herb and two water plants every player knows (water ones: Run M8)
export const CROP_ROWS = [
  ['wheat', 0, 5, 'grass', 0x8fa04a, 0xd9b45a, 6.5, null],
  ['bean', 0, 6, 'vine', 0x4f8a3c, 0x7d5a3a, 6, null],
  ['mint', 0, 5, 'leafy', 0x5aa363, 0x9fd18f, 3.6, null, 'both'],
  ['duckweed', 0, 5, 'pad', 0x7cb84a, 0xb9de7a, 1.6, null, 'water'],
  ['waterspinach', 0, 6, 'leafy', 0x4f9a48, 0xe6e0f0, 3.8, null, 'water'],
  ['barley', 1, 6, 'grass', 0x9aa452, 0xe0c470, 6, { near: { wheat: 2 } }],
  ['pea', 1, 7, 'vine', 0x63a046, 0xb8d77a, 5.5, { near: { bean: 2 } }],
  ['basil', 1, 6, 'leafy', 0x3f8f45, 0x6cbf5f, 4, { near: { mint: 2 } }, 'both'],
  ['oat', 1, 8, 'grass', 0xa3a866, 0xe8dca0, 6.5, { near: { wheat: 1, mint: 1 } }],
  ['lentil', 1, 8, 'bush', 0x6f9447, 0xb08850, 3.8, { near: { bean: 1, wheat: 1 } }],
  ['chive', 1, 7, 'reed', 0x4d9a52, 0xc7a0d8, 4.5, { near: { mint: 1, bean: 1 } }, 'both'],
  ['rye', 1, 9, 'grass', 0x86924a, 0xb09a5a, 7.5, { near: { wheat: 3 } }],
  ['clover', 1, 10, 'flower', 0x4f9a4a, 0xe8e2ef, 2.8, { near: { mint: 3 } }],
  ['watermint', 1, 9, 'leafy', 0x4a9a6a, 0xa8d8c0, 3.4, { near: { mint: 3 }, plot: 'hydro' }, 'water'],
  ['azolla', 1, 8, 'pad', 0x6a9a50, 0xb85a4a, 1.4, { near: { duckweed: 2 }, plot: 'hydro' }, 'water'],
  ['corn', 2, 14, 'stalk', 0x5d9a3f, 0xf0c64a, 10, { near: { wheat: 2, bean: 1 } }],
  ['squash', 2, 16, 'vine', 0x4b8a3a, 0xe58a2a, 4.5, { near: { pea: 2, bean: 1 } }],
  ['tomato', 2, 15, 'bush', 0x4a8b3b, 0xd8452f, 6.5, { near: { basil: 2, pea: 1 } }, 'both'],
  ['lettuce', 2, 11, 'leafy', 0x8cc36a, 0xc7e39a, 3.4, { near: { mint: 2, chive: 1 } }, 'both'],
  ['carrot', 2, 13, 'root', 0x5f9f45, 0xe8812e, 4, { near: { oat: 1, lentil: 1 } }],
  ['sunflower', 2, 18, 'flower', 0x5b8f3c, 0xf2c230, 11, { near: { barley: 1, clover: 1 } }],
  ['rice', 2, 17, 'grass', 0x7fb35a, 0xe9e3c4, 5.5, { near: { rye: 2, mint: 1 }, plot: 'farmplot' }, 'both'],
  ['onion', 2, 12, 'root', 0x6aa358, 0xc58bb0, 4.2, { near: { chive: 2 } }],
  ['strawberry', 2, 14, 'bush', 0x3f8a40, 0xe23a4a, 3, { near: { clover: 2, bean: 1 } }, 'both'],
  ['potato', 2, 19, 'bush', 0x5e8c43, 0xf1ede0, 4.6, { near: { lentil: 2, oat: 1 } }],
  ['pakchoi', 2, 12, 'leafy', 0x5aa050, 0xe8f0d8, 3.8, { near: { mint: 2, chive: 1 }, plot: 'hydro' }, 'both'],
  ['arrowhead', 2, 15, 'reed', 0x4f8f4a, 0xf4f0f8, 5, { near: { waterspinach: 2, azolla: 1 }, plot: 'hydro' }, 'water'],
  ['waterchestnut', 2, 16, 'reed', 0x5a9a48, 0x5a3a2a, 4.8, { near: { azolla: 2, duckweed: 1 }, plot: 'hydro' }, 'water'],
  ['watercelery', 2, 13, 'leafy', 0x6aaa5a, 0xd8ecb0, 4.2, { near: { watermint: 1, waterspinach: 1 }, plot: 'hydro' }, 'water'],
  ['pepper', 3, 26, 'bush', 0x3f7f3a, 0xd23a2a, 6, { near: { tomato: 1, basil: 1 }, light: 'open' }, 'both'],
  ['sage', 3, 24, 'leafy', 0x8aa38a, 0xb6c7b0, 4.2, { near: { mint: 1, basil: 1, chive: 1 }, height: 'low' }],
  ['ginger', 3, 32, 'reed', 0x5c9a4f, 0xe0b45a, 6.5, { near: { carrot: 1, onion: 1 }, light: 'partial' }],
  ['mushroom', 3, 28, 'caps', 0xd8cbb4, 0x9a6a4a, 3.2, { near: { oat: 2 }, light: 'shade' }],
  ['kale', 3, 22, 'leafy', 0x3d6f4f, 0x6a5a8a, 5, { near: { lettuce: 2, chive: 1 } }, 'both'],
  ['eggplant', 3, 36, 'bush', 0x4a7f3f, 0x5a2e6a, 6.5, { near: { tomato: 2, squash: 1 } }],
  ['melon', 3, 40, 'vine', 0x4f8f3a, 0xa8c85a, 4.2, { near: { squash: 2, strawberry: 1 }, light: 'open' }],
  ['lavender', 3, 30, 'flower', 0x7f9a7a, 0x9a7ad0, 5.5, { near: { clover: 2, basil: 1 }, height: 'low' }],
  ['watercress', 3, 25, 'leafy', 0x5fae5a, 0xd8eccf, 3, { near: { lettuce: 1, mint: 1 }, plot: 'hydro' }, 'water'],
  ['sorghum', 3, 44, 'stalk', 0x6c9440, 0xa3442a, 11, { near: { corn: 2, rye: 1 } }],
  ['tea', 3, 34, 'bush', 0x2f6a3a, 0xf0ead8, 5, { near: { basil: 1, chive: 2 }, light: 'partial', height: 'low' }],
  ['mizuna', 3, 23, 'leafy', 0x4a8f40, 0x9ac86a, 4, { near: { lettuce: 2, chive: 1 }, plot: 'hydro' }, 'both'],
  ['lemongrass', 3, 30, 'reed', 0x8ab05a, 0xd8e4a0, 7, { near: { chive: 1, basil: 1, waterspinach: 1 }, plot: 'hydro' }, 'both'],
  ['taro', 3, 33, 'leafy', 0x3f7f48, 0x7a4a6a, 6, { near: { arrowhead: 1, waterchestnut: 1 }, light: 'partial', plot: 'hydro' }, 'water'],
  ['cattail', 3, 35, 'reed', 0x6a8a48, 0x7a4f2a, 9, { near: { arrowhead: 2, rice: 1 }, plot: 'hydro' }, 'water'],
  ['saffron', 4, 75, 'flower', 0x6d8f5a, 0xb35ad8, 4.5, { near: { lavender: 2, sunflower: 1 }, height: 'high' }],
  ['wasabi', 4, 100, 'leafy', 0x4c8f5c, 0x9fd8a0, 4, { near: { watercress: 2, ginger: 1 }, light: 'shade', plot: 'hydro' }, 'water'],
  ['truffle', 4, 110, 'caps', 0x6a5444, 0x2e2420, 2.4, { near: { mushroom: 3, oat: 1 }, light: 'shade', plot: 'farmplot' }],
  ['vanilla', 4, 90, 'vine', 0x4f8a45, 0xf3ecc2, 7, { near: { pepper: 1, tea: 1, melon: 1 }, light: 'partial' }],
  ['cacao', 4, 120, 'tree', 0x3f6f3a, 0xa0522d, 11, { near: { eggplant: 1, kale: 1, sorghum: 1 } }],
  ['lotus', 4, 85, 'pad', 0x4f9a5a, 0xf2a6c0, 3.2, { near: { rice: 2, watercress: 1 }, plot: 'hydro' }, 'water'],
  ['apple', 4, 105, 'tree', 0x4d8a3c, 0xd83a30, 12, { near: { strawberry: 2, melon: 1, sunflower: 1 }, height: 'high' }],
  ['wildrice', 4, 95, 'grass', 0x7a9a4a, 0x6a3a2a, 7, { near: { cattail: 2, rice: 1 }, light: 'open', plot: 'hydro' }, 'water'],
  ['waterlily', 4, 90, 'pad', 0x4a8a58, 0xf6f2ea, 2.8, { near: { taro: 1, waterchestnut: 2 }, light: 'shade', plot: 'hydro' }, 'water'],
  ['moonflower', 5, 180, 'flower', 0x4f7f6a, 0xeef2ff, 6, { near: { saffron: 1, lotus: 1 }, light: 'shade', height: 'high' }],
  ['goldrice', 5, 150, 'grass', 0x9ab55a, 0xf0c040, 6, { near: { rice: 6, wheat: 2 }, light: 'open', plot: 'farmplot' }],
  ['dragonfruit', 5, 200, 'caps', 0x5a9a5a, 0xe0407a, 7.5, { near: { cacao: 1, vanilla: 1, pepper: 1 }, light: 'open', height: 'high' }],
  ['starfruit', 5, 240, 'tree', 0x4a8a40, 0xf0d040, 12.5, { near: { apple: 2, cacao: 1, vanilla: 1 }, light: 'partial' }],
  ['giantlily', 5, 210, 'pad', 0x5a8a3f, 0xd83a5a, 3.4, { near: { waterlily: 2, lotus: 1 }, light: 'open', plot: 'hydro' }, 'water'],
]; // draft crop tree: 58 crops, 5 of them starters; water crops and crosses from Run M8
// Frost Line winter seeds (Run E1): their own tree, crossed only from each other; commons come in seed packets
export const WINTER_CROP_ROWS = [
  ['holly', 1, 8, 'bush', 0x2f5f3a, 0xc8282e, 5, null],
  ['peppermint', 1, 6, 'leafy', 0x4fa070, 0xf4f4f4, 3.4, null, 'both'],
  ['snowdrop', 1, 7, 'flower', 0x5a8a6a, 0xf8f8fa, 2.6, null, 'both'],
  ['wintercabbage', 1, 9, 'leafy', 0x6a8a9a, 0xb090c0, 3.6, null],
  ['poinsettia', 2, 16, 'flower', 0x3a6a3a, 0xd02a2a, 4.5, { near: { holly: 2, snowdrop: 1 }, warm: true }],
  ['mistletoe', 2, 18, 'bush', 0x7a9a5a, 0xf0f0e0, 3.2, { near: { holly: 1, peppermint: 1 }, lights: true }],
  ['chestnut', 2, 22, 'tree', 0x4a6a3a, 0x7a4a2a, 10, { near: { wintercabbage: 2, holly: 1 }, warm: true }],
  ['cranberry', 2, 17, 'bush', 0x4a6a4a, 0xb0203a, 2.8, { near: { peppermint: 2, snowdrop: 1 }, snow: true, plot: 'hydro' }, 'water'],
  ['candycane', 3, 34, 'reed', 0x5a9a5a, 0xd42a3a, 6, { near: { peppermint: 1, poinsettia: 1, mistletoe: 1 }, lights: true }],
  ['gingerbreadroot', 3, 38, 'root', 0x6a8a4a, 0xa8693a, 4, { near: { chestnut: 1, wintercabbage: 2 }, warm: true, snow: true }],
  ['sugarplum', 4, 90, 'tree', 0x4a6a5a, 0x7a3a8a, 12, { near: { candycane: 1, gingerbreadroot: 1, cranberry: 1 }, warm: true, lights: true, snow: true }],
]; // draft: 11 crops, commons tier 1, rare 2, top 3, legend 4; same row layout as CROP_ROWS
export const WINTER_CROSS_CELLS = 2; // draft: string lights or a snowy piece this close count for a winter cross
export const SNOWY_FESTIVE = ['snowfence', 'igloo', 'icerink']; // draft: festive pieces that count as snow nearby; a placed Snow machine snows everywhere
export const CROP_CHANCE = { 4: 0.5, 5: 0.5 }; // draft: chance a tier 4 or 5 try succeeds; other tiers are certain
export const CROP_PITY_TRIES = 3; // the try that always succeeds
export const CROP_STAGES = [0.34, 1]; // growth shares where seedling turns middle, and middle turns grown
export const PLANT_SWAY_MM = 0.35; // grown plant sway at the tip
export const PLANT_LIGHT_SHARE = 0.5; // share of plants the light preset draws
export const LIGHT_ENCLOSED_SIDES = 3; // filled side cells at a plot's level that make it enclosed
export const GARDEN_TICK_MS = 4000; // growth check while the Arcology is open
export const GARDEN_FOCUS = {
  restDim: 0.55, // how much darker pieces that are not plots get (45% left)
  restGrey: 0.5, // how much colour pieces that are not plots lose
  plotDim: 0.45, // how much darker the other plots get
  lift: 0.05, // how much brighter the focused plot gets
  poolSoftMm: 12, // plinth light pool: lit to the bed's reach, gone this far past
  fadeMs: 450, // fade in and out, matched to the camera glide
}; // draft: Garden mode spotlight
export const GARDEN_BOOK = {
  turnMs: 300, // journal page turn, out and in
  widthPx: 300, // book width before it is laid out
  bookmarkPx: 70, // bookmark width
  bookmarkSwapMs: 150, // old bookmark slides down, then the new pops up
  sketchMs: 1500, // a new plant's sketch drawing itself
  revealHoldMs: 2000, // the new plant's page stays this long after drawing
  slideMs: 250, // drawers sliding off and on
}; // draft: Garden mode drawers and Field Journal book
export const TUTOR_FOCUS = {
  keep: 0.35, // share of each faded piece still drawn
  grey: 0.85, // how much colour faded pieces lose
  padMm: 1.2, // focus box grows this much so the target's edges stay sharp
  boxes: 6, // most pieces kept in full colour at once: target, moved piece, spot and what is under
  ghostMix: 0.7, // yellow on the Your turn ghost
  ghostPulse: 0.25, // how far its yellow swings each pulse
  pulseS: 1.2, // seconds per pulse, as the outlines
}; // tutorial 3D focus: the target stays, the rest fades
export const TUTOR_READ = {
  baseMs: 1000, // a read-only step's time before its text
  msPerChar: 55, // reading time per character of box text
  minMs: 1500, // shortest a read-only step stays up
  maxMs: 6500, // longest a read-only step stays up
}; // draft: tutorial reading time, longer text longer
export const ARCOLOGY_BASIC_COUNT = 999; // basic pieces on offer; Bricks are the real limit
export const ARCOLOGY_STARTER_FILLERS = [1, 3]; // draft: plain filler pieces in the starter, fewest and most
export const ARCOLOGY_STARTER_STAIR = 0.5; // draft: chance the starter tries one stair
export const ARCOLOGY_STARTER_TRIES = 40; // starter layouts tried before the plain fallback
export const ARCOLOGY_STARTER_MIX_SHARE = 0.25; // share of the tries that keep the seed's piece mix
export const ARCOLOGY_HALF_SHARE = 0.5; // share of needs the half-met temperament asks for
export const ARCOLOGY_PLAN_BYTES = 49152; // largest plan stored, JSON characters
export const ARCOLOGY_PLAN_PIECES = 400; // most pieces in one plan

// Arcology base stats (0.4, Run F4a): the Daily keeps its own; perks raise these
export const ARCOLOGY_WIRE_BUDGET = 5; // draft: drawn wire reach from a source or relay, cells (Daily 8)
export const ARCOLOGY_PUMP_HEAD = { smallpump: 6 }; // draft: pump head by family in the Arcology (Daily 9)
export const HOME_DEMAND_FLOOR = 0.25; // least water or power a home needs after cuts

// Arcology supply (0.4, Run F4D): every value is a draft; units are resident slots, the Daily and Infinite keep their own
export const ARCOLOGY_SLOT_DEMAND = { water: 1, power: 1 }; // draft: water and power a home needs per resident slot
export const ARCOLOGY_WATER_SUPPLY = { tank: 3, rain: 3, spring: 3, roof: 0, pumptank: 3, pumproom: 4, well: 3 }; // draft: units per water source row
export const ARCOLOGY_POWER_SUPPLY = { generator: 3, turbine: 3, solar: 3, wheel: 3 }; // draft: units per power source family; a generator gives ARCOLOGY_HIGH_SUPPLY
export const ARCOLOGY_CORE = { family: 'core', fp: '1x1', h: 1, seed: 4111, id: 1, cell: [0, 0], rot: 0, ports: 1 }; // the fixed Core piece, its home cell and port side (1: side 0, east, toward the starting scene)
export const ARCOLOGY_PLINTH_CELLS = 15.63; // draft: Arcology plinth width in cells; the rim spots a corner nearly reached are on it
export const ARCOLOGY_PLINTH_LIP_MM = 3; // draft: Arcology plinth edge past its grid, thin so a refused corner clearly hangs off
export const ARCOLOGY_SCENE_CELLS = [[6, -3], [6, 2]]; // corner cells of the block under the starting scene, kept clear
export const ARCOLOGY_CORE_PORT_CAPACITY = 4; // lines the Core's one water and one power port each take
export const ARCOLOGY_PLAN_PORTS = 3; // plan port version: 2 since basic homes and the Core got fewer ports (Run F4E), 3 since the Core's ports sit side by side (Run F4F)
export const ARCOLOGY_FIRST_PORTS = 2; // oldest port version a plan keeps when cleaned
export const ARCOLOGY_CORE_SUPPLY = { water: 4, power: 4, head: 6 }; // draft: Core water and power units, pump head of its water
export const ARCOLOGY_SOURCE_BRICKS = { water: 14, power: 14 }; // draft: Bricks of the water main and generator, late pieces
export const ARCOLOGY_SCRAPPY_SUPPLY = 1; // draft: units a scrappy solar panel or water catcher supplies
export const ARCOLOGY_SCRAPPY_BRICKS = 3; // draft: Bricks of a scrappy source
export const SCRAP_LAMP = { bricks: 2, power: 0.5, radius: 1.25 }; // draft: Scrappy lamp Bricks, power it draws, light reach in cells from the bulb (the 4 modules beside it, no diagonals)
export const ARCOLOGY_MID_SUPPLY = 3; // draft: units a solar array or rain cistern supplies
export const ARCOLOGY_HEIGHT_PER_FLOOR = 0.1; // draft: Arcology solar, wind and rain output gained per floor above the plinth, share of its own; rain gains as much head
export const ARCOLOGY_HEIGHT_MAX = 0.5; // draft: most an Arcology solar, wind or rain source gains from height, share of its own
export const ARCOLOGY_HEIGHT_ROUND = 0.25; // raised Arcology output and head rounded down to this
export const ARCOLOGY_MID_BRICKS = 7; // draft: Bricks of a mid tier source
export const ARCOLOGY_HIGH_SUPPLY = 8; // draft: units the generator room or water main supplies
export const ARCOLOGY_MAIN_LIFT = 2; // draft: floors the water main's built-in pump lifts its water, head is spent only across
export const JOINED_MAIN_BENDS = 2; // draft: pipe bends a pump joined to the main adds to the main's
export const ARCOLOGY_SOURCE_LINES = {
  scrappy: { head: 3, pipeBends: 6, wire: 5, wireBends: 4 },
  mid: { head: 4, pipeBends: 7, wire: 7, wireBends: 6 },
  high: { head: 5, pipeBends: 8, wire: 9, wireBends: 8 },
}; // draft: Arcology source line limits by tier: pipe head and bends, wire cells and bends
export const ARCOLOGY_CORE_SEARCH = 6; // rings searched for a free Core cell in an older Arcology
export const ARCOLOGY_CORE_TRIES = 8; // free cells an older Arcology's Core is tried on before the best is kept

// Perks (0.4, Run F4a): every value below is a draft for Ken to tune; names and lines are in ui/copy.js
export const PERK_TIERS = ['general', 'rare', 'landmark', 'exotic']; // perk tiers, lowest first
export const PERK_KINDS = ['utility', 'economy', 'social', 'luck', 'trade-off', 'unique']; // perk kinds, panel order
export const PERK_SCALE = { common: 1, rare: 1.5, landmark: 2, exotic: 3 }; // draft: general perk values times this by resident rarity
export const PERK_DRAW = {
  common: [['general', 1]],
  rare: [['rare', 0.6], ['general', 0.4]],
  landmark: [['landmark', 0.5], ['rare', 0.3], ['general', 0.2]],
  exotic: [['landmark', 0.5], ['rare', 0.3], ['general', 0.2]],
}; // draft: tier odds by resident rarity; an Exotic also always gets its unique perk
export const PERKS_PER_RESIDENT = 1; // perks drawn besides an Exotic's unique one
export const PERK_CHANCE = { common: 0.4, rare: 0.8, landmark: 1, exotic: 1 }; // chance a newly acquired resident gets a drawn perk, by rarity (Ken, Run F4C)
export const PERK_LUCK_REPEAT = 0.5; // each extra copy of the same luck perk counts this much
export const PERK_ROUND = 10; // boosted values rounded to a tenth
// Festive perks (Frost Line, Run E1): never drawn by rollPerks; a festive resident gets one beside any normal perk
export const FESTIVE_PERKS = {
  carols: { tier: 'festive', kind: 'social', up: { happy: [0.25, 0.25, 0.25] }, reach: 2 }, // residents within 2 cells a little happier
  warmhands: { tier: 'festive', kind: 'utility', up: { warmth: [1, 1, 1] }, reach: 1 }, // counts as warmth for neighbours
  hotcocoa: { tier: 'festive', kind: 'social', up: { serves: [1, 1, 1] }, reach: 2 }, // food amenities in range serve 1 more
  chimneysweep: { tier: 'festive', kind: 'utility', up: { ignore: [1, 1, 1] }, reach: 1 }, // neighbours ignore smoke hates
  bellringer: { tier: 'festive', kind: 'economy', up: { perResident: [1, 1, 1] }, reach: 1 }, // +1 rent for each resident next door
  snowangel: { tier: 'festive', kind: 'social', up: { happy: [0.5, 0.5, 0.25] } }, // happier with nothing built above
  icesculptor: { tier: 'festive', kind: 'economy', up: { double: [1, 1, 1] }, reach: 2 }, // structural pieces nearby count double for Mason
  giftwrapper: { tier: 'festive', kind: 'luck', up: { tags: [1, 1, 1] } }, // +1 gift tag (gifts arrive in a later run)
  toymaker: { tier: 'festive', kind: 'social', up: { serves: [1, 1, 1] }, reach: 2 }, // play amenities in range serve more
  reindeerwhisperer: { tier: 'festive', kind: 'utility', up: { stable: [1, 1, 1] }, reach: 3 }, // Reindeer stables in range work twice as well
  eggnog: { tier: 'festive', kind: 'economy', up: { rent: [1, 1, 1] }, near: { food: 1, cocoa: 3 }, reach: 2 }, // Mall Santa only: extra rent, more for each food amenity or Hot cocoa stand in reach
  sleighbells: { tier: 'festive', kind: 'unique', up: { happy: [1, 1, 1], rent: [1, 1, 1] }, reach: 3 }, // Santa only, always his: festive residents happier, every resident pays more, no limit
  heist: { tier: 'festive', kind: 'unique', up: { happy: [0.25, 0.25, 0.25], most: [1, 1, 1] }, reach: 2 }, // The Humbug only (Holiday heist): happier per festive thing near him
  mistletoe: { tier: 'festive', kind: 'social', up: { happy: [0.25, 0.25, 0.25] }, reach: 1 }, // they and residents next door a little happier
  snowshoveller: { tier: 'festive', kind: 'economy', up: { pays: [1, 1, 1] }, most: 3, reach: 2 }, // rent for each snowy piece near, up to most
  wreathmaker: { tier: 'festive', kind: 'economy', up: { pays: [1, 1, 1] }, most: 3, reach: 3 }, // rent for each festive piece near, up to most
  partyhost: { tier: 'festive', kind: 'social', up: { happy: [0.25, 0.25, 0.25] }, reach: 3 }, // festive residents in range a little happier
}; // draft values, Common strength; festive perks never scale with rarity
// New Year perk (draft), only on a reveller: a Mediator for everyone but themselves
export const NEW_YEAR_PERKS = { freshstart: { tier: 'newyear', kind: 'social', up: { ignore: [1, 1, 1] }, reach: 2 } };
export const SIGNATURE_FESTIVE_PERK = { santa: 'sleighbells' }; // a kind's own festive perk, on top of its rolls
export const FESTIVE_PERK_POOL = ['carols', 'warmhands', 'hotcocoa', 'chimneysweep', 'bellringer', 'snowangel', 'icesculptor', 'giftwrapper', 'toymaker', 'reindeerwhisperer', 'mistletoe', 'snowshoveller', 'wreathmaker', 'partyhost']; // festive perks a festive resident may roll
// Perk catalogue at Common strength: tier, kind, upside ranges [low, high, step], downsides, reach in cells
export const PERKS = {
  plumber: { tier: 'general', kind: 'utility', up: { head: [0.5, 1, 0.5] }, reach: 3 },
  electrician: { tier: 'general', kind: 'utility', up: { reach: [1, 1.5, 1] }, reach: 2 },
  pipefitter: { tier: 'general', kind: 'utility', up: { bends: [1, 1.5, 1] } },
  lineworker: { tier: 'general', kind: 'utility', up: { bends: [1, 1.5, 1] } },
  frugal: { tier: 'general', kind: 'utility', up: { power: [0.5, 0.75, 0.25] } },
  watersaver: { tier: 'general', kind: 'utility', up: { water: [0.5, 0.75, 0.25] } },
  tinkerer: { tier: 'general', kind: 'utility', up: { lines: [1, 1.5, 1] } },
  steady: { tier: 'general', kind: 'economy', up: { rent: [4, 6, 1] } },
  mason: { tier: 'general', kind: 'economy', up: { bricks: [1, 1, 1] }, reach: 2 }, // bricks: capacity per step (Run M5)
  gardener: { tier: 'general', kind: 'economy', up: { bricks: [1, 1, 1] }, reach: 3 },
  scavenger: { tier: 'general', kind: 'economy', up: { bricks: [1, 1, 1] } },
  neighbour: { tier: 'general', kind: 'social', up: { happy: [0.5, 0.75, 0.25] }, reach: 2 },
  host: { tier: 'general', kind: 'social', up: { serves: [1, 1, 1] }, reach: 2 },
  storyteller: { tier: 'general', kind: 'social', up: { happy: [0.5, 0.75, 0.25] }, reach: 2 },
  lucky: { tier: 'general', kind: 'luck', up: { offer: [1, 1.5, 0.5] } },
  courier: { tier: 'general', kind: 'luck', up: { delivery: [1, 1.5, 0.5] } },
  appraiser: { tier: 'general', kind: 'luck', up: { odds: [10, 15, 1] } },
  nightshift: { tier: 'general', kind: 'trade-off', up: { rent: [8, 10, 1] }, down: { happy: -0.5 }, reach: 1 },
  recluse: { tier: 'general', kind: 'trade-off', up: { rent: [10, 12, 1] }, down: { hate: 1 }, reach: 2 },
  greenthumb: { tier: 'general', kind: 'trade-off', up: { farms: [2, 2, 1] }, down: { water: 1 }, reach: 3 },
  siphon: { tier: 'general', kind: 'trade-off', up: { farms: [2, 2, 1] }, down: { bricks: 1 }, reach: 3 },
  overclocker: { tier: 'general', kind: 'trade-off', up: { head: [1, 1.5, 0.5] }, down: { power: 1 } },
  earlyriser: { tier: 'general', kind: 'trade-off', up: { rent: [6, 8, 1] }, down: { want: 1 } },
  nightowl: { tier: 'general', kind: 'trade-off', up: { rent: [6, 8, 1] } },
  chatterbox: { tier: 'general', kind: 'trade-off', up: { happy: [0.75, 1, 0.25] }, down: { want: 2 }, reach: 2 },
  musician: { tier: 'general', kind: 'trade-off', up: { serves: [1, 1, 1] }, down: { hate: 1 }, reach: 2 },
  cheerful: { tier: 'general', kind: 'social', up: { happy: [0.25, 0.5, 0.25] } }, // happier themselves
  stargazer: { tier: 'general', kind: 'social', up: { happy: [0.5, 0.5, 0.25] }, floor: 4 }, // happier themselves from this floor up
  doorkeeper: { tier: 'general', kind: 'economy', up: { pays: [1, 2, 1] } }, // pays: Bricks of their own rent
  shopkeeper: { tier: 'general', kind: 'economy', up: { pays: [1, 2, 1] } },
  florist: { tier: 'general', kind: 'economy', up: { pays: [1, 1, 1] }, most: 2, reach: 2 }, // for each planter or plot near, up to most
  draughtproofer: { tier: 'general', kind: 'utility', up: { power: [0.25, 0.25, 0.25] } }, // homes touching theirs
  leakfixer: { tier: 'general', kind: 'utility', up: { water: [0.25, 0.25, 0.25] } }, // homes touching theirs
  busybody: { tier: 'general', kind: 'social', up: { happy: [0.25, 0.25, 0.25] }, per: 2, most: 2, reach: 3 }, // happier themselves for every per residents near, up to most times
  birdwatcher: { tier: 'general', kind: 'social', up: { happy: [0.25, 0.25, 0.25] }, most: 2, reach: 3 }, // happier themselves for each farm, planter or plot near
  meterreader: { tier: 'general', kind: 'economy', up: { pays: [1, 1, 1] }, most: 2, reach: 3 }, // for each pump or relay near, up to most
  junkdealer: { tier: 'general', kind: 'trade-off', up: { pays: [1, 1, 1] }, down: { happy: -0.25 }, most: 2, reach: 2 }, // for each industry piece near, up to most
  stonecarver: { tier: 'rare', kind: 'economy', up: { double: [1, 1, 1] }, reach: 3 }, // decor pieces near count double for Mason, never on top of an Ice sculptor
  caretaker: { tier: 'rare', kind: 'utility', up: { power: [0.25, 0.25, 0.25] }, homes: 4, reach: 2 }, // the nearest homes need less power
  townplanner: { tier: 'landmark', kind: 'economy', up: { capacity: [1, 1, 1] }, most: 4, reach: 4 }, // for each kind of amenity near, up to most
  bookkeeper: { tier: 'rare', kind: 'economy', up: { collects: [2, 3, 1] }, gift: 1, reach: 2 }, // nearest residents who each pay gift more
  bookclub: { tier: 'rare', kind: 'social', up: { serves: [1, 1, 1] }, reach: 2 },
  towncrier: { tier: 'landmark', kind: 'social', up: { happy: [0.25, 0.25, 0.25] }, reach: 4 },
  quartermaster: { tier: 'landmark', kind: 'economy', up: { capacity: [3, 4, 1] } },
  guardian: { tier: 'rare', kind: 'utility', up: { wards: [1, 1, 1] }, down: { power: 1, water: 1 } },
  dogowner: { tier: 'rare', kind: 'social', up: { serves: [1, 1, 1] }, reach: 2 },
  foreman: { tier: 'rare', kind: 'economy', up: { share: [5, 7, 1] } },
  engineer: { tier: 'rare', kind: 'utility', up: { head: [0.5, 1, 0.5] } },
  mediator: { tier: 'rare', kind: 'social', up: { ignore: [1, 1, 1] }, reach: 2 },
  landlord: { tier: 'rare', kind: 'economy', up: { perResident: [1, 2, 1] }, reach: 2 },
  hydrologist: { tier: 'rare', kind: 'utility', up: { climb: [1, 1, 1] } },
  retired: { tier: 'rare', kind: 'utility', up: { nolimit: [1, 1, 1] } },
  patron: { tier: 'landmark', kind: 'social', up: { amenity: [2, 3, 1] }, reach: 3 },
  benefactor: { tier: 'landmark', kind: 'economy', up: { rentAll: [2, 3, 1] } },
  superintendent: { tier: 'landmark', kind: 'social', up: { saves: [1, 1, 1] } },
  chiefengineer: { tier: 'landmark', kind: 'utility', up: { reach: [1, 2, 1] } },
  elder: { tier: 'landmark', kind: 'utility', up: { wards: [2, 2, 1] }, down: { power: 1, water: 1 } },
  celebrity: { tier: 'landmark', kind: 'luck', up: { offerAll: [3, 4, 0.5] }, down: { crowd: 4 }, reach: 2 },
  headliner: { tier: 'landmark', kind: 'luck', up: { offerAll: [3, 4, 0.5] } },
  mentor: { tier: 'exotic', kind: 'unique', up: { boost: [25, 30, 1] }, reach: 3 },
  collector: { tier: 'exotic', kind: 'unique', up: { odds: [50, 75, 5] }, down: { rentShare: 0.5 } },
  hermit: { tier: 'exotic', kind: 'unique', up: { rent: [60, 80, 5] } },
  alchemist: { tier: 'exotic', kind: 'unique', up: { supply: [1, 2, 0.5], farms: [2, 2, 1] }, down: { power: 1 }, reach: 3 },
  nightmayor: { tier: 'exotic', kind: 'unique', up: { happy: [0.5, 1, 0.25] }, down: { power: 1 }, reach: 4 },
  ratking: { tier: 'exotic', kind: 'unique', up: { bricks: [1, 1, 1] }, down: { rentShare: 0, happy: -1 }, reach: 1 },
  cartographer: { tier: 'exotic', kind: 'unique', up: { trade: [2, 2, 1] } },
  ...FESTIVE_PERKS,
  ...NEW_YEAR_PERKS,
};
export const PERK_CAPPED_STATS = ['offer', 'delivery', 'odds', 'offerAll']; // luck values; never boosted by Library or Mentor
export const MENTOR_LIMIT = 0.35; // most Mentor and Library add to a perk's upsides together
export const PERK_AMENITY_GROUPS = {
  social: ['teahouse', 'foodstall', 'canteen', 'market', 'hall'],
  leisure: ['gym', 'arcade', 'playground', 'lookout', 'teahouse'],
  park: ['playground'],
  lookout: ['lookout'],
  culture: ['library', 'school'],
}; // draft: amenity want types a perk or module function may stand in for
export const PERK_NOISE_HATES = ['noise']; // own hates a Musician triggers
export const DOG_TERRACE_FAMILIES = ['terrace']; // terraces a Dog Owner may use
export const STRUCTURE_FAMILIES = [
  'core', 'deck', 'stair', 'steps', 'ramp', 'walkway', 'bridge', 'arch', 'archway', 'pilotis', 'pier', 'strut', 'transfer', 'support',
  'buttress', 'podium', 'terrace', 'balcony', 'patio', 'fins', 'brise', 'panel', 'bracket', 'servicewall', 'servicefloor',
]; // structural families: house, serve and supply nothing (Mason counts them)
export const STEADY_RENT_LEAST = 1; // draft: Steady adds at least this many Bricks of rent, times the rarity scale
export const BENEFACTOR_LEAST = 1; // draft: Bricks of rent each tenant gets from a Benefactor at least
export const BENEFACTOR_LIMIT = 2; // draft: most Bricks one Benefactor adds in total, times the rarity scale
export const MASON_PIECES = 4; // structural pieces near home per step of Mason capacity
export const MASON_STEPS = 2; // most steps of Mason capacity
export const FARM_FAMILIES = ['farm']; // farms for the Gardener and farm perks

// Farm want (0.4, Run F4b): drafts
export const FARM_WANT_WEIGHT = 0.75; // draft: roll weight of the farm want; other wants weigh 1
export const FARM_WANT_FOOD = 1; // farms a resident needs within reach; a Planted support is half
export const RESIDENT_LIKE_CHANCE = 0.35; // draft: share of owned residents who like a crop (Run G1)
export const RESIDENT_LIKE_TIERS = [1, 3]; // draft: crop tiers a like is drawn from
export const RESIDENT_LIKE_BOOST = 0.5; // draft: wants a met like counts as, Arcology only
export const RESIDENT_LIKE_CELLS = AMENITY_NEAR_CELLS; // a liked plant counts within the farm want's reach

// Named Exotics (0.4, Run F4b): drafts; one fixed character each, with its unique perk and dreams
export const EXOTICS = {
  mentor: { name: 'The Mentor', perk: 'mentor', dreams: ['mentorlibrary', 'mentorschool'] },
  collector: { name: 'The Collector', perk: 'collector', dreams: ['collectorrarities', 'collectorfamilies'] },
  hermit: { name: 'The Hermit Saint', perk: 'hermit', dreams: ['hermittower', 'hermitretreat'] },
  alchemist: { name: 'The Alchemist', perk: 'alchemist', dreams: ['alchemistsprings', 'alchemistbaths'] },
  nightmayor: { name: 'The Night Mayor', perk: 'nightmayor', dreams: ['mayorhomes', 'mayornightlife'] },
  ratking: { name: 'The Rat King', perk: 'ratking', dreams: ['ratundercroft', 'ratshanties'] },
  cartographer: { name: 'The Cartographer', perk: 'cartographer', dreams: ['cartovista', 'cartosummit'] },
}; // draft names; dream ids are in residents.js DREAMS
export const EXOTIC_DREAM_RULES = {
  mentorlibrary: { library: 3, residents: 3, residentCells: 3 },
  mentorschool: { school: 3, lookout: 4 },
  collectorrarities: { rarities: 3, cells: 4 },
  collectorfamilies: { families: 4, cells: 4 },
  hermittower: { floor: 6, shrine: 3 },
  hermitretreat: { farm: 2, alone: 3 },
  alchemistsprings: { sources: 2, cells: 3 },
  alchemistbaths: { bathhouse: 3, well: 3 },
  mayorhomes: { homes: 6, cells: 4 },
  mayornightlife: { cells: 3, families: ['arcade', 'foodstall'] },
  ratundercroft: { amenity: 3 },
  ratshanties: { shacks: 3, cells: 3 },
  cartovista: { lookout: 2, reach: 3 },
  cartosummit: { floor: 5 },
}; // draft: the numbers in each Exotic dream, cells are straight-line
export const DREAM_WATER_FAMILIES = ['tank', 'raincatcher', 'spring', 'well']; // water sources an Alchemist dream counts

// Frost Line residents (Run E1): category, rarities it may roll, roll weight; looks in js/core/festivelooks.js
export const FESTIVE_RESIDENTS = {
  snowman: { label: 'Snowman', rarities: ['common', 'rare'], weight: 3 },
  gingerbread: { label: 'Gingerbread', rarities: ['common', 'rare'], weight: 3 },
  caroler: { label: 'Caroler', rarities: ['common'], weight: 3 },
  skater: { label: 'Skater', rarities: ['rare'], weight: 2 },
  mallsanta: { label: 'Mall Santa', rarities: ['rare'], weight: 1.5 },
  elf: { label: 'Elf', rarities: ['rare', 'landmark'], weight: 1.5 },
  nutcracker: { label: 'Nutcracker', rarities: ['landmark'], weight: 0.8 },
  humbug: { label: 'The Humbug', rarities: ['landmark'], weight: 0.5, unique: true, sex: 'M' },
  santa: { label: 'Santa', rarities: ['exotic'], weight: 0.1, unique: true, sex: 'M' },
}; // draft: labels are copy; Santa is one of a kind per account
// New Year residents: only from the code, never part of the Frost Line's own lists
export const NEW_YEAR_RESIDENTS = {
  reveller: { label: 'Reveller', rarities: ['common', 'rare', 'landmark'], perk: 'freshstart' },
}; // draft: label is copy; an Exotic is always a named character, so never one
// What each festive kind never rolls, because it would not fit the character: want, hate or perk by id, amenities by type
export const FESTIVE_NEVER = {
  snowman: ['want:amenity:bathhouse', 'want:amenity:teahouse'], // hot steam and hot tea
  gingerbread: ['want:alone', 'want:water', 'want:amenity:bathhouse', 'hate:crowding', 'perk:recluse'], // goes soggy, likes sweet neighbours
  caroler: ['want:alone', 'hate:noise', 'hate:crowding', 'perk:recluse'], // sings to an audience
  skater: ['hate:glare', 'hate:ground', 'hate:amenity:playground'], // rinks are floodlit and on the ground
  mallsanta: ['want:community', 'want:amenity:playground', 'perk:chatterbox'], // off duty, wants peace
  elf: ['want:alone', 'want:calm', 'hate:industry', 'hate:noise', 'hate:crowding', 'hate:cables', 'hate:amenity:gym', 'perk:recluse', 'perk:celebrity'], // workshop and bunkhouse life
  nutcracker: ['hate:noise', 'hate:glare', 'hate:cables', 'hate:crowding'], // orchestra and stage lights
  humbug: ['hate:ground', 'want:roommate', 'want:neighbour', 'want:community', 'want:lit', 'want:amenity:playground', 'want:amenity:arcade', 'perk:chatterbox', 'perk:musician', 'perk:cheerful', 'perk:towncrier', 'perk:busybody'], // no lights, songs or visitors
  santa: ['want:alone', 'want:calm', 'hate:noise', 'hate:industry', 'hate:crowding', 'hate:cables', 'hate:amenity:gym', 'hate:heights', 'hate:dark', 'hate:amenity:playground', 'hate:amenity:arcade', 'perk:recluse', 'perk:celebrity', 'perk:hermit'], // a workshop full of elves, rooftops at night
}; // draft
export const FESTIVE_RARITY_WEIGHTS = { common: 1, rare: 0.4, landmark: 0.15, exotic: 1 }; // draft: odds between the rarities a category allows
export const FESTIVE_AMENITY_POOL = ['canteen', 'foodstall', 'teahouse', 'library', 'shrine', 'bathhouse', 'playground', 'arcade']; // amenities a festive resident's wants may name
export const LOW_PIECE_SHARE = 0.97; // a piece drawn under this share of its story height is low
export const FROST_TAG = { residentOffer: 1, moduleDelivery: 1, cropOffer: 0.5, most: 10 }; // draft: Frost Line tag bonus while live, in percent: per housed festive resident, placed festive module, grown winter crop; most per kind
export const FROST_EDITION_LABEL = 'Winter 26'; // first-edition stamp on this year's festive residents (copy)
export const EVENT_WARM_CELLS = 2; // Mall Santa's cocoa want and the Humbug's hates reach, in cells
export const HUMBUG_PLAZA_CELLS = 3; // the Humbug hates a Christmas tree plaza within this many cells
// Festive modules (Run E1): a base family's ports and role plus a festive id (fv), its own look and these extras
// was: size before a redraw, which saved plans may name; its price follows the smaller of the two; halo: soft glow this far under the top, mm; warmth: heat radius in cells; light: outdoor light radius; glare: counts as a floodlight; power and water: own demand; amenity: the type it serves (null serves none)
// low: drawn lower than a full story, so nothing may be placed on top (Run FL1)
export const FESTIVE_MODULES = {
  hearth: { family: 'core', fp: '1x1', h: 1, rarity: 'common', role: 'heat', warmth: 2 },
  stringlights: { family: 'lamppost', fp: '1x1', h: 1, rarity: 'common', role: 'decor', light: 1.5 },
  snowfence: { family: 'panel', fp: '1x1', h: 1, rarity: 'common', role: 'decor', shelter: 1, low: true },
  cocoastand: { family: 'foodstall', fp: '1x1', h: 1, rarity: 'common', role: 'food', low: true },
  chimneystack: { family: 'chimney', fp: '1x1', h: 2, rarity: 'common', role: 'heat', warmth: 3 },
  igloo: { family: 'housing', fp: '1x1', h: 1, rarity: 'rare', role: 'housing' },
  gingerbreadhouse: { family: 'housing', fp: '1x2', h: 1, rarity: 'rare', role: 'housing' },
  elfbunkhouse: { family: 'shacks', fp: '1x2', h: 1, rarity: 'rare', role: 'housing' },
  icerink: { family: 'playground', fp: '1x2', h: 1, rarity: 'rare', role: 'play', light: 2, glare: true },
  postoffice: { family: 'courier', fp: '1x2', h: 1, rarity: 'rare', role: 'amenity', tags: 1, low: true },
  boilerroom: { family: 'cooling', fp: '1x1', h: 2, rarity: 'rare', role: 'heat', warmth: 4 },
  reindeerstable: { family: 'gym', fp: '2x2', h: 1, rarity: 'landmark', role: 'visit', happy: 0.25, reach: 3, low: true },
  toyassembly: { family: 'tankfarm', fp: '1x2', h: 1, rarity: 'landmark', role: 'industry' },
  treeplaza: { family: 'terrace', fp: '2x2', h: 2, was: { fp: '2x2', h: 1 }, halo: 3.2, rarity: 'landmark', role: 'plaza', happy: 0.5, reach: 3, light: 2.5, glare: true },
  cookies: { family: 'barber', fp: '1x1', h: 1, rarity: 'common', role: 'daily', power: 0.5, amenity: null, daily: true, low: true },
  milk: { family: 'foodstall', fp: '1x1', h: 1, rarity: 'common', role: 'daily', water: 0.5, amenity: null, daily: true, low: true },
  // Special modules (Run E3): signed like residents, never in a Delivery roll; levels in FROST_SPECIALS
  toystore: { family: 'shop', fp: '1x2', h: 1, rarity: 'rare', role: 'special', special: true, power: 0.5, low: true },
  snowglobe: { family: 'terrace', fp: '1x1', h: 1, rarity: 'rare', role: 'special', special: true },
  candycane: { family: 'farm', fp: '1x2', h: 1, rarity: 'rare', role: 'special', special: true, water: 0.25 },
  humbugcave: { family: 'housing', fp: '1x2', h: 1, rarity: 'landmark', role: 'special', special: true, capacity: 1 },
  skilodge: { family: 'hall', fp: '1x2', h: 2, rarity: 'landmark', role: 'special', special: true },
  nutcracker: { family: 'housing', fp: '2x2', h: 1, rarity: 'landmark', role: 'special', special: true, capacity: 1, power: 0.5 },
  gingerbreadmansion: { family: 'housing', fp: '2x2', h: 1, rarity: 'landmark', role: 'special', special: true },
  icepalace: { family: 'housing', fp: '1x2', h: 2, rarity: 'landmark', role: 'special', special: true },
  toyfactory: { family: 'tankfarm', fp: '2x2', h: 1, rarity: 'landmark', role: 'special', special: true, power: 0.5 },
  workshop: { family: 'housing', fp: '2x2', h: 2, rarity: 'exotic', role: 'special', special: true, power: 0.5 },
  // The Snow machine (Run E4): only from the Exchange, never in a Delivery, Daily or rung
  snowmachine: { family: 'tankfarm', fp: '1x1', h: 1, was: { fp: '2x2', h: 2 }, rarity: 'exotic', role: 'snow', exchange: true, power: 0.5, ownDemand: true, clean: true },
}; // draft: milk and cookies are the only festive pieces a normal Daily ever offers
// Special module levels (Run E3): Running needs, then Full needs on top; a starter kit comes with a signing
// Needs: power, water, lit (a light reaches it), warm, cold (no warmth), snow, edge (on the plinth edge), nolights (no festive light near),
// floor (this floor or higher), near (a festive piece within SPECIAL_NEAR_CELLS), crowd (housed residents near), inside (a kind living in it),
// kind (a kind living in it or near), grows (a crop growing in it), planted (a crop growing in a plot near)
export const FROST_SPECIALS = {
  toystore: { serves: 'leisure', running: [{ id: 'power' }, { id: 'lit' }], full: [{ id: 'near', fv: 'toyassembly' }], kit: { fv: 'toyassembly' } },
  snowglobe: { serves: 'lookout', running: [{ id: 'lit' }], full: [{ id: 'snow' }], kit: { fv: 'snowfence' } },
  candycane: { serves: 'park', running: [{ id: 'water' }], full: [{ id: 'grows', crop: 'candycane' }], kit: { seed: 'candycane' } },
  humbugcave: { serves: 'lookout', running: [{ id: 'edge' }, { id: 'nolights' }], full: [{ id: 'inside', kind: 'humbug' }], kit: { fv: 'snowfence' } },
  skilodge: { serves: 'social', running: [{ id: 'floor', floor: 4 }, { id: 'near', fv: 'hearth' }], full: [{ id: 'snow' }, { id: 'near', fv: 'icerink' }], kit: { fv: 'icerink' } },
  nutcracker: { serves: 'leisure', running: [{ id: 'power' }, { id: 'crowd' }], full: [{ id: 'inside', kind: 'nutcracker' }], kit: { fv: 'hearth' } },
  gingerbreadmansion: { serves: 'social', running: [{ id: 'near', fv: 'hearth' }], full: [{ id: 'planted', crop: 'candycane' }, { id: 'planted', crop: 'gingerbreadroot' }, { id: 'inside', kind: 'gingerbread' }], kit: { seed: 'gingerbreadroot' } },
  icepalace: { serves: 'leisure', running: [{ id: 'cold' }], full: [{ id: 'snow' }, { id: 'inside', kind: 'skater' }], kit: { fv: 'icerink' } },
  toyfactory: { serves: 'leisure', running: [{ id: 'power' }], full: [{ id: 'near', fv: 'elfbunkhouse' }, { id: 'near', fv: 'postoffice' }], kit: { fv: 'elfbunkhouse' } },
  workshop: { serves: 'social', running: [{ id: 'power' }, { id: 'warm' }, { id: 'kind', kind: 'elf', or: 'elfbunkhouse', cells: 3 }], full: [{ id: 'near', fv: 'reindeerstable' }, { id: 'near', fv: 'elfbunkhouse' }, { id: 'near', fv: 'toyassembly' }, { id: 'inside', kind: 'santa' }], kit: { fv: 'reindeerstable' } },
}; // draft: serves is the PERK_AMENITY_GROUPS group a running special stands in for
export const SPECIAL_NEAR_CELLS = 3; // draft: a companion piece counts as nearby within this many cells
export const SPECIAL_KIND_CELLS = 2; // draft: a resident of the named kind counts within this many cells
export const SPECIAL_CROWD = { cells: 2, count: 2 }; // draft: "residents within 2": at least this many housed within these cells
export const SPECIAL_BONUS = {
  running: { reach: 2, happy: 0.25, serves: 2 },
  full: { reach: 3, happy: 0.5, serves: 4 },
}; // draft: by level, residents within reach get happy as a boost and the nearest serves of them count it as their group's amenity; points in POINTS
// Special modules in the Arcology by level; puzzles keep SPECIAL_BONUS
// value: Bricks or happiness; per: units per step; upTo: most units
export const SPECIAL_EFFECTS = {
  toystore: {
    running: [{ id: 'serves', groups: ['leisure'], count: 2, cells: 3 }, { id: 'shoppers', value: 1 }],
    full: [{ id: 'serves', groups: ['leisure'], count: 5, cells: 4 }, { id: 'shoppers', value: 1 }],
  },
  snowglobe: {
    running: [{ id: 'serves', groups: ['lookout'], count: 2, cells: 2 }],
    full: [{ id: 'serves', groups: ['lookout'], count: 4, cells: 4 }, { id: 'calm', cells: 2 }],
  },
  candycane: {
    running: [{ id: 'serves', groups: ['park'], count: 2, cells: 2 }, { id: 'happy', value: 0.25, cells: 2, festive: true }],
    full: [{ id: 'serves', groups: ['park', 'food'], count: 4, cells: 3 }, { id: 'happy', value: 0.75, cells: 3, festive: true }],
  },
  humbugcave: {
    running: [{ id: 'quiet', value: 4, less: 1, cells: 3 }, { id: 'serves', groups: ['lookout'], count: 2, cells: 2 }],
    full: [{ id: 'quiet', value: 14, less: 2, cells: 3 }, { id: 'serves', groups: ['lookout'], count: 4, cells: 3 }],
  },
  skilodge: {
    running: [{ id: 'floors', value: 1, per: 2, upTo: 10 }, { id: 'serves', groups: ['social'], count: 2, cells: 2 }],
    full: [{ id: 'floors', value: 1, per: 1, upTo: 10 }, { id: 'happy', value: 0.75, cells: 3, floor: 4 }, { id: 'serves', groups: ['social'], count: 4, cells: 3 }],
  },
  nutcracker: {
    running: [{ id: 'serves', groups: ['leisure', 'culture'], count: 3, cells: 3 }, { id: 'audience', value: 0.25 }],
    full: [{ id: 'serves', groups: ['leisure', 'culture'], count: 10, cells: 5 }, { id: 'audience', value: 1 }],
  },
  gingerbreadmansion: {
    running: [{ id: 'crops', value: 1, upTo: 2, cells: 3 }, { id: 'happy', value: 0.5, cells: 3, kinds: ['gingerbread'] }, { id: 'serves', groups: ['social'], count: 2, cells: 2 }],
    full: [{ id: 'crops', value: 1, upTo: 10, cells: 3 }, { id: 'happy', value: 1.5, cells: 3, kinds: ['gingerbread'] }, { id: 'serves', groups: ['social'], count: 4, cells: 3 }],
  },
  icepalace: {
    running: [{ id: 'snow', value: 1, upTo: 2, cells: 3 }, { id: 'happy', value: 0.5, cells: 3, kinds: ['skater', 'snowman'] }, { id: 'serves', groups: ['leisure'], count: 2, cells: 2 }],
    full: [{ id: 'snow', value: 2, upTo: 5, cells: 3 }, { id: 'happy', value: 1.5, cells: 4, kinds: ['skater', 'snowman'] }, { id: 'serves', groups: ['leisure'], count: 4, cells: 3 }],
  },
  toyfactory: {
    running: [{ id: 'perResident', value: 1, per: 1, cells: 4, upTo: 2, kinds: ['elf'] }, { id: 'serves', groups: ['leisure'], count: 2, cells: 2 }],
    full: [{ id: 'perResident', value: 2, per: 1, cells: 4, upTo: 4, kinds: ['elf'] }, { id: 'post', value: 1, per: 1, cells: 3, upTo: 5 }, { id: 'serves', groups: ['leisure'], count: 4, cells: 3 }],
  },
  workshop: {
    running: [
      { id: 'rent', value: 18 }, { id: 'perResident', value: 2, per: 3, cells: 4, upTo: 15 }, { id: 'happy', value: 0.5, cells: 3 }, { id: 'happy', value: 1, cells: 4, festive: true },
      { id: 'serves', groups: ['social', 'leisure'], count: 4, cells: 3 }, { id: 'visit', kind: 'santa' },
    ],
    full: [
      { id: 'rent', value: 54 }, { id: 'perResident', value: 2, per: 1, cells: 4, upTo: 15 }, { id: 'happy', value: 1, cells: 3 }, { id: 'happy', value: 2, cells: 4, festive: true },
      { id: 'serves', groups: ['social', 'leisure'], count: 10, cells: 4 }, { id: 'companions' }, { id: 'visit', kind: 'humbug' }, { id: 'santaslist' },
    ],
  },
}; // draft: only the best copy of each special earns rent and happiness; the rest still serve
// Amenity types a special's group stands in for
export const SPECIAL_GROUPS = { ...PERK_AMENITY_GROUPS, food: ['foodstall', 'canteen', 'teahouse'] };
// While Santa's Workshop is Full, the nearest one of each companion gets this; elves: extra elves housed; calm: no longer industry
export const WORKSHOP_COMPANIONS = {
  reindeerstable: { rent: 2, happy: 0.25, cells: 1 },
  elfbunkhouse: { rent: 2, elves: 1 },
  toyassembly: { rent: 2, calm: true },
}; // draft
// Residents a special needs: hates that would block it, never rolled, and set aside in the Arcology within cells of it (0: living in it)
export const SPECIAL_RESIDENTS = {
  santa: { fv: 'workshop', cells: 0, hates: ['cables', 'industry', 'noise', 'crowding', 'amenity:gym'] },
  elf: { fv: 'workshop', cells: 2, hates: ['cables', 'industry', 'noise', 'crowding', 'amenity:gym'] },
  nutcracker: { fv: 'nutcracker', cells: 1, hates: ['cables', 'noise', 'glare', 'crowding'] },
  skater: { fv: 'icepalace', cells: 1, hates: ['glare', 'ground', 'amenity:playground'] },
  humbug: { fv: 'humbugcave', cells: 1, hates: ['ground'] },
  gingerbread: { fv: 'gingerbreadmansion', cells: 1, hates: ['crowding'] },
}; // draft
export const ELVES_AT_WORK = { each: 0.05, most: 4 }; // share an elf in the Workshop or a companion adds to its rent and happiness; most elves that count
// Santa's visit, then the Humbug's, on a rung's first finish: percent from the filed Arcology
export const SANTA_VISIT = {
  order: ['santa', 'humbug'], // who comes, one after the other
  base: 2, // also the least it ever is
  resident: 1, residentsMost: 10, // each festive resident housed, and the most they add
  module: 0.5, modulesMost: 8, // each festive module placed, and the most they add
  perk: { common: 0.5, rare: 0.75, landmark: 1, exotic: 1.5 }, // each festive perk, by its holder's rarity
  workshop: { placed: 4, running: 12, full: 12 }, // Santa's Workshop by its level
  hate: 1, // the Humbug: off for each caroler housed and string lights placed
};
export const SPECIAL_SIGN = { placed: 0, running: 0.05, full: 0.1 }; // draft: signing chance a special adds by its level, where a resident adds happiness
// Frost Line Exchange (Run E4): every snowflake price in one table; the lines are listed in js/core/exchange.js
export const EXCHANGE_PRICES = {
  snowmachine: 25, // the headline line
  special: { rare: 8, landmark: 12 }, // special modules by rarity
  workshop: 30, // Santa's Workshop
  companion: { common: 2, rare: 4, landmark: 6 }, // festive modules a special needs or brings, by rarity
  companionSeed: 4, // a seed packet a special needs: candy cane, gingerbread root
  festive: { common: 1, rare: 3, landmark: 4 }, // other festive modules by rarity
  seed: 1, // a common winter seed packet
  tag: 4, // one more gift tag
};
export const SNOW_MACHINE = { fv: 'snowmachine', igloo: 1.5, snowman: 1.5 }; // draft: its festive id; happiness a home in an igloo and a snowman get in a snowy Arcology
// Festive flags: ownDemand replaces the base family's demand; clean never counts as industry, smoke or noise
export const GIFT_TAGS = { base: 3, santa: 1, postoffice: 1 }; // draft: tags every player has, one for owning Santa, one for a placed Post office; Gift wrappers add their perk's tags
export const GIFT_KINDS = ['resident', 'delivery']; // a gift is one festive roll of either kind
export const FESTIVE_MODULE_ODDS = { common: 1, rare: 0.35, landmark: 0.1 }; // draft: a festive module roll's odds by the module's rarity
export const WARMTH_SOURCES = { generator: 1.5, bathhouse: 1.5 }; // draft: warmth radius in cells of existing heat sources
export const FESTIVE_DAILY_SHARE = 3; // draft: about 1 Daily in this many during the event offers milk or cookies
export const FESTIVE_SEED_CHANCE = 0.5; // draft: chance a festive Delivery roll also brings a winter seed packet
// Special resident looks (0.4, Run F4b): drafts
export const EVENT_COLOURS = { frostline: 0x5e9ccf }; // event id to its mark colour: Frost Line cold blue
export const EVENT_MARK_COLOUR = 0xd8432a; // mark colour when an event has no colour of its own
export const RARITY_RING_OPACITY = 0.45; // Arcology ring at a hovered or selected resident's feet
export const RARITY_RING_MM = [2.6, 3.6]; // ring inner and outer radius, mm
export const PERK_SAVE_RARITIES = ['common', 'rare']; // residents the Superintendent may save
export const WARD_RARITY = 'common'; // only Commons may be wards

// Housing preference (0.4, Run F4a): drafts
export const PREFERENCE_CHANCE = 0.3; // draft: share of residents with a preferred housing type
export const PREFERENCE_TYPES = ['shacks', 'studios', 'penthouse']; // preferred housing types
export const PREFERENCE_FAMILIES = { shacks: ['shacks'], studios: ['studio'] }; // family per type; penthouse uses the penthouse check
export const PREFERENCE_HAPPY = 0.5; // draft: happiness boost when housed in the preferred type
export const PREFERENCE_BOOST = 0.1; // draft: added to perk upsides when housed in the preferred type

// Happiness as a number: boosts count as wants met, in wants
export const HAPPY_BOOST_MAX = 3; // largest boost a filing may claim
export const FAVOURITE_AMENITY_BOOST = 0.5; // draft: Arcology happiness when the named amenity itself meets a want

// Amenity functions (0.4, Run F4a): drafts; Commons only sometimes, rarer ones stronger
export const AMENITY_FUNCTION_CHANCE = 0.15; // draft: share of Common amenities with a weak function
export const AMENITY_STRENGTH = { weak: 0.5, rare: 1, landmark: 1.5, exotic: 2 }; // draft: function strength by rarity
export const AMENITY_FUNCTIONS = {
  library: { reach: 2, boost: 0.1 },
  clinic: { reach: 3, covers: 2 },
  school: { reach: 3, offer: 1 },
  shrine: { reach: 2, ignore: 1 },
  canteen: { reach: 3, farms: 1 },
  bathhouse: { reach: 2, happy: 0.5, water: 1 },
}; // draft: function values at strength 1; offer in percent

// Special modules (0.4, Run F4a): owned pieces from Deliveries, drafts
export const SPECIAL_MODULES = {
  highlift: { families: ['smallpump', 'pumproom'], head: { rare: 2, landmark: 3, exotic: 5 } },
  twinturbine: { families: ['turbine'], supply: { rare: 1, landmark: 1.5, exotic: 2 } },
  copperrelay: { families: ['powerroom'], reach: { rare: 2, landmark: 2, exotic: 2 } },
  plantedsupport: { families: ['pilotis', 'strut', 'pier', 'buttress'], quirk: true, farms: 0.5 },
  rainroof: { families: ['skylight', 'vent'], supply: { rare: 0.5, landmark: 0.5, exotic: 1 } },
  sunterrace: { families: ['terrace'] },
  leanshacks: { families: ['shacks'], cut: 0.25 },
  packedshacks: { families: ['shacks'], rooms: 1, more: 0.25 },
}; // draft: what each special adds by rarity
export const SPECIAL_CHANCE = { common: 0, rare: 0.5, landmark: 0.75, exotic: 1 }; // draft: chance a Delivery piece of a special family is special
export const PLANTED_QUIRK_CHANCE = 0.25; // draft: chance a Delivery support is planted

// Module functions and services (0.4, Run M1): every value is a draft; Arcology only, owned pieces
export const MODULE_FUNCTION_VERSION = 1; // catalogue version; a new one rerolls every function
export const MODULE_PLAIN_SHARE = 0.5; // draft: share of Common pieces that roll Plain
export const MODULE_PREMIUM_BRICKS = 2; // draft: Bricks a Premium function adds (Ken, Run F3)
export const AMENITY_PRICE_MIN = 1; // a Standard amenity costs at least this many Bricks
export const MODULE_FUNCTION_FAMILIES = {
  structural: ['pilotis', 'transfer', 'strut', 'pier', 'buttress', 'support', 'arch', 'archway', 'core', 'deck', 'stair', 'ramp', 'walkway', 'bridge', 'podium'],
  decor: ['brise', 'fins', 'spout', 'panel', 'steps', 'planter', 'balcony', 'terrace', 'patio', 'vent', 'skylight', 'antenna', 'plant', 'pipes', 'smokestack', 'chimney', 'cooling', 'tankfarm', 'gantry'],
}; // draft: families that roll structural or decor functions
export const MODULE_UTILITY_FAMILIES = ['pumproom', 'smallpump', 'pumptank', 'powerroom', 'turbine', 'solar', 'generator', 'well', 'raincatcher', 'lamppost', 'floodlight']; // useful pieces: rarity boosts their main stat
export const MODULE_UTILITY_BOOST = { common: 0, rare: 0.25, landmark: 0.5, exotic: 1 }; // draft: share added to a utility's main stat
export const MODULE_UTILITY_STEP = 0.25; // boosted outputs round to this
export const MODULE_FUNCTIONS = {
  service: { kind: 'amenity', cost: 'standard' },
  community: { kind: 'amenity', cost: 'free', capacity: -1 },
  flagship: { kind: 'amenity', cost: 'premium', capacity: 3 },
  bargain: { kind: 'amenity', cost: 'bargain', fromId: 14 },
  readingroom: { kind: 'amenity', families: ['library', 'school'], cost: 'standard', boost: { common: 0.1, rare: 0.1, landmark: 0.15, exotic: 0.2 } },
  shrineofcalm: { kind: 'amenity', families: ['shrine'], cost: 'standard', reach: 2, ignore: 1 },
  kitchengarden: { kind: 'amenity', families: ['canteen', 'foodstall', 'teahouse'], cost: 'standard', reach: 3 },
  bathsteam: { kind: 'amenity', families: ['bathhouse'], cost: 'standard', happy: { common: 0.25, rare: 0.25, landmark: 0.5, exotic: 0.75 }, water: 1 },
  nightmarket: { kind: 'amenity', categories: ['food', 'leisure'], cost: 'standard', perResident: 2, noise: 1 },
  pumpcore: { kind: 'structural', cost: 'premium', skip: 'no pump role for a non-pump family yet' },
  relaycore: { kind: 'structural', cost: 'standard' },
  prefab: { kind: 'structural', cost: 'standard', cut: 1 },
  lamp: { kind: 'structural', cost: 'standard', radius: { common: 1.5, rare: 1.5, landmark: 2, exotic: 2.5 } },
  greenwall: { kind: 'decor', cost: 'standard', skip: 'no garden want, only a garden dream' },
  billboard: { kind: 'decor', cost: 'standard', rent: { common: 3, rare: 3, landmark: 4, exotic: 5 }, reach: 3 },
  landmarkview: { kind: 'decor', cost: 'standard', reach: 3 },
  soupkitchen: { kind: 'signature', cost: 'standard', perFarm: 1, upTo: 3, cells: 3, scale: ['upTo'] },
  latenight: { kind: 'signature', cost: 'standard', lit: 2, noise: 1, scale: ['lit'] },
  teagarden: { kind: 'signature', cost: 'standard', slots: 1, fromId: 15 },
  nightclinic: { kind: 'signature', cost: 'standard', lit: 2, capacity: 1, scale: ['lit', 'capacity'] },
  dispensary: { kind: 'signature', cost: 'standard', capacity: 1, cells: 3, scale: ['capacity'] },
  hotspring: { kind: 'signature', cost: 'standard', capacity: 2, water: 1, scale: ['capacity'] },
  afterschool: { kind: 'signature', cost: 'standard', boost: 0.05, scale: ['boost'] },
  neon: { kind: 'signature', cost: 'standard', lit: 3, noise: 1, scale: ['lit'] },
  rooftopcourt: { kind: 'signature', cost: 'standard', capacity: 1, scale: ['capacity'] },
  shaded: { kind: 'signature', cost: 'standard', capacity: 1, cells: 2, scale: ['capacity'] },
  panorama: { kind: 'signature', cost: 'standard', reach: 4, scale: ['reach'] },
  greywater: { kind: 'signature', cost: 'standard', spring: 0.25, scale: ['spring'] },
  express: { kind: 'signature', cost: 'standard', range: 2, scale: ['range'] },
  repairshop: { kind: 'signature', cost: 'standard', cut: 1, scale: ['cut'] },
  gossip: { kind: 'signature', cost: 'standard', happy: 0.1, scale: ['happy'] },
  greenhouse: { kind: 'signature', cost: 'standard', cells: 2, speed: 0.25, skip: 'growth is a stored time share; a speed set by where pieces stand would run growth backwards when one moves' },
  condenser: { kind: 'signature', cost: 'standard', spring: 0.25, scale: ['spring'] },
  growlights: { kind: 'signature', cost: 'standard', cells: 2 },
  selfcleaning: { kind: 'signature', cost: 'standard', water: 0.25, clean: 0.5, scale: ['clean'] },
  tracker: { kind: 'signature', cost: 'standard', boost: 0.25, cells: 1, scale: ['boost'] },
  silent: { kind: 'signature', cost: 'standard', skip: 'a turbine is neither industry nor noisy, so it would change nothing' },
  tallmast: { kind: 'signature', cost: 'standard', floors: 1, scale: ['floors'] },
  selfwatering: { kind: 'signature', cost: 'standard', slots: 3, skip: 'seed slots live only on basic plot pieces; an owned piece has no plot store' },
  overflow: { kind: 'signature', cost: 'standard', spring: 0.25, scale: ['spring'] },
  warmlight: { kind: 'signature', cost: 'standard' },
  searchlight: { kind: 'signature', cost: 'standard', light: 2, glare: 1, scale: ['light'] },
  solarlamp: { kind: 'signature', cost: 'standard' },
  quietpump: { kind: 'signature', cost: 'standard' },
  booster: { kind: 'signature', cost: 'standard', head: 1, power: 0.25, scale: ['head'] },
  longline: { kind: 'signature', cost: 'standard', reach: 2, scale: ['reach'] },
  splitter: { kind: 'signature', cost: 'standard', lines: 1, scale: ['lines'] },
  cleanburn: { kind: 'signature', cost: 'standard' },
  overdrive: { kind: 'signature', cost: 'standard', power: 1, cells: 2, scale: ['power'] },
  seedexchange: { kind: 'signature', cost: 'standard', cut: 1, cells: 2, scale: ['cut'], fromId: 15 },
  planterlip: { kind: 'signature', cost: 'standard', slots: 1, less: 0.25, fromId: 15 },
  twinrotor: { kind: 'signature', cost: 'standard', boost: 0.3, noise: 1, scale: ['boost'], fromId: 15 },
}; // draft: kind, families or service categories it rolls on, cost class (free, standard, premium, bargain: half price) and values by rarity; fromId: first owned piece id that may roll it, so older rolls stay; demand: units per footprint cell by utility, replacing SERVICE_DEMAND; signature: rolled only from SIGNATURE_POOLS, the stats in scale grow with rarity; skip: not built yet
// Extra traits by rarity (Run P1): every value is a draft; Arcology only, owned pieces
export const PIECE_TRAIT_COUNTS = {
  common: { top: 0, strong: 0, common: [1, 1] },
  rare: { top: 0, strong: 1, common: [1, 1] },
  landmark: { top: 0.35, strong: 2, common: [2, 3] },
  exotic: { top: 1, strong: 2, common: [0, 0] },
}; // draft: traits a piece has in all; top is a chance; a function or special counts as one strong, a Common's as its one
export const MORE_TRAITS_FROM = 101; // draft: first owned piece id that may roll the traits of Run B2, above every id given out before it went live
export const PIECE_TRAITS = {
  smalllet: { tier: 'common', rent: 1 },
  porchlamp: { tier: 'common', fits: 'dark', lamp: 1.5 },
  easybuild: { tier: 'common', fits: 'priced', cut: 1 },
  pleasant: { tier: 'common', happy: 0.2, cells: 1 },
  lowdraw: { tier: 'common', fits: 'draws', less: 0.25 },
  neatlines: { tier: 'common', fits: 'lines', bends: 1 },
  doorstep: { tier: 'common', perResident: 1, cells: 1, upTo: 2, fromId: MORE_TRAITS_FROM },
  cardtable: { tier: 'common', serves: ['leisure'], cells: 1, fromId: MORE_TRAITS_FROM },
  driptray: { tier: 'common', less: 0.25, needs: ['water'], touch: true, fromId: MORE_TRAITS_FROM },
  sparefuse: { tier: 'common', less: 0.25, needs: ['power'], touch: true, fromId: MORE_TRAITS_FROM },
  goodaddress: { tier: 'strong', perResident: 1, cells: 2, upTo: 4 },
  courtyard: { tier: 'strong', happy: 0.25, cells: 2 },
  thickwalls: { tier: 'strong', ignore: 1, cells: 1 },
  cistern: { tier: 'strong', less: 0.5, needs: ['water'], touch: true },
  battery: { tier: 'strong', less: 0.5, needs: ['power'], touch: true },
  pantry: { tier: 'strong', serves: ['food'], cells: 2 },
  gamescorner: { tier: 'strong', serves: ['leisure'], cells: 2 },
  cabletray: { tier: 'strong', bends: 2, touch: true },
  fairlet: { tier: 'strong', rent: 2, fromId: MORE_TRAITS_FROM },
  quickbuild: { tier: 'strong', fits: 'priced', cut: 2, fromId: MORE_TRAITS_FROM },
  leanbuild: { tier: 'strong', fits: 'draws', less: 0.5, fromId: MORE_TRAITS_FROM },
  brightlamp: { tier: 'strong', fits: 'dark', lamp: 2.5, fromId: MORE_TRAITS_FROM },
  frontsteps: { tier: 'strong', serves: ['social'], cells: 2, fromId: MORE_TRAITS_FROM },
  readingnook: { tier: 'strong', serves: ['culture'], cells: 2, fromId: MORE_TRAITS_FROM },
  finestaddress: { tier: 'top', perResident: 2, cells: 3, upTo: 6 },
  grandsquare: { tier: 'top', happy: 0.5, cells: 3 },
  everythingclose: { tier: 'top', serves: ['food', 'leisure', 'social'], cells: 3 },
  servicecore: { tier: 'top', less: 1, needs: ['water', 'power'], bends: 2, around: 1 },
  primelet: { tier: 'top', rent: 5, fromId: MORE_TRAITS_FROM },
  bargainbuild: { tier: 'top', fits: 'priced', cut: 4, fromId: MORE_TRAITS_FROM },
  quietquarter: { tier: 'top', ignore: 1, cells: 3, fromId: MORE_TRAITS_FROM },
  cookout: { tier: 'top', fits: 'grill', serves: ['food', 'social'], happy: 0.5, cells: 3, fromId: 15 },
  emberglow: { tier: 'festive', warmth: 1.5 },
  festivecheer: { tier: 'festive', happy: 0.25, cells: 3, festive: true },
  winterlet: { tier: 'festive', perResident: 1, cells: 3, upTo: 4, festive: true },
  snowproud: { tier: 'festive', happy: 0.25, cells: 2, snow: true },
  tinsel: { tier: 'festive', happy: 0.5, cells: 1, festive: true, fromId: MORE_TRAITS_FROM },
  mulledwelcome: { tier: 'festive', serves: ['social'], cells: 2, festive: true, fromId: MORE_TRAITS_FROM },
}; // draft: fits: what the family must have; touch: pieces sharing a face; around: every piece within so many cells, corners and edges too; upTo: residents paid for at most; festive: festive residents only; snow: only with snow near; fromId: first piece id that may roll it, for traits added later
export const FESTIVE_TRAIT_CLASHES = {
  // Cold things never give off warmth
  igloo: ['emberglow'], icepalace: ['emberglow'], snowglobe: ['emberglow'], snowmachine: ['emberglow'], snowfence: ['emberglow'], icerink: ['emberglow', 'porchlamp', 'brightlamp'],
  // Heat sources already warm further, and nothing about them loves snow
  hearth: ['emberglow', 'snowproud'], chimneystack: ['emberglow', 'snowproud'], boilerroom: ['emberglow', 'snowproud'],
  // The Humbug wants no cheer, no company and no lights
  humbugcave: ['festivecheer', 'winterlet', 'porchlamp', 'brightlamp', 'tinsel', 'mulledwelcome'],
  // Lit already
  treeplaza: ['porchlamp', 'brightlamp'],
}; // draft: traits a festive piece never carries
export const BARBECUE_CHANCE = 0.06; // draft: share of owned balconies with a barbecue and the Cookout trait
export const TRAIT_LEAST_DEMAND = 0.25; // an amenity a trait eases still draws this much
export const FESTIVE_FAVOURITES = { gingerbread: ['gingerbreadhouse', 'gingerbreadmansion'], elf: ['elfbunkhouse'], snowman: ['igloo'] }; // festive homes each kind loves, Arcology only
export const FESTIVE_FAVOURITE_HAPPY = 0.5; // draft: happiness for living in one
export const SIGNATURE_CHANCE = { common: 0.4, rare: 0.6, landmark: 0.8, exotic: 1 }; // draft (Run M2): chance a piece with a signature pool rolls from it instead of the shared functions
export const SIGNATURE_SCALE = { common: 1, rare: 1.5, landmark: 2, exotic: 3 }; // draft (Run M2): signature values times this by rarity
export const SIGNATURE_STEPS = { upTo: 1, lit: 1, capacity: 1, boost: 0.05, reach: 1, spring: 0.25, range: 1, cut: 1, happy: 0.05, clean: 0.25, floors: 1, light: 1, head: 1, lines: 1, power: 0.25 }; // scaled signature values round to these
export const SIGNATURE_POOLS = {
  canteen: ['soupkitchen'], foodstall: ['latenight'], teahouse: ['teagarden'], clinic: ['nightclinic'], pharmacy: ['dispensary'], bathhouse: ['hotspring'],
  school: ['afterschool'], library: ['readingroom'], arcade: ['neon'], gym: ['rooftopcourt'], playground: ['shaded'], lookout: ['panorama'],
  laundromat: ['greywater'], courier: ['express'], workshop: ['repairshop'], barber: ['gossip'], shrine: ['shrineofcalm'], plant: ['greenhouse', 'condenser', 'growlights', 'seedexchange'],
  solar: ['selfcleaning', 'tracker'], turbine: ['silent', 'tallmast', 'twinrotor'], raincatcher: ['selfwatering', 'overflow', 'planterlip'], floodlight: ['warmlight', 'searchlight', 'solarlamp'],
  pumproom: ['quietpump', 'booster'], smallpump: ['booster'], pumptank: ['booster'], powerroom: ['longline', 'splitter'], generator: ['cleanburn', 'overdrive'],
}; // draft (Run M2): traits only this family rolls; skipped ones are never rolled; Quiet only on the pump room, the one noisy pump
export const SIGNATURE_SHADE_FAMILIES = ['planter']; // Shaded: pieces that give shade (there is no tree piece)
export const SIGNATURE_CALM = ['cleanburn']; // traits whose piece never counts as industry or smoke
export const SIGNATURE_HUSHED = ['quietpump']; // traits whose piece never counts as noise
export const SIGNATURE_SOURCES = ['greywater', 'condenser', 'overflow']; // traits that add a water source port
export const SIGNATURE_PLANTERS = ['teagarden', 'planterlip']; // traits with a built-in planter box of seed slots (Run M3)
export const PLANTER_BOX_SLOTS = 1; // seed slots across a built-in planter box
export const PLANTER_BOX_READS = 'planter'; // plot type crops read a planter box as
export const PLANTER_BOX_MM = [2.2, 0.4, 2.4, 0.5]; // built-in planter box half size, wall, height, soil below the rim
export const PLANTER_BOX_AT = { teahouse: [9, 9, 1.6], raincatcher: [5, 5, 2] }; // box middle in the piece's first cell and its floor, mm
export const SERVICE_RENT = 1; // draft: Bricks of rent per resident a working amenity serves
export const SERVICE_RANGE = { spirit: 2, care: 3, services: 3, food: 4, learning: 4, leisure: 5 }; // draft (Run F4): cells from an amenity to a served home, by category
export const ENTRANCE_PORT_WEIGHT = 0.5; // draft: extra pick weight of a face with a port when an amenity's entrance is rolled (each face weighs 1)
export const EXTRA_NEED_TIERS = { easy: ['water', 'power', 'quiet', 'lit'], medium: ['staff', 'farm', 'open', 'nextto'], hard: ['walk', 'high'] }; // draft: extra amenity requirements by how hard they are
export const EXTRA_NEED_RULES = {
  common: { counts: [0, 1], weights: [0.85, 0.15], tiers: ['easy'], hard: 0 },
  rare: { counts: [1], weights: [1], tiers: ['easy', 'medium'], hard: 0 },
  landmark: { counts: [1, 2], weights: [0.5, 0.5], tiers: ['easy', 'medium', 'hard'], hard: 0 },
  exotic: { counts: [2, 3], weights: [0.5, 0.5], tiers: ['easy', 'medium', 'hard'], hard: 1 },
}; // draft: extra requirements by rarity: how many (weighted), from which tiers, at least this many hard ones
export const EXTRA_NEED_CELLS = { quiet: 2, farm: 3, nextto: 2, lit: 2 }; // draft: cells each extra requirement measures within
export const EXTRA_NEED_HIGH_FLOOR = 3; // draft: the high floor requirement, this floor or higher (floors count from 1)
export const RANGE_MODIFIER_CHANCE = { common: 0.2, rare: 0.35, landmark: 0.5, exotic: 1 }; // draft: chance an amenity rolls a range modifier
export const RANGE_MODIFIERS = { wide: { range: 1 }, long: { range: 2, power: true }, close: { range: -1, capacity: 1 } }; // draft: Wide reach, Long reach (needs power), Close-knit
export const SERVICE_CAPACITY = { common: 2, rare: 3, landmark: 5, exotic: 8 }; // draft: residents an amenity serves
export const SERVICE_CAPACITY_PER_CELL = 1; // draft: more served per footprint cell past the first
export const SERVICE_FARM_BONUS = 2; // draft: Food capacity added by a farm or planter nearby
export const SERVICE_FARM_CELLS = 3; // draft: cells a farm or planter counts within for Food
export const SERVICE_FARM_FAMILIES = ['farm', 'planter']; // farms and planters for the Food bonus
export const SERVICE_STAFF = 3; // draft: housed residents within range a Learning amenity needs
export const SERVICE_DEMAND = { water: 0.25, power: 0.25 }; // draft: units an amenity draws per footprint cell for each utility it needs; a function's own demand replaces it
export const SERVICE_CATEGORIES = {
  care: ['clinic', 'pharmacy', 'bathhouse'],
  food: ['foodstall', 'canteen', 'teahouse'],
  learning: ['school', 'library'],
  leisure: ['arcade', 'gym', 'playground', 'lookout'],
  services: ['laundromat', 'courier', 'workshop', 'barber'],
  spirit: ['shrine'],
}; // service categories; a resident counts once per category
export const SERVICE_NEEDS = {
  clinic: ['water', 'power'], pharmacy: ['water', 'power'], bathhouse: ['water', 'power'],
  foodstall: ['water'], canteen: ['water'], teahouse: ['water'],
  school: ['power', 'staff'], library: ['power', 'staff'],
  arcade: ['power'], gym: ['power'], playground: ['ground'], lookout: ['open'],
  laundromat: ['water'], courier: ['power'], workshop: ['power'], barber: ['power'],
  shrine: [],
}; // what makes an amenity work: water, power (through its ports), staff, ground (ground floor or terrace), open (nothing above); extra ones roll from EXTRA_NEED_TIERS

// Release
export const ARCH_TRIES = { unit: [0, 0, 0], block: [2, 3, 4], mega: [1, 1, 2] }; // draft: arches the generator adds across gaps, by scale and density
export const VERSION = '0.5.47'; // shown on the title stamp and the profile menu
export const FEEDBACK_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSdRv6_DM6RO6fGZY2v8I9CXF0UzFmWZWSX6ucmEwkdcC7Fi_g/viewform?usp=pp_url&entry.1080053549=PLAYER&entry.431350980=VERSION'; // feedback form; PLAYER and VERSION are filled in (js/ui/feedback.js)
export const SITE_URL = 'https://arcopuzzle.github.io/'; // public address; share tags in index.html follow it (tools/site-address.js)
export const MOVED_NOTE_UNTIL = '2027-03-01'; // draft: the sign-in form mentions the new address before this day
export const PHONE_SHORT_SIDE_UNDER = 600; // CSS px: a touch screen with a shorter side under this is a phone, from it on a tablet

// Amenity colours by category, life layer only (render, never printed)
export const AMENITY_COLOURS = {
  careTeal: 0x8fc4b8, // Care: pale teal
  careWhite: 0xf3f1ea, // Care: white
  foodRed: 0xb63a2a, // Food: warm red
  foodOchre: 0xd49a2c, // Food: ochre
  learnBlue: 0x2c5b8f, // Learning: blueprint blue
  learnPale: 0xd6e2ee, // Learning: pale blue paper
  leisurePink: 0xe0457b, // Leisure: bright pink
  leisureLime: 0x9ccc3c, // Leisure: lime
  leisureCyan: 0x34b3d0, // Leisure: cyan
  serviceYellow: 0xe8b923, // Services: utility yellow
  serviceGrey: 0x5f6469, // Services: grey
  spiritRed: 0xd8432a, // Spirit: vermilion
  careCross: 0x3f9a62, // Pharmacy: green cross
  leisureNeon: 0xff7aa8, // Leisure: lit sign tubes, glow at night
};
export const AMENITY_REACH_MM = 6; // farthest an amenity part reaches past its cells
export const AMENITY_CAP_SHARE = 0.75; // share of lone amenities showing their roof feature
export const AMENITY_DETAIL_CHANCE = 0.7; // chance each optional life detail appears
export const AMENITY_TONE_STEPS = [0, 0.12, -0.12]; // accent tone shifts, share toward white or black
export const AMENITY_FIXED_TONES = ['leisureNeon', 'careCross']; // colours that never shift
export const AMENITY_AWNING_REACH = [0.75, 1]; // awning reach share range
export const DEBUG_HASH = '#debug-animations'; // the one route to the animation replays, linked from nowhere
export const DEBUG_OFFLINE = ['owned', 'reward', 'pickReward', 'openDelivery']; // endpoints the replays never reach
export const MODULE_TEST_HASH = '#debug-modules'; // the one route to the module test page, linked from nowhere
export const MODULE_TEST_SUPPLY = 999; // units every source gives with unlimited supply on
export const MODULE_TEST_INSTANT_MS = 864e6; // how far back a plant is set when grown instantly
export const MODULE_TEST_SIZES = { balcony: ['1x1', '1x2'] }; // test pieces in more than one size: Common the first, rarer tiers the second
export const MODULE_TEST_SEED = 4242; // Arcology seed of the test plinth
export const MODULE_TEST_STREAM = { line: -4, from: 2, to: -6 }; // test stream: cell column x, first and rim cell y, flowing south
