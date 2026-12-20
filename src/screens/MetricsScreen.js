import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Alert,
  ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/colors';
import TopHeader from '../components/TopHeader';
import BeforeAfterSlider from '../components/BeforeAfterSlider';
import { formatBytes } from '../utils/formatters';
import { api } from '../services/api';

const QUALITY_PRESETS = [60, 75, 85, 90, 95];

export default function MetricsScreen({
  settings,
  security,
  unlockedPin,
  onSaveSettings,
  onOpenProfileLock,
}) {
  const [mode, setMode] = useState(settings.mode || 'lossy');
  const [quality, setQuality] = useState(settings.quality || 85);
  const [maxDimension, setMaxDimension] = useState(settings.maxDimension || 1280);
  const [customBase64, setCustomBase64] = useState(null);

  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);
  const [summaryModalOpen, setSummaryModalOpen] = useState(false);

  const runCompressionTest = async (
    nextMode = mode,
    nextQuality = quality,
    nextDim = maxDimension,
    nextBase64 = customBase64
  ) => {
    setTesting(true);
    try {
      const data = await api.compressPreview({
        base64: nextBase64 || undefined,
        useSample: !nextBase64,
        mode: nextMode,
        quality: nextQuality,
        maxDimension: nextDim,
        includeComparison: true,
      });
      setResult(data);
    } catch (err) {
      Alert.alert('Gagal Uji Kompresi', err.message);
    } finally {
      setTesting(false);
    }
  };

  useEffect(() => {
    runCompressionTest(settings.mode, settings.quality, settings.maxDimension, null);
  }, []);

  const handlePickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Izin Diperlukan', 'Berikan izin galeri untuk menguji foto Anda.');
      return;
    }
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      base64: true,
      quality: 1,
    });
    if (!picked.canceled && picked.assets?.[0]?.base64) {
      const dataUri = `data:image/jpeg;base64,${picked.assets[0].base64}`;
      setCustomBase64(dataUri);
      await runCompressionTest(mode, quality, maxDimension, dataUri);
    }
  };

  const handleApplySettings = async () => {
    setSaving(true);
    try {
      await onSaveSettings({
        ...settings,
        mode,
        quality,
        maxDimension,
      });
      Alert.alert(
        'Pengaturan Diterapkan',
        `Kompresi otomatis disetel ke WebP ${mode === 'lossless' ? 'Lossless' : `Lossy Q${quality}`} (maks ${maxDimension}px).`
      );
    } catch (err) {
      Alert.alert('Gagal Menyimpan', err.message);
    } finally {
      setSaving(false);
    }
  };

  const m = result?.metrics || {
    width: 960,
    height: 640,
    pngBytes: 4200000,
    jpegBytes: 1450000,
    webpBytes: 680000,
    compressionRatioPercent: 83.8,
    savedBytes: 3520000,
    psnrDb: 48.6,
    ssim: 0.994,
    encodeTimeMs: 62,
  };

  const ssimPercent = (Number(m.ssim || 0.994) * 100).toFixed(1);
  const jpegSavedPct =
    m.pngBytes > 0 ? Math.round(((m.pngBytes - m.jpegBytes) / m.pngBytes) * 100) : 65;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <TopHeader
        title="Metrics"
        leftIcon="sparkles"
        onProfilePress={onOpenProfileLock}
        isLocked={security.hasPin && !unlockedPin}
      />

      <View style={styles.heroWrap}>
        <View style={styles.pillBadge}>
          <Ionicons name="checkmark-circle-outline" size={14} color={COLORS.amberAccent} />
          <Text style={styles.pillBadgeText}>Evaluasi Hasil Mutu</Text>
        </View>

        <Text style={styles.pageTitle}>Kualitas Foto &amp; Kompresi ✨</Text>
        <Text style={styles.pageSub}>
          Uji kejernihan foto WebP vs PNG mentah tanpa bikin memori penuh.
        </Text>

        {/* Controls: Pick photo / Sample + Mode + Quality */}
        <View style={styles.testActionsRow}>
          <TouchableOpacity style={styles.pickBtn} onPress={handlePickPhoto}>
            <Ionicons name="image-outline" size={15} color="#FFFFFF" />
            <Text style={styles.pickBtnText}>Pilih Foto Uji</Text>
          </TouchableOpacity>
          {customBase64 && (
            <TouchableOpacity
              style={styles.sampleBtn}
              onPress={() => {
                setCustomBase64(null);
                runCompressionTest(mode, quality, maxDimension, null);
              }}
            >
              <Text style={styles.sampleBtnText}>Pakai Sampel</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Mode & Quality controls */}
        <View style={styles.controlsCard}>
          <View style={styles.modeRow}>
            {['lossy', 'lossless'].map((mKey) => (
              <TouchableOpacity
                key={mKey}
                style={[styles.modePill, mode === mKey && styles.modePillActive]}
                onPress={() => {
                  setMode(mKey);
                  runCompressionTest(mKey, quality, maxDimension, customBase64);
                }}
              >
                <Text style={[styles.modePillText, mode === mKey && styles.modePillTextActive]}>
                  {mKey === 'lossy' ? 'WebP Lossy' : 'WebP Lossless'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {mode === 'lossy' && (
            <View style={styles.qualityRow}>
              <Text style={styles.controlLabel}>Kualitas:</Text>
              {QUALITY_PRESETS.map((q) => (
                <TouchableOpacity
                  key={q}
                  style={[styles.qChip, quality === q && styles.qChipActive]}
                  onPress={() => {
                    setQuality(q);
                    runCompressionTest(mode, q, maxDimension, customBase64);
                  }}
                >
                  <Text style={[styles.qChipText, quality === q && styles.qChipTextActive]}>
                    Q{q}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <View style={styles.qualityRow}>
            <Text style={styles.controlLabel}>Maks Sisi:</Text>
            {[800, 1280, 1920].map((dim) => (
              <TouchableOpacity
                key={dim}
                style={[styles.qChip, maxDimension === dim && styles.qChipActive]}
                onPress={() => {
                  setMaxDimension(dim);
                  runCompressionTest(mode, quality, dim, customBase64);
                }}
              >
                <Text style={[styles.qChipText, maxDimension === dim && styles.qChipTextActive]}>
                  {dim}px
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      {/* Live Visual Comparison Card */}
      <View style={styles.compareCard}>
        <View style={styles.compareTop}>
          <View style={styles.compareTitleRow}>
            <View style={styles.liveDot} />
            <Text style={styles.compareEyebrow}>UJI KOMPARASI VISUAL LANGSUNG</Text>
          </View>
          <View style={styles.identicalBadge}>
            <Text style={styles.identicalText}>{ssimPercent}% Identik</Text>
          </View>
        </View>

        <BeforeAfterSlider
          originalUri={result?.originalPreviewBase64}
          webpUri={result?.webpBase64}
          originalBytes={m.pngBytes}
          webpBytes={m.webpBytes}
          loading={testing}
        />

        <View style={styles.compareFooter}>
          <Text style={styles.compareMeta}>
            🖼️ Foto Jurnal ({m.width} × {m.height} px)
          </Text>
          <Text style={styles.compareMode}>
            ✦ {mode === 'lossless' ? 'Lossless 100%' : `Lossy Q${quality} Adaptive`}
          </Text>
        </View>
      </View>

      {/* Parameter Evaluasi 2x2 */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Parameter Evaluasi</Text>
        <Text style={styles.sectionTag}>Standar Riset Citra</Text>
      </View>

      <View style={styles.evalGrid}>
        <View style={[styles.evalCard, { backgroundColor: COLORS.peachSoft }]}>
          <View style={styles.evalTop}>
            <Text style={styles.evalName}>PSNR Score</Text>
            <Ionicons name="arrow-up" size={14} color={COLORS.peachInk} style={styles.diagIcon} />
          </View>
          <Text style={[styles.evalVal, { color: COLORS.peachInk }]}>{m.psnrDb}</Text>
          <Text style={styles.evalSub}>
            dB • {m.psnrDb >= 40 ? 'Mutu Sangat Tinggi' : 'Mutu Baik'}
          </Text>
          <Text style={styles.evalHint}>Ambang batas ideal &gt; 40 dB</Text>
        </View>

        <View style={[styles.evalCard, { backgroundColor: COLORS.cardSoft }]}>
          <View style={styles.evalTop}>
            <Text style={styles.evalName}>SSIM Index</Text>
            <Ionicons name="arrow-up" size={14} color={COLORS.ink} style={styles.diagIcon} />
          </View>
          <Text style={[styles.evalVal, { color: COLORS.ink }]}>{m.ssim}</Text>
          <Text style={styles.evalSub}>
            {m.ssim >= 0.98 ? 'Hampir Identik Sempurna' : 'Struktur Terjaga'}
          </Text>
          <Text style={styles.evalHint}>Struktur visual mata terjaga</Text>
        </View>

        <View style={[styles.evalCard, { backgroundColor: COLORS.peach }]}>
          <View style={styles.evalTop}>
            <Text style={styles.evalName}>Hemat Memori</Text>
            <Ionicons name="arrow-up" size={14} color={COLORS.peachInk} style={styles.diagIcon} />
          </View>
          <Text style={[styles.evalVal, { color: COLORS.peachInk }]}>
            {m.compressionRatioPercent}%
          </Text>
          <Text style={styles.evalSub}>{formatBytes(m.savedBytes)} terhemat</Text>
          <Text style={styles.evalHint}>Per 1 lembar foto galeri</Text>
        </View>

        <View style={[styles.evalCard, { backgroundColor: COLORS.mintSoft }]}>
          <View style={styles.evalTop}>
            <Text style={styles.evalName}>Kecepatan Encode</Text>
            <Ionicons name="arrow-up" size={14} color={COLORS.mintInk} style={styles.diagIcon} />
          </View>
          <Text style={[styles.evalVal, { color: COLORS.mintInk }]}>{m.encodeTimeMs} ms</Text>
          <Text style={styles.evalSub}>Proses instan libwebp</Text>
          <Text style={styles.evalHint}>Ringan &amp; bebas metadata EXIF</Text>
        </View>
      </View>

      {/* Komparasi Format Berkas */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Komparasi Format Berkas</Text>
        <Text style={styles.sectionAccent}>Uji Foto Aktif</Text>
      </View>

      <View style={styles.formatList}>
        <View style={styles.formatRow}>
          <View style={styles.formatIconBox}>
            <Ionicons name="document-outline" size={18} color={COLORS.muted} />
          </View>
          <View style={styles.formatInfo}>
            <Text style={styles.formatName}>PNG Mentah</Text>
            <Text style={styles.formatDesc}>Ukuran jumbo boros memori</Text>
          </View>
          <View style={styles.formatRight}>
            <Text style={styles.formatSize}>{formatBytes(m.pngBytes)}</Text>
            <Text style={styles.formatNote}>Tanpa kompresi</Text>
          </View>
        </View>

        <View style={styles.formatRow}>
          <View style={styles.formatIconBox}>
            <Ionicons name="image-outline" size={18} color={COLORS.muted} />
          </View>
          <View style={styles.formatInfo}>
            <Text style={styles.formatName}>JPEG Standar</Text>
            <Text style={styles.formatDesc}>Rentan artefak &amp; simpan EXIF</Text>
          </View>
          <View style={styles.formatRight}>
            <Text style={styles.formatSize}>{formatBytes(m.jpegBytes)}</Text>
            <Text style={styles.formatNote}>-{jpegSavedPct}% ukuran</Text>
          </View>
        </View>

        <View style={[styles.formatRow, styles.formatRowHighlight]}>
          <View style={[styles.formatIconBox, { backgroundColor: COLORS.peachSoft }]}>
            <Ionicons name="checkmark-circle" size={18} color={COLORS.amberAccent} />
          </View>
          <View style={styles.formatInfo}>
            <Text style={styles.formatName}>SmartDiary WebP ✦</Text>
            <Text style={[styles.formatDesc, { color: COLORS.amberAccent }]}>
              Super ringan &amp; jernih maksimal
            </Text>
          </View>
          <View style={styles.formatRight}>
            <Text style={[styles.formatSize, { color: COLORS.amberAccent }]}>
              {formatBytes(m.webpBytes)}
            </Text>
            <Text style={[styles.formatNote, { color: COLORS.success }]}>
              Hemat {m.compressionRatioPercent}%
            </Text>
          </View>
        </View>
      </View>

      {/* Safe projection card */}
      <View style={styles.safeInfoCard}>
        <Ionicons name="heart-outline" size={18} color={COLORS.amberAccent} />
        <View style={{ flex: 1 }}>
          <Text style={styles.safeInfoTitle}>Catatan Jurnal Kamu Aman</Text>
          <Text style={styles.safeInfoBody}>
            Dengan format WebP cerdas ini, 1.000 foto kenangan hanya memakan ±
            {formatBytes((m.webpBytes || 100000) * 1000)} penyimpanan dibanding ±
            {formatBytes((m.pngBytes || 2000000) * 1000)} jika PNG mentah.
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.applyBtn}
        onPress={handleApplySettings}
        disabled={saving}
        activeOpacity={0.85}
      >
        {saving ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <>
            <Ionicons name="checkmark-circle-outline" size={18} color="#FFFFFF" />
            <Text style={styles.applyBtnText}>Terapkan Pengaturan Ini</Text>
          </>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.summaryLink}
        onPress={() => setSummaryModalOpen(true)}
      >
        <Text style={styles.summaryLinkText}>Lihat Ringkasan Riset &amp; Pengujian →</Text>
      </TouchableOpacity>

      <Modal
        visible={summaryModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSummaryModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Ringkasan Riset &amp; Pengujian WebP</Text>
            <Text style={styles.modalText}>
              • Pra-pemrosesan: Normalisasi RGB 8-bit &amp; resize sisi terpanjang maks {maxDimension}px.{'\n'}
              • Enkoding: libwebp ({mode === 'lossless' ? 'Lossless' : `Lossy Q${quality}`}) otomatis saat unggah.{'\n'}
              • Evaluasi Objektif: PSNR {m.psnrDb} dB (&gt;40 dB = sangat baik), SSIM {m.ssim} (mendekati 1.0).{'\n'}
              • Privasi: Seluruh tag EXIF/GPS dihapus total saat re-encoding ke WebP.
            </Text>
            <TouchableOpacity
              style={styles.applyBtn}
              onPress={() => setSummaryModalOpen(false)}
            >
              <Text style={styles.applyBtnText}>Tutup</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  pillBadgeText: { fontSize: 11, fontWeight: '700', color: COLORS.peachInk },
  pageTitle: { fontSize: 24, fontWeight: '900', color: COLORS.ink, letterSpacing: -0.4 },
  pageSub: { fontSize: 13, lineHeight: 19, color: COLORS.muted, marginTop: 6 },
  testActionsRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  pickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.ink,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 99,
  },
  pickBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  sampleBtn: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 99,
  },
  sampleBtnText: { color: COLORS.ink, fontSize: 12, fontWeight: '700' },
  controlsCard: {
    marginTop: 12,
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  modeRow: { flexDirection: 'row', gap: 8 },
  modePill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 99,
    backgroundColor: COLORS.cardSoft,
    alignItems: 'center',
  },
  modePillActive: { backgroundColor: COLORS.ink },
  modePillText: { fontSize: 12, fontWeight: '700', color: COLORS.inkSoft },
  modePillTextActive: { color: '#FFFFFF' },
  qualityRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  controlLabel: { fontSize: 11, fontWeight: '700', color: COLORS.muted, marginRight: 2 },
  qChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
    backgroundColor: COLORS.cardSoft,
  },
  qChipActive: { backgroundColor: COLORS.peach },
  qChipText: { fontSize: 11, fontWeight: '700', color: COLORS.inkSoft },
  qChipTextActive: { color: COLORS.peachInk },
  compareCard: {
    marginHorizontal: 18,
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 20,
  },
  compareTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  compareTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.amberAccent },
  compareEyebrow: { fontSize: 10, fontWeight: '800', color: COLORS.ink, letterSpacing: 0.4 },
  identicalBadge: {
    backgroundColor: COLORS.mintSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 99,
  },
  identicalText: { fontSize: 10, fontWeight: '800', color: COLORS.mintInk },
  compareFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingHorizontal: 2,
  },
  compareMeta: { fontSize: 11, color: COLORS.muted, fontWeight: '600' },
  compareMode: { fontSize: 11, color: COLORS.amberAccent, fontWeight: '700' },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.ink },
  sectionTag: { fontSize: 11, color: COLORS.muted, fontWeight: '600' },
  sectionAccent: { fontSize: 11, color: COLORS.amberAccent, fontWeight: '700' },
  evalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 18,
    gap: 12,
    marginBottom: 20,
  },
  evalCard: { width: '48%', borderRadius: 22, padding: 14 },
  evalTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  evalName: { fontSize: 11, fontWeight: '700', color: COLORS.inkSoft },
  diagIcon: { transform: [{ rotate: '45deg' }] },
  evalVal: { fontSize: 26, fontWeight: '900', marginTop: 6 },
  evalSub: { fontSize: 11, fontWeight: '700', color: COLORS.inkSoft, marginTop: 4 },
  evalHint: { fontSize: 10, color: COLORS.muted, marginTop: 2 },
  formatList: { paddingHorizontal: 18, gap: 10, marginBottom: 16 },
  formatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 13,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  formatRowHighlight: {
    borderColor: COLORS.amberAccent,
    borderWidth: 1.5,
  },
  formatIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.cardSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formatInfo: { flex: 1 },
  formatName: { fontSize: 13, fontWeight: '800', color: COLORS.ink },
  formatDesc: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  formatRight: { alignItems: 'flex-end' },
  formatSize: { fontSize: 14, fontWeight: '900', color: COLORS.ink },
  formatNote: { fontSize: 10, color: COLORS.muted, marginTop: 2, fontWeight: '600' },
  safeInfoCard: {
    marginHorizontal: 18,
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 14,
    flexDirection: 'row',
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  safeInfoTitle: { fontSize: 13, fontWeight: '800', color: COLORS.ink },
  safeInfoBody: { fontSize: 12, color: COLORS.muted, lineHeight: 18, marginTop: 3 },
  applyBtn: {
    marginHorizontal: 18,
    backgroundColor: COLORS.ink,
    borderRadius: 99,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  applyBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  summaryLink: { alignItems: 'center', marginTop: 12 },
  summaryLinkText: { fontSize: 12, fontWeight: '700', color: COLORS.muted },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(24,24,27,0.6)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: 20,
    gap: 14,
    maxWidth: 420,
    width: '100%',
    alignSelf: 'center',
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: COLORS.ink },
  modalText: { fontSize: 13, lineHeight: 20, color: COLORS.inkSoft },
});

