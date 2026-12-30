import * as THREE from 'three';

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const randomBetween = (low, high) => low + Math.random() * (high - low);

function makeRingGeometry() {
  return new THREE.TorusGeometry(0.12, 0.012, 5, 18);
}

function createImpact(scene, geometry, index) {
  const material = new THREE.MeshBasicMaterial({
    color: index % 3 === 0 ? 0xc9e7f4 : 0x9fc8dc,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const ring = new THREE.Mesh(geometry, material);
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  ring.renderOrder = 3;
  scene.add(ring);
  return { ring, material, age: 1, duration: randomBetween(0.42, 0.78), active: false };
}

function resetImpact(impact, center, radius) {
  const angle = Math.random() * Math.PI * 2;
  const distance = Math.sqrt(Math.random()) * radius;
  impact.ring.position.set(
    center.x + Math.cos(angle) * distance,
    0.075 + Math.random() * 0.012,
    center.z + Math.sin(angle) * distance
  );
  impact.ring.scale.setScalar(0.15);
  impact.age = 0;
  impact.duration = randomBetween(0.38, 0.72);
  impact.active = true;
  impact.ring.visible = true;
  impact.material.opacity = 0.32;
}

function updateImpact(impact, dt) {
  if (!impact.active) return;
  impact.age += dt;
  const progress = clamp(impact.age / impact.duration, 0, 1);
  const expansion = progress * (0.75 + progress * 0.9);
  impact.ring.scale.setScalar(0.12 + expansion);
  impact.material.opacity = (1 - progress) * 0.28;
  if (progress >= 1) {
    impact.active = false;
    impact.ring.visible = false;
    impact.material.opacity = 0;
  }
}

function createDrop(scene, index) {
  const geometry = new THREE.SphereGeometry(0.025 + (index % 4) * 0.004, 6, 5);
  const material = new THREE.MeshBasicMaterial({
    color: 0xb9d9e8,
    transparent: true,
    opacity: 0,
    depthWrite: false
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.visible = false;
  scene.add(mesh);
  return { mesh, material, velocity: new THREE.Vector3(), age: 0, duration: 0.35, active: false };
}

function launchDrop(drop, center, radius, wind) {
  const angle = Math.random() * Math.PI * 2;
  const distance = Math.sqrt(Math.random()) * radius;
  drop.mesh.position.set(
    center.x + Math.cos(angle) * distance,
    0.1,
    center.z + Math.sin(angle) * distance
  );
  drop.velocity.set(wind * randomBetween(0.25, 0.65), randomBetween(1.5, 2.7), randomBetween(-0.5, 0.5));
  drop.age = 0;
  drop.duration = randomBetween(0.25, 0.42);
  drop.active = true;
  drop.mesh.visible = true;
  drop.material.opacity = 0.42;
  drop.mesh.scale.setScalar(randomBetween(0.7, 1.3));
}

function updateDrop(drop, dt) {
  if (!drop.active) return;
  drop.age += dt;
  drop.velocity.y -= 7.5 * dt;
  drop.mesh.position.addScaledVector(drop.velocity, dt);
  const progress = drop.age / drop.duration;
  drop.material.opacity = clamp(0.42 * (1 - progress), 0, 0.42);
  if (drop.age >= drop.duration || drop.mesh.position.y <= 0.08) {
    drop.active = false;
    drop.mesh.visible = false;
    drop.material.opacity = 0;
  }
}

function disposeImpact(impact) {
  impact.ring.parent?.remove(impact.ring);
  impact.material.dispose();
}

function disposeDrop(drop) {
  drop.mesh.parent?.remove(drop.mesh);
  drop.mesh.geometry.dispose();
  drop.material.dispose();
}

export function createRainImpacts({ scene }) {
  const ringGeometry = makeRingGeometry();
  const impacts = Array.from({ length: 42 }, (_, index) => createImpact(scene, ringGeometry, index));
  const drops = Array.from({ length: 26 }, (_, index) => createDrop(scene, index));
  const center = new THREE.Vector3();
  const state = {
    elapsed: 0,
    spawnClock: 0,
    dropClock: 0,
    active: false,
    disposed: false
  };

  function update(dt, environment, focus) {
    if (state.disposed) return;
    state.elapsed += dt;
    center.copy(focus);
    const weather = environment.weather ?? 'clear';
    const intensity = weather === 'storm' ? 1 : weather === 'rain' ? 0.72 : 0;
    const wind = weather === 'storm' ? 3.4 : weather === 'rain' ? 1.7 : 0;
    state.active = intensity > 0;
    state.spawnClock += dt;
    state.dropClock += dt;

    for (const impact of impacts) updateImpact(impact, dt);
    for (const drop of drops) updateDrop(drop, dt);

    if (!state.active) return;
    const impactInterval = weather === 'storm' ? 0.035 : 0.075;
    while (state.spawnClock >= impactInterval) {
      state.spawnClock -= impactInterval;
      const impact = impacts.find(item => !item.active);
      if (impact) resetImpact(impact, center, 34);
    }

    const dropInterval = weather === 'storm' ? 0.045 : 0.09;
    while (state.dropClock >= dropInterval) {
      state.dropClock -= dropInterval;
      const drop = drops.find(item => !item.active);
      if (drop) launchDrop(drop, center, 30, wind);
    }

    for (const impact of impacts) {
      if (impact.active) impact.material.opacity *= 0.985 + intensity * 0.01;
    }
  }

  function dispose() {
    if (state.disposed) return;
    state.disposed = true;
    for (const impact of impacts) disposeImpact(impact);
    for (const drop of drops) disposeDrop(drop);
    ringGeometry.dispose();
  }

  return { update, dispose };
}
