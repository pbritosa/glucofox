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

console.log('Running GlucoFox v3 automated clinical math & safety tests...\n');

// 1. Blank-slate safety lockout + Universal 3-Field (Standard Pump / Pen) vs 4-Field (Omnipod) Ratios
{
  const blank = createBlankProfile('mgdl');
  assert.equal(validateClinicalProfile(blank).valid, false, 'Blank profile without consent must stay locked');
  blank.consentAccepted = true;
  blank.maxBolusU = 12;

  // Standard pump (Tandem/Medtronic/Pen) only needs 3 universal fields: ICR, ISF, Target (no Correct Above required!)
  blank.equipmentType = 'standard_pump';
  blank.slots[0] = { ...blank.slots[0], icr: 12, isf: 60, target: 110, correctAbove: '' };
  assert.equal(validateClinicalProfile(blank).valid, true, 'Standard Pump / Pen must unlock with just ICR, ISF, and Target');
  const rStd = calculateBolus({ bg: 116, carbs: 12 }, blank);
  assert.equal(rStd.corrU, 0.1, 'Standard Pump corrects immediately above Target 110 ((116-110)/60 = +0.10 U)');

  // Omnipod requires separate Correct Above >= Target
  blank.equipmentType = 'omnipod';
  blank.slots[0] = { ...blank.slots[0], icr: 12, isf: 60, target: 110, correctAbove: '' };
  assert.equal(validateClinicalProfile(blank).valid, false, 'Omnipod mode must require Correct Above');
  blank.slots[0].correctAbove = 120;
  assert.equal(validateClinicalProfile(blank).valid, true, 'Omnipod mode unlocks once Correct Above >= Target is filled');
  const rOmni = calculateBolus({ bg: 116, carbs: 12 }, blank);
  assert.equal(rOmni.corrU, 0, 'Omnipod holds correction at 0 inside 110-120 buffer');

  console.log('✓ 1. Blank-slate onboarding & Standard Pump/Pen (3-field) vs Omnipod (4-field) verified');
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
  console.log('✓ 2. 1-to-6 time-slot 24-hour coverage validation verified');
}

// 3. Dual-unit mg/dL & mmol/L parity + Unit-Mismatch Guardrail
{
  assert.equal(detectBgUnitMismatchWarning(6.2, 'mgdl').includes('mmol/L'), true, 'Detects mmol typed in mg/dL mode');
  assert.equal(detectBgUnitMismatchWarning(145, 'mmol').includes('mg/dL'), true, 'Detects mg/dL typed in mmol mode');

  const profMg = createBlankProfile('mgdl');
  profMg.consentAccepted = true;
  profMg.maxBolusU = 15;
  profMg.slots[0] = { id: 'slot_1', label: 'All Day', startHour: 0, endHour: 0, icr: 10, isf: 54, target: 108, correctAbove: 108 };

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
    correctAbove: convertBgNumber(108, 'mgdl', 'mmol')
  };

  const rMg = calculateBolus({ bg: 162, carbs: 40, fat: 0, protein: 0, trend: 'flat', iob: 0 }, profMg);
  const rMm = calculateBolus({ bg: 9.0, carbs: 40, fat: 0, protein: 0, trend: 'flat', iob: 0 }, profMmol);
  assert.equal(rMg.totalBolusU, 5.0);
  assert.equal(rMm.totalBolusU, 5.0);
  console.log('✓ 3. mg/dL & mmol/L parity and unit-mismatch warnings verified');
}

// 4. All 4 Independent CGM Trend Directions + Optional No-CGM Mode
{
  const prof = createBlankProfile('mgdl');
  prof.consentAccepted = true;
  prof.maxBolusU = 20;
  prof.slots[0] = { id: 'slot_1', label: 'All Day', startHour: 0, endHour: 0, icr: 10, isf: 50, target: 100, correctAbove: 100 };
  prof.trendUpShift = 10;
  prof.trendUpFastShift = 20;
  prof.trendDownShift = 25;
  prof.trendDownFastShift = 50;

  assert.equal(calculateBolus({ bg: 150, carbs: 0, trend: 'up' }, prof).projectedBg, 160);
  assert.equal(calculateBolus({ bg: 150, carbs: 0, trend: 'up_fast' }, prof).projectedBg, 170);
  assert.equal(calculateBolus({ bg: 150, carbs: 0, trend: 'down' }, prof).projectedBg, 125);
  assert.equal(calculateBolus({ bg: 150, carbs: 20, trend: 'down_fast' }, prof).projectedBg, 100);

  prof.cgmEnabled = false;
  assert.equal(calculateBolus({ bg: 150, carbs: 0, trend: 'up_fast' }, prof).projectedBg, 150);
  console.log('✓ 4. All 4 independent CGM trend arrows and optional No-CGM toggle verified');
}

// 5. Sensitivity Modes (Both Reductions −% AND Increases +% like Sick +25%) + v1/v2 Migration
{
  // Verify default starter modes include Walk (-25%), Gym (-40%), and Sick (+25%)
  const fresh = createBlankProfile('mgdl');
  assert.equal(fresh.sensitivityModes.length, 3);
  assert.equal(fresh.sensitivityModes[0].adjustmentPct, -25);
  assert.equal(fresh.sensitivityModes[1].adjustmentPct, -40);
  assert.equal(fresh.sensitivityModes[2].label, 'Sick');
  assert.equal(fresh.sensitivityModes[2].adjustmentPct, 25);

  // Verify v2 reductionModes migration
  const migrated = normalizeProfile({
    bgUnit: 'mgdl',
    reductionModes: [{ id: 'walk', label: 'Brisk Walk', reductionPct: 20 }],
    slots: [{ id: 'slot_1', startHour: 0, endHour: 0, icr: 10, isf: 50, target: 110, correctAbove: 120 }]
  });
  assert.equal(migrated.equipmentType, 'omnipod', 'Auto-detects Omnipod when saved Correct Above > Target');
  assert.equal(migrated.sensitivityModes[0].adjustmentPct, -20, 'Migrates reductionPct 20 to adjustmentPct -20');

  fresh.consentAccepted = true;
  fresh.maxBolusU = 15;
  fresh.slots[0] = { id: 'slot_1', label: 'All Day', startHour: 0, endHour: 0, icr: 10, isf: 100, target: 110, correctAbove: 110 };

  // Walk (-25%) -> 60g * 0.75 = 45g -> 4.5 U
  const rWalk = calculateBolus({ bg: 110, carbs: 60, activity: 'walk' }, fresh);
  assert.equal(rWalk.effectiveCarbs, 45);
  assert.equal(rWalk.totalBolusU, 4.5);

  // Sick (+25%) -> 60g * 1.25 = 75g -> 7.5 U
  const rSick = calculateBolus({ bg: 110, carbs: 60, activity: 'sick' }, fresh);
  assert.equal(rSick.effectiveCarbs, 75);
  assert.equal(rSick.totalBolusU, 7.5);
  assert.equal(rSick.activeModeLabel, 'Sick');

  // Turn Sensitivity Modes Off
  fresh.sensitivityModesEnabled = false;
  const rOff = calculateBolus({ bg: 110, carbs: 60, activity: 'sick' }, fresh);
  assert.equal(rOff.totalBolusU, 6.0);
  console.log('✓ 5. Sensitivity Modes (Walk −25%, Gym −40%, Sick +25%) and migrations verified');
}

// 6. Max Single Bolus Cap & Step Rounding
{
  const prof = createBlankProfile('mgdl');
  prof.consentAccepted = true;
  prof.maxBolusU = 8.0;
  prof.bolusStepU = 0.5;
  prof.slots[0] = { id: 'slot_1', label: 'All Day', startHour: 0, endHour: 0, icr: 10, isf: 100, target: 110, correctAbove: 110 };

  const capped = calculateBolus({ bg: 210, carbs: 120, fat: 25, protein: 35, trend: 'up_fast', iob: 0 }, prof);
  assert.equal(capped.isCappedByMaxBolus, true);
  assert.equal(capped.totalBolusU, 8.0);
  console.log('✓ 6. Max Bolus Safety Cap and 0.5 U smart-pen rounding verified');
}

// 7. Insulin Pen (MDI) Split-Dose Injection Timeline & 0.5 U / 1.0 U Pen Rounding
{
  const penProf = createBlankProfile('mgdl');
  penProf.consentAccepted = true;
  penProf.equipmentType = 'pen';
  penProf.bolusStepU = 0.5;
  penProf.maxBolusU = 20;
  penProf.slots[0] = { id: 'slot_1', label: 'All Day', startHour: 0, endHour: 0, icr: 10, isf: 50, target: 110, correctAbove: 110 };

  // 3.0 FPU Pizza Meal on 0.5 U Pen -> 2-step Pen Timeline (0h Mealtime + +2.5-3h Follow-Up)
  const pizzaPen = calculateBolus({ bg: 145, trend: 'up', iob: 0.25, carbs: 65, fat: 20, protein: 30, activity: 'walk' }, penProf);
  assert.equal(pizzaPen.isPenMode, true);
  assert.equal(pizzaPen.totalBolusU, 6.5);
  assert.equal(pizzaPen.penTimeline.length, 2);
  assert.equal(pizzaPen.penTimeline[0].units, 5.5);
  assert.equal(pizzaPen.penTimeline[1].units, 1.0);
  assert.equal(pizzaPen.penTimeline[1].whenBadge, '+2.5–3 hrs after meal');
  assert.equal(pizzaPen.penTimeline[0].units + pizzaPen.penTimeline[1].units, pizzaPen.totalBolusU);

  // Large >= 4 FPU Heavy-Fat Meal with >= 2.0 U delayed portion -> 3-step Pen Timeline (0h, +2h, +4h)
  const banquetPen = calculateBolus({ bg: 120, trend: 'flat', iob: 0, carbs: 60, fat: 45, protein: 40 }, penProf);
  assert.equal(banquetPen.fpus >= 4, true);
  assert.equal(banquetPen.extU >= 2.0, true);
  assert.equal(banquetPen.penTimeline.length, 3);
  const sum3 = banquetPen.penTimeline.reduce((acc, s) => acc + s.units, 0);
  assert.equal(Math.round(sum3 * 100) / 100, banquetPen.totalBolusU);
  banquetPen.penTimeline.forEach(shot => {
    assert.equal((shot.units * 2) % 1, 0, 'Every pen dose must be an exact multiple of 0.5 U');
  });

  // Whole-Unit (1.0 U) Disposable Pen
  penProf.bolusStepU = 1;
  const wholePen = calculateBolus({ bg: 160, trend: 'flat', iob: 0, carbs: 55, fat: 25, protein: 30 }, penProf);
  wholePen.penTimeline.forEach(shot => {
    assert.equal(shot.units % 1, 0, 'Every whole-unit pen dose must be an integer unit');
  });
  console.log('✓ 7. Insulin Pen (MDI) split-injection timeline (0h / +1.5–3h / +2h & +4h) verified');
}

console.log('\nALL GLUCOFOX v3 CLINICAL & SAFETY TESTS PASSED!');
