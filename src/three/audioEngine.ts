// Procedural Web Audio API synthesizer for mechanical brass pull-chain switch clicks.
// Zero external audio file dependencies.

class EcoAudioEngine {
  private ctx: AudioContext | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public getContext(): AudioContext | null {
    return this.ensureContext();
  }

  public playPullSwitchClick(turningOn: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Crisp metallic latch transient (double-click mechanical brass detent)
    const triggerTransient = (offset: number, freq: number, gainPeak: number, dur: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.28, now + offset + dur);

      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(gainPeak, now + offset + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + dur + 0.01);
    };

    // Short filtered noise burst for mechanical spring snap
    const bufferSize = Math.floor(ctx.sampleRate * 0.035);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.Q.setValueAtTime(2.5, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.28, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);

    // Primary brass detent + secondary contact snap
    triggerTransient(0, 1850, 0.26, 0.025);
    triggerTransient(0.018, turningOn ? 2650 : 1420, 0.22, 0.03);

    // 2. Subtle warm golden harmonic bloom when switching ON
    if (turningOn) {
      const freqs = [523.25, 659.25, 783.99]; // C5, E5, G5 warm triad shimmer
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + 0.03 + idx * 0.025);
        g.gain.setValueAtTime(0.0001, now + 0.03 + idx * 0.025);
        g.gain.linearRampToValueAtTime(0.045, now + 0.08 + idx * 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.95 + idx * 0.08);

        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + 0.03 + idx * 0.025);
        osc.stop(now + 1.15);
      });
    }
  }
}

export const ecoAudio = new EcoAudioEngine();
