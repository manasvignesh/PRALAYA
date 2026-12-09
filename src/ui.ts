import type {
  AccessibilitySettings,
  ActionKeyId,
  DialogueLine,
  Difficulty,
  EndingType,
  RealityState,
  RegionId,
  SaveData,
  SubtitleSize,
  VoiceLanguage,
} from './types';
import { WEAPON_SPECS } from './weapons';
import { lookupVoiceFileByText } from './voiceScript';
import { createGroveLockupHtml } from './branding';
import {
  ACTION_LABELS,
  DEFAULT_KEYBINDINGS,
  formatKeyCode,
  formatPlayTime,
  isEndingBEligible,
  type TideState,
} from './gameRules';
import {
  CRAFT_RECIPES,
  EQUIPMENT_INFO,
  HINT_LADDER,
  JOURNAL_ENTRIES,
  REGIONS,
  SIDE_QUESTS,
  WORLD_CHART_ORDER,
  type CraftRecipe,
} from './regionsData';
import type { SaveSlotSummary } from './platform';

export interface UIHandlers {
  onStartNew: () => void;
  onStartVoyage: () => void;
  onContinue: () => void;
  onResume: () => void;
  onRestart: () => void;
  onToTitle: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onSettingsChange: (settings: AccessibilitySettings) => void;
  onDialogueAdvance: () => void;
  onVoiceReplay?: () => void;
  onRevealSail: () => void;
  onTravelRegion: (regionId: Exclude<RegionId, 'vetravati_opening'>) => void;
  onCraftRecipe: (recipe: CraftRecipe) => void;
  onChooseEnding: (ending: Exclude<EndingType, null>) => void;
  onUnlockHint: (regionId: RegionId, level: number) => void;
  onListSaveSlots: () => Promise<SaveSlotSummary[]>;
  onSelectSaveSlot: (slotId: 1 | 2 | 3, startFresh: boolean) => Promise<void>;
  onDeleteSaveSlot: (slotId: 1 | 2 | 3) => Promise<void>;
  onUiSound?: (kind: 'hover' | 'click' | 'open') => void;
  onReplayIntro?: () => void;
  onTouchModeChange?: (mode: 'auto' | 'on' | 'off') => void;
  getTouchMode?: () => 'auto' | 'on' | 'off';
  onInteractPromptTap?: () => void;
  getSave: () => SaveData;
}

export class UIController {
  private titleScreen = document.getElementById('title-screen')!;
  private uiLayer = document.getElementById('ui-layer')!;
  private hudLeft = document.getElementById('hud-left')!;
  private hudLocation = document.getElementById('hud-location')!;
  private hudObjective = document.getElementById('hud-objective')!;
  private realityPill = document.getElementById('reality-pill')!;
  private tidePill = document.getElementById('tide-pill')!;
  private journeyPips = document.getElementById('journey-pips')!;
  private navAssistPill = document.getElementById('nav-assist-pill')!;
  private actionStrip = document.getElementById('action-strip')!;
  private nextHorizonCard = document.getElementById('next-horizon-card')!;
  private nhTitle = document.getElementById('nh-title')!;
  private nhDesc = document.getElementById('nh-desc')!;
  private btnNhSail = document.getElementById('btn-nh-sail')!;
  private btnNhStay = document.getElementById('btn-nh-stay')!;
  private btnVoiceReplay = document.getElementById('btn-voice-replay')!;
  private letterboxTop = document.getElementById('letterbox-top')!;
  private letterboxBottom = document.getElementById('letterbox-bottom')!;
  private ambientCaption = document.getElementById('ambient-caption')!;
  private ambSpeaker = document.getElementById('amb-speaker')!;
  private ambText = document.getElementById('amb-text')!;
  private ambientTimer = 0;
  private nextHorizonTarget: Exclude<RegionId, 'vetravati_opening'> | null = null;
  private hpMeter = document.getElementById('hp-meter')!;
  private hpFill = document.getElementById('hp-fill')!;
  private resMeter = document.getElementById('res-meter')!;
  private resFill = document.getElementById('res-fill')!;
  private breathMeter = document.getElementById('breath-meter')!;
  private breathFill = document.getElementById('breath-fill')!;
  private staminaMeter = document.getElementById('stamina-meter')!;
  private staminaFill = document.getElementById('stamina-fill')!;
  private interactPrompt = document.getElementById('interact-prompt')!;
  private dialogueBox = document.getElementById('dialogue-box')!;
  private dialogueSpeaker = document.getElementById('dialogue-speaker')!;
  private dialogueText = document.getElementById('dialogue-text')!;
  private pauseModal = document.getElementById('pause-modal')!;
  private modalHeading = document.getElementById('modal-heading')!;
  private savesModal = document.getElementById('saves-modal')!;
  private savesList = document.getElementById('saves-list')!;
  private chartModal = document.getElementById('chart-modal')!;
  private seaChartMap = document.getElementById('sea-chart-map')!;
  private seaChartInspector = document.getElementById('sea-chart-inspector')!;
  private journalModal = document.getElementById('journal-modal')!;
  private journalBody = document.getElementById('journal-body')!;
  private craftModal = document.getElementById('craft-modal')!;
  private craftBody = document.getElementById('craft-body')!;
  private creditsModal = document.getElementById('credits-modal')!;
  private endingModal = document.getElementById('ending-modal')!;
  private endingPanel = document.getElementById('ending-panel')!;
  private titleReveal = document.getElementById('title-reveal')!;
  private toastBanner = document.getElementById('toast-banner')!;
  private titleControlsHint = document.getElementById('title-controls-hint')!;

  private btnStart = document.getElementById('btn-start')!;
  private btnContinue = document.getElementById('btn-continue')!;
  private continueMeta = document.getElementById('continue-meta')!;
  private btnSaves = document.getElementById('btn-saves')!;
  private btnTitleSettings = document.getElementById('btn-title-settings')!;
  private btnCredits = document.getElementById('btn-credits')!;
  private titleStudioBadge = document.getElementById('title-studio-badge')!;
  private pauseStudioStamp = document.getElementById('pause-studio-stamp');
  private creditsStudioSlot = document.getElementById('credits-studio-slot');
  private btnChart = document.getElementById('btn-chart')!;
  private btnJournal = document.getElementById('btn-journal')!;
  private btnCraft = document.getElementById('btn-craft')!;
  private btnFullscreen = document.getElementById('btn-fullscreen');
  private btnMute = document.getElementById('btn-mute')!;
  private btnPause = document.getElementById('btn-pause')!;
  private btnResume = document.getElementById('btn-resume')!;
  private btnRestart = document.getElementById('btn-restart')!;
  private btnToTitle = document.getElementById('btn-to-title')!;
  private btnSavesClose = document.getElementById('btn-saves-close')!;
  private btnChartClose = document.getElementById('btn-chart-close')!;
  private btnJournalClose = document.getElementById('btn-journal-close')!;
  private btnCraftClose = document.getElementById('btn-craft-close')!;
  private btnCreditsClose = document.getElementById('btn-credits-close')!;
  private btnRevealSail = document.getElementById('btn-reveal-sail')!;
  private btnRevealReplay = document.getElementById('btn-reveal-replay')!;
  private btnRevealMenu = document.getElementById('btn-reveal-menu')!;
  private btnResetKeys = document.getElementById('btn-reset-keys')!;
  private keybindGrid = document.getElementById('keybind-grid')!;

  private optDifficulty = document.getElementById('opt-difficulty') as HTMLSelectElement;
  private optSubtitle = document.getElementById('opt-subtitle') as HTMLSelectElement;
  private optMusic = document.getElementById('opt-music') as HTMLInputElement;
  private optSfx = document.getElementById('opt-sfx') as HTMLInputElement;
  private optVoice = document.getElementById('opt-voice') as HTMLInputElement;
  private optVoiceLang = document.getElementById('opt-voice-lang') as HTMLSelectElement;
  private optShake = document.getElementById('opt-shake') as HTMLInputElement;
  private optFlash = document.getElementById('opt-flash') as HTMLInputElement;
  private optBreath = document.getElementById('opt-breath') as HTMLInputElement;
  private optContrast = document.getElementById('opt-contrast') as HTMLInputElement;
  private optNavAssist = document.getElementById('opt-nav-assist') as HTMLInputElement;
  private optTiming = document.getElementById('opt-timing') as HTMLInputElement;
  private optSprintHold = document.getElementById('opt-sprint-hold') as HTMLInputElement;
  private optTouchPad = document.getElementById('opt-touch-pad') as HTMLSelectElement | null;

  private settings: AccessibilitySettings;
  private toastTimer = 0;
  private hudActivityTimer = 5;
  private settingsOpenedFromTitle = false;
  private listeningAction: ActionKeyId | null = null;
  private menuFocusIdx = 0;
  private padCooldown = 0;
  private prevPadButtons: boolean[] = [];

  constructor(initialSettings: AccessibilitySettings, private handlers: UIHandlers) {
    this.settings = { ...initialSettings, keybindings: { ...initialSettings.keybindings } };
    this.initStudioBranding();
    this.syncSettingsInputs();
    this.bindEvents();
    this.startMenuGamepadLoop();
  }

  private initStudioBranding(): void {
    this.titleStudioBadge.innerHTML = createGroveLockupHtml('title');
    if (this.pauseStudioStamp) {
      this.pauseStudioStamp.innerHTML = createGroveLockupHtml('pause');
    }
    if (this.creditsStudioSlot) {
      this.creditsStudioSlot.innerHTML = createGroveLockupHtml('credits');
    }
  }

  public setTitleMenuEntering(entering: boolean): void {
    this.titleScreen.classList.toggle('menu-entering', entering);
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => this.handlers.onStartNew());
    this.btnContinue.addEventListener('click', () => this.handlers.onContinue());
    this.btnSaves.addEventListener('click', () => this.openSaveSlots());
    this.btnTitleSettings.addEventListener('click', () => {
      this.settingsOpenedFromTitle = true;
      this.showPauseModal(true, 'Settings & Accessibility');
    });
    this.btnCredits.addEventListener('click', () => this.openCredits());
    this.titleStudioBadge.addEventListener('click', () => this.handlers.onReplayIntro?.());

    // Subtle tactile audio feedback on interactive menu & modal buttons
    document.addEventListener('click', (ev) => {
      if (!(ev.target instanceof Element)) return;
      const target = ev.target.closest('button:not([disabled])');
      if (target) this.handlers.onUiSound?.('click');
    });
    document.addEventListener(
      'pointerenter',
      (ev) => {
        if (!(ev.target instanceof Element)) return;
        const target = ev.target.closest(
          '.btn-primary:not([disabled]), .btn-secondary:not([disabled]), .btn-ghost:not([disabled]), .gg-studio-pill'
        );
        if (target && !window.matchMedia?.('(pointer: coarse)').matches) {
          this.handlers.onUiSound?.('hover');
        }
      },
      true
    );

    this.btnChart.addEventListener('click', () => this.openWorldChart());
    this.btnJournal.addEventListener('click', () => this.openJournal());
    this.btnCraft.addEventListener('click', () => this.openCraftAndRefuge());
    if (this.btnFullscreen && typeof document.documentElement.requestFullscreen === 'function' && !/PralayaAndroid/i.test(navigator.userAgent)) {
      this.btnFullscreen.classList.remove('hidden-ui');
      this.btnFullscreen.addEventListener('click', () => {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        } else {
          document.exitFullscreen?.().catch(() => {});
        }
      });
    }
    this.interactPrompt.addEventListener('click', () => {
      if (!this.interactPrompt.classList.contains('hidden')) {
        this.handlers.onInteractPromptTap?.();
      }
    });
    this.btnSavesClose.addEventListener('click', () => this.savesModal.classList.add('hidden'));
    this.btnChartClose.addEventListener('click', () => this.chartModal.classList.add('hidden'));
    this.btnJournalClose.addEventListener('click', () => this.journalModal.classList.add('hidden'));
    this.btnCraftClose.addEventListener('click', () => this.craftModal.classList.add('hidden'));
    this.btnCreditsClose.addEventListener('click', () => this.creditsModal.classList.add('hidden'));

    this.btnPause.addEventListener('click', () => this.handlers.onTogglePause());
    this.btnMute.addEventListener('click', () => this.handlers.onToggleMute());
    this.btnResume.addEventListener('click', () => {
      if (this.settingsOpenedFromTitle) {
        this.settingsOpenedFromTitle = false;
        this.showPauseModal(false);
      } else {
        this.handlers.onResume();
      }
    });
    this.btnRestart.addEventListener('click', () => {
      this.settingsOpenedFromTitle = false;
      this.showPauseModal(false);
      this.handlers.onRestart();
    });
    this.btnToTitle.addEventListener('click', () => {
      this.settingsOpenedFromTitle = false;
      this.closeAllSubModals();
      this.showPauseModal(false);
      this.handlers.onToTitle();
    });
    this.dialogueBox.addEventListener('click', () => this.handlers.onDialogueAdvance());
    this.btnVoiceReplay.addEventListener('click', (ev) => {
      ev.stopPropagation();
      this.handlers.onVoiceReplay?.();
    });

    this.btnRevealSail.addEventListener('click', () => {
      this.hideTitleReveal(true);
      this.handlers.onRevealSail();
    });
    this.btnRevealReplay.addEventListener('click', () => {
      this.hideTitleReveal(true);
      this.handlers.onRestart();
    });
    this.btnRevealMenu.addEventListener('click', () => {
      this.hideTitleReveal(false);
      this.handlers.onToTitle();
    });

    this.btnNhSail.addEventListener('click', () => {
      const dest = this.nextHorizonTarget;
      this.showNextHorizonPrompt(null);
      if (dest) this.handlers.onTravelRegion(dest);
    });
    this.btnNhStay.addEventListener('click', () => this.showNextHorizonPrompt(null));

    this.btnResetKeys.addEventListener('click', () => {
      this.settings.keybindings = { ...DEFAULT_KEYBINDINGS };
      this.listeningAction = null;
      this.renderKeybindGrid();
      this.updateTitleControlHint();
      this.handlers.onSettingsChange({ ...this.settings, keybindings: { ...this.settings.keybindings } });
    });

    const emitSettings = () => {
      this.settings = {
        ...this.settings,
        difficulty: this.optDifficulty.value as Difficulty,
        subtitleSize: this.optSubtitle.value as SubtitleSize,
        musicVolume: Number(this.optMusic.value) / 100,
        sfxVolume: Number(this.optSfx.value) / 100,
        voiceVolume: Number(this.optVoice.value) / 100,
        voiceLanguage: (this.optVoiceLang.value as VoiceLanguage) || 'en',
        reducedShake: this.optShake.checked,
        reducedFlash: this.optFlash.checked,
        extendedBreath: this.optBreath.checked,
        highContrastPrompts: this.optContrast.checked,
        navigationAssist: this.optNavAssist.checked,
        simplifiedTiming: this.optTiming.checked,
        holdToSprint: this.optSprintHold.checked,
      };
      this.applyVisualSettings();
      this.handlers.onSettingsChange({ ...this.settings, keybindings: { ...this.settings.keybindings } });
    };

    this.optDifficulty.addEventListener('change', emitSettings);
    this.optSubtitle.addEventListener('change', emitSettings);
    this.optMusic.addEventListener('input', emitSettings);
    this.optSfx.addEventListener('input', emitSettings);
    this.optVoice.addEventListener('input', emitSettings);
    this.optVoiceLang.addEventListener('change', emitSettings);
    this.optShake.addEventListener('change', emitSettings);
    this.optFlash.addEventListener('change', emitSettings);
    this.optBreath.addEventListener('change', emitSettings);
    this.optContrast.addEventListener('change', emitSettings);
    this.optNavAssist.addEventListener('change', emitSettings);
    this.optTiming.addEventListener('change', emitSettings);
    this.optSprintHold.addEventListener('change', emitSettings);
    this.optTouchPad?.addEventListener('change', () => {
      const val = (this.optTouchPad?.value as 'auto' | 'on' | 'off') || 'auto';
      this.handlers.onTouchModeChange?.(val);
    });

    // Key capture for remapping + Escape to close active sub-modals
    window.addEventListener('keydown', (ev) => {
      if (this.listeningAction) {
        ev.preventDefault();
        ev.stopPropagation();
        if (ev.code !== 'Escape') {
          this.settings.keybindings[this.listeningAction] = ev.code;
          this.handlers.onSettingsChange({ ...this.settings, keybindings: { ...this.settings.keybindings } });
        }
        this.listeningAction = null;
        this.renderKeybindGrid();
        this.updateTitleControlHint();
        return;
      }

      if (ev.code === 'Escape') {
        if (!this.savesModal.classList.contains('hidden') ||
            !this.chartModal.classList.contains('hidden') ||
            !this.journalModal.classList.contains('hidden') ||
            !this.craftModal.classList.contains('hidden') ||
            !this.creditsModal.classList.contains('hidden')) {
          this.closeAllSubModals();
          ev.stopPropagation();
          return;
        }
        if (this.settingsOpenedFromTitle && !this.pauseModal.classList.contains('hidden')) {
          this.settingsOpenedFromTitle = false;
          this.showPauseModal(false);
          ev.stopPropagation();
        }
      }

      if (
        ev.code === 'Enter' &&
        this.nextHorizonTarget &&
        !this.isSubModalOpen() &&
        this.dialogueBox.classList.contains('hidden') &&
        this.pauseModal.classList.contains('hidden')
      ) {
        ev.preventDefault();
        const dest = this.nextHorizonTarget;
        this.showNextHorizonPrompt(null);
        this.handlers.onTravelRegion(dest);
      }
    }, true);
  }

  private renderKeybindGrid(): void {
    this.keybindGrid.innerHTML = '';
    for (const action of Object.keys(ACTION_LABELS) as ActionKeyId[]) {
      const row = document.createElement('div');
      row.className = 'keybind-row';
      const isListening = this.listeningAction === action;
      const code = this.settings.keybindings[action] || DEFAULT_KEYBINDINGS[action];
      row.innerHTML = `
        <span>${ACTION_LABELS[action]}</span>
        <button class="keybind-btn${isListening ? ' listening' : ''}" type="button">
          ${isListening ? 'PRESS KEY...' : formatKeyCode(code)}
        </button>
      `;
      row.querySelector('button')!.addEventListener('click', () => {
        this.listeningAction = this.listeningAction === action ? null : action;
        this.renderKeybindGrid();
      });
      this.keybindGrid.appendChild(row);
    }
  }

  private updateTitleControlHint(): void {
    const isTouch =
      (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) ||
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0 && window.innerWidth <= 900);
    if (isTouch) {
      this.titleControlsHint.textContent =
        'Touch Controls Ready · Tap Buttons to Move & Strike · Tap Dialogue to Advance';
      return;
    }
    const k = this.settings.keybindings;
    this.titleControlsHint.textContent =
      `${formatKeyCode(k.up)}/${formatKeyCode(k.left)}/${formatKeyCode(k.down)}/${formatKeyCode(k.right)} Move · ${formatKeyCode(k.jump)} Jump · ${formatKeyCode(k.interact)} Interact · L-Click/${formatKeyCode(k.spearLight)} Spear · ${formatKeyCode(k.resonance)} Resonance · ${formatKeyCode(k.bind)} Bind Memory · ${formatKeyCode(k.chart)} Chart`;
  }

  public isSubModalOpen(): boolean {
    return (
      !this.savesModal.classList.contains('hidden') ||
      !this.chartModal.classList.contains('hidden') ||
      !this.journalModal.classList.contains('hidden') ||
      !this.craftModal.classList.contains('hidden') ||
      !this.creditsModal.classList.contains('hidden') ||
      !this.endingModal.classList.contains('hidden')
    );
  }

  public closeAllSubModals(): void {
    this.savesModal.classList.add('hidden');
    this.chartModal.classList.add('hidden');
    this.journalModal.classList.add('hidden');
    this.craftModal.classList.add('hidden');
    this.creditsModal.classList.add('hidden');
    this.endingModal.classList.add('hidden');
  }

  public syncSettingsInputs(newSettings?: AccessibilitySettings): void {
    if (newSettings) {
      this.settings = {
        ...newSettings,
        keybindings: { ...DEFAULT_KEYBINDINGS, ...newSettings.keybindings },
      };
    }
    this.optDifficulty.value = this.settings.difficulty;
    this.optSubtitle.value = this.settings.subtitleSize;
    this.optMusic.value = String(Math.round(this.settings.musicVolume * 100));
    this.optSfx.value = String(Math.round(this.settings.sfxVolume * 100));
    this.optVoice.value = String(Math.round((this.settings.voiceVolume ?? 0.85) * 100));
    this.optVoiceLang.value = this.settings.voiceLanguage || 'en';
    this.optShake.checked = this.settings.reducedShake;
    this.optFlash.checked = this.settings.reducedFlash;
    this.optBreath.checked = this.settings.extendedBreath;
    this.optContrast.checked = this.settings.highContrastPrompts;
    this.optNavAssist.checked = this.settings.navigationAssist;
    this.optTiming.checked = this.settings.simplifiedTiming;
    this.optSprintHold.checked = this.settings.holdToSprint;
    if (this.optTouchPad && this.handlers.getTouchMode) {
      this.optTouchPad.value = this.handlers.getTouchMode();
    }
    this.btnMute.textContent = this.settings.muted ? 'AUDIO: OFF' : 'AUDIO: ON';
    this.renderKeybindGrid();
    this.updateTitleControlHint();
    this.applyVisualSettings();
  }

  private applyVisualSettings(): void {
    this.interactPrompt.classList.toggle('high-contrast', this.settings.highContrastPrompts);
    this.dialogueBox.classList.remove('subtitle-small', 'subtitle-large');
    if (this.settings.subtitleSize === 'small') this.dialogueBox.classList.add('subtitle-small');
    else if (this.settings.subtitleSize === 'large') this.dialogueBox.classList.add('subtitle-large');
    if (!this.settings.navigationAssist) {
      this.navAssistPill.classList.add('hidden-ui');
    }
  }

  public setContinueAvailable(available: boolean, save?: SaveData): void {
    this.btnContinue.classList.toggle('hidden-ui', !available);
    // Keep one unambiguous Hero CTA on the Home Screen
    this.btnStart.classList.toggle('btn-primary', !available);
    this.btnStart.classList.toggle('btn-secondary', available);
    this.btnStart.textContent = available ? 'Begin New Journey' : 'Begin Journey';
    if (available && save) {
      const regionName =
        save.currentRegion === 'vetravati_opening'
          ? 'Chapter I · Vetravati'
          : REGIONS[save.currentRegion]?.name ?? save.currentRegion;
      this.continueMeta.textContent = `Slot ${save.slotId} · ${regionName}`;
      this.continueMeta.classList.remove('hidden-ui');
    } else {
      this.continueMeta.classList.add('hidden-ui');
    }
  }

  public setQuietFinaleMode(active: boolean): void {
    this.uiLayer.classList.toggle('hidden-ui', active);
  }

  public setRegionMode(isRegion: boolean, realityState: RealityState = 'A', _allowStateC = false, isHub = false): void {
    this.btnChart.classList.toggle('hidden-ui', !isRegion);
    this.btnJournal.classList.toggle('hidden-ui', !isRegion);
    this.btnCraft.classList.toggle('hidden-ui', !isRegion);
    this.realityPill.classList.toggle('hidden-ui', !isRegion || isHub);
    this.journeyPips.classList.toggle('hidden-ui', !isRegion);
    this.hpMeter.classList.toggle('hidden', !isRegion || isHub);
    this.actionStrip.classList.toggle('hidden', !isRegion || isHub);

    if (!isRegion) {
      this.tidePill.classList.add('hidden-ui');
      this.resMeter.classList.add('hidden');
      this.navAssistPill.classList.add('hidden-ui');
      this.showNextHorizonPrompt(null);
      return;
    }

    const qKey = formatKeyCode(this.settings.keybindings.resonance);
    const label =
      realityState === 'A'
        ? `◉ PRESENT TIDE [${qKey}]`
        : realityState === 'B'
        ? `◈ REMEMBERED ERA [${qKey}]`
        : `❖ OLDER CREATION [${qKey}]`;
    this.realityPill.textContent = label;
    this.realityPill.className = realityState === 'B' ? 'state-b' : realityState === 'C' ? 'state-c' : '';

    // Render 6 sea-beacon progression pips cleanly instead of raw text
    const save = this.handlers.getSave();
    const regionOrder = WORLD_CHART_ORDER.filter((id) => id !== 'refuge');
    this.journeyPips.innerHTML = regionOrder
      .map((id) => {
        const done = save.completedRegions.includes(id);
        const unlocked = save.unlockedRegions.includes(id);
        return `<span class="j-pip${done ? ' done' : unlocked ? ' unlocked' : ''}"></span>`;
      })
      .join('');

    this.pingHudActivity();
  }

  public updateTideAndNav(tide: TideState | null, navDirectionText: string | null): void {
    if (tide) {
      this.tidePill.textContent = `${tide.symbol} ${tide.label}`;
      this.tidePill.classList.remove('hidden-ui');
    } else {
      this.tidePill.classList.add('hidden-ui');
    }

    if (this.settings.navigationAssist && navDirectionText) {
      this.navAssistPill.textContent = navDirectionText;
      this.navAssistPill.classList.remove('hidden-ui');
    } else {
      this.navAssistPill.classList.add('hidden-ui');
    }
  }

  public showTitleScreen(show: boolean): void {
    this.titleScreen.classList.toggle('hidden', !show);
    this.uiLayer.classList.toggle('hidden-ui', show);
    if (!show && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    if (show) {
      this.closeAllSubModals();
      this.hideDialogue();
      this.hideTitleReveal(false);
      this.showInteractPrompt(null);
      this.showNextHorizonPrompt(null);
      this.setLetterbox(false);
      this.ambientCaption.classList.add('hidden');
      this.menuFocusIdx = 0;
    }
  }

  public setLetterbox(active: boolean): void {
    this.letterboxTop.classList.toggle('active', active);
    this.letterboxBottom.classList.toggle('active', active);
  }

  public showAmbientCaption(speaker: string, text: string, durationSec = 4.6): void {
    this.ambSpeaker.textContent = speaker;
    this.ambText.textContent = text;
    this.ambientCaption.classList.remove('hidden');
    this.ambientTimer = durationSec;
  }

  public showNextHorizonPrompt(regionId: Exclude<RegionId, 'vetravati_opening'> | null): void {
    this.nextHorizonTarget = regionId;
    if (!regionId) {
      this.nextHorizonCard.classList.add('hidden');
      return;
    }
    const def = REGIONS[regionId];
    this.nhTitle.textContent = `Horizon Charted — ${def.name}`;
    this.nhDesc.textContent = def.chartBearing;
    this.btnNhSail.textContent = `Set Sail for ${def.shortName} → [Enter]`;
    this.nextHorizonCard.classList.remove('hidden');
  }

  public showPauseModal(show: boolean, heading = 'Paused'): void {
    this.modalHeading.textContent = heading;
    this.btnRestart.classList.toggle('hidden-ui', this.settingsOpenedFromTitle);
    this.btnToTitle.classList.toggle('hidden-ui', this.settingsOpenedFromTitle);
    this.btnResume.textContent = this.settingsOpenedFromTitle ? 'Close' : 'Resume';
    this.pauseModal.classList.toggle('hidden', !show);
    if (show) this.renderKeybindGrid();
  }

  public setLocationAndObjective(location: string, objective: string): void {
    if (this.hudLocation.textContent !== location || this.hudObjective.textContent !== objective) {
      this.hudLocation.textContent = location;
      this.hudObjective.textContent = objective;
      this.pingHudActivity();
    }
  }

  public pingHudActivity(): void {
    this.hudActivityTimer = 6.0;
    this.hudLeft.classList.remove('faded');
  }

  public updateHudMeters(
    dt: number,
    breathRatio: number,
    showBreath: boolean,
    staminaRatio: number,
    showStamina: boolean,
    hpRatio?: number,
    resonanceRatio?: number
  ): void {
    if (typeof hpRatio === 'number') {
      this.hpFill.style.width = `${Math.max(0, Math.min(100, hpRatio * 100))}%`;
    }

    if (typeof resonanceRatio === 'number') {
      this.resMeter.classList.remove('hidden');
      this.resFill.style.width = `${Math.max(0, Math.min(100, resonanceRatio * 100))}%`;
    } else {
      this.resMeter.classList.add('hidden');
    }

    this.breathMeter.classList.toggle('hidden', !showBreath);
    if (showBreath) {
      this.breathFill.style.width = `${Math.max(0, Math.min(100, breathRatio * 100))}%`;
      this.breathFill.style.background =
        breathRatio < 0.3
          ? 'linear-gradient(90deg, #c9473a, #ff8f75)'
          : 'linear-gradient(90deg, #3f9eb0, #8de4ee)';
      this.pingHudActivity();
    }

    this.staminaMeter.classList.toggle('hidden', !showStamina);
    if (showStamina) {
      this.staminaFill.style.width = `${Math.max(0, Math.min(100, staminaRatio * 100))}%`;
      this.pingHudActivity();
    }

    if (this.hudActivityTimer > 0) {
      this.hudActivityTimer -= dt;
      if (this.hudActivityTimer <= 0 && !showBreath && !showStamina) {
        this.hudLeft.classList.add('faded');
      }
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastBanner.classList.remove('visible');
      }
    }

    if (this.ambientTimer > 0) {
      this.ambientTimer -= dt;
      if (this.ambientTimer <= 0) {
        this.ambientCaption.classList.add('hidden');
      }
    }
  }

  public showInteractPrompt(text: string | null): void {
    if (!text) {
      this.interactPrompt.classList.add('hidden');
    } else {
      this.interactPrompt.textContent = text;
      this.interactPrompt.classList.remove('hidden');
    }
  }

  public showDialogue(line: DialogueLine): void {
    this.dialogueSpeaker.textContent = line.emotion ? `${line.speaker}  ·  ${line.emotion}` : line.speaker;
    this.dialogueText.textContent = line.text;
    const hasVoice = Boolean(line.id || line.voiceAsset || lookupVoiceFileByText(line.text));
    this.btnVoiceReplay.classList.toggle('hidden-ui', !hasVoice);
    this.dialogueBox.classList.remove('hidden');
    this.ambientCaption.classList.add('hidden');
    this.showInteractPrompt(null);
  }

  public hideDialogue(): void {
    this.dialogueBox.classList.add('hidden');
  }

  public showToast(message: string, duration = 3.2): void {
    this.toastBanner.textContent = message;
    this.toastBanner.classList.add('visible');
    this.toastTimer = duration;
  }

  public showTitleReveal(): void {
    this.uiLayer.classList.add('hidden-ui');
    this.titleReveal.classList.remove('hidden');
    requestAnimationFrame(() => this.titleReveal.classList.add('visible'));
  }

  public hideTitleReveal(restoreUiLayer = true): void {
    this.titleReveal.classList.remove('visible');
    this.titleReveal.classList.add('hidden');
    if (restoreUiLayer) {
      this.uiLayer.classList.remove('hidden-ui');
    }
  }

  public async openSaveSlots(): Promise<void> {
    this.closeAllSubModals();
    const slots = await this.handlers.onListSaveSlots();
    const activeSlot = this.handlers.getSave().slotId;
    this.savesList.innerHTML = '';

    for (const s of slots) {
      const regionName =
        s.save.currentRegion === 'vetravati_opening'
          ? 'Chapter I — Vetravati'
          : REGIONS[s.save.currentRegion]?.name ?? s.save.currentRegion;
      const card = document.createElement('div');
      card.className = 'journal-entry';
      card.innerHTML = `
        <div class="journal-entry-title">
          Slot ${s.slotId} ${s.slotId === activeSlot ? '• (ACTIVE)' : ''}
        </div>
        <div class="journal-entry-body">
          ${
            s.hasExisting
              ? `${regionName}<br/>Communities: ${s.save.rescuedSurvivors.length} • Completed Regions: ${s.save.completedRegions.length}/6 • Time: ${formatPlayTime(s.save.playTimeSeconds)}`
              : 'Empty Slot — Begin a new journey in Vetravati'
          }
        </div>
        <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">
          <button class="btn-primary" data-act="load" style="padding:5px 12px;font-size:12px;" type="button">
            ${s.hasExisting ? 'Load Slot' : 'Start Here'}
          </button>
          ${
            s.hasExisting
              ? '<button class="btn-secondary" data-act="fresh" style="padding:5px 10px;font-size:12px;" type="button">New Game</button><button class="btn-secondary" data-act="del" style="padding:5px 10px;font-size:12px;" type="button">Clear</button>'
              : ''
          }
        </div>
      `;
      card.querySelector('[data-act="load"]')!.addEventListener('click', async () => {
        this.savesModal.classList.add('hidden');
        await this.handlers.onSelectSaveSlot(s.slotId, !s.hasExisting);
      });
      card.querySelector('[data-act="fresh"]')?.addEventListener('click', async () => {
        this.savesModal.classList.add('hidden');
        await this.handlers.onSelectSaveSlot(s.slotId, true);
      });
      card.querySelector('[data-act="del"]')?.addEventListener('click', async () => {
        await this.handlers.onDeleteSaveSlot(s.slotId);
        await this.openSaveSlots();
      });
      this.savesList.appendChild(card);
    }

    this.savesModal.classList.remove('hidden');
  }

  public openCredits(): void {
    this.closeAllSubModals();
    this.creditsModal.classList.remove('hidden');
  }

  public openWorldChart(): void {
    this.closeAllSubModals();
    const save = this.handlers.getSave();

    // Build SVG sea routes & compass rose
    const lines = WORLD_CHART_ORDER.slice(0, -1)
      .map((id, i) => {
        const a = REGIONS[id];
        const b = REGIONS[WORLD_CHART_ORDER[i + 1]];
        const bUnlocked = save.unlockedRegions.includes(b.id);
        return `<line x1="${a.chartX}%" y1="${a.chartY}%" x2="${b.chartX}%" y2="${b.chartY}%" stroke="${
          bUnlocked ? '#d89b5c' : '#3a4654'
        }" stroke-width="1.5" stroke-dasharray="4 4" opacity="${bUnlocked ? 0.78 : 0.4}" />`;
      })
      .join('');

    this.seaChartMap.innerHTML = `
      <svg class="sea-chart-svg" viewBox="0 0 600 220" preserveAspectRatio="none">
        <g opacity="0.16" stroke="#7fb2c8" stroke-width="0.6">
          <line x1="0" y1="55" x2="600" y2="55" />
          <line x1="0" y1="110" x2="600" y2="110" />
          <line x1="0" y1="165" x2="600" y2="165" />
          <line x1="150" y1="0" x2="150" y2="220" />
          <line x1="300" y1="0" x2="300" y2="220" />
          <line x1="450" y1="0" x2="450" y2="220" />
        </g>
        <g transform="translate(44,182)" opacity="0.55" stroke="#d89b5c" fill="none">
          <circle cx="0" cy="0" r="16" stroke-width="1" />
          <line x1="0" y1="-21" x2="0" y2="21" stroke-width="1" />
          <line x1="-21" y1="0" x2="21" y2="0" stroke-width="1" />
          <polygon points="0,-16 3,-3 -3,-3" fill="#d89b5c" />
        </g>
      </svg>
      <svg class="sea-chart-svg">${lines}</svg>
    `;

    let selectedId: Exclude<RegionId, 'vetravati_opening'> =
      save.currentRegion === 'vetravati_opening' ? 'refuge' : save.currentRegion;

    const renderInspector = () => {
      const reg = REGIONS[selectedId];
      const unlocked = selectedId === 'refuge' || save.unlockedRegions.includes(selectedId);
      const done = save.completedRegions.includes(selectedId);
      const isHere = save.currentRegion === selectedId;

      this.seaChartInspector.innerHTML = `
        <div>
          <div class="chart-card-title">${unlocked ? reg.name : 'Uncharted Horizon'}</div>
          <div class="chart-card-sub">${unlocked ? reg.chartBearing : 'Explore charted waters to uncover this bearing.'}</div>
          <div class="chart-badge${done ? ' done' : ''}" style="margin-top:4px;">
            ${isHere ? 'CURRENTLY DOCKED' : done ? 'HARMONIZED' : unlocked ? 'CHARTED BEARING' : 'UNCHARTED'}
          </div>
        </div>
        <button class="btn-primary" id="btn-chart-sail" type="button" style="padding:7px 14px;font-size:12px;white-space:nowrap;" ${
          !unlocked || isHere ? 'disabled' : ''
        }>${isHere ? 'Docked' : 'Set Sail'}</button>
      `;
      this.seaChartInspector.querySelector('#btn-chart-sail')?.addEventListener('click', () => {
        if (unlocked && !isHere) {
          this.chartModal.classList.add('hidden');
          this.handlers.onTravelRegion(selectedId);
        }
      });
    };

    for (const id of WORLD_CHART_ORDER) {
      const reg = REGIONS[id];
      const unlocked = id === 'refuge' || save.unlockedRegions.includes(id);
      const done = save.completedRegions.includes(id);
      const isHere = save.currentRegion === id;

      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = `sea-pin${isHere ? ' current' : ''}${done ? ' done' : ''}${!unlocked ? ' locked' : ''}${
        selectedId === id ? ' selected' : ''
      }`;
      pin.style.left = `${reg.chartX}%`;
      pin.style.top = `${reg.chartY}%`;
      pin.innerHTML = `<span class="sea-pin-dot"></span><span>${unlocked ? reg.shortName : '???'}</span>`;
      pin.addEventListener('click', () => {
        selectedId = id;
        this.seaChartMap.querySelectorAll('.sea-pin').forEach((el) => el.classList.remove('selected'));
        pin.classList.add('selected');
        renderInspector();
      });
      this.seaChartMap.appendChild(pin);
    }

    renderInspector();
    this.chartModal.classList.remove('hidden');
  }

  public openJournal(): void {
    this.closeAllSubModals();
    const save = this.handlers.getSave();
    const unlocked = JOURNAL_ENTRIES.filter((e) => save.journalIds.includes(e.id));

    const renderCat = (cat: 'fact' | 'question' | 'interpretation', title: string) => {
      const items = unlocked.filter((e) => e.category === cat);
      if (items.length === 0) return '';
      return `
        <div class="section-hdr">${title}</div>
        ${items
          .map(
            (e) => `
          <div class="journal-entry">
            <div class="journal-entry-title">${e.title}</div>
            <div class="journal-entry-body">${e.body}</div>
          </div>`
          )
          .join('')}
      `;
    };

    // 3-Level Hint Ladder for current region
    const regionKey = save.currentRegion;
    const hintSet = HINT_LADDER[regionKey];
    const hintLvl = save.hintLevelUnlocked?.[regionKey] ?? 0;

    // Side Quests status
    const questHtml = SIDE_QUESTS.map((q) => {
      let statusText = 'Active';
      if (q.id === 'potter_instrument') {
        statusText =
          save.sideQuests.potter_instrument === 'completed'
            ? 'Returned to Kashi (Complete)'
            : save.potterInstrumentFound
            ? 'Tanpura Found — Return to Refuge'
            : 'Search Drowned Capital lower alcove';
      } else if (q.id === 'ketu_nav_marks') {
        statusText = `${save.navMarksFound.length} / 3 Marks Found`;
      } else if (q.id === 'ketu_family') {
        statusText =
          save.saltFerryFreed || save.rescuedSurvivors.includes('Salt Ferry Families')
            ? 'Nila & Salt Ferry Safe (Complete)'
            : 'Search Salt Kingdom';
      }
      return `
        <div class="journal-entry">
          <div class="journal-entry-title">${q.title} — <span style="color:#d89b5c">${statusText}</span></div>
          <div class="journal-entry-body">${q.desc}</div>
        </div>`;
    }).join('');

    this.journalBody.innerHTML =
      `<div class="section-hdr">3-Step Hint Ladder (${hintSet.title})</div>
       <div class="journal-entry" id="hint-ladder-box">
         ${hintLvl >= 1 ? `<div class="journal-entry-body"><strong>1. Observation:</strong> ${hintSet.observation}</div>` : ''}
         ${hintLvl >= 2 ? `<div class="journal-entry-body" style="margin-top:4px;"><strong>2. Direction:</strong> ${hintSet.directional}</div>` : ''}
         ${hintLvl >= 3 ? `<div class="journal-entry-body" style="margin-top:4px;"><strong>3. Solution:</strong> ${hintSet.solution}</div>` : ''}
         ${
           hintLvl < 3
             ? `<button class="btn-secondary" id="btn-reveal-hint" type="button" style="margin-top:6px;padding:5px 10px;font-size:12px;">
                  Reveal Hint Level ${hintLvl + 1} / 3
                </button>`
             : ''
         }
       </div>
       <div class="section-hdr">Community Side Quests</div>
       ${questHtml}` +
      renderCat('fact', 'Observed Facts') +
      renderCat('question', 'Unresolved Questions') +
      renderCat('interpretation', 'Ila’s Interpretations');

    this.journalBody.querySelector('#btn-reveal-hint')?.addEventListener('click', () => {
      this.handlers.onUnlockHint(regionKey, hintLvl + 1);
      this.openJournal();
    });

    this.journalModal.classList.remove('hidden');
  }

  public openCraftAndRefuge(): void {
    this.closeAllSubModals();
    const save = this.handlers.getSave();
    const m = save.materials;

    this.craftBody.innerHTML = `
      <div class="section-hdr">Floating Refuge Community (${save.rescuedSurvivors.length})</div>
      <div class="journal-entry">
        <div class="journal-entry-body">${save.rescuedSurvivors.join(' • ')}</div>
      </div>

      <div class="section-hdr">Salvaged Materials</div>
      <div class="mat-bar">
        <span class="mat-pill">TIMBER: ${m.timber}</span>
        <span class="mat-pill">FIBRE: ${m.fibre}</span>
        <span class="mat-pill">METAL: ${m.metal}</span>
        <span class="mat-pill">RESIN: ${m.resin}</span>
      </div>

      <div class="section-hdr">Active Weapon: ${WEAPON_SPECS[save.activeWeapon || 'boatwright'].name}</div>
      <div class="journal-entry">
        <div class="journal-entry-body">${WEAPON_SPECS[save.activeWeapon || 'boatwright'].description}</div>
      </div>

      <div class="section-hdr">Equipment Unlocked</div>
      ${save.equipment
        .map(
          (eq) => `
        <div class="journal-entry">
          <div class="journal-entry-title">${EQUIPMENT_INFO[eq].name}</div>
          <div class="journal-entry-body">${EQUIPMENT_INFO[eq].desc}</div>
        </div>`
        )
        .join('')}

      <div class="section-hdr">Refuge Workshop Upgrades (Boat Lv.${save.boatLevel} • Lantern Lv.${save.lanternLevel})</div>
      <div id="recipe-list"></div>
    `;

    const recipeList = this.craftBody.querySelector('#recipe-list')!;
    for (const r of CRAFT_RECIPES) {
      const canAfford =
        m.timber >= (r.cost.timber ?? 0) &&
        m.fibre >= (r.cost.fibre ?? 0) &&
        m.metal >= (r.cost.metal ?? 0) &&
        m.resin >= (r.cost.resin ?? 0);
      const costText = Object.entries(r.cost)
        .map(([k, v]) => `${v} ${k}`)
        .join(', ');
      const row = document.createElement('div');
      row.className = 'journal-entry';
      row.style.display = 'flex';
      row.style.justifyContent = 'space-between';
      row.style.alignItems = 'center';
      row.style.gap = '10px';
      row.innerHTML = `
        <div>
          <div class="journal-entry-title">${r.name}</div>
          <div class="journal-entry-body">${r.desc} <span style="color:#d89b5c">(${costText})</span></div>
        </div>
        <button class="btn-secondary" style="padding:6px 12px;font-size:12px;" type="button" ${canAfford ? '' : 'disabled'}>Craft</button>
      `;
      row.querySelector('button')!.addEventListener('click', () => {
        this.handlers.onCraftRecipe(r);
        this.openCraftAndRefuge();
      });
      recipeList.appendChild(row);
    }

    this.craftModal.classList.remove('hidden');
  }

  public showEndingChoice(sanctuaryRestored: boolean): void {
    this.closeAllSubModals();
    const eligibleB = isEndingBEligible({ sanctuaryRestored });
    this.endingPanel.innerHTML = `
      <img src="assets/sprites/banyan_leaf.png" alt="Banyan Leaf" class="leaf-emblem" />
      <div class="modal-title">The Banyan Leaf</div>
      <div class="modal-scroll">
        <p class="dialogue-text" style="text-align:center;margin-bottom:14px;">
          The Last Anchor falls silent. Across the calm, shoreless sea, a single luminous banyan leaf drifts in quiet radiance.
          From a respectful distance, creation rests in peaceful stillness—reminding Ila that every ending remembers a beginning.
          What will you choose to preserve?
        </p>
        <div class="menu-stack">
          <button class="btn-primary" id="btn-end-a" type="button">Carry the Stories</button>
          <p class="chart-card-sub" style="text-align:center;margin-bottom:6px;">
            Release every preservation anchor completely. Carry Vetravati forward through living survivors, craft, and testimony.
          </p>
          <button class="btn-secondary" id="btn-end-b" type="button" ${eligibleB ? '' : 'disabled'}>
            Hold the Shore ${eligibleB ? '' : '(Restore Salt Sanctuary First)'}
          </button>
          <p class="chart-card-sub" style="text-align:center;">
            Release the dangerous network while keeping one bounded, peaceful memory sanctuary open to the tide.
          </p>
        </div>
      </div>
    `;
    this.endingPanel.querySelector('#btn-end-a')!.addEventListener('click', () => {
      this.handlers.onChooseEnding('carry_the_stories');
    });
    if (eligibleB) {
      this.endingPanel.querySelector('#btn-end-b')!.addEventListener('click', () => {
        this.handlers.onChooseEnding('hold_the_shore');
      });
    }
    this.endingModal.classList.remove('hidden');
  }

  public showEpilogue(ending: Exclude<EndingType, null>, save: SaveData): void {
    const title = ending === 'carry_the_stories' ? 'Ending A — Carry the Stories' : 'Ending B — Hold the Shore';
    const tanpuraNote =
      save.sideQuests.potter_instrument === 'completed' || save.potterInstrumentFound
        ? ' Kashi’s cedar tanpura sounds softly across the evening tide.'
        : '';
    const marksNote =
      save.navMarksFound.length >= 3
        ? ' Ketu charts the new currents with all three recovered brass sea-marks.'
        : '';

    const body =
      ending === 'carry_the_stories'
        ? `Ila lowers the Survey Instrument and lets the final anchor dissolve into the tide. No frozen palace remains—yet aboard the Floating Refuge, Devaki teaches young surveyors to read living currents, Ketu jokes over warm lanterns, and Vana’s banyan saplings take root.${tanpuraNote}${marksNote} As the leaf drifts toward dawn, Vetravati endures in every story spoken aloud.`
        : `Ila releases the Keeper’s vast network, freeing the ocean’s currents, while keeping one small, safely bounded sanctuary archive open to the sky. The Keeper watches in quiet gratitude as survivors visit not to hide from tomorrow, but to honor what came before.${tanpuraNote}${marksNote} Responsibility, remembrance, and acceptance travel together into the dawn.`;

    this.endingPanel.innerHTML = `
      <img src="assets/sprites/banyan_leaf.png" alt="Banyan Leaf" class="leaf-emblem" />
      <div class="modal-title">${title}</div>
      <div class="modal-scroll">
        <p class="dialogue-text" style="line-height:1.55;margin-bottom:12px;">${body}</p>
        <div class="journal-entry" style="margin-bottom:14px;">
          <div class="journal-entry-title">Journey Summary</div>
          <div class="journal-entry-body">
            Communities Aboard Refuge: ${save.rescuedSurvivors.join(', ')}<br/>
            Regions Charted: ${save.completedRegions.length} / 6 • Journal Records: ${save.journalIds.length} • Nav Marks: ${save.navMarksFound.length} / 3
          </div>
        </div>
        <p class="chart-card-sub" style="text-align:center;font-style:italic;margin-bottom:10px;">
          PRALAYA — The World That Ended is an original fictional work inspired by the contemplative vision of Sage Markandeya in the Bhagavata Purana (Canto 12, Chapter 9).
        </p>
        ${createGroveLockupHtml('ending')}
      </div>
      <div class="modal-footer">
        <div class="menu-stack">
          <button class="btn-primary" id="btn-epilogue-refuge" type="button">Return to Floating Refuge</button>
          <button class="btn-secondary" id="btn-epilogue-title" type="button">Main Menu</button>
        </div>
      </div>
    `;
    this.endingPanel.querySelector('#btn-epilogue-refuge')!.addEventListener('click', () => {
      this.endingModal.classList.add('hidden');
      this.handlers.onTravelRegion('refuge');
    });
    this.endingPanel.querySelector('#btn-epilogue-title')!.addEventListener('click', () => {
      this.endingModal.classList.add('hidden');
      this.handlers.onToTitle();
    });
    this.endingModal.classList.remove('hidden');
  }

  /** Enables D-Pad / Stick / A / B controller navigation in Title Screen and Modals */
  private startMenuGamepadLoop(): void {
    let lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      this.padCooldown = Math.max(0, this.padCooldown - dt);

      const activeContainer = this.getActiveMenuContainer();
      if (activeContainer) {
        try {
          const pad = navigator.getGamepads?.()[0];
          if (pad) {
            const buttons = Array.from(activeContainer.querySelectorAll<HTMLButtonElement>('button:not([disabled])')).filter(
              (b) => !b.classList.contains('hidden-ui') && b.offsetParent !== null
            );
            if (buttons.length > 0) {
              const up = pad.axes[1] < -0.5 || Boolean(pad.buttons[12]?.pressed);
              const down = pad.axes[1] > 0.5 || Boolean(pad.buttons[13]?.pressed);
              if (this.padCooldown <= 0 && (up || down)) {
                this.menuFocusIdx = (this.menuFocusIdx + (down ? 1 : -1) + buttons.length) % buttons.length;
                this.padCooldown = 0.22;
              }
              buttons.forEach((b, idx) => b.classList.toggle('btn-focused', idx === this.menuFocusIdx % buttons.length));

              const aNow = Boolean(pad.buttons[0]?.pressed);
              const bNow = Boolean(pad.buttons[1]?.pressed);
              if (aNow && !this.prevPadButtons[0]) {
                buttons[this.menuFocusIdx % buttons.length]?.click();
              }
              if (bNow && !this.prevPadButtons[1]) {
                if (this.isSubModalOpen() && this.endingModal.classList.contains('hidden')) {
                  this.closeAllSubModals();
                } else if (!this.pauseModal.classList.contains('hidden')) {
                  this.btnResume.click();
                }
              }
              this.prevPadButtons[0] = aNow;
              this.prevPadButtons[1] = bNow;
            }
          }
        } catch {
          // Ignore gamepad errors
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  private getActiveMenuContainer(): HTMLElement | null {
    const splash = document.getElementById('studio-splash');
    if (splash && !splash.classList.contains('hidden-ui')) return null;
    const modals = [
      this.endingModal,
      this.savesModal,
      this.chartModal,
      this.journalModal,
      this.craftModal,
      this.creditsModal,
      this.pauseModal,
    ];
    for (const m of modals) {
      if (!m.classList.contains('hidden')) return m;
    }
    if (!this.titleReveal.classList.contains('hidden')) return this.titleReveal;
    if (!this.titleScreen.classList.contains('hidden')) return this.titleScreen;
    return null;
  }
}
