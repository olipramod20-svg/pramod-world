export const GAME_STATES = Object.freeze({
  BOOT: 'boot',
  LOADING: 'loading',
  MENU: 'menu',
  PLAYING: 'playing',
  PAUSED: 'paused',
  TRANSITIONING: 'transitioning',
  ERROR: 'error'
});

export class GameState {
  constructor(initialState = GAME_STATES.BOOT) {
    this.current = initialState;
    this.previous = null;
    this.history = [initialState];
  }

  get value() {
    return this.current;
  }

  is(state) {
    return this.current === state;
  }

  canTransition(nextState) {
    return Object.values(GAME_STATES).includes(nextState);
  }

  transition(nextState) {
    if (!this.canTransition(nextState)) {
      throw new Error(`Unknown game state: ${nextState}`);
    }

    if (nextState === this.current) return false;

    this.previous = this.current;
    this.current = nextState;
    this.history.push(nextState);

    if (this.history.length > 30) {
      this.history.shift();
    }

    return true;
  }
}