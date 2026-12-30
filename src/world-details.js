import * as THREE from 'three';

const TAU = Math.PI * 2;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const randomRange = (low, high) => low + Math.random() * (high - low);

function createGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(32, 32, 1, 32, 32, 31);
  gradient.addColorStop(0, 'rgba(255,255,230,1)');
  gradient.addColorStop(.2, 'rgba(255,232,165,.8)');
  gradient.addColorStop(.55, 'rgba(255,205,120,.22)');
  gradient.addColorStop(1, 'rgba(255,190,90,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createBirdShape(material) {
  const bird = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(.16, 8, 6), material);
  body.scale.set(1.4, .65, .7);
  bird.add(body);
  const wingGeometry = new THREE.BoxGeometry(.42, .035, .16);
  const left = new THREE.Mesh(wingGeometry, material);
  const right = new THREE.Mesh(wingGeometry, material);
  left.position.set(-.18, .04, 0);
  right.position.set(.18, .04, 0);
  bird.add(left, right);
  bird.userData.wings = [left, right];
  return bird;
}

function createBirdFlock(scene, count = 13) {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({
    color: 0x202b32,
    roughness: .88,
    side: THREE.DoubleSide
  });
  const birds = [];
  for (let index = 0; index < count; index++) {
    const bird = createBirdShape(material);
    bird.position.set(randomRange(-20, 20), randomRange(30, 55), randomRange(-20, 20));
    bird.userData.phase = Math.random() * TAU;
    bird.userData.radius = randomRange(12, 28);
    bird.userData.speed = randomRange(.16, .31);
    bird.userData.offset = randomRange(0, TAU);
    group.add(bird);
    birds.push(bird);
  }
  scene.add(group);
  return { group, birds };
}

function createFireflies(scene, count = 90) {
  const group = new THREE.Group();
  const texture = createGlowTexture();
  const fireflies = [];
  for (let index = 0; index < count; index++) {
    const material = new THREE.SpriteMaterial({
      map: texture,
      color: index % 4 === 0 ? 0x9de9c1 : 0xffd68c,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const sprite = new THREE.Sprite(material);
    const radius = randomRange(5, 36);
    sprite.position.set(randomRange(-radius, radius), randomRange(.7, 5.8), randomRange(-radius, radius));
    const size = randomRange(.55, 1.3);
    sprite.scale.set(size, size, 1);
    sprite.userData.origin = sprite.position.clone();
    sprite.userData.phase = Math.random() * TAU;
    sprite.userData.speed = randomRange(.45, 1.3);
    sprite.userData.radius = randomRange(.2, 1.5);
    group.add(sprite);
    fireflies.push(sprite);
  }
  scene.add(group);
  return { group, fireflies };
}

function createLeafSystem(scene, count = 120) {
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);
  const sizes = new Float32Array(count);
  for (let index = 0; index < count; index++) {
    positions[index * 3] = randomRange(-65, 65);
    positions[index * 3 + 1] = randomRange(2, 24);
    positions[index * 3 + 2] = randomRange(-65, 65);
    phases[index] = Math.random() * TAU;
    speeds[index] = randomRange(.7, 2.1);
    sizes[index] = randomRange(.65, 1.4);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  const material = new THREE.PointsMaterial({
    color: 0xb4a16a,
    size: .22,
    transparent: true,
    opacity: .5,
    depthWrite: false,
    sizeAttenuation: true
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);
  return { points, positions, phases, speeds, count };
}

function createPuddleSet(scene) {
  const group = new THREE.Group();
  const puddles = [];
  const locations = [
    [-6, -47], [6, -47], [-47, 6], [-47, -6],
    [41, 5], [53, -4], [-94, 8], [-88, -7],
    [8, 94], [-8, 94], [94, 40], [94, 54],
    [141, -47], [141, -53], [-141, 94], [-141, 100],
    [0, 141], [7, 141], [-188, 0], [-182, 0]
  ];
  for (let index = 0; index < locations.length; index++) {
    const [x, z] = locations[index];
    const width = randomRange(1.1, 3.2);
    const depth = randomRange(.7, 2.1);
    const material = new THREE.MeshStandardMaterial({
      color: 0x5f8290,
      metalness: .55,
      roughness: .12,
      transparent: true,
      opacity: .32,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(1, 24), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, .145 + index * .0002, z);
    mesh.scale.set(width, depth, 1);
    group.add(mesh);
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0xb9dce8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(.12, .18, 24), ringMaterial);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, .17 + index * .0002, z);
    group.add(ring);
    puddles.push({ mesh, ring, phase: Math.random() * TAU, rate: randomRange(.6, 1.4) });
  }
  scene.add(group);
  return { group, puddles };
}

function createAmbientRays(scene) {
  const group = new THREE.Group();
  const rays = [];
  for (let index = 0; index < 7; index++) {
    const geometry = new THREE.ConeGeometry(randomRange(7, 13), randomRange(90, 130), 12, 1, true);
    const material = new THREE.MeshBasicMaterial({
      color: 0xffd9a0,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const ray = new THREE.Mesh(geometry, material);
    ray.position.set(randomRange(-110, 110), 60, randomRange(-110, 110));
    ray.rotation.z = randomRange(-.35, .35);
    ray.rotation.x = randomRange(-.25, .25);
    group.add(ray);
    rays.push(ray);
  }
  scene.add(group);
  return { group, rays };
}

function createWindMarkers(scene) {
  const group = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({
    color: 0xc9d8d5,
    transparent: true,
    opacity: 0,
    depthWrite: false
  });
  const markers = [];
  for (let index = 0; index < 18; index++) {
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(randomRange(1.4, 3.5), randomRange(-.15, .15), 0)
    ]);
    const line = new THREE.Line(geometry, material.clone());
    line.position.set(randomRange(-40, 40), randomRange(1, 12), randomRange(-40, 40));
    line.userData.speed = randomRange(4, 10);
    line.userData.phase = Math.random() * TAU;
    group.add(line);
    markers.push(line);
  }
  scene.add(group);
  return { group, markers };
}

function createReflectionCards(scene) {
  const group = new THREE.Group();
  const cards = [];
  const positions = [
    [0, -47], [47, 0], [-47, 0], [0, 47], [94, 47], [-94, -47]
  ];
  for (const [x, z] of positions) {
    const material = new THREE.MeshBasicMaterial({
      color: 0x9cb9c9,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    const card = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 1.8), material);
    card.rotation.x = -Math.PI / 2;
    card.position.set(x, .151, z);
    group.add(card);
    cards.push(card);
  }
  scene.add(group);
  return { group, cards };
}

function updateBirds(flock, dt, center, dayAmount) {
  flock.group.position.set(center.x, 0, center.z);
  flock.group.visible = dayAmount > .12;
  for (const bird of flock.birds) {
    bird.userData.phase += dt * bird.userData.speed;
    const phase = bird.userData.phase + bird.userData.offset;
    bird.position.x = Math.cos(phase) * bird.userData.radius;
    bird.position.z = Math.sin(phase) * bird.userData.radius;
    bird.position.y = 34 + Math.sin(phase * 1.8) * 5 + bird.userData.offset;
    bird.rotation.y = -phase + Math.PI / 2;
    const flap = Math.sin(phase * 7) * .48;
    bird.userData.wings[0].rotation.z = flap;
    bird.userData.wings[1].rotation.z = -flap;
  }
}

function updateFireflies(system, dt, center, nightAmount) {
  system.group.position.set(center.x, 0, center.z);
  for (const sprite of system.fireflies) {
    sprite.userData.phase += dt * sprite.userData.speed;
    const phase = sprite.userData.phase;
    sprite.position.x = sprite.userData.origin.x + Math.sin(phase) * sprite.userData.radius;
    sprite.position.y = sprite.userData.origin.y + Math.sin(phase * 1.7) * .45;
    sprite.position.z = sprite.userData.origin.z + Math.cos(phase * .8) * sprite.userData.radius;
    const blink = .28 + (Math.sin(phase * 2.4) + 1) * .36;
    sprite.material.opacity = nightAmount * blink;
    const scale = .65 + blink * .5;
    sprite.scale.set(scale, scale, 1);
  }
}

function updateLeaves(system, dt, center, wind, weather) {
  const { positions, phases, speeds, count, points } = system;
  points.position.set(center.x, 0, center.z);
  points.visible = weather !== 'mist';
  const breeze = wind * (weather === 'storm' ? 2.2 : 1);
  for (let index = 0; index < count; index++) {
    const offset = index * 3;
    phases[index] += dt * speeds[index];
    positions[offset] += dt * breeze * (1.2 + Math.sin(phases[index]) * .4);
    positions[offset + 1] -= dt * speeds[index] * .38;
    positions[offset + 2] += Math.cos(phases[index] * .7) * dt * breeze * .28;
    if (positions[offset + 1] < .3) {
      positions[offset] = randomRange(-65, 65);
      positions[offset + 1] = randomRange(13, 26);
      positions[offset + 2] = randomRange(-65, 65);
    }
    if (positions[offset] > 70) positions[offset] = -70;
    if (positions[offset] < -70) positions[offset] = 70;
  }
  points.geometry.attributes.position.needsUpdate = true;
  points.material.opacity = weather === 'storm' ? .72 : .38;
}

function updatePuddles(system, dt, rainAmount) {
  for (const puddle of system.puddles) {
    puddle.phase += dt * puddle.rate;
    const pulse = (Math.sin(puddle.phase) + 1) * .5;
    puddle.mesh.material.opacity = .12 + rainAmount * .34;
    puddle.mesh.material.roughness = clamp(.34 - rainAmount * .22, .08, .34);
    puddle.ring.scale.setScalar(.65 + pulse * .95);
    puddle.ring.material.opacity = rainAmount * (.1 + pulse * .24);
  }
}

function updateRays(system, dt, sunHeight, weather) {
  const daylight = clamp((sunHeight + 20) / 150, 0, 1);
  const cloudCover = weather === 'storm' ? .94 : weather === 'rain' ? .78 : weather === 'cloudy' ? .6 : .12;
  for (const ray of system.rays) {
    ray.rotation.y += dt * .018;
    ray.material.opacity = daylight * (1 - cloudCover) * .035;
  }
}

function updateWindMarkers(system, dt, center, wind, weather) {
  const strength = weather === 'storm' ? wind * 1.8 : wind;
  for (const marker of system.markers) {
    marker.userData.phase += dt * marker.userData.speed;
    marker.position.x += dt * strength * marker.userData.speed;
    marker.material.opacity = clamp(strength * .035, 0, .18);
    marker.position.y += Math.sin(marker.userData.phase) * dt * .12;
    if (marker.position.x - center.x > 48) marker.position.x = center.x - 48;
  }
}

function updateReflections(system, dt, rainAmount, nightAmount) {
  for (let index = 0; index < system.cards.length; index++) {
    const card = system.cards[index];
    const shimmer = .65 + Math.sin(dt * 0 + index * 1.7 + performance.now() * .0007) * .2;
    card.material.opacity = rainAmount * (.025 + shimmer * .07) + nightAmount * rainAmount * .045;
  }
}

export function createWorldDetails({ scene, player, vehicle }) {
  const flock = createBirdFlock(scene);
  const fireflies = createFireflies(scene);
  const leaves = createLeafSystem(scene);
  const puddles = createPuddleSet(scene);
  const rays = createAmbientRays(scene);
  const windMarkers = createWindMarkers(scene);
  const reflections = createReflectionCards(scene);
  const state = { elapsed: 0, disposed: false };
  const center = new THREE.Vector3();

  function update(dt, worldState) {
    if (state.disposed) return;
    state.elapsed += dt;
    const position = player.visible ? player.position : vehicle.group.position;
    center.copy(position);
    const time = worldState.time ?? 12;
    const weather = worldState.weather ?? 'clear';
    const dayAmount = clamp(Math.sin(((time - 6) / 12) * Math.PI), 0, 1);
    const nightAmount = 1 - dayAmount;
    const rainAmount = weather === 'storm' ? 1 : weather === 'rain' ? .75 : 0;
    const wind = weather === 'storm' ? 3.4 : weather === 'rain' ? 1.8 : weather === 'cloudy' ? .8 : .35;
    updateBirds(flock, dt, center, dayAmount);
    updateFireflies(fireflies, dt, center, nightAmount);
    updateLeaves(leaves, dt, center, wind, weather);
    updatePuddles(puddles, dt, rainAmount);
    updateRays(rays, dt, Math.sin((time / 24) * TAU - Math.PI / 2) * 210, weather);
    updateWindMarkers(windMarkers, dt, center, wind, weather);
    updateReflections(reflections, dt, rainAmount, nightAmount);
    reflections.group.position.set(center.x, 0, center.z);
  }

  function dispose() {
    state.disposed = true;
    for (const object of [flock.group, fireflies.group, leaves.points, puddles.group, rays.group, windMarkers.group, reflections.group]) {
      scene.remove(object);
    }
    leaves.points.geometry.dispose();
    leaves.points.material.dispose();
    for (const bird of flock.birds) bird.traverse(item => {
      if (item.isMesh) item.geometry.dispose();
    });
    for (const sprite of fireflies.fireflies) sprite.material.dispose();
    for (const puddle of puddles.puddles) {
      puddle.mesh.geometry.dispose();
      puddle.mesh.material.dispose();
      puddle.ring.geometry.dispose();
      puddle.ring.material.dispose();
    }
    for (const ray of rays.rays) {
      ray.geometry.dispose();
      ray.material.dispose();
    }
    for (const marker of windMarkers.markers) {
      marker.geometry.dispose();
      marker.material.dispose();
    }
    for (const card of reflections.cards) {
      card.geometry.dispose();
      card.material.dispose();
    }
  }

  return { update, dispose };
}
