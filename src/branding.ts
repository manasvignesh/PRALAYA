/**
 * Grove Games — Brand Identity, Vector Emblem, and Signature Studio Splash Sequence.
 * Designed to introduce every Grove Games release with an organic botanical reveal
 * that transitions directly into the live game world rather than hard-cutting.
 */

export interface GroveLogoOptions {
  className?: string;
  animated?: boolean;
  includeWordmark?: boolean;
  subtitle?: string;
}

/**
 * Renders the Grove Games stylized faceted tree emblem as a crisp layered vector SVG
 * matching the studio's ochre trunk + sunlit chartreuse/emerald folded canopy leaves.
 * When `animated` is true, each leaf cluster carries `--leaf-i` for staggered botanical unfolding.
 */
export function createGroveTreeSvg(className = 'gg-tree-svg', animated = false): string {
  const animCls = animated ? ' gg-tree-animated' : '';
  return `
<svg viewBox="0 0 240 206" class="${className}${animCls}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
  <!-- Subtle horizontal ground baseline -->
  <line class="gg-ground-line" x1="58" y1="194" x2="182" y2="194" stroke="#b87114" stroke-width="2.2" stroke-linecap="round" opacity="0.72" />

  <!-- Ochre Trunk & Spreading Roots -->
  <g class="gg-trunk-group">
    <path class="gg-trunk-main" fill="#b46b0e" d="
      M 73 193
      C 95 190 105 178 106 160
      C 106 146 105 139 98 132
      L 73 116
      L 81 107
      L 109 124
      L 111 88
      L 126 88
      L 127 122
      L 156 107
      L 164 116
      L 138 134
      C 132 140 132 148 133 160
      C 134 178 145 190 167 193
      Z
    " />
    <!-- Subtle inner bark depth bevel -->
    <path class="gg-trunk-shade" fill="#8f5108" opacity="0.48" d="
      M 121 90 L 126 90 L 127 123 L 158 109 L 163 115 L 137 134 C 132 140 132 148 133 160 C 134 176 144 188 162 192 L 137 192 C 127 184 123 171 122 154 Z
    " />
  </g>

  <!-- Layered Folded Canopy Leaves (Back-to-Front, Staggered Origin) -->
  <!-- 1. Left mid-shadow emerald lobe -->
  <g class="gg-leaf gg-leaf-1" style="--leaf-i:0; transform-origin: 96px 104px;">
    <path fill="#387314" d="M 96 104 A 30 30 0 1 1 116 56 L 96 104 Z" />
    <path fill="#589a1f" d="M 96 104 L 74 72 A 28 28 0 0 1 116 56 Z" />
  </g>

  <!-- 2. Lower-left folded three-tone cluster -->
  <g class="gg-leaf gg-leaf-2" style="--leaf-i:1; transform-origin: 82px 116px;">
    <path fill="#56971c" d="M 39 123 A 29 29 0 0 0 80 123 Z" />
    <path fill="#3c7915" d="M 59 144 L 39 123 L 59 108 Z" />
    <path fill="#94cb22" d="M 59 108 L 89 96 A 27 27 0 0 1 80 123 L 59 108 Z" />
    <path fill="#cce538" d="M 32 117 A 31 31 0 0 1 86 92 L 59 108 L 32 117 Z" />
  </g>

  <!-- 3. Upper-left bright chartreuse leaf -->
  <g class="gg-leaf gg-leaf-3" style="--leaf-i:2; transform-origin: 82px 76px;">
    <path fill="#66a621" d="M 45 64 A 24 24 0 0 0 79 75 L 88 53 Z" />
    <path fill="#c8e336" d="M 42 58 A 27 27 0 0 1 88 49 C 90 61 84 74 71 78 L 42 58 Z" />
  </g>

  <!-- 4. Upper-right bright sunlit leaf -->
  <g class="gg-leaf gg-leaf-4" style="--leaf-i:3; transform-origin: 158px 78px;">
    <path fill="#5fa01f" d="M 155 56 A 24 24 0 0 0 193 72 L 172 86 Z" />
    <path fill="#cbe438" d="M 150 53 A 27 27 0 0 1 196 68 C 194 82 180 89 166 84 L 150 53 Z" />
  </g>

  <!-- 5. Top Crown Leaf (center-apex wedge) -->
  <g class="gg-leaf gg-leaf-5" style="--leaf-i:4; transform-origin: 120px 64px;">
    <path fill="#3b7615" d="M 122 50 L 142 35 A 25 25 0 0 1 135 66 Z" />
    <path fill="#6db021" d="M 118 46 L 138 22 A 26 26 0 0 1 151 48 L 124 62 Z" />
    <path fill="#d0e73c" d="M 88 38 A 31 31 0 0 1 138 22 L 118 46 L 131 62 L 88 38 Z" />
  </g>

  <!-- 6. Lower-right deep emerald & lime cluster -->
  <g class="gg-leaf gg-leaf-6" style="--leaf-i:5; transform-origin: 154px 116px;">
    <path fill="#2c6010" d="M 157 125 L 198 124 A 29 29 0 0 1 157 146 Z" />
    <path fill="#6aa91e" d="M 140 111 L 176 105 A 28 28 0 0 1 198 124 L 157 125 Z" />
    <path fill="#9cd026" d="M 176 80 A 30 30 0 0 1 206 114 L 176 105 Z" />
    <path fill="#cae437" d="M 148 90 A 29 29 0 0 1 195 82 L 176 105 L 148 90 Z" />
  </g>

  <!-- 7. Center sunlit focal leaf -->
  <g class="gg-leaf gg-leaf-7" style="--leaf-i:6; transform-origin: 122px 104px;">
    <path fill="#356c13" d="M 137 64 A 22 22 0 0 1 146 98 L 123 90 Z" />
    <path fill="#cde63b" d="M 110 88 C 110 70 125 60 139 67 C 151 74 152 93 139 104 C 127 114 110 104 110 88 Z" />
  </g>
</svg>`.trim();
}

/**
 * Generates crisp wordmark lockups for Splash, Title Screen badge, Pause watermark, Credits, and Endings.
 */
export function createGroveLockupHtml(variant: 'splash' | 'title' | 'pause' | 'credits' | 'ending'): string {
  if (variant === 'splash') {
    return `
      <div class="gg-splash-lockup">
        <div class="gg-splash-tree-wrap">
          ${createGroveTreeSvg('gg-tree-svg gg-tree-hero', true)}
        </div>
        <div class="gg-wordmark-mask">
          <div class="gg-wordmark gg-wordmark-splash" aria-label="Grove Games">
            <span class="gg-word-top">GROVE</span>
            <span class="gg-word-bottom">GAMES</span>
          </div>
        </div>
        <div class="gg-splash-rule">
          <span class="gg-rule-bar"></span>
          <span class="gg-rule-text">Ananta Desha  ·  Original Worlds</span>
          <span class="gg-rule-bar"></span>
        </div>
      </div>
    `;
  }

  if (variant === 'title') {
    return `
      ${createGroveTreeSvg('gg-tree-svg gg-tree-badge', false)}
      <span class="gg-badge-copy">
        <span class="gg-badge-kicker">A Studio Release By</span>
        <span class="gg-badge-name">GROVE GAMES</span>
      </span>
    `;
  }

  if (variant === 'pause') {
    return `
      <div class="gg-pause-stamp" aria-label="Grove Games">
        ${createGroveTreeSvg('gg-tree-svg gg-tree-mini', false)}
        <span>GROVE GAMES</span>
      </div>
    `;
  }

  if (variant === 'ending') {
    return `
      <div class="gg-ending-seal">
        ${createGroveTreeSvg('gg-tree-svg gg-tree-seal', false)}
        <div class="gg-ending-seal-text">Crafted by <strong>GROVE GAMES</strong></div>
      </div>
    `;
  }

  return `
    <div class="gg-credits-card">
      ${createGroveTreeSvg('gg-tree-svg gg-tree-credits', false)}
      <div>
        <div class="gg-credits-studio">GROVE GAMES</div>
        <div class="gg-credits-sub">Original Narrative &amp; Atmospheric Craft • India</div>
      </div>
    </div>
  `;
}

export interface StudioSplashHooks {
  onPlayIntroChime?: () => void;
  onBeginFadeToMenu?: () => void;
  onFinished?: () => void;
}

/**
 * Coordinates the Grove Games animated launch sequence and its continuous visual handoff
 * into the live Vetravati Main Menu canvas.
 */
export class StudioSplashController {
  private root: HTMLElement | null;
  private finished = false;
  private bridging = false;
  private startMs = 0;
  private chimePlayed = false;
  private bridgeTimer: number | null = null;
  private doneTimer: number | null = null;
  private keyHandler: ((e: KeyboardEvent) => void) | null = null;
  private ptrHandler: (() => void) | null = null;

  constructor(rootId = 'studio-splash', private hooks: StudioSplashHooks = {}) {
    this.root = document.getElementById(rootId);
  }

  public isActive(): boolean {
    return Boolean(this.root && !this.finished && !this.root.classList.contains('hidden-ui'));
  }

  public play(isReplay = false): void {
    if (!this.root) {
      this.hooks.onBeginFadeToMenu?.();
      this.hooks.onFinished?.();
      return;
    }

    this.clearTimers();
    this.finished = false;
    this.bridging = false;
    this.chimePlayed = false;
    this.startMs = performance.now();

    this.root.innerHTML = `
      <div class="gg-splash-atmosphere" aria-hidden="true"></div>
      <div class="gg-splash-stage">
        ${createGroveLockupHtml('splash')}
      </div>
      <button type="button" class="gg-splash-skip" id="gg-splash-skip">
        ${isReplay ? 'Tap or press any key to return' : 'Tap or press any key'}
      </button>
    `;

    this.root.classList.remove('hidden-ui', 'gg-phase-bridge', 'gg-phase-done');
    // Force reflow so staggered CSS leaf/trunk keyframes replay deterministically
    void this.root.offsetWidth;
    this.root.classList.add('gg-phase-active');

    // Attempt acoustic intro chime shortly after root strike (~320ms) if audio context is unlocked
    window.setTimeout(() => {
      if (!this.finished && !this.chimePlayed) {
        this.hooks.onPlayIntroChime?.();
      }
    }, 320);

    const handleUserSkipOrGesture = () => {
      if (!this.chimePlayed) {
        this.chimePlayed = true;
        this.hooks.onPlayIntroChime?.();
      }
      if (performance.now() - this.startMs >= 520) {
        this.triggerBridge();
      }
    };

    this.ptrHandler = () => handleUserSkipOrGesture();
    this.keyHandler = (e: KeyboardEvent) => {
      if (e.key === 'Tab') return;
      handleUserSkipOrGesture();
    };
    this.root.addEventListener('pointerdown', this.ptrHandler);
    window.addEventListener('keydown', this.keyHandler);

    // At 2.45s begin parting the obsidian veil so live Vetravati pans smoothly beneath
    this.bridgeTimer = window.setTimeout(() => this.triggerBridge(), 2450);
  }

  public triggerBridge(): void {
    if (!this.root || this.bridging || this.finished) return;
    this.bridging = true;
    this.clearTimers();
    this.root.classList.add('gg-phase-bridge');
    this.hooks.onBeginFadeToMenu?.();

    this.doneTimer = window.setTimeout(() => {
      if (!this.root || this.finished) return;
      this.finished = true;
      this.detachListeners();
      this.root.classList.add('gg-phase-done', 'hidden-ui');
      this.hooks.onFinished?.();
    }, 920);
  }

  public forceSkipImmediate(): void {
    this.clearTimers();
    this.detachListeners();
    this.finished = true;
    if (this.root) {
      this.root.classList.add('hidden-ui');
    }
    this.hooks.onBeginFadeToMenu?.();
    this.hooks.onFinished?.();
  }

  private detachListeners(): void {
    if (this.root && this.ptrHandler) {
      this.root.removeEventListener('pointerdown', this.ptrHandler);
      this.ptrHandler = null;
    }
    if (this.keyHandler) {
      window.removeEventListener('keydown', this.keyHandler);
      this.keyHandler = null;
    }
  }

  private clearTimers(): void {
    if (this.bridgeTimer !== null) {
      clearTimeout(this.bridgeTimer);
      this.bridgeTimer = null;
    }
    if (this.doneTimer !== null) {
      clearTimeout(this.doneTimer);
      this.doneTimer = null;
    }
  }
}
