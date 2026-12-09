import type { RealityState } from '../types';

export type BindableKind =
  | 'bridge'
  | 'waterwheel'
  | 'sluice_gate'
  | 'observatory_ring'
  | 'root_weir'
  | 'salt_pylon'
  | 'anchor_core';

export interface BindableMechanism {
  id: string;
  name: string;
  description: string;
  kind: BindableKind;
  originState: RealityState;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  operated: boolean;
  requiresOperatedToBind?: boolean;
  affectsWaterY?: number;
  affectsCurrent?: { id: string; vx: number; vz: number };
  unlocksTargetId?: string;
  echoRisk: number;
}

export interface ResonanceWorldState {
  currentState: RealityState;
  allowStateC: boolean;
  boundIds: string[];
  maxBinds: number;
  resonanceCharge: number; // 0..100
  instability: number; // 0..1 — attracts Echo Eaters when bound
}

export interface BindAttemptResult {
  ok: boolean;
  bound: boolean;
  reason?: string;
}

export function createResonanceWorldState(allowStateC = false, maxBinds = 2): ResonanceWorldState {
  return {
    currentState: 'A',
    allowStateC,
    boundIds: [],
    maxBinds,
    resonanceCharge: 100,
    instability: 0,
  };
}

export function getRealityDisplayName(state: RealityState): string {
  if (state === 'A') return 'The Present';
  if (state === 'B') return 'The Remembered World';
  return 'The Previous Creation';
}

export function isMechanismPresent(mech: BindableMechanism, world: ResonanceWorldState): boolean {
  return mech.originState === world.currentState || world.boundIds.includes(mech.id);
}

export function isMechanismBound(mechId: string, world: ResonanceWorldState): boolean {
  return world.boundIds.includes(mechId);
}

export function canBindMechanism(
  world: ResonanceWorldState,
  mech: BindableMechanism,
  playerDist: number,
  maxRange = 4.6
): { ok: boolean; reason?: string } {
  if (world.boundIds.includes(mech.id)) {
    return { ok: true };
  }
  if (playerDist > maxRange) {
    return { ok: false, reason: 'Move closer to bind this memory with the Survey Instrument.' };
  }
  if (mech.originState !== world.currentState) {
    return {
      ok: false,
      reason: `${mech.name} does not exist in ${getRealityDisplayName(world.currentState)}—shift reality to inspect it first.`,
    };
  }
  if (mech.requiresOperatedToBind && !mech.operated) {
    return {
      ok: false,
      reason: `Activate or set ${mech.name} into motion [E] before binding its state.`,
    };
  }
  if (world.boundIds.length >= world.maxBinds) {
    return {
      ok: false,
      reason: `Instrument limit reached (${world.maxBinds} bound memories). Release one [R] first.`,
    };
  }
  if (world.resonanceCharge < 12) {
    return { ok: false, reason: 'Resonance charge too low to bind another structure.' };
  }
  return { ok: true };
}

export function toggleMemoryBind(
  world: ResonanceWorldState,
  mech: BindableMechanism,
  mechanisms: BindableMechanism[],
  playerDist: number
): BindAttemptResult {
  const existingIdx = world.boundIds.indexOf(mech.id);
  if (existingIdx >= 0) {
    world.boundIds.splice(existingIdx, 1);
    world.instability = recomputeInstability(world.boundIds, mechanisms);
    return { ok: true, bound: false };
  }

  const check = canBindMechanism(world, mech, playerDist);
  if (!check.ok) {
    return { ok: false, bound: false, reason: check.reason };
  }

  world.boundIds.push(mech.id);
  world.resonanceCharge = Math.max(0, world.resonanceCharge - 12);
  world.instability = recomputeInstability(world.boundIds, mechanisms);
  return { ok: true, bound: true };
}

export function releaseAllBindings(world: ResonanceWorldState): void {
  world.boundIds = [];
  world.instability = 0;
}

export function recomputeInstability(boundIds: string[], mechanisms: BindableMechanism[]): number {
  let sum = 0;
  for (const id of boundIds) {
    const m = mechanisms.find((x) => x.id === id);
    if (m) sum += m.echoRisk;
  }
  return Math.max(0, Math.min(1, sum));
}

export interface SolidVolume3D {
  id: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  states?: RealityState[];
  linkedBindId?: string;
}

export function isSolidActiveInWorld(vol: SolidVolume3D, world: ResonanceWorldState): boolean {
  if (vol.linkedBindId && world.boundIds.includes(vol.linkedBindId)) return true;
  if (!vol.states || vol.states.length === 0) return true;
  return vol.states.includes(world.currentState);
}

/**
 * Transactionally shifts reality (Present -> Remembered -> Ancestral -> Present),
 * verifying Ila will not become trapped inside newly materialized solid walls.
 */
export function tryShiftWorldReality(
  world: ResonanceWorldState,
  nextState: RealityState,
  solids: SolidVolume3D[],
  playerPos: { x: number; y: number; z: number }
): { ok: boolean; reason?: string } {
  if (nextState === world.currentState) return { ok: true };
  if (nextState === 'C' && !world.allowStateC) {
    return { ok: false, reason: 'No older cosmic stratum resonates at this location.' };
  }
  if (world.resonanceCharge < 14) {
    return { ok: false, reason: 'Resonance charge depleted—recharge near an anchor or release bindings.' };
  }

  const candidateWorld: ResonanceWorldState = { ...world, currentState: nextState };
  for (const s of solids) {
    if (!isSolidActiveInWorld(s, candidateWorld)) continue;
    const halfW = s.w * 0.5 + 0.28;
    const halfD = s.d * 0.5 + 0.28;
    const insideXZ = Math.abs(playerPos.x - s.x) < halfW && Math.abs(playerPos.z - s.z) < halfD;
    const bodyBottom = playerPos.y + 0.2;
    const bodyTop = playerPos.y + 1.55;
    const solidBottom = s.y - s.h * 0.5;
    const solidTop = s.y + s.h * 0.5;
    if (insideXZ && bodyBottom < solidTop - 0.15 && bodyTop > solidBottom + 0.1) {
      return {
        ok: false,
        reason: 'Memory blocked—stepping onto open ground prevents overlapping materialized stone.',
      };
    }
  }

  world.currentState = nextState;
  world.resonanceCharge = Math.max(0, world.resonanceCharge - 14);
  return { ok: true };
}

export interface CausalOutcome {
  effectiveWaterY: number;
  activeCurrents: Array<{ id: string; vx: number; vz: number }>;
  unlockedTargets: string[];
  activeEchoPullPos: { x: number; y: number; z: number } | null;
}

export function evaluateCausalWorld(
  world: ResonanceWorldState,
  mechanisms: BindableMechanism[],
  baseWaterY: number
): CausalOutcome {
  let effectiveWaterY = baseWaterY;
  const activeCurrents: Array<{ id: string; vx: number; vz: number }> = [];
  const unlockedTargets: string[] = [];
  let activeEchoPullPos: { x: number; y: number; z: number } | null = null;

  for (const m of mechanisms) {
    const presentNow = isMechanismPresent(m, world);
    const active = presentNow && (!m.requiresOperatedToBind || m.operated);
    if (!active) continue;

    if (typeof m.affectsWaterY === 'number') {
      effectiveWaterY = m.affectsWaterY;
    }
    if (m.affectsCurrent) {
      activeCurrents.push(m.affectsCurrent);
    }
    if (m.unlocksTargetId) {
      unlockedTargets.push(m.unlocksTargetId);
    }
    if (world.boundIds.includes(m.id) && !activeEchoPullPos) {
      activeEchoPullPos = { x: m.x, y: m.y, z: m.z };
    }
  }

  return {
    effectiveWaterY,
    activeCurrents,
    unlockedTargets,
    activeEchoPullPos,
  };
}
