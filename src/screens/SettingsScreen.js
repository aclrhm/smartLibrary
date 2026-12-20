import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  Switch,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/colors';
import TopHeader from '../components/TopHeader';
import { formatBytes, formatShortDate } from '../utils/formatters';
import { api, getApiBaseUrl, setApiBaseUrl } from '../services/api';
import { downloadBase64File } from '../utils/exportHelper';

export default function SettingsScreen({
  entries,
  gallery,
  settings,
  security,
  unlockedPin,
  onSaveSettings,
  onOpenSetupPin,
  onOpenProfileLock,
  onRefresh,
}) {
  const [exportModel, setExportModel] = useState(settings.exportFormat || 'webp');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [apiUrlInput, setApiUrlInput] = useState('');
  const [showNetworkConfig, setShowNetworkConfig] = useState(false);

  useEffect(() => {
    getApiBaseUrl().then(setApiUrlInput);
  }, []);

  const photoItems = (gallery?.items || []).filter((i) => !i.isLocked && i.webpBase64);
  const selectedPhoto = photoItems[selectedIdx] || photoItems[0] || null;
  const selectedEntry = entries.find((e) => e.id === selectedPhoto?.entryId) || entries[0] || null;

  const handleCycleEntry = () => {
    if (photoItems.length <= 1) return;
    setSelectedIdx((idx) => (idx + 1) % photoItems.length);
  };

  const handleExport = async () => {
    setDownloading(true);
    try {
      if (exportModel === 'webp') {
        if (!selectedPhoto?.webpBase64) {
          Alert.alert('Belum Ada Foto WebP', 'Tambahkan foto ke jurnal terlebih dahulu atau pilih Paket Arsip (.zip).');
          return;
        }
        const safeName = (selectedPhoto.entryTitle || 'smartdiary-webp')
          .toLowerCase()
          .replace(/[^a-z0-9-_]+/g, '-')
          .slice(0, 36);
        await downloadBase64File(selectedPhoto.webpBase64, `${safeName}.webp`, 'image/webp');
        Alert.alert('Ekspor Berhasil', 'Berkas WebP bebas EXIF/GPS berhasil diunduh.');
      } else {
        const res = await api.exportZipBase64(selectedEntry?.id);
        await downloadBase64File(res.base64, res.filename, 'application/zip');
        Alert.alert(
          'Arsip ZIP Siap',
          `${res.filename} (${formatBytes(res.sizeBytes)}) memuat catatan & foto WebP bebas metadata.`
        );
      }
      await onSaveSettings({ ...settings, exportFormat: exportModel });
    } catch (err) {
      Alert.alert('Gagal Ekspor', err.message);
    } finally {
      setDownloading(false);
    }
  };

  const handleToggleAppLock = async (val) => {
    if (!security.hasPin) {
      onOpenSetupPin();
      return;
    }
    if (!unlockedPin) {
      Alert.alert('Buka Kunci Dulu', 'Masukkan PIN Anda lewat ikon profil di kanan atas untuk mengubah kunci aplikasi.');
      onOpenProfileLock();
      return;
    }
    try {
      await api.updateSecurityConfig({ pin: unlockedPin, appLockEnabled: val });
      await onRefresh();
    } catch (err) {
      Alert.alert('Gagal', err.message);
    }
  };

  const handleSaveApiUrl = async () => {
    const saved = await setApiBaseUrl(apiUrlInput);
    setApiUrlInput(saved);
    await onRefresh();
    Alert.alert('Server Diperbarui', `Terhubung ke ${saved}`);
  };

  const photoMetrics = selectedPhoto?.metrics;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <TopHeader
        title="Settings"
        leftIcon="sparkles"
        onProfilePress={onOpenProfileLock}
        isLocked={security.hasPin && !unlockedPin}
      />

      <View style={styles.heroWrap}>
        <View style={styles.pillBadge}>
          <Ionicons name="shield-checkmark" size={13} color={COLORS.amberAccent} />
          <Text style={styles.pillBadgeText}>PRIVASI TERJAGA</Text>
        </View>

        <Text style={styles.pageTitle}>Ekspor Berkas &amp; Bersih Privasi 📦</Text>
        <Text style={styles.pageSub}>
          Simpan kenangan ke format WebP ringan dan aman dari pelacak lokasi.
        </Text>
      </View>

      {/* Selected Journal Ready for Export */}
      <TouchableOpacity style={styles.readyCard} onPress={handleCycleEntry} activeOpacity={0.85}>
        {selectedPhoto?.webpBase64 ? (
          <Image source={{ uri: selectedPhoto.webpBase64 }} style={styles.readyThumb} />
        ) : (
          <View style={[styles.readyThumb, styles.readyThumbPlaceholder]}>
            <Ionicons name="journal-outline" size={24} color={COLORS.amberAccent} />
          </View>
        )}
        <View style={styles.readyInfo}>
          <Text style={styles.readyLabel}>● Jurnal Siap Ekspor {photoItems.length > 1 ? '(Ketuk ganti)' : ''}</Text>
          <Text style={styles.readyTitle} numberOfLines={1}>
            {selectedEntry?.title || 'Belum ada entri'}
          </Text>
          <Text style={styles.readyMeta}>
            📅 {formatShortDate(selectedEntry?.createdAt)} • {selectedEntry?.mediaIds?.length || 0} Foto + Teks
          </Text>
        </View>
        {photoItems.length > 1 && (
          <Ionicons name="swap-vertical" size={18} color={COLORS.muted} />
        )}
      </TouchableOpacity>

      {/* Status Sanitasi Berkas */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Status Sanitasi Berkas</Text>
        <Text style={styles.sectionSub}>Otomatis &amp; Real-time</Text>
      </View>

      <View style={styles.sanitationGrid}>
        <View style={[styles.sanCard, { backgroundColor: COLORS.mintSoft }]}>
          <View style={styles.sanTop}>
            <Text style={styles.sanLabel}>EXIF &amp; GPS</Text>
            <Ionicons name="location-outline" size={15} color={COLORS.mintInk} />
          </View>
          <Text style={[styles.sanVal, { color: COLORS.mintInk }]}>Dibersihkan ✅</Text>
          <Text style={styles.sanHint}>Bebas koordinat rumah</Text>
        </View>

        <View style={[styles.sanCard, { backgroundColor: COLORS.cardSoft }]}>
          <View style={styles.sanTop}>
            <Text style={styles.sanLabel}>FORMAT BERKAS</Text>
            <Ionicons name="document-text-outline" size={15} color={COLORS.ink} />
          </View>
          <Text style={[styles.sanVal, { color: COLORS.ink }]}>
            WebP {photoMetrics ? formatBytes(photoMetrics.webpBytes) : 'Siap'}
          </Text>
          <Text style={styles.sanHint}>
            {photoMetrics ? `${photoMetrics.mode} hemat ${photoMetrics.compressionRatioPercent}%` : 'Kompresi otomatis aktif'}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.sanCard, { backgroundColor: COLORS.peachSoft }]}
          onPress={onOpenSetupPin}
          activeOpacity={0.82}
        >
          <View style={styles.sanTop}>
            <Text style={styles.sanLabel}>PROTEKSI AKSES</Text>
            <Ionicons name="lock-closed" size={15} color={COLORS.peachInk} />
          </View>
          <Text style={[styles.sanVal, { color: COLORS.peachInk }]}>
            {security.hasPin ? 'Kunci PIN 🔒' : 'Atur PIN ⚙️'}
          </Text>
          <Text style={styles.sanHint}>{security.hashAlgorithm || 'Hash SHA-256 + Salt'}</Text>
        </TouchableOpacity>

        <View style={[styles.sanCard, { backgroundColor: COLORS.bgWarm }]}>
          <View style={styles.sanTop}>
            <Text style={styles.sanLabel}>TUJUAN SIMPAN</Text>
            <Ionicons name="folder-open-outline" size={15} color={COLORS.inkSoft} />
          </View>
          <Text style={[styles.sanVal, { color: COLORS.ink }]}>Galeri &amp; Unduh</Text>
          <Text style={styles.sanHint}>Bisa dibuka di semua HP</Text>
        </View>
      </View>

      {/* Pilih Model Ekspor */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Pilih Model Ekspor</Text>
        <Text style={styles.sectionSub}>Ketuk salah satu</Text>
      </View>

      <View style={styles.exportOptions}>
        <TouchableOpacity
          style={[styles.radioCard, exportModel === 'webp' && styles.radioCardActive]}
          onPress={() => setExportModel('webp')}
          activeOpacity={0.85}
        >
          <View style={[styles.radioCircle, exportModel === 'webp' && styles.radioCircleActive]}>
            {exportModel === 'webp' && <Ionicons name="checkmark" size={13} color="#FFFFFF" />}
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.radioTitleRow}>
              <Text style={styles.radioTitle}>WebP Gambar Tunggal</Text>
              <View style={styles.tagFast}>
                <Text style={styles.tagFastText}>Cepat</Text>
              </View>
            </View>
            <Text style={styles.radioDesc}>
              Cocok untuk dibagikan ke teman atau medsos tanpa metadata lokasi.
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.radioCard, exportModel === 'zip' && styles.radioCardActive]}
          onPress={() => setExportModel('zip')}
          activeOpacity={0.85}
        >
          <View style={[styles.radioCircle, exportModel === 'zip' && styles.radioCircleActive]}>
            {exportModel === 'zip' && <Ionicons name="checkmark" size={13} color="#FFFFFF" />}
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.radioTitleRow}>
              <Text style={styles.radioTitle}>Paket Arsip Jurnal (.zip)</Text>
              <View style={styles.tagComplete}>
                <Text style={styles.tagCompleteText}>Lengkap</Text>
              </View>
            </View>
            <Text style={styles.radioDesc}>
              Memuat foto WebP + catatan markdown &amp; manifest verifikasi untuk backup offline.
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={styles.downloadCta}
        onPress={handleExport}
        disabled={downloading}
        activeOpacity={0.85}
      >
        {downloading ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <>
            <Ionicons name="download-outline" size={18} color="#FFFFFF" />
            <Text style={styles.downloadCtaText}>
              {exportModel === 'webp'
                ? 'Unduh Berkas WebP Sekarang'
                : 'Unduh Paket Arsip (.zip)'}
            </Text>
          </>
        )}
      </TouchableOpacity>

      <View style={styles.localNote}>
        <Ionicons name="lock-closed-outline" size={13} color={COLORS.muted} />
        <Text style={styles.localNoteText}>
          Sanitasi EXIF/GPS &amp; enkripsi PIN SHA-256 + salt aktif otomatis.
        </Text>
      </View>

      {/* Security & Backend Settings Card */}
      <View style={styles.extraCard}>
        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.extraTitle}>Kunci Aplikasi Saat Dibuka</Text>
            <Text style={styles.extraSub}>Minta PIN saat SmartDiary dibuka</Text>
          </View>
          <Switch
            value={Boolean(security.appLockEnabled)}
            onValueChange={handleToggleAppLock}
            trackColor={{ false: COLORS.border, true: COLORS.ink }}
          />
        </View>

        <TouchableOpacity
          style={styles.pinSetupRow}
          onPress={onOpenSetupPin}
        >
          <Text style={styles.pinSetupLink}>
            {security.hasPin ? 'Ubah PIN / Kata Sandi Brankas →' : 'Buat PIN / Kata Sandi Brankas →'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.pinSetupRow}
          onPress={async () => {
            try {
              const res = await api.seedSamples();
              await onRefresh();
              Alert.alert(
                'Data Contoh',
                res.seeded
                  ? `${res.count} catatan contoh beserta foto WebP ditambahkan ke Firebase.`
                  : 'Semua catatan contoh sudah ada di Firebase.'
              );
            } catch (err) {
              Alert.alert('Gagal', err.message);
            }
          }}
        >
          <Text style={styles.pinSetupLink}>Muat Data Contoh SmartDiary ke Firebase →</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.netToggle}
          onPress={() => setShowNetworkConfig((v) => !v)}
        >
          <Text style={styles.netToggleText}>
            {showNetworkConfig ? 'Sembunyikan Alamat Server Backend' : 'Konfigurasi Alamat Server Backend'}
          </Text>
        </TouchableOpacity>

        {showNetworkConfig && (
          <View style={styles.netBox}>
            <TextInput
              style={styles.netInput}
              value={apiUrlInput}
              onChangeText={setApiUrlInput}
              placeholder="http://192.168.x.x:3000"
              autoCapitalize="none"
            />
            <TouchableOpacity style={styles.netSaveBtn} onPress={handleSaveApiUrl}>
              <Text style={styles.netSaveText}>Simpan</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { paddingBottom: 110, maxWidth: 520, width: '100%', alignSelf: 'center' },
  heroWrap: { paddingHorizontal: 18, marginBottom: 14 },
  pillBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: COLORS.peachSoft,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 99,
    marginBottom: 10,
  },
  pillBadgeText: { fontSize: 11, fontWeight: '800', color: COLORS.peachInk },
  pageTitle: { fontSize: 24, fontWeight: '900', color: COLORS.ink, letterSpacing: -0.4 },
  pageSub: { fontSize: 13, lineHeight: 19, color: COLORS.muted, marginTop: 6 },
  readyCard: {
    marginHorizontal: 18,
    backgroundColor: COLORS.card,
    borderRadius: 22,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 18,
  },
  readyThumb: { width: 58, height: 58, borderRadius: 14, backgroundColor: COLORS.cardSoft },
  readyThumbPlaceholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.peachSoft },
  readyInfo: { flex: 1 },
  readyLabel: { fontSize: 11, fontWeight: '700', color: COLORS.amberAccent },
  readyTitle: { fontSize: 15, fontWeight: '800', color: COLORS.ink, marginTop: 2 },
  readyMeta: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.ink },
  sectionSub: { fontSize: 11, color: COLORS.muted, fontWeight: '600' },
  sanitationGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 18,
    gap: 12,
    marginBottom: 20,
  },
  sanCard: { width: '48%', borderRadius: 22, padding: 14 },
  sanTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sanLabel: { fontSize: 10, fontWeight: '800', color: COLORS.inkSoft, letterSpacing: 0.4 },
  sanVal: { fontSize: 16, fontWeight: '900', marginTop: 8 },
  sanHint: { fontSize: 11, color: COLORS.muted, marginTop: 4 },
  exportOptions: { paddingHorizontal: 18, gap: 10, marginBottom: 16 },
  radioCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  radioCardActive: {
    borderColor: COLORS.ink,
    borderWidth: 1.5,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  radioCircleActive: {
    backgroundColor: COLORS.ink,
    borderColor: COLORS.ink,
  },
  radioTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  radioTitle: { fontSize: 14, fontWeight: '800', color: COLORS.ink },
  tagFast: { backgroundColor: COLORS.peachSoft, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99 },
  tagFastText: { fontSize: 10, fontWeight: '800', color: COLORS.peachInk },
  tagComplete: { backgroundColor: COLORS.cardSoft, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99 },
  tagCompleteText: { fontSize: 10, fontWeight: '800', color: COLORS.inkSoft },
  radioDesc: { fontSize: 12, color: COLORS.muted, lineHeight: 17, marginTop: 4 },
  downloadCta: {
    marginHorizontal: 18,
    backgroundColor: COLORS.ink,
    borderRadius: 99,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  downloadCtaText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  localNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
    paddingHorizontal: 18,
  },
  localNoteText: { fontSize: 11, color: COLORS.muted },
  extraCard: {
    marginHorizontal: 18,
    marginTop: 18,
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  extraTitle: { fontSize: 14, fontWeight: '800', color: COLORS.ink },
  extraSub: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  pinSetupRow: { paddingTop: 4 },
  pinSetupLink: { fontSize: 12, fontWeight: '700', color: COLORS.amberAccent },
  netToggle: { paddingTop: 4 },
  netToggleText: { fontSize: 11, fontWeight: '600', color: COLORS.muted },
  netBox: { flexDirection: 'row', gap: 8, marginTop: 4 },
  netInput: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 12,
    color: COLORS.ink,
  },
  netSaveBtn: {
    backgroundColor: COLORS.ink,
    borderRadius: 12,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  netSaveText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
});

