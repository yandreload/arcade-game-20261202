// The reef's rules and state, with no drawing and no browser in it: the guppy,
// the pool of pellets, puffers, jellies and power-ups, spawning, collisions,
// score, lives and waves. step() advances one fixed step and returns what
// happened as bit flags, so the caller can react without the world knowing about
// screens or sound. Nothing here allocates after createWorld returns.
import { FIELD, GUPPY, JELLY, LIVES, PELLET, POOL_SIZE, POWERUP, PUFFER, STEP, WAVE } from './config.js';

export const KIND_PELLET = 0;
export const KIND_PUFFER = 1;
export const KIND_JELLY = 2;
export const KIND_SHIELD = 3;
export const KIND_STAR = 4;

export const EVENT_EAT = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_POWER = 8;
export const EVENT_WAVE = 16;
export const EVENT_SHIELD = 32;

function circleHit(ax, ay, ar, bx, by, br) {
  const dx = ax - bx;
  const dy = ay - by;
  const reach = ar + br;
  return dx * dx + dy * dy < reach * reach;
}

export function createWorld(random) {
  const guppy = { x: 0, y: 0, angle: 0, invulnerable: 0 };
  const entities = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    entities.push({ active: false, kind: KIND_PELLET, x: 0, y: 0, baseY: 0, radius: 0, speed: 0, phase: 0 });
  }
  const state = {
    guppy,
    entities,
    score: 0,
    lives: LIVES,
    wave: 1,
    elapsed: 0,
    shield: false,
    doubleUntil: 0,
    /** Seconds left of the big "WAVE N" banner after a wave starts. */
    waveFlash: 0,
    pelletTimer: 0,
    pufferTimer: 0,
    jellyTimer: 0,
    powerTimer: 0,
    powerKind: KIND_SHIELD,
  };

  function reset() {
    guppy.x = FIELD.width * 0.3;
    guppy.y = FIELD.height * 0.5;
    guppy.angle = 0;
    guppy.invulnerable = 0;
    for (const entity of entities) entity.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.elapsed = 0;
    state.shield = false;
    state.doubleUntil = 0;
    state.waveFlash = 0;
    state.pelletTimer = 0.4;
    state.pufferTimer = PUFFER.interval;
    state.jellyTimer = JELLY.interval;
    state.powerTimer = POWERUP.interval;
    state.powerKind = KIND_SHIELD;
  }

  function freeEntity() {
    for (let index = 0; index < entities.length; index += 1) {
      if (!entities[index].active) return entities[index];
    }
    return null;
  }

  function pelletCount() {
    let count = 0;
    for (const entity of entities) if (entity.active && entity.kind === KIND_PELLET) count += 1;
    return count;
  }

  function spawnPellet() {
    if (pelletCount() >= PELLET.max) return;
    const entity = freeEntity();
    if (entity === null) return;
    entity.active = true;
    entity.kind = KIND_PELLET;
    entity.radius = PELLET.radius;
    entity.x = 80 + random() * (FIELD.width - 160);
    entity.y = 70 + random() * (FIELD.height - 190);
    entity.baseY = entity.y;
    entity.speed = PELLET.drift;
    entity.phase = random() * Math.PI * 2;
  }

  function spawnPuffer() {
    const entity = freeEntity();
    if (entity === null) return;
    entity.active = true;
    entity.kind = KIND_PUFFER;
    entity.radius = PUFFER.radius;
    entity.x = FIELD.width + entity.radius + 10;
    entity.y = 70 + random() * (FIELD.height - 190);
    entity.baseY = entity.y;
    entity.speed = PUFFER.speed + PUFFER.speedPerWave * (state.wave - 1) + random() * 24;
    entity.phase = random() * Math.PI * 2;
  }

  function spawnJelly() {
    const entity = freeEntity();
    if (entity === null) return;
    entity.active = true;
    entity.kind = KIND_JELLY;
    entity.radius = JELLY.radius;
    entity.x = FIELD.width + entity.radius + 10;
    entity.y = 90 + random() * (FIELD.height - 230);
    entity.baseY = entity.y;
    entity.speed = JELLY.speed + JELLY.speedPerWave * (state.wave - 1) + random() * 20;
    entity.phase = random() * Math.PI * 2;
  }

  function spawnPowerUp() {
    const entity = freeEntity();
    if (entity === null) return;
    entity.active = true;
    entity.kind = state.powerKind;
    entity.radius = POWERUP.radius;
    entity.x = FIELD.width + entity.radius + 10;
    entity.y = 100 + random() * (FIELD.height - 260);
    entity.baseY = entity.y;
    entity.speed = 60;
    entity.phase = random() * Math.PI * 2;
    state.powerKind = state.powerKind === KIND_SHIELD ? KIND_STAR : KIND_SHIELD;
  }

  function pointsFor(base) {
    return state.elapsed < state.doubleUntil ? base * 2 : base;
  }

  /**
   * One fixed step. `mx`/`my` is the swimming direction (already normalised, or
   * 0,0 for still). With `harmless` set (the title screen's backdrop) things
   * drift but nothing touches the guppy and nothing scores.
   */
  function step(dt, mx, my, harmless) {
    let events = 0;
    state.elapsed += dt;
    const wave = Math.min(WAVE.max, 1 + Math.floor(state.elapsed / WAVE.seconds));
    if (wave !== state.wave) {
      state.wave = wave;
      state.waveFlash = 2;
      events |= EVENT_WAVE;
    }
    if (state.waveFlash > 0) state.waveFlash = Math.max(0, state.waveFlash - dt);

    // Swim, clamped to the reef, and turn smoothly toward the swimming direction.
    if (mx !== 0 || my !== 0) {
      const length = Math.hypot(mx, my);
      const nx = mx / length;
      const ny = my / length;
      guppy.x = Math.min(FIELD.width - GUPPY.radius, Math.max(GUPPY.radius, guppy.x + nx * GUPPY.speed * dt));
      guppy.y = Math.min(FIELD.height - GUPPY.radius - 8, Math.max(GUPPY.radius + 8, guppy.y + ny * GUPPY.speed * dt));
      const target = Math.atan2(ny, nx);
      let diff = target - guppy.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      guppy.angle += diff * Math.min(1, GUPPY.turn * dt);
    }
    if (guppy.invulnerable > 0) guppy.invulnerable = Math.max(0, guppy.invulnerable - dt);

    state.pelletTimer -= dt;
    if (state.pelletTimer <= 0) {
      spawnPellet();
      state.pelletTimer += PELLET.interval;
    }
    state.pufferTimer -= dt;
    if (state.pufferTimer <= 0) {
      spawnPuffer();
      state.pufferTimer += Math.max(PUFFER.minInterval, PUFFER.interval * PUFFER.intervalScale ** (state.wave - 1));
    }
    state.jellyTimer -= dt;
    if (state.jellyTimer <= 0) {
      spawnJelly();
      state.jellyTimer += Math.max(JELLY.minInterval, JELLY.interval * JELLY.intervalScale ** (state.wave - 1));
    }
    state.powerTimer -= dt;
    if (state.powerTimer <= 0) {
      spawnPowerUp();
      state.powerTimer += POWERUP.interval + random() * POWERUP.intervalJitter;
    }

    for (let index = 0; index < entities.length; index += 1) {
      const entity = entities[index];
      if (!entity.active) continue;
      if (entity.kind === KIND_JELLY) {
        entity.x -= entity.speed * dt;
        entity.y = entity.baseY + Math.sin(state.elapsed * JELLY.bobSpeed + entity.phase) * JELLY.bob;
      } else if (entity.kind === KIND_PUFFER) {
        entity.x -= entity.speed * dt;
        entity.y = entity.baseY + Math.sin(state.elapsed * 1.1 + entity.phase) * 18;
      } else {
        entity.x -= entity.speed * dt;
      }
      if (entity.x < -entity.radius - 20) {
        entity.active = false;
        if (!harmless && (entity.kind === KIND_PUFFER || entity.kind === KIND_JELLY)) {
          state.score += pointsFor(entity.kind === KIND_PUFFER ? PUFFER.dodgePoints : JELLY.dodgePoints);
        }
        continue;
      }
      if (harmless) continue;
      if (!circleHit(guppy.x, guppy.y, GUPPY.radius, entity.x, entity.y, entity.radius)) continue;
      if (entity.kind === KIND_PELLET) {
        entity.active = false;
        state.score += pointsFor(PELLET.points);
        events |= EVENT_EAT;
      } else if (entity.kind === KIND_SHIELD) {
        entity.active = false;
        state.shield = true;
        events |= EVENT_POWER;
      } else if (entity.kind === KIND_STAR) {
        entity.active = false;
        state.doubleUntil = state.elapsed + POWERUP.doubleSeconds;
        events |= EVENT_POWER;
      } else if (state.shield) {
        // The bubble pops instead of the guppy: one free sting.
        entity.active = false;
        state.shield = false;
        events |= EVENT_SHIELD;
      } else if (guppy.invulnerable === 0) {
        entity.active = false;
        state.lives -= 1;
        guppy.invulnerable = GUPPY.invulnerable;
        events |= EVENT_HIT;
        if (state.lives === 0) {
          events |= EVENT_OVER;
          break;
        }
      }
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
