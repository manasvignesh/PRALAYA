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
  private droneGain: GainNode | null = null;
  private droneOscs: OscillatorNode[] = [];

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

  private applyVolumes(): void {
    const subScale = this.submerged ? 0.55 : 1;
    const mVol = this.settings.muted ? 0 : this.settings.musicVolume * 0.55 * subScale;
    for (const [key, el] of this.tracks.entries()) {
      el.volume = key === this.activeTrack ? mVol : 0;
    }
    if (this.droneGain && this.ctx) {
      const targetDrone = this.settings.muted ? 0 : this.settings.musicVolume * 0.035 * subScale;
      this.droneGain.gain.setTargetAtTime(targetDrone, this.ctx.currentTime, 0.25);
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
    const vol = Math.max(0, Math.min(0.12, this.settings.sfxVolume * 0.08));
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(vol, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 1.15);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 1.2);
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
}
