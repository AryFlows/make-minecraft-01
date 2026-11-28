// The world and its soil: a rolling block grid generated from the seed, the pond that refills the
// watering can, buried seed pods to find, and the plants. This is where the twist lives: a planted
// seed only advances while its soil is damp and the sun is up, and a ripe plant is a block to harvest.
import { AIR, BEDROCK, CAN_REFILL_RANGE, PLANT_TYPES, ROCK, SOIL, WATER, WET_SECONDS, WORLD } from './config.js';
import { cellNoise } from './random.js';

const MAX_PLANTS = 512;

export function createWorld(random) {
  const w = WORLD.width;
  const h = WORLD.height;
  const cells = new Uint8Array(w * h);
  const moisture = new Float32Array(w * h);
  const state = { cells, moisture, surface: new Int16Array(w), plants: [], pods: 0, dampCells: [] };
  const plantMap = new Map();
  const key = (x, y) => y * w + x;
  const plantKey = (x, y) => `${x},${y}`;

  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const get = (x, y) => (inside(x, y) ? cells[key(x, y)] : BEDROCK);
  const set = (x, y, id) => {
    if (inside(x, y)) cells[key(x, y)] = id;
  };
  const solid = (x, y) => (inside(x, y) ? [false, true, true, true, false, true, true, true, true][get(x, y)] : true);
  const soilAt = (x, y) => get(x, y) === SOIL;

  function generate() {
    cells.fill(AIR);
    moisture.fill(0);
    plantMap.clear();
    state.plants.length = 0;
    state.dampCells.length = 0;
    state.pods = 0;

    // Rolling ground: a random walk clamped around the surface row, then a crust of soil over rock.
    let ground = WORLD.surface;
    for (let x = 0; x < w; x += 1) {
      ground += Math.round((random() - 0.5) * 2);
      ground = Math.max(WORLD.surface - 3, Math.min(WORLD.surface + 3, ground));
      state.surface[x] = ground;
      for (let y = ground; y < h; y += 1) {
        const depth = y - ground;
        set(x, y, depth < 4 ? SOIL : ROCK);
      }
      set(x, h - 1, BEDROCK);
      set(x, h - 2, BEDROCK);
    }

    // A pond, two tiles deep, so the can can be refilled: the soil around it stays damp for free.
    const pondX = 10 + Math.floor(random() * (w - 20));
    const pondHalf = 2 + Math.floor(random() * 2);
    for (let dx = -pondHalf; dx <= pondHalf; dx += 1) {
      const x = pondX + dx;
      const top = state.surface[x];
      const depth = dx === -pondHalf || dx === pondHalf ? 1 : 2;
      for (let d = 0; d < depth; d += 1) set(x, top + d, WATER);
      for (let d = depth; d < 4; d += 1) set(x, top + d, SOIL);
    }
    for (let x = pondX - pondHalf - 3; x <= pondX + pondHalf + 3; x += 1) {
      for (let y = 0; y < h; y += 1) if (get(x, y) === WATER) state.dampCells.push([x, y]);
    }

    // Buried seed pods in small pockets of air: dig for them and the next planting is free.
    for (let pod = 0; pod < 5; pod += 1) {
      const cx = 6 + Math.floor(random() * (w - 12));
      const cy = state.surface[cx] + 7 + Math.floor(random() * (h - WORLD.surface - 12));
      for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) set(cx + dx, cy + dy, AIR);
      set(cx, cy, 8);
      state.pods += 1;
    }

    // Wild plants, so the world already shows the twist: some young, some ripe, one glimmer far off.
    const wild = ['wood', 'stone', 'wood', 'stone', 'gem', 'wood'];
    for (let i = 0; i < wild.length; i += 1) {
      const x = 8 + Math.floor(((i + 0.5) / wild.length) * (w - 16) + (random() - 0.5) * 5);
      const y = surfaceTopAt(x) - 1;
      if (y > 2 && get(x, y) === AIR) {
        const sprout = plant(x, y, wild[i], i === 4 ? 0.72 : random() * 0.85);
        if (sprout) moisture[key(x, y + 1)] = Math.max(moisture[key(x, y + 1)], 6);
      }
    }
  }

  /** Grow a plant in an empty cell that sits on soil; `progress` starts it part-way through. */
  function plant(x, y, type, progress = 0) {
    if (!inside(x, y) || get(x, y) !== AIR || plantMap.has(plantKey(x, y))) return null;
    if (get(x, y + 1) !== SOIL) return null;
    const entry = { x, y, type, progress: Math.min(1, progress), stage: stageOf(progress), sway: plantMap.size * 1.7 };
    state.plants.push(entry);
    plantMap.set(plantKey(x, y), entry);
    if (state.plants.length > MAX_PLANTS) state.plants.shift();
    return entry;
  }

  function plantAt(x, y) {
    return plantMap.get(plantKey(x, y)) ?? null;
  }

  function removePlant(entry) {
    const at = state.plants.indexOf(entry);
    if (at >= 0) state.plants.splice(at, 1);
    plantMap.delete(plantKey(entry.x, entry.y));
  }

  /** Pour one watering on a soil cell; returns true when it was dry soil and took the water. */
  function water(x, y, seconds = WET_SECONDS) {
    if (get(x, y) !== SOIL) return false;
    const i = key(x, y);
    const before = moisture[i];
    moisture[i] = Math.max(before, seconds);
    return moisture[i] > before;
  }

  /** Mine a block out of the grid. Rock crumbles to nothing; ore-like blocks return their id. */
  function mine(x, y) {
    if (!inside(x, y)) return AIR;
    const id = get(x, y);
    if (id === AIR || id === SOIL || id === BEDROCK || id === WATER) return AIR;
    set(x, y, AIR);
    return id;
  }

  function place(x, y, id) {
    if (!inside(x, y) || get(x, y) !== AIR || plantMap.has(plantKey(x, y))) return false;
    set(x, y, id);
    return true;
  }

  /** The first solid cell in a column (the surface, or a placed block above it). */
  function surfaceTopAt(x) {
    for (let y = 0; y < h; y += 1) if (solid(x, y)) return y;
    return h - 1;
  }

  function nearWater(cx, cy) {
    const r = Math.ceil(CAN_REFILL_RANGE);
    for (let y = cy - r; y <= cy + r; y += 1) {
      for (let x = cx - r; x <= cx + r; x += 1) {
        if (get(x, y) === WATER && Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= CAN_REFILL_RANGE) return true;
      }
    }
    return false;
  }

  /** How wet the soil under (x,y) is, in seconds of damp left. */
  function wetnessAt(x, y) {
    if (!inside(x, y)) return 0;
    const moist = moisture[key(x, y)];
    if (get(x, y) !== SOIL) return 0;
    if (moist > 0) return moist;
    for (const [wx, wy] of state.dampCells) {
      if (Math.abs(wx - x) <= 3 && Math.abs(wy - y) <= 2) return 1;
    }
    return 0;
  }

  /**
   * Let time pass: soil dries, the pond keeps its banks damp, and every planted seed advances a
   * little when its soil is wet and daylight is reaching it. Returns the stage-ups for the caller
   * to celebrate.
   */
  function update(dt, daylight) {
    const events = [];
    for (let i = 0; i < cells.length; i += 1) if (moisture[i] > 0) moisture[i] = Math.max(0, moisture[i] - dt);

    for (const plant of state.plants) {
      if (plant.progress >= 1) continue;
      const wet = wetnessAt(plant.x, plant.y + 1) > 0;
      if (!wet || daylight <= 0) continue;
      plant.progress = Math.min(1, plant.progress + (dt * daylight) / PLANT_TYPES[plant.type].seconds);
      const stage = stageOf(plant.progress);
      if (stage !== plant.stage) {
        plant.stage = stage;
        events.push({ type: stage >= 3 ? 'ripe' : 'stage', plant });
      }
    }
    return events;
  }

  generate();
  return {
    state,
    width: w,
    height: h,
    get,
    set,
    solid,
    soilAt,
    plant,
    plantAt,
    removePlant,
    water,
    wetnessAt,
    mine,
    place,
    surfaceTopAt,
    nearWater,
    update,
    generate,
    stageAt: (x, y) => {
      const p = plantAt(x, y);
      return p ? p.stage : -1;
    },
  };
}

/** The four visible growth stages: seed mound, sprout, bud, ripe block-plant. */
export function stageOf(progress) {
  if (progress >= 1) return 3;
  if (progress >= 0.62) return 2;
  if (progress >= 0.28) return 1;
  return 0;
}

/** A stable texture value for the renderer, exported here so the world and art agree per cell. */
export function textureAt(x, y, salt) {
  return cellNoise(x, y, salt);
}
