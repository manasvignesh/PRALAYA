import Phaser from 'phaser';
import type { RealityState } from './types';

function createTileTexture(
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
 * Generates native 640x360 pixel-density tilesets (32x32 seam-free textures)
 * so ground, architecture, timber, roofs, roots, saltstone, and abyssal basalt
 * share one consistent handcrafted pixel-art resolution.
 */
export function ensureWorldTileTextures(scene: Phaser.Scene): void {
  // 1. Ananta Desha Sandstone Masonry (32x32)
  createTileTexture(scene, 'tile_stone', 32, 32, (ctx) => {
    ctx.fillStyle = '#9a6d49';
    ctx.fillRect(0, 0, 32, 32);
    // Individual ashlar stone courses with highlight bevels and deep mortar joints
    const blocks = [
      [0, 0, 15, 7, '#b5845c', '#cfa076', '#69442b'],
      [16, 0, 16, 7, '#a87851', '#c7976d', '#69442b'],
      [0, 8, 9, 7, '#a2734d', '#bf8e66', '#623f27'],
      [10, 8, 14, 7, '#b98860', '#d4a67c', '#69442b'],
      [25, 8, 7, 7, '#9e6f49', '#ba8a61', '#623f27'],
      [0, 16, 17, 7, '#aa7a53', '#c8976f', '#644129'],
      [18, 16, 14, 7, '#b4835b', '#cfa076', '#69442b'],
      [0, 24, 11, 7, '#a6764f', '#c29169', '#5e3b24'],
      [12, 24, 20, 7, '#b07f57', '#cb9b72', '#644129'],
    ] as const;
    for (const [x, y, w, h, body, hi, mortar] of blocks) {
      ctx.fillStyle = body;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = hi;
      ctx.fillRect(x, y, w, 1);
      ctx.fillRect(x, y, 1, h);
      ctx.fillStyle = mortar;
      ctx.fillRect(x, y + h, w, 1);
      if (x + w < 32) ctx.fillRect(x + w, y, 1, h + 1);
    }
    // Weathered grain specks
    ctx.fillStyle = '#7e5638';
    ctx.fillRect(5, 3, 2, 1);
    ctx.fillRect(21, 11, 2, 1);
    ctx.fillRect(9, 19, 1, 2);
    ctx.fillRect(24, 27, 2, 1);
  });

  // 2. Scalloped Terracotta Roof Tile (32x16)
  createTileTexture(scene, 'tile_terracotta', 32, 16, (ctx) => {
    ctx.fillStyle = '#823420';
    ctx.fillRect(0, 0, 32, 16);
    for (let x = 0; x < 32; x += 8) {
      ctx.fillStyle = '#b44e32';
      ctx.fillRect(x + 1, 0, 6, 7);
      ctx.fillStyle = '#d46b46';
      ctx.fillRect(x + 2, 0, 3, 5);
      ctx.fillStyle = '#5a2013';
      ctx.fillRect(x, 7, 8, 1);

      ctx.fillStyle = '#a34329';
      ctx.fillRect((x + 4) % 32, 8, 6, 7);
      ctx.fillStyle = '#c95c3a';
      ctx.fillRect((x + 5) % 32, 8, 3, 5);
      ctx.fillStyle = '#541e12';
      ctx.fillRect(0, 15, 32, 1);
    }
  });

  // 3. Teak / Cedar Planking & Boat Timber (32x16)
  createTileTexture(scene, 'tile_teak', 32, 16, (ctx) => {
    ctx.fillStyle = '#5c3721';
    ctx.fillRect(0, 0, 32, 16);
    for (let y = 0; y < 16; y += 5) {
      ctx.fillStyle = y % 10 === 0 ? '#784a2d' : '#6c4127';
      ctx.fillRect(0, y, 32, 4);
      ctx.fillStyle = '#8f5b3a';
      ctx.fillRect(2, y, 12, 1);
      ctx.fillRect(18, y + 1, 10, 1);
      ctx.fillStyle = '#3a2012';
      ctx.fillRect(0, y + 4, 32, 1);
      // Iron rivets
      ctx.fillStyle = '#d4aa74';
      ctx.fillRect((y * 3 + 3) % 28, y + 1, 1, 1);
      ctx.fillRect((y * 3 + 17) % 28, y + 2, 1, 1);
    }
  });

  // 4. Banyan Root & Canopy Moss Bark (32x32)
  createTileTexture(scene, 'tile_root', 32, 32, (ctx) => {
    ctx.fillStyle = '#3e2d21';
    ctx.fillRect(0, 0, 32, 32);
    for (let y = 0; y < 32; y += 4) {
      ctx.fillStyle = '#563f2e';
      ctx.fillRect(0, y, 32, 2);
      ctx.fillStyle = '#6c523c';
      ctx.fillRect((y * 5) % 20, y, 12, 1);
    }
    // Emerald canopy lichen veins
    ctx.fillStyle = '#396b34';
    ctx.fillRect(3, 2, 9, 2);
    ctx.fillRect(18, 10, 10, 2);
    ctx.fillRect(6, 22, 8, 2);
    ctx.fillStyle = '#5da44e';
    ctx.fillRect(5, 2, 4, 1);
    ctx.fillRect(21, 10, 5, 1);
  });

  // 5. Salt Kingdom Ivory Alabaster (32x32)
  createTileTexture(scene, 'tile_salt', 32, 32, (ctx) => {
    ctx.fillStyle = '#d8d2e5';
    ctx.fillRect(0, 0, 32, 32);
    for (let y = 0; y < 32; y += 8) {
      const off = (y / 8) % 2 === 0 ? 0 : 8;
      ctx.fillStyle = '#ebe6f5';
      ctx.fillRect(0, y, 32, 7);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, y, 32, 1);
      ctx.fillStyle = '#b4abc7';
      ctx.fillRect(0, y + 7, 32, 1);
      ctx.fillRect((off + 15) % 32, y, 1, 8);
      ctx.fillRect((off + 31) % 32, y, 1, 8);
    }
  });

  // 6. Abyssal Basalt & Mineral Veins (32x32)
  createTileTexture(scene, 'tile_abyss', 32, 32, (ctx) => {
    ctx.fillStyle = '#141d2b';
    ctx.fillRect(0, 0, 32, 32);
    for (let y = 0; y < 32; y += 8) {
      ctx.fillStyle = '#1d293d';
      ctx.fillRect(0, y, 32, 7);
      ctx.fillStyle = '#293b54';
      ctx.fillRect(2, y, 12, 1);
      ctx.fillRect(17, y, 13, 1);
      ctx.fillStyle = '#0c111a';
      ctx.fillRect(0, y + 7, 32, 1);
    }
    ctx.fillStyle = '#47a8b3';
    ctx.fillRect(6, 11, 3, 1);
    ctx.fillRect(23, 27, 2, 1);
  });

  // 7. Remembered Golden-Obsidian Frieze (32x32)
  createTileTexture(scene, 'tile_memory', 32, 32, (ctx) => {
    ctx.fillStyle = '#4f3a26';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#6c5134';
    ctx.fillRect(0, 1, 32, 30);
    ctx.fillStyle = '#e3b366';
    ctx.fillRect(0, 0, 32, 2);
    ctx.fillRect(0, 14, 32, 2);
    // Diamond lattice carving
    for (let x = 4; x < 32; x += 8) {
      ctx.fillRect(x, 6, 2, 2);
      ctx.fillRect(x - 1, 7, 1, 1);
      ctx.fillRect(x + 2, 7, 1, 1);
      ctx.fillRect(x, 22, 2, 2);
    }
  });

  // 8. Multi-frame Ocean Reef / Ruined Stone Outcrop for Voyages (48x40)
  createTileTexture(scene, 'px_sea_ruin', 48, 40, (ctx) => {
    ctx.fillStyle = '#3b2e2a';
    ctx.fillRect(6, 8, 36, 32);
    ctx.fillStyle = '#695244';
    ctx.fillRect(8, 10, 32, 28);
    // Cracked arch top
    ctx.fillStyle = '#997358';
    ctx.fillRect(4, 6, 16, 6);
    ctx.fillRect(28, 10, 16, 5);
    // Moss crust at waterline
    ctx.fillStyle = '#2d6346';
    ctx.fillRect(6, 22, 36, 6);
    ctx.fillStyle = '#d4a672';
    ctx.fillRect(8, 6, 10, 1);
  });

  // 9. Submerged Giant Banyan Snag for Voyages (44x48)
  createTileTexture(scene, 'px_banyan_snag', 44, 48, (ctx) => {
    ctx.fillStyle = '#3c291b';
    ctx.fillRect(14, 4, 16, 44);
    ctx.fillRect(6, 16, 10, 32);
    ctx.fillRect(28, 12, 10, 36);
    ctx.fillStyle = '#5c402b';
    ctx.fillRect(16, 6, 10, 40);
    ctx.fillStyle = '#3f7b39';
    ctx.fillRect(10, 0, 24, 10);
    ctx.fillStyle = '#6eb854';
    ctx.fillRect(13, 2, 16, 5);
  });
}

export interface ArchPlatformInput {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'stone' | 'wood' | 'root' | 'salt' | 'coral' | 'memory' | 'roof' | 'collapsible';
  oneWay?: boolean;
  states?: RealityState[];
}

/**
 * Draws deep architectural piers, overhanging carved chhajja cornices, support brackets,
 * timber railings, wet moss lines, and subterranean foundations so structures feel
 * genuinely built into Ananta Desha instead of floating rectangles.
 */
export function drawGroundedArchitecture(
  g: Phaser.GameObjects.Graphics,
  p: ArchPlatformInput,
  waterY: number,
  worldBottomY: number
): void {
  const x = Math.round(p.x);
  const y = Math.round(p.y);
  const w = Math.round(p.w);
  const h = Math.round(p.h);

  // 1. Substructure reaching cleanly down into earth or seafloor for elevated walkways
  if (y + h < worldBottomY - 4) {
    const colBottom = worldBottomY;
    if (p.kind === 'stone' || p.kind === 'collapsible') {
      // Twin stone viaduct piers anchored down to seafloor
      const pierCount = w > 180 ? 3 : 2;
      for (let i = 0; i < pierCount; i++) {
        const px = pierCount === 2 ? (i === 0 ? x + 10 : x + w - 24) : x + 12 + (i * (w - 38)) / 2;
        g.fillStyle(0x4d372b, 0.9);
        g.fillRect(px, y + h, 14, colBottom - (y + h));
        g.fillStyle(0x785642, 0.65);
        g.fillRect(px + 2, y + h, 4, colBottom - (y + h));
        // Corbel bracket under deck
        g.fillStyle(0x8c6349, 0.95);
        g.fillRect(px - 4, y + h, 22, 5);
      }
      // Curved masonry arch span underneath deck
      if (w >= 90) {
        g.lineStyle(3, 0x5c4132, 0.78);
        g.strokeRect(x + 12, y + h, w - 24, 10);
      }
    } else if (p.kind === 'roof' || p.kind === 'wood') {
      // Teak timber house posts + carved brackets reaching solid floor/ground
      const postLeft = x + 10;
      const postRight = x + w - 15;
      const dropH = Math.min(120, colBottom - (y + h));
      g.fillStyle(0x422617, 0.94);
      g.fillRect(postLeft, y + h, 5, dropH);
      g.fillRect(postRight, y + h, 5, dropH);
      if (w >= 170) {
        g.fillRect(x + Math.round(w * 0.5) - 2, y + h, 5, dropH);
      }
      // Angled timber struts
      g.lineStyle(2, 0x6b3e24, 0.9);
      g.beginPath();
      g.moveTo(postLeft + 3, y + h + 16);
      g.lineTo(postLeft + 16, y + h);
      g.moveTo(postRight + 2, y + h + 16);
      g.lineTo(postRight - 11, y + h);
      g.strokePath();
    } else if (p.kind === 'root') {
      // Twisting banyan buttress roots diving deep underwater
      for (let rx = x + 18; rx < x + w - 14; rx += 56) {
        const drop = Math.min(160, colBottom - (y + h));
        g.fillStyle(0x2f2118, 0.88);
        g.fillRect(rx - 5, y + h, 10, drop);
        g.fillStyle(0x4f3929, 0.72);
        g.fillRect(rx - 2, y + h, 4, drop);
      }
    } else if (p.kind === 'salt') {
      // Pale fluted marble columns
      for (let rx = x + 16; rx < x + w - 16; rx += 64) {
        const drop = Math.min(140, colBottom - (y + h));
        g.fillStyle(0xa8a0bd, 0.72);
        g.fillRect(rx, y + h, 10, drop);
        g.fillStyle(0xf4f0ff, 0.65);
        g.fillRect(rx + 2, y + h, 3, drop);
      }
    }
  }

  // 2. Deep masonry arches inside thick foundations
  if ((p.kind === 'stone' || p.kind === 'salt') && h >= 68 && w >= 88) {
    const count = Math.max(1, Math.floor((w - 24) / 72));
    const step = w / count;
    for (let i = 0; i < count; i++) {
      const ax = Math.round(x + step * (i + 0.5));
      const ay = y + 26;
      const archCol = p.kind === 'salt' ? 0x6a6185 : 0x1e1513;
      const trimCol = p.kind === 'salt' ? 0xf6f2ff : 0xd6a674;
      g.fillStyle(archCol, 0.36);
      g.fillRect(ax - 12, ay + 6, 24, Math.min(46, h - 34));
      g.fillCircle(ax, ay + 6, 12);
      g.lineStyle(1.5, trimCol, 0.48);
      g.strokeCircle(ax, ay + 6, 12);
    }
  }

  // 3. Overhanging Chhajja cornice / roof eaves & carved top ledge
  if (p.kind === 'roof') {
    // Sloped terracotta awning & underside beam shadow
    g.fillStyle(0xd87c4e, 1);
    g.fillRect(x - 5, y - 2, w + 10, 3);
    g.fillStyle(0x522114, 0.9);
    g.fillRect(x - 3, y + h, w + 6, 3);
  } else if (p.kind === 'stone' || p.kind === 'collapsible') {
    g.fillStyle(p.kind === 'collapsible' ? 0xebb986 : 0xdec096, 1);
    g.fillRect(x - 2, y, w + 4, 3);
    g.fillStyle(0x3a241a, 0.72);
    g.fillRect(x - 1, y + 3, w + 2, 2);
  } else if (p.kind === 'root') {
    // Mossy tufts & hanging vines
    for (let rx = x + 8; rx < x + w - 8; rx += 18) {
      g.fillStyle(0x4c9446, 0.92);
      g.fillRect(rx, y - 2, 9, 3);
      if (rx % 36 === 8) {
        g.lineStyle(1.5, 0x3b6634, 0.78);
        g.beginPath();
        g.moveTo(rx + 4, y + h);
        g.lineTo(rx + 3, y + h + 16 + (rx % 18));
        g.strokePath();
      }
    }
  } else if (p.kind === 'salt') {
    g.fillStyle(0xffffff, 0.92);
    g.fillRect(x - 2, y, w + 4, 2);
  } else if (p.kind === 'memory' || p.kind === 'coral') {
    const accent = p.kind === 'coral' ? 0xd9adff : 0xffe29c;
    g.fillStyle(accent, 0.9);
    g.fillRect(x, y, w, 2);
    g.lineStyle(1, accent, 0.45);
    for (let rx = x + 10; rx < x + w - 10; rx += 24) {
      g.beginPath();
      g.moveTo(rx, y + h);
      g.lineTo(rx + 12, y + h + 8);
      g.lineTo(rx + 24, y + h);
      g.strokePath();
    }
  }

  // 4. Wet waterline weathering moss band
  if (y < waterY && y + h > waterY) {
    g.fillStyle(0x13383b, 0.42);
    g.fillRect(x, waterY - 4, w, Math.min(28, y + h - waterY + 4));
  }
}

/**
 * Draws an inhabited Vetravati home cutaway (Ila's boatwright dwelling):
 * timber rafters, open carved window framing dawn sky, workbench with scroll & brass dividers,
 * woven charpoy cot, clay kitchen matkas, and warm hearth glow.
 */
export function drawIlaHomeInterior(
  g: Phaser.GameObjects.Graphics,
  baseX: number,
  floorY: number,
  timeAcc: number
): void {
  // Back interior clay plaster wall
  g.fillStyle(0x3a241c, 0.94);
  g.fillRect(baseX, floorY - 76, 176, 76);
  g.fillStyle(0x4f3328, 0.9);
  g.fillRect(baseX + 6, floorY - 70, 164, 66);

  // Carved timber pillars & upper loft beams
  g.fillStyle(0x6e4126, 1);
  g.fillRect(baseX, floorY - 78, 8, 78);
  g.fillRect(baseX + 168, floorY - 78, 8, 78);
  g.fillRect(baseX, floorY - 74, 176, 6);

  // Open window with carved shutter looking onto canal sky
  g.fillStyle(0xf5c284, 0.65);
  g.fillRect(baseX + 26, floorY - 56, 36, 28);
  g.lineStyle(2, 0x5c331e, 1);
  g.strokeRect(baseX + 26, floorY - 56, 36, 28);
  // Lattice mullion bars
  g.lineStyle(1, 0x5c331e, 0.9);
  g.beginPath();
  g.moveTo(baseX + 44, floorY - 56);
  g.lineTo(baseX + 44, floorY - 28);
  g.moveTo(baseX + 26, floorY - 42);
  g.lineTo(baseX + 62, floorY - 42);
  g.strokePath();

  // Woven sleeping cot / charpoy
  g.fillStyle(0x7c4828, 1);
  g.fillRect(baseX + 20, floorY - 12, 46, 5);
  g.fillRect(baseX + 22, floorY - 7, 3, 7);
  g.fillRect(baseX + 61, floorY - 7, 3, 7);
  g.fillStyle(0xd96b38, 0.9);
  ctxRectFill(g, baseX + 22, floorY - 15, 22, 4);

  // Surveyor's workbench with rolled parchment map & brass oil lamp
  g.fillStyle(0x704225, 1);
  g.fillRect(baseX + 98, floorY - 22, 48, 5);
  g.fillRect(baseX + 102, floorY - 17, 4, 17);
  g.fillRect(baseX + 138, floorY - 17, 4, 17);
  // Survey scroll
  g.fillStyle(0xf2deb8, 1);
  g.fillRect(baseX + 106, floorY - 25, 18, 3);
  // Glowing oil diya on desk
  const flicker = Math.sin(timeAcc * 9) * 1.2;
  g.fillStyle(0xffab4a, 0.25);
  g.fillCircle(baseX + 136, floorY - 26, 11 + flicker);
  g.fillStyle(0xffe796, 1);
  g.fillRect(baseX + 135, floorY - 28, 2, 4);

  // Open arched doorway on right leading to Vetravati terrace
  g.fillStyle(0x1f1410, 0.42);
  g.fillRect(baseX + 150, floorY - 52, 22, 52);
  g.fillStyle(0xc88b54, 0.9);
  g.fillRect(baseX + 148, floorY - 54, 4, 54);
}

function ctxRectFill(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number): void {
  g.fillRect(x, y, w, h);
}

/**
 * Draws the Stepped Reservoir Paddlewheel — rotates forward normally or eerily BACKWARD
 * when Vetravati's watershed anomaly begins pulling river water uphill.
 */
export function drawWaterWheel(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  radius: number,
  angle: number,
  reversed: boolean
): void {
  g.lineStyle(3, 0x7c4928, 1);
  g.strokeCircle(cx, cy, radius);
  g.lineStyle(1.5, reversed ? 0x99d9e8 : 0xd89b5c, 0.85);
  g.strokeCircle(cx, cy, radius - 5);

  for (let i = 0; i < 8; i++) {
    const a = angle + (i * Math.PI) / 4;
    const x2 = cx + Math.cos(a) * radius;
    const y2 = cy + Math.sin(a) * radius;
    g.lineStyle(2, 0x63391e, 1);
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(x2, y2);
    g.strokePath();

    // Paddle blade
    g.fillStyle(0xb87a4b, 1);
    g.fillRect(Math.round(x2 - 3), Math.round(y2 - 3), 6, 6);
  }
  g.fillStyle(0xd89b5c, 1);
  g.fillCircle(cx, cy, 4);
}

/**
 * Draws live atmospheric water surface with shimmering structural reflections,
 * deep benthic tinting, and optional STARS APPEARING BENEATH THE WATER!
 */
export function drawReflectiveWater(
  g: Phaser.GameObjects.Graphics,
  x1: number,
  x2: number,
  surfaceY: number,
  bottomY: number,
  bodyColor: number,
  crestColor: number,
  wavePhase: number,
  waveAmp = 2.4,
  options?: {
    underwaterStars?: boolean;
    starIntensity?: number;
    reflectionTargets?: Array<{ x: number; w: number; color: number; alpha?: number }>;
  }
): void {
  const step = 14;
  g.fillStyle(bodyColor, 0.52);
  g.beginPath();
  g.moveTo(x1, bottomY);
  for (let x = x1; x <= x2; x += step) {
    const wy = surfaceY + Math.sin(wavePhase + x * 0.025) * waveAmp;
    g.lineTo(x, wy);
  }
  g.lineTo(x2, bottomY);
  g.closePath();
  g.fillPath();

  // Deep water absorption band
  if (bottomY - surfaceY > 34) {
    g.fillStyle(0x040b14, 0.3);
    g.fillRect(x1, surfaceY + 26, x2 - x1, bottomY - (surfaceY + 26));
  }

  // Mirrored reflections of buildings / boats / lanterns
  if (options?.reflectionTargets) {
    for (const rt of options.reflectionTargets) {
      if (rt.x + rt.w < x1 || rt.x > x2) continue;
      for (let row = 0; row < 6; row++) {
        const rx = rt.x + Math.sin(wavePhase * 1.7 + row * 1.1) * (2 + row * 0.7);
        const rw = Math.max(4, rt.w - row * 2);
        const ry = surfaceY + 5 + row * 5;
        if (ry >= bottomY - 2) break;
        g.fillStyle(rt.color, (rt.alpha ?? 0.22) * (1 - row / 7));
        g.fillRect(rx, ry, rw, 2);
      }
    }
  }

  // Supernatural anomaly & nocturnal seas: constellations glittering *beneath* the water surface
  if (options?.underwaterStars && (options.starIntensity ?? 1) > 0.05) {
    const startCell = Math.floor(x1 / 38) * 38;
    const inten = options.starIntensity ?? 1;
    for (let sx = startCell; sx <= x2; sx += 38) {
      const hash = Math.abs(Math.sin(sx * 12.9898) * 43758.5453);
      const frac = hash - Math.floor(hash);
      const sy = surfaceY + 12 + Math.floor(frac * Math.max(24, bottomY - surfaceY - 22));
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(wavePhase * 0.8 + sx * 0.09));
      g.fillStyle(0xdcf6ff, twinkle * inten * 0.85);
      g.fillRect(sx + Math.round(frac * 14), sy, frac > 0.72 ? 2 : 1, frac > 0.72 ? 2 : 1);
    }
  }

  // Horizontal wave shimmer streaks clipped cleanly inside water bounds [x1, x2]
  g.fillStyle(crestColor, 0.16);
  for (let x = Math.floor(x1 / 46) * 46; x < x2; x += 46) {
    const shimmer = Math.sin(wavePhase * 1.4 + x * 0.07) * 5;
    const sx = Math.max(x1 + 2, x + shimmer);
    const sw = Math.min(16, x2 - 2 - sx);
    if (sw > 2) g.fillRect(sx, surfaceY + 5, sw, 1.5);
  }

  // Crisp bright surface wave crest
  g.lineStyle(2, crestColor, 0.9);
  g.beginPath();
  for (let x = x1; x <= x2; x += step) {
    const wy = surfaceY + Math.sin(wavePhase + x * 0.025) * waveAmp;
    if (x === x1) g.moveTo(x, wy);
    else g.lineTo(x, wy);
  }
  g.strokePath();
}
