import type { DialogueLine } from './types';
import { voicedLine } from './voiceScript';

export interface PlatformDef {
  id: string;
  x: number; // left edge
  y: number; // top edge
  w: number;
  h: number;
  kind: 'stone' | 'wood' | 'roof' | 'collapsible';
  oneWay?: boolean;
  collapseAtX?: number; // triggers crumble during deluge when player approaches
}

export interface ClimbableDef {
  id: string;
  x: number; // center x
  topY: number;
  bottomY: number;
  kind: 'ladder' | 'rope';
  requiresRopeRepair?: boolean;
}

export interface WaterZoneDef {
  id: string;
  x: number;
  w: number;
  bottomY: number;
  baseSurfaceY: number;
  linkedToGate?: boolean;
  gateSurfaceY?: number;
}

export interface NpcDef {
  id: string;
  name: string;
  spriteKey: 'devaki' | 'villager';
  x: number;
  y: number; // feet y
  flipX?: boolean;
  dialogueMorning: DialogueLine[];
  dialogueDeluge?: DialogueLine[];
}

export interface ClothBannerDef {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: number;
}

export const WORLD_WIDTH = 4800;
export const WORLD_HEIGHT = 540;
export const NORMAL_WATER_Y = 336;
export const DELUGE_WATER_Y = 264;

export const PLATFORMS: PlatformDef[] = [
  // === ZONE 1: Ila's Terrace & Morning Market (x: 0 - 1150) ===
  { id: 'home_terrace', x: 0, y: 276, w: 310, h: 264, kind: 'stone' },
  { id: 'home_roof', x: 30, y: 204, w: 150, h: 16, kind: 'roof', oneWay: true },
  { id: 'canal_step_1a', x: 310, y: 310, w: 40, h: 230, kind: 'stone' },
  // Canal 1 water gap: x = 350..470
  { id: 'canal_step_1b', x: 470, y: 310, w: 40, h: 230, kind: 'stone' },
  { id: 'market_plaza', x: 510, y: 288, w: 420, h: 252, kind: 'stone' },
  { id: 'market_canopy_1', x: 560, y: 222, w: 145, h: 14, kind: 'wood', oneWay: true },
  { id: 'market_roof_2', x: 735, y: 186, w: 165, h: 16, kind: 'roof', oneWay: true },
  { id: 'market_ledge', x: 930, y: 268, w: 150, h: 272, kind: 'stone' },
  { id: 'canal_step_2a', x: 1080, y: 308, w: 36, h: 232, kind: 'stone' },

  // === ZONE 2: Broken Rope Bridge & Canal Workshops (x: 1116 - 2050) ===
  // Canal 2 gap: x = 1116..1310 (can jump via broken pier or swim/climb once rope is repaired)
  { id: 'broken_pier', x: 1185, y: 296, w: 68, h: 244, kind: 'stone' },
  { id: 'workshop_bank', x: 1310, y: 284, w: 360, h: 256, kind: 'stone' },
  { id: 'workshop_upper', x: 1380, y: 204, w: 220, h: 16, kind: 'roof', oneWay: true },
  // Rope bridge gap: x = 1670..1860 (high route via rope repair, low route via canal)
  { id: 'canal_step_3a', x: 1670, y: 314, w: 36, h: 226, kind: 'stone' },
  { id: 'canal_step_3b', x: 1824, y: 314, w: 36, h: 226, kind: 'stone' },
  { id: 'reservoir_approach', x: 1860, y: 278, w: 240, h: 262, kind: 'stone' },
  { id: 'approach_roof', x: 1890, y: 204, w: 160, h: 16, kind: 'roof', oneWay: true },

  // === ZONE 3: Stepped Reservoir (Vapi), Water Gate & Celestial Dial (x: 2100 - 3140) ===
  { id: 'vapi_step_l1', x: 2100, y: 308, w: 54, h: 232, kind: 'stone' },
  { id: 'vapi_step_l2', x: 2154, y: 340, w: 54, h: 200, kind: 'stone' },
  { id: 'vapi_floor', x: 2208, y: 452, w: 460, h: 88, kind: 'stone' },
  // Suspended stone walkway across reservoir
  { id: 'vapi_bridge', x: 2180, y: 266, w: 220, h: 16, kind: 'collapsible', collapseAtX: 2480 },
  { id: 'gate_island', x: 2420, y: 276, w: 190, h: 108, kind: 'stone' }, // underwater passage runs below y=384..452!
  { id: 'vapi_step_r2', x: 2668, y: 340, w: 54, h: 200, kind: 'stone' },
  { id: 'vapi_step_r1', x: 2722, y: 308, w: 54, h: 232, kind: 'stone' },
  { id: 'observatory_plaza', x: 2776, y: 274, w: 364, h: 266, kind: 'stone' },
  { id: 'observatory_canopy', x: 2820, y: 196, w: 180, h: 16, kind: 'roof', oneWay: true },

  // === ZONE 4: Escape Viaduct & Eastern Ferry Terminal (x: 3140 - 3680) ===
  { id: 'escape_arch_1', x: 3140, y: 246, w: 118, h: 18, kind: 'collapsible', collapseAtX: 3175 },
  { id: 'escape_pillar_1', x: 3278, y: 232, w: 92, h: 308, kind: 'stone' },
  { id: 'escape_arch_2', x: 3370, y: 242, w: 110, h: 18, kind: 'collapsible', collapseAtX: 3405 },
  { id: 'harbor_quay', x: 3480, y: 254, w: 195, h: 286, kind: 'stone' },
  { id: 'harbor_step', x: 3675, y: 286, w: 44, h: 254, kind: 'stone' },

  // Underwater harbor bed extending to the open sea
  { id: 'ocean_floor', x: 3719, y: 486, w: 1081, h: 54, kind: 'stone' },
];

export const CLIMBABLES: ClimbableDef[] = [
  { id: 'lad_home', x: 160, topY: 204, bottomY: 276, kind: 'ladder' },
  { id: 'lad_market', x: 588, topY: 222, bottomY: 288, kind: 'ladder' },
  { id: 'lad_market_high', x: 756, topY: 186, bottomY: 226, kind: 'ladder' },
  { id: 'rope_workshop', x: 1412, topY: 204, bottomY: 284, kind: 'rope' },
  // Repairable mooring rope linking workshop roof across canal 3
  { id: 'rope_repaired_link', x: 1748, topY: 186, bottomY: 310, kind: 'rope', requiresRopeRepair: true },
  { id: 'lad_approach', x: 1916, topY: 204, bottomY: 278, kind: 'ladder' },
  { id: 'rope_gate_shaft', x: 2636, topY: 268, bottomY: 448, kind: 'rope' },
  { id: 'lad_obs', x: 2848, topY: 196, bottomY: 274, kind: 'ladder' },
];

export const WATER_ZONES: WaterZoneDef[] = [
  { id: 'canal_1', x: 310, w: 200, bottomY: WORLD_HEIGHT, baseSurfaceY: NORMAL_WATER_Y },
  { id: 'canal_2', x: 1080, w: 230, bottomY: WORLD_HEIGHT, baseSurfaceY: NORMAL_WATER_Y },
  { id: 'canal_3', x: 1670, w: 190, bottomY: WORLD_HEIGHT, baseSurfaceY: NORMAL_WATER_Y },
  { id: 'reservoir', x: 2100, w: 676, bottomY: 452, baseSurfaceY: 356, linkedToGate: true, gateSurfaceY: 432 },
  { id: 'harbor_sea', x: 3140, w: 1660, bottomY: WORLD_HEIGHT, baseSurfaceY: NORMAL_WATER_Y },
];

export const NPCS: NpcDef[] = [
  {
    id: 'devaki_morning_meet',
    name: 'Devaki',
    spriteKey: 'devaki',
    x: 245,
    y: 276,
    flipX: true,
    dialogueMorning: [
      voicedLine('vo_op_devaki_welcome'),
      voicedLine('vo_op_ila_reply'),
      voicedLine('vo_op_devaki_tease'),
    ],
  },
  {
    id: 'artisan_market',
    name: 'Kashi the Potter',
    spriteKey: 'villager',
    x: 675,
    y: 288,
    flipX: true,
    dialogueMorning: [
      voicedLine('vo_op_kashi_morning'),
      { speaker: 'Ila', text: 'Fish in a dry gutter, upside-down reflections... I had better repair the workshop mooring rope and catch up with Devaki at the reservoir.' },
    ],
    dialogueDeluge: [
      { speaker: 'Kashi the Potter', text: 'The wells are overflowing from underneath! Head for the high viaduct arches and the eastern ferry!' },
    ],
  },
  {
    id: 'child_well',
    name: 'Child by the Well',
    spriteKey: 'villager',
    x: 845,
    y: 288,
    flipX: false,
    dialogueMorning: [voicedLine('vo_op_dream_child')],
    dialogueDeluge: [
      { speaker: 'Child by the Well', text: 'Ila! My parents ran toward the east boat quay!' },
    ],
  },
  {
    id: 'boatwright_workshop',
    name: 'Maran the Ropemaker',
    spriteKey: 'villager',
    x: 1510,
    y: 284,
    flipX: false,
    dialogueMorning: [
      { speaker: 'Maran the Ropemaker', text: 'The mooring line by the east bollard snapped before sunrise—with zero tension on it. Lash it back with your surveyor knots, Ila, and take care near the weir.' },
    ],
    dialogueDeluge: [
      { speaker: 'Maran the Ropemaker', text: 'Ila! The eastern ferry is still afloat—go!' },
    ],
  },
  {
    id: 'weaver_meera',
    name: 'Meera the Festival Weaver',
    spriteKey: 'villager',
    x: 1965,
    y: 278,
    flipX: true,
    dialogueMorning: [
      { speaker: 'Meera', text: 'I hung the saffron cloths before dawn, yet every bird in the river marsh rose together and flew east out over open sea. Have you ever seen them abandon festival grain?' },
    ],
    dialogueDeluge: [
      { speaker: 'Meera', text: 'Run east! Don’t look back at the lower terraces!' },
    ],
  },
  {
    id: 'devaki',
    name: 'Devaki',
    spriteKey: 'devaki',
    x: 2290,
    y: 266,
    flipX: true,
    dialogueMorning: [
      voicedLine('vo_op_reservoir_reverse'),
      { speaker: 'Devaki', text: 'Climb to the copper sluice wheel on the center island and open the Water Gate. Then inspect the Celestial Dial on the eastern terrace.' },
      { speaker: 'Ila', text: 'Understood, Devaki. I will check the gate and the dial right away.' },
    ],
    dialogueDeluge: [
      voicedLine('vo_op_deluge_farewell'),
      voicedLine('vo_op_ila_protest'),
      voicedLine('vo_op_devaki_last'),
    ],
  },
];

export const CLOTH_BANNERS: ClothBannerDef[] = [
  { x1: 34, y1: 204, x2: 178, y2: 204, color: 0xd96b38 },
  { x1: 540, y1: 212, x2: 745, y2: 184, color: 0xe39b42 },
  { x1: 760, y1: 180, x2: 960, y2: 202, color: 0xc84b31 },
  { x1: 1380, y1: 196, x2: 1610, y2: 204, color: 0xe39b42 },
  { x1: 1900, y1: 196, x2: 2140, y2: 210, color: 0xd96b38 },
  { x1: 2810, y1: 190, x2: 3040, y2: 204, color: 0xc84b31 },
];

export const INTERACTABLES = {
  surveyDesk: { x: 128, y: 276 },
  ropeBollard: { x: 1630, y: 284 },
  waterGate: { x: 2515, y: 276 },
  sunkenRelief: { x: 2350, y: 452 },
  celestialDial: { x: 2995, y: 274 },
  harborLock: { x: 3325, y: 232 },
  ferryDock: { x: 3760, y: NORMAL_WATER_Y },
};
