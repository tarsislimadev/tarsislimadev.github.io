import { CONFIG } from '../../config.js';

export class GameState {
  constructor() {
    this.state = CONFIG.game.initialState;
    this.timer = CONFIG.track.timerSeconds;
    this.countdown = CONFIG.game.countdownSeconds;
    this.onStateChange = null;
  }

  setState(newState) {
    if (this.state === newState) return;
    this.state = newState;
    if (this.onStateChange) this.onStateChange(newState);
  }

  getState() {
    return this.state;
  }

  isRunning() {
    return this.state === 'running';
  }

  isReady() {
    return this.state === 'ready';
  }

  isCountdown() {
    return this.state === 'countdown';
  }

  isCrashed() {
    return this.state === 'crashed';
  }

  isFinished() {
    return this.state === 'finished';
  }

  startCountdown() {
    this.countdown = CONFIG.game.countdownSeconds;
    this.setState('countdown');
  }

  updateCountdown(dt) {
    this.countdown -= dt;
    return Math.ceil(this.countdown);
  }

  startRace() {
    this.timer = CONFIG.track.timerSeconds;
    this.setState('running');
  }

  updateTimer(dt) {
    if (!this.isRunning()) return this.timer;
    this.timer = Math.max(0, this.timer - dt);
    if (this.timer <= 0) {
      this.setState('timeup');
    }
    return this.timer;
  }

  getTimer() {
    return this.timer;
  }

  getCountdown() {
    return this.countdown;
  }

  crash() {
    this.setState('crashed');
  }

  finish() {
    this.setState('finished');
  }

  reset() {
    this.timer = CONFIG.track.timerSeconds;
    this.countdown = CONFIG.game.countdownSeconds;
    this.setState('ready');
  }
}

export class Timer {
  constructor(gameState) {
    this.gameState = gameState;
  }

  update(dt) {
    if (this.gameState.isCountdown()) {
      return this.gameState.updateCountdown(dt);
    } else if (this.gameState.isRunning()) {
      return this.gameState.updateTimer(dt);
    }
    return this.gameState.getTimer();
  }
}