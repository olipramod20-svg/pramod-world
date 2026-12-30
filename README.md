# PRAMOD WORLD

A browser-based 3D open-world prototype built with Three.js and Vite.

## Phase 02 — Character and interaction foundation

- Loads an animated 3D character model and blends idle, walk, and run clips when available.
- Includes a detailed procedural character fallback if the remote model cannot load.
- Third-person movement with walk, sprint, jump, and mouse-look.
- Basic building collision with sliding movement along obstacles.
- First world interaction point with a location-discovery objective and HUD feedback.
- Responsive HUD and updated control guide.

The optional character model is loaded from the Three.js public example assets at runtime. An internet connection is needed for that model; the game falls back to its built-in animated character if the asset is unavailable.

## Run

1. Install Node.js 20+.
2. Run `npm install`.
3. Run `npm run dev` and open the local URL.

## Controls

- W/A/S/D — move
- Shift — sprint
- Space — jump
- Mouse — look (click the game first)
- E — interact when near the information stand
- Esc — release the mouse

## Roadmap

- Phase 01: procedural city and third-person foundation.
- Phase 02: character, movement, collision, and first interaction.
- Phase 03: drivable vehicles and driving camera.
- Phase 04: traffic, pedestrians, and city AI.
- Phase 05: missions, map, progression, and saves.
- Phase 06: audio, weather, day/night, and performance polish.

Original game prototype; no GTA assets or trademarks are used.
