import type {
  AccessibilitySettings,
  ActionKeyId,
  CraftingMaterials,
  Difficulty,
  EndingType,
  EquipmentId,
  KeyBindings,
  RealityState,
  RegionId,
  SaveData,
  TidePhase,
  WeaponTier,
} from './types';

export const DEFAULT_KEYBINDINGS: KeyBindings = {
  left: 'KeyA',
  right: 'KeyD',
  up: 'KeyW',
  down: 'KeyS',
  jump: 'Space',
  crouch: 'KeyC',
  interact: 'KeyE',
  resonance: 'KeyQ',
  bind: 'KeyB',
  preview: 'KeyV',
  spearLight: 'KeyJ',
  spearHeavy: 'KeyK',
  dodge: 'KeyL',
  flare: 'KeyF',
  chart: 'KeyM',
  journal: 'KeyN',
  craft: 'KeyI',
  reset: 'KeyR',
};

export const ACTION_LABELS: Record<ActionKeyId, string> = {
  left: 'Move Left',
  right: 'Move Right',
  up: 'Climb Up / Swim Up',
  down: 'Climb Down / Dive',
  jump: 'Jump / Mantle',
  crouch: 'Crouch',
  interact: 'Interact / Board',
  resonance: 'Resonance Shift',
  bind: 'Bind / Unbind Memory',
  preview: 'Resonance Preview',
  spearLight: 'Spear Thrust',
  spearHeavy: 'Heavy Spear Strike',
  dodge: 'Dodge / Guard',
  flare: 'Lantern Flare',
  chart: 'World Chart',
  journal: 'Survey Journal',
  craft: 'Gear & Crafting',
  reset: 'Safe Puzzle Reset',
};

export const DEFAULT_SETTINGS: AccessibilitySettings = {
  musicVolume: 0.7,
  sfxVolume: 0.8,
  voiceVolume: 0.85,
  voiceLanguage: 'en',
  muted: false,
  reducedShake: false,
  reducedFlash: false,
  extendedBreath: false,
  highContrastPrompts: false,
  navigationAssist: false,
  simplifiedTiming: false,
  holdToSprint: true,
  subtitleSize: 'normal',
  difficulty: 'adventure',
  keybindings: { ...DEFAULT_KEYBINDINGS },
};

export function createDefaultSave(slotId: 1 | 2 | 3 = 1): SaveData {
  return {
    schemaVersion: 4,
    slotId,
    savedAt: '',
    playTimeSeconds: 0,
    phase: 'morning',
    currentRegion: 'vetravati_opening',
    checkpointX: 110,
    checkpointY: 276,
    ropeRepaired: false,
    gateOpened: false,
    dialInspected: false,
    chapter1Completed: false,
    unlockedRegions: ['refuge', 'drowned_capital'],
    completedRegions: [],
    rescuedSurvivors: ['Ketu'],
    equipment: ['rope_spool', 'short_spear', 'lantern'],
    materials: { timber: 3, fibre: 3, metal: 1, resin: 1 },
    boatLevel: 1,
    lanternLevel: 1,
    activeWeapon: 'boatwright',
    completedVoyages: [],
    collectedVoyageRewards: [],
    seenNarrativeEvents: [],
    voyageRescues: [],
    journalIds: ['fact_vetravati_deluge', 'q_disappearing_stars'],
    sideQuests: {
      potter_instrument: 'not_started',
      ketu_nav_marks: 'active',
      ketu_family: 'active',
    },
    navMarksFound: [],
    potterInstrumentFound: false,
    saltArchiveStabilized: false,
    saltFerryFreed: false,
    sanctuaryRestored: false,
    hintLevelUnlocked: {},
    endingReached: null,
    settings: {
      ...DEFAULT_SETTINGS,
      keybindings: { ...DEFAULT_KEYBINDINGS },
    },
  };
}

export interface TideState {
  phase: TidePhase;
  label: string;
  symbol: string;
  waterOffsetY: number;
  progress: number;
}

const TIDE_CYCLE_SECONDS = 80;

export function getTideState(timeSeconds: number, amplitude = 16): TideState {
  const norm = (((timeSeconds % TIDE_CYCLE_SECONDS) + TIDE_CYCLE_SECONDS) % TIDE_CYCLE_SECONDS) / TIDE_CYCLE_SECONDS;
  // norm 0..0.25 low, 0.25..0.5 rising, 0.5..0.75 high, 0.75..1 ebbing
  const wave = Math.sin(norm * Math.PI * 2 - Math.PI / 2); // -1 at norm=0 (low), +1 at norm=0.5 (high)
  // Higher water means SMALLER Y in screen coordinates!
  const waterOffsetY = Math.round(-wave * amplitude);
  if (norm < 0.25) {
    return { phase: 'low', label: 'TIDE: LOW', symbol: '▼', waterOffsetY, progress: norm / 0.25 };
  }
  if (norm < 0.5) {
    return { phase: 'rising', label: 'TIDE: RISING', symbol: '▲', waterOffsetY, progress: (norm - 0.25) / 0.25 };
  }
  if (norm < 0.75) {
    return { phase: 'high', label: 'TIDE: HIGH', symbol: '■', waterOffsetY, progress: (norm - 0.5) / 0.25 };
  }
  return { phase: 'ebbing', label: 'TIDE: EBBING', symbol: '▽', waterOffsetY, progress: (norm - 0.75) / 0.25 };
}

export function getNextRealityState(current: RealityState, allowStateC: boolean): RealityState {
  if (allowStateC) {
    return current === 'A' ? 'B' : current === 'B' ? 'C' : 'A';
  }
  return current === 'A' ? 'B' : 'A';
}

export interface BoxPlatform {
  x: number;
  y: number;
  w: number;
  h: number;
  oneWay?: boolean;
  states?: RealityState[];
}

export interface ResonanceValidationResult {
  allowed: boolean;
  reason?: 'no_charge' | 'blocked';
  adjustedY: number;
}

export const RESONANCE_SHIFT_COST = 20;

export function validateResonanceShift(
  px: number,
  py: number,
  nextState: RealityState,
  platforms: BoxPlatform[],
  charge: number,
  cost = RESONANCE_SHIFT_COST,
  halfW = 7,
  bodyH = 34
): ResonanceValidationResult {
  if (charge < cost) {
    return { allowed: false, reason: 'no_charge', adjustedY: py };
  }
  let adjustedY = py;
  for (const p of platforms) {
    if (p.oneWay) continue;
    const activeInNext = !p.states || p.states.includes(nextState);
    if (!activeInNext) continue;

    const overlaps =
      px + halfW > p.x &&
      px - halfW < p.x + p.w &&
      adjustedY - 2 > p.y &&
      adjustedY - bodyH < p.y + p.h;

    if (overlaps) {
      if (adjustedY - p.y <= 36) {
        adjustedY = p.y;
      } else {
        return { allowed: false, reason: 'blocked', adjustedY: py };
      }
    }
  }
  return { allowed: true, adjustedY };
}

export interface DifficultyModifiers {
  maxHp: number;
  damageMultiplier: number;
  telegraphBonusSeconds: number;
  coyoteSeconds: number;
}

export function getDifficultyModifiers(difficulty: Difficulty, simplifiedTiming: boolean): DifficultyModifiers {
  const baseMaxHp = difficulty === 'story' ? 160 : difficulty === 'challenge' ? 75 : 100;
  const damageMultiplier = difficulty === 'story' ? 0.5 : difficulty === 'challenge' ? 1.45 : 1;
  const telegraphBonusSeconds = (difficulty === 'story' ? 0.35 : 0) + (simplifiedTiming ? 0.35 : 0);
  const coyoteSeconds = simplifiedTiming ? 0.2 : 0.12;
  return { maxHp: baseMaxHp, damageMultiplier, telegraphBonusSeconds, coyoteSeconds };
}

export function canAffordCost(materials: CraftingMaterials, cost: Partial<CraftingMaterials>): boolean {
  return (
    materials.timber >= (cost.timber ?? 0) &&
    materials.fibre >= (cost.fibre ?? 0) &&
    materials.metal >= (cost.metal ?? 0) &&
    materials.resin >= (cost.resin ?? 0)
  );
}

export function isEndingBEligible(save: Pick<SaveData, 'sanctuaryRestored'>): boolean {
  return Boolean(save.sanctuaryRestored);
}

export function formatPlayTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

export function formatKeyCode(code: string): string {
  if (!code) return '?';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code === 'Space') return 'SPACE';
  if (code.startsWith('Arrow')) return code.slice(5).toUpperCase();
  return code.toUpperCase();
}

export function hasProgressInSave(save: SaveData): boolean {
  return Boolean(
    save.savedAt ||
      save.ropeRepaired ||
      save.gateOpened ||
      save.dialInspected ||
      save.chapter1Completed ||
      save.completedRegions.length > 0 ||
      save.playTimeSeconds > 5
  );
}

export function getBestWeaponTier(equipment: EquipmentId[]): WeaponTier {
  if (equipment.includes('resonant_spearhead')) return 'resonant';
  if (equipment.includes('reinforced_harpoon')) return 'harpoon';
  if (equipment.includes('tethered_spear')) return 'tethered';
  return 'boatwright';
}

export function pointToSegmentDistance(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 0.0001) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function evaluateParryWindow(guardHeldSeconds: number, simplifiedTiming: boolean): 'parry' | 'block' {
  const window = simplifiedTiming ? 0.34 : 0.2;
  return guardHeldSeconds <= window ? 'parry' : 'block';
}

export function clampHullCondition(hull: number, delta: number): number {
  return Math.max(0, Math.min(100, Math.round(hull + delta)));
}

export function hydrateSaveData(raw: unknown, slotId: 1 | 2 | 3 = 1): SaveData {
  const base = createDefaultSave(slotId);
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<SaveData>;
  const s = (r.settings && typeof r.settings === 'object' ? r.settings : {}) as Partial<AccessibilitySettings>;
  const m = (r.materials && typeof r.materials === 'object' ? r.materials : {}) as Partial<CraftingMaterials>;
  const kb = (s.keybindings && typeof s.keybindings === 'object' ? s.keybindings : {}) as Partial<KeyBindings>;

  const mergedKeys: KeyBindings = { ...DEFAULT_KEYBINDINGS };
  for (const k of Object.keys(DEFAULT_KEYBINDINGS) as ActionKeyId[]) {
    if (typeof kb[k] === 'string' && kb[k]!.length > 0) {
      mergedKeys[k] = kb[k]!;
    }
  }

  const equipment =
    Array.isArray(r.equipment) && r.equipment.length > 0 ? r.equipment : [...base.equipment];

  return {
    ...base,
    ...r,
    schemaVersion: 4,
    slotId: r.slotId === 2 || r.slotId === 3 ? r.slotId : slotId,
    savedAt: typeof r.savedAt === 'string' ? r.savedAt : '',
    playTimeSeconds: Number.isFinite(r.playTimeSeconds) ? Math.max(0, r.playTimeSeconds as number) : 0,
    currentRegion: (r.currentRegion as RegionId) || base.currentRegion,
    checkpointX: Number.isFinite(r.checkpointX) ? (r.checkpointX as number) : base.checkpointX,
    checkpointY: Number.isFinite(r.checkpointY) ? (r.checkpointY as number) : base.checkpointY,
    unlockedRegions:
      Array.isArray(r.unlockedRegions) && r.unlockedRegions.length > 0 ? r.unlockedRegions : [...base.unlockedRegions],
    completedRegions: Array.isArray(r.completedRegions) ? r.completedRegions : [],
    rescuedSurvivors:
      Array.isArray(r.rescuedSurvivors) && r.rescuedSurvivors.length > 0
        ? r.rescuedSurvivors
        : [...base.rescuedSurvivors],
    equipment,
    activeWeapon:
      r.activeWeapon === 'tethered' ||
      r.activeWeapon === 'harpoon' ||
      r.activeWeapon === 'resonant' ||
      r.activeWeapon === 'boatwright'
        ? r.activeWeapon
        : getBestWeaponTier(equipment),
    completedVoyages: Array.isArray(r.completedVoyages) ? r.completedVoyages : [],
    collectedVoyageRewards: Array.isArray(r.collectedVoyageRewards) ? r.collectedVoyageRewards : [],
    seenNarrativeEvents: Array.isArray(r.seenNarrativeEvents) ? r.seenNarrativeEvents : [],
    voyageRescues: Array.isArray(r.voyageRescues) ? r.voyageRescues : [],
    journalIds: Array.isArray(r.journalIds) && r.journalIds.length > 0 ? r.journalIds : [...base.journalIds],
    navMarksFound: Array.isArray(r.navMarksFound) ? r.navMarksFound : [],
    sideQuests:
      r.sideQuests && typeof r.sideQuests === 'object' ? { ...base.sideQuests, ...r.sideQuests } : { ...base.sideQuests },
    hintLevelUnlocked:
      r.hintLevelUnlocked && typeof r.hintLevelUnlocked === 'object' ? { ...r.hintLevelUnlocked } : {},
    boatLevel: Number.isFinite(r.boatLevel) ? Math.max(1, r.boatLevel as number) : 1,
    lanternLevel: Number.isFinite(r.lanternLevel) ? Math.max(1, r.lanternLevel as number) : 1,
    endingReached:
      r.endingReached === 'carry_the_stories' || r.endingReached === 'hold_the_shore' ? r.endingReached : null,
    materials: {
      timber: Number.isFinite(m.timber) ? Math.max(0, m.timber as number) : base.materials.timber,
      fibre: Number.isFinite(m.fibre) ? Math.max(0, m.fibre as number) : base.materials.fibre,
      metal: Number.isFinite(m.metal) ? Math.max(0, m.metal as number) : base.materials.metal,
      resin: Number.isFinite(m.resin) ? Math.max(0, m.resin as number) : base.materials.resin,
    },
    settings: {
      ...DEFAULT_SETTINGS,
      ...s,
      musicVolume: Number.isFinite(s.musicVolume) ? Math.max(0, Math.min(1, s.musicVolume as number)) : DEFAULT_SETTINGS.musicVolume,
      sfxVolume: Number.isFinite(s.sfxVolume) ? Math.max(0, Math.min(1, s.sfxVolume as number)) : DEFAULT_SETTINGS.sfxVolume,
      voiceVolume: Number.isFinite(s.voiceVolume) ? Math.max(0, Math.min(1, s.voiceVolume as number)) : DEFAULT_SETTINGS.voiceVolume,
      voiceLanguage: s.voiceLanguage === 'hi' || s.voiceLanguage === 'te' ? s.voiceLanguage : 'en',
      difficulty: s.difficulty === 'story' || s.difficulty === 'challenge' ? s.difficulty : 'adventure',
      subtitleSize: s.subtitleSize === 'small' || s.subtitleSize === 'large' ? s.subtitleSize : 'normal',
      keybindings: mergedKeys,
    },
  };
}

export function serializeWithChecksum(save: SaveData): string {
  const payload = JSON.stringify(save);
  let hash = 2166136261;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return JSON.stringify({ v: 3, crc: (hash >>> 0).toString(16), data: save });
}

export function parseAndVerifyEnvelope(rawStr: string, slotId: 1 | 2 | 3): SaveData | null {
  try {
    const parsed = JSON.parse(rawStr);
    if (parsed && typeof parsed === 'object' && 'data' in parsed && 'crc' in parsed) {
      const payload = JSON.stringify(parsed.data);
      let hash = 2166136261;
      for (let i = 0; i < payload.length; i++) {
        hash ^= payload.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
      }
      if ((hash >>> 0).toString(16) !== parsed.crc) {
        return null; // Corrupted envelope!
      }
      return hydrateSaveData(parsed.data, slotId);
    }
    // Legacy un-enveloped save
    if (parsed && typeof parsed === 'object') {
      return hydrateSaveData(parsed, slotId);
    }
    return null;
  } catch {
    return null;
  }
}
