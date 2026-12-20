import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/colors';
import RobotMascot from '../components/RobotMascot';

export default function OnboardingScreen({ onStart }) {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topGlow} />
      <View style={styles.container}>
        <View style={styles.headerBlock}>
          <Text style={styles.heroTitle}>
            Don&apos;t stress,{'\n'}I already{'\n'}saved it for{'\n'}you 📝
          </Text>
          <Text style={styles.heroSubtitle}>
            Your thoughts, moments, and cozy reminders — all safe and tucked in with automatic WebP compression.
          </Text>
        </View>

        <View style={styles.mascotWrap}>
          <RobotMascot size={220} />
        </View>

        <View style={styles.footerRow}>
          <TouchableOpacity style={styles.startBtn} onPress={onStart} activeOpacity={0.85}>
            <Text style={styles.startBtnText}>Let&apos;s Start</Text>
            <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
          </TouchableOpacity>

          <View style={styles.privateBadge}>
            <Ionicons name="shield-checkmark" size={15} color={COLORS.amberAccent} />
            <Text style={styles.privateText}>100% Private</Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  topGlow: {
    position: 'absolute',
    top: -60,
    left: -40,
    right: -40,
    height: 360,
    borderBottomLeftRadius: 180,
    borderBottomRightRadius: 180,
    backgroundColor: COLORS.peachSoft,
    opacity: 0.65,
  },
  container: {
    flex: 1,
    paddingHorizontal: 26,
    paddingTop: 28,
    paddingBottom: 28,
    justifyContent: 'space-between',
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  headerBlock: {
    marginTop: 12,
  },
  heroTitle: {
    fontSize: 38,
    lineHeight: 44,
    fontWeight: '900',
    color: COLORS.ink,
    letterSpacing: -0.8,
  },
  heroSubtitle: {
    marginTop: 14,
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.inkSoft,
  },
  mascotWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  startBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.ink,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 99,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4,
  },
  startBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  privateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 99,
  },
  privateText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSoft,
  },
});

