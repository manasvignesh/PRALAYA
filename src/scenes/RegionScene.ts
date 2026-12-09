import Phaser from 'phaser';
import type { AudioManager } from '../audio';
import type { UIController } from '../ui';
import type {
  AccessibilitySettings,
  DialogueLine,
  PlayerMode,
  RealityState,
  RegionId,
  SaveData,
} from '../types';
import {
  REGIONS,
  WORLD_CHART_ORDER,
  type CreatureDef,
  type RegionDef,
  type RegionObjectiveNode,
  type RegionPlatform,
} from '../regionsData';
import { setTouchGamepadMode } from '../platform';
import { InputTracker, type PolledInput } from '../input';
import {
  evaluateParryWindow,
  getBestWeaponTier,
  getDifficultyModifiers,
  getNextRealityState,
  getTideState,
  pointToSegmentDistance,
  RESONANCE_SHIFT_COST,
  validateResonanceShift,
} from '../gameRules';
import { ensurePixelArtTextures } from '../artRenderer';
import { drawGroundedArchitecture, drawReflectiveWater, ensureWorldTileTextures } from '../worldArt';
import type { VoiceManager } from '../voiceSystem';
import {
  WEAPON_SPECS,
  computeAttachedWeaponPose,
  createCombatMotionState,
  getActiveWeaponSegment,
  type CombatMotionState,
} from '../weapons';
import { isAttackBlockedByArmor, stepCreatureBehavior, type SimCreature } from '../encounters';
import { CinematicDirector } from '../cinematics';
import { REFUGE_MILESTONE_CONVERSATIONS, REGION_NARRATIVE_TRIGGERS } from '../narrativeEvents';

const ILA_SCALE = 0.155;
const NPC_SCALE = 0.16;
const GRAVITY = 720;
const WALK_SPEED = 104;
const RUN_SPEED = 156;
const JUMP_VEL = -280;
const SWIM_SPEED = 96;
const CLIMB_SPEED = 84;

interface RuntimeRegionPlatform {
  def: RegionPlatform;
  rect: Phaser.GameObjects.TileSprite;
  trim: Phaser.GameObjects.Rectangle;
  archDecor: Phaser.GameObjects.Graphics;
}

interface RuntimeCarryObject {
  id: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  label: string;
  targetLabel: string;
  states?: RealityState[];
  carried: boolean;
  placed: boolean;
}

interface RuntimeCreature extends SimCreature {
  sprite: Phaser.GameObjects.Sprite | null;
}

export interface RegionSceneDeps {
  audio: AudioManager;
  ui: UIController;
  voice?: VoiceManager;
  getSave: () => SaveData;
  onSaveProgress: (save: SaveData) => void;
  onOpenChart: () => void;
  onOpenJournal: () => void;
  onOpenCraft: () => void;
  onSailToRegion: (regionId: Exclude<RegionId, 'vetravati_opening'>) => void;
  onTriggerEndingChoice: () => void;
  onScreenChange: (screen: 'title' | 'playing' | 'paused' | 'ending') => void;
}

export class RegionScene extends Phaser.Scene {
  private deps!: RegionSceneDeps;
  private borderSailLock = false;
  private regionId: Exclude<RegionId, 'vetravati_opening'> = 'refuge';
  private region!: RegionDef;

  // Visual layers
  private bgSkyTile: Phaser.GameObjects.TileSprite | null = null;
  private bgTile!: Phaser.GameObjects.TileSprite;
  private previewGraphics!: Phaser.GameObjects.Graphics;
  private waterGraphics!: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private lightGraphics!: Phaser.GameObjects.Graphics;
  private climbGraphics!: Phaser.GameObjects.Graphics;
  private nodeGraphics!: Phaser.GameObjects.Graphics;

  private platforms: RuntimeRegionPlatform[] = [];
  private creatures: RuntimeCreature[] = [];
  private carryObjects: RuntimeCarryObject[] = [];
  private npcSprites: Array<{
    id: string;
    name: string;
    x: number;
    y: number;
    homeX: number;
    patrolSpan: number;
    dir: number;
    dialogue: DialogueLine[];
    sprite: Phaser.GameObjects.Sprite;
  }> = [];
  private nodeSprites = new Map<string, Phaser.GameObjects.Sprite>();
  private carrySprites = new Map<string, Phaser.GameObjects.Sprite>();
  private leafSprite: Phaser.GameObjects.Sprite | null = null;
  private leafRadianceSprite: Phaser.GameObjects.Sprite | null = null;
  private boatSprite!: Phaser.GameObjects.Sprite;
  private weaponGraphics!: Phaser.GameObjects.Graphics;
  private combat: CombatMotionState = createCombatMotionState();
  private director!: CinematicDirector;
  private camFocusX: number | undefined;
  private tetherFxTimer = 0;
  private tetherTargetX = 0;
  private tetherTargetY = 0;
  private squashX = 1;
  private squashY = 1;
  private hitStopTimer = 0;

  // Player state
  private player!: Phaser.GameObjects.Sprite;
  private px = 160;
  private py = 270;
  private vx = 0;
  private vy = 0;
  private facing = 1;
  private mode: PlayerMode = 'ground';
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private activeClimbId: string | null = null;
  private swingAngle = 0;
  private swingVel = 0;
  private hp = 100;
  private maxHp = 100;
  private invulnTimer = 0;
  private attackTimer = 0;
  private attackHeavy = false;
  private dodgeTimer = 0;
  private flareTimer = 0;
  private breath = 1;
  private breathWarned15 = false;
  private breathWarned5 = false;
  private stamina = 1;
  private resonanceCharge = 100;
  private wasInWater = false;
  private stepTimer = 0;
  private lastSafeX = 160;
  private lastSafeY = 270;

  // Boat state
  private boatX = 60;
  private boatY = 312;
  private boatVx = 0;
  private anchored = false;

  // Resonance & puzzle state
  private realityState: RealityState = 'A';
  private previewActive = false;
  private resonanceWaveRadius = 0;
  private resonanceWaveX = 0;
  private resonanceWaveY = 0;
  private gateWaterOverride: number | null = null;
  private currentWaterY = 312;
  private activatedGates = new Set<string>();
  private completedNodes = new Set<string>();
  private sealsReleased = 0;
  private regionCompleted = false;
  private pendingNextHorizon = false;

  // Chapter VIII Keeper pulse & Chapter IX quiet finale
  private keeperPulseTimer = 4.0;
  private keeperPulseRadius = 0;
  private quietFinaleActive = false;
  private quietFinalePauseTimer = 0;
  private endingTriggered = false;

  // Dialogue & simulation
  private isPaused = false;
  private dialogueQueue: DialogueLine[] = [];
  private dialogueActive = false;
  private onDialogueDone: (() => void) | null = null;
  private timeAcc = 0;
  private saveTimeAccum = 0;
  private particles: Array<{ x: number; y: number; vx: number; vy: number; life: number; color: number; size: number }> = [];
  private weatherParticles: Array<{ x: number; y: number; speed: number; phase: number }> = [];

  // Input tracker
  private inputTracker = new InputTracker();

  constructor() {
    super({ key: 'RegionScene' });
  }

  public configure(deps: RegionSceneDeps): void {
    this.deps = deps;
  }

  public setTargetRegion(regionId: Exclude<RegionId, 'vetravati_opening'>): void {
    this.regionId = regionId;
    this.region = REGIONS[regionId];
  }

  public init(data?: { regionId?: Exclude<RegionId, 'vetravati_opening'> }): void {
    if (data?.regionId && REGIONS[data.regionId]) {
      this.regionId = data.regionId;
    }
    this.region = REGIONS[this.regionId];
    this.isPaused = false;
    this.dialogueActive = false;
    this.dialogueQueue = [];
    this.onDialogueDone = null;
    this.realityState = 'A';
    this.previewActive = false;
    this.resonanceWaveRadius = 0;
    this.resonanceCharge = 100;
    this.gateWaterOverride = null;
    this.activatedGates.clear();
    this.completedNodes.clear();
    this.sealsReleased = 0;
    this.regionCompleted = this.deps?.getSave().completedRegions.includes(this.regionId) ?? false;
    this.pendingNextHorizon = false;
    this.combat = createCombatMotionState();
    this.camFocusX = undefined;
    this.tetherFxTimer = 0;
    this.facing = 1;
    this.mode = 'ground';
    this.quietFinaleActive = false;
    this.quietFinalePauseTimer = 0;
    this.endingTriggered = false;
    this.keeperPulseTimer = 3.8;
    this.keeperPulseRadius = 0;
    this.breathWarned15 = false;
    this.breathWarned5 = false;
  }

  public preload(): void {
    const bgMap: Record<string, string> = {
      bg_sky: 'assets/backgrounds/vetravati_sky.png',
      bg_mid: 'assets/backgrounds/vetravati_mid.png',
      bg_canopy: 'assets/backgrounds/canopy_sea.png',
      bg_observatory: 'assets/backgrounds/sunken_observatory.png',
      bg_salt: 'assets/backgrounds/salt_kingdom.png',
      bg_abyss: 'assets/backgrounds/abyssal_archive.png',
      bg_last_shore: 'assets/backgrounds/last_shore.png',
    };
    const activeBgPath = bgMap[this.region.bgKey];
    if (activeBgPath && !this.textures.exists(this.region.bgKey)) {
      this.load.image(this.region.bgKey, activeBgPath);
    }

    const imgs: [string, string][] = [
      ['sandstone_tile', 'assets/backgrounds/sandstone_tile.png'],
      ['ila_idle', 'assets/sprites/ila.png'],
      ['devaki', 'assets/sprites/devaki.png'],
      ['villager', 'assets/sprites/villager.png'],
      ['ketu', 'assets/sprites/ketu.png'],
      ['keeper', 'assets/sprites/keeper.png'],
      ['markandeya', 'assets/sprites/markandeya.png'],
      ['guardian', 'assets/sprites/guardian.png'],
      ['reef_stalker', 'assets/sprites/reef_stalker.png'],
      ['ferry_boat', 'assets/sprites/ferry_boat.png'],
      ['water_gate', 'assets/sprites/water_gate.png'],
      ['observatory_dial', 'assets/sprites/observatory_dial.png'],
      ['banyan_leaf', 'assets/sprites/banyan_leaf.png'],
    ];
    for (const [k, p] of imgs) {
      if (!this.textures.exists(k)) this.load.image(k, p);
    }
    if (!this.textures.exists('ila_run')) {
      this.load.spritesheet('ila_run', 'assets/sprites/ila_run_8x4.png', { frameWidth: 256, frameHeight: 256 });
    }
    if (!this.textures.exists('ila_swim')) {
      this.load.spritesheet('ila_swim', 'assets/sprites/ila_swim_8x4.png', { frameWidth: 512, frameHeight: 512 });
    }
    if (!this.textures.exists('ila_climb')) {
      this.load.spritesheet('ila_climb', 'assets/sprites/ila_climb_8x4.png', { frameWidth: 512, frameHeight: 512 });
    }
  }

  public create(): void {
    const save = this.deps.getSave();
    this.region = REGIONS[this.regionId];
    this.currentWaterY = this.region.waterY;

    const mods = getDifficultyModifiers(save.settings.difficulty, save.settings.simplifiedTiming);
    this.maxHp = mods.maxHp;
    this.hp = this.maxHp;
    this.breath = 1;
    this.stamina = 1;
    this.resonanceCharge = 100;
    this.px = this.region.spawnX;
    this.py = this.region.spawnY;
    this.lastSafeX = this.px;
    this.lastSafeY = this.py;
    this.vx = 0;
    this.vy = 0;
    this.boatX = this.region.boatDockX;
    this.boatY = this.currentWaterY;
    this.boatVx = 0;
    this.anchored = false;
    this.borderSailLock = false;

    // Pre-mark already discovered side-quest nodes from save
    if (save.potterInstrumentFound) this.completedNodes.add('dc_tanpura_node');
    if (save.equipment.includes('survey_instrument')) this.completedNodes.add('dc_instrument_node');
    for (const mark of save.navMarksFound) {
      if (mark === 'mark_canopy') this.completedNodes.add('cs_nav_mark_1');
      if (mark === 'mark_observatory') this.completedNodes.add('obs_nav_mark_2');
      if (mark === 'mark_abyss') this.completedNodes.add('ab_nav_mark_3');
    }
    if (save.saltArchiveStabilized) this.completedNodes.add('sk_stabilize_archive');
    if (save.saltFerryFreed) this.completedNodes.add('sk_ferry_rescue');
    if (save.sanctuaryRestored) this.completedNodes.add('sk_sanctuary_archive');

    // Auto-complete Kashi's Tanpura quest & award Tethered Spear evolution upon returning to Refuge
    if (this.regionId === 'refuge' && save.potterInstrumentFound && save.sideQuests.potter_instrument !== 'completed') {
      save.sideQuests.potter_instrument = 'completed';
      save.materials.timber += 2;
      save.materials.resin += 2;
      if (!save.equipment.includes('tethered_spear')) {
        save.equipment.push('tethered_spear');
        save.activeWeapon = getBestWeaponTier(save.equipment);
      }
      this.deps.ui.showToast('Returned Kashi’s Tanpura & forged Tethered Spear! (+2 Timber, +2 Resin)', 4.0);
    }

    this.squashX = 1;
    this.squashY = 1;
    this.hitStopTimer = 0;
    this.director = new CinematicDirector({
      onShowLetterbox: (active) => this.deps.ui.setLetterbox(active),
      onCameraTarget: (x) => {
        this.camFocusX = x;
      },
      onPlayDialogue: (lines, done) => this.startDialogue(lines, done),
      onShowAmbientCaption: (sp, txt, dur) => this.deps.ui.showAmbientCaption(sp, txt, dur),
      onPlaySfx: (k) => this.deps.audio.playSfx(k as any, 0.05, 0.8),
      onFadeMusic: () => this.deps.audio.fadeMusicOut(2000),
    });
    ensurePixelArtTextures(this);
    ensureWorldTileTextures(this);
    this.ensureAnimations();
    this.buildVisualWorld(save);
    this.inputTracker.clearTransient();

    this.cameras.main.setBounds(0, 0, this.region.worldWidth, this.region.worldHeight);
    this.cameras.main.setBackgroundColor('#0c101a');
    this.cameras.main.roundPixels = true;
    this.cameras.main.centerOn(this.px + 60, this.py - 30);

    this.deps.audio.unlock();
    this.deps.audio.setStormIntensity(0);
    this.deps.audio.playMusic(this.region.music);
    this.deps.ui.showTitleScreen(false);
    this.deps.ui.showInteractPrompt(null);
    this.deps.ui.showNextHorizonPrompt(null);
    this.deps.ui.setQuietFinaleMode(false);
    this.deps.ui.setRegionMode(true, this.realityState, this.region.allowStateC, this.regionId === 'refuge');
    this.deps.ui.setLocationAndObjective(this.region.name, this.getRegionObjective());
    this.deps.ui.showToast(this.region.chapterTitle, 3.4);
    this.deps.onScreenChange('playing');
    setTouchGamepadMode('play');
    if (
      this.regionCompleted &&
      this.region.unlocksRegion &&
      this.region.unlocksRegion !== 'vetravati_opening' &&
      this.regionId !== 'last_shore'
    ) {
      this.revealNextHorizon();
    }

    if (this.regionId === 'refuge') {
      for (const m of REFUGE_MILESTONE_CONVERSATIONS) {
        if (save.rescuedSurvivors.length >= m.requiresSurvivorCount && !save.seenNarrativeEvents.includes(m.id)) {
          save.seenNarrativeEvents.push(m.id);
          this.deps.onSaveProgress(save);
          this.startDialogue(m.lines);
          break;
        }
      }
    }

    save.currentRegion = this.regionId;
    this.deps.onSaveProgress(save);
    this.updateWindowHandle();
  }

  private ensureAnimations(): void {
    if (!this.anims.exists('ila_run_anim')) {
      this.anims.create({
        key: 'ila_run_anim',
        frames: this.anims.generateFrameNumbers('ila_run', { start: 2, end: 13 }),
        frameRate: 12,
        repeat: -1,
      });
    }
    if (!this.anims.exists('ila_swim_anim')) {
      this.anims.create({
        key: 'ila_swim_anim',
        frames: this.anims.generateFrameNumbers('ila_swim', { start: 2, end: 13 }),
        frameRate: 10,
        repeat: -1,
      });
    }
    if (!this.anims.exists('ila_climb_anim')) {
      this.anims.create({
        key: 'ila_climb_anim',
        frames: this.anims.generateFrameNumbers('ila_climb', { start: 2, end: 13 }),
        frameRate: 10,
        repeat: -1,
      });
    }
  }

  private buildVisualWorld(save: SaveData): void {
    this.platforms = [];
    this.creatures = [];
    this.carryObjects = [];
    this.npcSprites = [];
    this.nodeSprites.clear();
    this.carrySprites.clear();
    this.particles = [];
    this.weatherParticles = [];
    this.leafSprite = null;
    this.leafRadianceSprite = null;
    this.bgSkyTile = null;

    if (this.region.bgKey === 'bg_mid') {
      // Overcast drowned-city sky behind vetravati_mid.png so transparent sky is never empty black
      this.bgSkyTile = this.add.tileSprite(0, 0, 640, 360, 'bg_sky').setOrigin(0, 0).setScrollFactor(0).setDepth(-1);
      this.bgSkyTile.setTileScale(0.36, 0.36);
      this.bgSkyTile.setTint(0x527585);
      this.bgTile = this.add.tileSprite(0, 44, 640, 316, this.region.bgKey).setOrigin(0, 0).setScrollFactor(0).setDepth(0);
      this.bgTile.setTileScale(0.32, 0.32);
    } else {
      this.bgTile = this.add.tileSprite(0, 0, 640, 360, this.region.bgKey).setOrigin(0, 0).setScrollFactor(0).setDepth(0);
      this.bgTile.setTileScale(0.35, 0.35);
    }

    this.add.rectangle(0, 0, 640, 360, 0x0e1320, this.region.ambientDarkness * 0.4).setOrigin(0, 0).setScrollFactor(0).setDepth(1);

    this.previewGraphics = this.add.graphics().setDepth(4);
    this.climbGraphics = this.add.graphics().setDepth(6);
    this.nodeGraphics = this.add.graphics().setDepth(7);

    // Platforms rendered with 1:1 native pixel tiles & grounded architectural substructures (zero floating blocks)
    for (const def of this.region.platforms) {
      const texMap: Record<RegionPlatform['kind'], string> = {
        stone: this.regionId === 'abyssal_archive' ? 'tile_abyss' : 'tile_stone',
        wood: 'tile_teak',
        root: 'tile_root',
        salt: this.regionId === 'abyssal_archive' ? 'tile_abyss' : 'tile_salt',
        coral: 'tile_memory',
        memory: 'tile_memory',
      };
      const tintMap: Record<RegionPlatform['kind'], number> = {
        stone: this.regionId === 'abyssal_archive' ? 0xd2e4f0 : this.region.paletteTint,
        wood: 0xf0d6bc,
        root: 0xe6f0dc,
        salt: 0xf4f0ff,
        coral: 0xc298f5,
        memory: 0xffe6b2,
      };
      const rect = this.add.tileSprite(def.x, def.y, def.w, def.h, texMap[def.kind]).setOrigin(0, 0).setDepth(5);
      rect.setTint(tintMap[def.kind]);
      const trim = this.add
        .rectangle(def.x, def.y, def.w, 3, def.kind === 'coral' ? 0xd0a8ff : def.kind === 'memory' ? 0xffe29c : 0xdcb486)
        .setOrigin(0, 0)
        .setDepth(6);
      const archDecor = this.add.graphics().setDepth(5.5);
      drawGroundedArchitecture(archDecor, def, this.region.waterY, this.region.worldHeight);
      this.platforms.push({ def, rect, trim, archDecor });
    }

    // Water gates
    for (const g of this.region.waterGates) {
      this.add.sprite(g.x, g.y, 'water_gate').setOrigin(0.5, 1).setScale(0.24).setDepth(7);
    }

    // Resonance anchors
    for (const a of this.region.anchors) {
      this.add.sprite(a.x, a.y, 'observatory_dial').setOrigin(0.5, 1).setScale(0.22).setDepth(7);
    }

    // Carriable objects with pixel-art Relay Core sprites
    for (const co of this.region.carryObjects) {
      this.carryObjects.push({
        id: co.id,
        x: co.x,
        y: co.y,
        targetX: co.targetX,
        targetY: co.targetY,
        label: co.label,
        targetLabel: co.targetLabel,
        states: co.states,
        carried: false,
        placed: false,
      });
      const cSp = this.add.sprite(co.x, co.y - 8, 'px_relay_core').setOrigin(0.5, 0.5).setDepth(8.5);
      this.carrySprites.set(co.id, cSp);
    }

    // Objective & collectible pixel-art sprites
    for (const n of this.region.nodes) {
      if (n.kind === 'leaf') continue;
      const tex =
        n.kind === 'instrument'
          ? 'px_tanpura'
          : n.kind === 'nav_mark'
          ? 'px_nav_mark'
          : n.kind === 'equipment' || n.kind === 'archive'
          ? 'observatory_dial'
          : n.kind === 'survivor'
          ? 'villager'
          : 'px_seal_pedestal';
      const scale = tex === 'observatory_dial' ? 0.16 : tex === 'villager' ? 0.14 : 1;
      const nSp = this.add.sprite(n.x, n.y, tex).setOrigin(0.5, 1).setScale(scale).setDepth(8);
      if (this.completedNodes.has(n.id)) nSp.setVisible(false);
      this.nodeSprites.set(n.id, nSp);
    }

    // Banyan Leaf & reverent distant presence in The Last Shore
    const leafNode = this.region.nodes.find((n) => n.kind === 'leaf');
    if (leafNode) {
      this.leafSprite = this.add.sprite(leafNode.x, leafNode.y - 36, 'banyan_leaf').setOrigin(0.5, 0.5).setScale(0.32).setDepth(9);
      this.leafRadianceSprite = this.add
        .sprite(leafNode.x, leafNode.y - 42, 'px_leaf_radiance')
        .setOrigin(0.5, 0.5)
        .setScale(1.1)
        .setAlpha(0)
        .setDepth(9.5);
    }

    // Floating Refuge dynamic expansion props based on rescued survivors & boat level
    if (this.regionId === 'refuge') {
      this.buildRefugeProps(save);
    }

    // NPCs with gentle patrol routines on Refuge
    for (const n of this.region.npcs) {
      if (n.requiresSurvivor && !save.rescuedSurvivors.includes(n.requiresSurvivor)) continue;
      let dialogue = n.dialogue;
      if (n.id === 'ketu_refuge') {
        const extra: DialogueLine[] = [...n.dialogue];
        if (save.navMarksFound.length >= 3) {
          extra.push({ speaker: 'Ketu', text: 'All three of my brass Navigation Marks! With these bearings, Ananta Desha’s sea lanes are charted anew.' });
        }
        if (save.saltFerryFreed || save.rescuedSurvivors.includes('Salt Ferry Families')) {
          extra.push({ speaker: 'Ketu', text: 'Nila made it aboard safely! I owe you more than words can say, Ila.' });
        }
        dialogue = extra;
      }
      const sp = this.add.sprite(n.x, n.y, n.spriteKey).setOrigin(0.5, 1).setScale(NPC_SCALE).setFlipX(Boolean(n.flipX)).setDepth(8);
      this.npcSprites.push({
        id: n.id,
        name: n.name,
        x: n.x,
        y: n.y,
        homeX: n.x,
        patrolSpan: this.regionId === 'refuge' ? 28 : 0,
        dir: n.flipX ? -1 : 1,
        dialogue,
        sprite: sp,
      });
    }

    // Creatures (using crisp pixel-art sprites for ALL species!)
    for (const c of this.region.creatures) {
      let sp: Phaser.GameObjects.Sprite | null = null;
      if (c.kind === 'forgotten_guardian' || c.kind === 'shell_sentinel') {
        sp = this.add
          .sprite(c.x, c.y, 'guardian')
          .setOrigin(0.5, 1)
          .setScale(c.isBoss ? 0.28 : 0.19)
          .setDepth(9);
        if (c.kind === 'shell_sentinel') sp.setTint(0x88c89a);
      } else if (c.kind === 'reef_stalker' || c.kind === 'echo_eater') {
        sp = this.add
          .sprite(c.x, c.y, 'reef_stalker')
          .setOrigin(0.5, 0.5)
          .setScale(0.24)
          .setDepth(9);
        if (c.kind === 'echo_eater') sp.setTint(0xc898ff);
      } else if (c.kind === 'wanderer') {
        sp = this.add.sprite(c.x, c.y, 'px_wanderer').setOrigin(0.5, 0.5).setScale(1.15).setAlpha(0.84).setDepth(8);
      } else if (c.kind === 'lantern_migration') {
        sp = this.add.sprite(c.x, c.y, 'px_lantern_jelly').setOrigin(0.5, 0.5).setScale(1).setAlpha(0.88).setDepth(8);
      } else if (c.kind === 'drift_swarm') {
        sp = this.add.sprite(c.x, c.y, 'px_drift_fish').setOrigin(0.5, 0.5).setScale(1.1).setAlpha(0.9).setDepth(8);
      }
      this.creatures.push({
        def: c,
        sprite: sp,
        x: c.x,
        y: c.y,
        vx: 38,
        vy: 0,
        hp: c.hp,
        maxHp: c.hp,
        alive: true,
        stunTimer: 0,
        attackTimer: 1.8,
        telegraphTimer: 0,
        recoveryTimer: 0,
        exposedTimer: 0,
        retreatTimer: 0,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Boat + Physical Attached Weapon Layer
    this.boatSprite = this.add.sprite(this.boatX, this.boatY, 'ferry_boat').setOrigin(0.5, 0.78).setScale(0.26).setDepth(11);
    if (save.boatLevel > 1) {
      this.boatSprite.setTint(0xffedd2);
    }
    this.weaponGraphics = this.add.graphics().setDepth(10.6);

    // Player
    this.player = this.add.sprite(this.px, this.py, 'ila_idle').setOrigin(0.5, 1).setScale(ILA_SCALE).setDepth(10);

    // Overlays
    this.waterGraphics = this.add.graphics().setDepth(14);
    this.fxGraphics = this.add.graphics().setDepth(15);
    this.lightGraphics = this.add.graphics().setScrollFactor(0).setDepth(16);

    // Weather particles
    for (let i = 0; i < 40; i++) {
      this.weatherParticles.push({
        x: Math.random() * 640,
        y: Math.random() * 360,
        speed: 12 + Math.random() * 24,
        phase: Math.random() * Math.PI * 2,
      });
    }

    this.syncPlatformVisibility();
  }

  private buildRefugeProps(save: SaveData): void {
    const count = save.rescuedSurvivors.length;
    const g = this.add.graphics().setDepth(6);

    // Warm hanging lanterns growing with rescued communities
    for (let i = 0; i < Math.min(7, count + 1); i++) {
      const lx = 165 + i * 120;
      g.fillStyle(0x523420, 1);
      g.fillRect(lx - 2, 238, 4, 50);
      g.fillStyle(0xffcb78, 0.95);
      g.fillCircle(lx, 240, 4);
    }

    // Vetravati Artisans: Saffron canopy, kiln hearth & returned Tanpura
    if (save.rescuedSurvivors.includes('Vetravati Artisans')) {
      g.fillStyle(0xc85532, 0.9);
      g.fillRect(480, 234, 90, 8);
      g.fillStyle(0x613825, 1);
      g.fillRect(484, 242, 4, 44);
      g.fillRect(562, 242, 4, 44);
      g.fillStyle(0xe88a45, 0.9);
      g.fillCircle(518, 280, 7);
      if (save.sideQuests.potter_instrument === 'completed') {
        this.add.sprite(520, 286, 'px_tanpura').setOrigin(0.5, 1).setDepth(7.5);
      }
    }

    // Orchard Keepers: Banyan planters
    if (save.rescuedSurvivors.includes('Orchard Keepers')) {
      g.fillStyle(0x8a5436, 1);
      g.fillRect(732, 278, 42, 10);
      g.fillStyle(0x4a8f4c, 1);
      g.fillCircle(745, 268, 12);
      g.fillCircle(765, 271, 10);
    }

    // Observatory Scholars: Brass astrolabe arch
    if (save.rescuedSurvivors.includes('Observatory Scholars')) {
      g.lineStyle(2, 0xd8a65c, 0.9);
      g.strokeCircle(625, 250, 14);
      g.strokeCircle(625, 250, 8);
    }

    // Salt Ferry Families: Pale salt lantern arch
    if (save.rescuedSurvivors.includes('Salt Ferry Families')) {
      g.fillStyle(0xe0d6ee, 0.9);
      g.fillRect(855, 248, 6, 40);
      g.fillStyle(0x8ae8f2, 0.95);
      g.fillCircle(858, 244, 5);
    }

    // Devaki: Drafting table & brass survey lamp
    if (save.rescuedSurvivors.includes('Devaki')) {
      g.fillStyle(0x70482e, 1);
      g.fillRect(534, 272, 24, 14);
      g.fillStyle(0xffde88, 1);
      g.fillCircle(546, 269, 3);
    }

    // Canal Stragglers (rescued during Voyage I): Moored sister skiff & dry-rack hearth on western deck
    if (save.rescuedSurvivors.includes('Canal Stragglers')) {
      g.fillStyle(0x5f3c26, 1);
      g.fillRect(142, 272, 34, 16);
      g.fillStyle(0x88b4b8, 0.85);
      g.fillRect(146, 262, 26, 8);
      this.add.sprite(84, this.region.waterY + 2, 'ferry_boat').setOrigin(0.5, 0.8).setScale(0.18).setTint(0xd8c4a8).setDepth(7);
    }
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    this.deps.voice?.setPaused(paused);
    this.deps.ui.showPauseModal(paused, 'Paused');
    this.deps.onScreenChange(paused ? 'paused' : 'playing');
    setTouchGamepadMode(paused ? 'menu' : this.mode === 'boat' ? 'boat' : 'play');
  }

  public updateSettings(settings: AccessibilitySettings): void {
    const mods = getDifficultyModifiers(settings.difficulty, settings.simplifiedTiming);
    this.maxHp = mods.maxHp;
    this.hp = Math.min(this.hp, this.maxHp);
  }

  public advanceDialogue(): void {
    if (!this.dialogueActive) return;
    this.deps.audio.playSfx('chime', 0.05, 0.35);
    if (this.dialogueQueue.length > 0) {
      const next = this.dialogueQueue.shift()!;
      this.deps.ui.showDialogue(next);
      this.deps.voice?.playLine(next);
    } else {
      this.dialogueActive = false;
      this.deps.ui.hideDialogue();
      this.deps.voice?.stop();
      const cb = this.onDialogueDone;
      this.onDialogueDone = null;
      if (cb) cb();
      if (this.pendingNextHorizon) {
        this.revealNextHorizon();
      }
    }
  }

  private startDialogue(lines: DialogueLine[], onDone?: () => void): void {
    if (lines.length === 0) return;
    this.dialogueQueue = [...lines];
    this.dialogueActive = true;
    this.onDialogueDone = onDone ?? null;
    this.vx = 0;
    const first = this.dialogueQueue.shift()!;
    this.deps.ui.showDialogue(first);
    this.deps.voice?.playLine(first);
    this.deps.audio.playSfx('chime', 0.04, 0.4);
  }

  public simStep(dt: number): void {
    this.stepSimulation(dt);
  }

  public update(_time: number, delta: number): void {
    this.stepSimulation(Math.min(0.05, delta / 1000));
  }

  private stepSimulation(dt: number): void {
    this.timeAcc += dt;
    if (this.isPaused || this.borderSailLock || !this.scene.isActive()) return;
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      return;
    }

    const save = this.deps.getSave();
    save.playTimeSeconds += dt;
    this.saveTimeAccum += dt;
    if (this.saveTimeAccum >= 10) {
      this.saveTimeAccum = 0;
      this.deps.onSaveProgress(save);
    }

    const input = this.inputTracker.poll(save.settings);
    this.previewActive = input.previewHeld;

    if (input.pauseJust && !this.quietFinaleActive) {
      if (this.dialogueActive) {
        this.dialogueQueue = [];
        this.dialogueActive = false;
        this.deps.ui.hideDialogue();
        this.deps.voice?.stop();
        const cb = this.onDialogueDone;
        this.onDialogueDone = null;
        if (cb) cb();
        return;
      }
      if (this.director.isRunning() && this.director.skip()) return;
      if (this.deps.ui.isSubModalOpen()) {
        this.deps.ui.closeAllSubModals();
        return;
      }
      this.setPaused(true);
      return;
    }

    if (this.dialogueActive) {
      if (input.interactJust || input.jumpJust) this.advanceDialogue();
      this.renderOverlays();
      this.updateWindowHandle();
      return;
    }

    this.director.update(dt);

    // Sub-modal hotkeys
    if (!this.quietFinaleActive) {
      if (input.chartJust) {
        this.deps.onOpenChart();
        return;
      }
      if (input.journalJust) {
        this.deps.onOpenJournal();
        return;
      }
      if (input.craftJust) {
        this.deps.onOpenCraft();
        return;
      }
      if (input.resetJust) {
        this.safePuzzleReset();
      }
      if (input.resonanceJust) {
        this.tryShiftReality();
      }
    }

    // Update tide & water height
    const tide = getTideState(this.timeAcc, this.region.tidalAmplitude);
    const baseWater = this.gateWaterOverride !== null ? this.gateWaterOverride : this.region.waterY;
    this.currentWaterY = baseWater + (this.gateWaterOverride !== null ? 0 : tide.waterOffsetY);

    // Resonance charge regeneration near any Resonance Anchor or aboard the Boat
    const nearAnchor = this.region.anchors.some(
      (a) => Phaser.Math.Distance.Between(this.px, this.py, a.x, a.y) < 110
    );
    if (nearAnchor || this.mode === 'boat') {
      this.resonanceCharge = Math.min(100, this.resonanceCharge + dt * 50);
    } else if (this.region.anchors.length > 0) {
      this.resonanceCharge = Math.min(100, this.resonanceCharge + dt * 4);
    }

    // Combat & Lantern timers
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.attackTimer > 0) this.attackTimer -= dt;
    if (this.dodgeTimer > 0) this.dodgeTimer -= dt;
    if (this.flareTimer > 0) this.flareTimer -= dt;
    if (this.tetherFxTimer > 0) this.tetherFxTimer = Math.max(0, this.tetherFxTimer - dt);
    if (this.combat.parryFlashTimer > 0) this.combat.parryFlashTimer = Math.max(0, this.combat.parryFlashTimer - dt);

    if (!this.quietFinaleActive && this.mode !== 'boat') {
      if ((input.lightJust || input.heavyJust) && input.clickAimX !== null) {
        const worldAimX = this.cameras.main.scrollX + input.clickAimX;
        this.facing = worldAimX >= this.px ? 1 : -1;
      }
      if (input.lightJust && this.combat.phase === 'idle') {
        this.startSpearAttack(false);
      } else if (input.heavyJust && this.combat.phase === 'idle' && this.stamina >= 0.22) {
        this.stamina -= 0.22;
        this.startSpearAttack(true);
      } else if (input.dodgeJust && this.dodgeTimer <= 0 && this.stamina >= 0.16) {
        this.stamina -= 0.16;
        this.dodgeTimer = 0.38;
        this.combat.guarding = true;
        this.combat.guardHeldSec = 0;
        this.invulnTimer = Math.max(this.invulnTimer, save.settings.simplifiedTiming ? 0.34 : 0.22);
        this.vx = this.facing * 185;
        this.deps.audio.playSfx('jump', 0.12, 0.6);
      } else if (input.flareJust && this.flareTimer <= 0) {
        this.triggerLanternFlare();
      }
    }

    if (this.combat.guarding) {
      this.combat.guardHeldSec += dt;
      if (this.dodgeTimer <= 0 && !input.crouchHeld) {
        this.combat.guarding = false;
      }
    }
    this.stepCombatPhases(dt);
    this.checkLocationNarratives();

    // Update simulation
    this.updatePlayer(dt, input);
    this.updateBoat(dt, input.moveX, input.anchorJust);
    if (this.borderSailLock || !this.scene.isActive()) return;
    this.updateCarryObjects();
    this.updateRefugeNpcs(dt);
    this.updateCreatures(dt);
    this.updateKeeperPulse(dt);
    this.updateChapter9Finale(dt);
    this.deps.audio.setSubmerged(this.mode === 'swim' && this.isSubmerged());
    if (!this.quietFinaleActive) {
      this.updateInteractables(input.interactJust);
    }
    this.updateCamera(dt);
    this.updateParticles(dt);
    this.renderOverlays();

    // Update HUD meters & Tide/Nav pills
    if (!this.quietFinaleActive) {
      const showBreath = this.mode === 'swim' && (this.isSubmerged() || this.breath < 0.99);
      const showStamina = this.stamina < 0.98;
      const showRes = save.equipment.includes('survey_instrument') && this.region.anchors.length > 0;
      this.deps.ui.updateHudMeters(
        dt,
        this.breath,
        showBreath,
        this.stamina,
        showStamina,
        this.hp / this.maxHp,
        showRes ? this.resonanceCharge / 100 : undefined
      );
      this.deps.ui.updateTideAndNav(
        this.region.tidalAmplitude > 0 ? tide : null,
        this.getNavigationAssistText()
      );
    }
    this.updateWindowHandle();
  }

  private getNavigationAssistText(): string | null {
    const nextNode = this.region.nodes.find(
      (n) => !this.completedNodes.has(n.id) && n.kind !== 'sanctuary'
    );
    if (!nextNode) {
      if (this.regionCompleted && this.regionId !== 'refuge') {
        const dx = this.boatX - this.px;
        return Math.abs(dx) < 80 ? '↑ BOARD FERRY [E] & SAIL EAST' : dx < 0 ? '← FERRY [E] TO SAIL ONWARD' : '→ FERRY [E] TO SAIL ONWARD';
      }
      return null;
    }
    const dx = nextNode.x - this.px;
    const dy = nextNode.y - this.py;
    const dir = Math.abs(dx) > 40 ? (dx > 0 ? '→' : '←') : dy < -30 ? '↑' : '↓';
    return `${dir} ${nextNode.label.slice(0, 28).toUpperCase()}`;
  }

  /**
   * Transactional Resonance shift: validates charge & incoming geometry so Ila or carried objects cannot be trapped.
   */
  private tryShiftReality(): void {
    const save = this.deps.getSave();
    if (this.region.anchors.length === 0) {
      this.deps.ui.showToast('No Resonance Anchor in this region.', 1.8);
      return;
    }
    if (!save.equipment.includes('survey_instrument')) {
      this.deps.ui.showToast('Pick up the Brass Survey Instrument on the ruined pier first!', 2.4);
      return;
    }

    const nextState = getNextRealityState(this.realityState, this.region.allowStateC);
    const bodyH = this.mode === 'crouch' ? 20 : 34;
    const validation = validateResonanceShift(
      this.px,
      this.py,
      nextState,
      this.platforms.map((p) => p.def),
      this.resonanceCharge,
      RESONANCE_SHIFT_COST,
      7,
      bodyH
    );

    if (!validation.allowed) {
      this.deps.audio.playSfx('hurt', 0.1, 0.35);
      if (validation.reason === 'no_charge') {
        this.deps.ui.showToast('Low Resonance Charge — step near an Anchor or Boat to recharge!', 2.2);
      } else {
        this.deps.ui.showToast('Shift blocked — solid geometry occupies your position!', 2.0);
      }
      return;
    }

    // Commit transactional shift
    this.resonanceCharge = Math.max(0, this.resonanceCharge - RESONANCE_SHIFT_COST);
    this.py = validation.adjustedY;
    this.realityState = nextState;
    this.resonanceWaveRadius = 8;
    this.resonanceWaveX = this.px;
    this.resonanceWaveY = this.py - 18;
    this.syncPlatformVisibility();
    this.deps.audio.playResonanceChord(nextState);

    const stateLabel =
      nextState === 'A'
        ? 'Present Tide'
        : nextState === 'B'
        ? 'Remembered Era'
        : 'Older Creation';
    this.deps.ui.setRegionMode(true, this.realityState, this.region.allowStateC, this.regionId === 'refuge');
    this.deps.ui.showToast(`Resonance: ${stateLabel}`, 2.1);
  }

  private safePuzzleReset(): void {
    this.realityState = 'A';
    this.px = this.region.spawnX;
    this.py = this.region.spawnY;
    this.vx = 0;
    this.vy = 0;
    this.mode = 'ground';
    this.resonanceCharge = 100;
    this.syncPlatformVisibility();
    this.deps.ui.setRegionMode(true, this.realityState, this.region.allowStateC, this.regionId === 'refuge');
    this.deps.ui.showToast('Safe Reset: Returned to region entrance (Present Tide)', 2.2);
  }

  private syncPlatformVisibility(): void {
    for (const p of this.platforms) {
      const active = !p.def.states || p.def.states.includes(this.realityState);
      p.rect.setVisible(active);
      p.trim.setVisible(active);
      p.archDecor.setVisible(active);
    }
    for (const node of this.region.nodes) {
      const sp = this.nodeSprites.get(node.id);
      if (!sp) continue;
      const done = this.completedNodes.has(node.id) && node.kind !== 'leaf';
      const active = !node.states || node.states.includes(this.realityState);
      sp.setVisible(!done && active);
    }

    this.climbGraphics.clear();
    for (const c of this.region.climbables) {
      const active = c.shared || !c.states || c.states.includes(this.realityState);
      if (!active) continue;
      if (c.kind === 'ladder') {
        this.climbGraphics.lineStyle(2, 0x6e4228, 1);
        this.climbGraphics.beginPath();
        this.climbGraphics.moveTo(c.x - 6, c.topY);
        this.climbGraphics.lineTo(c.x - 6, c.bottomY);
        this.climbGraphics.moveTo(c.x + 6, c.topY);
        this.climbGraphics.lineTo(c.x + 6, c.bottomY);
        this.climbGraphics.strokePath();
        this.climbGraphics.lineStyle(2, 0xc89a64, 1);
        for (let y = c.topY + 8; y < c.bottomY - 4; y += 11) {
          this.climbGraphics.beginPath();
          this.climbGraphics.moveTo(c.x - 6, y);
          this.climbGraphics.lineTo(c.x + 6, y);
          this.climbGraphics.strokePath();
        }
      } else {
        this.climbGraphics.fillStyle(c.shared ? 0xffe08a : 0xd89b5c, 1);
        this.climbGraphics.fillCircle(c.x, c.topY, 3);
        this.climbGraphics.lineStyle(2, c.shared ? 0xe8c77b : 0xc9a36a, 1);
        this.climbGraphics.beginPath();
        this.climbGraphics.moveTo(c.x, c.topY);
        this.climbGraphics.lineTo(c.x, c.bottomY);
        this.climbGraphics.strokePath();
      }
    }
  }

  private startSpearAttack(heavy: boolean): void {
    const save = this.deps.getSave();
    const spec = WEAPON_SPECS[save.activeWeapon || getBestWeaponTier(save.equipment)];
    this.attackHeavy = heavy;
    this.combat.hitCreatureIdsThisSwing.clear();
    if (heavy) {
      this.combat.attackKind = this.mode === 'swim' ? 'underwater_jab' : 'heavy';
      this.combat.phase = 'anticipation';
      this.combat.phaseTimer = 0.11;
      this.attackTimer = spec.heavyDuration;
      this.deps.audio.playWeaponSfx(spec.canTether ? 'tether' : 'heavy');
      if (spec.canTether) {
        this.tryTetherCast(save);
      }
    } else {
      const nextStep: 0 | 1 = this.combat.comboStep === 0 ? 1 : 0;
      this.combat.comboStep = nextStep;
      this.combat.attackKind = this.mode === 'swim' ? 'underwater_jab' : nextStep === 1 ? 'sweep' : 'thrust';
      this.combat.phase = 'anticipation';
      this.combat.phaseTimer = 0.055;
      this.attackTimer = spec.thrustDuration;
      this.deps.audio.playWeaponSfx(this.combat.attackKind === 'sweep' ? 'sweep' : 'thrust');
    }
  }

  private tryTetherCast(save: SaveData): void {
    const range = 96;
    const tx = this.px + this.facing * range;
    const ty = this.py - 18;
    // Tether pulls nearby optional node or stuns Echo Eater / Sentinel cleanly from range!
    for (const c of this.creatures) {
      if (!c.alive || (c.def.states && !c.def.states.includes(this.realityState))) continue;
      if (Math.sign(c.x - this.px || this.facing) === this.facing && Phaser.Math.Distance.Between(this.px, ty, c.x, c.y - 16) <= range) {
        this.tetherFxTimer = 0.24;
        this.tetherTargetX = c.x;
        this.tetherTargetY = c.y - 16;
        c.stunTimer = Math.max(c.stunTimer, 1.3);
        c.exposedTimer = 1.6;
        c.vx = -this.facing * 65;
        this.spawnSpark(c.x, c.y - 16, 0xffe29c, 8);
        return;
      }
    }
    this.tetherFxTimer = 0.16;
    this.tetherTargetX = tx;
    this.tetherTargetY = ty;
    void save;
  }

  private stepCombatPhases(dt: number): void {
    if (this.combat.phase === 'idle') return;
    this.combat.phaseTimer -= dt;
    if (this.combat.phase === 'anticipation' && this.combat.phaseTimer <= 0) {
      this.combat.phase = 'active';
      this.combat.phaseTimer = this.attackHeavy ? 0.16 : 0.11;
    } else if (this.combat.phase === 'active') {
      this.evaluateWeaponSegmentHits();
      if (this.combat.phaseTimer <= 0) {
        this.combat.phase = 'recovery';
        this.combat.phaseTimer = this.attackHeavy ? 0.15 : 0.1;
      }
    } else if (this.combat.phase === 'recovery' && this.combat.phaseTimer <= 0) {
      this.combat.phase = 'idle';
      this.combat.phaseTimer = 0;
    }
  }

  private evaluateWeaponSegmentHits(): void {
    const save = this.deps.getSave();
    const spec = WEAPON_SPECS[save.activeWeapon || getBestWeaponTier(save.equipment)];
    const pose = computeAttachedWeaponPose(this.px, this.py, this.facing, this.mode, this.vx, this.timeAcc, this.combat);
    const seg = getActiveWeaponSegment(pose, spec);
    const dmg = this.attackHeavy ? spec.heavyDamage : spec.lightDamage;

    for (const c of this.creatures) {
      if (!c.alive || !c.sprite || this.combat.hitCreatureIdsThisSwing.has(c.def.id)) continue;
      if (c.def.states && !c.def.states.includes(this.realityState)) continue;
      const hurtRadius = c.def.isBoss ? 24 : 18;
      const dist = pointToSegmentDistance(c.x, c.y - 16, seg.ax, seg.ay, seg.bx, seg.by);
      if (dist <= hurtRadius) {
        this.combat.hitCreatureIdsThisSwing.add(c.def.id);
        if (isAttackBlockedByArmor(c, this.facing, this.attackHeavy, spec.canDisruptResonant, this.realityState)) {
          this.deps.audio.playWeaponSfx('clash');
          this.spawnSpark((c.x + this.px) * 0.5, c.y - 18, 0x9cb4c8, 6);
          const msg =
            c.def.kind === 'shell_sentinel'
              ? 'Front carapace armored! Dodge past and strike its back after a lunge, or use Heavy [Shift+Click / K].'
              : 'Meridian Sentinel is armored in Present Tide! Shift to Remembered Era [Q], release Seals, or strike Heavy.';
          this.deps.ui.showToast(msg, 2.3);
          continue;
        }
        c.hp -= dmg;
        c.stunTimer = this.attackHeavy ? 1.05 : 0.5;
        c.vx = this.facing * (this.attackHeavy ? 105 : 68);
        if (this.attackHeavy || spec.canDisruptResonant) this.hitStopTimer = 0.045;
        this.deps.audio.playSfx('hurt', 0.08, 0.72);
        this.spawnSpark(c.x, c.y - 18, 0xffd388, 9);
        if (c.hp <= 0) {
          c.alive = false;
          c.sprite.setVisible(false);
          this.deps.ui.showToast(c.def.isBoss ? `${c.def.bossName} deactivated!` : 'Creature dispersed.', 2.6);
          if (c.def.isBoss) this.checkRegionCompletion();
        }
      }
    }
  }

  private checkLocationNarratives(): void {
    const save = this.deps.getSave();
    for (const trig of REGION_NARRATIVE_TRIGGERS) {
      if (trig.regionId !== this.regionId) continue;
      if (this.px < trig.minX || this.px > trig.maxX) continue;
      if (save.seenNarrativeEvents.includes(trig.id)) continue;
      save.seenNarrativeEvents.push(trig.id);
      this.deps.onSaveProgress(save);
      if (trig.mode === 'cinematic_beat') {
        this.director.start({
          id: trig.id,
          skippable: true,
          lockPlayerInput: false,
          beats: [
            {
              durationSec: 3.5,
              cameraFocusX: trig.focusX,
              letterbox: true,
              dialogue: trig.lines,
            },
          ],
        });
      } else if (trig.ambientText) {
        const speaker = trig.ambientSpeaker ?? 'Ila';
        this.deps.ui.showAmbientCaption(speaker, trig.ambientText, 4.8);
        this.deps.voice?.playLine({ id: trig.id, speaker, text: trig.ambientText });
      }
    }
  }

  private triggerLanternFlare(): void {
    const save = this.deps.getSave();
    this.flareTimer = 1.6;
    this.deps.audio.playSfx('flare', 0.05, 0.85);
    const radius = 120 + (save.lanternLevel - 1) * 45;

    for (const c of this.creatures) {
      if (!c.alive) continue;
      if (Phaser.Math.Distance.Between(this.px, this.py - 18, c.x, c.y - 16) <= radius) {
        if (c.def.kind === 'reef_stalker' || c.def.kind === 'echo_eater' || c.def.kind === 'forgotten_guardian') {
          c.stunTimer = 2.8;
          c.vx = Math.sign(c.x - this.px || 1) * 90;
          this.spawnSpark(c.x, c.y - 16, 0x9cf4ff, 10);
        }
      }
    }
  }

  private isSubmerged(): boolean {
    return this.py - 28 > this.currentWaterY;
  }

  private updatePlayer(dt: number, input: PolledInput): void {
    if (this.mode === 'boat') {
      this.px = this.boatX - 4;
      this.py = this.boatY - 8;
      this.vx = this.boatVx;
      this.vy = 0;
      this.hp = Math.min(this.maxHp, this.hp + dt * 14);
      this.player.setPosition(Math.round(this.px), Math.round(this.py)).setFlipX(this.facing < 0);
      this.player.setAngle(this.boatSprite.angle);
      this.player.setScale(ILA_SCALE, ILA_SCALE * 0.86);
      this.player.setDepth(10.5);
      this.player.stop();
      this.player.setTexture('ila_idle');
      return;
    }
    this.player.setDepth(10);
    this.squashX = Phaser.Math.Linear(this.squashX, 1, Math.min(1, dt * 14));
    this.squashY = Phaser.Math.Linear(this.squashY, 1, Math.min(1, dt * 14));

    if (input.moveX !== 0 && this.mode !== 'swing') this.facing = input.moveX;

    const save = this.deps.getSave();
    const mods = getDifficultyModifiers(save.settings.difficulty, save.settings.simplifiedTiming);
    const isSprinting =
      !this.quietFinaleActive &&
      input.sprint &&
      moveAbs(input.moveX) > 0 &&
      (this.mode === 'ground' || this.mode === 'swim') &&
      this.stamina > 0.05;
    this.stamina = isSprinting ? Math.max(0, this.stamina - dt * 0.24) : Math.min(1, this.stamina + dt * 0.45);

    const inWater = this.mode === 'swim' ? this.py > this.currentWaterY + 6 : this.py > this.currentWaterY + 14;
    if (inWater && !this.wasInWater) {
      this.deps.audio.playSfx('splash', 0.1, 0.75);
      if (this.mode !== 'climb' && this.mode !== 'swing') {
        this.mode = 'swim';
        this.vy *= 0.35;
      }
    } else if (!inWater && this.wasInWater && this.mode === 'swim') {
      this.mode = 'air';
    }
    this.wasInWater = inWater;

    // Air Pocket check
    const inAirPocket = this.region.airPockets.some(
      (ap) => Phaser.Math.Distance.Between(this.px, this.py - 18, ap.x, ap.y) <= ap.radius
    );

    // Breath management (Air Vessel doubles capacity; Air Pockets refill breath!)
    if (this.mode === 'swim' && this.isSubmerged() && !inAirPocket) {
      const hasAirVessel = save.equipment.includes('air_vessel');
      const baseDrain = save.settings.extendedBreath ? 0.032 : 0.068;
      const drain = hasAirVessel ? baseDrain * 0.5 : baseDrain;
      this.breath = Math.max(0, this.breath - dt * drain);
      if (this.breath < 0.33 && !this.breathWarned15) {
        this.breathWarned15 = true;
        this.deps.ui.showToast('Breath low — find an Air Pocket or surface!', 2.0);
      }
      if (this.breath < 0.12 && !this.breathWarned5) {
        this.breathWarned5 = true;
        this.deps.audio.playSfx('bubble', 0.1, 0.6);
      }
      if (this.breath <= 0) {
        // Recover cleanly to last safe checkpoint or surface rather than softlocking
        this.breath = 1;
        this.breathWarned15 = false;
        this.breathWarned5 = false;
        this.px = this.lastSafeX;
        this.py = this.lastSafeY;
        this.vx = 0;
        this.vy = 0;
        this.mode = 'ground';
        this.deps.ui.showToast('Out of breath — recovered at last safe footing.', 2.4);
      }
    } else {
      this.breath = Math.min(1, this.breath + dt * (inAirPocket ? 1.5 : 0.7));
      if (this.breath > 0.5) {
        this.breathWarned15 = false;
        this.breathWarned5 = false;
      }
    }

    // Climbable grab
    if (this.mode !== 'climb' && this.mode !== 'swing' && this.mode !== 'ledge' && input.moveY !== 0) {
      for (const c of this.region.climbables) {
        const active = c.shared || !c.states || c.states.includes(this.realityState);
        if (!active) continue;
        if (Math.abs(this.px - c.x) <= 15 && this.py >= c.topY - 4 && this.py <= c.bottomY + 12) {
          this.mode = 'climb';
          this.activeClimbId = c.id;
          this.vx = 0;
          this.vy = 0;
          this.swingAngle = 0;
          this.swingVel = 0;
          break;
        }
      }
    }

    if (this.mode === 'ledge') {
      this.vx = 0;
      this.vy = 0;
      if (input.jumpJust || input.moveY < 0) {
        this.py -= 28;
        this.px += this.facing * 14;
        this.mode = 'ground';
        this.deps.audio.playSfx('step', 0.1, 0.65);
      } else if (input.moveY > 0) {
        this.mode = 'air';
        this.vy = 40;
      }
    } else if (this.mode === 'climb') {
      const c = this.region.climbables.find((cl) => cl.id === this.activeClimbId);
      if (!c) {
        this.mode = 'air';
      } else {
        this.px = Phaser.Math.Linear(this.px, c.x, dt * 14);
        const speedBoost = save.equipment.includes('reinforced_rope') ? 1.25 : 1;
        this.vy = input.moveY * CLIMB_SPEED * speedBoost;
        this.py += this.vy * dt;

        if (c.kind === 'rope' && c.swingable && Math.abs(input.moveX) > 0 && this.py > c.topY + 26) {
          this.mode = 'swing';
          this.swingAngle = input.moveX * 0.25;
          this.swingVel = input.moveX * 2.4;
        } else if (input.jumpJust) {
          this.mode = 'air';
          this.activeClimbId = null;
          this.vy = JUMP_VEL * 0.88;
          this.vx = input.moveX * WALK_SPEED;
          this.deps.audio.playSfx('jump', 0.1, 0.7);
        } else if (this.py <= c.topY) {
          this.py = c.topY;
          this.mode = 'ground';
          this.activeClimbId = null;
        } else if (this.py >= c.bottomY) {
          this.py = c.bottomY;
          this.mode = inWater ? 'swim' : 'ground';
          this.activeClimbId = null;
        }
      }
    } else if (this.mode === 'swing') {
      const c = this.region.climbables.find((cl) => cl.id === this.activeClimbId);
      if (!c) {
        this.mode = 'air';
      } else {
        const ropeLen = Math.max(36, Math.min(82, this.py - c.topY));
        this.swingVel += (-Math.sin(this.swingAngle) * 14 + input.moveX * 4.8) * dt;
        this.swingVel *= 0.985;
        this.swingAngle = Phaser.Math.Clamp(this.swingAngle + this.swingVel * dt, -0.85, 0.85);
        this.px = c.x + Math.sin(this.swingAngle) * ropeLen;
        this.py = c.topY + Math.cos(this.swingAngle) * ropeLen;
        if (input.moveY < 0) {
          this.mode = 'climb';
          this.px = c.x;
        } else if (input.jumpJust) {
          this.mode = 'air';
          this.activeClimbId = null;
          this.vx = this.swingVel * ropeLen * 0.95 + input.moveX * 70;
          this.vy = JUMP_VEL * 0.86;
          this.deps.audio.playSfx('jump', 0.08, 0.8);
        }
      }
    } else if (this.mode === 'swim') {
      const swimSpd = isSprinting ? SWIM_SPEED * 1.42 : SWIM_SPEED;
      let curVx = 0;
      let curVy = 0;
      for (const cur of this.region.currents) {
        if (cur.states && !cur.states.includes(this.realityState)) continue;
        if (this.px >= cur.x && this.px <= cur.x + cur.w && this.py >= cur.y && this.py <= cur.y + cur.h) {
          const hasHarpoon = save.equipment.includes('reinforced_harpoon') || save.activeWeapon === 'harpoon' || save.activeWeapon === 'resonant';
          const harpoonBrace = hasHarpoon && (input.crouchHeld || this.combat.guarding) ? 0.15 : 1;
          const vaneMitigation = (save.equipment.includes('current_vane') ? 0.55 : 1) * harpoonBrace;
          curVx += cur.vx * vaneMitigation;
          curVy += cur.vy * vaneMitigation;
        }
      }
      this.vx = Phaser.Math.Linear(this.vx, input.moveX * swimSpd + curVx, dt * 6);
      this.vy = Phaser.Math.Linear(this.vy, input.moveY * swimSpd + curVy, dt * 6);
      if (input.moveY === 0 && this.py < this.currentWaterY + 26) {
        this.vy += (this.currentWaterY + 16 - this.py) * 3.2 * dt;
      }
      if (input.jumpJust && this.py < this.currentWaterY + 38) {
        this.vy = JUMP_VEL * 0.92;
        this.mode = 'air';
        this.deps.audio.playSfx('splash', 0.12, 0.7);
      }
      this.moveAndCollide(dt);
    } else {
      const isCrouching = (this.mode === 'ground' || this.mode === 'crouch') && input.crouchHeld && !this.quietFinaleActive;
      const carrySlow = this.carryObjects.some((co) => co.carried) ? 0.82 : 1;
      const maxSpd = (this.quietFinaleActive ? WALK_SPEED * 0.75 : isCrouching ? WALK_SPEED * 0.55 : isSprinting ? RUN_SPEED : WALK_SPEED) * carrySlow;
      if (this.dodgeTimer <= 0) {
        this.vx = Phaser.Math.Linear(
          this.vx,
          input.moveX * maxSpd,
          Math.min(1, dt * (this.mode === 'ground' || this.mode === 'crouch' ? 14 : 8))
        );
        if (Math.abs(this.vx) < 2 && input.moveX === 0) this.vx = 0;
      }

      if (this.mode === 'ground' || this.mode === 'crouch') {
        this.coyoteTimer = mods.coyoteSeconds;
        this.lastSafeX = this.px;
        this.lastSafeY = this.py;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }
      this.jumpBufferTimer = input.jumpJust && !this.quietFinaleActive ? 0.14 : Math.max(0, this.jumpBufferTimer - dt);

      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        this.vy = JUMP_VEL;
        this.mode = 'air';
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.squashX = 0.84;
        this.squashY = 1.18;
        this.spawnSpark(this.px, this.py - 2, 0xe6cdb0, 4);
        this.deps.audio.playSfx('jump', 0.08, 0.8);
      }
      if (!input.jumpHeld && this.vy < -95) this.vy *= 0.86;

      this.vy = Math.min(460, this.vy + GRAVITY * dt);
      const prevMode = this.mode;
      this.moveAndCollide(dt);

      if (prevMode === 'air' && (this.mode === 'ground' || this.mode === 'crouch')) {
        this.squashX = 1.16;
        this.squashY = 0.84;
        this.spawnSpark(this.px, this.py - 2, 0xe6cdb0, 5);
        this.deps.audio.playSfx('land', 0.1, 0.65);
      }

      if (this.mode === 'ground' && isCrouching) this.mode = 'crouch';
      else if (this.mode === 'crouch' && !isCrouching) this.mode = 'ground';

      if (this.mode === 'ground' && Math.abs(this.vx) > 20) {
        this.stepTimer -= dt;
        if (this.stepTimer <= 0) {
          this.stepTimer = 0.34;
          this.deps.audio.playSfx('step', 0.14, 0.4);
        }
      }

      if (this.mode === 'air' && input.moveX !== 0) {
        this.tryLedgeGrab(input.moveX);
      }
    }

    this.px = Phaser.Math.Clamp(this.px, 16, this.region.worldWidth - 20);
    this.py = Phaser.Math.Clamp(this.py, 36, this.region.worldHeight - 10);
    this.updatePlayerSprite();
  }

  private tryLedgeGrab(dir: number): void {
    const reachX = this.px + dir * 11;
    const handY = this.py - 30;
    for (const p of this.platforms) {
      if (p.def.states && !p.def.states.includes(this.realityState)) continue;
      const edgeX = dir > 0 ? p.def.x : p.def.x + p.def.w;
      if (Math.abs(reachX - edgeX) < 9 && Math.abs(handY - p.def.y) < 11) {
        this.mode = 'ledge';
        this.vx = 0;
        this.vy = 0;
        this.px = edgeX - dir * 8;
        this.py = p.def.y + 30;
        this.deps.audio.playSfx('rope', 0.1, 0.4);
        return;
      }
    }
  }

  private moveAndCollide(dt: number): void {
    const halfW = 7;
    const bodyH = this.mode === 'crouch' ? 20 : 34;

    const nextX = this.px + this.vx * dt;
    let blockedX = false;
    for (const p of this.platforms) {
      if (p.def.oneWay) continue;
      if (p.def.states && !p.def.states.includes(this.realityState)) continue;
      if (
        nextX + halfW > p.def.x &&
        nextX - halfW < p.def.x + p.def.w &&
        this.py - 4 > p.def.y &&
        this.py - bodyH < p.def.y + p.def.h
      ) {
        blockedX = true;
        if (this.vx > 0) this.px = p.def.x - halfW;
        else if (this.vx < 0) this.px = p.def.x + p.def.w + halfW;
        this.vx = 0;
        break;
      }
    }
    if (!blockedX) this.px = nextX;

    const prevY = this.py;
    const nextY = this.py + this.vy * dt;
    let landed = false;

    for (const p of this.platforms) {
      if (p.def.states && !p.def.states.includes(this.realityState)) continue;
      if (this.px + halfW <= p.def.x || this.px - halfW >= p.def.x + p.def.w) continue;
      if (this.vy >= 0 && prevY <= p.def.y + 6 && nextY >= p.def.y) {
        this.py = p.def.y;
        this.vy = 0;
        landed = true;
        break;
      } else if (!p.def.oneWay && this.vy < 0 && prevY - bodyH >= p.def.y + p.def.h - 6 && nextY - bodyH <= p.def.y + p.def.h) {
        this.py = p.def.y + p.def.h + bodyH;
        this.vy = 0;
        break;
      }
    }

    if (!landed) {
      this.py = nextY;
      if (this.mode === 'ground' || this.mode === 'crouch') this.mode = 'air';
    } else if (this.mode !== 'swim') {
      if (this.mode !== 'crouch') this.mode = 'ground';
    }
  }

  private updatePlayerSprite(): void {
    this.player.setPosition(Math.round(this.px), Math.round(this.py)).setFlipX(this.facing < 0);
    const baseSy = this.mode === 'crouch' ? ILA_SCALE * 0.68 : ILA_SCALE;
    this.player.setScale(ILA_SCALE * this.squashX, baseSy * this.squashY);
    this.player.setAngle(this.mode === 'swing' ? -this.swingAngle * 28 : 0);
    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 14) % 2 === 0) {
      this.player.setTint(0xff9988);
    } else if (this.combat.parryFlashTimer > 0) {
      this.player.setTint(0xffe89c);
    } else {
      this.player.clearTint();
    }

    if (this.mode === 'swim') {
      this.player.setOrigin(0.5, 0.65);
      if (this.player.anims.currentAnim?.key !== 'ila_swim_anim') this.player.play('ila_swim_anim');
    } else if (this.mode === 'climb' || this.mode === 'ledge' || this.mode === 'swing') {
      this.player.setOrigin(0.5, 1);
      if (this.player.anims.currentAnim?.key !== 'ila_climb_anim') this.player.play('ila_climb_anim');
      this.player.anims.timeScale = this.mode === 'swing' || Math.abs(this.vy) > 5 ? 1.1 : 0.01;
    } else if (this.mode === 'air') {
      this.player.setOrigin(0.5, 1);
      this.player.stop();
      this.player.setTexture('ila_run', this.vy < 0 ? 4 : 9);
    } else if ((this.mode === 'ground' || this.mode === 'crouch') && Math.abs(this.vx) > 14) {
      this.player.setOrigin(0.5, 1);
      if (this.player.anims.currentAnim?.key !== 'ila_run_anim') this.player.play('ila_run_anim');
    } else {
      this.player.setOrigin(0.5, 1);
      this.player.stop();
      this.player.setTexture('ila_idle');
    }
  }

  private updateBoat(dt: number, moveX: number, toggleAnchor: boolean): void {
    const save = this.deps.getSave();
    this.boatY = this.currentWaterY + Math.sin(this.timeAcc * 2.2) * 2.5;
    if (this.mode === 'boat') {
      if (toggleAnchor) {
        this.anchored = !this.anchored;
        this.deps.audio.playSfx('rope', 0.1, 0.7);
        this.deps.ui.showToast(this.anchored ? 'Anchor dropped' : 'Anchor weighed', 1.5);
      }
      const speedBonus = 1 + (save.boatLevel - 1) * 0.25;
      const currentDrift = this.regionId === 'refuge' ? 4 : 8;
      const thrust = this.anchored ? 0 : moveX * 106 * speedBonus + currentDrift;
      this.boatVx = Phaser.Math.Linear(this.boatVx, thrust, dt * (this.anchored ? 5 : 2.4));
      this.boatX = Phaser.Math.Clamp(this.boatX + this.boatVx * dt, 35, this.region.worldWidth - 65);
      if (Math.abs(this.boatVx) > 8) this.facing = Math.sign(this.boatVx);

      if (!this.borderSailLock && !this.anchored) {
        const eastDest = this.getEastboundRegion(save);
        if (eastDest && this.boatX >= this.region.worldWidth - 95 && moveX > 0) {
          this.borderSailLock = true;
          this.deps.ui.showToast(`Setting sail east toward ${REGIONS[eastDest].shortName}...`, 2.0);
          this.deps.onSailToRegion(eastDest);
          return;
        }
        if (this.regionId !== 'refuge' && this.boatX <= 46 && moveX < 0) {
          this.borderSailLock = true;
          this.deps.ui.showToast('Sailing west toward The Floating Refuge...', 2.0);
          this.deps.onSailToRegion('refuge');
          return;
        }
      }
    } else {
      this.boatVx *= 0.9;
    }
    this.boatSprite.setPosition(Math.round(this.boatX), Math.round(this.boatY));
    this.boatSprite.setAngle(Math.sin(this.timeAcc * 1.8) * 2 + this.boatVx * 0.02);
  }

  private updateCarryObjects(): void {
    for (const co of this.carryObjects) {
      if (co.carried) {
        co.x = this.px;
        co.y = this.py - 32;
        // Soft protective core aura calms nearby Reef Stalkers while carrying!
        for (const c of this.creatures) {
          if (c.alive && c.def.kind === 'reef_stalker' && Phaser.Math.Distance.Between(co.x, co.y, c.x, c.y) < 82) {
            c.stunTimer = Math.max(c.stunTimer, 0.6);
          }
        }
      }
      const sp = this.carrySprites.get(co.id);
      if (sp) {
        const visible = !co.states || co.states.includes(this.realityState);
        sp.setVisible(visible).setPosition(Math.round(co.x), Math.round(co.y - 8));
        if (co.placed) sp.setTint(0xa8ffc0);
      }
    }
  }

  private updateRefugeNpcs(dt: number): void {
    if (this.regionId !== 'refuge') return;
    for (const npc of this.npcSprites) {
      if (npc.patrolSpan <= 0) continue;
      if (Phaser.Math.Distance.Between(this.px, this.py, npc.x, npc.y) < 56) continue; // pause when player approaches
      npc.x += npc.dir * 16 * dt;
      if (npc.x > npc.homeX + npc.patrolSpan) npc.dir = -1;
      if (npc.x < npc.homeX - npc.patrolSpan) npc.dir = 1;
      npc.sprite.setPosition(Math.round(npc.x), Math.round(npc.y)).setFlipX(npc.dir < 0);
    }
  }

  private updateCreatures(dt: number): void {
    const save = this.deps.getSave();
    const mods = getDifficultyModifiers(save.settings.difficulty, save.settings.simplifiedTiming);
    const flareRadius = 120 + (save.lanternLevel - 1) * 45;
    const flaring = this.flareTimer > 1.35;

    for (const c of this.creatures) {
      if (!c.alive) continue;
      const activeInState = !c.def.states || c.def.states.includes(this.realityState);
      if (c.sprite) c.sprite.setVisible(activeInState);
      if (!activeInState) continue;

      const outcome = stepCreatureBehavior(c, {
        dt,
        px: this.px,
        py: this.py,
        playerMode: this.mode,
        lanternFlaring: flaring,
        flareRadius,
        realityState: this.realityState,
        anchors: this.region.anchors,
        currents: this.region.currents,
        telegraphBonusSeconds: mods.telegraphBonusSeconds,
      });

      if (c.sprite) {
        if (c.stunTimer > 0) c.sprite.setTint(0x9ceeff);
        else if (c.telegraphTimer > 0) c.sprite.setTint(0xffaa66);
        else if (c.exposedTimer > 0) c.sprite.setTint(0xffe298);
        else if (c.def.kind === 'shell_sentinel') c.sprite.setTint(0x88c89a);
        else if (c.def.kind === 'echo_eater') c.sprite.setTint(0xc898ff);
        else c.sprite.clearTint();

        if (c.def.kind === 'wanderer') {
          c.sprite.setPosition(Math.round(c.x), Math.round(c.y + Math.sin(c.phase) * 5)).setFlipX(c.vx < 0);
        } else if (c.def.kind === 'lantern_migration' || c.def.kind === 'drift_swarm') {
          c.sprite.setPosition(Math.round(c.x), Math.round(c.y + Math.sin(c.phase * 1.4) * 7)).setFlipX(c.vx < 0);
        } else {
          c.sprite.setPosition(Math.round(c.x), Math.round(c.y)).setFlipX(c.vx > 0);
        }
      }

      if (outcome.hitPlayer && this.invulnTimer <= 0) {
        if (this.combat.guarding) {
          const parry = evaluateParryWindow(this.combat.guardHeldSec, save.settings.simplifiedTiming);
          if (parry === 'parry') {
            c.stunTimer = 1.65;
            c.exposedTimer = 2.1;
            c.vx = -outcome.hitDir * 110;
            this.combat.parryFlashTimer = 0.25;
            this.hitStopTimer = 0.055;
            this.invulnTimer = 0.45;
            this.deps.audio.playWeaponSfx('parry');
            this.spawnSpark((this.px + c.x) * 0.5, this.py - 18, 0xffe488, 12);
            this.deps.ui.showToast('Parried! Enemy staggered & exposed!', 1.5);
          } else {
            this.invulnTimer = 0.4;
            this.deps.audio.playWeaponSfx('clash');
          }
        } else if (this.dodgeTimer <= 0) {
          this.applyPlayerDamage(Math.round(16 * mods.damageMultiplier), outcome.hitDir);
        }
      }
    }
  }

  private updateKeeperPulse(dt: number): void {
    if (!this.region.bossEncounter?.keeperPulseHazard) return;
    if (this.sealsReleased >= this.region.bossEncounter.sealsRequired) {
      this.keeperPulseRadius = 0;
      return;
    }

    const anchorX = 1220;
    const anchorY = 232;
    this.keeperPulseTimer -= dt;
    if (this.keeperPulseTimer <= 0 && this.keeperPulseRadius === 0) {
      this.keeperPulseRadius = 10;
      this.keeperPulseTimer = 4.4;
      this.deps.audio.playSfx('resonance', 0.15, 0.5);
    }

    if (this.keeperPulseRadius > 0) {
      this.keeperPulseRadius += dt * 165;
      const dist = Phaser.Math.Distance.Between(this.px, this.py - 16, anchorX, anchorY);
      if (
        Math.abs(dist - this.keeperPulseRadius) < 10 &&
        this.mode !== 'crouch' &&
        this.dodgeTimer <= 0 &&
        this.invulnTimer <= 0 &&
        this.px > 880 &&
        this.px < 1720
      ) {
        const mods = getDifficultyModifiers(this.deps.getSave().settings.difficulty, this.deps.getSave().settings.simplifiedTiming);
        this.applyPlayerDamage(Math.round(14 * mods.damageMultiplier), Math.sign(this.px - anchorX || 1));
      }
      if (this.keeperPulseRadius > 520) {
        this.keeperPulseRadius = 0;
      }
    }
  }

  private updateChapter9Finale(dt: number): void {
    if (this.regionId !== 'last_shore') return;
    const sealsNeeded = this.region.bossEncounter?.sealsRequired ?? 3;
    if (this.sealsReleased < sealsNeeded) return;

    if (!this.quietFinaleActive && this.px >= 1800) {
      this.quietFinaleActive = true;
      this.deps.ui.setQuietFinaleMode(true);
      this.deps.ui.showInteractPrompt(null);
      this.deps.audio.playMusic('sanctuary');
    }

    if (this.quietFinaleActive && !this.endingTriggered) {
      if (this.px >= 2090) {
        this.quietFinalePauseTimer += dt;
        if (this.quietFinalePauseTimer >= 1.6) {
          this.endingTriggered = true;
          this.deps.onTriggerEndingChoice();
        }
      }
    }
  }

  private applyPlayerDamage(amount: number, knockDir: number): void {
    const save = this.deps.getSave();
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = 1.15;
    this.vx = knockDir * 135;
    this.vy = -115;
    this.deps.audio.playSfx('hurt', 0.08, 0.85);
    if (!save.settings.reducedShake) this.cameras.main.shake(180, 0.005);
    if (this.hp <= 0) {
      this.hp = this.maxHp;
      this.safePuzzleReset();
      this.deps.ui.showToast('Recovered at region checkpoint.', 2.4);
    }
  }

  private updateInteractables(interactJust: boolean): void {
    let prompt: string | null = null;
    let action: (() => void) | null = null;

    // 1. Boat board / disembark / sea-border sailing
    if (this.mode === 'boat') {
      const eastDest = this.getEastboundRegion(this.deps.getSave());
      if (eastDest && this.boatX >= this.region.worldWidth - 175) {
        prompt = `[Hold → / D] Sail East to ${REGIONS[eastDest].shortName}  •  [E] Dock & Disembark`;
      } else if (this.regionId !== 'refuge' && this.boatX <= 125) {
        prompt = '[Hold ← / A] Sail West to The Floating Refuge  •  [E] Dock & Disembark';
      } else {
        prompt = '[A / D] Sail  •  [E] Disembark  •  [S] Anchor  •  [M] Sea Chart';
      }
      action = () => {
        this.mode = 'ground';
        this.px = this.region.spawnX;
        this.py = this.region.spawnY;
        setTouchGamepadMode('play');
        this.deps.audio.playSfx('step', 0.1, 0.7);
      };
    } else if (Phaser.Math.Distance.Between(this.px, this.py, this.boatX, this.boatY) < 76) {
      const nextId = this.regionCompleted ? this.region.unlocksRegion : undefined;
      prompt =
        nextId && nextId !== 'vetravati_opening'
          ? `[E] Board Ferry to Sail East for ${REGIONS[nextId].shortName}`
          : '[E] Board Ferry Boat';
      action = () => {
        this.mode = 'boat';
        setTouchGamepadMode('boat');
        this.deps.audio.playSfx('rope', 0.1, 0.8);
      };
    }

    // 2. Carriable Objects
    if (!action && this.mode !== 'boat') {
      for (const co of this.carryObjects) {
        if (co.placed) continue;
        if (co.states && !co.states.includes(this.realityState)) continue;
        if (co.carried) {
          if (Phaser.Math.Distance.Between(this.px, this.py, co.targetX, co.targetY) < 56) {
            prompt = `[E] ${co.targetLabel}`;
            action = () => {
              co.carried = false;
              co.placed = true;
              co.x = co.targetX;
              co.y = co.targetY - 10;
              this.deps.audio.playSfx('chime', 0.05, 0.85);
              // Aligning Abyssal Relay Core powers down Warden shield & stuns Warden!
              const warden = this.creatures.find((c) => c.def.id === 'ab_boss_warden');
              if (warden && warden.alive) {
                warden.stunTimer = 6.0;
                warden.hp = Math.max(2, Math.floor(warden.hp / 2));
              }
              this.deps.ui.showToast('Relay Core energized — Archive Warden weakened!', 3.2);
            };
          } else {
            prompt = '[E] Set Down Relay Core';
            action = () => {
              co.carried = false;
              co.x = this.px;
              co.y = this.py;
            };
          }
          break;
        } else if (Phaser.Math.Distance.Between(this.px, this.py, co.x, co.y) < 46) {
          prompt = `[E] ${co.label}`;
          action = () => {
            co.carried = true;
            this.deps.audio.playSfx('rope', 0.08, 0.75);
          };
          break;
        }
      }
    }

    // 3. Water gates
    if (!action) {
      for (const g of this.region.waterGates) {
        if (this.activatedGates.has(g.id)) continue;
        if (g.states && !g.states.includes(this.realityState)) continue;
        if (Phaser.Math.Distance.Between(this.px, this.py, g.x, g.y) < 52) {
          prompt = `[E] ${g.label}`;
          action = () => {
            this.activatedGates.add(g.id);
            this.gateWaterOverride = g.newWaterY;
            this.deps.audio.playSfx('gate', 0.05, 0.9);
            this.deps.ui.showToast('Linked water basin shifted across realities!', 2.8);
          };
          break;
        }
      }
    }

    // 4. Objective / Seal / Archive / Sanctuary / Quest / Banyan Leaf nodes
    if (!action) {
      for (const node of this.region.nodes) {
        if (this.completedNodes.has(node.id) && node.kind !== 'leaf') continue;
        if (node.states && !node.states.includes(this.realityState)) continue;
        if (Phaser.Math.Distance.Between(this.px, this.py, node.x, node.y) < 54) {
          if (node.kind === 'leaf' && this.region.bossEncounter && this.sealsReleased < this.region.bossEncounter.sealsRequired) {
            prompt = `Release all ${this.region.bossEncounter.sealsRequired} Preservation Seals first (${this.sealsReleased}/${this.region.bossEncounter.sealsRequired})`;
          } else if (node.kind !== 'leaf') {
            prompt = `[E] ${node.label}`;
            action = () => this.activateObjectiveNode(node);
          }
          break;
        }
      }
    }

    // 5. Resonance Anchors
    if (!action) {
      for (const a of this.region.anchors) {
        if (Phaser.Math.Distance.Between(this.px, this.py, a.x, a.y) < 48) {
          prompt = `[E / Q] Shift Resonance (${a.label})  •  Hold [V] Preview`;
          action = () => this.tryShiftReality();
          break;
        }
      }
    }

    // 6. NPCs
    if (!action && this.mode !== 'boat') {
      for (const npc of this.npcSprites) {
        if (Phaser.Math.Distance.Between(this.px, this.py, npc.x, npc.y) < 48) {
          prompt = `[E] Speak to ${npc.name}`;
          action = () => this.startDialogue(npc.dialogue);
          break;
        }
      }
    }

    // 7. Contextual combat guidance when a hostile creature is close
    if (!prompt && this.mode !== 'boat') {
      const nearbyHostile = this.creatures.find(
        (c) =>
          c.alive &&
          (!c.def.states || c.def.states.includes(this.realityState)) &&
          (c.def.kind === 'reef_stalker' ||
            c.def.kind === 'echo_eater' ||
            c.def.kind === 'shell_sentinel' ||
            c.def.kind === 'forgotten_guardian') &&
          Phaser.Math.Distance.Between(this.px, this.py - 18, c.x, c.y - 14) < 185
      );
      if (nearbyHostile) {
        prompt = 'Threat Nearby — [Left-Click / J] Spear • [Shift+Click / K] Heavy • [Right-Click / L] Dodge • [F] Flare';
      }
    }

    this.deps.ui.showInteractPrompt(prompt);
    if (interactJust && action) action();
  }

  private getEastboundRegion(save: SaveData): Exclude<RegionId, 'vetravati_opening'> | null {
    if (this.regionId === 'refuge') {
      const nextUnfinished = WORLD_CHART_ORDER.find(
        (id) => id !== 'refuge' && save.unlockedRegions.includes(id) && !save.completedRegions.includes(id)
      );
      if (nextUnfinished && nextUnfinished !== 'refuge') return nextUnfinished;
      const furthestUnlocked = [...WORLD_CHART_ORDER].reverse().find(
        (id) => id !== 'refuge' && save.unlockedRegions.includes(id)
      );
      return furthestUnlocked && furthestUnlocked !== 'refuge' ? furthestUnlocked : null;
    }
    if (
      this.regionCompleted &&
      this.region.unlocksRegion &&
      this.region.unlocksRegion !== 'vetravati_opening' &&
      save.unlockedRegions.includes(this.region.unlocksRegion)
    ) {
      return this.region.unlocksRegion;
    }
    return null;
  }

  private activateObjectiveNode(node: RegionObjectiveNode): void {
    const save = this.deps.getSave();

    this.completedNodes.add(node.id);
    this.nodeSprites.get(node.id)?.setVisible(false);
    this.deps.audio.playSfx('chime', 0.04, 0.85);

    if (node.rewardMaterials) {
      save.materials.timber += node.rewardMaterials.timber ?? 0;
      save.materials.fibre += node.rewardMaterials.fibre ?? 0;
      save.materials.metal += node.rewardMaterials.metal ?? 0;
      save.materials.resin += node.rewardMaterials.resin ?? 0;
    }
    if (node.unlockJournal && !save.journalIds.includes(node.unlockJournal)) {
      save.journalIds.push(node.unlockJournal);
    }

    if (node.kind === 'equipment' && this.regionId === 'drowned_capital') {
      if (!save.equipment.includes('survey_instrument')) {
        save.equipment.push('survey_instrument');
      }
      this.deps.ui.showToast('Survey Instrument Acquired! Press [Q] to shift Resonance.', 3.2);
    } else if (node.kind === 'instrument') {
      save.potterInstrumentFound = true;
      save.sideQuests.potter_instrument = 'active';
      this.deps.ui.showToast('Found Kashi’s Family Tanpura! Return to the Refuge.', 3.2);
    } else if (node.kind === 'nav_mark' && node.navMarkId) {
      if (!save.navMarksFound.includes(node.navMarkId)) {
        save.navMarksFound.push(node.navMarkId);
      }
      if (save.navMarksFound.length >= 3) {
        save.sideQuests.ketu_nav_marks = 'completed';
      }
      this.deps.ui.showToast(`Navigation Mark Found (${save.navMarksFound.length}/3)!`, 3.0);
    } else if (node.kind === 'stabilize') {
      save.saltArchiveStabilized = true;
      this.deps.ui.showToast('Chapter IV Archive Stabilized — check downstream!', 3.0);
    } else if (node.kind === 'ferry_rescue') {
      save.saltFerryFreed = true;
      save.sideQuests.ketu_family = 'completed';
      if (!save.rescuedSurvivors.includes('Salt Ferry Families')) {
        save.rescuedSurvivors.push('Salt Ferry Families');
      }
      this.deps.ui.showToast('Salt Ferry Freed! Nila & Ferry Families join the Refuge.', 3.6);
    } else if (node.kind === 'sanctuary') {
      save.sanctuaryRestored = true;
      this.deps.ui.showToast('Salt Kingdom Sanctuary restored — it may now endure beyond the release.', 3.6);
    } else if (node.kind === 'seal') {
      this.sealsReleased += 1;
      this.deps.audio.playSfx('resonance', 0.04, 0.9);
      this.deps.ui.showToast(
        `Preservation Seal Released (${this.sealsReleased}/${this.region.bossEncounter?.sealsRequired ?? 1})`,
        2.6
      );
      if (this.region.bossEncounter && this.sealsReleased >= this.region.bossEncounter.sealsRequired) {
        const boss = this.creatures.find((c) => c.def.id === this.region.bossEncounter?.creatureId);
        if (boss && boss.alive) {
          boss.alive = false;
          boss.sprite?.setVisible(false);
          this.deps.ui.showToast(`${this.region.bossEncounter.name} stands down peacefully!`, 3.4);
        }
      }
    }

    const hasDialogue = Boolean(node.dialogue && node.dialogue.length > 0);
    this.checkRegionCompletion(hasDialogue);
    this.deps.onSaveProgress(save);
    this.deps.ui.setLocationAndObjective(this.region.name, this.getRegionObjective());

    if (hasDialogue && node.dialogue) {
      this.startDialogue(node.dialogue);
    }
  }

  private getEasternMoorX(): number {
    const maxRightPlatformX = this.region.platforms
      .filter((p) => p.w < this.region.worldWidth - 20)
      .reduce((mx, p) => Math.max(mx, p.x + p.w), 240);
    return Phaser.Math.Clamp(maxRightPlatformX + 58, 220, this.region.worldWidth - 110);
  }

  private revealNextHorizon(): void {
    const nextId = this.region.unlocksRegion;
    if (!nextId || nextId === 'vetravati_opening') return;
    this.pendingNextHorizon = false;
    const eastX = this.getEasternMoorX();
    if (this.boatX < eastX - 40) {
      this.boatX = eastX;
      this.boatSprite.setPosition(Math.round(this.boatX), Math.round(this.boatY));
      this.spawnSpark(this.boatX, this.boatY - 12, 0xffe09c, 12);
    }
    this.deps.ui.showNextHorizonPrompt(nextId);
  }

  private checkRegionCompletion(deferPrompt = false): void {
    if (this.regionId === 'refuge' || this.regionCompleted) return;
    const requiredNodes = this.region.nodes.filter(
      (n) =>
        n.kind !== 'sanctuary' &&
        n.kind !== 'leaf' &&
        n.kind !== 'nav_mark' &&
        n.kind !== 'instrument'
    );
    const allNodesDone = requiredNodes.every((n) => this.completedNodes.has(n.id));
    const bossDefeated =
      !this.region.bossEncounter ||
      this.sealsReleased >= this.region.bossEncounter.sealsRequired ||
      !this.creatures.find((c) => c.def.id === this.region.bossEncounter?.creatureId)?.alive;

    if (!allNodesDone || !bossDefeated) return;

    this.regionCompleted = true;
    const save = this.deps.getSave();
    if (!save.completedRegions.includes(this.regionId)) save.completedRegions.push(this.regionId);
    if (this.region.unlocksRegion && !save.unlockedRegions.includes(this.region.unlocksRegion)) {
      save.unlockedRegions.push(this.region.unlocksRegion);
    }
    const spec = WEAPON_SPECS[save.activeWeapon || getBestWeaponTier(save.equipment)];
    if (this.region.unlocksEquipment && !save.equipment.includes(this.region.unlocksEquipment)) {
      save.equipment.push(this.region.unlocksEquipment);
    }
    if (this.regionId === 'salt_kingdom' && !save.equipment.includes('resonant_spearhead')) {
      save.equipment.push('resonant_spearhead');
      save.activeWeapon = getBestWeaponTier(save.equipment);
    }
    void spec;
    if (this.region.rescuesSurvivor && !save.rescuedSurvivors.includes(this.region.rescuesSurvivor)) {
      save.rescuedSurvivors.push(this.region.rescuesSurvivor);
    }
    if (this.region.completionJournalId && !save.journalIds.includes(this.region.completionJournalId)) {
      save.journalIds.push(this.region.completionJournalId);
    }
    this.deps.onSaveProgress(save);
    if (this.regionId === 'last_shore') {
      this.deps.ui.showToast('The Last Anchor is silent. Walk calmly east to the quiet horizon.', 4.5);
    } else if (this.region.unlocksRegion && this.region.unlocksRegion !== 'vetravati_opening') {
      const nextName = REGIONS[this.region.unlocksRegion].shortName;
      this.deps.ui.showToast(`Horizon Charted! Set sail for ${nextName} [Enter] or board your ferry to the east.`, 4.2);
      if (deferPrompt || this.dialogueActive) {
        this.pendingNextHorizon = true;
      } else {
        this.revealNextHorizon();
      }
    }
  }

  private getRegionObjective(): string {
    if (this.regionId === 'refuge') {
      return `Communities aboard: ${this.deps.getSave().rescuedSurvivors.join(', ')} • Board ferry [E] & sail east, or Chart [M]`;
    }
    if (this.region.bossEncounter && this.sealsReleased < this.region.bossEncounter.sealsRequired) {
      return `${this.region.bossEncounter.name}: ${this.region.bossEncounter.subtitle} (${this.sealsReleased}/${this.region.bossEncounter.sealsRequired})`;
    }
    if (this.regionId === 'last_shore') {
      return 'Walk calmly east toward the radiant Banyan Leaf at the horizon';
    }
    if (this.regionCompleted && this.region.unlocksRegion && this.region.unlocksRegion !== 'vetravati_opening') {
      return `Horizon charted — Set Sail for ${REGIONS[this.region.unlocksRegion].shortName} [Enter], or board your ferry east`;
    }
    if (this.regionCompleted) {
      return 'Horizon charted — board your ferry [E] and sail east toward the next sea';
    }
    return this.region.subtitle;
  }

  private updateCamera(dt: number): void {
    const cam = this.cameras.main;
    const focusX = this.camFocusX ?? ((this.mode === 'boat' ? this.boatX : this.px) + this.facing * 44);
    const targetX = focusX - 320;
    const targetY = this.mode === 'boat' ? this.boatY - 190 : this.py - 200;
    cam.scrollX = Phaser.Math.Clamp(Phaser.Math.Linear(cam.scrollX, targetX, dt * 4.8), 0, Math.max(0, this.region.worldWidth - 640));
    cam.scrollY = Phaser.Math.Clamp(Phaser.Math.Linear(cam.scrollY, targetY, dt * 4.8), 0, Math.max(0, this.region.worldHeight - 360));
    if (this.bgSkyTile) {
      this.bgSkyTile.tilePositionX = cam.scrollX * 0.14;
      this.bgTile.tilePositionX = cam.scrollX * 0.36;
    } else {
      this.bgTile.tilePositionX = cam.scrollX * 0.25;
    }
  }

  private updateParticles(dt: number): void {
    if (this.resonanceWaveRadius > 0) {
      this.resonanceWaveRadius += dt * 420;
      if (this.resonanceWaveRadius > 420) this.resonanceWaveRadius = 0;
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt * 1.6;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (const wp of this.weatherParticles) {
      wp.phase += dt * 1.6;
      if (this.region.weather === 'rain') {
        wp.y += wp.speed * 7 * dt;
        wp.x -= wp.speed * 2 * dt;
        if (wp.y > 360) { wp.y = -6; wp.x = Math.random() * 680; }
      } else {
        wp.x += Math.cos(wp.phase) * wp.speed * 0.4 * dt;
        wp.y -= wp.speed * 0.25 * dt;
        if (wp.y < 10) wp.y = 350;
      }
    }
  }

  private spawnSpark(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 110,
        vy: (Math.random() - 0.5) * 110,
        life: 0.7,
        color,
        size: 2,
      });
    }
  }

  private renderOverlays(): void {
    const cam = this.cameras.main;
    const save = this.deps.getSave();
    const hasVane = save.equipment.includes('current_vane');

    // 1. Resonance Preview Blueprint Outlines (only shown strongly when holding [V])
    this.previewGraphics.clear();
    const nextState = getNextRealityState(this.realityState, this.region.allowStateC);
    for (const p of this.platforms) {
      const activeNow = !p.def.states || p.def.states.includes(this.realityState);
      const activeNext = !p.def.states || p.def.states.includes(nextState);
      if (!activeNow && activeNext && this.previewActive) {
        const color = nextState === 'C' ? 0xc792ff : 0xffd27d;
        this.previewGraphics.lineStyle(1.5, color, 0.85);
        this.previewGraphics.strokeRect(p.def.x, p.def.y, p.def.w, p.def.h);
        this.previewGraphics.fillStyle(color, 0.16);
        this.previewGraphics.fillRect(p.def.x, p.def.y, p.def.w, p.def.h);
      }
    }

    // 2. Objective Nodes, Air Pockets, Carriable Objects & Pedestals
    this.nodeGraphics.clear();
    for (const ap of this.region.airPockets) {
      this.nodeGraphics.lineStyle(1.5, 0x9cf4ff, 0.65);
      this.nodeGraphics.strokeCircle(ap.x, ap.y, ap.radius);
      this.nodeGraphics.fillStyle(0x9cf4ff, 0.14);
      this.nodeGraphics.fillCircle(ap.x, ap.y, ap.radius - 2);
      const by = ap.y + ((this.timeAcc * 18) % ap.radius) - ap.radius * 0.5;
      this.nodeGraphics.fillStyle(0xe8fcff, 0.85);
      this.nodeGraphics.fillCircle(ap.x - 4, by, 2);
      this.nodeGraphics.fillCircle(ap.x + 5, by - 4, 1.5);
    }

    for (const co of this.carryObjects) {
      if (co.states && !co.states.includes(this.realityState)) continue;
      this.nodeGraphics.lineStyle(1.5, co.placed ? 0x9de8a8 : 0xffd27d, 0.85);
      this.nodeGraphics.strokeRect(co.targetX - 8, co.targetY - 14, 16, 14);
    }

    // Salt Kingdom Ch. V visual frozen brine lock & trapped Salt Ferry before rescue
    if (this.regionId === 'salt_kingdom' && !save.saltFerryFreed) {
      this.nodeGraphics.fillStyle(0xd8c8f4, 0.42);
      this.nodeGraphics.fillRect(1368, 250, 18, 178);
      this.nodeGraphics.lineStyle(1.5, 0xf2eaff, 0.85);
      this.nodeGraphics.strokeRect(1368, 250, 18, 178);
    }

    for (const node of this.region.nodes) {
      if (this.completedNodes.has(node.id) && node.kind !== 'leaf') continue;
      if (node.states && !node.states.includes(this.realityState)) continue;
      const pulse = 0.65 + 0.35 * Math.sin(this.timeAcc * 4);
      const col =
        node.kind === 'sanctuary'
          ? 0xd2a8ff
          : node.kind === 'leaf'
          ? 0xffe28a
          : node.kind === 'nav_mark' || node.kind === 'instrument'
          ? 0xffc66e
          : 0x7ef0e8;
      this.nodeGraphics.fillStyle(col, 0.18 * pulse);
      this.nodeGraphics.fillCircle(node.x, node.y - 14, 15);
    }

    // Chapter IX Quiet Contemplative Banyan Leaf & Radiant Horizon Presence
    if (this.leafSprite) {
      const leafY = (this.region.nodes.find((n) => n.kind === 'leaf')?.y ?? 268) - 42 + Math.sin(this.timeAcc * 1.8) * 4;
      this.leafSprite.y = leafY;
      if (this.leafRadianceSprite) {
        this.leafRadianceSprite.y = leafY - 4;
        this.leafRadianceSprite.setAlpha(this.quietFinaleActive ? 0.95 : 0.25);
      }
    }

    // 2b. Animated Region Set-Pieces (Astrolabes, Refuge Hearth & Banyan Saplings, Last Shore Anchors)
    if (this.regionId === 'sunken_observatory') {
      // Rotating Celestial Astrolabe Rings turning physically with time & reality shift
      const dir = this.realityState === 'B' ? -1 : 1;
      for (const [ax, ay, rad] of [[960, 142, 62], [1360, 148, 72]] as const) {
        const a1 = this.timeAcc * 0.45 * dir;
        const a2 = -this.timeAcc * 0.72 * dir;
        this.nodeGraphics.lineStyle(2, this.realityState === 'B' ? 0xffe29c : 0x7fd8df, 0.55);
        this.nodeGraphics.strokeCircle(ax, ay, rad);
        this.nodeGraphics.strokeCircle(ax, ay, rad * 0.68);
        this.nodeGraphics.lineStyle(1.5, 0xe8b86b, 0.72);
        this.nodeGraphics.beginPath();
        this.nodeGraphics.moveTo(ax + Math.cos(a1) * rad, ay + Math.sin(a1) * rad);
        this.nodeGraphics.lineTo(ax - Math.cos(a1) * rad, ay - Math.sin(a1) * rad);
        this.nodeGraphics.moveTo(ax + Math.cos(a2) * rad * 0.68, ay + Math.sin(a2) * rad * 0.68);
        this.nodeGraphics.lineTo(ax - Math.cos(a2) * rad * 0.68, ay - Math.sin(a2) * rad * 0.68);
        this.nodeGraphics.strokePath();
        this.nodeGraphics.fillStyle(0xffe6a8, 0.85);
        this.nodeGraphics.fillCircle(ax, ay, 4);
      }
    } else if (this.regionId === 'refuge') {
      // Living hearth smoke & swaying deck chimes on The Floating Refuge
      const smokeShift = Math.sin(this.timeAcc * 2.2) * 5;
      this.nodeGraphics.fillStyle(0xe8d4be, 0.24);
      for (let i = 0; i < 3; i++) {
        const sy = 258 - ((this.timeAcc * 14 + i * 11) % 34);
        this.nodeGraphics.fillCircle(518 + smokeShift * (i * 0.4), sy, 3 + i);
      }
      if (save.rescuedSurvivors.includes('Vetravati Artisans')) {
        // Turning clay vessel on Kashi's Refuge wheel
        const potW = 6 + Math.sin(this.timeAcc * 8) * 1;
        this.nodeGraphics.fillStyle(0xc86b3e, 1);
        this.nodeGraphics.fillRect(Math.round(502 - potW / 2), 278, Math.round(potW), 8);
      }
    } else if (this.regionId === 'last_shore' && this.region.bossEncounter) {
      // Keeper's preservation tethers connecting intact seals — visibly dissolving as seals open!
      const intactCount = Math.max(0, this.region.bossEncounter.sealsRequired - this.sealsReleased);
      for (let i = 0; i < intactCount; i++) {
        const tx = 1040 + i * 240;
        const sway = Math.sin(this.timeAcc * 3 + i) * 6;
        this.nodeGraphics.lineStyle(1.5, 0xd8a8ff, 0.55);
        this.nodeGraphics.beginPath();
        this.nodeGraphics.moveTo(1220, 232);
        this.nodeGraphics.lineTo(tx + sway, 175);
        this.nodeGraphics.lineTo(tx, 265);
        this.nodeGraphics.strokePath();
      }
    }

    // 3. Water Surface, Reflections, Caustics & Underwater Stars
    this.waterGraphics.clear();
    const x1 = cam.scrollX - 16;
    const x2 = cam.scrollX + 656;
    const showUnderwaterStars =
      this.regionId === 'sunken_observatory' ||
      this.regionId === 'salt_kingdom' ||
      this.regionId === 'abyssal_archive' ||
      this.regionId === 'last_shore';
    const refTargets = [
      { x: this.boatX - 24, w: 48, color: 0xffd284, alpha: 0.24 },
      ...this.region.npcs
        .filter((n) => !n.requiresSurvivor || save.rescuedSurvivors.includes(n.requiresSurvivor))
        .map((n) => ({ x: n.x - 10, w: 20, color: 0xffe4b8, alpha: 0.16 })),
    ];
    drawReflectiveWater(
      this.waterGraphics,
      x1,
      x2,
      this.currentWaterY,
      this.region.worldHeight,
      this.region.waterColor,
      this.region.crestColor,
      this.timeAcc * 2.4,
      2.5,
      {
        underwaterStars: showUnderwaterStars,
        starIntensity: this.regionId === 'last_shore' ? 1 : 0.72,
        reflectionTargets: refTargets,
      }
    );

    // Current Volume directional streams
    for (const cur of this.region.currents) {
      if (cur.states && !cur.states.includes(this.realityState)) continue;
      this.waterGraphics.lineStyle(1.5, hasVane ? 0xffd27d : 0x9cf0f8, hasVane ? 0.8 : 0.4);
      for (let i = 0; i < 6; i++) {
        const frac = ((this.timeAcc * (Math.abs(cur.vx) * 0.015) + i / 6) % 1);
        const sx = cur.vx >= 0 ? cur.x + frac * cur.w : cur.x + (1 - frac) * cur.w;
        const sy = cur.y + 18 + (i % 3) * (cur.h * 0.28);
        this.waterGraphics.beginPath();
        this.waterGraphics.moveTo(sx, sy);
        this.waterGraphics.lineTo(sx + Math.sign(cur.vx) * 14, sy);
        this.waterGraphics.strokePath();
      }
    }

    // 4. FX: Swinging rope, Boss Telegraphs, Keeper Pulse Ring, Resonance Wave, Particles
    this.fxGraphics.clear();
    if (this.mode === 'swing') {
      const c = this.region.climbables.find((cl) => cl.id === this.activeClimbId);
      if (c) {
        this.fxGraphics.lineStyle(2, 0xd8b276, 1);
        this.fxGraphics.beginPath();
        this.fxGraphics.moveTo(c.x, c.topY);
        this.fxGraphics.lineTo(this.px, this.py - 22);
        this.fxGraphics.strokePath();
      }
    }
    for (const c of this.creatures) {
      if (!c.alive) continue;
      if (c.def.states && !c.def.states.includes(this.realityState)) continue;
      const isHostile =
        c.def.kind === 'reef_stalker' ||
        c.def.kind === 'echo_eater' ||
        c.def.kind === 'shell_sentinel' ||
        c.def.kind === 'forgotten_guardian';
      if (isHostile && (c.hp < c.maxHp || c.def.isBoss || c.telegraphTimer > 0)) {
        const pipCount = Math.min(8, Math.max(1, c.maxHp));
        const pipW = 4;
        const barW = pipCount * (pipW + 1) - 1;
        const bx = Math.round(c.x - barW / 2);
        const by = Math.round(c.y - 42);
        this.fxGraphics.fillStyle(0x100e18, 0.85);
        this.fxGraphics.fillRect(bx - 2, by - 2, barW + 4, 6);
        const filled = Math.ceil((c.hp / Math.max(1, c.maxHp)) * pipCount);
        for (let i = 0; i < pipCount; i++) {
          this.fxGraphics.fillStyle(i < filled ? 0xe86858 : 0x45353c, 1);
          this.fxGraphics.fillRect(bx + i * (pipW + 1), by, pipW, 2);
        }
      }
      if (c.telegraphTimer > 0) {
        this.fxGraphics.lineStyle(2, 0xff9854, 0.85);
        this.fxGraphics.strokeCircle(c.x, c.y - 18, 26);
        this.fxGraphics.fillStyle(0xffdf7a, 0.95);
        this.fxGraphics.fillRect(Math.round(c.x) - 1, Math.round(c.y) - 58, 3, 7);
        this.fxGraphics.fillRect(Math.round(c.x) - 1, Math.round(c.y) - 49, 3, 2);
      }
    }

    // Keeper's Anchor Pulse Ring in Chapter VIII
    if (this.keeperPulseRadius > 0) {
      this.fxGraphics.lineStyle(2.5, 0xe8b4ff, 0.85);
      this.fxGraphics.strokeCircle(1220, 232, this.keeperPulseRadius);
    }

    if (this.dodgeTimer > 0) {
      this.fxGraphics.lineStyle(2, 0x8de4ee, 0.75);
      this.fxGraphics.strokeCircle(this.px, this.py - 18, 18);
    }

    if (this.resonanceWaveRadius > 0 && !save.settings.reducedFlash) {
      const col = this.realityState === 'C' ? 0xc792ff : this.realityState === 'B' ? 0xffd27d : 0x7fd8df;
      this.fxGraphics.lineStyle(2.5, col, Math.max(0, 1 - this.resonanceWaveRadius / 420));
      this.fxGraphics.strokeCircle(this.resonanceWaveX, this.resonanceWaveY, this.resonanceWaveRadius);
    }

    for (const p of this.particles) {
      this.fxGraphics.fillStyle(p.color, Math.max(0, p.life));
      this.fxGraphics.fillRect(p.x, p.y, p.size, p.size);
    }

    // Physical Attached Weapon Rendering (Ila's Spear/Harpoon always attached cleanly to grip or slung on back)
    this.weaponGraphics.clear();
    if (this.mode !== 'boat') {
      const spec = WEAPON_SPECS[save.activeWeapon || getBestWeaponTier(save.equipment)];
      const pose = computeAttachedWeaponPose(this.px, this.py, this.facing, this.mode, this.vx, this.timeAcc, this.combat);
      const backLen = 9;
      const reach = spec.lengthPx + pose.extendPx;
      const sx = pose.gripX - Math.cos(pose.angleRad) * backLen;
      const sy = pose.gripY - Math.sin(pose.angleRad) * backLen;
      const tx = pose.gripX + Math.cos(pose.angleRad) * reach;
      const ty = pose.gripY + Math.sin(pose.angleRad) * reach;
      this.weaponGraphics.lineStyle(2.5, spec.shaftColor, 1);
      this.weaponGraphics.beginPath();
      this.weaponGraphics.moveTo(sx, sy);
      this.weaponGraphics.lineTo(tx, ty);
      this.weaponGraphics.strokePath();
      // Ferrule & Spearhead
      const tipBaseX = pose.gripX + Math.cos(pose.angleRad) * (reach - 6);
      const tipBaseY = pose.gripY + Math.sin(pose.angleRad) * (reach - 6);
      this.weaponGraphics.lineStyle(3, spec.headColor, 1);
      this.weaponGraphics.beginPath();
      this.weaponGraphics.moveTo(tipBaseX, tipBaseY);
      this.weaponGraphics.lineTo(tx + Math.cos(pose.angleRad) * 4, ty + Math.sin(pose.angleRad) * 4);
      this.weaponGraphics.strokePath();
      if (spec.id === 'resonant') {
        this.weaponGraphics.lineStyle(1.5, spec.trimColor, 0.9);
        this.weaponGraphics.strokeCircle(tx, ty, 3);
      } else if (spec.id === 'tethered') {
        this.weaponGraphics.fillStyle(spec.trimColor, 1);
        this.weaponGraphics.fillCircle(tipBaseX, tipBaseY, 2);
      }
      if (this.tetherFxTimer > 0) {
        this.weaponGraphics.lineStyle(1.5, 0xf4c874, Math.min(1, this.tetherFxTimer * 5));
        this.weaponGraphics.beginPath();
        this.weaponGraphics.moveTo(tx, ty);
        this.weaponGraphics.lineTo(this.tetherTargetX, this.tetherTargetY);
        this.weaponGraphics.strokePath();
      }
      if (this.combat.guarding) {
        this.weaponGraphics.lineStyle(2, 0xffe29c, 0.78);
        this.weaponGraphics.strokeCircle(this.px + this.facing * 8, this.py - 18, 13);
      }
    }

    // 5. Screen-space lighting & weather motes
    this.lightGraphics.clear();
    if (this.realityState === 'B') {
      this.lightGraphics.fillStyle(0xd99b44, 0.08);
      this.lightGraphics.fillRect(0, 0, 640, 360);
    } else if (this.realityState === 'C') {
      this.lightGraphics.fillStyle(0x7c52b8, 0.11);
      this.lightGraphics.fillRect(0, 0, 640, 360);
    }

    if (this.quietFinaleActive) {
      this.lightGraphics.fillStyle(0xffe0a6, 0.1);
      this.lightGraphics.fillRect(0, 0, 640, 360);
    }

    const moteCol =
      this.region.weather === 'abyss'
        ? 0x72f2eb
        : this.region.weather === 'cosmic'
        ? 0xffe6aa
        : 0xe6f2dc;
    this.lightGraphics.fillStyle(moteCol, 0.35);
    for (const wp of this.weatherParticles) {
      this.lightGraphics.fillRect(wp.x, wp.y, 1.5, 1.5);
    }

    const pxScr = this.px - cam.scrollX;
    const pyScr = this.py - 18 - cam.scrollY;
    if (this.region.weather === 'abyss' || this.flareTimer > 0) {
      const radius = this.flareTimer > 0 ? 115 + (save.lanternLevel - 1) * 35 : 62 + (save.lanternLevel - 1) * 18;
      const glowAlpha = this.flareTimer > 0 ? 0.28 : 0.16;
      this.lightGraphics.fillStyle(0xffe09c, glowAlpha);
      this.lightGraphics.fillCircle(pxScr, pyScr, radius);
    }
  }

  private updateWindowHandle(): void {
    const save = this.deps.getSave();
    const tide = getTideState(this.timeAcc, this.region.tidalAmplitude);
    if (window.game) {
      window.game.state = {
        screen: this.isPaused ? 'paused' : this.endingTriggered ? 'ending' : 'playing',
        score: save.completedRegions.length * 250 + save.rescuedSurvivors.length * 100,
        lives: 3,
        hp: this.hp,
        maxHp: this.maxHp,
        region: this.regionId,
        realityState: this.realityState,
        tidePhase: tide.phase,
        resonanceCharge: Math.round(this.resonanceCharge),
        phase: save.phase,
        playerMode: this.mode,
        player: {
          x: Math.round(this.px),
          y: Math.round(this.py),
          vx: Math.round(this.vx),
          vy: Math.round(this.vy),
          breath: Math.round(this.breath * 100) / 100,
        },
        waterLevel: Math.round(this.currentWaterY),
        tasksCompleted: save.completedRegions.length,
      };
    }
  }
}

function moveAbs(n: number): number {
  return n < 0 ? -n : n;
}
