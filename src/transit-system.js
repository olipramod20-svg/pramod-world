import * as THREE from 'three';

/**
 * Phase 11: lightweight city mobility layer.
 *
 * This module deliberately owns its meshes, materials, routes and animation
 * state so it can be disposed independently from the main world. Vehicles are
 * decorative ambient buses: they use authored loop paths, ease into stops,
 * wait for a short dwell period, then continue along their route.
 */

const TAU = Math.PI * 2;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const damp = (current, target, lambda, dt) =>
  THREE.MathUtils.damp(current, target, lambda, dt);

function standard(color, roughness = 0.7, metalness = 0.12) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function makeLabelTexture(primary, secondary, accent = '#e9c77d') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const context = canvas.getContext('2d');
  const gradient = context.createLinearGradient(0, 0, 512, 192);
  gradient.addColorStop(0, '#132630');
  gradient.addColorStop(1, '#294651');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 512, 192);
  context.fillStyle = accent;
  context.fillRect(0, 0, 12, 192);
  context.fillStyle = '#f5f1e8';
  context.font = '700 48px Arial';
  context.fillText(primary, 32, 82, 455);
  context.fillStyle = accent;
  context.font = '600 22px Arial';
  context.fillText(secondary, 34, 137, 450);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makePlaneLabel(title, subtitle, width, height, accent) {
  const texture = makeLabelTexture(title, subtitle, accent);
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    side: THREE.DoubleSide,
    toneMapped: false
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  mesh.userData.ownedTexture = texture;
  return mesh;
}

function addBox(parent, x, y, z, width, height, depth, material, cast = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addCylinder(parent, x, y, z, radiusTop, radiusBottom, height, material, sides = 12) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, sides),
    material
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addLine(parent, x, z, length, rotation, material) {
  const line = addBox(parent, x, 0.17, z, length, 0.035, 0.12, material, false);
  line.rotation.y = rotation;
  return line;
}

function buildBusMaterials(livery) {
  return {
    body: standard(livery.body, 0.42, 0.38),
    roof: standard(livery.roof, 0.58, 0.26),
    lower: standard(livery.lower, 0.52, 0.28),
    glass: new THREE.MeshStandardMaterial({
      color: 0x17313d,
      roughness: 0.2,
      metalness: 0.48,
      transparent: true,
      opacity: 0.88
    }),
    trim: standard(0x182329, 0.48, 0.35),
    wheel: standard(0x111619, 0.88, 0.03),
    hub: standard(0x9ba8aa, 0.3, 0.82),
    lamp: new THREE.MeshStandardMaterial({
      color: 0xffe2a0,
      emissive: 0xffc46b,
      emissiveIntensity: 0.85
    }),
    tail: new THREE.MeshStandardMaterial({
      color: 0xa62929,
      emissive: 0x6d1010,
      emissiveIntensity: 0.62
    })
  };
}

function buildBus(livery, routeName, destination) {
  const root = new THREE.Group();
  root.name = 'City bus ' + routeName;
  const mats = buildBusMaterials(livery);
  const wheelPivots = [];
  const wheels = [];
  const headlamps = [];
  const tailLamps = [];

  addBox(root, 0, 1.28, 0, 2.5, 1.9, 8.8, mats.body);
  addBox(root, 0, 0.52, 0, 2.56, 0.42, 8.92, mats.lower);
  addBox(root, 0, 2.28, 0, 2.48, 0.16, 8.5, mats.roof);
  addBox(root, 0, 2.05, -4.2, 2.24, 0.62, 0.06, mats.glass, false);
  addBox(root, 0, 2.05, 4.2, 2.24, 0.62, 0.06, mats.glass, false);

  // Continuous side glazing is divided by narrow structural pillars.
  for (const side of [-1, 1]) {
    addBox(root, side * 1.26, 1.93, 0, 0.055, 0.88, 7.9, mats.trim, false);
    for (let index = 0; index < 6; index++) {
      const z = -3.15 + index * 1.25;
      addBox(root, side * 1.275, 1.98, z, 0.035, 0.78, 1.08, mats.glass, false);
      addBox(root, side * 1.3, 1.98, z + 0.57, 0.045, 0.88, 0.07, mats.trim, false);
    }
    addBox(root, side * 1.28, 0.88, -0.15, 0.05, 0.11, 7.8, mats.roof, false);
    addBox(root, side * 1.29, 0.72, 0, 0.04, 0.08, 8.1, mats.trim, false);
  }

  // Front windscreen, destination display and lower grille.
  addBox(root, 0, 2.02, -4.48, 2.16, 0.84, 0.045, mats.glass, false);
  addBox(root, 0, 2.52, -4.52, 1.6, 0.24, 0.055, mats.trim, false);
  const destinationBoard = makePlaneLabel(destination, routeName, 1.42, 0.2, '#f0d28d');
  destinationBoard.position.set(0, 2.52, -4.56);
  root.add(destinationBoard);
  addBox(root, 0, 0.86, -4.5, 1.4, 0.34, 0.08, mats.trim, false);
  addBox(root, 0, 0.89, -4.55, 0.8, 0.12, 0.04, mats.roof, false);

  // Rear display and lamps.
  addBox(root, 0, 2.02, 4.48, 2.1, 0.84, 0.045, mats.glass, false);
  addBox(root, 0, 0.82, 4.5, 1.5, 0.3, 0.07, mats.trim, false);
  for (const side of [-1, 1]) {
    const head = addBox(root, side * 0.9, 0.91, -4.53, 0.34, 0.2, 0.08, mats.lamp, false);
    const tail = addBox(root, side * 0.96, 1.1, 4.53, 0.22, 0.42, 0.08, mats.tail, false);
    headlamps.push(head);
    tailLamps.push(tail);
  }

  // Wheel arches, tyres and metallic hubs.
  for (const x of [-1.28, 1.28]) {
    for (const z of [-2.8, 2.8]) {
      const pivot = new THREE.Group();
      pivot.position.set(x, 0.48, z);
      root.add(pivot);
      const tyre = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.24, 20), mats.wheel);
      tyre.rotation.z = Math.PI / 2;
      tyre.castShadow = true;
      pivot.add(tyre);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.255, 16), mats.hub);
      hub.rotation.z = Math.PI / 2;
      pivot.add(hub);
      wheelPivots.push(pivot);
      wheels.push(tyre, hub);
    }
  }

  // Door seams, mirrors, bumpers and side route stripes.
  for (const side of [-1, 1]) {
    addBox(root, side * 1.29, 1.45, -3.42, 0.045, 1.65, 1.08, mats.trim, false);
    addBox(root, side * 1.32, 1.45, -3.42, 0.025, 1.48, 0.94, mats.glass, false);
    addBox(root, side * 1.44, 2.18, -3.7, 0.34, 0.13, 0.22, mats.trim, false);
    addBox(root, side * 1.59, 2.18, -3.7, 0.12, 0.1, 0.16, mats.glass, false);
    addBox(root, side * 1.28, 0.68, 0.2, 0.04, 0.14, 7.2, mats.roof, false);
  }
  addBox(root, 0, 0.42, -4.53, 2.42, 0.18, 0.14, mats.trim, false);
  addBox(root, 0, 0.42, 4.53, 2.42, 0.18, 0.14, mats.trim, false);

  // Small rooftop ventilation pods add silhouette variation between buses.
  for (let index = 0; index < 3; index++) {
    addBox(root, 0, 2.43, -2.2 + index * 2.1, 1.25, 0.12, 0.62, mats.trim, false);
    addBox(root, 0, 2.51, -2.2 + index * 2.1, 1.05, 0.06, 0.44, mats.roof, false);
  }

  const state = {
    group: root,
    wheels,
    wheelPivots,
    headlamps,
    tailLamps,
    destinationBoard,
    routeName,
    destination,
    speed: 0,
    progress: 0,
    targetSpeed: 0,
    dwell: 0,
    stoppedAt: -1,
    stopPhase: 0,
    bob: 0,
    lastPosition: new THREE.Vector3(),
    materials: mats
  };
  return state;
}

function buildStop(scene, data, materials) {
  const root = new THREE.Group();
  root.name = data.name;
  root.position.set(data.x, 0, data.z);
  root.rotation.y = data.rotation ?? 0;
  addBox(root, 0, 0.12, 0, 9.5, 0.18, 4.2, materials.concrete, false);
  addBox(root, 0, 0.25, 0, 8.7, 0.06, 3.6, materials.paving, false);
  addBox(root, 0, 2.35, 0, 7.5, 0.2, 2.8, materials.dark);
  addBox(root, 0, 2.18, -1.3, 7.3, 0.14, 0.1, materials.metal, false);
  addBox(root, 0, 2.18, 1.3, 7.3, 0.14, 0.1, materials.metal, false);
  for (const side of [-1, 1]) {
    addBox(root, side * 3.55, 1.2, 0, 0.12, 2.2, 2.5, materials.metal, false);
    addBox(root, side * 3.55, 1.2, -1.18, 0.07, 2.05, 0.08, materials.glass, false);
  }
  addBox(root, 0, 0.62, 0.55, 4.6, 0.14, 0.58, materials.dark);
  for (const side of [-1, 1]) {
    addBox(root, side * 2.1, 0.75, 0.55, 0.1, 0.48, 0.1, materials.metal);
  }
  const routeSign = makePlaneLabel(data.route, data.destination, 2.5, 0.92, '#e7c77e');
  routeSign.position.set(0, 2.95, 1.42);
  root.add(routeSign);
  const pole = addCylinder(root, -4.7, 1.42, 1.3, 0.055, 0.07, 2.8, materials.dark, 8);
  const flag = makePlaneLabel('BUS', data.route, 1.3, 0.58, '#e7c77e');
  flag.position.set(-4.7, 2.65, 1.32);
  root.add(flag);
  scene.add(root);
  return root;
}

function buildParkingCourt(scene, x, z, rotation, materials, label) {
  const court = new THREE.Group();
  court.position.set(x, 0, z);
  court.rotation.y = rotation;
  addBox(court, 0, 0.1, 0, 34, 0.16, 23, materials.asphalt, false);
  addBox(court, 0, 0.19, -10.9, 34, 0.08, 1.2, materials.concrete, false);
  const stripe = materials.paint;
  for (let bay = 0; bay < 8; bay++) {
    const bx = -14.2 + bay * 4.05;
    addLine(court, bx, -5.1, 8.2, 0, stripe);
    addLine(court, bx, 5.1, 8.2, 0, stripe);
    addBox(court, bx, 0.22, 0, 0.1, 0.035, 9.8, stripe, false);
    addBox(court, bx + 1.95, 0.22, -5.1, 3.8, 0.035, 0.1, stripe, false);
    addBox(court, bx + 1.95, 0.22, 5.1, 3.8, 0.035, 0.1, stripe, false);
  }
  addBox(court, 0, 0.25, 10.9, 34, 0.22, 1.2, materials.concrete, false);
  const sign = makePlaneLabel(label, 'PUBLIC PARKING', 5.4, 1.5, '#e9c77d');
  sign.position.set(0, 3.2, -11.6);
  court.add(sign);
  for (const side of [-1, 1]) {
    addCylinder(court, side * 15.8, 1.3, -10.6, 0.09, 0.12, 2.6, materials.metal, 8);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), materials.lamp);
    lamp.position.set(side * 15.8, 2.68, -10.6);
    court.add(lamp);
  }
  scene.add(court);
  return court;
}

function buildDepot(scene, materials) {
  const depot = new THREE.Group();
  depot.position.set(-141, 0, -94);
  addBox(depot, 0, 0.1, 0, 40, 0.16, 28, materials.asphalt, false);
  addBox(depot, 0, 4.2, -9.5, 31, 0.55, 8, materials.roof);
  addBox(depot, 0, 4.5, -9.5, 30, 0.12, 7.5, materials.yellow);
  for (const x of [-14, -7, 0, 7, 14]) {
    addBox(depot, x, 2.1, -12.4, 0.24, 4.2, 0.24, materials.metal);
  }
  for (const x of [-14, 14]) {
    addBox(depot, x, 2.1, -6.4, 0.24, 4.2, 0.24, materials.metal);
  }
  const board = makePlaneLabel('CITY TRANSIT', 'DEPOT  •  SERVICE YARD', 8.2, 1.8, '#f1d28e');
  board.position.set(0, 4.1, -5.35);
  depot.add(board);
  for (let index = 0; index < 5; index++) {
    addBox(depot, -14 + index * 7, 0.19, 5.5, 0.12, 0.035, 12, materials.paint, false);
  }
  scene.add(depot);
  return depot;
}

function createRoute(definition) {
  const points = definition.points.map(point => new THREE.Vector3(point[0], 0, point[1]));
  const segments = [];
  let length = 0;
  for (let index = 0; index < points.length; index++) {
    const from = points[index];
    const to = points[(index + 1) % points.length];
    const segmentLength = from.distanceTo(to);
    segments.push({ from, to, start: length, length: segmentLength });
    length += segmentLength;
  }
  return { ...definition, points, segments, length };
}

function sampleRoute(route, progress) {
  const distance = ((progress % route.length) + route.length) % route.length;
  let segment = route.segments[route.segments.length - 1];
  for (const candidate of route.segments) {
    if (distance >= candidate.start && distance <= candidate.start + candidate.length) {
      segment = candidate;
      break;
    }
  }
  const alpha = segment.length > 0 ? (distance - segment.start) / segment.length : 0;
  const position = segment.from.clone().lerp(segment.to, alpha);
  const tangent = segment.to.clone().sub(segment.from).normalize();
  return { position, tangent, segment };
}

function routeStopProgress(route, stopIndex) {
  const point = route.points[stopIndex % route.points.length];
  let best = 0;
  let bestDistance = Infinity;
  for (const segment of route.segments) {
    const distance = point.distanceTo(segment.from);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = segment.start;
    }
  }
  return best;
}

function distanceAlongRoute(route, from, to) {
  let delta = to - from;
  if (delta < 0) delta += route.length;
  return delta;
}

function nearestStop(route, progress) {
  let selected = null;
  let selectedDistance = Infinity;
  route.stops.forEach((stop, index) => {
    const stopProgress = routeStopProgress(route, stop.pointIndex);
    const distance = distanceAlongRoute(route, progress, stopProgress);
    if (distance < selectedDistance) {
      selected = { ...stop, index, progress: stopProgress, distance };
      selectedDistance = distance;
    }
  });
  return selected;
}

function orientBus(bus, sample, dt) {
  const tangent = sample.tangent;
  const targetYaw = Math.atan2(-tangent.x, -tangent.z);
  const current = bus.group.rotation.y;
  bus.group.rotation.y = current + THREE.MathUtils.euclideanModulo(
    targetYaw - current + Math.PI, TAU
  ) - Math.PI;
  bus.group.position.x = sample.position.x;
  bus.group.position.z = sample.position.z;
  bus.group.position.y = Math.sin(bus.progress * 0.018) * 0.018;
  bus.wheels.forEach(wheel => {
    wheel.rotation.x += bus.speed * dt / 0.48;
  });
}

function makeStatusBoard(scene, materials) {
  const board = new THREE.Group();
  board.position.set(12, 0, -12);
  addBox(board, 0, 1.7, 0, 2.8, 3.4, 0.28, materials.dark);
  addBox(board, 0, 3.48, 0, 3.2, 0.18, 0.42, materials.yellow);
  const title = makePlaneLabel('CITY TRANSIT', 'ROUTES 04  •  08  •  12', 2.45, 1.5, '#f0d18a');
  title.position.set(0, 2.2, 0.17);
  board.add(title);
  scene.add(board);
  return board;
}

export function createTransitSystem({ scene }) {
  const root = new THREE.Group();
  root.name = 'Phase 11 city transportation';
  scene.add(root);

  const materials = {
    concrete: standard(0x858d8c, 0.9, 0.04),
    paving: standard(0xa8aaa0, 0.94, 0.01),
    dark: standard(0x1b272d, 0.62, 0.22),
    metal: standard(0x687a80, 0.34, 0.68),
    glass: new THREE.MeshStandardMaterial({
      color: 0x9fc0c6, roughness: 0.2, metalness: 0.24,
      transparent: true, opacity: 0.38
    }),
    asphalt: standard(0x343b40, 0.96, 0.02),
    paint: standard(0xe7e2ce, 0.88, 0.01),
    yellow: standard(0xd8ad59, 0.62, 0.12),
    roof: standard(0x435b63, 0.6, 0.2),
    lamp: new THREE.MeshStandardMaterial({
      color: 0xffe1a0, emissive: 0xffc56c, emissiveIntensity: 1.2
    })
  };

  const routeDefinitions = [
    {
      name: 'ROUTE 04',
      destination: 'DOWNTOWN',
      color: '#d6a84e',
      points: [[-141, 0], [-94, 0], [-47, 0], [0, 0], [47, 0], [94, 0], [141, 0], [141, 47], [94, 47], [47, 47], [0, 47], [-47, 47], [-94, 47], [-141, 47]],
      stops: [
        { pointIndex: 1, name: 'NORTH MARKET' },
        { pointIndex: 4, name: 'RIVERSIDE' },
        { pointIndex: 8, name: 'FOUNTAIN PLAZA' },
        { pointIndex: 12, name: 'GARDEN LINK' }
      ],
      livery: { body: 0x285c68, roof: 0xe2e0d3, lower: 0x1c343c }
    },
    {
      name: 'ROUTE 08',
      destination: 'RIVERSIDE',
      color: '#82b6a0',
      points: [[-94, -94], [-47, -94], [0, -94], [47, -94], [94, -94], [94, -47], [94, 0], [94, 47], [94, 94], [47, 94], [0, 94], [-47, 94], [-94, 94], [-94, 47], [-94, 0]],
      stops: [
        { pointIndex: 2, name: 'WEST EXCHANGE' },
        { pointIndex: 6, name: 'CITY MARKET' },
        { pointIndex: 9, name: 'RIVERSIDE GARDEN' },
        { pointIndex: 13, name: 'EAST WALK' }
      ],
      livery: { body: 0x587d67, roof: 0xe3dfcf, lower: 0x263d35 }
    },
    {
      name: 'ROUTE 12',
      destination: 'GARDEN',
      color: '#b58cbb',
      points: [[-188, 94], [-141, 94], [-94, 94], [-47, 94], [0, 94], [47, 94], [94, 94], [141, 94], [141, 47], [141, 0], [141, -47], [94, -47], [47, -47], [0, -47], [-47, -47], [-94, -47], [-141, -47]],
      stops: [
        { pointIndex: 2, name: 'WEST GATE' },
        { pointIndex: 5, name: 'CENTRAL GARDEN' },
        { pointIndex: 9, name: 'BUS EXCHANGE' },
        { pointIndex: 14, name: 'OLD TOWN' }
      ],
      livery: { body: 0x695b87, roof: 0xe6e0d5, lower: 0x302a40 }
    }
  ];

  const routes = routeDefinitions.map(createRoute);
  const stopGroups = [];
  const parkingCourts = [];
  const buses = [];
  const depot = buildDepot(root, materials);

  for (const route of routes) {
    route.stops.forEach((stop, index) => {
      const sample = sampleRoute(route, routeStopProgress(route, stop.pointIndex));
      const yaw = Math.atan2(-sample.tangent.x, -sample.tangent.z);
      const group = buildStop(root, {
        x: sample.position.x,
        z: sample.position.z,
        rotation: yaw,
        route: route.name,
        destination: stop.name,
        name: route.name + ' ' + stop.name
      }, materials);
      stopGroups.push(group);
    });
  }

  parkingCourts.push(buildParkingCourt(root, 188, 47, Math.PI / 2, materials, 'RIVER PARK'));
  parkingCourts.push(buildParkingCourt(root, -188, -47, 0, materials, 'MARKET PARK'));
  parkingCourts.push(buildParkingCourt(root, 47, 188, Math.PI / 2, materials, 'PLAZA PARK'));
  const statusBoard = makeStatusBoard(root, materials);

  const liveries = routes.map(route => route.livery);
  routes.forEach((route, routeIndex) => {
    const count = routeIndex === 0 ? 2 : 1;
    for (let index = 0; index < count; index++) {
      const bus = buildBus(liveries[routeIndex], route.name, route.destination);
      bus.route = route;
      bus.progress = route.length * (index / count + 0.12);
      bus.speed = 0;
      bus.targetSpeed = 7.8 + routeIndex * 0.6;
      bus.dwell = 0;
      bus.stopIndex = -1;
      bus.stopTarget = null;
      bus.phase = index * 2.2 + routeIndex;
      root.add(bus.group);
      buses.push(bus);
    }
  });

  const state = { elapsed: 0, disposed: false };
  const vector = new THREE.Vector3();

  function updateBus(bus, dt) {
    const route = bus.route;
    const next = nearestStop(route, bus.progress);
    const approach = next && next.distance < 18;
    const arriving = approach && next.distance < 2.2;
    if (arriving && bus.stopIndex !== next.index) {
      bus.stopIndex = next.index;
      bus.dwell = 4.5 + (bus.phase % 3) * 1.2;
      bus.stopTarget = next;
    }
    if (bus.dwell > 0) {
      bus.dwell = Math.max(0, bus.dwell - dt);
      bus.targetSpeed = 0;
    } else {
      bus.targetSpeed = approach ? Math.min(3.2, 2.4 + next.distance * 0.24) : 8.2;
      if (bus.stopTarget && bus.stopTarget.index === next.index && next.distance > 5) {
        bus.stopTarget = null;
      }
    }
    bus.speed = damp(bus.speed, bus.targetSpeed, bus.dwell > 0 ? 4.8 : 1.8, dt);
    if (bus.dwell <= 0) {
      bus.progress += bus.speed * dt;
      if (bus.progress >= route.length) bus.progress -= route.length;
    }
    const sample = sampleRoute(route, bus.progress);
    orientBus(bus, sample, dt);
    bus.group.position.y += Math.sin(state.elapsed * 2.2 + bus.phase) * 0.006;
    bus.lastPosition.copy(bus.group.position);
    bus.stopPhase += dt;
  }

  function update(dt, worldState = {}) {
    if (state.disposed) return;
    state.elapsed += dt;
    const hour = worldState.time ?? 12;
    const night = THREE.MathUtils.clamp((Math.cos((hour - 0.5) / 24 * TAU) + 0.12) * 1.2, 0, 1);
    const weather = worldState.weather ?? 'clear';
    const dimmer = weather === 'storm' ? 0.55 : weather === 'rain' ? 0.72 : 1;
    materials.lamp.emissiveIntensity = 0.22 + night * dimmer * 1.4;
    for (const bus of buses) {
      updateBus(bus, dt);
      const running = bus.speed > 0.4;
      bus.headlamps.forEach(lamp => {
        lamp.material.emissiveIntensity = night * dimmer * 1.7;
      });
      bus.tailLamps.forEach(lamp => {
        lamp.material.emissiveIntensity = bus.dwell > 0 ? 1.7 : 0.5;
      });
      bus.destinationBoard.rotation.y = Math.sin(state.elapsed * 0.8 + bus.phase) * 0.008;
      bus.group.visible = true;
      if (!running && bus.dwell > 0) {
        bus.group.position.y = Math.sin(state.elapsed * 1.8 + bus.phase) * 0.008;
      }
    }
    statusBoard.rotation.y = Math.sin(state.elapsed * 0.3) * 0.015;
  }

  function dispose() {
    if (state.disposed) return;
    state.disposed = true;
    scene.remove(root);
    const geometries = new Set();
    const ownedMaterials = new Set();
    const textures = new Set();
    root.traverse(object => {
      if (object.geometry) geometries.add(object.geometry);
      if (object.material) {
        const list = Array.isArray(object.material) ? object.material : [object.material];
        list.forEach(material => {
          ownedMaterials.add(material);
          if (material.map) textures.add(material.map);
        });
      }
      if (object.userData?.ownedTexture) textures.add(object.userData.ownedTexture);
    });
    geometries.forEach(geometry => geometry.dispose());
    textures.forEach(texture => texture.dispose());
    ownedMaterials.forEach(material => material.dispose());
  }

  return {
    update,
    dispose,
    getFleetCount: () => buses.length,
    getRouteCount: () => routes.length
  };
}
