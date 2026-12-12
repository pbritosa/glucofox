import assert from 'node:assert/strict';
import {
  createBlankProfile,
  validateSchedule24h,
  validateClinicalProfile,
  convertBgNumber,
  detectBgUnitMismatchWarning,
  calculateBolus
} from '../src/bolusEngine.js';

console.log('Running GlucoFox automated clinical math & safety tests...\n');

// 1. Blank-slate safety lockout
{
  const blank = createBlankProfile('mgdl');
  assert.equal(validateClinicalProfile(blank).valid, false, 'Blank profile without consent must stay locked');
  blank.consentAccepted = true;
  assert.equal(validateClinicalProfile(blank).valid, false, 'Blank profile without Max Bolus & ratios must stay locked');
  blank.maxBolusU = 12;
  assert.equal(validateClinicalProfile(blank).valid, false, 'Profile with blank ICR/ISF must stay locked');
  blank.slots[0] = { ...blank.slots[0], icr: 12, isf: 60, target: 110, correctAbove: 120 };
  assert.equal(validateClinicalProfile(blank).valid, true, 'Complete 1-slot 24h profile must unlock cleanly');
  console.log('✓ 1. Blank-slate onboarding & Max Bolus requirement verified');
}

// 2. 1-to-6 Slot 24-Hour Schedule Validator
{
  assert.equal(validateSchedule24h([{ startHour: 0, endHour: 0 }]).valid, true, 'Single 24h all-day slot valid');
  assert.equal(validateSchedule24h([{ startHour: 6, endHour: 18 }]).valid, false, 'Partial single slot rejected');
  assert.equal(
    validateSchedule24h([
      { startHour: 6, endHour: 11 },
      { startHour: 11, endHour: 17 },
      { startHour: 17, endHour: 6 }
    ]).valid,
    true,
    'Contiguous 3-slot 24h cycle valid'
  );
  assert.equal(
    validateSchedule24h([
      { startHour: 0, endHour: 4 },
      { startHour: 4, endHour: 8 },
      { startHour: 8, endHour: 12 },
      { startHour: 12, endHour: 16 },
      { startHour: 16, endHour: 20 },
      { startHour: 20, endHour: 0 }
    ]).valid,
    true,
    'Contiguous 6-slot 24h cycle valid'
  );
  assert.equal(
    validateSchedule24h([
      { startHour: 6, endHour: 20 },
      { startHour: 20, endHour: 10 },
      { startHour: 10, endHour: 6 }
    ]).valid,
    false,
    '48h double-wrapped overlapping slots rejected'
  );
  console.log('✓ 2. 1-to-6 time-slot 24-hour coverage validation verified');
}

// 3. Dual-unit (mg/dL vs mmol/L) parity & unit-mismatch guardrail
{
  const mgProfile = {
    ...createBlankProfile('mgdl'),
    consentAccepted: true,
    setupCompleted: true,
    maxBolusU: 15,
    bolusStepU: 0.05,
    slots: [{ id: 'slot_1', label: 'All Day (24h)', startHour: 0, endHour: 0, icr: 10, isf: 90, target: 108, correctAbove: 126 }],
    trendModerateShift: 18,
    trendRapidShift: 36
  };

  const mmolProfile = {
    ...mgProfile,
    bgUnit: 'mmol',
    slots: [{ id: 'slot_1', label: 'All Day (24h)', startHour: 0, endHour: 0, icr: 10, isf: 5.0, target: 6.0, correctAbove: 7.0 }],
    trendModerateShift: 1.0,
    trendRapidShift: 2.0
  };

  const resMg = calculateBolus({ bg: 162, trend: 'up', carbs: 40, fat: 8, protein: 12, slotId: 'slot_1' }, mgProfile);
  const resMmol = calculateBolus({ bg: 9.0, trend: 'up', carbs: 40, fat: 8, protein: 12, slotId: 'slot_1' }, mmolProfile);

  assert.equal(resMg.totalBolusU, resMmol.totalBolusU, 'mg/dL and mmol/L equivalent profiles produce identical bolus');
  assert.equal(resMg.totalBolusU, 4.8, '40g/10 (4.0U) + (180-108)/90 (0.8U) = 4.80U');

  assert.ok(detectBgUnitMismatchWarning(6.2, 'mgdl').length > 0, 'Detects mmol/L entered in mg/dL mode');
  assert.ok(detectBgUnitMismatchWarning(120, 'mmol').length > 0, 'Detects mg/dL entered in mmol/L mode');
  assert.equal(convertBgNumber(108, 'mgdl', 'mmol'), 6.0);
  console.log('✓ 3. mg/dL & mmol/L parity and unit-mismatch warnings verified');
}

// 4. Max Bolus Cap, Step Increments (0.05 / 0.1 / 0.5 U), FPU Extended Split & Activity
{
  const penProfile = {
    ...createBlankProfile('mgdl'),
    consentAccepted: true,
    setupCompleted: true,
    bolusStepU: 0.5,
    maxBolusU: 8,
    fatTriggerG: 15,
    proteinTriggerG: 30,
    heavyFatThresholdG: 35,
    fpuScale: 0.5,
    slots: [{ id: 'slot_1', label: 'All Day (24h)', startHour: 0, endHour: 0, icr: 10, isf: 50, target: 110, correctAbove: 120 }]
  };

  // 34g carbs / 10 = 3.4 U -> 0.5 U pen step floors safely to 3.0 U
  const penRes = calculateBolus({ carbs: 34, fat: 5, protein: 10, slotId: 'slot_1' }, penProfile);
  assert.equal(penRes.totalBolusU, 3.0, '0.5 U pen step floors 3.4 U safely to 3.0 U');

  // Typo 300g carbs -> 30.0 U uncapped -> capped at maxBolusU = 8.0 U!
  const cappedRes = calculateBolus({ carbs: 300, fat: 5, protein: 10, slotId: 'slot_1' }, penProfile);
  assert.equal(cappedRes.isCappedByMaxBolus, true, 'Flags runaway bolus exceeding Max Bolus Cap');
  assert.equal(cappedRes.totalBolusU, 8.0, 'Hard-caps total bolus at configured 8.0 U limit');
  assert.equal(cappedRes.uncappedBolusU, 30.0, 'Preserves uncapped calculation for warning display');

  // Heavy fat FPU meal on 0.05 U pump + Gym (-40%)
  const pumpProfile = { ...penProfile, bolusStepU: 0.05, maxBolusU: 15 };
  const fpuGym = calculateBolus({ carbs: 40, fat: 40, protein: 35, activity: 'gym', slotId: 'slot_1' }, pumpProfile);
  // FP kcal = 360 + 140 = 500 -> 5.0 FPU -> +25g @ 50% -> (40 + 25) * 0.60 = 39g eff -> 3.90 U
  assert.equal(fpuGym.shouldExtend, true);
  assert.equal(fpuGym.effectiveCarbs, 39);
  assert.equal(fpuGym.totalBolusU, 3.9);
  assert.equal(fpuGym.extendHours, 6);
  assert.equal(fpuGym.preBolusNote, '0 min (Bolus at first bite)');
  console.log('✓ 4. Max Bolus Cap, 0.5U/0.05U step rounding, FPU split, and Gym activity verified');
}

console.log('\nALL GLUCOFOX CLINICAL & SAFETY TESTS PASSED!');
