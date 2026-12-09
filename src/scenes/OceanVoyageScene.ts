import Phaser from 'phaser';
import type { AudioManager } from '../audio';
import type { UIController } from '../ui';
import type { RegionId, SaveData } from '../types';
import { REGIONS } from '../regionsData';
import { InputTracker } from '../input';
import { setTouchGamepadMode } from '../platform';
import { drawEnhancedWater, ensurePixelArtTextures } from '../artRenderer';

export interface OceanVoyageDeps {
  audio: AudioManager;
  ui: UIController;
  getSave: () => SaveData;
  onSaveProgress: (save: SaveData) => void;
  onArriveRegion: (regionId: Exclude<RegionId, 'vetravati_opening'>) => void;
  onScreenChange: (screen: 'title' | 'playing' | 'paused' | 'ending') => void;
}

interface FloatingSalvage {
  x: number;
  collected: boolean;
  sprite: Phaser.GameObjects.Sprite;
  reward: 'timber' | 'fibre' | 'resin';
}

export class OceanVoyageScene extends Phaser.Scene {
  private deps!: OceanVoyageDeps;
  private targetRegion: Exclude<RegionId, 'vetravati_opening'> = 'drowned_capital';

  private skyTile!: Phaser.GameObjects.TileSprite;
  private waterGraphics!: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private lightGraphics!: Phaser.GameObjects.Graphics;

  private boatSprite!: Phaser.GameObjects.Sprite;
  private ilaSprite!: Phaser.GameObjects.Sprite;
  private wandererSprite!: Phaser.GameObjects.Sprite;
  private jellies: Array<{ sprite: Phaser.GameObjects.Sprite; baseY: number; phase: number }> = [];
  private salvageCrates: FloatingSalvage[] = [];
  private buoySprite!: Phaser.GameObjects.Sprite;
  private spireLandmarkX = 680;
  private spireSurveyed = false;

  private boatX = 110;
  private boatY = 238;
  private boatVx = 0;
  private anchored = false;
  private facing = 1;
  private timeAcc = 0;
  private arrived = false;
  private isPaused = false;
  private droplets: Array<{ x: number; y: number; vx: number; vy: number; life: number; color: number; size: number }> = [];

  private inputTracker = new InputTracker();

  constructor() {
    super({ key: 'OceanVoyageScene' });
  }

  public configure(deps: OceanVoyageDeps): void {
    this.deps = deps;
  }

  public setDestination(regionId: Exclude<RegionId, 'vetravati_opening'>): void {
    this.targetRegion = regionId;
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    this.deps.ui.showPauseModal(paused, 'Paused');
    this.deps.onScreenChange(paused ? 'paused' : 'playing');
    setTouchGamepadMode(paused ? 'menu' : 'boat');
  }

  public init(data?: { regionId?: Exclude<RegionId, 'vetravati_opening'> }): void {
    if (data?.regionId && REGIONS[data.regionId]) {
      this.targetRegion = data.regionId;
    }
    this.boatX = 110;
    this.boatY = 238;
    this.boatVx = 32;
    this.anchored = false;
    this.facing = 1;
    this.timeAcc = 0;
    this.arrived = false;
    this.isPaused = false;
    this.spireSurveyed = false;
    this.droplets = [];
    this.jellies = [];
    this.salvageCrates = [];
  }

  public create(): void {
    const dest = REGIONS[this.targetRegion];
    const save = this.deps.getSave();

    ensurePixelArtTextures(this);
    this.inputTracker.clearTransient();

    this.cameras.main.setBounds(0, 0, 1400, 360);
    this.cameras.main.setBackgroundColor('#0e1c28');
    this.cameras.main.roundPixels = true;

    const skyKey = dest.bgKey === 'bg_mid' ? 'bg_sky' : dest.bgKey;
    this.skyTile = this.add.tileSprite(0, 0, 640, 360, skyKey).setOrigin(0, 0).setScrollFactor(0).setDepth(0);
    this.skyTile.setTileScale(0.35, 0.35);
    this.skyTile.setTint(dest.paletteTint);

    // Distant drowned ruin spire silhouette emerging in mid-ocean
    const landmarkG = this.add.graphics().setDepth(2);
    landmarkG.fillStyle(0x1e2c36, 0.55);
    landmarkG.fillRect(this.spireLandmarkX - 18, 138, 36, 130);
    landmarkG.fillTriangle(
      this.spireLandmarkX - 24,
      138,
      this.spireLandmarkX,
      102,
      this.spireLandmarkX + 24,
      138
    );

    // Massive peaceful Wanderer gliding far beneath waves
    this.wandererSprite = this.add
      .sprite(480, 302, 'px_wanderer')
      .setOrigin(0.5, 0.5)
      .setScale(1.1)
      .setAlpha(0.72)
      .setDepth(5);

    // Luminous Lantern Migration beneath hull
    for (let i = 0; i < 6; i++) {
      const sp = this.add
        .sprite(260 + i * 165, 278 + (i % 3) * 18, 'px_lantern_jelly')
        .setOrigin(0.5, 0.5)
        .setScale(0.85)
        .setAlpha(0.85)
        .setDepth(6);
      this.jellies.push({ sprite: sp, baseY: sp.y, phase: i * 0.9 });
    }

    // Floating Salvage Crates along route
    const crateDefs: Array<{ x: number; reward: 'timber' | 'fibre' | 'resin' }> = [
      { x: 430, reward: 'timber' },
      { x: 890, reward: 'resin' },
    ];
    for (const cd of crateDefs) {
      const sp = this.add.sprite(cd.x, 240, 'px_salvage_crate').setOrigin(0.5, 0.65).setDepth(8);
      this.salvageCrates.push({ x: cd.x, collected: false, sprite: sp, reward: cd.reward });
    }

    // Destination Harbor Buoy
    this.buoySprite = this.add.sprite(1220, 232, 'px_nav_mark').setOrigin(0.5, 0.7).setScale(1.25).setDepth(8);

    // Boat + Ila seated inside
    this.boatSprite = this.add.sprite(this.boatX, this.boatY, 'ferry_boat').setOrigin(0.5, 0.78).setScale(0.28).setDepth(10);
    if (save.boatLevel > 1) this.boatSprite.setTint(0xffedd2);
    this.ilaSprite = this.add.sprite(this.boatX - 4, this.boatY - 8, 'ila_idle').setOrigin(0.5, 1).setScale(0.135).setDepth(9.5);

    this.waterGraphics = this.add.graphics().setDepth(11);
    this.fxGraphics = this.add.graphics().setDepth(12);
    this.lightGraphics = this.add.graphics().setScrollFactor(0).setDepth(13);

    this.deps.audio.unlock();
    this.deps.audio.setSubmerged(false);
    this.deps.audio.playMusic('ocean');
    this.deps.ui.showTitleScreen(false);
    this.deps.ui.showInteractPrompt(null);
    this.deps.ui.setRegionMode(false);
    this.deps.ui.setLocationAndObjective(
      `Open Sea — Sailing to ${dest.name}`,
      'Steer east [D / Right] across the sea • Collect floating salvage [E] • Dock at the eastern beacon'
    );
    this.deps.ui.showToast(`Setting Sail for ${dest.name}`, 3.0);
    this.deps.onScreenChange('playing');
    setTouchGamepadMode('boat');
  }

  public update(_time: number, delta: number): void {
    if (this.isPaused || this.arrived || !this.scene.isActive()) return;
    const dt = Math.min(0.05, delta / 1000);
    this.timeAcc += dt;

    const save = this.deps.getSave();
    save.playTimeSeconds += dt;
    const input = this.inputTracker.poll(save.settings);

    if (input.pauseJust) {
      this.setPaused(true);
      return;
    }

    if (input.anchorJust) {
      this.anchored = !this.anchored;
      this.deps.audio.playSfx('rope', 0.1, 0.7);
      this.deps.ui.showToast(this.anchored ? 'Anchor dropped' : 'Anchor weighed', 1.4);
    }

    const speedBonus = 1 + (save.boatLevel - 1) * 0.24;
    const sprintMult = input.sprint ? 1.35 : 1;
    const targetVx = this.anchored ? 0 : (input.moveX * 130 + 18) * speedBonus * sprintMult;
    this.boatVx = Phaser.Math.Linear(this.boatVx, targetVx, dt * 2.5);
    this.boatX = Phaser.Math.Clamp(this.boatX + this.boatVx * dt, 45, 1280);
    if (Math.abs(input.moveX) > 0) this.facing = input.moveX;

    const waveY = 238 + Math.sin(this.timeAcc * 2.2 + this.boatX * 0.02) * 3;
    this.boatY = waveY;
    this.boatSprite.setPosition(Math.round(this.boatX), Math.round(this.boatY));
    this.boatSprite.setAngle(Math.sin(this.timeAcc * 2) * 2.4 + this.boatVx * 0.025);

    this.ilaSprite.setPosition(Math.round(this.boatX - 4), Math.round(this.boatY - 8));
    this.ilaSprite.setFlipX(this.facing < 0);
    this.ilaSprite.setAngle(this.boatSprite.angle);

    // Wake droplets
    if (Math.abs(this.boatVx) > 18 && Math.random() < 0.4) {
      this.droplets.push({
        x: this.boatX - Math.sign(this.boatVx) * 38,
        y: this.boatY + 2,
        vx: -this.boatVx * 0.25,
        vy: -12 - Math.random() * 14,
        life: 0.7,
        color: 0xdff6fa,
        size: 2,
      });
    }

    // Animate sea creatures & floating crates
    this.wandererSprite.x += 18 * dt;
    this.wandererSprite.y = 302 + Math.sin(this.timeAcc * 1.1) * 6;
    if (this.wandererSprite.x > 1480) this.wandererSprite.x = -100;

    for (const j of this.jellies) {
      j.phase += dt * 2.2;
      j.sprite.y = j.baseY + Math.sin(j.phase) * 7;
    }

    for (const c of this.salvageCrates) {
      if (!c.collected) {
        c.sprite.y = 238 + Math.sin(this.timeAcc * 2.4 + c.x * 0.03) * 3;
      }
    }

    this.buoySprite.y = 234 + Math.sin(this.timeAcc * 2.1) * 3;

    // Interactions
    let prompt: string | null = null;
    let action: (() => void) | null = null;

    if (this.boatX >= 1150) {
      prompt = `[E] Dock at ${REGIONS[this.targetRegion].name}`;
      action = () => this.arrive();
    } else {
      for (const c of this.salvageCrates) {
        if (!c.collected && Math.abs(this.boatX - c.x) < 62) {
          prompt = `[E] Net Floating Salvage (${c.reward.toUpperCase()})`;
          action = () => {
            c.collected = true;
            c.sprite.setVisible(false);
            save.materials[c.reward] += 1;
            this.deps.onSaveProgress(save);
            this.deps.audio.playSfx('chime', 0.08, 0.7);
            this.deps.ui.showToast(`Recovered +1 ${c.reward}!`, 2.0);
          };
          break;
        }
      }
      if (!action && !this.spireSurveyed && Math.abs(this.boatX - this.spireLandmarkX) < 68) {
        prompt = '[E] Survey Sunken Spire Landmark';
        action = () => {
          this.spireSurveyed = true;
          save.materials.fibre += 1;
          this.deps.onSaveProgress(save);
          this.deps.audio.playSfx('chime', 0.04, 0.65);
          this.deps.ui.showToast('Sunken Spire logged — carved water-marks match Vetravati (+1 Fibre)', 3.2);
        };
      }
    }

    this.deps.ui.showInteractPrompt(prompt);
    if (input.interactJust && action) action();
    if (this.arrived || !this.scene.isActive()) return;

    // Auto-arrive upon sailing past the harbor buoy
    if (this.boatX >= 1235) {
      this.arrive();
      return;
    }

    // Camera follow
    const cam = this.cameras.main;
    const targetCamX = Phaser.Math.Clamp(this.boatX + 95 - 320, 0, 1400 - 640);
    cam.scrollX = Phaser.Math.Linear(cam.scrollX, targetCamX, dt * 4.5);
    this.skyTile.tilePositionX = cam.scrollX * 0.22;

    // Render water & FX
    this.waterGraphics.clear();
    const dest = REGIONS[this.targetRegion];
    drawEnhancedWater(
      this.waterGraphics,
      cam.scrollX - 16,
      cam.scrollX + 656,
      238,
      360,
      dest.waterColor,
      dest.crestColor,
      this.timeAcc * 2.5,
      3.0,
      0xffe4b8
    );

    this.fxGraphics.clear();
    for (let i = this.droplets.length - 1; i >= 0; i--) {
      const d = this.droplets[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.life -= dt * 1.5;
      if (d.life <= 0) {
        this.droplets.splice(i, 1);
      } else {
        this.fxGraphics.fillStyle(d.color, Math.max(0, d.life));
        this.fxGraphics.fillRect(d.x, d.y, d.size, d.size);
      }
    }

    // Bow lantern warm glow
    this.lightGraphics.clear();
    const lx = this.boatX + 36 - cam.scrollX;
    const ly = this.boatY - 14;
    this.lightGraphics.fillStyle(0xffbe6b, 0.2);
    this.lightGraphics.fillCircle(lx, ly, 28 + (save.lanternLevel - 1) * 10);

    this.deps.ui.updateHudMeters(dt, 1, false, 1, false);
  }

  private arrive(): void {
    if (this.arrived) return;
    this.arrived = true;
    this.deps.ui.showInteractPrompt(null);
    this.deps.audio.playSfx('rope', 0.05, 0.75);
    this.deps.onArriveRegion(this.targetRegion);
  }
}
