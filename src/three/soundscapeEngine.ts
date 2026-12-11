import { ecoAudio } from './audioEngine.ts';

// Procedural Web Audio API ambient nature soundscape:
// 1. Forest wind (warm filtered brown/pink noise with dual slow LFO canopy swells)
// 2. Soft water (gentle forest brook bandpass streams + occasional subtle water droplets)
// 3. Distant birds (organic stochastic woodland chirps through soft stereo delay)

function createSeamlessPinkNoiseBuffer(ctx: AudioContext, seconds = 6): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

  for (let ch = 0; ch < 2; ch += 1) {
    const channel = buffer.getChannelData(ch);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;

    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
      channel[i] = Math.max(-0.95, Math.min(0.95, pink));
    }

    // Crossfade start & end 150ms so looping is 100% seamless with zero clicks
    const fadeSamples = Math.floor(ctx.sampleRate * 0.15);
    for (let i = 0; i < fadeSamples; i += 1) {
      const t = i / fadeSamples;
      const tailIdx = length - fadeSamples + i;
      const mixed = channel[i] * t + channel[tailIdx] * (1 - t);
      channel[i] = mixed;
      channel[tailIdx] = mixed;
    }
  }

  return buffer;
}

class AmbientSoundscapeEngine {
  private masterGain: GainNode | null = null;
  private birdBus: GainNode | null = null;
  private waterBus: GainNode | null = null;
  private activeSources: AudioScheduledSourceNode[] = [];
  private activeNodes: AudioNode[] = [];

  private isInitialized = false;
  private isLit = false;
  private isMuted = false;
  private volume = 0.42;

  private birdTimerId: number | null = null;
  private dropletTimerId: number | null = null;
  private stopFadeTimerId: number | null = null;

  private ensureGraph(): AudioContext | null {
    const ctx = ecoAudio.getContext();
    if (!ctx) return null;

    if (this.isInitialized && this.masterGain) {
      return ctx;
    }

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.connect(ctx.destination);
    this.masterGain = masterGain;

    const noiseBuffer = createSeamlessPinkNoiseBuffer(ctx, 6);

    // -------------------------------------------------------------------------
    // LAYER 1: Forest Wind (canopy breeze with dual slow organic LFOs)
    // -------------------------------------------------------------------------
    const windSource = ctx.createBufferSource();
    windSource.buffer = noiseBuffer;
    windSource.loop = true;

    const windLowpass = ctx.createBiquadFilter();
    windLowpass.type = 'lowpass';
    windLowpass.frequency.setValueAtTime(360, ctx.currentTime);
    windLowpass.Q.setValueAtTime(0.7, ctx.currentTime);

    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.28, ctx.currentTime);

    // Slow LFO modulating wind filter cutoff (14s breeze cycle)
    const windFilterLfo = ctx.createOscillator();
    windFilterLfo.type = 'sine';
    windFilterLfo.frequency.setValueAtTime(0.072, ctx.currentTime);
    const windFilterDepth = ctx.createGain();
    windFilterDepth.gain.setValueAtTime(160, ctx.currentTime);
    windFilterLfo.connect(windFilterDepth);
    windFilterDepth.connect(windLowpass.frequency);

    // Secondary LFO gently breathing wind gain (9s cycle)
    const windAmpLfo = ctx.createOscillator();
    windAmpLfo.type = 'sine';
    windAmpLfo.frequency.setValueAtTime(0.11, ctx.currentTime);
    const windAmpDepth = ctx.createGain();
    windAmpDepth.gain.setValueAtTime(0.09, ctx.currentTime);
    windAmpLfo.connect(windAmpDepth);
    windAmpDepth.connect(windGain.gain);

    windSource.connect(windLowpass);
    windLowpass.connect(windGain);
    windGain.connect(masterGain);

    windSource.start();
    windFilterLfo.start();
    windAmpLfo.start();

    // -------------------------------------------------------------------------
    // LAYER 2: Soft Water (gentle woodland stream)
    // -------------------------------------------------------------------------
    const waterSource = ctx.createBufferSource();
    waterSource.buffer = noiseBuffer;
    waterSource.loop = true;

    const waterBand = ctx.createBiquadFilter();
    waterBand.type = 'bandpass';
    waterBand.frequency.setValueAtTime(840, ctx.currentTime);
    waterBand.Q.setValueAtTime(1.4, ctx.currentTime);

    const waterWarmth = ctx.createBiquadFilter();
    waterWarmth.type = 'lowpass';
    waterWarmth.frequency.setValueAtTime(1650, ctx.currentTime);

    const waterBus = ctx.createGain();
    waterBus.gain.setValueAtTime(0.16, ctx.currentTime);
    this.waterBus = waterBus;

    const waterLfo = ctx.createOscillator();
    waterLfo.type = 'sine';
    waterLfo.frequency.setValueAtTime(0.24, ctx.currentTime);
    const waterLfoDepth = ctx.createGain();
    waterLfoDepth.gain.setValueAtTime(0.035, ctx.currentTime);
    waterLfo.connect(waterLfoDepth);
    waterLfoDepth.connect(waterBus.gain);

    waterSource.connect(waterBand);
    waterBand.connect(waterWarmth);
    waterWarmth.connect(waterBus);
    waterBus.connect(masterGain);

    waterSource.start(ctx.currentTime, 1.8); // Offset loop phase from wind
    waterLfo.start();

    // -------------------------------------------------------------------------
    // LAYER 3: Distant Forest Bird Reverb Bus
    // -------------------------------------------------------------------------
    const birdBus = ctx.createGain();
    birdBus.gain.setValueAtTime(0.45, ctx.currentTime);
    this.birdBus = birdBus;

    const delay = ctx.createDelay(0.6);
    delay.delayTime.setValueAtTime(0.21, ctx.currentTime);

    const delayTone = ctx.createBiquadFilter();
    delayTone.type = 'lowpass';
    delayTone.frequency.setValueAtTime(1750, ctx.currentTime);

    const delayFeedback = ctx.createGain();
    delayFeedback.gain.setValueAtTime(0.28, ctx.currentTime);

    const delayWet = ctx.createGain();
    delayWet.gain.setValueAtTime(0.32, ctx.currentTime);

    birdBus.connect(masterGain);
    birdBus.connect(delay);
    delay.connect(delayTone);
    delayTone.connect(delayFeedback);
    delayFeedback.connect(delay);
    delayTone.connect(delayWet);
    delayWet.connect(masterGain);

    this.activeSources.push(windSource, windFilterLfo, windAmpLfo, waterSource, waterLfo);
    this.activeNodes.push(
      masterGain,
      windLowpass,
      windGain,
      windFilterDepth,
      windAmpDepth,
      waterBand,
      waterWarmth,
      waterBus,
      waterLfoDepth,
      birdBus,
      delay,
      delayTone,
      delayFeedback,
      delayWet,
    );

    this.isInitialized = true;
    return ctx;
  }

  private scheduleBirdCall(): void {
    if (this.birdTimerId !== null) {
      window.clearTimeout(this.birdTimerId);
      this.birdTimerId = null;
    }

    if (!this.isLit || this.isMuted || this.volume <= 0.01) return;

    const nextDelayMs = 2600 + Math.random() * 4400;
    this.birdTimerId = window.setTimeout(() => {
      if (this.isLit && !this.isMuted && this.volume > 0.01) {
        this.playDistantBirdChirp();
      }
      this.scheduleBirdCall();
    }, nextDelayMs);
  }

  private playDistantBirdChirp(): void {
    const ctx = ecoAudio.getContext();
    if (!ctx || !this.birdBus || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const notes = 2 + Math.floor(Math.random() * 2); // 2 or 3 soft notes
    const baseFreq = 2150 + Math.random() * 950;
    const panVal = (Math.random() * 2 - 1) * 0.65;

    const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.setValueAtTime(panVal, now);
      panner.connect(this.birdBus);
    }
    const targetDest: AudioNode = panner ?? this.birdBus;

    for (let i = 0; i < notes; i += 1) {
      const start = now + i * (0.14 + Math.random() * 0.05);
      const dur = 0.085 + Math.random() * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const lp = ctx.createBiquadFilter();

      osc.type = 'sine';
      const pitchShift = 1 + (Math.random() - 0.35) * 0.22;
      osc.frequency.setValueAtTime(baseFreq * pitchShift, start);
      osc.frequency.exponentialRampToValueAtTime(
        baseFreq * pitchShift * (Math.random() > 0.45 ? 1.18 : 0.86),
        start + dur,
      );

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(3400, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.032 + Math.random() * 0.018, start + dur * 0.28);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(targetDest);

      osc.start(start);
      osc.stop(start + dur + 0.02);
    }
  }

  private scheduleWaterDroplet(): void {
    if (this.dropletTimerId !== null) {
      window.clearTimeout(this.dropletTimerId);
      this.dropletTimerId = null;
    }

    if (!this.isLit || this.isMuted || this.volume <= 0.01) return;

    const nextMs = 1900 + Math.random() * 3200;
    this.dropletTimerId = window.setTimeout(() => {
      if (this.isLit && !this.isMuted && this.volume > 0.01) {
        this.playSoftWaterDroplet();
      }
      this.scheduleWaterDroplet();
    }, nextMs);
  }

  private playSoftWaterDroplet(): void {
    const ctx = ecoAudio.getContext();
    if (!ctx || !this.waterBus || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const startFreq = 680 + Math.random() * 480;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(startFreq * 1.38, now + 0.075);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.024, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(gain);
    gain.connect(this.waterBus);

    osc.start(now);
    osc.stop(now + 0.16);
  }

  private clearStochasticTimers(): void {
    if (this.birdTimerId !== null) {
      window.clearTimeout(this.birdTimerId);
      this.birdTimerId = null;
    }
    if (this.dropletTimerId !== null) {
      window.clearTimeout(this.dropletTimerId);
      this.dropletTimerId = null;
    }
    if (this.stopFadeTimerId !== null) {
      window.clearTimeout(this.stopFadeTimerId);
      this.stopFadeTimerId = null;
    }
  }

  public syncState(isLit: boolean, isMuted: boolean, volume: number): void {
    this.isLit = isLit;
    this.isMuted = isMuted;
    this.volume = Math.max(0, Math.min(1, volume));

    const shouldPlay = this.isLit && !this.isMuted && this.volume > 0.005;

    if (shouldPlay) {
      const ctx = this.ensureGraph();
      if (!ctx || !this.masterGain) return;

      if (this.stopFadeTimerId !== null) {
        window.clearTimeout(this.stopFadeTimerId);
        this.stopFadeTimerId = null;
      }

      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      const targetGain = this.volume * 0.55;
      this.masterGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.38);

      if (this.birdTimerId === null) {
        // Trigger an initial soft bird phrase ~1.2s after illumination
        this.birdTimerId = window.setTimeout(() => {
          if (this.isLit && !this.isMuted) {
            this.playDistantBirdChirp();
          }
          this.scheduleBirdCall();
        }, 1200);
      }

      if (this.dropletTimerId === null) {
        this.scheduleWaterDroplet();
      }
    } else {
      this.clearStochasticTimers();
      if (this.isInitialized && this.masterGain) {
        const ctx = ecoAudio.getContext();
        if (ctx) {
          this.masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.25);
        }
      }
    }
  }

  public dispose(): void {
    this.clearStochasticTimers();
    this.activeSources.forEach((src) => {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Ignore already stopped sources
      }
    });
    this.activeNodes.forEach((node) => {
      try {
        node.disconnect();
      } catch {
        // Ignore
      }
    });
    this.activeSources = [];
    this.activeNodes = [];
    this.masterGain = null;
    this.birdBus = null;
    this.waterBus = null;
    this.isInitialized = false;
  }
}

export const soundscapeEngine = new AmbientSoundscapeEngine();
