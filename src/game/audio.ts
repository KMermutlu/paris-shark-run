export class Audio {
  ctx: AudioContext | null = null; muted = false; musicOn = true; private timer: number | null = null; private step = 0;
  init() { if (!this.ctx && typeof window !== "undefined") { try { this.ctx = new AudioContext(); } catch { /* none */ } } this.ctx?.resume(); }
  beep(freq: number, dur = 0.12, type: OscillatorType = "square", vol = 0.08) {
    if (!this.ctx || this.muted) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(), t = this.ctx.currentTime;
    o.type = type; o.frequency.setValueAtTime(freq, t); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + dur);
  }
  pickup() { this.beep(660); setTimeout(() => this.beep(990), 80); }
  deliver() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.beep(f, 0.15), i * 70)); }
  danger() { this.beep(110, 0.3, "sawtooth", 0.1); }
  startMusic() {
    this.stopMusic(); const notes = [220, 0, 262, 220, 330, 0, 294, 262];
    this.timer = window.setInterval(() => { const n = notes[this.step++ % notes.length]; if (n && this.musicOn) this.beep(n, 0.14, "triangle", 0.05); }, 180);
  }
  stopMusic() { if (this.timer) clearInterval(this.timer); this.timer = null; }
}