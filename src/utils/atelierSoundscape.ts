// Procedural Web Audio API soundscape generator for SCENTLAB Atelier
// Zero external audio files — generates soft boutique room air, crystal glassware clinks, and subtle mist puffs.

export class AtelierSoundscapeEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private roomNoiseSource: AudioBufferSourceNode | null = null;
  private clinkTimer: number | null = null;
  private mistTimer: number | null = null;
  private running = false;
  private volume = 0.45;

  public start(): boolean {
    if (this.running) return true;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const ctx = this.ctx;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(
      Math.max(0.001, this.volume),
      ctx.currentTime + 0.9
    );
    master.connect(ctx.destination);
    this.masterGain = master;

    this.startRoomBed(ctx, master);
    this.running = true;
    this.scheduleNextClink(1100);
    this.scheduleNextMist(5500);
    return true;
  }

  public stop(): void {
    if (!this.running) return;
    this.running = false;

    if (this.clinkTimer !== null) {
      window.clearTimeout(this.clinkTimer);
      this.clinkTimer = null;
    }
    if (this.mistTimer !== null) {
      window.clearTimeout(this.mistTimer);
      this.mistTimer = null;
    }

    const ctx = this.ctx;
    const master = this.masterGain;
    const noise = this.roomNoiseSource;
    this.masterGain = null;
    this.roomNoiseSource = null;

    if (ctx && master) {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      window.setTimeout(() => {
        try {
          noise?.stop();
          noise?.disconnect();
          master.disconnect();
        } catch {
          // Negeer al gestopte nodes
        }
      }, 400);
    } else if (noise) {
      try {
        noise.stop();
        noise.disconnect();
      } catch {
        // Negeer
      }
    }
  }

  public setVolume(nextVolume: number): void {
    this.volume = Math.max(0.05, Math.min(1, nextVolume));
    if (this.ctx && this.masterGain && this.running) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.volume, now, 0.12);
    }
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      const ctxToClose = this.ctx;
      this.ctx = null;
      window.setTimeout(() => {
        void ctxToClose.close().catch(() => undefined);
      }, 450);
    }
  }

  private startRoomBed(ctx: AudioContext, dest: GainNode): void {
    // 4-second seamless warm brown/pink noise loop representing quiet boutique air
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 4;
    const buffer = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 2.2;
      }
      // Smooth loop seam over first/last 512 samples
      const fade = 512;
      for (let i = 0; i < fade; i++) {
        const t = i / fade;
        const tailIdx = length - fade + i;
        const blended = data[tailIdx] * (1 - t) + data[i] * t;
        data[i] = blended;
        data[tailIdx] = blended;
      }
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 310;
    lowpass.Q.value = 0.6;

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 55;

    const bedGain = ctx.createGain();
    bedGain.gain.value = 0.085;

    src.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(bedGain);
    bedGain.connect(dest);
    src.start();

    this.roomNoiseSource = src;
  }

  private scheduleNextClink(delayMs?: number): void {
    if (!this.running) return;
    const wait = delayMs ?? 3800 + Math.random() * 5800;
    this.clinkTimer = window.setTimeout(() => {
      if (!this.running) return;
      this.triggerGlasswareClink();
      // Occasional soft double-tap as if setting a glass stopper down
      if (Math.random() < 0.35) {
        window.setTimeout(() => {
          if (this.running) this.triggerGlasswareClink(0.65);
        }, 210 + Math.random() * 140);
      }
      this.scheduleNextClink();
    }, wait);
  }

  private triggerGlasswareClink(intensityScale = 1): void {
    if (!this.ctx || !this.masterGain || !this.running) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Pick crystal bottle partial frequencies (subtle glass chime)
    const baseFreqs = [1760, 2093, 2349, 2637, 3136];
    const fundamental = baseFreqs[Math.floor(Math.random() * baseFreqs.length)] * (0.97 + Math.random() * 0.06);
    const ratios = [1, 1.56, 2.31];

    const panner = ctx.createStereoPanner();
    panner.pan.value = (Math.random() * 2 - 1) * 0.55;
    panner.connect(this.masterGain);

    ratios.forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(fundamental * ratio, now);

      const g = ctx.createGain();
      const peak = (0.026 / (idx + 1)) * intensityScale;
      const decay = (0.48 - idx * 0.1) * (0.85 + Math.random() * 0.3);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + decay);

      osc.connect(g);
      g.connect(panner);
      osc.start(now);
      osc.stop(now + decay + 0.03);
    });
  }

  private scheduleNextMist(delayMs?: number): void {
    if (!this.running) return;
    const wait = delayMs ?? 12000 + Math.random() * 11000;
    this.mistTimer = window.setTimeout(() => {
      if (!this.running) return;
      this.triggerAtomizerMist();
      this.scheduleNextMist();
    }, wait);
  }

  private triggerAtomizerMist(): void {
    if (!this.ctx || !this.masterGain || !this.running) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const duration = 0.28;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(3400, now);
    bandpass.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.022, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const panner = ctx.createStereoPanner();
    panner.pan.value = (Math.random() * 2 - 1) * 0.4;

    src.connect(bandpass);
    bandpass.connect(gain);
    gain.connect(panner);
    panner.connect(this.masterGain);

    src.start(now);
    src.stop(now + duration + 0.02);
  }
}
