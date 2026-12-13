/**
 * GlucoFox Read Me & Clinical Resources Library (#WeAreNotWaiting)
 * Plain-English educational guides and peer-reviewed clinical references.
 */

export function renderReadMeSummaryCardHtml() {
  return `
    <div class="card readme-hero-card">
      <div class="card-header-row" style="margin-bottom:8px;">
        <span class="card-title">📖 Read Me: How GlucoFox Works</span>
        <span class="badge badge-blue">#WeAreNotWaiting</span>
      </div>
      <p class="explainer-lead">
        Most standard bolus calculators only look at <b>carbohydrates</b> and your <b>current blood sugar</b>. GlucoFox is a free, open-source decision-support calculator that brings together <b>four building blocks</b> so you can handle complex meals, glucose momentum, and active days—while keeping every optional feature under your control:
      </p>

      <div class="readme-pillars">
        <div class="readme-pillar">
          <div class="pillar-num pillar-blue">1</div>
          <div>
            <div class="pillar-title">Core Carbs &amp; Glucose Correction <span class="mini-tag tag-req">Required</span></div>
            <div class="pillar-desc">Uses your personal time-of-day Carb Ratio (<b>ICR</b>), Correction Factor (<b>ISF</b>), Target Glucose, and active Correction Insulin on Board (<b>IOB</b>).</div>
          </div>
        </div>

        <div class="readme-pillar">
          <div class="pillar-num pillar-orange">2</div>
          <div>
            <div class="pillar-title">Fat &amp; Protein Extended Split (FPU) <span class="mini-tag tag-opt">Optional</span></div>
            <div class="pillar-desc">Applies the Warsaw / Katie Bartel RD <b>Fat-Protein Unit (FPU)</b> model to suggest gentle extended insulin over <b>3–8 hours</b> for pizza, steak, or rich meals—preventing late 3–6 hour spikes.</div>
          </div>
        </div>

        <div class="readme-pillar">
          <div class="pillar-num pillar-indigo">3</div>
          <div>
            <div class="pillar-title">CGM Trend Arrow Projection <span class="mini-tag tag-opt">Optional</span></div>
            <div class="pillar-desc">Projects where your glucose is heading over the next <b>30 minutes</b> across all four non-flat CGM arrows (<b>↓ ↘ ↗ ↑</b>). Using fingersticks without a CGM? Simply toggle it off.</div>
          </div>
        </div>

        <div class="readme-pillar">
          <div class="pillar-num pillar-green">4</div>
          <div>
            <div class="pillar-title">Bolus Reduction Modes <span class="mini-tag tag-opt">Optional</span></div>
            <div class="pillar-desc">Scales down meal insulin by customizable percentages for planned activity or sensitivity shifts (e.g., <b>Walk −25%</b>, <b>Gym −40%</b>, <b>Swim</b>, or custom presets).</div>
          </div>
        </div>
      </div>

      <div class="readme-links-box">
        <div style="font-size:11.5px; font-weight:700; color:var(--text-secondary); margin-bottom:7px;">
          DEEPER LIBRARY OF RESOURCES &amp; CLINICAL REFERENCES
        </div>
        <div class="resource-chip-grid">
          <button type="button" class="resource-jump-chip" data-action="open-resources" data-topic="fpu">🥑 FPU &amp; Fat Delay Guide</button>
          <button type="button" class="resource-jump-chip" data-action="open-resources" data-topic="cgm">📈 CGM Arrows Guide</button>
          <button type="button" class="resource-jump-chip" data-action="open-resources" data-topic="activity">🏃 Activity Reductions</button>
          <button type="button" class="resource-jump-chip" data-action="open-resources" data-topic="references">🔬 Peer-Reviewed Papers</button>
        </div>
        <button type="button" class="btn-recalc" style="width:100%; justify-content:center; margin-top:8px;" data-action="open-resources" data-topic="top">
          📚 Open Full Resources &amp; References Library
        </button>
      </div>
    </div>
  `;
}

export function renderResourcesLibraryViewHtml(returnTarget = 'calc', returnLabel = 'Back to Calculator') {
  return `
    <div id="res-topic-top" class="card readme-hero-card">
      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:10px;">
        <span class="badge badge-blue">📚 Clinical Guides &amp; References</span>
        <button type="button" class="btn-ghost" style="padding:5px 11px; font-size:12px;" data-action="nav" data-target="${returnTarget}">
          &larr; ${returnLabel}
        </button>
      </div>
      <h2 style="margin:0 0 6px; font-size:20px; font-weight:800; letter-spacing:-0.02em;">GlucoFox Resource Library</h2>
      <p class="explainer-lead" style="margin-bottom:12px;">
        Every formula inside GlucoFox comes from published Type 1 Diabetes clinical literature and registered dietitian protocols. Browse the plain-English guides and primary papers below to understand each setting before reviewing changes with your diabetes care team.
      </p>
      <div class="resource-chip-grid">
        <button type="button" class="resource-jump-chip" data-action="scroll-resource" data-topic="overview">1. Core Ratios</button>
        <button type="button" class="resource-jump-chip" data-action="scroll-resource" data-topic="fpu">2. Fat-Protein (FPU)</button>
        <button type="button" class="resource-jump-chip" data-action="scroll-resource" data-topic="cgm">3. CGM Trend Arrows</button>
        <button type="button" class="resource-jump-chip" data-action="scroll-resource" data-topic="activity">4. Reduction Modes</button>
        <button type="button" class="resource-jump-chip" data-action="scroll-resource" data-topic="pumps-pens">5. Pumps vs. Pens</button>
        <button type="button" class="resource-jump-chip" data-action="scroll-resource" data-topic="references">6. Scientific Papers</button>
      </div>
    </div>

    <!-- 1. Core Ratios & Safety -->
    <div id="res-topic-overview" class="card resource-article-card">
      <div class="section-eyebrow eyebrow-blue">MODULE 1 &middot; CORE FOUNDATION</div>
      <h3 class="resource-h3">Core Insulin Ratios, IOB &amp; Safety Guardrails</h3>
      <p class="resource-p">
        Your baseline meal and correction dose comes from four clinician-prescribed numbers that can stay constant all day (1 slot) or vary across up to 6 time-of-day blocks (for example, stronger morning ratios for Dawn Phenomenon):
      </p>
      <ul class="resource-list">
        <li><b>Insulin-to-Carb Ratio (ICR, g/U):</b> How many grams of total carbohydrate are covered by <code>1.0 U</code> of rapid-acting insulin. Smaller numbers mean stronger insulin doses.</li>
        <li><b>Correction Factor / Sensitivity (ISF):</b> How much <code>1.0 U</code> of insulin lowers your blood glucose (in <code>mg/dL</code> or <code>mmol/L</code>).</li>
        <li><b>Target &amp; Correct-Above Threshold:</b> GlucoFox only adds positive correction insulin when your (projected) glucose exceeds <b>Correct Above</b>, aiming back to <b>Target</b>. When below Target, <b>Reverse Correction</b> gently trims meal insulin to help protect against post-meal lows.</li>
        <li><b>Correction IOB &amp; Max Bolus Cap:</b> Active leftover Correction Insulin on Board is subtracted so corrections aren't stacked, and your mandatory <b>Max Single Bolus Cap</b> acts as a hard ceiling against accidental carb or BG typos.</li>
      </ul>
    </div>

    <!-- 2. Fat-Protein Units (FPU) -->
    <div id="res-topic-fpu" class="card resource-article-card">
      <div class="section-eyebrow eyebrow-orange">MODULE 2 &middot; WARSAW &amp; KATIE BARTEL RD METHOD</div>
      <h3 class="resource-h3">Fat-Protein Units (FPUs) &amp; Gastric Delay Explained</h3>
      <p class="resource-p">
        Have you ever nailed the carb count for pizza, sushi with tempura, steak, or creamy pasta—looked totally in range 90 minutes later—and then climbed sharply <b>3 to 6 hours after eating</b>? Two distinct biological mechanisms cause this:
      </p>
      <ul class="resource-list">
        <li><b>Late Gluconeogenesis &amp; Free Fatty Acids:</b> Dietary protein converts slowly into glucose in the liver over several hours, while dietary fat causes temporary post-meal insulin resistance 3–6 hours after eating.</li>
        <li><b>High-Fat Gastric Delay (Bell et al.):</b> Large fat loads (typically <code>&ge; 35g</code> fat) physically slow down stomach emptying. If 100% of rapid insulin is delivered upfront 15 minutes before eating, insulin peaks <i>before</i> the carbohydrates even leave the stomach—causing an early dip at 1 hour followed by a stubborn rebound high at 4–6 hours.</li>
      </ul>

      <div class="resource-formula-callout">
        <b>How GlucoFox Calculates FPUs:</b><br/>
        1. <code>Fat-Protein Calories = (9 &times; Fat_g) + (4 &times; Protein_g)</code><br/>
        2. <code>1.0 FPU = 100 kcal from Fat &amp; Protein</code><br/>
        3. Full Warsaw Equivalent (100%): <code>1 FPU = 10g</code> slow carb-equivalents.<br/>
        4. <b>Conservative Adult Starting Scale (50%):</b> Registered Dietitian <b>Katie Bartel, RD CDE</b> recommends starting at <b>50% FPU Scale</b> (<code>1 FPU = 5g</code> slow carbs), because full 100% Warsaw dosing frequently causes late hypoglycemia in adults. Titrate upward in 10% steps with your care team only if 4–6h glucose consistently rises &gt;30 mg/dL (1.7 mmol/L).
      </div>

      <ul class="resource-list">
        <li><b>Activation Gates (Fat &ge; 15g or Protein &ge; 30g):</b> Everyday lean meals don't need extended boluses. Activation gates keep extended splits turned off until a meal has meaningful fat or protein (or is a very-low-carb high-protein meal like standalone salmon/steak with <code>Carbs &lt; 10g</code> and <code>FPU &ge; 1.5</code>).</li>
        <li><b>Extended Duration Tiers:</b> <code>1 FPU (1.0–1.99)</code> &rarr; <b>3 hours</b> &middot; <code>2 FPU (2.0–2.99)</code> &rarr; <b>4 hours</b> &middot; <code>3 FPU (3.0–3.99)</code> &rarr; <b>5 hours</b> &middot; <code>&ge;4 FPU</code> &rarr; <b>6–8 hours</b>.</li>
        <li><b>Heavy-Fat Split (&ge; 35g Fat):</b> Automatically suggests bolusing at first bite (<code>0 min</code> pre-bolus) and shifts <b>25% of meal carbs</b> into the extended portion alongside the FPU dose.</li>
      </ul>
    </div>

    <!-- 3. CGM Trend Arrows -->
    <div id="res-topic-cgm" class="card resource-article-card">
      <div class="section-eyebrow eyebrow-indigo">MODULE 3 &middot; 30-MINUTE MOMENTUM</div>
      <h3 class="resource-h3">CGM Trend Arrows (Optional &amp; 4-Way Configurable)</h3>
      <p class="resource-p">
        A Blood Glucose reading of <code>130 mg/dL (7.2 mmol/L)</code> rising rapidly (<code>↑</code>) behaves very differently over a meal than <code>130 mg/dL</code> dropping rapidly (<code>↓</code>). Published endocrine society guidelines (Aleppo et al., Laffel et al.) translate CGM rate-of-change arrows into an expected <b>30-minute glucose change</b>, which is then divided by your personal <b>ISF</b>:
      </p>
      <ul class="resource-list">
        <li><b><code>↘</code> Falling / <code>↗</code> Rising (1–2 mg/dL/min &middot; 0.06–0.11 mmol/L/min):</b> Moderate momentum (~<code>&plusmn;30–45 mg/dL</code> over 30 min; GlucoFox defaults conservatively to <b><code>15 mg/dL</code> / <code>0.8 mmol/L</code></b> so meal boluses stay gentle).</li>
        <li><b><code>↓</code> Falling Fast / <code>↑</code> Rising Fast (&gt;2 mg/dL/min &middot; &gt;0.11 mmol/L/min):</b> Rapid momentum (&gt;<code>60 mg/dL</code> over 30 min; GlucoFox defaults conservatively to <b><code>30 mg/dL</code> / <code>1.7 mmol/L</code></b>).</li>
        <li><b>Why All 4 Arrows Are Independently Tunable:</b> Many people prefer <i>asymmetric</i> tuning—for instance, keeping smaller upward additions (or even <code>0</code> on <code>↗</code>) to avoid insulin stacking, while keeping larger downward reductions on <code>↘</code> and <code>↓</code> for stronger low protection.</li>
        <li><b>Critical Safety Rule:</b> Never select an upward trend arrow (<code>↗</code> or <code>↑</code>) within 30 minutes of eating fast-acting low-rescue carbs—rebound arrows after a treated low can cause secondary hypoglycemia.</li>
        <li><b>No CGM?</b> Toggle <b>CGM Trend Arrows</b> to <b>OFF</b> in Settings and GlucoFox operates cleanly as a fingerstick (BGM) calculator.</li>
      </ul>
    </div>

    <!-- 4. Activity & Custom Bolus Reduction Modes -->
    <div id="res-topic-activity" class="card resource-article-card">
      <div class="section-eyebrow eyebrow-green">MODULE 4 &middot; EXERCISE &amp; SENSITIVITY MODIFIERS</div>
      <h3 class="resource-h3">Bolus Reduction Modes (Exercise &amp; Life Presets)</h3>
      <p class="resource-p">
        When rapid-acting meal insulin is still peaking (within <b>1–2 hours after a bolus</b>), physical movement dramatically increases subcutaneous blood flow and non-insulin-mediated muscle glucose uptake (GLUT4 translocation). Consensus Type 1 Diabetes exercise guidelines (Riddell et al., <i>The Lancet Diabetes &amp; Endocrinology</i>) recommend reducing the pre-meal bolus when aerobic or mixed activity is planned shortly after eating:
      </p>
      <ul class="resource-list">
        <li><b>Light-to-Moderate Aerobic Activity (e.g., Brisk Walk, Errands, Cycling):</b> Commonly <b><code>−20%</code> to <code>−30%</code></b> meal bolus reduction.</li>
        <li><b>Sustained Aerobic / Mixed Gym / Swimming:</b> Commonly <b><code>−35%</code> to <code>−50%</code></b> meal bolus reduction (often paired with a temporary basal reduction or Exercise Target on pumps).</li>
        <li><b>Custom Personal Modes:</b> Everyone's body and routine are different—in Settings you can rename, edit, remove, or add custom modes (e.g., <i>Dog Walk −15%</i>, <i>Swim −45%</i>, <i>Menstrual Day 1 −20%</i>) or turn Reduction Modes off completely.</li>
      </ul>
    </div>

    <!-- 5. Pumps vs Smart Pens -->
    <div id="res-topic-pumps-pens" class="card resource-article-card">
      <div class="section-eyebrow eyebrow-blue">MODULE 5 &middot; PRACTICAL DELIVERY</div>
      <h3 class="resource-h3">Using GlucoFox on Pumps vs. Insulin Pens (MDI)</h3>
      <ul class="resource-list">
        <li><b>Insulin Pumps (Manual Mode / Extended / Dual-Wave Bolus):</b> Set your dosing increment to <code>0.05 U</code> (or <code>0.1 U</code>). When an Extended Split activates, enter the <b>Total Bolus</b> (or total effective carbs) and set the pump's <b>Immediate % / Extended %</b> and <b>Duration Hours</b> shown on the Blue/Orange split bar. <i>(Note: Automated/AID modes often disable native extended boluses; many AID users either switch briefly to Manual Mode for heavy FPU meals or log delayed "fake/slow carbs" per their clinician's guidance.)</i></li>
        <li><b>Multiple Daily Injections (MDI) / Smart Pens:</b> Set your dosing increment to <code>0.5 U</code> (half-unit pen) or <code>0.1 U</code>. Because pens cannot drip insulin continuously over 4 hours, MDI users who dose for fat/protein typically discuss delivering the <b>Immediate</b> portion upfront and evaluating a delayed follow-up dose 1.5–2.5 hours later based on CGM readings with their care team.</li>
      </ul>
    </div>

    <!-- 6. Peer-Reviewed References & Links -->
    <div id="res-topic-references" class="card resource-article-card">
      <div class="section-eyebrow eyebrow-blue">MODULE 6 &middot; CLINICAL BIBLIOGRAPHY &amp; OPEN SOURCE</div>
      <h3 class="resource-h3">Primary Literature &amp; Community Resources</h3>
      <div class="ref-links-list">
        <a class="ref-link-item" href="https://www.katiebartel.ca/2021/08/12/calculating-fat-protein-math-for-type-1-diabetes/" target="_blank" rel="noopener noreferrer">
          <div class="ref-link-title">Katie Bartel, RD CDE (2021) &nearr;</div>
          <div class="ref-link-sub"><i>Calculating Fat &amp; Protein Math for Type 1 Diabetes</i> — Practical adult 50% FPU scaling &amp; extended duration tiers.</div>
        </a>

        <a class="ref-link-item" href="https://pubmed.ncbi.nlm.nih.gov/22040840/" target="_blank" rel="noopener noreferrer">
          <div class="ref-link-title">Pańkowska E, Błazik M, Groele L (2012) &middot; <i>Pediatric Diabetes</i> &nearr;</div>
          <div class="ref-link-sub"><i>Design and implementation of supporting system for dosing insulin (Warsaw FPU Method)</i> — Foundational 100 kcal Fat-Protein Unit clinical trial.</div>
        </a>

        <a class="ref-link-item" href="https://pubmed.ncbi.nlm.nih.gov/25904804/" target="_blank" rel="noopener noreferrer">
          <div class="ref-link-title">Bell KJ, Smart CE, Steil GM, Brand-Miller JC, King B, Wolpert HA (2015) &middot; <i>Diabetes Care</i> &nearr;</div>
          <div class="ref-link-sub"><i>Impact of fat, protein, and glycemic index on postprandial glucose control in Type 1 Diabetes: implications for intensive diabetes management.</i></div>
        </a>

        <a class="ref-link-item" href="https://pubmed.ncbi.nlm.nih.gov/29344577/" target="_blank" rel="noopener noreferrer">
          <div class="ref-link-title">Aleppo G, Laffel LM, Ahmann AJ, et al. (2017) &middot; <i>J Endocr Soc</i> &nearr;</div>
          <div class="ref-link-sub"><i>A Practical Approach to Using Trend Arrows on Continuous Glucose Monitoring Systems in Adults</i> — Rate-of-change projection &amp; ISF adjustment tables.</div>
        </a>

        <a class="ref-link-item" href="https://pubmed.ncbi.nlm.nih.gov/28126459/" target="_blank" rel="noopener noreferrer">
          <div class="ref-link-title">Riddell MC, Gallen IW, Smart CE, et al. (2017) &middot; <i>Lancet Diabetes Endocrinol</i> &nearr;</div>
          <div class="ref-link-sub"><i>Exercise management in type 1 diabetes: a consensus statement</i> — Evidence-based pre-meal bolus reduction percentages within 2h of exercise.</div>
        </a>

        <a class="ref-link-item" href="https://wearenotwaiting.net/" target="_blank" rel="noopener noreferrer">
          <div class="ref-link-title">#WeAreNotWaiting Open-Source Diabetes Community &nearr;</div>
          <div class="ref-link-sub">Patient-driven open-source Type 1 Diabetes innovation, safety transparency, and DIY community ecosystem.</div>
        </a>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:4px;">
          <a class="btn-ghost" style="text-decoration:none; font-size:12px;" href="./disclaimer.html" target="_blank" rel="noopener noreferrer">⚖️ Clinical Disclaimer</a>
          <a class="btn-ghost" style="text-decoration:none; font-size:12px;" href="./privacy.html" target="_blank" rel="noopener noreferrer">🔒 Privacy Policy</a>
        </div>
        <a class="btn-ghost" style="text-decoration:none; font-size:12.5px; width:100%;" href="https://github.com/pbritosa/glucofox" target="_blank" rel="noopener noreferrer">
          💻 View Open-Source Code on GitHub (AGPLv3) &nearr;
        </a>
      </div>
    </div>

    <button type="button" class="btn-primary-blue" data-action="nav" data-target="${returnTarget}">
      &larr; ${returnLabel}
    </button>
  `;
}
