// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 reef is scaled to fit the window and centred, the margin filled with
// deep water. Corals, seaweed and rocks are laid out once from a fixed seed, so
// the reef looks the same every visit. Canvas shapes and text for everything:
// the guppy, puffers, jellies, pellets, power-ups, the HUD and the panels.
import { FIELD, FONT, GUPPY, LIVES, PALETTE } from './config.js';
import { KIND_JELLY, KIND_PELLET, KIND_PUFFER, KIND_SHIELD, KIND_STAR } from './world.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The panel's width; its height grows with its lines: room for the title, the lines and the prompt. */
const PANEL = { width: 640, top: 150, line: 36, bottom: 76 };
const HEART = { size: 24, gap: 10 };
const BUBBLES = 14;

function cachedLabel(prefix) {
  let value = null;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

function heartPath(context, x, y, size) {
  context.beginPath();
  context.moveTo(x, y + size * 0.32);
  context.bezierCurveTo(x, y, x - size * 0.5, y - size * 0.1, x - size * 0.5, y + size * 0.18);
  context.bezierCurveTo(x - size * 0.5, y + size * 0.5, x - size * 0.2, y + size * 0.72, x, y + size);
  context.bezierCurveTo(x + size * 0.2, y + size * 0.72, x + size * 0.5, y + size * 0.5, x + size * 0.5, y + size * 0.18);
  context.bezierCurveTo(x + size * 0.5, y - size * 0.1, x, y, x, y + size * 0.32);
  context.closePath();
}

function starPath(context, x, y, radius) {
  context.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? radius : radius * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) context.moveTo(px, py);
    else context.lineTo(px, py);
  }
  context.closePath();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const waveLabel = cachedLabel('WAVE ');
  const finalLabel = cachedLabel('FINAL SCORE ');
  const bestLabel = cachedLabel('BEST ');

  // The reef's furniture, fixed once: coral fans, seaweed clumps and rocks.
  const decorRandom = createRandom(20261202);
  const corals = [];
  for (let i = 0; i < 9; i += 1) {
    corals.push({
      x: 30 + decorRandom() * (FIELD.width - 60),
      base: FIELD.height - 6,
      height: 46 + decorRandom() * 70,
      width: 26 + decorRandom() * 30,
      branches: 3 + Math.floor(decorRandom() * 3),
      color: [PALETTE.coralPink, PALETTE.coralOrange, PALETTE.coralPurple][i % 3],
      sway: decorRandom() * Math.PI * 2,
    });
  }
  const weeds = [];
  for (let i = 0; i < 12; i += 1) {
    weeds.push({
      x: 20 + decorRandom() * (FIELD.width - 40),
      height: 50 + decorRandom() * 90,
      lean: (decorRandom() - 0.5) * 30,
      color: i % 2 === 0 ? PALETTE.seaweed : PALETTE.seaweedDark,
      phase: decorRandom() * Math.PI * 2,
    });
  }
  const rocks = [];
  for (let i = 0; i < 7; i += 1) {
    rocks.push({
      x: 40 + decorRandom() * (FIELD.width - 80),
      y: FIELD.height - 14 - decorRandom() * 8,
      rx: 26 + decorRandom() * 34,
      ry: 10 + decorRandom() * 12,
    });
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, bold) {
    const key = `${size}${bold ? 'b' : ''}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function drawReef(state) {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.waterTop);
    gradient.addColorStop(0.55, PALETTE.waterMid);
    gradient.addColorStop(1, PALETTE.waterBottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    // Sun rays slanting down from the surface.
    context.save();
    context.globalAlpha = 0.07;
    context.fillStyle = '#eafcff';
    for (let i = 0; i < 5; i += 1) {
      const x = 120 + i * 240 + Math.sin(state.elapsed * 0.1 + i) * 14;
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x + 90, 0);
      context.lineTo(x + 190, FIELD.height);
      context.lineTo(x + 60, FIELD.height);
      context.closePath();
      context.fill();
    }
    context.restore();

    // Sandy floor.
    context.fillStyle = PALETTE.sand;
    context.beginPath();
    context.moveTo(0, FIELD.height - 42);
    context.quadraticCurveTo(FIELD.width * 0.3, FIELD.height - 58, FIELD.width * 0.6, FIELD.height - 40);
    context.quadraticCurveTo(FIELD.width * 0.85, FIELD.height - 26, FIELD.width, FIELD.height - 44);
    context.lineTo(FIELD.width, FIELD.height);
    context.lineTo(0, FIELD.height);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.sandDark;
    for (const rock of rocks) {
      context.beginPath();
      context.ellipse(rock.x, rock.y, rock.rx, rock.ry, 0, 0, Math.PI * 2);
      context.fill();
    }

    // Seaweed sways with the current.
    context.lineCap = 'round';
    for (const weed of weeds) {
      const sway = Math.sin(state.elapsed * 0.9 + weed.phase) * 12;
      context.strokeStyle = weed.color;
      context.lineWidth = 7;
      context.beginPath();
      context.moveTo(weed.x, FIELD.height);
      context.quadraticCurveTo(weed.x + weed.lean * 0.4, FIELD.height - weed.height * 0.6, weed.x + weed.lean + sway, FIELD.height - weed.height);
      context.stroke();
    }

    // Coral fans.
    for (const coral of corals) {
      const sway = Math.sin(state.elapsed * 0.7 + coral.sway) * 5;
      context.strokeStyle = coral.color;
      context.lineWidth = coral.width * 0.24;
      for (let b = 0; b < coral.branches; b += 1) {
        const spread = (b - (coral.branches - 1) / 2) * coral.width * 0.55;
        context.beginPath();
        context.moveTo(coral.x, coral.base);
        context.quadraticCurveTo(coral.x + spread * 0.4, coral.base - coral.height * 0.6, coral.x + spread + sway, coral.base - coral.height);
        context.stroke();
      }
      context.fillStyle = coral.color;
      context.beginPath();
      context.arc(coral.x, coral.base - coral.height * 0.2, coral.width * 0.2, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawPellet(entity, state) {
    const pulse = 1 + Math.sin(state.elapsed * 6 + entity.phase) * 0.15;
    context.fillStyle = PALETTE.pelletGlow;
    context.globalAlpha = 0.35;
    context.beginPath();
    context.arc(entity.x, entity.y, entity.radius * 2.1 * pulse, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
    context.fillStyle = PALETTE.pellet;
    context.beginPath();
    context.arc(entity.x, entity.y, entity.radius * pulse, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#fffbe6';
    context.beginPath();
    context.arc(entity.x - 2, entity.y - 2, entity.radius * 0.35, 0, Math.PI * 2);
    context.fill();
  }

  function drawPuffer(entity, state) {
    const breathe = 1 + Math.sin(state.elapsed * 3 + entity.phase) * 0.06;
    const r = entity.radius * breathe;
    context.fillStyle = PALETTE.puffer;
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2 + entity.phase;
      const x1 = entity.x + Math.cos(a) * r * 0.85;
      const y1 = entity.y + Math.sin(a) * r * 0.85;
      const x2 = entity.x + Math.cos(a) * r * 1.35;
      const y2 = entity.y + Math.sin(a) * r * 1.35;
      const x3 = entity.x + Math.cos(a + 0.22) * r * 0.85;
      const y3 = entity.y + Math.sin(a + 0.22) * r * 0.85;
      context.beginPath();
      context.moveTo(x1, y1);
      context.lineTo(x2, y2);
      context.lineTo(x3, y3);
      context.closePath();
      context.fill();
    }
    context.beginPath();
    context.arc(entity.x, entity.y, r, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.pufferBelly;
    context.beginPath();
    context.ellipse(entity.x - r * 0.1, entity.y + r * 0.32, r * 0.55, r * 0.42, 0, 0, Math.PI * 2);
    context.fill();
    // Grumpy eyes, looking left at the guppy's reef.
    for (const side of [-1, 1]) {
      context.fillStyle = '#ffffff';
      context.beginPath();
      context.arc(entity.x - r * 0.42 + side * r * 0.22, entity.y - r * 0.3, r * 0.2, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#241b2e';
      context.beginPath();
      context.arc(entity.x - r * 0.46 + side * r * 0.22, entity.y - r * 0.3, r * 0.1, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawJelly(entity, state) {
    const pulse = 1 + Math.sin(state.elapsed * 4 + entity.phase) * 0.12;
    const r = entity.radius * pulse;
    context.fillStyle = PALETTE.jellyGlow;
    context.globalAlpha = 0.3;
    context.beginPath();
    context.arc(entity.x, entity.y, r * 1.5, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
    context.fillStyle = PALETTE.jelly;
    context.beginPath();
    context.arc(entity.x, entity.y, r, Math.PI, 0);
    context.quadraticCurveTo(entity.x + r, entity.y + r * 0.35, entity.x, entity.y + r * 0.3);
    context.quadraticCurveTo(entity.x - r, entity.y + r * 0.35, entity.x - r, entity.y);
    context.closePath();
    context.fill();
    context.fillStyle = '#ffd6de';
    context.beginPath();
    context.arc(entity.x - r * 0.3, entity.y - r * 0.35, r * 0.22, 0, Math.PI * 2);
    context.fill();
    // Trailing tentacles.
    context.strokeStyle = PALETTE.jellyGlow;
    context.lineWidth = 3;
    context.lineCap = 'round';
    for (let t = -2; t <= 2; t += 1) {
      const x0 = entity.x + (t * r) / 3;
      const wave = Math.sin(state.elapsed * 5 + entity.phase + t) * 8;
      context.beginPath();
      context.moveTo(x0, entity.y + r * 0.25);
      context.quadraticCurveTo(x0 + wave, entity.y + r * 0.9, x0 - wave * 0.6, entity.y + r * 1.5);
      context.stroke();
    }
    // Sleepy eyes.
    context.fillStyle = '#5c1a2e';
    context.beginPath();
    context.arc(entity.x - r * 0.32, entity.y - r * 0.1, r * 0.09, 0, Math.PI * 2);
    context.arc(entity.x + r * 0.32, entity.y - r * 0.1, r * 0.09, 0, Math.PI * 2);
    context.fill();
  }

  function drawPowerUp(entity, state) {
    const bob = Math.sin(state.elapsed * 3 + entity.phase) * 4;
    const y = entity.y + bob;
    if (entity.kind === KIND_SHIELD) {
      context.strokeStyle = PALETTE.shield;
      context.lineWidth = 3;
      context.fillStyle = 'rgba(144, 224, 239, 0.25)';
      context.beginPath();
      context.arc(entity.x, y, entity.radius, 0, Math.PI * 2);
      context.fill();
      context.stroke();
      context.fillStyle = '#ffffff';
      context.beginPath();
      context.arc(entity.x - 5, y - 6, 4, 0, Math.PI * 2);
      context.fill();
    } else {
      context.fillStyle = PALETTE.star;
      starPath(context, entity.x, y, entity.radius + 3);
      context.fill();
      context.fillStyle = '#fff3b0';
      starPath(context, entity.x, y, entity.radius * 0.5);
      context.fill();
    }
  }

  function drawGuppy(state) {
    const guppy = state.guppy;
    // Blink while invulnerable after a sting: hidden on every other tenth of a second.
    if (guppy.invulnerable > 0 && Math.floor(guppy.invulnerable * 10) % 2 === 0) return;
    const wag = Math.sin(state.elapsed * 12) * 0.35;
    context.save();
    context.translate(guppy.x, guppy.y);
    context.rotate(guppy.angle);
    const r = GUPPY.radius;
    // Tail fin, wagging.
    context.fillStyle = PALETTE.guppyFin;
    context.beginPath();
    context.moveTo(-r * 0.7, 0);
    context.lineTo(-r * 1.7, -r * 0.75 + wag * r * 0.5);
    context.lineTo(-r * 1.45, 0);
    context.lineTo(-r * 1.7, r * 0.75 - wag * r * 0.5);
    context.closePath();
    context.fill();
    // Body.
    context.fillStyle = PALETTE.guppy;
    context.beginPath();
    context.ellipse(0, 0, r * 1.15, r * 0.72, 0, 0, Math.PI * 2);
    context.fill();
    // Belly.
    context.fillStyle = PALETTE.guppyBelly;
    context.beginPath();
    context.ellipse(r * 0.1, r * 0.28, r * 0.8, r * 0.38, 0, 0, Math.PI * 2);
    context.fill();
    // Dorsal fin.
    context.fillStyle = PALETTE.guppyFin;
    context.beginPath();
    context.moveTo(-r * 0.2, -r * 0.6);
    context.quadraticCurveTo(r * 0.25, -r * 1.25, r * 0.6, -r * 0.55);
    context.closePath();
    context.fill();
    // Stripes.
    context.strokeStyle = 'rgba(251, 133, 0, 0.55)';
    context.lineWidth = 3;
    for (const sx of [-0.35, 0.05]) {
      context.beginPath();
      context.moveTo(r * sx, -r * 0.62);
      context.quadraticCurveTo(r * (sx + 0.12), 0, r * sx, r * 0.62);
      context.stroke();
    }
    // Eye, always toward where the guppy swims.
    context.fillStyle = '#ffffff';
    context.beginPath();
    context.arc(r * 0.62, -r * 0.2, r * 0.26, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#1b1b1b';
    context.beginPath();
    context.arc(r * 0.7, -r * 0.2, r * 0.13, 0, Math.PI * 2);
    context.fill();
    context.restore();

    // Bubble shield ring while a shield is held.
    if (state.shield) {
      context.strokeStyle = PALETTE.shield;
      context.lineWidth = 3;
      context.fillStyle = 'rgba(144, 224, 239, 0.12)';
      context.beginPath();
      context.arc(guppy.x, guppy.y, r * 1.7, 0, Math.PI * 2);
      context.fill();
      context.stroke();
    }
  }

  function drawBubbles(state) {
    context.strokeStyle = 'rgba(189, 224, 254, 0.5)';
    context.lineWidth = 2;
    for (let i = 0; i < BUBBLES; i += 1) {
      const speed = 22 + (i % 4) * 9;
      const x = ((i * 97 + 53) % FIELD.width) + Math.sin(state.elapsed * 0.8 + i * 2) * 10;
      const y = FIELD.height - ((state.elapsed * speed + i * 61) % (FIELD.height + 40)) + 20;
      const r = 3 + (i % 3) * 2.5;
      context.beginPath();
      context.arc(x, y, r, 0, Math.PI * 2);
      context.stroke();
    }
  }

  function drawHud(state, screen) {
    context.textBaseline = 'top';
    // Lives: hearts in the top-left corner.
    for (let life = 0; life < LIVES; life += 1) {
      const x = 30 + life * (HEART.size + HEART.gap);
      context.fillStyle = life < state.lives ? PALETTE.heart : PALETTE.heartEmpty;
      heartPath(context, x, 24, HEART.size);
      context.fill();
    }
    // A bubble badge beside the hearts while a shield is held.
    if (state.shield) {
      const x = 30 + LIVES * (HEART.size + HEART.gap) + 14;
      context.strokeStyle = PALETTE.shield;
      context.lineWidth = 2.5;
      context.beginPath();
      context.arc(x, 34, 11, 0, Math.PI * 2);
      context.stroke();
    }
    // Score at the top, centred.
    text(scoreLabel(state.score.toLocaleString('en-US')), FIELD.width / 2, 16, 32, PALETTE.text, 'center', true);
    // Double-points countdown under the score, only while it lasts.
    if (state.elapsed < state.doubleUntil) {
      const left = Math.ceil(state.doubleUntil - state.elapsed);
      text(`2x POINTS · ${left}s`, FIELD.width / 2, 54, 18, PALETTE.star, 'center', true);
    }
    // Wave number in the top-right corner.
    text(waveLabel(state.wave), FIELD.width - 24, 16, 30, PALETTE.text, 'right', true);
    // A fresh wave gets a big centre banner for a moment — during play only,
    // so it never collides with the game-over panel.
    if (screen === SCREEN_PLAY && state.waveFlash > 0 && state.wave > 1) {
      context.globalAlpha = Math.min(1, state.waveFlash);
      text(`WAVE ${state.wave}`, FIELD.width / 2, 200, 64, PALETTE.text, 'center', true);
      context.globalAlpha = 1;
    }
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.globalAlpha = 0.92;
    context.fillRect(x, y, PANEL.width, height);
    context.globalAlpha = 1;
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 82, 52, PALETTE.text, 'center', true);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 22, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 24, PALETTE.star, 'center', true);
  }

  const TITLE_LINES = [
    'Guide your guppy through the coral reef.',
    'Snack on pellets, dodge puffers and jellies.',
    'Grab bubbles for a shield, stars for double points.',
    'Move with WASD or arrow keys — or steer with the mouse.',
    '',
  ];
  const PAUSED_LINES = ['The reef will wait for you.'];
  const OVER_LINES = ['', ''];

  /** Paint one frame: the reef, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.waterBottom;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawReef(state);
    for (const entity of state.entities) {
      if (!entity.active) continue;
      if (entity.kind === KIND_PELLET) drawPellet(entity, state);
      else if (entity.kind === KIND_PUFFER) drawPuffer(entity, state);
      else if (entity.kind === KIND_JELLY) drawJelly(entity, state);
      else drawPowerUp(entity, state);
    }
    drawGuppy(state);
    drawBubbles(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = bestLabel(best.toLocaleString('en-US'));
      drawPanel('GUPPY DASH', TITLE_LINES, 'Press Space or click to start');
      return;
    }
    drawHud(state, screen);
    if (screen === SCREEN_PAUSED) drawPanel('PAUSED', PAUSED_LINES, 'Press P to keep swimming');
    else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = finalLabel(state.score.toLocaleString('en-US'));
      OVER_LINES[1] = bestLabel(best.toLocaleString('en-US'));
      drawPanel('GAME OVER', OVER_LINES, 'Press Space or click to swim again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return {
    draw,
    /** Turn a pointer spot in page (CSS) pixels into reef coordinates. */
    toField(cssX, cssY) {
      const ratio = window.devicePixelRatio || 1;
      return {
        x: (cssX * ratio - view.x) / view.scale,
        y: (cssY * ratio - view.y) / view.scale,
      };
    },
  };
}
