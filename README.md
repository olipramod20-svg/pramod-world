# PRAMOD WORLD

A browser-based 3D open-world prototype built with Three.js and Vite.

## Phase 08 — Advanced vehicle handling and visual response

- Adds spring-damped suspension movement and subtle wheel travel over the road.
- Adds body roll during steering and pitch response during acceleration and braking.
- Adds brighter brake-light lenses, a rear light strip, mirrors, and extra front/rear body detailing.
- Smoothly animates brake-light intensity and retains steering-wheel pivot and wheel rotation behavior.
- Vehicle handling remains an arcade-style exploration system, not a real-world driving simulator.

## Phase 07 — Character and pedestrian animation polish

- Gives city pedestrians coordinated arm swings, subtle body bounce, and head movement tied to their walking gait.
- Refines the fallback player rig with responsive arm motion and a simple airborne pose.
- Smoothly adjusts imported walk/run animation playback speed to better match the player's movement state.
- Keeps the animation systems procedural and lightweight, with the existing imported-character fallback.

## Phase 06 — Dynamic world environment

- Adds a continuous 24-hour day/night cycle, gradient sky dome, sun and moon, and procedural stars.
- Adds selectable clear, cloudy, rain, storm, and mist weather presets.
- Adds animated cloud layers, local rain particle field, ground mist, and storm lightning flashes.
- Adds procedural streetlight pools and vehicle headlight beams for nighttime atmosphere.
- Adds generated ambient wind and rain audio using Web Audio after explicit user activation.
- Adds low, medium, and high graphics presets.
- Adds birds, fireflies, drifting leaves, puddles, wind streaks, wet-road reflections, and rain impact effects.
- Environment systems are procedural effects, not photorealistic meteorology or recorded real-world audio.

## Phase 05 — Missions, map, progression and saves

- Adds a three-stop City Discovery Tour with glowing world markers and checkpoint interactions.
- Adds four discoverable city locations; each first discovery grants 50 city credits.
- Completing the tour grants a 350-credit bonus.
- Adds a live minimap showing the player, discovery points and active mission target.
- Adds mission progress and credits HUD, with automatic browser localStorage saves and resume support.
- Mission content is exploration-focused; no combat or weapon mechanics.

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
- Phase 04: traffic, pedestrians, signals, and city ambience. (Implemented)
- Phase 05: missions, map, progression, and saves. (Implemented)
- Phase 06: dynamic sky, time, weather, lighting, ambience, quality controls, environmental life, and rain-impact effects. (Implemented)
- Phase 07: character and pedestrian animation polish. (Implemented)
- Phase 08: advanced vehicle handling and visual response. (Implemented)

Original game prototype; no GTA assets or trademarks are used.
