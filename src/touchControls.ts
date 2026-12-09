/**
 * Self-contained offline Virtual Touch Gamepad for Android APK & mobile web (Cloudflare Pages / PWA).
 * Features:
 * - Continuous thumb-slide D-Pad (swipe smoothly between left/right/up/down without lifting thumb)
 * - Complete action layout matching desktop: Jump, Spear, Heavy Strike, Dodge, Use, Resonance, Flare, Peek, Reset/Patch, and Run toggle
 * - Auto-detection on touch/Android devices plus manual override ('auto' | 'on' | 'off')
 */

export type TouchModeSetting = 'auto' | 'on' | 'off';

export type TouchActionId =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'jump'
  | 'interact'
  | 'spearLight'
  | 'spearHeavy'
  | 'dodge'
  | 'flare'
  | 'resonance'
  | 'bind'
  | 'preview'
  | 'reset'
  | 'sprint';

export interface TouchControlTarget {
  isGameplayVisible: () => boolean;
  getBindingCode: (action: TouchActionId) => string;
}

interface ActiveButtonPress {
  el: HTMLElement;
  code: string;
}

const TOUCH_MODE_STORAGE_KEY = 'pralaya_touch_controls_mode';

export function loadTouchModePreference(): TouchModeSetting {
  try {
    const val = window.localStorage.getItem(TOUCH_MODE_STORAGE_KEY);
    if (val === 'on' || val === 'off' || val === 'auto') return val;
  } catch {
    // Ignore storage restriction
  }
  return 'auto';
}

export function saveTouchModePreference(mode: TouchModeSetting): void {
  try {
    window.localStorage.setItem(TOUCH_MODE_STORAGE_KEY, mode);
  } catch {
    // Ignore storage restriction
  }
}

export class TouchControlsController {
  private root: HTMLElement | null;
  private dpadZone: HTMLElement | null;
  private activePointers = new Map<number, ActiveButtonPress>();
  private refCounts = new Map<string, number>();

  // Continuous thumb-slide D-Pad tracking
  private dpadPointerId: number | null = null;
  private dpadCenter = { x: 0, y: 0 };
  private dpadDirCodes = new Set<string>();
  private dpadButtons: Record<'left' | 'right' | 'up' | 'down', HTMLElement | null> = {
    left: null,
    right: null,
    up: null,
    down: null,
  };

  // Sprint toggle latch
  private sprintLatched = false;
  private sprintBtn: HTMLElement | null = null;

  private modeSetting: TouchModeSetting = 'auto';
  private deviceDetectedTouch = false;

  constructor(rootId = 'touch-controls', private target: TouchControlTarget) {
    this.root = document.getElementById(rootId);
    this.dpadZone = document.getElementById('tc-dpad-zone');
    if (!this.root) return;

    this.modeSetting = loadTouchModePreference();
    this.detectInitialDevice();
    this.bindButtonEvents();
    this.bindContinuousDpad();

    window.addEventListener(
      'touchstart',
      () => {
        if (!this.deviceDetectedTouch) {
          this.deviceDetectedTouch = true;
          this.syncVisibility();
        }
      },
      { passive: true, once: true }
    );
    window.addEventListener('blur', () => this.releaseAll());
  }

  private detectInitialDevice(): void {
    const isAndroidApp = /PralayaAndroid/i.test(navigator.userAgent);
    const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const hasTouch = (navigator.maxTouchPoints ?? 0) > 0 && window.innerWidth <= 1280;
    this.deviceDetectedTouch = isAndroidApp || coarse || hasTouch;
    this.syncVisibility();
  }

  public getModeSetting(): TouchModeSetting {
    return this.modeSetting;
  }

  public setModeSetting(mode: TouchModeSetting): void {
    this.modeSetting = mode;
    saveTouchModePreference(mode);
    this.syncVisibility();
  }

  public isEnabledForDevice(): boolean {
    if (this.modeSetting === 'on') return true;
    if (this.modeSetting === 'off') return false;
    return this.deviceDetectedTouch;
  }

  public syncVisibility(): void {
    if (!this.root) return;
    const show = this.isEnabledForDevice() && this.target.isGameplayVisible();
    this.root.classList.toggle('hidden-ui', !show);
    if (!show) {
      this.releaseAll();
    }
  }

  public triggerTapAction(action: TouchActionId): void {
    const code = this.target.getBindingCode(action);
    this.incrementKey(code);
    window.setTimeout(() => this.decrementKey(code), 85);
  }

  private bindContinuousDpad(): void {
    if (!this.dpadZone) return;
    this.dpadButtons.left = this.dpadZone.querySelector('[data-dpad="left"]');
    this.dpadButtons.right = this.dpadZone.querySelector('[data-dpad="right"]');
    this.dpadButtons.up = this.dpadZone.querySelector('[data-dpad="up"]');
    this.dpadButtons.down = this.dpadZone.querySelector('[data-dpad="down"]');

    const updateFromCoords = (clientX: number, clientY: number) => {
      const dx = clientX - this.dpadCenter.x;
      const dy = clientY - this.dpadCenter.y;
      const dead = 12;

      const wantedDirs = new Set<'left' | 'right' | 'up' | 'down'>();
      if (dx < -dead) wantedDirs.add('left');
      else if (dx > dead) wantedDirs.add('right');
      if (dy < -dead * 1.15) wantedDirs.add('up');
      else if (dy > dead * 1.15) wantedDirs.add('down');

      const nextCodes = new Set<string>();
      for (const dir of wantedDirs) {
        nextCodes.add(this.target.getBindingCode(dir));
      }

      for (const oldCode of this.dpadDirCodes) {
        if (!nextCodes.has(oldCode)) this.decrementKey(oldCode);
      }
      for (const newCode of nextCodes) {
        if (!this.dpadDirCodes.has(newCode)) this.incrementKey(newCode);
      }
      this.dpadDirCodes = nextCodes;

      (['left', 'right', 'up', 'down'] as const).forEach((d) => {
        this.dpadButtons[d]?.classList.toggle('tc-active', wantedDirs.has(d));
      });
    };

    this.dpadZone.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      try {
        this.dpadZone!.setPointerCapture(ev.pointerId);
      } catch {
        // Ignore capture restriction
      }
      const rect = this.dpadZone!.getBoundingClientRect();
      this.dpadCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      this.dpadPointerId = ev.pointerId;
      updateFromCoords(ev.clientX, ev.clientY);
    });

    this.dpadZone.addEventListener('pointermove', (ev) => {
      if (ev.pointerId !== this.dpadPointerId) return;
      ev.preventDefault();
      updateFromCoords(ev.clientX, ev.clientY);
    });

    const endDpad = (ev: PointerEvent) => {
      if (ev.pointerId !== this.dpadPointerId) return;
      ev.preventDefault();
      this.clearDpad();
    };
    this.dpadZone.addEventListener('pointerup', endDpad);
    this.dpadZone.addEventListener('pointercancel', endDpad);
    this.dpadZone.addEventListener('lostpointercapture', endDpad);
  }

  private clearDpad(): void {
    this.dpadPointerId = null;
    for (const c of this.dpadDirCodes) {
      this.decrementKey(c);
    }
    this.dpadDirCodes.clear();
    (['left', 'right', 'up', 'down'] as const).forEach((d) => {
      this.dpadButtons[d]?.classList.remove('tc-active');
    });
  }

  private bindButtonEvents(): void {
    if (!this.root) return;
    const buttons = Array.from(this.root.querySelectorAll<HTMLElement>('[data-action]'));
    for (const btn of buttons) {
      const action = btn.dataset.action as TouchActionId | undefined;
      if (!action) continue;

      if (action === 'sprint') {
        this.sprintBtn = btn;
        btn.addEventListener('pointerdown', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          this.sprintLatched = !this.sprintLatched;
          btn.classList.toggle('tc-toggled', this.sprintLatched);
          if (this.sprintLatched) this.incrementKey('ShiftLeft');
          else this.decrementKey('ShiftLeft');
        });
        continue;
      }

      btn.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        try {
          btn.setPointerCapture(ev.pointerId);
        } catch {
          // Ignore pointer capture restriction
        }
        const code = this.target.getBindingCode(action);
        if (this.activePointers.has(ev.pointerId)) {
          this.releasePointer(ev.pointerId);
        }
        this.activePointers.set(ev.pointerId, { el: btn, code });
        btn.classList.add('tc-active');
        this.incrementKey(code);
      });

      const endFn = (ev: PointerEvent) => {
        ev.preventDefault();
        ev.stopPropagation();
        this.releasePointer(ev.pointerId);
      };
      btn.addEventListener('pointerup', endFn);
      btn.addEventListener('pointercancel', endFn);
      btn.addEventListener('lostpointercapture', endFn);
    }
  }

  private releasePointer(pointerId: number): void {
    const item = this.activePointers.get(pointerId);
    if (!item) return;
    this.activePointers.delete(pointerId);
    let stillHeldOnEl = false;
    for (const v of this.activePointers.values()) {
      if (v.el === item.el) {
        stillHeldOnEl = true;
        break;
      }
    }
    if (!stillHeldOnEl) {
      item.el.classList.remove('tc-active');
    }
    this.decrementKey(item.code);
  }

  public releaseAll(): void {
    this.clearDpad();
    for (const pid of Array.from(this.activePointers.keys())) {
      this.releasePointer(pid);
    }
    if (this.sprintLatched) {
      this.sprintLatched = false;
      this.sprintBtn?.classList.remove('tc-toggled');
      this.decrementKey('ShiftLeft');
    }
  }

  private incrementKey(code: string): void {
    const count = this.refCounts.get(code) ?? 0;
    this.refCounts.set(code, count + 1);
    if (count === 0) {
      window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
    }
  }

  private decrementKey(code: string): void {
    const count = this.refCounts.get(code) ?? 0;
    if (count <= 1) {
      this.refCounts.delete(code);
      window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
    } else {
      this.refCounts.set(code, count - 1);
    }
  }
}
