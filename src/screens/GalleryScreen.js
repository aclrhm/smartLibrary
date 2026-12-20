import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  Modal,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/colors';
import TopHeader from '../components/TopHeader';
import { formatBytes } from '../utils/formatters';
import { api } from '../services/api';
import { downloadBase64File } from '../utils/exportHelper';

export default function GalleryScreen({
  gallery,
  security,
  unlockedPin,
  loading,
  onRefresh,
  onOpenProfileLock,
}) {
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [optimizing, setOptimizing] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const stats = gallery?.stats || {
    totalPhotos: 0,
    totalWebpBytes: 0,
    totalBaselineBytes: 0,
    savedBytes: 0,
    savedPercent: 0,
    sanitizedCount: 0,
    gpsLeakedCount: 0,
    projected365SavedBytes: 0,
  };

  const items = gallery?.items || [];
  const visibleItems = showAll ? items : items.slice(0, 6);
  const usedRatio =
    stats.totalBaselineBytes > 0
      ? Math.max(0.08, Math.min(0.95, stats.totalWebpBytes / stats.totalBaselineBytes))
      : 0.25;

  const handleOptimizeCache = async () => {
    setOptimizing(true);
    try {
      const res = await api.optimizeCache();
      await onRefresh();
      Alert.alert('Optimasi Selesai', res.message || 'Cache & media WebP telah dioptimalkan.');
    } catch (err) {
      Alert.alert('Gagal', err.message);
    } finally {
      setOptimizing(false);
    }
  };

  const handleDownloadPhoto = async (photo) => {
    if (!photo?.webpBase64) return;
    try {
      const safeName = (photo.entryTitle || 'smartdiary-photo')
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, '-')
        .slice(0, 32);
      await downloadBase64File(photo.webpBase64, `${safeName}.webp`, 'image/webp');
    } catch (err) {
      Alert.alert('Gagal Unduh', err.message);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={onRefresh} />}
      showsVerticalScrollIndicator={false}
    >
      <TopHeader
        title="Gallery"
        leftIcon="sparkles"
        onProfilePress={onOpenProfileLock}
        isLocked={security.hasPin && !unlockedPin}
      />

      <View style={styles.heroWrap}>
        <View style={styles.pillBadge}>
          <Ionicons name="shield-checkmark-outline" size={13} color={COLORS.amberAccent} />
          <Text style={styles.pillBadgeText}>Penyimpanan Cerdas Aktif</Text>
        </View>

        <Text style={styles.pageTitle}>Ruang Memori Jurnal Kamu ☁️</Text>
        <Text style={styles.pageSub}>
          Lihat berapa banyak kapasitas HP yang berhasil dihemat tahun ini tanpa mengorbankan kualitas foto kenanganmu.
        </Text>
      </View>

      {/* Hero Efficiency Card */}
      <View style={styles.efficiencyCard}>
        <View style={styles.effHeader}>
          <Text style={styles.effEyebrow}>STATISTIK EFISIENSI 365 HARI</Text>
          <View style={styles.cloudIcon}>
            <Ionicons name="cloud-done-outline" size={16} color={COLORS.amberAccent} />
          </View>
        </View>

        <Text style={styles.effHeadline}>
          Proyeksi Hemat {formatBytes(stats.projected365SavedBytes)}! 🎉
        </Text>

        <View style={styles.barTrack}>
          <View style={[styles.barFill, { width: `${Math.round(usedRatio * 100)}%` }]} />
        </View>

        <View style={styles.barLegend}>
          <Text style={styles.legendText}>
            ● Digunakan (WebP): {formatBytes(stats.totalWebpBytes)}
          </Text>
          <Text style={styles.legendText}>
            ● Jika PNG: {formatBytes(stats.totalBaselineBytes)}
          </Text>
        </View>

        <View style={styles.effNoteRow}>
          <Ionicons name="checkmark-circle" size={15} color={COLORS.amberAccent} />
          <Text style={styles.effNoteText}>
            Kompresi adaptif WebP membuat jurnal tetap tajam saat dibuka kembali.
          </Text>
        </View>
      </View>

      {/* 2x2 Summary Bento */}
      <View style={styles.bentoGrid}>
        <View style={[styles.statCard, { backgroundColor: COLORS.peachSoft }]}>
          <View style={styles.statTop}>
            <Text style={styles.statLabel}>Total Entri</Text>
            <Ionicons name="images-outline" size={15} color={COLORS.peachInk} />
          </View>
          <Text style={[styles.statVal, { color: COLORS.peachInk }]}>
            {stats.totalPhotos} Foto
          </Text>
          <Text style={styles.statHint}>Tersimpan aman di Firebase</Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: COLORS.mintSoft }]}>
          <View style={styles.statTop}>
            <Text style={styles.statLabel}>Ruang Dihemat</Text>
            <Ionicons name="trending-down" size={15} color={COLORS.mintInk} />
          </View>
          <Text style={[styles.statVal, { color: COLORS.mintInk }]}>
            {formatBytes(stats.savedBytes)}
          </Text>
          <Text style={styles.statHint}>Hemat hingga {stats.savedPercent}%</Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: COLORS.lavenderSoft }]}>
          <View style={styles.statTop}>
            <Text style={styles.statLabel}>Metadata Bersih</Text>
            <Ionicons name="eye-off-outline" size={15} color={COLORS.lavenderInk} />
          </View>
          <Text style={[styles.statVal, { color: COLORS.lavenderInk }]}>
            {stats.sanitizedCount} File
          </Text>
          <Text style={styles.statHint}>{stats.gpsLeakedCount} titik GPS bocor</Text>
        </View>

        <View style={[styles.statCard, { backgroundColor: COLORS.pinkSoft }]}>
          <View style={styles.statTop}>
            <Text style={styles.statLabel}>Status Brankas</Text>
            <Ionicons name="lock-closed-outline" size={15} color={COLORS.pinkInk} />
          </View>
          <Text style={[styles.statVal, { color: COLORS.pinkInk }]}>
            {security.hasPin ? 'Terkunci PIN' : 'Aman 100%'}
          </Text>
          <Text style={styles.statHint}>Hash SHA-256 + Salt</Text>
        </View>
      </View>

      {/* Galeri Kenangan Terkompresi */}
      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>Galeri Kenangan Terkompresi</Text>
          <Text style={styles.sectionSub}>Pratinjau hasil optimasi WebP per entri</Text>
        </View>
        <TouchableOpacity onPress={() => setShowAll((v) => !v)}>
          <Text style={styles.seeAllText}>{showAll ? 'Ringkas' : 'Lihat Semua'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.galleryList}>
        {visibleItems.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              Belum ada foto di galeri. Ketuk tombol + di bawah untuk membuat jurnal bergambar!
            </Text>
          </View>
        ) : (
          visibleItems.map((photo) => {
            const m = photo.metrics || {};
            return (
              <TouchableOpacity
                key={photo.id}
                style={styles.photoRowCard}
                onPress={() => !photo.isLocked && setSelectedPhoto(photo)}
                activeOpacity={0.82}
              >
                {photo.webpBase64 && !photo.isLocked ? (
                  <Image source={{ uri: photo.webpBase64 }} style={styles.thumb} />
                ) : (
                  <View style={[styles.thumb, styles.thumbLocked]}>
                    <Ionicons name="lock-closed" size={20} color={COLORS.amberAccent} />
                  </View>
                )}

                <View style={styles.photoInfo}>
                  <View style={styles.photoTitleLine}>
                    <Text style={styles.photoTitle} numberOfLines={1}>
                      {photo.entryTitle}
                    </Text>
                    <View
                      style={[
                        styles.formatBadge,
                        photo.isLocked ? styles.badgePrivate : styles.badgeWebp,
                      ]}
                    >
                      <Text style={styles.badgeText}>
                        {photo.isLocked ? 'Privat' : 'WebP'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.sizeCompareRow}>
                    <Text style={styles.webpSizeText}>{formatBytes(m.webpBytes)}</Text>
                    <Text style={styles.origSizeText}>
                      asli {formatBytes(m.pngBytes || m.originalBytes)}
                    </Text>
                  </View>

                  <Text style={styles.exifSafeText}>
                    {photo.isLocked
                      ? '🔒 Terkunci PIN'
                      : `✓ Bebas EXIF • PSNR ${m.psnrDb || '-'} dB`}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </View>

      {/* Info Banner */}
      <View style={styles.infoBanner}>
        <Ionicons name="bulb-outline" size={20} color={COLORS.amberAccent} />
        <View style={styles.infoTextWrap}>
          <Text style={styles.infoTitle}>Mengapa WebP Lebih Aman &amp; Ringan?</Text>
          <Text style={styles.infoBody}>
            Format WebP memangkas ukuran hingga 75%–90% sekaligus secara otomatis menghapus lokasi GPS rumah &amp; metadata sensitif lainnya saat kamu menyimpan jurnal.
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.optimizeBtn}
        onPress={handleOptimizeCache}
        disabled={optimizing}
        activeOpacity={0.85}
      >
        {optimizing ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <>
            <Ionicons name="sparkles" size={16} color="#FFFFFF" />
            <Text style={styles.optimizeBtnText}>Bersihkan Cache &amp; Optimasi Otomatis</Text>
          </>
        )}
      </TouchableOpacity>

      {/* Fullscreen Photo & EXIF Modal */}
      <Modal
        visible={!!selectedPhoto}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedPhoto(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} numberOfLines={1}>
                {selectedPhoto?.entryTitle}
              </Text>
              <TouchableOpacity onPress={() => setSelectedPhoto(null)}>
                <Ionicons name="close" size={22} color={COLORS.ink} />
              </TouchableOpacity>
            </View>

            {selectedPhoto?.webpBase64 && (
              <Image
                source={{ uri: selectedPhoto.webpBase64 }}
                style={styles.modalImage}
                resizeMode="contain"
              />
            )}

            <View style={styles.modalMetricsBox}>
              <Text style={styles.modalMetricLine}>
                Ukuran WebP: {formatBytes(selectedPhoto?.metrics?.webpBytes)} (Asli{' '}
                {formatBytes(selectedPhoto?.metrics?.pngBytes || selectedPhoto?.metrics?.originalBytes)})
              </Text>
              <Text style={styles.modalMetricLine}>
                Resolusi: {selectedPhoto?.metrics?.width} × {selectedPhoto?.metrics?.height} px • Mode{' '}
                {selectedPhoto?.metrics?.mode}
              </Text>
              <Text style={styles.modalMetricLine}>
                PSNR: {selectedPhoto?.metrics?.psnrDb} dB • SSIM: {selectedPhoto?.metrics?.ssim}
              </Text>
              <Text style={[styles.modalMetricLine, { color: COLORS.success, fontWeight: '700' }]}>
                ✓ EXIF &amp; GPS Dikosongkan (0 tag tersisa)
              </Text>
            </View>

            <TouchableOpacity
              style={styles.downloadBtn}
              onPress={() => handleDownloadPhoto(selectedPhoto)}
            >
              <Ionicons name="download-outline" size={18} color="#FFFFFF" />
              <Text style={styles.downloadBtnText}>Unduh Berkas WebP</Text>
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
  efficiencyCard: {
    marginHorizontal: 18,
    backgroundColor: COLORS.peachSoft,
    borderRadius: 24,
    padding: 18,
    marginBottom: 14,
  },
  effHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  effEyebrow: { fontSize: 10, fontWeight: '800', color: COLORS.peachInk, letterSpacing: 0.6 },
  cloudIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  effHeadline: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.ink,
    marginTop: 8,
    marginBottom: 12,
  },
  barTrack: {
    height: 8,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.75)',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 99,
    backgroundColor: COLORS.ink,
  },
  barLegend: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  legendText: { fontSize: 11, fontWeight: '700', color: COLORS.peachInk },
  effNoteRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  effNoteText: { fontSize: 11, color: COLORS.peachInk, flex: 1 },
  bentoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 18,
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    width: '48%',
    borderRadius: 22,
    padding: 15,
  },
  statTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statLabel: { fontSize: 11, fontWeight: '700', color: COLORS.inkSoft },
  statVal: { fontSize: 22, fontWeight: '900', marginTop: 8 },
  statHint: { fontSize: 11, color: COLORS.muted, marginTop: 4 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 18,
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.ink },
  sectionSub: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  seeAllText: { fontSize: 12, fontWeight: '700', color: COLORS.amberAccent },
  galleryList: { paddingHorizontal: 18, gap: 10 },
  emptyCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: { fontSize: 13, color: COLORS.muted, textAlign: 'center' },
  photoRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  thumb: { width: 58, height: 58, borderRadius: 14, backgroundColor: COLORS.cardSoft },
  thumbLocked: { alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.peachSoft },
  photoInfo: { flex: 1 },
  photoTitleLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  photoTitle: { fontSize: 14, fontWeight: '800', color: COLORS.ink, flex: 1 },
  formatBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99 },
  badgeWebp: { backgroundColor: COLORS.mintSoft },
  badgePrivate: { backgroundColor: COLORS.pinkSoft },
  badgeText: { fontSize: 10, fontWeight: '800', color: COLORS.ink },
  sizeCompareRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  webpSizeText: { fontSize: 12, fontWeight: '800', color: COLORS.ink },
  origSizeText: {
    fontSize: 11,
    color: COLORS.muted,
    textDecorationLine: 'line-through',
  },
  exifSafeText: { fontSize: 11, color: COLORS.success, fontWeight: '600', marginTop: 3 },
  infoBanner: {
    marginHorizontal: 18,
    marginTop: 16,
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 15,
    flexDirection: 'row',
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  infoTextWrap: { flex: 1 },
  infoTitle: { fontSize: 13, fontWeight: '800', color: COLORS.ink },
  infoBody: { fontSize: 12, lineHeight: 18, color: COLORS.muted, marginTop: 4 },
  optimizeBtn: {
    marginHorizontal: 18,
    marginTop: 14,
    backgroundColor: COLORS.ink,
    borderRadius: 99,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  optimizeBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(24,24,27,0.65)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: 18,
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: { fontSize: 16, fontWeight: '800', color: COLORS.ink, flex: 1, marginRight: 8 },
  modalImage: { width: '100%', height: 240, borderRadius: 16, backgroundColor: COLORS.cardSoft },
  modalMetricsBox: {
    marginTop: 12,
    backgroundColor: COLORS.bg,
    borderRadius: 16,
    padding: 12,
    gap: 4,
  },
  modalMetricLine: { fontSize: 12, color: COLORS.inkSoft },
  downloadBtn: {
    marginTop: 14,
    backgroundColor: COLORS.ink,
    borderRadius: 99,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  downloadBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
});

