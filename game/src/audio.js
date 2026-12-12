// Original WebAudio sound effects, synthesized live: soft footsteps,
// gem chimes, the golden key, the opening gate, a ghost's touch and
// the level-complete fanfare. No audio files, nothing from the network.

export class LanternAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastStep = 0;
  }

  wake() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
  }

  tone(freq, start, length, type, volume, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + start;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + length);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume || 0.12, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + length + 0.05);
  }

  step(running) {
    const now = performance.now();
    if (now - this.lastStep < (running ? 150 : 230)) return;
    this.lastStep = now;
    this.tone(running ? 150 : 120, 0, 0.07, "triangle", 0.035, 80);
  }

  gem() {
    this.tone(1318, 0, 0.16, "sine", 0.12);
    this.tone(1975, 0.07, 0.22, "sine", 0.1);
  }

  key() {
    [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, i * 0.09, 0.3, "triangle", 0.13));
  }

  gate() {
    this.tone(196, 0, 0.7, "sawtooth", 0.05, 392);
    [523, 659, 784].forEach((f, i) => this.tone(f, 0.25 + i * 0.12, 0.4, "triangle", 0.11));
  }

  hurt() {
    this.tone(420, 0, 0.35, "sawtooth", 0.1, 110);
    this.tone(210, 0.05, 0.4, "square", 0.05, 70);
  }

  bump() {
    this.tone(90, 0, 0.08, "triangle", 0.05, 60);
  }

  win() {
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) =>
      this.tone(f, i * 0.13, 0.42, "triangle", 0.13));
  }

  lose() {
    [392, 330, 262, 196].forEach((f, i) => this.tone(f, i * 0.18, 0.4, "triangle", 0.11));
  }

  click() {
    this.tone(880, 0, 0.06, "sine", 0.07);
  }
}
