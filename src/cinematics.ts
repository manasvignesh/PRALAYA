import type { DialogueLine } from './types';

export interface CinematicBeat {
  durationSec: number;
  cameraFocusX?: number;
  cameraFocusY?: number;
  cameraZoom?: number;
  letterbox?: boolean;
  fadeMusic?: boolean;
  dialogue?: DialogueLine[];
  sfx?: string;
  ambientBanner?: string;
}

export interface CinematicSequenceDef {
  id: string;
  skippable: boolean;
  lockPlayerInput: boolean;
  beats: CinematicBeat[];
}

export interface CinematicHooks {
  onShowLetterbox?: (active: boolean) => void;
  onCameraTarget?: (x: number | undefined, y: number | undefined, zoom: number | undefined) => void;
  onPlayDialogue?: (lines: DialogueLine[], onDone: () => void) => void;
  onShowAmbientCaption?: (speaker: string, text: string, durationSec: number) => void;
  onPlaySfx?: (key: string) => void;
  onFadeMusic?: () => void;
}

/**
 * Reusable in-engine cinematic director coordinating brief, gameplay-integrated set-piece
 * camera pans, letterbox framing, dialogue beats, and safe skip handling.
 */
export class CinematicDirector {
  private activeSeq: CinematicSequenceDef | null = null;
  private beatIndex = 0;
  private beatTimer = 0;
  private waitingForDialogue = false;
  private onComplete: (() => void) | null = null;

  constructor(private hooks: CinematicHooks = {}) {}

  public isRunning(): boolean {
    return this.activeSeq !== null;
  }

  public locksInput(): boolean {
    return Boolean(this.activeSeq && this.activeSeq.lockPlayerInput);
  }

  public start(seq: CinematicSequenceDef, onComplete?: () => void): void {
    this.stop(false);
    if (seq.beats.length === 0) {
      onComplete?.();
      return;
    }
    this.activeSeq = seq;
    this.beatIndex = 0;
    this.beatTimer = 0;
    this.waitingForDialogue = false;
    this.onComplete = onComplete ?? null;
    this.enterCurrentBeat();
  }

  public skip(): boolean {
    if (!this.activeSeq || !this.activeSeq.skippable) return false;
    this.stop(true);
    return true;
  }

  public stop(invokeComplete = false): void {
    const cb = this.onComplete;
    this.activeSeq = null;
    this.beatIndex = 0;
    this.beatTimer = 0;
    this.waitingForDialogue = false;
    this.onComplete = null;
    this.hooks.onShowLetterbox?.(false);
    this.hooks.onCameraTarget?.(undefined, undefined, undefined);
    if (invokeComplete) cb?.();
  }

  public update(dt: number): void {
    if (!this.activeSeq || this.waitingForDialogue) return;
    const beat = this.activeSeq.beats[this.beatIndex];
    if (!beat) {
      this.stop(true);
      return;
    }
    this.beatTimer += dt;
    if (this.beatTimer >= beat.durationSec) {
      this.advanceBeat();
    }
  }

  private enterCurrentBeat(): void {
    if (!this.activeSeq) return;
    const beat = this.activeSeq.beats[this.beatIndex];
    if (!beat) {
      this.stop(true);
      return;
    }
    this.beatTimer = 0;
    this.hooks.onShowLetterbox?.(Boolean(beat.letterbox));
    this.hooks.onCameraTarget?.(beat.cameraFocusX, beat.cameraFocusY, beat.cameraZoom);
    if (beat.sfx) this.hooks.onPlaySfx?.(beat.sfx);
    if (beat.fadeMusic) this.hooks.onFadeMusic?.();
    if (beat.ambientBanner) {
      this.hooks.onShowAmbientCaption?.('Observation', beat.ambientBanner, Math.max(2.5, beat.durationSec));
    }
    if (beat.dialogue && beat.dialogue.length > 0 && this.hooks.onPlayDialogue) {
      this.waitingForDialogue = true;
      this.hooks.onPlayDialogue(beat.dialogue, () => {
        this.waitingForDialogue = false;
        this.advanceBeat();
      });
    }
  }

  private advanceBeat(): void {
    if (!this.activeSeq) return;
    this.beatIndex += 1;
    if (this.beatIndex >= this.activeSeq.beats.length) {
      this.stop(true);
    } else {
      this.enterCurrentBeat();
    }
  }
}
