// Kestrel Run — the ship. One job: the Kestrel's state and its Newtonian
// flight: thrust, drift, braking, fuel and hull.
import { CONFIG } from './config.js';

export function newShip(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2, // nose up
    fuel: CONFIG.fuelCapacity,
    hull: CONFIG.hullMax,
    cargo: {}, // resource name -> units
    cargoUnits: 0,
    credits: 0,
    earned: 0, // lifetime credits earned (for the quota)
    thrusting: false,
    braking: false,
    flame: 0, // animated flame length, 0..1
    shake: 0, // screen shake on impacts
    invulnerable: 0, // seconds of post-hit grace
  };
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

export function stepShip(ship, input, dt) {
  ship.thrusting = false;
  ship.braking = false;
  if (ship.invulnerable > 0) ship.invulnerable -= dt;
  if (ship.shake > 0) ship.shake = Math.max(0, ship.shake - dt * 2.2);

  if (input.left) ship.angle -= CONFIG.turnRate * dt;
  if (input.right) ship.angle += CONFIG.turnRate * dt;

  if (input.thrust && ship.fuel > 0) {
    ship.thrusting = true;
    ship.vx += Math.cos(ship.angle) * CONFIG.thrustAccel * dt;
    ship.vy += Math.sin(ship.angle) * CONFIG.thrustAccel * dt;
    ship.fuel = Math.max(0, ship.fuel - CONFIG.thrustFuelPerSec * dt);
    ship.flame = Math.min(1, ship.flame + dt * 8);
  } else {
    ship.flame = Math.max(0, ship.flame - dt * 6);
  }

  if (input.brake) {
    ship.braking = true;
    const speed = shipSpeed(ship);
    if (speed > 1) {
      const nx = ship.vx / speed;
      const ny = ship.vy / speed;
      const cut = Math.min(speed, CONFIG.brakeAccel * dt);
      ship.vx -= nx * cut;
      ship.vy -= ny * cut;
      if (ship.fuel > 0) ship.fuel = Math.max(0, ship.fuel - CONFIG.thrustFuelPerSec * 0.5 * dt);
    }
  }

  // Cap speed so the ship never outruns the camera.
  const speed = shipSpeed(ship);
  if (speed > CONFIG.maxSpeed) {
    ship.vx = (ship.vx / speed) * CONFIG.maxSpeed;
    ship.vy = (ship.vy / speed) * CONFIG.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
}

export function addCargo(ship, resource, units) {
  const room = CONFIG.cargoCapacity - ship.cargoUnits;
  const taken = Math.min(room, units);
  if (taken <= 0) return 0;
  ship.cargo[resource] = (ship.cargo[resource] ?? 0) + taken;
  ship.cargoUnits += taken;
  return taken;
}

export function damageHull(ship, amount) {
  if (ship.invulnerable > 0) return false;
  ship.hull = Math.max(0, ship.hull - amount);
  ship.invulnerable = 0.9;
  ship.shake = 1;
  return true;
}

// Bounce off a round obstacle: reflect velocity, push out, hurt the hull.
export function collideCircle(ship, cx, cy, radius) {
  const dx = ship.x - cx;
  const dy = ship.y - cy;
  const d = Math.hypot(dx, dy);
  const min = radius + 16;
  if (d >= min || d === 0) return false;
  const nx = dx / d;
  const ny = dy / d;
  ship.x = cx + nx * min;
  ship.y = cy + ny * min;
  const dot = ship.vx * nx + ship.vy * ny;
  if (dot < 0) {
    ship.vx -= 1.7 * dot * nx;
    ship.vy -= 1.7 * dot * ny;
  }
  return damageHull(ship, CONFIG.asteroidDamage);
}
