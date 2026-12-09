import type { AccessibilitySettings, DialogueLine, VoiceLanguage } from './types';
import { BUNDLED_VOICE_FILES, lookupVoiceFileByText } from './voiceScript';

export interface VoiceHooks {
  onMusicDuck?: (ducked: boolean) => void;
  onPlaybackEnded?: (lineId: string) => void;
}

/**
 * Offline-first character voice playback manager.
 * Plays pre-recorded local assets under assets/voice/<lang>/<file> with graceful subtitle-only fallback,
 * zero overlap guarantees, pause/resume support, and non-repetition memory for world commentary.
 */
export class VoiceManager {
  private activeAudio: HTMLAudioElement | null = null;
  private activeLineId: string | null = null;
  private lastLine: DialogueLine | null = null;
  private playedOnceIds = new Set<string>();
  private missingAssetCache = new Set<string>();
  private settings: AccessibilitySettings;
  private paused = false;

  constructor(settings: AccessibilitySettings, private hooks: VoiceHooks = {}) {
    this.settings = { ...settings };
  }

  public updateSettings(settings: AccessibilitySettings): void {
    this.settings = { ...settings };
    if (this.activeAudio) {
      const targetVol = this.computeVolume();
      this.activeAudio.volume = targetVol;
    }
  }

  public hydratePlayedLines(ids: string[]): void {
    this.playedOnceIds = new Set(ids);
  }

  public getPlayedLines(): string[] {
    return Array.from(this.playedOnceIds);
  }

  public hasPlayed(id: string): boolean {
    return this.playedOnceIds.has(id);
  }

  public getAssetUrl(line: DialogueLine, lang: VoiceLanguage = this.settings.voiceLanguage || 'en'): string | null {
    let file = line.voiceAsset || null;
    if (!file && line.id) {
      const idCandidate = `${line.id}.mp3`;
      if (BUNDLED_VOICE_FILES.has(`${lang}/${idCandidate}`) || BUNDLED_VOICE_FILES.has(`en/${idCandidate}`)) {
        file = idCandidate;
      }
    }
    if (!file) {
      file = lookupVoiceFileByText(line.text);
    }
    if (!file && line.id) {
      file = `${line.id}.mp3`;
    }
    if (!file) return null;
    if (file.startsWith('assets/') || file.startsWith('/')) return file;
    return `assets/voice/${lang}/${file}`;
  }

  private computeVolume(): number {
    if (this.settings.muted) return 0;
    const v = Number.isFinite(this.settings.voiceVolume) ? this.settings.voiceVolume : 0.85;
    return Math.max(0, Math.min(1, v));
  }

  public replayCurrent(): boolean {
    if (!this.lastLine) return false;
    return this.playLine({ ...this.lastLine, allowRepeat: true });
  }

  public playLine(line: DialogueLine): boolean {
    this.stop();
    if (line.id && line.allowRepeat === false && this.playedOnceIds.has(line.id)) {
      return false;
    }
    this.lastLine = line;
    if (line.id) {
      this.playedOnceIds.add(line.id);
    }

    const lang = this.settings.voiceLanguage || 'en';
    const url = this.getAssetUrl(line, lang);
    const baseName = url ? url.split('/').pop() ?? '' : '';
    const registryKey = `${lang}/${baseName}`;
    const hasLocalAsset = Boolean(url && BUNDLED_VOICE_FILES.has(registryKey));
    if (!url || !hasLocalAsset || this.missingAssetCache.has(url) || typeof Audio === 'undefined') {
      // Subtitle-only fallback: signal gentle music ducking cleanly without firing missing-asset 404 fetches
      this.activeLineId = line.id ?? null;
      this.hooks.onMusicDuck?.(true);
      return false;
    }

    try {
      const audio = new Audio(url);
      audio.volume = this.computeVolume();
      this.activeAudio = audio;
      this.activeLineId = line.id ?? null;
      this.paused = false;
      this.hooks.onMusicDuck?.(true);

      audio.addEventListener(
        'error',
        () => {
          this.missingAssetCache.add(url);
          if (this.activeAudio === audio) {
            this.activeAudio = null;
          }
        },
        { once: true }
      );
      audio.addEventListener(
        'ended',
        () => {
          if (this.activeAudio === audio) {
            const endedId = this.activeLineId ?? '';
            this.activeAudio = null;
            this.activeLineId = null;
            this.hooks.onMusicDuck?.(false);
            if (endedId) this.hooks.onPlaybackEnded?.(endedId);
          }
        },
        { once: true }
      );

      audio.play().catch(() => {
        this.missingAssetCache.add(url);
        if (this.activeAudio === audio) {
          this.activeAudio = null;
        }
      });
      return true;
    } catch {
      this.hooks.onMusicDuck?.(false);
      return false;
    }
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (!this.activeAudio) return;
    if (paused && !this.activeAudio.paused) {
      this.activeAudio.pause();
    } else if (!paused && this.activeAudio.paused && this.activeLineId) {
      this.activeAudio.play().catch(() => {});
    }
  }

  public stop(): void {
    if (this.activeAudio) {
      try {
        this.activeAudio.pause();
        this.activeAudio.currentTime = 0;
      } catch {
        // Ignore media teardown errors
      }
      this.activeAudio = null;
    }
    this.activeLineId = null;
    this.paused = false;
    this.hooks.onMusicDuck?.(false);
  }

  public isPlaying(): boolean {
    return Boolean(this.activeAudio && !this.activeAudio.paused && !this.paused);
  }

  public getActiveLineId(): string | null {
    return this.activeLineId;
  }
}
