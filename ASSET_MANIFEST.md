# Asset Provenance & Licensing Manifest

All assets shipped with **PRALAYA — The World That Ended** are original project assets or permissively licensed open-source dependencies stored locally for offline play.

## Engine & Runtime Dependencies

| Component | Version | License | Local Path | Source |
|---|---|---|---|---|
| Phaser 4 | 4.2.1 | MIT | `vendor/phaser.min.js`, `vendor/phaser.d.ts` | https://phaser.io/ (see `LICENSES.txt`) |

## Fonts (`assets/fonts/`)

| Asset | License | Notes |
|---|---|---|
| `Silkscreen-Regular.ttf` | SIL Open Font License 1.1 (`assets/fonts/OFL.txt`) | Pixel UI & HUD headers |
| `Spectral-Regular.ttf`, `Spectral-Bold.ttf` | SIL Open Font License 1.1 (`assets/fonts/OFL.txt`) | Narrative, dialogue, journal, menus |

## Sprites & Backgrounds (`assets/sprites/`, `assets/backgrounds/`)

All character sprites, creature sprites, props, and parallax region backgrounds are project-authored pixel-art assets stored locally:
- `assets/sprites/ila.png` (128x256), `ila_run_8x4.png` (2048x1024), `ila_swim_8x4.png` (4096x2048), `ila_climb_8x4.png` (4096x2048)
- `assets/sprites/devaki.png` (256x256), `ketu.png` (256x256), `keeper.png` (256x256), `markandeya.png` (128x256), `villager.png` (128x256)
- `assets/sprites/guardian.png` (256x256), `reef_stalker.png` (256x128), `ferry_boat.png` (512x128), `water_gate.png` (256x256), `observatory_dial.png` (256x256), `banyan_leaf.png` (256x256)
- `assets/backgrounds/vetravati_sky.png`, `vetravati_mid.png`, `canopy_sea.png`, `sunken_observatory.png`, `salt_kingdom.png`, `abyssal_archive.png`, `last_shore.png` (2048x1024), `sandstone_tile.png` (1024x1024)
- Runtime pixel-art sprites & architectural details generated locally in `src/artRenderer.ts` (`px_wanderer`, `px_lantern_jelly`, `px_drift_fish`, `px_seal_pedestal`, `px_tanpura`, `px_nav_mark`, `px_relay_core`, `px_salvage_crate`, `px_spear`, `px_diya`, `px_pot`, `px_leaf_radiance`).

## Audio (`assets/audio/` & `assets/voice/`)

Original music tracks and synthesized sound effects stored locally:
- Music: `vetravati_morning.mp3`, `pralaya_deluge.mp3`, `ocean_voyage.mp3`, `sanctuary_leaf.mp3` (paired with adaptive WebAudio tanpura drone, storm wind/swell layers, submerged attenuation, and dialogue ducking in `src/audio.ts`).
- SFX: `sfx_step.wav`, `sfx_jump.wav`, `sfx_land.wav`, `sfx_splash.wav`, `sfx_bubble.wav`, `sfx_rope.wav`, `sfx_gate.wav`, `sfx_chime.wav`, `sfx_rumble.wav`, `sfx_resonance.wav`, `sfx_spear.wav`, `sfx_flare.wav`, `sfx_hurt.wav`, plus layered weapon/parry audio synthesis in `src/audio.ts`.
- Character Voice Acting (`assets/voice/<lang>/`): 100 pre-generated English `.mp3` dialogue and narration tracks (`assets/voice/en/*.mp3`, ~8.41 MB) covering all spoken dialogue, NPC conversations, exploration captions, voyage discoveries, and Refuge conversations, synthesized locally via open-weight **Kokoro-82M v1.0** (`Apache-2.0` license) and mastered offline via `ffmpeg` as pre-studio voice tracks, wired into `VoiceManager` (`src/voiceSystem.ts`) via `BUNDLED_VOICE_FILES` and `TEXT_VOICE_FILE` (`src/voiceScript.ts`) with `Replay Voice`, separate volume slider, music ducking, and subtitle-only fallback for Hindi (`hi`) and Telugu (`te`). See `VOICE_CASTING_SCRIPT.md` for full script & casting notes.
- Studio Branding (`assets/brand/` & `src/branding.ts`): **Grove Games** official logo (`grove_games_logo.png`, `grove_games_tree.png`) and scalable multi-layer SVG vector mark rendered by `createGroveTreeSvg` / `StudioSplashController`, owned by Grove Games.

## Cultural Review Note

The *Bhagavata Purana* (Canto 12, Chapter 9) reference in Chapter IX and the Credits screen represents an artistic inspiration; formal external cultural-advisor review before commercial release is noted as an exhibition/release milestone.
