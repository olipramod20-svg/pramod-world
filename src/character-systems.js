import * as THREE from 'three';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const lerp = (a, b, t) => a + (b - a) * t;

function tuneMaterial(material) {
  if (!material || !material.isMaterial) return;
  if ('roughness' in material) material.roughness = clamp(material.roughness ?? 0.7, 0.28, 0.94);
  if ('metalness' in material) material.metalness = clamp(material.metalness ?? 0, 0, 0.22);
  if ('envMapIntensity' in material) material.envMapIntensity = 0.85;
  material.needsUpdate = true;
}

export function tuneRiggedCharacter(root) {
  root.traverse(node => {
    if (!node.isMesh) return;
    node.castShadow = true;
    node.receiveShadow = true;
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    materials.forEach(tuneMaterial);
    if (node.isSkinnedMesh) {
      node.frustumCulled = false;
      node.skeleton?.computeBoneTexture?.();
    }
  });
  root.updateMatrixWorld(true);
}

function createClothGeometry(columns, rows, width, height) {
  const positions = new Float32Array((columns + 1) * (rows + 1) * 3);
  const indices = [];
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      const index = (row * (columns + 1) + column) * 3;
      positions[index] = width * column / columns;
      positions[index + 1] = height * (0.5 - row / rows);
      positions[index + 2] = 0;
      if (column < columns && row < rows) {
        const a = row * (columns + 1) + column;
        const b = a + 1;
        const c = a + columns + 1;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createFabricTexture(color) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 420; i++) {
    ctx.strokeStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.06)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    const x = Math.random() * 128;
    ctx.moveTo(x, 0);
    ctx.lineTo(x + Math.random() * 8 - 4, 128);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function createClothFlag(scene, position, color, phase) {
  const group = new THREE.Group();
  group.position.copy(position);
  const poleMaterial = new THREE.MeshStandardMaterial({ color: 0x4c5660, metalness: 0.78, roughness: 0.3 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 4.1, 10), poleMaterial);
  pole.position.y = 2.05;
  pole.castShadow = true;
  group.add(pole);

  const columns = 12;
  const rows = 8;
  const width = 1.75;
  const height = 1.12;
  const geometry = createClothGeometry(columns, rows, width, height);
  const texture = createFabricTexture(color);
  const fabric = new THREE.MeshStandardMaterial({
    map: texture,
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.02,
    side: THREE.DoubleSide
  });
  const mesh = new THREE.Mesh(geometry, fabric);
  mesh.position.set(0.07, 3.62, 0);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  scene.add(group);

  const points = [];
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      const x = width * column / columns;
      const y = height * (0.5 - row / rows);
      points.push({
        x, y, z: 0, oldX: x, oldY: y, oldZ: 0,
        pinned: column === 0,
        row, column
      });
    }
  }
  const constraints = [];
  const indexOf = (row, column) => row * (columns + 1) + column;
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      if (column < columns) constraints.push([indexOf(row, column), indexOf(row, column + 1), width / columns]);
      if (row < rows) constraints.push([indexOf(row, column), indexOf(row + 1, column), height / rows]);
      if (row < rows && column < columns) {
        constraints.push([indexOf(row, column), indexOf(row + 1, column + 1), Math.hypot(width / columns, height / rows)]);
      }
      if (column < columns - 1) constraints.push([indexOf(row, column), indexOf(row, column + 2), width * 2 / columns]);
    }
  }
  return { group, mesh, geometry, points, constraints, columns, rows, width, height, phase, time: 0, windBlend: 0, texture, poleMaterial };
}

function solveCloth(flag, dt, wind, gust) {
  const { points, columns, rows, constraints, width, height } = flag;
  const damping = 0.985;
  const step = Math.min(dt, 0.033);
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      const point = points[row * (columns + 1) + column];
      if (point.pinned) {
        point.x = 0;
        point.y = height * (0.5 - row / rows);
        point.z = 0;
        point.oldX = point.x;
        point.oldY = point.y;
        point.oldZ = point.z;
        continue;
      }
      const vx = (point.x - point.oldX) * damping;
      const vy = (point.y - point.oldY) * damping;
      const vz = (point.z - point.oldZ) * damping;
      point.oldX = point.x;
      point.oldY = point.y;
      point.oldZ = point.z;
      const wave = Math.sin(flag.time * 2.1 + row * 0.7 + column * 0.32 + flag.phase);
      const flutter = Math.sin(flag.time * 8.4 + row * 1.1 + flag.phase) * 0.16;
      point.x += vx + wind * gust * step * step * (0.24 + column / columns * 0.12);
      point.y += vy - 0.9 * step * step;
      point.z += vz + (wave * 0.55 + flutter) * step * step * (column / columns);
    }
  }

  for (let iteration = 0; iteration < 5; iteration++) {
    for (const [aIndex, bIndex, rest] of constraints) {
      const a = points[aIndex];
      const b = points[bIndex];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dz = b.z - a.z;
      const distance = Math.max(Math.hypot(dx, dy, dz), 0.0001);
      const correction = (distance - rest) / distance * 0.48;
      if (!a.pinned && !b.pinned) {
        a.x += dx * correction * 0.5;
        a.y += dy * correction * 0.5;
        a.z += dz * correction * 0.5;
        b.x -= dx * correction * 0.5;
        b.y -= dy * correction * 0.5;
        b.z -= dz * correction * 0.5;
      } else if (a.pinned && !b.pinned) {
        b.x -= dx * correction;
        b.y -= dy * correction;
        b.z -= dz * correction;
      } else if (!a.pinned && b.pinned) {
        a.x += dx * correction;
        a.y += dy * correction;
        a.z += dz * correction;
      }
    }
  }

  const attribute = flag.geometry.attributes.position;
  for (let index = 0; index < points.length; index++) {
    const point = points[index];
    attribute.setXYZ(index, point.x, point.y, point.z);
  }
  attribute.needsUpdate = true;
  flag.geometry.computeVertexNormals();
}

function makeStandard(color, roughness = 0.72, metalness = 0.08) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function addBench(parent, x, z, rotation = 0) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotation;
  const wood = makeStandard(0x806047, 0.78);
  const metal = makeStandard(0x303b43, 0.38, 0.72);
  for (let slat = 0; slat < 4; slat++) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.09, 0.16), wood);
    seat.position.set(0, 0.56, -0.22 + slat * 0.15);
    seat.castShadow = true;
    group.add(seat);
  }
  for (let slat = 0; slat < 3; slat++) {
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.13), wood);
    back.position.set(0, 0.83 + slat * 0.17, 0.34);
    back.rotation.x = -0.12;
    back.castShadow = true;
    group.add(back);
  }
  for (const side of [-0.72, 0.72]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.78), metal);
    leg.position.set(side, 0.28, 0.02);
    group.add(leg);
  }
  parent.add(group);
  return group;
}

function addPlanter(parent, x, z, scale = 1) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.scale.setScalar(scale);
  const stone = makeStandard(0x777f7d, 0.94);
  const soil = makeStandard(0x342d25, 1);
  const box = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 1.5), stone);
  box.position.y = 0.28;
  box.castShadow = true;
  group.add(box);
  const earth = new THREE.Mesh(new THREE.BoxGeometry(2.13, 0.08, 1.23), soil);
  earth.position.y = 0.58;
  group.add(earth);
  const leafMaterial = makeStandard(0x3c704b, 0.9);
  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2 + (i % 3) * 0.04, 1), leafMaterial);
    leaf.position.set((i - 3) * 0.24, 0.86 + (i % 2) * 0.12, Math.sin(i * 2.2) * 0.25);
    leaf.scale.set(0.8, 1.45, 0.8);
    group.add(leaf);
  }
  parent.add(group);
  return group;
}

function addStreetCanopy(parent, x, z, rotation = 0) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotation;
  const frame = makeStandard(0x344650, 0.34, 0.72);
  const fabric = makeStandard(0xc2a77e, 0.88);
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 2.55, 8), frame);
    post.position.set(side * 1.5, 1.27, 0);
    group.add(post);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.12, 2.1), fabric);
  roof.position.y = 2.55;
  roof.castShadow = true;
  group.add(roof);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.12, 0.16), makeStandard(0x8b5143, 0.8));
  trim.position.set(0, 2.46, 1.04);
  group.add(trim);
  parent.add(group);
  return group;
}

export function createCharacterSystems({ scene }) {
  const props = new THREE.Group();
  props.name = 'Procedural street furniture';
  scene.add(props);
  const benches = [
    addBench(props, 17, 16, Math.PI / 2),
    addBench(props, -17, 16, -Math.PI / 2),
    addBench(props, 17, -16, Math.PI / 2),
    addBench(props, -17, -16, -Math.PI / 2)
  ];
  const planters = [
    addPlanter(props, 21, 13, 0.9),
    addPlanter(props, -21, 13, 0.9),
    addPlanter(props, 21, -13, 0.9),
    addPlanter(props, -21, -13, 0.9)
  ];
  const canopies = [
    addStreetCanopy(props, 26, 18, Math.PI / 2),
    addStreetCanopy(props, -26, -18, -Math.PI / 2)
  ];
  const flags = [
    createClothFlag(scene, new THREE.Vector3(22, 0, 20), '#b84e42', 0.2),
    createClothFlag(scene, new THREE.Vector3(-22, 0, 20), '#397b9a', 1.7),
    createClothFlag(scene, new THREE.Vector3(22, 0, -20), '#c5a04c', 3.1),
    createClothFlag(scene, new THREE.Vector3(-22, 0, -20), '#566f9d', 4.5)
  ];
  const state = { time: 0, disposed: false, gust: 0 };
  const windTarget = new THREE.Vector3();

  function update(dt, environment = {}, focus = windTarget) {
    if (state.disposed) return;
    state.time += dt;
    const weather = environment.weather ?? 'clear';
    const wind = weather === 'storm' ? 4.2 : weather === 'rain' ? 2.4 : weather === 'cloudy' ? 1.1 : 0.55;
    const gustTarget = 0.72 + Math.sin(state.time * 0.37) * 0.18 + Math.sin(state.time * 1.13) * 0.1;
    state.gust = lerp(state.gust, gustTarget, 1 - Math.exp(-dt * 1.6));
    for (const flag of flags) {
      flag.time = state.time;
      flag.group.position.x = flag.group.position.x;
      solveCloth(flag, dt, wind, state.gust);
    }
    const focusPoint = focus || windTarget;
    for (const canopy of canopies) {
      canopy.rotation.z = Math.sin(state.time * 0.7 + canopy.position.x) * 0.003 * wind;
    }
    for (const planter of planters) {
      planter.children.forEach((child, index) => {
        if (index >= 2) child.rotation.z = Math.sin(state.time * 1.2 + index) * 0.035 * wind;
      });
    }
    void focusPoint;
  }

  function dispose() {
    if (state.disposed) return;
    state.disposed = true;
    scene.remove(props);
    for (const flag of flags) {
      scene.remove(flag.group);
      flag.geometry.dispose();
      flag.texture.dispose();
      flag.mesh.material.dispose();
      flag.poleMaterial.dispose();
    }
    props.traverse(node => {
      if (node.isMesh) {
        node.geometry.dispose();
        if (Array.isArray(node.material)) node.material.forEach(item => item.dispose());
        else node.material?.dispose();
      }
    });
  }

  return { update, dispose, flags, benches, planters, canopies };
}
