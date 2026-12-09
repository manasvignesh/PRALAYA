import * as THREE from 'three';
import type { MaterialBank } from './materials';

export type CharacterRole = 'ila' | 'devaki' | 'ketu' | 'keeper' | 'markandeya' | 'villager';

export interface CharacterRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  shawlTail: THREE.Mesh;
  spearGroup?: THREE.Group;
  resonatorOrb?: THREE.Mesh;
}

export interface CharacterAnimInput {
  speed: number;
  maxSpeed: number;
  inWater: boolean;
  onGround: boolean;
  attackPhase: 'none' | 'windup' | 'active' | 'recover';
  attackHeavy: boolean;
  guarding: boolean;
  resonating: boolean;
  talking: boolean;
  time: number;
}

/**
 * Constructs an articulated stylized 3D human figure inspired by Ananta Desha craft:
 * woven angavastram/drape, distinct hair/headwrap silhouette, survey instrument pouch,
 * and physical Boatwright Spear mounted on Ila.
 */
export function buildCharacterRig(role: CharacterRole, mats: MaterialBank, customColor?: number): CharacterRig {
  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 0.78;
  root.add(hips);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xb97a54, roughness: 0.68 });
  const darkHairMat = new THREE.MeshStandardMaterial({
    color: role === 'markandeya' || role === 'devaki' ? 0xd8d2cb : 0x1e1918,
    roughness: 0.85,
  });

  const tunicMat =
    customColor !== undefined
      ? new THREE.MeshStandardMaterial({ color: customColor, roughness: 0.82 })
      : role === 'ila'
      ? mats.clothCream
      : role === 'devaki'
      ? mats.clothIndigo
      : role === 'ketu'
      ? mats.teak
      : role === 'keeper'
      ? mats.ancestral
      : role === 'markandeya'
      ? mats.clothSaffron
      : mats.clothSaffron;

  const accentMat =
    role === 'ila'
      ? mats.clothSaffron
      : role === 'devaki'
      ? mats.gold
      : role === 'keeper'
      ? mats.salt
      : mats.clothIndigo;

  const legGeo = new THREE.BoxGeometry(0.16, 0.56, 0.17);
  const legL = new THREE.Group();
  legL.position.set(-0.11, 0, 0);
  const legLMesh = new THREE.Mesh(legGeo, role === 'ila' ? mats.clothIndigo : mats.bark);
  legLMesh.position.y = -0.28;
  legLMesh.castShadow = true;
  legL.add(legLMesh);

  const legR = new THREE.Group();
  legR.position.set(0.11, 0, 0);
  const legRMesh = new THREE.Mesh(legGeo, role === 'ila' ? mats.clothIndigo : mats.bark);
  legRMesh.position.y = -0.28;
  legRMesh.castShadow = true;
  legR.add(legRMesh);
  hips.add(legL, legR);

  // Lower dhoti / waist drape
  const waistWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.25, 0.34, 8), tunicMat);
  waistWrap.position.y = -0.06;
  waistWrap.castShadow = true;
  hips.add(waistWrap);

  const torso = new THREE.Group();
  torso.position.y = 0.08;
  hips.add(torso);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.48, 8), tunicMat);
  chest.position.y = 0.24;
  chest.castShadow = true;
  torso.add(chest);

  // Diagonal woven angavastram sash
  const sash = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.26), accentMat);
  sash.position.set(0, 0.28, 0);
  sash.rotation.z = 0.38;
  sash.castShadow = true;
  torso.add(sash);

  // Flowing rear scarf/shawl tail for secondary motion
  const shawlTail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.44, 0.04), accentMat);
  shawlTail.position.set(-0.08, 0.18, -0.18);
  shawlTail.rotation.x = 0.22;
  shawlTail.castShadow = true;
  torso.add(shawlTail);

  // Brass Survey Instrument at Ila's hip
  let resonatorOrb: THREE.Mesh | undefined;
  if (role === 'ila' || role === 'devaki') {
    const pouch = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 8), mats.bronze);
    pouch.position.set(-0.23, 0.05, 0.06);
    torso.add(pouch);
    resonatorOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), mats.boundEmissive);
    resonatorOrb.position.set(-0.24, 0.13, 0.06);
    torso.add(resonatorOrb);
  }

  // Head + Hair / Headwrap Silhouette
  const head = new THREE.Group();
  head.position.y = 0.56;
  torso.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.165, 10, 10), skinMat);
  cranium.position.y = 0.12;
  cranium.castShadow = true;
  head.add(cranium);

  if (role === 'ketu') {
    const turban = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.065, 6, 12), mats.clothSaffron);
    turban.position.y = 0.2;
    turban.rotation.x = Math.PI * 0.48;
    head.add(turban);
  } else if (role === 'keeper') {
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.36, 8), mats.ancestral);
    hood.position.set(0, 0.22, -0.02);
    head.add(hood);
  } else {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.175, 10, 8), darkHairMat);
    hair.position.set(0, 0.15, -0.03);
    head.add(hair);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), darkHairMat);
    bun.position.set(0, 0.13, -0.2);
    head.add(bun);
  }

  // Arms
  const armGeo = new THREE.BoxGeometry(0.12, 0.44, 0.12);
  const armL = new THREE.Group();
  armL.position.set(-0.26, 0.44, 0);
  const armLMesh = new THREE.Mesh(armGeo, skinMat);
  armLMesh.position.y = -0.18;
  armLMesh.castShadow = true;
  armL.add(armLMesh);

  const armR = new THREE.Group();
  armR.position.set(0.26, 0.44, 0);
  const armRMesh = new THREE.Mesh(armGeo, skinMat);
  armRMesh.position.y = -0.18;
  armRMesh.castShadow = true;
  armR.add(armRMesh);
  torso.add(armL, armR);

  // Physical Boatwright's Spear attached to Ila's right grip
  let spearGroup: THREE.Group | undefined;
  if (role === 'ila') {
    spearGroup = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 1.85, 6), mats.teak);
    shaft.rotation.x = Math.PI * 0.5;
    shaft.castShadow = true;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.14, 6), mats.bronze);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.z = 0.72;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 4), mats.gold);
    tip.rotation.x = Math.PI * 0.5;
    tip.position.z = 0.96;
    spearGroup.add(shaft, collar, tip);
    spearGroup.position.set(0, -0.36, 0.14);
    armR.add(spearGroup);
  }

  return {
    root,
    hips,
    torso,
    head,
    armL,
    armR,
    legL,
    legR,
    shawlTail,
    spearGroup,
    resonatorOrb,
  };
}

export function updateCharacterRigAnimation(rig: CharacterRig, anim: CharacterAnimInput): void {
  const spdNorm = Math.min(1, anim.speed / Math.max(0.1, anim.maxSpeed));
  const stridePhase = anim.time * (5.5 + spdNorm * 7.5);

  if (anim.inWater) {
    rig.hips.rotation.x = 0.85;
    rig.hips.position.y = 0.55 + Math.sin(anim.time * 3.5) * 0.06;
    rig.legL.rotation.x = Math.sin(anim.time * 7) * 0.48;
    rig.legR.rotation.x = -Math.sin(anim.time * 7) * 0.48;
    rig.armL.rotation.x = -1.2 + Math.cos(anim.time * 5.2) * 0.6;
    rig.armR.rotation.x = -1.2 - Math.cos(anim.time * 5.2) * 0.6;
  } else if (!anim.onGround) {
    rig.hips.rotation.x = 0.14;
    rig.hips.position.y = 0.78;
    rig.legL.rotation.x = 0.35;
    rig.legR.rotation.x = -0.45;
    rig.armL.rotation.x = -0.6;
    rig.armR.rotation.x = 0.25;
  } else {
    rig.hips.rotation.x = spdNorm * 0.14;
    rig.hips.position.y = 0.78 + Math.abs(Math.sin(stridePhase)) * spdNorm * 0.07;
    rig.legL.rotation.x = Math.sin(stridePhase) * spdNorm * 0.68;
    rig.legR.rotation.x = -Math.sin(stridePhase) * spdNorm * 0.68;
    rig.armL.rotation.x = -Math.sin(stridePhase) * spdNorm * 0.55;
    rig.armR.rotation.x = Math.sin(stridePhase) * spdNorm * 0.45;
  }

  // Spear & Guard Rig Articulation
  if (rig.spearGroup) {
    if (anim.attackPhase === 'windup') {
      rig.armR.rotation.x = -1.25;
      rig.torso.rotation.y = -0.35;
    } else if (anim.attackPhase === 'active') {
      rig.armR.rotation.x = -1.55;
      rig.torso.rotation.y = anim.attackHeavy ? 0.65 : 0.42;
      rig.spearGroup.position.z = anim.attackHeavy ? 0.52 : 0.38;
    } else if (anim.attackPhase === 'recover') {
      rig.armR.rotation.x = -0.7;
      rig.torso.rotation.y = 0.15;
      rig.spearGroup.position.z = 0.22;
    } else if (anim.guarding) {
      rig.armR.rotation.x = -1.1;
      rig.armR.rotation.z = -0.5;
      rig.armL.rotation.x = -0.9;
      rig.torso.rotation.y = -0.25;
    } else {
      rig.armR.rotation.z = 0;
      rig.torso.rotation.y = anim.talking ? Math.sin(anim.time * 3.2) * 0.08 : 0;
      rig.spearGroup.position.z = 0.14;
    }
  }

  // Secondary cloth motion
  rig.shawlTail.rotation.x = 0.22 + spdNorm * 0.55 + Math.sin(anim.time * 6) * (0.06 + spdNorm * 0.14);

  if (rig.resonatorOrb) {
    rig.resonatorOrb.rotation.y += 0.03;
    rig.resonatorOrb.scale.setScalar(anim.resonating ? 1.45 : 1.0);
  }
}

export interface WandererRig {
  root: THREE.Group;
  segments: THREE.Group[];
}

/** Builds The Wanderer: colossal articulated ocean leviathan with glowing lateral markings. */
export function buildWandererRig(mats: MaterialBank): WandererRig {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0f2f42, roughness: 0.45, metalness: 0.15 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0x2a667a, roughness: 0.55 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x7df2fa,
    emissive: 0x3ce0ee,
    emissiveIntensity: 1.2,
  });

  const segments: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Group();
    const scale = 1 - i * 0.14;
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.6 * scale, 1.3 * scale, 2.2 * scale), bodyMat);
    const belly = new THREE.Mesh(new THREE.BoxGeometry(2.3 * scale, 0.35 * scale, 2.0 * scale), bellyMat);
    belly.position.y = -0.55 * scale;
    seg.add(body, belly);

    if (i === 1) {
      // Sweeping manta pectoral fins
      const finL = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.18, 4.6), bodyMat);
      finL.position.set(0, -0.1, -2.5);
      const finR = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.18, 4.6), bodyMat);
      finR.position.set(0, -0.1, 2.5);
      seg.add(finL, finR);
    }

    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 2.28 * scale), glowMat);
    mark.position.y = 0.12;
    seg.add(mark);

    seg.position.x = -i * 2.15;
    root.add(seg);
    segments.push(seg);
  }
  void mats;
  return { root, segments };
}

/** Builds a wooden wooden boat / floating ferry hull with lantern & sail mast. */
export function buildBoatMesh(mats: MaterialBank): THREE.Group {
  const boat = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.72, 1.95), mats.teak);
  hull.position.y = 0.1;
  hull.castShadow = true;
  hull.receiveShadow = true;
  boat.add(hull);

  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.4, 4), mats.teak);
  bow.rotation.z = -Math.PI * 0.5;
  bow.rotation.x = Math.PI * 0.25;
  bow.position.set(2.65, 0.18, 0);
  bow.castShadow = true;
  boat.add(bow);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.12, 1.65), mats.stone);
  deck.position.y = 0.48;
  deck.receiveShadow = true;
  boat.add(deck);

  // Woven awning canopy
  const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.35, 6), mats.teak);
  postL.position.set(-0.9, 1.15, -0.68);
  const postR = postL.clone();
  postR.position.z = 0.68;
  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 1.6), mats.clothSaffron);
  awning.position.set(-0.9, 1.82, 0);
  awning.castShadow = true;
  boat.add(postL, postR, awning);

  // Bow brass lantern
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 6), mats.bronze);
  pole.position.set(2.15, 0.95, 0);
  const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), mats.lanternGlow);
  lamp.position.set(2.2, 1.45, 0);
  boat.add(pole, lamp);

  return boat;
}
