// Everything drawn over the world: the gem-blossom goal, the score, the frost-night clock and
// daylight dial, the seven-slot hotbar with its counts, harvest hints, the restart button, and the
// title / win / frost screens.
import { BLOCKS, CAN_CHARGES, GOAL_GEMS, GLIMMER, HOTBAR, PLANT_TYPES, RUN_SECONDS, SLATE, VIEW, WOOD } from './config.js';

const RESTART = { x: VIEW.width - 156, y: 104, w: 132, h: 34 };
const PANEL = 'rgba(19,30,24,0.72)';
const CREAM = '#f4f0dc';
const GOLD = '#ffd977';
const MINT = '#9ef0d4';

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function clock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function iconSeed(ctx, x, y, size, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, size * 0.32, size * 0.44, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - size * 0.1, y - size * 0.28);
  ctx.quadraticCurveTo(x + size * 0.1, y, x - size * 0.06, y + size * 0.26);
  ctx.stroke();
}

function iconBlock(ctx, x, y, size, color, light) {
  const half = size * 0.36;
  ctx.fillStyle = color;
  ctx.fillRect(x - half, y - half, half * 2, half * 2);
  ctx.fillStyle = light;
  ctx.fillRect(x - half + 2, y - half + 2, half * 2 - 4, 3);
  ctx.strokeStyle = 'rgba(20,22,28,0.55)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x - half, y - half, half * 2, half * 2);
}

function iconCan(ctx, x, y, size) {
  ctx.fillStyle = '#5fa9bd';
  roundRect(ctx, x - size * 0.26, y - size * 0.18, size * 0.44, size * 0.4, 3);
  ctx.fill();
  ctx.fillRect(x + size * 0.18, y - size * 0.34, size * 0.08, size * 0.2);
  ctx.strokeStyle = '#79c4d8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x - size * 0.04, y - size * 0.16, size * 0.15, Math.PI * 0.9, Math.PI * 2.1);
  ctx.stroke();
  ctx.fillStyle = '#a9dce9';
  ctx.fillRect(x - size * 0.2, y - size * 0.12, size * 0.16, 3);
}

function drawHotbar(ctx, game) {
  const slotW = 54;
  const gap = 6;
  const total = HOTBAR.length * slotW + (HOTBAR.length - 1) * gap;
  const startX = (VIEW.width - total) / 2;
  const y = VIEW.height - 82;
  const run = game.run;

  for (let i = 0; i < HOTBAR.length; i += 1) {
    const slot = HOTBAR[i];
    const x = startX + i * (slotW + gap);
    const selected = run.slot === i;
    const lift = selected ? 6 : 0;
    ctx.fillStyle = selected ? 'rgba(58,82,54,0.95)' : 'rgba(19,30,24,0.78)';
    roundRect(ctx, x, y - lift, slotW, slotW, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? GOLD : 'rgba(220,232,206,0.22)';
    ctx.lineWidth = selected ? 3 : 1.5;
    roundRect(ctx, x, y - lift, slotW, slotW, 8);
    ctx.stroke();

    const cx = x + slotW / 2;
    const cy = y - lift + slotW / 2 + 3;
    if (slot.kind === 'seed') iconSeed(ctx, cx, cy, 26, PLANT_TYPES[slot.plant].tint);
    else if (slot.kind === 'can') iconCan(ctx, cx, cy, 30);
    else if (slot.block === WOOD) iconBlock(ctx, cx, cy, 30, BLOCKS[WOOD].color, '#d6a76f');
    else if (slot.block === SLATE) iconBlock(ctx, cx, cy, 30, BLOCKS[SLATE].color, '#d2dbe2');
    else iconBlock(ctx, cx, cy, 30, BLOCKS[GLIMMER].color, '#c7fff8');

    ctx.fillStyle = selected ? GOLD : 'rgba(226,238,214,0.6)';
    ctx.font = 'bold 11px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(slot.key, x + 6, y - lift + 15);

    let count = '';
    if (slot.kind === 'seed') count = String(run.seeds[slot.plant]);
    else if (slot.kind === 'can') count = `${run.water}/${CAN_CHARGES}`;
    else count = String(run.carried[slot.block === WOOD ? 'wood' : slot.block === SLATE ? 'stone' : 'gem']);
    ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = slot.kind === 'seed' && run.seeds[slot.plant] === 0 ? '#ff9c8a' : CREAM;
    ctx.fillText(count, x + slotW - 6, y - lift + slotW - 7);
  }

  const selected = HOTBAR[run.slot];
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = 'rgba(244,240,220,0.92)';
  ctx.fillText(selected.label, VIEW.width / 2, y - 16);
}

function drawGoal(ctx, game) {
  const run = game.run;
  const x = 24;
  const y = 20;
  const w = 330;
  const h = 92;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(220,232,206,0.18)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = MINT;
  ctx.fillText('GEM-BLOSSOMS', x + 18, y + 24);

  for (let i = 0; i < GOAL_GEMS; i += 1) {
    const px = x + 26 + i * 27;
    const py = y + 46;
    const done = i < run.gems;
    ctx.save();
    ctx.translate(px, py);
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(8, 0);
    ctx.lineTo(0, 9);
    ctx.lineTo(-8, 0);
    ctx.closePath();
    ctx.fillStyle = done ? '#7ef2e0' : 'rgba(126,242,224,0.12)';
    ctx.fill();
    ctx.strokeStyle = done ? '#d8fffb' : 'rgba(158,240,212,0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = CREAM;
  ctx.textAlign = 'right';
  ctx.fillText(`${run.gems} / ${GOAL_GEMS}`, x + w - 18, y + 55);

  ctx.textAlign = 'left';
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = 'rgba(226,238,214,0.65)';
  ctx.fillText('SCORE', x + 18, y + 78);
  ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = GOLD;
  ctx.fillText(String(run.score), x + 66, y + 79);
}

function drawSkyPanel(ctx, game) {
  const sky = game.sky();
  const run = game.run;
  const w = 232;
  const h = 74;
  const x = VIEW.width - w - 24;
  const y = 20;
  const urgent = run.timeLeft <= 20;
  const pulse = urgent ? 0.55 + 0.45 * Math.sin(run.elapsed * 6) : 1;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = urgent ? `rgba(255,150,128,${0.55 + 0.35 * pulse})` : 'rgba(220,232,206,0.18)';
  ctx.lineWidth = urgent ? 2.5 : 1.5;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = urgent ? '#ffb6a6' : MINT;
  ctx.fillText(urgent ? 'FROST IS COMING' : 'FROST NIGHT IN', x + 16, y + 24);

  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = urgent ? `rgba(255,214,201,${pulse})` : CREAM;
  ctx.fillText(clock(run.timeLeft), x + 16, y + 55);

  // Daylight dial: sun or moon over how much growth the plants are getting.
  const cx = x + w - 46;
  const cy = y + 40;
  ctx.fillStyle = sky.daylight > 0.35 ? '#ffe08a' : '#cdd8f6';
  ctx.beginPath();
  ctx.arc(cx, cy, 13, 0, Math.PI * 2);
  ctx.fill();
  if (sky.daylight <= 0.35) {
    ctx.fillStyle = 'rgba(30,40,66,0.95)';
    ctx.beginPath();
    ctx.arc(cx + 6, cy - 4, 11, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.font = 'bold 10px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = sky.daylight > 0 ? '#b7e9bd' : 'rgba(200,214,238,0.8)';
  const label = sky.daylight >= 1 ? 'DAY · GROWING' : sky.daylight > 0 ? 'LOW LIGHT · SLOW' : 'NIGHT · ASLEEP';
  ctx.fillText(label, cx, y + 66);
}

function drawRestart(ctx, game) {
  const playing = game.run.mode === 'play';
  ctx.fillStyle = playing ? 'rgba(19,30,24,0.7)' : 'rgba(19,30,24,0.9)';
  roundRect(ctx, RESTART.x, RESTART.y, RESTART.w, RESTART.h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(244,240,220,0.3)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, RESTART.x, RESTART.y, RESTART.w, RESTART.h, 8);
  ctx.stroke();
  ctx.fillStyle = CREAM;
  ctx.textAlign = 'center';
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('↺  RESTART  R', RESTART.x + RESTART.w / 2, RESTART.y + 22);
}

function drawMessage(ctx, game) {
  const run = game.run;
  if (!run.message || run.messageT > 4.2 || run.mode !== 'play') return;
  const alpha = Math.min(1, 4.2 - run.messageT);
  const text = run.message;
  ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
  const width = ctx.measureText(text).width + 44;
  const x = (VIEW.width - width) / 2;
  const y = 128;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(14,24,18,0.78)';
  roundRect(ctx, x, y, width, 40, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(158,240,212,0.35)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, width, 40, 20);
  ctx.stroke();
  ctx.fillStyle = '#e9f6e2';
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.width / 2, y + 26);
  ctx.globalAlpha = 1;
}

function drawHover(ctx, game, pointer) {
  const line = game.inspect(pointer.x, pointer.y);
  if (!line || game.run.mode !== 'play') return;
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  const width = ctx.measureText(line).width + 28;
  ctx.fillStyle = 'rgba(14,24,18,0.62)';
  roundRect(ctx, (VIEW.width - width) / 2, VIEW.height - 152, width, 26, 13);
  ctx.fill();
  ctx.fillStyle = 'rgba(233,246,226,0.9)';
  ctx.textAlign = 'center';
  ctx.fillText(line, VIEW.width / 2, VIEW.height - 134);
}

function drawHints(ctx, game) {
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(12,20,16,0.5)';
  roundRect(ctx, 18, VIEW.height - 34, 470, 22, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(233,246,226,0.72)';
  ctx.fillText('A/D walk   W jump   1-7 pick   LMB use   RMB water   R restart   M mute', 26, VIEW.height - 19);
  if (game.run.mode !== 'play') return;
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(10,20,16,0.42)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 780;
  const h = 470;
  const x = (VIEW.width - w) / 2;
  const y = 86;
  ctx.fillStyle = 'rgba(20,34,26,0.88)';
  roundRect(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(158,240,212,0.4)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 20);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = 'bold 74px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#d9f7d5';
  ctx.fillText('SPROUTCRAFT', VIEW.width / 2, y + 96);
  ctx.font = 'bold 21px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = MINT;
  ctx.fillText('Grow your blocks. Harvest six gem-blossoms before the frost.', VIEW.width / 2, y + 134);

  const cards = [
    { title: '1 · PLANT', color: '#d9b46c', lines: ['Pick a seed (1-3) and', 'left-click bare soil.'] },
    { title: '2 · WATER', color: '#7fd4ff', lines: ['Right-click the soil.', 'The pond refills your can.'] },
    { title: '3 · HARVEST', color: '#7ef2e0', lines: ['Damp soil + daylight', 'grows a block-plant.'] },
  ];
  const cardW = 216;
  for (let i = 0; i < cards.length; i += 1) {
    const cx = x + 54 + i * (cardW + 26);
    const cy = y + 168;
    ctx.fillStyle = 'rgba(12,22,17,0.55)';
    roundRect(ctx, cx, cy, cardW, 132, 12);
    ctx.fill();
    ctx.fillStyle = cards[i].color;
    ctx.beginPath();
    ctx.arc(cx + 26, cy + 30, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = CREAM;
    ctx.fillText(cards[i].title, cx + 46, cy + 36);
    ctx.font = '14px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = 'rgba(233,246,226,0.85)';
    for (let l = 0; l < cards[i].lines.length; l += 1) ctx.fillText(cards[i].lines[l], cx + 18, cy + 66 + l * 22);
  }

  ctx.textAlign = 'center';
  ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#fff0b8';
  ctx.fillText('Six gem-blossoms. One hundred and twenty seconds of daylight and dark.', VIEW.width / 2, y + 338);
  ctx.font = '14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = 'rgba(233,246,226,0.75)';
  ctx.fillText('Every seed becomes a block. Water it, wait for the sun, click the ripe plant to harvest.', VIEW.width / 2, y + 364);

  const pulse = 0.65 + 0.35 * Math.sin(game.run.elapsed * 3);
  ctx.fillStyle = `rgba(255,236,150,${pulse})`;
  roundRect(ctx, VIEW.width / 2 - 170, y + 390, 340, 48, 24);
  ctx.fill();
  ctx.fillStyle = '#22301f';
  ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO SOW', VIEW.width / 2, y + 420);

  ctx.fillStyle = 'rgba(233,246,226,0.6)';
  ctx.font = '13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('A/D walk · W jump · LMB use slot · RMB water · 1-7 slots · R restart · M mute', VIEW.width / 2, y + 458);
}

function drawEnd(ctx, game) {
  const won = game.run.mode === 'won';
  ctx.fillStyle = won ? 'rgba(12,28,20,0.55)' : 'rgba(10,18,34,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 600;
  const h = 330;
  const x = (VIEW.width - w) / 2;
  const y = 170;
  ctx.fillStyle = won ? 'rgba(22,42,30,0.92)' : 'rgba(22,30,48,0.93)';
  roundRect(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = won ? 'rgba(255,236,150,0.55)' : 'rgba(180,214,255,0.45)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 20);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = 'bold 46px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = won ? '#fff0b8' : '#cfe4ff';
  ctx.fillText(won ? 'HARVEST COMPLETE' : 'THE FROST CAME', VIEW.width / 2, y + 72);
  ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = 'rgba(233,246,226,0.85)';
  ctx.fillText(
    won ? `You gathered all ${GOAL_GEMS} gem-blossoms with ${clock(game.run.timeLeft)} to spare.` : `You gathered ${game.run.gems} of ${GOAL_GEMS} gem-blossoms before the cold.`,
    VIEW.width / 2,
    y + 106,
  );

  ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = 'rgba(226,238,214,0.6)';
  ctx.fillText('FINAL SCORE', VIEW.width / 2, y + 146);
  ctx.font = 'bold 54px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = won ? GOLD : '#dce8ff';
  ctx.fillText(String(game.run.score), VIEW.width / 2, y + 198);
  ctx.font = '14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = 'rgba(233,246,226,0.7)';
  ctx.fillText(`${game.run.harvested} plants harvested · ${game.run.planted} seeds sown · ${clock(RUN_SECONDS - game.run.timeLeft)} of frost clock spent`, VIEW.width / 2, y + 226);

  ctx.fillStyle = 'rgba(255,236,150,0.95)';
  roundRect(ctx, VIEW.width / 2 - 160, y + 254, 320, 46, 23);
  ctx.fill();
  ctx.fillStyle = '#22301f';
  ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('↺  PLANT A NEW GARDEN  (R)', VIEW.width / 2, y + 283);
}

export function createHud(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    restartRect: RESTART,
    hitRestart(px, py) {
      return px >= RESTART.x && px <= RESTART.x + RESTART.w && py >= RESTART.y && py <= RESTART.y + RESTART.h;
    },
    draw(game, pointer) {
      if (game.run.mode === 'title') {
        drawTitle(ctx, game);
        return;
      }
      drawGoal(ctx, game);
      drawSkyPanel(ctx, game);
      drawRestart(ctx, game);
      drawHotbar(ctx, game);
      drawMessage(ctx, game);
      drawHover(ctx, game, pointer);
      drawHints(ctx, game);
      if (game.run.mode === 'won' || game.run.mode === 'lost') drawEnd(ctx, game);
    },
  };
}

export { RESTART };
