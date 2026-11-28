// Every tuning number of Sproutcraft in one place: the world's size, the block kinds, the three seed
// types, how fast each one grows, the frost-night clock and the player's body. Tiles are the unit of
// length, seconds the unit of time.

/** The fixed simulation step, in seconds. */
export const STEP = 1 / 60;
/** The drawing surface, in pixels; the canvas is scaled to the window. */
export const VIEW = { width: 1280, height: 720 };
/** One tile on screen, in pixels. */
export const TILE = 40;
/** The world, in tiles, and the row the rolling surface turns around. */
export const WORLD = { width: 64, height: 32, surface: 13 };
/** Harvest this many gem-blossoms before the frost-night timer runs out. */
export const GOAL_GEMS = 6;
/** Seconds until the frost night arrives and the run fails. */
export const RUN_SECONDS = 120;
/** One full day and night, in seconds: daylight, dusk, night, dawn. Growth only happens in daylight. */
export const SKY_CYCLE = { day: 32, dusk: 5, night: 16, dawn: 5 };
export const SKY_TOTAL = SKY_CYCLE.day + SKY_CYCLE.dusk + SKY_CYCLE.night + SKY_CYCLE.dawn;
/** The last stretch of the timer, when frost starts to gather and the HUD turns urgent. */
export const FROST_WARNING = 20;
/** How long one watering keeps a soil tile damp, in seconds. */
export const WET_SECONDS = 18;
/** Watering-can charges, and how close a pond has to be to refill them. */
export const CAN_CHARGES = 8;
export const CAN_REFILL_RANGE = 2.2;

export const AIR = 0;
export const SOIL = 1;
export const ROCK = 2;
export const BEDROCK = 3;
export const WATER = 4;
export const WOOD = 5;
export const SLATE = 6;
export const GLIMMER = 7;
export const POD = 8;

/** Each block kind: its name, its flat colour, whether it stops the player and whether it can be mined. */
export const BLOCKS = [
  { name: 'Air', color: null, solid: false },
  { name: 'Soil', color: '#7d5233', solid: true },
  { name: 'Rock', color: '#6c7078', solid: true },
  { name: 'Deep rock', color: '#3a3c44', solid: true },
  { name: 'Pond water', color: '#3f9fc4', solid: false },
  { name: 'Barkwood', color: '#b07b45', solid: true },
  { name: 'Slateblock', color: '#98a1ac', solid: true },
  { name: 'Glimmerblock', color: '#63e0d4', solid: true },
  { name: 'Seed pod', color: '#c58bd8', solid: true },
];

/** The three things a seed can become: the block it harvests as, its growth time, its score value. */
export const PLANT_TYPES = {
  wood: { label: 'Barkwood sprout', block: WOOD, seconds: 7, score: 12, seed: 'wood', tint: '#7fbf5a' },
  stone: { label: 'Slate shrub', block: SLATE, seconds: 10, score: 30, seed: 'stone', tint: '#a9b6b0' },
  gem: { label: 'Gem-blossom', block: GLIMMER, seconds: 13, score: 120, seed: 'gem', tint: '#7ef2e0' },
};
/** Growth pauses entirely at night; at dusk and dawn it slows to this share. */
export const NIGHT_GROWTH = 0;

/** The seven hotbar slots, in order. Seeds first, then the can, then the harvested blocks. */
export const HOTBAR = [
  { id: 'seed-wood', kind: 'seed', plant: 'wood', label: 'Barkwood seeds', key: '1' },
  { id: 'seed-stone', kind: 'seed', plant: 'stone', label: 'Slate seeds', key: '2' },
  { id: 'seed-gem', kind: 'seed', plant: 'gem', label: 'Glimmer seeds', key: '3' },
  { id: 'can', kind: 'can', label: 'Watering can', key: '4' },
  { id: 'block-wood', kind: 'block', block: WOOD, label: 'Barkwood', key: '5' },
  { id: 'block-stone', kind: 'block', block: SLATE, label: 'Slateblock', key: '6' },
  { id: 'block-gem', kind: 'block', block: GLIMMER, label: 'Glimmerblock', key: '7' },
];
export const START_SEEDS = { wood: 6, stone: 4, gem: 3 };
export const PLAYER = { width: 0.7, height: 1.6, speed: 5.6, jump: 10.6, gravity: 30, reach: 4.2 };
/** After harvesting this plant, how many more seeds it leaves behind. */
export const SEED_REFUND = { wood: 1, stone: 1, gem: 2 };
export const MUTE_KEY = 'sproutcraft-muted';
