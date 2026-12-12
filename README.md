# 🦊 GlucoFox

**Open-Source (`#WeAreNotWaiting`) Fat-Protein & CGM-Trend Split Bolus Calculator with Zero-Custody Sync**

GlucoFox is a fast, mobile-first Progressive Web App (PWA) for people living with Type 1 Diabetes who use insulin pumps (Manual Mode / Extended Bolus) or smart pens alongside a CGM. It transparently calculates **Warsaw / Katie Bartel Fat-Protein Unit (FPU)** extended splits, **high-fat gastric-delay** upfront shifts, and **30-minute CGM trend arrow projections**—while keeping **100% of your data in your own hands** ($0 backend, zero central patient database, zero analytics).

> ⚠️ **Clinical Disclaimer:** GlucoFox is free open-source educational software (`AGPLv3`), **not** an FDA-cleared or CE-marked medical device. Read [`DISCLAIMER.md`](./DISCLAIMER.md) before use and always verify your personal ratios and bolus decisions with your diabetes care team.

---

## ✨ Core Features & `#WeAreNotWaiting` Safety Tenets

- **Radical Math Transparency:** Tap **"See bolus calculations"** on any calculation to view a centered, step-by-step breakdown showing every formula alongside your saved parameters and live inputs.
- **Blank-Slate Safety Onboarding:** Never pre-fills stranger insulin ratios. The calculator remains locked until you accept the Informed-Use agreement, configure your clinician-prescribed ratios, and set a mandatory **Max Single Bolus Safety Cap (`U`)**.
- **Native `mg/dL` & `mmol/L` Support (+ Unit-Mismatch Guardrail):** Works natively in either `mg/dL` or `mmol/L`, and automatically warns if an entered BG looks like the opposite unit (e.g., entering `6.1` while configured for `mg/dL`).
- **1 to 6 Flexible Time-of-Day Slots (24-Hour Validated):** Use 1 all-day ratio or split your day into up to 6 custom 30-minute segments with live validation ensuring all 24.0 hours are covered with zero gaps or overlaps.
- **Pump & Pen Step Sizes:** Floor-rounds safely to **`0.05 U`** (pump), **`0.1 U`** (micro-pen/pump), or **`0.5 U`** (half-unit smart pen).
- **High-Contrast Immediate (Blue) vs. Extended (Orange) Split Bar:** Visually distinguishes `100% Immediate`, `100% Extended` (e.g., zero-carb protein meals), and dual-wave `%` splits with Katie Bartel duration tiers (`3h`, `4h`, `5h`, `6–8h`).
- **5-Arrow CGM Trend Projection (`↓ ↘ → ↗ ↑`) & Activity (`Rest / Walk / Gym`):** Projects 30-minute glucose trajectory against your active Target, Correct Above, Reverse Correction, and ISF—essential when entering manual fingerstick BG on pumps that ignore CGM trend arrows during manual entry.
- **Zero-Custody Privacy:** Runs 100% in your browser (`localStorage` + 1-tap JSON backup/restore) with optional direct-to-user **Google Drive `appDataFolder`** sync (`drive.appdata` scope). Zero central servers, zero analytics, zero tracking cookies.

---

## 🚀 Quick Start (Local Development)

```bash
npm install
npm test        # Runs automated unit & safety tests
npm run dev     # Starts local dev server
npm run build   # Builds static production bundle into dist/
```

---

## 🌐 Deploying Your Own Free Copy ($0 / Month Forever)

Because GlucoFox compiles to pure static files (`dist/`), you can host it for **$0.00/month** at any scale on **GitHub Pages**, **Cloudflare Pages**, **Netlify**, or **Firebase Hosting**:

1. Run `npm run build` and deploy the `dist/` folder to any static host over HTTPS.
2. **(Optional) Enable 1-Tap Google Drive Zero-Custody Sync:**
   - In [Google Cloud Console](https://console.cloud.google.com/), create a free project and enable the **Google Drive API**.
   - Under **Google Auth Platform / OAuth Consent Screen**, add the non-sensitive/app-specific scope `https://www.googleapis.com/auth/drive.appdata` (plus `openid`, `email`, `profile`).
   - Under **Credentials → Create Credentials → OAuth client ID (Web application)**, add your site's HTTPS origin (e.g., `https://your-domain.org`) under **Authorized JavaScript origins**.
   - Paste the resulting `xxxx.apps.googleusercontent.com` Client ID either into `public/config.json` (`"googleClientId"`) / `.env` (`VITE_GOOGLE_CLIENT_ID`), **or** paste it directly inside the GlucoFox **Settings → Self-Hosting: Google OAuth Web Client ID** field in your browser!

---

## 📜 License

Released under the **GNU Affero General Public License v3.0 (`AGPL-3.0-only`)** — see [`LICENSE`](./LICENSE), [`DISCLAIMER.md`](./DISCLAIMER.md), and [`PRIVACY.md`](./PRIVACY.md).
