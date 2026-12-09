# PRALAYA — Character Voice Casting & Offline Audio Script

## Voice Implementation Status

- **Playback Infrastructure:** [src/voiceSystem.ts](src/voiceSystem.ts) (`VoiceManager`), [src/voiceScript.ts](src/voiceScript.ts) (`VOICE_SCRIPT`, `BUNDLED_VOICE_FILES`), separate `voiceVolume` & `voiceLanguage` settings in [index.html](index.html) / [src/ui.ts](src/ui.ts), `Replay Voice` dialogue control, and automatic music/tanpura ducking in [src/audio.ts](src/audio.ts).
- **Offline English Voice Assets (`assets/voice/en/*.mp3` — 103 files, ~8.74 MB):** Pre-generated locally using open-weight **Kokoro-82M v1.0** (`Apache-2.0`) neural voice blending (`af_bella`/`bf_emma`/`bm_george`/`bm_daniel`/`bm_lewis` blended with `hf_alpha`/`hf_beta`/`hm_omega`/`hm_psi`) and mastered via `ffmpeg` (`24kHz` mono `96kbps` MP3). These cover 100% of spoken story dialogue, NPC conversations, exploration captions, voyage discoveries, Floating Refuge updates, and narrative triggers offline (`BUNDLED_VOICE_FILES` + `TEXT_VOICE_FILE` text-keyed lookup in `src/voiceScript.ts`). These serve as natural, offline-playable temporary voice tracks; final human voice-actor recordings (`en`) and Hindi/Telugu localization voice packs (`assets/voice/hi/`, `assets/voice/te/`) remain future exhibition milestones and safely fall back to synchronized subtitles.

## Voice Script Manifest (English Master — Ready for Hindi & Telugu Packs)

| Line ID | Speaker | Emotion / Delivery | Scene / Cue | Script Text |
|---|---|---|---|---|
| `vo_op_devaki_welcome` | Devaki | Warm, mildly teasing, observant | Vetravati Terrace Morning | Still smelling of cedar shavings, Ila? The festival weavers finished an hour ago—and the northern sluice is muttering to itself again. |
| `vo_op_ila_reply` | Ila | Grounded, defensive, affectionate | Vetravati Terrace Reply | I was tightening Kashi's ferry ribs before dawn, Devaki. A sluice gate cannot mutter—someone probably wedged river reeds into the bronze teeth. |
| `vo_op_devaki_tease` | Devaki | Dry humour, serious turn | Vetravati Terrace Dismissal | River reeds do not push water uphill, apprentice. Meet me at the stepped reservoir once you repair the workshop tether. |
| `vo_op_kashi_morning` | Kashi the Potter | Cheerful shifting to perplexed | Market Plaza | Morning, Ila! Look at that mirror tray—my awning hangs upside down in the reflection even though the wind is still. Odd day for a celebration, isn't it? |
| `vo_op_dream_child` | Child by the Well | Quiet, puzzled, innocent | Market Well | Last night I dreamed the whole city learned to breathe underwater—only our stars stayed behind above the waves, trying to remember our names. |
| `vo_op_reservoir_reverse` | Devaki | Tense awe, urgent | Stepped Reservoir | See the plumb-line, Ila? The channel flows backward toward the wells. That is not silt—something beneath Ananta Desha is unmaking the watershed. |
| `vo_op_dial_stars` | Ila | Breathless realization | Celestial Dial Anomaly | The pointers locked onto empty sky... Devaki—where did the morning constellations go? Look at the birds—every flock is flying out to sea! |
| `vo_op_deluge_farewell` | Devaki | Urgent, tender, unyielding | Deluge Separation | Take the east-quay ferry and keep your bow toward open horizon! People are still trapped beneath the potter's arcade—I know these vaults better than anyone. |
| `vo_op_ila_protest` | Ila | Desperate, choked | Flooding Arcade | Devaki, the arches are splitting! You taught me never to leave a surveyor behind on a falling weir! |
| `vo_op_devaki_last` | Devaki | Steady, resonant | Final Parting | Read the currents, Ila. Hold what lives, not the stone! Every ending remembers a beginning—now sail! |
| `vo_voy1_ila_aftermath` | Ila | Exhausted, bewildered | Voyage I Opening | Nothing left but roof beams and lantern oil... Vetravati was not flooded by rain. The sea simply stepped up and claimed the world. |
| `vo_voy1_wanderer_sight` | Ila | Hushed wonder | Voyage I Wanderer | Be still... look beneath the keel. Whatever swims down there is older than every bridge in Ananta Desha. |
| `vo_voy2_ketu_roots` | Ketu | Dry humour, practical | Voyage II Canopy Channels | Careful around those submerged knees, boatwright. Banyan roots hold grudges—strike one fast and your ribs will sing louder than my paddle. |
| `vo_voy3_ketu_storm` | Ketu | Focused, weathered calm | Voyage III Storm Passage | Look west—copper-bellied clouds and cross-swells! Drop the anchor when a crest towers ahead, or veer into the sea-stack lee to mend timber. |
| `vo_voy4_ila_mirror` | Ila | Unsettled curiosity | Voyage IV Silent Sea | Look at the water's surface—a white palace reflects cleanly below, yet only open mist stands above it. Let me sound the Survey Instrument here. |
| `vo_voy5_ila_deep` | Ila | Determined | Voyage V Deep Current | This current runs straight out of an ancient trench gate. Drop anchor, dive below the hull, and free the sluice latch before we lose headway. |
| `vo_voy6_ketu_horizon` | Ketu | Reverent awe | Voyage VI Broken Horizon | Half the sky is mirrored under our oars, Ila. Whatever that Keeper anchored below, it is bending the skin of the whole ocean. |
| `vo_dc_instrument` | Ila | Awed discovery | Drowned Capital | Devaki's spare brass resonator... It does not merely measure water. When tuned to these stone anchors, it calls a memory of the street back into solid shape. |
| `vo_cs_vana_memory` | Vana | Shaken, earnest | Canopy Sea | My mother walked stone bridges under pine needles here, never banyans. How can two different pasts share one root? |
| `vo_obs_sentinel` | Ila | Steady resolve | Sunken Observatory Hall | A bronze sentinel still guarding an empty sky. If I balance the two alignment seals across both realities, it will not need to strike. |
| `vo_sk_keeper_intro` | The Keeper | Measured, sorrowful | Salt Kingdom | Look closely at these pale terraces, surveyor. Three creations ago, my people sang to empty salt because no one kept the anchors lit. I swore nothing would end unremembered again. |
| `vo_sk_devaki_reunion` | Devaki | Fierce relief, gravity | Salt Kingdom Court | Ila! You survived the weir—and look at you, commanding currents like a master! Listen carefully: holding a dead palace upright is starving the living currents downstream. |
| `vo_ab_truth` | Ila | Quiet sorrow and clarity | Abyssal Archive | He did not bring the flood... Pralaya came as night follows noon. Yet by pinning one broken world in place, his anchors tear every neighbour's sea apart. |
| `vo_ls_markandeya` | Markandeya | Calm, timeless, warm | The Last Shore | I too looked for dry footing upon endless water, child. A lamp does not mourn the oil it burns—it gives its light and trusts the dawn. |
| `vo_ls_keeper_final` | The Keeper | Breaking composure | Last Anchor Seals | If you unfasten this final brace, even the names on my salt pillars will wash smooth... Is forgetting truly the only mercy creation offers? |
| `vo_ls_ila_answer` | Ila | Compassionate, clear | Response to Keeper | Water does not forget what it touches—it carries it onward into living hands. Come aboard our refuge, archivist, and teach us your stories before the tide turns. |
