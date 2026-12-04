// Kestrel Run — screenshot staging. One job: put the game into a fixed,
// photogenic state for each ?shot= name, so the screenshots are real
// renders of the game's own code in a known moment.
import { CONFIG } from './config.js';
import { addLog } from './log.js';

export function stageShot(game, name) {
  const ship = game.ship;
  const world = game.world;
  const zephyr = world.planets.find((p) => p.name === 'Zephyr');
  const xeno = world.planets.find((p) => p.name === 'Xeno');
  const th = world.planets.find((p) => p.name === 'Thalassa');

  if (name === 'title') {
    game.state = 'title';
    game.time = 41.4; // blink line is lit at the usual capture moment
    game.camera = { x: 0, y: -300, zoom: 0.3 };
    return;
  }

  // Shared mid-mission state for the in-flight shots.
  game.state = 'playing';
  game.time = 214; // T+03:34 on the clock
  game.camera.zoom = 0.85;
  th.scanned = true;
  zephyr.scanned = true;

  if (name === 'flight') {
    ship.x = zephyr.x - 170;
    ship.y = zephyr.y + 60;
    ship.vx = 15;
    ship.vy = -5;
    ship.angle = Math.atan2(zephyr.y - ship.y, zephyr.x - ship.x);
    ship.fuel = 68;
    ship.hull = 92;
    ship.credits = 186;
    ship.earned = 186;
    ship.cargo = { 'Helium-3': 31.5, Titanium: 10.5 };
    ship.cargoUnits = 42;
    game.discoveries = 3;
    game.navTarget = { x: xeno.x, y: xeno.y, name: 'Xeno' };
    game.holdFlame = true; // engine lit, ship holding station for the shot
    addLog(game.log, 96, 'Discovered Pyra — survey bonus +10 cr', 'discovery');
    addLog(game.log, 148, 'Scanned Thalassa: Water Ice, 2.6 u/s', 'info');
    addLog(game.log, 173, 'Discovered MSV Halcyon — survey bonus +40 cr', 'discovery');
    addLog(game.log, 201, 'Scanned Zephyr: Helium-3, 2.4 u/s', 'info');
    addLog(game.log, 214, 'Mining Zephyr — hold at 42/100', 'info');
    return;
  }

  if (name === 'scan') {
    ship.x = xeno.x - 260;
    ship.y = xeno.y + 120;
    ship.vx = 40;
    ship.vy = -15;
    ship.angle = Math.atan2(xeno.y - ship.y, xeno.x - ship.x);
    ship.fuel = 61;
    ship.hull = 88;
    ship.credits = 246;
    ship.earned = 246;
    ship.cargo = { 'Helium-3': 31.5, Titanium: 22.0, 'Water Ice': 4.5 };
    ship.cargoUnits = 58;
    game.discoveries = 4;
    game.navTarget = { x: world.station.x, y: world.station.y, name: 'Beacon Anchorage' };
    xeno.scanned = true;
    game.scanPanel = {
      name: 'Xeno',
      kind: 'Planet — 3,800 km orbit',
      resource: 'Xenocrystals',
      richness: 1.2,
      blurb: 'Violet jungle world. Xenocrystals sing in its caves.',
      isNew: true,
    };
    game.scanAnim = { x: xeno.x, y: xeno.y, t: 0.25 };
    addLog(game.log, 96, 'Discovered Pyra — survey bonus +10 cr', 'discovery');
    addLog(game.log, 148, 'Scanned Thalassa: Water Ice, 2.6 u/s', 'info');
    addLog(game.log, 173, 'Discovered MSV Halcyon — survey bonus +40 cr', 'discovery');
    addLog(game.log, 201, 'Scanned Zephyr: Helium-3, 2.4 u/s', 'info');
    addLog(game.log, 214, 'Discovered Xeno — survey bonus +10 cr', 'discovery');
    return;
  }

  if (name === 'dock') {
    game.state = 'docked';
    ship.x = world.station.x + 120;
    ship.y = world.station.y + 40;
    ship.vx = 0;
    ship.vy = 0;
    ship.fuel = 24;
    ship.hull = 71;
    ship.credits = 512;
    ship.earned = 512;
    ship.cargo = {};
    ship.cargoUnits = 0;
    game.discoveries = 6;
    game.dockPanel = {
      lines: [
        'Helium-3 — 46.0 u  ×  9 cr  =  414 cr',
        'Xenocrystals — 18.5 u  ×  18 cr  =  333 cr',
        'Titanium — 12.0 u  ×  6 cr  =  72 cr',
        '—  Sold for 819 cr',
      ],
    };
    addLog(game.log, 96, 'Discovered Pyra — survey bonus +10 cr', 'discovery');
    addLog(game.log, 173, 'Discovered MSV Halcyon — survey bonus +40 cr', 'discovery');
    addLog(game.log, 214, 'Discovered Xeno — survey bonus +10 cr', 'discovery');
    addLog(game.log, 301, 'Discovered The Monolith — survey bonus +40 cr', 'discovery');
    addLog(game.log, 344, 'Sold cargo for 819 cr', 'info');
    addLog(game.log, 345, 'Contract complete — quota met!', 'discovery');
    return;
  }
}
