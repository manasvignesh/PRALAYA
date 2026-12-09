import Phaser from 'phaser';
import type { AudioManager } from '../audio';
import type { UIController } from '../ui';
import type { VoiceManager } from '../voiceSystem';
import type { DialogueLine, RealityState, RegionId, SaveData } from '../types';
import { REGIONS } from '../regionsData';
import { VOYAGES, type VoyageDef, type VoyageDockStop, type VoyageDiscoveryEvent } from '../voyageData';
import { InputTracker, type PolledInput } from '../input';
import { setTouchGamepadMode } from '../platform';
import { clampHullCondition, getNextRealityState } from '../gameRules';
import { ensurePixelArtTextures } from '../artRenderer';
import { drawReflectiveWater, ensureWorldTileTextures } from '../worldArt';
import { CinematicDirector } from '../cinematics';

export interface OceanVoyageDeps {
  audio: AudioManager;
  ui: UIController;
  voice: VoiceManager;
  getSave: () => SaveData;
  onSaveProgress: (save: SaveData) => void;
  onArriveRegion: (regionId: Exclude<RegionId, 'vetravati_opening'>) => void;
  onScreenChange: (screen: 'title' | 'playing' | 'paused' | 'ending') => void;
}

export class OceanVoyageScene extends Phaser.Scene {
  private deps!: OceanVoyageDeps;
  private targetRegion: Exclude<RegionId, 'vetravati_opening'> = 'drowned_capital';
  private voyage!: VoyageDef;

  private skyTile!: Phaser.GameObjects.TileSprite;
  private worldGraphics!: Phaser.GameObjects.Graphics;
  private waterGraphics!: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private lightGraphics!: Phaser.GameObjects.Graphics;

  private boatSprite!: Phaser.GameObjects.Sprite;
  private ilaSprite!: Phaser.GameObjects.Sprite;
  private wandererSprite!: Phaser.GameObjects.Sprite;
  private jellies: Array<{ sprite: Phaser.GameObjects.Sprite; baseY: number; phase: number }> = [];
  private buoySprite!: Phaser.GameObjects.Sprite;
  private dockSprites: Map<string, Phaser.GameObjects.Sprite> = new Map();
  private discoverySprites: Map<string, Phaser.GameObjects.Sprite> = new Map();

  // Boat & player voyage state
  private boatX = 110;
  private boatY = 238;
  private boatVx = 20;
  private anchored = false;
  private hull = 100;
  private hitCooldown = 0;
  private facing = 1;
  private realityState: RealityState = 'A';
  private isCalmFastMode = false;

  // Foot / Underwater investigation inside voyages (e.g. Voyage II Root Gate, Voyage V Dive Trench)
  private subMode: 'boat' | 'dock_walk' | 'dive' = 'boat';
  private activeDock: VoyageDockStop | null = null;
  private px = 110;
  private py = 238;
  private pvx = 0;
  private pvy = 0;
  private breath = 1;

  // Progress within this voyage
  private flippedSwitches = new Set<string>();
  private clearedObstacles = new Set<string>();
  private waveCrests: Array<{ id: string; x: number; speed: number; height: number }> = [];
  private droplets: Array<{ x: number; y: number; vx: number; vy: number; life: number; color: number; size: number }> = [];
  private rainDrops: Array<{ x: number; y: number; speed: number; len: number }> = [];

  // Dialogue & cinematics
  private dialogueQueue: DialogueLine[] = [];
  private dialogueActive = false;
  private onDialogueDone: (() => void) | null = null;
  private director!: CinematicDirector;
  private camFocusX: number | undefined;
  private camZoom = 1;

  private timeAcc = 0;
  private arrived = false;
  private isPaused = false;
  private introShown = false;

  private inputTracker = new InputTracker();

  constructor() {
    super({ key: 'OceanVoyageScene' });
  }

  public configure(deps: OceanVoyageDeps): void {
    this.deps = deps;
  }

  public setDestination(regionId: Exclude<RegionId, 'vetravati_opening'>): void {
    this.targetRegion = regionId;
    this.voyage = VOYAGES[regionId];
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    this.inputTracker.clearTransient();
    this.deps.voice.setPaused(paused);
    this.deps.ui.showPauseModal(paused, 'Paused');
    this.deps.onScreenChange(paused ? 'paused' : 'playing');
    setTouchGamepadMode(paused ? 'menu' : 'boat');
  }

  public advanceDialogue(): void {
    if (!this.dialogueActive) return;
    this.deps.audio.playSfx('chime', 0.05, 0.35);
    if (this.dialogueQueue.length > 0) {
      const next = this.dialogueQueue.shift()!;
      this.deps.ui.showDialogue(next);
      this.deps.voice.playLine(next);
    } else {
      this.dialogueActive = false;
      this.deps.ui.hideDialogue();
      this.deps.voice.stop();
      const cb = this.onDialogueDone;
      this.onDialogueDone = null;
      if (cb) cb();
    }
  }

  private startDialogue(lines: DialogueLine[], onDone?: () => void): void {
    if (lines.length === 0) {
      onDone?.();
      return;
    }
    this.dialogueQueue = [...lines];
    this.dialogueActive = true;
    this.onDialogueDone = onDone ?? null;
    const first = this.dialogueQueue.shift()!;
    this.deps.ui.showDialogue(first);
    this.deps.voice.playLine(first);
  }

  public init(data?: { regionId?: Exclude<RegionId, 'vetravati_opening'> }): void {
    if (data?.regionId && REGIONS[data.regionId]) {
      this.targetRegion = data.regionId;
    }
    this.voyage = VOYAGES[this.targetRegion] ?? VOYAGES.drowned_capital;
    const save = this.deps?.getSave();
    this.isCalmFastMode = Boolean(save && save.completedVoyages.includes(this.targetRegion));

    this.boatX = 110;
    this.boatY = this.voyage.waterY;
    this.boatVx = 24;
    this.anchored = false;
    this.hull = 100;
    this.hitCooldown = 0;
    this.facing = 1;
    this.realityState = 'A';
    this.subMode = 'boat';
    this.activeDock = null;
    this.px = 110;
    this.py = this.voyage.waterY;
    this.pvx = 0;
    this.pvy = 0;
    this.breath = 1;
    this.flippedSwitches.clear();
    this.clearedObstacles.clear();
    this.droplets = [];
    this.rainDrops = [];
    this.jellies = [];
    this.dockSprites.clear();
    this.discoverySprites.clear();
    this.dialogueQueue = [];
    this.dialogueActive = false;
    this.onDialogueDone = null;
    this.camFocusX = undefined;
    this.camZoom = 1;
    this.timeAcc = 0;
    this.arrived = false;
    this.isPaused = false;
    this.introShown = false;

    this.waveCrests = this.voyage.waveCrests.map((w) => ({
      id: w.id,
      x: w.baseX,
      speed: w.speed,
      height: w.height,
    }));
  }

  public create(): void {
    const dest = REGIONS[this.targetRegion];
    const save = this.deps.getSave();

    ensurePixelArtTextures(this);
    ensureWorldTileTextures(this);
    this.inputTracker.clearTransient();

    this.director = new CinematicDirector({
      onShowLetterbox: (active) => this.deps.ui.setLetterbox(active),
      onCameraTarget: (x, _y, z) => {
        this.camFocusX = x;
        this.camZoom = z ?? 1;
      },
      onPlayDialogue: (lines, done) => this.startDialogue(lines, done),
      onShowAmbientCaption: (sp, txt, dur) => this.deps.ui.showAmbientCaption(sp, txt, dur),
      onPlaySfx: (k) => this.deps.audio.playSfx(k as any, 0.05, 0.8),
      onFadeMusic: () => this.deps.audio.fadeMusicOut(2000),
    });

    const routeWidth = this.isCalmFastMode ? Math.min(1800, this.voyage.worldWidth) : this.voyage.worldWidth;
    this.cameras.main.setBounds(0, 0, routeWidth, 360);
    this.cameras.main.setBackgroundColor('#0c1722');
    this.cameras.main.roundPixels = true;

    const skyKey = dest.bgKey === 'bg_mid' ? 'bg_sky' : dest.bgKey;
    this.skyTile = this.add.tileSprite(0, 0, 640, 360, skyKey).setOrigin(0, 0).setScrollFactor(0).setDepth(0);
    this.skyTile.setTileScale(0.35, 0.35);
    this.skyTile.setTint(this.voyage.skyTint);

    this.worldGraphics = this.add.graphics().setDepth(3);

    // Colossal peaceful Wanderer gliding beneath deep waters
    const wanderX = Math.round(routeWidth * 0.46);
    this.wandererSprite = this.add
      .sprite(wanderX, 310, 'px_wanderer')
      .setOrigin(0.5, 0.5)
      .setScale(this.targetRegion === 'drowned_capital' ? 1.75 : 1.35)
      .setAlpha(0.74)
      .setDepth(5);

    // Lantern jellies beneath surface
    for (let i = 0; i < 8; i++) {
      const sp = this.add
        .sprite(240 + i * 310, 276 + (i % 3) * 18, 'px_lantern_jelly')
        .setOrigin(0.5, 0.5)
        .setScale(0.9)
        .setAlpha(0.84)
        .setDepth(6);
      this.jellies.push({ sprite: sp, baseY: sp.y, phase: i * 0.9 });
    }

    if (!this.isCalmFastMode) {
      for (const d of this.voyage.docks) {
        const sp = this.add
          .sprite(d.x, this.voyage.waterY - 4, d.kind === 'resonance_buoy' ? 'observatory_dial' : 'px_nav_mark')
          .setOrigin(0.5, 0.75)
          .setScale(d.kind === 'resonance_buoy' ? 0.16 : 1.15)
          .setDepth(8);
        this.dockSprites.set(d.id, sp);
      }

      for (const ev of this.voyage.discoveries) {
        const alreadyClaimed = save.collectedVoyageRewards.includes(ev.id);
        const tex =
          ev.kind === 'survivor_rescue'
            ? 'villager'
            : ev.kind === 'submerged_landmark' || ev.kind === 'keeper_echo'
            ? 'observatory_dial'
            : 'px_salvage_crate';
        const sp = this.add
          .sprite(ev.x, this.voyage.waterY - 4, tex)
          .setOrigin(0.5, 0.85)
          .setScale(tex === 'villager' ? 0.14 : tex === 'observatory_dial' ? 0.16 : 1.0)
          .setDepth(8);
        if (alreadyClaimed) sp.setAlpha(0.35);
        this.discoverySprites.set(ev.id, sp);
      }
    }

    // Harbor arrival beacon
    const arriveX = this.isCalmFastMode ? routeWidth - 180 : this.voyage.arrivalX;
    this.buoySprite = this.add.sprite(arriveX, this.voyage.waterY - 6, 'px_nav_mark').setOrigin(0.5, 0.7).setScale(1.3).setDepth(8);

    // Boat + Ila
    this.boatSprite = this.add.sprite(this.boatX, this.boatY, 'ferry_boat').setOrigin(0.5, 0.78).setScale(0.28).setDepth(10);
    if (save.boatLevel > 1) this.boatSprite.setTint(0xffedd2);
    this.ilaSprite = this.add.sprite(this.boatX - 4, this.boatY - 8, 'ila_idle').setOrigin(0.5, 1).setScale(0.14).setDepth(10.5);

    this.waterGraphics = this.add.graphics().setDepth(11);
    this.fxGraphics = this.add.graphics().setDepth(12);
    this.lightGraphics = this.add.graphics().setScrollFactor(0).setDepth(13);

    for (let i = 0; i < 42; i++) {
      this.rainDrops.push({
        x: Math.random() * 680,
        y: Math.random() * 360,
        speed: 190 + Math.random() * 140,
        len: 8 + Math.random() * 6,
      });
    }

    this.deps.audio.unlock();
    this.deps.audio.setSubmerged(false);
    this.deps.audio.setStormIntensity(this.isCalmFastMode ? 0.1 : this.voyage.stormIntensity);
    this.deps.audio.playMusic(this.voyage.weather === 'abyss' || this.voyage.weather === 'storm' ? 'deluge' : 'ocean');

    this.deps.ui.showTitleScreen(false);
    this.deps.ui.showInteractPrompt(null);
    this.deps.ui.showNextHorizonPrompt(null);
    this.deps.ui.setRegionMode(false);
    this.deps.ui.setLocationAndObjective(
      this.isCalmFastMode ? `Charted Route — Sailing to ${dest.name}` : this.voyage.title,
      this.isCalmFastMode
        ? 'Known sea lane: smooth wind east to harbor (or open Chart [M])'
        : `${this.voyage.subtitle} (${this.voyage.windLabel})`
    );
    this.deps.ui.showToast(this.isCalmFastMode ? `Quick Passage: ${dest.shortName}` : this.voyage.title, 3.2);
    this.deps.onScreenChange('playing');
    setTouchGamepadMode('boat');

    // First-time voyage opening spoken reflection
    const introKey = `voy_intro_${this.targetRegion}`;
    if (!this.isCalmFastMode && !save.seenNarrativeEvents.includes(introKey) && this.voyage.introDialogue.length > 0) {
      save.seenNarrativeEvents.push(introKey);
      this.deps.onSaveProgress(save);
      this.introShown = true;
      const line = this.voyage.introDialogue[0];
      this.deps.ui.showAmbientCaption(line.speaker, line.text, 5.2);
      this.deps.voice.playLine(line);
    }
  }

  public update(_time: number, delta: number): void {
    if (this.isPaused || this.arrived || !this.scene.isActive()) return;
    const dt = Math.min(0.05, delta / 1000);
    this.timeAcc += dt;
    if (this.hitCooldown > 0) this.hitCooldown = Math.max(0, this.hitCooldown - dt);

    const save = this.deps.getSave();
    save.playTimeSeconds += dt;
    const input = this.inputTracker.poll(save.settings);

    if (input.pauseJust) {
      if (this.dialogueActive) {
        this.dialogueQueue = [];
        this.dialogueActive = false;
        this.deps.ui.hideDialogue();
        this.deps.voice.stop();
        const cb = this.onDialogueDone;
        this.onDialogueDone = null;
        if (cb) cb();
        return;
      }
      if (this.director.isRunning() && this.director.skip()) return;
      this.setPaused(true);
      return;
    }

    if (this.dialogueActive) {
      if (input.interactJust || input.jumpJust) {
        this.advanceDialogue();
      }
      this.renderOceanScene(save, dt);
      return;
    }

    this.director.update(dt);

    if (input.chartJust) {
      this.deps.ui.openWorldChart();
      return;
    }

    // Voyage Resonance shift (Voyages IV & VI)
    if (input.resonanceJust && this.voyage.allowResonance) {
      this.realityState = getNextRealityState(this.realityState, this.targetRegion === 'last_shore');
      this.deps.audio.playResonanceChord(this.realityState);
      this.deps.ui.showToast(
        this.realityState === 'A'
          ? 'Present Tide'
          : this.realityState === 'B'
          ? 'Remembered Era — Ghost canals revealed!'
          : 'Older Creation — Abyssal spans aligned!',
        2.2
      );
    }

    if (this.subMode === 'boat') {
      this.updateBoatMode(dt, input, save);
    } else if (this.subMode === 'dock_walk') {
      this.updateDockWalkMode(dt, input, save);
    } else {
      this.updateDiveMode(dt, input, save);
    }

    if (this.arrived || !this.scene.isActive()) return;

    this.renderOceanScene(save, dt);
  }

  private updateBoatMode(dt: number, input: PolledInput, save: SaveData): void {
    const routeWidth = this.isCalmFastMode ? Math.min(1800, this.voyage.worldWidth) : this.voyage.worldWidth;
    const arriveX = this.isCalmFastMode ? routeWidth - 180 : this.voyage.arrivalX;

    if (input.anchorJust) {
      this.anchored = !this.anchored;
      this.deps.audio.playSfx('rope', 0.1, 0.7);
      this.deps.ui.showToast(this.anchored ? 'Anchor dropped — hull steadied' : 'Anchor weighed', 1.4);
    }

    // Field hull repair with [R] if hull damaged & timber available
    if (input.resetJust && this.hull < 90 && save.materials.timber > 0) {
      save.materials.timber -= 1;
      this.hull = clampHullCondition(this.hull, 35);
      this.deps.onSaveProgress(save);
      this.deps.audio.playSfx('rope', 0.08, 0.8);
      this.deps.ui.showToast(`Hull patched (+35%, ${this.hull}/100) using 1 Timber`, 2.2);
    }

    // Currents & wind
    let curVx = 0;
    if (!this.isCalmFastMode) {
      for (const cur of this.voyage.currents) {
        if (cur.clearedBySwitchId && this.flippedSwitches.has(cur.clearedBySwitchId)) continue;
        if (cur.states && !cur.states.includes(this.realityState)) continue;
        if (this.boatX >= cur.x && this.boatX <= cur.x + cur.w) {
          curVx += cur.vx;
        }
      }
    }

    const speedBonus = 1 + (save.boatLevel - 1) * 0.22;
    const sprintMult = input.sprint ? 1.35 : 1;
    const baseSailVx = this.anchored ? 0 : input.moveX * 126 * speedBonus * sprintMult + (input.moveX === 0 ? 12 : 0) + curVx;
    const brakeRate = this.anchored ? 6.0 : input.moveX * this.boatVx < 0 ? 4.5 : 2.5;
    this.boatVx = Phaser.Math.Linear(this.boatVx, baseSailVx, Math.min(1, dt * brakeRate));

    let nextBoatX = Phaser.Math.Clamp(this.boatX + this.boatVx * dt, 45, routeWidth - 55);

    // Collide with or clear active voyage obstacles
    if (!this.isCalmFastMode) {
      for (const ob of this.voyage.obstacles) {
        if (this.clearedObstacles.has(ob.id)) continue;
        if (ob.clearedBySwitchId && this.flippedSwitches.has(ob.clearedBySwitchId)) continue;
        if (ob.states && !ob.states.includes(this.realityState)) continue;
        const isNavigableHazard =
          (ob.kind === 'wreckage' || ob.kind === 'storm_debris' || ob.kind === 'banyan_root') &&
          !ob.clearedBySwitchId &&
          !ob.states;

        if (Math.abs(nextBoatX - ob.x) < ob.w * 0.55) {
          if (isNavigableHazard) {
            const impactSpeed = Math.abs(this.boatVx);
            // Gently pushing through at low speed slips past cleanly; ramming fast scrapes once & scatters the hazard so player is never wedged!
            if (impactSpeed > 68 && this.hitCooldown <= 0) {
              this.hitCooldown = 1.1;
              this.hull = Math.max(15, clampHullCondition(this.hull, -8));
              if (!save.settings.reducedShake) this.cameras.main.shake(150, 0.004);
              this.deps.ui.showToast('Scraped wreckage! Ease speed or press [E] / [Click] to push debris clear.', 2.2);
            }
            this.clearedObstacles.add(ob.id);
            this.boatVx *= 0.45;
            this.deps.audio.playSfx('splash', 0.12, 0.75);
            continue;
          }
          const impactSpeed = Math.abs(this.boatVx);
          nextBoatX = this.boatX - Math.sign(this.boatVx || 1) * 8;
          this.boatVx = -this.boatVx * 0.35;
          if (this.hitCooldown <= 0 && impactSpeed > 32) {
            this.hitCooldown = 1.2;
            const dmg = ob.kind === 'reef_gate' || ob.kind === 'abyssal_current_gate' ? 8 : 12;
            this.hull = Math.max(15, clampHullCondition(this.hull, -dmg));
            this.deps.audio.playSfx('gate', 0.15, 0.7);
            if (!save.settings.reducedShake) this.cameras.main.shake(180, 0.005);
            const hint =
              ob.kind === 'reef_gate' || ob.kind === 'phase_spire'
                ? 'Blocked by stone memory — Shift Resonance [Q] to pass!'
                : 'Blocked channel — anchor at the nearby dock [E] to clear this passage!';
            this.deps.ui.showToast(hint, 2.4);
          }
        }
      }
    }

    // Animate telegraphed storm wave crests
    if (!this.isCalmFastMode) {
      for (const wc of this.waveCrests) {
        wc.x -= wc.speed * dt;
        if (wc.x < this.boatX - 420) {
          wc.x = this.boatX + 520;
        }
        if (Math.abs(wc.x - this.boatX) < 18 && this.hitCooldown <= 0 && !this.anchored && Math.abs(this.boatVx) > 65) {
          this.hitCooldown = 1.4;
          this.hull = Math.max(15, clampHullCondition(this.hull, -10));
          this.deps.audio.playSfx('splash', 0.15, 0.9);
          this.deps.ui.showToast('Heavy swell! Drop anchor [S] when crest warnings approach.', 2.1);
        }
      }
    }

    this.boatX = nextBoatX;
    if (Math.abs(input.moveX) > 0) this.facing = input.moveX;
    const waveY =
      this.voyage.waterY + Math.sin(this.timeAcc * (this.voyage.stormIntensity > 0.5 ? 3.4 : 2.1) + this.boatX * 0.02) * this.voyage.baseWaveAmp;
    this.boatY = waveY;

    this.boatSprite.setPosition(Math.round(this.boatX), Math.round(this.boatY));
    this.boatSprite.setAngle(Math.sin(this.timeAcc * 2) * (1.8 + this.voyage.stormIntensity * 4) + this.boatVx * 0.022);
    this.ilaSprite.setPosition(Math.round(this.boatX - 4), Math.round(this.boatY - 8));
    this.ilaSprite.setFlipX(this.facing < 0);
    this.ilaSprite.setAngle(this.boatSprite.angle);

    // Ambient colossal Wanderer sighting cue in Voyage I
    if (!this.isCalmFastMode && this.targetRegion === 'drowned_capital' && Math.abs(this.boatX - 1350) < 110) {
      const seenKey = 'voy1_wanderer_cinematic';
      if (!save.seenNarrativeEvents.includes(seenKey)) {
        save.seenNarrativeEvents.push(seenKey);
        this.deps.onSaveProgress(save);
        this.director.start({
          id: seenKey,
          skippable: true,
          lockPlayerInput: false,
          beats: [
            {
              durationSec: 4.5,
              cameraFocusX: 1380,
              letterbox: true,
              sfx: 'rumble',
              ambientBanner: 'An immense ancient silhouette glides quietly beneath the ferry...',
            },
          ],
        });
      }
    }

    // Wake droplets
    if (Math.abs(this.boatVx) > 20 && Math.random() < 0.45) {
      this.droplets.push({
        x: this.boatX - Math.sign(this.boatVx) * 34,
        y: this.boatY + 2,
        vx: -this.boatVx * 0.25,
        vy: -12 - Math.random() * 14,
        life: 0.7,
        color: 0xdff6fa,
        size: 2,
      });
    }

    // Interactions on water
    let prompt: string | null = null;
    let action: (() => void) | null = null;

    if (this.boatX >= arriveX - 85) {
      prompt = `[E] Dock at ${REGIONS[this.targetRegion].name}`;
      action = () => this.arrive();
    } else if (!this.isCalmFastMode) {
      for (const d of this.voyage.docks) {
        if (Math.abs(this.boatX - d.x) < 70) {
          prompt = `[E] ${d.label}`;
          action = () => this.interactDock(d, save);
          break;
        }
      }
      if (!action) {
        for (const ob of this.voyage.obstacles) {
          if (this.clearedObstacles.has(ob.id)) continue;
          const isNavigableHazard =
            (ob.kind === 'wreckage' || ob.kind === 'storm_debris' || ob.kind === 'banyan_root') &&
            !ob.clearedBySwitchId &&
            !ob.states;
          if (isNavigableHazard && Math.abs(this.boatX - ob.x) < ob.w + 60) {
            prompt = '[E / Click] Push Floating Debris Clear';
            action = () => {
              this.clearedObstacles.add(ob.id);
              this.deps.audio.playWeaponSfx('sweep');
              this.deps.audio.playSfx('splash', 0.1, 0.8);
              this.deps.ui.showToast('Pushed floating debris aside with the Boatwright’s Spear!', 1.8);
            };
            break;
          }
        }
      }
      if (!action) {
        for (const ev of this.voyage.discoveries) {
          const alreadyDone = save.collectedVoyageRewards.includes(ev.id);
          const dist = Math.abs(this.boatX - ev.x);
          const range = ev.requiresTether || save.equipment.includes('tethered_spear') ? 105 : 68;
          if (!alreadyDone && dist < range) {
            prompt = `[E] ${ev.label}`;
            action = () => this.claimDiscovery(ev, save);
            break;
          }
        }
      }
      if (!action && this.anchored) {
        prompt = '[E] Dive Beneath the Waves to Explore';
        action = () => {
          this.subMode = 'dive';
          this.activeDock = null;
          this.px = this.boatX;
          this.py = this.boatY + 18;
          this.breath = 1;
          this.deps.audio.setSubmerged(true);
          this.deps.audio.playSfx('splash', 0.08, 0.8);
          this.deps.ui.showToast('Exploring beneath the hull — swim back up [E] to reboard.', 2.4);
        };
      }
    }

    if (!prompt && this.hull < 65 && save.materials.timber > 0) {
      prompt = '[R] Patch Hull (+35% for 1 Timber)';
    }

    this.deps.ui.showInteractPrompt(prompt);
    if ((input.interactJust || input.lightJust) && action) action();
    if (this.arrived || !this.scene.isActive()) return;

    if (this.boatX >= arriveX) {
      this.arrive();
    }
  }

  private interactDock(d: VoyageDockStop, save: SaveData): void {
    this.anchored = true;
    this.boatVx = 0;

    if (d.healsHull && this.hull < 100) {
      this.hull = 100;
      this.deps.ui.showToast('Hull patched cleanly in sheltered water!', 2.2);
    }

    if (d.kind === 'resonance_buoy') {
      this.realityState = getNextRealityState(this.realityState, false);
      this.deps.audio.playResonanceChord(this.realityState);
      if (d.dialogue) this.startDialogue(d.dialogue);
      return;
    }

    if (d.kind === 'dive_trench') {
      if (d.switchId && this.flippedSwitches.has(d.switchId)) {
        this.deps.ui.showToast('Trench sluice is already open.', 1.8);
        return;
      }
      this.subMode = 'dive';
      this.activeDock = d;
      this.px = this.boatX;
      this.py = this.boatY + 18;
      this.breath = 1;
      this.deps.audio.setSubmerged(true);
      this.deps.audio.playSfx('splash', 0.08, 0.8);
      this.deps.ui.showToast('Diving beneath the hull! Swim down [S] & pull sluice [E].', 2.6);
      return;
    }

    if (d.kind === 'salvage_platform') {
      if (d.switchId && this.flippedSwitches.has(d.switchId)) {
        this.deps.ui.showToast('Root passage is already clear.', 1.8);
        return;
      }
      this.subMode = 'dock_walk';
      this.activeDock = d;
      this.px = d.x - 12;
      this.py = this.voyage.waterY - 12;
      this.deps.audio.playSfx('step', 0.08, 0.7);
      this.deps.ui.showToast('Stepped onto root platform — release the jammed gate [E].', 2.4);
      return;
    }

    // emergency_lee
    this.claimDockReward(d, save);
  }

  private updateDockWalkMode(dt: number, input: PolledInput, save: SaveData): void {
    const dock = this.activeDock;
    if (!dock) {
      this.subMode = 'boat';
      return;
    }
    this.pvx = input.moveX * 84;
    this.px = Phaser.Math.Clamp(this.px + this.pvx * dt, dock.x - 42, dock.x + 185);
    this.py = this.voyage.waterY - 12;
    this.facing = input.moveX !== 0 ? input.moveX : this.facing;
    this.ilaSprite.setPosition(Math.round(this.px), Math.round(this.py)).setFlipX(this.facing < 0);

    const switchX = dock.x + 145;
    let prompt: string | null = null;
    let action: (() => void) | null = null;

    if (dock.switchId && !this.flippedSwitches.has(dock.switchId) && Math.abs(this.px - switchX) < 42) {
      prompt = `[E] ${dock.switchLabel ?? 'Clear Obstruction'}`;
      action = () => {
        this.flippedSwitches.add(dock.switchId!);
        this.deps.audio.playSfx('gate', 0.06, 0.85);
        if (dock.switchId === 'v2_root_gate') {
          this.wandererSprite.x = dock.x + 115;
          this.deps.audio.playSfx('rumble', 0.08, 0.75);
          for (let i = 0; i < 16; i++) {
            this.droplets.push({
              x: dock.x + 95 + (Math.random() - 0.5) * 60,
              y: this.voyage.waterY,
              vx: (Math.random() - 0.5) * 90,
              vy: -60 - Math.random() * 80,
              life: 1.0,
              color: 0xa8f2ff,
              size: 3,
            });
          }
          this.deps.ui.showToast('The Wanderer breaches behind the parted banyan roots!', 3.2);
        }
        this.claimDockReward(dock, save);
      };
    } else if (Math.abs(this.px - this.boatX) < 52) {
      prompt = '[E] Reboard Ferry Boat';
      action = () => {
        this.subMode = 'boat';
        this.activeDock = null;
        this.anchored = false;
      };
    }

    this.deps.ui.showInteractPrompt(prompt);
    if (input.interactJust && action) action();
  }

  private updateDiveMode(dt: number, input: PolledInput, save: SaveData): void {
    const dock = this.activeDock;
    const anchorX = dock ? dock.x : this.boatX;
    const minX = dock ? dock.x - 80 : this.boatX - 240;
    const maxX = dock ? dock.x + 390 : this.boatX + 240;
    const targetDepth = dock?.diveDepthY ?? 325;
    this.pvx = input.moveX * 92;
    this.pvy = input.moveY * 82;
    this.px = Phaser.Math.Clamp(this.px + this.pvx * dt, minX, maxX);
    this.py = Phaser.Math.Clamp(this.py + this.pvy * dt, this.voyage.waterY + 12, targetDepth + 20);
    this.facing = input.moveX !== 0 ? input.moveX : this.facing;
    this.ilaSprite.setPosition(Math.round(this.px), Math.round(this.py)).setFlipX(this.facing < 0);

    const hasAirVessel = save.equipment.includes('air_vessel');
    const drain = save.settings.extendedBreath ? 0.03 : hasAirVessel ? 0.04 : 0.07;
    this.breath = Math.max(0.05, this.breath - dt * drain);

    const sluiceX = anchorX + 320;
    let prompt: string | null = null;
    let action: (() => void) | null = null;

    if (dock && dock.switchId && !this.flippedSwitches.has(dock.switchId) && Math.hypot(this.px - sluiceX, this.py - targetDepth) < 48) {
      prompt = `[E] ${dock.switchLabel ?? 'Open Submerged Trench Sluice'}`;
      action = () => {
        this.flippedSwitches.add(dock.switchId!);
        this.deps.audio.playSfx('gate', 0.06, 0.9);
        this.claimDockReward(dock, save);
        this.subMode = 'boat';
        this.activeDock = null;
        this.anchored = false;
        this.deps.audio.setSubmerged(false);
      };
    } else if (Math.hypot(this.px - this.boatX, this.py - this.boatY) < 46) {
      prompt = '[E] Surface & Climb Aboard Boat';
      action = () => {
        this.subMode = 'boat';
        this.activeDock = null;
        this.anchored = false;
        this.deps.audio.setSubmerged(false);
      };
    }

    this.deps.ui.showInteractPrompt(prompt);
    if (input.interactJust && action) action();
  }

  private claimDockReward(d: VoyageDockStop, save: SaveData): void {
    const rewardKey = `dock_${d.id}`;
    if (!save.collectedVoyageRewards.includes(rewardKey)) {
      save.collectedVoyageRewards.push(rewardKey);
      if (d.rewardMaterials) {
        save.materials.timber += d.rewardMaterials.timber ?? 0;
        save.materials.fibre += d.rewardMaterials.fibre ?? 0;
        save.materials.metal += d.rewardMaterials.metal ?? 0;
        save.materials.resin += d.rewardMaterials.resin ?? 0;
      }
      this.deps.onSaveProgress(save);
    }
    if (d.dialogue && d.dialogue.length > 0) {
      this.startDialogue(d.dialogue);
    }
  }

  private claimDiscovery(ev: VoyageDiscoveryEvent, save: SaveData): void {
    if (!save.collectedVoyageRewards.includes(ev.id)) {
      save.collectedVoyageRewards.push(ev.id);
      if (ev.rewardMaterials) {
        save.materials.timber += ev.rewardMaterials.timber ?? 0;
        save.materials.fibre += ev.rewardMaterials.fibre ?? 0;
        save.materials.metal += ev.rewardMaterials.metal ?? 0;
        save.materials.resin += ev.rewardMaterials.resin ?? 0;
      }
      if (ev.rescueName && !save.rescuedSurvivors.includes(ev.rescueName)) {
        save.rescuedSurvivors.push(ev.rescueName);
        if (!save.voyageRescues.includes(ev.rescueName)) save.voyageRescues.push(ev.rescueName);
        this.deps.ui.showToast(`${ev.rescueName} aboard! They will settle at The Floating Refuge.`, 3.4);
      } else {
        this.deps.ui.showToast(`Discovery logged: ${ev.label}`, 2.4);
      }
      this.discoverySprites.get(ev.id)?.setAlpha(0.35);
      this.deps.audio.playSfx('chime', 0.06, 0.8);
      this.deps.onSaveProgress(save);
    }
    if (ev.dialogue && ev.dialogue.length > 0) {
      this.startDialogue(ev.dialogue);
    }
  }

  private renderOceanScene(save: SaveData, dt: number): void {
    const routeWidth = this.isCalmFastMode ? Math.min(1800, this.voyage.worldWidth) : this.voyage.worldWidth;
    const cam = this.cameras.main;
    const followX = this.camFocusX ?? (this.subMode === 'boat' ? this.boatX + 95 : this.px);
    cam.scrollX = Phaser.Math.Clamp(Phaser.Math.Linear(cam.scrollX, followX - 320, dt * 4.5), 0, Math.max(0, routeWidth - 640));
    if (Math.abs(cam.zoom - this.camZoom) > 0.005) {
      cam.zoom = Phaser.Math.Linear(cam.zoom, this.camZoom, dt * 2.5);
    }
    this.skyTile.tilePositionX = cam.scrollX * 0.22;

    // Wanderer & marine life
    this.wandererSprite.x += 16 * dt;
    this.wandererSprite.y = 306 + Math.sin(this.timeAcc * 1.1) * 6;
    if (this.wandererSprite.x > routeWidth + 80) this.wandererSprite.x = -120;

    for (const j of this.jellies) {
      j.phase += dt * 2.2;
      j.sprite.y = j.baseY + Math.sin(j.phase) * 7;
    }

    this.buoySprite.y = this.voyage.waterY - 4 + Math.sin(this.timeAcc * 2.1) * 3;

    // World structures, coastal architecture, docks, sunken spires & mirror ghost reflections
    this.worldGraphics.clear();
    if (!this.isCalmFastMode) {
      if (this.voyage.hasMirrorGhost) {
        const gx = this.voyage.hasMirrorGhost.x;
        // Inverted spire & dome phantom reflected beneath glassy water with NO tower above!
        this.worldGraphics.fillStyle(0xdcd0f6, 0.28);
        this.worldGraphics.fillRect(gx - 18, this.voyage.waterY + 10, 36, 56);
        this.worldGraphics.fillRect(gx - 10, this.voyage.waterY + 66, 20, 22);
        this.worldGraphics.fillTriangle(gx - 22, this.voyage.waterY + 86, gx, this.voyage.waterY + 122, gx + 22, this.voyage.waterY + 86);
        this.worldGraphics.lineStyle(1, 0xf2eaff, 0.4);
        this.worldGraphics.strokeRect(gx - 18, this.voyage.waterY + 10, 36, 56);
      }

      for (const cur of this.voyage.currents) {
        if (cur.clearedBySwitchId && this.flippedSwitches.has(cur.clearedBySwitchId)) continue;
        if (cur.states && !cur.states.includes(this.realityState)) continue;
        this.worldGraphics.lineStyle(1.5, 0x76e0f0, 0.58);
        for (let i = 0; i < 6; i++) {
          const sx = cur.x + ((i / 6 + this.timeAcc * 0.35) % 1) * cur.w;
          const sy = this.voyage.waterY + 16 + (i % 3) * 14;
          this.worldGraphics.beginPath();
          this.worldGraphics.moveTo(sx, sy);
          this.worldGraphics.lineTo(sx - 18, sy);
          this.worldGraphics.strokePath();
        }
      }

      for (const ob of this.voyage.obstacles) {
        if (this.clearedObstacles.has(ob.id)) continue;
        if (ob.clearedBySwitchId && this.flippedSwitches.has(ob.clearedBySwitchId)) continue;
        const topY = this.voyage.waterY + ob.yOffset;
        if (ob.states && !ob.states.includes(this.realityState)) {
          // Delicate golden surveyor contour showing obstacle in alternate Resonance state
          this.worldGraphics.lineStyle(1, 0xd9b8ff, 0.32);
          this.worldGraphics.strokeRect(ob.x - ob.w * 0.5, topY, ob.w, ob.h);
          continue;
        }
        if (ob.kind === 'banyan_root') {
          // Gnarled arched banyan snag plunging deep beneath ocean surface
          this.worldGraphics.fillStyle(0x3a2618, 1);
          this.worldGraphics.fillRect(ob.x - ob.w * 0.42, topY, Math.round(ob.w * 0.84), 360 - topY);
          this.worldGraphics.fillStyle(0x573c27, 1);
          this.worldGraphics.fillRect(ob.x - ob.w * 0.3, topY + 2, Math.round(ob.w * 0.5), 360 - topY - 2);
          this.worldGraphics.fillStyle(0x3d7a36, 0.92);
          this.worldGraphics.fillCircle(ob.x, topY + 4, ob.w * 0.44);
          this.worldGraphics.fillStyle(0x6bb550, 0.8);
          this.worldGraphics.fillCircle(ob.x - 4, topY + 1, ob.w * 0.28);
        } else if (ob.kind === 'reef_gate' || ob.kind === 'phase_spire') {
          // Carved flooded masonry sea-monolith rising from deep ocean bed
          this.worldGraphics.fillStyle(0x283242, 0.96);
          this.worldGraphics.fillRect(ob.x - ob.w * 0.5, topY, ob.w, 360 - topY);
          this.worldGraphics.fillStyle(0x5d5178, 0.92);
          this.worldGraphics.fillRect(ob.x - ob.w * 0.44, topY + 4, Math.round(ob.w * 0.88), ob.h - 4);
          this.worldGraphics.fillStyle(0xe8c488, 0.85);
          this.worldGraphics.fillRect(ob.x - ob.w * 0.52, topY - 2, Math.round(ob.w * 1.04), 4);
          this.worldGraphics.lineStyle(1, 0x9cf0f8, 0.48);
          this.worldGraphics.strokeCircle(ob.x, topY + 18, 6);
        } else {
          // Broken ferry hulls, drifting festival rafters, and shattered roof spars
          this.worldGraphics.fillStyle(0x4c2d1b, 0.96);
          this.worldGraphics.fillRect(ob.x - ob.w * 0.5, topY + 4, ob.w, ob.h - 4);
          this.worldGraphics.fillStyle(0x7c4c2e, 1);
          this.worldGraphics.fillRect(ob.x - ob.w * 0.45, topY + 6, ob.w * 0.9, 6);
          // Angled broken mast spar & festival cloth remnant
          this.worldGraphics.lineStyle(2.5, 0x6b3e22, 1);
          this.worldGraphics.beginPath();
          this.worldGraphics.moveTo(ob.x - 4, topY + 10);
          this.worldGraphics.lineTo(ob.x + 12, topY - 14);
          this.worldGraphics.strokePath();
          this.worldGraphics.fillStyle(0xc95a34, 0.86);
          this.worldGraphics.fillTriangle(ob.x + 12, topY - 14, ob.x + 2, topY - 2, ob.x + 14, topY - 2);
        }
      }

      for (const ev of this.voyage.discoveries) {
        if (ev.kind === 'survivor_rescue') {
          // Stranded timber deck raft with lantern pole & pilings
          this.worldGraphics.fillStyle(0x52311e, 1);
          this.worldGraphics.fillRect(ev.x - 28, this.voyage.waterY - 6, 56, 8);
          this.worldGraphics.fillStyle(0xb86f42, 0.95);
          this.worldGraphics.fillRect(ev.x - 28, this.voyage.waterY - 8, 56, 2);
          this.worldGraphics.fillRect(ev.x - 20, this.voyage.waterY - 34, 3, 28);
          this.worldGraphics.fillStyle(0xffe094, 0.95);
          this.worldGraphics.fillCircle(ev.x - 19, this.voyage.waterY - 34, 4);
        }
      }

      for (const d of this.voyage.docks) {
        if (d.kind === 'salvage_platform' || d.kind === 'emergency_lee') {
          // Weathered timber jetty anchored deep on oak pilings with harbor lantern & canopy beam
          this.worldGraphics.fillStyle(0x6b452c, 1);
          this.worldGraphics.fillRect(d.x - 32, this.voyage.waterY - 12, 200, 12);
          this.worldGraphics.fillStyle(0xc88e58, 0.9);
          this.worldGraphics.fillRect(d.x - 32, this.voyage.waterY - 13, 200, 2);
          this.worldGraphics.fillStyle(0x3a2415, 1);
          this.worldGraphics.fillRect(d.x - 22, this.voyage.waterY, 9, 130);
          this.worldGraphics.fillRect(d.x + 64, this.voyage.waterY, 8, 130);
          this.worldGraphics.fillRect(d.x + 148, this.voyage.waterY, 9, 130);
          // Lantern post
          this.worldGraphics.fillRect(d.x - 20, this.voyage.waterY - 46, 3, 34);
          this.worldGraphics.fillStyle(0xffc966, 0.95);
          this.worldGraphics.fillCircle(d.x - 19, this.voyage.waterY - 46, 4);
        }
        if (d.kind === 'dive_trench' && d.switchId && !this.flippedSwitches.has(d.switchId)) {
          const sx = d.x + 320;
          const sy = d.diveDepthY ?? 320;
          this.worldGraphics.fillStyle(0x28384a, 1);
          this.worldGraphics.fillRect(sx - 16, sy - 22, 32, 36);
          this.worldGraphics.fillStyle(0xd8a664, 0.9);
          this.worldGraphics.fillRect(sx - 18, sy - 24, 36, 4);
          this.worldGraphics.lineStyle(2, 0xffe088, 0.95);
          this.worldGraphics.strokeCircle(sx, sy - 4, 9);
        }
      }
    }

    // Water surface with reflections & stars beneath the sea
    const showSeaStars =
      this.targetRegion === 'sunken_observatory' ||
      this.targetRegion === 'abyssal_archive' ||
      this.targetRegion === 'last_shore' ||
      this.targetRegion === 'salt_kingdom';
    const refTargets = [
      { x: this.boatX - 26, w: 52, color: 0xffd284, alpha: 0.25 },
      ...this.voyage.docks.map((d) => ({ x: d.x - 20, w: 64, color: 0xffbe66, alpha: 0.2 })),
    ];
    this.waterGraphics.clear();
    drawReflectiveWater(
      this.waterGraphics,
      cam.scrollX - 16,
      cam.scrollX + 656,
      this.voyage.waterY,
      360,
      this.voyage.waterColor,
      this.voyage.crestColor,
      this.timeAcc * (this.voyage.stormIntensity > 0.5 ? 3.5 : 2.3),
      this.voyage.baseWaveAmp,
      {
        underwaterStars: showSeaStars,
        starIntensity: this.targetRegion === 'last_shore' ? 1 : 0.72,
        reflectionTargets: refTargets,
      }
    );

    // FX: storm wave crests, droplets, rain
    this.fxGraphics.clear();
    if (!this.isCalmFastMode) {
      for (const wc of this.waveCrests) {
        this.fxGraphics.fillStyle(0x1b4e70, 0.78);
        this.fxGraphics.fillTriangle(
          wc.x - 26,
          this.voyage.waterY + 4,
          wc.x,
          this.voyage.waterY - wc.height,
          wc.x + 22,
          this.voyage.waterY + 4
        );
        this.fxGraphics.lineStyle(2, 0xffe4a8, 0.9);
        this.fxGraphics.strokeTriangle(
          wc.x - 26,
          this.voyage.waterY + 4,
          wc.x,
          this.voyage.waterY - wc.height,
          wc.x + 22,
          this.voyage.waterY + 4
        );
      }
    }

    for (let i = this.droplets.length - 1; i >= 0; i--) {
      const d = this.droplets[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.life -= dt * 1.5;
      if (d.life <= 0) this.droplets.splice(i, 1);
      else {
        this.fxGraphics.fillStyle(d.color, Math.max(0, d.life));
        this.fxGraphics.fillRect(d.x, d.y, d.size, d.size);
      }
    }

    // Screen-space lighting, rain, and bow lantern
    this.lightGraphics.clear();
    if (this.voyage.stormIntensity > 0.25 && !this.isCalmFastMode) {
      this.lightGraphics.lineStyle(1, 0xa8cee6, 0.35 * this.voyage.stormIntensity);
      for (const r of this.rainDrops) {
        r.y += r.speed * dt;
        r.x -= r.speed * 0.25 * dt;
        if (r.y > 360) { r.y = -10; r.x = Math.random() * 680; }
        if (r.x < -10) r.x = 670;
        this.lightGraphics.beginPath();
        this.lightGraphics.moveTo(r.x, r.y);
        this.lightGraphics.lineTo(r.x - 3, r.y + r.len);
        this.lightGraphics.strokePath();
      }
    }
    const lx = this.boatX + 36 - cam.scrollX;
    const ly = this.boatY - 14;
    this.lightGraphics.fillStyle(0xffbe6b, 0.2);
    this.lightGraphics.fillCircle(lx, ly, 28 + (save.lanternLevel - 1) * 10);

    this.deps.ui.updateHudMeters(
      dt,
      this.breath,
      this.subMode === 'dive',
      1,
      false,
      this.hull / 100
    );
  }

  private arrive(): void {
    if (this.arrived) return;
    this.arrived = true;
    const save = this.deps.getSave();
    if (!save.completedVoyages.includes(this.targetRegion)) {
      save.completedVoyages.push(this.targetRegion);
      this.deps.onSaveProgress(save);
    }
    this.deps.voice.stop();
    this.deps.audio.setStormIntensity(0);
    this.deps.audio.setSubmerged(false);
    this.deps.ui.setLetterbox(false);
    this.deps.ui.showInteractPrompt(null);
    this.deps.audio.playSfx('rope', 0.05, 0.75);
    this.deps.onArriveRegion(this.targetRegion);
  }
}
