// The world painter: sky, hills, clouds, every block tile, the plants at all four growth stages, the
// gardener, harvest particles and the little cell cursor. All art is drawn here from shapes and flat
// colours: no images, no textures, nothing borrowed.
import {
  AIR,
  BEDROCK,
  GLIMMER,
  POD,
  ROCK,
  SOIL,
  SLATE,
  TILE,
  VIEW,
  WATER,
  WOOD,
} from './config.js';
import { cellNoise } from './random.js';

const SKY = {
  day: ['#8ed5ef', '#dff3e4'],
  dusk: ['#e8885f', '#f6cf9a'],
  night: ['#141a38', '#32405f'],
  dawn: ['#7d8fd0', '#f2c39c'],
};
const HILL_FAR = ['#9cc9a0', '#6f9a84'];
const HILL_NEAR = ['#7bb06f', '#4f7d57'];

function hexToRgb(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(a, b, t) {
  const pa = hexToRgb(a);
  const pb = hexToRgb(b);
  return `rgb(${Math.round(pa[0] + (pb[0] - pa[0]) * t)},${Math.round(pa[1] + (pb[1] - pa[1]) * t)},${Math.round(pa[2] + (pb[2] - pa[2]) * t)})`;
}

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

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  // The scene being painted; set at the top of draw() so the tile and plant helpers can read it.
  let scene = null;
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const stars = Array.from({ length: 90 }, (_, i) => ({
    x: cellNoise(i, 3, 7) * VIEW.width,
    y: cellNoise(i, 11, 5) * VIEW.height * 0.62,
    r: 0.6 + cellNoise(i, 5, 2) * 1.5,
    tw: cellNoise(i, 9, 4) * 6.28,
  }));
  const flakes = Array.from({ length: 60 }, (_, i) => ({
    x: cellNoise(i, 21, 8) * VIEW.width,
    y: cellNoise(i, 31, 9) * VIEW.height,
    r: 1 + cellNoise(i, 41, 3) * 2.4,
    speed: 22 + cellNoise(i, 51, 6) * 46,
    drift: cellNoise(i, 61, 2) * 2 - 1,
  }));

  function drawSky(game) {
    const sky = game.sky();
    const night = 1 - sky.daylight;
    const top = mix(SKY.day[0], SKY.night[0], night);
    const bottom = mix(SKY.day[1], SKY.night[1], night);
    let gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    gradient.addColorStop(0, top);
    gradient.addColorStop(1, bottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    if (sky.phase === 'dusk') {
      gradient = ctx.createLinearGradient(0, 0, VIEW.width, VIEW.height * 0.8);
      gradient.addColorStop(0, 'rgba(255,120,70,0)');
      gradient.addColorStop(1, `rgba(255,138,88,${0.34 * sky.daylight})`);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    if (sky.phase === 'dawn') {
      gradient = ctx.createLinearGradient(0, 0, VIEW.width, VIEW.height * 0.7);
      gradient.addColorStop(0, 'rgba(255,175,150,0)');
      gradient.addColorStop(1, `rgba(255,183,150,${0.3 * (1 - sky.daylight)})`);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }

    // Stars fade in at night, each twinkling on its own clock.
    if (night > 0.25) {
      for (const star of stars) {
        const twinkle = 0.55 + 0.45 * Math.sin(game.run.elapsed * 1.4 + star.tw);
        ctx.fillStyle = `rgba(236,244,255,${(night - 0.25) * twinkle})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // The sun by day, the moon by night, both travelling the same arc.
    const dayShare = (sky.t % sky.dayLength) / sky.dayLength;
    const angle = Math.PI * dayShare * 2 - Math.PI * 0.5;
    const cx = VIEW.width * (0.5 + 0.42 * Math.sin(angle));
    const cy = VIEW.height * 0.62 - Math.cos(angle) * VIEW.height * 0.5;
    if (sky.daylight > 0.05) {
      const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 150);
      glow.addColorStop(0, `rgba(255,239,180,${0.55 * sky.daylight})`);
      glow.addColorStop(1, 'rgba(255,239,180,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(cx - 160, cy - 160, 320, 320);
      ctx.fillStyle = `rgba(255,241,186,${0.9 * sky.daylight})`;
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.fill();
    }
    if (night > 0.5) {
      const mx = VIEW.width * (0.5 - 0.42 * Math.sin(angle));
      const my = VIEW.height * 0.6 - Math.cos(angle + Math.PI) * VIEW.height * 0.45;
      ctx.fillStyle = 'rgba(226,235,255,0.92)';
      ctx.beginPath();
      ctx.arc(mx, my, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(27,35,56,0.9)';
      ctx.beginPath();
      ctx.arc(mx + 11, my - 6, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft blocky clouds drift across the day sky.
    if (sky.daylight > 0.3) {
      ctx.fillStyle = `rgba(255,255,255,${0.34 * sky.daylight})`;
      for (let i = 0; i < 5; i += 1) {
        const w = 110 + i * 26;
        const x = ((i * 293 + game.run.elapsed * 6) % (VIEW.width + 260)) - 180;
        const y = 60 + ((i * 71) % 150);
        roundRect(ctx, x, y, w, 24, 12);
        ctx.fill();
        roundRect(ctx, x + 26, y - 14, w * 0.55, 26, 13);
        ctx.fill();
      }
    }
  }

  function drawHills(game) {
    const sky = game.sky();
    const night = 1 - sky.daylight;
    const layers = [
      { colors: HILL_FAR, base: VIEW.height * 0.62, amp: 46, parallax: 0.16, step: 0.0051 },
      { colors: HILL_NEAR, base: VIEW.height * 0.72, amp: 34, parallax: 0.34, step: 0.0093 },
    ];
    for (const layer of layers) {
      ctx.fillStyle = mix(layer.colors[0], '#26314a', night * 0.72);
      ctx.beginPath();
      ctx.moveTo(0, VIEW.height);
      for (let x = 0; x <= VIEW.width; x += 16) {
        const worldX = x + game.camera.x * layer.parallax;
        const y = layer.base - Math.sin(worldX * layer.step) * layer.amp - Math.sin(worldX * layer.step * 2.7) * 12;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(VIEW.width, VIEW.height);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = mix(layer.colors[1], '#1c2538', night * 0.72);
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.moveTo(0, VIEW.height);
      for (let x = 0; x <= VIEW.width; x += 24) {
        const worldX = x + game.camera.x * layer.parallax + 40;
        const y = layer.base + 22 - Math.sin(worldX * layer.step * 1.4) * layer.amp * 0.5;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(VIEW.width, VIEW.height);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function drawSoil(x, y, px, py, exposed) {
    const wet = scene.world.wetnessAt(x, y) > 0;
    ctx.fillStyle = wet ? '#63412a' : '#7d5233';
    ctx.fillRect(px, py, TILE, TILE);
    for (let i = 0; i < 7; i += 1) {
      const nx = cellNoise(x, y, i + 1) * (TILE - 6) + 3;
      const ny = cellNoise(y, x, i + 11) * (TILE - 6) + 4;
      ctx.fillStyle = cellNoise(x + i, y - i, 3) > 0.55 ? 'rgba(52,32,20,0.5)' : 'rgba(158,113,73,0.5)';
      ctx.fillRect(px + nx, py + ny, 2 + (i % 2), 2);
    }
    if (exposed) {
      ctx.fillStyle = wet ? '#5c8442' : '#6f9a4a';
      ctx.fillRect(px, py, TILE, 7);
      ctx.fillStyle = wet ? '#4c7336' : '#5d8a3c';
      ctx.fillRect(px, py + 6, TILE, 3);
      for (let i = 0; i < 3; i += 1) {
        const tx = px + 4 + i * 10 + cellNoise(x, i, 2) * 4;
        ctx.beginPath();
        ctx.moveTo(tx, py + 2);
        ctx.lineTo(tx + 3, py - 5 - i);
        ctx.lineTo(tx + 6, py + 2);
        ctx.closePath();
        ctx.fillStyle = wet ? '#7fbc5e' : '#8cc964';
        ctx.fill();
      }
    }
    if (wet) {
      ctx.fillStyle = 'rgba(126,205,238,0.5)';
      for (let i = 0; i < 3; i += 1) ctx.fillRect(px + 6 + i * 9, py + 12 + ((i * 7) % 12), 2, 3);
    }
    ctx.strokeStyle = 'rgba(44,29,18,0.35)';
    ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
  }

  function drawRock(x, y, px, py, deep) {
    ctx.fillStyle = deep ? '#3a3c44' : '#6c7078';
    ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = deep ? 'rgba(90,95,110,0.4)' : 'rgba(150,156,166,0.45)';
    ctx.fillRect(px + 3, py + 3, TILE - 8, 4);
    ctx.fillStyle = 'rgba(30,32,40,0.4)';
    ctx.fillRect(px + 4, py + TILE - 8, TILE - 8, 4);
    const crack = cellNoise(x, y, 9);
    if (crack > 0.55) {
      ctx.strokeStyle = 'rgba(28,30,38,0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px + 8 + crack * 6, py + 6);
      ctx.lineTo(px + 14 + crack * 7, py + 16);
      ctx.lineTo(px + 11 + crack * 9, py + 25);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(34,36,44,0.32)';
    ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
  }

  function drawOre(px, py, id, x, y) {
    if (id === WOOD) {
      ctx.fillStyle = '#a9753f';
      ctx.fillRect(px, py, TILE, TILE);
      ctx.fillStyle = '#8a5a30';
      for (let i = 0; i < 3; i += 1) ctx.fillRect(px + 5 + i * 9, py + 3, 3, TILE - 6);
      ctx.strokeStyle = '#6d4524';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 4.5, py + 4.5, TILE - 9, TILE - 9);
      ctx.fillStyle = 'rgba(232,196,142,0.5)';
      ctx.fillRect(px + 8, py + 8, 4, 4);
    } else if (id === SLATE) {
      ctx.fillStyle = '#98a1ac';
      ctx.fillRect(px, py, TILE, TILE);
      ctx.fillStyle = '#b6bfc8';
      ctx.fillRect(px + 3, py + 3, TILE - 6, 6);
      ctx.fillStyle = '#7c8590';
      ctx.fillRect(px + 3, py + TILE - 10, TILE - 6, 7);
      ctx.strokeStyle = 'rgba(58,64,74,0.5)';
      ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
    } else if (id === GLIMMER) {
      const glow = ctx.createRadialGradient(px + 16, py + 16, 2, px + 16, py + 16, 26);
      glow.addColorStop(0, 'rgba(140,255,240,0.55)');
      glow.addColorStop(1, 'rgba(140,255,240,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(px - 10, py - 10, TILE + 20, TILE + 20);
      ctx.fillStyle = '#3ea9a4';
      ctx.fillRect(px, py, TILE, TILE);
      ctx.fillStyle = '#63e0d4';
      ctx.beginPath();
      ctx.moveTo(px + 16, py + 4);
      ctx.lineTo(px + 28, py + 16);
      ctx.lineTo(px + 16, py + 28);
      ctx.lineTo(px + 4, py + 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(226,255,252,0.85)';
      ctx.beginPath();
      ctx.moveTo(px + 16, py + 8);
      ctx.lineTo(px + 22, py + 16);
      ctx.lineTo(px + 16, py + 15);
      ctx.closePath();
      ctx.fill();
    } else if (id === POD) {
      const bob = Math.sin(scene.run.elapsed * 2.4 + x) * 1.5;
      ctx.fillStyle = '#3a2b3d';
      ctx.fillRect(px, py, TILE, TILE);
      ctx.fillStyle = '#5c3b62';
      ctx.fillRect(px + 4, py + 4, TILE - 8, TILE - 8);
      ctx.fillStyle = '#c58bd8';
      roundRect(ctx, px + 7, py + 8 + bob, TILE - 14, TILE - 16, 7);
      ctx.fill();
      ctx.fillStyle = '#8f5ba3';
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(px + 11 + i * 6, py + 16 + bob + (i % 2) * 5, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,228,255,0.6)';
      ctx.beginPath();
      ctx.arc(px + 13, py + 12 + bob, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawWater(x, y, px, py) {
    ctx.fillStyle = 'rgba(52,142,184,0.85)';
    ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = 'rgba(126,208,235,0.7)';
    const wave = Math.sin(scene.run.elapsed * 2.2 + x * 1.3) * 3;
    ctx.fillRect(px + 3, py + 7 + wave, TILE - 6, 3);
    ctx.fillRect(px + 7, py + 19 - wave, TILE - 14, 2);
    ctx.fillStyle = 'rgba(220,248,255,0.35)';
    ctx.fillRect(px + 5, py + 3, 5, 2);
  }

  function drawBlock(x, y, px, py) {
    const id = scene.world.get(x, y);
    if (id === AIR) {
      // An air cell below the original ground is a cave: give it a dark rock backdrop instead of
      // letting the green hills above ground show through the hill.
      if (y > scene.world.state.surface[x]) {
        ctx.fillStyle = '#22232d';
        ctx.fillRect(px, py, TILE, TILE);
      }
      return;
    }
    const exposed = scene.world.get(x, y - 1) === AIR;
    if (id === SOIL) drawSoil(x, y, px, py, exposed);
    else if (id === ROCK) drawRock(x, y, px, py, false);
    else if (id === BEDROCK) drawRock(x, y, px, py, true);
    else if (id === WATER) drawWater(x, y, px, py);
    else drawOre(px, py, id, x, y);
  }

  function drawPlant(plant) {
    const px = plant.x * TILE + TILE / 2;
    const base = (plant.y + 1) * TILE - 2;
    const sway = Math.sin(scene.run.elapsed * 1.8 + plant.sway) * (plant.stage >= 3 ? 1.4 : 2.2);
    ctx.save();
    ctx.translate(px, base);
    ctx.fillStyle = 'rgba(20,26,18,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    if (plant.type === 'gem') {
      const glow = ctx.createRadialGradient(0, -18, 2, 0, -18, 34);
      glow.addColorStop(0, `rgba(123,247,232,${0.16 + plant.stage * 0.1})`);
      glow.addColorStop(1, 'rgba(123,247,232,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(-36, -56, 72, 60);
    }

    if (plant.stage === 0) {
      ctx.fillStyle = '#5b3c26';
      ctx.beginPath();
      ctx.ellipse(0, -3, 8, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = plant.type === 'gem' ? '#9af5e8' : plant.type === 'stone' ? '#c3ccc8' : '#d9b46c';
      ctx.beginPath();
      ctx.ellipse(0, -6, 3.4, 4.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(-1, -8, 1.6, 2);
    } else if (plant.stage === 1) {
      ctx.strokeStyle = '#5c9a44';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(sway, -10, sway * 1.3, -18);
      ctx.stroke();
      leaf(-5, -9, -1);
      leaf(5, -13, 1);
      ctx.fillStyle = plant.type === 'gem' ? '#8cf0e2' : plant.type === 'stone' ? '#b8c4bf' : '#e3c47e';
      ctx.beginPath();
      ctx.arc(sway * 1.3, -20, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (plant.stage === 2) {
      ctx.strokeStyle = '#4f8f3c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(sway, -14, sway * 1.2, -28);
      ctx.stroke();
      leaf(-8, -12, -1);
      leaf(8, -18, 1);
      leaf(-6, -22, -1);
      const bud = plant.type === 'gem' ? '#7ce9dc' : plant.type === 'stone' ? '#aebbb5' : '#d7b06a';
      ctx.fillStyle = bud;
      ctx.beginPath();
      ctx.ellipse(sway * 1.2, -30, 7.5, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.ellipse(sway * 1.2 - 2.5, -32, 3, 4, 0.4, 0, Math.PI * 2);
      ctx.fill();
      if (plant.type === 'gem') sparkle(sway * 1.2 + 8, -34, 4, '#b7fff6');
    } else if (plant.type === 'wood') {
      // Barkwood sprout: a small trunk with a mossy canopy, drawn blocky.
      ctx.fillStyle = '#96642f';
      ctx.fillRect(-5, -28, 10, 28);
      ctx.fillStyle = '#b07b45';
      ctx.fillRect(-4, -28, 5, 28);
      const bob = Math.sin(scene.run.elapsed * 2 + plant.sway) * 1;
      ctx.fillStyle = '#4f8a3d';
      ctx.beginPath();
      ctx.arc(-10, -34 + bob, 12, 0, Math.PI * 2);
      ctx.arc(10, -33 + bob, 11, 0, Math.PI * 2);
      ctx.arc(0, -42 + bob, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6fb551';
      ctx.beginPath();
      ctx.arc(-2, -44 + bob, 8, 0, Math.PI * 2);
      ctx.arc(-12, -35 + bob, 6, 0, Math.PI * 2);
      ctx.fill();
      sparkle(14, -44, 5, '#fff4c2');
    } else if (plant.type === 'stone') {
      // Slate shrub: a chunky stone heart overgrown with moss.
      ctx.fillStyle = '#8d99a4';
      roundRect(ctx, -15, -24, 30, 24, 7);
      ctx.fill();
      ctx.fillStyle = '#b3bec7';
      roundRect(ctx, -12, -22, 13, 9, 4);
      ctx.fill();
      ctx.fillStyle = '#6c7883';
      ctx.beginPath();
      ctx.arc(5, -7, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5e9b47';
      ctx.beginPath();
      ctx.arc(-10, -24, 7, 0, Math.PI * 2);
      ctx.arc(3, -27, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#82c45e';
      ctx.beginPath();
      ctx.arc(-12, -26, 3.4, 0, Math.PI * 2);
      ctx.fill();
      sparkle(-15, -34, 4, '#e9fff2');
    } else {
      // Gem-blossom: a crystal flower around a glowing centre.
      ctx.strokeStyle = '#3f8f62';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(sway, -16, sway * 0.6, -30);
      ctx.stroke();
      leaf(-8, -12, -1);
      leaf(8, -18, 1);
      const cx = sway * 0.6;
      const cy = -34;
      const pulse = 0.85 + Math.sin(scene.run.elapsed * 3 + plant.sway) * 0.12;
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2 + scene.run.elapsed * 0.3;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(126,242,224,0.95)' : 'rgba(186,255,247,0.9)';
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * 10 * pulse, cy + Math.sin(a) * 10 * pulse, 6.5, 4, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#8ffff0';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 8);
      ctx.lineTo(cx + 7, cy);
      ctx.lineTo(cx, cy + 8);
      ctx.lineTo(cx - 7, cy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - 2, cy - 2, 2.4, 0, Math.PI * 2);
      ctx.fill();
      sparkle(cx + 14, cy - 8, 6, '#d8fffb');
      sparkle(cx - 15, cy + 5, 4, '#d8fffb');
    }

    if (plant.stage >= 3) {
      ctx.fillStyle = 'rgba(255,240,170,0.95)';
      const bob = Math.sin(scene.run.elapsed * 3 + plant.sway) * 2;
      ctx.beginPath();
      ctx.moveTo(0, -50 + bob);
      ctx.lineTo(4, -45 + bob);
      ctx.lineTo(0, -40 + bob);
      ctx.lineTo(-4, -45 + bob);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function leaf(x, y, dir) {
    ctx.fillStyle = '#6cb84f';
    ctx.beginPath();
    ctx.ellipse(x, y, 6.5, 3.2, dir * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8fd96b';
    ctx.beginPath();
    ctx.ellipse(x + dir * 1.5, y - 1, 3, 1.6, dir * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  function sparkle(x, y, size, color) {
    const tw = 0.55 + 0.45 * Math.sin(scene.run.elapsed * 4 + x + y);
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.5 + tw * 0.5;
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.lineTo(size * 0.35, 0);
    ctx.lineTo(0, size);
    ctx.lineTo(-size * 0.35, 0);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-size, 0);
    ctx.lineTo(0, size * 0.35);
    ctx.lineTo(size, 0);
    ctx.lineTo(0, -size * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawPlayer(game) {
    const b = game.player.body;
    const px = (b.x + 0.35) * TILE - game.camera.x;
    const py = (b.y + 1.6) * TILE - game.camera.y;
    const face = b.facing >= 0 ? 1 : -1;
    const walk = Math.sin(b.walking) * (b.onGround ? 4 : 0);
    ctx.save();
    ctx.translate(px, py);
    ctx.fillStyle = 'rgba(18,24,16,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 13, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.scale(face, 1);

    // Legs and boots.
    ctx.fillStyle = '#3f5f7c';
    ctx.fillRect(-8 + walk * 0.3, -16, 7, 12);
    ctx.fillRect(1 - walk * 0.3, -16, 7, 12);
    ctx.fillStyle = '#59412c';
    ctx.fillRect(-9 + walk * 0.3, -6, 9, 6);
    ctx.fillRect(0 - walk * 0.3, -6, 9, 6);

    // Overalls and shirt.
    ctx.fillStyle = '#e8d7ae';
    roundRect(ctx, -10, -34, 20, 16, 4);
    ctx.fill();
    ctx.fillStyle = '#4b8b73';
    roundRect(ctx, -10, -28, 20, 15, 4);
    ctx.fill();
    ctx.fillRect(-7, -34, 4, 8);
    ctx.fillRect(3, -34, 4, 8);
    ctx.fillStyle = '#3c705c';
    ctx.fillRect(-4, -25, 8, 5);

    // Head and straw hat.
    ctx.fillStyle = '#e9bd92';
    roundRect(ctx, -8, -49, 16, 16, 6);
    ctx.fill();
    ctx.fillStyle = '#2f2a24';
    ctx.fillRect(2, -44, 3, 3);
    ctx.fillStyle = '#d9a35f';
    ctx.beginPath();
    ctx.ellipse(0, -49, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8b972';
    roundRect(ctx, -8, -59, 16, 11, 5);
    ctx.fill();
    ctx.fillStyle = '#a8783f';
    ctx.fillRect(-8, -52, 16, 3);

    // The can, held out in front.
    const canBob = Math.sin(b.walking) * 1.5;
    ctx.fillStyle = '#5fa9bd';
    roundRect(ctx, 9, -24 + canBob, 10, 11, 2.5);
    ctx.fill();
    ctx.fillStyle = '#7ec6d8';
    ctx.fillRect(11, -22 + canBob, 5, 3);
    ctx.fillStyle = '#5fa9bd';
    ctx.fillRect(17, -28 + canBob, 3, 6);
    ctx.strokeStyle = '#5fa9bd';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(12, -24 + canBob, 5, Math.PI * 0.9, Math.PI * 2.1);
    ctx.stroke();
    ctx.restore();
  }

  function drawCursor(game, pointer) {
    if (!pointer.inside) return;
    const cell = game.cellAt(pointer.x, pointer.y);
    const world = game.world;
    if (cell.x < 0 || cell.y < 0 || cell.x >= world.width || cell.y >= world.height) return;
    const px = cell.x * TILE - game.camera.x;
    const py = cell.y * TILE - game.camera.y;
    const reachable = game.player.reaches(cell.x, cell.y);
    const plant = world.plantAt(cell.x, cell.y);
    const ready = plant && plant.stage >= 3;
    ctx.save();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = ready ? 'rgba(255,236,150,0.95)' : reachable ? 'rgba(255,255,255,0.8)' : 'rgba(255,130,130,0.35)';
    roundRect(ctx, px + 1, py + 1, TILE - 2, TILE - 2, 4);
    ctx.stroke();
    if (ready) {
      ctx.fillStyle = 'rgba(255,236,150,0.14)';
      roundRect(ctx, px + 1, py + 1, TILE - 2, TILE - 2, 4);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Pollen by day, fireflies by night: small drifting motes that keep the air alive. */
  function drawMotes(game, sky) {
    const night = sky.daylight < 0.35;
    for (let i = 0; i < 22; i += 1) {
      const drift = game.run.elapsed * (6 + (i % 5) * 3);
      const x = (i * 149 + drift + Math.sin(game.run.elapsed * 0.7 + i) * 24) % (VIEW.width + 40) - 20;
      const y = 150 + ((i * 97 + Math.sin(game.run.elapsed * 0.9 + i * 2) * 40) % 300);
      const alpha = night ? 0.35 + 0.3 * Math.sin(game.run.elapsed * 2 + i) : 0.22 + 0.18 * Math.sin(game.run.elapsed * 1.3 + i);
      ctx.fillStyle = night ? `rgba(190,255,180,${Math.max(0.08, alpha)})` : `rgba(255,250,214,${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, night ? 2.2 : 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawFrost(game, sky) {
    if (sky.frost <= 0) return;
    const edge = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.22, VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.8);
    edge.addColorStop(0, 'rgba(196,236,255,0)');
    edge.addColorStop(1, `rgba(196,236,255,${0.42 * sky.frost})`);
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = `rgba(235,250,255,${0.8 * sky.frost})`;
    for (const flake of flakes) {
      const x = (flake.x + game.run.elapsed * flake.drift * 20) % VIEW.width;
      const y = (flake.y + game.run.elapsed * flake.speed) % VIEW.height;
      ctx.beginPath();
      ctx.arc(x, y, flake.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function draw(game, pointer) {
    scene = game;
    const sky = game.sky();
    drawSky(game);
    drawHills(game);

    const world = game.world;
    const x0 = Math.max(0, Math.floor(game.camera.x / TILE) - 1);
    const y0 = Math.max(0, Math.floor(game.camera.y / TILE) - 1);
    const x1 = Math.min(world.width - 1, Math.ceil((game.camera.x + VIEW.width) / TILE));
    const y1 = Math.min(world.height - 1, Math.ceil((game.camera.y + VIEW.height) / TILE));
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) drawBlock(x, y, x * TILE - game.camera.x, y * TILE - game.camera.y);
    }

    for (const plant of world.state.plants) {
      if (plant.x < x0 - 2 || plant.x > x1 + 2) continue;
      ctx.save();
      ctx.translate(-game.camera.x, -game.camera.y);
      drawPlant(plant);
      ctx.restore();
    }

    const b = game.player.body;
    if (game.run.mode === 'play' || game.run.mode === 'won' || game.run.mode === 'lost') drawPlayer(game);
    else if (game.run.mode === 'title') {
      // On the title screen the gardener stands in the world behind the card.
      ctx.globalAlpha = 0.9;
      drawPlayer(game);
      ctx.globalAlpha = 1;
    }

    ctx.save();
    ctx.translate(-game.camera.x, -game.camera.y);
    for (const p of game.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const f of game.floaters) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.fillStyle = f.color;
      ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    if (sky.daylight < 0.85) {
      ctx.fillStyle = `rgba(14,22,48,${(1 - sky.daylight) * 0.42})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    drawMotes(game, sky);
    drawFrost(game, sky);
    drawCursor(game, pointer);
    void b;
  }

  return { draw };
}
