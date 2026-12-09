/**
 * Self-contained offline Virtual Touch Gamepad for Android APK & mobile touchscreens.
 * Dispatches real synthetic Window keydown/keyup events mapped to the active user keybindings,
 * enabling multi-touch movement + combat/jump/resonance with zero external CDN scripts.
 */
export interface TouchControlTarget {
  isGameplayVisible: () => boolean;
  getBindingCode: (action: 'left' | 'right' | 'up' | 'down' | 'jump' | 'interact' | 'spearLight' | 'dodge' | 'flare' | 'resonance') => string;
}

interface ActivePadButton {
  el: HTMLElement;
  action: 'left' | 'right' | 'up' | 'down' | 'jump' | 'interact' | 'spearLight' | 'dodge' | 'flare' | 'resonance';
  code: string;
}

export class TouchControlsController {
  private root: HTMLElement | null;
  private activePointers = new Map<number, ActivePadButton>();
  private refCounts = new Map<string, number>();
  private enabled = false;

  constructor(rootId = 'touch-controls', private target: TouchControlTarget) {
    this.root = document.getElementById(rootId);
    if (!this.root) return;

    this.detectInitialMode();
    this.bindButtonEvents();

    window.addEventListener(
      'touchstart',
      () => {
        if (!this.enabled) {
          this.enabled = true;
          this.syncVisibility();
        }
      },
      { passive: true, once: true }
    );
    window.addEventListener('blur', () => this.releaseAll());
  }

  private detectInitialMode(): void {
    const isAndroidApp = /PralayaAndroid/i.test(navigator.userAgent);
    const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const hasTouch = (navigator.maxTouchPoints ?? 0) > 0 && window.innerWidth <= 1180;
    this.enabled = isAndroidApp || coarse || hasTouch;
    this.syncVisibility();
  }

  public syncVisibility(): void {
    if (!this.root) return;
    const show = this.enabled && this.target.isGameplayVisible();
    this.root.classList.toggle('hidden-ui', !show);
    if (!show) {
      this.releaseAll();
    }
  }

  private bindButtonEvents(): void {
    if (!this.root) return;
    const buttons = Array.from(this.root.querySelectorAll<HTMLElement>('[data-action]'));
    for (const btn of buttons) {
      const action = btn.dataset.action as ActivePadButton['action'] | undefined;
      if (!action) continue;

      btn.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        try {
          btn.setPointerCapture(ev.pointerId);
        } catch {
          // Ignore pointer capture restriction
        }
        const code = this.target.getBindingCode(action);
        const prev = this.activePointers.get(ev.pointerId);
        if (prev) this.releasePointer(ev.pointerId);

        this.activePointers.set(ev.pointerId, { el: btn, action, code });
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
    // Only clear active highlight if no other pointer holds the same button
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
    for (const pid of Array.from(this.activePointers.keys())) {
      this.releasePointer(pid);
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
