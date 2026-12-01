import { CONFIG } from '../../config.js';

export class EngineAudio {
  constructor() {
    this.context = null;
    this.oscillator = null;
    this.gainNode = null;
    this.filter = null;
    this.isPlaying = false;
    this.targetFreq = CONFIG.fx.audio.baseFrequency;
    this.currentFreq = CONFIG.fx.audio.baseFrequency;
  }

  init() {
    if (this.context) return;
    this.context = new (window.AudioContext || window.webkitAudioContext)();

    this.oscillator = this.context.createOscillator();
    this.oscillator.type = 'sawtooth';
    this.oscillator.frequency.value = this.currentFreq;

    this.filter = this.context.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 800;
    this.filter.Q.value = 2;

    this.gainNode = this.context.createGain();
    this.gainNode.gain.value = 0;

    this.oscillator.connect(this.filter);
    this.filter.connect(this.gainNode);
    this.gainNode.connect(this.context.destination);

    this.oscillator.start();
    this.isPlaying = true;
  }

  update(rpm, speed) {
    if (!this.isPlaying) return;

    const { baseFrequency, maxFrequency, volume } = CONFIG.fx.audio;
    const rpmNorm = Math.min(1, rpm / 180);
    const speedNorm = Math.min(1, speed / 120);
    const combined = Math.max(rpmNorm, speedNorm * 0.7);

    this.targetFreq = baseFrequency + (maxFrequency - baseFrequency) * combined;
    this.currentFreq += (this.targetFreq - this.currentFreq) * 0.15;

    this.oscillator.frequency.value = this.currentFreq;
    this.filter.frequency.value = 400 + combined * 1200;
    this.gainNode.gain.value = volume * (0.15 + combined * 0.85);
  }

  setMuted(muted) {
    if (this.gainNode) this.gainNode.gain.value = muted ? 0 : CONFIG.fx.audio.volume;
  }

  resume() {
    if (this.context && this.context.state === 'suspended') {
      this.context.resume();
    }
  }
}