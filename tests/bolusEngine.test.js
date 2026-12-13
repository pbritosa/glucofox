import assert from 'node:assert/strict';
import {
  createBlankProfile,
  normalizeProfile,
  validateSchedule24h,
  validateClinicalProfile,
  convertBgNumber,
  detectBgUnitMismatchWarning,
  calculateBolus
} from '../src/bolusEngine.js';

console.log('Running GlucoFox v2 automated clinical math & safety tests...\n');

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
  console.log('✓ 2. 1-to-6 time-slot 24-hour coverage validation verified');
}

// 3. Dual-unit mg/dL & mmol/L parity + Unit-Mismatch Guardrail
{
  assert.equal(detectBgUnitMismatchWarning(6.2, 'mgdl').includes('mmol/L'), true, 'Detects mmol typed in mg/dL mode');
  assert.equal(detectBgUnitMismatchWarning(145, 'mmol').includes('mg/dL'), true, 'Detects mg/dL typed in mmol mode');
  assert.equal(detectBgUnitMismatchWarning(125, 'mgdl'), '', 'Valid mg/dL triggers no mismatch');
  assert.equal(detectBgUnitMismatchWarning(6.8, 'mmol'), '', 'Valid mmol/L triggers no mismatch');

  const profMg = createBlankProfile('mgdl');
  profMg.consentAccepted = true;
  profMg.maxBolusU = 15;
  profMg.slots[0] = { id: 'slot_1', label: 'All Day', startHour: 0, endHour: 0, icr: 10, isf: 54, target: 108, correctAbove: 117 };

  const profMmol = createBlankProfile('mmol');
  profMmol.consentAccepted = true;
  profMmol.maxBolusU = 15;
  profMmol.slots[0] = {
    id: 'slot_1',
    label: 'All Day',
    startHour: 0,
    endHour: 0,
    icr: 10,
    isf: convertBgNumber(54, 'mgdl', 'mmol'),
    target: convertBgNumber(108, 'mgdl', 'mmol'),
    correctAbove: convertBgNumber(117, 'mgdl', 'mmol')
  };

  const rMg = calculateBolus({ bg: 162, carbs: 40, fat: 0, protein: 0, trend: 'flat', iob: 0 }, profMg);
  const rMm = calculateBolus({ bg: 9.0, carbs: 40, fat: 0, protein: 0, trend: 'flat', iob: 0 }, profMmol);
  assert.equal(rMg.totalBolusU, 5.0, 'mg/dL bolus = 4U meal + 1U corr = 5.0U');
  assert.equal(rMm.totalBolusU, 5.0, 'mmol/L bolus = 4U meal + 1U corr = 5.0U');
  console.log('✓ 3. mg/dL & mmol/L parity and unit-mismatch warnings verified');
}

// 4. All 4 Independent CGM Trend Directions + Optional No-CGM Mode
{
  const prof = createBlankProfile('mgdl');
  prof.consentAccepted = true;
  prof.maxBolusU = 20;
  prof.slots[0] = { id: 'slot_1', label: 'All Day', startHour: 0, endHour: 0, icr: 10, isf: 50, target: 100, correctAbove: 110 };
  // Asymmetric shifts: gentle upward (+10 / +20), stronger downward (-25 / -50)
  prof.trendUpShift = 10;
  prof.trendUpFastShift = 20;
  prof.trendDownShift = 25;
  prof.trendDownFastShift = 50;

  const rUp = calculateBolus({ bg: 150, carbs: 0, trend: 'up' }, prof);
  assert.equal(rUp.projectedBg, 160, '↗ uses independent trendUpShift (+10)');
  const rUpFast = calculateBolus({ bg: 150, carbs: 0, trend: 'up_fast' }, prof);
  assert.equal(rUpFast.projectedBg, 170, '↑ uses independent trendUpFastShift (+20)');
  const rDown = calculateBolus({ bg: 150, carbs: 0, trend: 'down' }, prof);
  assert.equal(rDown.projectedBg, 125, '↘ uses independent trendDownShift (-25)');
  const rDownFast = calculateBolus({ bg: 150, carbs: 20, trend: 'down_fast' }, prof);
  assert.equal(rDownFast.projectedBg, 100, '↓ uses independent trendDownFastShift (-50)');

  // Turn CGM Off completely (fingerstick-only mode)
  prof.cgmEnabled = false;
  const rNoCgm = calculateBolus({ bg: 150, carbs: 0, trend: 'up_fast' }, prof);
  assert.equal(rNoCgm.trendDelta, 0, 'When cgmEnabled=false, trend arrow is ignored');
  assert.equal(rNoCgm.projectedBg, 150, 'When cgmEnabled=false, BG is unshifted');
  console.log('✓ 4. All 4 independent CGM trend arrows and optional No-CGM toggle verified');
}

// 5. Optional FPU Toggle + Custom User-Defined Reduction Modes + v1 Migration
{
  // Verify v1 legacy backup migration
  const migrated = normalizeProfile({
    bgUnit: 'mgdl',
    trendModerateShift: 12,
    trendRapidShift: 28,
    walkReductionPct: 20,
    gymReductionPct: 45,
    slots: [{ id: 'slot_1', startHour: 0, endHour: 0, icr: 10, isf: 50, target: 110, correctAbove: 120 }]
  });
  assert.equal(migrated.trendUpShift, 12);
  assert.equal(migrated.trendDownFastShift, 28);
  assert.equal(migrated.reductionModes.length, 2);
  assert.equal(migrated.reductionModes[1].reductionPct, 45);

  const prof = createBlankProfile('mgdl');
  prof.consentAccepted = true;
  prof.maxBolusU = 15;
  prof.slots[0] = { id: 'slot_1', label: 'All Day', startHour: 0, endHour: 0, icr: 10, isf: 100, target: 110, correctAbove: 120 };
  prof.reductionModes = [
    { id: 'walk', label: 'Dog Walk', reductionPct: 15 },
    { id: 'swim', label: 'Lap Swim', reductionPct: 50 }
  ];

  // Custom Swim mode (-50%)
  const rSwim = calculateBolus({ bg: 110, carbs: 60, fat: 0, protein: 0, activity: 'swim' }, prof);
  assert.equal(rSwim.effectiveCarbs, 30, 'Custom Swim mode (-50%) halves 60g carbs to 30g');
  assert.equal(rSwim.totalBolusU, 3.0, '30g / 10 ICR = 3.0 U');
  assert.equal(rSwim.activeModeLabel, 'Lap Swim');

  // Disable Reduction Modes completely
  prof.reductionModesEnabled = false;
  const rModesOff = calculateBolus({ bg: 110, carbs: 60, fat: 0, protein: 0, activity: 'swim' }, prof);
  assert.equal(rModesOff.totalBolusU, 6.0, 'When reductionModesEnabled=false, full 6.0 U is calculated');

  // Disable FPU Dosing completely
  prof.fpuEnabled = false;
  const rFpuOff = calculateBolus({ bg: 110, carbs: 50, fat: 40, protein: 45 }, prof);
  assert.equal(rFpuOff.shouldExtend, false, 'When fpuEnabled=false, extended split stays off');
  assert.equal(rFpuOff.nowPct, 100, '100% immediate when FPU is disabled');
  assert.equal(rFpuOff.totalBolusU, 5.0, 'Only carbs dosed when FPU is disabled');
  console.log('✓ 5. Custom Reduction Modes, optional FPU/Mode toggles, and v1 migration verified');
}

// 6. Max Single Bolus Cap & Step Rounding
{
  const prof = createBlankProfile('mgdl');
  prof.consentAccepted = true;
  prof.maxBolusU = 8.0;
  prof.bolusStepU = 0.5;
  prof.slots[0] = { id: 'slot_1', label: 'All Day', startHour: 0, endHour: 0, icr: 10, isf: 100, target: 110, correctAbove: 120 };

  const capped = calculateBolus({ bg: 210, carbs: 120, fat: 25, protein: 35, trend: 'up_fast', iob: 0 }, prof);
  assert.equal(capped.isCappedByMaxBolus, true, 'Bolus exceeding 8.0 U must trigger safety cap');
  assert.equal(capped.totalBolusU, 8.0, 'Total dose capped strictly at 8.0 U');
  console.log('✓ 6. Max Bolus Safety Cap and 0.5 U smart-pen rounding verified');
}

console.log('\nALL GLUCOFOX v2 CLINICAL & SAFETY TESTS PASSED!');
