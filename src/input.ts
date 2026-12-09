import type { AccessibilitySettings, ActionKeyId } from './types';
import { DEFAULT_KEYBINDINGS } from './gameRules';

export interface PolledInput {
  moveX: number;
  moveY: number;
  sprint: boolean;
  jumpHeld: boolean;
  jumpJust: boolean;
  crouchHeld: boolean;
  interactJust: boolean;
  resonanceJust: boolean;
  previewHeld: boolean;
  lightJust: boolean;
  heavyJust: boolean;
  dodgeJust: boolean;
  flareJust: boolean;
  chartJust: boolean;
  journalJust: boolean;
  craftJust: boolean;
  resetJust: boolean;
  pauseJust: boolean;
  anchorJust: boolean;
  clickAimX: number | null; // screen X (0..640) when attacking via mouse click
}

export class InputTracker {
  private downCodes = new Set<string>();
  private queuedPresses = new Set<string>();
  private queuedLeftClick: { x: number; shift: boolean } | null = null;
  private queuedRightClick = false;
  private prevPadButtons: boolean[] = [];
  private sprintToggled = false;
  private prevShiftDown = false;

  constructor() {
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (!this.downCodes.has(e.code)) {
        this.queuedPresses.add(e.code);
      }
      this.downCodes.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.downCodes.delete(e.code);
    });
    window.addEventListener('blur', () => {
      this.downCodes.clear();
      this.queuedPresses.clear();
      this.queuedLeftClick = null;
      this.queuedRightClick = false;
    });

    // Mouse combat bindings on the game canvas (Left-Click = Spear Thrust, Shift+Click = Heavy, Right-Click = Dodge)
    window.addEventListener('mousedown', (e) => {
      const target = e.target as HTMLElement | null;
      if (!target || target.tagName !== 'CANVAS') return;
      const rect = target.getBoundingClientRect();
      const normX = rect.width > 0 ? ((e.clientX - rect.left) / rect.width) * 640 : 320;
      if (e.button === 0) {
        this.queuedLeftClick = { x: normX, shift: e.shiftKey };
      } else if (e.button === 2) {
        this.queuedRightClick = true;
      }
    });
    window.addEventListener('contextmenu', (e) => {
      const target = e.target as HTMLElement | null;
      if (target && target.tagName === 'CANVAS') {
        e.preventDefault();
      }
    });
  }

  public clearTransient(): void {
    this.queuedPresses.clear();
    this.queuedLeftClick = null;
    this.queuedRightClick = false;
  }

  private isActionDown(settings: AccessibilitySettings, action: ActionKeyId, ...extraCodes: string[]): boolean {
    const bound = settings.keybindings?.[action] || DEFAULT_KEYBINDINGS[action];
    if (this.downCodes.has(bound)) return true;
    for (const c of extraCodes) {
      if (this.downCodes.has(c)) return true;
    }
    return false;
  }

  private isActionJust(settings: AccessibilitySettings, action: ActionKeyId, ...extraCodes: string[]): boolean {
    const bound = settings.keybindings?.[action] || DEFAULT_KEYBINDINGS[action];
    if (this.queuedPresses.has(bound)) return true;
    for (const c of extraCodes) {
      if (this.queuedPresses.has(c)) return true;
    }
    return false;
  }

  public poll(settings: AccessibilitySettings): PolledInput {
    let moveX = 0;
    let moveY = 0;
    if (this.isActionDown(settings, 'left', 'ArrowLeft')) moveX -= 1;
    if (this.isActionDown(settings, 'right', 'ArrowRight')) moveX += 1;
    if (this.isActionDown(settings, 'up', 'ArrowUp')) moveY -= 1;
    if (this.isActionDown(settings, 'down', 'ArrowDown')) moveY += 1;

    const shiftDown = this.downCodes.has('ShiftLeft') || this.downCodes.has('ShiftRight');
    if (!settings.holdToSprint) {
      if (shiftDown && !this.prevShiftDown) {
        this.sprintToggled = !this.sprintToggled;
      }
    } else {
      this.sprintToggled = false;
    }
    this.prevShiftDown = shiftDown;
    let sprint = settings.holdToSprint ? shiftDown : this.sprintToggled;

    let jumpHeld = this.isActionDown(settings, 'jump', 'ArrowUp');
    let jumpJust = this.isActionJust(settings, 'jump');
    if (this.isActionJust(settings, 'up', 'ArrowUp')) {
      jumpJust = true;
    }

    let crouchHeld = this.isActionDown(settings, 'crouch', 'ArrowDown', 'KeyS');
    let interactJust = this.isActionJust(settings, 'interact');
    let resonanceJust = this.isActionJust(settings, 'resonance');
    let previewHeld = this.isActionDown(settings, 'preview', 'Tab');
    let lightJust = this.isActionJust(settings, 'spearLight');
    let heavyJust = this.isActionJust(settings, 'spearHeavy');
    let dodgeJust = this.isActionJust(settings, 'dodge');
    let flareJust = this.isActionJust(settings, 'flare');
    const chartJust = this.isActionJust(settings, 'chart');
    const journalJust = this.isActionJust(settings, 'journal');
    const craftJust = this.isActionJust(settings, 'craft');
    const resetJust = this.isActionJust(settings, 'reset');
    let pauseJust = this.queuedPresses.has('Escape') || this.queuedPresses.has('KeyP');
    let anchorJust = this.isActionJust(settings, 'down', 'ArrowDown');

    let clickAimX: number | null = null;
    if (this.queuedLeftClick) {
      clickAimX = this.queuedLeftClick.x;
      if (this.queuedLeftClick.shift) heavyJust = true;
      else lightJust = true;
    }
    if (this.queuedRightClick) {
      dodgeJust = true;
    }

    // Hardware gamepad polling
    try {
      const pad = navigator.getGamepads?.()[0];
      if (pad) {
        if (Math.abs(pad.axes[0]) > 0.25) moveX = Math.sign(pad.axes[0]);
        if (Math.abs(pad.axes[1]) > 0.25) moveY = Math.sign(pad.axes[1]);
        if (pad.buttons[14]?.pressed) moveX = -1;
        if (pad.buttons[15]?.pressed) moveX = 1;
        if (pad.buttons[12]?.pressed) moveY = -1;
        if (pad.buttons[13]?.pressed) moveY = 1;

        const btnJust = (idx: number) => Boolean(pad.buttons[idx]?.pressed) && !this.prevPadButtons[idx];
        if (pad.buttons[0]?.pressed) jumpHeld = true;
        if (btnJust(0)) jumpJust = true;
        if (pad.buttons[13]?.pressed || pad.axes[1] > 0.6) crouchHeld = true;
        if (btnJust(1)) dodgeJust = true;
        if (btnJust(2)) lightJust = true;
        if (btnJust(3)) interactJust = true;
        if (btnJust(4)) resonanceJust = true;
        if (pad.buttons[6]?.pressed) previewHeld = true;
        if (btnJust(5)) flareJust = true;
        if (btnJust(7)) heavyJust = true;
        if (pad.buttons[10]?.pressed) sprint = true;
        if (btnJust(9)) pauseJust = true;
        if (btnJust(13)) anchorJust = true;

        for (let i = 0; i < pad.buttons.length; i++) {
          this.prevPadButtons[i] = Boolean(pad.buttons[i]?.pressed);
        }
      }
    } catch {
      // Ignore gamepad errors
    }

    this.queuedPresses.clear();
    this.queuedLeftClick = null;
    this.queuedRightClick = false;

    return {
      moveX,
      moveY,
      sprint,
      jumpHeld,
      jumpJust,
      crouchHeld,
      interactJust,
      resonanceJust,
      previewHeld,
      lightJust,
      heavyJust,
      dodgeJust,
      flareJust,
      chartJust,
      journalJust,
      craftJust,
      resetJust,
      pauseJust,
      anchorJust,
      clickAimX,
    };
  }
}
