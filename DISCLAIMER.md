# Clinical & Regulatory Disclaimer (`#WeAreNotWaiting`)

> **IMPORTANT — READ BEFORE USING OR DEPLOYING GLUCOFOX**

## 1. Not a Cleared Medical Device
**GlucoFox** is free, open-source educational software released under the GNU Affero General Public License v3.0 (`AGPL-3.0-only`).
- GlucoFox has **not** been evaluated, cleared, or approved by the **U.S. Food and Drug Administration (FDA)**, **European Medicines Agency / EU MDR Notified Bodies (CE Mark)**, **Health Canada**, **MHRA**, **TGA**, or any other regulatory body.
- GlucoFox is **not** a substitute for professional medical advice, clinical judgment, or the approved bolus calculator built into an FDA/CE-cleared insulin pump or connected smart pen.

## 2. User Assumption of Risk & Blank-Slate Policy
Following the safety tenets of the **`#WeAreNotWaiting`** open-source diabetes community:
1. **Zero Pre-Filled Ratios:** GlucoFox intentionally ships with **blank** Insulin-to-Carb Ratios (`ICR`), Correction Factors (`ISF`), Target Glucose, Correct-Above thresholds, and Max Single Bolus limits. Every person's insulin sensitivity differs dramatically.
2. **Mandatory Verification:** You must obtain your personal ratios and maximum bolus limits from your licensed endocrinologist or Certified Diabetes Care and Education Specialist (CDCES), double-check that your selected blood-glucose unit (**`mg/dL`** vs. **`mmol/L`**) matches your meter/CGM, and verify calculations via the built-in **"See bolus calculations"** transparency breakdown.
3. **Clinical Situations Requiring Extra Caution:**
   - **Recent Hypoglycemia Rescue:** Do **not** apply upward CGM trend adjustments (`↗` or `↑`) within 30 minutes of consuming fast-acting low-rescue carbohydrates, as rebound arrows can cause insulin stacking and secondary hypoglycemia.
   - **Active Meal / Stacked Insulin on Board (IOB):** Always account for active Correction IOB and active meal digestion before applying additional trend or correction adjustments.
   - **Illness, Ketones, Alcohol, Exercise & Hormonal Shifts:** Real-world insulin sensitivity fluctuates significantly outside any static mathematical formula.

## 3. Published Literature Implemented by GlucoFox
GlucoFox provides a transparent, auditable mathematical implementation of peer-reviewed and publicly published diabetes education frameworks:
- **Warsaw Fat-Protein Unit (FPU) Method:** Pańkowska E, Błazik M, Groele L. *Design and implementation of dosing guidelines for fat-protein meal bolus.* Pediatric Diabetes / Diabetes Care literature (`1 FPU = 100 kcal from fat/protein`).
- **Practical Adult FPU Extended Duration Tiers:** Bartel K, RD, CDE (2021). *Calculating the 'fat-protein' math for type-1 diabetes* (`3h` for `1 FPU`, `4h` for `2 FPU`, `5h` for `3 FPU`, `6–8h` for `>3 FPU`, with conservative adult starting scale `50%`).
- **High-Fat Gastric-Delay Upfront Split:** Bell KJ, Smart CE, Steil GM, Brand-Miller JC, King B, Wolpert HA (2015). *Impact of fat, protein, and glycemic index on postprandial glucose control in type 1 diabetes: implications for intensive diabetes management in the continuous glucose monitoring era.* Diabetes Care, 38(6), 1008–1015.
- **CGM Trend Arrow Horizon Concepts:** Kudva YC, Ahn D, Pettus JH, Aleppo G, et al. (2018). *Approach to Using Trend Arrows in the FreeStyle Libre Flash Glucose Monitoring Systems in Adults.* Journal of the Endocrine Society, 2(12), 1320–1337.
