/**
 * GlucoFox Open-Source Bolus Calculation Engine
 * License: GNU AGPLv3 (see LICENSE & DISCLAIMER.md)
 *
 * Implements:
 * - Universal Pump & Pen Ratios (ICR, ISF, Target) + optional Omnipod-specific Correct-Above threshold
 * - Pańkowska / Katie Bartel RD Fat-Protein Unit (FPU) Extended Bolus math (optional toggle)
 * - Bell et al. High-Fat Gastric-Delay upfront carbohydrate split
 * - 30-Minute CGM Trend Arrow Glucose Projection with all 4 non-flat arrows individually configurable & optional CGM toggle
 * - Customizable Sensitivity & Activity Modes supporting both reductions (−%) and increases (+%, e.g. Sick +25%)
 * - 1 to 6 contiguous time-of-day parameter slots validated across 24.0 hours
 * - Configurable dosing step rounding (0.05 U, 0.1 U, 0.5 U)
 * - Mandatory Max Single Bolus Cap & BG unit-mismatch safety guardrails
 */

export const MMOL_CONVERSION = 18;

export const EQUIPMENT_OPTIONS = [
  {
    id: 'standard_pump',
    label: 'Standard Pump',
    sub: 'Tandem, Medtronic, Ypsomed, Loop',
    defaultStepU: 0.05,
    usesSeparateCorrectAbove: false
  },
  {
    id: 'omnipod',
    label: 'Omnipod',
    sub: 'Omnipod 5 / Dash (Correct Above)',
    defaultStepU: 0.05,
    usesSeparateCorrectAbove: true
  },
  {
    id: 'pen',
    label: 'Insulin Pen / MDI',
    sub: 'Smart Pen, Half-Unit (0.5 U) or Whole-Unit (1 U) Pen',
    defaultStepU: 0.5,
    usesSeparateCorrectAbove: false
  }
];

export const TREND_OPTIONS = [
  { id: 'down_fast', arrow: '↓', shortLabel: 'Fast', fullLabel: 'Falling quickly (>2 mg/dL/min · >0.11 mmol/L/min)' },
  { id: 'down', arrow: '↘', shortLabel: 'Down', fullLabel: 'Falling (1–2 mg/dL/min · 0.06–0.11 mmol/L/min)' },
  { id: 'flat', arrow: '→', shortLabel: 'Steady', fullLabel: 'Steady (<1 mg/dL/min · <0.06 mmol/L/min)' },
  { id: 'up', arrow: '↗', shortLabel: 'Up', fullLabel: 'Rising (1–2 mg/dL/min · 0.06–0.11 mmol/L/min)' },
  { id: 'up_fast', arrow: '↑', shortLabel: 'Fast', fullLabel: 'Rising quickly (>2 mg/dL/min · >0.11 mmol/L/min)' }
];

export const BOLUS_STEP_OPTIONS = [
  { value: 0.05, label: '0.05 U (Pump)' },
  { value: 0.1, label: '0.1 U (Micro / Smart Pen)' },
  { value: 0.5, label: '0.5 U (Half-Unit Pen)' },
  { value: 1, label: '1.0 U (Whole-Unit Pen)' }
];

export function formatDoseU(units, stepU = 0.05) {
  const num = Number(units) || 0;
  const s = Number(stepU) || 0.05;
  if (s >= 1) return num.toFixed(0);
  if (s >= 0.1) return num.toFixed(1);
  return num.toFixed(2);
}

export const HALF_HOUR_OPTIONS = Array.from({ length: 48 }, (_, idx) => {
  const val = idx * 0.5;
  return { value: val, label: formatHourFull(val) };
});

export function getUnitConfig(bgUnit = 'mgdl') {
  if (bgUnit === 'mmol') {
    return {
      id: 'mmol',
      label: 'mmol/L',
      isfLabel: 'mmol/L/U',
      decimals: 1,
      lowBg: 3.9,
      cautionBg: 5.3,
      midBg: 6.7,
      minFloorBg: 1.1,
      targetMin: 3.9,
      targetMax: 14.0,
      corrAboveMax: 16.7,
      isfMin: 0.3,
      isfMax: 30.0,
      defaultTrendMod: 0.8,
      defaultTrendRap: 1.7,
      maxTrendShift: 10.0,
      placeholderTarget: '6.0',
      placeholderCorrAbove: '6.7',
      placeholderIsf: '3.0',
      placeholderIcr: '10'
    };
  }
  return {
    id: 'mgdl',
    label: 'mg/dL',
    isfLabel: 'mg/dL/U',
    decimals: 0,
    lowBg: 70,
    cautionBg: 95,
    midBg: 120,
    minFloorBg: 20,
    targetMin: 70,
    targetMax: 250,
    corrAboveMax: 300,
    isfMin: 5,
    isfMax: 500,
    defaultTrendMod: 15,
    defaultTrendRap: 30,
    maxTrendShift: 180,
    placeholderTarget: '110',
    placeholderCorrAbove: '120',
    placeholderIsf: '50',
    placeholderIcr: '10'
  };
}

export function usesSeparateCorrectAbove(settings) {
  return settings?.equipmentType === 'omnipod';
}

export function formatBgNumber(val, bgUnit = 'mgdl') {
  const num = Number(val);
  if (!Number.isFinite(num)) return '';
  return bgUnit === 'mmol' ? (Math.round(num * 10) / 10).toFixed(1) : String(Math.round(num));
}

export function convertBgNumber(val, fromUnit, toUnit) {
  if (fromUnit === toUnit) return val;
  if (val === '' || val === null || val === undefined) return '';
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return '';
  if (num === 0) return 0;
  if (fromUnit === 'mgdl' && toUnit === 'mmol') {
    return Math.round((num / MMOL_CONVERSION) * 10) / 10;
  }
  if (fromUnit === 'mmol' && toUnit === 'mgdl') {
    return Math.round(num * MMOL_CONVERSION);
  }
  return val;
}

export function createDefaultSensitivityModes() {
  return [
    { id: 'walk', label: 'Walk', adjustmentPct: -25 },
    { id: 'gym', label: 'Gym', adjustmentPct: -40 },
    { id: 'sick', label: 'Sick', adjustmentPct: 25 }
  ];
}

export function formatSignedPct(pct) {
  const n = Math.round(Number(pct) || 0);
  if (n > 0) return `+${n}%`;
  if (n < 0) return `−${Math.abs(n)}%`;
  return '0%';
}

/**
 * Blank-slate template for new users — intentionally contains NO pre-filled
 * ICR, ISF, Target, Correct Above, or Max Bolus values.
 */
export function createBlankProfile(bgUnit = 'mgdl') {
  const u = getUnitConfig(bgUnit);
  return {
    schemaVersion: 3,
    consentAccepted: false,
    consentTimestamp: null,
    setupCompleted: false,
    equipmentType: 'standard_pump', // 'standard_pump' | 'omnipod' | 'pen'
    bgUnit,
    bolusStepU: 0.05,
    maxBolusU: '',
    slots: [
      {
        id: 'slot_1',
        label: 'All Day (24h)',
        startHour: 0,
        endHour: 0,
        icr: '',
        isf: '',
        target: '',
        correctAbove: ''
      }
    ],
    // Fat & Protein (FPU) — optional toggle
    fpuEnabled: true,
    fpuScale: 0.50,
    fatTriggerG: 15,
    proteinTriggerG: 30,
    heavyFatThresholdG: 35,
    upfrontCarbFraction: 0.75,

    // CGM Trend Arrows — optional toggle + all 4 directions independent
    cgmEnabled: true,
    trendDownFastShift: u.defaultTrendRap,
    trendDownShift: u.defaultTrendMod,
    trendUpShift: u.defaultTrendMod,
    trendUpFastShift: u.defaultTrendRap,

    // Custom Sensitivity & Activity Modes — optional toggle + signed % presets (-85% to +100%)
    sensitivityModesEnabled: true,
    sensitivityModes: createDefaultSensitivityModes(),

    reverseCorrection: true,
    updatedAt: null
  };
}

/**
 * Normalizes and migrates v1/v2 or partial profiles cleanly to schemaVersion 3.
 */
export function normalizeProfile(raw) {
  const bgUnit = raw?.bgUnit === 'mmol' ? 'mmol' : 'mgdl';
  const base = createBlankProfile(bgUnit);
  if (!raw || typeof raw !== 'object') return base;

  const u = getUnitConfig(bgUnit);
  const legacyMod = Number.isFinite(Number(raw.trendModerateShift)) ? Math.abs(Number(raw.trendModerateShift)) : u.defaultTrendMod;
  const legacyRap = Number.isFinite(Number(raw.trendRapidShift)) ? Math.abs(Number(raw.trendRapidShift)) : u.defaultTrendRap;

  // Detect equipmentType cleanly for v1/v2 profiles
  let equipmentType = base.equipmentType;
  if (EQUIPMENT_OPTIONS.some(e => e.id === raw.equipmentType)) {
    equipmentType = raw.equipmentType;
  } else if (Array.isArray(raw.slots) && raw.slots.some(s => s.target !== '' && s.correctAbove !== '' && Number(s.correctAbove) > Number(s.target))) {
    equipmentType = 'omnipod';
  } else if (Number(raw.bolusStepU) === 0.5) {
    equipmentType = 'pen';
  }

  // Migrate sensitivityModes from v2 reductionModes or v1 walkReductionPct/gymReductionPct
  let sensitivityModes = base.sensitivityModes;
  if (Array.isArray(raw.sensitivityModes)) {
    sensitivityModes = raw.sensitivityModes.slice(0, 8).map((m, idx) => {
      const pct = Number.isFinite(Number(m?.adjustmentPct)) ? Math.round(Number(m.adjustmentPct)) : 0;
      return {
        id: String(m?.id || `mode_${idx + 1}`),
        label: String(m?.label ?? '').slice(0, 24),
        adjustmentPct: Math.min(100, Math.max(-85, pct))
      };
    });
  } else if (Array.isArray(raw.reductionModes)) {
    sensitivityModes = raw.reductionModes.slice(0, 8).map((m, idx) => {
      const red = Number.isFinite(Number(m?.reductionPct)) ? Math.abs(Math.round(Number(m.reductionPct))) : 0;
      return {
        id: String(m?.id || `mode_${idx + 1}`),
        label: String(m?.label ?? '').slice(0, 24),
        adjustmentPct: -Math.min(85, red)
      };
    });
  } else if (raw.walkReductionPct !== undefined || raw.gymReductionPct !== undefined) {
    sensitivityModes = [
      {
        id: 'walk',
        label: 'Walk',
        adjustmentPct: -Math.min(85, Math.max(0, Math.round(Number(raw.walkReductionPct ?? 25))))
      },
      {
        id: 'gym',
        label: 'Gym',
        adjustmentPct: -Math.min(85, Math.max(0, Math.round(Number(raw.gymReductionPct ?? 40))))
      },
      {
        id: 'sick',
        label: 'Sick',
        adjustmentPct: 25
      }
    ];
  }

  const sensitivityModesEnabled =
    raw.sensitivityModesEnabled !== undefined
      ? raw.sensitivityModesEnabled !== false
      : raw.reductionModesEnabled !== false;

  const slots =
    Array.isArray(raw.slots) && raw.slots.length >= 1 && raw.slots.length <= 6
      ? raw.slots.map(s => ({
          ...s,
          correctAbove:
            equipmentType === 'omnipod'
              ? s.correctAbove
              : s.target !== '' && s.target !== undefined
              ? s.target
              : s.correctAbove
        }))
      : base.slots;

  return {
    ...base,
    ...raw,
    schemaVersion: 3,
    equipmentType,
    bgUnit,
    slots,
    fpuEnabled: raw.fpuEnabled !== false,
    cgmEnabled: raw.cgmEnabled !== false,
    trendDownFastShift: Number.isFinite(Number(raw.trendDownFastShift))
      ? Math.abs(Number(raw.trendDownFastShift))
      : legacyRap,
    trendDownShift: Number.isFinite(Number(raw.trendDownShift))
      ? Math.abs(Number(raw.trendDownShift))
      : legacyMod,
    trendUpShift: Number.isFinite(Number(raw.trendUpShift))
      ? Math.abs(Number(raw.trendUpShift))
      : legacyMod,
    trendUpFastShift: Number.isFinite(Number(raw.trendUpFastShift))
      ? Math.abs(Number(raw.trendUpFastShift))
      : legacyRap,
    sensitivityModesEnabled,
    sensitivityModes
  };
}

export function formatHourFull(h) {
  const norm = (((Math.round(Number(h) * 2) / 2) % 24) + 24) % 24;
  const whole = Math.floor(norm);
  const mins = Math.round((norm - whole) * 60);
  const suffix = whole >= 12 ? 'PM' : 'AM';
  const hr12 = whole % 12 === 0 ? 12 : whole % 12;
  const minStr = mins === 0 ? '00' : String(mins).padStart(2, '0');
  return `${hr12}:${minStr} ${suffix}`;
}

export function formatHourCompact(h) {
  const norm = (((Math.round(Number(h) * 2) / 2) % 24) + 24) % 24;
  const whole = Math.floor(norm);
  const mins = Math.round((norm - whole) * 60);
  const suffix = whole >= 12 ? 'p' : 'a';
  const hr12 = whole % 12 === 0 ? 12 : whole % 12;
  return mins === 0 ? `${hr12}${suffix}` : `${hr12}:${String(mins).padStart(2, '0')}${suffix}`;
}

export function formatSlotFullLabel(startHour, endHour, slotCount = 1) {
  const sTick = ((Math.round(Number(startHour) * 2) % 48) + 48) % 48;
  const eTick = ((Math.round(Number(endHour) * 2) % 48) + 48) % 48;
  if (slotCount === 1 && sTick === eTick) return 'All Day (24h)';
  return `${formatHourFull(startHour)} - ${formatHourFull(endHour)}`;
}

export function formatSlotCompactRange(slot, slotCount = 1) {
  const sTick = ((Math.round(Number(slot.startHour) * 2) % 48) + 48) % 48;
  const eTick = ((Math.round(Number(slot.endHour) * 2) % 48) + 48) % 48;
  if (slotCount === 1 && sTick === eTick) return 'All Day (24h)';
  return `${formatHourCompact(slot.startHour)}–${formatHourCompact(slot.endHour)}`;
}

export function getSlotDurationHours(startHour, endHour, slotCount = 1) {
  const sTick = ((Math.round(Number(startHour) * 2) % 48) + 48) % 48;
  const eTick = ((Math.round(Number(endHour) * 2) % 48) + 48) % 48;
  if (slotCount === 1 && sTick === eTick) return 24;
  const diffTicks = (eTick - sTick + 48) % 48;
  return diffTicks / 2;
}

/**
 * Validates that 1 to 6 time slots cover all 24.0 hours with zero gaps or overlaps.
 */
export function validateSchedule24h(slots) {
  if (!Array.isArray(slots) || slots.length < 1 || slots.length > 6) {
    return { valid: false, totalHours: 0, message: 'Between 1 and 6 time slots are required.' };
  }

  if (slots.length === 1) {
    const sTick = ((Math.round(Number(slots[0].startHour) * 2) % 48) + 48) % 48;
    const eTick = ((Math.round(Number(slots[0].endHour) * 2) % 48) + 48) % 48;
    if (sTick !== eTick) {
      const dh = ((eTick - sTick + 48) % 48) / 2;
      return {
        valid: false,
        totalHours: dh,
        message: `Single slot covers ${dh}h / 24h. Match Start and End time for a 24h all-day slot, or tap "+ Time slot" to split the day.`
      };
    }
    return {
      valid: true,
      totalHours: 24,
      durations: [24],
      message: 'All 24 hours covered (Single 24h all-day slot)'
    };
  }

  const ticks = slots.map((s, idx) => {
    const sTick = ((Math.round(Number(s.startHour) * 2) % 48) + 48) % 48;
    const eTick = ((Math.round(Number(s.endHour) * 2) % 48) + 48) % 48;
    const durTicks = (eTick - sTick + 48) % 48;
    return { idx, sTick, eTick, durTicks, durHours: durTicks / 2, startHour: sTick / 2, endHour: eTick / 2 };
  });

  for (const t of ticks) {
    if (t.durTicks === 0) {
      return {
        valid: false,
        totalHours: 0,
        message: `Slot ${t.idx + 1} cannot start and end at the same time (${formatHourFull(t.startHour)}).`
      };
    }
  }

  const totalTicks = ticks.reduce((acc, t) => acc + t.durTicks, 0);
  const totalHours = totalTicks / 2;

  for (let i = 0; i < ticks.length; i++) {
    const curr = ticks[i];
    const next = ticks[(i + 1) % ticks.length];
    if (curr.eTick !== next.sTick) {
      return {
        valid: false,
        totalHours,
        message: `Slot ${i + 1} ends at ${formatHourFull(curr.endHour)}, but Slot ${((i + 1) % ticks.length) + 1} starts at ${formatHourFull(next.startHour)} (${totalHours}h / 24h).`
      };
    }
  }

  if (totalTicks !== 48) {
    return {
      valid: false,
      totalHours,
      message: `Slots total ${totalHours} hours instead of 24 hours — adjust overlapping boundaries so all 24h are covered once.`
    };
  }

  const coverage = new Array(48).fill(0);
  for (const t of ticks) {
    for (let step = 0; step < t.durTicks; step++) {
      coverage[(t.sTick + step) % 48] += 1;
    }
  }
  if (coverage.some(c => c !== 1)) {
    return {
      valid: false,
      totalHours,
      message: 'Schedule has an overlap or uncovered gap across the 24-hour day.'
    };
  }

  const fmtDur = h => (Number.isInteger(h) ? `${h}h` : `${h.toFixed(1)}h`);
  return {
    valid: true,
    totalHours: 24,
    durations: ticks.map(t => t.durHours),
    message: `All 24 hours covered (${ticks.map(t => fmtDur(t.durHours)).join(' + ')})`
  };
}

/**
 * Validates that a user profile has explicitly entered valid clinical parameters
 * and a Max Single Bolus safety cap before unlocking the calculator.
 */
export function validateClinicalProfile(rawSettings) {
  if (!rawSettings || !rawSettings.consentAccepted) {
    return { valid: false, reason: 'Informed-use agreement must be accepted first.' };
  }

  const u = getUnitConfig(rawSettings.bgUnit);
  const maxB = Number(rawSettings.maxBolusU);
  if (rawSettings.maxBolusU === '' || !Number.isFinite(maxB) || maxB < 0.5 || maxB > 60) {
    return { valid: false, reason: 'Enter a valid Max Single Bolus Safety Cap (0.5 – 60 U).' };
  }

  const sched = validateSchedule24h(rawSettings.slots);
  if (!sched.valid) {
    return { valid: false, reason: sched.message };
  }

  const separateCorrAbove = usesSeparateCorrectAbove(rawSettings);

  for (let i = 0; i < rawSettings.slots.length; i++) {
    const s = rawSettings.slots[i];
    const icr = Number(s.icr);
    const isf = Number(s.isf);
    const target = Number(s.target);
    const effectiveCaRaw = separateCorrAbove ? s.correctAbove : s.target;
    const corrAbove = Number(effectiveCaRaw);
    const prefix = rawSettings.slots.length > 1 ? `Slot ${i + 1}: ` : '';

    if (s.icr === '' || !Number.isFinite(icr) || icr < 1 || icr > 250) {
      return { valid: false, reason: `${prefix}Enter a valid Carb Ratio / ICR (1 – 250 g/U).` };
    }
    if (s.isf === '' || !Number.isFinite(isf) || isf < u.isfMin || isf > u.isfMax) {
      return { valid: false, reason: `${prefix}Enter a valid Correction Factor / ISF (${u.isfMin} – ${u.isfMax} ${u.isfLabel}).` };
    }
    if (s.target === '' || !Number.isFinite(target) || target < u.targetMin || target > u.targetMax) {
      return { valid: false, reason: `${prefix}Enter a valid Target Glucose (${u.targetMin} – ${u.targetMax} ${u.label}).` };
    }
    if (separateCorrAbove && (effectiveCaRaw === '' || !Number.isFinite(corrAbove) || corrAbove < target || corrAbove > u.corrAboveMax)) {
      return { valid: false, reason: `${prefix}Correct Above must be >= Target (${target} – ${u.corrAboveMax} ${u.label}).` };
    }
  }

  const modes = Array.isArray(rawSettings.sensitivityModes)
    ? rawSettings.sensitivityModes
    : Array.isArray(rawSettings.reductionModes)
    ? rawSettings.reductionModes
    : [];
  const modesOn =
    rawSettings.sensitivityModesEnabled !== undefined
      ? rawSettings.sensitivityModesEnabled !== false
      : rawSettings.reductionModesEnabled !== false;

  if (modesOn) {
    for (let i = 0; i < modes.length; i++) {
      const m = modes[i];
      const lbl = String(m?.label ?? '').trim();
      const pct = m?.adjustmentPct !== undefined ? Number(m.adjustmentPct) : -Math.abs(Number(m?.reductionPct));
      if (!lbl) {
        return { valid: false, reason: `Sensitivity Mode ${i + 1}: Enter a mode name (or remove the blank mode).` };
      }
      if (!Number.isFinite(pct) || pct < -85 || pct > 100) {
        return { valid: false, reason: `Sensitivity Mode "${lbl}": Enter an adjustment between −85% and +100%.` };
      }
    }
  }

  return { valid: true, reason: 'Profile ready.' };
}

export function detectTimeSlotId(date = new Date(), settings) {
  const slots = Array.isArray(settings?.slots) && settings.slots.length >= 1 ? settings.slots : [];
  if (slots.length === 0) return 'slot_1';
  if (slots.length === 1) return slots[0].id;

  const nowH = date.getHours() + date.getMinutes() / 60;
  for (const s of slots) {
    const start = ((Number(s.startHour) % 24) + 24) % 24;
    const end = ((Number(s.endHour) % 24) + 24) % 24;
    if (start < end) {
      if (nowH >= start && nowH < end) return s.id;
    } else if (start > end) {
      if (nowH >= start || nowH < end) return s.id;
    }
  }
  return slots[0].id;
}

export function floorToStep(units, stepU = 0.05) {
  const safeStep = [0.05, 0.1, 0.5, 1].includes(Number(stepU)) ? Number(stepU) : 0.05;
  const inv = Math.round(1 / safeStep);
  return Math.floor(Math.max(0, units) * inv + 1e-9) / inv;
}

/**
 * Returns the 30-minute projected BG shift for any of the 4 non-flat CGM arrows.
 * If `cgmEnabled` is false, always returns 0.
 */
export function getTrendDelta(trend, settings) {
  if (settings?.cgmEnabled === false) return 0;
  const norm = normalizeProfile(settings);
  if (trend === 'down_fast') return -Math.abs(Number(norm.trendDownFastShift) || 0);
  if (trend === 'down') return -Math.abs(Number(norm.trendDownShift) || 0);
  if (trend === 'up') return Math.abs(Number(norm.trendUpShift) || 0);
  if (trend === 'up_fast') return Math.abs(Number(norm.trendUpFastShift) || 0);
  return 0;
}

function computeCorrectionAtBg(evalBg, slot, iob, reverseCorrection) {
  const target = Number(slot.target);
  const corrAbove = Number(slot.correctAbove);
  const isf = Number(slot.isf);
  const negIob = iob > 0 ? -iob : 0;
  if (evalBg <= 0 || !isf) return negIob;
  if (evalBg > corrAbove) {
    return Math.max(0, (evalBg - target) / isf - iob) || 0;
  }
  if (evalBg < target && reverseCorrection) {
    return (evalBg - target) / isf - iob || 0;
  }
  return negIob;
}

export function detectBgUnitMismatchWarning(bg, bgUnit = 'mgdl') {
  if (!bg || bg <= 0) return '';
  if (bgUnit === 'mgdl' && bg > 0 && bg < 24) {
    return `Entered BG (${bg}) looks like mmol/L, while your profile is set to mg/dL. Verify units before dosing!`;
  }
  if (bgUnit === 'mmol' && bg > 34) {
    return `Entered BG (${bg}) looks like mg/dL, while your profile is set to mmol/L. Verify units before dosing!`;
  }
  return '';
}

export function calculateBolus(inputs, rawSettings) {
  const settings = normalizeProfile(rawSettings);
  const bgUnit = settings.bgUnit;
  const u = getUnitConfig(bgUnit);
  const stepU = [0.05, 0.1, 0.5, 1].includes(Number(settings.bolusStepU)) ? Number(settings.bolusStepU) : 0.05;
  const maxBolusU = Math.max(0, Number(settings.maxBolusU) || 0);
  const separateCorrAbove = usesSeparateCorrectAbove(settings);

  const fpuEnabled = settings.fpuEnabled !== false;
  const cgmEnabled = settings.cgmEnabled !== false;
  const sensitivityModesEnabled = settings.sensitivityModesEnabled !== false;

  const bg = Math.max(0, Number(inputs.bg) || 0);
  const iob = Math.max(0, Number(inputs.iob) || 0);
  const carbs = Math.max(0, Number(inputs.carbs) || 0);
  const fat = fpuEnabled ? Math.max(0, Number(inputs.fat) || 0) : 0;
  const protein = fpuEnabled ? Math.max(0, Number(inputs.protein) || 0) : 0;

  const trend = cgmEnabled && TREND_OPTIONS.some(t => t.id === inputs.trend) ? inputs.trend : 'flat';
  const trendMeta = TREND_OPTIONS.find(t => t.id === trend) || TREND_OPTIONS[2];

  const slots = settings.slots;
  const rawSlot = slots.find(s => s.id === inputs.slotId) || slots[0];
  const slotTarget = Math.max(0, Number(rawSlot.target) || (bgUnit === 'mmol' ? 6.0 : 110));
  const slot = {
    ...rawSlot,
    icr: Math.max(0.5, Number(rawSlot.icr) || 10),
    isf: Math.max(0.1, Number(rawSlot.isf) || (bgUnit === 'mmol' ? 3 : 50)),
    target: slotTarget,
    correctAbove: separateCorrAbove
      ? Math.max(slotTarget, Number(rawSlot.correctAbove) || (bgUnit === 'mmol' ? 6.7 : 120))
      : slotTarget
  };

  // Flexible Sensitivity & Activity Modes (supports negative reductions AND positive increases like Sick +25%)
  const activeModeObj =
    sensitivityModesEnabled && inputs.activity && inputs.activity !== 'none'
      ? settings.sensitivityModes.find(m => m.id === inputs.activity) || null
      : null;
  const activeAdjustmentPct = activeModeObj
    ? Math.min(100, Math.max(-85, Math.round(Number(activeModeObj.adjustmentPct) || 0)))
    : 0;
  const activeModeLabel = activeModeObj ? activeModeObj.label : 'Rest';
  const activityId = activeModeObj ? activeModeObj.id : 'none';
  const actMult = (100 + activeAdjustmentPct) / 100;

  // Pańkowska / Katie Bartel FPU math
  const fatKcal = fat * 9;
  const proteinKcal = protein * 4;
  const fpKcal = fatKcal + proteinKcal;
  const fpus = fpKcal / 100;
  const fullWarsawCarbs = fpus * 10;

  const fatTriggerG = Number.isFinite(Number(settings.fatTriggerG)) ? Number(settings.fatTriggerG) : 15;
  const proteinTriggerG = Number.isFinite(Number(settings.proteinTriggerG)) ? Number(settings.proteinTriggerG) : 30;
  const heavyFatThresholdG = Number.isFinite(Number(settings.heavyFatThresholdG)) ? Number(settings.heavyFatThresholdG) : 35;
  const fpuScale = Number.isFinite(Number(settings.fpuScale)) ? Number(settings.fpuScale) : 0.50;
  const upfrontCarbFraction = Number.isFinite(Number(settings.upfrontCarbFraction)) ? Number(settings.upfrontCarbFraction) : 0.75;
  const reverseCorrection = settings.reverseCorrection !== false;

  const shouldExtend =
    fpuEnabled &&
    fpus >= 0.5 &&
    (fat >= fatTriggerG ||
      protein >= proteinTriggerG ||
      (carbs < 10 && fpus >= 1.5));

  const scaledFpuCarbs = shouldExtend
    ? Math.round(fullWarsawCarbs * fpuScale * 10) / 10
    : 0;

  const adjustedRegularCarbs = Math.round(carbs * actMult * 10) / 10;
  const effectiveCarbs = Math.round((carbs + scaledFpuCarbs) * actMult * 10) / 10;
  const adjustedFpuCarbs = Math.max(0, Math.round((effectiveCarbs - adjustedRegularCarbs) * 10) / 10);
  const rawMealU = effectiveCarbs / slot.icr;
  const regularCarbExactU = adjustedRegularCarbs / slot.icr;
  const fpuExactU = Math.max(0, rawMealU - regularCarbExactU);

  // 30-Minute Projected BG & Correction Math
  const trendDelta = getTrendDelta(trend, settings);
  const hasBgOrTrend = bg > 0 || (cgmEnabled && trend !== 'flat' && trendDelta !== 0);
  const baselineBgForTrend = bg > 0 ? bg : slot.target;
  const rawProj = baselineBgForTrend + trendDelta;
  const projectedBg = hasBgOrTrend
    ? Math.max(u.minFloorBg, bgUnit === 'mmol' ? Math.round(rawProj * 10) / 10 : Math.round(rawProj))
    : 0;

  const baseCorrU = bg > 0 ? computeCorrectionAtBg(bg, slot, iob, reverseCorrection) : (iob > 0 ? -iob : 0);
  const corrU = hasBgOrTrend
    ? computeCorrectionAtBg(projectedBg, slot, iob, reverseCorrection)
    : (iob > 0 ? -iob : 0);
  const trendAdjustmentU = corrU - baseCorrU;

  const unroundedTotalU = Math.max(0, rawMealU + corrU);
  const uncappedBolusU = floorToStep(unroundedTotalU, stepU);
  const isCappedByMaxBolus = maxBolusU > 0 && uncappedBolusU > maxBolusU;
  const totalBolusU = isCappedByMaxBolus ? floorToStep(maxBolusU, stepU) : uncappedBolusU;

  // Split % (5% pump increments) & Immediate / Extended Units
  let nowPct = 100;
  let extPct = 0;
  let nowU = totalBolusU;
  let extU = 0;
  let upfrontCarbs = carbs * actMult;
  let mealNowFraction = 1;
  let desiredNowU = totalBolusU;

  if (shouldExtend && effectiveCarbs > 0 && totalBolusU > 0) {
    upfrontCarbs = (fat >= heavyFatThresholdG ? carbs * upfrontCarbFraction : carbs) * actMult;
    mealNowFraction = Math.min(1, Math.max(0, upfrontCarbs / effectiveCarbs));
    const scaleIfCapped = isCappedByMaxBolus && uncappedBolusU > 0 ? totalBolusU / uncappedBolusU : 1;
    desiredNowU = Math.min(totalBolusU, Math.max(0, (rawMealU * mealNowFraction + corrU) * scaleIfCapped));
    nowPct = Math.min(100, Math.max(0, Math.round((desiredNowU / totalBolusU) * 20) * 5));
    extPct = 100 - nowPct;
    nowU = extPct === 0 ? totalBolusU : floorToStep(totalBolusU * (nowPct / 100), stepU);
    extU = Math.max(0, Math.round((totalBolusU - nowU) * 100) / 100);
  }

  // Katie Bartel Extended Duration Tiers
  let extendHours = 0;
  let durationLabel = '0 hours (Normal)';
  if (shouldExtend && extU > 0) {
    if (fpus < 2) {
      extendHours = 3;
      durationLabel = '3.0 hours';
    } else if (fpus < 3) {
      extendHours = 4;
      durationLabel = '4.0 hours';
    } else if (fpus < 4) {
      extendHours = 5;
      durationLabel = '5.0 hours';
    } else {
      extendHours = 6;
      durationLabel = '6–8 hours';
    }
  }

  // Pre-bolus timing & safety guardrails
  const unitMismatchWarning = detectBgUnitMismatchWarning(bg, bgUnit);
  let preBolusNote = '15 min before eating';
  let statusKind = 'ready'; // 'ready' | 'low' | 'extended' | 'capped'

  if (bg > 0 && bg < u.lowBg) {
    preBolusNote = 'Treat low first (10–15g fast carbs, wait 15m)';
    statusKind = 'low';
  } else if (bg >= u.lowBg && projectedBg > 0 && projectedBg < u.lowBg) {
    preBolusNote = 'Hold pre-bolus · Eat now or wait until steady';
    statusKind = 'low';
  } else if (
    trend === 'down' ||
    trend === 'down_fast' ||
    (projectedBg > 0 && projectedBg < u.cautionBg) ||
    (fpuEnabled && fat >= heavyFatThresholdG) ||
    (carbs > 0 && carbs < 10)
  ) {
    preBolusNote = '0 min (Bolus at first bite)';
    statusKind = shouldExtend && extU > 0 ? 'extended' : 'ready';
  } else if (trend === 'up_fast') {
    preBolusNote = '20 min before eating';
    statusKind = shouldExtend && extU > 0 ? 'extended' : 'ready';
  } else if (trend === 'up') {
    preBolusNote = projectedBg > u.midBg ? '15–20 min before eating' : '10–15 min before eating';
    statusKind = shouldExtend && extU > 0 ? 'extended' : 'ready';
  } else if (bg > 0 && bg <= u.midBg) {
    preBolusNote = '5–10 min before eating';
    statusKind = shouldExtend && extU > 0 ? 'extended' : 'ready';
  } else if (shouldExtend && extU > 0) {
    statusKind = 'extended';
  }

  if (isCappedByMaxBolus && statusKind !== 'low') {
    statusKind = 'capped';
  }

  const trendSafetyNote =
    cgmEnabled && (trend === 'up' || trend === 'up_fast') && trendDelta > 0
      ? 'Skip upward trend arrows within 30 min of low-rescue carbs.'
      : '';

  // Evidence-Based MDI / Insulin Pen Split-Bolus Injection Timeline
  // Grounded in Campbell et al. (Diabetes Care 2016), ISPAD, NHS CUH, & Katie Bartel RD:
  // Rapid-acting pen insulin peaks 60–90 min post-injection, so delayed follow-up injections
  // are timed at +1.5h (1 FPU), +2h (2 FPU), +2.5–3h (3 FPU), or +3h / (+2h & +4h) (4+ FPU).
  const isPenMode = settings.equipmentType === 'pen';
  const isHeavyFatMeal = fpuEnabled && fat >= heavyFatThresholdG;
  const penTimeline = [];

  if (totalBolusU > 0) {
    if (!shouldExtend || extU <= 0) {
      penTimeline.push({
        doseNum: 1,
        kind: 'now',
        whenBadge: 'Mealtime (0h)',
        offsetHoursMin: 0,
        offsetHoursMax: 0,
        timingDetail: preBolusNote,
        units: totalBolusU,
        reason: corrU > 0 ? 'Covers meal carbs + blood sugar correction' : 'Standard single mealtime injection'
      });
    } else {
      if (nowU > 0) {
        penTimeline.push({
          doseNum: 1,
          kind: 'now',
          whenBadge: 'Mealtime (0h)',
          offsetHoursMin: 0,
          offsetHoursMax: 0,
          timingDetail: preBolusNote,
          units: nowU,
          reason: isHeavyFatMeal
            ? `Covers ${Math.round(upfrontCarbFraction * 100)}% of meal carbs${corrU > 0 ? ' + full BG correction' : ''} (high-fat digestion delay)`
            : `Covers regular meal carbs${corrU > 0 ? ' + full BG correction' : ''}`
        });
      }

      // For very large >= 4 FPU (6–8h) meals where the delayed portion is >= 4 pen steps (and >= 2.0 U),
      // split into two gentle follow-up injections at +2h and +4h; otherwise use one follow-up injection.
      const canSplitIntoTwoDelayedShots = fpus >= 4 && extU >= Math.max(2.0, stepU * 4);
      if (canSplitIntoTwoDelayedShots) {
        const d2 = floorToStep(extU / 2, stepU);
        const d3 = Math.max(0, Math.round((extU - d2) * 100) / 100);
        const nextNum = penTimeline.length + 1;
        penTimeline.push({
          doseNum: nextNum,
          kind: 'delayed',
          whenBadge: '+2 hrs after meal',
          offsetHoursMin: 2,
          offsetHoursMax: 2,
          timingDetail: '2 hours after first bite',
          units: d2,
          reason: 'First half of slow fat & protein coverage (peaks at 3–3.5h)'
        });
        penTimeline.push({
          doseNum: nextNum + 1,
          kind: 'delayed',
          whenBadge: '+4 hrs after meal',
          offsetHoursMin: 4,
          offsetHoursMax: 4,
          timingDetail: '4 hours after first bite',
          units: d3,
          reason: 'Second half for 6–8h heavy fat/protein tail (check CGM/BG first)'
        });
      } else {
        let whenBadge = '+1.5 hrs after meal';
        let offMin = 1.5;
        let offMax = 1.5;
        let timingDetail = '90 min after first bite';
        if (fpus >= 4) {
          whenBadge = '+3 hrs after meal';
          offMin = 3;
          offMax = 3;
          timingDetail = '3 hours after first bite';
        } else if (fpus >= 3) {
          whenBadge = '+2.5–3 hrs after meal';
          offMin = 2.5;
          offMax = 3;
          timingDetail = '2.5 to 3 hours after first bite';
        } else if (fpus >= 2) {
          whenBadge = '+2 hrs after meal';
          offMin = 2;
          offMax = 2;
          timingDetail = '2 hours after first bite';
        }
        penTimeline.push({
          doseNum: penTimeline.length + 1,
          kind: 'delayed',
          whenBadge,
          offsetHoursMin: offMin,
          offsetHoursMax: offMax,
          timingDetail,
          units: extU,
          reason: isHeavyFatMeal
            ? 'Covers remaining 25% delayed carbs + slow fat & protein rise (check CGM/BG first)'
            : 'Covers delayed fat & protein glucose rise (check CGM/BG first)'
        });
      }
    }
  }

  return {
    bgUnit,
    unitConfig: u,
    equipmentType: settings.equipmentType,
    isPenMode,
    usesSeparateCorrectAbove: separateCorrAbove,
    stepU,
    maxBolusU,
    fpuEnabled,
    cgmEnabled,
    sensitivityModesEnabled,
    bg,
    projectedBg,
    trend,
    trendArrow: trendMeta.arrow,
    trendDelta,
    trendAdjustmentU: Math.round(trendAdjustmentU * 100) / 100,
    trendSafetyNote,
    unitMismatchWarning,
    iob,
    carbs,
    fat,
    protein,
    activity: activityId,
    activeModeLabel,
    activeAdjustmentPct,
    slot,
    actMult,
    fatKcal: Math.round(fatKcal),
    proteinKcal: Math.round(proteinKcal),
    fpKcal: Math.round(fpKcal),
    fpus: Math.round(fpus * 100) / 100,
    fullWarsawCarbs: Math.round(fullWarsawCarbs * 10) / 10,
    shouldExtend,
    scaledFpuCarbs,
    adjustedRegularCarbs,
    adjustedFpuCarbs,
    effectiveCarbs,
    regularCarbExactU,
    fpuExactU,
    rawMealExactU: rawMealU,
    rawMealU: Math.round(rawMealU * 100) / 100,
    baseCorrU: Math.round(baseCorrU * 100) / 100,
    corrExactU: corrU,
    corrU: Math.round(corrU * 100) / 100,
    hasBgOrTrend,
    baselineBgForTrend,
    unroundedTotalU,
    uncappedBolusU,
    isCappedByMaxBolus,
    upfrontCarbs: Math.round(upfrontCarbs * 10) / 10,
    mealNowFraction,
    desiredNowU,
    totalBolusU,
    nowPct,
    extPct,
    nowU,
    extU,
    extendHours,
    durationLabel,
    penTimeline,
    preBolusNote,
    statusKind
  };
}
