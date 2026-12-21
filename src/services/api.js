
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL_STORAGE_KEY = 'smartdiary_api_url';

// Backend Production
const PRODUCTION_API_URL =
  'https://smartlibrary-backend.vercel.app';

// Environment Variables Expo
const DEFAULT_API_KEY =
  process.env.EXPO_PUBLIC_API_KEY || '';

const DEFAULT_API_URL =
  process.env.EXPO_PUBLIC_API_URL || PRODUCTION_API_URL;

export function getDefaultBaseUrl() {
  return DEFAULT_API_URL.replace(/\/+$/, '');
}

let cachedBaseUrl = null;

// Ambil Base URL
export async function getApiBaseUrl() {
  if (cachedBaseUrl) {
    return cachedBaseUrl;
  }

  try {
    const saved = await AsyncStorage.getItem(
      API_URL_STORAGE_KEY
    );

    cachedBaseUrl = saved || getDefaultBaseUrl();
  } catch (error) {
    cachedBaseUrl = getDefaultBaseUrl();
  }

  return cachedBaseUrl;
}

// Ubah Base URL
export async function setApiBaseUrl(url) {
  const clean = String(url || '')
    .trim()
    .replace(/\/+$/, '');

  cachedBaseUrl = clean || getDefaultBaseUrl();

  await AsyncStorage.setItem(
    API_URL_STORAGE_KEY,
    cachedBaseUrl
  );

  return cachedBaseUrl;
}

// Request API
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

  if (!DEFAULT_API_KEY) {
    throw new Error(
      'API Key tidak ditemukan. Periksa EXPO_PUBLIC_API_KEY pada Environment Variables Expo.'
    );
  }

  const headers = {
    'Content-Type': 'application/json',
    'x-api-key': DEFAULT_API_KEY,
  };

  if (pin) {
    headers['x-journal-pin'] = pin;
  }

  const controller = new AbortController();

  const timer = setTimeout(
    () => controller.abort(),
    timeoutMs
  );

  try {
    const response = await fetch(
      `${baseUrl}${path}`,
      {
        method,
        headers,
        body:
          body !== undefined
            ? JSON.stringify(body)
            : undefined,
        signal: controller.signal,
      }
    );

    const data = await response
      .json()
      .catch(() => ({}));

    if (!response.ok) {
      const error = new Error(
        data.error || `Request failed (${response.status})`
      );

      error.status = response.status;
      error.payload = data;

      throw error;
    }

    return data;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(
        `Koneksi timeout ke ${baseUrl}.`
      );
    }

    if (
      error.message === 'Network request failed' ||
      error instanceof TypeError
    ) {
      throw new Error(
        `Tidak dapat terhubung ke ${baseUrl}. Periksa koneksi internet.`
      );
    }

    throw error;
  } finally {
    clearTimeout(timer);
  }
}

// API Endpoints
export const api = {
  // Health Check
  health: () =>
    request('/health'),

  // Journal Entries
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

  // Media
  compressPreview: (payload) =>
    request('/api/media/compress', {
      method: 'POST',
      body: payload,
      timeoutMs: 25000,
    }),

  fetchGallery: () =>
    request('/api/media'),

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

  // Seed Data
  seedSamples: () =>
    request('/api/seed', {
      method: 'POST',
      body: { force: true },
    }),

  // Settings
  fetchSettings: () =>
    request('/api/settings'),

  saveSettings: (settings) =>
    request('/api/settings', {
      method: 'PUT',
      body: settings,
    }),

  // Security & PIN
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

  // Media Download URL
  async getMediaDownloadUrl(mediaId) {
    const baseUrl = await getApiBaseUrl();

    return `${baseUrl}/api/media/${mediaId}/download`;
  },
};
