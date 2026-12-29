export class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  _ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _playTone(freq, duration, type = "sine", gainVal = 0.12, delay = 0) {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  }

  playCollect() {
    this._playTone(587.33, 0.12, "triangle", 0.14, 0);
    this._playTone(880, 0.18, "triangle", 0.12, 0.06);
  }

  playMistake() {
    this._playTone(150, 0.22, "sawtooth", 0.12, 0);
  }

  playLevelComplete() {
    this._playTone(523.25, 0.14, "triangle", 0.14, 0);
    this._playTone(659.25, 0.14, "triangle", 0.14, 0.1);
    this._playTone(783.99, 0.28, "triangle", 0.16, 0.2);
  }
}
