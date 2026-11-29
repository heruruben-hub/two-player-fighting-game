// Ember Clash — tiny synthesized sound effects (WebAudio, no audio files).
// Everything is generated with oscillators, so the game loads zero media.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch {
      // Headless or no audio device: the game stays silent and playable.
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(freq, endFreq, dur, type, gain) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t0 + dur);
      g.gain.setValueAtTime(gain, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // Ignore audio errors; they must never break the game.
    }
  }

  _noise(dur, gain, lowpass) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const g = this.ctx.createGain();
      g.gain.value = gain;
      src.connect(filter).connect(g).connect(this.ctx.destination);
      src.start(t0);
    } catch {
      // Ignore audio errors.
    }
  }

  swing() { this._noise(0.09, 0.12, 2400); }
  hit() { this._tone(160, 55, 0.12, 'square', 0.22); this._noise(0.08, 0.2, 1200); }
  heavyHit() { this._tone(110, 38, 0.22, 'square', 0.3); this._noise(0.16, 0.28, 900); }
  block() { this._tone(880, 620, 0.07, 'triangle', 0.16); this._noise(0.05, 0.1, 4000); }
  jump() { this._tone(300, 520, 0.12, 'sine', 0.1); }
  bell() { this._tone(1240, 1180, 0.5, 'sine', 0.2); this._tone(1860, 1800, 0.4, 'sine', 0.1); }
  ko() { this._tone(90, 28, 0.7, 'sawtooth', 0.3); this._noise(0.5, 0.3, 500); }
  select() { this._tone(660, 990, 0.09, 'sine', 0.14); }
}
