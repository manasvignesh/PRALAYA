# Testing & Quality Assurance Record

This document records the automated checks and live browser QA actually executed on **PRALAYA — The World That Ended** (`feat/experience-overhaul` branch).

## 1. TypeScript Strict Typecheck & Bundle Build

- `npm run typecheck` (`tsc --noEmit` against `vendor/phaser.d.ts` and `pillowfort/*.d.ts`): **Passed (0 errors)**.
- `npm run build` (`node scripts/build.mjs` via `esbuild`): **Passed** (`dist/bundle.js`, `390.8kb`).

## 2. Automated Unit & Module Integration Tests (`npm test` -> `tests/rules.test.mjs`)

Executed via `node --test`: **13/13 passed, 0 failed**:
1. `Tide cycle progresses deterministically through all four phases` (`low`, `rising`, `high`, `ebbing`).
2. `Resonance state cycles A<->B and A->B->C->A`.
3. `Transactional resonance validation blocks overlaps and low charge`.
4. `Save serialization detects corruption and hydrates safely` (FNV-1a checksum tamper check and hydration).
5. `Crafting & Ending B eligibility rules behave accurately`.
6. `Difficulty modifiers scale health, damage, and timing windows`.
7. `All regions, boat docks, hints, and quests pass structural integrity checks`.
8. `Legacy save hydration migrates cleanly to schema v4 overhaul fields` (`activeWeapon`, `completedVoyages`, `collectedVoyageRewards`, `seenNarrativeEvents`, `voyageRescues`, `voiceVolume`, `voiceLanguage`).
9. `Physical spear rig attaches cleanly across movement states and segment collision` (`computeAttachedWeaponPose`, `getActiveWeaponSegment`, `pointToSegmentDistance`, `evaluateParryWindow`).
10. `Authored ocean voyages 1-6 define distinct routes, obstacles, docks, and non-overlapping boundaries`.
11. `Distinct enemy AI behaviors respond to flares, Resonance anchors, currents, and frontal armor` (`stepCreatureBehavior`, `isAttackBlockedByArmor`).
12. `VoiceManager handles ducking, language URLs, non-repeat lines, and safe fallback`.
13. `CinematicDirector sequences beats, supports skipping, and cleans up letterbox`.

## 3. Live Browser QA (`http://127.0.0.1:4891`)

- **Overhaul Fresh-Save Run (`feat/experience-overhaul` pre-patch):**
  - Cleared Slot 1 via Save Slots modal and launched from a fresh save (**Begin Journey**).
  - Verified Title Screen, **Settings & Accessibility** (Voice Volume & Voice Language controls), **0 console errors**, and `200 OK` on all sprite/background/font/music assets.
  - Completed full **Vetravati Opening** (`Devaki`, `Market Plaza` mirror reflection & `Child by the Well`, `Kashi`, `Maran`, `Meera`, `Copper Water Gate`, `Celestial Dial`, `Deluge`, eastern ferry escape to `PRALAYA` title reveal) and **Floating Refuge** (`Ketu`, `[M]` Illustrated Nautical Sea Chart with 0 scrollbars & clickable SVG pins) into **Voyage I — Escape from Vetravati** (Wanderer silhouette & letterbox beat).
  - **Issues Caught & Fixed Post-Run (Verified via `typecheck`, `build`, & `13/13` tests):**
    1. Fixed **Voyage I–III debris/wreckage collision blocker** (`OceanVoyageScene.ts`): floating debris (`wreckage`, `storm_debris`, unlatched `banyan_root`) can now be pushed clear with `[E]` / Click or grazed/broken through rather than wedging the boat, and `Canal Stragglers` now stand on a drifting wooden raft.
    2. Eliminated `HTTP 404` requests for unrecorded voice files (`BUNDLED_VOICE_FILES` registry in `src/voiceScript.ts` / `src/voiceSystem.ts`) while preserving subtitle fallback and music ducking.
    3. Added 8px water-entry/exit hysteresis (`VetravatiScene.ts` & `RegionScene.ts`) to prevent wave ripples from stalling westward surface swimming, and cleared transient key state in `OceanVoyageScene.setPaused()`.
- **Remaining Unverified Items in Post-Fix Browser Run:**
  - Automated browser re-verification of **Voyage I completion** and Regions **I–VI** (`The Drowned Capital` through `The Last Shore` & Endings A/B) was paused because the `browser` subagent (`flash`) hit a `429 RESOURCE_EXHAUSTED` quota limit after rebuild.

## 4. Known Scope & Production Notes

- **Character Voice Audio:** 100 local English dialogue and exploration voice tracks (`assets/voice/en/*.mp3`, ~8.41 MB) are generated via open-weight **Kokoro-82M v1.0** (`Apache-2.0`) + `ffmpeg` mastering as pre-studio offline voice tracks, registered in `BUNDLED_VOICE_FILES` and `TEXT_VOICE_FILE` (100% line coverage across Vetravati, all 6 voyages, Regions I–VI, NPCs, Refuge conversations, and walk-and-talk exploration beats); final studio human voice actor recordings (`en`) and Hindi/Telugu packs (`hi`/`te`, falling back cleanly to subtitles) remain exhibition milestones.
- **Cultural Review & Human Playtest:** Credits and narrative distinguish the fictional world of Ananta Desha from the *Bhagavata Purana* (Canto 12, Chapter 9); formal cultural scholar review and multi-hour human playtesting across hardware controllers remain exhibition/release milestones.
