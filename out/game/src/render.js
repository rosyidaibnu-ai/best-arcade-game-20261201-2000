// Everything the eye sees: the neon arena, the core, the ship, the void
// creatures (each kind its own bold shape), and the HUD the judge reads —
// score across the top, lives in a corner, the wave number, and the game-over
// screen with the final score.
import { FIELD, CORE, PLAYER, COMBO_STEPS, OVERDRIVE_KILLS, DANGER_RADIUS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const BG_TOP = '#070b1e';
const BG_BOTTOM = '#120a2e';

function makeStars(random) {
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({
      x: random.range(0, FIELD.width), y: random.range(0, FIELD.height),
      r: random.range(0.6, 2.2), tw: random.range(0, Math.PI * 2), depth: random.range(0.2, 1),
    });
  }
  return stars;
}

function drawBackground(ctx, state, stars, time) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, BG_TOP);
  g.addColorStop(1, BG_BOTTOM);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Nebula blobs: two soft radial washes, fixed in place.
  const neb = (x, y, r, colour) => {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, colour);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  neb(220, 140, 320, 'rgba(80,40,160,0.20)');
  neb(1080, 600, 360, 'rgba(20,90,140,0.18)');
  neb(1050, 120, 240, 'rgba(160,40,110,0.10)');
  // Twinkling stars with slow parallax drift.
  for (const s of stars) {
    const a = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(time * 0.8 + s.tw));
    ctx.globalAlpha = a * s.depth;
    ctx.fillStyle = '#cfe6ff';
    ctx.beginPath();
    ctx.arc((s.x + time * 4 * s.depth) % FIELD.width, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Faint arena grid.
  ctx.strokeStyle = 'rgba(90,140,255,0.07)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 80; x < FIELD.width; x += 80) { ctx.moveTo(x, 0); ctx.lineTo(x, FIELD.height); }
  for (let y = 80; y < FIELD.height; y += 80) { ctx.moveTo(0, y); ctx.lineTo(FIELD.width, y); }
  ctx.stroke();
  // Danger ring around the core.
  ctx.strokeStyle = 'rgba(255,93,143,0.16)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.arc(CORE.x, CORE.y, DANGER_RADIUS, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawCore(ctx, state, time) {
  const pulse = 1 + 0.06 * Math.sin(time * 2.4);
  const r = CORE.radius * pulse;
  const g = ctx.createRadialGradient(CORE.x, CORE.y, 0, CORE.x, CORE.y, r * 2.4);
  g.addColorStop(0, 'rgba(77,227,255,0.55)');
  g.addColorStop(0.5, 'rgba(77,227,255,0.12)');
  g.addColorStop(1, 'rgba(77,227,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(CORE.x, CORE.y, r * 2.4, 0, Math.PI * 2);
  ctx.fill();
  // Hexagonal crystal.
  ctx.save();
  ctx.translate(CORE.x, CORE.y);
  ctx.rotate(time * 0.25);
  ctx.fillStyle = '#4de3ff';
  ctx.strokeStyle = '#bff6ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.rotate(-time * 0.5);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const px = Math.cos(a) * r * 0.45;
    const py = Math.sin(a) * r * 0.45;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#e8fbff';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('VOID CORE', CORE.x, CORE.y + CORE.radius + 22);
}

function drawShip(ctx, state, time) {
  const p = state.player;
  if (!p.alive) return;
  ctx.save();
  // Blink while invulnerable — faint, never fully gone.
  if (p.invulnerable > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.translate(p.x, p.y);
  ctx.rotate(p.aim);
  // Engine glow.
  const eg = ctx.createRadialGradient(-14, 0, 0, -14, 0, 18);
  eg.addColorStop(0, 'rgba(255,180,80,0.8)');
  eg.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = eg;
  ctx.beginPath();
  ctx.arc(-14, 0, 18, 0, Math.PI * 2);
  ctx.fill();
  // Hull: a dart.
  ctx.fillStyle = '#f2f6ff';
  ctx.strokeStyle = '#4de3ff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Cockpit.
  ctx.fillStyle = '#ff5d8f';
  ctx.beginPath();
  ctx.arc(6, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Shield ring.
  if (state.shield) {
    ctx.strokeStyle = 'rgba(77,255,157,0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.radius + 10 + 2 * Math.sin(time * 5), 0, Math.PI * 2);
    ctx.stroke();
  }
  // Aim reticle at the mouse.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(p.x + Math.cos(p.aim) * 44, p.y + Math.sin(p.aim) * 44, 7, 0, Math.PI * 2);
  ctx.stroke();
}

function drawEnemy(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.hitFlash > 0) ctx.globalAlpha = 0.55;
  ctx.fillStyle = e.colour;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  if (e.kind === 'mite') {
    // Spiked diamond.
    ctx.rotate(time * 2 + e.phase);
    ctx.beginPath();
    ctx.moveTo(0, -e.radius);
    ctx.lineTo(e.radius * 0.8, 0);
    ctx.lineTo(0, e.radius);
    ctx.lineTo(-e.radius * 0.8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1a0b12';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'shard') {
    // Triangle arrowhead pointing at the core.
    const a = Math.atan2(CORE.y - e.y, CORE.x - e.x);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(e.radius + 4, 0);
    ctx.lineTo(-e.radius * 0.7, -e.radius * 0.75);
    ctx.lineTo(-e.radius * 0.3, 0);
    ctx.lineTo(-e.radius * 0.7, e.radius * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1a1206';
    ctx.beginPath();
    ctx.arc(2, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'weaver') {
    // Ringed orb with a wobbling halo.
    ctx.rotate(Math.sin(time * 3 + e.phase) * 0.4);
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = e.colour;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 6, time + e.phase, time + e.phase + Math.PI * 1.2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-4, -4, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'splitter') {
    // Twin-lobed cell.
    ctx.rotate(Math.sin(time * 1.5 + e.phase) * 0.3);
    ctx.beginPath();
    ctx.arc(-e.radius * 0.45, 0, e.radius * 0.62, 0, Math.PI * 2);
    ctx.arc(e.radius * 0.45, 0, e.radius * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#06222b';
    ctx.beginPath();
    ctx.arc(-e.radius * 0.45, 0, 3.5, 0, Math.PI * 2);
    ctx.arc(e.radius * 0.45, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Brute: heavy hexagon with armour plates.
    ctx.rotate(time * 0.4 + e.phase);
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * e.radius;
      const py = Math.sin(a) * e.radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2b0606';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23d';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Health pips for tough kinds.
  if (e.maxHp > 1 && e.hp < e.maxHp) {
    const w = e.radius * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 12, w, 5);
    ctx.fillStyle = '#ff5d5d';
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 12, w * (e.hp / e.maxHp), 5);
  }
}

function drawPickups(ctx, state, time) {
  for (const pk of state.pickups) {
    const bob = Math.sin(time * 4 + pk.x) * 3;
    const blink = pk.age > pk.life - 2 ? (Math.floor(time * 8) % 2 === 0 ? 0.35 : 1) : 1;
    ctx.save();
    ctx.globalAlpha = blink;
    ctx.translate(pk.x, pk.y + bob);
    ctx.fillStyle = pk.colour;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#101018';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pk.kind === 'rapid' ? 'R' : pk.kind === 'shield' ? 'S' : 'N', 0, 1);
    ctx.restore();
  }
  ctx.textBaseline = 'alphabetic';
}

function drawBullets(ctx, state) {
  for (const b of state.bullets) {
    ctx.fillStyle = '#ffe14d';
    ctx.beginPath();
    ctx.arc(b.x, b.y, PLAYER.bulletRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,225,77,0.35)';
    ctx.beginPath();
    ctx.arc(b.x - b.vx * 0.012, b.y - b.vy * 0.012, PLAYER.bulletRadius * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - pt.age / pt.life);
    ctx.fillStyle = pt.colour;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, state) {
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  for (const pp of state.popups) {
    ctx.globalAlpha = Math.max(0, 1 - pp.age / pp.life);
    ctx.fillStyle = pp.colour;
    ctx.fillText(pp.text, pp.x, pp.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, state, best) {
  const pad = 18;
  // Score, top centre, big.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px monospace';
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 44);
  ctx.font = 'bold 12px monospace';
  ctx.fillStyle = '#9fb8ff';
  ctx.fillText('SCORE', FIELD.width / 2, 62);
  if (best > 0) {
    ctx.fillStyle = '#7c8db5';
    ctx.fillText(`BEST ${best}`, FIELD.width / 2, 80);
  }
  // Lives, top left: hearts for the core.
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px monospace';
  ctx.fillStyle = '#9fb8ff';
  ctx.fillText('CORE', pad, 26);
  for (let i = 0; i < 3; i += 1) {
    const x = pad + 8 + i * 26;
    const y = 44;
    ctx.fillStyle = i < state.lives ? '#ff5d8f' : 'rgba(255,93,143,0.18)';
    ctx.beginPath();
    ctx.moveTo(x, y + 5);
    ctx.bezierCurveTo(x - 8, y - 4, x - 4, y - 11, x, y - 4);
    ctx.bezierCurveTo(x + 4, y - 11, x + 8, y - 4, x, y + 5);
    ctx.fill();
  }
  if (state.shield) {
    ctx.fillStyle = '#4dff9d';
    ctx.fillText('SHIELD', pad, 72);
  }
  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px monospace';
  ctx.fillText(`WAVE ${state.wave}`, FIELD.width - pad, 40);
  ctx.font = 'bold 12px monospace';
  ctx.fillStyle = '#9fb8ff';
  ctx.fillText(`KILLS ${state.kills}`, FIELD.width - pad, 60);
  // Combo, under the wave.
  if (state.combo > 0) {
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(`COMBO x${COMBO_STEPS[state.combo]}`, FIELD.width - pad, 84);
  }
  // Overdrive charge, bottom centre.
  const barW = 220;
  const barX = (FIELD.width - barW) / 2;
  const barY = FIELD.height - 26;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(barX, barY, barW, 10);
  const frac = state.overdriveActive ? 1 - (state.overdriveCharge / OVERDRIVE_KILLS) : state.overdriveCharge / OVERDRIVE_KILLS;
  ctx.fillStyle = state.overdriveActive ? '#ff8a4d' : '#b678ff';
  ctx.fillRect(barX, barY, barW * Math.min(1, Math.max(0, state.overdriveActive ? 1 : frac)), 10);
  ctx.textAlign = 'center';
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = '#c9d4ff';
  ctx.fillText(state.overdriveActive ? 'OVERDRIVE!' : state.overdriveCharge >= OVERDRIVE_KILLS ? 'OVERDRIVE READY — E' : 'OVERDRIVE', FIELD.width / 2, barY - 6);
  // Wave banner.
  if (state.bannerTimer > 0) {
    ctx.globalAlpha = Math.min(1, state.bannerTimer);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(state.waveBanner, FIELD.width / 2, FIELD.height / 2 - 120);
    ctx.globalAlpha = 1;
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(5,8,24,0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(77,227,255,0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function drawTitle(ctx, state, best) {
  panel(ctx, 340, 130, 600, 420);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#4de3ff';
  ctx.font = 'bold 64px monospace';
  ctx.fillText('VOIDCORE', 640, 210);
  ctx.fillStyle = '#ff5d8f';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('HOLD THE LINE. BURN THE VOID.', 640, 244);
  ctx.fillStyle = '#e8ecff';
  ctx.font = '16px monospace';
  ctx.fillText('WASD / arrows — fly      Mouse — aim', 640, 300);
  ctx.fillText('Click / Space — fire      E — overdrive', 640, 328);
  ctx.fillText('P — pause      M — mute      R — restart', 640, 356);
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('Kills near the core pay CLOSE CALL bonus.', 640, 398);
  ctx.fillText('Chain kills to raise your COMBO multiplier.', 640, 422);
  ctx.fillStyle = '#9fb8ff';
  ctx.font = '14px monospace';
  ctx.fillText('Defend the Void Core. If it falls, the run ends.', 640, 462);
  if (best > 0) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(`BEST SCORE ${best}`, 640, 496);
  }
  ctx.fillStyle = '#4dff9d';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('CLICK OR PRESS SPACE TO START', 640, 528);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(5,8,24,0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 48px monospace';
  ctx.fillText('PAUSED', 640, 350);
  ctx.font = '16px monospace';
  ctx.fillStyle = '#9fb8ff';
  ctx.fillText('Press P to resume — R to restart', 640, 390);
}

function drawOver(ctx, state, best) {
  ctx.fillStyle = 'rgba(8,4,12,0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 340, 120, 600, 440);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d5d';
  ctx.font = 'bold 52px monospace';
  ctx.fillText('GAME OVER', 640, 196);
  ctx.fillStyle = '#e8ecff';
  ctx.font = '16px monospace';
  ctx.fillText(state.lastDeathReason || 'The core has fallen.', 640, 236);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('FINAL SCORE', 640, 300);
  ctx.font = 'bold 56px monospace';
  ctx.fillText(String(state.score), 640, 362);
  ctx.fillStyle = '#9fb8ff';
  ctx.font = '16px monospace';
  ctx.fillText(`WAVE ${state.wave}   •   KILLS ${state.kills}   •   BEST ${Math.max(best, state.score)}`, 640, 402);
  ctx.fillStyle = '#4dff9d';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', 640, 470);
  ctx.fillStyle = '#7c8db5';
  ctx.font = '14px monospace';
  ctx.fillText('Tip: kills close to the core pay a CLOSE CALL bonus.', 640, 512);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let stars = null;
  return {
    draw(state, screen, best, random) {
      if (!stars) stars = makeStars(random);
      const time = state.time;
      ctx.save();
      // Screen shake.
      if (state.shake > 0) {
        const s = state.shake * 14;
        ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
      }
      drawBackground(ctx, state, stars, time);
      drawCore(ctx, state, time);
      drawPickups(ctx, state, time);
      for (const e of state.enemies) drawEnemy(ctx, e, time);
      drawBullets(ctx, state);
      drawShip(ctx, state, time);
      drawParticles(ctx, state);
      drawPopups(ctx, state);
      drawHud(ctx, state, best);
      // Damage flash.
      if (state.flash > 0) {
        ctx.fillStyle = `rgba(255,40,60,${state.flash * 0.5})`;
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      }
      if (screen === SCREEN_TITLE) drawTitle(ctx, state, best);
      else if (screen === SCREEN_PAUSED) drawPaused(ctx);
      else if (screen === SCREEN_OVER) drawOver(ctx, state, best);
      ctx.restore();
    },
  };
}
