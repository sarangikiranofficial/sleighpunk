// Procedural Web Audio engine for SLEIGHPUNK 2099 (Master, SFX, Music)

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.musicGain = null;

    this.masterVol = 0.75;
    this.sfxVol = 0.85;
    this.musicEnabled = true;

    this._musicTimer = null;
    this._step = 0;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.masterVol;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVol;
      this.sfxGain.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled ? 0.28 : 0;
      this.musicGain.connect(this.masterGain);
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    if (this.musicEnabled && !this._musicTimer) {
      this._startMusicLoop();
    }
  }

  setMasterVolume(val) {
    this.masterVol = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.masterVol, this.ctx.currentTime, 0.02);
    }
  }

  setSfxVolume(val) {
    this.sfxVol = Math.max(0, Math.min(1, val));
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVol, this.ctx.currentTime, 0.02);
    }
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = !!enabled;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.musicEnabled ? 0.28 : 0, this.ctx.currentTime, 0.05);
    }
    if (this.musicEnabled && this.ctx && !this._musicTimer) {
      this._startMusicLoop();
    }
  }

  _startMusicLoop() {
    if (this._musicTimer) return;
    // Driving dark-synthwave bass + festive cyber-arp pattern (D minor / F major)
    const bassNotes = [73.42, 73.42, 87.31, 73.42, 65.41, 65.41, 82.41, 98.0];
    const arpNotes = [293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 329.63, 392.0];

    this._musicTimer = setInterval(() => {
      if (!this.ctx || !this.musicEnabled || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const idx = this._step % bassNotes.length;

      // Synth bass pulse
      const bOsc = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bOsc.type = 'sawtooth';
      bOsc.frequency.setValueAtTime(bassNotes[idx], now);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(340, now);

      bGain.gain.setValueAtTime(0.22, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      bOsc.connect(filter);
      filter.connect(bGain);
      bGain.connect(this.musicGain);
      bOsc.start(now);
      bOsc.stop(now + 0.23);

      // Subtle holiday-synth arp
      if (this._step % 2 === 0) {
        const aOsc = this.ctx.createOscillator();
        const aGain = this.ctx.createGain();
        aOsc.type = 'triangle';
        aOsc.frequency.setValueAtTime(arpNotes[(this._step / 2) % arpNotes.length], now);
        aGain.gain.setValueAtTime(0.09, now);
        aGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        aOsc.connect(aGain);
        aGain.connect(this.musicGain);
        aOsc.start(now);
        aOsc.stop(now + 0.36);
      }

      this._step++;
    }, 220);
  }

  _tone(freq, endFreq, dur, type = 'sawtooth', vol = 0.1) {
    if (!this.ctx || !this.sfxGain || this.sfxVol <= 0.001) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + dur);
  }

  pew() {
    this._tone(720, 210, 0.11, 'triangle', 0.14);
  }

  cryo() {
    this._tone(1100, 320, 0.32, 'sine', 0.16);
    setTimeout(() => this._tone(1600, 600, 0.22, 'triangle', 0.09), 60);
  }

  boom() {
    this._tone(160, 42, 0.24, 'sawtooth', 0.16);
  }

  gift() {
    this._tone(523.25, 659.25, 0.12, 'sine', 0.14);
    setTimeout(() => this._tone(783.99, 1046.5, 0.2, 'sine', 0.14), 90);
  }

  hit() {
    this._tone(130, 50, 0.28, 'square', 0.18);
  }
}

export const audio = new AudioEngine();
