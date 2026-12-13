/**
 * GlucoFox Read Me & Paged Clinical Resources Library (#WeAreNotWaiting)
 * Organized as a clean 6-chapter, 1-page-at-a-time interactive reader with
 * instant chapter jumping and Previous / Next navigation.
 */

export const RESOURCE_CHAPTERS = [
  {
    id: 'overview',
    num: 1,
    shortTitle: '1. Core Ratios',
    fullTitle: 'Core Insulin Ratios, IOB & Safety Guardrails',
    eyebrow: 'CHAPTER 1 OF 6 · CORE FOUNDATION',
    eyebrowClass: 'eyebrow-blue'
  },
  {
    id: 'fpu',
    num: 2,
    shortTitle: '2. Fat-Protein',
    fullTitle: 'Fat-Protein Units (FPUs) & Gastric Delay',
    eyebrow: 'CHAPTER 2 OF 6 · WARSAW & KATIE BARTEL RD',
    eyebrowClass: 'eyebrow-orange'
  },
  {
    id: 'cgm',
    num: 3,
    shortTitle: '3. CGM Arrows',
    fullTitle: 'CGM Trend Arrows (Optional & 4-Way Tunable)',
    eyebrow: 'CHAPTER 3 OF 6 · 30-MINUTE MOMENTUM',
    eyebrowClass: 'eyebrow-indigo'
  },
  {
    id: 'activity',
    num: 4,
    shortTitle: '4. Reductions',
    fullTitle: 'Bolus Reduction Modes (Activity & Life Presets)',
    eyebrow: 'CHAPTER 4 OF 6 · EXERCISE & SENSITIVITY',
    eyebrowClass: 'eyebrow-green'
  },
  {
    id: 'pumps-pens',
    num: 5,
    shortTitle: '5. Pumps & Pens',
    fullTitle: 'Delivering Splits on Pumps vs. Smart Pens (MDI)',
    eyebrow: 'CHAPTER 5 OF 6 · PRACTICAL DELIVERY',
    eyebrowClass: 'eyebrow-blue'
  },
  {
    id: 'references',
    num: 6,
    shortTitle: '6. Papers & Links',
    fullTitle: 'Peer-Reviewed Papers & Open-Source Links',
    eyebrow: 'CHAPTER 6 OF 6 · CLINICAL BIBLIOGRAPHY',
    eyebrowClass: 'eyebrow-blue'
  }
];

export function normalizeResourceTopic(topic) {
  if (!topic || topic === 'top') return 'overview';
  return RESOURCE_CHAPTERS.some(c => c.id === topic) ? topic : 'overview';
}

export function renderReadMeSummaryCardHtml() {
  return `
    <div class="card readme-hero-card">
      <div class="card-header-row" style="margin-bottom:8px;">
        <span class="card-title">📖 How GlucoFox Works</span>
        <span class="badge badge-blue">#WeAreNotWaiting</span>
      </div>
      <p class="explainer-lead">
        Standard bolus calculators only look at <b>carbohydrates</b> and your <b>current blood sugar</b>. GlucoFox combines <b>four clear building blocks</b>—and lets you turn off any optional block you don't use:
      </p>

      <div class="readme-pillars">
        <div class="readme-pillar">
          <div class="pillar-num pillar-blue">1</div>
          <div>
            <div class="pillar-title">Core Carbs &amp; Glucose Correction <span class="mini-tag tag-req">Required</span></div>
            <div class="pillar-desc">Your personal time-of-day Carb Ratio (<b>ICR</b>), Correction Factor (<b>ISF</b>), Target Glucose, and active Correction <b>IOB</b>.</div>
          </div>
        </div>

        <div class="readme-pillar">
          <div class="pillar-num pillar-orange">2</div>
          <div>
            <div class="pillar-title">Fat &amp; Protein Extended Split (FPU) <span class="mini-tag tag-opt">Optional</span></div>
            <div class="pillar-desc">Uses the Warsaw / Katie Bartel RD <b>Fat-Protein Unit</b> model to add gentle extended insulin over <b>3–8 hours</b> for heavy meals.</div>
          </div>
        </div>

        <div class="readme-pillar">
          <div class="pillar-num pillar-indigo">3</div>
          <div>
            <div class="pillar-title">CGM Trend Arrow Projection <span class="mini-tag tag-opt">Optional</span></div>
            <div class="pillar-desc">Projects 30-minute glucose direction across all four arrows (<b>↓ ↘ ↗ ↑</b>). Using fingersticks only? Toggle it off in one tap.</div>
          </div>
        </div>

        <div class="readme-pillar">
          <div class="pillar-num pillar-green">4</div>
          <div>
            <div class="pillar-title">Bolus Reduction Modes <span class="mini-tag tag-opt">Optional</span></div>
            <div class="pillar-desc">Custom percentage reductions for walks, gym, swimming, or high-sensitivity days.</div>
          </div>
        </div>
      </div>

      <div class="readme-links-box">
        <div style="font-size:11px; font-weight:700; color:var(--text-secondary); margin-bottom:7px; letter-spacing:0.04em;">
          JUMP TO A CHAPTER IN THE RESOURCE LIBRARY
        </div>
        <div class="resource-chip-grid">
          <button type="button" class="resource-jump-chip" data-action="open-resources" data-topic="fpu">🥑 2. Fat-Protein Guide</button>
          <button type="button" class="resource-jump-chip" data-action="open-resources" data-topic="cgm">📈 3. CGM Arrows Guide</button>
          <button type="button" class="resource-jump-chip" data-action="open-resources" data-topic="activity">🏃 4. Reduction Modes</button>
          <button type="button" class="resource-jump-chip" data-action="open-resources" data-topic="references">🔬 6. Scientific Papers</button>
        </div>
      </div>
    </div>
  `;
}

function renderChapterBodyHtml(chapterId) {
  switch (chapterId) {
    case 'overview':
      return `
        <p class="resource-p">
          Your baseline meal and correction dose comes from four clinician-prescribed numbers that can stay constant all day (1 slot) or vary across up to 6 time-of-day blocks (for example, stronger morning ratios for Dawn Phenomenon):
        </p>
        <ul class="resource-list">
          <li><b>Insulin-to-Carb Ratio (ICR, g/U):</b> How many grams of total carbohydrate are covered by <code>1.0 U</code> of rapid-acting insulin. Smaller numbers mean stronger insulin doses.</li>
          <li><b>Correction Factor / Sensitivity (ISF):</b> How much <code>1.0 U</code> of insulin lowers your blood glucose (in <code>mg/dL</code> or <code>mmol/L</code>).</li>
          <li><b>Target &amp; Correct-Above Threshold:</b> GlucoFox only adds positive correction insulin when your (projected) glucose exceeds <b>Correct Above</b>, aiming back to <b>Target</b>. When below Target, <b>Reverse Correction</b> gently trims meal insulin to protect against post-meal lows.</li>
          <li><b>Correction IOB &amp; Max Bolus Cap:</b> Active leftover Correction Insulin on Board is subtracted so corrections aren't stacked, and your mandatory <b>Max Single Bolus Cap</b> acts as a hard ceiling against accidental carb or BG typos.</li>
        </ul>
      `;

    case 'fpu':
      return `
        <p class="resource-p">
          Have you ever nailed the carb count for pizza, sushi with tempura, steak, or creamy pasta—looked totally in range 90 minutes later—and then climbed sharply <b>3 to 6 hours after eating</b>? Two biological mechanisms cause this:
        </p>
        <ul class="resource-list">
          <li><b>Late Gluconeogenesis &amp; Free Fatty Acids:</b> Dietary protein converts slowly into glucose over several hours, while dietary fat causes temporary post-meal insulin resistance 3–6 hours later.</li>
          <li><b>High-Fat Gastric Delay (Bell et al.):</b> Large fat loads (typically <code>&ge; 35g</code> fat) physically slow stomach emptying. Delivering 100% of rapid insulin upfront can cause an early dip at 1 hour followed by a stubborn rebound high at 4–6 hours.</li>
        </ul>

        <div class="resource-formula-callout">
          <b>How GlucoFox Calculates FPUs:</b><br/>
          1. <code>FP Calories = (9 &times; Fat_g) + (4 &times; Protein_g)</code><br/>
          2. <code>1.0 FPU = 100 kcal from Fat &amp; Protein</code><br/>
          3. Full Warsaw (100%): <code>1 FPU = 10g</code> slow carb-equivalents.<br/>
          4. <b>Adult Starting Scale (50%):</b> Dietitian <b>Katie Bartel, RD CDE</b> recommends starting conservatively at <b>50% FPU Scale</b> (<code>1 FPU = 5g</code> slow carbs) to avoid late lows, adjusting only if 4–6h glucose still rises &gt;30 mg/dL (1.7 mmol/L).
        </div>

        <ul class="resource-list">
          <li><b>Activation Gates (Fat &ge; 15g or Prot &ge; 30g):</b> Keeps extended splits turned off on everyday lean meals (unless it's a low-carb protein meal like salmon/steak with <code>Carbs &lt; 10g</code> and <code>FPU &ge; 1.5</code>).</li>
          <li><b>Duration Tiers:</b> <code>1 FPU</code> &rarr; <b>3h</b> &middot; <code>2 FPU</code> &rarr; <b>4h</b> &middot; <code>3 FPU</code> &rarr; <b>5h</b> &middot; <code>&ge;4 FPU</code> &rarr; <b>6–8h</b>.</li>
          <li><b>Heavy-Fat Split (&ge; 35g Fat):</b> Suggests bolusing at first bite (<code>0 min</code>) and shifts <b>25% of meal carbs</b> into the extended portion.</li>
        </ul>
      `;

    case 'cgm':
      return `
        <p class="resource-p">
          A Blood Glucose reading of <code>130 mg/dL (7.2 mmol/L)</code> rising rapidly (<code>↑</code>) behaves very differently over a meal than <code>130 mg/dL</code> dropping rapidly (<code>↓</code>). Published endocrine society guidelines (Aleppo et al., Laffel et al.) translate CGM rate-of-change arrows into an expected <b>30-minute glucose shift</b> divided by your personal <b>ISF</b>:
        </p>
        <ul class="resource-list">
          <li><b><code>↘</code> Falling / <code>↗</code> Rising (1–2 mg/dL/min &middot; 0.06–0.11 mmol/L/min):</b> Moderate momentum; GlucoFox defaults conservatively to <b><code>15 mg/dL</code> (<code>0.8 mmol/L</code>)</b>.</li>
          <li><b><code>↓</code> Falling Fast / <code>↑</code> Rising Fast (&gt;2 mg/dL/min &middot; &gt;0.11 mmol/L/min):</b> Rapid momentum; GlucoFox defaults conservatively to <b><code>30 mg/dL</code> (<code>1.7 mmol/L</code>)</b>.</li>
          <li><b>Independent 4-Way Tuning:</b> You can set gentler upward additions (or <code>0</code>) to prevent stacking while keeping stronger downward protections on <code>↘</code> and <code>↓</code>.</li>
          <li><b>Critical Safety Rule:</b> Never apply upward arrows (<code>↗</code> or <code>↑</code>) within 30 minutes of eating low-rescue carbs—rebound arrows can cause secondary hypoglycemia.</li>
          <li><b>No CGM?</b> Toggle <b>CGM Trend Directions</b> to <b>Off</b> in Settings for a clean fingerstick-only calculator.</li>
        </ul>
      `;

    case 'activity':
      return `
        <p class="resource-p">
          When rapid-acting meal insulin is active (within <b>1–2 hours after a bolus</b>), physical movement accelerates insulin absorption and muscle glucose uptake. Consensus Type 1 Diabetes exercise guidelines (Riddell et al., <i>The Lancet Diabetes &amp; Endocrinology</i>) recommend reducing pre-meal boluses when activity is planned within 2 hours:
        </p>
        <ul class="resource-list">
          <li><b>Light-to-Moderate Aerobic Activity (Brisk Walk, Errands, Gentle Cycling):</b> Commonly <b><code>−20%</code> to <code>−30%</code></b> meal bolus reduction.</li>
          <li><b>Sustained Aerobic / Mixed Gym / Swimming:</b> Commonly <b><code>−35%</code> to <code>−50%</code></b> meal bolus reduction (often paired with temporary basal reduction or Exercise Mode on pumps).</li>
          <li><b>Custom Personal Modes:</b> In Settings (or Onboarding Step 6), you can rename, edit, delete, or add up to 8 custom presets (e.g., <i>Dog Walk −15%</i>, <i>Swim −45%</i>, <i>Cycle Day 1 −20%</i>)—or toggle Reduction Modes off completely.</li>
        </ul>
      `;

    case 'pumps-pens':
      return `
        <ul class="resource-list">
          <li><b>Insulin Pumps (Manual Mode / Extended / Dual-Wave Bolus):</b> Set your dosing increment to <code>0.05 U</code> (or <code>0.1 U</code>). When an Extended Split activates, program the <b>Immediate % / Extended %</b> and <b>Duration Hours</b> shown on the Blue/Orange split bar. <i>(Note: Automated/AID modes often disable native extended boluses; many AID users switch briefly to Manual Mode for heavy FPU meals or log delayed slow-carb entries per their clinician's guidance.)</i></li>
          <li><b>Multiple Daily Injections (MDI) / Smart Pens:</b> Set your dosing increment to <code>0.5 U</code> (half-unit pen) or <code>0.1 U</code>. Because pens cannot drip insulin continuously over 4 hours, MDI users who dose for fat/protein typically discuss delivering the <b>Immediate</b> portion upfront and evaluating a smaller follow-up dose 1.5–2.5 hours later based on CGM readings with their care team.</li>
        </ul>
      `;

    case 'references':
    default:
      return `
        <div class="ref-links-list" style="margin-top:2px;">
          <a class="ref-link-item" href="https://www.katiebartel.ca/2021/08/12/calculating-fat-protein-math-for-type-1-diabetes/" target="_blank" rel="noopener noreferrer">
            <div class="ref-link-title">Katie Bartel, RD CDE (2021) &nearr;</div>
            <div class="ref-link-sub"><i>Calculating Fat &amp; Protein Math for Type 1 Diabetes</i> — Practical adult 50% FPU scaling &amp; extended duration tiers.</div>
          </a>

          <a class="ref-link-item" href="https://pubmed.ncbi.nlm.nih.gov/22040840/" target="_blank" rel="noopener noreferrer">
            <div class="ref-link-title">Pańkowska E, Błazik M, Groele L (2012) &middot; <i>Pediatric Diabetes</i> &nearr;</div>
            <div class="ref-link-sub"><i>Warsaw Fat-Protein Unit (FPU) Method</i> — Foundational 100 kcal Fat-Protein Unit clinical trial.</div>
          </a>

          <a class="ref-link-item" href="https://pubmed.ncbi.nlm.nih.gov/25904804/" target="_blank" rel="noopener noreferrer">
            <div class="ref-link-title">Bell KJ, Smart CE, Steil GM, et al. (2015) &middot; <i>Diabetes Care</i> &nearr;</div>
            <div class="ref-link-sub"><i>Impact of fat, protein, and glycemic index on postprandial glucose control in Type 1 Diabetes.</i></div>
          </a>

          <a class="ref-link-item" href="https://pubmed.ncbi.nlm.nih.gov/29344577/" target="_blank" rel="noopener noreferrer">
            <div class="ref-link-title">Aleppo G, Laffel LM, Ahmann AJ, et al. (2017) &middot; <i>J Endocr Soc</i> &nearr;</div>
            <div class="ref-link-sub"><i>A Practical Approach to Using Trend Arrows on Continuous Glucose Monitoring Systems in Adults.</i></div>
          </a>

          <a class="ref-link-item" href="https://pubmed.ncbi.nlm.nih.gov/28126459/" target="_blank" rel="noopener noreferrer">
            <div class="ref-link-title">Riddell MC, Gallen IW, Smart CE, et al. (2017) &middot; <i>Lancet Diabetes Endocrinol</i> &nearr;</div>
            <div class="ref-link-sub"><i>Exercise management in type 1 diabetes: a consensus statement.</i></div>
          </a>

          <a class="ref-link-item" href="https://wearenotwaiting.net/" target="_blank" rel="noopener noreferrer">
            <div class="ref-link-title">#WeAreNotWaiting Open-Source Diabetes Community &nearr;</div>
            <div class="ref-link-sub">Patient-driven open-source Type 1 Diabetes innovation &amp; safety transparency.</div>
          </a>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:4px;">
            <a class="btn-ghost" style="text-decoration:none; font-size:12px;" href="./disclaimer.html" target="_blank" rel="noopener noreferrer">⚖️ Clinical Disclaimer</a>
            <a class="btn-ghost" style="text-decoration:none; font-size:12px;" href="./privacy.html" target="_blank" rel="noopener noreferrer">🔒 Privacy Policy</a>
          </div>
          <a class="btn-ghost" style="text-decoration:none; font-size:12.5px; width:100%;" href="https://github.com/pbritosa/glucofox" target="_blank" rel="noopener noreferrer">
            💻 View Open-Source Code on GitHub (AGPLv3) &nearr;
          </a>
        </div>
      `;
  }
}

export function renderResourcesLibraryViewHtml(activeTopic = 'overview', returnTarget = 'calc', returnLabel = 'Back to Calculator') {
  const cleanId = normalizeResourceTopic(activeTopic);
  const idx = RESOURCE_CHAPTERS.findIndex(c => c.id === cleanId);
  const chapter = RESOURCE_CHAPTERS[idx >= 0 ? idx : 0];
  const prevChap = idx > 0 ? RESOURCE_CHAPTERS[idx - 1] : null;
  const nextChap = idx < RESOURCE_CHAPTERS.length - 1 ? RESOURCE_CHAPTERS[idx + 1] : null;
  const pct = Math.round(((idx + 1) / RESOURCE_CHAPTERS.length) * 100);

  return `
    <!-- Chapter Navigator Card -->
    <div class="card" style="padding:14px 15px;">
      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:9px;">
        <div>
          <div style="font-size:15px; font-weight:800; letter-spacing:-0.015em;">📚 Resource Library</div>
          <div style="font-size:11.5px; color:var(--text-secondary); font-weight:600;">Chapter ${chapter.num} of ${RESOURCE_CHAPTERS.length}</div>
        </div>
        <button type="button" class="btn-ghost" style="padding:6px 11px; font-size:12px;" data-action="nav" data-target="${returnTarget}">
          &larr; ${returnLabel}
        </button>
      </div>

      <div class="wizard-progress-track" style="margin-bottom:10px;">
        <div class="wizard-progress-fill" style="width:${pct}%;"></div>
      </div>

      <div class="chapter-pill-grid">
        ${RESOURCE_CHAPTERS.map(c => `
          <button type="button" class="chapter-pill-btn ${c.id === chapter.id ? 'active' : ''}" data-action="pick-resource-chapter" data-topic="${c.id}">
            ${c.shortTitle}
          </button>
        `).join('')}
      </div>
    </div>

    <!-- Active Single Chapter Page -->
    <div class="card resource-article-card">
      <div class="section-eyebrow ${chapter.eyebrowClass}">${chapter.eyebrow}</div>
      <h2 class="resource-h3" style="font-size:18.5px; margin-bottom:10px;">${chapter.fullTitle}</h2>
      ${renderChapterBodyHtml(chapter.id)}
    </div>

    <!-- Bottom Prev / Next Chapter Navigation -->
    <div class="wizard-footer-row">
      ${prevChap ? `
        <button type="button" class="btn-ghost wizard-nav-btn" data-action="pick-resource-chapter" data-topic="${prevChap.id}">
          &larr; ${prevChap.shortTitle}
        </button>
      ` : `
        <button type="button" class="btn-ghost wizard-nav-btn" data-action="nav" data-target="${returnTarget}">
          &larr; ${returnLabel}
        </button>
      `}

      ${nextChap ? `
        <button type="button" class="btn-primary-blue wizard-nav-btn" data-action="pick-resource-chapter" data-topic="${nextChap.id}">
          Next: ${nextChap.shortTitle} &rarr;
        </button>
      ` : `
        <button type="button" class="btn-primary-blue wizard-nav-btn" data-action="nav" data-target="${returnTarget}">
          Done &middot; ${returnLabel}
        </button>
      `}
    </div>
  `;
}
