import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AppProvider, useApp } from './src/context/AppContext';
import { COLORS } from './src/theme/colors';
import { api } from './src/services/api';

import OnboardingScreen from './src/screens/OnboardingScreen';
import NotesStreamScreen from './src/screens/NotesStreamScreen';
import GalleryScreen from './src/screens/GalleryScreen';
import MetricsScreen from './src/screens/MetricsScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import EntryEditorModal from './src/screens/EntryEditorModal';
import EntryDetailModal from './src/screens/EntryDetailModal';
import BottomNavBar from './src/components/BottomNavBar';
import PinLockModal from './src/components/PinLockModal';

function SmartDiaryShell() {
  const {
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
  } = useApp();

  const [activeTab, setActiveTab] = useState('notes');
  const [editorVisible, setEditorVisible] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [pendingLockedEntry, setPendingLockedEntry] = useState(null);

  const [pinModal, setPinModal] = useState({
    visible: false,
    mode: 'unlock', // 'unlock' | 'setup'
  });

  if (checkingBoot) {
    return (
      <SafeAreaView style={styles.bootWrap}>
        <ActivityIndicator size="large" color={COLORS.ink} />
        <Text style={styles.bootText}>Menyiapkan SmartDiary...</Text>
      </SafeAreaView>
    );
  }

  if (!hasOnboarded) {
    return <OnboardingScreen onStart={completeOnboarding} />;
  }

  const handleOpenEntry = (entry) => {
    if (entry.isLocked && !unlockedPin && security.hasPin) {
      setPendingLockedEntry(entry);
      setPinModal({ visible: true, mode: 'unlock' });
      return;
    }
    setSelectedEntry(entry);
  };

  const handleProfileLockPress = () => {
    if (!security.hasPin) {
      setPinModal({ visible: true, mode: 'setup' });
      return;
    }
    if (unlockedPin) {
      Alert.alert('Brankas Terbuka', 'Ingin mengunci kembali catatan rahasia Anda?', [
        { text: 'Batal', style: 'cancel' },
        { text: 'Kunci Sekarang', onPress: lockSession },
      ]);
    } else {
      setPinModal({ visible: true, mode: 'unlock' });
    }
  };

  const handlePinSubmit = async ({ currentPin, pin }) => {
    if (pinModal.mode === 'setup') {
      await api.setupPin({ currentPin, newPin: pin, appLockEnabled: true });
      await unlockSession(pin);
      setPinModal({ visible: false, mode: 'unlock' });
      Alert.alert('PIN Tersimpan', 'Brankas dilindungi dengan hash SHA-256 + 16B Salt.');
      return;
    }

    const ok = await unlockSession(pin);
    if (!ok) {
      throw new Error('PIN atau kata sandi salah.');
    }
    setPinModal({ visible: false, mode: 'unlock' });
    if (pendingLockedEntry) {
      setSelectedEntry(pendingLockedEntry);
      setPendingLockedEntry(null);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />

      {!!apiError && (
        <TouchableOpacity style={styles.errorBanner} onPress={() => refreshAll()}>
          <Text style={styles.errorBannerText}>
            ⚠️ {apiError} — Ketuk untuk muat ulang atau cek Settings
          </Text>
        </TouchableOpacity>
      )}

      <View style={styles.body}>
        {activeTab === 'notes' && (
          <NotesStreamScreen
            entries={entries}
            loading={loadingData}
            unlockedPin={unlockedPin}
            hasPin={security.hasPin}
            onRefresh={() => refreshAll()}
            onOpenEntry={handleOpenEntry}
            onOpenProfileLock={handleProfileLockPress}
            onGoToGallery={() => setActiveTab('gallery')}
          />
        )}

        {activeTab === 'gallery' && (
          <GalleryScreen
            gallery={gallery}
            security={security}
            unlockedPin={unlockedPin}
            loading={loadingData}
            onRefresh={() => refreshAll()}
            onOpenProfileLock={handleProfileLockPress}
          />
        )}

        {activeTab === 'metrics' && (
          <MetricsScreen
            settings={settings}
            security={security}
            unlockedPin={unlockedPin}
            onSaveSettings={updateCompressionSettings}
            onOpenProfileLock={handleProfileLockPress}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsScreen
            entries={entries}
            gallery={gallery}
            settings={settings}
            security={security}
            unlockedPin={unlockedPin}
            onSaveSettings={updateCompressionSettings}
            onOpenSetupPin={() => setPinModal({ visible: true, mode: 'setup' })}
            onOpenProfileLock={handleProfileLockPress}
            onRefresh={() => refreshAll()}
          />
        )}
      </View>

      <BottomNavBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onCreatePress={() => setEditorVisible(true)}
      />

      <EntryEditorModal
        visible={editorVisible}
        settings={settings}
        hasPin={security.hasPin}
        onClose={() => setEditorVisible(false)}
        onSaved={() => refreshAll()}
        onRequestSetupPin={() => {
          setEditorVisible(false);
          setPinModal({ visible: true, mode: 'setup' });
        }}
      />

      <EntryDetailModal
        visible={!!selectedEntry}
        entrySummary={selectedEntry}
        unlockedPin={unlockedPin}
        onClose={() => setSelectedEntry(null)}
        onChanged={() => refreshAll()}
      />

      {/* App Lock Overlay */}
      <PinLockModal
        visible={isAppLocked}
        mode="unlock"
        title="SmartDiary Terkunci 🔒"
        subtitle="Masukkan PIN atau kata sandi untuk mengakses jurnal harian Anda."
        onSubmit={async ({ pin }) => {
          const ok = await unlockSession(pin);
          if (!ok) throw new Error('PIN salah');
        }}
      />

      {/* Contextual Unlock or Setup Modal */}
      <PinLockModal
        visible={pinModal.visible && !isAppLocked}
        mode={pinModal.mode}
        hasExistingPin={security.hasPin}
        onClose={() => {
          setPendingLockedEntry(null);
          setPinModal({ visible: false, mode: 'unlock' });
        }}
        onSubmit={handlePinSubmit}
      />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <SmartDiaryShell />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  body: {
    flex: 1,
  },
  bootWrap: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  bootText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.muted,
  },
  errorBanner: {
    backgroundColor: COLORS.pinkSoft,
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignItems: 'center',
  },
  errorBannerText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.pinkInk,
  },
});
