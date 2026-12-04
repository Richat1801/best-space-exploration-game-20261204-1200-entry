// Kestrel Run — the star system. One job: build Vela Reach from a seed:
// planet positions, the asteroid belt, the starfield and the nebulae.
import { ANOMALIES, PLANETS, STATION } from './config.js';
import { hashString, mulberry32, range } from './random.js';

export function buildWorld(seed) {
  const rng = mulberry32(seed);
  const planets = PLANETS.map((def, i) => {
    // Spread the planets around their orbits so the map reads at a glance.
    const angle = (i / PLANETS.length) * Math.PI * 2 + range(rng, -0.35, 0.35) + 0.6;
    return {
      ...def,
      angle,
      x: Math.cos(angle) * def.orbit,
      y: Math.sin(angle) * def.orbit,
      scanned: false,
      mined: 0,
    };
  });

  // The asteroid belt: a ring of drifting rocks between Glacies and Zephyr.
  const asteroids = [];
  for (let i = 0; i < 90; i++) {
    const a = range(rng, 0, Math.PI * 2);
    const r = range(rng, 2580, 2920);
    asteroids.push({
      x: Math.cos(a) * r,
      y: Math.sin(a) * r,
      angle: a,
      orbit: r,
      speed: range(rng, 0.008, 0.02) * (rng() < 0.5 ? 1 : -1),
      radius: range(rng, 9, 26),
      spin: range(rng, -0.6, 0.6),
      rot: range(rng, 0, Math.PI * 2),
      shade: range(rng, 0.45, 0.85),
    });
  }

  // Three layers of stars for parallax, plus two soft nebulae.
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 260 - layer * 60; i++) {
      stars.push({
        x: range(rng, -5200, 5200),
        y: range(rng, -5200, 5200),
        layer,
        size: range(rng, 0.6, 1.6 + layer * 0.5),
        twinkle: range(rng, 0, Math.PI * 2),
      });
    }
  }
  const nebulae = [
    { x: -2600, y: -2200, r: 1500, color: '88, 60, 160' },
    { x: 2800, y: 2400, r: 1700, color: '30, 90, 120' },
    { x: 600, y: -3400, r: 1200, color: '140, 60, 60' },
  ];

  const anomalies = ANOMALIES.map((a) => ({ ...a, scanned: false }));

  return {
    seed,
    star: { x: 0, y: 0, radius: 220 },
    planets,
    asteroids,
    stars,
    nebulae,
    anomalies,
    station: { ...STATION },
  };
}

// Pre-render each planet to its own offscreen canvas once: gradient sphere,
// terminator shadow, craters and bands. Render then just blits the sprite.
export function paintPlanetSprite(planet) {
  const pad = planet.rings ? planet.radius + 90 : 26;
  const size = (planet.radius + pad) * 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;
  const r = planet.radius;
  const rng = mulberry32(hashString(planet.name));

  // Atmosphere glow.
  const glow = ctx.createRadialGradient(c, c, r * 0.8, c, c, r + 18);
  glow.addColorStop(0, hexA(planet.color, 0.35));
  glow.addColorStop(1, hexA(planet.color, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(c, c, r + 18, 0, Math.PI * 2);
  ctx.fill();

  // Body.
  const body = ctx.createRadialGradient(c - r * 0.4, c - r * 0.45, r * 0.1, c, c, r);
  body.addColorStop(0, lighten(planet.color, 0.45));
  body.addColorStop(0.55, planet.color);
  body.addColorStop(1, planet.dark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.fill();

  // Surface marks: bands for the gas giant, craters and blotches for the rest.
  ctx.save();
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.clip();
  if (planet.name === 'Zephyr') {
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = hexA(i % 2 ? '#f4e2a8' : '#c89a4e', 0.5);
      const y = c - r + (i * 2 * r) / 9;
      ctx.fillRect(c - r, y, r * 2, r / 9);
    }
    // The great storm spot.
    ctx.fillStyle = hexA('#b4552d', 0.8);
    ctx.beginPath();
    ctx.ellipse(c + r * 0.3, c + r * 0.15, r * 0.28, r * 0.16, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    for (let i = 0; i < 14; i++) {
      const a = range(rng, 0, Math.PI * 2);
      const d = range(rng, 0, r * 0.8);
      const cr = range(rng, r * 0.05, r * 0.16);
      ctx.fillStyle = hexA(planet.dark, range(rng, 0.25, 0.55));
      ctx.beginPath();
      ctx.arc(c + Math.cos(a) * d, c + Math.sin(a) * d, cr, 0, Math.PI * 2);
      ctx.fill();
    }
    if (planet.name === 'Thalassa') {
      // Continents on the ocean world.
      for (let i = 0; i < 5; i++) {
        const a = range(rng, 0, Math.PI * 2);
        const d = range(rng, 0, r * 0.6);
        ctx.fillStyle = hexA('#3f9e4d', 0.85);
        ctx.beginPath();
        ctx.ellipse(c + Math.cos(a) * d, c + Math.sin(a) * d, r * 0.3, r * 0.18, range(rng, 0, 3), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (planet.name === 'Xeno' || planet.name === 'Umbra') {
      for (let i = 0; i < 8; i++) {
        const a = range(rng, 0, Math.PI * 2);
        const d = range(rng, 0, r * 0.7);
        ctx.fillStyle = hexA('#e0aaff', range(rng, 0.3, 0.6));
        ctx.beginPath();
        ctx.arc(c + Math.cos(a) * d, c + Math.sin(a) * d, range(rng, 2, 6), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Night side: a soft dark wash on the far side from the star.
  const night = ctx.createLinearGradient(c - r, c, c + r, c);
  night.addColorStop(0, 'rgba(2,4,12,0)');
  night.addColorStop(1, 'rgba(2,4,12,0.55)');
  ctx.fillStyle = night;
  ctx.fillRect(c - r, c - r, r * 2, r * 2);
  ctx.restore();

  // Rings for Zephyr, drawn after the body so they pass in front and behind.
  if (planet.rings) {
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(-0.42);
    ctx.strokeStyle = hexA('#e8c87a', 0.55);
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, r + 62, (r + 62) * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = hexA('#f4e2a8', 0.4);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, r + 40, (r + 40) * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  return { canvas, offset: size / 2 };
}

function hexA(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

function lighten(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) + 255 * amount);
  const g = Math.min(255, ((n >> 8) & 255) + 255 * amount);
  const b = Math.min(255, (n & 255) + 255 * amount);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
