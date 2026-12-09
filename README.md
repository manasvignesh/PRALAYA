# PRALAYA — The World That Ended

**Tagline:** *Every ending remembers a beginning.*

PRALAYA is an offline single-player 2D cinematic pixel-art exploration and environmental puzzle adventure inspired by the contemplative vision of Sage Markandeya in the *Bhagavata Purana* (Canto 12, Chapter 9).

## Quick Start (Windows Offline Launch)

1. Ensure [Node.js](https://nodejs.org/) (v18+) is installed.
2. Double-click `PLAY_PRALAYA.bat` (or run `npm run serve` and open `http://127.0.0.1:4891` in any browser).
3. All engine runtime files (`vendor/phaser.min.js`), pixel-art sprites, backgrounds, fonts, music, and SFX are stored locally — **no internet connection or account is required**.

## Building & Testing from Source

```bash
npm run typecheck   # Strict TypeScript check against vendor/phaser.d.ts
npm run build       # Bundles src/main.ts -> dist/bundle.js via esbuild
npm test            # Runs automated Node unit tests (tests/rules.test.mjs)
npm run build:web   # Stages clean static web output in deploy-web/ (<25 MiB per file for Cloudflare)
npm run deploy:cf   # Deploys deploy-web/ via Wrangler (Cloudflare Workers Static Assets)
npm run pack:win    # Builds release/PRALAYA-Setup-1.0.0.exe (Windows NSIS installer via Electron)
npm run pack:apk    # Builds release/PRALAYA-v1.0.0.apk (Signed Android APK via Gradle)

### Deploying to Cloudflare Pages (Git Integration)
- **Framework preset:** `None`
- **Build command:** `npm run build:web`
- **Build output directory:** `deploy-web`
*(Using `deploy-web` excludes `release/*.exe`, `release/*.apk`, `android/`, and `vendor/phaser.d.ts` so every asset complies with Cloudflare's 25 MiB limit.)*
```

## Controls (Default — Fully Remappable in Settings)

| Action | Keyboard | Controller |
|---|---|---|
| Move / Steer Boat | `A` / `D` or `Left` / `Right` | Left Stick / D-Pad |
| Climb / Swim Up & Down | `W` / `S` or `Up` / `Down` | Left Stick / D-Pad |
| Jump / Mantle / Swim Leap | `Space` | `A` / South Button |
| Crouch / Drop Anchor | `C` or `S` / `Down` | `D-Pad Down` |
| Sprint / Swim Boost | `Shift` (Hold or Toggle) | `L3` |
| Interact / Board Boat / Talk | `E` | `Y` / North Button |
| Resonance Shift (A / B / C) | `Q` | `LB` |
| Resonance Preview | `V` or `Tab` | `LT` |
| Spear Thrust / Heavy Strike | `Left-Click` / `J` • `Shift+Click` / `K` | `X` / `RT` |
| Guard / Timed Parry / Dodge | `Right-Click` / `L` | `B` / East Button |
| Lantern Flare | `F` | `RB` |
| World Chart / Journal / Gear | `M` / `N` / `I` | HUD Buttons |
| Next Horizon Departure / Reset / Pause | `Enter` / `R` / `Esc` (`P`) | `Start` |

## Campaign & Overhaul Highlights

- **Vetravati Opening:** Inhabited festival plaza with artisans, playing children, upside-down mirror reflections, birds fleeing out to sea, and voiced Devaki encounters leading into the deluge escape.
- **Six Authored Ocean Voyages:** Individually designed crossings (*Escape from Vetravati*, *Into the Canopy Sea*, *The Storm Passage*, *The Silent Sea*, *The Deep Current*, *The Broken Horizon*) featuring wreckage, root sluice gates, storm crest telegraphs, underwater hull dives, Resonance sea locks, and non-duplicable rescues/salvage.
- **Physical Spear & Species AI:** Permanently attached spear rig evolving from *Boatwright's Spear* → *Tethered Spear* → *Reinforced Harpoon* → *Resonant Spearhead* with 3-phase thrusts/sweeps, timed parries, and distinct behaviors for Reef Stalkers, Shell Sentinels, Echo Eaters, Drift Swarms, Forgotten Guardians, and the Wanderer.
- **Voice & Cinematics System:** Offline `VoiceManager` (`en` default; `hi`/`te` pack-ready) with separate voice volume, music ducking, walk-and-talk ambient captions, and `CinematicDirector` camera/letterbox choreography. See `VOICE_CASTING_SCRIPT.md` for voice asset status.
- **Two Endings:** **Ending A — Carry the Stories** or **Ending B — Hold the Shore**.

## Cultural & Mythological Acknowledgement

PRALAYA is an original fictional work set in the invented civilization of **Ananta Desha**. All playable characters, kingdoms, instruments, creatures, and antagonists are fictional. No worshipped deity is depicted as a combat opponent, collectible stat, or boss.
