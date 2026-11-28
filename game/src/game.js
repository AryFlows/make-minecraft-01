// The rules of one run: the world, the gardener, the seeds carried, the water in the can, the
// gem-blossoms harvested, the frost-night clock and how a run ends. One step lets time pass and
// advances the body; a click acts on whatever cell the mouse points at.
import {
  AIR,
  BLOCKS,
  CAN_CHARGES,
  FROST_WARNING,
  GLIMMER,
  GOAL_GEMS,
  HOTBAR,
  PLANT_TYPES,
  POD,
  ROCK,
  RUN_SECONDS,
  SEED_REFUND,
  SKY_CYCLE,
  SKY_TOTAL,
  SLATE,
  SOIL,
  START_SEEDS,
  TILE,
  VIEW,
  WATER,
  WOOD,
} from './config.js';
import { createPlayer } from './player.js';
import { createWorld } from './world.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

export function createGame(random, audio) {
  const world = createWorld(random);
  const player = createPlayer(world);
  const camera = { x: 0, y: 0 };
  const particles = [];
  const floaters = [];
  const run = {
    mode: MODE_TITLE,
    timeLeft: RUN_SECONDS,
    elapsed: 0,
    gems: 0,
    score: 0,
    slot: 0,
    seeds: { ...START_SEEDS },
    carried: { wood: 0, stone: 0, gem: 0 },
    water: CAN_CHARGES,
    planted: 0,
    harvested: 0,
    message: '',
    messageT: 0,
    warned: false,
    phase: 'day',
  };

  function reset() {
    world.generate();
    const spawnX = Math.floor(world.width / 2);
    player.spawn(spawnX);
    particles.length = 0;
    floaters.length = 0;
    Object.assign(run, {
      timeLeft: RUN_SECONDS,
      elapsed: 0,
      gems: 0,
      score: 0,
      slot: 0,
      seeds: { ...START_SEEDS },
      carried: { wood: 0, stone: 0, gem: 0 },
      water: CAN_CHARGES,
      planted: 0,
      harvested: 0,
      message: '',
      messageT: 0,
      warned: false,
      phase: 'day',
    });
    follow(1);
  }

  function say(text) {
    run.message = text;
    run.messageT = 0;
  }

  /** Ease the camera toward the gardener, kept inside the world. */
  function follow(rate) {
    const b = player.body;
    const tx = (b.x + 0.35) * TILE - VIEW.width / 2;
    const ty = (b.y + 0.8) * TILE - VIEW.height / 2;
    camera.x += (tx - camera.x) * rate;
    camera.y += (ty - camera.y) * rate;
    camera.x = Math.max(0, Math.min(world.width * TILE - VIEW.width, camera.x));
    camera.y = Math.max(0, Math.min(world.height * TILE - VIEW.height, camera.y));
  }

  /** The cell under a point of the screen. */
  function cellAt(px, py) {
    return { x: Math.floor((px + camera.x) / TILE), y: Math.floor((py + camera.y) / TILE) };
  }

  /** The current sky: how much daylight reaches the plants and how close the frost is. */
  function sky() {
    const t = run.elapsed % SKY_TOTAL;
    let daylight = 1;
    let phase = 'day';
    if (t < SKY_CYCLE.day) daylight = 1;
    else if (t < SKY_CYCLE.day + SKY_CYCLE.dusk) {
      daylight = 1 - (t - SKY_CYCLE.day) / SKY_CYCLE.dusk;
      phase = 'dusk';
    } else if (t < SKY_CYCLE.day + SKY_CYCLE.dusk + SKY_CYCLE.night) {
      daylight = 0;
      phase = 'night';
    } else {
      daylight = (t - SKY_CYCLE.day - SKY_CYCLE.dusk - SKY_CYCLE.night) / SKY_CYCLE.dawn;
      phase = 'dawn';
    }
    const frost = run.timeLeft <= FROST_WARNING ? Math.min(1, 1 - run.timeLeft / FROST_WARNING) : 0;
    return { daylight, phase, t, frost, dayLength: SKY_TOTAL };
  }

  function burst(cell, color, count = 8, spread = 2.6) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (0.4 + Math.random() * 0.9) * spread;
      particles.push({
        x: (cell.x + 0.5) * TILE,
        y: (cell.y + 0.5) * TILE,
        vx: Math.cos(angle) * speed * 60,
        vy: Math.sin(angle) * speed * 60 - 40,
        life: 0.45 + Math.random() * 0.5,
        max: 1,
        color,
        size: 2 + Math.random() * 3,
        gravity: 260,
      });
    }
  }

  function floatText(cell, text, color) {
    floaters.push({ x: (cell.x + 0.5) * TILE, y: cell.y * TILE - 4, text, color, life: 1.2 });
  }

  /** Pour the can on the soil a cell belongs to (the cell itself, or the soil under a sprout). */
  function waterCell(cell) {
    let soil = null;
    if (world.get(cell.x, cell.y) === SOIL) soil = cell;
    else if (world.get(cell.x, cell.y) === AIR && world.get(cell.x, cell.y + 1) === SOIL) soil = { x: cell.x, y: cell.y + 1 };
    if (!soil) {
      say('Water soaks into soil, not rock.');
      audio?.play('error');
      return false;
    }
    if (!player.reaches(soil.x, soil.y)) return false;
    if (run.water <= 0) {
      say('The can is empty — refill it at the pond.');
      audio?.play('error');
      return false;
    }
    if (!world.water(soil.x, soil.y)) {
      say('That patch is already damp.');
      return false;
    }
    run.water -= 1;
    burst({ x: soil.x, y: soil.y }, '#7fd4ff', 7, 1.6);
    audio?.play('water');
    say('Soil watered — it will hold for a little while.');
    return true;
  }

  function plantSeed(cell, type) {
    if (run.seeds[type] <= 0) {
      say(`No ${PLANT_TYPES[type].label.toLowerCase()} seeds left.`);
      audio?.play('error');
      return false;
    }
    if (world.get(cell.x, cell.y) !== AIR) {
      say('Seeds need an empty patch above soil.');
      audio?.play('error');
      return false;
    }
    if (world.get(cell.x, cell.y + 1) !== SOIL) {
      say('Seeds only take root in soil.');
      audio?.play('error');
      return false;
    }
    if (world.plantAt(cell.x, cell.y)) return false;
    if (!player.reaches(cell.x, cell.y)) return false;
    if (!world.plant(cell.x, cell.y, type, 0)) return false;
    run.seeds[type] -= 1;
    run.planted += 1;
    burst(cell, PLANT_TYPES[type].tint, 6, 1.4);
    audio?.play('plant');
    const wet = world.wetnessAt(cell.x, cell.y + 1) > 0;
    say(wet ? `${PLANT_TYPES[type].label} planted — it is growing.` : `${PLANT_TYPES[type].label} planted — water the soil!`);
    return true;
  }

  function harvest(entry) {
    const recipe = PLANT_TYPES[entry.type];
    world.removePlant(entry);
    const blockKey = entry.type;
    run.carried[blockKey] += 1;
    run.seeds[blockKey] += SEED_REFUND[entry.type];
    run.harvested += 1;
    run.score += recipe.score;
    burst(entry, recipe.tint, entry.type === 'gem' ? 22 : 12, entry.type === 'gem' ? 3.4 : 2.4);
    floatText(entry, `+${recipe.score}`, entry.type === 'gem' ? '#8ffff0' : '#ffffff');
    if (entry.type === 'gem') {
      run.gems += 1;
      audio?.play('gem');
      if (run.gems >= GOAL_GEMS) {
        run.score += Math.floor(run.timeLeft) * 4;
        run.mode = MODE_WON;
        run.message = 'Every gem-blossom is gathered!';
        audio?.play('win');
        return;
      }
      say(`Gem-blossom ${run.gems} of ${GOAL_GEMS} — keep them coming!`);
    } else {
      audio?.play('harvest');
      say(`Harvested ${recipe.label} — ${recipe.score} points.`);
    }
  }

  /** A click in the world: left acts with the selected slot, right always pours water. */
  function click(button, px, py) {
    if (run.mode !== MODE_PLAY) return;
    const cell = cellAt(px, py);
    if (cell.x < 0 || cell.y < 0 || cell.x >= world.width || cell.y >= world.height) return;
    if (button === 2) {
      waterCell(cell);
      return;
    }

    const entry = world.plantAt(cell.x, cell.y);
    if (entry) {
      if (entry.stage >= 3) {
        if (player.reaches(cell.x, cell.y)) harvest(entry);
        return;
      }
      if (HOTBAR[run.slot].kind === 'can') {
        waterCell(cell);
        return;
      }
      const wet = world.wetnessAt(entry.x, entry.y + 1) > 0;
      const daylight = sky().daylight;
      if (!wet) say('It is thirsty — right-click the soil to water it.');
      else if (daylight <= 0) say('It sleeps through the night; it grows in daylight.');
      else say(`${PLANT_TYPES[entry.type].label}: still growing.`);
      audio?.play('error');
      return;
    }

    const block = world.get(cell.x, cell.y);
    if (block === POD) {
      world.mine(cell.x, cell.y);
      run.seeds.wood += 2;
      run.seeds.stone += 1;
      if (random() < 0.5) run.seeds.gem += 1;
      run.score += 15;
      burst(cell, '#d9a7ef', 14, 2.4);
      floatText(cell, '+15', '#e5b6f5');
      audio?.play('pod');
      say(`Seed pod cracked open — ${run.seeds.gem > 0 ? 'seeds for the next sowing.' : 'more seeds for the farm.'}`);
      return;
    }
    if (block === WOOD || block === SLATE || block === GLIMMER || block === ROCK) {
      if (!player.reaches(cell.x, cell.y)) return;
      world.mine(cell.x, cell.y);
      if (block === WOOD) run.carried.wood += 1;
      if (block === SLATE) run.carried.stone += 1;
      if (block === GLIMMER) run.carried.gem += 1;
      burst(cell, BLOCKS[block].color, block === GLIMMER ? 12 : 6, 1.8);
      audio?.play(block === GLIMMER ? 'gem' : 'break');
      return;
    }

    const slot = HOTBAR[run.slot];
    if (slot.kind === 'seed') {
      if (player.reaches(cell.x, cell.y)) plantSeed(cell, slot.plant);
      return;
    }
    if (slot.kind === 'can') {
      waterCell(cell);
      return;
    }
    if (slot.kind === 'block') {
      const count = blockIdCount(slot.block);
      if (count <= 0) {
        say(`No ${BLOCKS[slot.block].name} blocks yet — harvest a ripe plant.`);
        audio?.play('error');
        return;
      }
      if (world.get(cell.x, cell.y) !== AIR || world.plantAt(cell.x, cell.y)) return;
      if (!player.reaches(cell.x, cell.y) || player.overlaps(cell.x, cell.y)) return;
      const touch =
        world.solid(cell.x - 1, cell.y) || world.solid(cell.x + 1, cell.y) || world.solid(cell.x, cell.y - 1) || world.solid(cell.x, cell.y + 1);
      if (!touch) {
        say('Blocks need a neighbour to sit against.');
        return;
      }
      world.place(cell.x, cell.y, slot.block);
      run.carried[blockKeyOf(slot.block)] -= 1;
      burst(cell, BLOCKS[slot.block].color, 5, 1.2);
      audio?.play('place');
    }
  }

  function blockKeyOf(id) {
    return id === WOOD ? 'wood' : id === SLATE ? 'stone' : 'gem';
  }

  function blockIdCount(id) {
    return run.carried[blockKeyOf(id)] ?? 0;
  }

  /** One fixed step of play: the clock, the body, the soil, the plants and the particles. */
  function step(dt, controls) {
    if (run.mode !== MODE_PLAY) {
      stepEffects(dt);
      return;
    }
    run.messageT += dt;
    run.elapsed += dt;
    run.timeLeft = Math.max(0, run.timeLeft - dt);
    if (run.timeLeft <= 0) {
      run.mode = MODE_LOST;
      run.message = 'The frost night has come.';
      audio?.play('lose');
      return;
    }
    if (!run.warned && run.timeLeft <= FROST_WARNING) {
      run.warned = true;
      say('The frost is gathering — harvest what you can!');
      audio?.play('error');
    }
    const currentSky = sky();
    if (currentSky.phase !== run.phase) {
      run.phase = currentSky.phase;
      if (currentSky.phase === 'night') say('Night falls — plants only grow in daylight.');
      if (currentSky.phase === 'dawn') say('Dawn breaks — growth resumes.');
    }
    player.update(dt, controls.move, controls.jump);
    for (const event of world.update(dt, currentSky.daylight)) {
      if (event.type === 'stage') {
        burst({ x: event.plant.x, y: event.plant.y }, PLANT_TYPES[event.plant.type].tint, 3, 0.9);
      } else {
        burst({ x: event.plant.x, y: event.plant.y }, '#fff3b0', 8, 1.6);
        audio?.play('bloom');
      }
    }

    const b = player.body;
    if (run.water < CAN_CHARGES && world.nearWater(b.x + 0.35, b.y + 0.8)) {
      run.water = CAN_CHARGES;
      say('Can refilled at the pond.');
      audio?.play('refill');
    }
    stepEffects(dt);
    follow(0.14);
  }

  function stepEffects(dt) {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = floaters.length - 1; i >= 0; i -= 1) {
      const f = floaters[i];
      f.life -= dt;
      f.y -= 26 * dt;
      if (f.life <= 0) floaters.splice(i, 1);
    }
  }

  /** Look at whatever the mouse is over, for the HUD's hover line. */
  function inspect(px, py) {
    if (run.mode !== MODE_PLAY) return '';
    const cell = cellAt(px, py);
    const entry = world.plantAt(cell.x, cell.y);
    if (entry) {
      const recipe = PLANT_TYPES[entry.type];
      if (entry.stage >= 3) return `${recipe.label} — ready to harvest`;
      const wet = world.wetnessAt(entry.x, entry.y + 1) > 0;
      return `${recipe.label} — ${Math.round(entry.progress * 100)}% · ${wet ? 'soil damp' : 'soil dry'}`;
    }
    const id = world.get(cell.x, cell.y);
    if (id === SOIL) return world.wetnessAt(cell.x, cell.y) > 0 ? 'Soil — damp' : 'Soil — dry';
    if (id === WATER) return 'Pond water — refill your can here';
    if (id === POD) return 'Seed pod — crack it open';
    if (id !== AIR) return BLOCKS[id].name;
    return '';
  }

  reset();
  return { world, player, run, camera, particles, floaters, reset, step, click, cellAt, sky, inspect, say, follow };
}
