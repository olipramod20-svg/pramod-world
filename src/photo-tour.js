import * as THREE from 'three';

const PHOTO_SPOTS = [
  { id: 'fountain', name: 'Fountain Plaza', x: 94, z: 47, tint: 0x5bc5d8, title: 'WATERLIGHT', subtitle: 'CENTRAL PLAZA • CITY SERIES', reward: 75 },
  { id: 'garden', name: 'Riverside Garden', x: -47, z: 94, tint: 0x8bc58b, title: 'GREEN HORIZON', subtitle: 'RIVERSIDE • CITY SERIES', reward: 75 },
  { id: 'market', name: 'Market Avenue', x: 0, z: -94, tint: 0xe2b36b, title: 'MARKET MORNING', subtitle: 'OLD TOWN • CITY SERIES', reward: 75 },
  { id: 'skyline', name: 'Skyline Lookout', x: 141, z: 0, tint: 0x9b9bd8, title: 'CITY ABOVE', subtitle: 'EAST DISTRICT • CITY SERIES', reward: 100 },
  { id: 'river', name: 'River Walk', x: -141, z: 47, tint: 0x78b8c5, title: 'QUIET CURRENT', subtitle: 'WEST BANK • CITY SERIES', reward: 100 },
  { id: 'station', name: 'Transit Exchange', x: 47, z: -47, tint: 0xd3a16b, title: 'CITY IN MOTION', subtitle: 'TRANSIT QUARTER • CITY SERIES', reward: 100 }
];

function makeMaterial(color, roughness = 0.62, metalness = 0.16) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function createTextTexture(title, subtitle, tint) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 768, 256);
  gradient.addColorStop(0, '#101d29');
  gradient.addColorStop(1, '#263c47');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 768, 256);
  ctx.fillStyle = '#' + tint.toString(16).padStart(6, '0');
  ctx.fillRect(0, 0, 14, 256);
  ctx.fillStyle = '#f5f2e9';
  ctx.font = '800 62px Arial';
  ctx.fillText(title, 42, 112, 680);
  ctx.fillStyle = '#c2cdd0';
  ctx.font = '500 26px Arial';
  ctx.fillText(subtitle, 44, 174, 680);
  ctx.fillStyle = '#d6b77f';
  ctx.font = '600 17px Arial';
  ctx.fillText('PRAMOD WORLD  /  PHOTO EXPEDITION', 44, 222);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makePanel(title, subtitle, tint) {
  const texture = createTextTexture(title, subtitle, tint);
  const material = new THREE.MeshBasicMaterial({
    map: texture, side: THREE.DoubleSide, toneMapped: false
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.14), material);
  mesh.userData.photoTexture = texture;
  return mesh;
}

function makeFrame(scene, spot, index) {
  const group = new THREE.Group();
  group.name = 'Photo expedition frame ' + spot.name;
  group.position.set(spot.x, 0, spot.z);
  const tint = makeMaterial(spot.tint, 0.32, 0.68);
  const dark = makeMaterial(0x17252d, 0.55, 0.35);
  const stone = makeMaterial(0x858d89, 0.9, 0.03);
  const gold = makeMaterial(0xd7b777, 0.35, 0.7);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.8, 0.3, 32), stone);
  base.position.y = 0.15;
  base.receiveShadow = true;
  group.add(base);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.05, 0.12, 12, 64),
    new THREE.MeshStandardMaterial({
      color: spot.tint, emissive: spot.tint, emissiveIntensity: 0.24,
      roughness: 0.3, metalness: 0.5
    })
  );
  ring.position.y = 2.2;
  ring.rotation.x = Math.PI / 2;
  group.add(ring);

  const left = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.3, 0.2), tint);
  left.position.set(-2.05, 2.15, 0);
  left.castShadow = true;
  group.add(left);
  const right = left.clone();
  right.position.x = 2.05;
  group.add(right);
  const top = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.18, 0.2), tint);
  top.position.set(0, 4.25, 0);
  top.castShadow = true;
  group.add(top);

  const sign = makePanel(spot.title, spot.subtitle, spot.tint);
  sign.position.set(0, 4.95, 0);
  group.add(sign);

  const cameraBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.32), dark);
  cameraBody.position.set(0, 1.1, 1.75);
  group.add(cameraBody);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 20), gold);
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, 1.1, 1.48);
  group.add(lens);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.6, 5.5, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: spot.tint, transparent: true, opacity: 0.075,
      depthWrite: false, side: THREE.DoubleSide
    })
  );
  beam.position.y = 2.8;
  group.add(beam);

  for (let p = 0; p < 4; p++) {
    const post = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), gold);
    const angle = p * Math.PI / 2;
    post.position.set(Math.cos(angle) * 2.45, 0.55, Math.sin(angle) * 2.45);
    group.add(post);
  }

  const marker = new THREE.Mesh(
    new THREE.TorusGeometry(2.7, 0.045, 6, 48),
    new THREE.MeshBasicMaterial({ color: spot.tint, transparent: true, opacity: 0.55 })
  );
  marker.rotation.x = -Math.PI / 2;
  marker.position.y = 0.34;
  group.add(marker);
  group.userData.photoSpot = spot;
  group.userData.phase = index * 0.72;
  scene.add(group);
  return group;
}

function saveImage(canvas, spot) {
  try {
    const link = document.createElement('a');
    link.download = 'pramod-world-' + spot.id + '.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
    return true;
  } catch (error) {
    console.warn('The browser could not export this photo.', error);
    return false;
  }
}

export function createPhotoTour({ scene, renderer, onToast }) {
  const root = new THREE.Group();
  root.name = 'Photo expedition landmarks';
  scene.add(root);
  const frames = PHOTO_SPOTS.map((spot, index) => {
    const frame = makeFrame(root, spot, index);
    return { spot, frame };
  });
  const captured = new Set();
  let elapsed = 0;
  let activeSpot = null;
  let disposed = false;
  const clock = new THREE.Clock();

  function restore(list) {
    if (!Array.isArray(list)) return;
    for (const id of list) {
      if (PHOTO_SPOTS.some(spot => spot.id === id)) captured.add(id);
    }
  }

  function getNearby(position, radius = 5.8) {
    let best = null;
    let bestDistance = radius;
    for (const item of frames) {
      const dx = position.x - item.spot.x;
      const dz = position.z - item.spot.z;
      const distance = Math.hypot(dx, dz);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = { ...item.spot, distance, captured: captured.has(item.spot.id) };
      }
    }
    activeSpot = best;
    return best;
  }

  function capture(position) {
    if (disposed) return { ok: false, reason: 'unavailable' };
    const spot = getNearby(position);
    if (!spot) return { ok: false, reason: 'not-nearby' };
    if (captured.has(spot.id)) {
      onToast('PHOTO ALREADY COLLECTED  ·  ' + spot.name.toUpperCase());
      return { ok: false, reason: 'already-captured', spot };
    }
    const exported = saveImage(renderer.domElement, spot);
    captured.add(spot.id);
    onToast(spot.name.toUpperCase() + '  ·  PHOTO SAVED  ·  +$' + spot.reward);
    return { ok: true, spot, reward: spot.reward, exported };
  }

  function update(dt) {
    if (disposed) return;
    elapsed += dt;
    for (const { spot, frame } of frames) {
      const phase = frame.userData.phase;
      const ring = frame.children[1];
      ring.rotation.z = Math.sin(elapsed * 0.65 + phase) * 0.08;
      ring.material.emissiveIntensity = captured.has(spot.id) ? 0.06 : 0.24 + Math.sin(elapsed * 1.8 + phase) * 0.1;
      frame.children[frame.children.length - 1].material.opacity =
        captured.has(spot.id) ? 0.16 : 0.4 + Math.sin(elapsed * 1.5 + phase) * 0.16;
      frame.position.y = Math.sin(elapsed * 0.8 + phase) * 0.025;
    }
  }

  function getProgress() {
    return {
      captured: [...captured],
      total: PHOTO_SPOTS.length,
      remaining: PHOTO_SPOTS.length - captured.size
    };
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    scene.remove(root);
    const geometries = new Set();
    const materials = new Set();
    const textures = new Set();
    root.traverse(object => {
      if (object.geometry) geometries.add(object.geometry);
      if (object.material) {
        const list = Array.isArray(object.material) ? object.material : [object.material];
        list.forEach(material => {
          materials.add(material);
          if (material.map) textures.add(material.map);
        });
      }
      if (object.userData.photoTexture) textures.add(object.userData.photoTexture);
    });
    geometries.forEach(item => item.dispose());
    textures.forEach(item => item.dispose());
    materials.forEach(item => item.dispose());
  }

  return { update, getNearby, capture, restore, getProgress, dispose };
}
