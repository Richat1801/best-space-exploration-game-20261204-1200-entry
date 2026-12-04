// Kestrel Run — rendering. One job: draw everything on the canvas:
// the star system, the ship, the HUD, the panels and the screens.
import { CONFIG, RESOURCE_COLORS } from './config.js';
import { recentLog } from './log.js';

const W = CONFIG.canvasWidth;
const H = CONFIG.canvasHeight;
const FONT = '"Segoe UI", system-ui, sans-serif';
const MONO = 'ui-monospace, "Cascadia Mono", Consolas, monospace';

export function worldToScreen(game, x, y) {
  const cam = game.camera;
  return {
    x: (x - cam.x) * cam.zoom + W / 2,
    y: (y - cam.y) * cam.zoom + H / 2,
  };
}

export function screenToWorld(game, sx, sy) {
  const cam = game.camera;
  return {
    x: (sx - W / 2) / cam.zoom + cam.x,
    y: (sy - H / 2) / cam.zoom + cam.y,
  };
}

function onScreen(game, x, y, margin = 120) {
  const s = worldToScreen(game, x, y);
  return s.x > -margin && s.x < W + margin && s.y > -margin && s.y < H + margin;
}

// ---------- backdrop ----------

function drawBackdrop(ctx, game) {
  const cam = game.camera;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#070d24');
  g.addColorStop(0.55, '#050914');
  g.addColorStop(1, '#03060f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Nebulae, drifting slowly with parallax.
  for (const n of game.world.nebulae) {
    const s = worldToScreen(game, n.x * 0.92, n.y * 0.92);
    const r = n.r * cam.zoom * 0.9;
    const grad = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r);
    grad.addColorStop(0, `rgba(${n.color},0.20)`);
    grad.addColorStop(1, `rgba(${n.color},0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stars, three parallax layers.
  for (const st of game.world.stars) {
    const px = (st.x - cam.x * (0.15 + st.layer * 0.12)) * cam.zoom + W / 2;
    const py = (st.y - cam.y * (0.15 + st.layer * 0.12)) * cam.zoom + H / 2;
    if (px < 0 || px > W || py < 0 || py > H) continue;
    const tw = 0.55 + 0.45 * Math.sin(game.time * 1.7 + st.twinkle);
    ctx.globalAlpha = tw * (0.5 + st.layer * 0.22);
    ctx.fillStyle = st.layer === 2 ? '#cfe6ff' : '#ffffff';
    ctx.fillRect(px, py, st.size, st.size);
  }
  ctx.globalAlpha = 1;
}

// ---------- world bodies ----------

function drawStar(ctx, game) {
  const s = worldToScreen(game, 0, 0);
  const r = game.world.star.radius * game.camera.zoom;
  if (!onScreen(game, 0, 0, 600)) return;
  const glow = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r * 2.6);
  glow.addColorStop(0, 'rgba(255,190,80,0.55)');
  glow.addColorStop(0.4, 'rgba(255,120,40,0.18)');
  glow.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(s.x, s.y, r * 2.6, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(s.x - r * 0.3, s.y - r * 0.3, r * 0.1, s.x, s.y, r);
  body.addColorStop(0, '#fff6d8');
  body.addColorStop(0.5, '#ffcf5e');
  body.addColorStop(1, '#ff7a1a');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,240,200,0.9)';
  ctx.font = `600 ${Math.max(11, 13 * game.camera.zoom)}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('VELA PRIME', s.x, s.y + r + 20);
}

function drawPlanet(ctx, game, planet) {
  if (!onScreen(game, planet.x, planet.y, planet.radius + 140)) return;
  const s = worldToScreen(game, planet.x, planet.y);
  const sprite = game.sprites[planet.name];
  const size = sprite.canvas.width * game.camera.zoom;
  ctx.drawImage(sprite.canvas, s.x - size / 2, s.y - size / 2, size, size);
  // Orbit ring.
  ctx.strokeStyle = 'rgba(126,231,255,0.10)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(W / 2 - (game.camera.x) * game.camera.zoom, H / 2 - (game.camera.y) * game.camera.zoom, planet.orbit * game.camera.zoom, 0, Math.PI * 2);
  ctx.stroke();
  // Label.
  ctx.fillStyle = planet.scanned ? '#d8f4ff' : '#8fa8c8';
  ctx.font = `600 ${Math.max(11, 12 * game.camera.zoom + 2)}px ${FONT}`;
  ctx.textAlign = 'center';
  const label = planet.scanned ? `${planet.name} — ${planet.resource}` : planet.name;
  ctx.fillText(label, s.x, s.y - (planet.radius + 26) * game.camera.zoom);
  if (planet.scanned) {
    ctx.fillStyle = RESOURCE_COLORS[planet.resource];
    ctx.font = `11px ${MONO}`;
    ctx.fillText(`${planet.richness.toFixed(1)} u/s`, s.x, s.y - (planet.radius + 12) * game.camera.zoom);
  }
}

function drawStation(ctx, game) {
  const st = game.world.station;
  if (!onScreen(game, st.x, st.y, 200)) return;
  const s = worldToScreen(game, st.x, st.y);
  const r = st.radius * game.camera.zoom;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(game.time * 0.15);
  // Ring habitat.
  ctx.strokeStyle = '#7ee7ff';
  ctx.lineWidth = Math.max(2, 5 * game.camera.zoom);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#0e2a3a';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#9ff0ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  // Docking arms.
  ctx.strokeStyle = '#c8d8e8';
  ctx.lineWidth = Math.max(2, 3 * game.camera.zoom);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62);
    ctx.lineTo(Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05);
    ctx.stroke();
  }
  ctx.restore();
  if (game.state === 'title') return; // the title screen carries its own text
  ctx.fillStyle = '#d8f4ff';
  ctx.font = `600 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('BEACON ANCHORAGE', s.x, s.y - r - 14);
  ctx.fillStyle = '#7ee7ff';
  ctx.font = `11px ${MONO}`;
  ctx.fillText('DOCK  •  SELL  •  FUEL  •  REPAIR', s.x, s.y + r + 18);
}

function drawAnomaly(ctx, game, a) {
  if (!onScreen(game, a.x, a.y, 120)) return;
  const s = worldToScreen(game, a.x, a.y);
  const pulse = 0.5 + 0.5 * Math.sin(game.time * 2 + a.x);
  ctx.save();
  ctx.translate(s.x, s.y);
  if (a.name === 'MSV Halcyon') {
    ctx.fillStyle = '#5a6a78';
    ctx.fillRect(-26, -8, 52, 16);
    ctx.fillStyle = '#3a4a58';
    ctx.fillRect(-32, -4, 10, 8);
    ctx.fillStyle = `rgba(255,80,60,${0.4 + pulse * 0.6})`;
    ctx.beginPath();
    ctx.arc(18, 0, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (a.name === 'The Monolith') {
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 60);
    glow.addColorStop(0, `rgba(150,80,255,${0.25 + pulse * 0.25})`);
    glow.addColorStop(1, 'rgba(150,80,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0a0a12';
    ctx.strokeStyle = '#b07bff';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-9, -24, 18, 48);
    ctx.strokeRect(-9, -24, 18, 48);
  } else {
    // Comet: glowing head and a long tail.
    const tail = ctx.createLinearGradient(0, 0, -90, 30);
    tail.addColorStop(0, 'rgba(180,230,255,0.7)');
    tail.addColorStop(1, 'rgba(180,230,255,0)');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-90, 26);
    ctx.lineTo(-90, -26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#eaf7ff';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = a.scanned ? '#e8d8ff' : '#b9a8d8';
  ctx.font = `600 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(a.scanned ? `${a.name} ✓` : `${a.name}  ?`, s.x, s.y - 40);
}

function drawAsteroids(ctx, game) {
  ctx.fillStyle = '#8a7a6a';
  for (const a of game.world.asteroids) {
    if (!onScreen(game, a.x, a.y, 60)) continue;
    const s = worldToScreen(game, a.x, a.y);
    const r = a.radius * game.camera.zoom;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(a.rot);
    ctx.globalAlpha = a.shade;
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const rr = r * (0.8 + 0.25 * Math.sin(i * 2.7 + a.radius));
      if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, game) {
  const ship = game.ship;
  const s = worldToScreen(game, ship.x, ship.y);
  const blink = ship.invulnerable > 0 && Math.floor(game.time * 14) % 2 === 0;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(ship.angle);
  if (blink) ctx.globalAlpha = 0.35;
  // Engine flame.
  if (ship.flame > 0) {
    const len = (12 + 16 * ship.flame) * (0.85 + Math.random() * 0.3);
    const flame = ctx.createLinearGradient(-10, 0, -10 - len, 0);
    flame.addColorStop(0, 'rgba(255,220,120,0.95)');
    flame.addColorStop(0.5, 'rgba(255,120,40,0.8)');
    flame.addColorStop(1, 'rgba(255,80,20,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-9, 4);
    ctx.lineTo(-10 - len, 0);
    ctx.lineTo(-9, -4);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a dart with swept wings — the Kestrel's silhouette.
  ctx.fillStyle = '#dfe9f2';
  ctx.strokeStyle = '#5f7ea6';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-8, 10);
  ctx.lineTo(-4, 4);
  ctx.lineTo(-12, 3);
  ctx.lineTo(-12, -3);
  ctx.lineTo(-4, -4);
  ctx.lineTo(-8, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Cockpit and stripe.
  ctx.fillStyle = '#35c8ff';
  ctx.beginPath();
  ctx.arc(6, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff9a3c';
  ctx.fillRect(-11, -1, 8, 2);
  ctx.restore();
  // Nav line to the target.
  if (game.navTarget) {
    const t = worldToScreen(game, game.navTarget.x, game.navTarget.y);
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(126,231,255,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(t.x, t.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(126,231,255,0.9)';
    ctx.beginPath();
    ctx.arc(t.x, t.y, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#bfefff';
    ctx.font = `600 12px ${FONT}`;
    ctx.textAlign = 'left';
    const dist = Math.hypot(game.navTarget.x - ship.x, game.navTarget.y - ship.y);
    ctx.fillText(`${game.navTarget.name} — ${Math.round(dist / 10)} km`, t.x + 16, t.y - 10);
    ctx.restore();
  }
}

function drawParticles(ctx, game) {
  for (const p of game.particles) {
    const s = worldToScreen(game, p.x, p.y);
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, p.size * game.camera.zoom, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Expanding scan ring.
  if (game.scanAnim) {
    const s = worldToScreen(game, game.scanAnim.x, game.scanAnim.y);
    const t = game.scanAnim.t;
    ctx.strokeStyle = `rgba(126,231,255,${Math.max(0, 0.9 - t)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x, s.y, t * CONFIG.scanRange, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// ---------- HUD ----------

function bar(ctx, x, y, w, h, frac, fill, label, valueText) {
  ctx.fillStyle = 'rgba(4,10,24,0.72)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, Math.max(0, frac))), h - 2);
  ctx.strokeStyle = 'rgba(160,200,230,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = `600 11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h / 2 + 4);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w - 6, y + h / 2 + 4);
}

function drawHud(ctx, game) {
  const ship = game.ship;
  const clock = Math.max(0, CONFIG.missionSeconds - game.time);
  const mm = String(Math.floor(clock / 60)).padStart(2, '0');
  const ss = String(Math.floor(clock % 60)).padStart(2, '0');

  // Top strip.
  ctx.fillStyle = 'rgba(3,8,20,0.78)';
  ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = 'rgba(126,231,255,0.35)';
  ctx.fillRect(0, 46, W, 1);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd75e';
  ctx.font = `700 17px ${MONO}`;
  ctx.fillText(`◈ ${Math.floor(ship.credits)} cr`, 16, 29);
  ctx.fillStyle = '#9fb8d8';
  ctx.font = `12px ${FONT}`;
  ctx.fillText(`quota ${CONFIG.quotaCredits} cr`, 150, 29);
  // Quota progress.
  ctx.fillStyle = 'rgba(255,215,94,0.25)';
  ctx.fillRect(16, 36, 200, 4);
  ctx.fillStyle = '#ffd75e';
  ctx.fillRect(16, 36, 200 * Math.min(1, ship.earned / CONFIG.quotaCredits), 4);

  ctx.textAlign = 'center';
  ctx.fillStyle = clock < 60 ? '#ff6a5e' : '#eaf6ff';
  ctx.font = `700 17px ${MONO}`;
  ctx.fillText(`T-${mm}:${ss}`, W / 2, 29);
  ctx.fillStyle = '#9fb8d8';
  ctx.font = `11px ${FONT}`;
  ctx.fillText('VELA REACH  •  KESTREL', W / 2, 43);

  bar(ctx, W - 430, 10, 190, 15, ship.fuel / CONFIG.fuelCapacity, ship.fuel < 20 ? '#ff6a5e' : '#35c8ff', 'FUEL', `${Math.floor(ship.fuel)}`);
  bar(ctx, W - 430, 28, 190, 15, ship.hull / CONFIG.hullMax, ship.hull < 30 ? '#ff6a5e' : '#7ee787', 'HULL', `${Math.floor(ship.hull)}`);
  ctx.fillStyle = '#9fb8d8';
  ctx.font = `11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`HOLD ${Math.floor(ship.cargoUnits)}/${CONFIG.cargoCapacity}`, W - 224, 21);
  ctx.fillText(`DISC ${game.discoveries} / 10`, W - 224, 38);

  drawLogPanel(ctx, game);
  drawCargoPanel(ctx, game);
  drawMinimap(ctx, game);

  // Context prompt, bottom centre.
  if (game.prompt) {
    ctx.textAlign = 'center';
    ctx.font = `600 14px ${FONT}`;
    const tw = ctx.measureText(game.prompt).width;
    ctx.fillStyle = 'rgba(3,8,20,0.78)';
    ctx.fillRect(W / 2 - tw / 2 - 14, H - 44, tw + 28, 28);
    ctx.strokeStyle = 'rgba(126,231,255,0.45)';
    ctx.strokeRect(W / 2 - tw / 2 - 14, H - 44, tw + 28, 28);
    ctx.fillStyle = '#d8f4ff';
    ctx.fillText(game.prompt, W / 2, H - 25);
  }

  // Transient toast.
  if (game.toast && game.time < game.toast.until) {
    ctx.textAlign = 'center';
    ctx.font = `700 16px ${FONT}`;
    ctx.fillStyle = game.toast.color ?? '#ffd75e';
    ctx.fillText(game.toast.text, W / 2, 78);
  }
}

function drawLogPanel(ctx, game) {
  const x = W - 316;
  const y = 56;
  const w = 300;
  const entries = recentLog(game.log, 8);
  const h = 30 + entries.length * 19;
  ctx.fillStyle = 'rgba(3,8,20,0.72)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(126,231,255,0.3)';
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = '#7ee7ff';
  ctx.font = `700 11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('— DISCOVERY LOG', x + 10, y + 18);
  ctx.font = `12px ${FONT}`;
  entries.forEach((e, i) => {
    ctx.fillStyle = e.kind === 'discovery' ? '#ffd75e' : e.kind === 'danger' ? '#ff8a7a' : '#c8d8e8';
    ctx.fillText(fitText(ctx, `${e.at}  ${e.text}`, w - 20), x + 10, y + 38 + i * 19);
  });
  if (entries.length === 0) {
    ctx.fillStyle = '#7a8aa0';
    ctx.fillText('Nothing found yet. Fly out and scan.', x + 10, y + 38);
  }
}

function drawCargoPanel(ctx, game) {
  const ship = game.ship;
  const x = 16;
  const y = H - 118;
  const w = 250;
  const rows = Object.entries(ship.cargo);
  const h = 30 + Math.max(1, rows.length) * 19;
  ctx.fillStyle = 'rgba(3,8,20,0.72)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(126,231,255,0.3)';
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = '#7ee7ff';
  ctx.font = `700 11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`— CARGO HOLD  ${Math.floor(ship.cargoUnits)}/${CONFIG.cargoCapacity}`, x + 10, y + 18);
  ctx.font = `12px ${MONO}`;
  if (rows.length === 0) {
    ctx.fillStyle = '#7a8aa0';
    ctx.fillText('Hold empty.', x + 10, y + 38);
  } else {
    rows.forEach(([name, units], i) => {
      ctx.fillStyle = RESOURCE_COLORS[name] ?? '#c8d8e8';
      ctx.fillText(`${name}`, x + 10, y + 38 + i * 19);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#eaf6ff';
      ctx.fillText(`${units.toFixed(1)} u  ·  ${Math.floor(units * CONFIG.prices[name])} cr`, x + w - 10, y + 38 + i * 19);
      ctx.textAlign = 'left';
    });
  }
  ctx.fillStyle = '#7a8aa0';
  ctx.font = `11px ${FONT}`;
  ctx.fillText('WASD fly  •  E scan  •  SPACE mine  •  D dock  •  wheel zoom', x, H - 14);
}

function drawMinimap(ctx, game) {
  const size = 168;
  const x = W - size - 16;
  const y = H - size - 16;
  const scale = size / 10400; // world -5200..5200
  ctx.fillStyle = 'rgba(3,8,20,0.72)';
  ctx.fillRect(x, y, size, size);
  ctx.strokeStyle = 'rgba(126,231,255,0.4)';
  ctx.strokeRect(x + 0.5, y + 0.5, size, size);
  const px = (wx) => x + size / 2 + wx * scale;
  const py = (wy) => y + size / 2 + wy * scale;
  // Star.
  ctx.fillStyle = '#ffcf5e';
  ctx.beginPath();
  ctx.arc(px(0), py(0), 4, 0, Math.PI * 2);
  ctx.fill();
  for (const p of game.world.planets) {
    ctx.fillStyle = p.scanned ? p.color : '#5a6a80';
    ctx.beginPath();
    ctx.arc(px(p.x), py(p.y), p.scanned ? 3.5 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const a of game.world.anomalies) {
    ctx.fillStyle = a.scanned ? '#c07bff' : '#8a6aa8';
    ctx.fillRect(px(a.x) - 2, py(a.y) - 2, 4, 4);
  }
  ctx.fillStyle = '#7ee7ff';
  ctx.fillRect(px(game.world.station.x) - 3, py(game.world.station.y) - 3, 6, 6);
  // Ship.
  ctx.fillStyle = '#ffffff';
  ctx.save();
  ctx.translate(px(game.ship.x), py(game.ship.y));
  ctx.rotate(game.ship.angle);
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(-4, 4);
  ctx.lineTo(-4, -4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Viewport box.
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.strokeRect(px(game.camera.x - (W / 2) / game.camera.zoom), py(game.camera.y - (H / 2) / game.camera.zoom), (W / game.camera.zoom) * scale, (H / game.camera.zoom) * scale);
  ctx.fillStyle = '#9fb8d8';
  ctx.font = `700 10px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('SYSTEM MAP', x + 6, y + 12);
}

// ---------- panels ----------

function drawScanPanel(ctx, game) {
  const p = game.scanPanel;
  if (!p) return;
  const x = 16;
  const y = 120;
  const w = 330;
  const lines = p.blurb ? wrapText(ctx, p.blurb, w - 32, `13px ${FONT}`) : [];
  const h = 150 + lines.length * 17;
  ctx.fillStyle = 'rgba(3,10,22,0.88)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = p.isNew ? '#ffd75e' : 'rgba(126,231,255,0.5)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7ee7ff';
  ctx.font = `700 11px ${FONT}`;
  ctx.fillText(p.isNew ? '✦ NEW DISCOVERY' : '— SCAN RESULT', x + 14, y + 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 19px ${FONT}`;
  ctx.fillText(p.name, x + 14, y + 48);
  ctx.fillStyle = '#9fb8d8';
  ctx.font = `12px ${FONT}`;
  ctx.fillText(p.kind, x + 14, y + 66);
  if (p.resource) {
    ctx.fillStyle = RESOURCE_COLORS[p.resource];
    ctx.font = `700 14px ${MONO}`;
    ctx.fillText(`${p.resource}  ·  ${p.richness.toFixed(1)} u/s  ·  ${CONFIG.prices[p.resource]} cr/u`, x + 14, y + 92);
    // Richness bar.
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(x + 14, y + 102, w - 28, 6);
    ctx.fillStyle = RESOURCE_COLORS[p.resource];
    ctx.fillRect(x + 14, y + 102, (w - 28) * Math.min(1, p.richness / 3), 6);
    ctx.fillStyle = '#c8d8e8';
    ctx.font = `12px ${FONT}`;
    ctx.fillText('Hold SPACE nearby to mine. Cargo space is limited —', x + 14, y + 128);
    ctx.fillText('pick the rich rocks and sell at the station.', x + 14, y + 144);
  } else {
    ctx.fillStyle = '#c8d8e8';
    ctx.font = `13px ${FONT}`;
    lines.forEach((ln, i) => ctx.fillText(ln, x + 14, y + 92 + i * 17));
    ctx.fillText(`Survey bonus  +${CONFIG.discoveryBonusAnomaly} cr`, x + 14, y + 92 + lines.length * 17 + 8);
  }
}

function drawDockPanel(ctx, game) {
  const d = game.dockPanel;
  if (!d) return;
  const w = 560;
  const h = 400;
  const x = (W - w) / 2;
  const y = (H - h) / 2;
  ctx.fillStyle = 'rgba(2,6,16,0.92)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#0a1626';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#7ee7ff';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7ee7ff';
  ctx.font = `700 12px ${FONT}`;
  ctx.fillText('— DOCKED', x + 24, y + 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText('BEACON ANCHORAGE', x + 24, y + 60);
  ctx.fillStyle = '#9fb8d8';
  ctx.font = `13px ${FONT}`;
  ctx.fillText('Sell ore, buy fuel, patch the hull. Then get back out there.', x + 24, y + 82);
  let rowY = y + 116;
  ctx.font = `13px ${MONO}`;
  if (d.lines.length === 0) {
    ctx.fillStyle = '#7a8aa0';
    ctx.fillText('Hold empty — nothing to sell.', x + 24, rowY);
    rowY += 24;
  }
  for (const ln of d.lines) {
    ctx.fillStyle = '#eaf6ff';
    ctx.fillText(ln, x + 24, rowY);
    rowY += 22;
  }
  rowY += 8;
  ctx.fillStyle = '#ffd75e';
  ctx.font = `700 15px ${MONO}`;
  ctx.fillText(`CREDITS  ${Math.floor(game.ship.credits)} cr   •   EARNED ${Math.floor(game.ship.earned)} / ${CONFIG.quotaCredits} cr`, x + 24, rowY);
  rowY += 34;
  ctx.fillStyle = '#eaf6ff';
  ctx.font = `600 14px ${FONT}`;
  ctx.fillText('[1]  Sell all cargo', x + 24, rowY);
  ctx.fillText(`[2]  Refuel  (${CONFIG.refuelPerUnit} cr/u — ${Math.floor(100 - game.ship.fuel)} u needed)`, x + 220, rowY);
  rowY += 26;
  ctx.fillText(`[3]  Repair hull  (${CONFIG.repairPerPoint} cr/pt — ${Math.floor(100 - game.ship.hull)} pts needed)`, x + 24, rowY);
  rowY += 44;
  ctx.fillStyle = '#7ee7ff';
  ctx.font = `600 14px ${FONT}`;
  ctx.fillText('[D]  Undock and fly', x + 24, rowY);
  if (game.ship.earned >= CONFIG.quotaCredits) {
    ctx.fillStyle = '#ffd75e';
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText('★ CONTRACT QUOTA MET — press ENTER to complete the mission', x + 24, rowY + 30);
  }
}

function fitText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text.length;
  while (cut > 0 && ctx.measureText(`${text.slice(0, cut)}…`).width > maxWidth) cut--;
  return `${text.slice(0, cut)}…`;
}

function wrapText(ctx, text, maxWidth, font) {
  ctx.font = font;
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

// ---------- screens ----------

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(2,5,14,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7ee7ff';
  ctx.font = `700 15px ${MONO}`;
  ctx.fillText('M A K E . F U N   •   D E E P   R A N G E   S U R V E Y', W / 2, 118);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 84px ${FONT}`;
  ctx.fillText('KESTREL RUN', W / 2, 208);
  ctx.fillStyle = '#ffd75e';
  ctx.font = `600 22px ${FONT}`;
  ctx.fillText('A space exploration game — chart Vela Reach, mine it, sell it, survive it.', W / 2, 246);
  ctx.fillStyle = '#c8d8e8';
  ctx.font = `15px ${FONT}`;
  ctx.fillText('Seven planets. Three anomalies. One station. Twelve minutes on the clock.', W / 2, 278);
  ctx.fillText(`Earn ${CONFIG.quotaCredits} credits before the clock runs out to complete the contract.`, W / 2, 302);

  const boxX = W / 2 - 330;
  const boxY = 350;
  ctx.fillStyle = 'rgba(3,8,20,0.8)';
  ctx.fillRect(boxX, boxY, 660, 212);
  ctx.strokeStyle = 'rgba(126,231,255,0.4)';
  ctx.strokeRect(boxX + 0.5, boxY + 0.5, 660, 212);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7ee7ff';
  ctx.font = `700 12px ${FONT}`;
  ctx.fillText('— HOW TO FLY', boxX + 24, boxY + 28);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = `14px ${FONT}`;
  const rows = [
    ['W / ↑', 'Thrust — burns fuel, and fuel is a decision'],
    ['A D / ← →', 'Turn the ship — drift is real, brake with S'],
    ['E', 'Scan a planet or anomaly — first scan pays a bonus'],
    ['SPACE (hold)', 'Mine ore near a scanned planet — hold fills up'],
    ['D', 'Dock at Beacon Anchorage — sell, refuel, repair'],
    ['Click a planet', 'Set a nav line  •  Mouse wheel zooms  •  B beacon when dry'],
  ];
  rows.forEach(([k, v], i) => {
    ctx.fillStyle = '#ffd75e';
    ctx.font = `700 13px ${MONO}`;
    ctx.fillText(k, boxX + 24, boxY + 56 + i * 26);
    ctx.fillStyle = '#eaf6ff';
    ctx.font = `14px ${FONT}`;
    ctx.fillText(v, boxX + 150, boxY + 56 + i * 26);
  });

  // Always visible: the launch line is the title's call to action.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 20px ${FONT}`;
  ctx.fillText('— PRESS ENTER OR CLICK TO LAUNCH —', W / 2, 612);
  ctx.fillStyle = '#7a8aa0';
  ctx.font = `12px ${FONT}`;
  ctx.fillText('Original game, art and sound by the Kestrel Run crew. Headphones on: the ship hums.', W / 2, 656);
}

function drawEnd(ctx, game) {
  ctx.fillStyle = 'rgba(2,5,14,0.72)';
  ctx.fillRect(0, 0, W, H);
  const won = game.endReason === 'quota';
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#ffd75e' : '#ff8a7a';
  ctx.font = `700 56px ${FONT}`;
  ctx.fillText(won ? 'CONTRACT COMPLETE' : game.endReason === 'destroyed' ? 'SIGNAL LOST' : 'CONTRACT EXPIRED', W / 2, 250);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = `18px ${FONT}`;
  ctx.fillText(
    won ? 'The Kestrel paid for herself. Vela Reach is charted — and richer for it.'
      : game.endReason === 'destroyed' ? 'The Kestrel broke apart among the rocks. The Reach keeps its secrets.'
      : 'The clock ran out with the quota unmet. The Anchorage does not extend credit.',
    W / 2, 292,
  );
  const s = game.endStats;
  ctx.font = `15px ${MONO}`;
  ctx.fillStyle = '#9fb8d8';
  const lines = [
    `CREDITS EARNED   ${Math.floor(s.earned)} cr`,
    `DISCOVERIES      ${s.discoveries} / 10`,
    `ORE SOLD         ${Math.floor(s.sold)} units`,
    `TIME FLOWN       ${Math.floor(s.time / 60)}:${String(Math.floor(s.time % 60)).padStart(2, '0')}`,
  ];
  lines.forEach((ln, i) => ctx.fillText(ln, W / 2, 350 + i * 28));
  const blink = Math.floor(game.time * 0.8) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 18px ${FONT}`;
    ctx.fillText('— PRESS R TO FLY AGAIN —', W / 2, 520);
  }
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(2,5,14,0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 44px ${FONT}`;
  ctx.fillText('PAUSED', W / 2, H / 2 - 10);
  ctx.fillStyle = '#9fb8d8';
  ctx.font = `16px ${FONT}`;
  ctx.fillText('Press P to resume', W / 2, H / 2 + 28);
}

// ---------- top-level ----------

export function render(ctx, game) {
  ctx.save();
  if (game.ship.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.ship.shake * 10, (Math.random() - 0.5) * game.ship.shake * 10);
  }
  drawBackdrop(ctx, game);
  drawStar(ctx, game);
  for (const p of game.world.planets) drawPlanet(ctx, game, p);
  drawStation(ctx, game);
  for (const a of game.world.anomalies) drawAnomaly(ctx, game, a);
  drawAsteroids(ctx, game);
  drawParticles(ctx, game);
  if (game.state !== 'title') drawShip(ctx, game);
  ctx.restore();

  if (game.state === 'title') {
    drawTitle(ctx, game);
    return;
  }
  drawHud(ctx, game);
  drawScanPanel(ctx, game);
  if (game.state === 'docked') drawDockPanel(ctx, game);
  if (game.state === 'paused') drawPaused(ctx);
  if (game.state === 'over') drawEnd(ctx, game);
  // Heat warning near the star.
  const dStar = Math.hypot(game.ship.x, game.ship.y);
  if (game.state === 'playing' && dStar < CONFIG.starHeatRadius + 60) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff8a5e';
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText('⚠ SOLAR HEAT — HULL COOKING, PULL AWAY', W / 2, 100);
  }
}
