import { CONFIG } from './config.js';

export class InputManager {
  constructor() {
    this.state = {
      accelerate: 0,
      brake: 0,
      steer: 0,
      leanForward: 0,
      leanBackward: 0,
      reset: false,
    };
    this._keyMap = new Map();
    this._gamepadIndex = null;
    this._boundKeyDown = this._onKeyDown.bind(this);
    this._boundKeyUp = this._onKeyUp.bind(this);
    this._boundGamepadConnected = this._onGamepadConnected.bind(this);
    this._boundGamepadDisconnected = this._onGamepadDisconnected.bind(this);
  }

  init() {
    window.addEventListener('keydown', this._boundKeyDown);
    window.addEventListener('keyup', this._boundKeyUp);
    window.addEventListener('gamepadconnected', this._boundGamepadConnected);
    window.addEventListener('gamepaddisconnected', this._boundGamepadDisconnected);

    const gamepads = navigator.getGamepads();
    for (const gp of gamepads) {
      if (gp) this._onGamepadConnected({ gamepad: gp });
    }
  }

  destroy() {
    window.removeEventListener('keydown', this._boundKeyDown);
    window.removeEventListener('keyup', this._boundKeyUp);
    window.removeEventListener('gamepadconnected', this._boundGamepadConnected);
    window.removeEventListener('gamepaddisconnected', this._boundGamepadDisconnected);
  }

  update() {
    this.state.reset = false;
    this._pollGamepad();
  }

  getState() {
    return this.state;
  }

  _onKeyDown(e) {
    const { keyboard } = CONFIG.controls;
    const code = e.code;
    if (keyboard.accelerate.includes(code)) this.state.accelerate = 1;
    else if (keyboard.brake.includes(code)) this.state.brake = 1;
    else if (keyboard.steerLeft.includes(code)) this.state.steer = -1;
    else if (keyboard.steerRight.includes(code)) this.state.steer = 1;
    else if (keyboard.leanForward.includes(code)) this.state.leanForward = 1;
    else if (keyboard.leanBackward.includes(code)) this.state.leanBackward = 1;
    else if (keyboard.reset.includes(code)) this.state.reset = true;
  }

  _onKeyUp(e) {
    const { keyboard } = CONFIG.controls;
    const code = e.code;
    if (keyboard.accelerate.includes(code)) this.state.accelerate = 0;
    else if (keyboard.brake.includes(code)) this.state.brake = 0;
    else if (keyboard.steerLeft.includes(code) || keyboard.steerRight.includes(code)) this.state.steer = 0;
    else if (keyboard.leanForward.includes(code)) this.state.leanForward = 0;
    else if (keyboard.leanBackward.includes(code)) this.state.leanBackward = 0;
  }

  _onGamepadConnected(e) {
    if (this._gamepadIndex === null) {
      this._gamepadIndex = e.gamepad.index;
      console.log(`Gamepad connected: ${e.gamepad.id} at index ${this._gamepadIndex}`);
    }
  }

  _onGamepadDisconnected(e) {
    if (e.gamepad.index === this._gamepadIndex) {
      this._gamepadIndex = null;
      console.log('Gamepad disconnected');
    }
  }

  _pollGamepad() {
    if (this._gamepadIndex === null) return;
    const gp = navigator.getGamepads()[this._gamepadIndex];
    if (!gp) return;

    const { gamepad } = CONFIG.controls;
    const axes = gp.axes;
    const buttons = gp.buttons;

    if (gamepad.accelerate.type === 'axis') {
      const val = axes[gamepad.accelerate.index] ?? 0;
      this.state.accelerate = val > gamepad.accelerate.threshold ? val : 0;
    }
    if (gamepad.brake.type === 'axis') {
      const val = axes[gamepad.brake.index] ?? 0;
      this.state.brake = val > gamepad.brake.threshold ? val : 0;
    }
    if (gamepad.steer.type === 'axis') {
      const val = axes[gamepad.steer.index] ?? 0;
      this.state.steer = Math.abs(val) > gamepad.steer.deadzone ? val : 0;
    }
    if (gamepad.lean.type === 'axis') {
      const val = axes[gamepad.lean.index] ?? 0;
      if (val < -gamepad.lean.deadzone) this.state.leanForward = -val;
      else if (val > gamepad.lean.deadzone) this.state.leanBackward = val;
      else { this.state.leanForward = 0; this.state.leanBackward = 0; }
    }
    if (gamepad.reset.type === 'button') {
      if (buttons[gamepad.reset.index]?.pressed) this.state.reset = true;
    }
  }
}