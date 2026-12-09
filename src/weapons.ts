import type { EquipmentId, PlayerMode, WeaponTier } from './types';

export interface WeaponTierSpec {
  id: WeaponTier;
  equipmentId: EquipmentId;
  name: string;
  description: string;
  lengthPx: number;
  lightDamage: number;
  heavyDamage: number;
  thrustDuration: number;
  heavyDuration: number;
  canTether: boolean;
  canAnchorCurrent: boolean;
  canDisruptResonant: boolean;
  headColor: number;
  trimColor: number;
  shaftColor: number;
}

export const WEAPON_SPECS: Record<WeaponTier, WeaponTierSpec> = {
  boatwright: {
    id: 'boatwright',
    equipmentId: 'short_spear',
    name: "Boatwright's Spear",
    description: 'Practical ash-and-copper spear for measured thrusts, parries, and lever prying.',
    lengthPx: 30,
    lightDamage: 1,
    heavyDamage: 2,
    thrustDuration: 0.28,
    heavyDuration: 0.44,
    canTether: false,
    canAnchorCurrent: false,
    canDisruptResonant: false,
    headColor: 0xd8a878,
    trimColor: 0xb87a4b,
    shaftColor: 0x6b4128,
  },
  tethered: {
    id: 'tethered',
    equipmentId: 'tethered_spear',
    name: 'Tethered Spear',
    description: 'Weighted hooked head on coiled fibre cord; snags floating crates and pulls distant bells/latches.',
    lengthPx: 34,
    lightDamage: 1,
    heavyDamage: 3,
    thrustDuration: 0.28,
    heavyDuration: 0.42,
    canTether: true,
    canAnchorCurrent: false,
    canDisruptResonant: false,
    headColor: 0xf0c988,
    trimColor: 0xd9924c,
    shaftColor: 0x72472b,
  },
  harpoon: {
    id: 'harpoon',
    equipmentId: 'reinforced_harpoon',
    name: 'Reinforced Harpoon',
    description: 'Barbed bronze sea-harpoon; resists deep underwater currents while guarding and pierces stone locks.',
    lengthPx: 37,
    lightDamage: 2,
    heavyDamage: 3,
    thrustDuration: 0.29,
    heavyDuration: 0.45,
    canTether: true,
    canAnchorCurrent: true,
    canDisruptResonant: false,
    headColor: 0x9ceef2,
    trimColor: 0xe6b86a,
    shaftColor: 0x4f382e,
  },
  resonant: {
    id: 'resonant',
    equipmentId: 'resonant_spearhead',
    name: 'Resonant Spearhead',
    description: 'Tuning-forked quartz & bronze blade; disrupts Keeper constructs mid-telegraph across eras.',
    lengthPx: 39,
    lightDamage: 2,
    heavyDamage: 4,
    thrustDuration: 0.26,
    heavyDuration: 0.42,
    canTether: true,
    canAnchorCurrent: true,
    canDisruptResonant: true,
    headColor: 0xdfb8ff,
    trimColor: 0xffe29c,
    shaftColor: 0x5c3e32,
  },
};

export type AttackKind = 'thrust' | 'sweep' | 'heavy' | 'tether_cast' | 'underwater_jab';
export type AttackPhase = 'idle' | 'anticipation' | 'active' | 'recovery';

export interface CombatMotionState {
  attackKind: AttackKind;
  phase: AttackPhase;
  phaseTimer: number;
  comboStep: 0 | 1;
  guarding: boolean;
  guardHeldSec: number;
  parryFlashTimer: number;
  hitCreatureIdsThisSwing: Set<string>;
}

export function createCombatMotionState(): CombatMotionState {
  return {
    attackKind: 'thrust',
    phase: 'idle',
    phaseTimer: 0,
    comboStep: 0,
    guarding: false,
    guardHeldSec: 0,
    parryFlashTimer: 0,
    hitCreatureIdsThisSwing: new Set(),
  };
}

export interface AttachedWeaponPose {
  gripX: number;
  gripY: number;
  angleRad: number; // 0 = pointing east
  extendPx: number;
  sheathed: boolean;
}

/**
 * Computes physical hand/shoulder attachment coordinates so the spear never pops in and out of existence.
 */
export function computeAttachedWeaponPose(
  px: number,
  py: number,
  facing: number,
  mode: PlayerMode,
  vx: number,
  timeAcc: number,
  combat: CombatMotionState
): AttachedWeaponPose {
  const dir = facing >= 0 ? 1 : -1;
  const baseAngle = dir > 0 ? 0 : Math.PI;

  if (combat.phase !== 'idle') {
    if (combat.phase === 'anticipation') {
      const pullAngle = combat.attackKind === 'heavy' || combat.attackKind === 'sweep'
        ? baseAngle - dir * 0.85
        : baseAngle - dir * 0.2;
      return {
        gripX: px - dir * 5,
        gripY: py - 19,
        angleRad: pullAngle,
        extendPx: -6,
        sheathed: false,
      };
    }
    if (combat.phase === 'active') {
      const thrustAngle =
        combat.attackKind === 'sweep'
          ? baseAngle + dir * (0.35 - combat.phaseTimer * 3.5)
          : combat.attackKind === 'heavy'
          ? baseAngle + dir * 0.14
          : baseAngle;
      return {
        gripX: px + dir * (combat.attackKind === 'heavy' ? 12 : 9),
        gripY: py - 18,
        angleRad: thrustAngle,
        extendPx: combat.attackKind === 'heavy' ? 14 : 11,
        sheathed: false,
      };
    }
    // recovery
    return {
      gripX: px + dir * 4,
      gripY: py - 17,
      angleRad: baseAngle + dir * 0.28,
      extendPx: 3,
      sheathed: false,
    };
  }

  if (combat.guarding) {
    return {
      gripX: px + dir * 7,
      gripY: py - 21,
      angleRad: dir > 0 ? -Math.PI * 0.42 : -Math.PI * 0.58,
      extendPx: 0,
      sheathed: false,
    };
  }

  if (mode === 'climb' || mode === 'ledge' || mode === 'swing') {
    // Slung diagonally across Ila's back while hands grip ropes or ladders
    return {
      gripX: px - dir * 2,
      gripY: py - 18,
      angleRad: dir > 0 ? -Math.PI * 0.68 : -Math.PI * 0.32,
      extendPx: -4,
      sheathed: true,
    };
  }

  if (mode === 'swim') {
    return {
      gripX: px + dir * 2,
      gripY: py - 14 + Math.sin(timeAcc * 4) * 1.5,
      angleRad: baseAngle + dir * 0.08,
      extendPx: 2,
      sheathed: false,
    };
  }

  const walkBob = Math.abs(vx) > 12 ? Math.sin(timeAcc * 11) * 1.8 : Math.sin(timeAcc * 2.2) * 0.8;
  return {
    gripX: px + dir * 2,
    gripY: (mode === 'crouch' ? py - 12 : py - 16) + walkBob,
    angleRad: dir > 0 ? -0.32 : Math.PI + 0.32,
    extendPx: 0,
    sheathed: false,
  };
}

export function getActiveWeaponSegment(
  pose: AttachedWeaponPose,
  spec: WeaponTierSpec
): { ax: number; ay: number; bx: number; by: number } {
  const reach = spec.lengthPx + pose.extendPx;
  const ax = pose.gripX + Math.cos(pose.angleRad) * 6;
  const ay = pose.gripY + Math.sin(pose.angleRad) * 6;
  const bx = pose.gripX + Math.cos(pose.angleRad) * reach;
  const by = pose.gripY + Math.sin(pose.angleRad) * reach;
  return { ax, ay, bx, by };
}
