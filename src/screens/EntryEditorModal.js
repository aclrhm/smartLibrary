import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Switch,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, ENTRY_THEMES } from '../theme/colors';
import { formatBytes } from '../utils/formatters';
import { api } from '../services/api';

const COLOR_OPTIONS = ['white', 'pink', 'lavender', 'peach', 'mint'];

export default function EntryEditorModal({
  visible,
  settings,
  hasPin,
  onClose,
  onSaved,
  onRequestSetupPin,
}) {
  const [title, setTitle] = useState('');
  const [tag, setTag] = useState('');
  const [color, setColor] = useState('white');
  const [pinned, setPinned] = useState(false);
  const [isLocked, setIsLocked] = useState(false);

  const [blocks, setBlocks] = useState([
    { id: 'blk_1', type: 'text', text: '' },
  ]);
  const [attachedImages, setAttachedImages] = useState([]);
  const [compressingIdx, setCompressingIdx] = useState(false);
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setTitle('');
    setTag('');
    setColor('white');
    setPinned(false);
    setIsLocked(false);
    setBlocks([{ id: `blk_${Date.now()}`, type: 'text', text: '' }]);
    setAttachedImages([]);
  };

  const addBlock = (type) => {
    const id = `blk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    if (type === 'heading' || type === 'text') {
      setBlocks((prev) => [...prev, { id, type, text: '' }]);
    } else if (type === 'checklist') {
      setBlocks((prev) => [
        ...prev,
        {
          id,
          type: 'checklist',
          items: [{ id: `chk_${Date.now()}`, text: '', checked: false }],
        },
      ]);
    }
  };

  const updateBlockText = (id, text) => {
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, text } : b)));
  };

  const addChecklistItem = (blockId) => {
    setBlocks((prev) =>
      prev.map((b) =>
        b.id === blockId
          ? {
              ...b,
              items: [
                ...(b.items || []),
                { id: `chk_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, text: '', checked: false },
              ],
            }
          : b
      )
    );
  };

  const updateChecklistItem = (blockId, itemId, patch) => {
    setBlocks((prev) =>
      prev.map((b) =>
        b.id === blockId
          ? {
              ...b,
              items: (b.items || []).map((it) => (it.id === itemId ? { ...it, ...patch } : it)),
            }
          : b
      )
    );
  };

  const removeBlock = (blockId) => {
    setBlocks((prev) => {
      const removed = prev.find((b) => b.id === blockId);
      if (removed?.type === 'image' && typeof removed.imageIndex === 'number') {
        setAttachedImages((imgs) => imgs.filter((_, idx) => idx !== removed.imageIndex));
      }
      return prev.filter((b) => b.id !== blockId);
    });
  };

  const processPickedAsset = async (asset) => {
    if (!asset?.base64) return;
    setCompressingIdx(true);
    try {
      const dataUri = `data:image/jpeg;base64,${asset.base64}`;
      // Preview immediate WebP compression & EXIF sanitization from backend
      const preview = await api.compressPreview({
        base64: dataUri,
        mode: settings.mode,
        quality: settings.quality,
        maxDimension: settings.maxDimension,
        includeComparison: true,
      });

      const nextImgIdx = attachedImages.length;
      setAttachedImages((prev) => [
        ...prev,
        {
          rawBase64: dataUri,
          webpPreview: preview.webpBase64,
          metrics: preview.metrics,
          exifAudit: preview.exifAudit,
          caption: '',
        },
      ]);

      setBlocks((prev) => [
        ...prev,
        {
          id: `blk_img_${Date.now()}`,
          type: 'image',
          imageIndex: nextImgIdx,
          caption: '',
        },
      ]);
    } catch (err) {
      Alert.alert('Gagal Kompres Gambar', err.message);
    } finally {
      setCompressingIdx(false);
    }
  };

  const handlePickImage = async (fromCamera = false) => {
    if (attachedImages.length >= 5) {
      Alert.alert('Batas Foto', 'Maksimal 5 foto per entri jurnal.');
      return;
    }
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!perm.granted) {
      Alert.alert('Izin Ditolak', 'Aplikasi memerlukan izin kamera/galeri untuk menambahkan foto.');
      return;
    }

    const res = fromCamera
      ? await ImagePicker.launchCameraAsync({ base64: true, quality: 0.9 })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          base64: true,
          quality: 0.9,
        });

    if (!res.canceled && res.assets?.[0]) {
      await processPickedAsset(res.assets[0]);
    }
  };

  const handleToggleLock = (val) => {
    if (val && !hasPin) {
      Alert.alert(
        'PIN Belum Diatur',
        'Atur PIN terlebih dahulu agar catatan rahasia Anda dapat dikunci dengan aman.',
        [
          { text: 'Batal', style: 'cancel' },
          {
            text: 'Atur PIN Sekarang',
            onPress: () => onRequestSetupPin(),
          },
        ]
      );
      return;
    }
    setIsLocked(val);
  };

  const handleSave = async () => {
    const hasContent =
      blocks.some(
        (b) =>
          ((b.type === 'text' || b.type === 'heading') && b.text?.trim()) ||
          (b.type === 'checklist' && b.items?.some((it) => it.text?.trim())) ||
          b.type === 'image'
      ) || attachedImages.length > 0;

    if (!hasContent) {
      Alert.alert('Catatan Kosong', 'Tambahkan teks, daftar, atau foto sebelum menyimpan.');
      return;
    }

    setSaving(true);
    try {
      await api.createEntry({
        title: title.trim() || 'Catatan Harian Baru',
        tag: tag.trim(),
        color,
        pinned,
        isLocked,
        blocks,
        images: attachedImages.map((img) => ({
          base64: img.rawBase64,
          caption: img.caption || '',
        })),
        compressionOptions: {
          mode: settings.mode,
          quality: settings.quality,
          maxDimension: settings.maxDimension,
        },
        clientTimestamp: new Date().toISOString(),
        timezone: 'Asia/Jakarta',
      });
      resetForm();
      await onSaved();
      onClose();
    } catch (err) {
      Alert.alert('Gagal Menyimpan Jurnal', err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.headerBtn}>
            <Ionicons name="close" size={22} color={COLORS.ink} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Editor Blok Jurnal</Text>
          <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
            {saving ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.saveBtnText}>Simpan</Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
          <TextInput
            style={styles.titleInput}
            placeholder="Judul momen hari ini..."
            placeholderTextColor={COLORS.muted}
            value={title}
            onChangeText={setTitle}
          />

          <View style={styles.metaRow}>
            <TextInput
              style={styles.tagInput}
              placeholder="Tag (mis. Analog 35mm, Kafe, Pagi hari)"
              placeholderTextColor={COLORS.muted}
              value={tag}
              onChangeText={setTag}
            />
          </View>

          {/* Card Theme & Lock Options */}
          <View style={styles.optionsCard}>
            <View style={styles.colorRow}>
              <Text style={styles.optionLabel}>Warna Kartu:</Text>
              <View style={styles.dotsRow}>
                {COLOR_OPTIONS.map((cKey) => {
                  const swatch = ENTRY_THEMES[cKey]?.bg || COLORS.card;
                  const active = color === cKey;
                  return (
                    <TouchableOpacity
                      key={cKey}
                      onPress={() => setColor(cKey)}
                      style={[
                        styles.colorDot,
                        { backgroundColor: swatch },
                        active && styles.colorDotActive,
                      ]}
                    />
                  );
                })}
              </View>
            </View>

            <View style={styles.switchRow}>
              <Text style={styles.optionLabel}>Sematkan di Bento Atas</Text>
              <Switch
                value={pinned}
                onValueChange={setPinned}
                trackColor={{ false: COLORS.border, true: COLORS.ink }}
              />
            </View>

            <View style={styles.switchRow}>
              <Text style={styles.optionLabel}>Kunci dengan PIN 🔒</Text>
              <Switch
                value={isLocked}
                onValueChange={handleToggleLock}
                trackColor={{ false: COLORS.border, true: COLORS.amberAccent }}
              />
            </View>
          </View>

          {/* Blocks */}
          <View style={styles.blocksContainer}>
            {blocks.map((blk) => {
              if (blk.type === 'heading') {
                return (
                  <View key={blk.id} style={styles.blockCard}>
                    <View style={styles.blockTop}>
                      <Text style={styles.blockTypeLabel}>JUDUL BLOK</Text>
                      <TouchableOpacity onPress={() => removeBlock(blk.id)}>
                        <Ionicons name="trash-outline" size={16} color={COLORS.muted} />
                      </TouchableOpacity>
                    </View>
                    <TextInput
                      style={styles.headingInput}
                      placeholder="Subjudul catatan..."
                      placeholderTextColor={COLORS.muted}
                      value={blk.text}
                      onChangeText={(t) => updateBlockText(blk.id, t)}
                    />
                  </View>
                );
              }

              if (blk.type === 'text') {
                return (
                  <View key={blk.id} style={styles.blockCard}>
                    <View style={styles.blockTop}>
                      <Text style={styles.blockTypeLabel}>PARAGRAF TEKS</Text>
                      <TouchableOpacity onPress={() => removeBlock(blk.id)}>
                        <Ionicons name="trash-outline" size={16} color={COLORS.muted} />
                      </TouchableOpacity>
                    </View>
                    <TextInput
                      style={styles.textInput}
                      placeholder="Tulis ceritamu di sini..."
                      placeholderTextColor={COLORS.muted}
                      multiline
                      value={blk.text}
                      onChangeText={(t) => updateBlockText(blk.id, t)}
                    />
                  </View>
                );
              }

              if (blk.type === 'checklist') {
                return (
                  <View key={blk.id} style={styles.blockCard}>
                    <View style={styles.blockTop}>
                      <Text style={styles.blockTypeLabel}>DAFTAR / CHECKLIST</Text>
                      <TouchableOpacity onPress={() => removeBlock(blk.id)}>
                        <Ionicons name="trash-outline" size={16} color={COLORS.muted} />
                      </TouchableOpacity>
                    </View>
                    {(blk.items || []).map((it) => (
                      <View key={it.id} style={styles.checkItemRow}>
                        <TouchableOpacity
                          onPress={() =>
                            updateChecklistItem(blk.id, it.id, { checked: !it.checked })
                          }
                        >
                          <Ionicons
                            name={it.checked ? 'checkbox' : 'square-outline'}
                            size={20}
                            color={it.checked ? COLORS.amberAccent : COLORS.muted}
                          />
                        </TouchableOpacity>
                        <TextInput
                          style={[
                            styles.checkInput,
                            it.checked && { textDecorationLine: 'line-through', color: COLORS.muted },
                          ]}
                          placeholder="Item agenda..."
                          placeholderTextColor={COLORS.muted}
                          value={it.text}
                          onChangeText={(t) => updateChecklistItem(blk.id, it.id, { text: t })}
                        />
                      </View>
                    ))}
                    <TouchableOpacity
                      style={styles.addItemBtn}
                      onPress={() => addChecklistItem(blk.id)}
                    >
                      <Ionicons name="add" size={15} color={COLORS.amberAccent} />
                      <Text style={styles.addItemText}>Tambah Item</Text>
                    </TouchableOpacity>
                  </View>
                );
              }

              if (blk.type === 'image') {
                const imgObj = attachedImages[blk.imageIndex];
                if (!imgObj) return null;
                const m = imgObj.metrics;
                return (
                  <View key={blk.id} style={styles.blockCard}>
                    <View style={styles.blockTop}>
                      <Text style={styles.blockTypeLabel}>
                        FOTO WEBP OTOMATIS ({formatBytes(m.webpBytes)})
                      </Text>
                      <TouchableOpacity onPress={() => removeBlock(blk.id)}>
                        <Ionicons name="trash-outline" size={16} color={COLORS.muted} />
                      </TouchableOpacity>
                    </View>
                    <Image source={{ uri: imgObj.webpPreview }} style={styles.previewImg} />
                    <View style={styles.compressionPill}>
                      <Ionicons name="shield-checkmark" size={14} color={COLORS.success} />
                      <Text style={styles.compressionPillText}>
                        Hemat {m.compressionRatioPercent}% ({formatBytes(m.pngBytes)} →{' '}
                        {formatBytes(m.webpBytes)}) • EXIF/GPS Dibersihkan
                      </Text>
                    </View>
                  </View>
                );
              }
              return null;
            })}

            {compressingIdx && (
              <View style={styles.compressingBox}>
                <ActivityIndicator color={COLORS.ink} />
                <Text style={styles.compressingText}>
                  Mengompres foto ke WebP &amp; menghapus metadata EXIF/GPS...
                </Text>
              </View>
            )}
          </View>

          {/* Add Block Toolbar */}
          <Text style={styles.toolbarTitle}>Tambah Blok Konten:</Text>
          <View style={styles.toolbar}>
            <TouchableOpacity style={styles.toolBtn} onPress={() => addBlock('heading')}>
              <Ionicons name="text" size={16} color={COLORS.ink} />
              <Text style={styles.toolText}>Judul</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.toolBtn} onPress={() => addBlock('text')}>
              <Ionicons name="document-text-outline" size={16} color={COLORS.ink} />
              <Text style={styles.toolText}>Teks</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.toolBtn} onPress={() => addBlock('checklist')}>
              <Ionicons name="checkbox-outline" size={16} color={COLORS.ink} />
              <Text style={styles.toolText}>Daftar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.toolBtn} onPress={() => handlePickImage(false)}>
              <Ionicons name="image-outline" size={16} color={COLORS.amberAccent} />
              <Text style={styles.toolText}>Galeri</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.toolBtn} onPress={() => handlePickImage(true)}>
              <Ionicons name="camera-outline" size={16} color={COLORS.amberAccent} />
              <Text style={styles.toolText}>Kamera</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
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
  headerBtn: { padding: 4 },
  headerTitle: { fontSize: 16, fontWeight: '800', color: COLORS.ink },
  saveBtn: {
    backgroundColor: COLORS.ink,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 99,
  },
  saveBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  scroll: { flex: 1 },
  scrollContent: { padding: 18, paddingBottom: 48, maxWidth: 520, width: '100%', alignSelf: 'center' },
  titleInput: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.ink,
    marginBottom: 10,
  },
  metaRow: { marginBottom: 14 },
  tagInput: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.ink,
  },
  optionsCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
    marginBottom: 16,
  },
  colorRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  optionLabel: { fontSize: 13, fontWeight: '700', color: COLORS.inkSoft },
  dotsRow: { flexDirection: 'row', gap: 8 },
  colorDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  colorDotActive: { borderWidth: 2.5, borderColor: COLORS.ink },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  blocksContainer: { gap: 12, marginBottom: 18 },
  blockCard: {
    backgroundColor: COLORS.card,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  blockTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  blockTypeLabel: { fontSize: 10, fontWeight: '800', color: COLORS.muted, letterSpacing: 0.5 },
  headingInput: { fontSize: 18, fontWeight: '800', color: COLORS.ink },
  textInput: { fontSize: 14, lineHeight: 20, color: COLORS.ink, minHeight: 70, textAlignVertical: 'top' },
  checkItemRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  checkInput: { flex: 1, fontSize: 14, color: COLORS.ink, paddingVertical: 4 },
  addItemBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  addItemText: { fontSize: 12, fontWeight: '700', color: COLORS.amberAccent },
  previewImg: { width: '100%', height: 190, borderRadius: 14, backgroundColor: COLORS.cardSoft },
  compressionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.mintSoft,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 12,
    marginTop: 10,
  },
  compressionPillText: { fontSize: 11, fontWeight: '700', color: COLORS.mintInk, flex: 1 },
  compressingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    backgroundColor: COLORS.peachSoft,
    borderRadius: 16,
  },
  compressingText: { fontSize: 12, fontWeight: '700', color: COLORS.peachInk, flex: 1 },
  toolbarTitle: { fontSize: 12, fontWeight: '700', color: COLORS.muted, marginBottom: 8 },
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  toolBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 99,
  },
  toolText: { fontSize: 12, fontWeight: '700', color: COLORS.ink },
});

