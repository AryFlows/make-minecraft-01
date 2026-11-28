// The gardener: a small box that walks, jumps and falls through the block grid, stopped by solid
// cells on each axis in turn, with the reach test for whatever cell the mouse is over.
import { PLAYER, WATER, WORLD } from './config.js';

export function createPlayer(world) {
  const body = { x: 0, y: 0, vx: 0, vy: 0, onGround: false, facing: 1, walking: 0, inWater: false };

  function spawn(tileX) {
    body.x = tileX + 0.5 - PLAYER.width / 2;
    body.y = world.surfaceTopAt(tileX) - PLAYER.height - 0.02;
    body.vx = 0;
    body.vy = 0;
    body.onGround = true;
    body.walking = 0;
  }

  function blocked(x, y) {
    const x0 = Math.floor(x);
    const x1 = Math.floor(x + PLAYER.width - 1e-4);
    const y0 = Math.floor(y);
    const y1 = Math.floor(y + PLAYER.height - 1e-4);
    for (let cy = y0; cy <= y1; cy += 1) for (let cx = x0; cx <= x1; cx += 1) if (world.solid(cx, cy)) return true;
    return false;
  }

  /** Advance one fixed step; `move` is -1, 0 or 1, `jump` is held. */
  function update(dt, move, jump) {
    const feetX = Math.floor(body.x + PLAYER.width / 2);
    const feetY = Math.floor(body.y + PLAYER.height - 0.15);
    body.inWater = world.get(feetX, feetY) === WATER || world.get(feetX, feetY + 1) === WATER;
    const speed = PLAYER.speed * (body.inWater ? 0.55 : 1);

    body.vx = move * speed;
    if (move !== 0) body.facing = move;
    body.walking = move !== 0 && body.onGround ? body.walking + dt * 9 : 0;
    if (jump && body.onGround) body.vy = body.inWater ? -PLAYER.jump * 0.62 : -PLAYER.jump;
    body.vy = Math.min(body.vy + PLAYER.gravity * dt * (body.inWater ? 0.45 : 1), body.inWater ? 6 : 30);

    const nx = body.x + body.vx * dt;
    if (!blocked(nx, body.y)) body.x = nx;
    else body.vx = 0;

    const ny = body.y + body.vy * dt;
    body.onGround = false;
    if (!blocked(body.x, ny)) body.y = ny;
    else {
      if (body.vy > 0) {
        body.y = Math.floor(ny + PLAYER.height) - PLAYER.height - 0.001;
        body.onGround = true;
      } else body.y = Math.ceil(ny);
      body.vy = 0;
    }
    if (blocked(body.x, body.y)) body.y -= 1;
    body.x = Math.max(0.05, Math.min(WORLD.width - PLAYER.width - 0.05, body.x));
  }

  /** Whether a block cell is within arm's reach of the gardener's middle. */
  function reaches(cx, cy) {
    const mx = body.x + PLAYER.width / 2;
    const my = body.y + PLAYER.height / 2;
    return Math.hypot(cx + 0.5 - mx, cy + 0.5 - my) <= PLAYER.reach;
  }

  /** Whether a cell overlaps the gardener (so no block is placed inside them). */
  function overlaps(cx, cy) {
    return cx + 1 > body.x && cx < body.x + PLAYER.width && cy + 1 > body.y && cy < body.y + PLAYER.height;
  }

  return { body, spawn, update, reaches, overlaps };
}
