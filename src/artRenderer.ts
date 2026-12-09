import Phaser from 'phaser';
import type { RealityState } from './types';

function makeCanvasTexture(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  tex.refresh();
}

/**
 * Generates crisp pixel-art textures for creatures, props, collectibles, and architectural accents
 * so no placeholder ellipses or plain geometric circles appear in gameplay.
 */
export function ensurePixelArtTextures(scene: Phaser.Scene): void {
  // 1. The Wanderer — colossal peaceful ocean leviathan (160x48)
  makeCanvasTexture(scene, 'px_wanderer', 160, 48, (ctx) => {
    // Deep indigo-slate body
    ctx.fillStyle = '#0f2b3d';
    ctx.beginPath();
    ctx.ellipse(84, 24, 58, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    // Dorsal ridge & pectoral fluke
    ctx.fillStyle = '#184259';
    ctx.fillRect(58, 9, 44, 6);
    ctx.fillRect(72, 6, 18, 4);
    // Tail fluke
    ctx.fillStyle = '#0c2230';
    ctx.fillRect(14, 18, 20, 10);
    ctx.fillRect(4, 10, 14, 8);
    ctx.fillRect(4, 28, 14, 8);
    // Underbelly pale slate
    ctx.fillStyle = '#29657a';
    ctx.fillRect(48, 30, 74, 7);
    // Pectoral fin
    ctx.fillStyle = '#12364a';
    ctx.fillRect(92, 32, 18, 10);
    ctx.fillRect(86, 38, 14, 6);
    // Bioluminescent lateral markings & calm eye
    ctx.fillStyle = '#7ef0f5';
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(52 + i * 13, 21 + (i % 2), 4, 2);
    }
    ctx.fillStyle = '#b8fcff';
    ctx.fillRect(128, 21, 3, 3);
  });

  // 2. Lantern Migration Jelly/Manta (20x24)
  makeCanvasTexture(scene, 'px_lantern_jelly', 20, 24, (ctx) => {
    ctx.fillStyle = '#4ad6e6';
    ctx.fillRect(4, 3, 12, 7);
    ctx.fillRect(6, 1, 8, 2);
    ctx.fillStyle = '#bffbff';
    ctx.fillRect(6, 4, 8, 4);
    ctx.fillStyle = '#7ef2ff';
    ctx.fillRect(5, 10, 2, 10);
    ctx.fillRect(9, 10, 2, 12);
    ctx.fillRect(13, 10, 2, 9);
  });

  // 3. Drift Swarm Fish (16x10)
  makeCanvasTexture(scene, 'px_drift_fish', 16, 10, (ctx) => {
    ctx.fillStyle = '#4ea876';
    ctx.fillRect(4, 3, 8, 4);
    ctx.fillStyle = '#a8f2be';
    ctx.fillRect(6, 4, 5, 2);
    ctx.fillStyle = '#387d56';
    ctx.fillRect(1, 2, 3, 2);
    ctx.fillRect(1, 6, 3, 2);
    ctx.fillStyle = '#e8fff0';
    ctx.fillRect(10, 4, 1, 1);
  });

  // 4. Preservation / Archive Seal Pedestal (24x28)
  makeCanvasTexture(scene, 'px_seal_pedestal', 24, 28, (ctx) => {
    // Stone base
    ctx.fillStyle = '#5c4b42';
    ctx.fillRect(4, 22, 16, 6);
    ctx.fillStyle = '#876d5e';
    ctx.fillRect(6, 14, 12, 8);
    // Brass lotus ring
    ctx.fillStyle = '#d89b5c';
    ctx.fillRect(4, 4, 16, 10);
    ctx.fillStyle = '#ffe29c';
    ctx.fillRect(7, 6, 10, 6);
    ctx.fillStyle = '#4fa8a8';
    ctx.fillRect(10, 7, 4, 4);
  });

  // 5. Kashi's Carved Cedar Tanpura (24x32)
  makeCanvasTexture(scene, 'px_tanpura', 24, 32, (ctx) => {
    // Neck
    ctx.fillStyle = '#8a4826';
    ctx.fillRect(10, 3, 4, 16);
    ctx.fillStyle = '#e0b278';
    ctx.fillRect(11, 4, 2, 15);
    // Gourd resonator
    ctx.fillStyle = '#a85a2e';
    ctx.fillRect(5, 18, 14, 11);
    ctx.fillStyle = '#d89258';
    ctx.fillRect(7, 20, 10, 7);
    // Tuning pegs
    ctx.fillStyle = '#f2d29b';
    ctx.fillRect(8, 5, 2, 2);
    ctx.fillRect(14, 7, 2, 2);
  });

  // 6. Ketu's Brass Navigation Mark (20x28)
  makeCanvasTexture(scene, 'px_nav_mark', 20, 28, (ctx) => {
    ctx.fillStyle = '#9c6234';
    ctx.fillRect(8, 4, 4, 20);
    ctx.fillStyle = '#e2aa6b';
    ctx.fillRect(5, 14, 10, 8);
    // Saffron pennant
    ctx.fillStyle = '#d95b32';
    ctx.fillRect(12, 4, 7, 5);
    ctx.fillStyle = '#ffe399';
    ctx.fillRect(9, 2, 2, 2);
  });

  // 7. Abyssal Relay Core (20x20)
  makeCanvasTexture(scene, 'px_relay_core', 20, 20, (ctx) => {
    ctx.fillStyle = '#8c5f35';
    ctx.fillRect(4, 4, 12, 12);
    ctx.fillStyle = '#d8a664';
    ctx.fillRect(6, 2, 8, 16);
    ctx.fillRect(2, 6, 16, 8);
    ctx.fillStyle = '#5ee8f0';
    ctx.fillRect(6, 6, 8, 8);
    ctx.fillStyle = '#e0ffff';
    ctx.fillRect(8, 8, 4, 4);
  });

  // 8. Salvage Crate / Driftwood Bundle (22x18)
  makeCanvasTexture(scene, 'px_salvage_crate', 22, 18, (ctx) => {
    ctx.fillStyle = '#6b4228';
    ctx.fillRect(2, 4, 18, 12);
    ctx.fillStyle = '#9c663e';
    ctx.fillRect(4, 6, 14, 8);
    ctx.fillStyle = '#d8b67b';
    ctx.fillRect(6, 4, 2, 12);
    ctx.fillRect(14, 4, 2, 12);
  });

  // 9. Surveyor Short Spear (36x8)
  makeCanvasTexture(scene, 'px_spear', 36, 8, (ctx) => {
    ctx.fillStyle = '#6e4226';
    ctx.fillRect(0, 3, 24, 2);
    ctx.fillStyle = '#c88d52';
    ctx.fillRect(18, 2, 4, 4);
    ctx.fillStyle = '#e8b878';
    ctx.fillRect(22, 2, 10, 4);
    ctx.fillStyle = '#fff0c8';
    ctx.fillRect(32, 3, 4, 2);
  });

  // 10. Festival Terracotta Diya Lamp (12x12)
  makeCanvasTexture(scene, 'px_diya', 12, 12, (ctx) => {
    ctx.fillStyle = '#a84f32';
    ctx.fillRect(2, 7, 8, 4);
    ctx.fillStyle = '#ff9838';
    ctx.fillRect(5, 3, 2, 4);
    ctx.fillStyle = '#fff0a8';
    ctx.fillRect(5, 2, 2, 2);
  });

  // 11. Terracotta Water Pot / Matka (14x14)
  makeCanvasTexture(scene, 'px_pot', 14, 14, (ctx) => {
    ctx.fillStyle = '#9c482e';
    ctx.fillRect(3, 5, 8, 7);
    ctx.fillStyle = '#c86844';
    ctx.fillRect(4, 6, 5, 4);
    ctx.fillStyle = '#6b2e1d';
    ctx.fillRect(5, 3, 4, 2);
  });

  // 12. Reverent Radiant Presence for Chapter IX Banyan Leaf (48x48)
  makeCanvasTexture(scene, 'px_leaf_radiance', 48, 48, (ctx) => {
    ctx.fillStyle = 'rgba(255, 240, 190, 0.16)';
    ctx.beginPath();
    ctx.arc(24, 24, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 224, 148, 0.28)';
    ctx.beginPath();
    ctx.arc(24, 24, 13, 0, Math.PI * 2);
    ctx.fill();
    // Subtle luminous resting silhouette at distance (peaceful, non-combat)
    ctx.fillStyle = '#fff7e0';
    ctx.fillRect(21, 20, 6, 4);
    ctx.fillRect(19, 24, 10, 3);
  });
}

export interface DecorPlatformInput {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'stone' | 'wood' | 'root' | 'salt' | 'coral' | 'memory' | 'roof' | 'collapsible';
  oneWay?: boolean;
  states?: RealityState[];
}

/**
 * Draws handcrafted architectural reliefs, arches, wooden pilings, banyan roots, and memory etchings
 * onto a platform graphics layer so platforms feel integrated into Ananta Desha rather than flat blocks.
 */
export function drawPlatformArchitecture(
  g: Phaser.GameObjects.Graphics,
  p: DecorPlatformInput,
  waterY: number
): void {
  if (p.kind === 'stone' || p.kind === 'collapsible') {
    // Deep recessed masonry arches on tall stone piers
    if (p.h >= 60 && p.w >= 80) {
      const archCount = Math.max(1, Math.floor((p.w - 24) / 68));
      const spacing = p.w / archCount;
      for (let i = 0; i < archCount; i++) {
        const ax = p.x + spacing * (i + 0.5);
        const ay = p.y + 22;
        g.fillStyle(0x1b1516, 0.34);
        g.fillRect(ax - 12, ay + 8, 24, Math.min(48, p.h - 32));
        g.fillCircle(ax, ay + 8, 12);
        // Sandstone arch keystone trim
        g.lineStyle(1, 0xc79e72, 0.45);
        g.strokeCircle(ax, ay + 8, 12);
      }
    }
    // Waterline moss/wet-stone darkening band
    if (p.y < waterY && p.y + p.h > waterY) {
      g.fillStyle(0x14383b, 0.38);
      g.fillRect(p.x, waterY - 4, p.w, Math.min(26, p.y + p.h - waterY + 4));
    }
  } else if (p.kind === 'salt') {
    // Fluted pale mineral pilasters & stepped ghat frieze
    if (p.h >= 60 && p.w >= 70) {
      for (let rx = p.x + 18; rx < p.x + p.w - 14; rx += 46) {
        g.fillStyle(0xc6bed8, 0.32);
        g.fillRect(rx, p.y + 8, 8, p.h - 14);
        g.fillStyle(0xf6f2ff, 0.45);
        g.fillRect(rx - 2, p.y + 6, 12, 4);
      }
    }
  } else if (p.kind === 'root') {
    // Hanging banyan aerial roots and moss tufts
    for (let rx = p.x + 14; rx < p.x + p.w - 10; rx += 32) {
      const rootLen = 14 + ((rx * 13) % 28);
      g.lineStyle(2, 0x3b4d2b, 0.8);
      g.beginPath();
      g.moveTo(rx, p.y + p.h);
      g.lineTo(rx + ((rx % 5) - 2), p.y + p.h + rootLen);
      g.strokePath();
      g.fillStyle(0x4f8a48, 0.72);
      g.fillRect(rx - 4, p.y - 2, 8, 3);
    }
  } else if (p.kind === 'wood') {
    // Timber support pilings extending down into water
    if (p.h <= 32 && p.w >= 50) {
      g.fillStyle(0x472a19, 0.88);
      g.fillRect(p.x + 10, p.y + p.h, 5, 86);
      g.fillRect(p.x + p.w - 15, p.y + p.h, 5, 86);
      if (p.w > 180) {
        g.fillRect(p.x + p.w * 0.5 - 2, p.y + p.h, 5, 86);
      }
    }
  } else if (p.kind === 'memory' || p.kind === 'coral') {
    // Ethereal geometric lattice brackets beneath materialized memory walkways
    const col = p.kind === 'coral' ? 0xc792ff : 0xf4c874;
    g.lineStyle(1, col, 0.55);
    for (let rx = p.x + 12; rx < p.x + p.w - 12; rx += 28) {
      g.beginPath();
      g.moveTo(rx, p.y + p.h);
      g.lineTo(rx + 14, p.y + p.h + 10);
      g.lineTo(rx + 28, p.y + p.h);
      g.strokePath();
    }
  }
}

/**
 * Draws atmospheric water fill, undulating crest foam, horizontal surface reflections, and subtle caustics.
 */
export function drawEnhancedWater(
  g: Phaser.GameObjects.Graphics,
  x1: number,
  x2: number,
  surfaceY: number,
  bottomY: number,
  bodyColor: number,
  crestColor: number,
  wavePhase: number,
  waveAmp = 2.5,
  reflectionColor = 0xffe4b8
): void {
  const step = 16;
  g.fillStyle(bodyColor, 0.48);
  g.beginPath();
  g.moveTo(x1, bottomY);
  for (let x = x1; x <= x2; x += step) {
    const wy = surfaceY + Math.sin(wavePhase + x * 0.025) * waveAmp;
    g.lineTo(x, wy);
  }
  g.lineTo(x2, bottomY);
  g.closePath();
  g.fillPath();

  // Deeper benthic tint layer
  if (bottomY - surfaceY > 36) {
    g.fillStyle(0x050e17, 0.25);
    g.fillRect(x1, surfaceY + 28, x2 - x1, bottomY - (surfaceY + 28));
  }

  // Shimmering horizontal surface reflection streaks
  g.fillStyle(reflectionColor, 0.14);
  for (let x = Math.floor(x1 / 48) * 48; x < x2; x += 48) {
    const shimmer = Math.sin(wavePhase * 1.4 + x * 0.07) * 5;
    g.fillRect(x + shimmer, surfaceY + 6, 18, 2);
    g.fillRect(x - shimmer + 6, surfaceY + 13, 12, 1.5);
  }

  // Subtle caustic light shafts underwater
  if (bottomY - surfaceY > 40) {
    g.fillStyle(crestColor, 0.06);
    for (let x = Math.floor(x1 / 96) * 96; x < x2; x += 96) {
      const sway = Math.sin(wavePhase * 0.8 + x * 0.03) * 8;
      g.beginPath();
      g.moveTo(x + sway, surfaceY + 4);
      g.lineTo(x + 18 + sway, surfaceY + 4);
      g.lineTo(x + 34, bottomY);
      g.lineTo(x + 8, bottomY);
      g.closePath();
      g.fillPath();
    }
  }

  // Bright crisp water surface crest
  g.lineStyle(2, crestColor, 0.88);
  g.beginPath();
  for (let x = x1; x <= x2; x += step) {
    const wy = surfaceY + Math.sin(wavePhase + x * 0.025) * waveAmp;
    if (x === x1) g.moveTo(x, wy);
    else g.lineTo(x, wy);
  }
  g.strokePath();
}
