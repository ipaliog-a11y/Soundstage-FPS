import * as THREE from 'three';
import { PropSoundEffect, RoomId } from '../types/soundstage';

interface AmbientNodes {
  stop: () => void;
}

export class SpatialAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private activeRoom: RoomId = 'central-perk';
  private activeAmbience: AmbientNodes[] = [];
  private muted = false;
  private volume = 0.65;
  private initialized = false;

  public unlockAndStart(roomId: RoomId): boolean {
    this.activeRoom = roomId;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
      this.initialized = true;
      this.buildRoomAmbience(roomId);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.initialized;
  }

  public isInitialized(): boolean {
    return this.initialized;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, now, 0.06);
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.ctx && this.masterGain && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.06);
    }
  }

  public switchRoom(roomId: RoomId) {
    this.activeRoom = roomId;
    if (!this.ctx || !this.masterGain) return;
    this.stopAmbience();
    this.buildRoomAmbience(roomId);
  }

  public updateListener(pos: THREE.Vector3, forward: THREE.Vector3, up: THREE.Vector3) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const listener = this.ctx.listener;
    const now = this.ctx.currentTime;

    if (listener.positionX) {
      listener.positionX.setTargetAtTime(pos.x, now, 0.02);
      listener.positionY.setTargetAtTime(pos.y, now, 0.02);
      listener.positionZ.setTargetAtTime(pos.z, now, 0.02);
      listener.forwardX.setTargetAtTime(forward.x, now, 0.02);
      listener.forwardY.setTargetAtTime(forward.y, now, 0.02);
      listener.forwardZ.setTargetAtTime(forward.z, now, 0.02);
      listener.upX.setTargetAtTime(up.x, now, 0.02);
      listener.upY.setTargetAtTime(up.y, now, 0.02);
      listener.upZ.setTargetAtTime(up.z, now, 0.02);
    } else {
      listener.setPosition(pos.x, pos.y, pos.z);
      listener.setOrientation(forward.x, forward.y, forward.z, up.x, up.y, up.z);
    }
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Warm pink-ish noise
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private createPanner(pos: [number, number, number], refDistance = 1.8): PannerNode {
    const ctx = this.ctx!;
    const panner = ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = refDistance;
    panner.maxDistance = 16;
    panner.rolloffFactor = 1.25;
    panner.positionX.value = pos[0];
    panner.positionY.value = pos[1];
    panner.positionZ.value = pos[2];
    panner.connect(this.masterGain!);
    return panner;
  }

  private createFilteredNoiseEmitter(
    pos: [number, number, number],
    filterType: BiquadFilterType,
    freq: number,
    q: number,
    gainVal: number,
    lfoRate = 0.25,
    lfoDepth = 0.25
  ): AmbientNodes {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer!;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    filter.Q.value = q;

    const gain = ctx.createGain();
    gain.gain.value = gainVal;

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = lfoRate;
    lfoGain.gain.value = gainVal * lfoDepth;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);

    const panner = this.createPanner(pos, 1.6);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(panner);

    src.start();
    lfo.start();

    return {
      stop: () => {
        try {
          src.stop();
          lfo.stop();
          src.disconnect();
          lfo.disconnect();
          panner.disconnect();
        } catch {
          // Ignore already-stopped nodes
        }
      },
    };
  }

  private createToneHumEmitter(
    pos: [number, number, number],
    baseFreq: number,
    gainVal: number
  ): AmbientNodes {
    const ctx = this.ctx!;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.value = baseFreq;
    osc2.frequency.value = baseFreq * 2;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = baseFreq * 3;

    const gain = ctx.createGain();
    gain.gain.value = gainVal;

    const panner = this.createPanner(pos, 1.3);
    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(panner);

    osc1.start();
    osc2.start();

    return {
      stop: () => {
        try {
          osc1.stop();
          osc2.stop();
          osc1.disconnect();
          osc2.disconnect();
          panner.disconnect();
        } catch {
          // Ignore
        }
      },
    };
  }

  private buildRoomAmbience(roomId: RoomId) {
    if (!this.ctx || !this.noiseBuffer) return;

    if (roomId === 'central-perk') {
      // 1. Espresso machine steam & boiler warmth near left counter
      this.activeAmbience.push(
        this.createFilteredNoiseEmitter([-3.8, 1.35, -0.65], 'bandpass', 2400, 1.6, 0.08, 0.35, 0.4)
      );
      // 2. Cozy low coffeehouse room murmur around central lounge
      this.activeAmbience.push(
        this.createFilteredNoiseEmitter([0.0, 1.2, -1.2], 'bandpass', 420, 0.9, 0.14, 0.18, 0.25)
      );
      // 3. Soft Greenwich Village street airflow outside storefront bay window
      this.activeAmbience.push(
        this.createFilteredNoiseEmitter([0.0, 1.7, -4.4], 'lowpass', 240, 0.7, 0.12, 0.12, 0.3)
      );
    } else {
      // Apartment 5A:
      // 1. Vintage refrigerator hum in kitchen
      this.activeAmbience.push(this.createToneHumEmitter([-4.05, 1.1, -3.5], 60, 0.032));
      // 2. Upper West Side distant traffic murmur outside right windows
      this.activeAmbience.push(
        this.createFilteredNoiseEmitter([4.45, 1.6, -0.6], 'lowpass', 280, 0.8, 0.11, 0.14, 0.35)
      );
      // 3. Soft apartment room tone + faint computer cooling air at desk
      this.activeAmbience.push(
        this.createFilteredNoiseEmitter([3.6, 1.0, -3.4], 'bandpass', 880, 1.5, 0.03, 0.2, 0.15)
      );
    }
  }

  private stopAmbience() {
    this.activeAmbience.forEach((a) => a.stop());
    this.activeAmbience = [];
  }

  public playPropEffect(effect: PropSoundEffect, pos: [number, number, number]) {
    if (!this.ctx) {
      this.unlockAndStart(this.activeRoom);
    }
    if (!this.ctx || !this.masterGain || this.muted) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const panner = this.createPanner(pos, 2.2);

    switch (effect) {
      case 'espresso-steam': {
        if (!this.noiseBuffer) break;
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.setValueAtTime(3200, now);
        hp.frequency.exponentialRampToValueAtTime(1600, now + 1.15);
        hp.Q.value = 1.4;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.45, now + 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
        src.connect(hp).connect(g).connect(panner);
        src.start(now);
        src.stop(now + 1.3);
        break;
      }

      case 'guitar-strum': {
        // Warm acoustic Gmaj7 arpeggio strum
        const notes = [196.0, 246.94, 293.66, 369.99, 493.88];
        notes.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const osc2 = ctx.createOscillator();
          osc.type = 'triangle';
          osc2.type = 'sine';
          osc.frequency.value = freq;
          osc2.frequency.value = freq * 2;

          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(2200, now + i * 0.055);
          lp.frequency.exponentialRampToValueAtTime(420, now + i * 0.055 + 1.6);

          const g = ctx.createGain();
          const t0 = now + i * 0.055;
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.linearRampToValueAtTime(0.14, t0 + 0.012);
          g.gain.exponentialRampToValueAtTime(0.0005, t0 + 1.7);

          osc.connect(lp);
          osc2.connect(lp);
          lp.connect(g).connect(panner);
          osc.start(t0);
          osc2.start(t0);
          osc.stop(t0 + 1.75);
          osc2.stop(t0 + 1.75);
        });
        break;
      }

      case 'mug-clink': {
        [1820, 2740, 4120].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = freq;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.14 / (idx + 1), now);
          g.gain.exponentialRampToValueAtTime(0.0005, now + 0.28 - idx * 0.04);
          osc.connect(g).connect(panner);
          osc.start(now);
          osc.stop(now + 0.3);
        });
        break;
      }

      case 'sofa-creak': {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(115, now);
        osc.frequency.exponentialRampToValueAtTime(52, now + 0.32);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.24, now + 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        osc.connect(g).connect(panner);
        osc.start(now);
        osc.stop(now + 0.42);
        break;
      }

      case 'chalk-write': {
        if (!this.noiseBuffer) break;
        [0, 0.16].forEach((offset) => {
          const src = ctx.createBufferSource();
          src.buffer = this.noiseBuffer!;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 1950 + offset * 600;
          bp.Q.value = 3.2;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.001, now + offset);
          g.gain.linearRampToValueAtTime(0.26, now + offset + 0.03);
          g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.13);
          src.connect(bp).connect(g).connect(panner);
          src.start(now + offset);
          src.stop(now + offset + 0.15);
        });
        break;
      }

      case 'street-bell': {
        [1046.5, 1318.5, 1568.0].forEach((freq, idx) => {
          const t0 = now + idx * 0.09;
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = freq;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.18, t0);
          g.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.85);
          osc.connect(g).connect(panner);
          osc.start(t0);
          osc.stop(t0 + 0.9);
        });
        break;
      }

      case 'intercom-buzz': {
        // Classic 1990s NYC apartment buzzer (double buzz)
        [0, 0.36].forEach((offset) => {
          const osc = ctx.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.value = 118;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 620;
          bp.Q.value = 1.8;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.001, now + offset);
          g.gain.linearRampToValueAtTime(0.24, now + offset + 0.015);
          g.gain.setValueAtTime(0.22, now + offset + 0.22);
          g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.27);
          osc.connect(bp).connect(g).connect(panner);
          osc.start(now + offset);
          osc.stop(now + offset + 0.28);
        });
        break;
      }

      case 'slap-bass': {
        // Playful 1990s funk slap-bass motif
        const motif: Array<[number, number, number]> = [
          [82.41, 0.0, 0.14],
          [98.0, 0.15, 0.11],
          [110.0, 0.27, 0.14],
          [146.83, 0.42, 0.12],
          [123.47, 0.56, 0.26],
        ];
        motif.forEach(([freq, offset, dur]) => {
          const t0 = now + offset;
          const osc = ctx.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq * 1.04, t0);
          osc.frequency.exponentialRampToValueAtTime(freq, t0 + 0.04);

          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(2400, t0);
          lp.frequency.exponentialRampToValueAtTime(340, t0 + dur);
          lp.Q.value = 4.5;

          const g = ctx.createGain();
          g.gain.setValueAtTime(0.001, t0);
          g.gain.linearRampToValueAtTime(0.28, t0 + 0.008);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + dur + 0.05);

          osc.connect(lp).connect(g).connect(panner);
          osc.start(t0);
          osc.stop(t0 + dur + 0.06);
        });
        break;
      }

      case 'bike-bell': {
        [0, 0.12].forEach((offset) => {
          const t0 = now + offset;
          [2120, 4280].forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            osc.type = 'sine';
            osc.frequency.value = freq;
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.16 / (idx + 1), t0);
            g.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.45);
            osc.connect(g).connect(panner);
            osc.start(t0);
            osc.stop(t0 + 0.48);
          });
        });
        break;
      }

      case 'cereal-pour': {
        if (!this.noiseBuffer) break;
        for (let i = 0; i < 6; i++) {
          const t0 = now + i * 0.075;
          const src = ctx.createBufferSource();
          src.buffer = this.noiseBuffer;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 2600 + (i % 3) * 700;
          bp.Q.value = 2.0;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.001, t0);
          g.gain.linearRampToValueAtTime(0.22, t0 + 0.015);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.09);
          src.connect(bp).connect(g).connect(panner);
          src.start(t0);
          src.stop(t0 + 0.1);
        }
        break;
      }

      case 'computer-boot': {
        // Warm classic 90s major triad startup chime
        [261.63, 329.63, 392.0, 523.25].forEach((freq) => {
          const osc = ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.value = freq;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.001, now);
          g.gain.linearRampToValueAtTime(0.09, now + 0.03);
          g.gain.exponentialRampToValueAtTime(0.0005, now + 1.1);
          osc.connect(g).connect(panner);
          osc.start(now);
          osc.stop(now + 1.15);
        });
        break;
      }

      case 'fridge-hum': {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(92, now);
        osc.frequency.exponentialRampToValueAtTime(60, now + 0.6);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.18, now + 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
        osc.connect(g).connect(panner);
        osc.start(now);
        osc.stop(now + 0.8);
        break;
      }
    }

    // Clean up panner after effect finishes
    window.setTimeout(() => {
      try {
        panner.disconnect();
      } catch {
        // Ignore
      }
    }, 2200);
  }

  public dispose() {
    this.stopAmbience();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.masterGain = null;
    this.noiseBuffer = null;
    this.initialized = false;
  }
}
