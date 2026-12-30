# PRAMOD WORLD

A browser-based 3D open-world prototype built with Three.js and Vite.

## Phase 03 — Vehicles and environmental polish

- A drivable sports coupe with a third-person chase camera, steering, acceleration, reverse, braking, and optional sprint boost.
- Enter and exit the vehicle with E when standing nearby.
- Speed HUD in kilometres per hour and basic vehicle/building collision.
- Procedural asphalt, sidewalk, ground, and grass textures generated locally with CanvasTexture.
- Grass islands around selected street trees, improved surface variation, and soft dust particles emitted while driving.
- Retains the Phase 02 character, jump, walking, sprinting, interaction point, and building collision.

The character model remains an optional online asset with a built-in fallback. All new surface textures and vehicle geometry are generated in the game; no external texture pack is required.

## Run

1. Install Node.js 20+.
2. Run `npm install`.
3. Run `npm run dev` and open the local URL.

## Controls

- W/A/S/D — walk or steer the vehicle
- Shift — sprint on foot / vehicle boost
- Space — jump on foot / handbrake in vehicle
- Mouse — look (click the game first)
- E — interact, enter, or exit the vehicle
- Esc — release the mouse

## Roadmap

- Phase 01: procedural city and third-person foundation.
- Phase 02: character, movement, collision, and first interaction.
- Phase 03: drivable vehicle and environmental polish.
- Phase 04: traffic, pedestrians, and city AI.
- Phase 05: missions, map, progression, and saves.
- Phase 06: audio, weather, day/night, and performance polish.

Original game prototype; no GTA assets or trademarks are used.
