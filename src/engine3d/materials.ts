import * as THREE from 'three';

export interface MaterialBank {
  stone: THREE.MeshStandardMaterial;
  stoneRemembered: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  teak: THREE.MeshStandardMaterial;
  bronze: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  bark: THREE.MeshStandardMaterial;
  foliage: THREE.MeshStandardMaterial;
  salt: THREE.MeshStandardMaterial;
  abyss: THREE.MeshStandardMaterial;
  ancestral: THREE.MeshStandardMaterial;
  clothSaffron: THREE.MeshStandardMaterial;
  clothIndigo: THREE.MeshStandardMaterial;
  clothCream: THREE.MeshStandardMaterial;
  lanternGlow: THREE.MeshStandardMaterial;
  boundEmissive: THREE.MeshStandardMaterial;
  ghostPreview: THREE.MeshBasicMaterial;
  water: THREE.ShaderMaterial;
  waterUniforms: {
    uTime: { value: number };
    uDeepColor: { value: THREE.Color };
    uShallowColor: { value: THREE.Color };
    uFoamColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uWaveAmp: { value: number };
    uUnderwaterStars: { value: number };
    uOpacity: { value: number };
  };
  dispose: () => void;
}

function bakeProceduralTexture(
  size: number,
  drawColor: (ctx: CanvasRenderingContext2D) => void,
  drawBump?: (ctx: CanvasRenderingContext2D) => void
): { map: THREE.CanvasTexture; bumpMap?: THREE.CanvasTexture } {
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;
  drawColor(cCtx);
  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  let bumpMap: THREE.CanvasTexture | undefined;
  if (drawBump) {
    const bCanvas = document.createElement('canvas');
    bCanvas.width = size;
    bCanvas.height = size;
    const bCtx = bCanvas.getContext('2d')!;
    drawBump(bCtx);
    bumpMap = new THREE.CanvasTexture(bCanvas);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    // Data maps remain linear per Three.js r187 PBR guidelines
  }
  return { map, bumpMap };
}

/**
 * Generates cohesive, weathered procedural PBR material bank tailored for Ananta Desha's
 * sandstone courtyards, terracotta eaves, teak carpentry, bronze astrolabes, salt ivory,
 * and stylized GLSL starlit water.
 */
export function createMaterialBank(): MaterialBank {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(obj: T): T => {
    disposables.push(obj);
    return obj;
  };

  // 1. Coursed Ananta Desha Sandstone Masonry
  const stoneTex = bakeProceduralTexture(
    256,
    (ctx) => {
      ctx.fillStyle = '#9c6f4b';
      ctx.fillRect(0, 0, 256, 256);
      const rows = 8;
      const rh = 256 / rows;
      for (let r = 0; r < rows; r++) {
        const y = r * rh;
        const off = (r % 2) * 32;
        for (let x = -32; x < 288; x += 64) {
          const v = ((r * 31 + x * 17) & 15) - 8;
          ctx.fillStyle = `rgb(${176 + v}, ${126 + v}, ${88 + Math.round(v * 0.6)})`;
          ctx.fillRect(x + off + 2, y + 2, 60, rh - 4);
          ctx.fillStyle = 'rgba(245, 212, 168, 0.22)';
          ctx.fillRect(x + off + 2, y + 2, 60, 2);
          ctx.fillStyle = '#5c3c27';
          ctx.fillRect(x + off, y, 64, 2);
          ctx.fillRect(x + off, y, 2, rh);
        }
      }
      // Subtle mineral speckles
      for (let i = 0; i < 180; i++) {
        const sx = (i * 73) % 256;
        const sy = (i * 139) % 256;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(60, 38, 22, 0.2)' : 'rgba(235, 200, 160, 0.16)';
        ctx.fillRect(sx, sy, 2, 2);
      }
    },
    (ctx) => {
      ctx.fillStyle = '#c8c8c8';
      ctx.fillRect(0, 0, 256, 256);
      const rh = 32;
      for (let r = 0; r < 8; r++) {
        const off = (r % 2) * 32;
        ctx.fillStyle = '#404040';
        ctx.fillRect(0, r * rh, 256, 2);
        for (let x = -32; x < 288; x += 64) {
          ctx.fillRect(x + off, r * rh, 2, rh);
        }
      }
    }
  );
  track(stoneTex.map);
  if (stoneTex.bumpMap) track(stoneTex.bumpMap);

  // 2. Scalloped Terracotta Roof Tile
  const roofTex = bakeProceduralTexture(
    128,
    (ctx) => {
      ctx.fillStyle = '#8b3721';
      ctx.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 16) {
        const stagger = ((y / 16) % 2) * 16;
        for (let x = -16; x < 144; x += 32) {
          ctx.fillStyle = '#b94f32';
          ctx.fillRect(x + stagger + 2, y + 1, 28, 13);
          ctx.fillStyle = '#d96e48';
          ctx.fillRect(x + stagger + 4, y + 2, 12, 10);
          ctx.fillStyle = '#581e12';
          ctx.fillRect(x + stagger, y + 14, 32, 2);
        }
      }
    },
    (ctx) => {
      ctx.fillStyle = '#b0b0b0';
      ctx.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 16) {
        ctx.fillStyle = '#383838';
        ctx.fillRect(0, y + 14, 128, 2);
      }
    }
  );
  track(roofTex.map);
  if (roofTex.bumpMap) track(roofTex.bumpMap);

  // 3. Teak Wood Carpentry & Hull Planks
  const woodTex = bakeProceduralTexture(
    128,
    (ctx) => {
      ctx.fillStyle = '#623a21';
      ctx.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 16) {
        ctx.fillStyle = y % 32 === 0 ? '#78492b' : '#6c4026';
        ctx.fillRect(0, y + 1, 128, 14);
        ctx.fillStyle = '#402212';
        ctx.fillRect(0, y + 15, 128, 1);
        ctx.fillStyle = 'rgba(220, 168, 114, 0.25)';
        ctx.fillRect(10, y + 4, 48, 1);
        ctx.fillRect(72, y + 9, 36, 1);
      }
    },
    (ctx) => {
      ctx.fillStyle = '#b4b4b4';
      ctx.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 16) {
        ctx.fillStyle = '#303030';
        ctx.fillRect(0, y + 15, 128, 1);
      }
    }
  );
  track(woodTex.map);
  if (woodTex.bumpMap) track(woodTex.bumpMap);

  // 4. Pale Ivory Salt Alabaster
  const saltTex = bakeProceduralTexture(128, (ctx) => {
    ctx.fillStyle = '#e5dff2';
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 32) {
      ctx.fillStyle = '#f4f0ff';
      ctx.fillRect(0, y + 1, 128, 30);
      ctx.fillStyle = '#bcb3d1';
      ctx.fillRect(0, y + 31, 128, 1);
      ctx.fillRect((y * 2 + 64) % 128, y, 1, 32);
    }
  });
  track(saltTex.map);

  // 5. Stylized Water ShaderMaterial (waves + shore Fresnel + underwater starfield!)
  const waterUniforms = {
    uTime: { value: 0 },
    uDeepColor: { value: new THREE.Color(0x103c4d) },
    uShallowColor: { value: new THREE.Color(0x288592) },
    uFoamColor: { value: new THREE.Color(0xcff6fa) },
    uSunDir: { value: new THREE.Vector3(0.45, 0.72, 0.52).normalize() },
    uWaveAmp: { value: 0.16 },
    uUnderwaterStars: { value: 0.0 },
    uOpacity: { value: 0.86 },
  };

  const water = track(
    new THREE.ShaderMaterial({
      uniforms: waterUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uWaveAmp;
        varying vec3 vWorldPos;
        varying vec3 vNormal;

        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          float w1 = sin(wp.x * 0.42 + uTime * 1.6) * cos(wp.z * 0.35 + uTime * 1.2);
          float w2 = sin((wp.x * 0.8 - wp.z * 0.65) + uTime * 2.4) * 0.45;
          float h = (w1 + w2) * uWaveAmp;
          wp.y += h;

          float dhdx = cos(wp.x * 0.42 + uTime * 1.6) * 0.42 * uWaveAmp;
          float dhdz = -sin(wp.z * 0.35 + uTime * 1.2) * 0.35 * uWaveAmp;
          vNormal = normalize(vec3(-dhdx, 1.0, -dhdz));
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uDeepColor;
        uniform vec3 uShallowColor;
        uniform vec3 uFoamColor;
        uniform vec3 uSunDir;
        uniform float uUnderwaterStars;
        uniform float uOpacity;
        varying vec3 vWorldPos;
        varying vec3 vNormal;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        void main() {
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 N = normalize(vNormal);
          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

          vec3 baseCol = mix(uDeepColor, uShallowColor, 0.38 + fresnel * 0.55);

          // Sun specular shimmer ribbon
          vec3 H = normalize(uSunDir + V);
          float spec = pow(max(dot(N, H), 0.0), 48.0);
          baseCol += vec3(1.0, 0.9, 0.72) * spec * 0.45;

          // Organic multi-directional wave interference crests & specular shimmer
          float w1 = sin(vWorldPos.x * 0.42 + vWorldPos.z * 0.31 - uTime * 1.45);
          float w2 = sin(vWorldPos.x * -0.29 + vWorldPos.z * 0.47 + uTime * 1.15);
          float w3 = sin((vWorldPos.x + vWorldPos.z) * 0.85 - uTime * 2.25);
          float interference = (w1 * 0.45 + w2 * 0.35 + w3 * 0.20);
          baseCol = mix(baseCol, uShallowColor * 1.18, smoothstep(-0.2, 0.75, interference) * 0.22);
          float crest = smoothstep(0.68, 0.94, interference * (0.65 + 0.35 * cos(vWorldPos.x * 0.18 - uTime)));
          baseCol = mix(baseCol, uFoamColor, crest * 0.26);

          // Supernatural submerged starfield beneath the ocean surface
          if (uUnderwaterStars > 0.01) {
            vec2 cell = floor((vWorldPos.xz + N.xz * 2.2) * 0.55);
            float h = hash21(cell);
            if (h > 0.91) {
              vec2 uv = fract((vWorldPos.xz + N.xz * 2.2) * 0.55) - 0.5;
              float d = length(uv);
              float twinkle = 0.5 + 0.5 * sin(uTime * 3.0 + h * 40.0);
              float star = smoothstep(0.18, 0.02, d) * twinkle * uUnderwaterStars;
              baseCol += vec3(0.85, 0.95, 1.0) * star * 1.15;
            }
          }

          gl_FragColor = vec4(baseCol, clamp(uOpacity + fresnel * 0.12, 0.72, 0.98));
        }
      `,
    })
  );

  return {
    stone: track(
      new THREE.MeshStandardMaterial({
        map: stoneTex.map,
        bumpMap: stoneTex.bumpMap,
        bumpScale: 0.04,
        roughness: 0.86,
        metalness: 0.04,
      })
    ),
    stoneRemembered: track(
      new THREE.MeshStandardMaterial({
        map: stoneTex.map,
        color: 0xffdfab,
        roughness: 0.65,
        metalness: 0.1,
        emissive: 0x3b260c,
        emissiveIntensity: 0.32,
      })
    ),
    terracotta: track(
      new THREE.MeshStandardMaterial({
        map: roofTex.map,
        bumpMap: roofTex.bumpMap,
        bumpScale: 0.035,
        roughness: 0.72,
        metalness: 0.05,
      })
    ),
    teak: track(
      new THREE.MeshStandardMaterial({
        map: woodTex.map,
        bumpMap: woodTex.bumpMap,
        bumpScale: 0.03,
        roughness: 0.78,
        metalness: 0.05,
      })
    ),
    bronze: track(
      new THREE.MeshStandardMaterial({
        color: 0xc28a49,
        roughness: 0.36,
        metalness: 0.72,
      })
    ),
    gold: track(
      new THREE.MeshStandardMaterial({
        color: 0xf4c974,
        roughness: 0.25,
        metalness: 0.85,
        emissive: 0x5c3c0e,
        emissiveIntensity: 0.25,
      })
    ),
    bark: track(
      new THREE.MeshStandardMaterial({
        color: 0x4c3525,
        roughness: 0.9,
        metalness: 0.02,
      })
    ),
    foliage: track(
      new THREE.MeshStandardMaterial({
        color: 0x3b7838,
        roughness: 0.82,
        metalness: 0.02,
      })
    ),
    salt: track(
      new THREE.MeshStandardMaterial({
        map: saltTex.map,
        roughness: 0.32,
        metalness: 0.08,
      })
    ),
    abyss: track(
      new THREE.MeshStandardMaterial({
        color: 0x192536,
        roughness: 0.76,
        metalness: 0.16,
      })
    ),
    ancestral: track(
      new THREE.MeshStandardMaterial({
        color: 0x2c2246,
        roughness: 0.42,
        metalness: 0.48,
        emissive: 0x3d226e,
        emissiveIntensity: 0.38,
      })
    ),
    clothSaffron: track(
      new THREE.MeshStandardMaterial({
        color: 0xd96634,
        roughness: 0.85,
      })
    ),
    clothIndigo: track(
      new THREE.MeshStandardMaterial({
        color: 0x294b6b,
        roughness: 0.85,
      })
    ),
    clothCream: track(
      new THREE.MeshStandardMaterial({
        color: 0xefe0c4,
        roughness: 0.82,
      })
    ),
    lanternGlow: track(
      new THREE.MeshStandardMaterial({
        color: 0xffe49c,
        emissive: 0xffa838,
        emissiveIntensity: 1.6,
        roughness: 0.2,
      })
    ),
    boundEmissive: track(
      new THREE.MeshStandardMaterial({
        color: 0xf7d188,
        emissive: 0x6ce8ee,
        emissiveIntensity: 0.9,
        roughness: 0.25,
        metalness: 0.5,
      })
    ),
    ghostPreview: track(
      new THREE.MeshBasicMaterial({
        color: 0xffe19c,
        wireframe: true,
        transparent: true,
        opacity: 0.45,
      })
    ),
    water,
    waterUniforms,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
