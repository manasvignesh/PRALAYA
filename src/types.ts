export type GameScreen = 'title' | 'playing' | 'paused' | 'reveal' | 'ending' | 'gameover';

export type ChapterPhase =
  | 'morning'
  | 'rope_repaired'
  | 'gate_opened'
  | 'anomaly'
  | 'deluge'
  | 'escaping'
  | 'open_ocean';

export type RegionId =
  | 'vetravati_opening'
  | 'refuge'
  | 'drowned_capital'
  | 'canopy_sea'
  | 'sunken_observatory'
  | 'salt_kingdom'
  | 'abyssal_archive'
  | 'last_shore';

export type RealityState = 'A' | 'B' | 'C';

export type TidePhase = 'low' | 'rising' | 'high' | 'ebbing';

export type Difficulty = 'story' | 'adventure' | 'challenge';

export type SubtitleSize = 'small' | 'normal' | 'large';

export type PlayerMode = 'ground' | 'air' | 'crouch' | 'ledge' | 'climb' | 'swing' | 'swim' | 'boat';

export type EquipmentId =
  | 'survey_instrument'
  | 'rope_spool'
  | 'reinforced_rope'
  | 'lantern'
  | 'short_spear'
  | 'tethered_spear'
  | 'reinforced_harpoon'
  | 'resonant_spearhead'
  | 'current_vane'
  | 'air_vessel'
  | 'relay_buoy';

export type WeaponTier = 'boatwright' | 'tethered' | 'harpoon' | 'resonant';

export type VoiceLanguage = 'en' | 'hi' | 'te';

export type EndingType = 'carry_the_stories' | 'hold_the_shore' | null;

export type ActionKeyId =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'jump'
  | 'crouch'
  | 'interact'
  | 'resonance'
  | 'bind'
  | 'preview'
  | 'spearLight'
  | 'spearHeavy'
  | 'dodge'
  | 'flare'
  | 'chart'
  | 'journal'
  | 'craft'
  | 'reset';

export type KeyBindings = Record<ActionKeyId, string>;

export interface CraftingMaterials {
  timber: number;
  fibre: number;
  metal: number;
  resin: number;
}

export interface AccessibilitySettings {
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  voiceVolume: number; // 0..1
  voiceLanguage: VoiceLanguage;
  muted: boolean;
  reducedShake: boolean;
  reducedFlash: boolean;
  extendedBreath: boolean;
  highContrastPrompts: boolean;
  navigationAssist: boolean;
  simplifiedTiming: boolean;
  holdToSprint: boolean;
  subtitleSize: SubtitleSize;
  difficulty: Difficulty;
  keybindings: KeyBindings;
}

export type QuestStatus = 'not_started' | 'active' | 'completed';

export interface SaveData {
  schemaVersion: number;
  slotId: 1 | 2 | 3;
  savedAt: string;
  playTimeSeconds: number;
  phase: ChapterPhase;
  currentRegion: RegionId;
  checkpointX: number;
  checkpointY: number;
  ropeRepaired: boolean;
  gateOpened: boolean;
  dialInspected: boolean;
  chapter1Completed: boolean;
  unlockedRegions: RegionId[];
  completedRegions: RegionId[];
  rescuedSurvivors: string[];
  equipment: EquipmentId[];
  materials: CraftingMaterials;
  boatLevel: number;
  lanternLevel: number;
  activeWeapon: WeaponTier;
  completedVoyages: string[];
  collectedVoyageRewards: string[];
  seenNarrativeEvents: string[];
  voyageRescues: string[];
  journalIds: string[];
  sideQuests: Record<string, QuestStatus>;
  navMarksFound: string[];
  potterInstrumentFound: boolean;
  saltArchiveStabilized: boolean;
  saltFerryFreed: boolean;
  sanctuaryRestored: boolean;
  hintLevelUnlocked: Record<string, number>;
  endingReached: EndingType;
  settings: AccessibilitySettings;
}

export interface DialogueLine {
  id?: string;
  speaker: string;
  text: string;
  voiceAsset?: string;
  emotion?: string;
  allowRepeat?: boolean;
  cinematicCue?: string;
}

export interface JournalEntry {
  id: string;
  category: 'fact' | 'question' | 'interpretation';
  title: string;
  body: string;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    hp: number;
    maxHp: number;
    region: RegionId;
    realityState: RealityState;
    tidePhase: TidePhase;
    resonanceCharge: number;
    phase: ChapterPhase;
    playerMode: PlayerMode;
    player: { x: number; y: number; vx: number; vy: number; breath: number };
    waterLevel: number;
    tasksCompleted: number;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  travelTo?(region: RegionId): void;
}

declare global {
  interface Window {
    game?: GameHandle;
    pillowfort?: {
      storage?: typeof pillowfort.storage;
      gamepad?: typeof pillowfort.gamepad;
    };
  }
}
