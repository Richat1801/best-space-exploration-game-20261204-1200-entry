// Kestrel Run — tuning constants. One job: every number the game balances on.
export const CONFIG = {
  canvasWidth: 1280,
  canvasHeight: 800,
  // Mission
  missionSeconds: 720, // 12:00 on the clock
  quotaCredits: 500, // earn this much to complete the contract
  cargoCapacity: 100, // units of ore the hold carries
  fuelCapacity: 100,
  hullMax: 100,
  // Ship
  thrustAccel: 300, // world units per second squared
  maxSpeed: 560,
  turnRate: 3.4, // radians per second
  brakeAccel: 220,
  thrustFuelPerSec: 3.1,
  scanFuelCost: 2,
  mineFuelPerSec: 0.4,
  // Ranges (world units)
  scanRange: 460,
  dockRange: 170,
  // Economy (credits)
  prices: { 'Helium-3': 9, Titanium: 6, 'Water Ice': 4, Xenocrystals: 18 },
  refuelPerUnit: 1.2, // credits per unit of fuel
  repairPerPoint: 0.8, // credits per hull point
  beaconCost: 30, // emergency fuel beacon
  beaconFuel: 35,
  discoveryBonusPlanet: 10,
  discoveryBonusAnomaly: 40,
  // Hazards
  asteroidDamage: 12,
  starHeatRadius: 430, // inside this, the hull cooks
  starHeatPerSec: 5,
  // Camera
  zoomDefault: 0.85,
  zoomMin: 0.32,
  zoomMax: 1.6,
};

// Planets of the Vela Reach system, in orbit order from the star.
// resource: what a miner pulls out of it. richness: units per second while mining.
export const PLANETS = [
  { name: 'Pyra', orbit: 700, radius: 46, color: '#ff7a3c', dark: '#7a2d12', resource: 'Titanium', richness: 2.2, blurb: 'Molten foundry-world. Titanium flows in its lava seas.' },
  { name: 'Thalassa', orbit: 1150, radius: 58, color: '#3fa9ff', dark: '#123a5e', resource: 'Water Ice', richness: 2.6, blurb: 'Endless ocean under thin ice. Water ice, easy pickings.' },
  { name: 'Ferrum', orbit: 1650, radius: 52, color: '#d95f43', dark: '#5e2417', resource: 'Titanium', richness: 2.0, blurb: 'Rust-red desert of shattered iron mesas.' },
  { name: 'Glacies', orbit: 2300, radius: 60, color: '#bfe9ff', dark: '#4a6a86', resource: 'Helium-3', richness: 1.6, blurb: 'Frozen giant. Helium-3 trapped in its pale ice.' },
  { name: 'Zephyr', orbit: 3050, radius: 112, color: '#e8c87a', dark: '#8a6a2f', resource: 'Helium-3', richness: 2.4, blurb: 'Banded gas giant with bright rings. Rich He-3 scoops.', rings: true },
  { name: 'Xeno', orbit: 3800, radius: 64, color: '#a55eea', dark: '#3d1c66', resource: 'Xenocrystals', richness: 1.2, blurb: 'Violet jungle world. Xenocrystals sing in its caves.' },
  { name: 'Umbra', orbit: 4600, radius: 48, color: '#6c5ce7', dark: '#241d4d', resource: 'Xenocrystals', richness: 1.5, blurb: 'Twilight world at the edge. Crystals, and older things.' },
];

// Strange things worth finding. Scanning one is a discovery with a bonus.
export const ANOMALIES = [
  { name: 'MSV Halcyon', kind: 'Derelict freighter', x: -1950, y: 1450, radius: 30, blurb: 'A freighter, dark for forty years. Its manifest is still warm.' },
  { name: 'The Monolith', kind: 'Alien monolith', x: 3450, y: -1850, radius: 26, blurb: 'A black slab that hums in no frequency the ship knows.' },
  { name: 'Icarus Tail', kind: 'Comet', x: -600, y: 4300, radius: 34, blurb: 'A comet with a tail of frozen light. Rare volatiles inside.' },
];

export const STATION = {
  name: 'Beacon Anchorage',
  x: 950,
  y: -1150,
  radius: 54,
  blurb: 'The only friendly dock in Vela Reach. Sell ore, buy fuel, patch the hull.',
};

export const RESOURCE_COLORS = {
  'Helium-3': '#ffd75e',
  Titanium: '#ff8a5c',
  'Water Ice': '#7ec8ff',
  Xenocrystals: '#c07bff',
};
