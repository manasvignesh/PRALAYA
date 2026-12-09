import { AudioManager } from './audio';
import { StudioSplashController } from './branding';
import { Pralaya3DGame } from './engine3d/Pralaya3DGame';
import {
  createDefaultSave,
  DEFAULT_KEYBINDINGS,
  hasProgressInSave,
} from './gameRules';
import { InputTracker } from './input';
import {
  DEFAULT_SAVE,
  deleteSaveSlot,
  listSaveSlots,
  loadSaveData,
  loadSaveSlot,
  persistSaveData,
  registerAutoSave,
  setActiveSlotId,
  setTouchGamepadMode,
} from './platform';
import type { CraftRecipe } from './regionsData';
import { TouchControlsController, loadTouchModePreference } from './touchControls';
import type { AccessibilitySettings, EndingType, RegionId, SaveData } from './types';
import { UIController } from './ui';
import { VoiceManager } from './voiceSystem';

async function boot(): Promise<void> {
  if (document.fonts?.ready) {
    await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 400))]);
  }

  let currentSave: SaveData = structuredClone(DEFAULT_SAVE);
  const audio = new AudioManager(currentSave.settings);
  const voice = new VoiceManager(currentSave.settings, {
    onMusicDuck: (ducked) => audio.setDialogueDucking(ducked),
  });
  const input = new InputTracker();
  let touchControls: TouchControlsController | null = null;
  let game3d!: Pralaya3DGame;

  const ui = new UIController(currentSave.settings, {
    getSave: () => currentSave,
    onStartNew: () => {
      audio.unlock();
      const preserved = { ...currentSave.settings, keybindings: { ...currentSave.settings.keybindings } };
      currentSave = createDefaultSave(currentSave.slotId);
      currentSave.settings = preserved;
      game3d.startNewGame();
      ui.setContinueAvailable(hasProgressInSave(currentSave), currentSave);
    },
    onStartVoyage: () => {
      audio.unlock();
      currentSave.chapter1Completed = true;
      game3d.travelToRegion('refuge');
    },
    onContinue: () => {
      audio.unlock();
      game3d.continueGame();
    },
    onResume: () => {
      game3d.resume();
    },
    onRestart: () => {
      audio.unlock();
      game3d.restartCurrent();
    },
    onToTitle: () => {
      game3d.returnToTitle();
    },
    onTogglePause: () => {
      if (window.game?.state.screen === 'paused') game3d.resume();
      else game3d.pause();
    },
    onToggleMute: () => {
      audio.unlock();
      currentSave.settings.muted = !currentSave.settings.muted;
      game3d.applySettings(currentSave.settings);
      ui.syncSettingsInputs(currentSave.settings);
      void persistSaveData(currentSave);
    },
    onSettingsChange: (nextSettings: AccessibilitySettings) => {
      currentSave.settings = { ...nextSettings, keybindings: { ...nextSettings.keybindings } };
      game3d.applySettings(currentSave.settings);
      void persistSaveData(currentSave);
    },
    onDialogueAdvance: () => {
      game3d.advanceDialogue();
    },
    onVoiceReplay: () => {
      audio.unlock();
      voice.replayCurrent();
    },
    onRevealSail: () => {
      currentSave.chapter1Completed = true;
      game3d.travelToRegion('drowned_capital');
    },
    onTravelRegion: (regionId) => {
      audio.unlock();
      if (regionId === 'refuge' || currentSave.completedRegions.includes(regionId)) {
        game3d.travelToRegion(regionId);
      } else {
        game3d.launchOpenOcean(currentSave.currentRegion || 'refuge');
      }
    },
    onCraftRecipe: (recipe: CraftRecipe) => {
      game3d.handleCraftRecipe(recipe);
    },
    onChooseEnding: (ending: Exclude<EndingType, null>) => {
      game3d.handleEndingChoice(ending);
    },
    onUnlockHint: (regionId, level) => {
      currentSave.hintLevelUnlocked[regionId] = Math.max(currentSave.hintLevelUnlocked[regionId] ?? 0, level);
      void persistSaveData(currentSave);
    },
    onListSaveSlots: () => listSaveSlots(),
    onSelectSaveSlot: async (slotId, startFresh) => {
      await setActiveSlotId(slotId);
      if (startFresh) {
        const preserved = { ...currentSave.settings, keybindings: { ...currentSave.settings.keybindings } };
        currentSave = createDefaultSave(slotId);
        currentSave.settings = preserved;
        await persistSaveData(currentSave);
        ui.setContinueAvailable(false, currentSave);
        game3d.startNewGame();
      } else {
        const { save, hasExisting, recoveredFromBackup } = await loadSaveSlot(slotId);
        currentSave = save;
        game3d.applySettings(save.settings);
        ui.syncSettingsInputs(save.settings);
        ui.setContinueAvailable(hasExisting, currentSave);
        if (recoveredFromBackup) {
          ui.showToast('Recovered save data from integrity backup.', 3.0);
        }
        if (hasExisting) {
          game3d.continueGame();
        } else {
          game3d.startNewGame();
        }
      }
    },
    onDeleteSaveSlot: async (slotId) => {
      await deleteSaveSlot(slotId);
      if (currentSave.slotId === slotId) {
        const preserved = { ...currentSave.settings, keybindings: { ...currentSave.settings.keybindings } };
        currentSave = createDefaultSave(slotId);
        currentSave.settings = preserved;
        ui.setContinueAvailable(false, currentSave);
      }
    },
    onUiSound: (kind) => {
      audio.unlock();
      audio.playUiSfx(kind);
    },
    onReplayIntro: () => {
      audio.unlock();
      ui.setTitleMenuEntering(true);
      studioSplash.play(true);
    },
    onTouchModeChange: (mode) => {
      touchControls?.setModeSetting(mode);
    },
    getTouchMode: () => touchControls?.getModeSetting() ?? loadTouchModePreference(),
    onInteractPromptTap: () => {
      const code = currentSave.settings.keybindings?.interact || DEFAULT_KEYBINDINGS.interact;
      window.dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true }));
      setTimeout(() => {
        window.dispatchEvent(new KeyboardEvent('keyup', { code, key: code, bubbles: true }));
      }, 60);
    },
  });

  const root = document.getElementById('game-root')!;
  game3d = new Pralaya3DGame(root, {
    get save() {
      return currentSave;
    },
    set save(v: SaveData) {
      currentSave = v;
    },
    audio,
    voice,
    ui,
    input,
    persistSave: async () => {
      await persistSaveData(currentSave);
      ui.setContinueAvailable(hasProgressInSave(currentSave), currentSave);
    },
    markMenuMusicEligible: () => {
      audio.unlock();
    },
  });

  setTouchGamepadMode('menu');

  const studioSplash = new StudioSplashController('studio-splash', {
    onPlayIntroChime: () => {
      audio.unlock();
      audio.playStudioIntro();
    },
    onBeginFadeToMenu: () => {
      ui.setTitleMenuEntering(false);
    },
    onFinished: () => {
      ui.setTitleMenuEntering(false);
    },
  });

  const bootParams = new URLSearchParams(window.location.search);
  if (bootParams.get('region') || bootParams.get('skipSplash') === '1') {
    studioSplash.forceSkipImmediate();
  } else {
    ui.setTitleMenuEntering(true);
    studioSplash.play(false);
  }

  loadSaveData().then(({ save, hasExisting, recoveredFromBackup }) => {
    currentSave = save;
    game3d.applySettings(save.settings);
    ui.syncSettingsInputs(save.settings);
    ui.setContinueAvailable(hasExisting, currentSave);
    if (recoveredFromBackup) {
      ui.showToast(`Save Slot ${save.slotId} recovered from backup.`, 3.0);
    }

    const reqRegion = bootParams.get('region') as RegionId | null;
    if (reqRegion && WORLD_REGION_VALID(reqRegion)) {
      if (reqRegion !== 'vetravati_opening') {
        currentSave.equipment = [
          'rope_spool',
          'short_spear',
          'lantern',
          'survey_instrument',
          'reinforced_rope',
          'tethered_spear',
          'reinforced_harpoon',
          'current_vane',
          'air_vessel',
          'relay_buoy',
        ];
        currentSave.chapter1Completed = true;
        currentSave.sanctuaryRestored = true;
        game3d.travelToRegion(reqRegion);
      } else {
        game3d.startNewGame();
      }
    }
  });

  registerAutoSave(() => currentSave);

  const unlockOnce = () => {
    audio.unlock();
    window.removeEventListener('pointerdown', unlockOnce);
    window.removeEventListener('keydown', unlockOnce);
  };
  window.addEventListener('pointerdown', unlockOnce);
  window.addEventListener('keydown', unlockOnce);

  // Offline Virtual Touch Controls (Android APK & mobile touchscreens)
  touchControls = new TouchControlsController('touch-controls', {
    isGameplayVisible: () => {
      const splash = document.getElementById('studio-splash');
      const title = document.getElementById('title-screen');
      const uiLayer = document.getElementById('ui-layer');
      const dialogue = document.getElementById('dialogue-box');
      if (!uiLayer || uiLayer.classList.contains('hidden-ui')) return false;
      if (splash && !splash.classList.contains('hidden-ui')) return false;
      if (title && !title.classList.contains('hidden')) return false;
      if (dialogue && !dialogue.classList.contains('hidden')) return false;
      if (ui.isSubModalOpen()) return false;
      const pauseModal = document.getElementById('pause-modal');
      if (pauseModal && !pauseModal.classList.contains('hidden')) return false;
      const titleReveal = document.getElementById('title-reveal');
      if (titleReveal && !titleReveal.classList.contains('hidden')) return false;
      return true;
    },
    getBindingCode: (action) =>
      action === 'sprint' ? 'ShiftLeft' : currentSave.settings.keybindings?.[action] || DEFAULT_KEYBINDINGS[action],
  });
  const obs = new MutationObserver(() => touchControls?.syncVisibility());
  for (const id of [
    'studio-splash',
    'title-screen',
    'ui-layer',
    'dialogue-box',
    'pause-modal',
    'saves-modal',
    'chart-modal',
    'journal-modal',
    'craft-modal',
    'credits-modal',
    'ending-modal',
    'title-reveal',
  ]) {
    const el = document.getElementById(id);
    if (el) obs.observe(el, { attributes: true, attributeFilter: ['class'] });
  }
  touchControls.syncVisibility();
}

function WORLD_REGION_VALID(r: string): r is RegionId {
  return [
    'vetravati_opening',
    'refuge',
    'drowned_capital',
    'canopy_sea',
    'sunken_observatory',
    'salt_kingdom',
    'abyssal_archive',
    'last_shore',
  ].includes(r);
}

boot();
