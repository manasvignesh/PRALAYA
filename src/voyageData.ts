import type { CraftingMaterials, DialogueLine, EquipmentId, RealityState, RegionId } from './types';
import { voicedLine } from './voiceScript';

export type VoyageWeather = 'aftermath' | 'mist' | 'storm' | 'still' | 'abyss' | 'cosmic';

export interface VoyageObstacle {
  id: string;
  kind: 'wreckage' | 'banyan_root' | 'storm_debris' | 'reef_gate' | 'abyssal_current_gate' | 'phase_spire';
  x: number;
  yOffset: number;
  w: number;
  h: number;
  states?: RealityState[]; // When present, only solid in these reality states!
  clearedBySwitchId?: string;
}

export interface VoyageWaveCrest {
  id: string;
  baseX: number;
  speed: number;
  height: number;
}

export interface VoyageCurrentBand {
  id: string;
  x: number;
  w: number;
  vx: number;
  clearedBySwitchId?: string;
  states?: RealityState[];
}

export interface VoyageDockStop {
  id: string;
  x: number;
  label: string;
  kind: 'salvage_platform' | 'emergency_lee' | 'dive_trench' | 'resonance_buoy';
  switchId?: string; // Clearing obstacle/gate or calming current
  switchLabel?: string;
  diveRewardId?: string;
  diveDepthY?: number;
  healsHull?: boolean;
  rewardMaterials?: Partial<CraftingMaterials>;
  unlocksWeapon?: EquipmentId;
  dialogue?: DialogueLine[];
}

export interface VoyageDiscoveryEvent {
  id: string;
  x: number;
  kind: 'wanderer_crossing' | 'survivor_rescue' | 'salvage' | 'submerged_landmark' | 'keeper_echo';
  label: string;
  rescueName?: string;
  rewardMaterials?: Partial<CraftingMaterials>;
  requiresTether?: boolean;
  dialogue: DialogueLine[];
}

export interface VoyageDef {
  id: Exclude<RegionId, 'vetravati_opening'>;
  title: string;
  subtitle: string;
  worldWidth: number;
  waterY: number;
  weather: VoyageWeather;
  baseWaveAmp: number;
  stormIntensity: number; // 0..1
  allowResonance: boolean;
  skyTint: number;
  waterColor: number;
  crestColor: number;
  hasMirrorGhost?: { x: number; label: string };
  windLabel: string;
  obstacles: VoyageObstacle[];
  currents: VoyageCurrentBand[];
  waveCrests: VoyageWaveCrest[];
  docks: VoyageDockStop[];
  discoveries: VoyageDiscoveryEvent[];
  introDialogue: DialogueLine[];
  arrivalX: number;
}

export const VOYAGES: Record<Exclude<RegionId, 'vetravati_opening'>, VoyageDef> = {
  refuge: {
    id: 'refuge',
    title: 'Homeward Tide — Toward The Floating Refuge',
    subtitle: 'Calm lanterns gather upon the open swell.',
    worldWidth: 1650,
    waterY: 238,
    weather: 'mist',
    baseWaveAmp: 2.4,
    stormIntensity: 0.1,
    allowResonance: false,
    skyTint: 0x9cc0ba,
    waterColor: 0x16535d,
    crestColor: 0x9be2dc,
    windLabel: 'GENTLE WEST BREEZE',
    obstacles: [],
    currents: [],
    waveCrests: [],
    docks: [],
    discoveries: [
      {
        id: 'voy_ref_salvage',
        x: 780,
        kind: 'salvage',
        label: 'Net Driftwood & Copper Nails',
        rewardMaterials: { timber: 1, fibre: 1 },
        dialogue: [{ speaker: 'Ila', text: 'Good dry planks for Ketu’s raft extensions.' }],
      },
    ],
    introDialogue: [
      { speaker: 'Ila', text: 'The Refuge lantern beacons flicker softly on the western water.' },
    ],
    arrivalX: 1450,
  },

  drowned_capital: {
    id: 'drowned_capital',
    title: 'Voyage I — Escape from Vetravati',
    subtitle: 'Aftermath wreckage, floating eaves, and the first shadow beneath the hull.',
    worldWidth: 2850,
    waterY: 242,
    weather: 'aftermath',
    baseWaveAmp: 3.2,
    stormIntensity: 0.25,
    allowResonance: false,
    skyTint: 0x6f8b96,
    waterColor: 0x164d5c,
    crestColor: 0x7fd8df,
    windLabel: 'UNSTEADY AFTERMATH SWELL',
    obstacles: [
      { id: 'v1_wreck_1', kind: 'wreckage', x: 560, yOffset: -8, w: 68, h: 24 },
      { id: 'v1_wreck_2', kind: 'wreckage', x: 1640, yOffset: -10, w: 78, h: 26 },
      { id: 'v1_wreck_3', kind: 'wreckage', x: 2140, yOffset: -8, w: 72, h: 24 },
    ],
    currents: [
      { id: 'v1_cur_1', x: 900, w: 320, vx: -22 },
    ],
    waveCrests: [],
    docks: [
      {
        id: 'v1_repair_pier',
        x: 1120,
        label: 'Steady against Sunken Cornice & Patch Hull',
        kind: 'emergency_lee',
        healsHull: true,
        rewardMaterials: { timber: 1 },
        dialogue: [
          { speaker: 'Ila', text: 'A moment to wedge oakum into the hull seams. Use [S] / Down anytime to drop anchor and steady the bow.' },
        ],
      },
    ],
    discoveries: [
      {
        id: 'v1_rescue_stragglers',
        x: 780,
        kind: 'survivor_rescue',
        label: 'Pull Aboard Canal Families on Rooftop Raft',
        rescueName: 'Canal Stragglers',
        rewardMaterials: { fibre: 2 },
        dialogue: [
          { speaker: 'Stranded Ferryman', text: 'Over here! Our rudder snapped against the market gate—make room beside your lantern!' },
          { speaker: 'Ila', text: 'Hold my rope and step aboard slowly. Ketu is gathering survivors at a floating refuge.' },
        ],
      },
      {
        id: 'v1_wanderer',
        x: 1420,
        kind: 'wanderer_crossing',
        label: 'Observe Colossal Silhouette Beneath the Keel',
        dialogue: [voicedLine('vo_voy1_wanderer_sight')],
      },
      {
        id: 'v1_belltower',
        x: 2020,
        kind: 'submerged_landmark',
        label: 'Survey Half-Sunken Vetravati Gatehouse',
        rewardMaterials: { metal: 1, resin: 1 },
        dialogue: [
          { speaker: 'Ila', text: 'Only the brass finial of the south watchtower still breaks water. Devaki... please hold on.' },
        ],
      },
    ],
    introDialogue: [voicedLine('vo_voy1_ila_aftermath')],
    arrivalX: 2640,
  },

  canopy_sea: {
    id: 'canopy_sea',
    title: 'Voyage II — Into the Canopy Sea',
    subtitle: 'Flooded banyan corridors, shifting currents, and a root-choked sluice.',
    worldWidth: 3050,
    waterY: 240,
    weather: 'mist',
    baseWaveAmp: 2.5,
    stormIntensity: 0.18,
    allowResonance: false,
    skyTint: 0x7cb088,
    waterColor: 0x134e44,
    crestColor: 0x7be0a8,
    windLabel: 'CROSS-CANOPY EDDY',
    obstacles: [
      { id: 'v2_root_1', kind: 'banyan_root', x: 640, yOffset: -18, w: 66, h: 36 },
      { id: 'v2_log_gate', kind: 'banyan_root', x: 1680, yOffset: -24, w: 62, h: 48, clearedBySwitchId: 'v2_log_cleared' },
      { id: 'v2_root_2', kind: 'banyan_root', x: 2290, yOffset: -16, w: 72, h: 34 },
    ],
    currents: [
      { id: 'v2_eddy_1', x: 1050, w: 480, vx: -36, clearedBySwitchId: 'v2_log_cleared' },
    ],
    waveCrests: [],
    docks: [
      {
        id: 'v2_root_dock',
        x: 1520,
        label: 'Anchor at Submerged Root Platform & Clear Blocked Channel',
        kind: 'salvage_platform',
        switchId: 'v2_log_cleared',
        switchLabel: 'Pry Jammed Banyan Timber Gate Open',
        healsHull: true,
        rewardMaterials: { fibre: 2, timber: 1 },
        dialogue: [
          { speaker: 'Ila', text: 'The driftwood jam snapped loose! The channel east into the Canopy Sea runs free again.' },
        ],
      },
    ],
    discoveries: [
      {
        id: 'v2_lantern_crate',
        x: 920,
        kind: 'salvage',
        label: 'Recover Braided Banyan Cordage',
        rewardMaterials: { fibre: 2, resin: 1 },
        dialogue: [{ speaker: 'Ila', text: 'Tough aerial fibre—perfect for reinforcing climbing lines.' }],
      },
      {
        id: 'v2_alt_grove_spire',
        x: 2050,
        kind: 'submerged_landmark',
        label: 'Inspect Carvings Inside Hollow Banyan Arch',
        rewardMaterials: { metal: 1 },
        dialogue: [{ speaker: 'Ila', text: 'Chisel marks beneath three fathoms of water—older than any timber carpenter in Vetravati.' }],
      },
    ],
    introDialogue: [voicedLine('vo_voy2_ketu_roots')],
    arrivalX: 2840,
  },

  sunken_observatory: {
    id: 'sunken_observatory',
    title: 'Voyage III — The Storm Passage',
    subtitle: 'Cross-swells, rolling thunderheads, and telegraphed squall crests.',
    worldWidth: 3250,
    waterY: 238,
    weather: 'storm',
    baseWaveAmp: 6.2,
    stormIntensity: 0.92,
    allowResonance: false,
    skyTint: 0x526982,
    waterColor: 0x13304d,
    crestColor: 0x8ad0f0,
    windLabel: 'SQUALL GALE WESTWARD',
    obstacles: [
      { id: 'v3_deb_1', kind: 'storm_debris', x: 740, yOffset: -10, w: 62, h: 24 },
      { id: 'v3_deb_2', kind: 'storm_debris', x: 1310, yOffset: -12, w: 68, h: 26 },
      { id: 'v3_deb_3', kind: 'storm_debris', x: 2240, yOffset: -10, w: 74, h: 26 },
    ],
    currents: [
      { id: 'v3_wind_1', x: 520, w: 920, vx: -34 },
      { id: 'v3_wind_2', x: 1850, w: 900, vx: -42 },
    ],
    waveCrests: [
      { id: 'v3_crest_1', baseX: 1120, speed: 56, height: 18 },
      { id: 'v3_crest_2', baseX: 2050, speed: 62, height: 22 },
      { id: 'v3_crest_3', baseX: 2680, speed: 58, height: 18 },
    ],
    docks: [
      {
        id: 'v3_emergency_lee',
        x: 1640,
        label: 'Shelter Behind Basalt Sea-Stack & Repair Hull',
        kind: 'emergency_lee',
        healsHull: true,
        rewardMaterials: { timber: 2, metal: 1 },
        dialogue: [
          { speaker: 'Ketu', text: 'Catch your breath under the stone lee, Ila! Nail those loose strakes before we breast the second squall.' },
        ],
      },
    ],
    discoveries: [
      {
        id: 'v3_astrolabe_shard',
        x: 960,
        kind: 'salvage',
        label: 'Reel Storm-Tossed Brass Sector',
        rewardMaterials: { metal: 2 },
        dialogue: [{ speaker: 'Ila', text: 'This brass ring belongs to a sunken meridian table ahead.' }],
      },
      {
        id: 'v3_submerged_dome',
        x: 2450,
        kind: 'submerged_landmark',
        label: 'Witness Observatory Domes Breaking the Waves',
        rewardMaterials: { resin: 1 },
        dialogue: [{ speaker: 'Ila', text: 'Look east through the lightning—astronomical rings rising straight out of the storm trench!' }],
      },
    ],
    introDialogue: [voicedLine('vo_voy3_ketu_storm')],
    arrivalX: 3040,
  },

  salt_kingdom: {
    id: 'salt_kingdom',
    title: 'Voyage IV — The Silent Sea',
    subtitle: 'Dead-calm brine water, phantom reflections, and a bridge buried in memory.',
    worldWidth: 2950,
    waterY: 238,
    weather: 'still',
    baseWaveAmp: 0.6,
    stormIntensity: 0.0,
    allowResonance: true,
    skyTint: 0xc2b8d8,
    waterColor: 0x2c2848,
    crestColor: 0xd9cef0,
    hasMirrorGhost: {
      x: 1080,
      label: 'Salt Minaret Reflection (absent in the sky above)',
    },
    windLabel: 'DEAD CALM — ZERO DRIFT',
    obstacles: [
      { id: 'v4_reef_gate', kind: 'reef_gate', x: 1620, yOffset: -26, w: 68, h: 52, states: ['A'] },
    ],
    currents: [],
    waveCrests: [],
    docks: [
      {
        id: 'v4_resonance_buoy',
        x: 1470,
        label: 'Sound Survey Instrument [Q] Across Silent Reef',
        kind: 'resonance_buoy',
        rewardMaterials: { resin: 2 },
        dialogue: [
          { speaker: 'Ila', text: 'Look—in the Remembered World [Q], that stone barrier parts into a grand salt-arch canal!' },
        ],
      },
    ],
    discoveries: [
      {
        id: 'v4_mirror_study',
        x: 1080,
        kind: 'submerged_landmark',
        label: 'Study Impossible Inverted Spire Reflection',
        dialogue: [voicedLine('vo_voy4_ila_mirror')],
      },
      {
        id: 'v4_salt_cask',
        x: 2150,
        kind: 'salvage',
        label: 'Collect Salt-Sealed Resin Flask',
        rewardMaterials: { resin: 2, metal: 1 },
        dialogue: [{ speaker: 'Ila', text: 'Preserved perfectly in mineral salt—like nothing ever aged here.' }],
      },
    ],
    introDialogue: [
      { speaker: 'Ila', text: 'Even the waves have stopped here... Wait—why are spires reflected in water beneath an empty sky?' },
    ],
    arrivalX: 2740,
  },

  abyssal_archive: {
    id: 'abyssal_archive',
    title: 'Voyage V — The Deep Current',
    subtitle: 'Fierce trench outflows requiring an anchor dive beneath the hull.',
    worldWidth: 3150,
    waterY: 238,
    weather: 'abyss',
    baseWaveAmp: 3.4,
    stormIntensity: 0.45,
    allowResonance: true,
    skyTint: 0x455a78,
    waterColor: 0x091b33,
    crestColor: 0x52d6d8,
    windLabel: 'OPPOSING TRENCH OUTFLOW',
    obstacles: [
      { id: 'v5_trench_gate', kind: 'abyssal_current_gate', x: 1580, yOffset: -24, w: 66, h: 48, clearedBySwitchId: 'v5_sluice_opened' },
    ],
    currents: [
      { id: 'v5_opposing_1', x: 1080, w: 720, vx: -62, clearedBySwitchId: 'v5_sluice_opened' },
    ],
    waveCrests: [
      { id: 'v5_crest_1', baseX: 2240, speed: 52, height: 15 },
    ],
    docks: [
      {
        id: 'v5_dive_trench',
        x: 1210,
        label: 'Drop Anchor & Dive Beneath Hull to Unlatch Trench Sluice',
        kind: 'dive_trench',
        switchId: 'v5_sluice_opened',
        switchLabel: 'Strike Submerged Trench Lock & Reopen Passage',
        diveDepthY: 324,
        healsHull: true,
        rewardMaterials: { metal: 2, resin: 2 },
        dialogue: [
          { speaker: 'Ila', text: 'The bronze sluice valve dropped cleanly! The opposing outflow just subsided.' },
        ],
      },
    ],
    discoveries: [
      {
        id: 'v5_wanderer_deep',
        x: 2040,
        kind: 'wanderer_crossing',
        label: 'Cross Paths with the Luminous Wanderer',
        rewardMaterials: { resin: 2 },
        dialogue: [
          { speaker: 'Ila', text: 'It remembers the current paths better than any compass. Look how the dark water glows along its wake.' },
        ],
      },
    ],
    introDialogue: [voicedLine('vo_voy5_ila_deep')],
    arrivalX: 2940,
  },

  last_shore: {
    id: 'last_shore',
    title: 'Voyage VI — The Broken Horizon',
    subtitle: 'Reversing tides, floating fragments, and shifting ages upon the edge of creation.',
    worldWidth: 3400,
    waterY: 238,
    weather: 'cosmic',
    baseWaveAmp: 4.5,
    stormIntensity: 0.65,
    allowResonance: true,
    skyTint: 0x8e7ec2,
    waterColor: 0x10183a,
    crestColor: 0xf2cf8a,
    hasMirrorGhost: {
      x: 1380,
      label: 'Inverted Stars Reflecting Upward Through the Waves',
    },
    windLabel: 'DESTABILIZED COSMIC TIDE',
    obstacles: [
      { id: 'v6_phase_spire_1', kind: 'phase_spire', x: 1120, yOffset: -24, w: 68, h: 48, states: ['A'] },
      { id: 'v6_phase_spire_2', kind: 'phase_spire', x: 2080, yOffset: -24, w: 72, h: 48, states: ['A', 'B'] },
    ],
    currents: [
      { id: 'v6_rev_cur_1', x: 820, w: 420, vx: -46, states: ['A'] },
      { id: 'v6_rev_cur_2', x: 1820, w: 500, vx: -50, states: ['B'] },
    ],
    waveCrests: [
      { id: 'v6_crest_1', baseX: 1580, speed: 60, height: 18 },
      { id: 'v6_crest_2', baseX: 2560, speed: 64, height: 20 },
    ],
    docks: [
      {
        id: 'v6_anchor_lee',
        x: 1740,
        label: 'Rest Beside Floating Salt Terrace & Mend Hull',
        kind: 'emergency_lee',
        healsHull: true,
        rewardMaterials: { resin: 2, timber: 1 },
        dialogue: [
          { speaker: 'Ketu', text: 'Sky below, ocean above... Stay steady, Ila. The Keeper’s final anchor lies just beyond this reef.' },
        ],
      },
    ],
    discoveries: [
      {
        id: 'v6_keeper_echo',
        x: 2480,
        kind: 'keeper_echo',
        label: 'Listen to The Keeper’s Recorded Archive Voice',
        dialogue: [
          {
            speaker: 'Archive Echo (The Keeper)',
            text: 'Before this ocean, three heavens sang and vanished. Why blame a mortal archivist for hammering iron into memory to keep them?',
          },
        ],
      },
    ],
    introDialogue: [voicedLine('vo_voy6_ketu_horizon')],
    arrivalX: 3180,
  },
};
