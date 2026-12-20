import React, { useState, useRef } from 'react';
import { View, Text, Image, PanResponder, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/colors';
import { formatBytes } from '../utils/formatters';

export default function BeforeAfterSlider({
  originalUri,
  webpUri,
  originalBytes,
  webpBytes,
  loading = false,
}) {
  const [ratio, setRatio] = useState(0.5);
  const [boxWidth, setBoxWidth] = useState(320);
  const ratioRef = useRef(0.5);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        const x = evt.nativeEvent.locationX;
        const next = Math.max(0.05, Math.min(0.95, x / (boxWidth || 320)));
        ratioRef.current = next;
        setRatio(next);
      },
      onPanResponderMove: (evt) => {
        const x = evt.nativeEvent.locationX;
        const next = Math.max(0.05, Math.min(0.95, x / (boxWidth || 320)));
        ratioRef.current = next;
        setRatio(next);
      },
    })
  ).current;

  const dividerLeft = Math.round(boxWidth * ratio);

  return (
    <View
      style={styles.frame}
      onLayout={(e) => setBoxWidth(e.nativeEvent.layout.width)}
      {...panResponder.panHandlers}
    >
      {loading || !webpUri ? (
        <View style={styles.placeholder}>
          <ActivityIndicator color={COLORS.ink} />
          <Text style={styles.placeholderText}>Memproses perbandingan WebP...</Text>
        </View>
      ) : (
        <>
          {/* Right / Base layer: Compressed WebP */}
          <Image source={{ uri: webpUri }} style={[styles.fullImg, { width: boxWidth }]} resizeMode="cover" />

          {/* Left / Clipped layer: Original Reference */}
          <View style={[styles.clipLeft, { width: dividerLeft }]}>
            <Image
              source={{ uri: originalUri || webpUri }}
              style={[styles.fullImg, { width: boxWidth }]}
              resizeMode="cover"
            />
          </View>

          {/* Top badges */}
          <View style={styles.leftBadge}>
            <Text style={styles.leftBadgeText}>Asli (PNG) {formatBytes(originalBytes)}</Text>
          </View>
          <View style={styles.rightBadge}>
            <Text style={styles.rightBadgeText}>WebP {formatBytes(webpBytes)}</Text>
          </View>

          {/* Center vertical divider & handle */}
          <View style={[styles.dividerLine, { left: dividerLeft - 1 }]}>
            <View style={styles.handleCircle}>
              <Ionicons name="swap-horizontal" size={14} color={COLORS.ink} />
            </View>
          </View>

          <View style={styles.bottomHint}>
            <Text style={styles.bottomHintText}>Geser untuk periksa detail piksel</Text>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    height: 196,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: COLORS.cardSoft,
    position: 'relative',
    userSelect: 'none',
  },
  fullImg: {
    height: 196,
  },
  clipLeft: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  placeholderText: {
    fontSize: 12,
    color: COLORS.muted,
  },
  leftBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(24,24,27,0.78)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 99,
  },
  leftBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  rightBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 99,
  },
  rightBadgeText: {
    color: COLORS.ink,
    fontSize: 10,
    fontWeight: '700',
  },
  dividerLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  handleCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  bottomHint: {
    position: 'absolute',
    bottom: 10,
    alignSelf: 'center',
    backgroundColor: 'rgba(24,24,27,0.72)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 99,
  },
  bottomHintText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },
});

