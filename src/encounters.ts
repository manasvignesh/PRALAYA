import type { RealityState } from './types';
import type { CreatureDef } from './regionsData';

export interface SimCreature {
  def: CreatureDef;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  stunTimer: number;
  attackTimer: number;
  telegraphTimer: number;
  recoveryTimer: number;
  exposedTimer: number;
  retreatTimer: number;
  phase: number;
}

export interface EncounterContext {
  dt: number;
  px: number;
  py: number;
  playerMode: string;
  lanternFlaring: boolean;
  flareRadius: number;
  realityState: RealityState;
  anchors: Array<{ x: number; y: number }>;
  currents: Array<{ x: number; y: number; w: number; h: number; vx: number; vy: number; states?: RealityState[] }>;
  telegraphBonusSeconds: number;
}

export interface EncounterOutcome {
  hitPlayer: boolean;
  hitDir: number;
  redirectedByCurrent: boolean;
}

/**
 * Steps creature AI using distinct species mechanics:
 * - wanderer: majestic peaceful guide influencing local upward/east buoyancy
 * - reef_stalker: stealth predator sensitive to darkness, speed, and lantern flares
 * - shell_sentinel: front-shielded crustacean construct exposing its back/hinge after lunges
 * - echo_eater: drawn toward active Resonance memories (States B/C) rather than blindly chasing Ila
 * - drift_swarm: school shaped directly by active underwater currents and vibrations
 * - forgotten_guardian: ancient construct whose patrol & armor depend on reality state
 */
export function stepCreatureBehavior(c: SimCreature, ctx: EncounterContext): EncounterOutcome {
  const { dt, px, py } = ctx;
  c.phase += dt * 2.5;
  if (c.recoveryTimer > 0) c.recoveryTimer = Math.max(0, c.recoveryTimer - dt);
  if (c.exposedTimer > 0) c.exposedTimer = Math.max(0, c.exposedTimer - dt);
  if (c.retreatTimer > 0) c.retreatTimer = Math.max(0, c.retreatTimer - dt);

  if (c.stunTimer > 0) {
    c.stunTimer = Math.max(0, c.stunTimer - dt);
    c.x = clampRange(c.x + c.vx * dt * 0.35, c.def.patrolMinX, c.def.patrolMaxX);
    c.vx *= 0.88;
    return { hitPlayer: false, hitDir: 1, redirectedByCurrent: false };
  }

  // Lantern flare interaction for light-sensitive & resonance-attuned species
  if (ctx.lanternFlaring && Math.hypot(px - c.x, py - 18 - c.y) <= ctx.flareRadius) {
    if (c.def.kind === 'reef_stalker') {
      c.retreatTimer = 2.6;
      c.vx = Math.sign(c.x - px || 1) * 105;
    } else if (c.def.kind === 'echo_eater' || c.def.kind === 'drift_swarm') {
      c.stunTimer = 1.6;
      c.vx = Math.sign(c.x - px || 1) * 75;
    }
  }

  if (c.def.kind === 'wanderer') {
    c.x += Math.sign(c.vx || 1) * 26 * dt;
    if (c.x < c.def.patrolMinX) c.vx = 26;
    if (c.x > c.def.patrolMaxX) c.vx = -26;
    return { hitPlayer: false, hitDir: 1, redirectedByCurrent: false };
  }

  if (c.def.kind === 'lantern_migration') {
    c.x += Math.sign(c.vx || 1) * 22 * dt;
    if (c.x < c.def.patrolMinX || c.x > c.def.patrolMaxX) c.vx = -c.vx;
    return { hitPlayer: false, hitDir: 1, redirectedByCurrent: false };
  }

  if (c.def.kind === 'drift_swarm') {
    let pushed = false;
    let curVx = 0;
    for (const cur of ctx.currents) {
      if (cur.states && !cur.states.includes(ctx.realityState)) continue;
      if (c.x >= cur.x && c.x <= cur.x + cur.w) {
        curVx += cur.vx * 0.9;
        pushed = true;
      }
    }
    const targetSpeed = pushed ? curVx : Math.sign(c.vx || 1) * 32;
    c.vx = c.vx + (targetSpeed - c.vx) * Math.min(1, dt * 4);
    c.x = clampRange(c.x + c.vx * dt, c.def.patrolMinX, c.def.patrolMaxX);
    if (!pushed && (c.x <= c.def.patrolMinX + 2 || c.x >= c.def.patrolMaxX - 2)) {
      c.vx = -c.vx;
    }
    return { hitPlayer: false, hitDir: 1, redirectedByCurrent: pushed };
  }

  if (c.def.kind === 'reef_stalker') {
    if (c.retreatTimer > 0) {
      c.x = clampRange(c.x + c.vx * dt, c.def.patrolMinX, c.def.patrolMaxX);
      return { hitPlayer: false, hitDir: 1, redirectedByCurrent: false };
    }
    const dist = Math.hypot(px - c.x, py - 18 - c.y);
    const playerLoud = ctx.playerMode === 'swim';
    if (dist < (playerLoud ? 185 : 105)) {
      c.vx = Math.sign(px - c.x || 1) * 72;
      c.x = clampRange(c.x + c.vx * dt, c.def.patrolMinX, c.def.patrolMaxX);
      c.y += Math.sign(py - 18 - c.y) * 44 * dt;
    } else {
      c.x += Math.sign(c.vx || 1) * 36 * dt;
      if (c.x <= c.def.patrolMinX) c.vx = 36;
      if (c.x >= c.def.patrolMaxX) c.vx = -36;
    }
    const touches = ctx.playerMode !== 'boat' && Math.hypot(px - c.x, py - 18 - c.y) < 22;
    return { hitPlayer: touches, hitDir: Math.sign(px - c.x || 1), redirectedByCurrent: false };
  }

  if (c.def.kind === 'echo_eater') {
    // Attracted to the nearest anchor when Resonance shifts to Remembered or Older Creation!
    if (ctx.realityState !== 'A' && ctx.anchors.length > 0) {
      let bestAnchor = ctx.anchors[0];
      let bestDist = Infinity;
      for (const a of ctx.anchors) {
        const d = Math.abs(a.x - c.x);
        if (d < bestDist) {
          bestDist = d;
          bestAnchor = a;
        }
      }
      if (bestDist > 22 && bestDist < 420) {
        c.vx = Math.sign(bestAnchor.x - c.x) * 62;
        c.x = clampRange(c.x + c.vx * dt, c.def.patrolMinX, c.def.patrolMaxX);
        c.y += Math.sign(bestAnchor.y - 34 - c.y) * 36 * dt;
      }
    } else if (Math.hypot(px - c.x, py - 18 - c.y) < 130) {
      c.vx = Math.sign(px - c.x || 1) * 46;
      c.x = clampRange(c.x + c.vx * dt, c.def.patrolMinX, c.def.patrolMaxX);
      c.y += Math.sign(py - 18 - c.y) * 32 * dt;
    } else {
      c.x += Math.sign(c.vx || 1) * 30 * dt;
      if (c.x <= c.def.patrolMinX) c.vx = 30;
      if (c.x >= c.def.patrolMaxX) c.vx = -30;
    }
    const touches = ctx.playerMode !== 'boat' && Math.hypot(px - c.x, py - 18 - c.y) < 22;
    return { hitPlayer: touches, hitDir: Math.sign(px - c.x || 1), redirectedByCurrent: false };
  }

  // shell_sentinel & forgotten_guardian: telegraphed lunge + exposed recovery window
  const distX = Math.abs(px - c.x);
  const baseSpeed = c.def.isBoss ? 50 : 40;
  if (c.recoveryTimer > 0) {
    // Slowed after committing to lunge, leaving its core/shell exposed!
    c.vx *= 0.86;
    c.x = clampRange(c.x + c.vx * dt, c.def.patrolMinX, c.def.patrolMaxX);
    return { hitPlayer: false, hitDir: Math.sign(px - c.x || 1), redirectedByCurrent: false };
  }

  if (c.telegraphTimer > 0) {
    c.telegraphTimer -= dt;
    if (c.telegraphTimer <= 0) {
      c.vx = Math.sign(px - c.x || 1) * (baseSpeed * 2.35);
      c.recoveryTimer = 0.85;
      c.exposedTimer = 1.45;
      c.attackTimer = 2.6 + ctx.telegraphBonusSeconds;
    }
  } else if (distX < 180 && Math.abs(py - c.y) < 62) {
    c.attackTimer -= dt;
    if (c.attackTimer <= 0) {
      c.telegraphTimer = 0.58 + ctx.telegraphBonusSeconds;
    } else {
      c.vx = Math.sign(px - c.x || 1) * baseSpeed;
      c.x = clampRange(c.x + c.vx * dt, c.def.patrolMinX, c.def.patrolMaxX);
    }
  } else {
    c.x += Math.sign(c.vx || 1) * (baseSpeed * 0.65) * dt;
    if (c.x <= c.def.patrolMinX) c.vx = baseSpeed;
    if (c.x >= c.def.patrolMaxX) c.vx = -baseSpeed;
  }

  const hitDist = c.def.isBoss ? 32 : 24;
  const touches =
    ctx.playerMode !== 'boat' && Math.hypot(px - c.x, py - 18 - (c.y - 16)) < hitDist;
  return { hitPlayer: touches, hitDir: Math.sign(px - c.x || 1), redirectedByCurrent: false };
}

/** Checks whether a creature's front armor blocks an attack coming from `attackDir` (+1 right, -1 left). */
export function isAttackBlockedByArmor(
  c: SimCreature,
  attackDir: number,
  heavy: boolean,
  weaponDisrupts: boolean,
  realityState: RealityState
): boolean {
  if (weaponDisrupts) return false;
  if (c.def.kind === 'shell_sentinel') {
    if (c.exposedTimer > 0 || c.stunTimer > 0 || heavy) return false;
    const facing = c.vx >= 0 ? 1 : -1;
    // Frontal strike against a facing Shell Sentinel glances off its shell!
    return attackDir !== facing;
  }
  if (c.def.id === 'obs_boss_meridian' && realityState === 'A' && !heavy) {
    return true;
  }
  return false;
}

function clampRange(val: number, min: number, max: number): number {
  return val < min ? min : val > max ? max : val;
}
