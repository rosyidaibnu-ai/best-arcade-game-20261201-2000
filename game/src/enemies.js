// The void creatures: five original kinds, each with its own movement, and the
// wave patterns that send them in. Every spawn is drawn from the seeded random
// stream, so a seed replays the same assault.
import { FIELD, CORE, ENEMY_TYPES, SPAWN_COST, WAVE_BUDGET_BASE, WAVE_BUDGET_PER_WAVE, SPAWN_INTERVAL } from './config.js';

const TWO_PI = Math.PI * 2;

/** Pick a point just outside the field on a random edge. */
function edgePoint(random) {
  const side = Math.floor(random.next() * 4);
  const m = 40;
  if (side === 0) return { x: random.range(0, FIELD.width), y: -m };
  if (side === 1) return { x: FIELD.width + m, y: random.range(0, FIELD.height) };
  if (side === 2) return { x: random.range(0, FIELD.width), y: FIELD.height + m };
  return { x: -m, y: random.range(0, FIELD.height) };
}

/** The mix of kinds a wave may use: brutes and splitters join later waves. */
export function waveMix(wave) {
  const mix = ['mite', 'mite', 'shard'];
  if (wave >= 2) mix.push('weaver', 'shard');
  if (wave >= 3) mix.push('splitter');
  if (wave >= 4) mix.push('brute');
  if (wave >= 6) mix.push('weaver', 'brute', 'splitter');
  return mix;
}

export function waveBudget(wave) {
  return WAVE_BUDGET_BASE + WAVE_BUDGET_PER_WAVE * wave;
}

/** Build one wave's spawn queue: a list of {kind, delay} in arrival order. */
export function buildWaveQueue(wave, random) {
  let budget = waveBudget(wave);
  const mix = waveMix(wave);
  const queue = [];
  let delay = 0.4;
  // Open with a ring when the wave is big enough to deserve one.
  if (wave >= 3 && budget >= 12) {
    const count = 6 + Math.min(6, wave);
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * TWO_PI;
      queue.push({ kind: 'mite', delay: 0.2, ring: a });
      budget -= SPAWN_COST.mite;
    }
    delay = 1.2;
  }
  while (budget > 0) {
    const kind = random.pick(mix);
    const cost = SPAWN_COST[kind];
    if (cost > budget && queue.length > 0) break;
    queue.push({ kind, delay });
    budget -= cost;
    delay += SPAWN_INTERVAL * random.range(0.6, 1.3);
  }
  return queue;
}

export function createEnemy(kind, random, ringAngle) {
  const t = ENEMY_TYPES[kind];
  const p = ringAngle === undefined ? edgePoint(random) : {
    x: CORE.x + Math.cos(ringAngle) * (FIELD.width / 2 + 40),
    y: CORE.y + Math.sin(ringAngle) * (FIELD.height / 2 + 40),
  };
  return {
    kind,
    x: p.x,
    y: p.y,
    vx: 0,
    vy: 0,
    hp: t.hp,
    maxHp: t.hp,
    speed: t.speed,
    radius: t.radius,
    score: t.score,
    colour: t.colour,
    // Weavers ride a sine; brutes lumber straight; mites wobble.
    phase: random.range(0, TWO_PI),
    wobble: random.range(0.6, 1.4),
    hitFlash: 0,
    spawnAge: 0,
  };
}

/** Steer one enemy toward the core for `dt` seconds. `speedScale` grows with the wave. */
export function steerEnemy(e, dt, time, speedScale = 1) {
  const dx = CORE.x - e.x;
  const dy = CORE.y - e.y;
  const dist = Math.hypot(dx, dy) || 1;
  let nx = dx / dist;
  let ny = dy / dist;
  if (e.kind === 'weaver') {
    // Sine drift across the approach line.
    const s = Math.sin(time * 2.2 + e.phase) * 0.8;
    const px = -ny * s;
    const py = nx * s;
    nx += px;
    ny += py;
    const len = Math.hypot(nx, ny) || 1;
    nx /= len;
    ny /= len;
  } else if (e.kind === 'mite') {
    const s = Math.sin(time * 3.1 + e.phase) * 0.35 * e.wobble;
    nx += -ny * s;
    ny += nx * s;
    const len = Math.hypot(nx, ny) || 1;
    nx /= len;
    ny /= len;
  }
  const speed = e.speed * speedScale * (e.kind === 'brute' ? 1 + 0.04 * Math.min(8, e.spawnAge) : 1);
  e.vx = nx * speed;
  e.vy = ny * speed;
  e.x += e.vx * dt;
  e.y += e.vy * dt;
  e.spawnAge += dt;
  if (e.hitFlash > 0) e.hitFlash -= dt;
}
