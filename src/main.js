import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createWorldExperience } from './world-experience.js';
import { createWorldDetails } from './world-details.js';
import { createRainImpacts } from './rain-impacts.js';
import { createCharacterSystems, tuneRiggedCharacter } from './character-systems.js';
import { createCityDetails } from './city-details.js';
import { createTransitSystem } from './transit-system.js';
import { createPhotoTour } from './photo-tour.js';
import { createAchievementSystem } from './achievement-system.js';
import './styles/main.css';

const root = document.querySelector('#game-root');
const coords = document.querySelector('#coords');
const prompt = document.querySelector('#prompt');
const loading = document.querySelector('#loading');
const objective = document.querySelector('#objective-copy');
const toast = document.querySelector('#toast');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bb8cb);
scene.fog = new THREE.FogExp2(0x9bb8cb, 0.0025);

const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 900);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
root.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xd8eaff, 0x34404b, 2));
const sun = new THREE.DirectionalLight(0xffe5c2, 3);
sun.position.set(-90, 150, 70);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -120;
sun.shadow.camera.right = 120;
sun.shadow.camera.top = 120;
sun.shadow.camera.bottom = -120;
scene.add(sun);
const hemisphere = scene.children.find(item => item.isHemisphereLight);

const material = (color, roughness = 0.8, metalness = 0.05) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });
function makeSurfaceTexture(base, fleck, repeatX, repeatY, density = 1800) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < density; i++) {
    const alpha = 0.035 + Math.random() * 0.13;
    ctx.fillStyle = fleck;
    ctx.globalAlpha = alpha;
    const size = 1 + Math.random() * 3;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, size, size);
  }
  ctx.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const groundTexture = makeSurfaceTexture('#536158', '#a2a68a', 18, 18, 2600);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700),
  new THREE.MeshStandardMaterial({ color: 0x9aa08a, map: groundTexture, roughness: 1 }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const city = new THREE.Group();
scene.add(city);
const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
const roadTexture = makeSurfaceTexture('#252b31', '#a3a7a8', 12, 2.5, 3600);
const sidewalkTexture = makeSurfaceTexture('#858987', '#d4d0c4', 5, 5, 1900);
const grassTexture = makeSurfaceTexture('#405b3d', '#a0a36a', 4, 4, 2500);
const roads = new THREE.MeshStandardMaterial({ color: 0xc0c3c4, map: roadTexture, roughness: 0.96 });
const sidewalk = new THREE.MeshStandardMaterial({ color: 0xb6b6ad, map: sidewalkTexture, roughness: 1 });
const grassMaterial = new THREE.MeshStandardMaterial({ color: 0xa3b28a, map: grassTexture, roughness: 1 });
const lanePaint = material(0xd8d4bd);
const buildingMaterials = [0x697d89, 0x8a8b83, 0x596a75, 0x9a9589, 0x53616a, 0x777e83]
  .map(color => material(color, 0.72, 0.12));
const glass = material(0x30495a, 0.3, 0.5);
const colliders = [];

function boxAt(parent, x, y, z, sx, sy, sz, mat, shadow = true) {
  const mesh = new THREE.Mesh(boxGeometry, mat);
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

const block = 34;
const roadWidth = 13;
const step = 47;
for (let i = -7; i <= 7; i++) {
  const p = i * step;
  const horizontal = new THREE.Mesh(new THREE.BoxGeometry(700, 0.12, roadWidth), roads);
  horizontal.position.set(0, 0.06, p);
  city.add(horizontal);
  const vertical = new THREE.Mesh(new THREE.BoxGeometry(roadWidth, 0.12, 700), roads);
  vertical.position.set(p, 0.06, 0);
  city.add(vertical);

  for (let d = -325; d < 330; d += 13) {
    boxAt(city, d, 0.13, p, 5, 0.025, 0.15, lanePaint, false);
    boxAt(city, p, 0.13, d, 0.15, 0.025, 5, lanePaint, false);
  }
  for (const side of [-1, 1]) {
    boxAt(city, 0, 0.12, p + side * 8, 700, 0.22, 2.4, sidewalk, false);
    boxAt(city, p + side * 8, 0.12, 0, 2.4, 0.22, 700, sidewalk, false);
  }
}

let seed = 9173;
function random() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

for (let gx = -7; gx <= 7; gx++) {
  for (let gz = -7; gz <= 7; gz++) {
    const cx = gx * step;
    const cz = gz * step;
    const count = 2 + Math.floor(random() * 3);
    for (let n = 0; n < count; n++) {
      const width = 8 + random() * 12;
      const depth = 8 + random() * 12;
      const x = cx + (random() - 0.5) * (block - width - 3);
      const z = cz + (random() - 0.5) * (block - depth - 3);
      // Keep the player spawn and the first discovery point clear of buildings.
      if (Math.hypot(x, z) < 12 || Math.hypot(x - 9.4, z + 2.8) < 4.5) continue;
      const height = (2 + Math.floor(random() * 13)) * (2.8 + random() * 0.35);
      const building = new THREE.Group();
      building.position.set(x, 0, z);
      boxAt(building, 0, height / 2, 0, width, height, depth,
        buildingMaterials[Math.floor(random() * buildingMaterials.length)]);
      boxAt(building, 0, height + 0.3, 0, width * 0.94, 0.6, depth * 0.94, glass);
      if (width > 12 && height > 16) {
        for (let y = 3; y < height - 1; y += 3.1) {
          boxAt(building, 0, y, depth / 2 + 0.02, width * 0.88, 0.07, 0.04, glass, false);
        }
      }
      city.add(building);
      colliders.push({ minX: x - width / 2 - 0.8, maxX: x + width / 2 + 0.8,
        minZ: z - depth / 2 - 0.8, maxZ: z + depth / 2 + 0.8 });

      if (random() > 0.4) {
        for (const side of [-1, 1]) {
          const tree = new THREE.Group();
          tree.position.set(cx + side * 13, 0, cz + side * 13);
          const grassIsland = new THREE.Mesh(new THREE.CircleGeometry(2.35, 18), grassMaterial);
          grassIsland.rotation.x = -Math.PI / 2;
          grassIsland.position.y = 0.16;
          grassIsland.receiveShadow = true;
          tree.add(grassIsland);
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2, 7), material(0x594538));
          trunk.position.y = 1;
          tree.add(trunk);
          const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.35, 1), material(0x365744));
          crown.position.y = 2.8;
          crown.scale.y = 1.2;
          crown.castShadow = true;
          tree.add(crown);
          city.add(tree);
        }
      }
    }
  }
}

// A small street information stand gives the player a first interaction point.
const stand = new THREE.Group();
stand.position.set(9.4, 0, -2.8);
boxAt(stand, 0, 0.8, 0, 1.25, 1.6, 0.8, material(0x344b56));
boxAt(stand, 0, 1.42, 0.42, 1.08, 0.62, 0.06, material(0xd6b77f));
boxAt(stand, 0, 1.85, 0, 1.35, 0.12, 0.9, material(0x26333a));
scene.add(stand);
const interactionPoint = new THREE.Vector3(9.4, 0, -2.8);
function buildVehicle() {
  const car = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color: 0x173f52, metalness: 0.72, roughness: 0.27 });
  const trim = material(0x111820, 0.48, 0.35);
  const windowMat = new THREE.MeshStandardMaterial({ color: 0x172d3b, metalness: 0.55, roughness: 0.18 });
  const lamp = new THREE.MeshStandardMaterial({ color: 0xffe5a8, emissive: 0xffc56b, emissiveIntensity: 1.6 });
  const tailLamp = new THREE.MeshStandardMaterial({ color: 0x9c1d20, emissive: 0x7d1118, emissiveIntensity: 1.1 });
  const brakeLamp = new THREE.MeshStandardMaterial({ color: 0xff4545, emissive: 0xff1616, emissiveIntensity: 0.18 });
  boxAt(car, 0, 0.78, 0, 2.12, 0.78, 4.25, paint);
  boxAt(car, 0, 1.36, -0.22, 1.78, 0.78, 2.05, paint);
  boxAt(car, 0, 1.4, -0.22, 1.62, 0.56, 1.92, windowMat, false);
  boxAt(car, 0, 1.36, -1.29, 1.72, 0.68, 0.055, windowMat, false);
  boxAt(car, 0, 1.36, 0.84, 1.72, 0.68, 0.055, windowMat, false);
  boxAt(car, 0, 0.48, -2.13, 1.9, 0.25, 0.12, trim);
  boxAt(car, 0, 0.48, 2.13, 1.9, 0.25, 0.12, trim);
  boxAt(car, 0, 0.62, -2.17, 1.25, 0.24, 0.12, trim, false);
  boxAt(car, 0, 1.02, 2.17, 1.15, 0.08, 0.06, brakeLamp, false);
  boxAt(car, 0, 0.52, -2.19, 1.28, 0.18, 0.08, trim, false);
  const brakeLamps = [];
  for (const side of [-1, 1]) {
    boxAt(car, side * 0.76, 1.85, -0.2, 0.08, 0.08, 2.05, trim, false);
    boxAt(car, side * 0.78, 0.98, -2.16, 0.34, 0.23, 0.08, lamp, false);
    const rearLamp = boxAt(car, side * 0.78, 0.98, 2.16, 0.34, 0.23, 0.08, tailLamp, false);
    const brakeLens = boxAt(car, side * 0.78, 0.98, 2.205, 0.29, 0.13, 0.035, brakeLamp, false);
    brakeLamps.push(brakeLens);
    const mirror = boxAt(car, side * 1.03, 1.37, -0.78, 0.22, 0.16, 0.26, trim, false);
    mirror.rotation.z = side * -0.12;
  }
  const wheels = [];
  const wheelPivots = [];
  const frontWheels = [];
  for (const x of [-1.08, 1.08]) {
    for (const z of [-1.36, 1.36]) {
      const pivot = new THREE.Group();
      pivot.position.set(x, 0.43, z);
      car.add(pivot);
      wheelPivots.push({ pivot, front: z < 0, side: Math.sign(x) });
      const tyre = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.27, 20), trim);
      tyre.rotation.z = Math.PI / 2;
      tyre.castShadow = true;
      pivot.add(tyre);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.285, 16), material(0x9da8ad, 0.32, 0.8));
      hub.rotation.z = Math.PI / 2;
      pivot.add(hub);
      wheels.push(tyre, hub);
      if (z < 0) frontWheels.push(pivot);
    }
  }
  const headGlow = new THREE.PointLight(0xffd99a, 0.8, 13, 2);
  headGlow.position.set(0, 1.1, -2.4);
  car.add(headGlow);
  car.position.set(0, 0, 4.2);
  scene.add(car);
  return { group: car, paint, wheels, frontWheels, wheelPivots, brakeLamps,
    suspensionY: 0, suspensionVelocity: 0, bodyRoll: 0, bodyPitch: 0 };
}
const vehicle = buildVehicle();
const VEHICLE_PAINTS = {
  'deep-ocean': 0x173f52,
  'pearl-white': 0xe7e8e2,
  'sunset-orange': 0xc45c32,
  'forest-green': 0x42664f,
  graphite: 0x343b43,
  'royal-violet': 0x66527f
};
let selectedVehiclePaint = 'deep-ocean';


const trafficCars = [];
const trafficSignals = [];
const trafficBodyMaterials = [0xc44f3f, 0xd6b45c, 0x536f9a, 0x7c8588, 0x527c69]
  .map(color => material(color, 0.48, 0.42));
const trafficTyre = material(0x14191d, 0.86, 0.05);
const trafficGlass = material(0x1c303a, 0.25, 0.5);

function makeTrafficCar(colorIndex, axis, lane, direction, progress, speed) {
  const car = new THREE.Group();
  const paint = trafficBodyMaterials[colorIndex % trafficBodyMaterials.length];
  boxAt(car, 0, 0.62, 0, 1.72, 0.58, 3.45, paint);
  boxAt(car, 0, 1.08, -0.18, 1.48, 0.62, 1.72, paint);
  boxAt(car, 0, 1.12, -0.18, 1.34, 0.46, 1.57, trafficGlass, false);
  for (const side of [-1, 1]) {
    boxAt(car, side * 0.7, 0.82, -1.76, 0.2, 0.16, 0.06,
      new THREE.MeshStandardMaterial({ color: 0xffe5a8, emissive: 0xffc56b, emissiveIntensity: 0.65 }), false);
    boxAt(car, side * 0.7, 0.82, 1.76, 0.2, 0.16, 0.06,
      new THREE.MeshStandardMaterial({ color: 0x9c1d20, emissive: 0x641015, emissiveIntensity: 0.55 }), false);
  }
  const wheels = [];
  for (const x of [-0.88, 0.88]) {
    for (const z of [-1.08, 1.08]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.18, 12), trafficTyre);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, 0.36, z);
      car.add(wheel);
      wheels.push(wheel);
    }
  }
  car.rotation.y = axis === 'x'
    ? (direction > 0 ? -Math.PI / 2 : Math.PI / 2)
    : (direction > 0 ? Math.PI : 0);
  const state = { group: car, wheels, axis, lane, direction, progress, speed, currentSpeed: speed };
  placeTrafficCar(state);
  scene.add(car);
  trafficCars.push(state);
}

function placeTrafficCar(state) {
  if (state.axis === 'x') state.group.position.set(state.progress, 0, state.lane);
  else state.group.position.set(state.lane, 0, state.progress);
}

function createTrafficSignal(x, z) {
  const poleMat = material(0x333d43, 0.8, 0.25);
  const housingMat = material(0x182329, 0.7, 0.2);
  const redMat = new THREE.MeshStandardMaterial({ color: 0x55191b, emissive: 0x140000 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0x58451b, emissive: 0x120900 });
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x17482d, emissive: 0x001407 });
  const signal = new THREE.Group();
  signal.position.set(x, 0, z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 5.2, 8), poleMat);
  pole.position.y = 2.6;
  signal.add(pole);
  boxAt(signal, 0, 4.9, 0, 0.62, 1.72, 0.5, housingMat);
  const lamps = [];
  for (const [i, mat] of [[0, redMat], [1, yellowMat], [2, greenMat]]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), mat);
    lamp.position.set(0, 5.42 - i * 0.5, 0.27);
    signal.add(lamp);
    lamps.push(lamp);
  }
  scene.add(signal);
  trafficSignals.push({ lamps, redMat, yellowMat, greenMat, axis: Math.abs(x) >= Math.abs(z) ? 'z' : 'x' });
}

function createPedestrian(x, z, axis, direction, segmentStart, segmentEnd, pace, tint) {
  const person = new THREE.Group();
  const outfit = material(tint, 0.92, 0.02);
  const limb = material(0x303c43, 0.92, 0.02);
  const headMaterial = material(0x9c7358, 0.9, 0.01);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.52, 4, 8), outfit);
  torso.position.y = 1.12;
  person.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), headMaterial);
  head.position.y = 1.62;
  person.add(head);
  const legs = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.11, 0.79, 0);
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.42, 3, 7), limb);
    shin.position.y = -0.28;
    leg.add(shin);
    person.add(leg);
    legs.push(leg);
  }
  const arms = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.27, 1.43, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.34, 3, 7), outfit);
    upper.position.y = -0.19;
    arm.add(upper);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 7), headMaterial);
    hand.position.y = -0.43;
    arm.add(hand);
    person.add(arm);
    arms.push(arm);
  }
  person.position.set(x, 0, z);
  scene.add(person);
  return { group: person, torso, head, axis, direction, segmentStart, segmentEnd,
    progress: segmentStart + Math.random() * (segmentEnd - segmentStart), pace, legs, arms, phase: Math.random() * 6.28 };
}

const pedestrians = [];
for (let i = 0; i < 30; i++) {
  const roadIndex = Math.floor(random() * 11) - 5;
  const laneSide = random() > 0.5 ? 1 : -1;
  const axis = random() > 0.5 ? 'x' : 'z';
  const direction = random() > 0.5 ? 1 : -1;
  const blockIndex = Math.floor(random() * 12) - 6;
  const segmentStart = blockIndex * step - block / 2 + 2;
  const segmentEnd = segmentStart + block - 4;
  const offset = roadIndex * step + laneSide * 8.9;
  const tint = [0x394c5e, 0x765044, 0x536d55, 0x8a795e, 0x4b4c69][i % 5];
  const walker = axis === 'x'
    ? createPedestrian(segmentStart, offset, axis, direction, segmentStart, segmentEnd, 0.85 + random() * 0.55, tint)
    : createPedestrian(offset, segmentStart, axis, direction, segmentStart, segmentEnd, 0.85 + random() * 0.55, tint);
  pedestrians.push(walker);
}

for (const axis of ['x', 'z']) {
  for (let road = -3; road <= 3; road++) {
    for (const direction of [-1, 1]) {
      const lane = road * step + direction * 2.55;
      for (let n = 0; n < 2; n++) {
        const progress = -260 + n * 300 + random() * 55;
        makeTrafficCar(Math.floor(random() * 5), axis, lane, direction, progress, 7 + random() * 5);
      }
    }
  }
}

for (const [x, z] of [[-47, -47], [0, 0], [47, 47], [-94, 47], [94, -47]]) {
  createTrafficSignal(x + 8.8, z - 8.8);
}

let trafficClock = 0;
function updateCityLife(dt) {
  trafficClock += dt;
  const cycle = trafficClock % 24;
  const horizontalGreen = cycle < 10;
  const verticalGreen = cycle >= 12 && cycle < 22;
  for (const signal of trafficSignals) {
    const green = signal.axis === 'x' ? horizontalGreen : verticalGreen;
    const yellow = (cycle >= 10 && cycle < 12) || (cycle >= 22);
    signal.lamps[0].material = signal.redMat;
    signal.lamps[1].material = signal.yellowMat;
    signal.lamps[2].material = signal.greenMat;
    signal.redMat.emissiveIntensity = green || yellow ? 0.08 : 1.4;
    signal.yellowMat.emissiveIntensity = yellow ? 1.2 : 0.04;
    signal.greenMat.emissiveIntensity = green ? 1.25 : 0.04;
  }

  for (const car of trafficCars) {
    const nearest = Math.round(car.progress / step) * step;
    let distance = car.direction > 0 ? nearest - car.progress : car.progress - nearest;
    if (distance < -1) distance += step;
    const green = car.axis === 'x' ? horizontalGreen : verticalGreen;
    const shouldStop = !green && distance >= 0 && distance < 8;
    car.currentSpeed = THREE.MathUtils.damp(car.currentSpeed, shouldStop ? 0 : car.speed, shouldStop ? 5 : 1.8, dt);
    car.progress += car.currentSpeed * car.direction * dt;
    if (car.progress > 325) car.progress = -325;
    if (car.progress < -325) car.progress = 325;
    placeTrafficCar(car);
    for (const wheel of car.wheels) wheel.rotation.x += car.currentSpeed * dt / 0.32;
  }

  for (const walker of pedestrians) {
    walker.progress += walker.pace * walker.direction * dt;
    if (walker.progress > walker.segmentEnd) {
      walker.progress = walker.segmentEnd;
      walker.direction = -1;
    } else if (walker.progress < walker.segmentStart) {
      walker.progress = walker.segmentStart;
      walker.direction = 1;
    }
    if (walker.axis === 'x') walker.group.position.x = walker.progress;
    else walker.group.position.z = walker.progress;
    walker.group.rotation.y = walker.axis === 'x'
      ? (walker.direction > 0 ? -Math.PI / 2 : Math.PI / 2)
      : (walker.direction > 0 ? Math.PI : 0);
    const gaitPhase = trafficClock * 6 * walker.pace + walker.phase;
    const stride = Math.sin(gaitPhase) * 0.42;
    walker.legs[0].rotation.x = stride;
    walker.legs[1].rotation.x = -stride;
    walker.arms[0].rotation.x = -stride * 0.72 - 0.08;
    walker.arms[1].rotation.x = stride * 0.72 - 0.08;
    walker.arms[0].rotation.z = -0.06;
    walker.arms[1].rotation.z = 0.06;
    const bodyBob = Math.abs(Math.sin(gaitPhase * 2)) * 0.035;
    walker.torso.position.y = 1.12 + bodyBob;
    walker.head.position.y = 1.62 + bodyBob * 0.7;
  }
}

let driving = false;
let vehicleSpeed = 0;
let vehicleSteer = 0;
let dustClock = 0;
const dustCount = 100;
const dustPositions = new Float32Array(dustCount * 3);
const dustLife = new Float32Array(dustCount);
const dustVelocity = Array.from({ length: dustCount }, () => new THREE.Vector3());
for (let i = 0; i < dustCount; i++) dustPositions[i * 3 + 1] = -20;
const dustGeometry = new THREE.BufferGeometry();
dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
const dust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({
  color: 0xc9b18a, size: 0.22, transparent: true, opacity: 0.42, depthWrite: false, sizeAttenuation: true
}));
scene.add(dust);

function emitDust() {
  let index = -1;
  for (let i = 0; i < dustCount; i++) {
    if (dustLife[i] <= 0) { index = i; break; }
  }
  if (index < 0) return;
  const forward = new THREE.Vector3(-Math.sin(vehicle.group.rotation.y), 0, -Math.cos(vehicle.group.rotation.y));
  const rear = vehicle.group.position.clone().addScaledVector(forward, 2.15);
  rear.x += (Math.random() - 0.5) * 1.8;
  rear.z += (Math.random() - 0.5) * 1.8;
  dustPositions[index * 3] = rear.x;
  dustPositions[index * 3 + 1] = 0.22 + Math.random() * 0.28;
  dustPositions[index * 3 + 2] = rear.z;
  dustVelocity[index].set((Math.random() - 0.5) * 1.5, 0.45 + Math.random() * 0.7, (Math.random() - 0.5) * 1.5);
  dustLife[index] = 0.65 + Math.random() * 0.55;
  dustGeometry.attributes.position.needsUpdate = true;
}

function updateDust(dt) {
  for (let i = 0; i < dustCount; i++) {
    if (dustLife[i] <= 0) continue;
    dustLife[i] -= dt;
    dustPositions[i * 3] += dustVelocity[i].x * dt;
    dustPositions[i * 3 + 1] += dustVelocity[i].y * dt;
    dustPositions[i * 3 + 2] += dustVelocity[i].z * dt;
    dustVelocity[i].y += 0.15 * dt;
    if (dustLife[i] <= 0) dustPositions[i * 3 + 1] = -20;
  }
  dustGeometry.attributes.position.needsUpdate = true;
}

function toggleVehicle() {
  if (driving) {
    driving = false;
    player.visible = true;
    player.position.set(vehicle.group.position.x + 2.5, 0, vehicle.group.position.z + 0.5);
    if (collidesAt(player.position.x, player.position.z)) {
      player.position.set(vehicle.group.position.x - 2.5, 0, vehicle.group.position.z + 0.5);
    }
    vehicleSpeed = 0;
    showToast('EXITED VEHICLE');
    return;
  }
  if (player.position.distanceTo(vehicle.group.position) < 5.2) {
    driving = true;
    player.visible = false;
    vehicleSpeed = 0;
    showToast('VEHICLE READY  ·  DRIVE SAFE');
  } else {
    showToast('MOVE CLOSER TO THE CAR');
  }
}

function updateVehicle(dt) {
  const forwardInput = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0);
  const steerInput = (keys.has('KeyA') ? 1 : 0) - (keys.has('KeyD') ? 1 : 0);
  const boost = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const handbrake = keys.has('Space');
  const braking = forwardInput < 0 || handbrake;
  const maxSpeed = boost ? 38 : 29;
  if (forwardInput > 0) vehicleSpeed = Math.min(maxSpeed, vehicleSpeed + (boost ? 25 : 17) * dt);
  else if (forwardInput < 0) {
    if (vehicleSpeed > 1.2) vehicleSpeed = Math.max(0, vehicleSpeed - 31 * dt);
    else vehicleSpeed = Math.max(-10, vehicleSpeed - 11 * dt);
  } else {
    vehicleSpeed *= Math.exp(-(handbrake ? 5.5 : 0.75) * dt);
  }
  if (handbrake) vehicleSpeed *= Math.exp(-3.2 * dt);
  const speedRatio = THREE.MathUtils.clamp(Math.abs(vehicleSpeed) / 38, 0, 1);
  vehicleSteer = THREE.MathUtils.damp(vehicleSteer, steerInput, 7, dt);
  vehicle.group.rotation.y += vehicleSteer * speedRatio * 1.55 * dt * Math.sign(vehicleSpeed || 1);
  const lateralLoad = vehicleSteer * speedRatio * Math.sign(vehicleSpeed || 1);
  vehicle.bodyRoll = THREE.MathUtils.damp(vehicle.bodyRoll, -lateralLoad * 0.075, 5.5, dt);
  vehicle.bodyPitch = THREE.MathUtils.damp(vehicle.bodyPitch, braking ? 0.045 : forwardInput > 0 ? -0.018 : 0, 4.5, dt);
  const suspensionTarget = Math.sin(performance.now() * 0.006) * speedRatio * 0.018;
  vehicle.suspensionVelocity += (suspensionTarget - vehicle.suspensionY) * 34 * dt;
  vehicle.suspensionVelocity *= Math.exp(-7.5 * dt);
  vehicle.suspensionY += vehicle.suspensionVelocity * dt;
  vehicle.group.position.y = vehicle.suspensionY;
  vehicle.group.rotation.z = vehicle.bodyRoll;
  vehicle.group.rotation.x = vehicle.bodyPitch;
  for (const item of vehicle.wheelPivots) {
    const bump = Math.sin(performance.now() * 0.009 + item.side * 1.7 + (item.front ? 0 : 1.2))
      * speedRatio * 0.018;
    item.pivot.position.y = 0.43 + bump - vehicle.suspensionY * 0.45;
  }
  for (const lamp of vehicle.brakeLamps) {
    lamp.material.emissiveIntensity = THREE.MathUtils.damp(
      lamp.material.emissiveIntensity, braking ? 2.4 : 0.18, 12, dt);
  }
  const forward = new THREE.Vector3(-Math.sin(vehicle.group.rotation.y), 0, -Math.cos(vehicle.group.rotation.y));
  const nextX = THREE.MathUtils.clamp(vehicle.group.position.x + forward.x * vehicleSpeed * dt, -320, 320);
  const nextZ = THREE.MathUtils.clamp(vehicle.group.position.z + forward.z * vehicleSpeed * dt, -320, 320);
  if (collidesAt(nextX, nextZ, 1.55)) {
    vehicleSpeed *= -0.16;
  } else {
    vehicle.group.position.x = nextX;
    vehicle.group.position.z = nextZ;
  }
  for (const wheel of vehicle.wheels) wheel.rotation.x -= vehicleSpeed * dt / 0.43;
  for (const wheel of vehicle.frontWheels) {
    wheel.rotation.y = -vehicleSteer * 0.42;
  }
  if (Math.abs(vehicleSpeed) > 8) {
    dustClock += dt;
    if (dustClock > 0.045) { emitDust(); dustClock = 0; }
  }
  document.querySelector('#speed-value').textContent = String(Math.round(Math.abs(vehicleSpeed) * 3.6)).padStart(3, '0');
  document.querySelector('#vehicle-hud').classList.add('active');
}


// Player root remains separate from the visual model so movement and collisions stay predictable.
const player = new THREE.Group();
scene.add(player);

player.position.set(0, 0, 0);

const fallback = new THREE.Group();
player.add(fallback);
const jacket = material(0x263f50);
const pants = material(0x202c3b);
const skin = material(0xb78361);
const shoe = material(0x17212a);

function capsule(parent, radius, length, mat, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 5, 10), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

const torso = capsule(fallback, 0.36, 0.55, jacket, 0, 1.38, 0);
const neck = capsule(fallback, 0.11, 0.12, skin, 0, 1.83, 0);
const head = new THREE.Group();
head.position.set(0, 1.98, 0);
fallback.add(head);
const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 16), skin);
headMesh.scale.set(0.86, 1.08, 0.92);
headMesh.castShadow = true;
head.add(headMesh);
const hair = new THREE.Mesh(new THREE.SphereGeometry(0.275, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), material(0x292521));
hair.position.y = 0.055;
hair.castShadow = true;
head.add(hair);

function makeLimb(parent, x, y, upperLength, lowerLength, mat, foot = false) {
  const hip = new THREE.Group();
  hip.position.set(x, y, 0);
  parent.add(hip);
  capsule(hip, foot ? 0.12 : 0.13, upperLength, mat, 0, -upperLength * 0.32, 0);
  const knee = new THREE.Group();
  knee.position.y = -upperLength * 0.66;
  hip.add(knee);
  capsule(knee, foot ? 0.105 : 0.115, lowerLength, mat, 0, -lowerLength * 0.32, 0);
  if (foot) {
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.14, 0.38), shoe);
    boot.position.set(0, -lowerLength * 0.62, -0.11);
    boot.castShadow = true;
    knee.add(boot);
  }
  return { upper: hip, lower: knee };
}

const leftLeg = makeLimb(fallback, -0.18, 1.02, 0.48, 0.48, pants, true);
const rightLeg = makeLimb(fallback, 0.18, 1.02, 0.48, 0.48, pants, true);
const leftArm = makeLimb(fallback, -0.48, 1.66, 0.38, 0.34, jacket);
const rightArm = makeLimb(fallback, 0.48, 1.66, 0.38, 0.34, jacket);
const fallbackRig = [leftLeg, rightLeg, leftArm, rightArm];

let mixer = null;
let actions = {};
let activeAction = null;
let modelLoaded = false;
const loader = new GLTFLoader();
const characterModelUrl = 'https://threejs.org/examples/models/gltf/Soldier.glb';

function chooseAction(names) {
  const key = names.find(name => actions[name]);
  if (!key || actions[key] === activeAction) return;
  const next = actions[key];
  next.reset().fadeIn(0.22).play();
  if (activeAction) activeAction.fadeOut(0.22);
  activeAction = next;
}

loader.load(characterModelUrl, gltf => {
  const model = gltf.scene;
  const bounds = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  bounds.getSize(size);
  const scale = 2.12 / Math.max(size.y, 0.001);
  model.scale.setScalar(scale);
  model.position.y = -bounds.min.y * scale;
  model.rotation.y = Math.PI;
  model.traverse(node => {
    if (node.isMesh) {
      node.castShadow = true;
      node.receiveShadow = true;
    }
  });
  tuneRiggedCharacter(model);
  fallback.visible = false;
  player.add(model);
  mixer = new THREE.AnimationMixer(model);
  for (const clip of gltf.animations) {
    const name = clip.name.toLowerCase();
    if (name.includes('idle')) actions.idle = mixer.clipAction(clip);
    else if (name.includes('walk')) actions.walk = mixer.clipAction(clip);
    else if (name.includes('run')) actions.run = mixer.clipAction(clip);
  }
  modelLoaded = true;
  chooseAction(['idle', 'walk']);
}, undefined, error => {
  console.warn('External character model unavailable; using the built-in animated character.', error);
});

const keys = new Set();
let yaw = 0;
let pitch = -0.18;
let locked = false;
let verticalVelocity = 0;
let grounded = true;
let toastTimer = 0;
let hasVisitedStand = false;
const velocity = new THREE.Vector3();
const clock = new THREE.Clock();
const target = new THREE.Vector3();
const cameraPosition = new THREE.Vector3();
const lookDirection = new THREE.Vector3();
const PLAYER_RADIUS = 0.62;

renderer.domElement.addEventListener('click', () => renderer.domElement.requestPointerLock());
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === renderer.domElement;
  prompt.classList.toggle('hidden', locked);
});
document.addEventListener('mousemove', event => {
  if (!locked) return;
  yaw -= event.movementX * 0.0022;
  pitch = THREE.MathUtils.clamp(pitch - event.movementY * 0.0018, -0.65, 0.22);
});
document.addEventListener('keydown', event => {
  keys.add(event.code);
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
  if (event.code === 'Space' && grounded && !driving) {
    verticalVelocity = 7.2;
    grounded = false;
  }
  if (event.code === 'KeyE') interact();
  if (event.code === 'KeyF' && !driving) {
    const result = photoTour.capture(player.position);
    if (result.ok) {
      money += result.reward;
      achievementSystem.evaluate({ discoveries: discovered.length, photos: photoTour.getProgress().captured.length, photoTotal: photoTour.getProgress().total, missionComplete: missionStage > missionStops.length });
      updateMissionHud();
      saveProgress();
    }
  }
});
document.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', () => keys.clear());

function collidesAt(x, z, radius = PLAYER_RADIUS) {
  return colliders.some(box =>
    x + radius > box.minX && x - radius < box.maxX &&
    z + radius > box.minZ && z - radius < box.maxZ
  );
}

function moveWithCollision(dx, dz) {
  const nextX = THREE.MathUtils.clamp(player.position.x + dx, -320, 320);
  if (!collidesAt(nextX, player.position.z)) player.position.x = nextX;
  const nextZ = THREE.MathUtils.clamp(player.position.z + dz, -320, 320);
  if (!collidesAt(player.position.x, nextZ)) player.position.z = nextZ;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  toastTimer = 2.8;
}

const worldExperience = createWorldExperience({
  scene,
  renderer,
  sun,
  hemisphere,
  player,
  vehicle,
  toast: showToast
});
const worldDetails = createWorldDetails({ scene, player, vehicle });
const rainImpacts = createRainImpacts({ scene });
const characterSystems = createCharacterSystems({ scene });
const cityDetails = createCityDetails({ scene });
const transitSystem = createTransitSystem({ scene });
const photoTour = createPhotoTour({ scene, renderer, onToast: showToast });
const achievementSystem = createAchievementSystem({
  onToast: showToast,
  onReward: amount => {
    money += amount;
    updateMissionHud();
    saveProgress();
  }
});



const missionStops = [
  { name: 'RIVERSIDE PROMENADE', x: 47, z: 0, detail: 'Visit the riverside promenade.' },
  { name: 'CENTRAL PLAZA', x: 94, z: 47, detail: 'Find the central plaza.' },
  { name: 'GARDEN DISTRICT', x: -47, z: 94, detail: 'Finish at the garden district.' }
];
const missionMarkers = missionStops.map((stop, index) => {
  const group = new THREE.Group();
  group.position.set(stop.x, 0.18, stop.z);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.13, 8, 28),
    new THREE.MeshStandardMaterial({ color: 0xe9c477, emissive: 0x80501b, emissiveIntensity: 0.7 }));
  ring.rotation.x = -Math.PI / 2;
  group.add(ring);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.16, 3.8, 8, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xe9c477, transparent: true, opacity: 0.24 }));
  beam.position.y = 2;
  group.add(beam);
  group.visible = false;
  scene.add(group);
  return group;
});
const discoverySpots = [
  { name: 'DOWNTOWN INFO POINT', x: 9.4, z: -2.8 },
  ...missionStops,
  ...cityDetails.getLocations()
];
let missionStage = 0;
let money = 0;
let discovered = [];
let savedAt = 0;
try {
  const save = JSON.parse(localStorage.getItem('pramod-world-save-v1') || 'null');
  if (save && typeof save === 'object') {
    missionStage = THREE.MathUtils.clamp(Number(save.missionStage) || 0, 0, missionStops.length + 1);
    money = Math.max(0, Number(save.money) || 0);
    selectedVehiclePaint = Object.prototype.hasOwnProperty.call(VEHICLE_PAINTS, save.vehiclePaint)
      ? save.vehiclePaint : 'deep-ocean';
    vehicle.paint.color.setHex(VEHICLE_PAINTS[selectedVehiclePaint]);
    discovered = Array.isArray(save.discovered)
      ? save.discovered.filter(name => discoverySpots.some(spot => spot.name === name)) : [];
    photoTour.restore(save.photos);
    achievementSystem.restore(save.achievements);
    if (save.player && Number.isFinite(save.player.x) && Number.isFinite(save.player.z)) {
      player.position.set(THREE.MathUtils.clamp(save.player.x, -320, 320), 0,
        THREE.MathUtils.clamp(save.player.z, -320, 320));
      if (collidesAt(player.position.x, player.position.z)) player.position.set(0, 0, 0);
    }
  }
} catch (error) {
  console.warn('Save data could not be loaded; starting a fresh city visit.', error);
}
const missionTitle = document.querySelector('#mission-title');
const missionCopy = document.querySelector('#objective-copy');
const missionProgress = document.querySelector('#mission-progress');
const moneyHud = document.querySelector('#money-value');
const mapCanvas = document.querySelector('#mini-map');
const mapContext = mapCanvas.getContext('2d');
function saveProgress() {
  try {
    localStorage.setItem('pramod-world-save-v1', JSON.stringify({
      missionStage, money, discovered, vehiclePaint: selectedVehiclePaint, photos: photoTour.getProgress().captured, achievements: achievementSystem.getProgress().unlocked, player: { x: player.position.x, z: player.position.z }
    }));
  } catch (error) {
    console.warn('Progress could not be saved in this browser.', error);
  }
}
function updateMissionHud() {
  moneyHud.textContent = String(money).padStart(4, '0');
  const active = missionStage > 0 && missionStage <= missionStops.length;
  if (missionStage === 0) {
    missionTitle.textContent = 'City discovery tour';
    missionCopy.textContent = 'Visit the downtown information stand and press E to begin your first city tour.';
    missionProgress.textContent = 'MISSION AVAILABLE';
  } else if (active) {
    const stop = missionStops[missionStage - 1];
    missionTitle.textContent = 'City discovery tour';
    missionCopy.textContent = stop.detail + ' Reach the gold marker and press E.';
    missionProgress.textContent = 'STOP ' + missionStage + ' / ' + missionStops.length;
  } else {
    missionTitle.textContent = 'City discovery tour';
    missionCopy.textContent = 'Tour complete! Explore the city and discover the remaining locations.';
    missionProgress.textContent = 'MISSION COMPLETE';
  }
  missionMarkers.forEach((marker, index) => { marker.visible = active && index === missionStage - 1; });
}
function discoverLocation(spot) {
  if (discovered.includes(spot.name)) return false;
  discovered.push(spot.name);
  money += 50;
  showToast('LOCATION DISCOVERED  ·  +$50');
  saveProgress();
  updateMissionHud();
  achievementSystem.evaluate({ discoveries: discovered.length, photos: photoTour.getProgress().captured.length, photoTotal: photoTour.getProgress().total, missionComplete: missionStage > missionStops.length });
  return true;
}
function updateMiniMap() {
  if (!mapContext) return;
  const ctx = mapContext, w = mapCanvas.width, h = mapCanvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(7,16,25,.88)';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(196,210,216,.16)';
  ctx.lineWidth = 1;
  for (let i = -3; i <= 3; i++) {
    const p = w / 2 + i * 14.1;
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(w, p); ctx.stroke();
  }
  const px = w / 2 + player.position.x * 0.30;
  const py = h / 2 + player.position.z * 0.30;
  ctx.fillStyle = '#d9bd84';
  for (const spot of discoverySpots) {
    const x = w / 2 + spot.x * 0.30, y = h / 2 + spot.z * 0.30;
    ctx.beginPath(); ctx.arc(x, y, discovered.includes(spot.name) ? 2 : 3, 0, Math.PI * 2); ctx.fill();
  }
  if (missionStage > 0 && missionStage <= missionStops.length) {
    const stop = missionStops[missionStage - 1];
    ctx.strokeStyle = '#f0c477'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(w / 2 + stop.x * 0.30, h / 2 + stop.z * 0.30, 5, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.save(); ctx.translate(px, py); ctx.rotate(-yaw);
  ctx.fillStyle = '#8de0b2'; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(4, 5); ctx.lineTo(0, 3); ctx.lineTo(-4, 5); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function interact() {
  if (driving) {
    toggleVehicle();
    return;
  }
  if (player.position.distanceTo(vehicle.group.position) < 5.2) {
    toggleVehicle();
    return;
  }
  const distance = player.position.distanceTo(interactionPoint);
  if (distance < 3.4) {
    hasVisitedStand = true;
    discoverLocation(discoverySpots[0]);
    if (missionStage === 0) {
      missionStage = 1;
      showToast('MISSION STARTED  ·  CITY DISCOVERY TOUR');
      updateMissionHud();
      saveProgress();
    } else {
      showToast('DOWNTOWN INFO POINT');
    }
    return;
  }
  if (missionStage > 0 && missionStage <= missionStops.length) {
    const stop = missionStops[missionStage - 1];
    if (player.position.distanceTo(new THREE.Vector3(stop.x, 0, stop.z)) < 5.2) {
      discoverLocation(stop);
      missionStage++;
      if (missionStage > missionStops.length) {
        money += 350;
        showToast('TOUR COMPLETE  ·  $350 BONUS');
      } else {
        showToast('CHECKPOINT COMPLETE');
      }
      updateMissionHud();
      saveProgress();
      return;
    }
  }
  const photoSpot = photoTour.getNearby(player.position);
  if (photoSpot) {
    showToast(photoSpot.captured ? 'PHOTO ALREADY COLLECTED  ·  ' + photoSpot.name.toUpperCase() : 'PHOTO SPOT  ·  PRESS F TO CAPTURE  ·  ' + photoSpot.name.toUpperCase());
    return;
  }
  const landmark = cityDetails.getNearby(player.position);
  if (landmark) {
    const firstVisit = discoverLocation(landmark);
    if (!firstVisit) showToast('LOCATION ALREADY DISCOVERED  ·  ' + landmark.name);
    return;
  }
  showToast('NO INTERACTION NEARBY');
}

function update(dt) {
  if (driving) {
    updateVehicle(dt);
    lookDirection.set(-Math.sin(vehicle.group.rotation.y) * Math.cos(-0.08), Math.sin(-0.08),
      -Math.cos(vehicle.group.rotation.y) * Math.cos(-0.08));
    target.copy(vehicle.group.position).add(new THREE.Vector3(0, 1.55, 0));
    cameraPosition.copy(target).addScaledVector(lookDirection, -10.5).add(new THREE.Vector3(0, 2.8, 0));
    camera.position.lerp(cameraPosition, 1 - Math.exp(-4.5 * dt));
    camera.lookAt(target.clone().addScaledVector(lookDirection, 5));
    coords.textContent = 'SPEED ' + Math.round(Math.abs(vehicleSpeed) * 3.6) + ' KM/H';
  } else {
  const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
  const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const wish = new THREE.Vector3();
  if (keys.has('KeyW')) wish.add(forward);
  if (keys.has('KeyS')) wish.sub(forward);
  if (keys.has('KeyD')) wish.add(right);
  if (keys.has('KeyA')) wish.sub(right);
  if (wish.lengthSq()) wish.normalize();

  const sprinting = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const speed = sprinting ? 12.5 : 6.8;
  const desired = wish.multiplyScalar(speed);
  velocity.x = THREE.MathUtils.damp(velocity.x, desired.x, 10, dt);
  velocity.z = THREE.MathUtils.damp(velocity.z, desired.z, 10, dt);
  moveWithCollision(velocity.x * dt, velocity.z * dt);

  verticalVelocity -= 19.5 * dt;
  player.position.y += verticalVelocity * dt;
  if (player.position.y <= 0) {
    player.position.y = 0;
    verticalVelocity = 0;
    grounded = true;
  }

  const moving = Math.hypot(velocity.x, velocity.z) > 0.55;
  if (Math.hypot(velocity.x, velocity.z) > 0.5) {
    player.rotation.y = Math.atan2(-velocity.x, -velocity.z);
  }

  const stride = moving ? Math.sin(performance.now() * (sprinting ? 0.015 : 0.011)) : 0;
  if (!modelLoaded) {
    leftLeg.upper.rotation.x = stride * 0.72;
    rightLeg.upper.rotation.x = -stride * 0.72;
    leftLeg.lower.rotation.x = Math.max(0, -stride) * 0.7;
    rightLeg.lower.rotation.x = Math.max(0, stride) * 0.7;
    leftArm.upper.rotation.x = -stride * 0.48;
    rightArm.upper.rotation.x = stride * 0.48;
    leftArm.lower.rotation.x = -0.12 + Math.max(0, stride) * 0.18;
    rightArm.lower.rotation.x = -0.12 + Math.max(0, -stride) * 0.18;
    const airborne = !grounded;
    const bob = moving && grounded ? Math.abs(stride) * 0.045 : 0;
    torso.position.y = 1.38 + bob + (airborne ? 0.035 : 0);
    head.position.y = 1.98 + bob * 0.8;
    if (airborne) {
      leftArm.upper.rotation.x = -0.72;
      rightArm.upper.rotation.x = -0.72;
      leftLeg.upper.rotation.x = 0.22;
      rightLeg.upper.rotation.x = -0.22;
      leftLeg.lower.rotation.x = 0.38;
      rightLeg.lower.rotation.x = 0.38;
    }
  }

  if (mixer) {
    mixer.update(dt);
    chooseAction(moving ? (sprinting ? ['run', 'walk', 'idle'] : ['walk', 'run', 'idle']) : ['idle', 'walk']);
    if (actions.walk) actions.walk.timeScale = THREE.MathUtils.damp(
      actions.walk.timeScale, sprinting ? 1.12 : 0.88, 5, dt);
    if (actions.run) actions.run.timeScale = THREE.MathUtils.damp(
      actions.run.timeScale, sprinting ? 1.08 : 0.92, 5, dt);
  }

  coords.textContent = 'X ' + Math.round(player.position.x) + '  ·  Z ' + Math.round(player.position.z);
  const distance = player.position.distanceTo(interactionPoint);
  const carNearby = player.position.distanceTo(vehicle.group.position) < 5.2;
  const nearbyLandmark = cityDetails.getNearby(player.position);
  document.querySelector('#interact-hint').classList.toggle('shown', !driving && (distance < 3.4 || carNearby || nearbyLandmark));
  document.querySelector('#interact-hint').innerHTML = carNearby && !driving
    ? 'PRESS <kbd>E</kbd> TO ENTER VEHICLE'
    : nearbyLandmark ? 'PRESS <kbd>E</kbd> TO EXPLORE ' + nearbyLandmark.name
      : 'PRESS <kbd>E</kbd> TO EXPLORE LOCATION';

  lookDirection.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
  target.copy(player.position).add(new THREE.Vector3(0, 1.45, 0));
  cameraPosition.copy(target).addScaledVector(lookDirection, -7.5).add(new THREE.Vector3(0, 1.7, 0));
  camera.position.lerp(cameraPosition, 1 - Math.exp(-7 * dt));
  camera.lookAt(target.clone().addScaledVector(lookDirection, 3));
  document.querySelector('#vehicle-hud').classList.remove('active');
  }
  updateDust(dt);
  updateCityLife(dt);
  worldExperience.update(dt);
  const environmentState = worldExperience.getState();
  worldDetails.update(dt, environmentState);
  rainImpacts.update(dt, environmentState, player.visible ? player.position : vehicle.group.position);
  characterSystems.update(dt, environmentState, player.position);
  cityDetails.update(dt, environmentState);
  transitSystem.update(dt, environmentState);
  photoTour.update(dt);
  achievementSystem.evaluate({
    discoveries: discovered.length,
    photos: photoTour.getProgress().captured.length,
    photoTotal: photoTour.getProgress().total,
    missionComplete: missionStage > missionStops.length,
    transitVisited: discovered.includes('Transit Exchange'),
    isNight: environmentState.time < 6 || environmentState.time > 19
  });
  worldClockElapsed += dt;
  if (worldClockElapsed >= 1) {
    worldClockElapsed = 0;
    const worldState = worldExperience.getState();
    const hour = Math.floor(worldState.time).toString().padStart(2, '0');
    const minute = Math.floor((worldState.time % 1) * 60).toString().padStart(2, '0');
    const phase = worldState.time >= 6 && worldState.time < 18 ? 'DAY' : 'NIGHT';
    worldClock.textContent = hour + ':' + minute + ' · ' + phase;
  }
  const mapPlayer = driving ? vehicle.group.position : player.position;
  if (driving) player.position.copy(mapPlayer);
  for (let i = 0; i < missionMarkers.length; i++) {
    const marker = missionMarkers[i];
    if (marker.visible) marker.position.y = 0.18 + Math.sin(performance.now() * 0.0025) * 0.22;
  }
  savedAt += dt;
  if (savedAt >= 8) { saveProgress(); savedAt = 0; }
  updateMiniMap();

  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) toast.classList.remove('visible');
  }
}

const weatherSelect = document.querySelector('#weather-select');
const vehiclePaintSelect = document.querySelector('#vehicle-paint-select');
vehiclePaintSelect.value = selectedVehiclePaint;
vehiclePaintSelect.addEventListener('change', () => {
  const paintId = vehiclePaintSelect.value;
  if (!Object.prototype.hasOwnProperty.call(VEHICLE_PAINTS, paintId)) return;
  selectedVehiclePaint = paintId;
  vehicle.paint.color.setHex(VEHICLE_PAINTS[paintId]);
  saveProgress();
  showToast('VEHICLE STYLE SAVED  ·  ' + vehiclePaintSelect.options[vehiclePaintSelect.selectedIndex].text.toUpperCase());
});
const qualitySelect = document.querySelector('#quality-select');
const audioToggle = document.querySelector('#audio-toggle');
const worldClock = document.querySelector('#world-clock');
let worldClockElapsed = 0;
weatherSelect.addEventListener('change', () => worldExperience.setWeather(weatherSelect.value));
qualitySelect.addEventListener('change', () => worldExperience.setQuality(qualitySelect.value));
audioToggle.addEventListener('click', () => {
  const enabled = audioToggle.dataset.enabled !== 'true';
  audioToggle.dataset.enabled = String(enabled);
  audioToggle.textContent = enabled ? 'AMBIENCE: ON' : 'AMBIENCE: OFF';
  worldExperience.enableAudio(enabled);
});

function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.04);
  update(dt);
  renderer.render(scene, camera);
}
frame();

updateMissionHud();
updateMiniMap();
setTimeout(() => loading.classList.add('done'), 700);
window.addEventListener('beforeunload', () => {
  characterSystems.dispose();
  cityDetails.dispose();
  transitSystem.dispose();
  photoTour.dispose();
  achievementSystem.dispose();
  rainImpacts.dispose();
  worldDetails.dispose();
  worldExperience.dispose();
});
window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
});
