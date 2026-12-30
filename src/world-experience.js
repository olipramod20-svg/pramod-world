import * as THREE from 'three';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const smooth = (a, b, value) => {
  const t = clamp((value - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;

const PALETTES = {
  dawn: { sky: 0x9a9db4, fog: 0x777f91, ground: 0x59645f, sun: 0xffbd8a, hemi: 0x9aabc9 },
  day: { sky: 0x8fb9d4, fog: 0x9bb8cb, ground: 0x344a3d, sun: 0xffe5c2, hemi: 0xd8eaff },
  dusk: { sky: 0x8c6672, fog: 0x725b68, ground: 0x3e4143, sun: 0xff9a70, hemi: 0x9c829b },
  night: { sky: 0x101a30, fog: 0x172236, ground: 0x111b20, sun: 0x9bb6e5, hemi: 0x526581 }
};

const WEATHER = {
  clear: { rain: 0, cloud: 0.12, fog: 0.0025, wind: 0.35, exposure: 1.1 },
  cloudy: { rain: 0, cloud: 0.72, fog: 0.0031, wind: 0.8, exposure: 0.98 },
  rain: { rain: 1, cloud: 0.9, fog: 0.006, wind: 1.8, exposure: 0.82 },
  storm: { rain: 1.8, cloud: 1, fog: 0.008, wind: 3.4, exposure: 0.72 },
  mist: { rain: 0, cloud: 0.42, fog: 0.012, wind: 0.18, exposure: 0.88 }
};

function makeMaterial(color, options = {}) {
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, ...options });
}
function makeSpriteTexture(draw) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  draw(ctx, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
function cloudTexture() {
  return makeSpriteTexture((ctx, size) => {
    const gradient = ctx.createRadialGradient(64, 64, 4, 64, 64, 61);
    gradient.addColorStop(0, 'rgba(255,255,255,.8)');
    gradient.addColorStop(.45, 'rgba(240,245,255,.34)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  });
}
function starTexture() {
  return makeSpriteTexture((ctx, size) => {
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 60);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(.12, 'rgba(220,235,255,.9)');
    gradient.addColorStop(1, 'rgba(180,205,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  });
}
function createSkyDome(scene) {
  const geometry = new THREE.SphereGeometry(650, 32, 20);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      topColor: { value: new THREE.Color(0x4e78a0) },
      horizonColor: { value: new THREE.Color(0xb8c9d5) },
      bottomColor: { value: new THREE.Color(0x536158) },
      offset: { value: 30 },
      exponent: { value: 0.72 }
    },
    vertexShader: `varying vec3 vWorldPosition;
      void main(){ vec4 worldPosition=modelMatrix*vec4(position,1.0);
      vWorldPosition=worldPosition.xyz; gl_Position=projectionMatrix*viewMatrix*worldPosition; }`,
    fragmentShader: `uniform vec3 topColor; uniform vec3 horizonColor; uniform vec3 bottomColor;
      uniform float offset; uniform float exponent; varying vec3 vWorldPosition;
      void main(){ float h=normalize(vWorldPosition+vec3(0.0,offset,0.0)).y;
      float upper=pow(max(h,0.0),exponent); float lower=pow(max(-h,0.0),0.8);
      vec3 color=mix(horizonColor,topColor,upper); color=mix(color,bottomColor,lower*0.55);
      gl_FragColor=vec4(color,1.0); }`
  });
  const dome = new THREE.Mesh(geometry, material);
  dome.frustumCulled = false;
  scene.add(dome);
  return dome;
}
function createSun(scene) {
  const group = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), makeMaterial(0xffe5b0));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: cloudTexture(), color: 0xffd49a, transparent: true, opacity: 0.5, depthWrite: false
  }));
  halo.scale.set(78, 78, 1);
  group.add(halo, disc);
  scene.add(group);
  return { group, disc, halo };
}
function createMoon(scene) {
  const group = new THREE.Group();
  const moon = new THREE.Mesh(new THREE.SphereGeometry(7, 20, 14), makeMaterial(0xd8e4ff));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: cloudTexture(), color: 0x9dbaff, transparent: true, opacity: 0.34, depthWrite: false
  }));
  glow.scale.set(55, 55, 1);
  group.add(glow, moon);
  scene.add(group);
  return group;
}
function createStars(scene, count = 700) {
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * TAU;
    const height = Math.random() * 0.92 + 0.08;
    const radius = 440 + Math.random() * 130;
    positions[i * 3] = Math.cos(angle) * radius * Math.sqrt(1 - height * height);
    positions[i * 3 + 1] = height * radius;
    positions[i * 3 + 2] = Math.sin(angle) * radius * Math.sqrt(1 - height * height);
    sizes[i] = 0.7 + Math.random() * 1.8;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({
    color: 0xdce8ff, size: 1.5, transparent: true, opacity: 0, sizeAttenuation: false
  }));
  scene.add(points);
  return points;
}
function createCloudLayer(scene, count = 36) {
  const group = new THREE.Group();
  const texture = cloudTexture();
  for (let i = 0; i < count; i++) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: texture, color: 0xe8eff5, transparent: true,
      opacity: 0.12 + Math.random() * 0.16, depthWrite: false
    }));
    sprite.position.set((Math.random() - .5) * 580, 95 + Math.random() * 48, (Math.random() - .5) * 580);
    const scale = 38 + Math.random() * 65;
    sprite.scale.set(scale * 1.8, scale, 1);
    sprite.userData.drift = 0.8 + Math.random() * 1.7;
    group.add(sprite);
  }
  scene.add(group);
  return group;
}
function createRain(scene, count = 1500) {
  const positions = new Float32Array(count * 3);
  const velocities = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - .5) * 190;
    positions[i * 3 + 1] = Math.random() * 100;
    positions[i * 3 + 2] = (Math.random() - .5) * 190;
    velocities[i] = 24 + Math.random() * 28;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({
    color: 0xb7d4e8, size: 0.16, transparent: true, opacity: 0, depthWrite: false
  }));
  points.frustumCulled = false;
  scene.add(points);
  return { points, positions, velocities, count };
}
function createMist(scene, count = 180) {
  const group = new THREE.Group();
  const texture = cloudTexture();
  for (let i = 0; i < count; i++) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: texture, color: 0xc5d1d6, transparent: true,
      opacity: 0, depthWrite: false
    }));
    sprite.position.set((Math.random() - .5) * 240, 1 + Math.random() * 7, (Math.random() - .5) * 240);
    const scale = 7 + Math.random() * 18;
    sprite.scale.set(scale * 2, scale, 1);
    sprite.userData.phase = Math.random() * TAU;
    sprite.userData.speed = 0.15 + Math.random() * 0.3;
    group.add(sprite);
  }
  scene.add(group);
  return group;
}
function createLightning(scene) {
  const light = new THREE.PointLight(0xc9dfff, 0, 420, 1.5);
  light.position.set(20, 120, -30);
  scene.add(light);
  return light;
}
function createStreetGlow(scene) {
  const group = new THREE.Group();
  const lamps = [];
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffdca1 });
  for (let x = -6; x <= 6; x++) {
    for (let z = -6; z <= 6; z++) {
      for (const side of [-1, 1]) {
        const pole = new THREE.Group();
        pole.position.set(x * 47 + side * 10, 0, z * 47 + 10);
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.07, .11, 5.8, 6), makeMaterial(0x343b40));
        shaft.position.y = 2.9;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(.9, .08, .08), makeMaterial(0x343b40));
        arm.position.set(side * -.4, 5.65, 0);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(.16, 8, 6), lampMat);
        bulb.position.set(side * -.8, 5.58, 0);
        const glow = new THREE.PointLight(0xffc981, 0, 13, 2);
        glow.position.copy(bulb.position);
        pole.add(shaft, arm, bulb, glow);
        group.add(pole);
        lamps.push({ bulb, glow });
      }
    }
  }
  scene.add(group);
  return { group, lamps };
}
function createHeadlightBeams(scene) {
  const group = new THREE.Group();
  const beams = [];
  for (let i = 0; i < 2; i++) {
    const beam = new THREE.Mesh(new THREE.ConeGeometry(3.5, 22, 18, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffe9bd, transparent: true, opacity: 0.0,
        depthWrite: false, side: THREE.DoubleSide }));
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(i === 0 ? -.7 : .7, .9, -11);
    group.add(beam);
    beams.push(beam);
  }
  scene.add(group);
  return { group, beams };
}
function createAudioEngine() {
  let context = null;
  let master = null;
  let rainGain = null;
  let windGain = null;
  let cityGain = null;
  let noiseSource = null;
  let windSource = null;
  let started = false;
  function makeNoiseBuffer(ctx, seconds = 2) {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }
  function start() {
    if (started) {
      if (context && context.state === 'suspended') context.resume();
      return;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    context = new AudioContextClass();
    master = context.createGain();
    master.gain.value = 0.18;
    master.connect(context.destination);
    rainGain = context.createGain();
    rainGain.gain.value = 0;
    rainGain.connect(master);
    windGain = context.createGain();
    windGain.gain.value = 0.025;
    windGain.connect(master);
    cityGain = context.createGain();
    cityGain.gain.value = 0.012;
    cityGain.connect(master);
    noiseSource = context.createBufferSource();
    noiseSource.buffer = makeNoiseBuffer(context);
    noiseSource.loop = true;
    const rainFilter = context.createBiquadFilter();
    rainFilter.type = 'lowpass';
    rainFilter.frequency.value = 1400;
    noiseSource.connect(rainFilter);
    rainFilter.connect(rainGain);
    noiseSource.start();
    windSource = context.createBufferSource();
    windSource.buffer = makeNoiseBuffer(context);
    windSource.loop = true;
    const windFilter = context.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 260;
    windSource.connect(windFilter);
    windFilter.connect(windGain);
    windSource.start();
    started = true;
  }
  function setWeather(weather, intensity) {
    if (!context) return;
    const now = context.currentTime;
    rainGain.gain.setTargetAtTime(weather === 'rain' || weather === 'storm' ? intensity * .11 : 0, now, .8);
    windGain.gain.setTargetAtTime(weather === 'storm' ? .09 : weather === 'rain' ? .045 : .025, now, 1.2);
  }
  function setMaster(value) {
    if (master && context) master.gain.setTargetAtTime(value, context.currentTime, .1);
  }
  function stop() {
    if (context) context.close();
    context = null;
    started = false;
  }
  return { start, setWeather, setMaster, stop, get started() { return started; } };
}
function createQualityManager(renderer, scene) {
  const presets = {
    low: { pixelRatio: 1, shadows: false, rain: 450, stars: 350, fog: 0.004 },
    medium: { pixelRatio: 1.35, shadows: true, rain: 950, stars: 550, fog: 0.003 },
    high: { pixelRatio: 1.8, shadows: true, rain: 1500, stars: 700, fog: 0.0025 }
  };
  let current = 'high';
  function apply(name) {
    const preset = presets[name] || presets.medium;
    current = name in presets ? name : 'medium';
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.pixelRatio));
    renderer.shadowMap.enabled = preset.shadows;
    renderer.shadowMap.needsUpdate = true;
    return preset;
  }
  return { apply, get current() { return current; }, presets };
}

export function createWorldExperience({ scene, renderer, sun, hemisphere, player, vehicle, toast }) {
  const clock = new THREE.Clock();
  const sky = createSkyDome(scene);
  const sunRig = createSun(scene);
  const moonRig = createMoon(scene);
  const stars = createStars(scene);
  const clouds = createCloudLayer(scene);
  const rain = createRain(scene);
  const mist = createMist(scene);
  const lightning = createLightning(scene);
  const street = createStreetGlow(scene);
  const headlight = createHeadlightBeams(scene);
  const audio = createAudioEngine();
  const quality = createQualityManager(renderer, scene);
  const state = { time: 10.2, weather: 'clear', weatherBlend: 0, wind: .35, paused: false, audioEnabled: false };
  let lightningTimer = 8;
  let lightningFlash = 0;
  let previousHour = -1;
  const skyUniforms = sky.material.uniforms;
  const baseFog = scene.fog;
  const weatherPreset = () => WEATHER[state.weather] || WEATHER.clear;
  function setWeather(name) {
    if (!WEATHER[name]) return;
    state.weather = name;
    state.weatherBlend = 0;
    const preset = weatherPreset();
    state.wind = preset.wind;
    audio.setWeather(name, preset.rain);
    if (toast) toast('WEATHER · ' + name.toUpperCase());
  }
  function setTime(hour) {
    state.time = ((Number(hour) % 24) + 24) % 24;
  }
  function setQuality(name) {
    const preset = quality.apply(name);
    rain.points.material.size = name === 'low' ? .12 : .16;
    if (toast) toast('GRAPHICS · ' + name.toUpperCase());
    return preset;
  }
  function enableAudio(enabled) {
    state.audioEnabled = enabled;
    if (enabled) audio.start();
    else audio.setMaster(0);
    if (enabled) audio.setMaster(.18);
  }
  function dayFactor() {
    return smooth(5.2, 7.1, state.time) * (1 - smooth(18.1, 20.2, state.time));
  }
  function sunPosition() {
    const angle = (state.time / 24) * TAU - Math.PI / 2;
    return new THREE.Vector3(Math.cos(angle) * 250, Math.sin(angle) * 210, 85);
  }
  function updateSky(dt) {
    const day = dayFactor();
    const dawn = Math.max(1 - Math.abs(state.time - 6.2) / 2.1, 0);
    const dusk = Math.max(1 - Math.abs(state.time - 18.8) / 2.1, 0);
    const night = 1 - day;
    const warm = clamp(Math.max(dawn, dusk), 0, 1);
    const skyColor = new THREE.Color(PALETTES.night.sky).lerp(new THREE.Color(PALETTES.day.sky), day);
    skyColor.lerp(new THREE.Color(PALETTES.dawn.sky), warm * .42);
    const fogColor = new THREE.Color(PALETTES.night.fog).lerp(new THREE.Color(PALETTES.day.fog), day);
    fogColor.lerp(new THREE.Color(PALETTES.dusk.fog), dusk * .5);
    scene.background.copy(skyColor);
    if (scene.fog && scene.fog.color) {
      scene.fog.color.copy(fogColor);
      scene.fog.density = lerp(.0021, weatherPreset().fog, state.weatherBlend);
    }
    skyUniforms.topColor.value.copy(skyColor).multiplyScalar(.88);
    skyUniforms.horizonColor.value.copy(fogColor).lerp(new THREE.Color(0xffa878), warm * .24);
    skyUniforms.bottomColor.value.setHex(PALETTES.night.ground).lerp(new THREE.Color(PALETTES.day.ground), day);
    const position = sunPosition();
    sunRig.group.position.copy(position);
    sun.position.copy(position);
    sun.position.y = Math.max(5, position.y);
    sun.intensity = .08 + day * 2.7 + warm * .55;
    sun.color.setHex(warm > .25 ? 0xffc18f : 0xffe5c2);
    hemisphere.intensity = .28 + day * 1.65;
    hemisphere.color.setHex(day > .3 ? 0xd8eaff : 0x8095bb);
    hemisphere.groundColor.setHex(day > .3 ? 0x34404b : 0x111b28);
    sunRig.group.visible = position.y > -20;
    moonRig.position.copy(position).multiplyScalar(-.82);
    moonRig.position.y = Math.max(35, Math.abs(position.y) + 55);
    moonRig.visible = night > .28;
    stars.material.opacity = smooth(.18, .82, night);
    stars.rotation.y += dt * .003;
    renderer.toneMappingExposure = lerp(.72, 1.15, day) * weatherPreset().exposure;
    sun.shadow.camera.updateProjectionMatrix();
  }
  function updateClouds(dt) {
    const density = weatherPreset().cloud;
    for (const cloud of clouds.children) {
      cloud.position.x += dt * cloud.userData.drift * state.wind;
      if (cloud.position.x > 330) cloud.position.x = -330;
      cloud.material.opacity = lerp(.025, .31, density);
      cloud.material.color.setHex(state.time > 18 || state.time < 6 ? 0xb4a2a2 : 0xe8eff5);
    }
  }
  function updateRain(dt) {
    const amount = weatherPreset().rain;
    rain.points.material.opacity = clamp(amount * .52, 0, .85);
    const center = player.visible ? player.position : vehicle.group.position;
    rain.points.position.set(center.x, 0, center.z);
    for (let i = 0; i < rain.count; i++) {
      const k = i * 3;
      rain.positions[k + 1] -= rain.velocities[i] * dt * (amount > 1 ? 1.4 : 1);
      rain.positions[k] -= state.wind * dt * 1.7;
      if (rain.positions[k + 1] < 0) {
        rain.positions[k] = (Math.random() - .5) * 190;
        rain.positions[k + 1] = 65 + Math.random() * 35;
        rain.positions[k + 2] = (Math.random() - .5) * 190;
      }
    }
    rain.points.geometry.attributes.position.needsUpdate = true;
    rain.points.visible = amount > 0;
  }
  function updateMist(dt) {
    const amount = state.weather === 'mist' ? .3 : state.weather === 'rain' ? .09 : state.weather === 'storm' ? .16 : .015;
    const center = player.visible ? player.position : vehicle.group.position;
    mist.position.set(center.x, 0, center.z);
    for (const puff of mist.children) {
      puff.position.x += Math.sin(puff.userData.phase) * dt * puff.userData.speed;
      puff.position.z += Math.cos(puff.userData.phase) * dt * puff.userData.speed;
      puff.userData.phase += dt * .12;
      puff.material.opacity = amount * (.55 + Math.sin(puff.userData.phase) * .18);
    }
  }
  function updateLightning(dt) {
    if (state.weather !== 'storm') {
      lightning.intensity = 0;
      return;
    }
    lightningTimer -= dt;
    if (lightningTimer <= 0) {
      lightningFlash = .8 + Math.random() * 1.6;
      lightningTimer = 7 + Math.random() * 16;
    }
    if (lightningFlash > 0) {
      lightning.intensity = lightningFlash > .55 ? 5.5 : 0;
      lightningFlash -= dt * 5;
    } else lightning.intensity = 0;
  }
  function updateStreetLights() {
    const night = 1 - dayFactor();
    const active = smooth(.22, .82, night);
    for (const lamp of street.lamps) {
      lamp.glow.intensity = active * 1.15;
      lamp.bulb.material.color.setHex(active > .2 ? 0xffdca1 : 0x33383b);
    }
  }
  function updateHeadlights() {
    const night = 1 - dayFactor();
    const intensity = smooth(.28, .78, night);
    headlight.group.position.copy(vehicle.group.position);
    headlight.group.rotation.y = vehicle.group.rotation.y;
    headlight.group.visible = intensity > .1;
    for (const beam of headlight.beams) beam.material.opacity = intensity * .12;
  }
  function update(dt) {
    if (state.paused) return;
    state.time = (state.time + dt * .035) % 24;
    state.weatherBlend = Math.min(1, state.weatherBlend + dt * .18);
    updateSky(dt);
    updateClouds(dt);
    updateRain(dt);
    updateMist(dt);
    updateLightning(dt);
    updateStreetLights();
    updateHeadlights();
  }
  function setPaused(paused) { state.paused = Boolean(paused); }
  function getState() {
    return { time: state.time, weather: state.weather, quality: quality.current, audioEnabled: state.audioEnabled };
  }
  function dispose() {
    audio.stop();
    scene.remove(sky, sunRig.group, moonRig, stars, clouds, rain.points, mist, lightning, street.group, headlight.group);
  }
  setWeather('clear');
  setQuality('high');
  return { update, setWeather, setTime, setQuality, enableAudio, setPaused, getState, dispose };
}
