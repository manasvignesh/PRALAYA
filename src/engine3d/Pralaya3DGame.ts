import * as THREE from 'three';
import type {
  AccessibilitySettings,
  DialogueLine,
  EndingType,
  GameHandle,
  GameScreen,
  PlayerMode,
  RealityState,
  RegionId,
  SaveData,
} from '../types';
import { AudioManager } from '../audio';
import { InputTracker, type PolledInput } from '../input';
import { VoiceManager } from '../voiceSystem';
import { VOICE_SCRIPT } from '../voiceScript';
import { UIController } from '../ui';
import { WEAPON_SPECS } from '../weapons';
import { createDefaultSave, getNextRealityState, getTideState, getBestWeaponTier } from '../gameRules';
import type { CraftRecipe } from '../regionsData';
import { createMaterialBank, type MaterialBank } from './materials';
import {
  buildBoatMesh,
  buildCharacterRig,
  buildWandererRig,
  updateCharacterRigAnimation,
  type CharacterRig,
  type WandererRig,
} from './characterRig';
import {
  createResonanceWorldState,
  evaluateCausalWorld,
  getRealityDisplayName,
  isMechanismBound,
  toggleMemoryBind,
  tryShiftWorldReality,
  type ResonanceWorldState,
  type SolidVolume3D,
} from './resonanceSystem';
import {
  OCEAN_WAYPOINTS,
  WORLD_CHAPTERS,
  type BoxGeometryDef,
  type PropDef,
  type WorldChapterDef,
} from './worldChapters';

interface RuntimeSolid {
  def: BoxGeometryDef;
  mesh: THREE.Mesh;
  baseY: number;
  currentOffsetY: number;
  collapsed: boolean;
}

interface RuntimeProp {
  def: PropDef;
  group: THREE.Group;
}

interface RuntimeNpc {
  id: string;
  name: string;
  role: 'devaki' | 'ketu' | 'keeper' | 'markandeya' | 'villager';
  rig: CharacterRig;
  x: number;
  y: number;
  z: number;
  states?: RealityState[];
  dialogueKey: string;
  rescued: boolean;
  optional?: boolean;
}

interface RuntimeEnemy {
  id: string;
  kind: 'echo_eater' | 'meridian_sentinel' | 'archive_warden' | 'keeper_echo';
  name: string;
  group: THREE.Group;
  shieldRing: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  homeX: number;
  homeZ: number;
  patrolRadius: number;
  hp: number;
  maxHp: number;
  shieldedByMechId?: string;
  states?: RealityState[];
  hurtTimer: number;
  stunTimer: number;
  vx: number;
  vz: number;
}

interface OceanCrate {
  id: string;
  mesh: THREE.Mesh;
  x: number;
  z: number;
  collected: boolean;
}

export interface Pralaya3DHost {
  save: SaveData;
  audio: AudioManager;
  voice: VoiceManager;
  ui: UIController;
  input: InputTracker;
  persistSave: () => Promise<void>;
  markMenuMusicEligible: () => void;
}

export class Pralaya3DGame {
  private container: HTMLElement;
  private host: Pralaya3DHost;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private timer: THREE.Timer;
  private mats: MaterialBank;

  private sunLight: THREE.DirectionalLight;
  private fillLight: THREE.HemisphereLight;
  private ilaLantern: THREE.PointLight;
  private starDome: THREE.Points;
  private invertedStarField: THREE.Points;
  private waterMesh: THREE.Mesh;
  private worldGroup = new THREE.Group();
  private oceanGroup = new THREE.Group();
  private previewGroup = new THREE.Group();
  private fxGroup = new THREE.Group();

  private ilaRig: CharacterRig;
  private playerBoat: THREE.Group;
  private wandererRig: WandererRig;

  private screen: GameScreen = 'title';
  private paused = false;
  private oceanMode = false;
  private chapterDef: WorldChapterDef = WORLD_CHAPTERS.vetravati_opening;
  private resWorld: ResonanceWorldState = createResonanceWorldState(false, 1);

  private solids: RuntimeSolid[] = [];
  private props: RuntimeProp[] = [];
  private npcs: RuntimeNpc[] = [];
  private enemies: RuntimeEnemy[] = [];
  private mechCages = new Map<string, THREE.Group>();
  private oceanCrates: OceanCrate[] = [];
  private oceanBeaconMeshes = new Map<RegionId, THREE.Group>();

  // Player kinematics
  private px = -24;
  private py = 1.0;
  private pz = 4;
  private vx = 0;
  private vy = 0;
  private vz = 0;
  private facingYaw = 0;
  private onGround = true;
  private inWater = false;
  private coyoteTimer = 0;
  private jumpBuffer = 0;
  private hp = 6;
  private maxHp = 6;
  private breath = 100;
  private maxBreath = 100;
  private stamina = 100;
  private hurtInvuln = 0;
  private dodgeTimer = 0;
  private dodgeCd = 0;
  private flareTimer = 0;
  private flareCd = 0;
  private attackPhase: 'none' | 'windup' | 'active' | 'recover' = 'none';
  private attackType: 'light' | 'heavy' = 'light';
  private attackTimer = 0;
  private attackHitIds = new Set<string>();
  private hitStopTimer = 0;
  private shakeTimer = 0;

  // Boat / Ocean Sailing state
  private bx = 0;
  private bz = 8;
  private byaw = 0;
  private bspeed = 0;
  private anchored = false;

  // Story / Camera state
  private elapsedSec = 0;
  private camTarget = new THREE.Vector3(0, 1.5, 0);
  private camZoomState: 'dawn' | 'normal' | 'close' | 'wide' | 'sail' | 'leaf' = 'normal';
  private delugeWaterTarget = -1.6;
  private delugeCurrentLevel = -1.6;
  private rescuedMira = false;
  private rescuedKashi = false;
  private quietLeafCutscene = false;
  private leafCutsceneTimer = 0;

  // Dialogue Queue
  private dialogueQueue: DialogueLine[] = [];
  private onDialogueDone: (() => void) | null = null;
  private interactCooldown = 0;
  private saveTickTimer = 0;
  private activeWaterY = -1.6;
  private rafId = 0;
  private disposed = false;

  constructor(container: HTMLElement, host: Pralaya3DHost) {
    this.container = container;
    this.host = host;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.paused = true;
    });
    canvas.addEventListener('webglcontextrestored', () => {
      this.paused = false;
    });

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x16293d);
    this.scene.fog = new THREE.FogExp2(0x264653, 0.008);

    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(42, aspect, 0.25, 280);
    this.camera.position.set(0, 18, 22);

    this.timer = new THREE.Timer();
    this.mats = createMaterialBank();

    this.fillLight = new THREE.HemisphereLight(0xf6c992, 0x162d3d, 0.85);
    this.scene.add(this.fillLight);

    this.sunLight = new THREE.DirectionalLight(0xffe1b5, 1.55);
    this.sunLight.position.set(22, 34, 18);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 110;
    this.sunLight.shadow.camera.left = -24;
    this.sunLight.shadow.camera.right = 24;
    this.sunLight.shadow.camera.top = 24;
    this.sunLight.shadow.camera.bottom = -24;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.ilaLantern = new THREE.PointLight(0xffbe5c, 2.2, 16, 1.4);
    this.scene.add(this.ilaLantern);

    this.starDome = this.createStarField(950, 95, 18, 92, 0xfaf0d7);
    this.scene.add(this.starDome);
    this.invertedStarField = this.createStarField(650, 75, -18, -1.5, 0x9cdbff);
    this.invertedStarField.visible = false;
    this.scene.add(this.invertedStarField);

    const waterGeo = new THREE.PlaneGeometry(320, 320, 96, 96);
    waterGeo.rotateX(-Math.PI / 2);
    this.waterMesh = new THREE.Mesh(waterGeo, this.mats.water);
    this.waterMesh.receiveShadow = true;
    this.scene.add(this.waterMesh);

    this.scene.add(this.worldGroup);
    this.scene.add(this.oceanGroup);
    this.scene.add(this.previewGroup);
    this.scene.add(this.fxGroup);

    this.ilaRig = buildCharacterRig('ila', this.mats);
    this.scene.add(this.ilaRig.root);

    this.playerBoat = buildBoatMesh(this.mats);
    this.playerBoat.visible = false;
    this.scene.add(this.playerBoat);

    this.wandererRig = buildWandererRig(this.mats);
    this.wandererRig.root.visible = false;
    this.scene.add(this.wandererRig.root);

    this.buildOceanWorld();

    window.addEventListener('resize', this.onResize);

    this.loadChapter('vetravati_opening', false);
    this.screen = 'title';
    this.ilaRig.root.visible = false;

    (window as unknown as { renderer: THREE.WebGLRenderer }).renderer = this.renderer;
    (window as unknown as { scene: THREE.Scene }).scene = this.scene;
    window.game = this.buildGameHandle();

    this.loop();
  }

  private createStarField(count: number, radius: number, minY: number, maxY: number, color: number): THREE.Points {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = (i * 1.6180339) % 1;
      const b = (i * 0.7548776) % 1;
      const r = Math.sqrt(b) * radius;
      const theta = a * Math.PI * 2;
      pos[i * 3] = Math.cos(theta) * r;
      pos[i * 3 + 1] = minY + ((i * 17) % 100) * 0.01 * (maxY - minY);
      pos[i * 3 + 2] = Math.sin(theta) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color, size: 0.42, transparent: true, opacity: 0.78 });
    return new THREE.Points(geo, mat);
  }

  private onResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  public startNewGame(): void {
    const slot = this.host.save.slotId || 1;
    const settings = { ...this.host.save.settings };
    this.host.save = createDefaultSave(slot);
    this.host.save.settings = settings;
    this.host.ui.showTitleScreen(false);
    this.screen = 'playing';
    this.paused = false;
    this.loadChapter('vetravati_opening', true);
    void this.host.persistSave();
  }

  public continueGame(): void {
    this.host.ui.showTitleScreen(false);
    this.screen = 'playing';
    this.paused = false;
    const reg = this.host.save.currentRegion || 'vetravati_opening';
    this.loadChapter(reg, false);
  }

  public travelToRegion(region: RegionId): void {
    this.host.ui.closeAllSubModals();
    this.host.ui.showTitleScreen(false);
    this.host.ui.showNextHorizonPrompt(null);
    this.host.ui.hideTitleReveal(true);
    this.host.save.currentRegion = region;
    if (!this.host.save.unlockedRegions.includes(region)) {
      this.host.save.unlockedRegions.push(region);
    }
    this.screen = 'playing';
    this.paused = false;
    this.loadChapter(region, false);
    void this.host.persistSave();
  }

  public launchOpenOcean(fromRegion: RegionId): void {
    const wp = OCEAN_WAYPOINTS.find((w) => w.region === fromRegion) ?? OCEAN_WAYPOINTS[0];
    this.oceanMode = true;
    this.worldGroup.visible = false;
    this.previewGroup.clear();
    this.oceanGroup.visible = true;
    this.ilaRig.root.visible = true;
    this.playerBoat.visible = true;
    this.bx = wp.x + 2.5;
    this.bz = wp.z + 2.5;
    this.byaw = 0;
    this.bspeed = 0;
    this.anchored = false;
    this.camZoomState = 'sail';
    this.scene.background = new THREE.Color(0x0b1f33);
    this.scene.fog = new THREE.FogExp2(0x13304a, 0.0065);
    this.waterMesh.position.y = 0;
    this.activeWaterY = 0;
    this.wandererRig.root.visible = true;
    this.host.ui.setRegionMode(true, this.resWorld.currentState, this.resWorld.allowStateC, false);
    this.host.ui.setLocationAndObjective(
      'Ananta Desha · Open Ocean',
      'Steer with W/A/S/D toward glowing harbour beacons · [Space] Anchor · [E] Dock'
    );
    this.host.audio.playMusic('ocean');
  }

  public pause(): void {
    if (this.screen === 'playing') {
      this.paused = true;
      this.host.ui.showPauseModal(true, 'Paused');
    }
  }

  public resume(): void {
    this.paused = false;
    this.host.ui.showPauseModal(false);
  }

  public restartCurrent(): void {
    this.paused = false;
    this.host.ui.showPauseModal(false);
    this.loadChapter(this.chapterDef.id, false);
  }

  public returnToTitle(): void {
    this.paused = false;
    this.screen = 'title';
    this.oceanMode = false;
    this.quietLeafCutscene = false;
    this.host.voice.stop();
    this.dialogueQueue = [];
    this.host.ui.hideDialogue();
    this.host.ui.setQuietFinaleMode(false);
    this.host.ui.setLetterbox(false);
    this.host.ui.showTitleScreen(true);
    this.loadChapter('vetravati_opening', false);
    this.ilaRig.root.visible = false;
  }

  public advanceDialogue(): void {
    if (this.dialogueQueue.length > 0) {
      this.dialogueQueue.shift();
      this.host.voice.stop();
      if (this.dialogueQueue.length > 0) {
        this.presentCurrentDialogue();
      } else {
        this.host.ui.hideDialogue();
        this.camZoomState = this.oceanMode ? 'sail' : 'normal';
        const cb = this.onDialogueDone;
        this.onDialogueDone = null;
        cb?.();
      }
    }
  }

  public applySettings(settings: AccessibilitySettings): void {
    this.host.audio.updateSettings(settings);
    this.host.voice.updateSettings(settings);
    this.maxBreath = settings.extendedBreath ? 160 : 100;
  }

  public handleCraftRecipe(recipe: CraftRecipe): void {
    const save = this.host.save;
    const cost = recipe.cost;
    if (
      save.materials.timber < (cost.timber ?? 0) ||
      save.materials.fibre < (cost.fibre ?? 0) ||
      save.materials.metal < (cost.metal ?? 0) ||
      save.materials.resin < (cost.resin ?? 0)
    ) {
      this.host.ui.showToast('Not enough salvaged materials yet.');
      return;
    }
    save.materials.timber -= cost.timber ?? 0;
    save.materials.fibre -= cost.fibre ?? 0;
    save.materials.metal -= cost.metal ?? 0;
    save.materials.resin -= cost.resin ?? 0;
    if (recipe.apply === 'boat') save.boatLevel += 1;
    else if (recipe.apply === 'lantern') save.lanternLevel += 1;
    else if (recipe.apply === 'air' && !save.equipment.includes('air_vessel')) {
      save.equipment.push('air_vessel');
    } else if (
      recipe.apply === 'tethered_spear' ||
      recipe.apply === 'reinforced_harpoon' ||
      recipe.apply === 'resonant_spearhead'
    ) {
      if (!save.equipment.includes(recipe.apply)) save.equipment.push(recipe.apply);
    }
    save.activeWeapon = getBestWeaponTier(save.equipment);
    this.host.audio.playUiSfx('open');
    this.host.ui.showToast(`${recipe.name} crafted!`);
    void this.host.persistSave();
  }

  public handleEndingChoice(ending: Exclude<EndingType, null>): void {
    this.host.save.endingReached = ending;
    this.host.ui.showEpilogue(ending, this.host.save);
    void this.host.persistSave();
  }

  private clearWorldMeshes(): void {
    while (this.worldGroup.children.length > 0) {
      const obj = this.worldGroup.children.pop()!;
      obj.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          (c as THREE.Mesh).geometry?.dispose();
        }
      });
    }
    this.previewGroup.clear();
    this.solids = [];
    this.props = [];
    this.npcs = [];
    this.enemies = [];
    this.mechCages.clear();
  }

  public loadChapter(region: RegionId, playDawnOpening: boolean): void {
    this.clearWorldMeshes();
    this.oceanMode = false;
    this.worldGroup.visible = true;
    this.oceanGroup.visible = false;
    this.playerBoat.visible = false;
    this.quietLeafCutscene = false;
    this.host.ui.setQuietFinaleMode(false);
    this.host.ui.setLetterbox(false);

    const def = WORLD_CHAPTERS[region] ?? WORLD_CHAPTERS.refuge;
    this.chapterDef = def;
    this.resWorld = createResonanceWorldState(def.allowStateC, def.maxBinds);
    this.resWorld.currentState = def.initialReality;

    this.scene.background = new THREE.Color(def.skyHorizonColor);
    this.scene.fog = new THREE.FogExp2(def.fogColor, def.fogDensity);
    this.invertedStarField.visible = Boolean(def.hasStarsBelow);
    this.mats.waterUniforms.uUnderwaterStars.value = def.hasStarsBelow ? 1.0 : 0.0;
    this.starDome.visible = region !== 'abyssal_archive';
    this.wandererRig.root.visible = Boolean(def.hasWanderer);

    this.delugeWaterTarget = def.baseWaterY;
    this.delugeCurrentLevel = def.baseWaterY;
    this.activeWaterY = def.baseWaterY;
    this.waterMesh.position.y = def.baseWaterY;

    this.px = def.spawnPos.x;
    this.py = def.spawnPos.y;
    this.pz = def.spawnPos.z;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.hp = this.maxHp;
    this.breath = this.maxBreath;
    this.stamina = 100;
    this.attackPhase = 'none';
    this.ilaRig.root.visible = this.screen === 'playing';
    this.ilaRig.root.position.set(this.px, this.py, this.pz);

    this.rescuedMira = false;
    this.rescuedKashi = false;

    for (const s of def.solids) {
      const geo = new THREE.BoxGeometry(s.w, s.h, s.d);
      // Scale UVs proportionally to real-world block dimensions so masonry stays human-scale
      const uv = geo.attributes.uv;
      const norm = geo.attributes.normal;
      for (let i = 0; i < uv.count; i++) {
        const nx = Math.abs(norm.getX(i));
        const ny = Math.abs(norm.getY(i));
        const uScale = ny > 0.5 ? s.w / 3.4 : nx > 0.5 ? s.d / 3.4 : s.w / 3.4;
        const vScale = ny > 0.5 ? s.d / 3.4 : s.h / 2.4;
        uv.setXY(i, uv.getX(i) * Math.max(1, uScale), uv.getY(i) * Math.max(1, vScale));
      }
      uv.needsUpdate = true;
      const mesh = new THREE.Mesh(geo, this.mats[s.mat]);
      mesh.position.set(s.x, s.y + s.h * 0.5, s.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.worldGroup.add(mesh);
      this.solids.push({ def: s, mesh, baseY: s.y, currentOffsetY: 0, collapsed: false });
    }

    for (const p of def.props) {
      const grp = this.buildPropGroup(p);
      this.worldGroup.add(grp);
      this.props.push({ def: p, group: grp });
    }

    for (const m of def.mechanisms) {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.58, 1.3, 8), this.mats.bronze);
      base.position.set(m.x, m.y + 0.65, m.z);
      base.castShadow = true;
      this.worldGroup.add(base);

      const cage = new THREE.Group();
      cage.position.set(m.x, m.y + 1.5, m.z);
      const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.055, 8, 24), this.mats.boundEmissive);
      const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.045, 8, 24), this.mats.boundEmissive);
      ringB.rotation.x = Math.PI / 2;
      cage.add(ringA, ringB);
      cage.visible = false;
      this.worldGroup.add(cage);
      this.mechCages.set(m.id, cage);
    }

    for (const n of def.npcs) {
      if (n.optional && n.id === 'devaki_hub' && !this.host.save.rescuedSurvivors.includes('Devaki')) continue;
      const rig = buildCharacterRig(n.role, this.mats, n.clothColor);
      rig.root.position.set(n.x, n.y, n.z);
      rig.root.rotation.y = n.rotY ?? 0;
      this.worldGroup.add(rig.root);
      this.npcs.push({
        id: n.id,
        name: n.name,
        role: n.role,
        rig,
        x: n.x,
        y: n.y,
        z: n.z,
        states: n.states,
        dialogueKey: n.dialogueKey,
        rescued: false,
        optional: n.optional,
      });
    }

    for (const e of def.enemies) {
      const grp = this.buildEnemyMesh(e.kind);
      grp.position.set(e.x, e.y, e.z);
      const shieldRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.15, 0.08, 8, 24),
        this.mats.boundEmissive
      );
      shieldRing.rotation.x = Math.PI / 2;
      shieldRing.position.y = 1.1;
      shieldRing.visible = Boolean(e.shieldedByMechId);
      grp.add(shieldRing);
      this.worldGroup.add(grp);
      this.enemies.push({
        id: e.id,
        kind: e.kind,
        name: e.name,
        group: grp,
        shieldRing,
        x: e.x,
        y: e.y,
        z: e.z,
        homeX: e.x,
        homeZ: e.z,
        patrolRadius: e.patrolRadius,
        hp: e.hp,
        maxHp: e.hp,
        shieldedByMechId: e.shieldedByMechId,
        states: e.states,
        hurtTimer: 0,
        stunTimer: 0,
        vx: 0,
        vz: 0,
      });
    }

    this.refreshRealityVisibility();

    const isHub = region === 'refuge';
    const isOpening = region === 'vetravati_opening';
    this.host.ui.setRegionMode(!isOpening, this.resWorld.currentState, def.allowStateC, isHub);
    this.host.ui.setLocationAndObjective(def.chapterTitle, def.subtitle);

    if (region === 'vetravati_opening') {
      this.host.audio.playMusic('morning');
      if (playDawnOpening && this.screen === 'playing') {
        this.camZoomState = 'dawn';
        this.host.ui.setLetterbox(true);
        this.queueDialogue(
          [
            {
              id: 'vo_op_devaki_welcome',
              speaker: 'Devaki',
              emotion: 'warm, mildly teasing',
              text: VOICE_SCRIPT.vo_op_devaki_welcome.text,
            },
            {
              id: 'vo_op_ila_reply',
              speaker: 'Ila',
              text: VOICE_SCRIPT.vo_op_ila_reply.text,
            },
            {
              id: 'vo_op_devaki_tease',
              speaker: 'Devaki',
              text: VOICE_SCRIPT.vo_op_devaki_tease.text,
            },
          ],
          () => {
            this.camZoomState = 'normal';
            this.host.ui.setLetterbox(false);
            this.host.ui.setLocationAndObjective(
              'Vetravati · Canal Quarter',
              'Splice the ferry rope [E] outside Ila’s house, then inspect Vapi Reservoir with Devaki'
            );
          }
        );
      }
    } else if (region === 'refuge' || region === 'last_shore') {
      this.host.audio.playMusic('sanctuary');
    } else {
      this.host.audio.playMusic('ocean');
    }
  }

  private buildOceanWorld(): void {
    for (const wp of OCEAN_WAYPOINTS) {
      const grp = new THREE.Group();
      grp.position.set(wp.x, 0, wp.z);

      const island = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.2, 0.9, 12), this.mats.stone);
      island.position.y = 0.2;
      island.receiveShadow = true;
      grp.add(island);

      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.34, 8.5, 8),
        new THREE.MeshStandardMaterial({
          color: wp.beaconColor,
          emissive: wp.beaconColor,
          emissiveIntensity: 1.2,
          roughness: 0.4,
        })
      );
      pillar.position.y = 4.4;
      grp.add(pillar);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(4.5, 0.14, 8, 28),
        new THREE.MeshBasicMaterial({ color: wp.beaconColor, transparent: true, opacity: 0.65 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.25;
      grp.add(ring);

      this.oceanGroup.add(grp);
      this.oceanBeaconMeshes.set(wp.region, grp);
    }

    const crateCoords = [
      [-14, -12],
      [18, -14],
      [22, 16],
      [-20, 18],
      [-8, -42],
      [12, 34],
    ];
    crateCoords.forEach(([x, z], idx) => {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 1.1), this.mats.teak);
      crate.position.set(x, 0.1, z);
      crate.castShadow = true;
      this.oceanGroup.add(crate);
      this.oceanCrates.push({ id: `crate_${idx}`, mesh: crate, x, z, collected: false });
    });

    this.oceanGroup.visible = false;
  }

  private buildPropGroup(p: PropDef): THREE.Group {
    const g = new THREE.Group();
    g.position.set(p.x, p.y, p.z);
    g.rotation.y = p.rotY ?? 0;
    const sc = p.scale ?? 1;
    g.scale.set(sc, sc, sc);

    switch (p.kind) {
      case 'house': {
        const walls = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.5, 3.6), this.mats.terracotta);
        walls.position.y = 1.25;
        walls.castShadow = true;
        walls.receiveShadow = true;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(3.1, 1.5, 4), this.mats.teak);
        roof.position.y = 3.2;
        roof.rotation.y = Math.PI / 4;
        roof.castShadow = true;
        const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.6, 0.14), this.mats.teak);
        door.position.set(0, 0.8, 1.82);
        g.add(walls, roof, door);
        break;
      }
      case 'market_stall': {
        const table = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.8, 1.4), this.mats.teak);
        table.position.y = 0.4;
        const awning = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 1.8), this.mats.clothSaffron);
        awning.position.set(0, 2.05, 0);
        awning.rotation.x = 0.18;
        const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.45, 8), this.mats.terracotta);
        jar.position.set(-0.6, 1.0, 0);
        g.add(table, awning, jar);
        break;
      }
      case 'pottery': {
        for (let i = 0; i < 4; i++) {
          const pot = new THREE.Mesh(new THREE.SphereGeometry(0.28 + i * 0.04, 10, 8), this.mats.terracotta);
          pot.position.set((i - 1.5) * 0.65, 0.25, (i % 2) * 0.45);
          pot.castShadow = true;
          g.add(pot);
        }
        break;
      }
      case 'banyan':
      case 'tree': {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 3.4, 8), this.mats.bark);
        trunk.position.y = 1.7;
        trunk.castShadow = true;
        g.add(trunk);
        const canopyOffsets: [number, number, number, number][] = [
          [0, 3.8, 0, 2.1],
          [-1.3, 3.2, 0.6, 1.35],
          [1.4, 3.1, -0.5, 1.4],
          [0.2, 4.4, -0.4, 1.2],
        ];
        for (const [cx, cy, cz, cr] of canopyOffsets) {
          const blob = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 1), this.mats.foliage);
          blob.position.set(cx, cy, cz);
          blob.castShadow = true;
          g.add(blob);
        }
        for (let r = 0; r < 4; r++) {
          const root = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 2.8, 6), this.mats.bark);
          root.position.set((r - 1.5) * 0.9, 1.4, 0.7 - (r % 2) * 1.4);
          g.add(root);
        }
        break;
      }
      case 'waterwheel': {
        const wheel = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.16, 8, 16), this.mats.teak);
        wheel.castShadow = true;
        g.add(wheel);
        for (let i = 0; i < 6; i++) {
          const spoke = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.12, 0.25), this.mats.teak);
          spoke.rotation.z = (i * Math.PI) / 6;
          g.add(spoke);
        }
        break;
      }
      case 'sluice_gate': {
        const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.8, 0.35), this.mats.bronze);
        frameL.position.set(-1.1, 1.4, 0);
        const frameR = frameL.clone();
        frameR.position.x = 1.1;
        const gate = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.0, 0.2), this.mats.stone);
        gate.position.y = 1.0;
        g.add(frameL, frameR, gate);
        break;
      }
      case 'observatory_ring': {
        const outer = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.16, 10, 32), this.mats.bronze);
        const inner = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.12, 10, 28), this.mats.gold);
        inner.rotation.y = Math.PI / 3;
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), this.mats.gold);
        outer.castShadow = true;
        g.add(outer, inner, orb);
        break;
      }
      case 'dome': {
        const base = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 2.2, 12), this.mats.stoneRemembered);
        base.position.y = 1.1;
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(2.3, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
          this.mats.stoneRemembered
        );
        dome.position.y = 2.2;
        const finial = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.9, 8), this.mats.gold);
        finial.position.y = 4.7;
        base.castShadow = true;
        dome.castShadow = true;
        g.add(base, dome, finial);
        break;
      }
      case 'pillar':
      case 'arch': {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 3.6, 8), this.mats.stone);
        col.position.y = 1.8;
        col.castShadow = true;
        g.add(col);
        if (p.kind === 'arch') {
          const col2 = col.clone();
          col2.position.x = 2.6;
          const beam = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.55, 0.8), this.mats.stone);
          beam.position.set(1.3, 3.6, 0);
          g.add(col2, beam);
        }
        break;
      }
      case 'lantern_post': {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 6), this.mats.teak);
        post.position.y = 1.1;
        const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), this.mats.lanternGlow);
        lamp.position.y = 2.25;
        g.add(post, lamp);
        break;
      }
      case 'relief_slab': {
        const slab = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.4, 0.45), this.mats.ancestral);
        slab.position.y = 1.2;
        slab.castShadow = true;
        const trim = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.08, 8, 20), this.mats.gold);
        trim.position.set(0, 1.35, 0.26);
        g.add(slab, trim);
        break;
      }
      case 'salt_spire': {
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.85, 4.2, 5), this.mats.salt);
        spire.position.y = 2.1;
        spire.castShadow = true;
        g.add(spire);
        break;
      }
      case 'obelisk': {
        const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.75, 5.2, 4), this.mats.ancestral);
        ob.position.y = 2.6;
        ob.castShadow = true;
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), this.mats.boundEmissive);
        gem.position.y = 5.7;
        g.add(ob, gem);
        break;
      }
      case 'banyan_leaf': {
        const leaf = new THREE.Mesh(
          new THREE.SphereGeometry(2.6, 16, 10),
          new THREE.MeshStandardMaterial({
            color: 0x3b8f5e,
            emissive: 0x164a2e,
            emissiveIntensity: 0.45,
            roughness: 0.45,
          })
        );
        leaf.scale.set(1.6, 0.12, 0.92);
        const aura = new THREE.Mesh(
          new THREE.SphereGeometry(0.42, 14, 12),
          new THREE.MeshBasicMaterial({ color: 0xffefc2 })
        );
        aura.position.set(0.2, 0.55, 0);
        g.add(leaf, aura);
        break;
      }
      default:
        break;
    }
    return g;
  }

  private buildEnemyMesh(kind: RuntimeEnemy['kind']): THREE.Group {
    const g = new THREE.Group();
    if (kind === 'echo_eater') {
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.65, 1), this.mats.ghostPreview);
      core.position.y = 1.05;
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.06, 6, 18), this.mats.boundEmissive);
      halo.position.y = 1.05;
      g.add(core, halo);
    } else {
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 1.8, 8), this.mats.bronze);
      torso.position.y = 1.0;
      torso.castShadow = true;
      const helm = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), this.mats.gold);
      helm.position.y = 2.2;
      g.add(torso, helm);
    }
    return g;
  }

  private refreshRealityVisibility(): void {
    const causal = evaluateCausalWorld(this.resWorld, this.chapterDef.mechanisms, this.chapterDef.baseWaterY);
    const unlockedSet = new Set(causal.unlockedTargets);
    this.delugeWaterTarget = causal.effectiveWaterY;

    for (const s of this.solids) {
      if (s.collapsed) {
        s.mesh.visible = false;
        continue;
      }
      const presentByState = !s.def.states || s.def.states.includes(this.resWorld.currentState);
      const liftedByCausal = Boolean(s.def.causalLiftId && unlockedSet.has(s.def.causalLiftId));
      s.mesh.visible = presentByState || liftedByCausal;
    }

    for (const p of this.props) {
      const show = !p.def.states || p.def.states.includes(this.resWorld.currentState);
      p.group.visible = show;
    }

    for (const n of this.npcs) {
      n.rig.root.visible = !n.states || n.states.includes(this.resWorld.currentState);
    }

    for (const e of this.enemies) {
      if (e.hp <= 0) {
        e.group.visible = false;
        continue;
      }
      e.group.visible = !e.states || e.states.includes(this.resWorld.currentState);
      e.shieldRing.visible = Boolean(e.shieldedByMechId && !unlockedSet.has(e.shieldedByMechId));
    }

    for (const [mechId, cage] of this.mechCages.entries()) {
      cage.visible = isMechanismBound(mechId, this.resWorld);
    }

    const isHub = this.chapterDef.id === 'refuge';
    const isOpening = this.chapterDef.id === 'vetravati_opening';
    this.host.ui.setRegionMode(!isOpening, this.resWorld.currentState, this.resWorld.allowStateC, isHub);
  }

  private updatePreviewGhosts(show: boolean): void {
    this.previewGroup.clear();
    if (!show || this.oceanMode) return;
    const nextState = getNextRealityState(this.resWorld.currentState, this.resWorld.allowStateC);
    for (const s of this.solids) {
      const isNow = !s.def.states || s.def.states.includes(this.resWorld.currentState);
      const isNext = !s.def.states || s.def.states.includes(nextState);
      if (!isNow && isNext) {
        const ghost = new THREE.Mesh(
          new THREE.BoxGeometry(s.def.w, s.def.h, s.def.d),
          this.mats.ghostPreview
        );
        ghost.position.copy(s.mesh.position);
        this.previewGroup.add(ghost);
      }
    }
  }

  private getActiveSolidVolumes(): SolidVolume3D[] {
    const list: SolidVolume3D[] = [];
    for (const s of this.solids) {
      if (!s.mesh.visible || s.collapsed) continue;
      list.push({
        id: s.def.id,
        x: s.def.x,
        y: s.mesh.position.y,
        z: s.def.z,
        w: s.def.w,
        h: s.def.h,
        d: s.def.d,
        states: s.def.states,
      });
    }
    return list;
  }

  private queueDialogue(lines: DialogueLine[], onDone?: () => void): void {
    this.dialogueQueue = lines.map((l) => ({ ...l }));
    this.onDialogueDone = onDone ?? null;
    if (this.dialogueQueue.length > 0) {
      this.camZoomState = 'close';
      this.presentCurrentDialogue();
    }
  }

  private presentCurrentDialogue(): void {
    const line = this.dialogueQueue[0];
    if (!line) return;
    this.host.ui.showDialogue(line);
    this.host.voice.playLine(line);
  }

  private loop = (): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);
    this.timer.update();
    const rawDt = this.timer.getDelta();
    const dt = Math.min(0.1, Math.max(0.001, rawDt));
    this.stepSimulation(dt);
    this.renderer.render(this.scene, this.camera);
  };

  public stepSimulation(dt: number): void {
    this.elapsedSec += dt;
    this.mats.waterUniforms.uTime.value = this.elapsedSec;

    if (this.paused) return;

    if (this.screen === 'title') {
      const orbitA = this.elapsedSec * 0.14;
      this.camera.position.set(Math.sin(orbitA) * 28, 17.5, Math.cos(orbitA) * 24 + 4);
      this.camera.lookAt(4, 2.0, -2);
      this.animatePropsAndWanderer(dt, new Set());
      return;
    }

    const input = this.host.input.poll(this.host.save.settings);
    this.interactCooldown = Math.max(0, this.interactCooldown - dt);

    if (input.pauseJust && this.screen === 'playing' && !this.host.ui.isSubModalOpen()) {
      this.pause();
      return;
    }

    if (this.dialogueQueue.length > 0) {
      if (input.interactJust || input.jumpJust || input.lightJust) {
        this.advanceDialogue();
      }
      this.updateCamera(dt);
      return;
    }

    if (this.host.ui.isSubModalOpen()) {
      this.updateCamera(dt);
      return;
    }

    if (input.chartJust && this.chapterDef.id !== 'vetravati_opening') {
      this.host.ui.openWorldChart();
      return;
    }
    if (input.journalJust && this.chapterDef.id !== 'vetravati_opening') {
      this.host.ui.openJournal();
      return;
    }
    if (input.craftJust && this.chapterDef.id === 'refuge') {
      this.host.ui.openCraftAndRefuge();
      return;
    }

    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      this.updateCamera(dt);
      return;
    }

    if (this.quietLeafCutscene) {
      this.leafCutsceneTimer += dt;
      this.px += dt * 1.4;
      this.facingYaw = Math.PI / 2;
      this.camZoomState = 'leaf';
      this.ilaRig.root.position.set(this.px, this.py, this.pz);
      this.ilaRig.root.rotation.y = this.facingYaw;
      updateCharacterRigAnimation(this.ilaRig, {
        speed: 1.4,
        maxSpeed: 8.5,
        onGround: true,
        inWater: false,
        attackPhase: 'none',
        attackHeavy: false,
        guarding: false,
        resonating: false,
        talking: false,
        time: this.elapsedSec,
      });
      this.updateCamera(dt);
      if (this.leafCutsceneTimer > 7.5) {
        this.quietLeafCutscene = false;
        this.host.ui.setQuietFinaleMode(false);
        this.host.ui.showEndingChoice(this.host.save.sanctuaryRestored);
      }
      return;
    }

    this.host.save.playTimeSeconds += dt;
    this.saveTickTimer += dt;
    if (this.saveTickTimer > 8) {
      this.saveTickTimer = 0;
      void this.host.persistSave();
    }

    if (this.oceanMode) {
      this.stepOceanSailing(dt, input);
    } else {
      this.stepChapterGameplay(dt, input);
    }

    this.updateCamera(dt);
  }

  private stepOceanSailing(dt: number, input: PolledInput): void {
    const hullBonus = 1 + (this.host.save.boatLevel - 1) * 0.16;
    if (input.jumpJust || input.anchorJust) {
      this.anchored = !this.anchored;
      this.host.ui.showToast(this.anchored ? 'Anchor dropped' : 'Anchor raised');
      this.host.audio.playUiSfx('click');
    }

    if (this.anchored) {
      this.bspeed *= Math.max(0, 1 - dt * 5);
    } else {
      const turn = -input.moveX * 1.85 * dt;
      this.byaw += turn;
      const throttle = -input.moveY * 14 * hullBonus;
      const maxSpd = 12.5 * hullBonus;
      this.bspeed = THREE.MathUtils.clamp(this.bspeed + throttle * dt, -4.5, maxSpd);
      this.bspeed *= Math.max(0, 1 - dt * 1.2);
    }

    this.bx += Math.sin(this.byaw) * this.bspeed * dt;
    this.bz += Math.cos(this.byaw) * this.bspeed * dt;
    this.bx = THREE.MathUtils.clamp(this.bx, -75, 75);
    this.bz = THREE.MathUtils.clamp(this.bz, -75, 75);

    const bob = Math.sin(this.elapsedSec * 2.4 + this.bx * 0.15) * 0.12;
    this.playerBoat.position.set(this.bx, bob, this.bz);
    this.playerBoat.rotation.set(Math.sin(this.elapsedSec * 2.1) * 0.04, this.byaw, Math.cos(this.elapsedSec * 1.8) * 0.04);

    this.px = this.bx;
    this.py = bob + 0.55;
    this.pz = this.bz;
    this.ilaRig.root.position.set(this.px, this.py, this.pz);
    this.ilaRig.root.rotation.y = this.byaw;
    updateCharacterRigAnimation(this.ilaRig, {
      speed: 0,
      maxSpeed: 8.5,
      onGround: true,
      inWater: false,
      attackPhase: 'none',
      attackHeavy: false,
      guarding: false,
      resonating: false,
      talking: false,
      time: this.elapsedSec,
    });
    this.ilaLantern.position.set(this.px, this.py + 2.2, this.pz);

    this.wandererRig.root.position.set(Math.sin(this.elapsedSec * 0.22) * 32, -3.4, Math.cos(this.elapsedSec * 0.22) * 28);
    this.wandererRig.root.rotation.y = Math.atan2(
      Math.cos(this.elapsedSec * 0.22) * 32,
      -Math.sin(this.elapsedSec * 0.22) * 28
    );
    this.animateWandererSegments();

    for (const c of this.oceanCrates) {
      if (c.collected) continue;
      c.mesh.position.y = Math.sin(this.elapsedSec * 2 + c.x) * 0.12;
      c.mesh.rotation.y += dt * 0.6;
      const dist = Math.hypot(c.x - this.bx, c.z - this.bz);
      if (dist < 3.0) {
        c.collected = true;
        c.mesh.visible = false;
        this.host.save.materials.timber += 2;
        this.host.save.materials.resin += 1;
        this.host.audio.playUiSfx('open');
        this.host.ui.showToast('Salvaged Timber +2, Resin +1 from floating wreckage');
      }
    }

    let nearestWp: (typeof OCEAN_WAYPOINTS)[number] | null = null;
    let bestD = 999;
    for (const wp of OCEAN_WAYPOINTS) {
      const d = Math.hypot(wp.x - this.bx, wp.z - this.bz);
      if (d < bestD) {
        bestD = d;
        nearestWp = wp;
      }
    }

    if (nearestWp && bestD < 8.5) {
      this.host.ui.showInteractPrompt(`[E] Dock at ${nearestWp.title}`);
      if (input.interactJust && this.interactCooldown <= 0) {
        this.interactCooldown = 0.5;
        this.host.audio.playUiSfx('open');
        this.travelToRegion(nearestWp.region);
      }
    } else if (nearestWp) {
      const dx = Math.round(nearestWp.x - this.bx);
      const dz = Math.round(nearestWp.z - this.bz);
      this.host.ui.showInteractPrompt(null);
      this.host.ui.updateTideAndNav(
        getTideState(this.elapsedSec, 1),
        `Nearest Harbour: ${nearestWp.title} (${dx >= 0 ? 'E' : 'W'}${Math.abs(dx)} / ${dz >= 0 ? 'S' : 'N'}${Math.abs(dz)})`
      );
    }

    this.host.ui.updateHudMeters(dt, 1, false, 1, false, this.hp / this.maxHp);
  }

  private stepChapterGameplay(dt: number, input: PolledInput): void {
    const causal = evaluateCausalWorld(this.resWorld, this.chapterDef.mechanisms, this.delugeWaterTarget);
    const unlockedSet = new Set(causal.unlockedTargets);

    const tide = getTideState(this.elapsedSec, 0.14);
    const desiredWaterY =
      this.chapterDef.id === 'vetravati_opening' && this.host.save.phase === 'deluge'
        ? Math.min(2.6, this.delugeWaterTarget)
        : causal.effectiveWaterY + tide.waterOffsetY * 0.08;
    this.delugeCurrentLevel = THREE.MathUtils.lerp(this.delugeCurrentLevel, desiredWaterY, Math.min(1, dt * 1.6));
    this.activeWaterY = this.delugeCurrentLevel;
    this.waterMesh.position.y = this.activeWaterY;

    if (this.chapterDef.id === 'vetravati_opening' && this.host.save.phase === 'deluge') {
      this.delugeWaterTarget = Math.min(2.55, this.delugeWaterTarget + dt * 0.11);
    }

    for (const s of this.solids) {
      const lifted = Boolean(s.def.causalLiftId && unlockedSet.has(s.def.causalLiftId));
      const targetOffset = lifted ? s.def.causalLiftY ?? 1.4 : 0;
      s.currentOffsetY = THREE.MathUtils.lerp(s.currentOffsetY, targetOffset, Math.min(1, dt * 4.5));
      s.mesh.position.y = s.baseY + s.def.h * 0.5 + s.currentOffsetY;
    }

    // Rotate any astronomical/waterwheel props whose linked mechanism is bound or present!
    const spinIds = new Set<string>();
    for (const m of this.chapterDef.mechanisms) {
      if (isMechanismBound(m.id, this.resWorld) || m.originState === this.resWorld.currentState) {
        spinIds.add(m.id);
      }
    }
    this.animatePropsAndWanderer(dt, spinIds);

    // Resonance Shift [Q]
    if (input.resonanceJust && this.chapterDef.id !== 'vetravati_opening') {
      const next = getNextRealityState(this.resWorld.currentState, this.resWorld.allowStateC);
      const res = tryShiftWorldReality(this.resWorld, next, this.getActiveSolidVolumes(), {
        x: this.px,
        y: this.py,
        z: this.pz,
      });
      if (!res.ok) {
        this.host.ui.showToast(res.reason || 'Cannot shift here!');
      } else {
        this.host.audio.playResonanceChord(next);
        this.refreshRealityVisibility();
        this.host.ui.showToast(`Reality Shifted → ${getRealityDisplayName(next)}`);
      }
    }

    // Resonance Preview [V]
    this.updatePreviewGhosts(input.previewHeld && this.chapterDef.id !== 'vetravati_opening');

    // Memory Binding [B]
    if (input.bindJust && this.chapterDef.mechanisms.length > 0) {
      this.tryBindNearestMechanism();
    }

    // Safe Puzzle Reset [R]
    if (input.resetJust && this.chapterDef.mechanisms.length > 0) {
      this.resWorld.boundIds = [];
      this.resWorld.instability = 0;
      this.refreshRealityVisibility();
      this.host.ui.showToast('Puzzle reset — all bound mechanisms released safely');
    }

    // Lantern Flare [F]
    this.flareCd = Math.max(0, this.flareCd - dt);
    this.flareTimer = Math.max(0, this.flareTimer - dt);
    if (input.flareJust && this.flareCd <= 0) {
      this.flareTimer = 1.6;
      this.flareCd = 4.0;
      this.host.audio.playSfx('flare', 0, 0.8);
      for (const e of this.enemies) {
        if (Math.hypot(e.x - this.px, e.z - this.pz) < 7.5) {
          e.stunTimer = 2.4;
        }
      }
    }
    this.ilaLantern.intensity = this.flareTimer > 0 ? 5.6 : 2.2;
    this.ilaLantern.position.set(this.px, this.py + 1.8, this.pz);

    // Dodge [L / R-Click]
    this.dodgeCd = Math.max(0, this.dodgeCd - dt);
    if (this.dodgeTimer > 0) this.dodgeTimer -= dt;
    if (input.dodgeJust && this.dodgeCd <= 0 && this.stamina >= 18) {
      this.dodgeTimer = 0.28;
      this.dodgeCd = 0.7;
      this.stamina -= 18;
      this.vx = Math.sin(this.facingYaw) * 14;
      this.vz = Math.cos(this.facingYaw) * 14;
      this.host.audio.playWeaponSfx('parry');
    }

    this.stepCombat(dt, input, unlockedSet);
    this.stepPlayerPhysics(dt, input, unlockedSet);
    this.stepEnemies(dt, unlockedSet, causal.activeEchoPullPos);
    this.stepInteractables(input);

    const breathShow = this.inWater || this.breath < this.maxBreath - 1;
    this.host.ui.updateHudMeters(
      dt,
      this.breath / this.maxBreath,
      breathShow,
      this.stamina / 100,
      this.stamina < 98,
      this.hp / this.maxHp,
      this.resWorld.boundIds.length / Math.max(1, this.resWorld.maxBinds)
    );
    this.host.ui.updateTideAndNav(
      this.chapterDef.id === 'vetravati_opening' ? null : tide,
      this.chapterDef.subtitle
    );
  }

  private tryBindNearestMechanism(): void {
    let bestMech: (typeof this.chapterDef.mechanisms)[number] | null = null;
    let bestDist = 999;
    for (const m of this.chapterDef.mechanisms) {
      const d = Math.hypot(m.x - this.px, m.z - this.pz);
      if (d < bestDist) {
        bestDist = d;
        bestMech = m;
      }
    }
    if (!bestMech) return;
    const outcome = toggleMemoryBind(this.resWorld, bestMech, this.chapterDef.mechanisms, bestDist);
    if (outcome.ok) {
      this.host.audio.playResonanceChord(this.resWorld.currentState);
      this.refreshRealityVisibility();
      this.host.ui.showToast(
        outcome.bound
          ? `Memory Bound: ${bestMech.name} now persists across realities!`
          : `Released: ${bestMech.name}`
      );
    } else {
      this.host.ui.showToast(outcome.reason || 'Cannot bind mechanism here');
    }
  }

  private stepCombat(dt: number, input: PolledInput, unlockedSet: Set<string>): void {
    if (this.attackPhase === 'none') {
      if ((input.lightJust || input.heavyJust) && this.dodgeTimer <= 0) {
        this.attackType = input.heavyJust ? 'heavy' : 'light';
        this.attackPhase = 'windup';
        this.attackTimer = this.attackType === 'heavy' ? 0.16 : 0.08;
        this.attackHitIds.clear();
        this.host.audio.playWeaponSfx(this.attackType === 'heavy' ? 'heavy' : 'thrust');
      }
      return;
    }

    this.attackTimer -= dt;
    if (this.attackPhase === 'windup' && this.attackTimer <= 0) {
      this.attackPhase = 'active';
      this.attackTimer = this.attackType === 'heavy' ? 0.18 : 0.12;
    } else if (this.attackPhase === 'active') {
      const spec = WEAPON_SPECS[this.host.save.activeWeapon];
      const range = Math.max(2.6, spec.lengthPx * 0.095);
      const fx = Math.sin(this.facingYaw);
      const fz = Math.cos(this.facingYaw);

      for (const e of this.enemies) {
        if (e.hp <= 0 || !e.group.visible || this.attackHitIds.has(e.id)) continue;
        const dx = e.x - this.px;
        const dz = e.z - this.pz;
        const dist = Math.hypot(dx, dz);
        if (dist > range) continue;
        const dot = (dx * fx + dz * fz) / Math.max(0.01, dist);
        if (dot < -0.1) continue;

        this.attackHitIds.add(e.id);
        const shielded = Boolean(e.shieldedByMechId && !unlockedSet.has(e.shieldedByMechId));
        if (shielded) {
          this.host.audio.playWeaponSfx('parry');
          this.host.ui.showToast('Shielded! Bind the linked mechanism across reality [B] to drop its shield!');
          continue;
        }
        const dmg = this.attackType === 'heavy' ? spec.heavyDamage : spec.lightDamage;
        e.hp -= dmg;
        e.hurtTimer = 0.25;
        e.vx = fx * 9;
        e.vz = fz * 9;
        this.hitStopTimer = 0.04;
        this.shakeTimer = 0.12;
        this.host.audio.playWeaponSfx('clash');
        if (e.hp <= 0) {
          e.group.visible = false;
          this.host.ui.showToast(`${e.name} dispersed cleanly!`);
        }
      }

      if (this.attackTimer <= 0) {
        this.attackPhase = 'recover';
        this.attackTimer = this.attackType === 'heavy' ? 0.22 : 0.14;
      }
    } else if (this.attackPhase === 'recover' && this.attackTimer <= 0) {
      this.attackPhase = 'none';
    }
  }

  private stepPlayerPhysics(dt: number, input: PolledInput, unlockedSet: Set<string>): void {
    const moveLen = Math.hypot(input.moveX, input.moveY);
    const speedBase = input.sprint && this.stamina > 6 ? 10.5 : 7.0;
    if (input.sprint && moveLen > 0.1) {
      this.stamina = Math.max(0, this.stamina - 18 * dt);
    } else {
      this.stamina = Math.min(100, this.stamina + 26 * dt);
    }

    if (this.dodgeTimer <= 0) {
      if (moveLen > 0.05) {
        const nx = input.moveX / moveLen;
        const nz = input.moveY / moveLen;
        this.vx = THREE.MathUtils.lerp(this.vx, nx * speedBase, Math.min(1, dt * 12));
        this.vz = THREE.MathUtils.lerp(this.vz, nz * speedBase, Math.min(1, dt * 12));
        this.facingYaw = Math.atan2(nx, nz);
      } else {
        this.vx = THREE.MathUtils.lerp(this.vx, 0, Math.min(1, dt * 14));
        this.vz = THREE.MathUtils.lerp(this.vz, 0, Math.min(1, dt * 14));
      }
    }

    for (const c of this.chapterDef.currents) {
      if (c.calmedByMechId && unlockedSet.has(c.calmedByMechId)) continue;
      if (Math.hypot(this.px - c.x, this.pz - c.z) < c.radius) {
        this.vx += c.forceX * dt * 2.4;
        this.vz += c.forceZ * dt * 2.4;
      }
    }

    this.inWater = this.py + 0.85 < this.activeWaterY;
    if (this.inWater) {
      this.vy = THREE.MathUtils.lerp(this.vy, input.jumpHeld ? 4.8 : -0.35, Math.min(1, dt * 6));
      this.breath = Math.max(0, this.breath - (this.chapterDef.id === 'abyssal_archive' ? 7.5 : 4.5) * dt);
      if (this.breath <= 0) {
        this.py = this.chapterDef.spawnPos.y;
        this.px = this.chapterDef.spawnPos.x;
        this.pz = this.chapterDef.spawnPos.z;
        this.breath = this.maxBreath;
        this.host.ui.showToast('Returned safely to air pocket');
      }
    } else {
      this.breath = Math.min(this.maxBreath, this.breath + 28 * dt);
      this.coyoteTimer = this.onGround ? 0.14 : Math.max(0, this.coyoteTimer - dt);
      this.jumpBuffer = input.jumpJust ? 0.14 : Math.max(0, this.jumpBuffer - dt);
      if (this.jumpBuffer > 0 && this.coyoteTimer > 0) {
        this.vy = 10.6;
        this.onGround = false;
        this.coyoteTimer = 0;
        this.jumpBuffer = 0;
      }
      this.vy -= 26 * dt;
    }

    const nextX = THREE.MathUtils.clamp(this.px + this.vx * dt, this.chapterDef.bounds.minX, this.chapterDef.bounds.maxX);
    const nextZ = THREE.MathUtils.clamp(this.pz + this.vz * dt, this.chapterDef.bounds.minZ, this.chapterDef.bounds.maxZ);
    let nextY = this.py + this.vy * dt;

    let grounded = false;
    for (const s of this.solids) {
      if (!s.mesh.visible || s.collapsed) continue;
      const minX = s.def.x - s.def.w * 0.5 - 0.35;
      const maxX = s.def.x + s.def.w * 0.5 + 0.35;
      const minZ = s.def.z - s.def.d * 0.5 - 0.35;
      const maxZ = s.def.z + s.def.d * 0.5 + 0.35;
      const topY = s.mesh.position.y + s.def.h * 0.5;
      const botY = s.mesh.position.y - s.def.h * 0.5;

      if (nextX >= minX && nextX <= maxX && nextZ >= minZ && nextZ <= maxZ) {
        const canSwimMantle = this.inWater && (input.jumpHeld || input.jumpJust) && this.py >= topY - 1.55 && this.py <= topY + 0.5;
        if (canSwimMantle || (this.vy <= 0 && this.py >= topY - 1.05 && nextY <= topY + 0.12)) {
          nextY = topY;
          this.vy = 0;
          grounded = true;
        } else if (!s.def.isOneWay && nextY + 0.3 < topY && nextY + 1.4 > botY) {
          this.vx *= -0.2;
          this.vz *= -0.2;
        }
      }
    }

    if (nextY < -4.5) {
      this.px = this.chapterDef.spawnPos.x;
      this.py = this.chapterDef.spawnPos.y + 0.5;
      this.pz = this.chapterDef.spawnPos.z;
      this.vx = 0;
      this.vy = 0;
      this.vz = 0;
      this.host.ui.showToast('Pulled safely back onto solid footing');
      return;
    }

    this.px = nextX;
    this.py = nextY;
    this.pz = nextZ;
    this.onGround = grounded;
    this.hurtInvuln = Math.max(0, this.hurtInvuln - dt);

    this.ilaRig.root.position.set(this.px, this.py, this.pz);
    this.ilaRig.root.rotation.y = this.facingYaw;
    updateCharacterRigAnimation(this.ilaRig, {
      speed: Math.hypot(this.vx, this.vz),
      maxSpeed: 8.5,
      onGround: this.onGround,
      inWater: this.inWater,
      attackPhase: this.attackPhase,
      attackHeavy: this.attackType === 'heavy',
      guarding: this.dodgeTimer > 0,
      resonating: input.previewHeld,
      talking: this.dialogueQueue.length > 0,
      time: this.elapsedSec,
    });
  }

  private stepEnemies(
    dt: number,
    unlockedSet: Set<string>,
    echoPullPos: { x: number; y: number; z: number } | null
  ): void {
    for (const e of this.enemies) {
      if (e.hp <= 0 || !e.group.visible) continue;
      e.hurtTimer = Math.max(0, e.hurtTimer - dt);
      e.stunTimer = Math.max(0, e.stunTimer - dt);

      if (e.stunTimer <= 0) {
        let targetX = this.px;
        let targetZ = this.pz;
        if (e.kind === 'echo_eater' && echoPullPos) {
          targetX = echoPullPos.x;
          targetZ = echoPullPos.z;
        }
        const dx = targetX - e.x;
        const dz = targetZ - e.z;
        const dist = Math.hypot(dx, dz);
        if (dist < e.patrolRadius + 4 && dist > 1.1) {
          const spd = e.kind === 'echo_eater' ? 3.2 : 2.4;
          e.vx = (dx / dist) * spd;
          e.vz = (dz / dist) * spd;
        } else {
          e.vx *= 0.85;
          e.vz *= 0.85;
        }
      } else {
        e.vx *= 0.8;
        e.vz *= 0.8;
      }

      e.x += e.vx * dt;
      e.z += e.vz * dt;
      e.group.position.set(e.x, e.y, e.z);
      e.group.rotation.y += dt * 1.4;
      e.shieldRing.visible = Boolean(e.shieldedByMechId && !unlockedSet.has(e.shieldedByMechId));

      if (e.stunTimer <= 0 && this.hurtInvuln <= 0 && this.dodgeTimer <= 0) {
        if (Math.hypot(e.x - this.px, e.z - this.pz) < 1.35 && Math.abs(e.y - this.py) < 1.8) {
          this.hurtInvuln = 1.1;
          this.hp = Math.max(1, this.hp - 1);
          this.shakeTimer = 0.2;
          this.host.audio.playSfx('hurt', 0, 0.8);
          this.host.ui.showToast('Guard or dodge [L / Right-Click] when creatures surge!');
        }
      }
    }
  }

  private stepInteractables(input: PolledInput): void {
    let prompt: string | null = null;
    let action: (() => void) | null = null;

    for (const item of this.chapterDef.interactables) {
      if (item.states && !item.states.includes(this.resWorld.currentState)) continue;
      if (item.requiresPhase && this.host.save.phase !== item.requiresPhase) continue;
      const d = Math.hypot(item.x - this.px, item.z - this.pz);
      if (d <= item.radius) {
        prompt = item.label;
        action = () => this.triggerInteractable(item);
        break;
      }
    }

    if (!prompt) {
      for (const n of this.npcs) {
        if (!n.rig.root.visible) continue;
        if (Math.hypot(n.x - this.px, n.z - this.pz) < 3.4) {
          prompt = `[E] Speak with ${n.name}`;
          action = () => this.triggerNpcDialogue(n);
          break;
        }
      }
    }

    this.host.ui.showInteractPrompt(prompt);
    if (action && input.interactJust && this.interactCooldown <= 0) {
      this.interactCooldown = 0.4;
      action();
    }
  }

  private triggerInteractable(item: WorldChapterDef['interactables'][number]): void {
    switch (item.kind) {
      case 'rope_repair': {
        this.host.save.ropeRepaired = true;
        this.host.save.phase = 'rope_repaired';
        this.host.audio.playUiSfx('open');
        this.host.ui.showToast('Canal ferry rope spliced!');
        this.host.ui.setLocationAndObjective(
          'Vetravati · Vapi Reservoir',
          'Climb the stepped aqueduct to Devaki and open the auxiliary sluice [E]'
        );
        void this.host.persistSave();
        break;
      }
      case 'water_gate': {
        this.host.save.gateOpened = true;
        this.host.save.phase = 'gate_opened';
        this.delugeWaterTarget = -3.4;
        this.host.audio.playResonanceChord(this.resWorld.currentState);
        this.queueDialogue([
          {
            id: 'vo_op_reservoir_reverse',
            speaker: 'Devaki',
            text: VOICE_SCRIPT.vo_op_reservoir_reverse.text,
          },
          {
            id: 'vo_op_ila_vault_cue',
            speaker: 'Ila',
            text: 'The lower spillway drained — look beneath the aqueduct, Devaki! Carved sandstone stairs lead into an older chamber!',
          },
        ]);
        this.host.ui.setLocationAndObjective(
          'Vetravati · Sub-Reservoir Vault',
          'Descend the northeast vault stairs into the drained stone chamber and examine the carved relief [E]'
        );
        void this.host.persistSave();
        break;
      }
      case 'relief_inspect': {
        this.host.save.dialInspected = true;
        this.host.save.phase = 'deluge';
        this.scene.background = new THREE.Color(0x0b1222);
        this.scene.fog = new THREE.FogExp2(0x101c30, 0.011);
        this.host.audio.playMusic('deluge');
        this.delugeWaterTarget = -0.1;
        const bridge = this.solids.find((s) => s.def.id === 'market_bridge');
        if (bridge) {
          bridge.collapsed = true;
          bridge.mesh.visible = false;
        }
        this.queueDialogue([
          {
            id: 'vo_op_dial_stars',
            speaker: 'Ila',
            text: VOICE_SCRIPT.vo_op_dial_stars.text,
          },
          {
            id: 'vo_op_deluge_relief_truth',
            speaker: 'Ila',
            text: 'This carving is older than our grandparents — yet it shows Vetravati itself drowning beneath endless stars! Quick, up to the terraces — water is surging!',
          },
        ]);
        this.host.ui.setLocationAndObjective(
          'DELUGE — Escape Vetravati!',
          'Rescue Mira & Kashi via the upper terraces, then reach the East Ferry Jetty [E]'
        );
        void this.host.persistSave();
        break;
      }
      case 'rescue_child': {
        if (!this.rescuedMira) {
          this.rescuedMira = true;
          const mira = this.npcs.find((n) => n.id === 'mira_child');
          if (mira) {
            mira.x = 28;
            mira.y = 4.2;
            mira.z = 16;
            mira.rig.root.position.set(28, 4.2, 16);
          }
          this.host.audio.playUiSfx('open');
          this.host.ui.showToast('Mira guided safely to the Harbour Gatehouse!');
        }
        break;
      }
      case 'rescue_kashi': {
        if (!this.rescuedKashi) {
          this.rescuedKashi = true;
          const kashi = this.npcs.find((n) => n.id === 'kashi_opening');
          if (kashi) {
            kashi.x = 27;
            kashi.y = 4.2;
            kashi.z = 15;
            kashi.rig.root.position.set(27, 4.2, 15);
          }
          if (!this.host.save.rescuedSurvivors.includes('Kashi')) {
            this.host.save.rescuedSurvivors.push('Kashi');
          }
          this.host.audio.playUiSfx('open');
          this.host.ui.showToast('Kashi hauled onto high stone above the surge!');
        }
        break;
      }
      case 'harbour_escape': {
        this.host.save.chapter1Completed = true;
        this.host.save.phase = 'open_ocean';
        this.host.save.currentRegion = 'drowned_capital';
        this.camZoomState = 'wide';
        this.host.ui.setLetterbox(true);
        this.queueDialogue(
          [
            {
              id: 'vo_op_deluge_farewell',
              speaker: 'Devaki',
              text: VOICE_SCRIPT.vo_op_deluge_farewell.text,
            },
            {
              id: 'vo_op_ila_protest',
              speaker: 'Ila',
              text: VOICE_SCRIPT.vo_op_ila_protest.text,
            },
            {
              id: 'vo_op_devaki_last',
              speaker: 'Devaki',
              text: VOICE_SCRIPT.vo_op_devaki_last.text,
            },
          ],
          () => {
            this.host.audio.fadeMusicOut(2200);
            this.host.ui.showTitleReveal();
            setTimeout(() => {
              this.host.ui.hideTitleReveal(true);
              this.travelToRegion('drowned_capital');
            }, 3400);
          }
        );
        void this.host.persistSave();
        break;
      }
      case 'bind_mech': {
        if (item.mechId) {
          const mech = this.chapterDef.mechanisms.find((m) => m.id === item.mechId);
          if (mech) {
            const out = toggleMemoryBind(this.resWorld, mech, this.chapterDef.mechanisms, 0);
            this.host.audio.playResonanceChord(this.resWorld.currentState);
            this.refreshRealityVisibility();
            this.host.ui.showToast(
              out.bound
                ? `Memory Bound: ${mech.name} now persists across realities!`
                : out.reason || `Released ${mech.name}`
            );
          }
        }
        break;
      }
      case 'air_pocket': {
        this.breath = this.maxBreath;
        this.host.audio.playUiSfx('open');
        this.host.ui.showToast('Lungs filled at bioluminescent air bell');
        break;
      }
      case 'craft_bench': {
        this.host.ui.openCraftAndRefuge();
        break;
      }
      case 'voyage_helm': {
        this.launchOpenOcean(this.chapterDef.id);
        break;
      }
      case 'seal_switch': {
        this.completeChapterStoryBeat();
        break;
      }
      case 'ending_choice': {
        this.host.ui.showEndingChoice(this.host.save.sanctuaryRestored);
        break;
      }
      case 'witness_leaf': {
        this.quietLeafCutscene = true;
        this.leafCutsceneTimer = 0;
        this.host.ui.setQuietFinaleMode(true);
        this.host.audio.fadeMusicOut(4000);
        this.host.ui.showAmbientCaption(
          'Narrator',
          'Where water ends and stars remain, a single banyan leaf rests upon calm eternity.',
          5.5
        );
        break;
      }
    }
  }

  private completeChapterStoryBeat(): void {
    const id = this.chapterDef.id;
    const save = this.host.save;
    if (!save.completedRegions.includes(id)) save.completedRegions.push(id);
    this.host.audio.playResonanceChord(this.resWorld.currentState);

    if (id === 'drowned_capital') {
      if (!save.unlockedRegions.includes('canopy_sea')) save.unlockedRegions.push('canopy_sea');
      if (!save.rescuedSurvivors.includes('Asha')) save.rescuedSurvivors.push('Asha');
      this.queueDialogue([
        { id: 'vo_dc_instrument', speaker: 'Ila', text: VOICE_SCRIPT.vo_dc_instrument.text },
      ]);
      this.host.ui.showNextHorizonPrompt('canopy_sea');
    } else if (id === 'canopy_sea') {
      if (!save.unlockedRegions.includes('sunken_observatory')) save.unlockedRegions.push('sunken_observatory');
      if (!save.rescuedSurvivors.includes('Vana')) save.rescuedSurvivors.push('Vana');
      if (!save.equipment.includes('tethered_spear')) save.equipment.push('tethered_spear');
      save.activeWeapon = getBestWeaponTier(save.equipment);
      this.queueDialogue([{ id: 'vo_cs_vana_memory', speaker: 'Vana', text: VOICE_SCRIPT.vo_cs_vana_memory.text }]);
      this.host.ui.showNextHorizonPrompt('sunken_observatory');
    } else if (id === 'sunken_observatory') {
      if (!save.unlockedRegions.includes('salt_kingdom')) save.unlockedRegions.push('salt_kingdom');
      if (!save.rescuedSurvivors.includes('Daru')) save.rescuedSurvivors.push('Daru');
      if (!save.equipment.includes('reinforced_harpoon')) save.equipment.push('reinforced_harpoon');
      save.activeWeapon = getBestWeaponTier(save.equipment);
      this.queueDialogue([{ id: 'vo_obs_sentinel', speaker: 'Ila', text: VOICE_SCRIPT.vo_obs_sentinel.text }]);
      this.host.ui.showNextHorizonPrompt('salt_kingdom');
    } else if (id === 'salt_kingdom') {
      if (!save.unlockedRegions.includes('abyssal_archive')) save.unlockedRegions.push('abyssal_archive');
      save.saltFerryFreed = true;
      save.sanctuaryRestored = true;
      if (!save.rescuedSurvivors.includes('Devaki')) save.rescuedSurvivors.push('Devaki');
      if (!save.rescuedSurvivors.includes('Nila')) save.rescuedSurvivors.push('Nila');
      this.queueDialogue([
        { id: 'vo_sk_devaki_reunion', speaker: 'Devaki', text: VOICE_SCRIPT.vo_sk_devaki_reunion.text },
      ]);
      this.host.ui.showNextHorizonPrompt('abyssal_archive');
    } else if (id === 'abyssal_archive') {
      if (!save.unlockedRegions.includes('last_shore')) save.unlockedRegions.push('last_shore');
      if (!save.equipment.includes('resonant_spearhead')) save.equipment.push('resonant_spearhead');
      save.activeWeapon = getBestWeaponTier(save.equipment);
      this.queueDialogue([{ id: 'vo_ab_truth', speaker: 'Ila', text: VOICE_SCRIPT.vo_ab_truth.text }]);
      this.host.ui.showNextHorizonPrompt('last_shore');
    }
    this.host.ui.setRegionMode(true, this.resWorld.currentState, this.chapterDef.allowStateC, false);
    void this.host.persistSave();
  }

  private triggerNpcDialogue(n: RuntimeNpc): void {
    const map: Record<string, DialogueLine[]> = {
      ch1_devaki_intro: [
        { id: 'vo_op_devaki_tease', speaker: 'Devaki', text: VOICE_SCRIPT.vo_op_devaki_tease.text },
      ],
      ch1_kashi_morning: [
        { id: 'vo_op_kashi_morning', speaker: 'Kashi the Potter', text: VOICE_SCRIPT.vo_op_kashi_morning.text },
      ],
      ch1_mira_dream: [
        { id: 'vo_op_dream_child', speaker: 'Child by the Well', text: VOICE_SCRIPT.vo_op_dream_child.text },
      ],
      ch1_festival_musician: [
        { id: 'vo_ch1_hari', speaker: 'Hari', text: 'Hear how the lower drone keeps drifting sharp, Ila? Even bronze strings feel the tide before the wells do.' },
      ],
      ch2_ketu_arrival: [
        { id: 'vo_dc_ketu', speaker: 'Ketu', text: 'Lanterns burning over open fathoms... press [Q] to strip away the illusion, then bind the old bridge gear [B] before shifting back!' },
      ],
      ch2_asha_memory: [
        { id: 'vo_dc_asha', speaker: 'Asha', text: 'You stitched my loom shuttle twenty monsoons ago—wait... you haven’t grown a day! Get the people to Ketu’s skiff!' },
      ],
      hub_ketu: [
        { id: 'vo_hub_ketu', speaker: 'Ketu', text: 'Harbour lines are dry and planks are caulked. Step onto the East Pier whenever you want to sail the open 3D sea.' },
      ],
      hub_kashi: [
        { id: 'vo_hub_kashi', speaker: 'Kashi', text: 'Brought cedar offcuts up to your workbench, Ila! Every island we reach strengthens the spears and hull.' },
      ],
      hub_devaki_reunion: [
        { id: 'vo_sk_devaki_reunion', speaker: 'Devaki', text: VOICE_SCRIPT.vo_sk_devaki_reunion.text },
      ],
      ch3_vana_rescue: [
        { id: 'vo_cs_vana_memory', speaker: 'Vana', text: VOICE_SCRIPT.vo_cs_vana_memory.text },
      ],
      ch4_daru_rings: [
        { id: 'vo_obs_sentinel', speaker: 'Daru', text: 'Bind the western aqueduct wheel in Remembered time [B], then return to the Present! The spinning bronze rings will shatter that Sentinel’s guard.' },
      ],
      ch5_keeper_intro: [
        { id: 'vo_sk_keeper_intro', speaker: 'The Keeper', text: VOICE_SCRIPT.vo_sk_keeper_intro.text },
      ],
      ch5_devaki_reunion: [
        { id: 'vo_sk_devaki_reunion', speaker: 'Devaki', text: VOICE_SCRIPT.vo_sk_devaki_reunion.text },
      ],
      ch5_nila_ferry: [
        { id: 'vo_sk_nila', speaker: 'Nila', text: 'Our salt barge is jammed behind mineral reefs — steady that Keeper pylon from Remembered memory so we can cross!' },
      ],
      ch6_previous_creation: [
        { id: 'vo_ab_truth', speaker: 'Ila', text: VOICE_SCRIPT.vo_ab_truth.text },
      ],
      ch8_markandeya_stars: [
        { id: 'vo_ls_markandeya', speaker: 'Markandeya', text: VOICE_SCRIPT.vo_ls_markandeya.text },
      ],
      ch8_keeper_final: [
        { id: 'vo_ls_keeper_final', speaker: 'The Keeper', text: VOICE_SCRIPT.vo_ls_keeper_final.text },
        { id: 'vo_ls_ila_answer', speaker: 'Ila', text: VOICE_SCRIPT.vo_ls_ila_answer.text },
      ],
    };
    this.queueDialogue(map[n.dialogueKey] ?? [{ speaker: n.name, text: 'The sea listens quietly.' }]);
  }

  private animateWandererSegments(): void {
    this.wandererRig.segments.forEach((seg, i) => {
      seg.position.z = Math.sin(this.elapsedSec * 2.2 - i * 0.65) * (0.28 + i * 0.14);
      seg.rotation.y = Math.cos(this.elapsedSec * 2.2 - i * 0.65) * 0.12;
    });
  }

  private animatePropsAndWanderer(dt: number, rotatingIds: Set<string>): void {
    for (const p of this.props) {
      if (p.def.kind === 'waterwheel' || p.def.kind === 'observatory_ring') {
        const shouldSpin =
          !p.def.spinTargetId || p.def.spinTargetId === 'vapi_reversed' || rotatingIds.has(p.def.spinTargetId);
        if (shouldSpin) {
          const dir = p.def.spinTargetId === 'vapi_reversed' ? -1 : 1;
          p.group.rotation.z += dt * (p.def.kind === 'waterwheel' ? 1.4 : 0.45) * dir;
        }
      } else if (p.def.kind === 'banyan_leaf') {
        p.group.position.y = p.def.y + Math.sin(this.elapsedSec * 1.1) * 0.08;
        p.group.rotation.y = Math.sin(this.elapsedSec * 0.35) * 0.14;
      }
    }
    for (const cage of this.mechCages.values()) {
      if (cage.visible) {
        cage.rotation.y += dt * 1.8;
      }
    }
    if (this.wandererRig.root.visible && !this.oceanMode) {
      this.wandererRig.root.position.set(Math.sin(this.elapsedSec * 0.18) * 18, -3.2, -10 + Math.cos(this.elapsedSec * 0.18) * 10);
      this.animateWandererSegments();
    }
  }

  private updateCamera(dt: number): void {
    const desiredTarget = new THREE.Vector3(this.px, this.py + 1.2, this.pz);
    const offset = new THREE.Vector3(0, 16.5, 18.5);
    if (this.camZoomState === 'dawn') {
      desiredTarget.set(-10 + Math.sin(this.elapsedSec * 0.4) * 6, 2.0, 2);
      offset.set(-8, 12, 16);
    } else if (this.camZoomState === 'close') {
      offset.set(2.2, 6.6, 8.8);
    } else if (this.camZoomState === 'wide') {
      offset.set(0, 23, 27);
    } else if (this.camZoomState === 'sail') {
      offset.set(0, 21, 24);
    } else if (this.camZoomState === 'leaf') {
      desiredTarget.set(60, 0.8, 0);
      offset.set(-6, 9, 14);
    }

    if (this.shakeTimer > 0 && !this.host.save.settings.reducedShake) {
      this.shakeTimer -= dt;
      offset.x += (Math.random() - 0.5) * 0.45;
      offset.y += (Math.random() - 0.5) * 0.35;
    }

    this.camTarget.lerp(desiredTarget, Math.min(1, dt * 6));
    const desiredCamPos = this.camTarget.clone().add(offset);
    this.camera.position.lerp(desiredCamPos, Math.min(1, dt * 5));
    this.camera.lookAt(this.camTarget);

    this.sunLight.position.set(this.camTarget.x + 22, this.camTarget.y + 34, this.camTarget.z + 18);
    this.sunLight.target.position.copy(this.camTarget);
    this.sunLight.target.updateMatrixWorld();
  }

  private buildGameHandle(): GameHandle {
    const self = this;
    return {
      get state() {
        const mode: PlayerMode = self.oceanMode ? 'boat' : self.inWater ? 'swim' : self.onGround ? 'ground' : 'air';
        return {
          screen: self.screen,
          score: self.host.save.completedRegions.length * 100,
          lives: 1,
          hp: self.hp,
          maxHp: self.maxHp,
          region: self.chapterDef.id,
          realityState: self.resWorld.currentState,
          tidePhase: getTideState(self.elapsedSec, 1).phase,
          resonanceCharge: self.resWorld.boundIds.length,
          phase: self.host.save.phase,
          playerMode: mode,
          player: { x: self.px, y: self.py, vx: self.vx, vy: self.vy, breath: self.breath },
          waterLevel: self.activeWaterY,
          tasksCompleted: self.host.save.completedRegions.length,
        };
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds / 0.016));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(stepDt);
        }
        self.renderer.render(self.scene, self.camera);
      },
      pause: () => self.pause(),
      resume: () => self.resume(),
      travelTo: (region: RegionId) => self.travelToRegion(region),
    };
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    this.clearWorldMeshes();
    this.mats.dispose();
    this.renderer.dispose();
  }
}
