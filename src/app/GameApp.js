import * as THREE from 'three';
import { GAME_CONFIG, QUALITY_PRESETS } from '../config/gameConfig.js';
import { EventBus } from '../core/EventBus.js';
import { GameState, GAME_STATES } from '../core/GameState.js';
import { ErrorReporter } from '../core/ErrorReporter.js';
import { GameLoop } from '../core/GameLoop.js';

export class GameApp {
  constructor(root) {
    if (!root) {
      throw new Error('Game root element was not found.');
    }

    this.root = root;
    this.config = GAME_CONFIG;
    this.events = new EventBus();
    this.state = new GameState();
    this.errors = new ErrorReporter(this.events);

    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.loop = null;
    this.clock = new THREE.Clock();
    this.disposed = false;

    this.onResize = this.onResize.bind(this);
    this.onVisibilityChange = this.onVisibilityChange.bind(this);
  }

  async initialize() {
    this.state.transition(GAME_STATES.LOADING);

    try {
      this.createScene();
      this.createCamera();
      this.createRenderer();
      this.createLighting();
      this.createGround();
      this.createInitialLandmarks();
      this.createLoop();
      this.bindBrowserEvents();

      this.state.transition(GAME_STATES.PLAYING);
      this.events.emit('game:ready', { name: this.config.name });
      return this;
    } catch (error) {
      this.errors.report(error, 'GameApp.initialize');
      this.state.transition(GAME_STATES.ERROR);
      throw error;
    }
  }

  createScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.config.graphics.clearColor);
    this.scene.fog = new THREE.Fog(0x91a8b4, 90, 420);
  }

  createCamera() {
    const [x, y, z] = this.config.camera.initialPosition;

    this.camera = new THREE.PerspectiveCamera(
      this.config.camera.fieldOfView,
      window.innerWidth / window.innerHeight,
      this.config.camera.near,
      this.config.camera.far
    );

    this.camera.position.set(x, y, z);
    this.camera.lookAt(0, 1, 0);
  }

  createRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: this.config.graphics.antialias,
      alpha: false,
      powerPreference: 'high-performance'
    });

    const preset = QUALITY_PRESETS.low;
    const pixelRatio = Math.min(
      window.devicePixelRatio || 1,
      preset.pixelRatioLimit
    );

    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.renderer.shadowMap.enabled = preset.shadows;
    this.renderer.domElement.id = 'game-canvas';
    this.renderer.domElement.setAttribute('aria-label', 'PRAMOD WORLD 3D game view');

    this.root.appendChild(this.renderer.domElement);
  }

  createLighting() {
    const hemisphere = new THREE.HemisphereLight(0xd9edff, 0x526047, 2.0);
    this.scene.add(hemisphere);

    const sun = new THREE.DirectionalLight(0xffe4bd, 2.2);
    sun.position.set(-70, 110, 45);
    this.scene.add(sun);

    this.sun = sun;
    this.hemisphere = hemisphere;
  }

  createGround() {
    const geometry = new THREE.PlaneGeometry(
      this.config.world.groundSize,
      this.config.world.groundSize,
      1,
      1
    );

    const material = new THREE.MeshStandardMaterial({
      color: this.config.world.groundColor,
      roughness: 1,
      metalness: 0
    });

    const ground = new THREE.Mesh(geometry, material);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.1;
    ground.name = 'world-ground';
    this.scene.add(ground);
    this.ground = ground;
  }

  createInitialLandmarks() {
    const group = new THREE.Group();
    group.name = 'initial-world-landmarks';

    this.addMountain(group, -65, -65, 45, 55, 0x71818b);
    this.addMountain(group, 70, -85, 55, 70, 0x657984);
    this.addMountain(group, 0, -130, 75, 85, 0x80909a);

    this.addHouse(group, -12, -8, 0xb66d43);
    this.addHouse(group, 10, -17, 0xc48a54);
    this.addHouse(group, 27, 2, 0x9e6144);

    this.scene.add(group);
    this.landmarks = group;
  }

  addMountain(parent, x, z, radius, height, color) {
    const geometry = new THREE.ConeGeometry(radius, height, 7, 1);
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 1,
      flatShading: true
    });

    const mountain = new THREE.Mesh(geometry, material);
    mountain.position.set(x, height / 2 - 1, z);
    mountain.rotation.y = 0.25;
    parent.add(mountain);
  }

  addHouse(parent, x, z, color) {
    const house = new THREE.Group();

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(9, 5, 7),
      new THREE.MeshStandardMaterial({ color, roughness: 0.95 })
    );
    body.position.y = 2.5;
    house.add(body);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(6.8, 4, 4),
      new THREE.MeshStandardMaterial({
        color: 0x493b35,
        roughness: 1,
        flatShading: true
      })
    );
    roof.position.y = 7;
    roof.rotation.y = Math.PI / 4;
    house.add(roof);

    house.position.set(x, 0, z);
    parent.add(house);
  }

  createLoop() {
    this.loop = new GameLoop({
      targetFrameRate: this.config.targetFrameRate,
      maxDeltaTime: this.config.maxDeltaTime,
      update: (delta) => this.update(delta),
      render: () => this.render()
    });
  }

  update(delta) {
    this.events.emit('game:update', { delta });
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  onResize() {
    if (!this.camera || !this.renderer) return;

    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  onVisibilityChange() {
    if (!this.loop) return;

    if (document.hidden) {
      this.loop.stop();
    } else if (this.state.is(GAME_STATES.PLAYING)) {
      this.loop.start();
    }
  }

  bindBrowserEvents() {
    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  start() {
    this.loop?.start();
  }

  stop() {
    this.loop?.stop();
  }

  dispose() {
    if (this.disposed) return;

    this.disposed = true;
    this.stop();

    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);

    this.scene?.traverse((object) => {
      if (object.geometry) object.geometry.dispose();

      if (object.material) {
        const materials = Array.isArray(object.material)
          ? object.material
          : [object.material];

        for (const material of materials) material.dispose();
      }
    });

    this.renderer?.dispose();
    this.renderer?.domElement.remove();
    this.events.clear();
  }
}