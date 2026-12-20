
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL_STORAGE_KEY = 'smartdiary_api_url';

// Backend production Vercel
const PRODUCTION_API_URL = 'https://smartlibrary-backend.vercel.app';

// API key dari environment variable Expo
const DEFAULT_API_KEY = process.env.EXPO_PUBLIC_API_KEY || '';

export function getDefaultBaseUrl() {
  return (
    process.env.EXPO_PUBLIC_API_URL ||
    PRODUCTION_API_URL
  ).replace(/\/+$/, '');
}

let cachedBaseUrl = null;

export async function getApiBaseUrl() {
  if (cachedBaseUrl) return cachedBaseUrl;

  try {
    const saved = await AsyncStorage.getItem(API_URL_STORAGE_KEY);
    cachedBaseUrl = saved || getDefaultBaseUrl();
  } catch {
    cachedBaseUrl = getDefaultBaseUrl();
  }

  return cachedBaseUrl;
}

export async function setApiBaseUrl(url) {
  const clean = String(url || '').trim().replace(/\/+$/, '');

  cachedBaseUrl = clean || getDefaultBaseUrl();

  await AsyncStorage.setItem(API_URL_STORAGE_KEY, cachedBaseUrl);

  return cachedBaseUrl;
}

async function request(
  path,
  {
    method = 'GET',
    body,
    pin = '',
    timeoutMs = 15000,
  } = {}
) {
  const baseUrl = await getApiBaseUrl();

  const headers = {
    'Content-Type': 'application/json',
  };

  if (DEFAULT_API_KEY) {
    headers['x-api-key'] = DEFAULT_API_KEY;
  }

  if (pin) {
    headers['x-journal-pin'] = pin;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      const err = new Error(
        data.error || `Request failed (${res.status})`
      );

      err.status = res.status;
      err.payload = data;

      throw err;
    }

    return data;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error(`Koneksi timeout ke ${baseUrl}.`);
    }

    if (
      err.message === 'Network request failed' ||
      err instanceof TypeError
    ) {
      throw new Error(
        `Tidak dapat terhubung ke ${baseUrl}. Periksa koneksi internet.`
      );
    }

    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export const api = {
  health: () => request('/health'),

  fetchEntries: (pin = '') =>
    request('/api/entries', { pin }),

  fetchEntryDetail: (id, pin = '') =>
    request(`/api/entries/${id}`, { pin }),

  createEntry: (payload) =>
    request('/api/entries', {
      method: 'POST',
      body: payload,
      timeoutMs: 25000,
    }),

  updateEntry: (id, payload, pin = '') =>
    request(`/api/entries/${id}`, {
      method: 'PATCH',
      body: payload,
      pin,
    }),

  deleteEntry: (id, pin = '') =>
    request(`/api/entries/${id}`, {
      method: 'DELETE',
      pin,
    }),

  compressPreview: (payload) =>
    request('/api/media/compress', {
      method: 'POST',
      body: payload,
      timeoutMs: 25000,
    }),

  fetchGallery: () => request('/api/media'),

  exportZipBase64: (entryId) =>
    request('/api/media/export-zip?format=base64', {
      method: 'POST',
      body: entryId ? { entryId } : {},
      timeoutMs: 25000,
    }),

  optimizeCache: () =>
    request('/api/media/optimize-cache', {
      method: 'POST',
    }),

  seedSamples: () =>
    request('/api/seed', {
      method: 'POST',
      body: { force: true },
    }),

  fetchSettings: () =>
    request('/api/settings'),

  saveSettings: (settings) =>
    request('/api/settings', {
      method: 'PUT',
      body: settings,
    }),

  fetchSecurityStatus: () =>
    request('/api/security/status'),

  setupPin: (payload) =>
    request('/api/security/setup', {
      method: 'POST',
      body: payload,
    }),

  verifyPin: (pin) =>
    request('/api/security/verify', {
      method: 'POST',
      body: { pin },
    }),

  updateSecurityConfig: (payload) =>
    request('/api/security/config', {
      method: 'PATCH',
      body: payload,
    }),

  async getMediaDownloadUrl(mediaId) {
    const baseUrl = await getApiBaseUrl();
    return `${baseUrl}/api/media/${mediaId}/download`;
  },
};
