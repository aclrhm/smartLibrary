import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/colors';
import { formatBytes, formatShortDate } from '../utils/formatters';
import { api } from '../services/api';
import { downloadBase64File } from '../utils/exportHelper';

export default function EntryDetailModal({
  visible,
  entrySummary,
  unlockedPin,
  onClose,
  onChanged,
}) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible || !entrySummary?.id) {
      setDetail(null);
      return;
    }
    let mounted = true;
    setLoading(true);
    api
      .fetchEntryDetail(entrySummary.id, unlockedPin)
      .then((d) => {
        if (mounted) setDetail(d);
      })
      .catch((err) => {
        if (mounted) Alert.alert('Gagal Membuka Jurnal', err.message);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [visible, entrySummary?.id, unlockedPin]);

  const handleToggleChecklist = async (blockId, itemId) => {
    if (!detail) return;
    const nextBlocks = (detail.blocks || []).map((b) => {
      if (b.id !== blockId) return b;
      return {
        ...b,
        items: (b.items || []).map((it) =>
          it.id === itemId ? { ...it, checked: !it.checked } : it
        ),
      };
    });
    setDetail({ ...detail, blocks: nextBlocks });
    try {
      await api.updateEntry(detail.id, { blocks: nextBlocks }, unlockedPin);
      onChanged();
    } catch (err) {
      Alert.alert('Gagal Memperbarui', err.message);
    }
  };

  const handleDelete = () => {
    if (!detail) return;
    Alert.alert('Hapus Jurnal', 'Yakin ingin menghapus catatan dan foto WebP ini?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.deleteEntry(detail.id, unlockedPin);
            await onChanged();
            onClose();
          } catch (err) {
            Alert.alert('Gagal Menghapus', err.message);
          }
        },
      },
    ]);
  };

  const handleDownloadMedia = async (mediaItem) => {
    try {
      await downloadBase64File(
        mediaItem.webpBase64,
        `smartdiary-${mediaItem.id.slice(0, 6)}.webp`,
        'image/webp'
      );
    } catch (err) {
      Alert.alert('Gagal Unduh', err.message);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.iconBtn}>
            <Ionicons name="arrow-back" size={22} color={COLORS.ink} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Detail Jurnal</Text>
          <TouchableOpacity onPress={handleDelete} style={styles.iconBtn}>
            <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
          </TouchableOpacity>
        </View>

        {loading || !detail ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={COLORS.ink} />
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.content}>
            <View style={styles.metaLine}>
              <Text style={styles.dateText}>{formatShortDate(detail.createdAt)}</Text>
              {!!detail.tag && (
                <View style={styles.tagPill}>
                  <Text style={styles.tagText}>{detail.tag}</Text>
                </View>
              )}
              {detail.isLocked && (
                <View style={[styles.tagPill, { backgroundColor: COLORS.peachSoft }]}>
                  <Text style={[styles.tagText, { color: COLORS.peachInk }]}>🔒 Terkunci PIN</Text>
                </View>
              )}
            </View>

            <Text style={styles.title}>{detail.title}</Text>

            <View style={styles.blocksWrap}>
              {(detail.blocks || []).map((blk) => {
                if (blk.type === 'heading') {
                  return (
                    <Text key={blk.id} style={styles.blockHeading}>
                      {blk.text}
                    </Text>
                  );
                }
                if (blk.type === 'text') {
                  return (
                    <Text key={blk.id} style={styles.blockText}>
                      {blk.text}
                    </Text>
                  );
                }
                if (blk.type === 'checklist') {
                  return (
                    <View key={blk.id} style={styles.checklistBox}>
                      {(blk.items || []).map((it) => (
                        <TouchableOpacity
                          key={it.id}
                          style={styles.checkRow}
                          onPress={() => handleToggleChecklist(blk.id, it.id)}
                        >
                          <Ionicons
                            name={it.checked ? 'checkbox' : 'square-outline'}
                            size={20}
                            color={it.checked ? COLORS.amberAccent : COLORS.muted}
                          />
                          <Text
                            style={[
                              styles.checkText,
                              it.checked && { textDecorationLine: 'line-through', color: COLORS.muted },
                            ]}
                          >
                            {it.text}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  );
                }
                if (blk.type === 'image') {
                  const mediaItem =
                    (detail.media || []).find((m) => m.id === blk.mediaId) ||
                    (detail.media || [])[blk.imageIndex || 0];
                  if (!mediaItem) return null;
                  const m = mediaItem.metrics || {};
                  return (
                    <View key={blk.id} style={styles.mediaCard}>
                      <Image
                        source={{ uri: mediaItem.webpBase64 }}
                        style={styles.mediaImg}
                        resizeMode="cover"
                      />
                      <View style={styles.mediaFooter}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.mediaTitle}>
                            WebP {formatBytes(m.webpBytes)} • Hemat {m.compressionRatioPercent}%
                          </Text>
                          <Text style={styles.mediaSub}>
                            PSNR {m.psnrDb} dB • SSIM {m.ssim} • ✓ Bebas EXIF/GPS
                          </Text>
                        </View>
                        <TouchableOpacity
                          style={styles.dlBtn}
                          onPress={() => handleDownloadMedia(mediaItem)}
                        >
                          <Ionicons name="download-outline" size={16} color="#FFFFFF" />
                          <Text style={styles.dlBtnText}>WebP</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                }
                return null;
              })}
            </View>
          </ScrollView>
        )}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  iconBtn: { padding: 4 },
  headerTitle: { fontSize: 16, fontWeight: '800', color: COLORS.ink },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 20, maxWidth: 520, width: '100%', alignSelf: 'center', paddingBottom: 40 },
  metaLine: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' },
  dateText: { fontSize: 12, fontWeight: '600', color: COLORS.muted },
  tagPill: { backgroundColor: COLORS.cardSoft, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 },
  tagText: { fontSize: 11, fontWeight: '700', color: COLORS.inkSoft },
  title: { fontSize: 26, fontWeight: '900', color: COLORS.ink, marginBottom: 18 },
  blocksWrap: { gap: 14 },
  blockHeading: { fontSize: 19, fontWeight: '800', color: COLORS.ink, marginTop: 4 },
  blockText: { fontSize: 15, lineHeight: 23, color: COLORS.inkSoft },
  checklistBox: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkText: { fontSize: 14, color: COLORS.ink, flex: 1 },
  mediaCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  mediaImg: { width: '100%', height: 220, backgroundColor: COLORS.cardSoft },
  mediaFooter: {
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  mediaTitle: { fontSize: 12, fontWeight: '800', color: COLORS.ink },
  mediaSub: { fontSize: 11, color: COLORS.success, marginTop: 2, fontWeight: '600' },
  dlBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.ink,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 99,
  },
  dlBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
});

