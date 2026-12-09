import Phaser from 'phaser';
import type { AudioManager } from '../audio';
import type { UIController } from '../ui';
import type { AccessibilitySettings, ChapterPhase, DialogueLine, PlayerMode, SaveData } from '../types';
import {
  CLOTH_BANNERS,
  CLIMBABLES,
  DELUGE_WATER_Y,
  INTERACTABLES,
  NORMAL_WATER_Y,
  NPCS,
  PLATFORMS,
  WATER_ZONES,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type PlatformDef,
} from '../levelData';
import { setTouchGamepadMode } from '../platform';
import { InputTracker, type PolledInput } from '../input';
import { getDifficultyModifiers } from '../gameRules';
import { ensurePixelArtTextures } from '../artRenderer';
import {
  drawGroundedArchitecture,
  drawIlaHomeInterior,
  drawReflectiveWater,
  drawWaterWheel,
  ensureWorldTileTextures,
} from '../worldArt';
import type { VoiceManager } from '../voiceSystem';
import { voicedLine } from '../voiceScript';
import { REGION_NARRATIVE_TRIGGERS } from '../narrativeEvents';

const ILA_SCALE = 0.155; // ~38px tall in 640x360 pixel-art world
const NPC_SCALE = 0.16;
const GRAVITY = 720;
const WALK_SPEED = 102;
const RUN_SPEED = 154;
const JUMP_VEL = -278;
const SWIM_SPEED = 92;
const CLIMB_SPEED = 78;

interface RuntimePlatform {
  def: PlatformDef;
  rect: Phaser.GameObjects.TileSprite | Phaser.GameObjects.Rectangle;
  trim: Phaser.GameObjects.Rectangle;
  collapsed: boolean;
  shaking: boolean;
  shakeTimer: number;
}

interface BirdEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  wingPhase: number;
  perched: boolean;
}

interface StarDot {
  x: number;
  y: number;
  size: number;
  extinguishAt: number; // 0..1 darkening progress
  twinklePhase: number;
}

export interface VetravatiSceneDeps {
  audio: AudioManager;
  ui: UIController;
  voice?: VoiceManager;
  save: SaveData;
  onSaveProgress: (save: SaveData) => void;
  onScreenChange: (screen: 'title' | 'playing' | 'paused' | 'reveal') => void;
  onSceneReady?: () => void;
}

export class VetravatiScene extends Phaser.Scene {
  private deps!: VetravatiSceneDeps;

  // World visual layers
  private skyBg!: Phaser.GameObjects.TileSprite;
  private midBg!: Phaser.GameObjects.TileSprite;
  private atmosGraphics!: Phaser.GameObjects.Graphics;
  private waterGraphics!: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private lightGraphics!: Phaser.GameObjects.Graphics;

  // Entities
  private platforms: RuntimePlatform[] = [];
  private climbGraphics!: Phaser.GameObjects.Graphics;
  private npcs = new Map<string, { sprite: Phaser.GameObjects.Sprite; x: number; y: number }>();
  private waterGateSprite!: Phaser.GameObjects.Sprite;
  private dialSprite!: Phaser.GameObjects.Sprite;
  private boatSprite!: Phaser.GameObjects.Sprite;
  private spearSprite!: Phaser.GameObjects.Sprite;
  private repairedRopeVisual!: Phaser.GameObjects.Graphics;

  // Player state
  private player!: Phaser.GameObjects.Sprite;
  private px = 110;
  private py = 276; // feet Y
  private vx = 0;
  private vy = 0;
  private facing = 1; // 1 right, -1 left
  private mode: PlayerMode = 'ground';
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private ledgeTargetX = 0;
  private ledgeTargetY = 0;
  private activeClimbId: string | null = null;
  private breath = 1; // 0..1
  private stamina = 1; // 0..1
  private stepTimer = 0;
  private bubbleTimer = 0;
  private wasInWater = false;

  // Boat state
  private boatX = INTERACTABLES.ferryDock.x;
  private boatY = NORMAL_WATER_Y;
  private boatVx = 0;
  private boatBobPhase = 0;

  // Chapter & atmosphere progression
  private isPlaying = false;
  private isPaused = false;
  private phase: ChapterPhase = 'morning';
  private ropeRepaired = false;
  private gateOpened = false;
  private dialInspected = false;
  private deskInspected = false;
  private reliefInspected = false;
  private harborLockReleased = false;
  private waterWheelAngle = 0;
  private dynamicPropsGraphics!: Phaser.GameObjects.Graphics;
  private devakiSpokenMorning = false;
  private devakiSpokenDeluge = false;
  private revealTriggered = false;
  private freeSailMode = false;

  private globalWaterY = NORMAL_WATER_Y;
  private targetWaterY = NORMAL_WATER_Y;
  private skyDarkness = 0; // 0 = golden morning, 1 = starless deluge
  private targetSkyDarkness = 0;
  private rainIntensity = 0;
  private timeAcc = 0;
  private wavePhase = 0;

  // Ambient particles & fauna
  private birds: BirdEntity[] = [];
  private stars: StarDot[] = [];
  private droplets: Array<{ x: number; y: number; vx: number; vy: number; life: number; color: number; size: number }> = [];
  private rainDrops: Array<{ x: number; y: number; speed: number; len: number }> = [];
  private dustMotes: Array<{ x: number; y: number; phase: number; speed: number }> = [];
  private fishAnomalies: Array<{ x: number; y: number; phase: number }> = [];
  private diyas: Phaser.GameObjects.Sprite[] = [];
  private bgCanalBoat!: Phaser.GameObjects.Sprite;
  private townfolk: Array<{ sprite: Phaser.GameObjects.Sprite; homeX: number; minX: number; maxX: number; speed: number; dir: number }> = [];
  private squashX = 1;
  private squashY = 1;

  // Dialogue queue
  private dialogueQueue: DialogueLine[] = [];
  private dialogueActive = false;
  private onDialogueDone: (() => void) | null = null;

  // Input tracker
  private inputTracker = new InputTracker();
  private dodgeTimer = 0;
  private lastSafeX = 110;
  private lastSafeY = 276;
  private swingAngle = 0;
  private swingVel = 0;

  // Settings cache
  private settings!: AccessibilitySettings;

  constructor() {
    super({ key: 'VetravatiScene' });
  }

  public configure(deps: VetravatiSceneDeps): void {
    this.deps = deps;
    this.settings = { ...deps.save.settings };
  }

  public preload(): void {
    const imgs: [string, string][] = [
      ['bg_sky', 'assets/backgrounds/vetravati_sky.png'],
      ['bg_mid', 'assets/backgrounds/vetravati_mid.png'],
      ['sandstone_tile', 'assets/backgrounds/sandstone_tile.png'],
      ['ila_idle', 'assets/sprites/ila.png'],
      ['devaki', 'assets/sprites/devaki.png'],
      ['villager', 'assets/sprites/villager.png'],
      ['ferry_boat', 'assets/sprites/ferry_boat.png'],
      ['water_gate', 'assets/sprites/water_gate.png'],
      ['observatory_dial', 'assets/sprites/observatory_dial.png'],
      ['bg_canopy', 'assets/backgrounds/canopy_sea.png'],
      ['bg_observatory', 'assets/backgrounds/sunken_observatory.png'],
      ['bg_salt', 'assets/backgrounds/salt_kingdom.png'],
      ['bg_abyss', 'assets/backgrounds/abyssal_archive.png'],
      ['bg_last_shore', 'assets/backgrounds/last_shore.png'],
      ['ketu', 'assets/sprites/ketu.png'],
      ['keeper', 'assets/sprites/keeper.png'],
      ['markandeya', 'assets/sprites/markandeya.png'],
      ['guardian', 'assets/sprites/guardian.png'],
      ['reef_stalker', 'assets/sprites/reef_stalker.png'],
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
    // Reset state on scene restart
    this.platforms = [];
    this.npcs.clear();
    this.droplets = [];
    this.dialogueQueue = [];
    this.dialogueActive = false;
    this.onDialogueDone = null;
    this.facing = 1;
    this.mode = 'ground';
    this.diyas = [];
    this.townfolk = [];
    this.squashX = 1;
    this.squashY = 1;

    ensurePixelArtTextures(this);
    ensureWorldTileTextures(this);
    this.createAnimations();
    this.buildBackgrounds();
    this.buildWorldGeometry();
    this.buildPropsAndNpcs();
    this.buildFestivalLife();
    this.buildPlayer();
    this.buildAtmospherePools();
    this.setupInputs();

    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.setBackgroundColor('#241814');
    this.cameras.main.roundPixels = true;

    // Start in animated title camera pan mode until player clicks Begin Journey
    this.isPlaying = false;
    this.isPaused = false;
    this.cameras.main.scrollX = 240;
    this.cameras.main.scrollY = 48;

    this.updateWindowHandle();
    this.deps?.onSceneReady?.();
  }

  private createAnimations(): void {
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

  private buildBackgrounds(): void {
    // Sky & distant Vetravati (parallax 0.18)
    this.skyBg = this.add.tileSprite(0, 0, 640, 360, 'bg_sky').setOrigin(0, 0).setScrollFactor(0).setDepth(0);
    this.skyBg.setTileScale(0.36, 0.36);

    // Stars + darkening sky overlay behind midground
    this.atmosGraphics = this.add.graphics().setScrollFactor(0).setDepth(1);

    // Midground terracotta city silhouettes (parallax 0.42)
    this.midBg = this.add.tileSprite(0, 46, 640, 314, 'bg_mid').setOrigin(0, 0).setScrollFactor(0).setDepth(2);
    this.midBg.setTileScale(0.31, 0.31);
    this.midBg.setAlpha(0.82);

    // Subtle warm sunlit atmospheric haze separating background city from playable foreground
    this.add.rectangle(0, 0, 640, 360, 0xf2c58d, 0.16).setOrigin(0, 0).setScrollFactor(0).setDepth(3);
  }

  private buildWorldGeometry(): void {
    this.climbGraphics = this.add.graphics().setDepth(6);
    this.repairedRopeVisual = this.add.graphics().setDepth(7);
    this.dynamicPropsGraphics = this.add.graphics().setDepth(6.6);

    const supportGraphics = this.add.graphics().setDepth(4);

    for (const def of PLATFORMS) {
      let rect: Phaser.GameObjects.TileSprite | Phaser.GameObjects.Rectangle;
      if (def.kind === 'stone' || def.kind === 'collapsible') {
        rect = this.add
          .tileSprite(def.x, def.y, def.w, def.h, 'tile_stone')
          .setOrigin(0, 0)
          .setDepth(5);
        rect.setTint(def.kind === 'collapsible' ? 0xdcb492 : 0xe8cfb4);
      } else if (def.kind === 'roof') {
        rect = this.add
          .tileSprite(def.x, def.y, def.w, def.h, 'tile_terracotta')
          .setOrigin(0, 0)
          .setDepth(5);
        rect.setTint(0xf2d4c2);
      } else {
        rect = this.add
          .tileSprite(def.x, def.y, def.w, def.h, 'tile_teak')
          .setOrigin(0, 0)
          .setDepth(5);
        rect.setTint(0xf0d6bc);
      }

      const trimColor =
        def.kind === 'roof' ? 0xe38b52 : def.kind === 'wood' ? 0xc48b56 : def.kind === 'collapsible' ? 0xe8b47c : 0xe3ba8a;
      const trim = this.add
        .rectangle(def.x, def.y, def.w, 3, trimColor)
        .setOrigin(0, 0)
        .setDepth(6);

      // Crisp dark underside rim for readable ledges
      this.add.rectangle(def.x, def.y + 3, def.w, 2, 0x261611, 0.55).setOrigin(0, 0).setDepth(6);

      this.platforms.push({
        def,
        rect,
        trim,
        collapsed: false,
        shaking: false,
        shakeTimer: 0,
      });

      drawGroundedArchitecture(supportGraphics, def, NORMAL_WATER_Y, WORLD_HEIGHT);
    }

    const devMorning = this.npcs.get('devaki_morning_meet');
    if (devMorning) {
      devMorning.sprite.setVisible(this.phase === 'morning' && !this.ropeRepaired);
    }
    this.drawClimbables();
  }

  private drawClimbables(): void {
    this.climbGraphics.clear();
    for (const c of CLIMBABLES) {
      if (c.requiresRopeRepair && !this.ropeRepaired) continue;
      if (c.kind === 'ladder') {
        this.climbGraphics.lineStyle(2, 0x6e4228, 1);
        this.climbGraphics.beginPath();
        this.climbGraphics.moveTo(c.x - 6, c.topY);
        this.climbGraphics.lineTo(c.x - 6, c.bottomY);
        this.climbGraphics.moveTo(c.x + 6, c.topY);
        this.climbGraphics.lineTo(c.x + 6, c.bottomY);
        this.climbGraphics.strokePath();

        this.climbGraphics.lineStyle(2, 0xb88652, 1);
        for (let y = c.topY + 8; y < c.bottomY - 4; y += 11) {
          this.climbGraphics.beginPath();
          this.climbGraphics.moveTo(c.x - 6, y);
          this.climbGraphics.lineTo(c.x + 6, y);
          this.climbGraphics.strokePath();
        }
      } else {
        // Hemp rope with copper top ring
        this.climbGraphics.fillStyle(0xd89b5c, 1);
        this.climbGraphics.fillCircle(c.x, c.topY, 3);
        this.climbGraphics.lineStyle(2, 0xc9a36a, 1);
        this.climbGraphics.beginPath();
        this.climbGraphics.moveTo(c.x, c.topY);
        this.climbGraphics.lineTo(c.x, c.bottomY);
        this.climbGraphics.strokePath();
      }
    }

    // Draw mooring bollard and repaired diagonal rope line
    this.repairedRopeVisual.clear();
    const bx = INTERACTABLES.ropeBollard.x;
    const by = INTERACTABLES.ropeBollard.y;
    this.repairedRopeVisual.fillStyle(0xb87a4b, 1);
    this.repairedRopeVisual.fillRect(bx - 5, by - 14, 10, 14);
    this.repairedRopeVisual.fillStyle(0xe8b578, 1);
    this.repairedRopeVisual.fillRect(bx - 7, by - 16, 14, 3);

    if (this.ropeRepaired) {
      // Catenary hemp rope stretched across canal 3 to the opposite roof
      this.repairedRopeVisual.lineStyle(2, 0xd8b276, 1);
      this.repairedRopeVisual.beginPath();
      this.repairedRopeVisual.moveTo(bx, by - 14);
      this.repairedRopeVisual.lineTo(1748, 186);
      this.repairedRopeVisual.lineTo(1896, 204);
      this.repairedRopeVisual.strokePath();
    }
  }

  private buildPropsAndNpcs(): void {
    // Water gate mechanism at reservoir island
    this.waterGateSprite = this.add
      .sprite(INTERACTABLES.waterGate.x, INTERACTABLES.waterGate.y, 'water_gate')
      .setOrigin(0.5, 1)
      .setScale(0.28)
      .setDepth(7);

    // Astronomical dial at observatory terrace
    this.dialSprite = this.add
      .sprite(INTERACTABLES.celestialDial.x, INTERACTABLES.celestialDial.y, 'observatory_dial')
      .setOrigin(0.5, 1)
      .setScale(0.26)
      .setDepth(7);

    // Wooden ferry boat at eastern harbor
    this.boatSprite = this.add
      .sprite(this.boatX, this.boatY, 'ferry_boat')
      .setOrigin(0.5, 0.78)
      .setScale(0.26)
      .setDepth(11);

    // NPCs
    for (const def of NPCS) {
      const sp = this.add
        .sprite(def.x, def.y, def.spriteKey)
        .setOrigin(0.5, 1)
        .setScale(def.id === 'child_well' ? 0.115 : NPC_SCALE)
        .setFlipX(Boolean(def.flipX))
        .setDepth(8);
      this.npcs.set(def.id, { sprite: sp, x: def.x, y: def.y });
    }
  }

  private buildFestivalLife(): void {
    // Distant background ferry gliding across the canal horizon
    this.bgCanalBoat = this.add
      .sprite(420, 294, 'ferry_boat')
      .setOrigin(0.5, 0.8)
      .setScale(0.14)
      .setAlpha(0.72)
      .setDepth(3);

    // Market stall awnings & terracotta pots near Kashi's market plaza
    const marketDecor = this.add.graphics().setDepth(6);
    marketDecor.fillStyle(0x7c3420, 0.9);
    marketDecor.fillRect(540, 240, 68, 8);
    marketDecor.fillRect(760, 240, 74, 8);
    marketDecor.fillStyle(0x52301e, 1);
    marketDecor.fillRect(544, 248, 3, 40);
    marketDecor.fillRect(602, 248, 3, 40);
    marketDecor.fillRect(764, 248, 3, 40);
    marketDecor.fillRect(828, 248, 3, 40);

    for (const px of [558, 574, 712, 782, 796]) {
      this.add.sprite(px, 288, 'px_pot').setOrigin(0.5, 1).setScale(1).setDepth(7);
    }

    // Festival terracotta diyas along terraces and rooftops
    const diyaCoords: [number, number][] = [
      [85, 276],
      [245, 276],
      [535, 288],
      [635, 288],
      [875, 288],
      [1355, 284],
      [1585, 284],
      [1940, 278],
      [2840, 274],
      [3040, 274],
    ];
    for (const [dx, dy] of diyaCoords) {
      const sp = this.add.sprite(dx, dy, 'px_diya').setOrigin(0.5, 1).setDepth(7);
      this.diyas.push(sp);
    }

    // Ambient townsfolk & playing children along Vetravati terraces
    const folkDefs: Array<{ x: number; y: number; minX: number; maxX: number; scale: number; tint: number }> = [
      { x: 195, y: 276, minX: 130, maxX: 280, scale: 0.115, tint: 0xf4c89a },
      { x: 780, y: 288, minX: 720, maxX: 890, scale: 0.145, tint: 0xdcb498 },
      { x: 1440, y: 284, minX: 1340, maxX: 1580, scale: 0.145, tint: 0xc8d8c4 },
    ];
    for (const f of folkDefs) {
      const sp = this.add.sprite(f.x, f.y, 'villager').setOrigin(0.5, 1).setScale(f.scale).setTint(f.tint).setDepth(7);
      this.townfolk.push({ sprite: sp, homeX: f.x, minX: f.minX, maxX: f.maxX, speed: 24, dir: 1 });
    }
  }

  private buildPlayer(): void {
    this.player = this.add
      .sprite(this.px, this.py, 'ila_idle')
      .setOrigin(0.5, 1)
      .setScale(ILA_SCALE)
      .setDepth(10);
    // Boatwright spear carried diagonally across Ila's back as a physical prop
    this.spearSprite = this.add
      .sprite(this.px, this.py - 18, 'px_spear')
      .setOrigin(0.35, 0.5)
      .setScale(0.9)
      .setDepth(9.5);

    // Water surface + underwater volume overlay
    this.waterGraphics = this.add.graphics().setDepth(14);
    // Cloth banners, birds, rain, splashes, fish anomalies
    this.fxGraphics = this.add.graphics().setDepth(15);
    // Sunbeams & dynamic lantern lighting
    this.lightGraphics = this.add.graphics().setDepth(16);
  }

  private buildAtmospherePools(): void {
    this.birds = [];
    for (let i = 0; i < 10; i++) {
      this.birds.push({
        x: 180 + i * 340,
        y: 80 + (i % 4) * 32,
        vx: 16 + (i % 3) * 9,
        vy: 0,
        wingPhase: Math.random() * Math.PI * 2,
        perched: false,
      });
    }

    this.stars = [];
    for (let i = 0; i < 42; i++) {
      this.stars.push({
        x: (i * 97) % 640,
        y: 12 + ((i * 53) % 135),
        size: i % 5 === 0 ? 2 : 1,
        extinguishAt: 0.35 + (i / 42) * 0.58,
        twinklePhase: Math.random() * Math.PI * 2,
      });
    }

    this.rainDrops = [];
    for (let i = 0; i < 95; i++) {
      this.rainDrops.push({
        x: Math.random() * 640,
        y: Math.random() * 360,
        speed: 240 + Math.random() * 140,
        len: 7 + Math.random() * 7,
      });
    }

    this.dustMotes = [];
    for (let i = 0; i < 30; i++) {
      this.dustMotes.push({
        x: Math.random() * 640,
        y: 60 + Math.random() * 240,
        phase: Math.random() * Math.PI * 2,
        speed: 8 + Math.random() * 10,
      });
    }

    // Subtle anomaly: fish flopping/swimming in a dry gutter near x=1360..1460
    this.fishAnomalies = [
      { x: 1365, y: 281, phase: 0 },
      { x: 1445, y: 281, phase: 2.1 },
    ];
  }

  private setupInputs(): void {
    this.inputTracker.clearTransient();
  }

  // === Public Controls from UI / Main ===

  public startNewGame(): void {
    this.resetWorldState(false);
    this.isPlaying = true;
    this.isPaused = false;
    this.deps.ui.showTitleScreen(false);
    this.deps.onScreenChange('playing');
    setTouchGamepadMode('play');
    this.deps.audio.unlock();
    this.deps.audio.playMusic('morning');
    this.deps.ui.showToast('Chapter I — The Day Without Stars', 3.5);
    this.updateObjectiveText();
  }

  public continueSavedGame(save: SaveData): void {
    this.resetWorldState(true, save);
    this.isPlaying = true;
    this.isPaused = false;
    this.deps.ui.showTitleScreen(false);
    this.deps.onScreenChange('playing');
    setTouchGamepadMode(this.mode === 'boat' ? 'boat' : 'play');
    this.deps.audio.unlock();
    this.deps.audio.playMusic(this.phase === 'deluge' || this.phase === 'escaping' ? 'deluge' : 'morning');
    this.updateObjectiveText();
  }

  public returnToTitle(): void {
    this.isPlaying = false;
    this.isPaused = false;
    this.dialogueActive = false;
    this.deps.ui.showTitleScreen(true);
    this.deps.ui.showPauseModal(false);
    this.deps.onScreenChange('title');
    setTouchGamepadMode('menu');
    this.deps.audio.playMusic('morning');
  }

  public setPaused(paused: boolean): void {
    if (!this.isPlaying) return;
    this.isPaused = paused;
    this.deps.voice?.setPaused(paused);
    this.deps.ui.showPauseModal(paused, 'Paused');
    this.deps.onScreenChange(paused ? 'paused' : 'playing');
    setTouchGamepadMode(paused ? 'menu' : this.mode === 'boat' ? 'boat' : 'play');
  }

  public enableOpenOceanSail(): void {
    this.freeSailMode = true;
    this.isPlaying = true;
    this.isPaused = false;
    this.deps.onScreenChange('playing');
    setTouchGamepadMode('boat');
    this.deps.ui.setLocationAndObjective(
      'The Endless Ocean — Open Water',
      'Steer east across the drowned horizon'
    );
  }

  public updateSettings(settings: AccessibilitySettings): void {
    this.settings = { ...settings };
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

  private resetWorldState(fromSave: boolean, save?: SaveData): void {
    this.phase = fromSave && save ? save.phase : 'morning';
    this.ropeRepaired = fromSave && save ? save.ropeRepaired : false;
    this.gateOpened = fromSave && save ? save.gateOpened : false;
    this.dialInspected = fromSave && save ? save.dialInspected : false;
    this.deskInspected = false;
    this.reliefInspected = false;
    this.harborLockReleased = Boolean(fromSave && save?.rescuedSurvivors?.includes('Vetravati Harbor Families'));
    this.devakiSpokenMorning = this.gateOpened || this.dialInspected;
    this.devakiSpokenDeluge = this.phase === 'escaping' || this.phase === 'open_ocean';
    this.revealTriggered = false;
    this.freeSailMode = false;

    this.px = fromSave && save ? save.checkpointX : 86;
    this.py = fromSave && save ? save.checkpointY : 276;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.mode = 'ground';
    this.breath = 1;
    this.stamina = 1;
    this.activeClimbId = null;

    this.boatX = INTERACTABLES.ferryDock.x;
    this.boatY = NORMAL_WATER_Y;
    this.boatVx = 0;

    const isDeluge = this.phase === 'deluge' || this.phase === 'escaping' || this.phase === 'open_ocean';
    this.globalWaterY = isDeluge ? DELUGE_WATER_Y + 20 : NORMAL_WATER_Y;
    this.targetWaterY = isDeluge ? DELUGE_WATER_Y : NORMAL_WATER_Y;
    this.skyDarkness = isDeluge ? 0.92 : this.phase === 'anomaly' ? 0.42 : 0;
    this.targetSkyDarkness = this.skyDarkness;
    this.rainIntensity = isDeluge ? 1 : 0;

    // Reset collapsible platforms
    for (const p of this.platforms) {
      p.collapsed = false;
      p.shaking = false;
      p.shakeTimer = 0;
      p.rect.setPosition(p.def.x, p.def.y).setAlpha(1).setVisible(true);
      p.trim.setPosition(p.def.x, p.def.y).setAlpha(1).setVisible(true);
    }

    // Reset Devaki position
    const dev = this.npcs.get('devaki');
    if (dev) {
      dev.x = isDeluge ? 3515 : 2290;
      dev.y = isDeluge ? 254 : 266;
      dev.sprite.setPosition(dev.x, dev.y);
    }

    const devMorning = this.npcs.get('devaki_morning_meet');
    if (devMorning) {
      devMorning.sprite.setVisible(this.phase === 'morning' && !this.ropeRepaired);
    }
    this.drawClimbables();
    this.player.setPosition(this.px, this.py);
    this.cameras.main.centerOn(this.px + 60, this.py - 30);
  }

  public getSaveSnapshot(): SaveData {
    return {
      ...this.deps.save,
      schemaVersion: 4,
      currentRegion: 'vetravati_opening',
      phase: this.phase,
      checkpointX: Math.round(this.px),
      checkpointY: Math.round(this.py),
      ropeRepaired: this.ropeRepaired,
      gateOpened: this.gateOpened,
      dialInspected: this.dialInspected,
      chapter1Completed: this.revealTriggered || this.deps.save.chapter1Completed,
      settings: { ...this.settings },
    };
  }

  public simStep(dt: number): void {
    this.stepSimulation(dt);
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.stepSimulation(dt);
  }

  private readInputs(): PolledInput {
    return this.inputTracker.poll(this.settings);
  }

  private stepSimulation(dt: number): void {
    this.timeAcc += dt;
    this.wavePhase += dt * (this.phase === 'deluge' || this.phase === 'escaping' ? 3.8 : 2.1);

    // Title screen gentle scenic pan
    if (!this.isPlaying) {
      const panX = 240 + Math.sin(this.timeAcc * 0.14) * 220 + 220;
      this.cameras.main.scrollX = panX;
      this.cameras.main.scrollY = 40;
      this.updateAmbientEntities(dt);
      this.renderLayers();
      this.updateWindowHandle();
      return;
    }

    const input = this.readInputs();

    if (input.pauseJust && !this.revealTriggered) {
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
      this.setPaused(!this.isPaused);
      return;
    }

    if (this.isPaused) {
      return;
    }

    // Dialogue input handling
    if (this.dialogueActive) {
      if (input.interactJust || input.jumpJust) {
        this.advanceDialogue();
      }
      this.updateAtmosphereState(dt);
      this.updateAmbientEntities(dt);
      this.renderLayers();
      this.updateWindowHandle();
      return;
    }

    // Core gameplay updates
    this.updateAtmosphereState(dt);
    this.updateCollapsiblePlatforms(dt);
    this.updatePlayer(dt, input);
    this.updateBoatPhysics(dt, input);
    this.checkNarrativeBeats();
    this.updateInteractables(input.interactJust || input.lightJust);
    this.updateCamera(dt);
    this.updateAmbientEntities(dt);
    this.renderLayers();

    // Update HUD meters
    const showBreath = this.mode === 'swim' && (this.isPlayerSubmerged() || this.breath < 0.99);
    const showStamina = this.stamina < 0.98;
    this.deps.ui.updateHudMeters(dt, this.breath, showBreath, this.stamina, showStamina);
    this.updateWindowHandle();
    this.deps?.onSceneReady?.();
  }

  private updateAtmosphereState(dt: number): void {
    // Smoothly approach target darkness & water level
    this.skyDarkness = Phaser.Math.Linear(this.skyDarkness, this.targetSkyDarkness, dt * 0.45);
    const waterRate = this.phase === 'deluge' || this.phase === 'escaping' ? 6.5 : 18;
    if (Math.abs(this.globalWaterY - this.targetWaterY) > 0.5) {
      this.globalWaterY += Math.sign(this.targetWaterY - this.globalWaterY) * Math.min(Math.abs(this.targetWaterY - this.globalWaterY), waterRate * dt);
    }

    const targetRain = this.phase === 'deluge' || this.phase === 'escaping' ? 1 : this.phase === 'open_ocean' ? 0.22 : 0;
    this.rainIntensity = Phaser.Math.Linear(this.rainIntensity, targetRain, dt * 0.7);

    // Sync Boatwright Spear slung physically across Ila's back
    if (this.spearSprite) {
      const dir = this.facing >= 0 ? 1 : -1;
      const inBoat = this.mode === 'boat';
      this.spearSprite
        .setPosition(Math.round(this.px - dir * 2), Math.round(inBoat ? this.boatY - 22 : this.py - 18))
        .setFlipX(dir < 0)
        .setAngle(dir > 0 ? -52 : 52)
        .setVisible(!this.revealTriggered);
    }

    // Trigger restrained letterbox pull-back as Vetravati recedes
    if (this.mode === 'boat' && !this.revealTriggered && this.boatX >= 3980) {
      this.deps.ui.setLetterbox(true);
    }
    if (this.mode === 'boat' && !this.revealTriggered && this.boatX >= 4220) {
      this.revealTriggered = true;
      this.phase = 'open_ocean';
      this.deps.voice?.stop();
      this.deps.audio.fadeMusicOut(2600);
      this.deps.audio.playSfx('chime', 0, 0.55);
      this.deps.onSaveProgress(this.getSaveSnapshot());
      this.deps.onScreenChange('reveal');
      setTouchGamepadMode('menu');
      this.deps.ui.setLetterbox(false);
      this.deps.ui.showTitleReveal();
    }
  }

  private checkNarrativeBeats(): void {
    const save = this.deps.save;
    for (const trig of REGION_NARRATIVE_TRIGGERS) {
      if (trig.regionId !== 'vetravati_opening') continue;
      if (this.px < trig.minX || this.px > trig.maxX) continue;
      if (save.seenNarrativeEvents.includes(trig.id)) continue;
      save.seenNarrativeEvents.push(trig.id);
      this.deps.onSaveProgress(save);
      if (trig.ambientText) {
        const speaker = trig.ambientSpeaker ?? 'Ila';
        this.deps.ui.showAmbientCaption(speaker, trig.ambientText, 4.8);
        this.deps.voice?.playLine({ id: trig.id, speaker, text: trig.ambientText });
      }
    }
  }

  private updateCollapsiblePlatforms(dt: number): void {
    if (this.phase !== 'deluge' && this.phase !== 'escaping') return;
    for (const p of this.platforms) {
      if (p.def.kind !== 'collapsible') continue;
      if (p.collapsed) {
        // Visibly sink crumbling masonry into the rising flood rather than vanishing instantly
        if (p.rect.y < WORLD_HEIGHT + 20) {
          p.rect.y += 48 * dt;
          p.trim.y += 48 * dt;
          p.rect.setAlpha(Math.max(0, p.rect.alpha - dt * 0.55));
          p.trim.setAlpha(Math.max(0, p.trim.alpha - dt * 0.55));
        }
        continue;
      }
      if (!p.shaking && p.def.collapseAtX && this.px >= p.def.collapseAtX - 30) {
        p.shaking = true;
        p.shakeTimer = 1.05;
        this.deps.audio.playSfx('rumble', 0.1, 0.7);
        if (!this.settings.reducedShake) {
          this.cameras.main.shake(260, 0.004);
        }
      }
      if (p.shaking) {
        p.shakeTimer -= dt;
        const jx = (Math.random() - 0.5) * 3.5;
        p.rect.setPosition(p.def.x + jx, p.def.y + 2);
        p.trim.setPosition(p.def.x + jx, p.def.y + 2);
        if (p.shakeTimer <= 0) {
          p.collapsed = true;
          p.shaking = false;
          this.spawnDebris(p.def.x + p.def.w * 0.5, p.def.y + 8, 16);
          this.spawnSplash(p.def.x + p.def.w * 0.5, this.globalWaterY, 10);
        }
      }
    }
  }

  private getWaterSurfaceAt(x: number): number | null {
    // During deluge, entire city floods uniformly to globalWaterY
    if (this.phase === 'deluge' || this.phase === 'escaping' || this.phase === 'open_ocean') {
      return this.globalWaterY + Math.sin(this.wavePhase + x * 0.025) * 3.5;
    }
    for (const z of WATER_ZONES) {
      if (x >= z.x && x <= z.x + z.w) {
        const base = z.linkedToGate && this.gateOpened && z.gateSurfaceY ? z.gateSurfaceY : z.baseSurfaceY;
        return base + Math.sin(this.wavePhase + x * 0.03) * 1.8;
      }
    }
    return null;
  }

  private isPlayerSubmerged(): boolean {
    const surface = this.getWaterSurfaceAt(this.px);
    return surface !== null && this.py - 28 > surface;
  }

  private updatePlayer(dt: number, input: PolledInput): void {
    if (this.mode === 'boat') {
      this.px = this.boatX - 4;
      this.py = this.boatY - 8;
      this.vx = this.boatVx;
      this.vy = 0;
      this.player.setPosition(Math.round(this.px), Math.round(this.py));
      this.player.setFlipX(this.facing < 0);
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

    if (this.dodgeTimer > 0) this.dodgeTimer -= dt;
    if (input.moveX !== 0 && this.mode !== 'swing') {
      this.facing = input.moveX;
    }

    // Stamina recovery / drain on sprint & dodge
    const isSprinting =
      input.sprint && Math.abs(input.moveX) > 0 && (this.mode === 'ground' || this.mode === 'swim') && this.stamina > 0.05;
    if (isSprinting) {
      this.stamina = Math.max(0, this.stamina - dt * 0.25);
    } else {
      this.stamina = Math.min(1, this.stamina + dt * 0.45);
    }

    // Dodge dash on ground/air
    if (input.dodgeJust && this.dodgeTimer <= 0 && this.stamina >= 0.2 && this.mode !== 'climb' && this.mode !== 'swing') {
      this.stamina -= 0.2;
      this.dodgeTimer = 0.36;
      this.vx = this.facing * 195;
      this.deps.audio.playSfx('jump', 0.14, 0.55);
    }

    // Check water entry/exit with 8px wave hysteresis so surface swimming is smooth
    const waterY = this.getWaterSurfaceAt(this.px);
    const inWater = waterY !== null && (this.mode === 'swim' ? this.py > waterY + 6 : this.py > waterY + 14);

    if (inWater && !this.wasInWater) {
      this.spawnSplash(this.px, waterY!, 10);
      this.deps.audio.playSfx('splash', 0.1, 0.8);
      if (this.mode !== 'climb' && this.mode !== 'swing') {
        this.mode = 'swim';
        this.vy *= 0.35;
      }
    } else if (!inWater && this.wasInWater && this.mode === 'swim') {
      this.mode = 'air';
    }
    this.wasInWater = inWater;

    // Breath management
    if (this.mode === 'swim' && this.isPlayerSubmerged()) {
      const drainRate = this.settings.extendedBreath ? 0.04 : 0.085;
      this.breath = Math.max(0, this.breath - dt * drainRate);
      this.bubbleTimer -= dt;
      if (this.bubbleTimer <= 0) {
        this.bubbleTimer = 0.45 + Math.random() * 0.35;
        this.droplets.push({
          x: this.px + this.facing * 5,
          y: this.py - 28,
          vx: (Math.random() - 0.5) * 8,
          vy: -28 - Math.random() * 14,
          life: 1.0,
          color: 0xbef5ff,
          size: 2,
        });
        this.deps.audio.playSfx('bubble', 0.15, 0.35);
      }
      if (this.breath <= 0) {
        this.vy = -140;
        this.breath = 0.25;
        this.deps.ui.showToast('Surfacing for air!', 1.8);
      }
    } else {
      this.breath = Math.min(1, this.breath + dt * 0.6);
    }

    // Check climbable grab
    if (this.mode !== 'climb' && this.mode !== 'swing' && this.mode !== 'ledge' && input.moveY !== 0) {
      const climb = this.findClimbableAt(this.px, this.py);
      if (climb && (input.moveY < 0 || (input.moveY > 0 && this.py < climb.bottomY - 6))) {
        this.mode = 'climb';
        this.activeClimbId = climb.id;
        this.px = Phaser.Math.Linear(this.px, climb.x, 0.6);
        this.vx = 0;
        this.vy = 0;
        this.swingAngle = 0;
        this.swingVel = 0;
      }
    }

    // Mode-specific physics
    if (this.mode === 'ledge') {
      this.vx = 0;
      this.vy = 0;
      if (input.jumpJust || input.moveY < 0) {
        this.px = this.ledgeTargetX;
        this.py = this.ledgeTargetY;
        this.mode = 'ground';
        this.deps.audio.playSfx('step', 0.1, 0.7);
      } else if (input.moveY > 0) {
        this.mode = 'air';
        this.vy = 40;
      }
    } else if (this.mode === 'climb') {
      const climb = CLIMBABLES.find((c) => c.id === this.activeClimbId);
      if (!climb) {
        this.mode = 'air';
      } else {
        this.px = Phaser.Math.Linear(this.px, climb.x, dt * 14);
        this.vy = input.moveY * CLIMB_SPEED;
        this.py += this.vy * dt;
        // Contextual rope swing if on a rope and moving horizontally near bottom
        if (climb.kind === 'rope' && Math.abs(input.moveX) > 0 && this.py > climb.topY + 28) {
          this.mode = 'swing';
          this.swingAngle = input.moveX * 0.25;
          this.swingVel = input.moveX * 2.2;
        } else if (input.jumpJust) {
          this.mode = 'air';
          this.activeClimbId = null;
          this.vy = JUMP_VEL * 0.88;
          this.vx = input.moveX * WALK_SPEED;
          this.deps.audio.playSfx('jump', 0.1, 0.75);
        } else if (this.py <= climb.topY) {
          this.py = climb.topY;
          this.mode = 'ground';
          this.activeClimbId = null;
        } else if (this.py >= climb.bottomY) {
          this.py = climb.bottomY;
          this.mode = inWater ? 'swim' : 'ground';
          this.activeClimbId = null;
        }
      }
    } else if (this.mode === 'swing') {
      const climb = CLIMBABLES.find((c) => c.id === this.activeClimbId);
      if (!climb) {
        this.mode = 'air';
      } else {
        const ropeLen = Math.max(36, Math.min(84, this.py - climb.topY));
        this.swingVel += (-Math.sin(this.swingAngle) * 14 + input.moveX * 4.5) * dt;
        this.swingVel *= 0.985;
        this.swingAngle = Phaser.Math.Clamp(this.swingAngle + this.swingVel * dt, -0.85, 0.85);
        this.px = climb.x + Math.sin(this.swingAngle) * ropeLen;
        this.py = climb.topY + Math.cos(this.swingAngle) * ropeLen;
        if (input.moveY < 0) {
          this.mode = 'climb';
          this.px = climb.x;
        } else if (input.jumpJust) {
          this.mode = 'air';
          this.activeClimbId = null;
          this.vx = this.swingVel * ropeLen * 0.95 + input.moveX * 65;
          this.vy = JUMP_VEL * 0.86;
          this.deps.audio.playSfx('jump', 0.08, 0.8);
        }
      }
    } else if (this.mode === 'swim') {
      const swimSpd = isSprinting ? SWIM_SPEED * 1.4 : SWIM_SPEED;
      const targetVx = input.moveX * swimSpd;
      const targetVy = input.moveY * swimSpd;
      this.vx = Phaser.Math.Linear(this.vx, targetVx, dt * 6);
      this.vy = Phaser.Math.Linear(this.vy, targetVy, dt * 6);

      if (waterY !== null && input.moveY === 0) {
        const surfaceFeetY = waterY + 16;
        this.vy += (surfaceFeetY - this.py) * 3.2 * dt;
      }

      if (input.jumpJust && waterY !== null && this.py < waterY + 38) {
        this.vy = JUMP_VEL * 0.92;
        this.mode = 'air';
        this.spawnSplash(this.px, waterY, 8);
        this.deps.audio.playSfx('splash', 0.12, 0.7);
      }

      this.moveAndCollide(dt);
    } else {
      const mods = getDifficultyModifiers(this.settings.difficulty, this.settings.simplifiedTiming);
      const isCrouching = this.mode === 'ground' && input.crouchHeld;
      const maxSpeed = isCrouching ? WALK_SPEED * 0.55 : isSprinting ? RUN_SPEED : WALK_SPEED;
      if (this.dodgeTimer <= 0) {
        const accel = this.mode === 'ground' || this.mode === 'crouch' ? 14 : 8;
        this.vx = Phaser.Math.Linear(this.vx, input.moveX * maxSpeed, Math.min(1, dt * accel));
        if (Math.abs(this.vx) < 2 && input.moveX === 0) this.vx = 0;
      }

      if (this.mode === 'ground' || this.mode === 'crouch') {
        this.coyoteTimer = mods.coyoteSeconds;
        this.lastSafeX = this.px;
        this.lastSafeY = this.py;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }

      if (input.jumpJust) {
        this.jumpBufferTimer = 0.14;
      } else {
        this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      }

      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        this.vy = JUMP_VEL;
        this.mode = 'air';
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.squashX = 0.84;
        this.squashY = 1.18;
        this.spawnDust(this.px, this.py, 5);
        this.deps.audio.playSfx('jump', 0.08, 0.8);
      }

      if (!input.jumpHeld && this.vy < -95) {
        this.vy *= 0.86;
      }

      this.vy = Math.min(460, this.vy + GRAVITY * dt);
      const prevMode = this.mode;
      this.moveAndCollide(dt);

      if (this.mode === 'ground' && input.crouchHeld) {
        this.mode = 'crouch';
      } else if (this.mode === 'crouch' && !input.crouchHeld) {
        this.mode = 'ground';
      }

      if (prevMode === 'air' && (this.mode === 'ground' || this.mode === 'crouch')) {
        this.squashX = 1.16;
        this.squashY = 0.84;
        this.spawnDust(this.px, this.py, 6);
        this.deps.audio.playSfx('land', 0.1, 0.65);
      }

      if (this.mode === 'ground' && Math.abs(this.vx) > 20) {
        this.stepTimer -= dt * (isSprinting ? 1.45 : 1);
        if (this.stepTimer <= 0) {
          this.stepTimer = 0.34;
          this.deps.audio.playSfx('step', 0.14, 0.45);
        }
      }

      if (this.mode === 'air' && input.moveX !== 0) {
        this.tryLedgeGrab(input.moveX);
      }
    }

    this.px = Phaser.Math.Clamp(this.px, 16, WORLD_WIDTH - 24);
    this.py = Phaser.Math.Clamp(this.py, 40, WORLD_HEIGHT - 12);

    this.updatePlayerAnimation();
  }

  private moveAndCollide(dt: number): void {
    const halfW = 7;
    const bodyH = this.mode === 'crouch' ? 20 : 34;

    // Horizontal move
    const nextX = this.px + this.vx * dt;
    let blockedX = false;
    for (const p of this.platforms) {
      if (p.collapsed || p.def.oneWay) continue;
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

    // Vertical move
    const prevY = this.py;
    const nextY = this.py + this.vy * dt;
    let landed = false;

    for (const p of this.platforms) {
      if (p.collapsed) continue;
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

  private tryLedgeGrab(dir: number): void {
    const reachX = this.px + dir * 11;
    const handY = this.py - 30;
    for (const p of this.platforms) {
      if (p.collapsed) continue;
      const edgeX = dir > 0 ? p.def.x : p.def.x + p.def.w;
      if (Math.abs(reachX - edgeX) < 8 && Math.abs(handY - p.def.y) < 10) {
        this.mode = 'ledge';
        this.vx = 0;
        this.vy = 0;
        this.px = edgeX - dir * 8;
        this.py = p.def.y + 30;
        this.ledgeTargetX = edgeX + dir * 12;
        this.ledgeTargetY = p.def.y;
        this.deps.audio.playSfx('rope', 0.1, 0.45);
        return;
      }
    }
  }

  private findClimbableAt(x: number, y: number) {
    for (const c of CLIMBABLES) {
      if (c.requiresRopeRepair && !this.ropeRepaired) continue;
      if (Math.abs(x - c.x) <= 15 && y >= c.topY - 4 && y <= c.bottomY + 12) {
        return c;
      }
    }
    return null;
  }

  private updatePlayerAnimation(): void {
    this.player.setPosition(Math.round(this.px), Math.round(this.py));
    this.player.setFlipX(this.facing < 0);
    const baseSy = this.mode === 'crouch' ? ILA_SCALE * 0.68 : ILA_SCALE;
    this.player.setScale(ILA_SCALE * this.squashX, baseSy * this.squashY);
    this.player.setAngle(this.mode === 'swing' ? -this.swingAngle * 28 : 0);

    if (this.mode === 'swim') {
      this.player.setOrigin(0.5, 0.65);
      if (this.player.anims.currentAnim?.key !== 'ila_swim_anim') {
        this.player.play('ila_swim_anim');
      }
      const spd = Math.hypot(this.vx, this.vy);
      this.player.anims.timeScale = Phaser.Math.Clamp(0.6 + spd / 110, 0.6, 1.5);
    } else if (this.mode === 'climb' || this.mode === 'ledge' || this.mode === 'swing') {
      this.player.setOrigin(0.5, 1);
      if (this.player.anims.currentAnim?.key !== 'ila_climb_anim') {
        this.player.play('ila_climb_anim');
      }
      this.player.anims.timeScale = this.mode === 'swing' || Math.abs(this.vy) > 5 ? 1.1 : 0.01;
    } else if (this.mode === 'air') {
      this.player.setOrigin(0.5, 1);
      this.player.stop();
      this.player.setTexture('ila_run', this.vy < 0 ? 4 : 9);
    } else if ((this.mode === 'ground' || this.mode === 'crouch') && Math.abs(this.vx) > 14) {
      this.player.setOrigin(0.5, 1);
      if (this.player.anims.currentAnim?.key !== 'ila_run_anim') {
        this.player.play('ila_run_anim');
      }
      this.player.anims.timeScale = Phaser.Math.Clamp(Math.abs(this.vx) / WALK_SPEED, 0.75, 1.55);
    } else {
      this.player.setOrigin(0.5, 1);
      this.player.stop();
      this.player.setTexture('ila_idle');
    }
  }

  private updateBoatPhysics(dt: number, input: { moveX: number }): void {
    this.boatBobPhase += dt * (this.phase === 'deluge' || this.phase === 'escaping' ? 3.2 : 1.9);
    const surfaceY = this.getWaterSurfaceAt(this.boatX) ?? this.globalWaterY;
    this.boatY = surfaceY + Math.sin(this.boatBobPhase) * 2.5;

    if (this.mode === 'boat') {
      const thrust = input.moveX * 98;
      this.boatVx = Phaser.Math.Linear(this.boatVx, thrust, dt * 2.2);
      if (Math.abs(this.boatVx) > 6) {
        this.facing = Math.sign(this.boatVx);
        // Foam wake
        if (Math.random() < 0.35) {
          this.droplets.push({
            x: this.boatX - this.facing * 36,
            y: this.boatY + 2,
            vx: -this.boatVx * 0.25,
            vy: -10 - Math.random() * 14,
            life: 0.7,
            color: 0xdff6fa,
            size: 2,
          });
        }
      }
      const minBoatX = 3735;
      const maxBoatX = this.freeSailMode ? WORLD_WIDTH - 60 : 4580;
      this.boatX = Phaser.Math.Clamp(this.boatX + this.boatVx * dt, minBoatX, maxBoatX);
    } else {
      this.boatVx *= 0.92;
    }

    this.boatSprite.setPosition(Math.round(this.boatX), Math.round(this.boatY));
    this.boatSprite.setAngle(Math.sin(this.boatBobPhase * 0.8) * 2.2 + this.boatVx * 0.025);
  }

  private updateInteractables(interactPressed: boolean): void {
    let prompt: string | null = null;
    let action: (() => void) | null = null;

    // 1. Ferry boat board / disembark
    if (this.mode === 'boat') {
      if (this.boatX < 3830 && !this.revealTriggered) {
        prompt = '[E] Step onto Harbor Quay';
        action = () => {
          this.mode = 'ground';
          this.px = 3685;
          this.py = 286;
          setTouchGamepadMode('play');
          this.deps.audio.playSfx('step', 0.1, 0.7);
        };
      }
    } else if (Phaser.Math.Distance.Between(this.px, this.py, this.boatX, this.boatY) < 76) {
      prompt = '[E] Board Ferry Boat';
      action = () => {
        this.mode = 'boat';
        this.facing = 1;
        setTouchGamepadMode('boat');
        this.deps.audio.playSfx('rope', 0.08, 0.8);
        if (this.phase === 'deluge' || this.phase === 'escaping') {
          this.phase = 'escaping';
          this.deps.ui.showToast('Steer east into open water!', 3.0);
        } else {
          this.deps.ui.showToast('Use A / D to steer the ferry', 2.6);
        }
        this.updateObjectiveText();
      };
    }

    // 2. Father's Survey Table inside Ila's home courtyard (establishes craft & motivation)
    if (!action && !this.deskInspected && this.phase === 'morning' && Phaser.Math.Distance.Between(this.px, this.py, INTERACTABLES.surveyDesk.x, INTERACTABLES.surveyDesk.y) < 38) {
      prompt = '[E] Inspect Father’s Survey Table';
      action = () => {
        this.deskInspected = true;
        this.deps.audio.playSfx('chime', 0.05, 0.5);
        this.startDialogue([
          {
            speaker: 'Ila',
            text: 'Brass plumb-line, oiled cedar resin, and tide marks from thirty monsoons ago. Father always said Vetravati’s canals breathe if you listen to their stone arches.',
          },
        ]);
      };
    }

    // 3. Rope bollard repair
    if (!action && !this.ropeRepaired && Phaser.Math.Distance.Between(this.px, this.py, INTERACTABLES.ropeBollard.x, INTERACTABLES.ropeBollard.y) < 42) {
      prompt = '[E] Repair Mooring Rope';
      action = () => {
        this.ropeRepaired = true;
        if (this.phase === 'morning') this.phase = 'rope_repaired';
        const devMorning = this.npcs.get('devaki_morning_meet');
        if (devMorning) devMorning.sprite.setVisible(false);
        this.drawClimbables();
        this.deps.audio.playSfx('rope', 0.05, 0.95);
        this.deps.audio.playSfx('chime', 0, 0.5);
        this.deps.ui.showToast('Mooring rope secured — climbable route opened!', 3.0);
        this.updateObjectiveText();
        this.deps.onSaveProgress(this.getSaveSnapshot());
      };
    }

    // 3. Water gate sluice wheel — drains reservoir to expose the impossible sunken tablet below!
    if (!action && !this.gateOpened && Phaser.Math.Distance.Between(this.px, this.py, INTERACTABLES.waterGate.x, INTERACTABLES.waterGate.y) < 52) {
      prompt = '[E] Drain Reservoir Sluice';
      action = () => {
        this.gateOpened = true;
        this.phase = 'gate_opened';
        this.deps.audio.playSfx('gate', 0.04, 0.95);
        if (!this.settings.reducedShake) {
          this.cameras.main.shake(420, 0.004);
        }
        this.tweens.add({
          targets: this.waterGateSprite,
          y: INTERACTABLES.waterGate.y + 3,
          duration: 300,
          yoyo: true,
        });
        this.deps.ui.showToast('Basin drained! Descend the eastern shaft [S] to examine what lies below, or check the Dial.', 3.8);
        this.updateObjectiveText();
        this.deps.onSaveProgress(this.getSaveSnapshot());
      };
    }

    // 3b. Impossible Sunken Relief discovered inside drained reservoir chamber
    if (
      !action &&
      this.gateOpened &&
      !this.reliefInspected &&
      this.phase !== 'deluge' &&
      this.phase !== 'escaping' &&
      Phaser.Math.Distance.Between(this.px, this.py, INTERACTABLES.sunkenRelief.x, INTERACTABLES.sunkenRelief.y) < 56
    ) {
      prompt = '[E] Examine Ancient Sunken Relief';
      action = () => {
        this.reliefInspected = true;
        this.targetSkyDarkness = 0.28;
        this.deps.audio.playSfx('resonance', 0, 0.8);
        if (!this.settings.reducedShake) {
          this.cameras.main.shake(320, 0.004);
        }
        this.startDialogue([
          {
            speaker: 'Ila',
            text: 'Look at this carving... It shows Vetravati’s potter arches already drowned beneath a starless ocean—and the mason’s seal predates our founder’s kingdom by a thousand years.',
          },
          {
            speaker: 'Ila',
            text: 'Why is the sky growing dim outside? I need to reach the Celestial Dial on the upper eastern terrace!',
          },
        ]);
      };
    }

    // 3c. Escape Rescue Choice: Jammed Harbor Arcade Lock during deluge
    if (
      !action &&
      (this.phase === 'deluge' || this.phase === 'escaping') &&
      !this.harborLockReleased &&
      Phaser.Math.Distance.Between(this.px, this.py, INTERACTABLES.harborLock.x, INTERACTABLES.harborLock.y) < 52
    ) {
      prompt = '[E / Strike] Pry Open Jammed Arcade Lock (Free Trapped Artisans)';
      action = () => {
        this.harborLockReleased = true;
        this.deps.audio.playWeaponSfx('clash');
        this.deps.audio.playSfx('gate', 0.06, 0.9);
        this.spawnDebris(INTERACTABLES.harborLock.x, INTERACTABLES.harborLock.y - 12, 14);
        if (!this.deps.save.rescuedSurvivors.includes('Vetravati Harbor Families')) {
          this.deps.save.rescuedSurvivors.push('Vetravati Harbor Families');
        }
        this.deps.onSaveProgress(this.getSaveSnapshot());
        this.deps.ui.showToast('Released the arcade lock! Maran & trapped neighbors reached the ferry boats.', 3.4);
      };
    }

    // 4. Celestial Armillary Dial -> triggers anomaly & catastrophe!
    if (!action && !this.dialInspected && Phaser.Math.Distance.Between(this.px, this.py, INTERACTABLES.celestialDial.x, INTERACTABLES.celestialDial.y) < 50) {
      prompt = '[E] Inspect Celestial Dial';
      action = () => {
        this.dialInspected = true;
        this.phase = 'anomaly';
        this.targetSkyDarkness = 0.48;
        this.deps.audio.playSfx('chime', 0, 0.7);
        this.startDialogue(
          [
            voicedLine('vo_op_dial_stars'),
            { speaker: 'Ila', text: 'The reservoir water is surging upward through the stone wells! Something is wrong—Devaki!' },
          ],
          () => this.triggerCatastrophe()
        );
      };
    }

    // 5. NPCs
    if (!action && this.mode !== 'boat') {
      for (const def of NPCS) {
        const runtime = this.npcs.get(def.id);
        if (!runtime || !runtime.sprite.visible) continue;
        if (Phaser.Math.Distance.Between(this.px, this.py, runtime.x, runtime.y) < 48) {
          prompt = `[E] Speak to ${def.name}`;
          action = () => {
            const isDeluge = this.phase === 'deluge' || this.phase === 'escaping';
            const lines = isDeluge && def.dialogueDeluge ? def.dialogueDeluge : def.dialogueMorning;
            this.startDialogue(lines, () => {
              if (def.id === 'devaki_morning_meet') {
                const dm = this.npcs.get('devaki_morning_meet');
                if (dm) dm.sprite.setVisible(false);
              }
              if (def.id === 'devaki' && !isDeluge) {
                this.devakiSpokenMorning = true;
                this.updateObjectiveText();
              } else if (def.id === 'devaki' && isDeluge) {
                this.devakiSpokenDeluge = true;
                this.updateObjectiveText();
              }
            });
          };
          break;
        }
      }
    }

    this.deps.ui.showInteractPrompt(prompt);
    if (interactPressed && action) {
      action();
    }
  }

  private triggerCatastrophe(): void {
    this.phase = 'deluge';
    this.targetSkyDarkness = 0.96;
    this.targetWaterY = DELUGE_WATER_Y;
    this.deps.audio.playMusic('deluge');
    this.deps.audio.playSfx('rumble', 0.05, 1.0);
    if (!this.settings.reducedShake) {
      this.cameras.main.shake(900, 0.008);
    }

    // Devaki braces at the Harbor Sea-Lock on harbor_quay to hold the escape channel open!
    const dev = this.npcs.get('devaki');
    if (dev) {
      dev.x = 3515;
      dev.y = 254;
      dev.sprite.setPosition(dev.x, dev.y).setFlipX(true);
    }

    this.deps.ui.showToast('The waters are rising! Escape east to the Ferry Terminal!', 4.2);
    this.updateObjectiveText();
    this.deps.onSaveProgress(this.getSaveSnapshot());
  }

  private updateObjectiveText(): void {
    let loc = 'Vetravati — Morning Terrace';
    let obj = 'Explore Vetravati and cross the eastern canal toward Devaki';

    if (this.phase === 'morning') {
      if (this.px > 1250) loc = 'Vetravati — Canal Workshops';
      else if (this.px > 500) loc = 'Vetravati — Festival Market';
      obj = 'Repair the broken mooring rope at the Canal Workshops (East)';
    } else if (this.phase === 'rope_repaired') {
      loc = 'Vetravati — Stepped Reservoir';
      obj = this.devakiSpokenMorning
        ? 'Open the Copper Water Gate on the reservoir island'
        : 'Speak with Devaki at the Stepped Reservoir';
    } else if (this.phase === 'gate_opened') {
      loc = 'Vetravati — Observatory Terrace';
      obj = 'Inspect the Celestial Armillary Dial east of the reservoir';
    } else if (this.phase === 'anomaly') {
      loc = 'Vetravati — The Sky Darkens';
      obj = 'Brace for the rising tide';
    } else if (this.phase === 'deluge') {
      loc = 'Vetravati — The Deluge';
      obj = 'Sprint across the collapsing viaduct and board the eastern Ferry!';
    } else if (this.phase === 'escaping') {
      loc = 'Vetravati Harbor — Open Water';
      obj = 'Steer the ferry east into the ocean as Vetravati submerges';
    } else if (this.phase === 'open_ocean') {
      loc = 'The Endless Ocean';
      obj = 'Every ending remembers a beginning.';
    }

    this.deps.ui.setLocationAndObjective(loc, obj);
  }

  private updateCamera(dt: number): void {
    const cam = this.cameras.main;
    const leadX = this.mode === 'boat' ? 115 : this.facing * 42;
    const targetX = (this.mode === 'boat' ? this.boatX : this.px) + leadX - 320;
    const targetY = (this.mode === 'boat' ? this.boatY - 195 : this.py - 205);

    cam.scrollX = Phaser.Math.Clamp(Phaser.Math.Linear(cam.scrollX, targetX, dt * 4.5), 0, WORLD_WIDTH - 640);
    cam.scrollY = Phaser.Math.Clamp(Phaser.Math.Linear(cam.scrollY, targetY, dt * 4.5), 0, WORLD_HEIGHT - 360);

    // Parallax scroll
    this.skyBg.tilePositionX = cam.scrollX * 0.18;
    this.midBg.tilePositionX = cam.scrollX * 0.44;
    this.midBg.y = 46 - cam.scrollY * 0.12;
  }

  private updateAmbientEntities(dt: number): void {
    // Birds
    for (const b of this.birds) {
      const panic = this.phase === 'deluge' || this.phase === 'escaping';
      b.wingPhase += dt * (panic ? 16 : 9);
      b.x += b.vx * (panic ? 2.4 : 1) * dt;
      b.y += Math.sin(b.wingPhase * 0.35) * (panic ? 28 : 10) * dt;
      if (b.x > WORLD_WIDTH) b.x = 20;
    }

    // Rain
    if (this.rainIntensity > 0.02) {
      for (const r of this.rainDrops) {
        r.y += r.speed * dt;
        r.x -= r.speed * 0.28 * dt;
        if (r.y > 360) {
          r.y = -12;
          r.x = Math.random() * 720;
        }
      }
    }

    // Sunlight dust motes
    for (const m of this.dustMotes) {
      m.phase += dt * 1.4;
      m.x += Math.cos(m.phase) * m.speed * dt;
      m.y -= 3 * dt;
      if (m.y < 30) m.y = 290;
    }

    // Ambient townsfolk & background canal ferry
    const panic = this.phase === 'deluge' || this.phase === 'escaping';
    if (this.bgCanalBoat) {
      this.bgCanalBoat.x += (panic ? 28 : 14) * dt;
      this.bgCanalBoat.y = 294 + Math.sin(this.timeAcc * 1.6) * 1.5;
      if (this.bgCanalBoat.x > 3300) this.bgCanalBoat.x = 240;
      this.bgCanalBoat.setAlpha(panic ? 0.35 : 0.72);
    }
    for (const tf of this.townfolk) {
      const spd = panic ? tf.speed * 2.1 : tf.speed;
      tf.sprite.x += tf.dir * spd * dt;
      if (tf.sprite.x < tf.minX) tf.dir = 1;
      if (tf.sprite.x > tf.maxX) tf.dir = -1;
      tf.sprite.setFlipX(tf.dir < 0);
      if (panic) tf.sprite.setAlpha(0.55);
    }
    for (const diya of this.diyas) {
      const submerged = diya.y > this.globalWaterY && (this.phase === 'deluge' || this.phase === 'escaping');
      diya.setVisible(!submerged);
      diya.setScale(0.95 + Math.sin(this.timeAcc * 9 + diya.x) * 0.08);
    }

    // Droplets & debris
    for (let i = this.droplets.length - 1; i >= 0; i--) {
      const d = this.droplets[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.color !== 0xbef5ff) d.vy += 380 * dt;
      d.life -= dt * 1.4;
      if (d.life <= 0) this.droplets.splice(i, 1);
    }
  }

  private renderLayers(): void {
    const cam = this.cameras.main;
    const isDeluge = this.phase === 'deluge' || this.phase === 'escaping' || this.phase === 'open_ocean';
    this.waterWheelAngle += (isDeluge ? -2.2 : -1.25) * 0.016;

    // 0. Dynamic Inhabited Architecture & Animated Workshop Props
    this.dynamicPropsGraphics.clear();
    drawIlaHomeInterior(this.dynamicPropsGraphics, 24, 276, this.timeAcc);

    // Kashi's spinning Potter's Wheel (x = 642, y = 288)
    this.dynamicPropsGraphics.fillStyle(0x6b3e24, 1);
    this.dynamicPropsGraphics.fillRect(632, 282, 20, 6);
    this.dynamicPropsGraphics.fillStyle(0xa8643c, 1);
    const clayW = 7 + Math.sin(this.timeAcc * 10) * 1.2;
    this.dynamicPropsGraphics.fillRect(Math.round(642 - clayW / 2), 273, Math.round(clayW), 9);

    // Meera's Festival Saffron Loom (x = 1998, y = 278)
    this.dynamicPropsGraphics.lineStyle(2, 0x6b3f23, 1);
    this.dynamicPropsGraphics.strokeRect(1988, 244, 22, 34);
    this.dynamicPropsGraphics.fillStyle(0xd96b38, 0.9);
    this.dynamicPropsGraphics.fillRect(1992, 250, 14, 18 + Math.round(Math.sin(this.timeAcc * 4) * 2));

    // Reversed Bronze Waterwheel at Stepped Reservoir (turns backward!)
    drawWaterWheel(this.dynamicPropsGraphics, 2495, 316, 26, this.waterWheelAngle, true);

    // Impossible Ancient Relief Tablet inside Reservoir Vault (exposed when drained!)
    this.dynamicPropsGraphics.fillStyle(0x283242, 1);
    this.dynamicPropsGraphics.fillRect(2332, 404, 36, 48);
    this.dynamicPropsGraphics.lineStyle(2, this.reliefInspected ? 0xffe29c : 0x7ec8d4, 0.85);
    this.dynamicPropsGraphics.strokeRect(2334, 406, 32, 44);
    // Carved drowned spires & dark sun on tablet face
    this.dynamicPropsGraphics.fillStyle(0x74c6d6, 0.72);
    this.dynamicPropsGraphics.fillRect(2336, 434, 28, 12);
    this.dynamicPropsGraphics.fillStyle(0xe8c488, 0.85);
    this.dynamicPropsGraphics.fillRect(2342, 416, 5, 20);
    this.dynamicPropsGraphics.fillRect(2353, 420, 4, 16);

    // Jammed Harbor Arcade Lock during deluge (visual lock bar before pried open)
    if (!this.harborLockReleased) {
      this.dynamicPropsGraphics.fillStyle(0x8f4e2b, 1);
      this.dynamicPropsGraphics.fillRect(3318, 196, 14, 36);
      this.dynamicPropsGraphics.fillStyle(0xffe08a, 0.9);
      this.dynamicPropsGraphics.fillRect(3316, 212, 18, 4);
    }

    // Bronze Sea-Lock Gate Devaki holds open at Harbor Quay
    this.dynamicPropsGraphics.fillStyle(0x8c6137, 1);
    this.dynamicPropsGraphics.fillRect(3532, isDeluge ? 210 : 226, 8, 44);
    this.dynamicPropsGraphics.fillStyle(0xd8a862, 1);
    this.dynamicPropsGraphics.fillCircle(3536, isDeluge ? 228 : 238, 8);

    // 1. Atmospheric sky darkening & disappearing stars
    this.atmosGraphics.clear();
    if (this.skyDarkness > 0.01) {
      this.atmosGraphics.fillStyle(0x0b1024, this.skyDarkness * 0.84);
      this.atmosGraphics.fillRect(0, 0, 640, 360);

      // Stars appear as dusk deepens, then extinguish one by one during deluge
      for (const s of this.stars) {
        if (this.skyDarkness > 0.25 && this.skyDarkness < s.extinguishAt) {
          const alpha = (0.55 + 0.45 * Math.sin(this.timeAcc * 3 + s.twinklePhase)) * Math.min(1, (this.skyDarkness - 0.25) * 4);
          this.atmosGraphics.fillStyle(0xf8e9c8, alpha);
          this.atmosGraphics.fillRect(s.x, s.y, s.size, s.size);
        }
      }
    }

    // Tint midground & sky subtly as catastrophe approaches
    const tintR = Math.round(Phaser.Math.Linear(255, 110, this.skyDarkness));
    const tintG = Math.round(Phaser.Math.Linear(255, 130, this.skyDarkness));
    const tintB = Math.round(Phaser.Math.Linear(255, 175, this.skyDarkness));
    const worldTint = Phaser.Display.Color.GetColor(tintR, tintG, tintB);
    this.midBg.setTint(worldTint);

    // 2. Water volumes & animated surfaces
    this.waterGraphics.clear();
    const waterColor = isDeluge ? 0x11364c : 0x1d7582;
    const crestColor = isDeluge ? 0x6eaec4 : 0x8be0e2;

    if (isDeluge) {
      this.drawWaterSegment(cam.scrollX - 16, cam.scrollX + 656, this.globalWaterY, WORLD_HEIGHT, waterColor, crestColor);
    } else {
      for (const z of WATER_ZONES) {
        if (z.x + z.w < cam.scrollX - 40 || z.x > cam.scrollX + 680) continue;
        const surfY = z.linkedToGate && this.gateOpened && z.gateSurfaceY ? z.gateSurfaceY : z.baseSurfaceY;
        this.drawWaterSegment(z.x, z.x + z.w, surfY, z.bottomY, waterColor, crestColor);
      }
    }

    // 3. Cloth banners, birds, fish anomaly, droplets, rain
    this.fxGraphics.clear();
    for (const b of CLOTH_BANNERS) {
      const windAmp = isDeluge ? 8 : 2.5;
      const steps = 8;
      this.fxGraphics.lineStyle(2, b.color, 0.92);
      this.fxGraphics.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const bx = Phaser.Math.Linear(b.x1, b.x2, t);
        const sag = Math.sin(t * Math.PI) * 14;
        const flutter = Math.sin(this.timeAcc * (isDeluge ? 9 : 3.5) + t * 5 + b.x1 * 0.02) * windAmp * Math.sin(t * Math.PI);
        const by = Phaser.Math.Linear(b.y1, b.y2, t) + sag + flutter;
        if (i === 0) this.fxGraphics.moveTo(bx, by);
        else this.fxGraphics.lineTo(bx, by);
      }
      this.fxGraphics.strokePath();
    }

    // Birds in world space
    this.fxGraphics.lineStyle(1.5, isDeluge ? 0x181c2b : 0x3b241d, 0.9);
    for (const b of this.birds) {
      if (b.x < cam.scrollX - 20 || b.x > cam.scrollX + 660) continue;
      const flap = Math.sin(b.wingPhase) * 3.5;
      this.fxGraphics.beginPath();
      this.fxGraphics.moveTo(b.x - 5, b.y + flap);
      this.fxGraphics.lineTo(b.x, b.y);
      this.fxGraphics.lineTo(b.x + 5, b.y + flap);
      this.fxGraphics.strokePath();
    }

    // Subtle anomaly: small turquoise fish shimmering in dry stone gutter + starlit reflection in brass water tray
    if (!isDeluge) {
      for (const f of this.fishAnomalies) {
        const hop = Math.abs(Math.sin(this.timeAcc * 4 + f.phase)) * 5;
        this.fxGraphics.fillStyle(0x52c4c7, 0.9);
        this.fxGraphics.fillEllipse(f.x, f.y - hop, 7, 3);
      }
      // Mirror bowl near market plaza reflecting constellations while daylight shines above
      this.fxGraphics.fillStyle(0x0c1630, 0.9);
      this.fxGraphics.fillRect(595, 284, 34, 4);
      this.fxGraphics.fillStyle(0xffe6a8, 0.95);
      this.fxGraphics.fillRect(602, 285, 2, 2);
      this.fxGraphics.fillRect(614, 286, 2, 2);
      this.fxGraphics.fillRect(622, 285, 1.5, 1.5);
    }

    // Dynamic swinging rope segment
    if (this.mode === 'swing') {
      const climb = CLIMBABLES.find((c) => c.id === this.activeClimbId);
      if (climb) {
        this.fxGraphics.lineStyle(2, 0xd8b276, 1);
        this.fxGraphics.beginPath();
        this.fxGraphics.moveTo(climb.x, climb.topY);
        this.fxGraphics.lineTo(this.px, this.py - 22);
        this.fxGraphics.strokePath();
      }
    }

    // Droplets & debris
    for (const d of this.droplets) {
      this.fxGraphics.fillStyle(d.color, Math.max(0, d.life));
      this.fxGraphics.fillRect(d.x, d.y, d.size, d.size);
    }

    // 4. Dynamic lighting (warm morning sunbeams + ferry copper lantern glow + rain streaks in screen space)
    this.lightGraphics.clear();
    this.lightGraphics.setScrollFactor(0);
    if (this.skyDarkness < 0.7) {
      const sunAlpha = (1 - this.skyDarkness / 0.7) * 0.075;
      this.lightGraphics.fillStyle(0xffdf9e, sunAlpha);
      for (let i = 0; i < 4; i++) {
        const rx = 80 + i * 165 - ((cam.scrollX * 0.12) % 165);
        this.lightGraphics.beginPath();
        this.lightGraphics.moveTo(rx, 0);
        this.lightGraphics.lineTo(rx + 68, 0);
        this.lightGraphics.lineTo(rx - 45, 360);
        this.lightGraphics.lineTo(rx - 105, 360);
        this.lightGraphics.closePath();
        this.lightGraphics.fillPath();
      }

      // Floating warm dust motes
      this.lightGraphics.fillStyle(0xffe9b8, sunAlpha * 4.5);
      for (const m of this.dustMotes) {
        this.lightGraphics.fillRect(m.x, m.y, 1.5, 1.5);
      }
    }

    // Ferry bow lantern warm halo (especially atmospheric during deluge!)
    const lanternScreenX = this.boatX + 34 - cam.scrollX;
    const lanternScreenY = this.boatY - 12 - cam.scrollY;
    if (lanternScreenX > -60 && lanternScreenX < 700) {
      const glowAlpha = 0.16 + this.skyDarkness * 0.24 + Math.sin(this.timeAcc * 7) * 0.03;
      this.lightGraphics.fillStyle(0xffb55a, glowAlpha * 0.5);
      this.lightGraphics.fillCircle(lanternScreenX, lanternScreenY, 34);
      this.lightGraphics.fillStyle(0xffe2a8, glowAlpha);
      this.lightGraphics.fillCircle(lanternScreenX, lanternScreenY, 12);
    }

    // Rain streaks
    if (this.rainIntensity > 0.05) {
      this.lightGraphics.lineStyle(1, 0xa8cde0, 0.35 * this.rainIntensity);
      this.lightGraphics.beginPath();
      for (const r of this.rainDrops) {
        this.lightGraphics.moveTo(r.x, r.y);
        this.lightGraphics.lineTo(r.x - r.len * 0.28, r.y + r.len);
      }
      this.lightGraphics.strokePath();
    }
  }

  private drawWaterSegment(x1: number, x2: number, surfaceY: number, bottomY: number, bodyColor: number, crestColor: number): void {
    const isDeluge = this.phase === 'deluge' || this.phase === 'escaping' || this.phase === 'open_ocean';
    drawReflectiveWater(this.waterGraphics, x1, x2, surfaceY, bottomY, bodyColor, crestColor, this.wavePhase, isDeluge ? 3.0 : 2.1, {
      underwaterStars: isDeluge || this.targetSkyDarkness > 0.25,
      starIntensity: isDeluge ? 1 : Math.min(1, this.skyDarkness * 2),
      reflectionTargets: [
        { x: 560, w: 120, color: 0xe39b42, alpha: 0.16 },
        { x: 1380, w: 180, color: 0xd96b38, alpha: 0.16 },
        { x: 2420, w: 150, color: 0xffe29c, alpha: 0.18 },
        { x: this.boatX - 24, w: 48, color: 0xffc66e, alpha: 0.25 },
      ],
    });
  }

  private spawnDust(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.droplets.push({
        x: x + (Math.random() - 0.5) * 12,
        y: y - 2,
        vx: (Math.random() - 0.5) * 44,
        vy: -14 - Math.random() * 24,
        life: 0.45,
        color: 0xe6cdb0,
        size: 2,
      });
    }
  }

  private spawnSplash(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.droplets.push({
        x: x + (Math.random() - 0.5) * 14,
        y,
        vx: (Math.random() - 0.5) * 90,
        vy: -55 - Math.random() * 85,
        life: 0.75,
        color: 0xa8edf2,
        size: 2,
      });
    }
  }

  private spawnDebris(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.droplets.push({
        x: x + (Math.random() - 0.5) * 50,
        y: y + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 80,
        vy: -30 - Math.random() * 60,
        life: 1.1,
        color: i % 2 === 0 ? 0xb57b52 : 0x7d4c34,
        size: 3,
      });
    }
  }

  private updateWindowHandle(): void {
    const tasksCompleted = (this.ropeRepaired ? 1 : 0) + (this.gateOpened ? 1 : 0) + (this.dialInspected ? 1 : 0) + (this.revealTriggered ? 1 : 0);
    if (window.game) {
      window.game.state = {
        screen: !this.isPlaying ? 'title' : this.revealTriggered && !this.freeSailMode ? 'reveal' : this.isPaused ? 'paused' : 'playing',
        score: tasksCompleted * 100,
        lives: 3,
        hp: 100,
        maxHp: 100,
        region: 'vetravati_opening',
        realityState: 'A',
        tidePhase: 'low',
        resonanceCharge: 100,
        phase: this.phase,
        playerMode: this.mode,
        player: {
          x: Math.round(this.px),
          y: Math.round(this.py),
          vx: Math.round(this.vx),
          vy: Math.round(this.vy),
          breath: Math.round(this.breath * 100) / 100,
        },
        waterLevel: Math.round(this.globalWaterY),
        tasksCompleted,
      };
    }
  }
}
