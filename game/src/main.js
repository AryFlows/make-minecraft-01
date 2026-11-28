// Boot and the one loop: read input, advance the game in fixed 1/60 s steps, paint the world and the
// HUD. ?seed=N fixes the world; ?shot=start|play|end (with &seed=N, and &moment=harvest for the
// second play scene) stages a screenshot, paints it twice and raises window.__shotReady.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createGame, MODE_LOST, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';
import { createHud } from './hud.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const moment = params.get('moment') ?? 'growth';
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const audio = createAudio();
const game = createGame(createRandom(seed), audio);
const renderer = createRenderer(canvas);
const hud = createHud(canvas);
window.__shotReady = false;
window.__sproutcraft = { game, seed };

function runShot(name) {
  const pointer = stageShot(name, game, moment);
  let painted = 0;
  function paint() {
    renderer.draw(game, pointer);
    hud.draw(game, pointer);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, { width: 1280, height: 720 });
  let accumulator = 0;
  let last = performance.now();
  let firstFrame = true;
  let endedAt = 0;

  function startPlay() {
    game.reset();
    game.run.mode = MODE_PLAY;
    game.say('Pick a seed (1-3), then click bare soil to sow.');
    input.takeClicks();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    const actions = input.takeActions();
    if (actions & ACTION_MUTE) audio.toggleMute();
    const slot = input.takeSlot();
    if (slot >= 0 && game.run.mode === MODE_PLAY) game.run.slot = slot;

    const clicks = input.takeClicks();
    let consumed = false;
    for (const click of clicks) {
      if (hud.hitRestart(click.x, click.y) && game.run.mode !== MODE_TITLE) {
        audio.unlock();
        startPlay();
        consumed = true;
        break;
      }
    }
    if (actions & ACTION_RESTART) {
      audio.unlock();
      if (game.run.mode !== MODE_TITLE) {
        startPlay();
        consumed = true;
      }
    }
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      const onEndScreen = game.run.mode === MODE_WON || game.run.mode === MODE_LOST;
      // A stray click from the harvest that ended the run must not skip the end screen.
      if (game.run.mode === MODE_TITLE || (onEndScreen && now - endedAt > 700)) {
        startPlay();
        consumed = true;
      }
    }

    if (game.run.mode === MODE_PLAY && !consumed) {
      for (const click of clicks) game.click(click.button, click.x, click.y);
    }

    while (accumulator >= STEP) {
      game.step(STEP, { move: input.move(), jump: input.jump() });
      accumulator -= STEP;
    }
    if (game.run.mode === MODE_WON || game.run.mode === MODE_LOST) {
      if (endedAt === 0) endedAt = now;
    } else if (game.run.mode === MODE_PLAY) endedAt = 0;

    renderer.draw(game, input.pointer);
    hud.draw(game, input.pointer);
    if (firstFrame) {
      window.__shotReady = true;
      firstFrame = false;
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) input.takeClicks();
  });
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
