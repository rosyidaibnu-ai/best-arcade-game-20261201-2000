// The game state and its rules: the player ship, bullets, enemies, pickups,
// waves, combo, overdrive, scoring and death. One fixed step at a time.
import {
  STEP, FIELD, CORE, PLAYER, LIVES, COMBO_STEPS, DANGER_RADIUS, DANGER_BONUS,
  OVERDRIVE_KILLS, OVERDRIVE_SECONDS, OVERDRIVE_FIRE, OVERDRIVE_POINTS,
  PICKUP_DROP_CHANCE, PICKUP_LIFETIME, WAVE_CLEAR_BONUS, SPAWN_INTERVAL,
} from './config.js';
import { createEnemy, buildWaveQueue, steerEnemy } from './enemies.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WAVE_CLEAR = 4;
export const EVENT_PICKUP = 8;
export const EVENT_OVERDRIVE_READY = 16;

const PICKUP_KINDS = ['rapid', 'shield', 'bomb'];
const PICKUP_COLOURS = { rapid: '#ffe14d', shield: '#4dff9d', bomb: '#ff8a4d' };
const PICKUP_LABELS = { rapid: 'RAPID FIRE', shield: 'SHIELD', bomb: 'NOVA BOMB' };

export function createWorld(random) {
  const state = freshState();
  let queue = [];
  let spawnTimer = 0;
  let wavePause = 0;
  let overdriveTimer = 0;
  let killsSinceHit = 0;
  let overdriveReadyAnnounced = false;

  function freshState() {
    return {
      time: 0,
      score: 0,
      lives: LIVES,
      wave: 1,
      combo: 0,
      comboKills: 0,
      overdriveCharge: 0,
      overdriveActive: false,
      player: {
        x: CORE.x, y: CORE.y + 150, vx: 0, vy: 0,
        aim: -Math.PI / 2, fireTimer: 0, invulnerable: 0, alive: true,
      },
      bullets: [],
      enemies: [],
      pickups: [],
      particles: [],
      popups: [],
      shake: 0,
      flash: 0,
      shield: false,
      rapidTimer: 0,
      lastDeathReason: '',
      waveBanner: '',
      bannerTimer: 0,
      kills: 0,
      shotsFired: 0,
      demo: false,
    };
  }

  function startWave(wave) {
    state.wave = wave;
    queue = buildWaveQueue(wave, random);
    spawnTimer = 0.6 + 0.15 * wave;
    state.waveBanner = `WAVE ${wave}`;
    state.bannerTimer = 2.2;
  }

  function addPopup(x, y, text, colour) {
    state.popups.push({ x, y, text, colour, age: 0, life: 1.1 });
  }

  function burst(x, y, colour, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = random.angle();
      const v = speed * random.range(0.3, 1);
      state.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        age: 0, life: random.range(0.3, 0.7), size: random.range(2, 5), colour,
      });
    }
  }

  function dropPickup(x, y) {
    if (random.next() > PICKUP_DROP_CHANCE) return;
    const kind = random.pick(PICKUP_KINDS);
    state.pickups.push({ x, y, kind, age: 0, life: PICKUP_LIFETIME, colour: PICKUP_COLOURS[kind] });
  }

  function awardKill(e, index) {
    const distToCore = Math.hypot(e.x - CORE.x, e.y - CORE.y);
    const danger = distToCore < DANGER_RADIUS;
    const mult = COMBO_STEPS[Math.min(state.combo, COMBO_STEPS.length - 1)] * (state.overdriveActive ? OVERDRIVE_POINTS : 1);
    let pts = Math.round(e.score * mult * (danger ? 1 + DANGER_BONUS : 1));
    state.score += pts;
    state.kills += 1;
    state.comboKills += 1;
    killsSinceHit += 1;
    state.overdriveCharge = Math.min(OVERDRIVE_KILLS, killsSinceHit);
    addPopup(e.x, e.y - 14, `+${pts}${danger ? ' CLOSE CALL!' : ''}`, danger ? '#ffe14d' : '#ffffff');
    burst(e.x, e.y, e.colour, e.kind === 'brute' ? 26 : 12, 260);
    if (state.comboKills > 0 && state.comboKills % 5 === 0) {
      state.combo = Math.min(state.combo + 1, COMBO_STEPS.length - 1);
    }
    if (e.kind === 'splitter') {
      for (let i = 0; i < 2; i += 1) {
        const m = createEnemy('mite', random);
        m.x = e.x + (i === 0 ? -14 : 14);
        m.y = e.y;
        state.enemies.push(m);
      }
    }
    dropPickup(e.x, e.y);
    if (state.overdriveCharge >= OVERDRIVE_KILLS && !overdriveReadyAnnounced) {
      overdriveReadyAnnounced = true;
      state.waveBanner = 'OVERDRIVE READY — press E!';
      state.bannerTimer = 2.0;
      return EVENT_OVERDRIVE_READY;
    }
    return EVENT_NONE;
  }

  function hurtPlayer(reason) {
    if (state.player.invulnerable > 0) return EVENT_NONE;
    if (state.shield) {
      state.shield = false;
      state.player.invulnerable = 1.2;
      addPopup(state.player.x, state.player.y - 26, 'SHIELD DOWN', '#4dff9d');
      burst(state.player.x, state.player.y, '#4dff9d', 18, 300);
      return EVENT_HIT;
    }
    state.lives -= 1;
    state.combo = 0;
    state.comboKills = 0;
    killsSinceHit = 0;
    state.overdriveCharge = 0;
    overdriveReadyAnnounced = false;
    state.player.invulnerable = PLAYER.invulnerableSeconds;
    state.shake = 0.5;
    state.flash = 0.35;
    burst(state.player.x, state.player.y, '#ff4d4d', 24, 320);
    state.lastDeathReason = reason;
    if (state.lives <= 0) return EVENT_OVER;
    return EVENT_HIT;
  }

  function triggerOverdrive() {
    if (state.overdriveCharge < OVERDRIVE_KILLS || state.overdriveActive) return false;
    state.overdriveActive = true;
    overdriveTimer = OVERDRIVE_SECONDS;
    state.overdriveCharge = 0;
    killsSinceHit = 0;
    overdriveReadyAnnounced = false;
    state.waveBanner = 'OVERDRIVE!';
    state.bannerTimer = 1.4;
    return true;
  }

  function fireBullet() {
    const p = state.player;
    const a = p.aim;
    state.bullets.push({
      x: p.x + Math.cos(a) * 22,
      y: p.y + Math.sin(a) * 22,
      vx: Math.cos(a) * PLAYER.bulletSpeed,
      vy: Math.sin(a) * PLAYER.bulletSpeed,
      age: 0,
    });
    state.shotsFired += 1;
  }

  function stepPlayer(dt, move, aim, firing) {
    const p = state.player;
    p.vx += move.x * PLAYER.accel * dt;
    p.vy += move.y * PLAYER.accel * dt;
    const drag = Math.max(0, 1 - PLAYER.friction * dt);
    p.vx *= drag;
    p.vy *= drag;
    const speed = Math.hypot(p.vx, p.vy);
    if (speed > PLAYER.speed) {
      p.vx = (p.vx / speed) * PLAYER.speed;
      p.vy = (p.vy / speed) * PLAYER.speed;
    }
    p.x = Math.min(FIELD.width - 20, Math.max(20, p.x + p.vx * dt));
    p.y = Math.min(FIELD.height - 20, Math.max(20, p.y + p.vy * dt));
    p.aim = Math.atan2(aim.y - p.y, aim.x - p.x);
    if (p.invulnerable > 0) p.invulnerable -= dt;
    if (state.rapidTimer > 0) state.rapidTimer -= dt;
    p.fireTimer -= dt;
    const interval = state.overdriveActive ? OVERDRIVE_FIRE : state.rapidTimer > 0 ? PLAYER.fireInterval / 2 : PLAYER.fireInterval;
    if (firing && p.fireTimer <= 0) {
      fireBullet();
      p.fireTimer = interval;
    }
    if (state.overdriveActive) {
      overdriveTimer -= dt;
      if (overdriveTimer <= 0) state.overdriveActive = false;
    }
  }

  function stepBullets(dt) {
    for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
      const b = state.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.age += dt;
      if (b.x < -20 || b.x > FIELD.width + 20 || b.y < -20 || b.y > FIELD.height + 20 || b.age > 2) {
        state.bullets.splice(i, 1);
      }
    }
  }

  function stepEnemies(dt, events) {
    // Spawn from the queue, sometimes in pairs; when the field is thin the
    // next spawn hurries, so the arena stays busy.
    if (queue.length > 0) {
      spawnTimer -= dt * (state.enemies.length < Math.min(8, 3 + state.wave) ? 2.5 : 1);
      if (spawnTimer <= 0) {
        const next = queue.shift();
        state.enemies.push(createEnemy(next.kind, random, next.ring));
        if (queue.length > 0 && random.next() < 0.5) {
          const extra = queue.shift();
          state.enemies.push(createEnemy(extra.kind, random, extra.ring));
        }
        spawnTimer = SPAWN_INTERVAL;
      }
    }
    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const e = state.enemies[i];
      steerEnemy(e, dt, state.time, 1 + 0.04 * Math.min(12, state.wave - 1));
      // Bullet hits.
      for (let j = state.bullets.length - 1; j >= 0; j -= 1) {
        const b = state.bullets[j];
        const d = Math.hypot(b.x - e.x, b.y - e.y);
        if (d < e.radius + PLAYER.bulletRadius) {
          state.bullets.splice(j, 1);
          e.hp -= 1;
          e.hitFlash = 0.12;
          if (e.hp <= 0) {
            state.enemies.splice(i, 1);
            const ev = awardKill(e, i);
            if (ev) events.push(ev);
          }
          break;
        }
      }
      if (i >= state.enemies.length || state.enemies[i] !== e) continue;
      // Reached the core.
      const dc = Math.hypot(e.x - CORE.x, e.y - CORE.y);
      if (dc < CORE.hitRadius + e.radius * 0.5) {
        state.enemies.splice(i, 1);
        burst(e.x, e.y, e.colour, 20, 300);
        events.push(hurtPlayer(`A ${e.kind} breached the core!`));
        continue;
      }
      // Rammed the player.
      const p = state.player;
      const dp = Math.hypot(e.x - p.x, e.y - p.y);
      if (dp < e.radius + PLAYER.radius && p.invulnerable <= 0) {
        state.enemies.splice(i, 1);
        burst(e.x, e.y, e.colour, 16, 280);
        events.push(hurtPlayer(`A ${e.kind} rammed your ship!`));
      }
    }
  }

  function stepPickups(dt) {
    for (let i = state.pickups.length - 1; i >= 0; i -= 1) {
      const pk = state.pickups[i];
      pk.age += dt;
      if (pk.age > pk.life) {
        state.pickups.splice(i, 1);
        continue;
      }
      const p = state.player;
      if (Math.hypot(pk.x - p.x, pk.y - p.y) < PLAYER.radius + 16) {
        state.pickups.splice(i, 1);
        if (pk.kind === 'rapid') {
          state.rapidTimer = 8;
          addPopup(p.x, p.y - 26, 'RAPID FIRE!', '#ffe14d');
        } else if (pk.kind === 'shield') {
          state.shield = true;
          addPopup(p.x, p.y - 26, 'SHIELD UP!', '#4dff9d');
        } else {
          // Nova bomb: clear the field, score each one at half value.
          let cleared = 0;
          for (const e of state.enemies) {
            state.score += Math.round(e.score / 2);
            burst(e.x, e.y, e.colour, 10, 240);
            cleared += 1;
          }
          state.enemies.length = 0;
          addPopup(p.x, p.y - 26, `NOVA BOMB! ${cleared} cleared`, '#ff8a4d');
          state.shake = 0.6;
          state.flash = 0.25;
        }
        return EVENT_PICKUP;
      }
    }
    return EVENT_NONE;
  }

  function stepParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.age += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 1 - 2 * dt;
      pt.vy *= 1 - 2 * dt;
      if (pt.age >= pt.life) state.particles.splice(i, 1);
    }
    for (let i = state.popups.length - 1; i >= 0; i -= 1) {
      const pp = state.popups[i];
      pp.age += dt;
      pp.y -= 28 * dt;
      if (pp.age >= pp.life) state.popups.splice(i, 1);
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
    if (state.bannerTimer > 0) state.bannerTimer -= dt;
  }

  return {
    state,
    reset(demo = false) {
      const keep = state;
      Object.assign(keep, freshState());
      keep.demo = demo;
      queue = [];
      spawnTimer = 0;
      wavePause = 0;
      overdriveTimer = 0;
      killsSinceHit = 0;
      overdriveReadyAnnounced = false;
      startWave(1);
    },
    triggerOverdrive,
    step(dt, move, aim, firing, wantOverdrive) {
      const events = [];
      state.time += dt;
      if (wantOverdrive && triggerOverdrive()) events.push(EVENT_NONE);
      stepPlayer(dt, move, aim, firing);
      stepBullets(dt);
      const before = events.length;
      stepEnemies(dt, events);
      const pk = stepPickups(dt);
      if (pk) events.push(pk);
      stepParticles(dt);
      // Wave cleared: queue empty and field empty.
      if (queue.length === 0 && state.enemies.length === 0 && state.lives > 0) {
        if (wavePause <= 0) {
          wavePause = 2.0;
          const bonus = WAVE_CLEAR_BONUS + state.wave * 25;
          state.score += bonus;
          addPopup(CORE.x, CORE.y - 90, `WAVE ${state.wave} CLEAR! +${bonus}`, '#4dff9d');
          events.push(EVENT_WAVE_CLEAR);
        }
        wavePause -= dt;
        if (wavePause <= 0) {
          wavePause = 0;
          startWave(state.wave + 1);
        }
      }
      void before;
      let out = EVENT_NONE;
      for (const e of events) out |= e;
      return out;
    },
    stepDemo(dt) {
      // Attract mode behind the title screen: the world runs, nobody plays.
      state.time += dt;
      if (queue.length > 0) {
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          const next = queue.shift();
          state.enemies.push(createEnemy(next.kind, random, next.ring));
          spawnTimer = SPAWN_INTERVAL;
        }
      }
      for (const e of state.enemies) steerEnemy(e, dt, state.time, 1 + 0.04 * Math.min(12, state.wave - 1));
      // Enemies that reach the core just dissolve into sparks.
      for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
        const e = state.enemies[i];
        if (Math.hypot(e.x - CORE.x, e.y - CORE.y) < CORE.hitRadius + e.radius * 0.5) {
          burst(e.x, e.y, e.colour, 14, 240);
          state.enemies.splice(i, 1);
        }
      }
      stepParticles(dt);
      if (queue.length === 0 && state.enemies.length === 0) startWave(1);
    },
  };
}
