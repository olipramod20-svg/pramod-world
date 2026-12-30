import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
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

const material = (color, roughness = 0.8, metalness = 0.05) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), material(0x59656b));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const city = new THREE.Group();
scene.add(city);
const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
const roads = material(0x252c33);
const sidewalk = material(0x858b8b);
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
  if (event.code === 'Space' && grounded) {
    verticalVelocity = 7.2;
    grounded = false;
  }
  if (event.code === 'KeyE') interact();
});
document.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', () => keys.clear());

function collidesAt(x, z) {
  return colliders.some(box =>
    x + PLAYER_RADIUS > box.minX && x - PLAYER_RADIUS < box.maxX &&
    z + PLAYER_RADIUS > box.minZ && z - PLAYER_RADIUS < box.maxZ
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

function interact() {
  const distance = player.position.distanceTo(interactionPoint);
  if (distance < 3.4) {
    hasVisitedStand = true;
    objective.textContent = 'Street information point discovered. Keep exploring the downtown district.';
    showToast('LOCATION DISCOVERED  ·  DOWNTOWN INFO POINT');
  } else {
    showToast('NO INTERACTION NEARBY');
  }
}

function update(dt) {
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
    leftArm.lower.rotation.x = -0.12;
    rightArm.lower.rotation.x = -0.12;
    const bob = moving && grounded ? Math.abs(stride) * 0.045 : 0;
    torso.position.y = 1.38 + bob;
    head.position.y = 1.98 + bob;
  }

  if (mixer) {
    mixer.update(dt);
    chooseAction(moving ? (sprinting ? ['run', 'walk', 'idle'] : ['walk', 'run', 'idle']) : ['idle', 'walk']);
  }

  coords.textContent = 'X ' + Math.round(player.position.x) + '  ·  Z ' + Math.round(player.position.z);
  const distance = player.position.distanceTo(interactionPoint);
  document.querySelector('#interact-hint').classList.toggle('shown', distance < 3.4);

  lookDirection.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
  target.copy(player.position).add(new THREE.Vector3(0, 1.45, 0));
  cameraPosition.copy(target).addScaledVector(lookDirection, -7.5).add(new THREE.Vector3(0, 1.7, 0));
  camera.position.lerp(cameraPosition, 1 - Math.exp(-7 * dt));
  camera.lookAt(target.clone().addScaledVector(lookDirection, 3));

  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) toast.classList.remove('visible');
  }
}

function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.04);
  update(dt);
  renderer.render(scene, camera);
}
frame();

setTimeout(() => loading.classList.add('done'), 700);
window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
});
