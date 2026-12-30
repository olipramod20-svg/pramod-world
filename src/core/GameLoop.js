export class GameLoop {
  constructor({
    update,
    render,
    maxDeltaTime = 0.05,
    targetFrameRate = 30
  }) {
    if (typeof update !== 'function' || typeof render !== 'function') {
      throw new TypeError('GameLoop requires update and render functions.');
    }

    this.updateCallback = update;
    this.renderCallback = render;
    this.maxDeltaTime = maxDeltaTime;
    this.targetFrameRate = targetFrameRate;
    this.running = false;
    this.frameHandle = null;
    this.lastTime = 0;
    this.accumulator = 0;
    this.fixedStep = 1 / targetFrameRate;
    this.boundFrame = this.frame.bind(this);
    this.stats = {
      fps: 0,
      frameTime: 0,
      frames: 0,
      elapsed: 0
    };
    this.fpsElapsed = 0;
    this.fpsFrames = 0;
  }

  start() {
    if (this.running) return;

    this.running = true;
    this.lastTime = performance.now();
    this.frameHandle = requestAnimationFrame(this.boundFrame);
  }

  stop() {
    this.running = false;

    if (this.frameHandle !== null) {
      cancelAnimationFrame(this.frameHandle);
      this.frameHandle = null;
    }
  }

  frame(now) {
    if (!this.running) return;

    const rawDelta = Math.max(0, (now - this.lastTime) / 1000);
    const delta = Math.min(rawDelta, this.maxDeltaTime);

    this.lastTime = now;
    this.accumulator += delta;
    this.fpsElapsed += rawDelta;
    this.fpsFrames += 1;

    try {
      while (this.accumulator >= this.fixedStep) {
        this.updateCallback(this.fixedStep);
        this.accumulator -= this.fixedStep;
      }

      this.renderCallback(delta);
    } catch (error) {
      this.stop();
      throw error;
    }

    this.stats.frames += 1;
    this.stats.elapsed += rawDelta;
    this.stats.frameTime = rawDelta * 1000;

    if (this.fpsElapsed >= 1) {
      this.stats.fps = this.fpsFrames / this.fpsElapsed;
      this.fpsElapsed = 0;
      this.fpsFrames = 0;
    }

    this.frameHandle = requestAnimationFrame(this.boundFrame);
  }

  getStats() {
    return { ...this.stats };
  }
}