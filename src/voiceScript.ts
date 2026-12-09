import type { DialogueLine } from './types';

export interface VoiceLineScriptEntry {
  id: string;
  speaker: string;
  emotion: string;
  cue: string;
  text: string;
  durationHintSec: number;
}

/**
 * Complete offline voice acting script for PRALAYA — The World That Ended.
 * Expected English audio paths: assets/voice/en/<id>.wav (or .ogg / .mp3).
 * Future localization packs map cleanly to assets/voice/hi/<id>.wav and assets/voice/te/<id>.wav.
 */
export const VOICE_SCRIPT: Record<string, VoiceLineScriptEntry> = {
  // === PROLOGUE / VETRAVATI OPENING ===
  vo_op_devaki_welcome: {
    id: 'vo_op_devaki_welcome',
    speaker: 'Devaki',
    emotion: 'warm, mildly teasing, observant',
    cue: 'Terrace morning, greeting apprentice before inspecting the northern sluice',
    text: 'Still smelling of cedar shavings, Ila? The festival weavers finished an hour ago—and the northern sluice is muttering to itself again.',
    durationHintSec: 6.2,
  },
  vo_op_ila_reply: {
    id: 'vo_op_ila_reply',
    speaker: 'Ila',
    emotion: 'grounded, defensive, affectionate',
    cue: 'Ila replies while lacing her surveyor wrist-cord',
    text: 'I was tightening Kashi’s ferry ribs before dawn, Devaki. A sluice gate cannot mutter—someone probably wedged river reeds into the bronze teeth.',
    durationHintSec: 6.5,
  },
  vo_op_devaki_tease: {
    id: 'vo_op_devaki_tease',
    speaker: 'Devaki',
    emotion: 'dry humour, serious turn',
    cue: 'Devaki gestures east across the terraced roofs',
    text: 'River reeds do not push water uphill, apprentice. Meet me at the stepped reservoir once you repair the workshop tether.',
    durationHintSec: 5.8,
  },
  vo_op_dream_child: {
    id: 'vo_op_dream_child',
    speaker: 'Child by the Well',
    emotion: 'quiet, puzzled, innocent',
    cue: 'Market courtyard near dry gutter',
    text: 'Last night I dreamed the whole city learned to breathe underwater—only our stars stayed behind above the waves, trying to remember our names.',
    durationHintSec: 6.8,
  },
  vo_op_kashi_morning: {
    id: 'vo_op_kashi_morning',
    speaker: 'Kashi the Potter',
    emotion: 'cheerful shifting to perplexed',
    cue: 'Kashi painting terracotta festival jars',
    text: 'Morning, Ila! Look at that mirror tray—my awning hangs upside down in the reflection even though the wind is still. Odd day for a celebration, isn’t it?',
    durationHintSec: 7.0,
  },
  vo_op_reservoir_reverse: {
    id: 'vo_op_reservoir_reverse',
    speaker: 'Devaki',
    emotion: 'tense awe, urgent',
    cue: 'At the stepped reservoir when gate opens',
    text: 'See the plumb-line, Ila? The channel flows backward toward the wells. That is not silt—something beneath Ananta Desha is unmaking the watershed.',
    durationHintSec: 6.4,
  },
  vo_op_dial_stars: {
    id: 'vo_op_dial_stars',
    speaker: 'Ila',
    emotion: 'breathless realization',
    cue: 'Celestial dial spins off-axis as stars vanish',
    text: 'The pointers locked onto empty sky... Devaki—where did the morning constellations go? Look at the birds—every flock is flying out to sea!',
    durationHintSec: 6.6,
  },
  vo_op_deluge_farewell: {
    id: 'vo_op_deluge_farewell',
    speaker: 'Devaki',
    emotion: 'urgent, tender, unyielding',
    cue: 'Flood surges across Vetravati; Devaki stays on the lower ghat steps',
    text: 'Take the east-quay ferry and keep your bow toward open horizon! People are still trapped beneath the potter’s arcade—I know these vaults better than anyone.',
    durationHintSec: 7.2,
  },
  vo_op_ila_protest: {
    id: 'vo_op_ila_protest',
    speaker: 'Ila',
    emotion: 'desperate, choked',
    cue: 'Ila shouting over breaking water',
    text: 'Devaki, the arches are splitting! You taught me never to leave a surveyor behind on a falling weir!',
    durationHintSec: 5.0,
  },
  vo_op_devaki_last: {
    id: 'vo_op_devaki_last',
    speaker: 'Devaki',
    emotion: 'steady, resonant across water',
    cue: 'Final parting before viaduct collapses',
    text: 'Read the currents, Ila. Hold what lives, not the stone! Every ending remembers a beginning—now sail!',
    durationHintSec: 5.6,
  },

  // === VOYAGES I - VI ===
  vo_voy1_ila_aftermath: {
    id: 'vo_voy1_ila_aftermath',
    speaker: 'Ila',
    emotion: 'exhausted, bewildered whisper',
    cue: 'Drifting past floating rooftops in Voyage I',
    text: 'Nothing left but roof beams and lantern oil... Vetravati was not flooded by rain. The sea simply stepped up and claimed the world.',
    durationHintSec: 6.4,
  },
  vo_voy1_wanderer_sight: {
    id: 'vo_voy1_wanderer_sight',
    speaker: 'Ila',
    emotion: 'hushed wonder',
    cue: 'First colossal Wanderer shadow glides beneath the skiff',
    text: 'Be still... look beneath the keel. Whatever swims down there is older than every bridge in Ananta Desha.',
    durationHintSec: 5.4,
  },
  vo_voy2_ketu_roots: {
    id: 'vo_voy2_ketu_roots',
    speaker: 'Ketu',
    emotion: 'dry humour, practical',
    cue: 'Entering the flooded banyan channels',
    text: 'Careful around those submerged knees, boatwright. Banyan roots hold grudges—strike one fast and your ribs will sing louder than my paddle.',
    durationHintSec: 6.0,
  },
  vo_voy3_ketu_storm: {
    id: 'vo_voy3_ketu_storm',
    speaker: 'Ketu',
    emotion: 'focused, weathered calm',
    cue: 'Darkening squall approaching Observatory waters',
    text: 'Look west—copper-bellied clouds and cross-swells! Drop the anchor when a crest towers ahead, or veer into the sea-stack lee to mend timber.',
    durationHintSec: 6.6,
  },
  vo_voy4_ila_mirror: {
    id: 'vo_voy4_ila_mirror',
    speaker: 'Ila',
    emotion: 'unsettled curiosity',
    cue: 'Mirror-still water reflecting spires not above the waves',
    text: 'Look at the water’s surface—a white palace reflects cleanly below, yet only open mist stands above it. Let me sound the Survey Instrument here.',
    durationHintSec: 6.8,
  },
  vo_voy5_ila_deep: {
    id: 'vo_voy5_ila_deep',
    speaker: 'Ila',
    emotion: 'determined',
    cue: 'Opposing current blocks approach to Abyssal Archive',
    text: 'This current runs straight out of an ancient trench gate. Drop anchor, dive below the hull, and free the sluice latch before we lose headway.',
    durationHintSec: 6.4,
  },
  vo_voy6_ketu_horizon: {
    id: 'vo_voy6_ketu_horizon',
    speaker: 'Ketu',
    emotion: 'reverent awe',
    cue: 'Broken sky and reversed waves in final approach',
    text: 'Half the sky is mirrored under our oars, Ila. Whatever that Keeper anchored below, it is bending the skin of the whole ocean.',
    durationHintSec: 6.0,
  },

  // === MAJOR REGIONS & CHARACTERS ===
  vo_dc_instrument: {
    id: 'vo_dc_instrument',
    speaker: 'Ila',
    emotion: 'awed discovery',
    cue: 'Recovering the Survey Instrument',
    text: 'Devaki’s spare brass resonator... It does not merely measure water. When tuned to these stone anchors, it calls a memory of the street back into solid shape.',
    durationHintSec: 7.0,
  },
  vo_cs_vana_memory: {
    id: 'vo_cs_vana_memory',
    speaker: 'Vana',
    emotion: 'shaken, earnest',
    cue: 'Meeting Orchard-Keepers after shifting canopy',
    text: 'My mother walked stone bridges under pine needles here, never banyans. How can two different pasts share one root?',
    durationHintSec: 5.8,
  },
  vo_obs_sentinel: {
    id: 'vo_obs_sentinel',
    speaker: 'Ila',
    emotion: 'steady resolve',
    cue: 'Entering the Meridian Sentinel hall',
    text: 'A bronze sentinel still guarding an empty sky. If I balance the two alignment seals across both realities, it will not need to strike.',
    durationHintSec: 6.2,
  },
  vo_sk_keeper_intro: {
    id: 'vo_sk_keeper_intro',
    speaker: 'The Keeper',
    emotion: 'measured, sorrowful, unwavering',
    cue: 'Meeting The Keeper in Salt Kingdom',
    text: 'Look closely at these pale terraces, surveyor. Three creations ago, my people sang to empty salt because no one kept the anchors lit. I swore nothing would end unremembered again.',
    durationHintSec: 8.2,
  },
  vo_sk_devaki_reunion: {
    id: 'vo_sk_devaki_reunion',
    speaker: 'Devaki',
    emotion: 'fierce relief, philosophical gravity',
    cue: 'Reuniting with Devaki in eastern salt court',
    text: 'Ila! You survived the weir—and look at you, commanding currents like a master! Listen carefully: holding a dead palace upright is starving the living currents downstream.',
    durationHintSec: 7.5,
  },
  vo_ab_truth: {
    id: 'vo_ab_truth',
    speaker: 'Ila',
    emotion: 'quiet sorrow and clarity',
    cue: 'Archive Warden seals released',
    text: 'He did not bring the flood... Pralaya came as night follows noon. Yet by pinning one broken world in place, his anchors tear every neighbour’s sea apart.',
    durationHintSec: 7.2,
  },
  vo_ls_markandeya: {
    id: 'vo_ls_markandeya',
    speaker: 'Markandeya',
    emotion: 'calm, timeless, warm',
    cue: 'Contemplative encounter before The Last Anchor',
    text: 'I too looked for dry footing upon endless water, child. A lamp does not mourn the oil it burns—it gives its light and trusts the dawn.',
    durationHintSec: 6.8,
  },
  vo_ls_keeper_final: {
    id: 'vo_ls_keeper_final',
    speaker: 'The Keeper',
    emotion: 'breaking composure, pleading then quiet',
    cue: 'At The Last Anchor as seals release',
    text: 'If you unfasten this final brace, even the names on my salt pillars will wash smooth... Is forgetting truly the only mercy creation offers?',
    durationHintSec: 6.8,
  },
  vo_ls_ila_answer: {
    id: 'vo_ls_ila_answer',
    speaker: 'Ila',
    emotion: 'compassionate, clear',
    cue: 'Ila answers The Keeper before walking to the Leaf',
    text: 'Water does not forget what it touches—it carries it onward into living hands. Come aboard our refuge, archivist, and teach us your stories before the tide turns.',
    durationHintSec: 7.4,
  },
};

/**
 * Registry of pre-generated character voiceover audio files bundled locally under assets/voice/<lang>/.
 * Keys use "<lang>/<filename>" so English plays locally offline while unrecorded Hindi/Telugu packs
 * fall back cleanly to synchronized subtitles without 404 requests.
 */
export const BUNDLED_VOICE_FILES = new Set<string>([
  'en/vo_op_devaki_welcome.mp3',
  'en/vo_op_ila_reply.mp3',
  'en/vo_op_devaki_tease.mp3',
  'en/vo_op_dream_child.mp3',
  'en/vo_op_kashi_morning.mp3',
  'en/vo_op_reservoir_reverse.mp3',
  'en/vo_op_dial_stars.mp3',
  'en/vo_op_deluge_farewell.mp3',
  'en/vo_op_ila_protest.mp3',
  'en/vo_op_devaki_last.mp3',
  'en/vo_voy1_ila_aftermath.mp3',
  'en/vo_voy1_wanderer_sight.mp3',
  'en/vo_voy2_ketu_roots.mp3',
  'en/vo_voy3_ketu_storm.mp3',
  'en/vo_voy4_ila_mirror.mp3',
  'en/vo_voy5_ila_deep.mp3',
  'en/vo_voy6_ketu_horizon.mp3',
  'en/vo_dc_instrument.mp3',
  'en/vo_cs_vana_memory.mp3',
  'en/vo_obs_sentinel.mp3',
  'en/vo_sk_keeper_intro.mp3',
  'en/vo_sk_devaki_reunion.mp3',
  'en/vo_ab_truth.mp3',
  'en/vo_ls_markandeya.mp3',
  'en/vo_ls_keeper_final.mp3',
  'en/vo_ls_ila_answer.mp3',
  'en/vo_ref_ketu_first.mp3',
  'en/vo_ref_ila_first.mp3',
  'en/vo_ref_ketu_mid.mp3',
]);

/** Helper building a DialogueLine backed by a voice script ID cleanly. */
export function voicedLine(
  id: keyof typeof VOICE_SCRIPT,
  overrides?: Partial<DialogueLine>
): DialogueLine {
  const entry = VOICE_SCRIPT[id];
  return {
    id: entry.id,
    speaker: entry.speaker,
    text: entry.text,
    emotion: entry.emotion,
    cinematicCue: entry.cue,
    voiceAsset: `${entry.id}.mp3`,
    ...overrides,
  };
}
