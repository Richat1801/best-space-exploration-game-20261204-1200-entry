# Kestrel Run — Deep Range Prospector

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Richat1801/best-space-exploration-game-20261204-1200-entry/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Richat1801/best-space-exploration-game-20261204-1200-entry/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

A complete, original space exploration game that plays offline in a desktop browser from its own files. Built for the [make.fun](https://make.fun/c/best-space-exploration-game-20261204-1200) best space exploration game bounty (referral: `dss38k9p`).

## The game

You fly the survey ship **Kestrel** through the Vela Reach star system. Seven planets, three anomalies, one station — and twelve minutes on the mission clock. Earn **500 credits** before the clock runs out to complete the contract.

- **Fly** with real drift: thrust burns fuel, and fuel is a decision. Brake, or coast.
- **Scan** planets and anomalies (E). The first scan of anything pays a survey bonus and writes to the discovery log.
- **Mine** ore near a scanned planet (hold SPACE). Helium-3, Titanium, Water Ice and Xenocrystals, each with its own price — but the hold only carries 100 units.
- **Dock** at Beacon Anchorage (D) to sell the cargo, buy fuel and patch the hull.
- **Survive** the asteroid belt, the star's heat, and an empty tank — an emergency beacon (B) buys fuel at a painful price.

## How to play

| Key | Action |
| --- | --- |
| W / ↑ | Thrust |
| A D / ← → | Turn |
| S / ↓ | Brake |
| E | Scan |
| SPACE (hold) | Mine near a scanned planet |
| D | Dock / undock at the station |
| B | Emergency fuel beacon (30 cr) |
| Click a planet | Set a nav line |
| Mouse wheel | Zoom |
| P / M | Pause / mute |

## Play it

Serve `game/` with any static server and open `game/index.html` in desktop Chrome — no build step, no network requests, no libraries. For example:

```sh
cd game && python3 -m http.server 8080
```

Screenshot staging (used for the entry's own screenshots): `?shot=flight`, `?shot=scan`, `?shot=dock` or `?shot=title`, with `?seed=7` for the fixed system.

## Layout

- `game/index.html` — the page; `game/src/` — the game's own source, one job per file: `config.js` (tuning), `world.js` (system generation), `ship.js` (flight physics), `input.js`, `audio.js` (synthesized sound), `log.js` (discovery log), `render.js` (all drawing), `shots.js` (screenshot staging), `main.js` (loop and rules).
- `main.ts` — the make.fun entrypoint: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `screenshots/` — four real renders of the game's own code in desktop Chrome.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## License

MIT — see [LICENSE](LICENSE).
