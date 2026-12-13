/**
 * GlucoFox Read Me & Learning Center (#WeAreNotWaiting)
 * Intentionally styled as a warm editorial Learning Center with a Topic Dropdown
 * (distinct from the numbered circle Setup Stepper) + embedded 1-minute FPU video!
 */

export const RESOURCE_CHAPTERS = [
  {
    id: 'overview',
    shortTitle: 'Core Ratios & Pump / Pen Differences',
    fullTitle: 'Core Insulin Ratios Across Pumps & Pens',
    eyebrow: 'LEARNING GUIDE · CORE FOUNDATION',
    eyebrowClass: 'eyebrow-blue'
  },
  {
    id: 'fpu',
    shortTitle: '🎬 Fat-Protein Units (FPUs) + 1-Min Video',
    fullTitle: 'Fat-Protein Units (FPUs) & Gastric Delay',
    eyebrow: 'LEARNING GUIDE · WARSAW & KATIE BARTEL RD',
    eyebrowClass: 'eyebrow-orange'
  },
  {
    id: 'cgm',
    shortTitle: 'CGM Trend Arrows (Optional & 4-Way)',
    fullTitle: 'CGM Trend Arrows (Optional & 4-Way Tunable)',
    eyebrow: 'LEARNING GUIDE · 30-MINUTE MOMENTUM',
    eyebrowClass: 'eyebrow-indigo'
  },
  {
    id: 'sensitivity',
    shortTitle: 'Sensitivity Modes (Activity −% & Sick +%)',
    fullTitle: 'Sensitivity Modes: Workouts (−%) & Sick Days (+%)',
    eyebrow: 'LEARNING GUIDE · SENSITIVITY & ILLNESS',
    eyebrowClass: 'eyebrow-green'
  },
  {
    id: 'pumps-pens',
    shortTitle: 'Delivering Splits on Pumps vs. Pens',
    fullTitle: 'Delivering Extended Splits on Pumps vs. Pens (MDI)',
    eyebrow: 'LEARNING GUIDE · PRACTICAL DELIVERY',
    eyebrowClass: 'eyebrow-blue'
  },
  {
    id: 'references',
    shortTitle: 'Scientific Papers & Open-Source Links',
    fullTitle: 'Peer-Reviewed Papers & Open-Source Links',
    eyebrow: 'LEARNING GUIDE · CLINICAL BIBLIOGRAPHY',
    eyebrowClass: 'eyebrow-blue'
  }
];

export function normalizeResourceTopic(topic) {
  if (!topic || topic === 'top') return 'overview';
  if (topic === 'activity') return 'sensitivity';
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
            <div class="pillar-desc">Adapts to your equipment: <b>ICR</b>, <b>ISF</b>, and <b>Target</b> for all pumps &amp; pens (plus Omnipod's optional <b>Correct Above</b> threshold).</div>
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
            <div class="pillar-title">Sensitivity Modes (−% &amp; +%) <span class="mini-tag tag-opt">Optional</span></div>
            <div class="pillar-desc">Custom percentage adjustments—reduce doses for workouts (<b>Walk −25%</b>, <b>Gym −40%</b>) or boost doses on resistant days (<b>Sick +25%</b>).</div>
          </div>
        </div>
      </div>

      <div class="readme-links-box">
        <div style="font-size:11px; font-weight:700; color:var(--text-secondary); margin-bottom:7px; letter-spacing:0.04em;">
          EXPLORE THE GLUCOFOX LEARNING CENTER
        </div>
        <button type="button" class="video-promo-btn" data-action="open-resources" data-topic="fpu">
          <span style="font-size:18px;">🎬</span>
          <span style="text-align:left; flex:1;">
            <b style="display:block; font-size:13px;">Watch: What Is an FPU? (1-Min Video)</b>
            <span style="font-size:11.5px; opacity:0.88; font-weight:500;">Visual guide to delayed fat &amp; protein spikes</span>
          </span>
          <span>&rarr;</span>
        </button>
        <div class="resource-chip-grid" style="margin-top:8px;">
          <button type="button" class="resource-jump-chip" data-action="open-resources" data-topic="overview">💉 Pumps &amp; Pens Ratios</button>
          <button type="button" class="resource-jump-chip" data-action="open-resources" data-topic="cgm">📈 CGM Arrows Guide</button>
          <button type="button" class="resource-jump-chip" data-action="open-resources" data-topic="sensitivity">🌡️ Sensitivity &amp; Sick Days</button>
          <button type="button" class="resource-jump-chip" data-action="open-resources" data-topic="references">🔬 Scientific Papers</button>
        </div>
      </div>
    </div>
  `;
}

function renderFpuVideoEmbedHtml() {
  return `
    <div class="fpu-video-card">
      <div class="fpu-video-header">
        <span class="badge badge-orange" style="font-size:11px;">🎬 1-Minute Learning Center Video</span>
        <span style="font-size:11.5px; color:var(--text-secondary); font-weight:600;">Sound On 🔊</span>
      </div>
      <video
        class="fpu-video-player"
        controls
        playsinline
        preload="metadata"
        poster="./fpu-poster.jpg"
      >
        <source src="./fpu-explainer.mp4" type="video/mp4" />
        Your browser does not support embedded HTML5 video.
      </video>
    </div>
  `;
}

function renderChapterBodyHtml(chapterId) {
  switch (chapterId) {
    case 'overview':
      return `
        <p class="resource-p">
          Across almost all insulin pumps and smart pens, three core ratio numbers are universal—while one fourth threshold is specific to Omnipod:
        </p>
        <ul class="resource-list">
          <li><b>Insulin-to-Carb Ratio (ICR, g/U) — Universal:</b> How many grams of total carbohydrate are covered by <code>1.0 U</code> of rapid-acting insulin. Smaller numbers mean stronger insulin doses.</li>
          <li><b>Correction Factor / Sensitivity (ISF) — Universal:</b> How much <code>1.0 U</code> of insulin lowers your blood glucose (in <code>mg/dL</code> or <code>mmol/L</code>).</li>
          <li><b>Target Glucose — Universal:</b> The goal blood sugar your correction aims for. On <b>Tandem, Medtronic, Ypsomed, InPen, DIY Loop, and MDI pens</b>, positive corrections begin immediately above Target.</li>
          <li><b>Correct Above — Omnipod Only:</b> Omnipod 5 and Omnipod Dash let you set a slightly higher buffer (e.g. Target <code>110</code>, Correct Above <code>120</code>) before positive corrections kick in. Selecting your delivery device in Step 2 shows or hides this box automatically so you only enter parameters your equipment actually uses.</li>
          <li><b>Reverse Correction, IOB &amp; Max Bolus Cap:</b> Below Target, Reverse Correction gently trims meal insulin to protect against post-meal lows; leftover Correction IOB prevents stacking; and your mandatory <b>Max Single Bolus Cap</b> guards against typos.</li>
        </ul>
      `;

    case 'fpu':
      return `
        ${renderFpuVideoEmbedHtml()}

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

    case 'sensitivity':
      return `
        <p class="resource-p">
          Real-life insulin sensitivity isn't static—physical activity makes insulin work <i>faster and stronger</i>, whereas illness, fever, or acute stress triggers counter-regulatory hormones that cause temporary <i>insulin resistance</i>:
        </p>
        <ul class="resource-list">
          <li><b>Light-to-Moderate Activity (e.g., Walk <code>−25%</code>):</b> Consensus Type 1 Diabetes exercise guidelines (Riddell et al., <i>The Lancet Diabetes &amp; Endocrinology</i>) commonly recommend <b><code>−20%</code> to <code>−30%</code></b> less meal insulin when brisk walking or errands fall within 2 hours of eating.</li>
          <li><b>Workouts &amp; Training (e.g., Gym <code>−40%</code>):</b> Sustained aerobic or mixed workouts within 2 hours of eating commonly require <b><code>−35%</code> to <code>−50%</code></b> less meal insulin (often paired with temporary basal reduction or Exercise Mode on pumps).</li>
          <li><b>Illness &amp; Resistance Days (e.g., Sick <code>+25%</code>):</b> Colds, viral illness, stress, or luteal-phase hormone shifts frequently boost meal insulin requirements by <b><code>+15%</code> to <code>+30%</code></b>. Always check ketones when ill and follow your clinic's Sick-Day rules.</li>
          <li><b>Fully Customizable:</b> In Step 6 (Sensitivity), tap <code>−</code> (Reduce) or <code>+</code> (Increase) on any preset to tailor modes for your own life, or toggle Sensitivity Modes off completely.</li>
        </ul>
      `;

    case 'pumps-pens':
      return `
        <ul class="resource-list">
          <li><b>Insulin Pumps (Manual Mode / Extended / Dual-Wave Bolus):</b> Set your dosing increment to <code>0.05 U</code> (or <code>0.1 U</code>). When an Extended Split activates, program the <b>Immediate % / Extended %</b> and <b>Duration Hours</b> shown on the Blue/Orange split bar. <i>(Note: Automated/AID modes often disable native extended boluses; many AID users switch briefly to Manual Mode for heavy FPU meals or log delayed slow-carb entries per their clinician's guidance.)</i></li>
          <li><b>Multiple Daily Injections (MDI) / Smart Pens:</b> Select <b>Insulin Pen / MDI</b> in Step 2 (<code>0.5 U</code> or <code>0.1 U</code> increment). Because pens cannot drip insulin continuously over 4 hours, MDI users who dose for fat/protein typically discuss delivering the <b>Immediate</b> portion upfront and evaluating a smaller follow-up dose 1.5–2.5 hours later based on CGM readings with their care team.</li>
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

export function renderResourcesLibraryViewHtml(
  activeTopic = 'overview',
  returnTarget = 'calc',
  returnLabel = 'Back to Calculator',
  fromSetupMode = false
) {
  const cleanId = normalizeResourceTopic(activeTopic);
  const idx = RESOURCE_CHAPTERS.findIndex(c => c.id === cleanId);
  const chapter = RESOURCE_CHAPTERS[idx >= 0 ? idx : 0];
  const prevChap = idx > 0 ? RESOURCE_CHAPTERS[idx - 1] : null;
  const nextChap = idx < RESOURCE_CHAPTERS.length - 1 ? RESOURCE_CHAPTERS[idx + 1] : null;

  return `
    ${fromSetupMode ? `
      <button type="button" class="learning-return-banner" data-action="nav" data-target="${returnTarget}">
        <span>&larr; ${returnLabel}</span>
        <span style="font-size:11px; opacity:0.85; font-weight:600;">Draft saved ✓</span>
      </button>
    ` : ''}

    <!-- Distinct Warm Editorial Learning Center Header + Topic Dropdown (Zero 6-Pill Grid Confusion!) -->
    <div class="card learning-center-header-card">
      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:10px;">
        <div style="display:flex; align-items:center; gap:9px;">
          <div class="learning-book-badge">📖</div>
          <div>
            <div style="font-size:15.5px; font-weight:800; letter-spacing:-0.015em;">GlucoFox Learning Center</div>
            <div style="font-size:11.5px; color:var(--text-secondary); font-weight:600;">Reference Guide ${idx + 1} of ${RESOURCE_CHAPTERS.length}</div>
          </div>
        </div>
        ${!fromSetupMode ? `
          <button type="button" class="btn-ghost" style="padding:6px 11px; font-size:12px;" data-action="nav" data-target="${returnTarget}">
            &larr; ${returnLabel}
          </button>
        ` : ''}
      </div>

      <label for="sel-learning-topic" style="display:block; font-size:11px; font-weight:700; color:var(--orange); letter-spacing:0.05em; text-transform:uppercase; margin-bottom:5px;">
        Choose Guide Topic
      </label>
      <select id="sel-learning-topic" class="learning-topic-select" aria-label="Choose Learning Center guide topic">
        ${RESOURCE_CHAPTERS.map((c, i) => `
          <option value="${c.id}" ${c.id === chapter.id ? 'selected' : ''}>
            Guide ${i + 1}: ${c.shortTitle}
          </option>
        `).join('')}
      </select>
    </div>

    <!-- Active Single Guide Article -->
    <div class="card resource-article-card learning-article-accent">
      <div class="section-eyebrow ${chapter.eyebrowClass}">${chapter.eyebrow}</div>
      <h2 class="resource-h3" style="font-size:18.5px; margin-bottom:10px;">${chapter.fullTitle}</h2>
      ${renderChapterBodyHtml(chapter.id)}
    </div>

    <!-- Bottom Prev / Next Guide Navigation -->
    <div class="wizard-footer-row">
      ${prevChap ? `
        <button type="button" class="btn-ghost wizard-nav-btn" data-action="pick-resource-chapter" data-topic="${prevChap.id}">
          &larr; Prev Guide
        </button>
      ` : `
        <button type="button" class="btn-ghost wizard-nav-btn" data-action="nav" data-target="${returnTarget}">
          &larr; ${returnLabel}
        </button>
      `}

      ${nextChap ? `
        <button type="button" class="btn-recalc wizard-nav-btn" style="background:var(--orange-soft); color:var(--orange);" data-action="pick-resource-chapter" data-topic="${nextChap.id}">
          Next Guide &rarr;
        </button>
      ` : `
        <button type="button" class="btn-primary-blue wizard-nav-btn" data-action="nav" data-target="${returnTarget}">
          Done &middot; ${returnLabel}
        </button>
      `}
    </div>
  `;
}
