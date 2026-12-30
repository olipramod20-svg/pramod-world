# PRAMOD WORLD

A browser-based 3D open-world prototype built with Three.js and Vite.

## Phase 04 — Living city simulation

- Adds 56 procedural traffic cars distributed across horizontal and vertical city roads.
- Traffic signals cycle through red, yellow, and green phases; ambient vehicles slow and wait at intersections.
- Adds 30 lightweight pedestrian characters walking along sidewalk segments with animated legs and turning at the ends of their routes.
- Adds a small city-activity HUD indicator.
- Retains the drivable player car, dust, textured roads and ground, third-person character, and exploration interaction.

Traffic and pedestrians are lightweight procedural game entities, not a real-world traffic simulation. The optional player character model remains an online asset with a built-in fallback.

## Run

1. Install Node.js 20+.
2. Run `npm install`.
3. Run `npm run dev` and open the local URL.

## Controls

- W/A/S/D — walk or steer the player car
- Shift — sprint on foot / vehicle boost
- Space — jump on foot / handbrake in vehicle
- Mouse — look (click the game first)
- E — interact, enter, or exit the vehicle
- Esc — release the mouse

## Roadmap

- Phase 01: procedural city and third-person foundation.
- Phase 02: character, movement, collision, and first interaction.
- Phase 03: drivable vehicle and environmental polish.
- Phase 04: traffic, pedestrians, signals, and city ambience.
- Phase 05: missions, map, progression, and saves.
- Phase 06: audio, weather, day/night, and performance polish.

Original game prototype; no GTA assets or trademarks are used.
