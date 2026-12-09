import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canAffordCost,
  createDefaultSave,
  evaluateParryWindow,
  getBestWeaponTier,
  getDifficultyModifiers,
  getNextRealityState,
  getTideState,
  hydrateSaveData,
  isEndingBEligible,
  parseAndVerifyEnvelope,
  pointToSegmentDistance,
  serializeWithChecksum,
  validateResonanceShift,
} from './.compiled/gameRules.mjs';
import {
  CRAFT_RECIPES,
  HINT_LADDER,
  JOURNAL_ENTRIES,
  REGIONS,
  SIDE_QUESTS,
  WORLD_CHART_ORDER,
} from './.compiled/regionsData.mjs';
import { VOYAGES } from './.compiled/voyageData.mjs';
import {
  WEAPON_SPECS,
  computeAttachedWeaponPose,
  createCombatMotionState,
  getActiveWeaponSegment,
} from './.compiled/weapons.mjs';
import { isAttackBlockedByArmor, stepCreatureBehavior } from './.compiled/encounters.mjs';
import { VoiceManager } from './.compiled/voiceSystem.mjs';
import {
  BUNDLED_VOICE_FILES,
  TEXT_VOICE_FILE,
  VOICE_SCRIPT,
  lookupVoiceFileByText,
} from './.compiled/voiceScript.mjs';
import { CinematicDirector } from './.compiled/cinematics.mjs';
import { createGroveLockupHtml, createGroveTreeSvg } from './.compiled/branding.mjs';
import {
  createResonanceWorldState,
  evaluateCausalWorld,
  isMechanismBound,
  toggleMemoryBind,
  tryShiftWorldReality,
} from './.compiled/engine3d_resonanceSystem.mjs';
import { OCEAN_WAYPOINTS, WORLD_CHAPTERS } from './.compiled/engine3d_worldChapters.mjs';

test('Tide cycle progresses deterministically through all four phases', () => {
  assert.equal(getTideState(0, 12).phase, 'low');
  assert.equal(getTideState(22, 12).phase, 'rising');
  assert.equal(getTideState(42, 12).phase, 'high');
  assert.equal(getTideState(62, 12).phase, 'ebbing');
  assert.ok(getTideState(40, 12).waterOffsetY < getTideState(0, 12).waterOffsetY); // High tide has smaller Y
});

test('Resonance state cycles A<->B and A->B->C->A', () => {
  assert.equal(getNextRealityState('A', false), 'B');
  assert.equal(getNextRealityState('B', false), 'A');
  assert.equal(getNextRealityState('A', true), 'B');
  assert.equal(getNextRealityState('B', true), 'C');
  assert.equal(getNextRealityState('C', true), 'A');
});

test('Transactional resonance validation blocks overlaps and low charge', () => {
  const platforms = [
    { x: 100, y: 200, w: 100, h: 100, states: ['B'] },
    { x: 300, y: 260, w: 100, h: 20, states: ['B'] },
  ];

  // Deep inside solid wall -> blocked
  const blocked = validateResonanceShift(150, 280, 'B', platforms, 100, 20);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.reason, 'blocked');

  // Near top edge of incoming ledge (<= 36px) -> safely snaps onto top
  const stepped = validateResonanceShift(350, 278, 'B', platforms, 100, 20);
  assert.equal(stepped.allowed, true);
  assert.equal(stepped.adjustedY, 260);

  // Insufficient resonance charge -> blocked
  const noCharge = validateResonanceShift(350, 250, 'B', platforms, 10, 20);
  assert.equal(noCharge.allowed, false);
  assert.equal(noCharge.reason, 'no_charge');
});

test('Save serialization detects corruption and hydrates safely', () => {
  const save = createDefaultSave(2);
  save.rescuedSurvivors.push('Vetravati Artisans');
  save.sanctuaryRestored = true;

  const encoded = serializeWithChecksum(save);
  const decoded = parseAndVerifyEnvelope(encoded, 2);
  assert.ok(decoded);
  assert.equal(decoded.slotId, 2);
  assert.equal(decoded.sanctuaryRestored, true);
  assert.ok(decoded.rescuedSurvivors.includes('Vetravati Artisans'));

  // Corrupt payload should fail checksum verification
  const tampered = encoded.replace('Vetravati Artisans', 'Tampered Survivor');
  assert.equal(parseAndVerifyEnvelope(tampered, 2), null);

  // Legacy hydration clamps invalid values
  const hydrated = hydrateSaveData({ boatLevel: -5, materials: { timber: -3 } }, 3);
  assert.equal(hydrated.slotId, 3);
  assert.equal(hydrated.boatLevel, 1);
  assert.equal(hydrated.materials.timber, 0);
});

test('Crafting & Ending B eligibility rules behave accurately', () => {
  assert.equal(isEndingBEligible({ sanctuaryRestored: false }), false);
  assert.equal(isEndingBEligible({ sanctuaryRestored: true }), true);

  const mats = { timber: 3, fibre: 2, metal: 1, resin: 1 };
  assert.equal(canAffordCost(mats, CRAFT_RECIPES[0].cost), true);
  assert.equal(canAffordCost(mats, CRAFT_RECIPES[1].cost), false);
});

test('Difficulty modifiers scale health, damage, and timing windows', () => {
  const story = getDifficultyModifiers('story', true);
  const adv = getDifficultyModifiers('adventure', false);
  const chal = getDifficultyModifiers('challenge', false);
  assert.ok(story.maxHp > adv.maxHp && adv.maxHp > chal.maxHp);
  assert.ok(story.damageMultiplier < adv.damageMultiplier && adv.damageMultiplier < chal.damageMultiplier);
  assert.ok(story.coyoteSeconds > adv.coyoteSeconds);
});

test('All regions, boat docks, hints, and quests pass structural integrity checks', () => {
  assert.equal(WORLD_CHART_ORDER.length, 7);
  assert.ok(JOURNAL_ENTRIES.length >= 9);
  assert.equal(SIDE_QUESTS.length, 3);
  assert.ok(HINT_LADDER.vetravati_opening);

  for (const id of WORLD_CHART_ORDER) {
    const r = REGIONS[id];
    assert.ok(r, `Missing region ${id}`);
    assert.ok(HINT_LADDER[id], `Missing hint ladder for ${id}`);
    // Verify boatDockX does not overlap any solid surface at boat Y
    const overlapping = r.platforms.some(
      (p) => !p.oneWay && r.boatDockX >= p.x && r.boatDockX <= p.x + p.w && r.waterY >= p.y && r.waterY <= p.y + p.h
    );
    assert.equal(overlapping, false, `Boat dock in ${id} overlaps solid platform`);
  }
});

test('Legacy save hydration migrates cleanly to schema v4 overhaul fields', () => {
  const migrated = hydrateSaveData({
    schemaVersion: 2,
    equipment: ['rope_spool', 'short_spear', 'tethered_spear'],
    completedRegions: ['drowned_capital'],
  });
  assert.equal(migrated.schemaVersion, 4);
  assert.equal(migrated.activeWeapon, 'tethered');
  assert.deepEqual(migrated.completedVoyages, []);
  assert.deepEqual(migrated.collectedVoyageRewards, []);
  assert.equal(migrated.settings.voiceLanguage, 'en');
  assert.equal(migrated.settings.voiceVolume, 0.85);
});

test('Physical spear rig attaches cleanly across movement states and segment collision', () => {
  const combat = createCombatMotionState();
  const climbPose = computeAttachedWeaponPose(200, 260, 1, 'climb', 0, 0, combat);
  assert.equal(climbPose.sheathed, true);

  combat.phase = 'active';
  combat.attackKind = 'thrust';
  const activePose = computeAttachedWeaponPose(200, 260, 1, 'ground', 0, 0, combat);
  const seg = getActiveWeaponSegment(activePose, WEAPON_SPECS.boatwright);
  assert.ok(seg.bx > seg.ax);
  assert.ok(pointToSegmentDistance(seg.bx - 2, seg.by, seg.ax, seg.ay, seg.bx, seg.by) < 3);
  assert.ok(pointToSegmentDistance(200, 100, seg.ax, seg.ay, seg.bx, seg.by) > 50);

  assert.equal(evaluateParryWindow(0.12, false), 'parry');
  assert.equal(evaluateParryWindow(0.28, false), 'block');
  assert.equal(evaluateParryWindow(0.28, true), 'parry');
  assert.equal(getBestWeaponTier(['short_spear', 'resonant_spearhead']), 'resonant');
});

test('Authored ocean voyages 1-6 define distinct routes, obstacles, docks, and non-overlapping boundaries', () => {
  const keys = ['drowned_capital', 'canopy_sea', 'sunken_observatory', 'salt_kingdom', 'abyssal_archive', 'last_shore'];
  for (const id of keys) {
    const v = VOYAGES[id];
    assert.ok(v, `Missing voyage ${id}`);
    assert.ok(v.worldWidth >= 2800, `${id} voyage too short: ${v.worldWidth}`);
    assert.ok(v.arrivalX < v.worldWidth);
    assert.ok(v.docks.length + v.discoveries.length >= 2);
  }
  assert.equal(VOYAGES.salt_kingdom.allowResonance, true);
  assert.ok(VOYAGES.sunken_observatory.waveCrests.length >= 2);
});

test('Distinct enemy AI behaviors respond to flares, Resonance anchors, currents, and frontal armor', () => {
  const stalker = {
    def: { id: 's1', kind: 'reef_stalker', x: 500, y: 300, patrolMinX: 300, patrolMaxX: 700, hp: 3 },
    x: 500,
    y: 300,
    vx: 0,
    vy: 0,
    hp: 3,
    maxHp: 3,
    alive: true,
    stunTimer: 0,
    attackTimer: 1,
    telegraphTimer: 0,
    recoveryTimer: 0,
    exposedTimer: 0,
    retreatTimer: 0,
    phase: 0,
  };
  stepCreatureBehavior(stalker, {
    dt: 0.05,
    px: 460,
    py: 318,
    playerMode: 'swim',
    lanternFlaring: true,
    flareRadius: 120,
    realityState: 'A',
    anchors: [],
    currents: [],
    telegraphBonusSeconds: 0,
  });
  assert.ok(stalker.retreatTimer > 2);

  const echoEater = {
    def: { id: 'e1', kind: 'echo_eater', x: 500, y: 240, patrolMinX: 300, patrolMaxX: 700, hp: 3 },
    x: 500,
    y: 240,
    vx: 0,
    vy: 0,
    hp: 3,
    maxHp: 3,
    alive: true,
    stunTimer: 0,
    attackTimer: 1,
    telegraphTimer: 0,
    recoveryTimer: 0,
    exposedTimer: 0,
    retreatTimer: 0,
    phase: 0,
  };
  stepCreatureBehavior(echoEater, {
    dt: 0.1,
    px: 320,
    py: 260,
    playerMode: 'ground',
    lanternFlaring: false,
    flareRadius: 120,
    realityState: 'B',
    anchors: [{ x: 640, y: 260 }],
    currents: [],
    telegraphBonusSeconds: 0,
  });
  assert.ok(echoEater.x > 500, 'Echo Eater should shift toward active State B anchor');

  const sentinel = {
    def: { id: 'sh1', kind: 'shell_sentinel', x: 500, y: 260, patrolMinX: 400, patrolMaxX: 600, hp: 4 },
    x: 500,
    y: 260,
    vx: -40,
    vy: 0,
    hp: 4,
    maxHp: 4,
    alive: true,
    stunTimer: 0,
    attackTimer: 1,
    telegraphTimer: 0,
    recoveryTimer: 0,
    exposedTimer: 0,
    retreatTimer: 0,
    phase: 0,
  };
  assert.equal(isAttackBlockedByArmor(sentinel, 1, false, false, 'A'), true);
  assert.equal(isAttackBlockedByArmor(sentinel, -1, false, false, 'A'), false);
  sentinel.exposedTimer = 1.0;
  assert.equal(isAttackBlockedByArmor(sentinel, 1, false, false, 'A'), false);
});

test('VoiceManager handles ducking, language URLs, non-repeat lines, and safe fallback', () => {
  let ducked = false;
  const vm = new VoiceManager(createDefaultSave(1).settings, {
    onMusicDuck: (d) => {
      ducked = d;
    },
  });
  assert.ok(Object.keys(VOICE_SCRIPT).length >= 26);
  assert.equal(BUNDLED_VOICE_FILES.size, 103);
  assert.equal(Object.keys(TEXT_VOICE_FILE).length, 103);
  assert.equal(
    lookupVoiceFileByText('Let us chart a course east to The Canopy Sea!'),
    'vo_regionsdata_drowned_capital_dc_survey_node_1.mp3'
  );
  const line = { id: 'vo_op_devaki_welcome', speaker: 'Devaki', text: 'Test', allowRepeat: false };
  assert.equal(vm.getAssetUrl(line, 'en'), 'assets/voice/en/vo_op_devaki_welcome.mp3');
  assert.equal(
    vm.getAssetUrl({ id: 'unregistered_walk_beat', speaker: 'Ila', text: 'Let us chart a course east to The Canopy Sea!' }, 'en'),
    'assets/voice/en/vo_regionsdata_drowned_capital_dc_survey_node_1.mp3'
  );
  assert.equal(vm.getAssetUrl(line, 'te'), 'assets/voice/te/vo_op_devaki_welcome.mp3');
  vm.playLine(line);
  assert.equal(ducked, true);
  assert.equal(vm.hasPlayed('vo_op_devaki_welcome'), true);
  assert.equal(vm.playLine(line), false);
  vm.stop();
  assert.equal(ducked, false);
});

test('CinematicDirector sequences beats, supports skipping, and cleans up letterbox', () => {
  let letterbox = false;
  let completed = false;
  const dir = new CinematicDirector({
    onShowLetterbox: (v) => {
      letterbox = v;
    },
  });
  dir.start(
    {
      id: 'test_seq',
      skippable: true,
      lockPlayerInput: true,
      beats: [
        { durationSec: 2, letterbox: true },
        { durationSec: 1, letterbox: false },
      ],
    },
    () => {
      completed = true;
    }
  );
  assert.equal(dir.isRunning(), true);
  assert.equal(letterbox, true);
  assert.equal(dir.skip(), true);
  assert.equal(completed, true);
  assert.equal(letterbox, false);
});

test('Grove Games vector branding renders animated tree SVG and all five placement lockups cleanly', () => {
  const animSvg = createGroveTreeSvg('gg-tree-svg', true);
  assert.ok(animSvg.includes('gg-tree-animated'));
  assert.ok(animSvg.includes('--leaf-i:6'));
  for (const variant of ['splash', 'title', 'pause', 'credits', 'ending']) {
    const html = createGroveLockupHtml(variant);
    assert.ok(html.includes('GROVE'), `Missing GROVE in ${variant}`);
    assert.ok(html.includes('GAMES'), `Missing GAMES in ${variant}`);
    assert.ok(html.includes('<svg'), `Missing tree emblem SVG in ${variant}`);
  }
});

test('3D Memory Binding persists mechanisms across reality shifts and drives causal outcomes', () => {
  const world = createResonanceWorldState(true, 1);
  const wheel = {
    id: 'observatory_waterwheel',
    name: 'Remembered Aqueduct Wheel',
    description: 'Drives Meridian rings',
    kind: 'waterwheel',
    originState: 'B',
    x: -6,
    y: 1.8,
    z: -6,
    w: 1.6,
    h: 2.0,
    d: 1.6,
    operated: true,
    affectsWaterY: -0.05,
    unlocksTargetId: 'meridian_sentinel_shield',
    echoRisk: 0.55,
  };

  // Cannot bind State B mechanism while still standing in State A
  const tooEarly = toggleMemoryBind(world, wheel, [wheel], 1.2);
  assert.equal(tooEarly.ok, false);

  // Shift cleanly to State B on open floor, then Bind
  const shiftedB = tryShiftWorldReality(world, 'B', [], { x: -6, y: 1.8, z: -6 });
  assert.equal(shiftedB.ok, true);

  const bound = toggleMemoryBind(world, wheel, [wheel], 1.5);
  assert.equal(bound.ok, true);
  assert.equal(bound.bound, true);
  assert.equal(isMechanismBound('observatory_waterwheel', world), true);

  // Shift back to State A; bound mechanism keeps water drained, target unlocked, and emits Echo pull
  const shiftedA = tryShiftWorldReality(world, 'A', [], { x: -6, y: 1.8, z: -6 });
  assert.equal(shiftedA.ok, true);
  const causal = evaluateCausalWorld(world, [wheel], 0.3);
  assert.equal(causal.effectiveWaterY, -0.05);
  assert.ok(causal.unlockedTargets.includes('meridian_sentinel_shield'));
  assert.deepEqual(causal.activeEchoPullPos, { x: -6, y: 1.8, z: -6 });
});

test('3D tryShiftWorldReality blocks materializing solid walls around Ila', () => {
  const world = createResonanceWorldState(false, 1);
  const solids = [{ id: 'wall_b', x: 0, y: 1.0, z: 0, w: 4, h: 3, d: 4, states: ['B'] }];
  const blocked = tryShiftWorldReality(world, 'B', solids, { x: 0.2, y: 0.5, z: -0.2 });
  assert.equal(blocked.ok, false);
  assert.equal(world.currentState, 'A');
});

test('All 8 3D campaign regions and ocean harbour waypoints are cleanly authored', () => {
  const expectedIds = [
    'vetravati_opening',
    'refuge',
    'drowned_capital',
    'canopy_sea',
    'sunken_observatory',
    'salt_kingdom',
    'abyssal_archive',
    'last_shore',
  ];
  for (const id of expectedIds) {
    assert.ok(WORLD_CHAPTERS[id], `Missing 3D chapter ${id}`);
    assert.ok(WORLD_CHAPTERS[id].solids.length >= 3, `Sparse 3D solids in ${id}`);
  }
  assert.equal(OCEAN_WAYPOINTS.length, 7);
});
