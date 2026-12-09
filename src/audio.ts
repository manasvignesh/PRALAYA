import type { AccessibilitySettings, RealityState } from './types';

export type SfxKey =
  | 'step'
  | 'jump'
  | 'land'
  | 'splash'
  | 'bubble'
  | 'rope'
  | 'gate'
  | 'chime'
  | 'rumble'
  | 'resonance'
  | 'spear'
  | 'flare'
  | 'hurt';

export type MusicTrack = 'morning' | 'deluge' | 'ocean' | 'sanctuary' | 'none';

const MUSIC_SOURCES: Record<Exclude<MusicTrack, 'none'>, string> = {
  morning: 'assets/audio/vetravati_morning.mp3',
  deluge: 'assets/audio/pralaya_deluge.mp3',
  ocean: 'assets/audio/ocean_voyage.mp3',
  sanctuary: 'assets/audio/sanctuary_leaf.mp3',
};

export class AudioManager {
  private ctx: AudioContext | null = null;
  private sfxBuffers = new Map<SfxKey, AudioBuffer>();
  private tracks = new Map<Exclude<MusicTrack, 'none'>, HTMLAudioElement>();
  private activeTrack: MusicTrack = 'none';
  private unlocked = false;
  private sfxLoadingStarted = false;
  private settings: AccessibilitySettings;
  private fadeRaf: number | null = null;
  private submerged = false;
  private dialogueDucked = false;
  private stormIntensity = 0;
  private droneGain: GainNode | null = null;
  private droneOscs: OscillatorNode[] = [];
  private stormGain: GainNode | null = null;
  private stormFilter: BiquadFilterNode | null = null;

  constructor(settings: AccessibilitySettings) {
    this.settings = { ...settings };
  }

  public unlock(): void {
    if (this.unlocked) return;
    this.unlocked = true;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      }
    } catch {
      this.ctx = null;
    }

    if (!this.sfxLoadingStarted) {
      this.sfxLoadingStarted = true;
      this.preloadSfx();
    }

    if (this.activeTrack !== 'none') {
      this.playMusic(this.activeTrack);
    }
  }

  private getOrCreateTrack(key: Exclude<MusicTrack, 'none'>): HTMLAudioElement {
    let el = this.tracks.get(key);
    if (!el) {
      el = new Audio(MUSIC_SOURCES[key]);
      el.loop = true;
      el.preload = 'metadata';
      this.tracks.set(key, el);
    }
    return el;
  }

  private preloadSfx(): void {
    if (!this.ctx) return;
    const keys: SfxKey[] = [
      'step',
      'jump',
      'land',
      'splash',
      'bubble',
      'rope',
      'gate',
      'chime',
      'rumble',
      'resonance',
      'spear',
      'flare',
      'hurt',
    ];
    for (const key of keys) {
      fetch(`assets/audio/sfx_${key}.wav`)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((buf) => (buf && this.ctx ? this.ctx.decodeAudioData(buf) : null))
        .then((decoded) => {
          if (decoded) this.sfxBuffers.set(key, decoded);
        })
        .catch(() => {});
    }
  }

  public updateSettings(settings: AccessibilitySettings): void {
    this.settings = { ...settings };
    this.applyVolumes();
  }

  public setSubmerged(isSubmerged: boolean): void {
    if (this.submerged === isSubmerged) return;
    this.submerged = isSubmerged;
    this.applyVolumes();
  }

  public setDialogueDucking(ducked: boolean): void {
    if (this.dialogueDucked === ducked) return;
    this.dialogueDucked = ducked;
    this.applyVolumes();
  }

  public setStormIntensity(intensity: number): void {
    const clamped = Math.max(0, Math.min(1, intensity));
    this.stormIntensity = clamped;
    if (clamped > 0.05 && this.unlocked && this.ctx && !this.stormGain) {
      this.initStormBed();
    }
    this.applyVolumes();
  }

  private initStormBed(): void {
    if (!this.ctx || this.stormGain) return;
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = last * 1.8;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.7;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();
    this.stormFilter = filter;
    this.stormGain = gain;
  }

  private applyVolumes(): void {
    const subScale = this.submerged ? 0.55 : 1;
    const duckScale = this.dialogueDucked ? 0.52 : 1;
    const mVol = this.settings.muted ? 0 : this.settings.musicVolume * 0.55 * subScale * duckScale;
    for (const [key, el] of this.tracks.entries()) {
      el.volume = key === this.activeTrack ? mVol : 0;
    }
    if (this.droneGain && this.ctx) {
      const targetDrone = this.settings.muted ? 0 : this.settings.musicVolume * 0.035 * subScale * duckScale;
      this.droneGain.gain.setTargetAtTime(targetDrone, this.ctx.currentTime, 0.25);
    }
    if (this.stormGain && this.ctx) {
      const targetStorm = this.settings.muted
        ? 0
        : this.settings.sfxVolume * 0.14 * this.stormIntensity * (this.submerged ? 0.3 : 1) * duckScale;
      this.stormGain.gain.setTargetAtTime(targetStorm, this.ctx.currentTime, 0.35);
      if (this.stormFilter) {
        this.stormFilter.frequency.setTargetAtTime(260 + this.stormIntensity * 420, this.ctx.currentTime, 0.4);
      }
    }
  }

  /**
   * Subtle Sa-Pa tanpura acoustic harmonic bed active on peaceful & contemplative tracks.
   */
  private syncTanpuraDrone(track: MusicTrack): void {
    if (!this.ctx) return;
    const shouldPlay = track === 'morning' || track === 'sanctuary';
    if (!shouldPlay) {
      if (this.droneGain) {
        this.droneGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.35);
      }
      return;
    }

    if (this.droneOscs.length === 0) {
      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 520;
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      // Sa (146.83 Hz D3), Pa (220 Hz A3), upper Sa (293.66 Hz D4)
      for (const freq of [146.83, 220.0, 293.66]) {
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        osc.connect(filter);
        osc.start();
        this.droneOscs.push(osc);
      }
      this.droneGain = gain;
    }
    this.applyVolumes();
  }

  public playMusic(track: MusicTrack): void {
    if (this.fadeRaf !== null) {
      cancelAnimationFrame(this.fadeRaf);
      this.fadeRaf = null;
    }
    this.activeTrack = track;
    if (!this.unlocked) return;

    this.syncTanpuraDrone(track);

    const subScale = this.submerged ? 0.55 : 1;
    const mVol = this.settings.muted ? 0 : this.settings.musicVolume * 0.55 * subScale;
    for (const [key, el] of this.tracks.entries()) {
      if (key !== track && !el.paused) {
        el.pause();
      }
    }
    if (track === 'none') return;

    const target = this.getOrCreateTrack(track);
    target.volume = mVol;
    if (target.paused) {
      target.play().catch(() => {});
    }
  }

  public fadeMusicOut(durationMs = 2200): void {
    if (this.droneGain && this.ctx) {
      this.droneGain.gain.setTargetAtTime(0, this.ctx.currentTime, durationMs / 2500);
    }
    if (this.activeTrack === 'none') return;
    const active = this.tracks.get(this.activeTrack);
    if (!active) {
      this.activeTrack = 'none';
      return;
    }
    const startVol = active.volume;
    const start = performance.now();
    const step = () => {
      const t = Math.min(1, (performance.now() - start) / durationMs);
      active.volume = Math.max(0, startVol * (1 - t));
      if (t < 1) {
        this.fadeRaf = requestAnimationFrame(step);
      } else {
        active.pause();
        this.activeTrack = 'none';
        this.fadeRaf = null;
      }
    };
    this.fadeRaf = requestAnimationFrame(step);
  }

  /**
   * Acoustic Resonance harmonic chord differentiating State A (Present), State B (Remembered), and State C (Previous Creation).
   */
  public playResonanceChord(state: RealityState): void {
    this.playSfx('resonance', 0.03, 0.85);
    if (!this.unlocked || this.settings.muted || !this.ctx) return;
    const freqs =
      state === 'A' ? [293.66, 440.0] : state === 'B' ? [293.66, 392.0, 587.33] : [261.63, 392.0, 523.25];
    const now = this.ctx.currentTime;
    const vol = Math.max(0.001, Math.min(0.12, this.settings.sfxVolume * 0.08));
    for (const f of freqs) {
      try {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.exponentialRampToValueAtTime(vol, now + 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 1.2);
      } catch {
        // Ignore AudioParam ramp boundaries
      }
    }
  }

  public playSfx(key: SfxKey, rateJitter = 0.08, volumeScale = 1): void {
    if (!this.unlocked || this.settings.muted || !this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const buffer = this.sfxBuffers.get(key);
    if (!buffer) return;

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = 1 + (Math.random() * 2 - 1) * rateJitter;

    const gain = this.ctx.createGain();
    const subAtten = this.submerged && key !== 'bubble' && key !== 'splash' ? 0.6 : 1;
    gain.gain.value = Math.max(0, Math.min(1, this.settings.sfxVolume * volumeScale * 0.75 * subAtten));
    src.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(0);
  }

  public playWeaponSfx(
    kind: 'thrust' | 'sweep' | 'heavy' | 'clash' | 'parry' | 'tether' | 'harpoon'
  ): void {
    if (!this.unlocked || this.settings.muted || !this.ctx) return;
    if (kind === 'thrust') {
      this.playSfx('spear', 0.09, 0.72);
    } else if (kind === 'sweep') {
      this.playSfx('spear', 0.06, 0.85);
      this.playSfx('rope', 0.1, 0.4);
    } else if (kind === 'heavy') {
      this.playSfx('spear', 0.04, 1.0);
      this.playTone(130, 0.16, 'triangle', 0.11);
    } else if (kind === 'clash') {
      this.playSfx('gate', 0.12, 0.32);
      this.playTone(540, 0.1, 'sine', 0.09);
    } else if (kind === 'parry') {
      this.playSfx('chime', 0.04, 0.65);
      this.playTone(880, 0.18, 'sine', 0.12);
    } else if (kind === 'tether') {
      this.playSfx('rope', 0.06, 0.85);
      this.playTone(330, 0.12, 'triangle', 0.07);
    } else if (kind === 'harpoon') {
      this.playSfx('spear', 0.05, 0.9);
      this.playSfx('splash', 0.1, 0.45);
    }
  }

  /**
   * Signature Grove Games organic studio intro motif:
   * soft cedar tap followed by a warm resonant G–D–B–A natural chord.
   */
  public playStudioIntro(): void {
    if (!this.unlocked || this.settings.muted || !this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const now = this.ctx.currentTime;
    const baseVol = Math.max(0.02, Math.min(0.14, this.settings.sfxVolume * 0.12));

    // Gentle wooden root pulse
    const tap = this.ctx.createOscillator();
    const tapGain = this.ctx.createGain();
    tap.type = 'triangle';
    tap.frequency.setValueAtTime(146.83, now);
    tap.frequency.exponentialRampToValueAtTime(98.0, now + 0.14);
    tapGain.gain.setValueAtTime(0.001, now);
    tapGain.gain.exponentialRampToValueAtTime(baseVol * 0.75, now + 0.015);
    tapGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.24);
    tap.connect(tapGain);
    tapGain.connect(this.ctx.destination);
    tap.start(now);
    tap.stop(now + 0.26);

    // Unfolding organic canopy triad (D4 -> G4 -> B4 -> A4 gentle bell-flute sustain)
    const notes = [
      { f: 293.66, t: 0.16, d: 1.5, type: 'sine' as OscillatorType, scale: 0.68 },
      { f: 392.0, t: 0.34, d: 1.6, type: 'sine' as OscillatorType, scale: 0.72 },
      { f: 493.88, t: 0.56, d: 1.7, type: 'triangle' as OscillatorType, scale: 0.44 },
      { f: 440.0, t: 0.86, d: 1.85, type: 'sine' as OscillatorType, scale: 0.56 },
    ];
    for (const n of notes) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = n.type;
      osc.frequency.setValueAtTime(n.f, now + n.t);
      g.gain.setValueAtTime(0.0008, now + n.t);
      g.gain.exponentialRampToValueAtTime(baseVol * n.scale, now + n.t + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0004, now + n.t + n.d);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.05);
    }
  }

  /** Restrained tactile wood/copper UI interaction feedback */
  public playUiSfx(kind: 'hover' | 'click' | 'open'): void {
    if (!this.unlocked || this.settings.muted || !this.ctx) return;
    if (kind === 'hover') {
      this.playTone(460, 0.045, 'triangle', 0.035);
    } else if (kind === 'open') {
      this.playTone(392, 0.09, 'sine', 0.065);
      setTimeout(() => this.playTone(587.33, 0.12, 'sine', 0.05), 45);
    } else {
      this.playTone(320, 0.06, 'triangle', 0.07);
      this.playTone(640, 0.09, 'sine', 0.045);
    }
  }

  private playTone(freq: number, durSec: number, type: OscillatorType, maxGain: number): void {
    if (!this.ctx || this.settings.muted || this.settings.sfxVolume <= 0.001) return;
    try {
      const now = this.ctx.currentTime;
      const peak = Math.max(0.0012, maxGain * this.settings.sfxVolume);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(peak, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0005, now + Math.max(0.04, durSec));
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + durSec + 0.02);
    } catch {
      // Ignore AudioParam ramp errors on suspended contexts
    }
  }
}
