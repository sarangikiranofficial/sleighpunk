// Procedural Web Audio engine for SLEIGHPUNK 2099 (Master, SFX, Music)

function readVolume(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    if (stored === null || stored.trim() === '') return fallback;
    const value = Number(stored);
    return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : fallback;
  } catch { return fallback; }
}

function saveVolume(key, value) {
  try { localStorage.setItem(key, String(value)); } catch { /* Storage may be unavailable. */ }
}

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;

    this.masterVol = 0.75;
    this.musicVolume = readVolume('musicVolume', 0.4);
    this.sfxVol = readVolume('sfxVolume', 0.9);
    this.musicEnabled = true;

    this.music = new Audio('/audio/bgm.mp3');
    this.music.loop = true;
    this.music.preload = 'auto';
    this.music.volume = this.musicVolume * 0.55;
    this._lastSliderChime = -Infinity;
    this._musicUnlocked = false;
    this._resumePending = null;
    this._droneHum = null;
    this._noiseBuffer = null;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 1.0 * this.masterVol;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVol;
      this.sfxGain.connect(this.masterGain);

    }
    this._resumeContext();
  }

  _resumeContext() {
    if (!this.ctx || this.ctx.state !== 'suspended' || this._resumePending) return;
    this._resumePending = this.ctx.resume().then(
      () => { this._resumePending = null; },
      () => { this._resumePending = null; }
    );
  }

  _ensureSfx() {
    if (!this.ctx) this.init();
    else this._resumeContext();
    return !!this.ctx && !!this.sfxGain && this.sfxVol > 0.001;
  }

  setMasterVolume(val) {
    this.masterVol = Math.max(0, Math.min(1, val));
    this.music.muted = !this.musicEnabled || this.masterVol === 0;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(1.0 * this.masterVol, this.ctx.currentTime, 0.02);
    }
  }

  setSfxVolume(val) {
    this.sfxVol = Math.max(0, Math.min(1, val));
    saveVolume('sfxVolume', this.sfxVol);
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(this.sfxVol, this.ctx.currentTime);
    }
  }

  setMusicVolume(val) {
    this.musicVolume = Math.max(0, Math.min(1, val));
    saveVolume('musicVolume', this.musicVolume);
    this.music.volume = this.musicEnabled ? this.musicVolume * 0.55 : 0;
  }

  previewSfx() {
    const now = performance.now();
    if (now - this._lastSliderChime < 150) return;
    this._lastSliderChime = now;
    this._tone(880, 870, 0.09, 'sine', 0.055);
    this._tone(1320, 1305, 0.1, 'sine', 0.025, 0.025);
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = !!enabled;
    this._syncMusic();
  }

  unlockMusic() {
    // Both audio systems need the same user activation, even with music disabled.
    this.init();
    this._musicUnlocked = true;
    this._syncMusic();
  }

  _syncMusic() {
    this.music.volume = this.musicEnabled ? this.musicVolume * 0.55 : 0;
    this.music.muted = !this.musicEnabled || this.masterVol === 0;
    if (!this.musicEnabled) {
      this.music.pause();
    } else if (this._musicUnlocked && this.music.paused) {
      this.music.play()?.catch(() => {});
    }
  }

  _tone(freq, endFreq, dur, type = 'sawtooth', vol = 0.1, delay = 0, cutoff = 0) {
    if (!this._ensureSfx()) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + Math.min(0.008, dur * 0.15));
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    let filter = null;
    if (cutoff) {
      filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(this.sfxGain);
    osc.onended = () => { osc.disconnect(); filter?.disconnect(); gain.disconnect(); };
    osc.start(now);
    osc.stop(now + dur);
  }

  setDroneProximity(distance = Infinity) {
    if (!this.ctx || !this.sfxGain) return;
    this._resumeContext();
    const now = this.ctx.currentTime;
    const strength = Number.isFinite(distance) ? Math.max(0, Math.min(1, 1 - distance / 32)) : 0;
    if (!this._droneHum && strength > 0) {
      const osc = this.ctx.createOscillator();
      const pulse = this.ctx.createOscillator();
      const pulseDepth = this.ctx.createGain();
      const tremoloDepth = this.ctx.createGain();
      const tremolo = this.ctx.createGain();
      const rotor = this.ctx.createOscillator();
      const rotorGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 92;
      pulse.frequency.value = 5.5;
      pulseDepth.gain.value = 7;
      tremoloDepth.gain.value = 0.22;
      tremolo.gain.value = 0.78;
      rotor.type = 'sine';
      rotor.frequency.value = 46;
      rotorGain.gain.value = 0.5;
      pulse.connect(pulseDepth);
      pulseDepth.connect(osc.frequency);
      pulse.connect(tremoloDepth);
      tremoloDepth.connect(tremolo.gain);
      filter.type = 'lowpass';
      filter.frequency.value = 210;
      gain.gain.value = 0;
      osc.connect(filter);
      rotor.connect(rotorGain);
      rotorGain.connect(filter);
      filter.connect(tremolo);
      tremolo.connect(gain);
      gain.connect(this.sfxGain);
      osc.start();
      pulse.start();
      rotor.start();
      this._droneHum = { osc, pulse, pulseDepth, tremoloDepth, tremolo, rotor, rotorGain, filter, gain };
    }
    if (this._droneHum) {
      const { osc, rotor, gain } = this._droneHum;
      gain.gain.setTargetAtTime(0.045 * strength * strength, now, 0.08);
      osc.frequency.setTargetAtTime(78 + 30 * strength, now, 0.12);
      rotor.frequency.setTargetAtTime(39 + 12 * strength, now, 0.12);
    }
  }

  _noise(duration, volume, type, cutoff, endCutoff, delay = 0, resonance = 0.7) {
    if (!this._ensureSfx()) return;
    const ctx = this.ctx;
    if (!this._noiseBuffer) {
      this._noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const samples = this._noiseBuffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    const now = ctx.currentTime + delay;
    const noise = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    noise.buffer = this._noiseBuffer;
    filter.type = type;
    filter.Q.value = resonance;
    filter.frequency.setValueAtTime(cutoff, now);
    filter.frequency.exponentialRampToValueAtTime(endCutoff, now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.004, duration * 0.1));
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.onended = () => { noise.disconnect(); filter.disconnect(); gain.disconnect(); };
    noise.start(now);
    noise.stop(now + duration);
  }

  _crunch(duration, volume, cutoff, endCutoff) {
    this._noise(duration, volume, 'lowpass', cutoff, endCutoff);
  }

  droneHit() {
    this._noise(0.12, 0.2, 'bandpass', 2600, 950, 0, 2.4);
    this._tone(1900, 1050, 0.075, 'triangle', 0.11);
    this._tone(420, 160, 0.09, 'sine', 0.06);
  }

  droneCrash() {
    this._tone(980, 105, 0.8, 'sawtooth', 0.12, 0, 1500);
    this._tone(480, 65, 0.76, 'triangle', 0.07, 0, 900);
    this._noise(0.72, 0.07, 'bandpass', 1800, 350, 0, 1.5);
    this._tone(72, 22, 0.55, 'sine', 0.3, 0.72);
    this._noise(0.5, 0.3, 'lowpass', 950, 65, 0.72);
    for (let i = 0; i < 6; i++) {
      this._noise(0.035, 0.075 * (1 - i / 8), 'bandpass', 2200 - i * 230, 600, 0.88 + i * 0.045, 1.3);
    }
  }

  enemyZap() {
    this._tone(1450, 430, 0.14, 'triangle', 0.11);
    this._crunch(0.045, 0.05, 3500, 1200);
  }

  pew() {
    this._tone(125, 36, 0.16, 'sine', 0.28);
    this._tone(240, 70, 0.09, 'triangle', 0.09, 0, 650);
    this._noise(0.19, 0.14, 'bandpass', 2100, 420, 0.015, 0.8);
  }

  cryo() {
    // Ice impact, followed by a lower, spreading frost wash.
    this._noise(0.06, 0.2, 'highpass', 3600, 2100);
    this._noise(0.35, 0.14, 'bandpass', 4000, 1200, 0.015, 0.9);

    // Long, delicate crystal resonances overlap as the frost spreads.
    const pings = [1480, 1865, 2218, 2960, 3322, 3729];
    for (let i = 0; i < pings.length; i++) {
      const hz = pings[i];
      this._tone(hz, hz * 0.998, 0.55 + i * 0.065,
        i % 3 === 1 ? 'triangle' : 'sine', 0.045 - i * 0.0035, 0.03 + i * 0.045);
    }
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

// The settings panel is owned by the page. Add a separate music level control
// when the page only supplies the master slider and music toggle.
function bindVolumeControls() {
  let musicInput = document.getElementById('music-vol');
  let musicValue = document.getElementById('music-val');
  if (!musicInput) {
    const toggleRow = document.getElementById('music-toggle')?.closest('.audio-row');
    if (toggleRow) {
      const row = document.createElement('div');
      row.className = 'audio-row';
      const label = document.createElement('label');
      label.htmlFor = 'music-vol';
      label.textContent = 'MUSIC VOLUME';
      musicInput = document.createElement('input');
      musicInput.id = 'music-vol';
      musicInput.type = 'range';
      musicInput.min = '0';
      musicInput.max = '100';
      musicValue = document.createElement('span');
      musicValue.id = 'music-val';
      row.append(label, musicInput, musicValue);
      toggleRow.before(row);
    }
  }
  if (musicInput) {
    musicInput.value = String(Math.round(audio.musicVolume * 100));
    if (musicValue) musicValue.textContent = `${musicInput.value}%`;
    musicInput.addEventListener('input', () => {
      audio.setMusicVolume(Number(musicInput.value) / 100);
      if (musicValue) musicValue.textContent = `${musicInput.value}%`;
    });
  }

  const sfxInput = document.getElementById('sfx-vol');
  const sfxValue = document.getElementById('sfx-val');
  if (sfxInput) {
    sfxInput.value = String(Math.round(audio.sfxVol * 100));
    if (sfxValue) sfxValue.textContent = `${sfxInput.value}%`;
    sfxInput.addEventListener('input', () => {
      audio.setSfxVolume(Number(sfxInput.value) / 100);
      audio.previewSfx();
    });
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindVolumeControls, { once: true });
  } else {
    bindVolumeControls();
  }
}
