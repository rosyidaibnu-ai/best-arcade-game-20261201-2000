// The screenshot scenes behind ?shot=title|action|surge|over. Each one plays the
// real rules forward from a fresh world for a fixed time, steered by a simple
// autopilot (shoot the nearest void creature, keep clear of it, chase pickups),
// so the frame is what a real game looks like and the same seed always gives
// the same frame.
import { STEP, FIELD, CORE } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 6;
const ACTION_SECONDS = 45;
const SURGE_SECONDS = 130;
const OVER_LIMIT_SECONDS = 600;

/** Where the pilot wants to fly, and where it aims, this step. */
function autopilot(state) {
  const p = state.player;
  let nearest = null;
  let nearestDist = Infinity;
  for (const e of state.enemies) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < nearestDist) {
      nearestDist = d;
      nearest = e;
    }
  }
  let mx = 0;
  let my = 0;
  if (nearest && nearestDist < 110) {
    // Too close: fly away from it.
    mx = (p.x - nearest.x) / nearestDist;
    my = (p.y - nearest.y) / nearestDist;
  } else if (state.pickups.length > 0) {
    // Chase the nearest pickup when nothing is on top of us.
    let pk = null;
    let pd = Infinity;
    for (const item of state.pickups) {
      const d = Math.hypot(item.x - p.x, item.y - p.y);
      if (d < pd) {
        pd = d;
        pk = item;
      }
    }
    if (pk && pd < 320) {
      mx = (pk.x - p.x) / pd;
      my = (pk.y - p.y) / pd;
    }
  }
  if (mx === 0 && my === 0 && nearest) {
    // Hold an intercept point between the core and the nearest creature.
    const tx = CORE.x + (nearest.x - CORE.x) * 0.55;
    const ty = CORE.y + (nearest.y - CORE.y) * 0.55;
    const d = Math.hypot(tx - p.x, ty - p.y);
    if (d > 24) {
      mx = (tx - p.x) / d;
      my = (ty - p.y) / d;
    }
  }
  const aim = nearest ? { x: nearest.x, y: nearest.y } : { x: p.x, y: p.y - 100 };
  const firing = nearest !== null && nearestDist < 560;
  const wantOverdrive = state.overdriveCharge >= 12 && state.enemies.length >= 4;
  return { move: { x: mx, y: my }, aim, firing, wantOverdrive };
}

/**
 * Set `world` to the named scene (title, action, surge or over) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset(true);
  if (name !== 'action' && name !== 'surge' && name !== 'over') {
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) world.stepDemo(STEP);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'over' ? OVER_LIMIT_SECONDS : name === 'surge' ? SURGE_SECONDS : ACTION_SECONDS;
  // The over scene first plays well, so the game-over screen shows a real run:
  // a score, a wave reached, kills — then the pilot freezes and the void wins.
  const warmupSteps = name === 'over' ? 50 / STEP : 0;
  // A live action/surge frame needs the pilot alive: if it dies before the
  // limit, replay with a shorter limit (same seed, same early game).
  let scaledLimit = limit;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    world.reset(true);
    let died = false;
    for (let i = 0; i < scaledLimit / STEP; i += 1) {
      const s = world.state;
      if (name === 'over' && i < warmupSteps) {
        const a = autopilot(s);
        if (world.step(STEP, a.move, a.aim, a.firing, a.wantOverdrive) & EVENT_OVER) break;
      } else if (name === 'over') {
        // A frozen player who never shoots: the void closes in.
        if (world.step(STEP, { x: 0, y: 0 }, { x: s.player.x, y: s.player.y - 100 }, false, false) & EVENT_OVER) break;
      } else {
        const a = autopilot(s);
        if (world.step(STEP, a.move, a.aim, a.firing, a.wantOverdrive) & EVENT_OVER) { died = true; break; }
      }
    }
    if (name === 'over' || !died || world.state.lives > 0) break;
    scaledLimit *= 0.7;
  }
  if (name === 'action' || name === 'surge') {
    // Wait for a busy frame: plenty of creatures on screen and no wave banner
    // mid-fade, so the screenshot shows the game at full tilt.
    for (let extra = 0; extra < 40 / STEP; extra += 1) {
      const s = world.state;
      if (s.enemies.length >= 10 && s.bannerTimer <= 0 && s.lives > 0) break;
      const a = autopilot(s);
      if (world.step(STEP, a.move, a.aim, a.firing, a.wantOverdrive) & EVENT_OVER) break;
    }
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
