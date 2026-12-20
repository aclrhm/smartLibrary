import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, ENTRY_THEMES } from '../theme/colors';
import TopHeader from '../components/TopHeader';
import {
  formatBytes,
  formatRelativeTime,
  getChecklistProgress,
  getEntrySnippet,
} from '../utils/formatters';

export default function NotesStreamScreen({
  entries,
  loading,
  unlockedPin,
  hasPin,
  onRefresh,
  onOpenEntry,
  onOpenProfileLock,
  onGoToGallery,
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllNotes, setShowAllNotes] = useState(false);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (e) =>
        (e.title || '').toLowerCase().includes(q) ||
        (e.tag || '').toLowerCase().includes(q) ||
        getEntrySnippet(e.blocks).toLowerCase().includes(q)
    );
  }, [entries, searchQuery]);

  const highlightCards = useMemo(() => {
    const pinned = filteredEntries.filter((e) => e.pinned || e.color !== 'white');
    return (pinned.length >= 2 ? pinned : filteredEntries).slice(0, 4);
  }, [filteredEntries]);

  const highlightIds = new Set(highlightCards.map((c) => c.id));
  const streamNotes = useMemo(() => {
    const rest = filteredEntries.filter((e) => !highlightIds.has(e.id));
    const list = rest.length > 0 ? rest : filteredEntries;
    return showAllNotes ? list : list.slice(0, 6);
  }, [filteredEntries, highlightCards, showAllNotes]);

  const defaultColors = ['pink', 'lavender', 'peach', 'mint'];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={onRefresh} />}
      showsVerticalScrollIndicator={false}
    >
      <TopHeader
        title="Notes Stream"
        leftIcon="grid-outline"
        onLeftPress={() => setSearchOpen((v) => !v)}
        onSearchPress={() => setSearchOpen((v) => !v)}
        onProfilePress={onOpenProfileLock}
        isLocked={hasPin && !unlockedPin}
      />

      {searchOpen && (
        <View style={styles.searchBox}>
          <Ionicons name="search" size={16} color={COLORS.muted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Cari catatan, tag, atau agenda..."
            placeholderTextColor={COLORS.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {!!searchQuery && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.muted} />
            </TouchableOpacity>
          )}
        </View>
      )}

      <View style={styles.heroSection}>
        <Text style={styles.heroHeadline}>
          Jujur aja...{'\n'}kamu pasti{'\n'}gampang lupa. Biar{'\n'}kami yang simpan 😎
        </Text>
        <View style={styles.statusRow}>
          <View style={styles.statusDot} />
          <Text style={styles.statusText}>
            {entries.length} memori hangat baru saja dicadangkan aman
          </Text>
        </View>
      </View>

      {/* 2x2 Bento Pastel Cards */}
      <View style={styles.bentoGrid}>
        {highlightCards.map((item, idx) => {
          const colorKey =
            item.color && item.color !== 'white'
              ? item.color
              : defaultColors[idx % defaultColors.length];
          const theme = ENTRY_THEMES[colorKey] || ENTRY_THEMES.peach;
          const webpBytes = item.firstMediaMetrics?.webpBytes;
          const subtitle = item.isLocked
            ? 'Terkunci PIN 🔒'
            : webpBytes
            ? `${formatBytes(webpBytes)} (hemat)`
            : item.tag || 'Tersimpan WebP';

          return (
            <TouchableOpacity
              key={item.id}
              style={[styles.bentoCard, { backgroundColor: theme.bg }]}
              onPress={() => onOpenEntry(item)}
              activeOpacity={0.82}
            >
              <Text style={[styles.bentoTitle, { color: theme.text }]} numberOfLines={3}>
                {item.title}
              </Text>

              <View style={styles.bentoFooter}>
                <Text style={[styles.bentoSub, { color: theme.text }]} numberOfLines={1}>
                  {subtitle}
                </Text>
                <View style={styles.arrowCircle}>
                  <Ionicons name="arrow-up" size={14} color={COLORS.ink} style={styles.diagIcon} />
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Catatan Hari Ini */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Catatan Hari Ini</Text>
        <TouchableOpacity onPress={() => setShowAllNotes((v) => !v)}>
          <Text style={styles.seeAllText}>{showAllNotes ? 'Ringkas' : 'Lihat Semua'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.notesList}>
        {streamNotes.map((entry) => {
          const progress = getChecklistProgress(entry.blocks);
          const snippet = entry.isLocked && !unlockedPin
            ? 'Catatan rahasia ini dilindungi kunci PIN SHA-256. Ketuk untuk membuka.'
            : getEntrySnippet(entry.blocks);

          return (
            <TouchableOpacity
              key={entry.id}
              style={styles.noteCard}
              onPress={() => onOpenEntry(entry)}
              activeOpacity={0.82}
            >
              <View style={styles.noteTopRow}>
                <View style={styles.noteTitleRow}>
                  <Text style={styles.noteTitle} numberOfLines={1}>
                    {entry.title}
                  </Text>
                  {entry.isLocked ? (
                    <Ionicons name="lock-closed" size={15} color={COLORS.amberAccent} />
                  ) : (
                    <Ionicons name="checkmark-circle" size={16} color={COLORS.amberAccent} />
                  )}
                </View>
                <View style={styles.bookmarkPill}>
                  <Ionicons
                    name={progress.total > 0 ? 'options-outline' : 'bookmark-outline'}
                    size={15}
                    color={COLORS.muted}
                  />
                </View>
              </View>

              <Text style={styles.noteSnippet} numberOfLines={2}>
                {snippet}
              </Text>

              {progress.total > 0 ? (
                <View style={styles.progressRow}>
                  <Text style={styles.progressLabel}>
                    {progress.done} dari {progress.total} item selesai
                  </Text>
                  <View style={styles.progressTrack}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${Math.round((progress.done / progress.total) * 100)}%` },
                      ]}
                    />
                  </View>
                </View>
              ) : (
                <View style={styles.noteMetaRow}>
                  <Text style={styles.noteMetaText}>{formatRelativeTime(entry.createdAt)}</Text>
                  <Text style={styles.noteMetaTag}>
                    {entry.tag ? `📷 ${entry.tag}` : '📄 Blok Jurnal'}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Cozy Summary Banner */}
      <View style={styles.cozyBanner}>
        <View style={styles.cozyEmoji}>
          <Ionicons name="happy-outline" size={22} color={COLORS.amberAccent} />
        </View>
        <View style={styles.cozyTextWrap}>
          <Text style={styles.cozyTitle}>Santai sejenak yuk!</Text>
          <Text style={styles.cozySub}>Semua agenda penting hari ini tersimpan rapi.</Text>
        </View>
        <TouchableOpacity style={styles.recapBtn} onPress={onGoToGallery} activeOpacity={0.85}>
          <Text style={styles.recapBtnText}>Lihat Rekap</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  content: {
    paddingBottom: 110,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginHorizontal: 18,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: COLORS.ink,
  },
  heroSection: {
    paddingHorizontal: 18,
    marginBottom: 16,
  },
  heroHeadline: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
    color: COLORS.ink,
    letterSpacing: -0.6,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.amberAccent,
  },
  statusText: {
    fontSize: 12,
    color: COLORS.muted,
    fontWeight: '600',
  },
  bentoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 18,
    gap: 12,
    marginBottom: 20,
  },
  bentoCard: {
    width: '48%',
    minHeight: 134,
    borderRadius: 24,
    padding: 16,
    justifyContent: 'space-between',
  },
  bentoTitle: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '800',
  },
  bentoFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    gap: 6,
  },
  bentoSub: {
    fontSize: 11,
    fontWeight: '700',
    opacity: 0.85,
    flex: 1,
  },
  arrowCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  diagIcon: {
    transform: [{ rotate: '45deg' }],
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.ink,
  },
  seeAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.amberAccent,
  },
  notesList: {
    paddingHorizontal: 18,
    gap: 12,
  },
  noteCard: {
    backgroundColor: COLORS.card,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  noteTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  noteTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    marginRight: 8,
  },
  noteTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.ink,
    flexShrink: 1,
  },
  bookmarkPill: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.cardSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteSnippet: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.muted,
    marginBottom: 12,
  },
  noteMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  noteMetaText: {
    fontSize: 11,
    color: COLORS.muted,
  },
  noteMetaTag: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkSoft,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  progressLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.muted,
  },
  progressTrack: {
    width: 72,
    height: 5,
    borderRadius: 99,
    backgroundColor: COLORS.cardSoft,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.amberAccent,
    borderRadius: 99,
  },
  cozyBanner: {
    marginHorizontal: 18,
    marginTop: 16,
    backgroundColor: COLORS.cardSoft,
    borderRadius: 22,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cozyEmoji: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.peachSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cozyTextWrap: {
    flex: 1,
  },
  cozyTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.ink,
  },
  cozySub: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 2,
  },
  recapBtn: {
    backgroundColor: COLORS.ink,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 99,
  },
  recapBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
});

