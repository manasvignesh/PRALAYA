import type { RealityState, RegionId } from '../types';
import type { BindableMechanism } from './resonanceSystem';

export type MaterialKey =
  | 'stone'
  | 'stoneRemembered'
  | 'terracotta'
  | 'teak'
  | 'bronze'
  | 'gold'
  | 'bark'
  | 'foliage'
  | 'salt'
  | 'abyss'
  | 'ancestral'
  | 'clothSaffron'
  | 'clothIndigo'
  | 'clothCream'
  | 'lanternGlow';

export type PropKind =
  | 'house'
  | 'pillar'
  | 'arch'
  | 'dome'
  | 'tree'
  | 'banyan'
  | 'lantern_post'
  | 'pottery'
  | 'market_stall'
  | 'relief_slab'
  | 'waterwheel'
  | 'sluice_gate'
  | 'observatory_ring'
  | 'salt_spire'
  | 'obelisk'
  | 'banyan_leaf'
  | 'boat_wreck'
  | 'anchor_shrine';

export interface BoxGeometryDef {
  id: string;
  x: number;
  y: number; // bottom center Y
  z: number;
  w: number;
  h: number;
  d: number;
  mat: MaterialKey;
  states?: RealityState[];
  isOneWay?: boolean;
  /** Raised deltaY when causality raises/activates this platform */
  causalLiftId?: string;
  causalLiftY?: number;
  /** Collapses during Chapter 1 flood escape */
  collapsesInDeluge?: boolean;
  label?: string;
}

export interface PropDef {
  id: string;
  kind: PropKind;
  x: number;
  y: number;
  z: number;
  scale?: number;
  rotY?: number;
  states?: RealityState[];
  spinTargetId?: string;
}

export interface NpcDef {
  id: string;
  name: string;
  role: 'devaki' | 'ketu' | 'keeper' | 'markandeya' | 'villager';
  clothColor?: number;
  x: number;
  y: number;
  z: number;
  rotY?: number;
  states?: RealityState[];
  dialogueKey: string;
  optional?: boolean;
  rescueGroup?: string;
}

export interface EnemyDef {
  id: string;
  kind: 'echo_eater' | 'meridian_sentinel' | 'archive_warden' | 'keeper_echo';
  name: string;
  x: number;
  y: number;
  z: number;
  patrolRadius: number;
  hp: number;
  shieldedByMechId?: string;
  states?: RealityState[];
}

export interface InteractableDef {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  kind:
    | 'rope_repair'
    | 'water_gate'
    | 'relief_inspect'
    | 'rescue_child'
    | 'rescue_kashi'
    | 'harbour_escape'
    | 'bind_mech'
    | 'seal_switch'
    | 'craft_bench'
    | 'voyage_helm'
    | 'chapter_exit'
    | 'ending_choice'
    | 'collect_salvage'
    | 'air_pocket'
    | 'witness_leaf';
  mechId?: string;
  states?: RealityState[];
  requiresPhase?: string;
}

export interface WorldChapterDef {
  id: RegionId;
  chapterTitle: string;
  subtitle: string;
  allowStateC: boolean;
  maxBinds: number;
  initialReality: RealityState;
  baseWaterY: number;
  skyTopColor: number;
  skyHorizonColor: number;
  fogColor: number;
  fogDensity: number;
  hasWanderer?: boolean;
  hasStarsBelow?: boolean;
  spawnPos: { x: number; y: number; z: number };
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  solids: BoxGeometryDef[];
  props: PropDef[];
  mechanisms: BindableMechanism[];
  npcs: NpcDef[];
  enemies: EnemyDef[];
  interactables: InteractableDef[];
  /** Causal currents driven or calmed by mechanism ids */
  currents: {
    id: string;
    x: number;
    z: number;
    radius: number;
    forceX: number;
    forceZ: number;
    calmedByMechId?: string;
  }[];
}

export const OCEAN_WAYPOINTS: {
  region: RegionId;
  title: string;
  act: string;
  x: number;
  z: number;
  beaconColor: number;
  description: string;
  discoveryLine: string;
}[] = [
  {
    region: 'refuge',
    title: 'The Floating Refuge',
    act: 'Safe Harbour',
    x: 0,
    z: 0,
    beaconColor: 0xffb347,
    description: 'Lantern-lit timber rafts moored over calm shallows. Craft spear upgrades & speak with survivors.',
    discoveryLine: 'The Floating Refuge glows warmly — Ketu waves a lantern from the stern.',
  },
  {
    region: 'drowned_capital',
    title: 'Ch II — Viranagar, Drowned Twice',
    act: 'Act I',
    x: -34,
    z: -28,
    beaconColor: 0x55d6e8,
    description: 'A village frozen inside its own lantern memory. Expose Present reality and bind the timber causeway.',
    discoveryLine: 'Ketu’s voice lowers: "Lanterns burning over bottomless water… that street shouldn’t be standing."',
  },
  {
    region: 'canopy_sea',
    title: 'Ch III — The Canopy Sea',
    act: 'Act II',
    x: 38,
    z: -32,
    beaconColor: 0x67d979,
    description: 'Colossal submerged banyan roots guarded by a furious whirlpool. Calm the Root Weir to reach Vana.',
    discoveryLine: 'Huge braided banyan roots pierce the waves while something immense glides far below the keel.',
  },
  {
    region: 'sunken_observatory',
    title: 'Ch IV — Sunken Observatory',
    act: 'Act II',
    x: 42,
    z: 34,
    beaconColor: 0xe6a145,
    description: 'Massive bronze armillary rings stalled in floodwater. Bind the remembered waterwheel to break the Sentinel.',
    discoveryLine: 'Bronze celestial rings jut out of the tide like a drowned clock waiting to turn.',
  },
  {
    region: 'salt_kingdom',
    title: 'Ch V — The Salt Kingdom',
    act: 'Act II',
    x: -38,
    z: 36,
    beaconColor: 0xede6d6,
    description: 'Pale mineral colonnades arrested by The Keeper. Reunite with Devaki and choose whether to free the Salt Ferry.',
    discoveryLine: 'Salt crystals crust the horizon. Not a single wave breaks against the white steps.',
  },
  {
    region: 'abyssal_archive',
    title: 'Ch VI — The Abyssal Archive',
    act: 'Act III',
    x: 0,
    z: -56,
    beaconColor: 0xc978ff,
    description: 'Midnight vaults belonging to a Previous Creation. Breathe from air pockets and wield State C light.',
    discoveryLine: 'Gold-veined monoliths hum beneath the abyss — architecture no human hands in Vetravati carved.',
  },
  {
    region: 'last_shore',
    title: 'Ch VII–IX — Sea of All Things & Last Shore',
    act: 'Finale',
    x: 0,
    z: 62,
    beaconColor: 0xffe49e,
    description: 'Inverted stars shimmer beneath the waves. Speak with Markandeya, face The Keeper, and witness The Leaf.',
    discoveryLine: 'Stars drift both above the mast and underneath the dark glass of the sea.',
  },
];

const CHAPTER_VETRAVATI: WorldChapterDef = {
  id: 'vetravati_opening',
  chapterTitle: 'Chapter I — The Day Without Stars',
  subtitle: 'Vetravati · Dawn Before Dissolution',
  allowStateC: false,
  maxBinds: 1,
  initialReality: 'B', // Living city before the flood! During deluge it transitions to 'A'
  baseWaterY: -1.6,
  skyTopColor: 0x264b6e,
  skyHorizonColor: 0xf4a261,
  fogColor: 0xd99b66,
  fogDensity: 0.0085,
  spawnPos: { x: -24, y: 1.0, z: 4 },
  bounds: { minX: -36, maxX: 46, minZ: -26, maxZ: 24 },
  solids: [
    // Ila's Home Courtyard & Canal West Bank
    { id: 'home_terrace', x: -24, y: 0, z: 4, w: 16, h: 1.0, d: 18, mat: 'terracotta', label: "Ila's Terrace" },
    // Canal Channel (water shows between x=-16 and x=-8)
    { id: 'canal_bed', x: -12, y: -2.6, z: 4, w: 8, h: 0.6, d: 44, mat: 'stone' },
    // Timber Market Bridge (collapses during Deluge unless player finds higher rooftop route)
    { id: 'market_bridge', x: -12, y: 0.2, z: 4, w: 9.5, h: 0.6, d: 4.5, mat: 'teak', collapsesInDeluge: true },
    // Central Market Plaza & Craft Quarter
    { id: 'market_plaza', x: 2, y: 0, z: 4, w: 20, h: 1.0, d: 24, mat: 'stoneRemembered', label: 'Vetravati Market' },
    // Elevated Rooftop Walkway (safe alternate flood route!)
    { id: 'rooftop_west', x: -12, y: 3.1, z: -8, w: 12, h: 0.6, d: 5, mat: 'terracotta', isOneWay: true },
    { id: 'rooftop_east', x: 6, y: 3.1, z: -8, w: 14, h: 0.6, d: 5, mat: 'terracotta', isOneWay: true },
    // Vapi Reservoir Promenade (North-East)
    { id: 'vapi_dam_deck', x: 20, y: 1.5, z: -6, w: 14, h: 2.5, d: 16, mat: 'stoneRemembered', label: 'Vapi Reservoir' },
    { id: 'vapi_stairs_mid', x: 13.5, y: 0.8, z: -6, w: 3.5, h: 1.6, d: 6, mat: 'stoneRemembered' },
    // Underground Ancient Chamber beneath the Reservoir (accessed at x=24, z=-15)
    { id: 'vault_stairs', x: 25, y: -0.4, z: -15, w: 5, h: 1.0, d: 5, mat: 'stone' },
    { id: 'ancient_vault_floor', x: 31, y: -2.8, z: -18, w: 12, h: 0.8, d: 11, mat: 'ancestral', label: 'Prehistoric Vault' },
    // Harbour Ferry Pier (South-East)
    { id: 'harbour_causeway', x: 20, y: 0.1, z: 12, w: 14, h: 1.1, d: 12, mat: 'stoneRemembered', label: 'Harbour Pier' },
    { id: 'ferry_dock', x: 35, y: 0.0, z: 12, w: 14, h: 1.0, d: 8, mat: 'teak', label: 'Ferry Jetty' },
    // Safe flood high ground near harbour
    { id: 'harbour_gatehouse', x: 28, y: 3.0, z: 16, w: 7, h: 3.8, d: 6, mat: 'stoneRemembered' },
  ],
  props: [
    { id: 'ila_house', kind: 'house', x: -27, y: 1.0, z: 0, scale: 1.35, rotY: 0.2 },
    { id: 'potter_house', kind: 'house', x: 3, y: 1.0, z: -4, scale: 1.25, rotY: -0.3 },
    { id: 'cloth_stall_1', kind: 'market_stall', x: -2, y: 1.0, z: 10, scale: 1.15 },
    { id: 'cloth_stall_2', kind: 'market_stall', x: 7, y: 1.0, z: 9, scale: 1.15, rotY: 0.5 },
    { id: 'pottery_cluster', kind: 'pottery', x: 6, y: 1.0, z: -1, scale: 1.1 },
    { id: 'banyan_square', kind: 'banyan', x: -1, y: 1.0, z: 2, scale: 1.0 },
    { id: 'vapi_wheel', kind: 'waterwheel', x: 18, y: 2.8, z: -12, scale: 1.35, spinTargetId: 'vapi_reversed' },
    { id: 'vapi_gate', kind: 'sluice_gate', x: 22, y: 4.0, z: -12, scale: 1.0 },
    { id: 'relief_carving', kind: 'relief_slab', x: 34, y: -2.0, z: -21, scale: 1.5 },
    { id: 'lantern_home', kind: 'lantern_post', x: -18, y: 1.0, z: 6 },
    { id: 'lantern_market', kind: 'lantern_post', x: 8, y: 1.0, z: 4 },
    { id: 'lantern_harbour', kind: 'lantern_post', x: 31, y: 1.0, z: 10 },
    { id: 'pillar_n', kind: 'arch', x: 12, y: 1.0, z: 12, rotY: Math.PI / 2 },
  ],
  mechanisms: [],
  npcs: [
    {
      id: 'devaki_opening',
      name: 'Devaki',
      role: 'devaki',
      x: 19,
      y: 4.0,
      z: -4,
      rotY: -1.3,
      dialogueKey: 'ch1_devaki_intro',
    },
    {
      id: 'kashi_opening',
      name: 'Kashi (Potter)',
      role: 'villager',
      clothColor: 0xb85c38,
      x: 5,
      y: 1.0,
      z: 1,
      rotY: 0.4,
      dialogueKey: 'ch1_kashi_morning',
      rescueGroup: 'rescue_kashi',
    },
    {
      id: 'mira_child',
      name: 'Mira',
      role: 'villager',
      clothColor: 0xf4a261,
      x: -4,
      y: 1.0,
      z: 8,
      rotY: 2.2,
      dialogueKey: 'ch1_mira_dream',
      rescueGroup: 'rescue_child',
    },
    {
      id: 'musician_hari',
      name: 'Hari (Tanpura)',
      role: 'villager',
      clothColor: 0x3b6e8c,
      x: -20,
      y: 1.0,
      z: 8,
      rotY: 1.0,
      dialogueKey: 'ch1_festival_musician',
    },
  ],
  enemies: [],
  interactables: [
    {
      id: 'int_rope',
      label: '[E] Splice Canal Ferry Rope',
      x: -18,
      y: 1.0,
      z: 2,
      radius: 3.0,
      kind: 'rope_repair',
      requiresPhase: 'morning',
    },
    {
      id: 'int_vapi_gate',
      label: '[E] Open Vapi Auxiliary Sluice',
      x: 22,
      y: 4.0,
      z: -10,
      radius: 3.4,
      kind: 'water_gate',
      requiresPhase: 'rope_repaired',
    },
    {
      id: 'int_relief',
      label: '[E] Examine Prehistoric Flood Relief',
      x: 33,
      y: -2.0,
      z: -19,
      radius: 3.8,
      kind: 'relief_inspect',
      requiresPhase: 'gate_opened',
    },
    {
      id: 'int_rescue_mira',
      label: '[E] Guide Mira to Higher Arcade',
      x: -4,
      y: 1.0,
      z: 8,
      radius: 3.6,
      kind: 'rescue_child',
      requiresPhase: 'deluge',
    },
    {
      id: 'int_rescue_kashi',
      label: '[E] Pull Kashi Above Rising Water',
      x: 5,
      y: 1.0,
      z: 1,
      radius: 3.6,
      kind: 'rescue_kashi',
      requiresPhase: 'deluge',
    },
    {
      id: 'int_harbour_ferry',
      label: '[E] Release Ferry Lines (Devaki Holds Gate)',
      x: 38,
      y: 1.0,
      z: 12,
      radius: 4.0,
      kind: 'harbour_escape',
      requiresPhase: 'deluge',
    },
  ],
  currents: [],
};

const CHAPTER_VIRANAGAR: WorldChapterDef = {
  id: 'drowned_capital',
  chapterTitle: 'Chapter II — The Village That Drowned Twice',
  subtitle: 'Viranagar · Lantern Memory vs Drowned Present',
  allowStateC: false,
  maxBinds: 1,
  initialReality: 'B', // Illusion of dry lantern village first!
  baseWaterY: 0.4,
  skyTopColor: 0x0d1b2a,
  skyHorizonColor: 0x264653,
  fogColor: 0x162a38,
  fogDensity: 0.011,
  spawnPos: { x: -24, y: 1.0, z: 2 },
  bounds: { minX: -32, maxX: 36, minZ: -20, maxZ: 20 },
  solids: [
    // Landing jetty (always solid)
    { id: 'vira_dock', x: -24, y: 0, z: 2, w: 12, h: 1.0, d: 12, mat: 'teak', label: "Ketu's Skiff" },
    // Remembered Lantern Street (only solid in B!)
    { id: 'vira_street_west', x: -8, y: 0, z: 2, w: 16, h: 1.0, d: 12, mat: 'stoneRemembered', states: ['B'] },
    // Broken Present Piers (always solid in A/B)
    { id: 'vira_pier_mid', x: -8, y: -0.2, z: -8, w: 7, h: 1.0, d: 7, mat: 'stone' },
    // Causeway Bridge: normally only in B, OR persists in A if `vira_causeway_sluice` is BOUND!
  {
    id: 'vira_causeway',
    x: 6,
    y: -1.4,
    z: 2,
    w: 11,
    h: 2.2,
    d: 5.5,
    mat: 'teak',
    causalLiftId: 'vira_causeway',
    causalLiftY: 1.4,
  },
    // East Shrine Courtyard (Present ruins have broken archways; Survivors shelter on North High Terrace)
    { id: 'vira_east_courtyard', x: 20, y: 0, z: 2, w: 16, h: 1.0, d: 16, mat: 'stone' },
    { id: 'vira_high_shrine', x: 24, y: 2.4, z: -6, w: 10, h: 3.4, d: 8, mat: 'stoneRemembered', label: 'Lantern Shrine' },
  ],
  props: [
    { id: 'vira_house1', kind: 'house', x: -9, y: 1.0, z: 6, scale: 1.2, states: ['B'] },
    { id: 'vira_house2', kind: 'house', x: 22, y: 1.0, z: 7, scale: 1.25 },
    { id: 'vira_lantern_1', kind: 'lantern_post', x: -20, y: 1.0, z: 4 },
    { id: 'vira_lantern_2', kind: 'lantern_post', x: 15, y: 1.0, z: 4 },
    { id: 'vira_lantern_3', kind: 'lantern_post', x: 25, y: 3.4, z: -5 },
    { id: 'vira_wheel', kind: 'waterwheel', x: -8, y: 1.2, z: -8, scale: 1.1, spinTargetId: 'vira_causeway_sluice' },
    { id: 'vira_pillar_ruin', kind: 'pillar', x: 18, y: 1.0, z: -2, states: ['A'] },
  ],
  mechanisms: [
    {
      id: 'vira_causeway_sluice',
      name: 'Timber Causeway Gear',
      description: 'An intact timber bridge gear inside Viranagar’s remembered dusk.',
      kind: 'bridge',
      originState: 'B',
      x: -8,
      y: 0.8,
      z: -8,
      w: 1.4,
      h: 1.6,
      d: 1.4,
      operated: true,
      unlocksTargetId: 'vira_causeway',
      echoRisk: 0.45,
    },
  ],
  npcs: [
    {
      id: 'ketu_vira',
      name: 'Ketu',
      role: 'ketu',
      x: -21,
      y: 1.0,
      z: -1,
      rotY: 1.2,
      dialogueKey: 'ch2_ketu_arrival',
    },
    {
      id: 'asha_weaver',
      name: 'Asha (Weaver)',
      role: 'villager',
      clothColor: 0xe9c46a,
      x: 24,
      y: 3.4,
      z: -6,
      rotY: -1.4,
      dialogueKey: 'ch2_asha_memory',
    },
  ],
  enemies: [
    {
      id: 'vira_echo_1',
      kind: 'echo_eater',
      name: 'Hollow Echo Eater',
      x: 16,
      y: 1.0,
      z: 3,
      patrolRadius: 7,
      hp: 3,
      states: ['A'],
    },
  ],
  interactables: [
    {
      id: 'int_bind_causeway',
      label: '[B] Bind Causeway Gear Across Realities',
      x: -8,
      y: 1.0,
      z: -8,
      radius: 3.8,
      kind: 'bind_mech',
      mechId: 'vira_causeway_sluice',
    },
    {
      id: 'int_evacuate_asha',
      label: '[E] Guide Survivors Back to Ketu’s Boat',
      x: 24,
      y: 3.4,
      z: -6,
      radius: 3.6,
      kind: 'seal_switch',
    },
    {
      id: 'int_vira_board',
      label: '[E] Sail to Floating Refuge',
      x: -27,
      y: 1.0,
      z: 2,
      radius: 3.6,
      kind: 'voyage_helm',
    },
  ],
  currents: [],
};

const CHAPTER_REFUGE: WorldChapterDef = {
  id: 'refuge',
  chapterTitle: 'The Floating Refuge',
  subtitle: 'Safe Harbour · Lashing Timber & Stories Together',
  allowStateC: true,
  maxBinds: 1,
  initialReality: 'A',
  baseWaterY: 0,
  skyTopColor: 0x16324f,
  skyHorizonColor: 0xd88c51,
  fogColor: 0x264653,
  fogDensity: 0.007,
  spawnPos: { x: 0, y: 1.0, z: 2 },
  bounds: { minX: -24, maxX: 24, minZ: -20, maxZ: 20 },
  solids: [
    { id: 'refuge_main_deck', x: 0, y: 0, z: 0, w: 20, h: 1.0, d: 18, mat: 'teak', label: 'Central Raft' },
    { id: 'refuge_east_pier', x: 14, y: 0, z: 0, w: 10, h: 1.0, d: 10, mat: 'teak', label: 'Open Ocean Dock' },
    { id: 'refuge_west_kiln', x: -13, y: 0, z: -2, w: 9, h: 1.0, d: 10, mat: 'terracotta', label: "Kashi's Kiln" },
    { id: 'refuge_north_banyan', x: 0, y: 0.2, z: -12, w: 10, h: 1.2, d: 8, mat: 'foliage', label: "Vana's Sapling" },
  ],
  props: [
    { id: 'ref_hut_1', kind: 'house', x: -13, y: 1.0, z: -4, scale: 1.05 },
    { id: 'ref_pottery', kind: 'pottery', x: -11, y: 1.0, z: 1, scale: 1.0 },
    { id: 'ref_banyan', kind: 'banyan', x: 0, y: 1.2, z: -12, scale: 0.72 },
    { id: 'ref_lantern_1', kind: 'lantern_post', x: -6, y: 1.0, z: 5 },
    { id: 'ref_lantern_2', kind: 'lantern_post', x: 7, y: 1.0, z: -5 },
    { id: 'ref_lantern_3', kind: 'lantern_post', x: 17, y: 1.0, z: 3 },
    { id: 'ref_observatory_mini', kind: 'observatory_ring', x: 2, y: 1.4, z: 6, scale: 0.45 },
  ],
  mechanisms: [],
  npcs: [
    { id: 'ketu_hub', name: 'Ketu', role: 'ketu', x: 12, y: 1.0, z: -2, rotY: -1.4, dialogueKey: 'hub_ketu' },
    { id: 'kashi_hub', name: 'Kashi', role: 'villager', clothColor: 0xb85c38, x: -11, y: 1.0, z: 2, rotY: 1.1, dialogueKey: 'hub_kashi' },
    { id: 'devaki_hub', name: 'Devaki', role: 'devaki', x: 0, y: 1.2, z: -9, rotY: 0.1, dialogueKey: 'hub_devaki_reunion', optional: true },
  ],
  enemies: [],
  interactables: [
    {
      id: 'int_craft_workbench',
      label: '[E / I] Boatwright Workbench — Upgrade Spear & Hull',
      x: -5,
      y: 1.0,
      z: -4,
      radius: 3.4,
      kind: 'craft_bench',
    },
    {
      id: 'int_set_sail_ocean',
      label: '[E] Board Ferry — Sail the Open 3D Ocean',
      x: 17,
      y: 1.0,
      z: 0,
      radius: 3.8,
      kind: 'voyage_helm',
    },
  ],
  currents: [],
};

const CHAPTER_CANOPY: WorldChapterDef = {
  id: 'canopy_sea',
  chapterTitle: 'Chapter III — The Canopy Sea',
  subtitle: 'Submerged Forest · The Wanderer & The Root Weir',
  allowStateC: false,
  maxBinds: 1,
  initialReality: 'A',
  baseWaterY: 0.2,
  skyTopColor: 0x0b2e26,
  skyHorizonColor: 0x2d6a4f,
  fogColor: 0x1b4332,
  fogDensity: 0.0095,
  hasWanderer: true,
  spawnPos: { x: -24, y: 1.0, z: 0 },
  bounds: { minX: -32, maxX: 38, minZ: -24, maxZ: 24 },
  solids: [
    { id: 'canopy_pier', x: -24, y: 0, z: 0, w: 12, h: 1.0, d: 10, mat: 'bark', label: 'Ferry Mooring' },
    // Western Root Island
    { id: 'canopy_west_root', x: -6, y: 0, z: 0, w: 16, h: 1.4, d: 14, mat: 'bark' },
    // Remembered Root Weir Gate: intact in B! Bind it so it stays intact in A & calms the whirlpool!
    { id: 'canopy_weir_walkway', x: 7, y: 0, z: 0, w: 10, h: 1.2, d: 6, mat: 'bark', states: ['B'] },
    // High Banyan Pavilion holding Orchard Keeper Vana
    { id: 'canopy_pavilion_step', x: 16, y: 1.5, z: -6, w: 8, h: 2.5, d: 8, mat: 'bark' },
    { id: 'canopy_pavilion_top', x: 25, y: 3.2, z: -6, w: 12, h: 4.2, d: 12, mat: 'foliage', label: "Vana's Banyan Loft" },
    // East Tide Shelf (Present)
    { id: 'canopy_east_shelf', x: 20, y: 0, z: 8, w: 14, h: 1.0, d: 10, mat: 'stone' },
  ],
  props: [
    { id: 'canopy_banyan_huge', kind: 'banyan', x: 26, y: 4.2, z: -8, scale: 1.9 },
    { id: 'canopy_banyan_w', kind: 'banyan', x: -8, y: 1.4, z: -5, scale: 1.4 },
    { id: 'canopy_weir_gate', kind: 'sluice_gate', x: -4, y: 1.4, z: 4, scale: 1.2 },
    { id: 'canopy_lantern', kind: 'lantern_post', x: 24, y: 4.2, z: -2 },
  ],
  mechanisms: [
    {
      id: 'canopy_root_weir',
      name: 'Ancient Root Weir',
      description: 'Braided banyan timber weir calm in remembered tides.',
      kind: 'root_weir',
      originState: 'B',
      x: -4,
      y: 1.4,
      z: 4,
      w: 1.6,
      h: 2.0,
      d: 1.6,
      operated: true,
      affectsWaterY: -0.2,
      unlocksTargetId: 'canopy_whirlpool_calm',
      echoRisk: 0.5,
    },
  ],
  npcs: [
    { id: 'vana_canopy', name: 'Vana (Orchard Keeper)', role: 'villager', clothColor: 0x52b788, x: 25, y: 4.2, z: -6, rotY: -1.6, dialogueKey: 'ch3_vana_rescue' },
  ],
  enemies: [
    { id: 'canopy_echo', kind: 'echo_eater', name: 'Kelp Echo Eater', x: 18, y: 1.0, z: 8, patrolRadius: 6, hp: 3 },
  ],
  interactables: [
    { id: 'int_bind_weir', label: '[B] Bind Ancient Root Weir', x: -4, y: 1.4, z: 4, radius: 3.8, kind: 'bind_mech', mechId: 'canopy_root_weir' },
    { id: 'int_rescue_vana', label: '[E] Lower Rope Basket & Unlock Tethered Spear', x: 25, y: 4.2, z: -6, radius: 3.8, kind: 'seal_switch' },
    { id: 'int_canopy_sail', label: '[E] Return to Open Sea', x: -27, y: 1.0, z: 0, radius: 3.6, kind: 'voyage_helm' },
  ],
  currents: [
    { id: 'canopy_whirlpool', x: 10, z: 2, radius: 9, forceX: -9.5, forceZ: 3.5, calmedByMechId: 'canopy_whirlpool_calm' },
  ],
};

const CHAPTER_OBSERVATORY: WorldChapterDef = {
  id: 'sunken_observatory',
  chapterTitle: 'Chapter IV — The Sunken Observatory',
  subtitle: 'Meridian Rings · Causal Waterwheel & The Sentinel',
  allowStateC: false,
  maxBinds: 1,
  initialReality: 'A',
  baseWaterY: 0.3,
  skyTopColor: 0x0b1633,
  skyHorizonColor: 0x3b4e7a,
  fogColor: 0x162447,
  fogDensity: 0.0085,
  spawnPos: { x: -24, y: 1.0, z: 4 },
  bounds: { minX: -32, maxX: 38, minZ: -24, maxZ: 24 },
  solids: [
    { id: 'obs_landing', x: -24, y: 0, z: 4, w: 12, h: 1.0, d: 12, mat: 'stone', label: 'Aqueduct Steps' },
    { id: 'obs_ghat_step', x: -16, y: 0.1, z: 4, w: 5, h: 0.9, d: 7, mat: 'stone' },
    { id: 'obs_west_wheel_terrace', x: -6, y: 0.4, z: -6, w: 14, h: 1.4, d: 12, mat: 'stoneRemembered' },
    { id: 'obs_bridge_a', x: -5, y: 0, z: 4, w: 16, h: 1.0, d: 8, mat: 'stone' },
    { id: 'obs_east_causeway', x: 5, y: 0.0, z: 2, w: 7, h: 1.0, d: 6, mat: 'stone' },
    { id: 'obs_meridian_arena', x: 18, y: 0, z: 0, w: 22, h: 1.0, d: 22, mat: 'stone', label: 'Meridian Rotunda' },
    { id: 'obs_astronomy_dais', x: 26, y: 1.8, z: -8, w: 8, h: 2.8, d: 8, mat: 'bronze' },
  ],
  props: [
    { id: 'obs_dome_n', kind: 'dome', x: 22, y: 1.0, z: -12, scale: 1.6 },
    { id: 'obs_wheel_big', kind: 'waterwheel', x: -6, y: 2.0, z: -10, scale: 1.5, spinTargetId: 'observatory_waterwheel' },
    { id: 'obs_rings_giant', kind: 'observatory_ring', x: 18, y: 3.5, z: 0, scale: 2.2, spinTargetId: 'observatory_waterwheel' },
    { id: 'obs_pillar_1', kind: 'pillar', x: 10, y: 1.0, z: -7 },
    { id: 'obs_pillar_2', kind: 'pillar', x: 10, y: 1.0, z: 7 },
    { id: 'obs_lantern', kind: 'lantern_post', x: -16, y: 1.0, z: 6 },
  ],
  mechanisms: [
    {
      id: 'observatory_waterwheel',
      name: 'Remembered Aqueduct Wheel',
      description: 'Bronze waterwheel driving the Observatory armillary rings.',
      kind: 'waterwheel',
      originState: 'B',
      x: -6,
      y: 1.8,
      z: -6,
      w: 1.6,
      h: 2.0,
      d: 1.6,
      operated: true,
      affectsWaterY: -0.05,
      unlocksTargetId: 'meridian_sentinel_shield',
      echoRisk: 0.55,
    },
  ],
  npcs: [
    { id: 'daru_scholar', name: 'Daru (Astronomer)', role: 'villager', clothColor: 0x457b9d, x: 26, y: 2.8, z: -8, rotY: -1.8, dialogueKey: 'ch4_daru_rings' },
  ],
  enemies: [
    {
      id: 'meridian_sentinel',
      kind: 'meridian_sentinel',
      name: 'The Meridian Sentinel',
      x: 18,
      y: 1.0,
      z: 2,
      patrolRadius: 7,
      hp: 6,
      shieldedByMechId: 'meridian_sentinel_shield',
    },
  ],
  interactables: [
    { id: 'int_bind_obs_wheel', label: '[B] Bind Aqueduct Wheel (Spins Meridian Rings in Present)', x: -6, y: 1.8, z: -6, radius: 4.0, kind: 'bind_mech', mechId: 'observatory_waterwheel' },
    { id: 'int_daru_seal', label: '[E] Align Chart & Forge Reinforced Harpoon', x: 26, y: 2.8, z: -8, radius: 3.8, kind: 'seal_switch' },
    { id: 'int_obs_sail', label: '[E] Return to Open Sea', x: -27, y: 1.0, z: 4, radius: 3.6, kind: 'voyage_helm' },
  ],
  currents: [],
};

const CHAPTER_SALT: WorldChapterDef = {
  id: 'salt_kingdom',
  chapterTitle: 'Chapter V — The Salt Kingdom',
  subtitle: 'Frozen Mineral Palaces · The Keeper & Devaki',
  allowStateC: false,
  maxBinds: 1,
  initialReality: 'B',
  baseWaterY: 0.2,
  skyTopColor: 0x3b4d59,
  skyHorizonColor: 0xe6dfd3,
  fogColor: 0x9ab0b8,
  fogDensity: 0.008,
  spawnPos: { x: -24, y: 1.0, z: 0 },
  bounds: { minX: -32, maxX: 40, minZ: -24, maxZ: 24 },
  solids: [
    { id: 'salt_dock', x: -24, y: 0, z: 0, w: 12, h: 1.0, d: 12, mat: 'salt', label: 'Salt Pier' },
    { id: 'salt_plaza', x: -2, y: 0, z: 0, w: 22, h: 1.0, d: 20, mat: 'salt', label: 'Frozen Promenade' },
    // Crumbling Salt Ferry Gate (Bind salt_harbor_pylon to raise the submerged barge walkway!)
    { id: 'salt_ferry_bridge', x: 14, y: -1.6, z: -2, w: 12, h: 2.4, d: 6, mat: 'salt', causalLiftId: 'salt_ferry_bridge', causalLiftY: 1.6 },
    { id: 'salt_east_archive', x: 28, y: 0, z: 0, w: 16, h: 1.0, d: 18, mat: 'stoneRemembered', label: 'Salt Ferry & Devaki' },
  ],
  props: [
    { id: 'salt_spire_1', kind: 'salt_spire', x: -6, y: 1.0, z: -7, scale: 1.5 },
    { id: 'salt_spire_2', kind: 'salt_spire', x: 4, y: 1.0, z: 8, scale: 1.8 },
    { id: 'salt_obelisk', kind: 'obelisk', x: 0, y: 1.0, z: -3, scale: 1.5 },
    { id: 'salt_dome', kind: 'dome', x: 30, y: 1.0, z: 6, scale: 1.3 },
    { id: 'salt_lantern', kind: 'lantern_post', x: -16, y: 1.0, z: 4 },
  ],
  mechanisms: [
    {
      id: 'salt_harbor_pylon',
      name: 'Keeper’s Mineral Pylon',
      description: 'Crystalline anchor sustaining the fallen Salt Ferry span.',
      kind: 'salt_pylon',
      originState: 'B',
      x: 2,
      y: 1.0,
      z: -3,
      w: 1.4,
      h: 2.2,
      d: 1.4,
      operated: true,
      unlocksTargetId: 'salt_ferry_bridge',
      echoRisk: 0.5,
    },
  ],
  npcs: [
    { id: 'keeper_salt', name: 'The Keeper', role: 'keeper', x: 0, y: 1.0, z: -6, rotY: 0.3, dialogueKey: 'ch5_keeper_intro' },
    { id: 'devaki_salt', name: 'Devaki', role: 'devaki', x: 28, y: 1.0, z: -2, rotY: -1.5, dialogueKey: 'ch5_devaki_reunion' },
    { id: 'nila_salt', name: 'Nila (Salt Ferry)', role: 'villager', clothColor: 0xe9d8a6, x: 25, y: 1.0, z: 5, rotY: -2.0, dialogueKey: 'ch5_nila_ferry' },
  ],
  enemies: [
    { id: 'salt_echo', kind: 'echo_eater', name: 'Crystalline Echo', x: 22, y: 1.0, z: 2, patrolRadius: 5, hp: 4, states: ['A'] },
  ],
  interactables: [
    { id: 'int_bind_salt_pylon', label: '[B] Bind Mineral Pylon — Steady Salt Ferry Arch', x: 2, y: 1.0, z: -3, radius: 4.0, kind: 'bind_mech', mechId: 'salt_harbor_pylon' },
    { id: 'int_free_salt_ferry', label: '[E] Free Nila’s Salt Ferry & Escort Devaki', x: 26, y: 1.0, z: 4, radius: 4.0, kind: 'seal_switch' },
    { id: 'int_salt_sail', label: '[E] Return to Open Sea', x: -27, y: 1.0, z: 0, radius: 3.6, kind: 'voyage_helm' },
  ],
  currents: [],
};

const CHAPTER_ARCHIVE: WorldChapterDef = {
  id: 'abyssal_archive',
  chapterTitle: 'Chapter VI — The Abyssal Archive',
  subtitle: 'Previous Creation (State C) · Deep Air & Echoes',
  allowStateC: true,
  maxBinds: 1,
  initialReality: 'A',
  baseWaterY: 2.2, // Submerged deep abyss! Air pockets preserve breath.
  skyTopColor: 0x040712,
  skyHorizonColor: 0x181f38,
  fogColor: 0x0b1024,
  fogDensity: 0.012,
  spawnPos: { x: -24, y: 1.2, z: 0 },
  bounds: { minX: -32, maxX: 38, minZ: -22, maxZ: 22 },
  solids: [
    { id: 'arch_entry', x: -24, y: 0, z: 0, w: 12, h: 1.0, d: 12, mat: 'abyss', label: 'Diving Bell' },
    { id: 'arch_hall_w', x: -4, y: -0.6, z: 0, w: 18, h: 1.0, d: 16, mat: 'abyss' },
    // State C Previous Creation Walkways!
    { id: 'arch_creation_c_bridge', x: 10, y: 0.8, z: 0, w: 12, h: 1.0, d: 7, mat: 'ancestral', states: ['C'] },
    { id: 'arch_sanctum', x: 24, y: 0.6, z: 0, w: 16, h: 1.2, d: 18, mat: 'ancestral', label: 'Archive Core' },
  ],
  props: [
    { id: 'arch_obelisk_c', kind: 'obelisk', x: 26, y: 1.8, z: -5, scale: 1.6, states: ['C', 'B', 'A'] },
    { id: 'arch_relief_c', kind: 'relief_slab', x: 28, y: 2.2, z: 5, scale: 1.5 },
    { id: 'arch_lantern_air1', kind: 'lantern_post', x: -6, y: 0.4, z: 3 },
    { id: 'arch_lantern_air2', kind: 'lantern_post', x: 20, y: 1.8, z: -3 },
  ],
  mechanisms: [
    {
      id: 'archive_air_conduit',
      name: 'Ancestral Air Conduit',
      description: 'Previous-creation siphon venting abyssal vaults.',
      kind: 'sluice_gate',
      originState: 'C',
      x: -4,
      y: 0.4,
      z: 3,
      w: 1.4,
      h: 1.8,
      d: 1.4,
      operated: true,
      affectsWaterY: 0.3,
      unlocksTargetId: 'warden_barrier',
      echoRisk: 0.65,
    },
  ],
  npcs: [
    { id: 'keeper_archive', name: 'Memory of Keeper', role: 'keeper', x: 26, y: 1.8, z: -4, rotY: -1.5, states: ['C'], dialogueKey: 'ch6_previous_creation' },
  ],
  enemies: [
    { id: 'archive_warden', kind: 'archive_warden', name: 'The Archive Warden', x: 22, y: 1.8, z: 1, patrolRadius: 7, hp: 6, shieldedByMechId: 'warden_barrier' },
  ],
  interactables: [
    { id: 'int_air_bell_1', label: '[E] Breathe Bioluminescent Air Dome', x: -16, y: 1.0, z: 0, radius: 3.4, kind: 'air_pocket' },
    { id: 'int_bind_air_conduit', label: '[B] Bind Ancestral Conduit (Drains Vault in Present)', x: -4, y: 0.4, z: 3, radius: 4.0, kind: 'bind_mech', mechId: 'archive_air_conduit' },
    { id: 'int_archive_core', label: '[E] Recover Resonant Spearhead Blueprint', x: 27, y: 1.8, z: 0, radius: 3.8, kind: 'seal_switch' },
    { id: 'int_arch_sail', label: '[E] Surface to Open Sea', x: -27, y: 1.0, z: 0, radius: 3.6, kind: 'voyage_helm' },
  ],
  currents: [],
};

const CHAPTER_LAST_SHORE: WorldChapterDef = {
  id: 'last_shore',
  chapterTitle: 'Chapters VII–IX — Sea of All Things & The Leaf',
  subtitle: 'Where Stars Drift Below · Markandeya, The Keeper & The Banyan Leaf',
  allowStateC: true,
  maxBinds: 2,
  initialReality: 'A',
  baseWaterY: -0.2,
  skyTopColor: 0x050919,
  skyHorizonColor: 0x263563,
  fogColor: 0x0a1128,
  fogDensity: 0.0055,
  hasStarsBelow: true,
  spawnPos: { x: -26, y: 1.0, z: 0 },
  bounds: { minX: -36, maxX: 60, minZ: -24, maxZ: 24 },
  solids: [
    { id: 'shore_jetty', x: -26, y: 0, z: 0, w: 12, h: 1.0, d: 12, mat: 'stone', label: 'Starlit Spur' },
    { id: 'shore_step_west', x: -17, y: 0.2, z: -2, w: 8, h: 1.1, d: 6, mat: 'stone' },
    // Markandeya's Contemplation Spur
    { id: 'mark_spur', x: -8, y: 0.5, z: -4, w: 12, h: 1.5, d: 10, mat: 'stoneRemembered', label: 'Markandeya’s Spur' },
    // Tri-Reality Dual-Bind Causeway!
    { id: 'shore_bridge_b', x: 6, y: -1.6, z: -2, w: 10, h: 2.2, d: 6, mat: 'teak', causalLiftId: 'shore_bridge_b', causalLiftY: 1.6 },
    { id: 'shore_bridge_c', x: 18, y: -1.6, z: 2, w: 10, h: 2.2, d: 6, mat: 'ancestral', causalLiftId: 'shore_bridge_c', causalLiftY: 1.6 },
    // Keeper's Final Sanctuary Platform
    { id: 'keeper_sanctum', x: 32, y: 0, z: 0, w: 16, h: 1.2, d: 18, mat: 'gold', label: 'Last Anchor' },
    // Calm path toward Chapter IX Mirror Ocean & The Leaf
    { id: 'leaf_walkway', x: 48, y: -0.1, z: 0, w: 18, h: 0.8, d: 8, mat: 'stone', label: 'Endless Ocean Verge' },
  ],
  props: [
    { id: 'shore_obelisk_main', kind: 'obelisk', x: 34, y: 1.2, z: -5, scale: 1.8 },
    { id: 'shore_ring_sky', kind: 'observatory_ring', x: 32, y: 4.5, z: 0, scale: 1.6, spinTargetId: 'shore_creation_bridge' },
    { id: 'shore_lantern_m', kind: 'lantern_post', x: -11, y: 2.0, z: -2 },
    // The Banyan Leaf floating calmly far east on the quiet starlit mirror sea!
    { id: 'the_sacred_leaf', kind: 'banyan_leaf', x: 64, y: 0.12, z: 0, scale: 1.6 },
  ],
  mechanisms: [
    {
      id: 'shore_sluice_west',
      name: 'Vetravati Sluice Anchor',
      description: 'First span raised from Vetravati’s living canals.',
      kind: 'bridge',
      originState: 'B',
      x: -5,
      y: 2.0,
      z: -2,
      w: 1.4,
      h: 1.8,
      d: 1.4,
      operated: true,
      unlocksTargetId: 'shore_bridge_b',
      echoRisk: 0.45,
    },
    {
      id: 'shore_creation_bridge',
      name: 'First-Cycle Horizon Lock',
      description: 'Second span anchored out of an earlier cosmic creation.',
      kind: 'anchor_core',
      originState: 'C',
      x: 11,
      y: 0.6,
      z: -2,
      w: 1.6,
      h: 2.0,
      d: 1.6,
      operated: true,
      unlocksTargetId: 'shore_bridge_c',
      echoRisk: 0.55,
    },
  ],
  npcs: [
    { id: 'markandeya_final', name: 'Sage Markandeya', role: 'markandeya', x: -9, y: 2.0, z: -5, rotY: -1.1, dialogueKey: 'ch8_markandeya_stars' },
    { id: 'keeper_final', name: 'The Keeper', role: 'keeper', x: 32, y: 1.2, z: 0, rotY: -1.5, dialogueKey: 'ch8_keeper_final' },
  ],
  enemies: [
    { id: 'shore_echo', kind: 'echo_eater', name: 'Shattered Memory', x: 28, y: 1.2, z: 4, patrolRadius: 5, hp: 4, shieldedByMechId: 'shore_bridge_c' },
  ],
  interactables: [
    { id: 'int_bind_shore_b', label: '[B] Bind Vetravati Anchor (Lifts First Span)', x: -5, y: 2.0, z: -2, radius: 4.0, kind: 'bind_mech', mechId: 'shore_sluice_west' },
    { id: 'int_bind_shore_c', label: '[B] Bind First-Cycle Lock (Lifts Second Span)', x: 11, y: 0.6, z: -2, radius: 4.0, kind: 'bind_mech', mechId: 'shore_creation_bridge' },
    { id: 'int_ending_decision', label: '[E] Confront The Keeper — Hold the Shore or Release Creation', x: 32, y: 1.2, z: 0, radius: 4.4, kind: 'ending_choice' },
    { id: 'int_witness_leaf', label: '[E] Chapter IX — Stand on the Verge & Witness The Leaf', x: 52, y: 0.7, z: 0, radius: 4.6, kind: 'witness_leaf' },
    { id: 'int_shore_sail', label: '[E] Return to Open Sea', x: -29, y: 1.0, z: 0, radius: 3.6, kind: 'voyage_helm' },
  ],
  currents: [],
};

export const WORLD_CHAPTERS: Record<RegionId, WorldChapterDef> = {
  vetravati_opening: CHAPTER_VETRAVATI,
  refuge: CHAPTER_REFUGE,
  drowned_capital: CHAPTER_VIRANAGAR,
  canopy_sea: CHAPTER_CANOPY,
  sunken_observatory: CHAPTER_OBSERVATORY,
  salt_kingdom: CHAPTER_SALT,
  abyssal_archive: CHAPTER_ARCHIVE,
  last_shore: CHAPTER_LAST_SHORE,
};
