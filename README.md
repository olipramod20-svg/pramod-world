# PRAMOD WORLD

## Phase 13 — Personal vehicle paint studio

- Adds six selectable body paint finishes: Ocean Blue, Pearl White, Sunset Orange, Forest Green, Graphite, and Royal Violet.
- Applies the selected finish to the player's vehicle body in real time.
- Saves the selected vehicle finish with the existing browser progress, restoring it on the next visit.
- Keeps the paint selector in the world experience panel so it works on desktop and compact layouts.

## Phase 12 — Photo expeditions and achievement progression

- Adds six dedicated city photo expedition frames at distinct landmarks.
- Adds an F-key photo capture flow near each frame; the current 3D canvas is exported as a PNG when browser export is available.
- Adds six collectible photo milestones with individual city-credit rewards and saved collection progress.
- Adds ten achievements for discovery, city tours, photo collecting, transit exploration, and nighttime exploration.
- Achievement notifications are queued, animated, accessible through a live region, and persisted with the existing local save.
- Adds photo landmark lighting, title boards, metallic frame details, and animated discovery rings.
- Existing missions, vehicles, transit, traffic, weather, and exploration controls remain available.

# PRAMOD WORLD

## Phase 11 — City transportation and mobility

- Adds a small scheduled-feeling city bus fleet with distinct liveries, route destination boards, animated wheels, and smooth stop dwell behavior.
- Buses follow authored urban loop routes, slow near stops, pause for passenger boarding ambience, and resume without requiring player input.
- Adds marked parking courts, accessible curb ramps, bay separators, and a depot-style bus layover area as explorable scenery.
- Adds route-stop signage and a live transit status readout in the scene; this is a fictional game system, not real-world transit guidance.
- Keeps the existing city traffic and player vehicle systems intact.

# PRAMOD WORLD

## Phase 10 — Interactive city attractions

- Adds a central fountain plaza with animated water jets and droplets.
- Adds a glass-roofed downtown bus shelter with a route information board.
- Adds a landscaped garden with paths, trees, and seating.
- Makes new attractions discoverable with the E interaction and awards the existing 50-credit first-discovery reward.
- Saves attraction discoveries with the existing browser progress save.


## Phase 09 — Detailed city streets and landmarks

- Adds painted crosswalks, intersection stop lines, and roadside bollards across key junctions.
- Adds animated streetlights that respond to the existing day/night cycle and weather.
- Adds street-facing shopfronts with illuminated signs, display windows, and visible interior props.
- Adds a decorative city service-stop landmark with canopy, pumps, and signage.
- Adds district direction signs and additional curbside detail.
- Keeps these landmarks as exploration scenery; no real-world fuel-use mechanic is included.


## Phase 08 — Advanced vehicle handling and visual response

- Adds spring-damped suspension movement and subtle wheel travel over the road.
- Adds body roll during steering and pitch response during acceleration and braking.
- Adds brighter brake-light lenses, a rear light strip, mirrors, and extra front/rear body detailing.
- Smoothly animates brake-light intensity and retains steering-wheel pivot and wheel rotation behavior.
- Vehicle handling remains an arcade-style exploration system, not a real-world driving simulator.


A browser-based 3D open-world prototype built with Three.js and Vite.

## Phase 07 — Character and pedestrian animation polish (in progress)

- Gives city pedestrians coordinated arm swings, subtle body bounce, and head movement tied to their walking gait.
- Refines the fallback player rig with responsive arm motion and a simple airborne pose.
- Smoothly adjusts imported walk/run animation playback speed to better match the player's movement state.
- Keeps the animation systems procedural and lightweight, with the existing imported-character fallback.

## Phase 06 — Dynamic world environment (in progress)\n\n- Adds a continuous 24-hour day/night cycle, gradient sky dome, sun and moon, and procedural stars.\n- Adds selectable clear, cloudy, rain, storm, and mist weather presets.\n- Adds animated cloud layers, local rain particle field, ground mist, and storm lightning flashes.\n- Adds procedural streetlight pools and vehicle headlight beams for nighttime atmosphere.\n- Adds generated ambient wind and rain audio using Web Audio after explicit user activation.\n- Adds low, medium, and high graphics presets.\n- Environment systems are procedural effects, not photorealistic meteorology or recorded real-world audio.\n\n## Phase 05 — Missions, map, progression and saves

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
- Phase 04: traffic, pedestrians, signals, and city ambience.
- Phase 05: missions, map, progression, and saves. (Implemented)
- Phase 06: dynamic sky, time, weather, lighting, ambience, quality controls, environmental life, and rain-impact effects. (In progress)
- Character and geometry upgrade: simulated cloth banners, procedural street furniture, physically based rigged-character material tuning, and improved player/NPC movement animation.

Original game prototype; no GTA assets or trademarks are used.
