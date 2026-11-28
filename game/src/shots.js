// Screenshot staging for ?shot=start|play|end&seed=N. Each scene starts from a fresh seeded world
// and sets up a real game state (plants at chosen growth stages, damp soil, placed blocks, carried
// blocks, the clock) that the ordinary renderer and HUD then draw. Nothing is painted by hand: these
// are real renders of the game's own code.
import { AIR, GLIMMER, SLATE, SOIL, TILE, VIEW, WOOD } from './config.js';
import { MODE_LOST, MODE_PLAY, MODE_TITLE } from './game.js';

/** The first air cell sitting on soil in a column, or -1. */
function plantCell(game, x) {
  for (let y = 2; y < game.world.height - 2; y += 1) {
    if (game.world.get(x, y) === AIR && game.world.get(x, y + 1) === SOIL && !game.world.plantAt(x, y)) return y;
  }
  return -1;
}

/** Sow one plant of `type` at `progress` in column x and keep its soil damp. Returns its cell. */
function sow(game, x, type, progress) {
  const y = plantCell(game, x);
  if (y < 0) return null;
  const plant = game.world.plant(x, y, type, progress);
  if (!plant) return null;
  game.world.water(x, y + 1, 24);
  return { x, y };
}

/** Find a column around `from` whose surface is open and free for a plant, walking outward. */
function findColumn(game, from, direction, used) {
  for (let i = 0; i < 18; i += 1) {
    const x = from + direction * i;
    if (x < 2 || x >= game.world.width - 2 || used.has(x)) continue;
    if (plantCell(game, x) >= 0) return x;
  }
  return -1;
}

function build(game, x, count, id) {
  const top = game.world.surfaceTopAt(x);
  for (let i = 0; i < count; i += 1) {
    const y = top - 1 - i;
    if (game.world.get(x, y) === AIR && !game.world.plantAt(x, y)) game.world.place(x, y, id);
  }
}

/** Point the camera at a cell, returning the screen point to park the cursor on. */
function lookAt(game, cell) {
  if (!cell) return { x: VIEW.width / 2, y: VIEW.height / 2, inside: true };
  return { x: (cell.x + 0.5) * TILE - game.camera.x, y: (cell.y + 0.5) * TILE - game.camera.y, inside: true };
}

/**
 * Set `game` to the named scene and return the pointer to draw under. `moment` varies the play scene
 * (?shot=play&moment=harvest) so a second play screenshot can show a later, riper farm.
 */
export function stageShot(name, game, moment = 'growth') {
  game.reset();
  const run = game.run;
  const spawnX = Math.floor(game.world.width / 2);
  game.player.spawn(spawnX);
  const used = new Set();

  if (name !== 'play' && name !== 'end') {
    run.mode = MODE_TITLE;
    run.elapsed = 11;
    // A tidy little farm behind the title card, so the world is visibly alive.
    for (const [offset, type, progress] of [[-5, 'wood', 1], [-2, 'gem', 0.68], [2, 'stone', 0.45], [4, 'wood', 0.2]]) {
      const x = findColumn(game, spawnX + offset, offset < 0 ? -1 : 1, used);
      if (x >= 0) {
        if (sow(game, x, type, progress)) used.add(x);
      }
    }
    game.follow(1);
    return { x: VIEW.width / 2, y: VIEW.height / 2, inside: false };
  }

  run.mode = name === 'end' ? MODE_LOST : MODE_PLAY;
  run.messageT = 1.2;

  if (moment === 'harvest') {
    run.elapsed = 70;
    run.timeLeft = 47;
    run.gems = 4;
    run.score = 615;
    run.seeds = { wood: 1, stone: 2, gem: 1 };
    run.carried = { wood: 3, stone: 1, gem: 2 };
    run.water = 3;
    run.planted = 11;
    run.harvested = 7;
    run.slot = 0;
    run.message = 'Gem-blossom 4 of 6 — keep them coming!';
    build(game, spawnX - 6, 2, SLATE);
    build(game, spawnX - 7, 1, WOOD);
    build(game, spawnX + 7, 2, GLIMMER);
    const ripe = [];
    for (const [offset, type, progress] of [[-3, 'gem', 1], [-1, 'gem', 1], [2, 'gem', 1], [4, 'wood', 0.55], [5, 'stone', 0.8]]) {
      const x = findColumn(game, spawnX + offset, offset < 0 ? -1 : 1, used);
      if (x < 0) continue;
      const cell = sow(game, x, type, progress);
      if (cell) {
        used.add(x);
        if (progress >= 1) ripe.push(cell);
      }
    }
    game.player.spawn(spawnX + 1);
    game.player.body.facing = 1;
    game.follow(1);
    const target = ripe[0] ?? { x: spawnX, y: plantCell(game, spawnX) };
    return lookAt(game, { x: target.x, y: target.y });
  }

  if (name === 'end') {
    run.elapsed = 160;
    run.timeLeft = 0;
    run.gems = 3;
    run.score = 388;
    run.seeds = { wood: 2, stone: 1, gem: 0 };
    run.carried = { wood: 1, stone: 1, gem: 0 };
    run.water = 1;
    run.planted = 9;
    run.harvested = 5;
    run.slot = 3;
    run.message = '';
    const columns = [-4, -2, 1, 3, 5];
    const types = ['wood', 'stone', 'gem', 'wood', 'stone'];
    columns.forEach((offset, i) => {
      const x = findColumn(game, spawnX + offset, offset < 0 ? -1 : 1, used);
      if (x >= 0 && sow(game, x, types[i], i === 2 ? 0.85 : 1)) used.add(x);
    });
    game.player.spawn(spawnX);
    game.follow(1);
    return { x: VIEW.width / 2, y: VIEW.height / 2, inside: false };
  }

  run.elapsed = 16;
  run.timeLeft = 91;
  run.gems = 2;
  run.score = 284;
  run.seeds = { wood: 3, stone: 2, gem: 1 };
  run.carried = { wood: 2, stone: 1, gem: 0 };
  run.water = 5;
  run.planted = 6;
  run.harvested = 3;
  run.slot = 4;
  run.message = 'Gem-blossom 2 of 6 — keep them coming!';
  build(game, spawnX + 6, 2, SLATE);
  const target = [];
  for (const [offset, type, progress] of [[-4, 'wood', 1], [-2, 'stone', 0.74], [1, 'gem', 0.55], [3, 'gem', 0.12], [5, 'wood', 0.35]]) {
    const x = findColumn(game, spawnX + offset, offset < 0 ? -1 : 1, used);
    if (x < 0) continue;
    const cell = sow(game, x, type, progress);
    if (cell) {
      used.add(x);
      if (progress >= 1) target.push(cell);
    }
  }
  game.player.spawn(spawnX);
  game.player.body.facing = 1;
  game.player.body.x += 0.25;
  game.follow(1);
  return lookAt(game, target[0] ?? { x: spawnX, y: plantCell(game, spawnX) });
}

