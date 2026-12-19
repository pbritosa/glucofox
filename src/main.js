import {
  EQUIPMENT_OPTIONS,
  TREND_OPTIONS,
  BOLUS_STEP_OPTIONS,
  HALF_HOUR_OPTIONS,
  getUnitConfig,
  usesSeparateCorrectAbove,
  formatDoseU,
  formatBgNumber,
  convertBgNumber,
  formatSignedPct,
  createBlankProfile,
  normalizeProfile,
  formatSlotFullLabel,
  formatSlotCompactRange,
  getSlotDurationHours,
  validateSchedule24h,
  validateClinicalProfile,
  detectTimeSlotId,
  calculateBolus
} from './bolusEngine.js';
import {
  loadRuntimeConfig,
  getEffectiveGoogleClientId,
  setCustomGoogleClientId,
  loadLocalProfile,
  saveLocalProfile,
  getSavedDriveUserMeta,
  hasActiveDriveToken,
  connectGoogleDriveSync,
  pullProfileFromDrive,
  pushProfileToDrive,
  disconnectGoogleDriveSync,
  eraseAllLocalAndCloudData,
  exportProfileAsJsonFile,
  parseImportedProfileJson
} from './storage.js';
import {
  normalizeResourceTopic,
  renderReadMeSummaryCardHtml,
  renderResourcesLibraryViewHtml
} from './resources.js';
import {
  LANGUAGE_OPTIONS,
  detectInitialLanguage,
  isRtlLanguage,
  dirArrows,
  t
} from './i18n.js';

const initialProfile = loadLocalProfile();
const initialUnlocked = Boolean(
  initialProfile.consentAccepted &&
  initialProfile.setupCompleted &&
  validateClinicalProfile(initialProfile).valid
);

const state = {
  lang: detectInitialLanguage(),
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
  view: 'calc', // 'calc' | 'resources' | 'settings'
  entryStep: 1, // 1..5 pre-setup entry screens (1: Welcome/Role, 2: Language, 3: Accessibility, 4: Medical Disclaimer, 5: Data Privacy)
  setupStep: 1, // 1..6 single-page step in Onboarding & Settings
  completedSteps: initialUnlocked ? [1, 2, 3, 4, 5, 6] : [],
  resourceTopic: 'glossary', // 'glossary' | 'fpu' | 'overview' | 'cgm' | 'sensitivity' | 'pumps-pens' | 'references'
  resourceReturnView: 'calc', // 'calc' | 'settings'
  theme: localStorage.getItem('glucofox_theme') || 'auto',
  fontSize: localStorage.getItem('glucofox_fontsize') || 'std', // 'std' | 'lg' | 'xl'
  highContrast: localStorage.getItem('glucofox_contrast') === 'high',
  settings: initialProfile,
  driveUser: getSavedDriveUserMeta(),
  showClientIdEditor: false,
  consentCheck1: false,
  consentCheck2: false,
  modal: null, // null | 'calcDetails' | 'confirmErase'
  inputs: {
    bg: '',
    trend: 'flat',
    iob: '',
    carbs: '',
    fat: '',
    protein: '',
    slotId: detectTimeSlotId(new Date(), initialProfile),
    slotManualOverride: false,
    activity: 'none'
  }
};

function getSetupSteps(lang) {
  return [
    { num: 1, nodeWord: t(lang, 'stepWord1'), title: t(lang, 'stepTitle1') },
    { num: 2, nodeWord: t(lang, 'stepWord2'), title: t(lang, 'stepTitle2') },
    { num: 3, nodeWord: t(lang, 'stepWord3'), title: t(lang, 'stepTitle3') },
    { num: 4, nodeWord: t(lang, 'stepWord4'), title: t(lang, 'stepTitle4') },
    { num: 5, nodeWord: t(lang, 'stepWord5'), title: t(lang, 'stepTitle5') },
    { num: 6, nodeWord: t(lang, 'stepWord6'), title: t(lang, 'stepTitle6') }
  ];
}

function applyDisplayAndAccessibility() {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const useDark = state.theme === 'dark' || (state.theme === 'auto' && prefersDark);
  const rootEl = document.documentElement;
  rootEl.lang = state.lang;
  rootEl.dir = isRtlLanguage(state.lang) ? 'rtl' : 'ltr';
  rootEl.classList.toggle('dark', useDark);
  rootEl.classList.toggle('font-lg', state.fontSize === 'lg');
  rootEl.classList.toggle('font-xl', state.fontSize === 'xl');
  rootEl.classList.toggle('high-contrast', Boolean(state.highContrast));
}

window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyDisplayAndAccessibility);
applyDisplayAndAccessibility();

let toastTimer = null;
let toastMsg = '';
let pendingOnlineRender = false;

function isUserEditingInput() {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

function safeRenderApp() {
  if (isUserEditingInput()) {
    pendingOnlineRender = true;
    return;
  }
  pendingOnlineRender = false;
  renderApp();
}

document.addEventListener('focusout', () => {
  if (pendingOnlineRender) {
    setTimeout(() => {
      if (pendingOnlineRender && !isUserEditingInput()) {
        pendingOnlineRender = false;
        renderApp();
      }
    }, 150);
  }
});

window.addEventListener('online', () => {
  state.isOnline = true;
  safeRenderApp();
});

window.addEventListener('offline', () => {
  state.isOnline = false;
  safeRenderApp();
});

const ICONS = {
  calc: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="8.01" y2="10"/><line x1="12" y1="10" x2="12.01" y2="10"/><line x1="16" y1="10" x2="16.01" y2="10"/><line x1="8" y1="14" x2="8.01" y2="14"/><line x1="12" y1="14" x2="12.01" y2="14"/><line x1="16" y1="14" x2="16.01" y2="14"/><line x1="8" y1="18" x2="16" y2="18"/></svg>`,
  book: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`,
  settings: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  trash: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>`,
  refresh: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`,
  formula: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="3"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="11" x2="10" y2="11"/><line x1="14" y1="11" x2="16" y2="11"/><line x1="8" y1="15" x2="10" y2="15"/><line x1="14" y1="15" x2="16" y2="15"/></svg>`,
  google: `<svg width="17" height="17" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>`
};

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function markStepComplete(stepNum) {
  if (!state.completedSteps.includes(stepNum)) {
    state.completedSteps.push(stepNum);
  }
}

function isStepCompleted(stepNum, s) {
  if (stepNum === 2) return isStep2Valid(s) && state.completedSteps.includes(2);
  if (stepNum === 3) return isStep3Valid(s) && state.completedSteps.includes(3);
  return state.completedSteps.includes(stepNum);
}

function renderLanguagePillHtml() {
  const cur = LANGUAGE_OPTIONS.find(l => l.id === state.lang) || LANGUAGE_OPTIONS[0];
  return `
    <div class="lang-pill-wrap" title="Language">
      <span class="lang-pill-visual">🌐 ${cur.short} &#9662;</span>
      <select class="lang-native-select" data-role="lang-picker" aria-label="Language">
        ${LANGUAGE_OPTIONS.map(opt => `
          <option value="${opt.id}" ${opt.id === state.lang ? 'selected' : ''}>${opt.label}</option>
        `).join('')}
      </select>
    </div>
  `;
}

function renderToastLayer() {
  const toastRoot = document.getElementById('toast-root');
  if (!toastRoot) return;
  toastRoot.innerHTML = toastMsg ? `<div class="toast">${escapeHtml(toastMsg)}</div>` : '';
}

function showToast(msg) {
  toastMsg = msg;
  renderToastLayer();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastMsg = '';
    renderToastLayer();
  }, 3300);
}

function renderModalLayer() {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;
  modalRoot.innerHTML = renderModalHtml();
}

function isProfileUnlocked() {
  return Boolean(state.settings.consentAccepted && state.settings.setupCompleted && validateClinicalProfile(state.settings).valid);
}

function isStep2Valid(s) {
  const maxB = Number(s.maxBolusU);
  return s.maxBolusU !== '' && Number.isFinite(maxB) && maxB >= 0.5 && maxB <= 60;
}

function isStep3Valid(s) {
  const u = getUnitConfig(s.bgUnit);
  const sepCa = usesSeparateCorrectAbove(s);
  if (!validateSchedule24h(s.slots).valid) return false;
  return s.slots.every(slot => {
    const icr = Number(slot.icr);
    const isf = Number(slot.isf);
    const target = Number(slot.target);
    const caRaw = sepCa ? slot.correctAbove : slot.target;
    const ca = Number(caRaw);
    return (
      slot.icr !== '' && Number.isFinite(icr) && icr >= 1 && icr <= 250 &&
      slot.isf !== '' && Number.isFinite(isf) && isf >= u.isfMin && isf <= u.isfMax &&
      slot.target !== '' && Number.isFinite(target) && target >= u.targetMin && target <= u.targetMax &&
      (!sepCa || (caRaw !== '' && Number.isFinite(ca) && ca >= target && ca <= u.corrAboveMax))
    );
  });
}

function formatTrendPillState(res) {
  const uLbl = res.unitConfig.label;
  const steadyWord = t(state.lang, 'trendFlat');
  if (!res.cgmEnabled || res.trend === 'flat') {
    return {
      cls: 'trend-proj-pill',
      text: res.bg > 0 ? `→ ${steadyWord} (${formatBgNumber(res.bg, res.bgUnit)} ${uLbl})` : `→ ${steadyWord} (0)`
    };
  }
  const signDelta = res.trendDelta > 0 ? `+${formatBgNumber(res.trendDelta, res.bgUnit)}` : `${formatBgNumber(res.trendDelta, res.bgUnit)}`;
  const signU = res.trendAdjustmentU > 0 ? `+${res.trendAdjustmentU.toFixed(2)}` : `${res.trendAdjustmentU.toFixed(2)}`;
  const cls =
    res.projectedBg > 0 && res.projectedBg < res.unitConfig.lowBg
      ? 'trend-proj-pill is-low'
      : res.trendDelta > 0
      ? 'trend-proj-pill is-up'
      : res.trendDelta < 0
      ? 'trend-proj-pill is-down'
      : 'trend-proj-pill';
  const text =
    res.bg > 0
      ? `${res.trendArrow} 30m: ${formatBgNumber(res.projectedBg, res.bgUnit)} ${uLbl} (${signU} U)`
      : `${res.trendArrow} ${signDelta} ${uLbl} (${signU} U)`;
  return { cls, text };
}

function updateTrendAndWarningsInPlace(res) {
  const pill = document.getElementById('trend-proj-label');
  if (pill) {
    const info = formatTrendPillState(res);
    pill.className = info.cls;
    pill.textContent = info.text;
  }
  const safetyBox = document.getElementById('trend-safety-wrap');
  if (safetyBox) {
    safetyBox.innerHTML = res.trendSafetyNote
      ? `<div class="alert-banner alert-amber">⚠️ ${escapeHtml(res.trendSafetyNote)}</div>`
      : '';
  }
  const unitBox = document.getElementById('unit-mismatch-wrap');
  if (unitBox) {
    unitBox.innerHTML = res.unitMismatchWarning
      ? `<div class="alert-banner alert-rose">🛑 ${escapeHtml(res.unitMismatchWarning)}</div>`
      : '';
  }
}

function updateHeaderSlotBadgeInPlace() {
  const hdrBadge = document.getElementById('calc-header-badge');
  const res = calculateBolus(state.inputs, state.settings);
  if (hdrBadge) {
    hdrBadge.className = 'badge badge-blue';
    hdrBadge.textContent = `ICR 1:${res.slot.icr} · ISF ${res.slot.isf}`;
  }
  const syncBtn = document.getElementById('btn-sync-clock');
  if (syncBtn) {
    syncBtn.innerHTML = `${ICONS.refresh} ${escapeHtml(t(state.lang, 'syncTimeBtn'))} (${escapeHtml(formatSlotCompactRange(res.slot, state.settings.slots.length))})`;
  }
  document.querySelectorAll('[data-action="pick-slot"]').forEach(btn => {
    const s = state.settings.slots.find(x => x.id === btn.dataset.slot);
    if (s) {
      btn.classList.toggle('selected', s.id === state.inputs.slotId);
      const rangeEl = btn.querySelector('.slot-range-lbl');
      if (rangeEl) rangeEl.textContent = formatSlotCompactRange(s, state.settings.slots.length);
      const ratioEl = btn.querySelector('.slot-ratio-sub');
      if (ratioEl) ratioEl.textContent = `1:${s.icr} · ${s.isf}`;
    }
  });
}

function getStatusPillHtml(res) {
  if (res.statusKind === 'low') {
    const lowStr = formatBgNumber(res.unitConfig.lowBg, res.bgUnit);
    return res.bg > 0 && res.bg < res.unitConfig.lowBg
      ? `<span class="badge badge-rose">⚠️ Low BG &lt; ${lowStr}</span>`
      : `<span class="badge badge-rose">⚠️ &lt; ${lowStr}</span>`;
  }
  if (res.isCappedByMaxBolus) {
    return `<span class="badge badge-rose">🛑 Max ${res.maxBolusU} U</span>`;
  }
  if (res.shouldExtend && res.extU > 0) {
    return `<span class="badge badge-orange">${res.isPenMode ? '🖊️ Pen Split' : '⚡ FPU Split'}</span>`;
  }
  return `<span class="badge badge-green">${escapeHtml(t(state.lang, 'readyBadge'))}</span>`;
}

function formatClockFromOffsetHours(offsetHours) {
  const now = new Date();
  const target = new Date(now.getTime() + offsetHours * 3600 * 1000);
  // Snap to nearest 5 minutes for an easy phone alarm target
  const mins = Math.round(target.getMinutes() / 5) * 5;
  target.setMinutes(mins, 0, 0);
  return target.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function formatApproxClockWindow(offMin, offMax) {
  if (!offMax || offMax <= 0) return 'Now';
  if (offMin === offMax) return `~${formatClockFromOffsetHours(offMin)}`;
  return `~${formatClockFromOffsetHours(offMin)}–${formatClockFromOffsetHours(offMax)}`;
}

function renderPenTimelineHtml(res) {
  if (!res.isPenMode || !res.shouldExtend || res.extU <= 0 || res.penTimeline.length < 2) {
    return '';
  }
  const lowRef = res.bgUnit === 'mmol' ? '5.3 mmol/L' : '95 mg/dL';
  return `
    <div class="pen-timeline-box">
      <div class="pen-timeline-header">
        <span class="pen-timeline-title">🖊️ Pen Split-Dose Timeline</span>
        <span class="badge badge-orange" style="font-size:10.5px;">${res.penTimeline.length} Injections</span>
      </div>
      <div class="pen-timeline-steps">
        ${res.penTimeline.map(shot => `
          <div class="pen-shot-card ${shot.kind === 'delayed' ? 'is-delayed' : ''}">
            <div class="pen-shot-top">
              <div>
                <div class="pen-shot-when">Dose ${shot.doseNum} &middot; ${escapeHtml(shot.whenBadge)}</div>
                <div class="pen-shot-clock">${shot.kind === 'now' ? escapeHtml(shot.timingDetail) : `Set timer for ${escapeHtml(formatApproxClockWindow(shot.offsetHoursMin, shot.offsetHoursMax))}`}</div>
              </div>
              <span class="pen-shot-units">${formatDoseU(shot.units, res.stepU)} U</span>
            </div>
            <div class="pen-shot-sub">${escapeHtml(shot.reason)}</div>
          </div>
        `).join('')}
      </div>
      <div class="pen-timeline-guardrail">
        ⏰ Always check your CGM or blood sugar before any follow-up pen injection—hold or reduce if dropping or below ~${lowRef}.
      </div>
    </div>
  `;
}

function getCorrSummaryStr(res) {
  if (!res.hasBgOrTrend && res.iob <= 0) return '';
  if (res.corrU > 0) return ` · Corr +${res.corrU.toFixed(2)} U`;
  if (res.corrU < 0) return ` · RevCorr ${res.corrU.toFixed(2)} U`;
  return ' · 0 Corr';
}

function renderAccessibilityCardHtml(compact = false) {
  const lang = state.lang;
  return `
    <div class="card" style="${compact ? 'padding:13px 14px; text-align:left; margin-bottom:12px;' : ''}">
      <div class="card-title" style="margin-bottom:4px; font-size:calc(14.5px * var(--font-scale, 1));">
        ♿ ${escapeHtml(t(lang, 'a11yTitle'))}
      </div>
      <p style="font-size:calc(11.5px * var(--font-scale, 1)); color:var(--text-secondary); margin:0 0 9px; line-height:1.4;">
        ${escapeHtml(t(lang, 'a11ySub'))}
      </p>

      <label class="param-field-lbl">${escapeHtml(t(lang, 'textSizeLbl'))}</label>
      <div class="pill-strip" style="margin-bottom:8px;">
        <button type="button" class="pill-btn ${state.fontSize === 'std' ? 'selected' : ''}" data-action="set-fontsize" data-size="std">A &middot; ${escapeHtml(t(lang, 'sizeStd'))}</button>
        <button type="button" class="pill-btn ${state.fontSize === 'lg' ? 'selected' : ''}" data-action="set-fontsize" data-size="lg">A+ &middot; ${escapeHtml(t(lang, 'sizeLg'))}</button>
        <button type="button" class="pill-btn ${state.fontSize === 'xl' ? 'selected' : ''}" data-action="set-fontsize" data-size="xl">A++ &middot; ${escapeHtml(t(lang, 'sizeXl'))}</button>
      </div>

      <label class="consent-box" style="margin-bottom:0; padding:9px 11px;">
        <input id="chk-high-contrast" type="checkbox" ${state.highContrast ? 'checked' : ''} data-action="toggle-contrast" />
        <span style="font-weight:700;">${escapeHtml(t(lang, 'highContrastLbl'))}</span>
      </label>
    </div>
  `;
}

// 5-Screen Focused Entry Flow Before 6-Step Personal Setup:
// Screen 1: Welcome, App Description & Role Prompt (Diabetes Patient vs. Clinician/Family)
// Screen 2: Dedicated Language Selection (10 Languages)
// Screen 3: Dedicated Display & Accessibility Modes
// Screen 4: Dedicated Medical Disclaimer (+ Strong Clinician Support Emphasis) & Checkbox
// Screen 5: Dedicated Data Privacy & Checkbox -> Enters Personal Setup
function renderConsentGateView() {
  const lang = state.lang;
  const hasClientId = Boolean(getEffectiveGoogleClientId());
  const arr = dirArrows(lang);
  const step = Math.min(5, Math.max(1, Number(state.entryStep) || 1));

  const topHeaderHtml = `
    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
      <div style="display:flex; align-items:center; gap:8px;">
        <span class="badge badge-blue">${escapeHtml(t(lang, 'entryStepOf5', { n: step }))}</span>
        <div class="entry-dots-row" aria-hidden="true">
          ${[1, 2, 3, 4, 5].map(n => `
            <span class="entry-dot ${n === step ? 'is-active' : n < step ? 'is-done' : ''}"></span>
          `).join('')}
        </div>
      </div>
      ${step !== 2 ? renderLanguagePillHtml() : `<span class="badge badge-green">${escapeHtml(t(lang, 'privateBadge'))}</span>`}
    </div>
  `;

  // SCREEN 1: Welcome, App Description & Role Prompt (Patient vs. Clinician/Family Member)
  if (step === 1) {
    return `
      <div class="app-shell onboarding-shell">
        ${topHeaderHtml}

        <div class="card" style="text-align:center; padding:22px 17px;">
          <img src="./icon-512.png?v=2" alt="GlucoFox Icon" class="hero-fox-img" />
          <span class="badge badge-blue" style="margin-bottom:8px;">${escapeHtml(t(lang, 'welcomeBadge'))}</span>
          <h1 style="margin:0; font-size:calc(23px * var(--font-scale, 1)); font-weight:800; letter-spacing:-0.025em;">
            ${escapeHtml(t(lang, 'welcomeTitle'))}
          </h1>
          <p style="color:var(--text-secondary); font-size:calc(13px * var(--font-scale, 1)); margin:8px 0 16px; line-height:1.5;">
            ${escapeHtml(t(lang, 'welcomeGoal'))}
          </p>

          <div style="font-size:calc(12px * var(--font-scale, 1)); font-weight:700; color:var(--text-secondary); margin-bottom:9px;">
            ${escapeHtml(t(lang, 'entryRolePrompt'))}
          </div>

          <!-- Option 1: Diabetes Patient / Caregiver -> Continues to Language, Accessibility, Disclaimer & Privacy -->
          <button type="button" class="patient-role-btn" data-action="next-entry-step">
            <span class="patient-role-icon" aria-hidden="true">💉</span>
            <span style="flex:1; min-width:0;">
              <span class="patient-role-title" style="display:block;">${escapeHtml(t(lang, 'patientRoleTitle'))}</span>
              <span class="patient-role-sub" style="display:block;">${escapeHtml(t(lang, 'patientRoleSub'))}</span>
            </span>
            <span class="patient-role-arrow" aria-hidden="true">${arr.next}</span>
          </button>

          <!-- Option 2: Clinician or Family Member -> Straight to Resource Library -->
          <button type="button" class="clinician-shortcut-btn" style="margin-bottom:0;" data-action="open-guest-resources">
            <span class="clinician-shortcut-icon" aria-hidden="true">🩺</span>
            <span style="flex:1; min-width:0;">
              <span class="clinician-shortcut-title" style="display:block;">${escapeHtml(t(lang, 'clinicianPromptTitle'))}</span>
              <span class="clinician-shortcut-sub" style="display:block;">${escapeHtml(t(lang, 'clinicianPromptSub'))}</span>
            </span>
            <span class="clinician-shortcut-arrow" aria-hidden="true">${arr.next}</span>
          </button>

          <div style="margin-top:16px; padding-top:13px; border-top:1px solid var(--border-subtle); display:flex; flex-direction:column; gap:8px;">
            <span style="font-size:calc(12px * var(--font-scale, 1)); color:var(--text-secondary); font-weight:600;">
              ${escapeHtml(t(lang, 'alreadySetupLbl'))}
            </span>
            <div style="display:grid; grid-template-columns:${hasClientId ? '1fr 1fr' : '1fr'}; gap:8px;">
              ${hasClientId ? `
                <button type="button" class="btn-ghost" style="font-size:12.5px;" data-action="connect-drive">${ICONS.google} ${escapeHtml(t(lang, 'restoreDriveBtn'))}</button>
              ` : ''}
              <button type="button" class="btn-ghost" style="font-size:12.5px;" data-action="trigger-import-json">${escapeHtml(t(lang, 'importJsonBtn'))}</button>
            </div>
            <input id="file-import-json" type="file" accept="application/json,.json" style="display:none;" />
          </div>
        </div>
      </div>
    `;
  }

  // SCREEN 2: Dedicated Language Selection
  if (step === 2) {
    return `
      <div class="app-shell onboarding-shell">
        ${topHeaderHtml}

        <div class="card" style="text-align:center; padding:22px 16px;">
          <div class="entry-hero-icon" style="background:var(--blue-soft); color:var(--blue);">🌐</div>
          <h1 style="margin:0; font-size:calc(20px * var(--font-scale, 1)); font-weight:800; letter-spacing:-0.02em;">
            ${escapeHtml(t(lang, 'entryLangTitle'))}
          </h1>
          <p style="color:var(--text-secondary); font-size:calc(12.5px * var(--font-scale, 1)); margin:6px 0 4px; line-height:1.45;">
            ${escapeHtml(t(lang, 'entryLangSub'))}
          </p>

          <div class="lang-choice-grid">
            ${LANGUAGE_OPTIONS.map(opt => `
              <button type="button" class="lang-choice-btn ${opt.id === state.lang ? 'selected' : ''}" data-action="pick-entry-lang" data-lang="${opt.id}">
                <span style="min-width:0; overflow-wrap:anywhere;">${escapeHtml(opt.label)}</span>
                <span style="flex-shrink:0; font-weight:800;">${opt.id === state.lang ? '✓' : ''}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="wizard-footer-row">
          <button type="button" class="btn-ghost wizard-nav-btn" data-action="prev-entry-step">
            ${arr.back} ${escapeHtml(t(lang, 'backBtn'))}
          </button>
          <button type="button" class="btn-primary-blue wizard-nav-btn" data-action="next-entry-step">
            ${escapeHtml(t(lang, 'nextBtn'))} ${arr.next}
          </button>
        </div>
      </div>
    `;
  }

  // SCREEN 3: Dedicated Display & Accessibility Modes
  if (step === 3) {
    return `
      <div class="app-shell onboarding-shell">
        ${topHeaderHtml}

        <div class="card" style="padding:22px 16px;">
          <div style="text-align:center; margin-bottom:14px;">
            <div class="entry-hero-icon" style="background:var(--indigo-soft); color:var(--indigo);">♿</div>
            <h1 style="margin:0; font-size:calc(20px * var(--font-scale, 1)); font-weight:800; letter-spacing:-0.02em;">
              ${escapeHtml(t(lang, 'a11yTitle'))}
            </h1>
            <p style="color:var(--text-secondary); font-size:calc(12.5px * var(--font-scale, 1)); margin:6px 0 0; line-height:1.45;">
              ${escapeHtml(t(lang, 'a11ySub'))}
            </p>
          </div>

          <label class="param-field-lbl">${escapeHtml(t(lang, 'appearanceTitle'))}</label>
          <div class="pill-strip" style="margin-bottom:12px;">
            <button type="button" class="pill-btn ${state.theme === 'auto' ? 'selected' : ''}" data-action="set-theme" data-theme="auto">${escapeHtml(t(lang, 'themeAuto'))}</button>
            <button type="button" class="pill-btn ${state.theme === 'light' ? 'selected' : ''}" data-action="set-theme" data-theme="light">${escapeHtml(t(lang, 'themeLight'))}</button>
            <button type="button" class="pill-btn ${state.theme === 'dark' ? 'selected' : ''}" data-action="set-theme" data-theme="dark">${escapeHtml(t(lang, 'themeDark'))}</button>
          </div>

          <label class="param-field-lbl">${escapeHtml(t(lang, 'textSizeLbl'))}</label>
          <div class="pill-strip" style="margin-bottom:12px;">
            <button type="button" class="pill-btn ${state.fontSize === 'std' ? 'selected' : ''}" data-action="set-fontsize" data-size="std">A &middot; ${escapeHtml(t(lang, 'sizeStd'))}</button>
            <button type="button" class="pill-btn ${state.fontSize === 'lg' ? 'selected' : ''}" data-action="set-fontsize" data-size="lg">A+ &middot; ${escapeHtml(t(lang, 'sizeLg'))}</button>
            <button type="button" class="pill-btn ${state.fontSize === 'xl' ? 'selected' : ''}" data-action="set-fontsize" data-size="xl">A++ &middot; ${escapeHtml(t(lang, 'sizeXl'))}</button>
          </div>

          <label class="consent-box" style="margin-bottom:0; padding:11px 12px;">
            <input id="chk-high-contrast" type="checkbox" ${state.highContrast ? 'checked' : ''} data-action="toggle-contrast" />
            <span style="font-weight:700;">${escapeHtml(t(lang, 'highContrastLbl'))}</span>
          </label>
        </div>

        <div class="wizard-footer-row">
          <button type="button" class="btn-ghost wizard-nav-btn" data-action="prev-entry-step">
            ${arr.back} ${escapeHtml(t(lang, 'backBtn'))}
          </button>
          <button type="button" class="btn-primary-blue wizard-nav-btn" data-action="next-entry-step">
            ${escapeHtml(t(lang, 'nextBtn'))} ${arr.next}
          </button>
        </div>
      </div>
    `;
  }

  // SCREEN 4: Dedicated Medical Disclaimer & Clinician Collaboration Screen + Checkbox
  if (step === 4) {
    return `
      <div class="app-shell onboarding-shell">
        ${topHeaderHtml}

        <div class="card" style="padding:22px 16px;">
          <div style="text-align:center; margin-bottom:12px;">
            <div class="entry-hero-icon" style="background:var(--amber-soft); color:var(--amber);">⚕️</div>
            <h1 style="margin:0; font-size:calc(19.5px * var(--font-scale, 1)); font-weight:800; letter-spacing:-0.02em; line-height:1.25;">
              ${escapeHtml(t(lang, 'simplePointMedicalTitle'))}
            </h1>
            <p style="color:var(--text-secondary); font-size:calc(12.5px * var(--font-scale, 1)); margin:7px 0 0; line-height:1.48;">
              ${escapeHtml(t(lang, 'simplePointMedicalBody'))}
            </p>
          </div>

          <!-- Strong Clinician Knowledge & Support Callout -->
          <div class="clinician-support-callout">
            <div class="clinician-support-callout-title">🩺 ${escapeHtml(t(lang, 'clinicianSupportTitle'))}</div>
            <div class="clinician-support-callout-body">${escapeHtml(t(lang, 'clinicianSupportBody'))}</div>
          </div>

          <label class="consent-box" style="border:1.5px solid var(--border-subtle); margin-bottom:10px;">
            <input id="chk-consent-1" type="checkbox" ${state.consentCheck1 ? 'checked' : ''} />
            <span>${escapeHtml(t(lang, 'consentChk1'))}</span>
          </label>

          <details class="legal-details-accordion" style="margin-bottom:0;">
            <summary>
              <span>${escapeHtml(t(lang, 'medicalLegalSummary'))}</span>
              <span>&#9662;</span>
            </summary>
            <div style="margin-top:8px; display:flex; flex-direction:column; gap:7px;">
              <div>${escapeHtml(t(lang, 'legalDetailsBody1'))}</div>
              <div>
                <a href="./disclaimer.html" target="_blank" rel="noopener noreferrer" style="color:var(--blue); font-weight:700;">${escapeHtml(t(lang, 'fullDisclaimerLink'))} &nearr;</a>
              </div>
            </div>
          </details>
        </div>

        <div class="wizard-footer-row">
          <button type="button" class="btn-ghost wizard-nav-btn" data-action="prev-entry-step">
            ${arr.back} ${escapeHtml(t(lang, 'backBtn'))}
          </button>
          <button id="btn-next-medical" type="button" class="btn-primary-blue wizard-nav-btn" ${state.consentCheck1 ? '' : 'disabled'} data-action="next-entry-step">
            ${escapeHtml(t(lang, 'nextBtn'))} ${arr.next}
          </button>
        </div>
      </div>
    `;
  }

  // SCREEN 5: Dedicated Data Privacy Screen + Checkbox -> Unlocks Personal Setup
  return `
    <div class="app-shell onboarding-shell">
      ${topHeaderHtml}

      <div class="card" style="padding:22px 16px;">
        <div style="text-align:center; margin-bottom:14px;">
          <div class="entry-hero-icon" style="background:var(--green-soft); color:var(--green);">🔒</div>
          <h1 style="margin:0; font-size:calc(19.5px * var(--font-scale, 1)); font-weight:800; letter-spacing:-0.02em; line-height:1.25;">
            ${escapeHtml(t(lang, 'simplePointPrivacyTitle'))}
          </h1>
          <p style="color:var(--text-secondary); font-size:calc(13px * var(--font-scale, 1)); margin:8px 0 0; line-height:1.5;">
            ${escapeHtml(t(lang, 'simplePointPrivacyBody'))}
          </p>
        </div>

        <label class="consent-box" style="border:1.5px solid var(--border-subtle); margin-bottom:10px;">
          <input id="chk-consent-2" type="checkbox" ${state.consentCheck2 ? 'checked' : ''} />
          <span>${escapeHtml(t(lang, 'consentChk2'))}</span>
        </label>

        <details class="legal-details-accordion" style="margin-bottom:0;">
          <summary>
            <span>${escapeHtml(t(lang, 'privacyLegalSummary'))}</span>
            <span>&#9662;</span>
          </summary>
          <div style="margin-top:8px; display:flex; flex-direction:column; gap:7px;">
            <div>${escapeHtml(t(lang, 'legalDetailsBody2'))}</div>
            <div>
              <a href="./privacy.html" target="_blank" rel="noopener noreferrer" style="color:var(--blue); font-weight:700;">${escapeHtml(t(lang, 'fullPrivacyLink'))} &nearr;</a>
            </div>
          </div>
        </details>
      </div>

      <div class="wizard-footer-row">
        <button type="button" class="btn-ghost wizard-nav-btn" data-action="prev-entry-step">
          ${arr.back} ${escapeHtml(t(lang, 'backBtn'))}
        </button>
        <button id="btn-accept-consent" type="button" class="btn-primary-blue wizard-nav-btn" ${state.consentCheck2 ? '' : 'disabled'} data-action="accept-consent">
          ${escapeHtml(t(lang, 'continueSetupBtn'))} ${arr.next}
        </button>
      </div>
    </div>
  `;
}

function renderTopHeaderAndMenu(isOnboardingSetup = false) {
  const lang = state.lang;
  const u = getUnitConfig(state.settings.bgUnit);
  const driveConnected = hasActiveDriveToken() && state.driveUser;

  const offlineBadge = !state.isOnline
    ? `<span class="badge badge-amber" style="font-size:11px; padding:2px 8px;" title="Offline mode — all calculations and saved settings work on your device">Offline</span>`
    : '';

  if (isOnboardingSetup) {
    return `
      <div class="top-bar">
        <div class="brand">
          <img src="./icon-192.png?v=2" alt="GlucoFox" class="brand-fox-img" />
          <span class="brand-title">GlucoFox</span>
        </div>
        <div class="nav-actions">
          ${offlineBadge}
          ${renderLanguagePillHtml()}
          ${state.view !== 'resources' ? `
            <button type="button" class="btn-ghost" style="padding:6px 10px; font-size:12px; color:var(--orange); border-color:rgba(249,115,22,0.35);" data-action="open-resources" data-topic="glossary">
              ${escapeHtml(t(lang, 'learningBtn'))}
            </button>
          ` : ''}
        </div>
      </div>
    `;
  }

  return `
    <div class="top-bar">
      <div class="brand">
        <img src="./icon-192.png?v=2" alt="GlucoFox" class="brand-fox-img" />
        <span class="brand-title">GlucoFox</span>
        <span class="badge badge-blue" style="font-size:11px; padding:2px 8px;">${u.label}</span>
      </div>
      <div class="nav-actions">
        ${offlineBadge}
        ${renderLanguagePillHtml()}
        ${state.driveUser ? `
          <button type="button" class="icon-circle-btn" data-action="open-settings-step" data-step="1" title="${driveConnected ? t(lang, 'storageSyncedBadge') : t(lang, 'navSettings')}">
            ${state.driveUser.picture ? `<img src="${escapeHtml(state.driveUser.picture)}" alt="Profile" class="avatar-img" referrerpolicy="no-referrer" onerror="this.style.display='none';this.nextElementSibling.style.display='inline'" /><span style="display:none;">🦊</span>` : '🦊'}
          </button>
        ` : ''}
      </div>
    </div>

    <!-- Primary 3-Tab Main App Menu -->
    <nav class="main-menu-strip" aria-label="Main navigation">
      <button type="button" class="menu-tab-btn ${state.view === 'calc' ? 'active' : ''}" data-action="nav" data-target="calc">
        ${ICONS.calc} ${escapeHtml(t(lang, 'navCalc'))}
      </button>
      <button type="button" class="menu-tab-btn ${state.view === 'resources' ? 'active' : ''}" data-action="nav" data-target="resources">
        ${ICONS.book} ${escapeHtml(t(lang, 'navResources'))}
      </button>
      <button type="button" class="menu-tab-btn ${state.view === 'settings' ? 'active' : ''}" data-action="nav" data-target="settings">
        ${ICONS.settings} ${escapeHtml(t(lang, 'navSettings'))}
      </button>
    </nav>
  `;
}

function renderCalculatorView() {
  const lang = state.lang;
  const s = state.settings;
  const res = calculateBolus(state.inputs, s);
  const u = res.unitConfig;
  const statusPill = getStatusPillHtml(res);
  const trendPill = formatTrendPillState(res);

  const maxAxisH = res.extendHours > 0 ? res.extendHours : 4;
  const ticks = [];
  for (let h = 0; h <= maxAxisH; h++) ticks.push(`<span>${h}h</span>`);

  const corrStr = getCorrSummaryStr(res);
  const slotCount = s.slots.length;
  const showSensitivityBar =
    s.sensitivityModesEnabled !== false &&
    Array.isArray(s.sensitivityModes) &&
    s.sensitivityModes.length > 0;

  const trendShortMap = {
    down_fast: t(lang, 'trendDownFast'),
    down: t(lang, 'trendDown'),
    flat: t(lang, 'trendFlat'),
    up: t(lang, 'trendUp'),
    up_fast: t(lang, 'trendUpFast')
  };

  return `
    <!-- ===================================================== -->
    <!-- TOP SECTION: 1. INPUTS                                -->
    <!-- ===================================================== -->
    <div class="card calc-input-card">
      <div class="card-header-row" style="align-items:flex-start;">
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; flex:1; min-width:0;">
          <span class="io-stage-pill io-stage-input">${escapeHtml(t(lang, 'inputsTag'))}</span>
          <span class="card-title">${escapeHtml(t(lang, 'inputsTitle'))}</span>
        </div>
        <span id="calc-header-badge" class="badge badge-blue">ICR 1:${res.slot.icr} · ISF ${res.slot.isf}</span>
      </div>

      <!-- Flexible 1..6 Time Slot Selector -->
      ${slotCount > 1 ? `
        <div class="pill-strip-dynamic">
          ${s.slots.map(slot => `
            <button type="button" class="pill-btn ${state.inputs.slotId === slot.id ? 'selected' : ''}" data-action="pick-slot" data-slot="${slot.id}">
              <span class="slot-range-lbl">${escapeHtml(formatSlotCompactRange(slot, slotCount))}</span><br/>
              <span class="slot-ratio-sub" style="font-weight:500; opacity:0.8;">1:${slot.icr} · ${slot.isf}</span>
            </button>
          `).join('')}
        </div>
      ` : ''}

      <!-- Blood Glucose & Correction IOB Wells -->
      <div class="dual-well-row">
        <div class="input-well" data-focus-input="in-bg">
          <div class="macro-badge-icon" style="background:var(--rose-soft); color:var(--rose);">🩸</div>
          <div class="well-body">
            <span class="well-label">${escapeHtml(t(lang, 'bgLabel'))}</span>
            <div class="well-input-wrap">
              <input id="in-bg" class="well-input" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="${formatBgNumber(res.slot.target, res.bgUnit)}" value="${escapeHtml(state.inputs.bg)}" />
              <span class="well-unit">${u.label}</span>
            </div>
          </div>
        </div>
        <div class="input-well" data-focus-input="in-iob">
          <div class="macro-badge-icon" style="background:var(--indigo-soft); color:var(--indigo);">⏳</div>
          <div class="well-body">
            <span class="well-label">${escapeHtml(t(lang, 'iobLabel'))}</span>
            <div class="well-input-wrap">
              <input id="in-iob" class="well-input" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="0.0" value="${escapeHtml(state.inputs.iob)}" />
              <span class="well-unit">U</span>
            </div>
          </div>
        </div>
      </div>

      <div id="unit-mismatch-wrap">
        ${res.unitMismatchWarning ? `<div class="alert-banner alert-rose">🛑 ${escapeHtml(res.unitMismatchWarning)}</div>` : ''}
      </div>

      <!-- Optional 5-Arrow CGM Trend Selector -->
      ${s.cgmEnabled !== false ? `
        <div class="trend-header-row">
          <span>${escapeHtml(t(lang, 'cgmLabel'))}</span>
          <span id="trend-proj-label" class="${trendPill.cls}">${escapeHtml(trendPill.text)}</span>
        </div>
        <div class="trend-strip">
          ${TREND_OPTIONS.map(tr => `
            <button type="button" class="trend-btn ${state.inputs.trend === tr.id ? 'selected' : ''}" data-action="pick-trend" data-trend="${tr.id}" title="${escapeHtml(tr.fullLabel)}">
              <span class="trend-arrow-glyph">${tr.arrow}</span>
              <span class="trend-sub-lbl">${escapeHtml(trendShortMap[tr.id] || tr.shortLabel)}</span>
            </button>
          `).join('')}
        </div>
        <div id="trend-safety-wrap">
          ${res.trendSafetyNote ? `<div class="alert-banner alert-amber">⚠️ ${escapeHtml(res.trendSafetyNote)}</div>` : ''}
        </div>
      ` : ''}

      <!-- Total Carbohydrates Well -->
      <div class="input-well" data-focus-input="in-carbs">
        <div class="macro-badge-icon" style="background:var(--blue-soft); color:var(--blue);">🌾</div>
        <div class="well-body">
          <span class="well-label">${escapeHtml(t(lang, 'carbsLabel'))}</span>
          <div class="well-input-wrap">
            <input id="in-carbs" class="well-input" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="0.0" value="${escapeHtml(state.inputs.carbs)}" />
            <span class="well-unit">g</span>
          </div>
        </div>
      </div>

      <!-- Optional Fat & Protein Wells -->
      ${s.fpuEnabled !== false ? `
        <div class="input-well" data-focus-input="in-fat">
          <div class="macro-badge-icon" style="background:var(--amber-soft); color:var(--amber);">🥑</div>
          <div class="well-body">
            <span class="well-label">${escapeHtml(t(lang, 'fatsLabel'))}</span>
            <div class="well-input-wrap">
              <input id="in-fat" class="well-input" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="0.0" value="${escapeHtml(state.inputs.fat)}" />
              <span class="well-unit">g</span>
            </div>
          </div>
        </div>

        <div class="input-well" data-focus-input="in-protein">
          <div class="macro-badge-icon" style="background:var(--green-soft); color:var(--green);">🥩</div>
          <div class="well-body">
            <span class="well-label">${escapeHtml(t(lang, 'proteinsLabel'))}</span>
            <div class="well-input-wrap">
              <input id="in-protein" class="well-input" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="0.0" value="${escapeHtml(state.inputs.protein)}" />
              <span class="well-unit">g</span>
            </div>
          </div>
        </div>
      ` : ''}

      <!-- Optional Flexible Sensitivity & Activity Modes Strip (4 Items Per Row) -->
      ${showSensitivityBar ? `
        <div class="smart-entry-label">${escapeHtml(t(lang, 'sensLabel'))}</div>
        <div class="pill-strip-4col">
          <button type="button" class="pill-btn ${res.activity === 'none' ? 'selected' : ''}" data-action="pick-act" data-act="none">
            ${escapeHtml(t(lang, 'restLabel'))}<br/><span style="font-weight:500; opacity:0.8; font-size:10.5px;">0%</span>
          </button>
          ${s.sensitivityModes.map(m => `
            <button type="button" class="pill-btn ${m.adjustmentPct > 0 ? 'is-increase' : ''} ${res.activity === m.id ? 'selected' : ''}" data-action="pick-act" data-act="${escapeHtml(m.id)}">
              ${escapeHtml(m.label)}<br/><span style="font-weight:600; opacity:0.85; font-size:10.5px;">${formatSignedPct(m.adjustmentPct)}</span>
            </button>
          `).join('')}
        </div>
      ` : ''}
    </div>

    <!-- ===================================================== -->
    <!-- INPUT -> OUTPUT FLOW BAR                              -->
    <!-- ===================================================== -->
    <div class="action-bar-row">
      <button type="button" class="btn-ghost" data-action="clear-inputs">${ICONS.trash} ${escapeHtml(t(lang, 'clearBtn'))}</button>
      <span class="io-flow-connector">${escapeHtml(t(lang, 'outputsConnector'))}</span>
      ${slotCount > 1 ? `
        <button id="btn-sync-clock" type="button" class="btn-recalc" style="padding:8px 11px; font-size:12px;" data-action="sync-clock">${ICONS.refresh} ${escapeHtml(formatSlotCompactRange(res.slot, slotCount))}</button>
      ` : `<span style="font-size:11.5px; color:var(--text-secondary); font-weight:700;">Max ${res.maxBolusU} U</span>`}
    </div>

    <!-- ===================================================== -->
    <!-- BOTTOM SECTION: 2. OUTPUT (RECOMMENDED BOLUS)         -->
    <!-- ===================================================== -->
    <div id="result-card-container">
      ${renderResultCardInner(res, corrStr, statusPill, ticks)}
    </div>

    <!-- Bottom CTA: Step-by-Step Bolus Calculations Modal -->
    <button type="button" class="btn-see-calc" data-action="open-calc-details">${ICONS.formula} ${escapeHtml(t(lang, 'seeCalcBtn'))}</button>
  `;
}

function renderResultCardInner(res, corrStr, statusPill, ticks) {
  const lang = state.lang;
  const u = res.unitConfig;
  const fpuSubStr = res.fpuEnabled
    ? ` (${res.fpus.toFixed(2)} FPUs${res.shouldExtend ? ` &rarr; +${res.scaledFpuCarbs}g @ ${Math.round(state.settings.fpuScale * 100)}%` : ` · ${escapeHtml(t(lang, 'normalLbl'))}`})`
    : '';
  const actSubStr = res.activeAdjustmentPct !== 0 ? ` · ${escapeHtml(res.activeModeLabel)} ${formatSignedPct(res.activeAdjustmentPct)}` : '';
  const targetFooter = res.usesSeparateCorrectAbove
    ? `Target ${formatBgNumber(res.slot.target, res.bgUnit)} / Correct &gt; ${formatBgNumber(res.slot.correctAbove, res.bgUnit)} ${u.label}`
    : `Target ${formatBgNumber(res.slot.target, res.bgUnit)} ${u.label}`;

  const totalFmt = formatDoseU(res.totalBolusU, res.stepU);
  const nowFmt = formatDoseU(res.nowU, res.stepU);
  const extFmt = formatDoseU(res.extU, res.stepU);
  const delayedRightLabel = res.isPenMode && res.shouldExtend && res.extU > 0
    ? `Follow-Up · ${extFmt} U (${(res.penTimeline[1]?.whenBadge || '+2h').replace(' hrs after meal', 'h').replace(' after meal', '')})`
    : `${escapeHtml(t(lang, 'extendedLbl'))} · ${extFmt} U ${res.extendHours > 0 ? `(${res.durationLabel})` : ''}`;

  return `
    <div class="card calc-output-card">
      <div class="card-header-row" style="align-items:flex-start;">
        <div style="display:flex; align-items:center; gap:7px; flex-wrap:wrap; flex:1; min-width:0;">
          <span class="io-stage-pill io-stage-output">${escapeHtml(t(lang, 'outputsTag'))}</span>
          <span class="section-caps">${escapeHtml(t(lang, 'recBolusCaps', { step: res.stepU }))}</span>
        </div>
        ${statusPill}
      </div>

      ${res.isCappedByMaxBolus ? `
        <div class="alert-banner alert-rose" style="margin-bottom:10px;">
          🛑 <b>Safety Cap Triggered:</b> Uncapped dose was <b>${formatDoseU(res.uncappedBolusU, res.stepU)} U</b>, capped at your Max Single Bolus limit of <b>${formatDoseU(res.maxBolusU, res.stepU)} U</b>. Verify carb and BG entries!
        </div>
      ` : ''}

      <div>
        <span class="hero-bolus-num">${totalFmt}</span>
        <span class="hero-bolus-unit">U</span>
      </div>
      <div class="hero-sub">
        ${escapeHtml(t(lang, 'effCarbsLbl'))}: <b>${res.effectiveCarbs} g</b>${fpuSubStr}${actSubStr}${corrStr}
      </div>

      <div class="split-section">
        <div class="split-legend-row">
          <span style="white-space:nowrap;"><span class="legend-dot" style="background:var(--blue);"></span>${res.isPenMode ? 'Dose 1' : escapeHtml(t(lang, 'immediateLbl'))} · ${nowFmt} U</span>
          <span style="white-space:nowrap;"><span class="legend-dot" style="background:var(--orange-bar);"></span>${delayedRightLabel}</span>
        </div>

        <div class="split-bar-track">
          ${res.totalBolusU <= 0 ? `
            <div class="split-bar-empty">${escapeHtml(t(lang, 'emptyBarHint'))}</div>
          ` : `
            ${res.nowPct > 0 ? `
              <div class="split-seg-now" style="width:${res.extPct > 0 ? Math.max(res.nowPct, 16) : 100}%;">
                ${res.extPct === 0 ? `100% ${escapeHtml(t(lang, 'immediateLbl'))}` : res.nowPct > 12 ? `${res.nowPct}%` : ''}
              </div>
            ` : ''}
            ${res.extPct > 0 ? `
              <div class="split-seg-ext" style="width:${res.nowPct > 0 ? Math.max(res.extPct, 16) : 100}%;">
                ${res.nowPct === 0 ? `100% ${escapeHtml(t(lang, 'extendedLbl'))}` : `${res.extPct}%`}
              </div>
            ` : ''}
          `}
        </div>

        ${res.isPenMode && res.shouldExtend && res.extU > 0 ? '' : `<div class="hour-axis">${ticks.join('')}</div>`}
      </div>

      ${renderPenTimelineHtml(res)}

      ${res.isPenMode && res.shouldExtend && res.extU > 0 ? '' : `
        <div class="three-col-grid">
          <div>
            <div class="section-caps">${escapeHtml(t(lang, 'absorptionCaps'))}</div>
            <div class="stat-val">${res.extendHours > 0 ? (res.fpus >= 4 ? `${res.extendHours}–8 h` : `${res.extendHours.toFixed(1)} h`) : escapeHtml(t(lang, 'normalLbl'))}</div>
            <div class="stat-sub">${res.fpuEnabled ? `${res.fpKcal} FP kcal` : 'FPU Off'}</div>
          </div>
          <div>
            <div class="section-caps">${escapeHtml(t(lang, 'immediateCaps'))}</div>
            <div class="stat-val" style="color:var(--blue);">${nowFmt} U</div>
            <div class="stat-sub">${res.totalBolusU > 0 ? res.nowPct : 0}% ${escapeHtml(t(lang, 'splitWord'))}</div>
          </div>
          <div>
            <div class="section-caps">${escapeHtml(t(lang, 'extendedCaps'))}</div>
            <div class="stat-val" style="color:var(--orange);">${extFmt} U</div>
            <div class="stat-sub">${res.totalBolusU > 0 ? res.extPct : 0}% ${escapeHtml(t(lang, 'splitWord'))}</div>
          </div>
        </div>

        <div class="prebolus-banner">
          <span>${escapeHtml(t(lang, 'prebolusLbl'))}</span>
          <span style="color:${res.statusKind === 'low' ? 'var(--rose)' : 'var(--blue)'};">${escapeHtml(res.preBolusNote)}</span>
        </div>
      `}

      <div class="disclaimer">GlucoFox (Open Source, AGPLv3) · ${targetFooter}</div>
    </div>
  `;
}

function readDraftSlotsFromDom() {
  const draft = structuredClone(state.settings.slots);
  const sepCa = usesSeparateCorrectAbove(state.settings);
  document.querySelectorAll('.set-slot-time').forEach(sel => {
    const idx = Number(sel.dataset.idx);
    const f = sel.dataset.field;
    if (draft[idx]) draft[idx][f] = Number(sel.value);
  });
  document.querySelectorAll('.set-slot-in').forEach(el => {
    const idx = Number(el.dataset.idx);
    const f = el.dataset.field;
    const raw = String(el.value).trim().replace(',', '.');
    if (draft[idx]) draft[idx][f] = raw === '' ? '' : Number(raw);
  });
  draft.forEach(s => {
    s.label = formatSlotFullLabel(s.startHour, s.endHour, draft.length);
    if (!sepCa && s.target !== '') {
      s.correctAbove = s.target;
    }
  });
  return draft;
}

function readDraftSensitivityModesFromDom() {
  const rows = document.querySelectorAll('.mode-editor-row');
  if (rows.length === 0) return state.settings.sensitivityModes;
  const draft = structuredClone(state.settings.sensitivityModes);
  document.querySelectorAll('.set-mode-label').forEach(el => {
    const idx = Number(el.dataset.idx);
    if (draft[idx]) draft[idx].label = el.value.slice(0, 24);
  });
  document.querySelectorAll('.set-mode-pct').forEach(el => {
    const idx = Number(el.dataset.idx);
    const raw = String(el.value).trim().replace(',', '.');
    if (draft[idx] && raw !== '') {
      const mag = Math.abs(Number(raw));
      if (Number.isFinite(mag)) {
        const isPos = draft[idx].adjustmentPct > 0 || el.dataset.dir === 'pos';
        draft[idx].adjustmentPct = isPos
          ? Math.min(100, Math.round(mag))
          : -Math.min(85, Math.round(mag));
      }
    }
  });
  return draft;
}

function syncDraftSettingsFromDom() {
  if (document.querySelectorAll('.set-slot-in').length > 0) {
    state.settings.slots = readDraftSlotsFromDom();
  }
  if (document.querySelectorAll('.mode-editor-row').length > 0) {
    state.settings.sensitivityModes = readDraftSensitivityModesFromDom();
  }

  const maxBEl = document.getElementById('set-maxBolus');
  if (maxBEl) {
    const raw = String(maxBEl.value).trim().replace(',', '.');
    state.settings.maxBolusU = raw === '' ? '' : Number(raw);
  }
  const fatEl = document.getElementById('set-fatTrigger');
  if (fatEl && fatEl.value.trim() !== '') state.settings.fatTriggerG = Math.abs(Number(fatEl.value.replace(',', '.')));
  const protEl = document.getElementById('set-protTrigger');
  if (protEl && protEl.value.trim() !== '') state.settings.proteinTriggerG = Math.abs(Number(protEl.value.replace(',', '.')));
  const fpuEl = document.getElementById('set-fpuScale');
  if (fpuEl && fpuEl.value.trim() !== '') state.settings.fpuScale = Math.abs(Number(fpuEl.value.replace(',', '.'))) / 100;
  const hvyEl = document.getElementById('set-heavyFat');
  if (hvyEl && hvyEl.value.trim() !== '') state.settings.heavyFatThresholdG = Math.abs(Number(hvyEl.value.replace(',', '.')));

  const mapTrend = [
    ['set-trendDown', 'trendDownShift'],
    ['set-trendDownFast', 'trendDownFastShift'],
    ['set-trendUp', 'trendUpShift'],
    ['set-trendUpFast', 'trendUpFastShift']
  ];
  mapTrend.forEach(([id, key]) => {
    const el = document.getElementById(id);
    if (el && el.value.trim() !== '') {
      const n = Math.abs(Number(el.value.replace(',', '.')));
      if (Number.isFinite(n)) state.settings[key] = n;
    }
  });
}

function updateScheduleCheckInPlace() {
  const box = document.getElementById('schedule-24h-status');
  if (!box) return;
  const draft = readDraftSlotsFromDom();
  draft.forEach((s, idx) => {
    const durEl = document.getElementById(`slot-dur-badge-${idx}`);
    if (durEl) {
      const dh = getSlotDurationHours(s.startHour, s.endHour, draft.length);
      durEl.textContent = dh === 0 ? '0h' : Number.isInteger(dh) ? `${dh}h` : `${dh.toFixed(1)}h`;
    }
  });
  const check = validateSchedule24h(draft);
  box.className = `schedule-check-box ${check.valid ? 'is-valid' : 'is-invalid'}`;
  box.textContent = `${check.valid ? '✓' : '⚠️'} ${check.message}`;
}

function renderSetupStepContentHtml(stepNum, isOnboardingSetup) {
  const lang = state.lang;
  const s = state.settings;
  const u = getUnitConfig(s.bgUnit);
  const sepCa = usesSeparateCorrectAbove(s);
  const check = validateSchedule24h(s.slots);
  const clientId = getEffectiveGoogleClientId();
  const driveConnected = hasActiveDriveToken() && state.driveUser;

  if (stepNum === 1) {
    // During first-time onboarding setup, hide Data Stays With You & Accessibility
    // because the user just completed those in the 5 intro screens. Keep them visible
    // whenever Step 1 is accessed later as the Settings page!
    if (isOnboardingSetup) {
      return `
        ${renderReadMeSummaryCardHtml(lang)}
      `;
    }

    return `
      ${renderReadMeSummaryCardHtml(lang)}

      <!-- Plain-Language Storage & Optional Personal Google Drive Backup Card -->
      <div class="card">
        <div class="card-header-row" style="margin-bottom:8px;">
          <span class="card-title">🔒 ${escapeHtml(t(lang, 'storageTitle'))}</span>
          <span class="badge ${driveConnected ? 'badge-green' : 'badge-blue'}">
            ${escapeHtml(driveConnected ? t(lang, 'storageSyncedBadge') : t(lang, 'storageLocalBadge'))}
          </span>
        </div>
        <p style="font-size:calc(12px * var(--font-scale, 1)); color:var(--text-secondary); margin:0 0 12px; line-height:1.45;">
          ${escapeHtml(t(lang, 'storageExplain'))}
        </p>

        ${state.driveUser ? `
          <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; background:var(--bg-well); padding:10px 12px; border-radius:12px; margin-bottom:10px;">
            <div style="display:flex; align-items:center; gap:10px; min-width:0;">
              ${state.driveUser.picture ? `<img src="${escapeHtml(state.driveUser.picture)}" style="width:36px; height:36px; border-radius:50%;" referrerpolicy="no-referrer" onerror="this.style.display='none';this.nextElementSibling.style.display='inline'" /><span style="display:none;">🦊</span>` : `<span>🦊</span>`}
              <div style="min-width:0;">
                <div style="font-weight:700; font-size:13.5px;">${escapeHtml(state.driveUser.name)}</div>
                <div style="font-size:11.5px; color:var(--text-secondary); overflow:hidden; text-overflow:ellipsis;">${escapeHtml(state.driveUser.email)}</div>
              </div>
            </div>
            <div style="display:flex; gap:6px;">
              <button type="button" class="btn-ghost" style="padding:6px 10px; font-size:12px;" data-action="connect-drive">
                ${escapeHtml(driveConnected ? t(lang, 'syncNowBtn') : t(lang, 'reconnectBtn'))}
              </button>
              <button type="button" class="btn-ghost" style="padding:6px 10px; font-size:12px;" data-action="disconnect-drive">${escapeHtml(t(lang, 'disconnectBtn'))}</button>
            </div>
          </div>
        ` : `
          <button type="button" class="btn-ghost" style="width:100%; margin-bottom:8px; color:var(--text-primary);" data-action="connect-drive">
            ${ICONS.google} ${escapeHtml(t(lang, 'signInGoogleBtn'))}
          </button>
        `}

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
          <button type="button" class="btn-ghost" style="font-size:12.5px;" data-action="export-json">${escapeHtml(t(lang, 'exportJsonBtn'))}</button>
          <button type="button" class="btn-ghost" style="font-size:12.5px;" data-action="trigger-import-json">${escapeHtml(t(lang, 'importJsonShortBtn'))}</button>
        </div>
        <input id="file-import-json" type="file" accept="application/json,.json" style="display:none;" />

        ${!clientId || state.showClientIdEditor ? `
          <div style="margin-top:10px;">
            <button type="button" style="background:none; border:none; padding:0; color:var(--text-secondary); font-size:11.5px; cursor:pointer; text-decoration:underline;" data-action="toggle-client-id">
              ▾ Advanced / Self-Hosting: Custom Google OAuth Web Client ID
            </button>
            ${state.showClientIdEditor ? `
              <div style="margin-top:8px; display:flex; gap:6px;">
                <input id="in-custom-client-id" class="text-input" type="text" placeholder="xxxx.apps.googleusercontent.com" value="${escapeHtml(localStorage.getItem('glucofox_custom_google_client_id') || '')}" style="font-size:16px; padding:8px 10px;" />
                <button type="button" class="btn-recalc" data-action="save-client-id">Save</button>
              </div>
            ` : ''}
          </div>
        ` : ''}
      </div>

      <!-- Display, Accessibility & Appearance at the Bottom of Step 1 -->
      <div class="card">
        <div class="card-title" style="margin-bottom:4px;">♿ ${escapeHtml(t(lang, 'a11yTitle'))}</div>
        <p style="font-size:calc(11.5px * var(--font-scale, 1)); color:var(--text-secondary); margin:0 0 10px; line-height:1.4;">
          ${escapeHtml(t(lang, 'a11ySub'))}
        </p>

        <label class="param-field-lbl">${escapeHtml(t(lang, 'appearanceTitle'))}</label>
        <div class="pill-strip">
          <button type="button" class="pill-btn ${state.theme === 'auto' ? 'selected' : ''}" data-action="set-theme" data-theme="auto">${escapeHtml(t(lang, 'themeAuto'))}</button>
          <button type="button" class="pill-btn ${state.theme === 'light' ? 'selected' : ''}" data-action="set-theme" data-theme="light">${escapeHtml(t(lang, 'themeLight'))}</button>
          <button type="button" class="pill-btn ${state.theme === 'dark' ? 'selected' : ''}" data-action="set-theme" data-theme="dark">${escapeHtml(t(lang, 'themeDark'))}</button>
        </div>

        <label class="param-field-lbl">${escapeHtml(t(lang, 'textSizeLbl'))}</label>
        <div class="pill-strip">
          <button type="button" class="pill-btn ${state.fontSize === 'std' ? 'selected' : ''}" data-action="set-fontsize" data-size="std">A &middot; ${escapeHtml(t(lang, 'sizeStd'))}</button>
          <button type="button" class="pill-btn ${state.fontSize === 'lg' ? 'selected' : ''}" data-action="set-fontsize" data-size="lg">A+ &middot; ${escapeHtml(t(lang, 'sizeLg'))}</button>
          <button type="button" class="pill-btn ${state.fontSize === 'xl' ? 'selected' : ''}" data-action="set-fontsize" data-size="xl">A++ &middot; ${escapeHtml(t(lang, 'sizeXl'))}</button>
        </div>

        <label class="consent-box" style="margin-bottom:${isOnboardingSetup ? '0' : '12px'}; padding:9px 11px;">
          <input type="checkbox" ${state.highContrast ? 'checked' : ''} data-action="toggle-contrast" />
          <span style="font-weight:700;">${escapeHtml(t(lang, 'highContrastLbl'))}</span>
        </label>

        ${!isOnboardingSetup ? `
          <div style="padding-top:12px; border-top:1px solid var(--border-subtle);">
            <button type="button" class="btn-danger-ghost" data-action="open-confirm-erase">${escapeHtml(t(lang, 'eraseAllBtn'))}</button>
          </div>
        ` : ''}
      </div>
    `;
  }

  if (stepNum === 2) {
    return `
      <div class="card param-section-card param-sec-blue" style="margin-top:0;">
        <div class="section-eyebrow eyebrow-blue">${escapeHtml(t(lang, 'stepOf6', { n: 2 }))}</div>
        <div class="card-title" style="margin-bottom:6px;">${escapeHtml(t(lang, 'stepTitle2'))}</div>
        <p style="font-size:calc(12.5px * var(--font-scale, 1)); color:var(--text-secondary); margin:0 0 12px; line-height:1.45;">
          Selecting your insulin delivery type tailors Step 3 so you only enter parameters your pump or pen actually uses.
        </p>

        <label class="param-field-lbl">Insulin Delivery Equipment</label>
        <div class="equip-grid">
          ${EQUIPMENT_OPTIONS.map(eq => `
            <button type="button" class="equip-option-btn ${s.equipmentType === eq.id ? 'selected' : ''}" data-action="set-equipment" data-equip="${eq.id}">
              <div>
                <div style="font-size:calc(13.5px * var(--font-scale, 1)); font-weight:700;">${escapeHtml(eq.label)}</div>
                <div style="font-size:calc(11.5px * var(--font-scale, 1)); color:var(--text-secondary); margin-top:1px;">${escapeHtml(eq.sub)}</div>
              </div>
              <span class="equip-radio-dot"></span>
            </button>
          `).join('')}
        </div>

        <label class="param-field-lbl">Blood Glucose Units</label>
        <div class="pill-strip pill-strip-2">
          <button type="button" class="pill-btn ${s.bgUnit === 'mgdl' ? 'selected' : ''}" data-action="set-bg-unit" data-unit="mgdl">mg/dL (e.g. 110)</button>
          <button type="button" class="pill-btn ${s.bgUnit === 'mmol' ? 'selected' : ''}" data-action="set-bg-unit" data-unit="mmol">mmol/L (e.g. 6.1)</button>
        </div>

        <label class="param-field-lbl" style="margin-top:10px;">Insulin Dosing Increment</label>
        <div class="pill-strip-4col" style="margin-bottom:10px;">
          ${BOLUS_STEP_OPTIONS.map(opt => `
            <button type="button" class="pill-btn ${Number(s.bolusStepU) === opt.value ? 'selected' : ''}" data-action="set-bolus-step" data-step="${opt.value}">
              ${opt.value === 1 ? '1.0' : opt.value} U<br/><span style="font-weight:500; opacity:0.8; font-size:10.5px;">${opt.value === 0.05 ? 'Pump' : opt.value === 0.1 ? 'Smart' : opt.value === 0.5 ? 'Half-Pen' : '1U Pen'}</span>
            </button>
          `).join('')}
        </div>

        <div style="background:var(--rose-soft); border:1px solid rgba(244, 63, 94, 0.25); padding:12px 13px; border-radius:13px; margin-top:10px;">
          <label for="set-maxBolus" style="font-size:calc(13px * var(--font-scale, 1)); font-weight:700; color:var(--rose); display:block;">
            🛑 Max Single Bolus Safety Cap (U) — Required
          </label>
          <div style="font-size:calc(12px * var(--font-scale, 1)); color:var(--text-secondary); margin:3px 0 8px; line-height:1.4;">
            Hard ceiling that protects against accidental carb or BG typos (match your pump's Max Bolus setting, e.g. 8–15 U).
          </div>
          <input id="set-maxBolus" class="text-input" type="text" inputmode="decimal" autocomplete="off" placeholder="e.g. 10" value="${escapeHtml(s.maxBolusU)}" style="font-weight:800;" />
        </div>
      </div>
    `;
  }

  if (stepNum === 3) {
    return `
      <div class="card param-section-card param-sec-blue" style="margin-top:0;">
        <div class="section-eyebrow eyebrow-blue">${escapeHtml(t(lang, 'stepOf6', { n: 3 }))}</div>
        <div class="card-header-row" style="margin-bottom:4px;">
          <span class="card-title">${escapeHtml(t(lang, 'stepTitle3'))} (${s.slots.length}/6)</span>
          <span class="badge badge-blue" style="font-size:11px;">${sepCa ? 'Omnipod (4 fields)' : 'Universal (3 fields)'}</span>
        </div>

        <div class="section-explainer-box">
          <b>What these numbers mean:</b> Enter the ratios prescribed by your diabetes care team. Keep <b>1 All-Day (24h)</b> slot or split your day into up to <b>6 time blocks</b>.
          <ul class="explainer-bullets">
            <li><b>ICR (g/U):</b> Grams of total carbohydrate covered by 1 unit of insulin.</li>
            <li><b>ISF (${u.isfLabel}):</b> How much 1 unit lowers your blood sugar.</li>
            <li><b>Target (${u.label}):</b> Your goal blood sugar${sepCa ? '.' : ' (corrections start above Target).'}</li>
            ${sepCa ? `<li><b>Correct &gt; (${u.label}):</b> Omnipod threshold above which positive correction begins.</li>` : ''}
          </ul>
          <button type="button" class="explainer-link-btn" data-action="open-resources" data-topic="overview">Open Guide: Core Ratios &rarr;</button>
        </div>

        ${s.slots.length < 6 ? `
          <button type="button" class="btn-recalc" style="width:100%; justify-content:center; margin-bottom:10px;" data-action="add-slot">
            + Time slot
          </button>
        ` : ''}

        ${s.slots.map((slot, idx) => {
          const durH = getSlotDurationHours(slot.startHour, slot.endHour, s.slots.length);
          const durStr = Number.isInteger(durH) ? `${durH}h` : `${durH.toFixed(1)}h`;
          return `
            <div style="background:var(--bg-well); border-radius:12px; padding:11px 12px; margin-bottom:10px;">
              <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:7px;">
                <span style="font-weight:700; font-size:12.5px; color:var(--blue);">Slot ${idx + 1}</span>
                <div style="display:flex; align-items:center; gap:6px;">
                  <span id="slot-dur-badge-${idx}" class="badge badge-blue" style="font-size:11px; padding:2px 8px;">${durStr}</span>
                  ${s.slots.length > 1 ? `
                    <button type="button" class="btn-ghost" style="padding:2px 8px; font-size:11px; border-radius:7px;" data-action="remove-slot" data-idx="${idx}">Remove</button>
                  ` : ''}
                </div>
              </div>

              ${s.slots.length > 1 ? `
                <div class="slot-time-row">
                  <div class="slot-time-pickers">
                    <select class="slot-time-select set-slot-time" data-idx="${idx}" data-field="startHour" aria-label="Slot ${idx + 1} start time">
                      ${HALF_HOUR_OPTIONS.map(opt => `
                        <option value="${opt.value}" ${Number(slot.startHour) === opt.value ? 'selected' : ''}>${opt.label}</option>
                      `).join('')}
                    </select>
                    <span style="font-size:12px; font-weight:700; color:var(--text-secondary);">to</span>
                    <select class="slot-time-select set-slot-time" data-idx="${idx}" data-field="endHour" aria-label="Slot ${idx + 1} end time">
                      ${HALF_HOUR_OPTIONS.map(opt => `
                        <option value="${opt.value}" ${Number(slot.endHour) === opt.value ? 'selected' : ''}>${opt.label}</option>
                      `).join('')}
                    </select>
                  </div>
                </div>
              ` : ''}

              <div style="display:grid; grid-template-columns:${sepCa ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)'}; gap:8px; font-size:11.5px;">
                <div>
                  <label class="param-field-lbl">ICR (g/U)</label>
                  <input class="text-input set-slot-in" data-idx="${idx}" data-field="icr" type="text" inputmode="decimal" autocomplete="off" placeholder="e.g. ${u.placeholderIcr}" value="${escapeHtml(slot.icr)}" style="padding:8px 10px; font-weight:700;" />
                </div>
                <div>
                  <label class="param-field-lbl">ISF (${u.isfLabel})</label>
                  <input class="text-input set-slot-in" data-idx="${idx}" data-field="isf" type="text" inputmode="decimal" autocomplete="off" placeholder="e.g. ${u.placeholderIsf}" value="${escapeHtml(slot.isf)}" style="padding:8px 10px; font-weight:700;" />
                </div>
                <div>
                  <label class="param-field-lbl">Target (${u.label})</label>
                  <input class="text-input set-slot-in" data-idx="${idx}" data-field="target" type="text" inputmode="decimal" autocomplete="off" placeholder="e.g. ${u.placeholderTarget}" value="${escapeHtml(slot.target)}" style="padding:8px 10px; font-weight:700;" />
                </div>
                ${sepCa ? `
                  <div>
                    <label class="param-field-lbl">Correct &gt; (${u.label})</label>
                    <input class="text-input set-slot-in" data-idx="${idx}" data-field="correctAbove" type="text" inputmode="decimal" autocomplete="off" placeholder="e.g. ${u.placeholderCorrAbove}" value="${escapeHtml(slot.correctAbove)}" style="padding:8px 10px; font-weight:700;" />
                  </div>
                ` : ''}
              </div>
            </div>
          `;
        }).join('')}

        <div id="schedule-24h-status" class="schedule-check-box ${check.valid ? 'is-valid' : 'is-invalid'}">
          ${check.valid ? '✓' : '⚠️'} ${escapeHtml(check.message)}
        </div>
      </div>
    `;
  }

  if (stepNum === 4) {
    return `
      <div class="card param-section-card param-sec-orange" style="margin-top:0;">
        <div class="section-eyebrow eyebrow-orange">${escapeHtml(t(lang, 'stepOf6', { n: 4 }))}</div>
        <div class="card-header-row" style="margin-bottom:4px;">
          <span class="card-title">${escapeHtml(t(lang, 'stepTitle4'))}</span>
          <button type="button" class="module-toggle-btn ${s.fpuEnabled !== false ? 'is-on' : ''}" data-action="toggle-module" data-module="fpuEnabled">
            <span class="toggle-dot"></span> ${s.fpuEnabled !== false ? 'Enabled' : 'Off'}
          </button>
        </div>

        <div class="section-explainer-box">
          <b>What is an FPU?</b> <b>1 Fat-Protein Unit (FPU) = 100 calories</b> from fat and protein (~11g fat or ~25g protein). Heavy fat and protein digest slowly over 3–8 hours and often cause delayed rises hours after eating.
          <ul class="explainer-bullets">
            <li><b>FPU Scale (%):</b> Full Warsaw math treats 1 FPU like 10g of slow carbs (100%). Dietitian Katie Bartel RD recommends starting gently at <b>50%</b> (1 FPU = 5g slow carbs) to avoid late lows.</li>
            <li><b>Fat &amp; Protein Gates:</b> Minimum grams needed before GlucoFox suggests an Extended Bolus—keeping everyday lean meals 100% immediate.</li>
            <li><b>Heavy-Fat Delay (&ge;g):</b> Above 35g fat (pizza/burgers), stomach emptying slows, shifting 25% of meal carbs into the extended portion.</li>
          </ul>
          <button type="button" class="explainer-link-btn" style="color:var(--orange);" data-action="open-resources" data-topic="fpu">
            🎬 Watch 1-Min FPU Video &amp; Guide &rarr;
          </button>
        </div>

        ${s.fpuEnabled !== false ? `
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div>
              <label for="set-fpuScale" class="param-field-lbl">FPU Scale Factor (%)</label>
              <input id="set-fpuScale" class="text-input" type="text" inputmode="decimal" autocomplete="off" value="${Math.round((s.fpuScale ?? 0.5) * 100)}" style="font-weight:700;" />
              <span class="param-field-hint">50% = 5g slow carbs per FPU</span>
            </div>
            <div>
              <label for="set-heavyFat" class="param-field-lbl">Heavy-Fat Delay &ge; (g)</label>
              <input id="set-heavyFat" class="text-input" type="text" inputmode="decimal" autocomplete="off" value="${s.heavyFatThresholdG ?? 35}" style="font-weight:700;" />
              <span class="param-field-hint">Shifts 25% carbs to extended</span>
            </div>
            <div>
              <label for="set-fatTrigger" class="param-field-lbl">Extend Gate: Fat &ge; (g)</label>
              <input id="set-fatTrigger" class="text-input" type="text" inputmode="decimal" autocomplete="off" value="${s.fatTriggerG ?? 15}" style="font-weight:700;" />
              <span class="param-field-hint">Min fat to trigger split</span>
            </div>
            <div>
              <label for="set-protTrigger" class="param-field-lbl">Extend Gate: Prot &ge; (g)</label>
              <input id="set-protTrigger" class="text-input" type="text" inputmode="decimal" autocomplete="off" value="${s.proteinTriggerG ?? 30}" style="font-weight:700;" />
              <span class="param-field-hint">Min protein to trigger split</span>
            </div>
          </div>
        ` : `
          <div class="collapsed-module-note">FPU dosing is turned Off — Fat &amp; Protein fields will stay hidden on the calculator.</div>
        `}
      </div>
    `;
  }

  if (stepNum === 5) {
    return `
      <div class="card param-section-card param-sec-indigo" style="margin-top:0;">
        <div class="section-eyebrow eyebrow-indigo">${escapeHtml(t(lang, 'stepOf6', { n: 5 }))}</div>
        <div class="card-header-row" style="margin-bottom:4px;">
          <span class="card-title">${escapeHtml(t(lang, 'stepTitle5'))}</span>
          <button type="button" class="module-toggle-btn ${s.cgmEnabled !== false ? 'is-on' : ''}" data-action="toggle-module" data-module="cgmEnabled">
            <span class="toggle-dot"></span> ${s.cgmEnabled !== false ? 'Enabled' : 'No CGM / Off'}
          </button>
        </div>

        <div class="section-explainer-box">
          <b>How CGM Trend Arrows work:</b> Each arrow estimates where your blood sugar is heading over the next <b>30 minutes</b> and converts that shift into insulin through your Correction Factor (<b>ISF</b>).
          <ul class="explainer-bullets">
            <li><b>Don't wear a CGM?</b> Switch the toggle above to <b>Off</b>—the arrow bar will disappear completely from your calculator.</li>
            <li><b>All 4 directions are independent:</b> You can make upward additions gentler than downward protections (or enter <b>0</b> on any direction you want ignored).</li>
          </ul>
          <button type="button" class="explainer-link-btn" data-action="open-resources" data-topic="cgm">Open Guide: CGM Trend Arrows &rarr;</button>
        </div>

        ${s.cgmEnabled !== false ? `
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div>
              <label for="set-trendDown" class="param-field-lbl">↘ Falling (&minus; ${u.label})</label>
              <input id="set-trendDown" class="text-input" type="text" inputmode="decimal" autocomplete="off" value="${s.trendDownShift ?? u.defaultTrendMod}" style="font-weight:700;" />
              <span class="param-field-hint">Subtracted from BG (30m)</span>
            </div>
            <div>
              <label for="set-trendDownFast" class="param-field-lbl">↓ Falling Fast (&minus; ${u.label})</label>
              <input id="set-trendDownFast" class="text-input" type="text" inputmode="decimal" autocomplete="off" value="${s.trendDownFastShift ?? u.defaultTrendRap}" style="font-weight:700;" />
              <span class="param-field-hint">Subtracted from BG (30m)</span>
            </div>
            <div>
              <label for="set-trendUp" class="param-field-lbl">↗ Rising (+ ${u.label})</label>
              <input id="set-trendUp" class="text-input" type="text" inputmode="decimal" autocomplete="off" value="${s.trendUpShift ?? u.defaultTrendMod}" style="font-weight:700;" />
              <span class="param-field-hint">Added to BG (30m)</span>
            </div>
            <div>
              <label for="set-trendUpFast" class="param-field-lbl">↑ Rising Fast (+ ${u.label})</label>
              <input id="set-trendUpFast" class="text-input" type="text" inputmode="decimal" autocomplete="off" value="${s.trendUpFastShift ?? u.defaultTrendRap}" style="font-weight:700;" />
              <span class="param-field-hint">Added to BG (30m)</span>
            </div>
          </div>
        ` : `
          <div class="collapsed-module-note">CGM Trend Arrows are turned Off (fingerstick / BGM-only mode).</div>
        `}
      </div>
    `;
  }

  // Step 6: Sensitivity & Activity Modes (−% reductions and +% increases like Sick +25%)
  return `
    <div class="card param-section-card param-sec-green" style="margin-top:0;">
      <div class="section-eyebrow eyebrow-green">${escapeHtml(t(lang, 'stepOf6', { n: 6 }))}</div>
      <div class="card-header-row" style="margin-bottom:4px;">
        <span class="card-title">${escapeHtml(t(lang, 'stepTitle6'))}</span>
        <button type="button" class="module-toggle-btn ${s.sensitivityModesEnabled !== false ? 'is-on' : ''}" data-action="toggle-module" data-module="sensitivityModesEnabled">
          <span class="toggle-dot"></span> ${s.sensitivityModesEnabled !== false ? 'Enabled' : 'Off'}
        </button>
      </div>

      <div class="section-explainer-box">
        <b>Workouts (−%) &amp; Illness / Resistance (+%):</b> Physical activity within 2 hours of eating increases insulin sensitivity (needing less bolus), while illness, stress, or resistant days temporarily increase insulin needs.
        <ul class="explainer-bullets">
          <li><b>Tap <code>−</code> or <code>+</code> on any mode:</b> Use <b>−%</b> for workouts (like <b>Walk −25%</b> or <b>Gym −40%</b>) and <b>+%</b> for resistant days (like <b>Sick +25%</b>). <b>${escapeHtml(t(lang, 'restLabel'))} (0%)</b> is always included automatically.</li>
        </ul>
        <button type="button" class="explainer-link-btn" data-action="open-resources" data-topic="sensitivity">Open Guide: Sensitivity &amp; Sick Days &rarr;</button>
      </div>

      ${s.sensitivityModesEnabled !== false ? `
        <div class="mode-editor-list">
          ${s.sensitivityModes.map((m, idx) => {
            const isPos = Number(m.adjustmentPct) > 0;
            const mag = Math.abs(Math.round(Number(m.adjustmentPct) || 0));
            return `
              <div class="mode-editor-row">
                <input class="text-input set-mode-label" data-idx="${idx}" type="text" placeholder="Mode (e.g. Run, Sick)" value="${escapeHtml(m.label)}" style="padding:8px 10px; font-weight:700;" aria-label="Sensitivity mode ${idx + 1} name" />
                <div class="dir-toggle-group" role="group" aria-label="Decrease or increase">
                  <button type="button" class="dir-btn ${!isPos ? 'active-neg' : ''}" data-action="set-mode-dir" data-idx="${idx}" data-dir="neg" title="Reduce bolus (−%)">&minus;</button>
                  <button type="button" class="dir-btn ${isPos ? 'active-pos' : ''}" data-action="set-mode-dir" data-idx="${idx}" data-dir="pos" title="Increase bolus (+%)">+</button>
                </div>
                <div class="mode-pct-wrap">
                  <input class="text-input set-mode-pct" data-idx="${idx}" data-dir="${isPos ? 'pos' : 'neg'}" type="text" inputmode="decimal" autocomplete="off" placeholder="25" value="${mag}" style="padding:8px 23px 8px 8px; font-weight:700; text-align:right;" aria-label="Sensitivity mode ${idx + 1} percentage" />
                  <span class="mode-pct-suffix">%</span>
                </div>
                <button type="button" class="btn-ghost" style="padding:8px 10px; font-size:12px;" data-action="remove-sensitivity-mode" data-idx="${idx}" aria-label="Remove ${escapeHtml(m.label)}">✕</button>
              </div>
            `;
          }).join('')}
        </div>

        ${s.sensitivityModes.length < 8 ? `
          <button type="button" class="btn-recalc" style="width:100%; justify-content:center;" data-action="add-sensitivity-mode">
            + Sensitivity mode
          </button>
        ` : ''}
      ` : `
        <div class="collapsed-module-note">Sensitivity Modes are turned Off — hidden from the calculator.</div>
      `}
    </div>
  `;
}

function renderPagedSettingsWizardView(isOnboardingSetup = false) {
  const lang = state.lang;
  const steps = getSetupSteps(lang);
  const stepNum = Math.min(6, Math.max(1, Number(state.setupStep) || 1));
  const stepObj = steps[stepNum - 1];
  const prevStep = stepNum > 1 ? steps[stepNum - 2] : null;
  const nextStep = stepNum < 6 ? steps[stepNum] : null;
  const linePct = Math.round(((stepNum - 1) / (steps.length - 1)) * 100);
  const s2Ok = isStep2Valid(state.settings);
  const s3Ok = isStep3Valid(state.settings);
  const arr = dirArrows(lang);

  return `
    <!-- Connected 6-Node Setup Stepper (100% Opaque Circles + Completion Checks on All Steps!) -->
    <div class="card" style="padding:14px 14px 12px;">
      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:12px;">
        <div>
          <div style="font-size:calc(15px * var(--font-scale, 1)); font-weight:800; letter-spacing:-0.015em;">
            ${isOnboardingSetup ? `${escapeHtml(t(lang, 'stepOf6', { n: stepNum }))}: ${escapeHtml(stepNum === 1 ? stepObj.nodeWord : stepObj.title)}` : `${escapeHtml(t(lang, 'navSettings'))}: ${escapeHtml(stepObj.title)}`}
          </div>
          <div style="font-size:calc(11px * var(--font-scale, 1)); color:var(--text-secondary); font-weight:600;">
            ${escapeHtml(t(lang, 'tapCircleHint'))}
          </div>
        </div>
        <span class="badge ${s2Ok && s3Ok ? 'badge-green' : 'badge-blue'}" style="font-size:11px; flex-shrink:0;">
          ${s2Ok && s3Ok ? escapeHtml(t(lang, 'readyBadge')) : `${stepNum} / 6`}
        </span>
      </div>

      <div class="setup-stepper-wrap">
        <div class="setup-stepper-line">
          <div class="setup-stepper-line-fill" style="width:${linePct}%;"></div>
        </div>
        <div class="setup-stepper-nodes">
          ${steps.map(st => {
            const doneFlag = isStepCompleted(st.num, state.settings);
            return `
              <button type="button" class="stepper-node-btn ${st.num === stepNum ? 'active' : ''} ${doneFlag ? 'is-complete' : ''}" data-action="goto-setup-step" data-step="${st.num}">
                <span class="stepper-circle">${doneFlag && st.num !== stepNum ? '✓' : st.num}</span>
                <span class="stepper-lbl">${escapeHtml(st.nodeWord)}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    </div>

    <!-- Single Focused Step Content -->
    ${renderSetupStepContentHtml(stepNum, isOnboardingSetup)}

    <!-- Bottom Step Navigation & Save Controls -->
    ${isOnboardingSetup ? `
      <div class="wizard-footer-row">
        ${prevStep ? `
          <button type="button" class="btn-ghost wizard-nav-btn" data-action="prev-setup-step">
            ${arr.back} ${escapeHtml(prevStep.nodeWord)}
          </button>
        ` : `
          <button type="button" class="btn-ghost wizard-nav-btn" data-action="back-to-entry-flow">
            ${arr.back} ${escapeHtml(t(lang, 'backBtn'))}
          </button>
        `}

        ${nextStep ? `
          <button type="button" class="btn-primary-blue wizard-nav-btn" data-action="next-setup-step">
            ${escapeHtml(t(lang, 'nextBtn'))}: ${escapeHtml(nextStep.nodeWord)} ${arr.next}
          </button>
        ` : `
          <button type="button" class="btn-primary-blue wizard-nav-btn" data-action="save-settings">
            ${escapeHtml(t(lang, 'saveUnlockBtn'))}
          </button>
        `}
      </div>

      ${stepNum >= 3 && stepNum < 6 && s2Ok && s3Ok ? `
        <button type="button" class="btn-ghost" style="width:100%; color:var(--blue); font-weight:700;" data-action="save-settings">
          ${escapeHtml(t(lang, 'unlockNowShortcut'))}
        </button>
      ` : ''}
    ` : `
      <div class="wizard-footer-row">
        ${prevStep ? `
          <button type="button" class="btn-ghost wizard-nav-btn" data-action="prev-setup-step">${arr.back} ${escapeHtml(prevStep.nodeWord)}</button>
        ` : `
          <button type="button" class="btn-ghost wizard-nav-btn" data-action="nav" data-target="calc">${arr.back} ${escapeHtml(t(lang, 'navCalc'))}</button>
        `}

        ${nextStep ? `
          <button type="button" class="btn-ghost wizard-nav-btn" style="color:var(--blue); font-weight:700;" data-action="next-setup-step">${escapeHtml(nextStep.nodeWord)} ${arr.next}</button>
        ` : `
          <button type="button" class="btn-ghost wizard-nav-btn" data-action="goto-setup-step" data-step="1">${escapeHtml(steps[0].nodeWord)} &crarr;</button>
        `}
      </div>

      <button type="button" class="btn-primary-blue" data-action="save-settings">
        ${escapeHtml(t(lang, 'saveSettingsBtn'))}
      </button>
    `}
  `;
}

function renderModalHtml() {
  if (state.modal === 'calcDetails') {
    return renderCalcDetailsModalHtml();
  }
  if (state.modal === 'confirmErase') {
    return `
      <div class="modal-backdrop-centered" data-action="close-modal-bg">
        <div class="modal-card-centered" style="padding-top:16px;" role="dialog" aria-modal="true">
          <div class="card-title" style="color:var(--rose); margin-bottom:8px;">Erase All GlucoFox Data?</div>
          <p style="font-size:13px; color:var(--text-secondary); line-height:1.45; margin:0 0 16px;">
            This permanently deletes your saved ratios and settings from this device and from your personal Google Drive <code>appDataFolder</code> (if connected).
          </p>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <button type="button" class="btn-ghost" data-action="close-modal">Cancel</button>
            <button type="button" class="btn-danger-ghost" data-action="confirm-erase-all">Erase Everything</button>
          </div>
        </div>
      </div>
    `;
  }
  return '';
}

function renderCalcDetailsModalHtml() {
  const s = state.settings;
  const res = calculateBolus(state.inputs, s);
  const u = res.unitConfig;
  const fpuScalePct = Math.round(s.fpuScale * 100);
  const gramsPerFpu = Math.round(10 * s.fpuScale * 10) / 10;
  const hasModeChange = res.activeAdjustmentPct !== 0;
  const modePlainSummary = hasModeChange
    ? `${res.activeModeLabel} (${formatSignedPct(res.activeAdjustmentPct)})`
    : `${t(state.lang, 'restLabel')} (no change)`;

  const exactFatKcal = Math.round(res.fat * 9 * 10) / 10;
  const exactProtKcal = Math.round(res.protein * 4 * 10) / 10;
  const exactFpKcal = Math.round((exactFatKcal + exactProtKcal) * 10) / 10;

  // Step 1 (FIRST): Regular Meal Carbs (Food Insulin)
  let step1CarbMathHtml = '';
  if (res.carbs === 0) {
    step1CarbMathHtml = `No regular meal carbohydrates entered &rarr; <b>0.00 U</b>.`;
  } else if (hasModeChange) {
    step1CarbMathHtml = `
      ${res.carbs}g meal carbs &rarr; adjusted by <b>${escapeHtml(res.activeModeLabel)} (${formatSignedPct(res.activeAdjustmentPct)})</b> = <b>${res.adjustedRegularCarbs} g carbs</b><br/>
      ${res.adjustedRegularCarbs}g &divide; ${res.slot.icr}g per unit = <b>${res.regularCarbExactU.toFixed(2)} U for meal carbs</b>
    `;
  } else {
    step1CarbMathHtml = `
      ${res.carbs}g meal carbs &divide; ${res.slot.icr}g per unit = <b>${res.regularCarbExactU.toFixed(2)} U for meal carbs</b>
    `;
  }

  // Step 2 (SECOND): Slow Fat & Protein Add-On (FPUs)
  let step2FpuMathHtml = '';
  if (!res.fpuEnabled) {
    step2FpuMathHtml = `Fat &amp; protein extended dosing is turned off in Settings &rarr; <b>+0.00 U</b>.`;
  } else if (res.fat === 0 && res.protein === 0) {
    step2FpuMathHtml = `No fat or protein entered for this meal &rarr; <b>+0.00 U</b>.`;
  } else if (res.shouldExtend) {
    const plainReasons = [];
    if (res.fat >= s.fatTriggerG) plainReasons.push(`${res.fat}g fat meets your ${s.fatTriggerG}g threshold`);
    if (res.protein >= s.proteinTriggerG) plainReasons.push(`${res.protein}g protein meets your ${s.proteinTriggerG}g threshold`);
    if (res.carbs < 10 && res.fpus >= 1.5) plainReasons.push(`low-carb protein meal with ${res.fpus.toFixed(2)} FPUs`);
    const modeTail = hasModeChange
      ? ` &rarr; adjusted by <b>${escapeHtml(res.activeModeLabel)} (${formatSignedPct(res.activeAdjustmentPct)})</b> = <b>+${res.adjustedFpuCarbs} g</b>`
      : '';
    step2FpuMathHtml = `
      (${res.fat}g fat &times; 9) + (${res.protein}g protein &times; 4) = ${exactFatKcal} + ${exactProtKcal} = <b>${exactFpKcal} calories</b> &rarr; <b>${res.fpus.toFixed(2)} FPUs</b><br/>
      Split activated (${plainReasons.join(' &amp; ')}): ${res.fpus.toFixed(2)} FPUs &times; ${gramsPerFpu}g = <b>+${res.scaledFpuCarbs} g slow carbs</b>${modeTail}<br/>
      ${res.adjustedFpuCarbs}g &divide; ${res.slot.icr}g per unit = <b>+${res.fpuExactU.toFixed(2)} U for fat &amp; protein</b>
      <span style="display:block; margin-top:3px; font-size:11.5px; color:var(--text-secondary);"><i>Combined food insulin (Step 1 + Step 2) = <b>${res.rawMealExactU.toFixed(2)} U</b> (${res.effectiveCarbs}g total effective carbs).</i></span>
    `;
  } else {
    step2FpuMathHtml = `
      (${res.fat}g fat &times; 9) + (${res.protein}g protein &times; 4) = <b>${exactFpKcal} calories (${res.fpus.toFixed(2)} FPUs)</b><br/>
      Below your extended-split threshold (starts at ${s.fatTriggerG}g fat or ${s.proteinTriggerG}g protein) &rarr; <b>+0.00 U added</b>.
    `;
  }

  // Step 3: Plain-English Blood Sugar, CGM Arrow & Active IOB Explanation
  const step3RuleText = res.cgmEnabled
    ? 'Look 30 minutes ahead using your CGM trend arrow, compare against your Target using your Sensitivity Factor, and subtract any leftover correction insulin (IOB).'
    : 'Compare your current blood sugar against your Target using your Sensitivity Factor, then subtract any leftover correction insulin (IOB).';

  let corrMathHtml = '';
  if (!res.hasBgOrTrend) {
    corrMathHtml = res.iob > 0
      ? `No blood sugar entered; subtracting your <b>${res.iob} U</b> of active correction insulin = <b>−${res.iob.toFixed(2)} U</b>.`
      : `No blood sugar or CGM arrow shift entered &rarr; <b>0.00 U</b>.`;
  } else {
    const projFmt = formatBgNumber(res.projectedBg, res.bgUnit);
    const targFmt = formatBgNumber(res.slot.target, res.bgUnit);
    const caFmt = formatBgNumber(res.slot.correctAbove, res.bgUnit);
    const startBgText = res.bg > 0
      ? `${formatBgNumber(res.bg, res.bgUnit)} ${u.label} now`
      : `${targFmt} ${u.label} target baseline`;

    let expectedBgLine = '';
    if (res.cgmEnabled && res.trendDelta !== 0) {
      const signSym = res.trendDelta > 0 ? '+' : '−';
      const shiftAmt = formatBgNumber(Math.abs(res.trendDelta), res.bgUnit);
      expectedBgLine = `${startBgText} ${signSym} ${shiftAmt} ${u.label} (${res.trendArrow} arrow) = <b>${projFmt} ${u.label} expected in 30 min</b>`;
    } else {
      expectedBgLine = `Blood sugar = <b>${projFmt} ${u.label}</b>${res.cgmEnabled ? ' (steady arrow)' : ''}`;
    }

    if (res.projectedBg > res.slot.correctAbove) {
      const pointsAbove = formatBgNumber(res.projectedBg - res.slot.target, res.bgUnit);
      const rawDiffU = (res.projectedBg - res.slot.target) / res.slot.isf;
      if (res.iob > 0) {
        const iobLine = rawDiffU > res.iob
          ? `+${rawDiffU.toFixed(2)} U &minus; ${res.iob} U active insulin (IOB) = <b>+${res.corrExactU.toFixed(2)} U correction</b>`
          : `Your <b>${res.iob} U</b> of active insulin already covers the +${rawDiffU.toFixed(2)} U correction &rarr; <b>0.00 U added</b>`;
        corrMathHtml = `${expectedBgLine}<br/>${pointsAbove} ${u.label} above your ${targFmt} target &divide; ${res.slot.isf} sensitivity = +${rawDiffU.toFixed(2)} U<br/>${iobLine}`;
      } else {
        corrMathHtml = `${expectedBgLine}<br/>${pointsAbove} ${u.label} above your ${targFmt} target &divide; ${res.slot.isf} sensitivity = <b>+${res.corrExactU.toFixed(2)} U correction</b>`;
      }
    } else if (res.projectedBg < res.slot.target && s.reverseCorrection) {
      const pointsBelow = formatBgNumber(res.slot.target - res.projectedBg, res.bgUnit);
      const rawDiffU = (res.projectedBg - res.slot.target) / res.slot.isf;
      const iobTail = res.iob > 0
        ? `<br/>${rawDiffU.toFixed(2)} U &minus; ${res.iob} U active insulin (IOB) = <b>${res.corrExactU.toFixed(2)} U total reduction</b>`
        : '';
      corrMathHtml = `${expectedBgLine}<br/>${pointsBelow} ${u.label} below your ${targFmt} target &divide; ${res.slot.isf} sensitivity = <b>${rawDiffU.toFixed(2)} U</b> gentle meal reduction${iobTail}`;
    } else {
      const zoneText = res.usesSeparateCorrectAbove ? `${targFmt}–${caFmt} ${u.label}` : `${targFmt} ${u.label}`;
      const iobTail = res.iob > 0
        ? `, minus ${res.iob} U active insulin = <b>${res.corrExactU.toFixed(2)} U</b>.`
        : ` &rarr; <b>0.00 U added</b>.`;
      corrMathHtml = `${expectedBgLine}<br/>Within your target zone (${zoneText}), so no high-sugar correction is needed${iobTail}`;
    }
  }

  const corrSignedDisplay = res.corrExactU > 0 ? `+${res.corrExactU.toFixed(2)} U` : `${res.corrExactU.toFixed(2)} U`;

  // Step 4: Plain-English Total Bolus & Safety Checks
  const foodBreakdownStr = res.fpuExactU > 0
    ? `${res.regularCarbExactU.toFixed(2)} U (carbs) + ${res.fpuExactU.toFixed(2)} U (fat &amp; protein)`
    : `${res.regularCarbExactU.toFixed(2)} U (food)`;
  let step4MathHtml = '';
  if (res.rawMealExactU === 0 && res.corrExactU === 0) {
    step4MathHtml = `0.00 U (food) + 0.00 U (blood sugar) = <b>0.00 U</b>`;
  } else if (res.rawMealExactU + res.corrExactU <= 0) {
    step4MathHtml = `${foodBreakdownStr} &minus; ${Math.abs(res.corrExactU).toFixed(2)} U (blood sugar reduction) is at or below zero &rarr; <b>0.00 U recommended</b>.`;
  } else {
    const corrPartStr = res.corrExactU >= 0
      ? `+ ${res.corrExactU.toFixed(2)} U (blood sugar)`
      : `&minus; ${Math.abs(res.corrExactU).toFixed(2)} U (blood sugar reduction)`;
    const safetyTail = res.isCappedByMaxBolus
      ? `<br/><b style="color:var(--rose);">Stopped at your ${formatDoseU(res.maxBolusU, res.stepU)} U Maximum Bolus safety limit &rarr; ${formatDoseU(res.totalBolusU, res.stepU)} U</b>`
      : `<br/><span style="color:var(--green); font-weight:600;">✓ Within your ${res.maxBolusU} U safety limit</span>`;
    step4MathHtml = `
      ${foodBreakdownStr} ${corrPartStr} = ${res.unroundedTotalU.toFixed(2)} U<br/>
      Rounded down to your ${res.stepU} U device step = <b>${formatDoseU(res.uncappedBolusU, res.stepU)} U</b>${safetyTail}
    `;
  }

  // Step 5: Plain-English Delivery Timing (Pump Extended Split vs. Pen Split-Dose Timeline)
  let splitRuleText = 'No extended fat-protein split is needed for this meal, so the entire dose is taken right away.';
  let splitMathHtml = `<span style="color:var(--blue); font-weight:700;">● Take Right Now (100%): ${formatDoseU(res.nowU, res.stepU)} U</span>`;
  if (res.shouldExtend && res.totalBolusU > 0 && res.extU > 0) {
    const isHeavyFat = res.fat >= s.heavyFatThresholdG;
    const carbUpfrontPct = isHeavyFat ? Math.round(s.upfrontCarbFraction * 100) : 100;
    const carbExtPct = 100 - carbUpfrontPct;
    if (res.isPenMode) {
      splitRuleText = 'Because insulin pens deliver discrete shots rather than a continuous pump drip, GlucoFox translates your extended split into a timed follow-up pen injection (Campbell et al., Diabetes Care 2016; ISPAD / Katie Bartel RD) so rapid pen insulin peaks right as slow fat & protein digest.';
      splitMathHtml = res.penTimeline.map(shot => {
        const col = shot.kind === 'delayed' ? 'var(--orange)' : 'var(--blue)';
        const clockHint = shot.kind === 'now'
          ? shot.timingDetail
          : `set timer for ${formatApproxClockWindow(shot.offsetHoursMin, shot.offsetHoursMax)} · check CGM/BG first`;
        return `<span style="color:${col}; font-weight:700;">● Dose ${shot.doseNum} (${escapeHtml(shot.whenBadge)}): ${formatDoseU(shot.units, res.stepU)} U</span> <span style="font-size:11.5px; color:var(--text-secondary);">— ${escapeHtml(clockHint)}</span>`;
      }).join('<br/>');
    } else {
      splitRuleText = isHeavyFat
        ? `Extra-high-fat meal (${res.fat}g fat ≥ ${s.heavyFatThresholdG}g): because heavy fat slows stomach digestion, ${carbUpfrontPct}% of your regular carbs (plus any blood sugar correction) go in Right Now at first bite, and the remaining ${carbExtPct}% of carbs + all slow fat-protein insulin extend over ${res.durationLabel}.`
        : `100% of your regular carbs and 100% of any blood sugar correction go in Right Now, while the slow fat-protein insulin delivers gradually over ${res.durationLabel} (rounded to the nearest 5% pump split).`;
      splitMathHtml = `
        <span style="color:var(--blue); font-weight:700;">● Take Right Now (${res.nowPct}%): ${formatDoseU(res.nowU, res.stepU)} U</span><br/>
        <span style="color:var(--orange); font-weight:700;">● Deliver Extended (${res.extPct}%): ${formatDoseU(res.extU, res.stepU)} U</span> gradually over <b>${escapeHtml(res.durationLabel)}</b>
      `;
    }
  }

  const targetSummary = res.usesSeparateCorrectAbove
    ? `${formatBgNumber(res.slot.target, res.bgUnit)} ${u.label} (corrects > ${formatBgNumber(res.slot.correctAbove, res.bgUnit)})`
    : `${formatBgNumber(res.slot.target, res.bgUnit)} ${u.label}`;

  const bgSummaryParts = [];
  bgSummaryParts.push(res.bg > 0 ? `${formatBgNumber(res.bg, res.bgUnit)} ${u.label}` : 'No BG');
  if (res.cgmEnabled) bgSummaryParts.push(`Arrow ${res.trendArrow}`);
  if (res.iob > 0) bgSummaryParts.push(`${res.iob} U IOB`);

  return `
    <div class="modal-backdrop-centered" data-action="close-modal-bg">
      <div class="modal-card-centered" role="dialog" aria-modal="true" aria-label="How Your Bolus Was Calculated">
        <div class="calc-modal-header">
          <div>
            <div class="card-title">How Your Bolus Was Calculated</div>
            <div style="font-size:11.5px; color:var(--text-secondary);">Time slot: ${escapeHtml(res.slot.label)}</div>
          </div>
          <button type="button" class="btn-ghost" style="padding:6px 12px;" data-action="close-modal">Close</button>
        </div>

        <div class="calc-step-box">
          <div class="calc-step-head">
            <span class="calc-step-title">Your Settings &amp; What You Entered</span>
          </div>
          <div class="calc-param-grid">
            <div>Carb Ratio: <b>1 U per ${res.slot.icr}g</b></div>
            <div>Sensitivity: <b>${res.slot.isf} ${u.isfLabel}</b></div>
            <div>Target Sugar: <b>${targetSummary}</b></div>
            <div>Step / Limit: <b>${res.stepU} U / ${res.maxBolusU} U max</b></div>
            <div>FPU Setting: <b>${res.fpuEnabled ? `${fpuScalePct}% (${gramsPerFpu}g / FPU)` : 'Off'}</b></div>
            <div>Active Mode: <b>${escapeHtml(modePlainSummary)}</b></div>
            <div>Meal Entered: <b>${res.carbs}g C · ${res.fat}g F · ${res.protein}g P</b></div>
            <div>Glucose / IOB: <b>${escapeHtml(bgSummaryParts.join(' · '))}</b></div>
          </div>
        </div>

        <div class="calc-step-box">
          <div class="calc-step-head">
            <span class="calc-step-title">1. Regular Meal Carbs (Food Insulin)</span>
            <span class="calc-step-val">${res.regularCarbExactU.toFixed(2)} U</span>
          </div>
          <div class="calc-formula-line">Start with the total carbohydrates in your meal, adjust up or down if an activity or sick-day mode is selected, and divide by your Carb Ratio.</div>
          <div class="calc-math-line">${step1CarbMathHtml}</div>
        </div>

        <div class="calc-step-box">
          <div class="calc-step-head">
            <span class="calc-step-title">2. Slow Fat &amp; Protein Add-On (FPUs)</span>
            <span class="calc-step-val">+${res.fpuExactU.toFixed(2)} U</span>
          </div>
          <div class="calc-formula-line">Every 100 calories from fat (9 cal/g) and protein (4 cal/g) equals 1 FPU, which adds ${gramsPerFpu}g of slow-digesting carbs at your ${fpuScalePct}% setting once a rich meal passes your fat or protein threshold.</div>
          <div class="calc-math-line">${step2FpuMathHtml}</div>
        </div>

        <div class="calc-step-box">
          <div class="calc-step-head">
            <span class="calc-step-title">3. Blood Sugar${res.cgmEnabled ? ', CGM Arrow' : ''} &amp; Active Insulin</span>
            <span class="calc-step-val">${corrSignedDisplay}</span>
          </div>
          <div class="calc-formula-line">${escapeHtml(step3RuleText)}</div>
          <div class="calc-math-line">${corrMathHtml}</div>
        </div>

        <div class="calc-step-box">
          <div class="calc-step-head">
            <span class="calc-step-title">4. Total Dose &amp; Safety Limit</span>
            <span class="calc-step-val">${formatDoseU(res.totalBolusU, res.stepU)} U</span>
          </div>
          <div class="calc-formula-line">Combine food insulin and blood sugar adjustment, round down to your ${res.stepU} U dosing step (never rounding up), and check your ${res.maxBolusU} U safety limit.</div>
          <div class="calc-math-line">${step4MathHtml}</div>
        </div>

        <div class="calc-step-box" style="margin-bottom:10px;">
          <div class="calc-step-head">
            <span class="calc-step-title">5. ${res.isPenMode ? 'Pen Injection Timeline' : 'Immediate vs. Extended Timing'}</span>
            <span class="calc-step-val">${formatDoseU(res.nowU, res.stepU)}U / ${formatDoseU(res.extU, res.stepU)}U</span>
          </div>
          <div class="calc-formula-line">${escapeHtml(splitRuleText)}</div>
          <div class="calc-math-line">${splitMathHtml}</div>
        </div>

        <button type="button" class="btn-ghost" style="width:100%; margin-bottom:8px; color:var(--blue); font-weight:700;" data-action="open-guide-from-modal" data-topic="overview">
          📖 Read Full Guide &amp; Worked Example
        </button>

        <button type="button" class="btn-primary-blue" data-action="close-modal">Done</button>
      </div>
    </div>
  `;
}

function renderApp() {
  const root = document.getElementById('app');
  if (!root) return;

  if (!state.settings.consentAccepted) {
    if (state.view === 'resources') {
      root.innerHTML = `
        <div class="app-shell">
          ${renderTopHeaderAndMenu(true)}
          ${renderResourcesLibraryViewHtml(
            state.resourceTopic,
            'welcome',
            t(state.lang, 'returnToWelcome'),
            true,
            state.lang,
            t(state.lang, 'clinicianViewBadge')
          )}
        </div>
      `;
      renderModalLayer();
      bindViewEvents();
      return;
    }
    root.innerHTML = renderConsentGateView();
    renderModalLayer();
    bindViewEvents();
    return;
  }

  const steps = getSetupSteps(state.lang);
  const unlocked = isProfileUnlocked();
  if (!unlocked) {
    const stepObj = steps[Math.min(6, Math.max(1, state.setupStep)) - 1];
    const bodyHtml =
      state.view === 'resources'
        ? renderResourcesLibraryViewHtml(
            state.resourceTopic,
            'settings',
            t(state.lang, 'returnToSetup', { n: stepObj.num, name: stepObj.nodeWord }),
            true,
            state.lang
          )
        : renderPagedSettingsWizardView(true);
    root.innerHTML = `
      <div class="app-shell">
        ${renderTopHeaderAndMenu(true)}
        ${bodyHtml}
      </div>
    `;
    renderModalLayer();
    bindViewEvents();
    return;
  }

  let bodyHtml = '';
  if (state.view === 'resources') {
    const fromSettings = state.resourceReturnView === 'settings';
    const retTarget = fromSettings ? 'settings' : 'calc';
    const retLabel = fromSettings ? t(state.lang, 'returnToSettings') : t(state.lang, 'backToCalc');
    bodyHtml = renderResourcesLibraryViewHtml(state.resourceTopic, retTarget, retLabel, fromSettings, state.lang);
  } else if (state.view === 'settings') {
    bodyHtml = renderPagedSettingsWizardView(false);
  } else {
    bodyHtml = renderCalculatorView();
  }

  root.innerHTML = `
    <div class="app-shell">
      ${renderTopHeaderAndMenu(false)}
      ${bodyHtml}
    </div>
  `;
  renderModalLayer();
  bindViewEvents();
}

function updateLiveResultOnly() {
  const res = calculateBolus(state.inputs, state.settings);
  updateTrendAndWarningsInPlace(res);
  const container = document.getElementById('result-card-container');
  if (!container) return;
  const statusPill = getStatusPillHtml(res);
  const maxAxisH = res.extendHours > 0 ? res.extendHours : 4;
  const ticks = [];
  for (let h = 0; h <= maxAxisH; h++) ticks.push(`<span>${h}h</span>`);
  const corrStr = getCorrSummaryStr(res);
  container.innerHTML = renderResultCardInner(res, corrStr, statusPill, ticks);
}

function bindViewEvents() {
  const chk1 = document.getElementById('chk-consent-1');
  const btnNextMed = document.getElementById('btn-next-medical');
  if (chk1) {
    chk1.addEventListener('change', () => {
      state.consentCheck1 = chk1.checked;
      if (btnNextMed) btnNextMed.disabled = !state.consentCheck1;
    });
  }

  const chk2 = document.getElementById('chk-consent-2');
  const btnAccept = document.getElementById('btn-accept-consent');
  if (chk2) {
    chk2.addEventListener('change', () => {
      state.consentCheck2 = chk2.checked;
      if (btnAccept) btnAccept.disabled = !state.consentCheck2;
    });
  }

  document.querySelectorAll('[data-role="lang-picker"]').forEach(sel => {
    sel.addEventListener('change', e => {
      if (state.view === 'settings' || (!isProfileUnlocked() && state.view !== 'resources')) {
        syncDraftSettingsFromDom();
      }
      const nextLang = e.target.value;
      if (LANGUAGE_OPTIONS.some(l => l.id === nextLang)) {
        state.lang = nextLang;
        localStorage.setItem('glucofox_lang', nextLang);
        applyDisplayAndAccessibility();
        renderApp();
      }
    });
  });

  const topicSelect = document.getElementById('sel-learning-topic');
  if (topicSelect) {
    topicSelect.addEventListener('change', e => {
      state.resourceTopic = normalizeResourceTopic(e.target.value);
      renderApp();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  const fileImport = document.getElementById('file-import-json');
  if (fileImport) {
    fileImport.addEventListener('change', async e => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const imported = parseImportedProfileJson(text);
        const check = validateClinicalProfile(imported);
        state.settings = saveLocalProfile({
          ...imported,
          setupCompleted: check.valid
        });
        if (check.valid) {
          state.completedSteps = [1, 2, 3, 4, 5, 6];
          state.setupStep = 1;
          state.resourceTopic = 'glossary';
        }
        state.inputs.slotId = detectTimeSlotId(new Date(), state.settings);
        state.view = check.valid ? 'calc' : 'settings';
        renderApp();
        showToast(check.valid ? 'Profile restored!' : 'Backup loaded — review settings and save.');
      } catch (err) {
        showToast(err.message || 'Could not import backup');
      }
    });
  }

  const mapInputs = [
    ['in-bg', 'bg'],
    ['in-iob', 'iob'],
    ['in-carbs', 'carbs'],
    ['in-fat', 'fat'],
    ['in-protein', 'protein']
  ];
  mapInputs.forEach(([id, field]) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', e => {
        state.inputs[field] = e.target.value.replace(',', '.');
        updateLiveResultOnly();
      });
    }
  });

  document.querySelectorAll('.set-slot-time').forEach(sel => {
    sel.addEventListener('change', () => {
      updateScheduleCheckInPlace();
    });
  });
}

// Global Click Delegation
document.addEventListener('click', async e => {
  const well = e.target.closest('[data-focus-input]');
  if (well && e.target.tagName !== 'INPUT') {
    const targetInput = document.getElementById(well.dataset.focusInput);
    if (targetInput && document.activeElement !== targetInput) {
      targetInput.focus();
    }
    return;
  }

  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;

  if (action === 'next-entry-step') {
    if (state.entryStep === 4 && !state.consentCheck1) return;
    state.entryStep = Math.min(5, (Number(state.entryStep) || 1) + 1);
    renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (action === 'prev-entry-step') {
    state.entryStep = Math.max(1, (Number(state.entryStep) || 1) - 1);
    renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (action === 'pick-entry-lang') {
    const nextLang = btn.dataset.lang;
    if (LANGUAGE_OPTIONS.some(l => l.id === nextLang)) {
      state.lang = nextLang;
      localStorage.setItem('glucofox_lang', nextLang);
      applyDisplayAndAccessibility();
      renderApp();
    }
  } else if (action === 'accept-consent') {
    if (!state.consentCheck1 || !state.consentCheck2) return;
    state.settings.consentAccepted = true;
    state.settings.consentTimestamp = new Date().toISOString();
    state.setupStep = 1;
    state.completedSteps = [];
    saveLocalProfile(state.settings);
    renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (action === 'nav') {
    if (state.view === 'settings' || (!isProfileUnlocked() && state.view !== 'resources' && state.settings.consentAccepted)) {
      syncDraftSettingsFromDom();
    }
    const target = btn.dataset.target;
    if (target === 'welcome') {
      state.view = 'calc';
      state.resourceTopic = 'glossary';
      renderApp();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (target === 'resources') {
      if (state.view !== 'resources') {
        state.resourceReturnView = 'calc';
      }
      // Reset Resources tab to the All-Guides Glossary overview
      state.resourceTopic = 'glossary';
    } else if (target === 'settings' && isProfileUnlocked() && state.view !== 'resources') {
      // Opening Settings from main menu starts cleanly at Step 1 (Intro)
      state.setupStep = 1;
    }
    state.view = target;
    renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (action === 'open-guest-resources') {
    state.resourceTopic = 'glossary';
    state.view = 'resources';
    renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (action === 'open-settings-step') {
    if (state.view === 'settings' || (!isProfileUnlocked() && state.view !== 'resources')) syncDraftSettingsFromDom();
    state.setupStep = Math.min(6, Math.max(1, Number(btn.dataset.step) || 1));
    state.view = 'settings';
    renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (action === 'goto-setup-step') {
    syncDraftSettingsFromDom();
    state.setupStep = Math.min(6, Math.max(1, Number(btn.dataset.step) || 1));
    renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (action === 'prev-setup-step') {
    syncDraftSettingsFromDom();
    state.setupStep = Math.max(1, state.setupStep - 1);
    renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (action === 'back-to-entry-flow') {
    state.settings.consentAccepted = false;
    state.entryStep = 5;
    saveLocalProfile(state.settings);
    renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (action === 'next-setup-step') {
    syncDraftSettingsFromDom();
    if (!isProfileUnlocked()) {
      if (state.setupStep === 2 && !isStep2Valid(state.settings)) {
        showToast('Enter your Max Single Bolus Safety Cap (0.5 – 60 U) first.');
        document.getElementById('set-maxBolus')?.focus();
        return;
      }
      if (state.setupStep === 3 && !isStep3Valid(state.settings)) {
        const tempCheck = validateClinicalProfile({ ...state.settings, maxBolusU: state.settings.maxBolusU || 10 });
        showToast(tempCheck.reason || 'Complete all required ratio fields across 24 hours first.');
        return;
      }
    }
    // Mark current step completed (including Intro, FPU, CGM, Modes) when pressing Next!
    markStepComplete(state.setupStep);
    state.setupStep = Math.min(6, state.setupStep + 1);
    renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (action === 'set-equipment') {
    syncDraftSettingsFromDom();
    const eqId = btn.dataset.equip;
    const eqObj = EQUIPMENT_OPTIONS.find(x => x.id === eqId);
    if (eqObj) {
      state.settings.equipmentType = eqObj.id;
      state.settings.bolusStepU = eqObj.defaultStepU;
      if (!eqObj.usesSeparateCorrectAbove) {
        state.settings.slots = state.settings.slots.map(s => ({
          ...s,
          correctAbove: s.target !== '' ? s.target : s.correctAbove
        }));
      }
      renderApp();
    }
  } else if (action === 'open-resources') {
    if (state.view === 'settings' || !isProfileUnlocked()) syncDraftSettingsFromDom();
    state.resourceReturnView = state.view === 'calc' && isProfileUnlocked() ? 'calc' : 'settings';
    state.resourceTopic = normalizeResourceTopic(btn.dataset.topic || 'glossary');
    state.view = 'resources';
    renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (action === 'pick-resource-chapter') {
    state.resourceTopic = normalizeResourceTopic(btn.dataset.topic || 'glossary');
    renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (action === 'toggle-module') {
    syncDraftSettingsFromDom();
    const modKey = btn.dataset.module;
    if (['fpuEnabled', 'cgmEnabled', 'sensitivityModesEnabled'].includes(modKey)) {
      state.settings[modKey] = state.settings[modKey] === false;
      renderApp();
    }
  } else if (action === 'set-mode-dir') {
    syncDraftSettingsFromDom();
    const idx = Number(btn.dataset.idx);
    const dir = btn.dataset.dir;
    if (state.settings.sensitivityModes[idx]) {
      const mag = Math.abs(Math.round(Number(state.settings.sensitivityModes[idx].adjustmentPct) || 20)) || 20;
      state.settings.sensitivityModes[idx].adjustmentPct = dir === 'pos' ? Math.min(100, mag) : -Math.min(85, mag);
      renderApp();
    }
  } else if (action === 'add-sensitivity-mode') {
    syncDraftSettingsFromDom();
    if (state.settings.sensitivityModes.length >= 8) return;
    state.settings.sensitivityModes.push({
      id: `mode_${Date.now().toString(36)}`,
      label: '',
      adjustmentPct: -20
    });
    renderApp();
  } else if (action === 'remove-sensitivity-mode') {
    syncDraftSettingsFromDom();
    const idx = Number(btn.dataset.idx);
    const removed = state.settings.sensitivityModes[idx];
    state.settings.sensitivityModes.splice(idx, 1);
    if (removed && state.inputs.activity === removed.id) {
      state.inputs.activity = 'none';
    }
    renderApp();
  } else if (action === 'pick-slot') {
    state.inputs.slotId = btn.dataset.slot;
    state.inputs.slotManualOverride = true;
    updateHeaderSlotBadgeInPlace();
    updateLiveResultOnly();
  } else if (action === 'pick-trend') {
    state.inputs.trend = btn.dataset.trend;
    document.querySelectorAll('[data-action="pick-trend"]').forEach(b => {
      b.classList.toggle('selected', b.dataset.trend === state.inputs.trend);
    });
    updateLiveResultOnly();
  } else if (action === 'pick-act') {
    state.inputs.activity = btn.dataset.act;
    document.querySelectorAll('[data-action="pick-act"]').forEach(b => {
      b.classList.toggle('selected', b.dataset.act === state.inputs.activity);
    });
    updateLiveResultOnly();
  } else if (action === 'clear-inputs') {
    state.inputs.bg = '';
    state.inputs.trend = 'flat';
    state.inputs.iob = '';
    state.inputs.carbs = '';
    state.inputs.fat = '';
    state.inputs.protein = '';
    state.inputs.activity = 'none';
    ['in-bg', 'in-iob', 'in-carbs', 'in-fat', 'in-protein'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    document.querySelectorAll('[data-action="pick-trend"]').forEach(b => {
      b.classList.toggle('selected', b.dataset.trend === 'flat');
    });
    document.querySelectorAll('[data-action="pick-act"]').forEach(b => {
      b.classList.toggle('selected', b.dataset.act === 'none');
    });
    updateHeaderSlotBadgeInPlace();
    updateLiveResultOnly();
  } else if (action === 'sync-clock') {
    state.inputs.slotManualOverride = false;
    state.inputs.slotId = detectTimeSlotId(new Date(), state.settings);
    updateHeaderSlotBadgeInPlace();
    updateLiveResultOnly();
    showToast('Synced to current time slot');
  } else if (action === 'open-calc-details') {
    state.modal = 'calcDetails';
    renderModalLayer();
  } else if (action === 'open-guide-from-modal') {
    state.modal = null;
    state.resourceReturnView = 'calc';
    state.resourceTopic = normalizeResourceTopic(btn.dataset.topic || 'overview');
    state.view = 'resources';
    renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (action === 'open-confirm-erase') {
    state.modal = 'confirmErase';
    renderModalLayer();
  } else if (action === 'confirm-erase-all') {
    await eraseAllLocalAndCloudData();
    state.settings = createBlankProfile('mgdl');
    state.driveUser = null;
    state.consentCheck1 = false;
    state.consentCheck2 = false;
    state.entryStep = 1;
    state.setupStep = 1;
    state.completedSteps = [];
    state.resourceTopic = 'glossary';
    state.modal = null;
    state.view = 'calc';
    renderApp();
    showToast('All local and Drive data erased');
  } else if (action === 'close-modal') {
    state.modal = null;
    renderModalLayer();
  } else if (action === 'close-modal-bg') {
    if (e.target === btn) {
      state.modal = null;
      renderModalLayer();
    }
  } else if (action === 'set-theme') {
    if (state.view === 'settings' || (!isProfileUnlocked() && state.view !== 'resources')) syncDraftSettingsFromDom();
    state.theme = btn.dataset.theme;
    localStorage.setItem('glucofox_theme', state.theme);
    applyDisplayAndAccessibility();
    renderApp();
  } else if (action === 'set-fontsize') {
    if (state.view === 'settings' || (!isProfileUnlocked() && state.view !== 'resources')) syncDraftSettingsFromDom();
    state.fontSize = btn.dataset.size || 'std';
    localStorage.setItem('glucofox_fontsize', state.fontSize);
    applyDisplayAndAccessibility();
    renderApp();
  } else if (action === 'toggle-contrast') {
    if (state.view === 'settings' || (!isProfileUnlocked() && state.view !== 'resources')) syncDraftSettingsFromDom();
    state.highContrast = Boolean(btn.checked);
    localStorage.setItem('glucofox_contrast', state.highContrast ? 'high' : 'auto');
    applyDisplayAndAccessibility();
    renderApp();
  } else if (action === 'set-bg-unit') {
    syncDraftSettingsFromDom();
    const prevUnit = state.settings.bgUnit;
    const nextUnit = btn.dataset.unit === 'mmol' ? 'mmol' : 'mgdl';
    if (prevUnit !== nextUnit) {
      state.settings.bgUnit = nextUnit;
      state.settings.slots = state.settings.slots.map(s => ({
        ...s,
        isf: convertBgNumber(s.isf, prevUnit, nextUnit),
        target: convertBgNumber(s.target, prevUnit, nextUnit),
        correctAbove: convertBgNumber(s.correctAbove, prevUnit, nextUnit)
      }));
      const prevCfg = getUnitConfig(prevUnit);
      const nextCfg = getUnitConfig(nextUnit);
      const snapConvert = (val, prevDef, nextDef) => {
        if (Number(val) === 0) return 0;
        if (Number(val) === prevDef) return nextDef;
        const c = convertBgNumber(val, prevUnit, nextUnit);
        return c === '' ? nextDef : c;
      };
      state.settings.trendDownShift = snapConvert(state.settings.trendDownShift, prevCfg.defaultTrendMod, nextCfg.defaultTrendMod);
      state.settings.trendUpShift = snapConvert(state.settings.trendUpShift, prevCfg.defaultTrendMod, nextCfg.defaultTrendMod);
      state.settings.trendDownFastShift = snapConvert(state.settings.trendDownFastShift, prevCfg.defaultTrendRap, nextCfg.defaultTrendRap);
      state.settings.trendUpFastShift = snapConvert(state.settings.trendUpFastShift, prevCfg.defaultTrendRap, nextCfg.defaultTrendRap);
      if (state.inputs.bg) {
        state.inputs.bg = String(convertBgNumber(state.inputs.bg, prevUnit, nextUnit));
      }
      renderApp();
    }
  } else if (action === 'set-bolus-step') {
    syncDraftSettingsFromDom();
    state.settings.bolusStepU = Number(btn.dataset.step) || 0.05;
    renderApp();
  } else if (action === 'add-slot') {
    syncDraftSettingsFromDom();
    const slots = state.settings.slots;
    if (slots.length >= 6) return;
    if (slots.length === 1) {
      const base = slots[0];
      state.settings.slots = [
        { ...base, id: 'slot_1', startHour: 6, endHour: 18, label: formatSlotFullLabel(6, 18, 2) },
        { ...base, id: 'slot_2', startHour: 18, endHour: 6, label: formatSlotFullLabel(18, 6, 2) }
      ];
    } else {
      let longestIdx = 0;
      let longestDur = -1;
      slots.forEach((s, idx) => {
        const d = getSlotDurationHours(s.startHour, s.endHour, slots.length);
        if (d > longestDur) { longestDur = d; longestIdx = idx; }
      });
      const target = slots[longestIdx];
      const halfDur = Math.max(0.5, Math.floor(longestDur) / 2);
      const midHour = (Number(target.startHour) + halfDur) % 24;
      const firstHalf = { ...target, endHour: midHour };
      const secondHalf = { ...target, id: `slot_${Date.now()}`, startHour: midHour };
      const next = [...slots];
      next.splice(longestIdx, 1, firstHalf, secondHalf);
      next.forEach((s, i) => {
        s.id = `slot_${i + 1}`;
        s.label = formatSlotFullLabel(s.startHour, s.endHour, next.length);
      });
      state.settings.slots = next;
    }
    renderApp();
  } else if (action === 'remove-slot') {
    syncDraftSettingsFromDom();
    const idx = Number(btn.dataset.idx);
    const slots = state.settings.slots;
    if (slots.length <= 1) return;
    if (slots.length === 2) {
      const survivor = slots[idx === 0 ? 1 : 0];
      state.settings.slots = [
        { ...survivor, id: 'slot_1', startHour: 0, endHour: 0, label: 'All Day (24h)' }
      ];
    } else {
      const next = [...slots];
      const removed = next[idx];
      const prevIdx = (idx - 1 + next.length) % next.length;
      next[prevIdx] = { ...next[prevIdx], endHour: removed.endHour };
      next.splice(idx, 1);
      next.forEach((s, i) => {
        s.id = `slot_${i + 1}`;
        s.label = formatSlotFullLabel(s.startHour, s.endHour, next.length);
      });
      state.settings.slots = next;
    }
    state.inputs.slotId = detectTimeSlotId(new Date(), state.settings);
    renderApp();
  } else if (action === 'save-settings') {
    syncDraftSettingsFromDom();
    const check = validateClinicalProfile(state.settings);
    if (!check.valid) {
      if (!isStep2Valid(state.settings)) {
        state.setupStep = 2;
      } else if (!isStep3Valid(state.settings)) {
        state.setupStep = 3;
      } else {
        state.setupStep = 6;
      }
      renderApp();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(check.reason);
      return;
    }
    state.settings.setupCompleted = true;
    state.settings = saveLocalProfile(state.settings);
    if (!state.inputs.slotManualOverride || !state.settings.slots.some(s => s.id === state.inputs.slotId)) {
      state.inputs.slotId = detectTimeSlotId(new Date(), state.settings);
    }
    if (state.inputs.activity !== 'none' && !state.settings.sensitivityModes.some(m => m.id === state.inputs.activity)) {
      state.inputs.activity = 'none';
    }

    // Mark all steps complete AND reset Settings back to Intro (Step 1) and Resources back to Glossary!
    state.completedSteps = [1, 2, 3, 4, 5, 6];
    state.setupStep = 1;
    state.resourceTopic = 'glossary';

    if (hasActiveDriveToken()) {
      try {
        await pushProfileToDrive(state.settings);
        showToast('Saved locally & backed up to your Google Drive!');
      } catch (err) {
        showToast(`Saved locally (Drive sync warning: ${err.message})`);
      }
    } else {
      showToast('Profile saved on this device!');
    }
    state.view = 'calc';
    renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (action === 'export-json') {
    syncDraftSettingsFromDom();
    exportProfileAsJsonFile(state.settings);
    showToast('Downloaded settings backup');
  } else if (action === 'trigger-import-json') {
    document.getElementById('file-import-json')?.click();
  } else if (action === 'toggle-client-id') {
    state.showClientIdEditor = !state.showClientIdEditor;
    renderApp();
  } else if (action === 'save-client-id') {
    const val = document.getElementById('in-custom-client-id')?.value || '';
    setCustomGoogleClientId(val);
    state.showClientIdEditor = false;
    renderApp();
    showToast(val.trim() ? 'Google OAuth Client ID saved' : 'Custom Client ID cleared');
  } else if (action === 'connect-drive') {
    if (!navigator.onLine) {
      showToast('Offline mode active — your settings are saved on this device. Connect to internet to sync Google Drive.');
      return;
    }
    try {
      if (!getEffectiveGoogleClientId()) {
        state.showClientIdEditor = true;
        renderApp();
      }
      const userMeta = await connectGoogleDriveSync();
      state.driveUser = userMeta;
      const remote = await pullProfileFromDrive();
      if (remote && validateClinicalProfile(normalizeProfile(remote)).valid) {
        const normRemote = normalizeProfile(remote);
        const localTime = state.settings.updatedAt ? Date.parse(state.settings.updatedAt) : 0;
        const remoteTime = normRemote.updatedAt ? Date.parse(normRemote.updatedAt) : 0;
        if (!isProfileUnlocked() || remoteTime >= localTime) {
          state.settings = saveLocalProfile({ ...normRemote, setupCompleted: true });
          state.completedSteps = [1, 2, 3, 4, 5, 6];
          state.setupStep = 1;
          state.resourceTopic = 'glossary';
          state.inputs.slotId = detectTimeSlotId(new Date(), state.settings);
          state.view = 'calc';
          showToast('Restored your GlucoFox profile from Google Drive!');
        } else {
          await pushProfileToDrive(state.settings);
          showToast('Backed up your profile to Google Drive!');
        }
      } else if (isProfileUnlocked()) {
        await pushProfileToDrive(state.settings);
        showToast('Backed up your profile to Google Drive!');
      } else {
        showToast('Google Drive connected — continue setup steps to back up.');
      }
      renderApp();
    } catch (err) {
      showToast(err.message || 'Google Drive connection cancelled');
    }
  } else if (action === 'disconnect-drive') {
    disconnectGoogleDriveSync();
    state.driveUser = null;
    renderApp();
    showToast('Disconnected Google Drive (local settings kept)');
  }
});

// Boot App Immediately (0ms Offline-First Render), Refresh Optional Runtime Config in Background
renderApp();
loadRuntimeConfig().then(changed => {
  if (changed) {
    safeRenderApp();
  }
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(err => {
      console.warn('Service worker registration skipped:', err);
    });
  });
}
