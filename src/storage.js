/**
 * Private On-Device Storage & Personal Google Drive `appDataFolder` Sync
 *
 * GlucoFox holds ZERO central patient database:
 * 1. Always persists locally on the user's device (`localStorage`) for instant offline operation.
 * 2. Optionally syncs `glucofox_profile_v1.json` directly between the user's browser and
 *    their OWN private Google Drive `appDataFolder` (`https://www.googleapis.com/auth/drive.appdata`).
 *    `drive.appdata` is isolated strictly to GlucoFox and cannot access any other Google Drive files.
 * 3. Provides 1-tap JSON Export, JSON Import, and full Local + Cloud Erasure (GDPR Art. 17 & 20).
 */

import { createBlankProfile, normalizeProfile } from './bolusEngine.js';

const LOCAL_PROFILE_KEY = 'glucofox_profile_v1';
const LOCAL_AUTH_META_KEY = 'glucofox_drive_user_v1';
const LOCAL_CUSTOM_CLIENT_ID_KEY = 'glucofox_custom_google_client_id';
const LOCAL_CACHED_RUNTIME_CLIENT_ID_KEY = 'glucofox_cached_runtime_client_id';
const DRIVE_FILENAME = 'glucofox_profile_v1.json';
const DRIVE_SCOPES = 'openid email profile https://www.googleapis.com/auth/drive.appdata';

let accessToken = null;
let tokenExpiresAt = 0;
let runtimeClientId =
  import.meta.env?.VITE_GOOGLE_CLIENT_ID ||
  (typeof localStorage !== 'undefined' ? localStorage.getItem(LOCAL_CACHED_RUNTIME_CLIENT_ID_KEY) || '' : '');

export async function loadRuntimeConfig() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2000);
  try {
    const res = await fetch('./config.json', { signal: controller.signal });
    if (res.ok) {
      const cfg = await res.json();
      if (cfg?.googleClientId && typeof cfg.googleClientId === 'string') {
        const nextId = cfg.googleClientId.trim();
        const changed = nextId !== runtimeClientId;
        runtimeClientId = nextId;
        try {
          localStorage.setItem(LOCAL_CACHED_RUNTIME_CLIENT_ID_KEY, nextId);
        } catch (_) {}
        return changed;
      }
    }
  } catch (_) {
    // Static config.json is optional and works offline via cached value
  } finally {
    clearTimeout(timer);
  }
  return false;
}

export function getEffectiveGoogleClientId() {
  const custom = (localStorage.getItem(LOCAL_CUSTOM_CLIENT_ID_KEY) || '').trim();
  return custom || runtimeClientId || '';
}

export function setCustomGoogleClientId(clientId) {
  const clean = String(clientId || '').trim();
  if (clean) {
    localStorage.setItem(LOCAL_CUSTOM_CLIENT_ID_KEY, clean);
  } else {
    localStorage.removeItem(LOCAL_CUSTOM_CLIENT_ID_KEY);
  }
}

export function loadLocalProfile() {
  try {
    const raw = localStorage.getItem(LOCAL_PROFILE_KEY);
    if (!raw) return createBlankProfile('mgdl');
    const parsed = JSON.parse(raw);
    return normalizeProfile(parsed);
  } catch (_) {
    return createBlankProfile('mgdl');
  }
}

export function saveLocalProfile(profile) {
  const stamped = {
    ...profile,
    updatedAt: new Date().toISOString()
  };
  localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(stamped));
  return stamped;
}

export function getSavedDriveUserMeta() {
  try {
    const raw = localStorage.getItem(LOCAL_AUTH_META_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

export function hasActiveDriveToken() {
  return Boolean(accessToken && Date.now() < tokenExpiresAt - 30_000);
}

/**
 * Initiates Google OAuth 2.0 Token Flow in the browser directly with Google.
 */
export function connectGoogleDriveSync() {
  return new Promise((resolve, reject) => {
    const clientId = getEffectiveGoogleClientId();
    if (!clientId) {
      reject(new Error('No Google OAuth Client ID configured yet. You can paste your Web Client ID below or use Local Offline Mode + JSON Backup.'));
      return;
    }
    if (!window.google?.accounts?.oauth2) {
      reject(new Error('Google Identity Services script could not load (check internet connection).'));
      return;
    }

    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_SCOPES,
      callback: async resp => {
        if (resp.error) {
          reject(new Error(resp.error_description || resp.error));
          return;
        }
        accessToken = resp.access_token;
        tokenExpiresAt = Date.now() + (Number(resp.expires_in) || 3600) * 1000;

        try {
          const uRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${accessToken}` }
          });
          const uJson = uRes.ok ? await uRes.json() : {};
          const userMeta = {
            email: uJson.email || 'Connected Google Account',
            name: uJson.name || uJson.given_name || 'Google Drive User',
            picture: uJson.picture || ''
          };
          localStorage.setItem(LOCAL_AUTH_META_KEY, JSON.stringify(userMeta));
          resolve(userMeta);
        } catch (err) {
          reject(err);
        }
      }
    });

    tokenClient.requestAccessToken({ prompt: 'consent' });
  });
}

async function findDriveAppDataFileId() {
  if (!hasActiveDriveToken()) throw new Error('Google Drive session expired — tap Reconnect.');
  const q = encodeURIComponent(`name='${DRIVE_FILENAME}' and trashed=false`);
  const url = `https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&fields=files(id,name,modifiedTime)&q=${q}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  if (!res.ok) throw new Error(`Drive lookup failed (HTTP ${res.status})`);
  const data = await res.json();
  return data.files?.[0]?.id || null;
}

export async function pullProfileFromDrive() {
  const fileId = await findDriveAppDataFileId();
  if (!fileId) return null;
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  if (!res.ok) throw new Error(`Drive download failed (HTTP ${res.status})`);
  return await res.json();
}

export async function pushProfileToDrive(profile) {
  if (!hasActiveDriveToken()) return false;
  const existingId = await findDriveAppDataFileId();
  const jsonBody = JSON.stringify(profile, null, 2);

  if (existingId) {
    const res = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${existingId}?uploadType=media`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8'
      },
      body: jsonBody
    });
    if (!res.ok) throw new Error(`Drive sync upload failed (HTTP ${res.status})`);
    return true;
  }

  const boundary = 'glucofox_multipart_' + Date.now();
  const metadata = { name: DRIVE_FILENAME, parents: ['appDataFolder'] };
  const multipartBody =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${jsonBody}\r\n` +
    `--${boundary}--`;

  const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`
    },
    body: multipartBody
  });
  if (!res.ok) throw new Error(`Drive initial file creation failed (HTTP ${res.status})`);
  return true;
}

export function disconnectGoogleDriveSync() {
  if (accessToken && window.google?.accounts?.oauth2) {
    try {
      window.google.accounts.oauth2.revoke(accessToken, () => {});
    } catch (_) {}
  }
  accessToken = null;
  tokenExpiresAt = 0;
  localStorage.removeItem(LOCAL_AUTH_META_KEY);
}

/**
 * GDPR Article 17 Right to Erasure: Deletes cloud appDataFolder file (if connected)
 * AND wipes all local device profile storage.
 */
export async function eraseAllLocalAndCloudData() {
  if (hasActiveDriveToken()) {
    try {
      const fileId = await findDriveAppDataFileId();
      if (fileId) {
        await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${accessToken}` }
        });
      }
    } catch (_) {}
  }
  disconnectGoogleDriveSync();
  localStorage.removeItem(LOCAL_PROFILE_KEY);
}

export function exportProfileAsJsonFile(profile) {
  const blob = new Blob([JSON.stringify(profile, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateTag = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `glucofox-settings-${dateTag}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function parseImportedProfileJson(jsonText) {
  const parsed = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.slots)) {
    throw new Error('Invalid GlucoFox settings backup file.');
  }
  return normalizeProfile(parsed);
}
