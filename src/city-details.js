import * as THREE from 'three';

const TAU = Math.PI * 2;
const mat = (color, roughness = 0.78, metalness = 0.08) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

function makeSignTexture(title, subtitle, accent = '#e8bd72') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 512, 192);
  gradient.addColorStop(0, '#172b35');
  gradient.addColorStop(1, '#304b54');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 192);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 12, 192);
  ctx.fillStyle = '#f3eee2';
  ctx.font = '700 48px Arial';
  ctx.fillText(title, 34, 88);
  ctx.fillStyle = accent;
  ctx.font = '600 21px Arial';
  ctx.fillText(subtitle, 36, 135);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createCityDetails({ scene }) {
  const root = new THREE.Group();
  root.name = 'Phase 09 city detail layer';
  scene.add(root);
  const shared = {
    concrete: mat(0x858d8d),
    dark: mat(0x1a252b, 0.62, 0.24),
    metal: mat(0x66757a, 0.34, 0.72),
    warmGlass: new THREE.MeshStandardMaterial({
      color: 0x9eb7b5, emissive: 0x253b3d, emissiveIntensity: 0.18,
      roughness: 0.22, metalness: 0.28, transparent: true, opacity: 0.78
    }),
    yellow: mat(0xe4b75e, 0.55, 0.18),
    white: mat(0xe5e3d8, 0.72, 0.05),
    red: mat(0x9d5145, 0.68, 0.08),
    green: mat(0x486c58, 0.75, 0.04)
  };
  const animatedLamps = [];
  const fountains = [];
  const disposable = [];
  const locations = [];

  function addBox(parent, x, y, z, w, h, d, material, cast = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    disposable.push(mesh);
    return mesh;
  }

  function addCylinder(parent, x, y, z, radiusTop, radiusBottom, height, material, segments = 10) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    disposable.push(mesh);
    return mesh;
  }

  function addCrosswalk(cx, cz) {
    const paint = new THREE.MeshStandardMaterial({ color: 0xe5e5dc, roughness: 0.9 });
    const stop = new THREE.MeshStandardMaterial({ color: 0xd7b76f, roughness: 0.9 });
    for (const side of [-1, 1]) {
      for (let stripe = -4; stripe <= 4; stripe++) {
        addBox(root, cx + stripe * 1.25, 0.145, cz + side * 7.1, 0.72, 0.035, 3.1, paint, false);
        addBox(root, cx + side * 7.1, 0.145, cz + stripe * 1.25, 3.1, 0.035, 0.72, paint, false);
      }
      addBox(root, cx, 0.15, cz + side * 10.2, 12.8, 0.035, 0.18, stop, false);
      addBox(root, cx + side * 10.2, 0.15, cz, 0.18, 0.035, 12.8, stop, false);
    }
  }

  for (const [x, z] of [[0, 0], [47, 0], [-47, 0], [0, 47], [47, 47], [-47, 47], [94, 0], [0, 94], [-94, 47]]) {
    addCrosswalk(x, z);
  }

  function addStreetLight(x, z, rotation = 0) {
    const pole = new THREE.Group();
    pole.position.set(x, 0, z);
    pole.rotation.y = rotation;
    addCylinder(pole, 0, 2.55, 0, 0.075, 0.11, 5.1, shared.dark, 8);
    const arm = addBox(pole, 0.48, 5.02, 0, 1.05, 0.09, 0.1, shared.dark, false);
    arm.rotation.z = -0.08;
    const fixture = addBox(pole, 0.96, 4.91, 0, 0.46, 0.16, 0.36, shared.metal, false);
    const glow = new THREE.MeshStandardMaterial({
      color: 0xffdca0, emissive: 0xffc56d, emissiveIntensity: 0.08,
      roughness: 0.32
    });
    addBox(pole, 0.96, 4.81, 0, 0.34, 0.045, 0.25, glow, false);
    const light = new THREE.PointLight(0xffd59a, 0, 15, 2);
    light.position.set(0.96, 4.65, 0);
    pole.add(light);
    animatedLamps.push({ light, glow, phase: (x + z) * 0.013 });
    root.add(pole);
  }

  for (let p = -188; p <= 188; p += 47) {
    addStreetLight(p + 8.9, 8.9, 0);
    addStreetLight(p - 8.9, -8.9, Math.PI);
    addStreetLight(8.9, p - 8.9, Math.PI / 2);
    addStreetLight(-8.9, p + 8.9, -Math.PI / 2);
  }

  function addBollard(x, z) {
    addCylinder(root, x, 0.52, z, 0.13, 0.16, 1.04, shared.dark, 8);
    addCylinder(root, x, 0.85, z, 0.135, 0.135, 0.16, shared.yellow, 8);
    addCylinder(root, x, 0.12, z, 0.28, 0.28, 0.12, shared.concrete, 10);
  }
  for (const [x, z] of [[-10, -10], [10, 10], [57, -10], [37, 10], [-57, 10], [-37, -10]]) {
    for (let i = 0; i < 4; i++) addBollard(x + i * 0.85, z);
  }

  function addStorefront(x, z, title, subtitle, accent, facing = 0) {
    const shop = new THREE.Group();
    shop.position.set(x, 0, z);
    shop.rotation.y = facing;
    const facade = mat(0x66777b, 0.76, 0.04);
    const awning = mat(0x3d6267, 0.62, 0.06);
    addBox(shop, 0, 1.65, 0, 8.8, 3.3, 0.72, facade);
    addBox(shop, 0, 3.38, 0, 9.15, 0.18, 1.02, shared.dark);
    addBox(shop, 0, 2.42, 0.39, 7.9, 1.42, 0.08, shared.warmGlass, false);
    addBox(shop, 0, 1.55, 0.46, 8.1, 0.13, 0.1, shared.dark, false);
    addBox(shop, -3.42, 2.42, 0.49, 0.12, 1.52, 0.12, shared.dark, false);
    addBox(shop, 3.42, 2.42, 0.49, 0.12, 1.52, 0.12, shared.dark, false);
    addBox(shop, 0, 3.72, 0.12, 9.5, 0.68, 0.95, awning);
    const signTexture = makeSignTexture(title, subtitle, accent);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.7, 1.18),
      new THREE.MeshBasicMaterial({ map: signTexture, side: THREE.DoubleSide }));
    sign.position.set(0, 3.72, 0.62);
    shop.add(sign);
    disposable.push(sign);
    const interiorFloor = addBox(shop, 0, 0.16, -0.32, 8.3, 0.18, 0.55, shared.concrete, false);
    addBox(shop, -2.35, 1.02, -0.24, 1.05, 1.55, 0.3, shared.green);
    addBox(shop, 2.35, 1.02, -0.24, 1.05, 1.55, 0.3, shared.red);
    addBox(shop, 0, 0.68, -0.25, 1.6, 0.9, 0.42, shared.yellow);
    addBox(shop, 0, 0.22, 0.56, 9.6, 0.22, 1.12, shared.concrete);
    root.add(shop);
    locations.push({ name: title, position: new THREE.Vector3(x, 0, z) });
    return shop;
  }

  // Small street-facing shop shells and visible interior silhouettes enrich the block edge.
  addStorefront(24, 10.2, 'CITY MARKET', 'LOCAL GOODS  •  OPEN DAILY', '#e8bd72', Math.PI);
  addStorefront(-71, 10.2, 'RIVER CAFE', 'COFFEE  •  BAKERY', '#a8d0c1', Math.PI);

  function addServiceStation(x, z) {
    const station = new THREE.Group();
    station.position.set(x, 0, z);
    addBox(station, 0, 3.45, 0, 12.5, 0.48, 8.2, shared.white);
    addBox(station, 0, 3.73, 0, 12.2, 0.1, 7.9, shared.red);
    for (const sx of [-5.3, 5.3]) {
      for (const sz of [-3.2, 3.2]) addCylinder(station, sx, 1.7, sz, 0.13, 0.16, 3.4, shared.dark, 8);
    }
    for (const px of [-2.7, 2.7]) {
      const pump = new THREE.Group();
      pump.position.set(px, 0, 0);
      addBox(pump, 0, 0.95, 0, 0.92, 1.8, 0.72, shared.white);
      addBox(pump, 0, 1.43, 0.38, 0.62, 0.36, 0.04, shared.dark, false);
      addBox(pump, 0, 0.45, 0.38, 0.5, 0.2, 0.04, shared.yellow, false);
      const hose = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.035, 7, 14, Math.PI * 1.5), shared.dark);
      hose.position.set(0.54, 0.92, 0.12);
      hose.rotation.y = Math.PI / 2;
      pump.add(hose);
      station.add(pump);
      disposable.push(hose);
    }
    const canopyTexture = makeSignTexture('CITY SERVICE', 'REST STOP  •  CITY DISTRICT', '#f0c778');
    const fascia = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 1.1),
      new THREE.MeshBasicMaterial({ map: canopyTexture, side: THREE.DoubleSide }));
    fascia.position.set(0, 3.45, 4.16);
    station.add(fascia);
    disposable.push(fascia);
    addBox(station, 0, 0.12, 0, 14.5, 0.18, 10.2, shared.concrete, false);
    root.add(station);
    locations.push({ name: 'CITY SERVICE STOP', position: new THREE.Vector3(x, 0, z) });
  }
  // A decorative service-stop landmark; it is scenery, not a fuel-use mechanic.
  addServiceStation(24, 55);


  function addFountain(x, z) {
    const plaza = new THREE.Group();
    plaza.position.set(x, 0, z);
    const stone = mat(0x788487, 0.72, 0.16);
    const water = new THREE.MeshStandardMaterial({
      color: 0x5b9eaa, roughness: 0.22, metalness: 0.32,
      transparent: true, opacity: 0.82, emissive: 0x12343a, emissiveIntensity: 0.22
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.5, 0.48, 32), stone);
    base.position.y = 0.24;
    plaza.add(base);
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 4.8, 0.18, 32), water);
    basin.position.y = 0.52;
    plaza.add(basin);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(5.05, 0.22, 10, 36), shared.white);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.62;
    plaza.add(rim);
    addCylinder(plaza, 0, 1.08, 0, 0.5, 0.78, 1.05, stone, 16);
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.12, 2.4, 10),
      new THREE.MeshBasicMaterial({ color: 0x9cdae2, transparent: true, opacity: 0.58 }));
    jet.position.y = 2.45;
    plaza.add(jet);
    const droplets = new THREE.Group();
    for (let i = 0; i < 10; i++) {
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.075, 7, 6),
        new THREE.MeshBasicMaterial({ color: 0xb4e4e9, transparent: true, opacity: 0.72 }));
      const angle = i / 10 * TAU;
      drop.position.set(Math.cos(angle) * 1.15, 1.7 + (i % 3) * 0.24, Math.sin(angle) * 1.15);
      droplets.add(drop);
    }
    plaza.add(droplets);
    addBox(plaza, -7.1, 0.48, -7.1, 2.6, 0.95, 0.32, shared.dark);
    addBox(plaza, 7.1, 0.48, 7.1, 2.6, 0.95, 0.32, shared.dark);
    root.add(plaza);
    fountains.push({ water, jet, droplets, phase: x * 0.02 });
    locations.push({ name: 'CENTRAL FOUNTAIN PLAZA', position: new THREE.Vector3(x, 0, z) });
  }

  function addBusStop(x, z, rotation = 0) {
    const stop = new THREE.Group();
    stop.position.set(x, 0, z);
    stop.rotation.y = rotation;
    const glass = new THREE.MeshStandardMaterial({
      color: 0x9cbec3, roughness: 0.2, metalness: 0.25, transparent: true, opacity: 0.38
    });
    addBox(stop, 0, 2.1, 0, 6.6, 0.22, 2.3, shared.dark);
    for (const sx of [-3, 3]) {
      addBox(stop, sx, 1.35, 0, 0.14, 2.7, 2.1, shared.metal);
      addBox(stop, sx, 1.35, -1.02, 0.14, 2.7, 0.08, glass, false);
    }
    addBox(stop, 0, 1.22, -0.98, 5.8, 0.12, 0.12, shared.metal);
    addBox(stop, 0, 0.62, 0.55, 4.5, 0.16, 0.62, shared.dark);
    addBox(stop, 0, 0.72, -1.22, 1.35, 1.7, 0.14, shared.green);
    const texture = makeSignTexture('CITY BUS', 'ROUTE 04  •  DOWNTOWN', '#f0d18a');
    const board = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.78),
      new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }));
    board.position.set(0, 2.45, 1.18);
    stop.add(board);
    disposable.push(board);
    root.add(stop);
    locations.push({ name: 'DOWNTOWN BUS STOP', position: new THREE.Vector3(x, 0, z) });
  }

  function addGarden(x, z) {
    const garden = new THREE.Group();
    garden.position.set(x, 0, z);
    const path = mat(0xb0aa98, 0.94, 0.01);
    const green = mat(0x365b43, 0.94, 0.01);
    addBox(garden, 0, 0.13, 0, 24, 0.18, 24, green, false);
    addBox(garden, 0, 0.24, 0, 3.1, 0.08, 24, path, false);
    addBox(garden, 0, 0.25, 0, 24, 0.08, 3.1, path, false);
    for (const [sx, sz] of [[-8,-8],[8,-8],[-8,8],[8,8]]) {
      addCylinder(garden, sx, 0.55, sz, 0.18, 0.24, 1.1, shared.dark, 8);
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.45, 1), green);
      crown.position.set(sx, 2.05, sz);
      crown.scale.y = 1.25;
      crown.castShadow = true;
      garden.add(crown);
    }
    addBox(garden, -5.5, 0.65, 0, 2.5, 0.18, 0.55, shared.yellow);
    addBox(garden, 5.5, 0.65, 0, 2.5, 0.18, 0.55, shared.yellow);
    root.add(garden);
    locations.push({ name: 'RIVERSIDE GARDEN', position: new THREE.Vector3(x, 0, z) });
  }

  addFountain(94, 47);
  addBusStop(141, 8.9, Math.PI);
  addGarden(-47, 94);

  function addRoadSign(x, z, text, rotation = 0) {
    const sign = new THREE.Group();
    sign.position.set(x, 0, z);
    sign.rotation.y = rotation;
    addCylinder(sign, 0, 1.55, 0, 0.055, 0.07, 3.1, shared.metal, 8);
    const board = addBox(sign, 0, 2.8, 0, 2.7, 0.82, 0.12, shared.green);
    board.rotation.y = 0;
    const texture = makeSignTexture(text, 'PRAMOD WORLD  •  DISTRICT', '#f2d58c');
    const label = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.72),
      new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }));
    label.position.set(0, 2.8, 0.071);
    sign.add(label);
    disposable.push(label);
    root.add(sign);
  }
  addRoadSign(13, -8.7, 'DOWNTOWN', 0);
  addRoadSign(60, 8.7, 'RIVERSIDE', Math.PI);

  const state = { elapsed: 0, disposed: false };
  function update(dt, worldState = {}) {
    if (state.disposed) return;
    state.elapsed += dt;
    const time = worldState.time ?? 12;
    const night = THREE.MathUtils.clamp((Math.cos((time - 0.5) / 24 * TAU) + 0.12) * 1.2, 0, 1);
    const weather = worldState.weather ?? 'clear';
    const dimmer = weather === 'storm' ? 0.48 : weather === 'rain' ? 0.68 : weather === 'mist' ? 0.78 : 1;
    for (const lamp of animatedLamps) {
      const flicker = 0.94 + Math.sin(state.elapsed * 2.1 + lamp.phase) * 0.025;
      lamp.light.intensity = night * dimmer * 1.65 * flicker;
      lamp.glow.emissiveIntensity = 0.08 + night * dimmer * 2.2 * flicker;
    }
    for (const fountain of fountains) {
      const pulse = 0.5 + 0.5 * Math.sin(state.elapsed * 2.8 + fountain.phase);
      fountain.jet.scale.y = 0.78 + pulse * 0.34;
      fountain.jet.material.opacity = 0.42 + pulse * 0.2;
      fountain.droplets.rotation.y += dt * 0.42;
      fountain.water.emissiveIntensity = 0.12 + night * 0.18;
    }
  }

  function dispose() {
    state.disposed = true;
    scene.remove(root);
    const geometries = new Set();
    const materials = new Set();
    root.traverse(object => {
      if (object.geometry) geometries.add(object.geometry);
      if (object.material) {
        for (const entry of (Array.isArray(object.material) ? object.material : [object.material])) materials.add(entry);
      }
    });
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) {
      if (material.map) material.map.dispose();
      material.dispose();
    }
  }

  function getLocations() {
    return locations.map(location => ({
      name: location.name,
      x: location.position.x,
      z: location.position.z
    }));
  }

  function getNearby(position, maxDistance = 7) {
    let nearest = null;
    let nearestDistance = maxDistance;
    for (const location of locations) {
      const distance = position.distanceTo(location.position);
      if (distance < nearestDistance) {
        nearest = location;
        nearestDistance = distance;
      }
    }
    return nearest;
  }

  return { update, dispose, getNearby, getLocations };
}
