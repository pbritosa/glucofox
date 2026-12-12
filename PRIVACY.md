# Zero-Custody Privacy Policy (`PRIVACY.md`)

**Effective Date:** December 2026

**GlucoFox** is built from the ground up on a **Zero-Custody Architecture** so that the project maintainers never collect, store, view, process, or monetize any user's health or personal data.

---

## 1. Zero Central Patient Database
- GlucoFox runs **100% client-side** inside your device's web browser.
- The maintainers of GlucoFox operate **no backend database** of user profiles, blood glucose values, carbohydrate inputs, or insulin ratios.
- Because no user health data is transmitted to or stored by GlucoFox servers, there is no central repository of Special Category Health Data (GDPR Article 9) or Personal Health Records (FTC Health Breach Notification Rule) held by the project.

## 2. Zero Analytics, Zero Cookies, Zero Ad Pixels
- GlucoFox includes **no** Google Analytics, Meta pixels, crash-telemetry SDKs, advertising networks, or behavioral trackers.
- In compliance with the **U.S. FTC Health Breach Notification Rule (16 CFR Part 318, 2024 Rule)**, **GDPR**, and **U.S. state consumer health privacy laws**, your health inputs are never disclosed to third-party analytics or advertising vendors.

## 3. Where Your Settings Live (Two User-Controlled Options)
1. **On-Device Local Mode (Default):**
   - Your configured ratios and preferences are stored strictly inside your own browser's local storage (`localStorage` key `glucofox_profile_v1`) on your phone or computer.
2. **Optional Personal Google Drive Sync (`drive.appdata`):**
   - If you choose to click **"Connect Personal Google Drive"**, your browser authenticates directly with Google using OAuth 2.0 and requests **only** the narrow `https://www.googleapis.com/auth/drive.appdata` scope (plus basic `openid email profile` to display your connected account badge in Settings).
   - The `drive.appdata` scope creates an isolated, app-specific hidden folder inside **your own Google Drive** containing a single JSON file (`glucofox_profile_v1.json`).
   - GlucoFox **cannot** view, list, read, or modify any other files, documents, or photos in your Google Drive, and GlucoFox maintainers have zero access to your Google Drive or OAuth token.

## 4. Data Portability & Right to Erasure (GDPR Articles 17 & 20)
You have complete, instant self-service control over your data inside **Settings**:
- **Export (`⬇️ Export JSON`):** Downloads a portable JSON copy of your entire profile directly to your device.
- **Erase (`Erase All Data & Reset GlucoFox`):** Permanently deletes `glucofox_profile_v1.json` from your Google Drive `appDataFolder` (if connected), revokes the active browser OAuth session, and wipes all GlucoFox data from your device's local storage.
