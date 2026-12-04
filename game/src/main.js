// Kestrel Run — the game itself. One job: the loop, the state machine and
// the rules: scan, mine, dock, sell, discover, win and lose.
import { CONFIG, RESOURCE_COLORS } from './config.js';
import { buildWorld, paintPlanetSprite } from './world.js';
import { addCargo, collideCircle, damageHull, newShip, shipSpeed, stepShip } from './ship.js';
import { attachInput, clearPressed, newInput, wasPressed } from './input.js';
import { newAudio, setThrustSound, sfx } from './audio.js';
import { addLog, newLog } from './log.js';
import { render, screenToWorld } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const SEED = Number(params.get('seed') ?? 7) || 7;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const world = buildWorld(SEED);
const sprites = {};
for (const p of world.planets) sprites[p.name] = paintPlanetSprite(p);

const game = {
  state: 'title', // title | playing | paused | docked | over
  world,
  sprites,
  ship: null,
  input: newInput(),
  audio: newAudio(),
  log: newLog(),
  camera: { x: 0, y: 0, zoom: 0.32 },
  time: 0,
  particles: [],
  scanPanel: null,
  scanAnim: null,
  dockPanel: null,
  navTarget: null,
  prompt: '',
  toast: null,
  discoveries: 0,
  soldUnits: 0,
  endReason: null,
  endStats: null,
  autoThrust: 0, // seconds of forced thrust, used by screenshot staging
  holdFlame: false, // screenshot staging: keep the engine flame lit
  _fuelWarned: false,
  _mineTick: 0,
};

attachInput(game.input, canvas);
resetGame();
if (params.get('shot')) stageShot(game, params.get('shot'));
window.__kestrel = game;

function resetGame() {
  game.ship = newShip(world.station.x + 220, world.station.y + 90);
  game.ship.angle = Math.atan2(world.planets[1].y - game.ship.y, world.planets[1].x - game.ship.x);
  game.log = newLog();
  game.time = 0;
  game.particles = [];
  game.scanPanel = null;
  game.scanAnim = null;
  game.dockPanel = null;
  game.navTarget = null;
  game.discoveries = 0;
  game.soldUnits = 0;
  game.endReason = null;
  game.endStats = null;
  game.state = 'title';
  game.camera = { x: 0, y: 0, zoom: 0.32 };
  addLog(game.log, 0, 'Kestrel pre-flight complete. Contract: earn 500 cr in 12:00.', 'info');
}

function toast(text, color = '#ffd75e', seconds = 2.5) {
  game.toast = { text, color, until: game.time + seconds };
}

function nearestBody(maxDist) {
  const ship = game.ship;
  let best = null;
  let bestD = maxDist;
  for (const p of world.planets) {
    const d = Math.hypot(p.x - ship.x, p.y - ship.y) - p.radius;
    if (d < bestD) { bestD = d; best = { kind: 'planet', body: p, dist: d }; }
  }
  for (const a of world.anomalies) {
    const d = Math.hypot(a.x - ship.x, a.y - ship.y) - a.radius;
    if (d < bestD) { bestD = d; best = { kind: 'anomaly', body: a, dist: d }; }
  }
  return best;
}

function doScan() {
  const ship = game.ship;
  const found = nearestBody(CONFIG.scanRange);
  if (!found) {
    toast('Nothing in scan range — fly closer to a planet or a ?', '#9fb8d8');
    return;
  }
  if (ship.fuel < CONFIG.scanFuelCost) {
    toast('Not enough fuel to run a scan.', '#ff8a7a');
    return;
  }
  ship.fuel -= CONFIG.scanFuelCost;
  const { kind, body } = found;
  game.scanAnim = { x: body.x, y: body.y, t: 0 };
  sfx.scan(game.audio);
  const isNew = !body.scanned;
  if (isNew) {
    body.scanned = true;
    game.discoveries++;
    const bonus = kind === 'planet' ? CONFIG.discoveryBonusPlanet : CONFIG.discoveryBonusAnomaly;
    ship.credits += bonus;
    ship.earned += bonus;
    addLog(game.log, game.time, `Discovered ${body.name} — survey bonus +${bonus} cr`, 'discovery');
    sfx.discover(game.audio);
  }
  game.scanPanel = {
    name: body.name,
    kind: kind === 'planet' ? `Planet — ${body.orbit.toLocaleString()} km orbit` : body.kind,
    resource: kind === 'planet' ? body.resource : null,
    richness: kind === 'planet' ? body.richness : null,
    blurb: body.blurb,
    isNew,
  };
  if (kind === 'planet' && !isNew) {
    addLog(game.log, game.time, `Scanned ${body.name}: ${body.resource}, ${body.richness.toFixed(1)} u/s`, 'info');
  }
}

function doMine(dt) {
  const ship = game.ship;
  const found = nearestBody(Infinity); // nearest body, any distance — range checked below
  const planet = found?.kind === 'planet' ? found.body : null;
  if (!planet) return;
  const gap = Math.hypot(planet.x - ship.x, planet.y - ship.y) - planet.radius;
  if (gap > 90) return;
  if (!planet.scanned) {
    toast(`Scan ${planet.name} first — press E`, '#9fb8d8', 1.2);
    return;
  }
  if (ship.cargoUnits >= CONFIG.cargoCapacity) {
    toast('Hold full — sell at Beacon Anchorage', '#ffd75e', 1.5);
    return;
  }
  if (ship.fuel <= 0) return;
  const got = addCargo(ship, planet.resource, planet.richness * dt);
  if (got <= 0) return;
  ship.fuel = Math.max(0, ship.fuel - CONFIG.mineFuelPerSec * dt);
  planet.mined += got;
  game._mineTick += dt;
  if (game._mineTick > 0.22) {
    game._mineTick = 0;
    sfx.mine(game.audio);
    const a = Math.random() * Math.PI * 2;
    game.particles.push({
      x: ship.x + Math.cos(a) * 20, y: ship.y + Math.sin(a) * 20,
      vx: Math.cos(a) * 40, vy: Math.sin(a) * 40,
      life: 0.5, maxLife: 0.5, color: RESOURCE_COLORS[planet.resource], size: 2.5,
    });
  }
}

function doDock() {
  const ship = game.ship;
  const d = Math.hypot(world.station.x - ship.x, world.station.y - ship.y);
  if (d > CONFIG.dockRange) {
    toast('Too far from Beacon Anchorage to dock.', '#9fb8d8');
    return;
  }
  game.state = 'docked';
  game.dockPanel = { lines: [] };
  sfx.dock(game.audio);
  addLog(game.log, game.time, 'Docked at Beacon Anchorage.', 'info');
}

function sellAll() {
  const ship = game.ship;
  const lines = [];
  let total = 0;
  for (const [name, units] of Object.entries(ship.cargo)) {
    const value = Math.floor(units * CONFIG.prices[name]);
    total += value;
    lines.push(`${name} — ${units.toFixed(1)} u  ×  ${CONFIG.prices[name]} cr  =  ${value} cr`);
  }
  if (total > 0) {
    game.soldUnits += ship.cargoUnits;
    ship.credits += total;
    ship.earned += total;
    ship.cargo = {};
    ship.cargoUnits = 0;
    lines.push(`—  Sold for ${total} cr`);
    addLog(game.log, game.time, `Sold cargo for ${total} cr`, 'info');
    sfx.sell(game.audio);
  } else {
    lines.push('Hold empty — nothing to sell.');
  }
  game.dockPanel.lines = lines;
}

function refuel() {
  const ship = game.ship;
  const need = Math.floor(CONFIG.fuelCapacity - ship.fuel);
  if (need <= 0) { game.dockPanel.lines = ['Fuel tanks already full.']; return; }
  const afford = Math.floor(ship.credits / CONFIG.refuelPerUnit);
  const bought = Math.min(need, afford);
  if (bought <= 0) { game.dockPanel.lines = ['Not enough credits for fuel.']; return; }
  const cost = Math.floor(bought * CONFIG.refuelPerUnit);
  ship.credits -= cost;
  ship.fuel += bought;
  game.dockPanel.lines = [`Bought ${bought} u fuel for ${cost} cr.`];
  addLog(game.log, game.time, `Refuelled ${bought} u for ${cost} cr`, 'info');
  sfx.click(game.audio);
}

function repair() {
  const ship = game.ship;
  const need = Math.floor(CONFIG.hullMax - ship.hull);
  if (need <= 0) { game.dockPanel.lines = ['Hull already at 100%.']; return; }
  const afford = Math.floor(ship.credits / CONFIG.repairPerPoint);
  const fixed = Math.min(need, afford);
  if (fixed <= 0) { game.dockPanel.lines = ['Not enough credits for repairs.']; return; }
  const cost = Math.floor(fixed * CONFIG.repairPerPoint);
  ship.credits -= cost;
  ship.hull += fixed;
  game.dockPanel.lines = [`Repaired ${fixed} hull for ${cost} cr.`];
  addLog(game.log, game.time, `Hull repaired +${fixed} for ${cost} cr`, 'info');
  sfx.click(game.audio);
}

function doBeacon() {
  const ship = game.ship;
  if (ship.fuel >= 20) { toast('Beacon only fires when fuel is low (< 20).', '#9fb8d8'); return; }
  if (ship.credits < CONFIG.beaconCost) { toast(`Emergency beacon costs ${CONFIG.beaconCost} cr — not enough.`, '#ff8a7a'); return; }
  ship.credits -= CONFIG.beaconCost;
  ship.fuel = Math.min(CONFIG.fuelCapacity, ship.fuel + CONFIG.beaconFuel);
  addLog(game.log, game.time, `Emergency beacon fired: +${CONFIG.beaconFuel} fuel for ${CONFIG.beaconCost} cr`, 'danger');
  sfx.alarm(game.audio);
  toast('Emergency beacon: +35 fuel', '#ffd75e');
}

function endGame(reason) {
  if (game.state === 'over') return;
  game.state = 'over';
  game.endReason = reason;
  game.endStats = {
    earned: game.ship.earned,
    discoveries: game.discoveries,
    sold: game.soldUnits,
    time: game.time,
  };
  setThrustSound(game.audio, false);
  if (reason === 'quota') {
    sfx.win(game.audio);
    addLog(game.log, game.time, 'Contract complete — quota met!', 'discovery');
  } else {
    sfx.alarm(game.audio);
  }
}

function update(dt) {
  const input = game.input;
  const ship = game.ship;

  // Title screen: slow drift over the system, centred on the star.
  if (game.state === 'title') {
    game.camera.x = Math.sin(game.time * 0.05) * 80;
    game.camera.y = -300 + Math.cos(game.time * 0.04) * 60;
    game.camera.zoom = 0.3;
    if (wasPressed(input, 'Enter') || wasPressed(input, 'NumpadEnter') || input.clicked) {
      game.state = 'playing';
      game.camera.zoom = CONFIG.zoomDefault;
      sfx.click(game.audio);
      addLog(game.log, game.time, 'Launched from Beacon Anchorage. Good hunting, Kestrel.', 'info');
    }
    clearPressed(input);
    return;
  }

  if (game.state === 'over') {
    if (wasPressed(input, 'KeyR')) {
      resetGame();
      game.state = 'playing';
    }
    clearPressed(input);
    return;
  }

  if (game.state === 'paused') {
    if (wasPressed(input, 'KeyP') || wasPressed(input, 'Escape')) game.state = 'playing';
    clearPressed(input);
    return;
  }

  // Docked: station business, no flying.
  if (game.state === 'docked') {
    if (wasPressed(input, 'Digit1')) sellAll();
    if (wasPressed(input, 'Digit2')) refuel();
    if (wasPressed(input, 'Digit3')) repair();
    if (wasPressed(input, 'KeyD') || wasPressed(input, 'Escape')) {
      game.state = 'playing';
      game.dockPanel = null;
      sfx.click(game.audio);
    }
    if (wasPressed(input, 'Enter') && ship.earned >= CONFIG.quotaCredits) endGame('quota');
    clearPressed(input);
    return;
  }

  // ---- playing ----
  game.time += dt;

  if (game.autoThrust > 0) {
    game.autoThrust -= dt;
    input.thrust = true;
  }
  stepShip(ship, input, dt);
  if (game.holdFlame) ship.flame = 1; // screenshot staging: engine lit, ship still
  setThrustSound(game.audio, ship.thrusting && ship.fuel > 0);

  // Exhaust particles.
  if (ship.thrusting && ship.fuel > 0 && Math.random() < 0.7) {
    const back = ship.angle + Math.PI;
    game.particles.push({
      x: ship.x + Math.cos(back) * 14, y: ship.y + Math.sin(back) * 14,
      vx: Math.cos(back) * 90 + (Math.random() - 0.5) * 30,
      vy: Math.sin(back) * 90 + (Math.random() - 0.5) * 30,
      life: 0.45, maxLife: 0.45, color: '#ffb347', size: 2.5,
    });
  }
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  if (game.scanAnim) {
    game.scanAnim.t += dt * 1.4;
    if (game.scanAnim.t > 1) game.scanAnim = null;
  }

  // Asteroids drift along their orbits.
  for (const a of world.asteroids) {
    a.angle += a.speed * dt;
    a.x = Math.cos(a.angle) * a.orbit;
    a.y = Math.sin(a.angle) * a.orbit;
    a.rot += a.spin * dt;
  }

  // Comet drifts slowly.
  const comet = world.anomalies[2];
  comet.x += Math.sin(game.time * 0.05) * 4 * dt;
  comet.y += Math.cos(game.time * 0.04) * 4 * dt;

  // Collisions: asteroids near the ship, planets, and the star's heat.
  for (const a of world.asteroids) {
    const dx = a.x - ship.x;
    const dy = a.y - ship.y;
    if (dx * dx + dy * dy < 90000) {
      if (collideCircle(ship, a.x, a.y, a.radius)) {
        addLog(game.log, game.time, `Asteroid strike! Hull ${Math.floor(ship.hull)}.`, 'danger');
        sfx.hit(game.audio);
      }
    }
  }
  for (const p of world.planets) {
    const dx = p.x - ship.x;
    const dy = p.y - ship.y;
    const min = p.radius + 14;
    if (dx * dx + dy * dy < min * min) {
      // Soft bounce off a planet's atmosphere — no damage, just a push.
      const d = Math.hypot(dx, dy) || 1;
      ship.x = p.x + (dx / d) * min;
      ship.y = p.y + (dy / d) * min;
      const dot = ship.vx * (dx / d) + ship.vy * (dy / d);
      if (dot < 0) {
        ship.vx -= 1.4 * dot * (dx / d);
        ship.vy -= 1.4 * dot * (dy / d);
      }
    }
  }
  const dStar = Math.hypot(ship.x, ship.y);
  if (dStar < CONFIG.starHeatRadius) {
    ship.hull = Math.max(0, ship.hull - CONFIG.starHeatPerSec * dt);
    if (Math.random() < dt * 2) sfx.alarm(game.audio);
  }

  // Keys.
  if (wasPressed(input, 'KeyE')) {
    if (game.scanPanel) game.scanPanel = null;
    else doScan();
  }
  if (wasPressed(input, 'KeyD')) doDock();
  if (wasPressed(input, 'KeyB')) doBeacon();
  if (wasPressed(input, 'KeyP')) game.state = 'paused';
  if (wasPressed(input, 'KeyM')) {
    game.audio.muted = !game.audio.muted;
    setThrustSound(game.audio, false);
    toast(game.audio.muted ? 'Sound muted' : 'Sound on', '#9fb8d8', 1.2);
  }
  if (input.mine) doMine(dt);

  // Click: set a nav target on the nearest body, or clear the scan panel.
  if (input.clicked) {
    const w = screenToWorld(game, input.clicked.x, input.clicked.y);
    let best = null;
    let bestD = 120 / game.camera.zoom;
    const candidates = [
      ...world.planets.map((p) => ({ x: p.x, y: p.y, name: p.name })),
      ...world.anomalies.map((a) => ({ x: a.x, y: a.y, name: a.name })),
      { x: world.station.x, y: world.station.y, name: world.station.name },
    ];
    for (const c of candidates) {
      const d = Math.hypot(c.x - w.x, c.y - w.y);
      if (d < bestD) { bestD = d; best = c; }
    }
    if (best) {
      game.navTarget = best;
      sfx.click(game.audio);
    } else {
      game.scanPanel = null;
    }
  }

  // Mouse wheel zoom.
  if (input.wheel !== 0) {
    game.camera.zoom = Math.min(CONFIG.zoomMax, Math.max(CONFIG.zoomMin, game.camera.zoom * Math.pow(1.12, input.wheel)));
  }

  // Camera follows the ship.
  const k = Math.min(1, dt * 4);
  game.camera.x += (ship.x - game.camera.x) * k;
  game.camera.y += (ship.y - game.camera.y) * k;

  // Fuel warning.
  if (ship.fuel < 15 && !game._fuelWarned) {
    game._fuelWarned = true;
    toast('FUEL LOW — press B for an emergency beacon (30 cr)', '#ff8a7a', 3);
    sfx.alarm(game.audio);
  } else if (ship.fuel > 25) game._fuelWarned = false;

  // Context prompt: the nearest thing worth doing.
  const near = nearestBody(CONFIG.scanRange + 120);
  const dStation = Math.hypot(world.station.x - ship.x, world.station.y - ship.y);
  if (dStation < CONFIG.dockRange) game.prompt = '[D] Dock at Beacon Anchorage — sell, refuel, repair';
  else if (near && near.kind === 'planet' && near.dist < 90 && near.body.scanned) game.prompt = `[SPACE] Mine ${near.body.name} — ${near.body.resource} ${near.body.richness.toFixed(1)} u/s`;
  else if (near && near.dist < CONFIG.scanRange) game.prompt = near.body.scanned ? `Fly closer to ${near.body.name} to mine it` : `[E] Scan ${near.body.name} — uncharted`;
  else if (near) game.prompt = `Fly closer to ${near.body.name} to scan it`;
  else if (ship.fuel <= 0) game.prompt = 'Out of fuel — press B for an emergency beacon';
  else game.prompt = '';

  // End conditions.
  if (ship.hull <= 0) endGame('destroyed');
  else if (game.time >= CONFIG.missionSeconds) {
    endGame(ship.earned >= CONFIG.quotaCredits ? 'quota' : 'expired');
  }

  clearPressed(input);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render(ctx, game);
  window.__kestrelReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
