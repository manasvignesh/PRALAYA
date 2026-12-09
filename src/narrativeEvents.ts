import type { RegionId } from './types';
import { voicedLine } from './voiceScript';
import type { DialogueLine } from './types';

export interface RegionNarrativeTrigger {
  id: string;
  regionId: RegionId;
  minX: number;
  maxX: number;
  mode: 'walk_and_talk' | 'cinematic_beat';
  requiresCompletedRegion?: RegionId;
  lines: DialogueLine[];
  ambientSpeaker?: string;
  ambientText?: string;
  focusX?: number;
  focusY?: number;
}

/**
 * Location-triggered narrative beats ensuring every player understands the story,
 * mysteries, and character relationships directly through gameplay without needing menu logs.
 */
export const REGION_NARRATIVE_TRIGGERS: RegionNarrativeTrigger[] = [
  {
    id: 'nar_vet_market_reflection',
    regionId: 'vetravati_opening',
    minX: 520,
    maxX: 660,
    mode: 'walk_and_talk',
    ambientSpeaker: 'Ila',
    ambientText: 'The canal bowls are showing a starlit night sky even though the sun is up...',
    lines: [],
  },
  {
    id: 'nar_vet_birds_depart',
    regionId: 'vetravati_opening',
    minX: 1850,
    maxX: 2040,
    mode: 'walk_and_talk',
    ambientSpeaker: 'Ila',
    ambientText: 'Every heron and swift is flying straight out toward open water. What drove them east?',
    lines: [],
  },
  {
    id: 'nar_dc_arrival',
    regionId: 'drowned_capital',
    minX: 165,
    maxX: 300,
    mode: 'walk_and_talk',
    ambientSpeaker: 'Ila',
    ambientText: 'Vetravati’s western gate... Yesterday lanterns hung from these arches. Now fish drift through the upper windows.',
    lines: [],
  },
  {
    id: 'nar_dc_wanderer_sight',
    regionId: 'drowned_capital',
    minX: 630,
    maxX: 780,
    mode: 'walk_and_talk',
    ambientSpeaker: 'Ila',
    ambientText: 'That gentle giant below doesn’t mean harm. Wait—the currents bend around its fins toward a lower canal.',
    lines: [],
  },
  {
    id: 'nar_cs_contradiction',
    regionId: 'canopy_sea',
    minX: 980,
    maxX: 1120,
    mode: 'walk_and_talk',
    ambientSpeaker: 'Ila',
    ambientText: 'Pine beams woven straight through a banyan trunk—as if two forests grew in the same place across different ages.',
    lines: [],
  },
  {
    id: 'nar_obs_rings',
    regionId: 'sunken_observatory',
    minX: 320,
    maxX: 470,
    mode: 'walk_and_talk',
    ambientSpeaker: 'Ila',
    ambientText: 'These brass rings align to constellations that never rotated over Ananta Desha.',
    lines: [],
  },
  {
    id: 'nar_obs_sentinel_enter',
    regionId: 'sunken_observatory',
    minX: 1035,
    maxX: 1150,
    mode: 'cinematic_beat',
    focusX: 1360,
    focusY: 225,
    lines: [voicedLine('vo_obs_sentinel')],
  },
  {
    id: 'nar_sk_stillness',
    regionId: 'salt_kingdom',
    minX: 220,
    maxX: 370,
    mode: 'walk_and_talk',
    ambientSpeaker: 'Ila',
    ambientText: 'Not a ripple... Even the air tastes of dry salt, as if time caught its breath and refused to exhale.',
    lines: [],
  },
  {
    id: 'nar_ab_descent',
    regionId: 'abyssal_archive',
    minX: 280,
    maxX: 430,
    mode: 'walk_and_talk',
    ambientSpeaker: 'Ila',
    ambientText: 'Deep water... Stay near the glowing air pockets and brace with the Harpoon if the trench pulls.',
    lines: [],
  },
  {
    id: 'nar_ls_markandeya_counsel',
    regionId: 'last_shore',
    minX: 1010,
    maxX: 1180,
    mode: 'cinematic_beat',
    focusX: 1120,
    focusY: 235,
    lines: [voicedLine('vo_ls_markandeya')],
  },
];

export interface RefugeMilestoneDialogue {
  id: string;
  speaker: string;
  requiresSurvivorCount: number;
  lines: DialogueLine[];
}

export const REFUGE_MILESTONE_CONVERSATIONS: RefugeMilestoneDialogue[] = [
  {
    id: 'ref_ketu_first_return',
    speaker: 'Ketu',
    requiresSurvivorCount: 2,
    lines: [
      {
        id: 'vo_ref_ketu_first',
        speaker: 'Ketu',
        text: 'More lamps lit on the stern tonight, Ila. Kashi’s clay hearth already keeps the damp out of my knees—and someone finally argues with me about rope knots.',
      },
      {
        id: 'vo_ref_ila_first',
        speaker: 'Ila',
        text: 'That is half a harbour already, Ketu. Still... Devaki knew those reservoir arches better than anyone. I am not done looking for her.',
      },
    ],
  },
  {
    id: 'ref_community_midgame',
    speaker: 'Ketu',
    requiresSurvivorCount: 4,
    lines: [
      {
        id: 'vo_ref_ketu_mid',
        speaker: 'Ketu',
        text: 'Listen to that: orchard songs, pottery wheel humming, and scholars arguing over star charts on timber lashed from driftwood. Who needs sunken palaces?',
      },
    ],
  },
];
