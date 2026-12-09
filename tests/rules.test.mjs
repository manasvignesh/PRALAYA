import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canAffordCost,
  createDefaultSave,
  getDifficultyModifiers,
  getNextRealityState,
  getTideState,
  hydrateSaveData,
  isEndingBEligible,
  parseAndVerifyEnvelope,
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
