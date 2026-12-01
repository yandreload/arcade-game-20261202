// The screenshot scenes behind ?shot=start|play|frenzy|end. Each one plays the
// real rules forward from a fresh reef for a fixed number of steps, steered by a
// simple autopilot (chase the nearest pellet, keep clear of puffers and jellies),
// so the frame is what a short game really looks like and the same seed always
// gives the same frame.
import { FIELD, GUPPY, STEP } from './config.js';
import { EVENT_OVER, KIND_JELLY, KIND_PELLET, KIND_PUFFER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const FRENZY_SECONDS = 68;
const END_LIMIT_SECONDS = 600;
/**
 * How far ahead, in seconds, the autopilot checks each way it could swim: the
 * play scene's pilot looks well ahead and keeps all its lives. The end scene's
 * pilot is reckless instead — it chases pellets and never dodges — so it is
 * caught out once the reef speeds up, as a hurried player is.
 */
const HORIZON_PLAY = 0.8;
const HORIZON_END = 0.2;
const SAMPLE = 1 / 30;
/** Extra room, in pixels, the pilot keeps between the guppy and a stinging creature. */
const MARGIN = 26;

/** Would swimming in `direction` (a unit vector) run the guppy into a puffer or jelly within `horizon` seconds? */
function hitsSoon(state, direction, horizon) {
  const guppy = state.guppy;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - GUPPY.radius, Math.max(GUPPY.radius, guppy.x + direction.x * GUPPY.speed * t));
    const y = Math.min(FIELD.height - GUPPY.radius - 8, Math.max(GUPPY.radius + 8, guppy.y + direction.y * GUPPY.speed * t));
    for (let index = 0; index < state.entities.length; index += 1) {
      const entity = state.entities[index];
      if (!entity.active || (entity.kind !== KIND_PUFFER && entity.kind !== KIND_JELLY)) continue;
      const ex = entity.x - entity.speed * t;
      const dx = ex - x;
      const dy = entity.y - y;
      const reach = GUPPY.radius + entity.radius + MARGIN;
      if (dx * dx + dy * dy < reach * reach) return true;
    }
  }
  return false;
}

/** The nearest pellet, or null when the reef has none right now. */
function nearestPellet(state) {
  const guppy = state.guppy;
  let best = null;
  let bestDist = Infinity;
  for (let index = 0; index < state.entities.length; index += 1) {
    const entity = state.entities[index];
    if (!entity.active || entity.kind !== KIND_PELLET) continue;
    const dx = entity.x - guppy.x;
    const dy = entity.y - guppy.y;
    const dist = dx * dx + dy * dy;
    if (dist < bestDist) {
      bestDist = dist;
      best = entity;
    }
  }
  return best;
}

/**
 * Steer toward the nearest pellet, unless that way is about to sting: then try
 * up, down, left, right and staying put, and take the first safe one. A
 * reckless pilot skips the dodging entirely and just chases pellets, the way a
 * hurried player does — it is how the end scene gets caught out.
 */
function autopilot(state, horizon, reckless) {
  const guppy = state.guppy;
  const pellet = nearestPellet(state);
  let wanted = { x: 0, y: 0 };
  if (pellet !== null) {
    const dx = pellet.x - guppy.x;
    const dy = pellet.y - guppy.y;
    const length = Math.hypot(dx, dy) || 1;
    wanted = { x: dx / length, y: dy / length };
  }
  if (reckless) return wanted;
  if (!hitsSoon(state, wanted, horizon)) return wanted;
  const tries = [
    { x: 0, y: -1 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
    { x: 1, y: 0 },
    { x: 0, y: 0 },
  ];
  for (const direction of tries) {
    if (!hitsSoon(state, direction, horizon)) return direction;
  }
  return wanted;
}

/**
 * Set `world` to the named scene (start, play, frenzy or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'frenzy' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, 0, 0, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const seconds = name === 'end' ? END_LIMIT_SECONDS : name === 'frenzy' ? FRENZY_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  const reckless = name === 'end';
  for (let index = 0; index < seconds / STEP; index += 1) {
    const move = autopilot(world.state, horizon, reckless);
    if (world.step(STEP, move.x, move.y, false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
