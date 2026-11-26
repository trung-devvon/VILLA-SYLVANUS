import * as THREE from "three";

/**
 * 5-Layer Procedural Spatial Cinema Audio Engine (pure Web Audio API):
 * 1) Dual-band Pine Forest Wind (modulated brown/pink breeze + canopy shimmer)
 * 2) Diurnal Wildlife: FM mountain birds at dawn/day <-> nocturnal crickets at twilight
 * 3) Infinity Pool Cascade & Water Droplets near weir
 * 4) Realistic Filtered Noise-Burst Hearth Crackles & Warm Sub-Rumble
 * 5) Ultra-soft Warm Harmonic Pad + Tactile UI Acoustic Foley
 */
class SpatialForestAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private waterGain: GainNode | null = null;
  private fireGain: GainNode | null = null;
  private wildlifeGain: GainNode | null = null;
  private padGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private timers: number[] = [];
  private activeNodes: AudioScheduledSourceNode[] = [];
  private currentDayPhase = 0.2;
  private currentInside = false;
  private running = false;
  private unloadRegistered = false;

  // Reusable world-space sound anchors (zero allocations in updateSpatialMix)
  private readonly poolCenter = new THREE.Vector3(-2.5, 0, -10.5);
  private readonly hearthPos = new THREE.Vector3(-8.0, 1.0, -1.6);
  private readonly firePitPos = new THREE.Vector3(8.7, 0.6, -10.5);

  private readonly handleBeforeUnload = (): void => {
    this.dispose();
  };

  start(): void {
    if (this.running) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.unloadRegistered && typeof window !== "undefined") {
      window.addEventListener("beforeunload", this.handleBeforeUnload);
      window.addEventListener("pagehide", this.handleBeforeUnload);
      this.unloadRegistered = true;
    }

    if (!this.ctx || this.ctx.state === "closed") {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }

    // If audio graph was already initialized and only suspended by stop(), resume cleanly
    if (this.masterGain && this.noiseBuffer && this.timers.length === 0) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(0.36, now, 0.25);
      this.running = true;
      this.registerTimers();
      return;
    }

    const ctx = this.ctx;
    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
    this.masterGain.gain.exponentialRampToValueAtTime(0.36, ctx.currentTime + 1.1);
    this.masterGain.connect(ctx.destination);

    // 4-second looping pink/brown noise buffer
    const bufferSize = ctx.sampleRate * 4;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.08) * 0.5;
    }
    this.noiseBuffer = noiseBuffer;

    // 1) Dual-band Pine Wind
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuffer;
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 310;
    windFilter.Q.value = 1.3;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.12;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 135;
    lfo.connect(lfoGain);
    lfoGain.connect(windFilter.frequency);

    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.42;
    windSrc.connect(windFilter);
    windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    windSrc.start();
    lfo.start();
    this.activeNodes.push(windSrc, lfo);

    // 2) Infinity Pool Cascade & Water Lap
    const waterSrc = ctx.createBufferSource();
    waterSrc.buffer = noiseBuffer;
    waterSrc.loop = true;

    const waterFilter = ctx.createBiquadFilter();
    waterFilter.type = "bandpass";
    waterFilter.frequency.value = 1100;
    waterFilter.Q.value = 0.78;

    this.waterGain = ctx.createGain();
    this.waterGain.gain.value = 0.12;
    waterSrc.connect(waterFilter);
    waterFilter.connect(this.waterGain);
    this.waterGain.connect(this.masterGain);
    waterSrc.start();
    this.activeNodes.push(waterSrc);

    // 3) Hearth Ember Sub-Rumble + Real Noise-Burst Crackles
    const hearthSrc = ctx.createBufferSource();
    hearthSrc.buffer = noiseBuffer;
    hearthSrc.loop = true;

    const hearthLP = ctx.createBiquadFilter();
    hearthLP.type = "lowpass";
    hearthLP.frequency.value = 180;

    this.fireGain = ctx.createGain();
    this.fireGain.gain.value = 0.04;
    hearthSrc.connect(hearthLP);
    hearthLP.connect(this.fireGain);
    this.fireGain.connect(this.masterGain);
    hearthSrc.start();
    this.activeNodes.push(hearthSrc);

    // 4) Diurnal Wildlife: Forest Birds (day) <-> Nocturnal Crickets (twilight)
    this.wildlifeGain = ctx.createGain();
    this.wildlifeGain.gain.value = 0.16;
    this.wildlifeGain.connect(this.masterGain);

    // 5) Ultra-soft Warm Harmonic Pad (D3 + A3 + E4)
    this.padGain = ctx.createGain();
    this.padGain.gain.value = 0.015;
    this.padGain.connect(this.masterGain);

    const padFilter = ctx.createBiquadFilter();
    padFilter.type = "lowpass";
    padFilter.frequency.value = 520;
    padFilter.connect(this.padGain);

    [146.83, 220.0, 329.63].forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = 0.32;
      osc.connect(g);
      g.connect(padFilter);
      osc.start();
      this.activeNodes.push(osc);
    });

    this.running = true;
    this.registerTimers();
  }

  private registerTimers(): void {
    if (this.timers.length > 0) return;

    const fireCrackleId = window.setInterval(() => {
      if (!this.ctx || !this.fireGain || !this.noiseBuffer || !this.running) return;
      if (this.fireGain.gain.value < 0.04) return;
      if (Math.random() > 0.52) return;

      const now = this.ctx.currentTime;
      const burst = this.ctx.createBufferSource();
      burst.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1800 + Math.random() * 2800;
      bp.Q.value = 2.8;

      const env = this.ctx.createGain();
      const peak = 0.18 * (0.4 + Math.random() * 0.6);
      env.gain.setValueAtTime(0.001, now);
      env.gain.exponentialRampToValueAtTime(peak, now + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0005, now + 0.028 + Math.random() * 0.022);

      burst.connect(bp);
      bp.connect(env);
      env.connect(this.fireGain);
      burst.start(now, Math.random() * 3.2, 0.06);
    }, 165);
    this.timers.push(fireCrackleId);

    const wildlifeId = window.setInterval(() => {
      if (!this.ctx || !this.wildlifeGain || !this.running) return;
      const now = this.ctx.currentTime;

      if (this.currentDayPhase < 0.65) {
        // Daytime Pine Songbird (2-3 gentle FM chirps)
        if (Math.random() > 0.48) return;
        const notes = Math.random() > 0.4 ? 3 : 2;
        const baseFreq = 2100 + Math.random() * 1100;
        for (let n = 0; n < notes; n++) {
          const t0 = now + n * 0.14;
          const osc = this.ctx.createOscillator();
          const mod = this.ctx.createOscillator();
          const modGain = this.ctx.createGain();
          const env = this.ctx.createGain();

          osc.type = "sine";
          osc.frequency.setValueAtTime(baseFreq * (1 + n * 0.08), t0);
          osc.frequency.exponentialRampToValueAtTime(baseFreq * (1.18 + Math.random() * 0.12), t0 + 0.085);

          mod.frequency.value = 28;
          modGain.gain.value = 120;
          mod.connect(modGain);
          modGain.connect(osc.frequency);

          env.gain.setValueAtTime(0.0001, t0);
          env.gain.exponentialRampToValueAtTime(0.055, t0 + 0.02);
          env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.1);

          osc.connect(env);
          env.connect(this.wildlifeGain);
          osc.start(t0);
          mod.start(t0);
          osc.stop(t0 + 0.11);
          mod.stop(t0 + 0.11);
        }
      } else {
        // Twilight Forest Crickets (soft rhythmic 4.1kHz pulses)
        if (Math.random() > 0.62) return;
        for (let p = 0; p < 4; p++) {
          const t0 = now + p * 0.055;
          const osc = this.ctx.createOscillator();
          const env = this.ctx.createGain();
          osc.type = "sine";
          osc.frequency.value = 4150 + Math.random() * 140;
          env.gain.setValueAtTime(0.0001, t0);
          env.gain.exponentialRampToValueAtTime(0.024, t0 + 0.01);
          env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.038);
          osc.connect(env);
          env.connect(this.wildlifeGain);
          osc.start(t0);
          osc.stop(t0 + 0.042);
        }
      }
    }, 1150);
    this.timers.push(wildlifeId);

    // Subtle Water Droplets near Pool Weir
    const dropletId = window.setInterval(() => {
      if (!this.ctx || !this.waterGain || !this.running) return;
      if (this.waterGain.gain.value < 0.22 || Math.random() > 0.45) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      const f = 620 + Math.random() * 580;
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.45, now + 0.065);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(0.045, now + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
      osc.connect(env);
      env.connect(this.waterGain);
      osc.start(now);
      osc.stop(now + 0.08);
    }, 680);
    this.timers.push(dropletId);
  }

  setVisibilitySuspended(hidden: boolean): void {
    if (!this.ctx || !this.running) return;
    if (hidden && this.ctx.state === "running") {
      void this.ctx.suspend();
    } else if (!hidden && this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
  }

  stop(): void {
    if (!this.running || !this.ctx || !this.masterGain) return;
    this.running = false;
    this.timers.forEach((id) => clearInterval(id));
    this.timers = [];
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(0.0001, now, 0.25);
    window.setTimeout(() => {
      if (!this.running && this.ctx && this.ctx.state === "running") {
        void this.ctx.suspend();
      }
    }, 650);
  }

  dispose(): void {
    this.running = false;
    this.timers.forEach((id) => clearInterval(id));
    this.timers = [];
    for (const node of this.activeNodes) {
      try {
        node.stop();
        node.disconnect();
      } catch {
        // Ignore already-stopped AudioScheduledSourceNode
      }
    }
    this.activeNodes = [];
    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // Ignore
      }
    }
    this.masterGain = null;
    this.windGain = null;
    this.waterGain = null;
    this.fireGain = null;
    this.wildlifeGain = null;
    this.padGain = null;
    this.noiseBuffer = null;

    if (this.ctx) {
      if (this.ctx.state !== "closed") {
        void this.ctx.close();
      }
      this.ctx = null;
    }

    if (this.unloadRegistered && typeof window !== "undefined") {
      window.removeEventListener("beforeunload", this.handleBeforeUnload);
      window.removeEventListener("pagehide", this.handleBeforeUnload);
      this.unloadRegistered = false;
    }
  }

  playUiCue(kind: "chapter" | "hotspot" | "mode" = "mode"): void {
    if (!this.running || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = "sine";
    const freq = kind === "chapter" ? 440 : kind === "hotspot" ? 587.33 : 523.25;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.015, now + 0.14);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.045, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  updateSpatialMix(cameraPos: THREE.Vector3, dayPhase = 0.25): void {
    this.currentDayPhase = dayPhase;
    if (!this.running || !this.ctx || !this.windGain || !this.waterGain || !this.fireGain) return;

    const insideVilla =
      cameraPos.x > -10.5 &&
      cameraPos.x < 10.5 &&
      cameraPos.z > -6.0 &&
      cameraPos.z < 5.5 &&
      cameraPos.y < 7.8;
    this.currentInside = insideVilla;

    const poolDist = cameraPos.distanceTo(this.poolCenter);
    const waterMix = THREE.MathUtils.clamp(1 - (poolDist - 5) / 18, 0.05, 0.56);

    const fireDist = Math.min(cameraPos.distanceTo(this.hearthPos), cameraPos.distanceTo(this.firePitPos));
    const fireMix = THREE.MathUtils.clamp(1 - (fireDist - 2.5) / 12, 0.01, 0.58);

    const windMix = this.currentInside ? 0.13 : 0.48;
    const wildlifeMix = this.currentInside ? 0.06 : 0.22;
    const padMix = 0.012 + THREE.MathUtils.smoothstep(dayPhase, 0.55, 0.95) * 0.022;

    const now = this.ctx.currentTime;
    this.windGain.gain.setTargetAtTime(windMix, now, 0.2);
    this.waterGain.gain.setTargetAtTime(waterMix, now, 0.2);
    this.fireGain.gain.setTargetAtTime(fireMix, now, 0.2);
    if (this.wildlifeGain) this.wildlifeGain.gain.setTargetAtTime(wildlifeMix, now, 0.25);
    if (this.padGain) this.padGain.gain.setTargetAtTime(padMix, now, 0.35);
  }
}

export const spatialAudio = new SpatialForestAudioEngine();
