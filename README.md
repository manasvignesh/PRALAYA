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
| Spear Light / Heavy | `J` / `K` | `X` / `RT` |
| Dodge / Guard | `L` | `B` / East Button |
| Lantern Flare | `F` | `RB` |
| World Chart / Journal / Gear | `M` / `N` / `I` | HUD Buttons |
| Safe Puzzle Reset / Pause | `R` / `Esc` (`P`) | `Start` |

## Campaign Structure

- **Act I — The Drowning:** Chapter I (Vetravati Morning & Deluge), playable **Ocean Voyages** between regions, Region I (The Drowned Capital), Region II (The Canopy Sea), Region III (The Sunken Observatory & Meridian Sentinel).
- **Act II — The Remembered Kingdoms:** Region IV (The Salt Kingdom — Chapters IV & V with The Keeper, Salt Ferry rescue, and Devaki reunion), Region V (The Abyssal Archive & Archive Warden).
- **Act III — The Last Shore:** Chapters VII–IX (Sage Markandeya, The Last Anchor, and the quiet contemplative Banyan Leaf sequence) leading to **Ending A — Carry the Stories** or **Ending B — Hold the Shore**.

## Cultural & Mythological Acknowledgement

PRALAYA is an original fictional work set in the invented civilization of **Ananta Desha**. All playable characters, kingdoms, instruments, creatures, and antagonists are fictional. No worshipped deity is depicted as a combat opponent, collectible stat, or boss.
