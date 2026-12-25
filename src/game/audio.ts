export class GameAudio {
  private ctx: AudioContext | null = null;
  muted = false;

  unlock(): void {
    const ctx = this.context();
    if (ctx.state === "suspended") void ctx.resume();
  }

  hit(combo: number): void {
    const pitch = 520 + Math.min(combo, 12) * 18;
    this.tone(pitch, 0.07, "triangle", 0.05);
  }

  priority(): void {
    this.tone(740, 0.09, "triangle", 0.06);
    this.tone(980, 0.12, "sine", 0.04);
  }

  late(): void {
    this.tone(300, 0.08, "square", 0.03);
  }

  decoy(): void {
    this.tone(140, 0.14, "sawtooth", 0.04);
  }

  miss(): void {
    this.tone(180, 0.08, "sine", 0.03);
  }

  overtime(): void {
    this.tone(420, 0.12, "triangle", 0.05);
    this.tone(630, 0.16, "triangle", 0.04);
  }

  finish(): void {
    this.tone(392, 0.12, "triangle", 0.05);
    this.tone(523, 0.18, "triangle", 0.045);
  }

  private tone(freq: number, duration: number, type: OscillatorType, gainValue: number): void {
    if (this.muted) return;
    const ctx = this.context();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = gainValue;
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  private context(): AudioContext {
    if (!this.ctx) this.ctx = new AudioContext();
    return this.ctx;
  }
}
