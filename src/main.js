import {
  TREND_OPTIONS,
  BOLUS_STEP_OPTIONS,
  HALF_HOUR_OPTIONS,
  getUnitConfig,
  formatBgNumber,
  convertBgNumber,
  createBlankProfile,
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

const initialProfile = loadLocalProfile();

const state = {
  view: 'calc', // 'calc' | 'settings'
  theme: localStorage.getItem('glucofox_theme') || 'auto',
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

function applyTheme() {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const useDark = state.theme === 'dark' || (state.theme === 'auto' && prefersDark);
  document.documentElement.classList.toggle('dark', useDark);
}

window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
applyTheme();

let toastTimer = null;
let toastMsg = '';

const ICONS = {
  settings: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  back: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`,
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
  }, 3200);
}

function renderModalLayer() {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;
  modalRoot.innerHTML = renderModalHtml();
}

function isProfileUnlocked() {
  return Boolean(state.settings.consentAccepted && state.settings.setupCompleted && validateClinicalProfile(state.settings).valid);
}

function formatTrendPillState(res) {
  const uLbl = res.unitConfig.label;
  if (res.trend === 'flat') {
    return {
      cls: 'trend-proj-pill',
      text: res.bg > 0 ? `→ Steady (${formatBgNumber(res.bg, res.bgUnit)} ${uLbl})` : '→ Steady (0 shift)'
    };
  }
  const signDelta = res.trendDelta > 0 ? `+${formatBgNumber(res.trendDelta, res.bgUnit)}` : `${formatBgNumber(res.trendDelta, res.bgUnit)}`;
  const signU = res.trendAdjustmentU > 0 ? `+${res.trendAdjustmentU.toFixed(2)}` : `${res.trendAdjustmentU.toFixed(2)}`;
  const cls =
    res.projectedBg > 0 && res.projectedBg < res.unitConfig.lowBg
      ? 'trend-proj-pill is-low'
      : res.trendDelta > 0
      ? 'trend-proj-pill is-up'
      : 'trend-proj-pill is-down';
  const text =
    res.bg > 0
      ? `${res.trendArrow} 30m proj ${formatBgNumber(res.projectedBg, res.bgUnit)} ${uLbl} (${signU} U)`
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
    syncBtn.innerHTML = `${ICONS.refresh} Sync Time (${escapeHtml(formatSlotCompactRange(res.slot, state.settings.slots.length))})`;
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
      : `<span class="badge badge-rose">⚠️ Dropping &lt; ${lowStr}</span>`;
  }
  if (res.isCappedByMaxBolus) {
    return `<span class="badge badge-rose">🛑 Capped at ${res.maxBolusU} U</span>`;
  }
  if (res.shouldExtend && res.extU > 0) {
    return `<span class="badge badge-orange">⚡ Dual FPU Split</span>`;
  }
  return `<span class="badge badge-green">✓ Ready</span>`;
}

function getCorrSummaryStr(res) {
  if (res.bg <= 0 && res.trend === 'flat' && res.iob <= 0) return '';
  if (res.corrU > 0) return ` · Corr +${res.corrU.toFixed(2)} U`;
  if (res.corrU < 0) return ` · RevCorr ${res.corrU.toFixed(2)} U`;
  return ' · 0 Corr';
}

// Stage 1: #WeAreNotWaiting Informed-Use & Zero-Custody Privacy Gate
function renderConsentGateView() {
  const hasClientId = Boolean(getEffectiveGoogleClientId());
  return `
    <div class="app-shell onboarding-shell">
      <div class="card" style="text-align:center; padding:24px 18px;">
        <img src="./icon-192.png" alt="GlucoFox Icon" class="hero-fox-img" />
        <span class="badge badge-blue" style="margin-bottom:8px;">#WeAreNotWaiting &middot; Open Source (AGPLv3)</span>
        <h1 style="margin:0; font-size:24px; font-weight:800; letter-spacing:-0.025em;">Welcome to GlucoFox</h1>
        <p style="color:var(--text-secondary); font-size:13.5px; margin:8px 0 16px; line-height:1.45;">
          Transparent Fat-Protein (Warsaw / Katie Bartel FPU) &amp; CGM-Trend Split Bolus Calculator with Zero-Custody storage.
        </p>

        <label class="consent-box">
          <input id="chk-consent-1" type="checkbox" ${state.consentCheck1 ? 'checked' : ''} />
          <span><b>Not a Regulated Medical Device:</b> I understand GlucoFox is free, open-source educational software (not FDA-cleared or CE-marked) and does not replace medical advice or my cleared pump calculator. I will verify all ratios and doses with my healthcare team.</span>
        </label>

        <label class="consent-box">
          <input id="chk-consent-2" type="checkbox" ${state.consentCheck2 ? 'checked' : ''} />
          <span><b>Zero-Custody Privacy &amp; Personal Responsibility:</b> I understand GlucoFox runs locally in my browser with zero central patient database or analytics, and that I must enter my own prescribed ratios and Max Single Bolus safety cap.</span>
        </label>

        <button id="btn-accept-consent" type="button" class="btn-primary-blue" style="margin-top:6px;" ${state.consentCheck1 && state.consentCheck2 ? '' : 'disabled'} data-action="accept-consent">
          Continue to Personal Setup
        </button>

        <div style="margin-top:16px; padding-top:14px; border-top:1px solid var(--border-subtle); display:flex; flex-direction:column; gap:8px;">
          <span style="font-size:12px; color:var(--text-secondary); font-weight:600;">Already set up GlucoFox on another device?</span>
          <div style="display:grid; grid-template-columns:${hasClientId ? '1fr 1fr' : '1fr'}; gap:8px;">
            ${hasClientId ? `
              <button type="button" class="btn-ghost" data-action="connect-drive">${ICONS.google} Restore from Drive</button>
            ` : ''}
            <button type="button" class="btn-ghost" data-action="trigger-import-json">📂 Import Backup JSON</button>
          </div>
          <input id="file-import-json" type="file" accept="application/json,.json" style="display:none;" />
        </div>
      </div>
    </div>
  `;
}

function renderTopBar(isOnboardingSetup = false) {
  if (isOnboardingSetup) {
    return `
      <div class="top-bar">
        <div class="brand">
          <img src="./icon-192.png" alt="GlucoFox" class="brand-fox-img" />
          <span class="brand-title">GlucoFox Setup</span>
        </div>
        <span class="badge badge-amber">Required First Run</span>
      </div>
    `;
  }

  if (state.view !== 'calc') {
    return `
      <div class="top-bar">
        <button type="button" class="icon-circle-btn" data-action="nav" data-target="calc" aria-label="Back">${ICONS.back}</button>
        <div style="font-size:17px; font-weight:700;">Settings &amp; Zero-Custody Sync</div>
        <div style="width:38px;"></div>
      </div>
    `;
  }

  const u = getUnitConfig(state.settings.bgUnit);
  const avatar = state.driveUser?.picture
    ? `<img src="${escapeHtml(state.driveUser.picture)}" alt="Profile" class="avatar-img" referrerpolicy="no-referrer" />`
    : ICONS.settings;

  return `
    <div class="top-bar">
      <div class="brand">
        <img src="./icon-192.png" alt="GlucoFox" class="brand-fox-img" />
        <span class="brand-title">GlucoFox</span>
        <span class="badge badge-blue" style="font-size:11px; padding:2px 8px;">${u.label}</span>
      </div>
      <div class="nav-actions">
        <button type="button" class="icon-circle-btn" data-action="nav" data-target="settings" title="Settings & Sync">${avatar}</button>
      </div>
    </div>
  `;
}

function renderCalculatorView() {
  const res = calculateBolus(state.inputs, state.settings);
  const u = res.unitConfig;
  const statusPill = getStatusPillHtml(res);
  const trendPill = formatTrendPillState(res);

  const maxAxisH = res.extendHours > 0 ? res.extendHours : 4;
  const ticks = [];
  for (let h = 0; h <= maxAxisH; h++) ticks.push(`<span>${h}h</span>`);

  const corrStr = getCorrSummaryStr(res);
  const slotCount = state.settings.slots.length;

  return `
    <!-- Input Card -->
    <div class="card">
      <div class="card-header-row">
        <span class="card-title">Your meal</span>
        <span id="calc-header-badge" class="badge badge-blue">ICR 1:${res.slot.icr} · ISF ${res.slot.isf}</span>
      </div>

      <!-- Flexible 1..6 Time Slot Selector -->
      ${slotCount > 1 ? `
        <div class="pill-strip-dynamic">
          ${state.settings.slots.map(s => `
            <button type="button" class="pill-btn ${state.inputs.slotId === s.id ? 'selected' : ''}" data-action="pick-slot" data-slot="${s.id}">
              <span class="slot-range-lbl">${escapeHtml(formatSlotCompactRange(s, slotCount))}</span><br/>
              <span class="slot-ratio-sub" style="font-weight:500; opacity:0.8;">1:${s.icr} · ${s.isf}</span>
            </button>
          `).join('')}
        </div>
      ` : ''}

      <!-- Blood Glucose & Correction IOB Wells -->
      <div class="dual-well-row">
        <div class="input-well" data-focus-input="in-bg">
          <div class="macro-badge-icon" style="background:var(--rose-soft); color:var(--rose);">🩸</div>
          <div class="well-body">
            <span class="well-label">Blood Glucose</span>
            <div class="well-input-wrap">
              <input id="in-bg" class="well-input" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="${formatBgNumber(res.slot.target, res.bgUnit)}" value="${escapeHtml(state.inputs.bg)}" />
              <span class="well-unit">${u.label}</span>
            </div>
          </div>
        </div>
        <div class="input-well" data-focus-input="in-iob">
          <div class="macro-badge-icon" style="background:var(--indigo-soft); color:var(--indigo);">⏳</div>
          <div class="well-body">
            <span class="well-label">Corr IOB</span>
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

      <!-- 5-Arrow CGM Trend Selector -->
      <div class="trend-header-row">
        <span>CGM trend arrow</span>
        <span id="trend-proj-label" class="${trendPill.cls}">${escapeHtml(trendPill.text)}</span>
      </div>
      <div class="trend-strip">
        ${TREND_OPTIONS.map(t => `
          <button type="button" class="trend-btn ${state.inputs.trend === t.id ? 'selected' : ''}" data-action="pick-trend" data-trend="${t.id}" title="${escapeHtml(t.fullLabel)}">
            <span class="trend-arrow-glyph">${t.arrow}</span>
            <span class="trend-sub-lbl">${escapeHtml(t.shortLabel)}</span>
          </button>
        `).join('')}
      </div>
      <div id="trend-safety-wrap">
        ${res.trendSafetyNote ? `<div class="alert-banner alert-amber">⚠️ ${escapeHtml(res.trendSafetyNote)}</div>` : ''}
      </div>

      <!-- Stacked Carbs / Fats / Proteins Wells -->
      <div class="input-well" data-focus-input="in-carbs">
        <div class="macro-badge-icon" style="background:var(--blue-soft); color:var(--blue);">🌾</div>
        <div class="well-body">
          <span class="well-label">Carbohydrates (Total)</span>
          <div class="well-input-wrap">
            <input id="in-carbs" class="well-input" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="0.0" value="${escapeHtml(state.inputs.carbs)}" />
            <span class="well-unit">g</span>
          </div>
        </div>
      </div>

      <div class="input-well" data-focus-input="in-fat">
        <div class="macro-badge-icon" style="background:var(--amber-soft); color:var(--amber);">🥑</div>
        <div class="well-body">
          <span class="well-label">Fats</span>
          <div class="well-input-wrap">
            <input id="in-fat" class="well-input" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="0.0" value="${escapeHtml(state.inputs.fat)}" />
            <span class="well-unit">g</span>
          </div>
        </div>
      </div>

      <div class="input-well" data-focus-input="in-protein">
        <div class="macro-badge-icon" style="background:var(--green-soft); color:var(--green);">🥩</div>
        <div class="well-body">
          <span class="well-label">Proteins</span>
          <div class="well-input-wrap">
            <input id="in-protein" class="well-input" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="0.0" value="${escapeHtml(state.inputs.protein)}" />
            <span class="well-unit">g</span>
          </div>
        </div>
      </div>

      <!-- Planned Activity Strip -->
      <div class="smart-entry-label">Planned activity within 2 hours</div>
      <div class="pill-strip" style="margin-bottom:0;">
        <button type="button" class="pill-btn ${state.inputs.activity === 'none' ? 'selected' : ''}" data-action="pick-act" data-act="none">Rest</button>
        <button type="button" class="pill-btn ${state.inputs.activity === 'walk' ? 'selected' : ''}" data-action="pick-act" data-act="walk">Walk</button>
        <button type="button" class="pill-btn ${state.inputs.activity === 'gym' ? 'selected' : ''}" data-action="pick-act" data-act="gym">Gym</button>
      </div>
    </div>

    <!-- Clear & Sync Time Action Row -->
    <div class="action-bar-row">
      <button type="button" class="btn-ghost" data-action="clear-inputs">${ICONS.trash} Clear</button>
      ${slotCount > 1 ? `
        <button id="btn-sync-clock" type="button" class="btn-recalc" data-action="sync-clock">${ICONS.refresh} Sync Time (${escapeHtml(formatSlotCompactRange(res.slot, slotCount))})</button>
      ` : `<span style="font-size:12px; color:var(--text-secondary); font-weight:600;">Step: ${res.stepU} U &middot; Cap: ${res.maxBolusU} U</span>`}
    </div>

    <!-- Result Summary & Blue/Orange Split Card -->
    <div id="result-card-container">
      ${renderResultCardInner(res, corrStr, statusPill, ticks)}
    </div>

    <!-- Bottom CTA: Step-by-Step Bolus Calculations Modal -->
    <button type="button" class="btn-see-calc" data-action="open-calc-details">${ICONS.formula} See bolus calculations</button>
  `;
}

function renderResultCardInner(res, corrStr, statusPill, ticks) {
  const u = res.unitConfig;
  return `
    <div class="card">
      <div class="card-header-row">
        <span class="section-caps">RECOMMENDED BOLUS (${res.stepU} U STEP)</span>
        ${statusPill}
      </div>

      ${res.isCappedByMaxBolus ? `
        <div class="alert-banner alert-rose" style="margin-bottom:10px;">
          🛑 <b>Safety Cap Triggered:</b> Uncapped dose was <b>${res.uncappedBolusU.toFixed(2)} U</b>, capped at your Max Single Bolus limit of <b>${res.maxBolusU.toFixed(2)} U</b>. Verify carb and BG entries!
        </div>
      ` : ''}

      <div>
        <span class="hero-bolus-num">${res.totalBolusU.toFixed(2)}</span>
        <span class="hero-bolus-unit">U</span>
      </div>
      <div class="hero-sub">
        Effective carbs: <b>${res.effectiveCarbs} g</b> (${res.fpus.toFixed(2)} FPUs${res.shouldExtend ? ` &rarr; +${res.scaledFpuCarbs}g @ ${Math.round(state.settings.fpuScale * 100)}%` : ' · Normal'})${corrStr}
      </div>

      <div class="split-section">
        <div class="split-legend-row">
          <span><span class="legend-dot" style="background:var(--blue);"></span>Immediate · ${res.nowU.toFixed(2)} U</span>
          <span><span class="legend-dot" style="background:var(--orange-bar);"></span>Extended · ${res.extU.toFixed(2)} U ${res.extendHours > 0 ? `(${res.durationLabel})` : ''}</span>
        </div>

        <div class="split-bar-track">
          ${res.totalBolusU <= 0 ? `
            <div class="split-bar-empty">0.00 U &middot; Enter meal or BG above</div>
          ` : `
            ${res.nowPct > 0 ? `
              <div class="split-seg-now" style="width:${res.extPct > 0 ? Math.max(res.nowPct, 16) : 100}%;">
                ${res.extPct === 0 ? '100% Immediate' : res.nowPct > 12 ? `${res.nowPct}%` : ''}
              </div>
            ` : ''}
            ${res.extPct > 0 ? `
              <div class="split-seg-ext" style="width:${res.nowPct > 0 ? Math.max(res.extPct, 16) : 100}%;">
                ${res.nowPct === 0 ? '100% Extended' : `${res.extPct}%`}
              </div>
            ` : ''}
          `}
        </div>

        <div class="hour-axis">${ticks.join('')}</div>
      </div>

      <div class="three-col-grid">
        <div>
          <div class="section-caps">ABSORPTION</div>
          <div class="stat-val">${res.extendHours > 0 ? (res.fpus >= 4 ? `${res.extendHours}–8 h` : `${res.extendHours.toFixed(1)} h`) : 'Normal'}</div>
          <div class="stat-sub">${res.fpKcal} FP kcal</div>
        </div>
        <div>
          <div class="section-caps">IMMEDIATE</div>
          <div class="stat-val" style="color:var(--blue);">${res.nowU.toFixed(2)} U</div>
          <div class="stat-sub">${res.totalBolusU > 0 ? res.nowPct : 0}% split</div>
        </div>
        <div>
          <div class="section-caps">EXTENDED</div>
          <div class="stat-val" style="color:var(--orange);">${res.extU.toFixed(2)} U</div>
          <div class="stat-sub">${res.totalBolusU > 0 ? res.extPct : 0}% split</div>
        </div>
      </div>

      <div class="prebolus-banner">
        <span>⏱ Pre-bolus timing</span>
        <span style="color:${res.statusKind === 'low' ? 'var(--rose)' : 'var(--blue)'};">${escapeHtml(res.preBolusNote)}</span>
      </div>

      <div class="disclaimer">Open-source educational tool (#WeAreNotWaiting) · Target ${formatBgNumber(res.slot.target, res.bgUnit)} / Correct &gt; ${formatBgNumber(res.slot.correctAbove, res.bgUnit)} ${u.label}</div>
    </div>
  `;
}

function readDraftSlotsFromDom() {
  const draft = structuredClone(state.settings.slots);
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
  });
  return draft;
}

function syncDraftSettingsFromDom() {
  const draftSlots = readDraftSlotsFromDom();
  state.settings.slots = draftSlots;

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
  const modEl = document.getElementById('set-trendMod');
  if (modEl && modEl.value.trim() !== '') state.settings.trendModerateShift = Math.abs(Number(modEl.value.replace(',', '.')));
  const rapEl = document.getElementById('set-trendRap');
  if (rapEl && rapEl.value.trim() !== '') state.settings.trendRapidShift = Math.abs(Number(rapEl.value.replace(',', '.')));
  const walkEl = document.getElementById('set-walkRed');
  if (walkEl && walkEl.value.trim() !== '') state.settings.walkReductionPct = Math.min(90, Math.max(0, Math.abs(Number(walkEl.value.replace(',', '.')))));
  const gymEl = document.getElementById('set-gymRed');
  if (gymEl && gymEl.value.trim() !== '') state.settings.gymReductionPct = Math.min(90, Math.max(0, Math.abs(Number(gymEl.value.replace(',', '.')))));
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

function renderSettingsView(isOnboardingSetup = false) {
  const s = state.settings;
  const u = getUnitConfig(s.bgUnit);
  const check = validateSchedule24h(s.slots);
  const clientId = getEffectiveGoogleClientId();
  const driveConnected = hasActiveDriveToken() && state.driveUser;

  return `
    ${isOnboardingSetup ? `
      <div class="alert-banner alert-blue" style="margin-bottom:0;">
        <b>Blank-Slate Safety Policy:</b> GlucoFox never pre-fills insulin ratios. Enter your clinician-prescribed values and Max Single Bolus cap below to unlock the calculator.
      </div>
    ` : ''}

    <!-- Zero-Custody Sync & Backup Card -->
    <div class="card">
      <div class="card-header-row" style="margin-bottom:8px;">
        <span class="card-title">Zero-Custody Storage &amp; Sync</span>
        <span class="badge ${driveConnected ? 'badge-green' : 'badge-blue'}">
          ${driveConnected ? 'Google Drive Synced' : 'On-Device Local'}
        </span>
      </div>
      <p style="font-size:12px; color:var(--text-secondary); margin:0 0 12px; line-height:1.45;">
        Your ratios stay on this device and optionally sync to your own hidden Google Drive <code>appDataFolder</code>. GlucoFox operates zero central servers.
      </p>

      ${state.driveUser ? `
        <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; background:var(--bg-well); padding:10px 12px; border-radius:12px; margin-bottom:10px;">
          <div style="display:flex; align-items:center; gap:10px; min-width:0;">
            ${state.driveUser.picture ? `<img src="${escapeHtml(state.driveUser.picture)}" style="width:36px; height:36px; border-radius:50%;" referrerpolicy="no-referrer" />` : `<span>🦊</span>`}
            <div style="min-width:0;">
              <div style="font-weight:700; font-size:13.5px;">${escapeHtml(state.driveUser.name)}</div>
              <div style="font-size:11.5px; color:var(--text-secondary); overflow:hidden; text-overflow:ellipsis;">${escapeHtml(state.driveUser.email)}</div>
            </div>
          </div>
          <div style="display:flex; gap:6px;">
            <button type="button" class="btn-ghost" style="padding:6px 10px; font-size:12px;" data-action="connect-drive">
              ${driveConnected ? 'Sync Now' : 'Reconnect'}
            </button>
            <button type="button" class="btn-ghost" style="padding:6px 10px; font-size:12px;" data-action="disconnect-drive">Disconnect</button>
          </div>
        </div>
      ` : `
        <button type="button" class="btn-ghost" style="width:100%; margin-bottom:8px; color:var(--text-primary);" data-action="connect-drive">
          ${ICONS.google} Connect Personal Google Drive (Zero-Custody)
        </button>
      `}

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
        <button type="button" class="btn-ghost" style="font-size:12.5px;" data-action="export-json">⬇️ Export JSON</button>
        <button type="button" class="btn-ghost" style="font-size:12.5px;" data-action="trigger-import-json">📂 Import JSON</button>
      </div>
      <input id="file-import-json" type="file" accept="application/json,.json" style="display:none;" />

      <div style="margin-top:10px;">
        <button type="button" style="background:none; border:none; padding:0; color:var(--text-secondary); font-size:11.5px; cursor:pointer; text-decoration:underline;" data-action="toggle-client-id">
          ${state.showClientIdEditor || !clientId ? '▾ Self-Hosting: Google OAuth Web Client ID' : '▸ Self-Hosting: Google OAuth Web Client ID (Configured)'}
        </button>
        ${state.showClientIdEditor ? `
          <div style="margin-top:8px; display:flex; gap:6px;">
            <input id="in-custom-client-id" class="text-input" type="text" placeholder="xxxx.apps.googleusercontent.com" value="${escapeHtml(localStorage.getItem('glucofox_custom_google_client_id') || '')}" style="font-size:16px; padding:8px 10px;" />
            <button type="button" class="btn-recalc" data-action="save-client-id">Save</button>
          </div>
        ` : ''}
      </div>
    </div>

    <!-- Core Safety, Units & Step Increment -->
    <div class="card">
      <div class="card-title" style="margin-bottom:10px;">Units, Step Size &amp; Safety Cap</div>

      <label style="font-size:12px; color:var(--text-secondary); font-weight:600; display:block; margin-bottom:5px;">Blood Glucose Units</label>
      <div class="pill-strip pill-strip-2">
        <button type="button" class="pill-btn ${s.bgUnit === 'mgdl' ? 'selected' : ''}" data-action="set-bg-unit" data-unit="mgdl">mg/dL (e.g. 110)</button>
        <button type="button" class="pill-btn ${s.bgUnit === 'mmol' ? 'selected' : ''}" data-action="set-bg-unit" data-unit="mmol">mmol/L (e.g. 6.1)</button>
      </div>

      <label style="font-size:12px; color:var(--text-secondary); font-weight:600; display:block; margin-bottom:5px;">Insulin Dosing Increment</label>
      <div class="pill-strip">
        ${BOLUS_STEP_OPTIONS.map(opt => `
          <button type="button" class="pill-btn ${Number(s.bolusStepU) === opt.value ? 'selected' : ''}" data-action="set-bolus-step" data-step="${opt.value}">
            ${opt.value} U<br/><span style="font-weight:500; opacity:0.8; font-size:10.5px;">${opt.value === 0.05 ? 'Pump' : opt.value === 0.1 ? 'Micro' : 'Pen'}</span>
          </button>
        `).join('')}
      </div>

      <div style="background:var(--rose-soft); border:1px solid rgba(244, 63, 94, 0.25); padding:11px 12px; border-radius:12px; margin-top:6px;">
        <label for="set-maxBolus" style="font-size:12.5px; font-weight:700; color:var(--rose); display:block;">
          🛑 Max Single Bolus Safety Cap (U) — Required
        </label>
        <div style="font-size:11.5px; color:var(--text-secondary); margin:2px 0 6px;">
          Hard ceiling to protect against carb/BG entry typos (match your pump's Max Bolus setting).
        </div>
        <input id="set-maxBolus" class="text-input" type="text" inputmode="decimal" autocomplete="off" placeholder="e.g. 10" value="${escapeHtml(s.maxBolusU)}" style="font-weight:800;" />
      </div>
    </div>

    <!-- 1 to 6 Time-of-Day Parameter Slots -->
    <div class="card">
      <div class="card-header-row" style="margin-bottom:4px;">
        <span class="card-title">Time-of-Day Schedule (${s.slots.length}/6)</span>
        ${s.slots.length < 6 ? `
          <button type="button" class="btn-recalc" style="padding:6px 11px; font-size:12px;" data-action="add-slot">+ Add Slot</button>
        ` : ''}
      </div>
      <p style="font-size:12px; color:var(--text-secondary); margin:0 0 12px;">Use 1 all-day slot or split into up to 6 slots totaling 24 hours.</p>

      ${s.slots.map((slot, idx) => {
        const durH = getSlotDurationHours(slot.startHour, slot.endHour, s.slots.length);
        const durStr = Number.isInteger(durH) ? `${durH}h` : `${durH.toFixed(1)}h`;
        return `
          <div style="background:var(--bg-well); border-radius:12px; padding:11px 12px; margin-bottom:9px;">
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

            <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:8px; font-size:11.5px;">
              <div>
                <label style="color:var(--text-secondary); font-weight:600;">ICR (g/U)</label>
                <input class="text-input set-slot-in" data-idx="${idx}" data-field="icr" type="text" inputmode="decimal" autocomplete="off" placeholder="e.g. ${u.placeholderIcr}" value="${escapeHtml(slot.icr)}" style="padding:8px 10px; margin-top:3px; font-weight:700;" />
              </div>
              <div>
                <label style="color:var(--text-secondary); font-weight:600;">ISF (${u.isfLabel})</label>
                <input class="text-input set-slot-in" data-idx="${idx}" data-field="isf" type="text" inputmode="decimal" autocomplete="off" placeholder="e.g. ${u.placeholderIsf}" value="${escapeHtml(slot.isf)}" style="padding:8px 10px; margin-top:3px; font-weight:700;" />
              </div>
              <div>
                <label style="color:var(--text-secondary); font-weight:600;">Target (${u.label})</label>
                <input class="text-input set-slot-in" data-idx="${idx}" data-field="target" type="text" inputmode="decimal" autocomplete="off" placeholder="e.g. ${u.placeholderTarget}" value="${escapeHtml(slot.target)}" style="padding:8px 10px; margin-top:3px; font-weight:700;" />
              </div>
              <div>
                <label style="color:var(--text-secondary); font-weight:600;">Correct &gt; (${u.label})</label>
                <input class="text-input set-slot-in" data-idx="${idx}" data-field="correctAbove" type="text" inputmode="decimal" autocomplete="off" placeholder="e.g. ${u.placeholderCorrAbove}" value="${escapeHtml(slot.correctAbove)}" style="padding:8px 10px; margin-top:3px; font-weight:700;" />
              </div>
            </div>
          </div>
        `;
      }).join('')}

      <div id="schedule-24h-status" class="schedule-check-box ${check.valid ? 'is-valid' : 'is-invalid'}">
        ${check.valid ? '✓' : '⚠️'} ${escapeHtml(check.message)}
      </div>

      <!-- Fat-Protein, Trend & Activity Parameters -->
      <div class="section-caps" style="margin:14px 0 8px;">Fat-Protein (FPU), Trend &amp; Activity</div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; font-size:12px;">
        <div>
          <label style="color:var(--text-secondary);">Extend Gate: Fat &ge; (g)</label>
          <input id="set-fatTrigger" class="text-input" type="text" inputmode="decimal" autocomplete="off" value="${s.fatTriggerG ?? 15}" style="margin-top:4px; font-weight:700;" />
        </div>
        <div>
          <label style="color:var(--text-secondary);">Extend Gate: Prot &ge; (g)</label>
          <input id="set-protTrigger" class="text-input" type="text" inputmode="decimal" autocomplete="off" value="${s.proteinTriggerG ?? 30}" style="margin-top:4px; font-weight:700;" />
        </div>
        <div>
          <label style="color:var(--text-secondary);">FPU Scale Factor (%)</label>
          <input id="set-fpuScale" class="text-input" type="text" inputmode="decimal" autocomplete="off" value="${Math.round((s.fpuScale ?? 0.5) * 100)}" style="margin-top:4px; font-weight:700;" />
        </div>
        <div>
          <label style="color:var(--text-secondary);">Heavy Fat Split &ge; (g)</label>
          <input id="set-heavyFat" class="text-input" type="text" inputmode="decimal" autocomplete="off" value="${s.heavyFatThresholdG ?? 35}" style="margin-top:4px; font-weight:700;" />
        </div>
        <div>
          <label style="color:var(--text-secondary);">CGM ↗ / ↘ Shift (${u.label})</label>
          <input id="set-trendMod" class="text-input" type="text" inputmode="decimal" autocomplete="off" value="${s.trendModerateShift ?? u.defaultTrendMod}" style="margin-top:4px; font-weight:700;" />
        </div>
        <div>
          <label style="color:var(--text-secondary);">CGM ↑ / ↓ Shift (${u.label})</label>
          <input id="set-trendRap" class="text-input" type="text" inputmode="decimal" autocomplete="off" value="${s.trendRapidShift ?? u.defaultTrendRap}" style="margin-top:4px; font-weight:700;" />
        </div>
        <div>
          <label style="color:var(--text-secondary);">Walk Reduction (%)</label>
          <input id="set-walkRed" class="text-input" type="text" inputmode="decimal" autocomplete="off" value="${s.walkReductionPct ?? 25}" style="margin-top:4px; font-weight:700;" />
        </div>
        <div>
          <label style="color:var(--text-secondary);">Gym Reduction (%)</label>
          <input id="set-gymRed" class="text-input" type="text" inputmode="decimal" autocomplete="off" value="${s.gymReductionPct ?? 40}" style="margin-top:4px; font-weight:700;" />
        </div>
      </div>

      <button type="button" class="btn-primary-blue" data-action="save-settings" style="margin-top:16px;">
        ${isOnboardingSetup ? 'Save Profile & Unlock GlucoFox' : 'Save Settings'}
      </button>
    </div>

    <!-- Appearance -->
    <div class="card">
      <div class="card-title" style="margin-bottom:10px;">Appearance</div>
      <div class="pill-strip" style="margin-bottom:0;">
        <button type="button" class="pill-btn ${state.theme === 'auto' ? 'selected' : ''}" data-action="set-theme" data-theme="auto">iOS Auto</button>
        <button type="button" class="pill-btn ${state.theme === 'light' ? 'selected' : ''}" data-action="set-theme" data-theme="light">Light</button>
        <button type="button" class="pill-btn ${state.theme === 'dark' ? 'selected' : ''}" data-action="set-theme" data-theme="dark">Dark</button>
      </div>
    </div>

    ${!isOnboardingSetup ? `
      <div class="card">
        <div class="card-title" style="margin-bottom:6px;">Data Erasure &amp; Reset</div>
        <p style="font-size:12px; color:var(--text-secondary); margin:0 0 10px;">
          Permanently deletes your GlucoFox profile from this device and from your Google Drive <code>appDataFolder</code> (if connected).
        </p>
        <button type="button" class="btn-danger-ghost" data-action="open-confirm-erase">Erase All Data &amp; Reset GlucoFox</button>
      </div>
    ` : ''}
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
  const actPct = Math.round(res.actMult * 100);
  const actLabel =
    res.activity === 'gym' ? `Gym (-${res.gymReductionPct}% -> ${actPct}%)` :
    res.activity === 'walk' ? `Walk (-${res.walkReductionPct}% -> ${actPct}%)` :
    'Rest (100%)';
  const trendMeta = TREND_OPTIONS.find(t => t.id === res.trend) || TREND_OPTIONS[2];

  const exactFatKcal = Math.round(res.fat * 9 * 10) / 10;
  const exactProtKcal = Math.round(res.protein * 4 * 10) / 10;
  const exactFpKcal = Math.round((exactFatKcal + exactProtKcal) * 10) / 10;

  let gateReason = `Not triggered (needs FPU &ge; 0.5 and Fat &ge; ${s.fatTriggerG}g, Prot &ge; ${s.proteinTriggerG}g, or low-carb FPU &ge; 1.5)`;
  if (res.shouldExtend) {
    const reasons = [];
    if (res.fat >= s.fatTriggerG) reasons.push(`Fat ${res.fat}g &ge; ${s.fatTriggerG}g`);
    if (res.protein >= s.proteinTriggerG) reasons.push(`Prot ${res.protein}g &ge; ${s.proteinTriggerG}g`);
    if (res.carbs < 10 && res.fpus >= 1.5) reasons.push(`Carbs &lt; 10g &amp; FPU &ge; 1.5`);
    gateReason = `Triggered (${reasons.join(', ')})`;
  }

  let corrFormulaText = 'If ProjBG > CorrectAbove: max(0, (ProjBG - Target) / ISF - IOB); if < Target: (ProjBG - Target) / ISF - IOB';
  let corrMathHtml = '';
  if (!res.hasBgOrTrend) {
    corrMathHtml = res.iob > 0
      ? `No BG or trend shift entered; active Corr IOB = <b>-${res.iob.toFixed(2)} U</b>`
      : `No Blood Glucose or CGM trend shift entered &rarr; <b>0.00 U</b>`;
  } else {
    const baseSource = res.bg > 0
      ? `BG ${formatBgNumber(res.bg, res.bgUnit)} ${u.label}`
      : `Target baseline ${formatBgNumber(res.slot.target, res.bgUnit)} ${u.label}`;
    const deltaSign = res.trendDelta >= 0
      ? `+ ${formatBgNumber(res.trendDelta, res.bgUnit)}`
      : `- ${formatBgNumber(Math.abs(res.trendDelta), res.bgUnit)}`;
    const projFmt = formatBgNumber(res.projectedBg, res.bgUnit);
    const targFmt = formatBgNumber(res.slot.target, res.bgUnit);
    const caFmt = formatBgNumber(res.slot.correctAbove, res.bgUnit);
    const projLine = `Projected BG = ${baseSource} ${deltaSign} ${u.label} (${res.trendArrow}) = <b>${projFmt} ${u.label}</b>`;

    if (res.projectedBg > res.slot.correctAbove) {
      const rawDiffU = (res.projectedBg - res.slot.target) / res.slot.isf;
      corrFormulaText = `ProjBG (${projFmt}) > Correct Above (${caFmt}): max(0, (ProjBG - Target) / ISF - IOB)`;
      corrMathHtml = `${projLine}<br/>max(0, (${projFmt} - ${targFmt}) &divide; ${res.slot.isf} - ${res.iob}) = max(0, ${rawDiffU.toFixed(2)} - ${res.iob}) = <b>+${res.corrExactU.toFixed(2)} U</b>`;
    } else if (res.projectedBg < res.slot.target && s.reverseCorrection) {
      const rawDiffU = (res.projectedBg - res.slot.target) / res.slot.isf;
      corrFormulaText = `ProjBG (${projFmt}) < Target (${targFmt}) [Reverse Correction]: (ProjBG - Target) / ISF - IOB`;
      corrMathHtml = `${projLine}<br/>(${projFmt} - ${targFmt}) &divide; ${res.slot.isf} - ${res.iob} = ${rawDiffU.toFixed(2)} - ${res.iob} = <b>${res.corrExactU.toFixed(2)} U</b>`;
    } else {
      corrFormulaText = `In range (${targFmt}–${caFmt} ${u.label}): 0 - Corr IOB`;
      corrMathHtml = `${projLine} (inside ${targFmt}–${caFmt} buffer)<br/>0 - ${res.iob} U IOB = <b>${res.corrExactU.toFixed(2)} U</b>`;
    }
  }

  const corrSignedDisplay = res.corrExactU > 0 ? `+${res.corrExactU.toFixed(2)} U` : `${res.corrExactU.toFixed(2)} U`;
  const corrInSumStr = res.corrExactU >= 0 ? `+ ${res.corrExactU.toFixed(2)}` : `- ${Math.abs(res.corrExactU).toFixed(2)}`;

  let splitFormulaText = 'Standard Bolus (Extended Gate OFF): 100% Immediate / 0% Extended';
  let splitMathHtml = `100% delivered immediately = <b>${res.nowU.toFixed(2)} U Immediate</b>`;
  if (res.shouldExtend && res.totalBolusU > 0) {
    const isHeavyFat = res.fat >= s.heavyFatThresholdG;
    const carbUpfrontPct = isHeavyFat ? Math.round(s.upfrontCarbFraction * 100) : 100;
    splitFormulaText = isHeavyFat
      ? `Heavy Fat (${res.fat}g >= ${s.heavyFatThresholdG}g): UpfrontCarbs = ${carbUpfrontPct}% Carbs * Activity; NowU = MealU * (UpfrontCarbs / EffCarbs) + CorrU`
      : `UpfrontCarbs = 100% Carbs * Activity; NowU = MealU * (UpfrontCarbs / EffCarbs) + CorrU (5% split step)`;
    splitMathHtml = `
      Upfront carbs = ${res.carbs}g &times; ${carbUpfrontPct}% &times; ${actPct}% = <b>${res.upfrontCarbs}g</b> (${(res.mealNowFraction * 100).toFixed(1)}% of ${res.effectiveCarbs}g)<br/>
      Desired Immediate = <b>${res.desiredNowU.toFixed(2)} U</b> &rarr; <b>${res.nowPct}% Immediate (${res.nowU.toFixed(2)} U)</b> + <b>${res.extPct}% Extended (${res.extU.toFixed(2)} U)</b><br/>
      Katie Bartel duration (${res.fpus.toFixed(2)} FPU) &rarr; <b>${escapeHtml(res.durationLabel)}</b>
    `;
  }

  return `
    <div class="modal-backdrop-centered" data-action="close-modal-bg">
      <div class="modal-card-centered" role="dialog" aria-modal="true" aria-label="Bolus Calculations">
        <div class="calc-modal-header">
          <div>
            <div class="card-title">Bolus Calculations</div>
            <div style="font-size:11.5px; color:var(--text-secondary);">Active Slot: ${escapeHtml(res.slot.label)}</div>
          </div>
          <button type="button" class="btn-ghost" style="padding:6px 12px;" data-action="close-modal">Close</button>
        </div>

        <div class="calc-step-box">
          <div class="calc-step-head">
            <span class="calc-step-title">Saved Parameters &amp; Current Inputs</span>
          </div>
          <div class="calc-param-grid">
            <div>ICR: <b>1:${res.slot.icr} g/U</b></div>
            <div>ISF: <b>${res.slot.isf} ${u.isfLabel}</b></div>
            <div>Target / Corr &gt;: <b>${formatBgNumber(res.slot.target, res.bgUnit)} / ${formatBgNumber(res.slot.correctAbove, res.bgUnit)} ${u.label}</b></div>
            <div>Step / Max Cap: <b>${res.stepU} U / ${res.maxBolusU} U</b></div>
            <div>FPU Scale: <b>${fpuScalePct}% (1 FPU=${Math.round(10 * s.fpuScale * 10) / 10}g)</b></div>
            <div>Extend Gates: <b>F&ge;${s.fatTriggerG}g · P&ge;${s.proteinTriggerG}g</b></div>
            <div>CGM Shifts: <b>&plusmn;${s.trendModerateShift} / &plusmn;${s.trendRapidShift} ${u.label}</b></div>
            <div>Activity: <b>${escapeHtml(actLabel)}</b></div>
            <div>Inputs (C/F/P): <b>${res.carbs}g / ${res.fat}g / ${res.protein}g</b></div>
            <div>BG / Trend / IOB: <b>${res.bg > 0 ? formatBgNumber(res.bg, res.bgUnit) : '—'} · ${res.trendArrow} · ${res.iob}U</b></div>
          </div>
        </div>

        <div class="calc-step-box">
          <div class="calc-step-head">
            <span class="calc-step-title">1. Fat-Protein Math (Warsaw / Katie Bartel FPU)</span>
            <span class="calc-step-val">+${res.scaledFpuCarbs} g</span>
          </div>
          <div class="calc-formula-line">FP kcal = (9 &times; Fat) + (4 &times; Prot) &rarr; FPU = FP kcal &divide; 100<br/>Scaled FPU Carbs = FPU &times; 10g &times; FPU Scale</div>
          <div class="calc-math-line">
            (9 &times; ${res.fat}g) + (4 &times; ${res.protein}g) = ${exactFatKcal} + ${exactProtKcal} = <b>${exactFpKcal} kcal</b> &rarr; <b>${res.fpus.toFixed(2)} FPU</b><br/>
            Gate: ${gateReason}<br/>
            ${res.shouldExtend
              ? `Scaled FPU Carbs = ${res.fpus.toFixed(2)} &times; 10g &times; ${fpuScalePct}% = <b>+${res.scaledFpuCarbs} g</b>`
              : `Scaled FPU Carbs = <b>0 g</b>`}
          </div>
        </div>

        <div class="calc-step-box">
          <div class="calc-step-head">
            <span class="calc-step-title">2. Effective Carbs &amp; Meal Insulin</span>
            <span class="calc-step-val">${res.rawMealExactU.toFixed(2)} U</span>
          </div>
          <div class="calc-formula-line">Effective Carbs = (Carbs + Scaled FPU Carbs) &times; Activity<br/>Meal Insulin = Effective Carbs &divide; ICR</div>
          <div class="calc-math-line">
            (${res.carbs}g + ${res.scaledFpuCarbs}g) &times; ${actPct}% = <b>${res.effectiveCarbs} g</b><br/>
            ${res.effectiveCarbs}g &divide; ${res.slot.icr} g/U = <b>${res.rawMealExactU.toFixed(2)} U</b>
          </div>
        </div>

        <div class="calc-step-box">
          <div class="calc-step-head">
            <span class="calc-step-title">3. 30-Min BG Projection &amp; Correction</span>
            <span class="calc-step-val">${corrSignedDisplay}</span>
          </div>
          <div class="calc-formula-line">${escapeHtml(corrFormulaText)}</div>
          <div class="calc-math-line">${corrMathHtml}</div>
        </div>

        <div class="calc-step-box">
          <div class="calc-step-head">
            <span class="calc-step-title">4. Total Bolus (${res.stepU} U Step &amp; ${res.maxBolusU} U Cap)</span>
            <span class="calc-step-val">${res.totalBolusU.toFixed(2)} U</span>
          </div>
          <div class="calc-formula-line">Total = min( MaxBolusCap, floor_${res.stepU}( max(0, MealU + CorrU) ) )</div>
          <div class="calc-math-line">
            max(0, ${res.rawMealExactU.toFixed(2)} ${corrInSumStr}) = ${res.unroundedTotalU.toFixed(2)} U &rarr; floored to ${res.stepU} U = ${res.uncappedBolusU.toFixed(2)} U
            ${res.isCappedByMaxBolus ? `<br/><b style="color:var(--rose);">Capped by Max Bolus limit (${res.maxBolusU} U) &rarr; ${res.totalBolusU.toFixed(2)} U</b>` : `= <b>${res.totalBolusU.toFixed(2)} U</b>`}
          </div>
        </div>

        <div class="calc-step-box" style="margin-bottom:12px;">
          <div class="calc-step-head">
            <span class="calc-step-title">5. Immediate vs. Extended Split</span>
            <span class="calc-step-val">${res.nowU.toFixed(2)}U / ${res.extU.toFixed(2)}U</span>
          </div>
          <div class="calc-formula-line">${escapeHtml(splitFormulaText)}</div>
          <div class="calc-math-line">${splitMathHtml}</div>
        </div>

        <button type="button" class="btn-primary-blue" data-action="close-modal">Done</button>
      </div>
    </div>
  `;
}

function renderApp() {
  const root = document.getElementById('app');
  if (!root) return;

  if (!state.settings.consentAccepted) {
    root.innerHTML = renderConsentGateView();
    renderModalLayer();
    bindViewEvents();
    return;
  }

  const unlocked = isProfileUnlocked();
  if (!unlocked) {
    root.innerHTML = `
      <div class="app-shell">
        ${renderTopBar(true)}
        ${renderSettingsView(true)}
      </div>
    `;
    renderModalLayer();
    bindViewEvents();
    return;
  }

  const bodyHtml = state.view === 'settings' ? renderSettingsView(false) : renderCalculatorView();
  root.innerHTML = `
    <div class="app-shell">
      ${renderTopBar(false)}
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
  const chk2 = document.getElementById('chk-consent-2');
  const btnAccept = document.getElementById('btn-accept-consent');
  if (chk1 && chk2 && btnAccept) {
    const syncBtn = () => {
      state.consentCheck1 = chk1.checked;
      state.consentCheck2 = chk2.checked;
      btnAccept.disabled = !(state.consentCheck1 && state.consentCheck2);
    };
    chk1.addEventListener('change', syncBtn);
    chk2.addEventListener('change', syncBtn);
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
        state.inputs.slotId = detectTimeSlotId(new Date(), state.settings);
        state.view = check.valid ? 'calc' : 'settings';
        renderApp();
        showToast(check.valid ? 'Profile restored from JSON!' : 'Backup loaded — review settings and save.');
      } catch (err) {
        showToast(err.message || 'Could not import JSON backup');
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

  if (action === 'accept-consent') {
    if (!state.consentCheck1 || !state.consentCheck2) return;
    state.settings.consentAccepted = true;
    state.settings.consentTimestamp = new Date().toISOString();
    saveLocalProfile(state.settings);
    renderApp();
  } else if (action === 'nav') {
    state.view = btn.dataset.target;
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
    ['in-bg', 'in-iob', 'in-carbs', 'in-fat', 'in-protein'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    document.querySelectorAll('[data-action="pick-trend"]').forEach(b => {
      b.classList.toggle('selected', b.dataset.trend === 'flat');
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
  } else if (action === 'open-confirm-erase') {
    state.modal = 'confirmErase';
    renderModalLayer();
  } else if (action === 'confirm-erase-all') {
    await eraseAllLocalAndCloudData();
    state.settings = createBlankProfile('mgdl');
    state.driveUser = null;
    state.consentCheck1 = false;
    state.consentCheck2 = false;
    state.modal = null;
    state.view = 'calc';
    renderApp();
    showToast('All local and Drive appData erased');
  } else if (action === 'close-modal') {
    state.modal = null;
    renderModalLayer();
  } else if (action === 'close-modal-bg') {
    if (e.target === btn) {
      state.modal = null;
      renderModalLayer();
    }
  } else if (action === 'set-theme') {
    syncDraftSettingsFromDom();
    state.theme = btn.dataset.theme;
    localStorage.setItem('glucofox_theme', state.theme);
    applyTheme();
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
      state.settings.trendModerateShift =
        Number(state.settings.trendModerateShift) === prevCfg.defaultTrendMod
          ? nextCfg.defaultTrendMod
          : (convertBgNumber(state.settings.trendModerateShift, prevUnit, nextUnit) || nextCfg.defaultTrendMod);
      state.settings.trendRapidShift =
        Number(state.settings.trendRapidShift) === prevCfg.defaultTrendRap
          ? nextCfg.defaultTrendRap
          : (convertBgNumber(state.settings.trendRapidShift, prevUnit, nextUnit) || nextCfg.defaultTrendRap);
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
      // Split the longest existing slot cleanly in half so 24h coverage stays valid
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
      showToast(check.reason);
      return;
    }
    state.settings.setupCompleted = true;
    state.settings = saveLocalProfile(state.settings);
    if (!state.inputs.slotManualOverride || !state.settings.slots.some(s => s.id === state.inputs.slotId)) {
      state.inputs.slotId = detectTimeSlotId(new Date(), state.settings);
    }

    if (hasActiveDriveToken()) {
      try {
        await pushProfileToDrive(state.settings);
        showToast('Saved locally & synced to your Google Drive!');
      } catch (err) {
        showToast(`Saved locally (Drive sync warning: ${err.message})`);
      }
    } else {
      showToast('Profile saved on this device!');
    }
    state.view = 'calc';
    renderApp();
  } else if (action === 'export-json') {
    syncDraftSettingsFromDom();
    exportProfileAsJsonFile(state.settings);
    showToast('Downloaded settings JSON backup');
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
    try {
      if (!getEffectiveGoogleClientId()) {
        state.showClientIdEditor = true;
        renderApp();
      }
      const userMeta = await connectGoogleDriveSync();
      state.driveUser = userMeta;
      const remote = await pullProfileFromDrive();
      if (remote && validateClinicalProfile(remote).valid) {
        const localTime = state.settings.updatedAt ? Date.parse(state.settings.updatedAt) : 0;
        const remoteTime = remote.updatedAt ? Date.parse(remote.updatedAt) : 0;
        if (!isProfileUnlocked() || remoteTime >= localTime) {
          state.settings = saveLocalProfile({ ...remote, setupCompleted: true });
          state.inputs.slotId = detectTimeSlotId(new Date(), state.settings);
          showToast('Restored your GlucoFox profile from Google Drive!');
        } else {
          await pushProfileToDrive(state.settings);
          showToast('Synced your profile to Google Drive!');
        }
      } else if (isProfileUnlocked()) {
        await pushProfileToDrive(state.settings);
        showToast('Backed up your profile to Google Drive!');
      } else {
        showToast('Google Drive connected — finish setup below to sync.');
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

(async () => {
  await loadRuntimeConfig();
  renderApp();
})();
