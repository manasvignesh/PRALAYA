import type {
  CraftingMaterials,
  DialogueLine,
  EquipmentId,
  JournalEntry,
  RealityState,
  RegionId,
} from './types';
import type { MusicTrack } from './audio';
import { voicedLine } from './voiceScript';

export type CreatureKind =
  | 'wanderer'
  | 'reef_stalker'
  | 'echo_eater'
  | 'drift_swarm'
  | 'shell_sentinel'
  | 'forgotten_guardian'
  | 'lantern_migration';

export interface RegionPlatform {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'stone' | 'wood' | 'root' | 'salt' | 'coral' | 'memory';
  oneWay?: boolean;
  /** Which Reality States this platform exists in. Omit = exists in all states. */
  states?: RealityState[];
}

export interface RegionClimbable {
  id: string;
  x: number;
  topY: number;
  bottomY: number;
  kind: 'ladder' | 'rope';
  /** Shared ropes persist across all reality states! */
  shared?: boolean;
  swingable?: boolean;
  states?: RealityState[];
}

export interface ResonanceAnchorDef {
  id: string;
  x: number;
  y: number;
  supportsStateC?: boolean;
  label: string;
}

export interface RegionWaterGateDef {
  id: string;
  x: number;
  y: number;
  states?: RealityState[];
  /** Activating this gate changes water level across linked states */
  newWaterY: number;
  label: string;
}

export interface CurrentVolumeDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  states?: RealityState[];
}

export interface AirPocketDef {
  id: string;
  x: number;
  y: number;
  radius: number;
}

export interface CarryObjectDef {
  id: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  label: string;
  targetLabel: string;
  states?: RealityState[];
}

export interface CreatureDef {
  id: string;
  kind: CreatureKind;
  x: number;
  y: number;
  patrolMinX: number;
  patrolMaxX: number;
  hp: number;
  /** Optional: changes route or only active in given reality states */
  states?: RealityState[];
  isBoss?: boolean;
  bossName?: string;
}

export interface RegionNpcDef {
  id: string;
  name: string;
  spriteKey: 'devaki' | 'ketu' | 'villager' | 'keeper' | 'markandeya';
  x: number;
  y: number;
  flipX?: boolean;
  requiresSurvivor?: string;
  dialogue: DialogueLine[];
}

export interface RegionObjectiveNode {
  id: string;
  x: number;
  y: number;
  label: string;
  kind:
    | 'equipment'
    | 'seal'
    | 'archive'
    | 'survivor'
    | 'sanctuary'
    | 'leaf'
    | 'nav_mark'
    | 'instrument'
    | 'stabilize'
    | 'ferry_rescue';
  states?: RealityState[];
  dialogue?: DialogueLine[];
  rewardMaterials?: Partial<CraftingMaterials>;
  unlockJournal?: string;
  navMarkId?: string;
}

export interface RegionHintSet {
  title: string;
  observation: string;
  directional: string;
  solution: string;
}

export interface SideQuestDef {
  id: string;
  title: string;
  giver: string;
  desc: string;
}

export interface RegionDef {
  id: Exclude<RegionId, 'vetravati_opening'>;
  name: string;
  shortName: string;
  chapterTitle: string;
  subtitle: string;
  chartBearing: string;
  chartX: number;
  chartY: number;
  bgKey: string;
  music: MusicTrack;
  worldWidth: number;
  worldHeight: number;
  waterY: number;
  tidalAmplitude: number;
  waterColor: number;
  crestColor: number;
  ambientDarkness: number;
  paletteTint: number;
  allowStateC: boolean;
  weather: 'clear' | 'mist' | 'rain' | 'twilight' | 'abyss' | 'cosmic';
  spawnX: number;
  spawnY: number;
  boatDockX: number;
  unlocksRegion?: RegionId;
  unlocksEquipment?: EquipmentId;
  rescuesSurvivor?: string;
  completionJournalId?: string;
  platforms: RegionPlatform[];
  climbables: RegionClimbable[];
  anchors: ResonanceAnchorDef[];
  waterGates: RegionWaterGateDef[];
  currents: CurrentVolumeDef[];
  airPockets: AirPocketDef[];
  carryObjects: CarryObjectDef[];
  creatures: CreatureDef[];
  npcs: RegionNpcDef[];
  nodes: RegionObjectiveNode[];
  bossEncounter?: {
    name: string;
    subtitle: string;
    sealsRequired: number;
    creatureId?: string;
    keeperPulseHazard?: boolean;
  };
}

export const EQUIPMENT_INFO: Record<EquipmentId, { name: string; desc: string }> = {
  survey_instrument: {
    name: 'Survey Instrument',
    desc: 'Press [Q] near Resonance Anchors to shift reality states; hold [V] to preview incoming geometry. Costs 20 Resonance Charge (recharges at anchors or the boat).',
  },
  rope_spool: {
    name: 'Hemp Rope Spool',
    desc: 'Allows climbing vertical ropes, swinging across gaps, and securing shared lines across reality states.',
  },
  reinforced_rope: {
    name: 'Reinforced Banyan Rope',
    desc: 'Strong braided cordage for rapid climbing, wider swings, and cross-state anchors.',
  },
  lantern: {
    name: 'Copper Survey Lantern',
    desc: 'Press [F] for a Lantern Flare that illuminates abyssal depths and deters Reef Stalkers & Echo Eaters.',
  },
  short_spear: {
    name: "Boatwright's Spear",
    desc: 'Ash-and-copper spear carried across every voyage. Left-Click / [J] thrusts; Right-Click / [L] parries or guards.',
  },
  tethered_spear: {
    name: 'Tethered Spear',
    desc: 'Hooked point on braided banyan cord. Casts further to snag distant floating salvage, chimes, and wooden latches.',
  },
  reinforced_harpoon: {
    name: 'Reinforced Harpoon',
    desc: 'Barbed bronze sea-harpoon. Hold Guard [Right-Click / L] underwater to anchor yourself against heavy currents.',
  },
  resonant_spearhead: {
    name: 'Resonant Spearhead',
    desc: 'Tuning-forked quartz tip forged with Devaki’s notes. Disrupts armoured Keeper constructs mid-telegraph.',
  },
  current_vane: {
    name: 'Bronze Current Vane',
    desc: 'Reveals underwater flow currents with golden directional streaks and harmonizes Observatory water gates.',
  },
  air_vessel: {
    name: 'Sealed Air Vessel',
    desc: 'Doubles underwater breath capacity for exploring the Abyssal Archive.',
  },
  relay_buoy: {
    name: 'Archive Relay Buoy',
    desc: 'Stabilizes deep-sea anchor seals and grants passage to The Last Shore.',
  },
};

export interface CraftRecipe {
  id: string;
  name: string;
  desc: string;
  cost: Partial<CraftingMaterials>;
  apply: 'boat' | 'lantern' | 'air' | 'tethered_spear' | 'reinforced_harpoon' | 'resonant_spearhead';
}

export const CRAFT_RECIPES: CraftRecipe[] = [
  {
    id: 'craft_boat_hull',
    name: 'Reinforced Teak Hull',
    desc: 'Increases ferry sailing speed and wave stability across ocean currents.',
    cost: { timber: 3, fibre: 2 },
    apply: 'boat',
  },
  {
    id: 'craft_bright_lantern',
    name: 'Resin-Wick Copper Lantern',
    desc: 'Expands Lantern Flare radius and underwater visibility in the Abyssal Archive.',
    cost: { metal: 2, resin: 2 },
    apply: 'lantern',
  },
  {
    id: 'craft_air_vessel',
    name: 'Bronze Diving Air Vessel',
    desc: 'Craft or reinforce the Air Vessel for extended deep-ocean diving.',
    cost: { metal: 2, fibre: 2, resin: 1 },
    apply: 'air',
  },
  {
    id: 'craft_tethered_spear',
    name: 'Lash Tethered Spear',
    desc: 'Attach braided fibre cord to snag distant salvage and ring water latches from afar.',
    cost: { fibre: 3, metal: 1 },
    apply: 'tethered_spear',
  },
  {
    id: 'craft_reinforced_harpoon',
    name: 'Forge Reinforced Harpoon',
    desc: 'Barbed bronze head allowing underwater current anchoring while guarding.',
    cost: { metal: 3, timber: 2 },
    apply: 'reinforced_harpoon',
  },
  {
    id: 'craft_resonant_spearhead',
    name: 'Tune Resonant Spearhead',
    desc: 'Quartz-tipped resonant blade capable of interrupting Keeper constructs mid-lunge.',
    cost: { metal: 2, resin: 3 },
    apply: 'resonant_spearhead',
  },
];

export const SIDE_QUESTS: SideQuestDef[] = [
  {
    id: 'potter_instrument',
    title: 'Kashi’s Family Tanpura',
    giver: 'Vetravati Artisans',
    desc: 'Recover Kashi’s carved tanpura from the submerged lower alcove beneath Vetravati’s canal bridge in Region I.',
  },
  {
    id: 'ketu_nav_marks',
    title: 'Ketu’s Three Navigation Marks',
    giver: 'Ketu the Ferryman',
    desc: 'Locate 3 brass sea-marks hidden in The Canopy Sea, Sunken Observatory, and Abyssal Archive.',
  },
  {
    id: 'ketu_family',
    title: 'Ketu’s Missing Family',
    giver: 'Ketu the Ferryman',
    desc: 'Search the Salt Kingdom for truthful word of Ketu’s sister Nila and the northern ferry families.',
  },
];

export const HINT_LADDER: Record<RegionId, RegionHintSet> = {
  vetravati_opening: {
    title: 'Chapter I — Vetravati',
    observation: 'The eastern canal workshops have a snapped mooring bollard, and Devaki awaits by the stepped reservoir.',
    directional: 'Move east, repair the mooring bollard [E] at the Canal Workshops, then turn the Water Gate and inspect the Celestial Dial.',
    solution: '1) Repair the bollard at x=1630 to string a rope across the canal. 2) Turn the copper Water Gate on the central reservoir island. 3) Inspect the Celestial Dial to the east, then sprint east onto the ferry boat.',
  },
  refuge: {
    title: 'The Floating Refuge',
    observation: 'Survivors gather on connected teak rafts. Your moored ferry sits at the eastern pier.',
    directional: 'Speak to Ketu, Vana, and Devaki as they arrive, check Gear [I] to upgrade your boat or lantern, and open the World Chart [M] to sail.',
    solution: 'Press [M] anywhere (or board the ferry at the eastern pier) to choose your next charted destination on the World Chart.',
  },
  drowned_capital: {
    title: 'Region I — The Drowned Capital',
    observation: 'A broken terrace holds a glint of brass near the harbor, while a collapsed staircase blocks the eastern roofs.',
    directional: 'Swim/climb onto the first ruined pier to claim the Survey Instrument, then shift to State B [Q] near the Resonance Anchor.',
    solution: '1) Pick up the Survey Instrument on the pier (x=420). 2) Press [Q] to materialize the Remembered sandstone stairs (State B). 3) Cross the shared rope and Remembered bridge to rescue the Artisans and claim the Impossible Archive. Optional: dive beneath the bridge for Kashi’s Tanpura.',
  },
  canopy_sea: {
    title: 'Region II — The Canopy Sea',
    observation: 'A strong westward underwater current flows beneath the boughs, while hanging vines bridge the upper canopy.',
    directional: 'Climb and swing across the banyan vines [A/D + Space], and shift to State B [Q] at the Banyan Heart Anchor to cross the dry grove.',
    solution: '1) Climb the western banyan vine up to the high boughs. 2) Shift to State B [Q] to materialize the Remembered grove walkway. 3) Continue east across the Orchard Sanctuary to rescue Vana and claim the Reinforced Rope. Optional: check the lower root hollow for Navigation Mark I.',
  },
  sunken_observatory: {
    title: 'Region III — The Sunken Observatory',
    observation: 'The Meridian Sentinel patrols the main hall while two alignment seals sit high on opposing ledges.',
    directional: 'Use the Water Gate to adjust basin depth, climb the shared ropes, and shift between States A and B to reach both Meridian Seals.',
    solution: '1) Shift to State B [Q] to cross the observatory ring platforms, and pull the Sluice Gate [E] at x=810 to lower the basin. 2) In the Sentinel hall, use the shared ropes to reach the Western Seal (in State B) and Eastern Seal (in any state) to peacefully stand down the Meridian Sentinel.',
  },
  salt_kingdom: {
    title: 'Region IV — The Salt Kingdom',
    observation: 'Pale terraces span across three reality layers (A, B, and C), and a stagnant anchor lock traps a ferry downstream.',
    directional: 'Cycle through State A, B, and C [Q] to climb the tri-state steps, speak with The Keeper, then free the trapped Salt Ferry.',
    solution: '1) Cycle A → B → C [Q] to traverse the tri-state bridge into the Salt Palace. 2) Stabilize the small Archive (Ch. IV), then immediately release the Current Lock (Ch. V) to rescue the Salt Ferry Families. 3) Optional for Ending B: shift to State C at the Sanctuary Anchor to reveal the exit and restore the Bounded Sanctuary. 4) Continue east to reunite with Devaki.',
  },
  abyssal_archive: {
    title: 'Region V — The Abyssal Archive',
    observation: 'Dark waters drain breath quickly. Glowing air pockets hover under stone arches, and an Archive Core rests in the western vault.',
    directional: 'Use Lantern Flare [F] to deter Reef Stalkers, refill breath in Air Pockets, and carry the Archive Core to its Relay Pedestal (or traverse State C).',
    solution: '1) Dive using the guide ropes and pause at Air Pockets to refill breath. 2) Pick up the Archive Core [E] in Vault I and place it on the Relay Pedestal at x=1040 (or shift to State B/C for the memory bridge). 3) Disable both Containment Seals [E] inside the Warden’s vault to stand down The Archive Warden peacefully.',
  },
  last_shore: {
    title: 'Region VI — The Last Shore',
    observation: 'Fragments of brick, banyan roots, and salt stone float across three realities as the Keeper’s network pulses.',
    directional: 'Speak with Sage Markandeya, jump or dodge through the Keeper’s rhythmic pulse rings, and release all 3 Preservation Seals across States A, B, and C.',
    solution: '1) Speak with Markandeya, then cross the shifting region fragments using A/B/C Resonance. 2) Release Seal I (x=990), climb the shared rope in State C for Seal II (x=1410), and release Seal III (x=1625). 3) Walk calmly east onto the quiet horizon to witness the Banyan Leaf (Chapter IX).',
  },
};

export const JOURNAL_ENTRIES: JournalEntry[] = [
  {
    id: 'fact_vetravati_deluge',
    category: 'fact',
    title: 'The Submersion of Vetravati',
    body: 'Water surged upward from every well and stepped reservoir simultaneously, submerging Vetravati beneath an ocean without a visible shoreline.',
  },
  {
    id: 'q_disappearing_stars',
    category: 'question',
    title: 'Why Did the Stars Vanish?',
    body: 'At midday the bronze armillary rings froze, and constellations extinguished one by one before the flood began.',
  },
  {
    id: 'fact_impossible_age',
    category: 'fact',
    title: 'An Archive Older Than Memory',
    body: 'In the Drowned Capital, a Resonance record describes Vetravati built atop an older city whose river flowed north—contradicting every known map.',
  },
  {
    id: 'q_incompatible_memories',
    category: 'question',
    title: 'Incompatible Canopy Groves',
    body: 'The orchard-keepers rescued in the Canopy Sea remember three different capitals—yet all call it home.',
  },
  {
    id: 'interp_previous_creations',
    category: 'interpretation',
    title: 'Star Maps of Other Creations',
    body: 'The Sunken Observatory does not record different centuries. Its bronze rings chart the skies of entirely different cosmic creations.',
  },
  {
    id: 'fact_salt_kingdom',
    category: 'fact',
    title: 'The Cost of Stasis',
    body: 'The Keeper’s anchors held the Salt Kingdom motionless—yet freeing the trapped ferry proved that frozen perfection starves living currents.',
  },
  {
    id: 'interp_devaki_counsel',
    category: 'interpretation',
    title: 'Devaki’s Counsel',
    body: 'Devaki believes forcing a vanished world to remain frozen endangers the living. Memory should be carried in stories, or at most a gentle, bounded sanctuary.',
  },
  {
    id: 'fact_abyssal_truth',
    category: 'fact',
    title: 'The Abyssal Archive Seal',
    body: 'The Keeper did not cause the dissolution—Pralaya is a natural cosmic turning—but his refusal to release the anchors is tearing the ocean apart.',
  },
  {
    id: 'interp_markandeya_leaf',
    category: 'interpretation',
    title: 'The Banyan Leaf on the Shoreless Sea',
    body: 'Sage Markandeya spoke of witnessing an endless ocean where creation itself rests calmly upon a single leaf—reminding us that every ending remembers a beginning.',
  },
];

export const REGIONS: Record<Exclude<RegionId, 'vetravati_opening'>, RegionDef> = {
  refuge: {
    id: 'refuge',
    name: 'The Floating Refuge',
    shortName: 'Floating Refuge',
    chapterTitle: 'The Connected Rafts',
    subtitle: 'A quiet harbor of lashed rafts, workshops, and lanterns upon the open sea.',
    chartBearing: 'Home anchorage where rescued communities gather and craft vessel upgrades.',
    chartX: 12,
    chartY: 54,
    bgKey: 'bg_sky',
    music: 'ocean',
    worldWidth: 1320,
    worldHeight: 420,
    waterY: 312,
    tidalAmplitude: 4,
    waterColor: 0x165a70,
    crestColor: 0x8be2ec,
    ambientDarkness: 0.1,
    paletteTint: 0xe6c8a8,
    allowStateC: false,
    weather: 'clear',
    spawnX: 250,
    spawnY: 288,
    boatDockX: 1060,
    platforms: [
      { id: 'raft_main', x: 120, y: 288, w: 320, h: 24, kind: 'wood' },
      { id: 'raft_workshop', x: 465, y: 286, w: 220, h: 24, kind: 'wood' },
      { id: 'raft_garden', x: 710, y: 288, w: 220, h: 24, kind: 'wood' },
      { id: 'raft_pier', x: 930, y: 300, w: 60, h: 12, kind: 'wood' },
      { id: 'raft_canopy', x: 210, y: 216, w: 150, h: 12, kind: 'wood', oneWay: true },
      { id: 'ocean_bed', x: 0, y: 400, w: 1320, h: 20, kind: 'stone' },
    ],
    climbables: [{ id: 'refuge_lad', x: 230, topY: 216, bottomY: 288, kind: 'ladder' }],
    anchors: [],
    waterGates: [],
    currents: [],
    airPockets: [],
    carryObjects: [],
    creatures: [
      {
        id: 'refuge_migration',
        kind: 'lantern_migration',
        x: 620,
        y: 356,
        patrolMinX: 180,
        patrolMaxX: 1180,
        hp: 99,
      },
    ],
    npcs: [
      {
        id: 'ketu_refuge',
        name: 'Ketu the Ferryman',
        spriteKey: 'ketu',
        x: 340,
        y: 288,
        flipX: true,
        dialogue: [
          { speaker: 'Ketu', text: 'Welcome aboard the finest collection of floating teak left in Ananta Desha, Ila! Not much for stone foundations, mind you, but it floats.' },
          { speaker: 'Ketu', text: 'If you spot any of my three brass Navigation Marks out in the deep channels, bring word back. Whenever you’re ready to sail, cast off from the eastern pier!' },
        ],
      },
      {
        id: 'stragglers_refuge',
        name: 'Hari & Canal Families',
        spriteKey: 'villager',
        x: 185,
        y: 288,
        flipX: false,
        requiresSurvivor: 'Canal Stragglers',
        dialogue: [
          { speaker: 'Hari', text: 'If you hadn’t spotted our lantern off Vetravati’s east gate, we would have drifted straight into the outer eddy. Now my daughter helps Ketu splice spare rigging!' },
        ],
      },
      {
        id: 'artisan_refuge',
        name: 'Kashi the Potter',
        spriteKey: 'villager',
        x: 500,
        y: 286,
        flipX: false,
        requiresSurvivor: 'Vetravati Artisans',
        dialogue: [
          { speaker: 'Kashi', text: 'Our kilns are dry, yet our hands remember every curve of Vetravati clay. If you ever find my grandfather’s cedar tanpura beneath the drowned arches, we can play again.' },
        ],
      },
      {
        id: 'orchard_refuge',
        name: 'Vana the Orchard-Keeper',
        spriteKey: 'villager',
        x: 785,
        y: 288,
        flipX: true,
        requiresSurvivor: 'Orchard Keepers',
        dialogue: [
          { speaker: 'Vana', text: 'We planted banyan saplings in clay tubs on the eastern raft. Even if the old groves are gone, their roots remember how to grow.' },
        ],
      },
      {
        id: 'scholar_refuge',
        name: 'Nayan the Star-Reader',
        spriteKey: 'villager',
        x: 625,
        y: 286,
        flipX: true,
        requiresSurvivor: 'Observatory Scholars',
        dialogue: [
          { speaker: 'Nayan', text: 'We strung bronze astrolabe chimes above the workshop raft. Even without fixed stars, we can still chart the living currents.' },
        ],
      },
      {
        id: 'salt_refuge',
        name: 'Nila & Salt Ferry Kin',
        spriteKey: 'villager',
        x: 865,
        y: 288,
        flipX: true,
        requiresSurvivor: 'Salt Ferry Families',
        dialogue: [
          { speaker: 'Nila', text: 'Ketu’s brother! Tell him the Salt Ferry finally broke free of the Keeper’s tide-lock—and we brought our own lantern rigging to share!' },
        ],
      },
      {
        id: 'devaki_refuge',
        name: 'Devaki',
        spriteKey: 'devaki',
        x: 560,
        y: 286,
        flipX: true,
        requiresSurvivor: 'Devaki',
        dialogue: [
          { speaker: 'Devaki', text: 'I am proud of what you have built here, Ila. A refuge does not freeze the past—it carries people forward.' },
          { speaker: 'Devaki', text: 'Whatever waits at The Last Shore, remember: what we preserve must never imprison the living.' },
        ],
      },
    ],
    nodes: [],
  },

  drowned_capital: {
    id: 'drowned_capital',
    name: 'Vetravati — The Drowned Capital',
    shortName: 'Drowned Capital',
    chapterTitle: 'Echoes Beneath the Tide',
    subtitle: 'Terracotta rooftops rising above turquoise water.',
    chartBearing: 'Distant bell-towers and flooded canal terraces of the drowned capital.',
    chartX: 28,
    chartY: 36,
    bgKey: 'bg_mid',
    music: 'ocean',
    worldWidth: 1980,
    worldHeight: 460,
    waterY: 312,
    tidalAmplitude: 12,
    waterColor: 0x165e6d,
    crestColor: 0x7fd8df,
    ambientDarkness: 0.22,
    paletteTint: 0x9ec4cc,
    allowStateC: false,
    weather: 'mist',
    spawnX: 185,
    spawnY: 266,
    boatDockX: 60,
    unlocksRegion: 'canopy_sea',
    unlocksEquipment: 'survey_instrument',
    rescuesSurvivor: 'Vetravati Artisans',
    completionJournalId: 'fact_impossible_age',
    platforms: [
      { id: 'dc_step_harbor', x: 105, y: 292, w: 30, h: 168, kind: 'stone' },
      { id: 'dc_quay', x: 135, y: 266, w: 185, h: 194, kind: 'stone' },
      { id: 'dc_step_1', x: 320, y: 298, w: 35, h: 162, kind: 'stone' },
      { id: 'dc_broken_1', x: 375, y: 280, w: 115, h: 180, kind: 'stone' },
      // Broken staircase in State A -> intact sandstone stairs in State B (Remembered World)!
      { id: 'dc_mem_stair_1', x: 505, y: 242, w: 105, h: 16, kind: 'memory', states: ['B'] },
      { id: 'dc_mem_stair_2', x: 620, y: 204, w: 110, h: 16, kind: 'memory', states: ['B'] },
      { id: 'dc_roof_high', x: 745, y: 196, w: 265, h: 264, kind: 'stone' },
      // Secret submerged alcove floor below canal bridge
      { id: 'dc_secret_alcove', x: 1030, y: 372, w: 190, h: 16, kind: 'stone', oneWay: true },
      { id: 'dc_canal_bridge_mem', x: 1030, y: 218, w: 220, h: 16, kind: 'memory', states: ['B'] },
      { id: 'dc_archive_terrace', x: 1270, y: 228, w: 480, h: 232, kind: 'stone' },
      { id: 'dc_bed', x: 0, y: 428, w: 1980, h: 32, kind: 'stone' },
    ],
    climbables: [
      { id: 'dc_harbor_lad', x: 120, topY: 266, bottomY: 360, kind: 'ladder' },
      { id: 'dc_shared_rope', x: 710, topY: 196, bottomY: 380, kind: 'rope', shared: true, swingable: true },
      { id: 'dc_terrace_rope', x: 1255, topY: 228, bottomY: 390, kind: 'rope', shared: true },
    ],
    anchors: [
      { id: 'dc_anchor_1', x: 455, y: 280, label: 'Vetravati Resonance Anchor' },
      { id: 'dc_anchor_2', x: 960, y: 196, label: 'Upper Arch Anchor' },
    ],
    waterGates: [],
    currents: [],
    airPockets: [{ id: 'dc_air_1', x: 1130, y: 344, radius: 26 }],
    carryObjects: [],
    creatures: [
      {
        id: 'dc_wanderer',
        kind: 'wanderer',
        x: 680,
        y: 388,
        patrolMinX: 480,
        patrolMaxX: 1250,
        hp: 99,
      },
      {
        id: 'dc_echo',
        kind: 'echo_eater',
        x: 1140,
        y: 264,
        patrolMinX: 1010,
        patrolMaxX: 1265,
        hp: 3,
      },
    ],
    npcs: [
      {
        id: 'dc_artisan',
        name: 'Stranded Artisan',
        spriteKey: 'villager',
        x: 1410,
        y: 228,
        flipX: true,
        dialogue: [
          { speaker: 'Stranded Artisan', text: 'Ila! You materialized the old archway with that copper instrument—we thought it collapsed forever!' },
          { speaker: 'Ila', text: 'Come to the ferry. Ketu is building a floating refuge in calmer waters.' },
        ],
      },
    ],
    nodes: [
      {
        id: 'dc_instrument_node',
        x: 412,
        y: 280,
        kind: 'equipment',
        label: 'Pick Up Brass Survey Instrument',
        rewardMaterials: { metal: 1 },
        dialogue: [
          voicedLine('vo_dc_instrument'),
        ],
      },
      {
        id: 'dc_tanpura_node',
        x: 1125,
        y: 372,
        kind: 'instrument',
        label: 'Recover Kashi’s Family Tanpura',
        rewardMaterials: { timber: 2, resin: 1 },
        dialogue: [
          { speaker: 'Ila', text: 'Kashi’s grandfather’s cedar tanpura, sealed in an oiled wax cloth! Kashi will be overjoyed at the Floating Refuge.' },
        ],
      },
      {
        id: 'dc_survey_node',
        x: 1580,
        y: 228,
        kind: 'archive',
        label: 'Recover Impossible Vetravati Archive & Rescue Artisans',
        rewardMaterials: { timber: 2, metal: 2 },
        unlockJournal: 'fact_impossible_age',
        dialogue: [
          { speaker: 'Ila', text: 'This stone tablet describes Vetravati standing beneath green banyan canopies where our river flowed north—dated before our city was ever founded.' },
          { speaker: 'Ila', text: 'Let us chart a course east to The Canopy Sea!' },
        ],
      },
    ],
  },

  canopy_sea: {
    id: 'canopy_sea',
    name: 'The Canopy Sea',
    shortName: 'Canopy Sea',
    chapterTitle: 'Roots Beneath Water',
    subtitle: 'Submerged banyan boughs, hanging vines, and drifted lantern signals.',
    chartBearing: 'Follow faint green distress lanterns drifting toward the submerged banyan forest.',
    chartX: 43,
    chartY: 68,
    bgKey: 'bg_canopy',
    music: 'ocean',
    worldWidth: 2080,
    worldHeight: 460,
    waterY: 320,
    tidalAmplitude: 10,
    waterColor: 0x14594c,
    crestColor: 0x7be0a8,
    ambientDarkness: 0.18,
    paletteTint: 0x9fd8a6,
    allowStateC: false,
    weather: 'mist',
    spawnX: 185,
    spawnY: 274,
    boatDockX: 58,
    unlocksRegion: 'sunken_observatory',
    unlocksEquipment: 'reinforced_rope',
    rescuesSurvivor: 'Orchard Keepers',
    completionJournalId: 'q_incompatible_memories',
    platforms: [
      { id: 'cs_step_harbor', x: 105, y: 298, w: 25, h: 162, kind: 'root' },
      { id: 'cs_root_1', x: 130, y: 274, w: 170, h: 186, kind: 'root' },
      { id: 'cs_bough_1', x: 330, y: 238, w: 175, h: 18, kind: 'root', oneWay: true },
      { id: 'cs_bough_2', x: 540, y: 186, w: 210, h: 18, kind: 'root', oneWay: true },
      // Remembered dry grove walkway + submerged root dam in State B
      { id: 'cs_mem_grove', x: 785, y: 192, w: 230, h: 16, kind: 'memory', states: ['B'] },
      { id: 'cs_mem_root_dam', x: 500, y: 322, w: 28, h: 110, kind: 'memory', oneWay: true, states: ['B'] },
      { id: 'cs_canopy_village', x: 1045, y: 196, w: 340, h: 264, kind: 'root' },
      { id: 'cs_lower_hollow', x: 640, y: 318, w: 290, h: 142, kind: 'root' },
      { id: 'cs_east_grove', x: 1435, y: 226, w: 450, h: 234, kind: 'root' },
      { id: 'cs_bed', x: 0, y: 432, w: 2080, h: 28, kind: 'stone' },
    ],
    climbables: [
      { id: 'cs_harbor_lad', x: 118, topY: 274, bottomY: 360, kind: 'ladder' },
      { id: 'cs_vine_1', x: 385, topY: 238, bottomY: 356, kind: 'rope', shared: true, swingable: true },
      { id: 'cs_vine_2', x: 580, topY: 186, bottomY: 318, kind: 'rope', shared: true, swingable: true },
      { id: 'cs_vine_3', x: 1410, topY: 196, bottomY: 356, kind: 'rope', shared: true, swingable: true },
    ],
    anchors: [
      { id: 'cs_anchor_1', x: 645, y: 186, label: 'Banyan Heart Anchor' },
      { id: 'cs_anchor_2', x: 1320, y: 196, label: 'Orchard Sanctuary Anchor' },
    ],
    waterGates: [],
    currents: [
      { id: 'cs_current_1', x: 520, y: 324, w: 460, h: 98, vx: -42, vy: 0, states: ['A'] },
    ],
    airPockets: [{ id: 'cs_air_1', x: 785, y: 300, radius: 24 }],
    carryObjects: [],
    creatures: [
      {
        id: 'cs_swarm',
        kind: 'drift_swarm',
        x: 840,
        y: 360,
        patrolMinX: 520,
        patrolMaxX: 1020,
        hp: 99,
      },
      {
        id: 'cs_shell',
        kind: 'shell_sentinel',
        x: 1180,
        y: 196,
        patrolMinX: 1065,
        patrolMaxX: 1350,
        hp: 4,
      },
    ],
    npcs: [
      {
        id: 'cs_vana',
        name: 'Vana the Orchard-Keeper',
        spriteKey: 'villager',
        x: 1530,
        y: 226,
        flipX: true,
        dialogue: [
          voicedLine('vo_cs_vana_memory'),
          { speaker: 'Ila', text: 'Two incompatible memories in the same forest... Come aboard our refuge. Take this Reinforced Banyan Rope—and let us investigate the Sunken Observatory.' },
        ],
      },
    ],
    nodes: [
      {
        id: 'cs_nav_mark_1',
        x: 785,
        y: 318,
        kind: 'nav_mark',
        navMarkId: 'mark_canopy',
        label: 'Recover Ketu’s Navigation Mark I',
        rewardMaterials: { fibre: 2, resin: 1 },
        dialogue: [
          { speaker: 'Ila', text: 'One of Ketu’s copper channel marks—still gleaming amid the submerged banyan roots!' },
        ],
      },
      {
        id: 'cs_rescue_node',
        x: 1670,
        y: 226,
        kind: 'survivor',
        label: 'Rescue Orchard-Keepers & Claim Reinforced Rope',
        rewardMaterials: { timber: 3, fibre: 3, resin: 1 },
        unlockJournal: 'q_incompatible_memories',
      },
    ],
  },

  sunken_observatory: {
    id: 'sunken_observatory',
    name: 'The Sunken Observatory',
    shortName: 'Observatory',
    chapterTitle: 'The Sky Below',
    subtitle: 'Monumental sandstone astronomy rings and tidal sluice chambers.',
    chartBearing: 'Submerged bronze astrolabes emerging above the northern swell.',
    chartX: 58,
    chartY: 30,
    bgKey: 'bg_observatory',
    music: 'ocean',
    worldWidth: 2180,
    worldHeight: 460,
    waterY: 326,
    tidalAmplitude: 8,
    waterColor: 0x16395c,
    crestColor: 0x78b8e0,
    ambientDarkness: 0.32,
    paletteTint: 0x8eaac8,
    allowStateC: false,
    weather: 'twilight',
    spawnX: 185,
    spawnY: 268,
    boatDockX: 58,
    unlocksRegion: 'salt_kingdom',
    unlocksEquipment: 'current_vane',
    rescuesSurvivor: 'Observatory Scholars',
    completionJournalId: 'interp_previous_creations',
    bossEncounter: {
      name: 'The Meridian Sentinel',
      subtitle: 'Release the 2 Meridian Alignment Seals across remembered eras (or strike when exposed)',
      sealsRequired: 2,
      creatureId: 'obs_boss_meridian',
    },
    platforms: [
      { id: 'obs_step_harbor', x: 105, y: 294, w: 25, h: 166, kind: 'stone' },
      { id: 'obs_entry', x: 130, y: 268, w: 190, h: 192, kind: 'stone' },
      { id: 'obs_rot_a', x: 350, y: 254, w: 170, h: 18, kind: 'stone', states: ['A'] },
      { id: 'obs_rot_b', x: 480, y: 212, w: 200, h: 18, kind: 'memory', states: ['B'] },
      { id: 'obs_gate_deck', x: 705, y: 238, w: 260, h: 222, kind: 'stone' },
      { id: 'obs_arena', x: 1030, y: 256, w: 740, h: 204, kind: 'stone' },
      { id: 'obs_arena_hi_l', x: 1090, y: 182, w: 160, h: 14, kind: 'memory', states: ['B'], oneWay: true },
      { id: 'obs_arena_hi_r', x: 1490, y: 182, w: 160, h: 14, kind: 'stone', oneWay: true },
      { id: 'obs_bed', x: 0, y: 432, w: 2180, h: 28, kind: 'stone' },
    ],
    climbables: [
      { id: 'obs_harbor_lad', x: 118, topY: 268, bottomY: 360, kind: 'ladder' },
      { id: 'obs_west_rope', x: 695, topY: 238, bottomY: 370, kind: 'rope', shared: true },
      { id: 'obs_gate_rope', x: 995, topY: 238, bottomY: 370, kind: 'rope', shared: true },
      { id: 'obs_rope_1', x: 1130, topY: 182, bottomY: 256, kind: 'rope', shared: true },
      { id: 'obs_rope_2', x: 1570, topY: 182, bottomY: 256, kind: 'rope', shared: true },
    ],
    anchors: [
      { id: 'obs_anchor_1', x: 270, y: 268, label: 'Celestial Ring Anchor' },
      { id: 'obs_anchor_2', x: 1370, y: 256, label: 'Meridian Chamber Anchor' },
    ],
    waterGates: [
      { id: 'obs_gate_1', x: 825, y: 238, newWaterY: 278, label: 'Raise Linked Observatory Tide Basin' },
    ],
    currents: [
      { id: 'obs_current_1', x: 340, y: 310, w: 350, h: 110, vx: 44, vy: -12 },
    ],
    airPockets: [{ id: 'obs_air_1', x: 520, y: 312, radius: 22 }],
    carryObjects: [],
    creatures: [
      {
        id: 'obs_boss_meridian',
        kind: 'forgotten_guardian',
        x: 1390,
        y: 256,
        patrolMinX: 1070,
        patrolMaxX: 1680,
        hp: 10,
        isBoss: true,
        bossName: 'The Meridian Sentinel',
      },
    ],
    npcs: [],
    nodes: [
      {
        id: 'obs_nav_mark_2',
        x: 890,
        y: 238,
        kind: 'nav_mark',
        navMarkId: 'mark_observatory',
        states: ['B'],
        label: 'Recover Ketu’s Navigation Mark II',
        rewardMaterials: { metal: 2 },
      },
      {
        id: 'obs_seal_1',
        x: 1170,
        y: 182,
        kind: 'seal',
        states: ['B'],
        label: 'Release Western Meridian Seal',
      },
      {
        id: 'obs_seal_2',
        x: 1590,
        y: 182,
        kind: 'seal',
        label: 'Release Eastern Meridian Seal & Claim Current Vane',
        rewardMaterials: { metal: 3, resin: 2 },
        unlockJournal: 'interp_previous_creations',
        dialogue: [
          { speaker: 'Ila', text: 'The Meridian Sentinel’s bronze rings have quieted! Look at the star charts beneath its pedestal—these constellations never existed in our sky.' },
          { speaker: 'Ila', text: 'They belong to previous creations. And the Bronze Current Vane points directly toward a pale shore to the southeast: The Salt Kingdom.' },
        ],
      },
    ],
  },

  salt_kingdom: {
    id: 'salt_kingdom',
    name: 'The Salt Kingdom',
    shortName: 'Salt Kingdom',
    chapterTitle: 'The Cost of Preservation',
    subtitle: 'Pale mineral terraces mirrored in unnaturally still water.',
    chartBearing: 'Unmoving white stone spires glimpsed past the southeastern current.',
    chartX: 72,
    chartY: 66,
    bgKey: 'bg_salt',
    music: 'ocean',
    worldWidth: 2420,
    worldHeight: 460,
    waterY: 326,
    tidalAmplitude: 0, // Tides are frozen by the Keeper's network!
    waterColor: 0x3b3556,
    crestColor: 0xd8cce8,
    ambientDarkness: 0.2,
    paletteTint: 0xded6e8,
    allowStateC: true,
    weather: 'twilight',
    spawnX: 185,
    spawnY: 274,
    boatDockX: 58,
    unlocksRegion: 'abyssal_archive',
    unlocksEquipment: 'air_vessel',
    rescuesSurvivor: 'Devaki',
    completionJournalId: 'fact_salt_kingdom',
    platforms: [
      { id: 'sk_step_harbor', x: 105, y: 298, w: 25, h: 162, kind: 'salt' },
      { id: 'sk_shore', x: 130, y: 274, w: 210, h: 186, kind: 'salt' },
      // Three-State Resonance Bridge!
      { id: 'sk_step_a', x: 380, y: 266, w: 130, h: 18, kind: 'salt', states: ['A'] },
      { id: 'sk_step_b', x: 530, y: 226, w: 140, h: 18, kind: 'memory', states: ['B'] },
      { id: 'sk_step_c', x: 700, y: 188, w: 160, h: 18, kind: 'coral', states: ['C'] },
      { id: 'sk_palace', x: 890, y: 204, w: 460, h: 256, kind: 'salt' },
      { id: 'sk_sanctuary_ledge', x: 1400, y: 226, w: 340, h: 234, kind: 'salt' },
      { id: 'sk_sanctuary_exit_c', x: 1755, y: 226, w: 175, h: 18, kind: 'coral', states: ['C'] },
      { id: 'sk_devaki_court', x: 1945, y: 236, w: 300, h: 224, kind: 'salt' },
      { id: 'sk_bed', x: 0, y: 432, w: 2420, h: 28, kind: 'stone' },
    ],
    climbables: [
      { id: 'sk_harbor_lad', x: 118, topY: 274, bottomY: 360, kind: 'ladder' },
      { id: 'sk_rope_1', x: 905, topY: 204, bottomY: 356, kind: 'rope', shared: true },
      { id: 'sk_sanctuary_rope', x: 1390, topY: 226, bottomY: 360, kind: 'rope', shared: true },
      { id: 'sk_rope_2', x: 1955, topY: 236, bottomY: 360, kind: 'rope', shared: true },
    ],
    anchors: [
      { id: 'sk_anchor_1', x: 280, y: 274, supportsStateC: true, label: 'Deep Salt Anchor' },
      { id: 'sk_anchor_2', x: 1480, y: 226, supportsStateC: true, label: 'Sanctuary Anchor' },
    ],
    waterGates: [],
    currents: [],
    airPockets: [],
    carryObjects: [],
    creatures: [
      {
        id: 'sk_echo',
        kind: 'echo_eater',
        x: 620,
        y: 280,
        patrolMinX: 390,
        patrolMaxX: 870,
        hp: 4,
      },
      {
        id: 'sk_guard',
        kind: 'forgotten_guardian',
        x: 1100,
        y: 204,
        patrolMinX: 940,
        patrolMaxX: 1270,
        hp: 6,
        states: ['A', 'B'], // Vanishes in State C!
      },
    ],
    npcs: [
      {
        id: 'sk_citizen',
        name: 'Salt Archivist (Memory Echo)',
        spriteKey: 'villager',
        x: 985,
        y: 204,
        flipX: false,
        dialogue: [
          { speaker: 'Salt Archivist', text: 'Look—the brine lamps never gutter, and the morning bell never strikes noon. Wait... how many days has it been morning?' },
        ],
      },
      {
        id: 'sk_keeper',
        name: 'The Keeper',
        spriteKey: 'keeper',
        x: 1190,
        y: 204,
        flipX: true,
        dialogue: [
          voicedLine('vo_sk_keeper_intro'),
          { speaker: 'Ila', text: 'It is breathtaking... yet the water outside is stagnant, and living currents are tearing apart the neighbouring seas.' },
          { speaker: 'The Keeper', text: 'Every world vanishes if no one holds it fast. Help stabilize the northern archive ahead, and see what preservation can save.' },
        ],
      },
      {
        id: 'sk_devaki',
        name: 'Devaki',
        spriteKey: 'devaki',
        x: 2055,
        y: 236,
        flipX: true,
        dialogue: [
          voicedLine('vo_sk_devaki_reunion'),
          { speaker: 'Ila', text: 'Devaki! You’re alive! I searched everywhere for you!' },
          { speaker: 'Devaki', text: 'Saving people and freezing stone in place are never the same goal. Take this Sealed Air Vessel—and weave resonant quartz onto your spear before diving into the Abyssal Archive.' },
        ],
      },
    ],
    nodes: [
      {
        id: 'sk_stabilize_archive',
        x: 1290,
        y: 204,
        kind: 'stabilize',
        label: 'Stabilize Salt Terrace Archive',
        rewardMaterials: { resin: 2 },
        dialogue: [
          { speaker: 'Ila', text: 'The stone pillars stand crisp and unbroken—yet wait... the outer canal behind the palace just went dead still, trapping a ferry below!' },
        ],
      },
      {
        id: 'sk_ferry_rescue',
        x: 1435,
        y: 226,
        kind: 'ferry_rescue',
        label: 'Release Anchor Lock & Free Trapped Ferry',
        rewardMaterials: { timber: 2, fibre: 2 },
        dialogue: [
          { speaker: 'Nila (Salt Ferry)', text: 'The stagnant wall dropped—our oars catch the current again! Thank you, surveyor! Tell Ketu his sister Nila is alive and sailing for his refuge!' },
          { speaker: 'Ila', text: 'We lost the frozen reconstruction, yet every person aboard the ferry is safe. Devaki is waiting on the eastern court ahead.' },
        ],
      },
      {
        id: 'sk_sanctuary_archive',
        x: 1640,
        y: 226,
        kind: 'sanctuary',
        states: ['C'],
        label: 'Open Bounded Sanctuary Exit & Archive',
        rewardMaterials: { metal: 2, resin: 3 },
        unlockJournal: 'interp_devaki_counsel',
        dialogue: [
          { speaker: 'Ila', text: 'With this older channel open to the tide, a single bounded sanctuary can endure peacefully without choking the outer ocean.' },
        ],
      },
      {
        id: 'sk_reunion_node',
        x: 2135,
        y: 236,
        kind: 'survivor',
        label: 'Reunite with Devaki & Claim Sealed Air Vessel',
        rewardMaterials: { timber: 2, metal: 2 },
        unlockJournal: 'fact_salt_kingdom',
      },
    ],
  },

  abyssal_archive: {
    id: 'abyssal_archive',
    name: 'The Abyssal Archive',
    shortName: 'Abyssal Archive',
    chapterTitle: 'Into the Dark',
    subtitle: 'Deep ocean trenches lit only by bioluminescence and ancient archive vaults.',
    chartBearing: 'Deep-sea resonance signals descending beneath the abyssal trench.',
    chartX: 83,
    chartY: 34,
    bgKey: 'bg_abyss',
    music: 'deluge',
    worldWidth: 2180,
    worldHeight: 460,
    waterY: 165,
    tidalAmplitude: 0,
    waterColor: 0x07172b,
    crestColor: 0x45c4c7,
    ambientDarkness: 0.72,
    paletteTint: 0x62809c,
    allowStateC: true,
    weather: 'abyss',
    spawnX: 180,
    spawnY: 152,
    boatDockX: 58,
    unlocksRegion: 'last_shore',
    unlocksEquipment: 'relay_buoy',
    rescuesSurvivor: 'Archive Survivors',
    completionJournalId: 'fact_abyssal_truth',
    bossEncounter: {
      name: 'The Archive Warden',
      subtitle: 'Use Lantern Flare & Air Pockets to disable 2 Containment Seals (or defeat the Warden)',
      sealsRequired: 2,
      creatureId: 'ab_boss_warden',
    },
    platforms: [
      { id: 'ab_dock', x: 115, y: 152, w: 145, h: 30, kind: 'stone' },
      { id: 'ab_air_pocket_1', x: 540, y: 142, w: 140, h: 16, kind: 'stone', oneWay: true },
      { id: 'ab_vault_floor_1', x: 320, y: 348, w: 480, h: 112, kind: 'stone' },
      { id: 'ab_mem_bridge', x: 830, y: 292, w: 220, h: 16, kind: 'memory', states: ['B', 'C'] },
      { id: 'ab_air_pocket_2', x: 1120, y: 142, w: 160, h: 16, kind: 'stone', oneWay: true },
      { id: 'ab_warden_vault', x: 1090, y: 342, w: 800, h: 118, kind: 'stone' },
      { id: 'ab_bed', x: 0, y: 440, w: 2180, h: 20, kind: 'stone' },
    ],
    climbables: [
      { id: 'ab_dock_lad', x: 250, topY: 152, bottomY: 224, kind: 'ladder' },
      { id: 'ab_guide_rope_1', x: 600, topY: 142, bottomY: 348, kind: 'rope', shared: true },
      { id: 'ab_guide_rope_2', x: 1190, topY: 142, bottomY: 342, kind: 'rope', shared: true },
    ],
    anchors: [
      { id: 'ab_anchor_1', x: 690, y: 348, supportsStateC: true, label: 'Abyssal Vault Anchor' },
      { id: 'ab_anchor_2', x: 1380, y: 342, supportsStateC: true, label: 'Warden Chamber Anchor' },
    ],
    waterGates: [],
    currents: [
      { id: 'ab_current_1', x: 780, y: 210, w: 300, h: 90, vx: 42, vy: 0 },
    ],
    airPockets: [
      { id: 'ab_air_1', x: 600, y: 184, radius: 30 },
      { id: 'ab_air_2', x: 930, y: 256, radius: 26 },
      { id: 'ab_air_3', x: 1190, y: 184, radius: 30 },
    ],
    carryObjects: [
      {
        id: 'ab_relay_core',
        x: 470,
        y: 348,
        targetX: 1140,
        targetY: 342,
        label: 'Pick Up Abyssal Relay Core',
        targetLabel: 'Place Relay Core in Warden Conduit',
      },
    ],
    creatures: [
      {
        id: 'ab_stalker_1',
        kind: 'reef_stalker',
        x: 520,
        y: 264,
        patrolMinX: 300,
        patrolMaxX: 780,
        hp: 4,
      },
      {
        id: 'ab_lantern_mig',
        kind: 'lantern_migration',
        x: 920,
        y: 230,
        patrolMinX: 760,
        patrolMaxX: 1150,
        hp: 99,
      },
      {
        id: 'ab_boss_warden',
        kind: 'forgotten_guardian',
        x: 1520,
        y: 342,
        patrolMinX: 1220,
        patrolMaxX: 1780,
        hp: 12,
        isBoss: true,
        bossName: 'The Archive Warden',
      },
    ],
    npcs: [],
    nodes: [
      {
        id: 'ab_nav_mark_3',
        x: 375,
        y: 348,
        kind: 'nav_mark',
        navMarkId: 'mark_abyss',
        label: 'Recover Ketu’s Navigation Mark III',
        rewardMaterials: { resin: 2 },
      },
      {
        id: 'ab_seal_1',
        x: 1320,
        y: 342,
        kind: 'seal',
        label: 'Release Abyssal Containment Seal I',
      },
      {
        id: 'ab_seal_2',
        x: 1740,
        y: 342,
        kind: 'seal',
        label: 'Release Final Archive Seal & Claim Relay Buoy',
        rewardMaterials: { metal: 3, resin: 3 },
        unlockJournal: 'fact_abyssal_truth',
        dialogue: [
          voicedLine('vo_ab_truth'),
          { speaker: 'Ila', text: 'With the Relay Buoy, we can steer past the destabilized tides toward The Last Shore.' },
        ],
      },
    ],
  },

  last_shore: {
    id: 'last_shore',
    name: 'The Last Shore',
    shortName: 'The Last Shore',
    chapterTitle: 'The Last Anchor',
    subtitle: 'Where water, sky, and memory converge upon the horizon.',
    chartBearing: 'Beyond the Relay Buoy lies the calm edge where every current meets.',
    chartX: 92,
    chartY: 54,
    bgKey: 'bg_last_shore',
    music: 'sanctuary',
    worldWidth: 2560,
    worldHeight: 460,
    waterY: 320,
    tidalAmplitude: 0,
    waterColor: 0x0b1530,
    crestColor: 0xe6c88a,
    ambientDarkness: 0.22,
    paletteTint: 0xc2b8d8,
    allowStateC: true,
    weather: 'cosmic',
    spawnX: 185,
    spawnY: 274,
    boatDockX: 58,
    completionJournalId: 'interp_markandeya_leaf',
    bossEncounter: {
      name: 'The Last Anchor',
      subtitle: 'Release all 3 Preservation Seals across shifting realities while evading Anchor Pulses',
      sealsRequired: 3,
      keeperPulseHazard: true,
    },
    platforms: [
      { id: 'ls_step_harbor', x: 105, y: 298, w: 25, h: 162, kind: 'stone' },
      { id: 'ls_entry', x: 130, y: 274, w: 250, h: 186, kind: 'stone' },
      // Impossible fragments of earlier regions (Terracotta, Banyan Root, Salt Palace)
      { id: 'ls_frag_1', x: 430, y: 252, w: 180, h: 18, kind: 'stone', states: ['A', 'B'] },
      { id: 'ls_frag_2', x: 660, y: 214, w: 180, h: 18, kind: 'root', states: ['B', 'C'] },
      { id: 'ls_frag_3', x: 890, y: 238, w: 220, h: 222, kind: 'salt' },
      { id: 'ls_anchor_hall', x: 1160, y: 248, w: 540, h: 212, kind: 'salt' },
      { id: 'ls_upper_seal', x: 1310, y: 174, w: 200, h: 14, kind: 'coral', states: ['C'], oneWay: true },
      { id: 'ls_leaf_horizon', x: 1780, y: 268, w: 720, h: 192, kind: 'stone' },
      { id: 'ls_bed', x: 0, y: 432, w: 2560, h: 28, kind: 'stone' },
    ],
    climbables: [
      { id: 'ls_harbor_lad', x: 118, topY: 274, bottomY: 360, kind: 'ladder' },
      { id: 'ls_frag3_rope', x: 880, topY: 238, bottomY: 360, kind: 'rope', shared: true },
      { id: 'ls_rope_1', x: 1340, topY: 174, bottomY: 248, kind: 'rope', shared: true, swingable: true },
      { id: 'ls_horizon_rope', x: 1770, topY: 268, bottomY: 360, kind: 'rope', shared: true },
    ],
    anchors: [
      { id: 'ls_anchor_1', x: 320, y: 274, supportsStateC: true, label: 'Shoreline Anchor' },
      { id: 'ls_anchor_2', x: 1220, y: 248, supportsStateC: true, label: 'The Last Anchor Core' },
    ],
    waterGates: [
      { id: 'ls_gate_1', x: 960, y: 238, newWaterY: 292, label: 'Harmonize Tidal Spillway' },
    ],
    currents: [],
    airPockets: [],
    carryObjects: [],
    creatures: [
      {
        id: 'ls_wanderer',
        kind: 'wanderer',
        x: 780,
        y: 372,
        patrolMinX: 380,
        patrolMaxX: 1450,
        hp: 99,
      },
      {
        id: 'ls_echo',
        kind: 'echo_eater',
        x: 1460,
        y: 208,
        patrolMinX: 1190,
        patrolMaxX: 1640,
        hp: 5,
      },
    ],
    npcs: [
      {
        id: 'ls_markandeya',
        name: 'Sage Markandeya',
        spriteKey: 'markandeya',
        x: 255,
        y: 274,
        flipX: true,
        dialogue: [
          { speaker: 'Sage Markandeya', text: 'You have travelled far across dissolved waters, young surveyor. Tell me—when the shore vanishes, what remains?' },
          { speaker: 'Ila', text: 'The people we carried... and the memory of what we built together.' },
          { speaker: 'Sage Markandeya', text: 'Preservation clings to the wave; acceptance trusts the ocean. Release the Last Anchor, and walk gently toward the quiet dawn ahead.' },
        ],
      },
      {
        id: 'ls_keeper_final',
        name: 'The Keeper',
        spriteKey: 'keeper',
        x: 1590,
        y: 248,
        flipX: true,
        dialogue: [
          voicedLine('vo_ls_keeper_final'),
          voicedLine('vo_ls_ila_answer'),
          { speaker: 'The Keeper', text: '...Perhaps a memory held in stone is heavier than one carried in living hands. Do what you must, surveyor.' },
        ],
      },
    ],
    nodes: [
      {
        id: 'ls_seal_1',
        x: 1020,
        y: 238,
        kind: 'seal',
        label: 'Release Preservation Seal I',
      },
      {
        id: 'ls_seal_2',
        x: 1410,
        y: 174,
        kind: 'seal',
        states: ['C'],
        label: 'Release Preservation Seal II',
      },
      {
        id: 'ls_seal_3',
        x: 1650,
        y: 248,
        kind: 'seal',
        label: 'Release The Last Anchor Seal III',
      },
      {
        id: 'ls_banyan_leaf',
        x: 2150,
        y: 268,
        kind: 'leaf',
        label: 'Approach the Quiet Horizon',
        unlockJournal: 'interp_markandeya_leaf',
      },
    ],
  },
};

export const WORLD_CHART_ORDER: Exclude<RegionId, 'vetravati_opening'>[] = [
  'refuge',
  'drowned_capital',
  'canopy_sea',
  'sunken_observatory',
  'salt_kingdom',
  'abyssal_archive',
  'last_shore',
];
