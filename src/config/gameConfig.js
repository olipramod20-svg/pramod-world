export const GAME_CONFIG = Object.freeze({
  name: 'PRAMOD WORLD',
  version: '0.1.0',
  debug: true,
  targetFrameRate: 30,
  maxDeltaTime: 0.05,
  initialRegion: 'himalayan-village',
  graphics: {
    width: 1280,
    height: 720,
    pixelRatioLimit: 1.5,
    shadows: false,
    antialias: false,
    clearColor: 0x91a8b4
  },
  camera: {
    fieldOfView: 70,
    near: 0.1,
    far: 1800,
    initialPosition: [0, 5, 12]
  },
  world: {
    size: 500,
    groundSize: 500,
    groundColor: 0x526b45
  }
});

export const QUALITY_PRESETS = Object.freeze({
  low: {
    pixelRatioLimit: 1,
    shadows: false,
    terrainDetail: 1,
    vegetationDensity: 0.45
  },
  medium: {
    pixelRatioLimit: 1.25,
    shadows: true,
    terrainDetail: 1.5,
    vegetationDensity: 0.7
  },
  high: {
    pixelRatioLimit: 1.5,
    shadows: true,
    terrainDetail: 2,
    vegetationDensity: 1
  }
});