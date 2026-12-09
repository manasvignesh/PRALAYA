import Phaser from 'phaser';
import { AudioManager } from './audio';
import { StudioSplashController } from './branding';
import { TouchControlsController, loadTouchModePreference } from './touchControls';
import { UIController } from './ui';
import { VoiceManager } from './voiceSystem';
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
import { canAffordCost, createDefaultSave, DEFAULT_KEYBINDINGS, getBestWeaponTier, hasProgressInSave } from './gameRules';
import { VetravatiScene } from './scenes/VetravatiScene';
import { RegionScene } from './scenes/RegionScene';
import { OceanVoyageScene } from './scenes/OceanVoyageScene';
import type { AccessibilitySettings, EndingType, RegionId, SaveData } from './types';
import type { CraftRecipe } from './regionsData';

async function boot(): Promise<void> {
  if (document.fonts?.ready) {
    await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 400))]);
  }

  let currentSave: SaveData = structuredClone(DEFAULT_SAVE);
  const audio = new AudioManager(currentSave.settings);
  const voice = new VoiceManager(currentSave.settings, {
    onMusicDuck: (ducked) => audio.setDialogueDucking(ducked),
  });
  const vetravatiScene = new VetravatiScene();
  const regionScene = new RegionScene();
  const oceanVoyageScene = new OceanVoyageScene();
  let activeSceneKey: 'VetravatiScene' | 'RegionScene' | 'OceanVoyageScene' = 'VetravatiScene';
  let game!: Phaser.Game;
  let vetravatiCreated = false;
  let pendingPreviewRegion: Exclude<RegionId, 'vetravati_opening'> | null = null;
  let touchControls: TouchControlsController | null = null;

  const travelToRegion = (regionId: Exclude<RegionId, 'vetravati_opening'>) => {
    audio.unlock();
    voice.stop();
    audio.setStormIntensity(0);
    currentSave.currentRegion = regionId;
    if (!currentSave.unlockedRegions.includes(regionId)) {
      currentSave.unlockedRegions.push(regionId);
    }
    persistSaveData(currentSave);
    activeSceneKey = 'RegionScene';
    ui.showTitleScreen(false);
    ui.showInteractPrompt(null);
    regionScene.setTargetRegion(regionId);
    if (game.scene.isActive('VetravatiScene')) game.scene.stop('VetravatiScene');
    if (game.scene.isActive('OceanVoyageScene')) game.scene.stop('OceanVoyageScene');
    if (game.scene.isActive('RegionScene')) {
      regionScene.scene.restart({ regionId });
    } else {
      game.scene.start('RegionScene', { regionId });
    }
  };

  const sailToRegion = (regionId: Exclude<RegionId, 'vetravati_opening'>) => {
    audio.unlock();
    voice.stop();
    activeSceneKey = 'OceanVoyageScene';
    ui.showTitleScreen(false);
    ui.showInteractPrompt(null);
    oceanVoyageScene.setDestination(regionId);
    if (game.scene.isActive('VetravatiScene')) game.scene.stop('VetravatiScene');
    if (game.scene.isActive('RegionScene')) game.scene.stop('RegionScene');
    if (game.scene.isActive('OceanVoyageScene')) {
      oceanVoyageScene.scene.restart({ regionId });
    } else {
      game.scene.start('OceanVoyageScene', { regionId });
    }
  };

  const launchCurrentSave = () => {
    audio.unlock();
    if (currentSave.currentRegion && currentSave.currentRegion !== 'vetravati_opening') {
      travelToRegion(currentSave.currentRegion);
    } else {
      activeSceneKey = 'VetravatiScene';
      ui.setRegionMode(false);
      if (game.scene.isActive('RegionScene')) game.scene.stop('RegionScene');
      if (!game.scene.isActive('VetravatiScene')) game.scene.start('VetravatiScene');
      vetravatiScene.continueSavedGame(currentSave);
    }
  };

  const ui = new UIController(currentSave.settings, {
    getSave: () => currentSave,
    onStartNew: () => {
      audio.unlock();
      const preservedSettings = { ...currentSave.settings, keybindings: { ...currentSave.settings.keybindings } };
      currentSave = createDefaultSave(currentSave.slotId);
      currentSave.settings = preservedSettings;
      vetravatiScene.configure({
        audio,
        ui,
        voice,
        save: currentSave,
          onSaveProgress: (updated) => {
          currentSave = { ...currentSave, ...updated };
          ui.setContinueAvailable(hasProgressInSave(currentSave), currentSave);
          persistSaveData(currentSave);
        },
        onScreenChange: (screen) => {
          if (window.game) window.game.state.screen = screen;
        },
      });
      activeSceneKey = 'VetravatiScene';
      ui.setRegionMode(false);
      if (game.scene.isActive('RegionScene')) {
        game.scene.stop('RegionScene');
      }
      if (!game.scene.isActive('VetravatiScene')) {
        game.scene.start('VetravatiScene');
      }
      vetravatiScene.startNewGame();
    },
    onStartVoyage: () => {
      currentSave.chapter1Completed = true;
      travelToRegion('refuge');
    },
    onContinue: () => {
      launchCurrentSave();
    },
    onResume: () => {
      if (activeSceneKey === 'RegionScene') regionScene.setPaused(false);
      else if (activeSceneKey === 'OceanVoyageScene') oceanVoyageScene.setPaused(false);
      else vetravatiScene.setPaused(false);
    },
    onRestart: () => {
      audio.unlock();
      if (activeSceneKey === 'RegionScene' || activeSceneKey === 'OceanVoyageScene') {
        const reg = currentSave.currentRegion === 'vetravati_opening' ? 'refuge' : currentSave.currentRegion;
        travelToRegion(reg);
      } else {
        vetravatiScene.startNewGame();
      }
    },
    onToTitle: () => {
      voice.stop();
      audio.setStormIntensity(0);
      if (game.scene.isActive('RegionScene')) game.scene.stop('RegionScene');
      if (game.scene.isActive('OceanVoyageScene')) game.scene.stop('OceanVoyageScene');
      if (!game.scene.isActive('VetravatiScene')) game.scene.start('VetravatiScene');
      activeSceneKey = 'VetravatiScene';
      ui.setRegionMode(false);
      vetravatiScene.returnToTitle();
    },
    onTogglePause: () => {
      const isPaused = window.game?.state.screen === 'paused';
      if (activeSceneKey === 'RegionScene') regionScene.setPaused(!isPaused);
      else if (activeSceneKey === 'OceanVoyageScene') oceanVoyageScene.setPaused(!isPaused);
      else vetravatiScene.setPaused(!isPaused);
    },
    onToggleMute: () => {
      audio.unlock();
      currentSave.settings.muted = !currentSave.settings.muted;
      audio.updateSettings(currentSave.settings);
      voice.updateSettings(currentSave.settings);
      vetravatiScene.updateSettings(currentSave.settings);
      regionScene.updateSettings(currentSave.settings);
      ui.syncSettingsInputs(currentSave.settings);
      persistSaveData(currentSave);
    },
    onSettingsChange: (nextSettings: AccessibilitySettings) => {
      currentSave.settings = { ...nextSettings, keybindings: { ...nextSettings.keybindings } };
      audio.updateSettings(currentSave.settings);
      voice.updateSettings(currentSave.settings);
      vetravatiScene.updateSettings(currentSave.settings);
      regionScene.updateSettings(currentSave.settings);
      persistSaveData(currentSave);
    },
    onDialogueAdvance: () => {
      if (activeSceneKey === 'RegionScene') regionScene.advanceDialogue();
      else if (activeSceneKey === 'OceanVoyageScene') oceanVoyageScene.advanceDialogue();
      else vetravatiScene.advanceDialogue();
    },
    onVoiceReplay: () => {
      audio.unlock();
      voice.replayCurrent();
    },
    onRevealSail: () => {
      currentSave.chapter1Completed = true;
      travelToRegion('refuge');
    },
    onTravelRegion: (regionId) => {
      // Sail across the open ocean between regions (Refuge fast-return skips if already completed)
      if (regionId === 'refuge' && currentSave.completedRegions.length > 0) {
        travelToRegion(regionId);
      } else {
        sailToRegion(regionId);
      }
    },
    onCraftRecipe: (recipe: CraftRecipe) => {
      const m = currentSave.materials;
      if (!canAffordCost(m, recipe.cost)) return;
      m.timber -= recipe.cost.timber ?? 0;
      m.fibre -= recipe.cost.fibre ?? 0;
      m.metal -= recipe.cost.metal ?? 0;
      m.resin -= recipe.cost.resin ?? 0;
      if (recipe.apply === 'boat') currentSave.boatLevel += 1;
      else if (recipe.apply === 'lantern') currentSave.lanternLevel += 1;
      else if (recipe.apply === 'air' && !currentSave.equipment.includes('air_vessel')) {
        currentSave.equipment.push('air_vessel');
      } else if (
        recipe.apply === 'tethered_spear' ||
        recipe.apply === 'reinforced_harpoon' ||
        recipe.apply === 'resonant_spearhead'
      ) {
        if (!currentSave.equipment.includes(recipe.apply)) currentSave.equipment.push(recipe.apply);
        currentSave.activeWeapon = getBestWeaponTier(currentSave.equipment);
      }
      audio.playSfx('chime', 0, 0.8);
      ui.showToast(`Crafted ${recipe.name}!`, 2.6);
      persistSaveData(currentSave);
    },
    onUnlockHint: (regionId, level) => {
      currentSave.hintLevelUnlocked[regionId] = Math.max(currentSave.hintLevelUnlocked[regionId] ?? 0, level);
      persistSaveData(currentSave);
    },
    onListSaveSlots: () => listSaveSlots(),
    onSelectSaveSlot: async (slotId, startFresh) => {
      await setActiveSlotId(slotId);
      if (startFresh) {
        const preservedSettings = { ...currentSave.settings, keybindings: { ...currentSave.settings.keybindings } };
        currentSave = createDefaultSave(slotId);
        currentSave.settings = preservedSettings;
        await persistSaveData(currentSave);
        ui.setContinueAvailable(false, currentSave);
        activeSceneKey = 'VetravatiScene';
        ui.setRegionMode(false);
        if (game.scene.isActive('RegionScene')) game.scene.stop('RegionScene');
        if (!game.scene.isActive('VetravatiScene')) game.scene.start('VetravatiScene');
        vetravatiScene.configure({
          audio,
          ui,
          voice,
          save: currentSave,
          onSaveProgress: (updated) => {
            currentSave = { ...currentSave, ...updated };
            ui.setContinueAvailable(hasProgressInSave(currentSave), currentSave);
            persistSaveData(currentSave);
          },
          onScreenChange: (screen) => {
            if (window.game) window.game.state.screen = screen;
          },
        });
        vetravatiScene.startNewGame();
      } else {
        const { save, hasExisting, recoveredFromBackup } = await loadSaveSlot(slotId);
        currentSave = save;
        audio.updateSettings(save.settings);
        voice.updateSettings(save.settings);
        vetravatiScene.updateSettings(save.settings);
        regionScene.updateSettings(save.settings);
        ui.syncSettingsInputs(save.settings);
        ui.setContinueAvailable(hasExisting, currentSave);
        if (recoveredFromBackup) {
          ui.showToast(`Slot ${slotId} recovered from backup save.`, 3.2);
        }
        launchCurrentSave();
      }
    },
    onDeleteSaveSlot: async (slotId) => {
      await deleteSaveSlot(slotId);
      if (currentSave.slotId === slotId) {
        currentSave = createDefaultSave(slotId);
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
      touchControls?.triggerTapAction('interact');
    },
    onChooseEnding: (ending: Exclude<EndingType, null>) => {
      currentSave.endingReached = ending;
      if (!currentSave.completedRegions.includes('last_shore')) {
        currentSave.completedRegions.push('last_shore');
      }
      persistSaveData(currentSave);
      audio.playMusic('sanctuary');
      ui.setQuietFinaleMode(false);
      ui.showEpilogue(ending, currentSave);
      if (window.game) window.game.state.screen = 'ending';
    },
  });

  vetravatiScene.configure({
    audio,
    ui,
    voice,
    save: currentSave,
    onSaveProgress: (updated) => {
      currentSave = { ...currentSave, ...updated };
      ui.setContinueAvailable(hasProgressInSave(currentSave), currentSave);
      persistSaveData(currentSave);
    },
    onScreenChange: (screen) => {
      if (window.game) window.game.state.screen = screen;
    },
    onSceneReady: () => {
      vetravatiCreated = true;
      if (pendingPreviewRegion) {
        const target = pendingPreviewRegion;
        pendingPreviewRegion = null;
        travelToRegion(target);
      }
    },
  });

  regionScene.configure({
    audio,
    ui,
    voice,
    getSave: () => currentSave,
    onSaveProgress: (updated) => {
      currentSave = updated;
      ui.setContinueAvailable(hasProgressInSave(currentSave), currentSave);
      persistSaveData(currentSave);
    },
    onOpenChart: () => ui.openWorldChart(),
    onOpenJournal: () => ui.openJournal(),
    onOpenCraft: () => ui.openCraftAndRefuge(),
    onSailToRegion: (regionId) => sailToRegion(regionId),
    onTriggerEndingChoice: () => {
      ui.showEndingChoice(currentSave.sanctuaryRestored);
    },
    onScreenChange: (screen) => {
      if (window.game) window.game.state.screen = screen;
    },
  });

  oceanVoyageScene.configure({
    audio,
    ui,
    voice,
    getSave: () => currentSave,
    onSaveProgress: (updated) => {
      currentSave = updated;
      persistSaveData(currentSave);
    },
    onArriveRegion: (regionId) => {
      travelToRegion(regionId);
    },
    onScreenChange: (screen) => {
      if (window.game) window.game.state.screen = screen;
    },
  });

  window.game = {
    state: {
      screen: 'title',
      score: 0,
      lives: 3,
      hp: 100,
      maxHp: 100,
      region: 'vetravati_opening',
      realityState: 'A',
      tidePhase: 'low',
      resonanceCharge: 100,
      phase: 'morning',
      playerMode: 'ground',
      player: { x: 110, y: 276, vx: 0, vy: 0, breath: 1 },
      waterLevel: 336,
      tasksCompleted: 0,
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        if (activeSceneKey === 'RegionScene') regionScene.simStep(dt);
        else vetravatiScene.simStep(dt);
      }
    },
    pause() {
      if (activeSceneKey === 'RegionScene') regionScene.setPaused(true);
      else vetravatiScene.setPaused(true);
    },
    resume() {
      if (activeSceneKey === 'RegionScene') regionScene.setPaused(false);
      else vetravatiScene.setPaused(false);
    },
    travelTo(region: RegionId) {
      if (region === 'vetravati_opening') {
        activeSceneKey = 'VetravatiScene';
        ui.setRegionMode(false);
        if (game.scene.isActive('RegionScene')) game.scene.stop('RegionScene');
        if (!game.scene.isActive('VetravatiScene')) game.scene.start('VetravatiScene');
        vetravatiScene.startNewGame();
      } else {
        travelToRegion(region);
      }
    },
  };

  game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    width: 640,
    height: 360,
    backgroundColor: '#140f12',
    pixelArt: true,
    roundPixels: true,
    antialias: false,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: 640,
      height: 360,
    },
    scene: [vetravatiScene, oceanVoyageScene, regionScene],
  });

  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e: Event) => e.preventDefault());
    }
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
    audio.updateSettings(save.settings);
    voice.updateSettings(save.settings);
    vetravatiScene.updateSettings(save.settings);
    regionScene.updateSettings(save.settings);
    ui.syncSettingsInputs(save.settings);
    ui.setContinueAvailable(hasExisting, currentSave);
    if (recoveredFromBackup) {
      ui.showToast(`Save Slot ${save.slotId} recovered from backup.`, 3.0);
    }

    const params = new URLSearchParams(window.location.search);
    const reqRegion = params.get('region') as RegionId | null;
    if (reqRegion && reqRegion !== 'vetravati_opening') {
      const equipForPreview: Record<string, typeof currentSave.equipment> = {
        refuge: ['rope_spool', 'short_spear', 'lantern', 'survey_instrument'],
        drowned_capital: ['rope_spool', 'short_spear', 'lantern'],
        canopy_sea: ['rope_spool', 'short_spear', 'lantern', 'survey_instrument'],
        sunken_observatory: ['rope_spool', 'short_spear', 'lantern', 'survey_instrument', 'reinforced_rope'],
        salt_kingdom: ['rope_spool', 'short_spear', 'lantern', 'survey_instrument', 'reinforced_rope', 'current_vane'],
        abyssal_archive: ['rope_spool', 'short_spear', 'lantern', 'survey_instrument', 'reinforced_rope', 'current_vane', 'air_vessel'],
        last_shore: ['rope_spool', 'short_spear', 'lantern', 'survey_instrument', 'reinforced_rope', 'current_vane', 'air_vessel', 'relay_buoy'],
      };
      if (equipForPreview[reqRegion]) {
        currentSave.equipment = [...equipForPreview[reqRegion]];
        if (vetravatiCreated) {
          travelToRegion(reqRegion);
        } else {
          pendingPreviewRegion = reqRegion;
        }
      }
    }
  });

  registerAutoSave(() => {
    if (activeSceneKey === 'VetravatiScene') {
      return { ...currentSave, ...vetravatiScene.getSaveSnapshot() };
    }
    return currentSave;
  });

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

boot();
