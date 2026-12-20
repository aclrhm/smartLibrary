import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../services/api';

const AppContext = createContext(null);

const ONBOARDING_KEY = 'smartdiary_onboarded_v1';

export function AppProvider({ children }) {
  const [hasOnboarded, setHasOnboarded] = useState(false);
  const [checkingBoot, setCheckingBoot] = useState(true);

  const [entries, setEntries] = useState([]);
  const [gallery, setGallery] = useState({ items: [], stats: null });
  const [settings, setSettings] = useState({
    mode: 'lossy',
    quality: 85,
    maxDimension: 1280,
    autoStripExif: true,
    exportFormat: 'webp',
  });
  const [security, setSecurity] = useState({
    hasPin: false,
    appLockEnabled: false,
    hashAlgorithm: 'SHA-256 + 16B Salt',
  });

  const [unlockedPin, setUnlockedPin] = useState('');
  const [isAppLocked, setIsAppLocked] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [apiError, setApiError] = useState(null);

  const refreshAll = useCallback(async (pinOverride) => {
    const activePin = pinOverride !== undefined ? pinOverride : unlockedPin;
    setLoadingData(true);
    setApiError(null);
    try {
      const [entriesRes, galleryRes, settingsRes, secRes] = await Promise.all([
        api.fetchEntries(activePin),
        api.fetchGallery(),
        api.fetchSettings(),
        api.fetchSecurityStatus(),
      ]);
      setEntries(entriesRes);
      setGallery(galleryRes);
      setSettings(settingsRes);
      setSecurity(secRes);
      if (secRes.hasPin && secRes.appLockEnabled && !activePin) {
        setIsAppLocked(true);
      }
    } catch (err) {
      setApiError(err.message || 'Tidak dapat terhubung ke server SmartDiary');
    } finally {
      setLoadingData(false);
    }
  }, [unlockedPin]);

  useEffect(() => {
    async function boot() {
      try {
        const onboarded = await AsyncStorage.getItem(ONBOARDING_KEY);
        if (onboarded === '1') setHasOnboarded(true);
      } catch {
        // ignore storage error
      } finally {
        setCheckingBoot(false);
      }
      refreshAll('');
    }
    boot();
  }, []);

  const completeOnboarding = async () => {
    setHasOnboarded(true);
    try {
      await AsyncStorage.setItem(ONBOARDING_KEY, '1');
    } catch {
      // ignore
    }
  };

  const unlockSession = async (pin) => {
    const res = await api.verifyPin(pin);
    if (res.valid) {
      setUnlockedPin(pin);
      setIsAppLocked(false);
      await refreshAll(pin);
      return true;
    }
    return false;
  };

  const lockSession = () => {
    setUnlockedPin('');
    if (security.hasPin) {
      setIsAppLocked(true);
      refreshAll('');
    }
  };

  const updateCompressionSettings = async (next) => {
    const saved = await api.saveSettings(next);
    setSettings(saved);
    return saved;
  };

  return (
    <AppContext.Provider
      value={{
        hasOnboarded,
        checkingBoot,
        completeOnboarding,
        entries,
        gallery,
        settings,
        security,
        unlockedPin,
        isAppLocked,
        loadingData,
        apiError,
        refreshAll,
        unlockSession,
        lockSession,
        updateCompressionSettings,
        setSecurity,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

