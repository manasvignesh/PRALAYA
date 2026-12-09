# Testing & Quality Assurance Record

This document records the automated checks and live browser QA actually executed on the final build of **PRALAYA — The World That Ended**.

## 1. TypeScript Strict Typecheck & Bundle Build

- `npm run typecheck` (`tsc --noEmit` against `vendor/phaser.d.ts` and `pillowfort/*.d.ts`): **Passed (0 errors)**.
- `npm run build` (`node scripts/build.mjs` via `esbuild`): **Passed** (`dist/bundle.js`, `255.9kb`).

## 2. Automated Unit Tests (`npm test` -> `tests/rules.test.mjs`)

Executed via `node --test`: **7/7 passed, 0 failed**:
1. `Tide cycle progresses deterministically through all four phases` (`low`, `rising`, `high`, `ebbing`).
2. `Resonance state cycles A<->B and A->B->C->A`.
3. `Transactional resonance validation blocks overlaps and low charge`.
4. `Save serialization detects corruption and hydrates safely` (verifies FNV-1a checksum tampering rejection and slot hydration).
5. `Crafting & Ending B eligibility rules behave accurately`.
6. `Difficulty modifiers scale health, damage, and timing windows`.
7. `All regions, boat docks, hints, and quests pass structural integrity checks` (verifies all 7 charted entries in `WORLD_CHART_ORDER`, `HINT_LADDER`, `SIDE_QUESTS`, `JOURNAL_ENTRIES`, and zero solid-platform overlap on `boatDockX`).

## 3. Live Browser QA (`http://127.0.0.1:4891`)

Verified via Chromium headless browser sessions:
- **Offline Runtime & Assets:** Loaded `vendor/phaser.min.js`, `dist/bundle.js`, fonts, sprites, and backgrounds cleanly with **0 failed network requests** (`200 OK`) and **0 console errors** on final verification (`?region=last_shore`, 43 requests).
- **Title Screen & Modals:** Verified Title Screen, **Save Slots (1–3)** modal, **Credits & Mythological Source** modal, and **Settings & Accessibility** modal, confirming Close buttons are reachable without scrolling and returning from **Pause → Main Menu** cleanly hides gameplay HUD.
- **Chapter I (Vetravati):** Verified movement (`D`), crouch (`C`), and jump (`Space`) rendering and HUD updates.
- **Floating Refuge & Journal:** Verified single-row top-right HUD (`CHART [M]`, `JOURNAL [N]`, `GEAR [I]`, `AUDIO: ON`, `PAUSE`), **3-Step Hint Ladder** reveal levels 1–3, and **Side Quests** display.
- **Region I (The Drowned Capital):** Verified open-water boat placement without wall clipping, cycling **Tide Pill** (`LOW`/`RISING`/`HIGH`/`EBBING`), recovering **Brass Survey Instrument** (`[E]`), Resonance meter activation, shifting `State A <-> State B` (`[Q]`), and geometry preview (`[V]`).
- **Regions IV, V, and VI (`?region=salt_kingdom`, `abyssal_archive`, `last_shore`):** Verified 3-state Resonance (`A -> B -> C -> A`), frozen tide state in Salt Kingdom, abyssal lighting/Lantern glow/Air Pockets in Abyssal Archive, and Sage Markandeya dialogue in The Last Shore.

## 4. Known Scope & Unverified Manual Items

- **Full-campaign manual playtest pacing:** Automated browser QA verified individual regions, mechanics, and transitions; a continuous multi-hour human playtest across all 9 chapters through Ending A and Ending B epilogues, plus hardware controller testing across multiple physical controller models, remains recommended before public exhibition.
- **External cultural review:** Credits and narrative framing distinguish the fictional setting from the *Bhagavata Purana* (Canto 12, Chapter 9), while formal review by external cultural scholars has not been performed by this build.
- **Localization:** Text is currently authored in English; Hindi and Telugu translation tables are not yet populated.
