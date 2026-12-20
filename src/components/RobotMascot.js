import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Rect, Circle, Path, G, Line } from 'react-native-svg';
import { COLORS } from '../theme/colors';

export default function RobotMascot({ size = 210 }) {
  return (
    <View style={styles.container}>
      <View style={styles.speechBubble}>
        <Text style={styles.speechText}>👋 Hey there! Ready?</Text>
      </View>
      <Svg width={size} height={size * 1.1} viewBox="0 0 220 240">
        {/* Soft Shadow */}
        <Circle cx="110" cy="224" rx="52" ry="8" fill="#E6DDD0" />
        {/* Legs */}
        <Rect x="78" y="182" width="22" height="34" rx="10" fill="#F29F67" stroke="#221F1C" strokeWidth="3.5" />
        <Rect x="120" y="182" width="22" height="34" rx="10" fill="#F29F67" stroke="#221F1C" strokeWidth="3.5" />
        <Rect x="73" y="206" width="32" height="14" rx="7" fill="#3B3530" />
        <Rect x="115" y="206" width="32" height="14" rx="7" fill="#3B3530" />
        {/* Waving Left Arm */}
        <G transform="rotate(-24 54 135)">
          <Rect x="32" y="96" width="20" height="50" rx="10" fill="#F6B98E" stroke="#221F1C" strokeWidth="3.5" />
          <Circle cx="42" cy="90" r="13" fill="#F9D5A7" stroke="#221F1C" strokeWidth="3.5" />
        </G>
        {/* Right Arm */}
        <G transform="rotate(14 168 145)">
          <Rect x="158" y="128" width="20" height="46" rx="10" fill="#F6B98E" stroke="#221F1C" strokeWidth="3.5" />
          <Circle cx="168" cy="176" r="12" fill="#F9D5A7" stroke="#221F1C" strokeWidth="3.5" />
        </G>
        {/* Torso */}
        <Rect x="62" y="114" width="96" height="76" rx="22" fill="#F29F67" stroke="#221F1C" strokeWidth="3.5" />
        <Rect x="78" y="130" width="64" height="40" rx="10" fill="#FFF7EE" stroke="#221F1C" strokeWidth="3" />
        {/* Notebook Heart / Check Accent on Chest */}
        <Line x1="90" y1="144" x2="130" y2="144" stroke="#E07A2E" strokeWidth="4" strokeLinecap="round" />
        <Line x1="90" y1="156" x2="118" y2="156" stroke="#CFC3EA" strokeWidth="4" strokeLinecap="round" />
        {/* Antenna */}
        <Line x1="110" y1="38" x2="110" y2="20" stroke="#221F1C" strokeWidth="3.5" strokeLinecap="round" />
        <Circle cx="110" cy="16" r="8" fill="#F2BFC5" stroke="#221F1C" strokeWidth="3" />
        {/* Ears */}
        <Rect x="44" y="64" width="14" height="28" rx="7" fill="#F7D5A3" stroke="#221F1C" strokeWidth="3.5" />
        <Rect x="162" y="64" width="14" height="28" rx="7" fill="#F7D5A3" stroke="#221F1C" strokeWidth="3.5" />
        {/* Head */}
        <Rect x="54" y="38" width="112" height="78" rx="26" fill="#F6B98E" stroke="#221F1C" strokeWidth="3.5" />
        {/* Visor Screen */}
        <Rect x="68" y="52" width="84" height="48" rx="16" fill="#23201E" />
        {/* Eyes & Smile */}
        <Circle cx="92" cy="73" r="6" fill="#FCEBD1" />
        <Circle cx="128" cy="73" r="6" fill="#FCEBD1" />
        <Path d="M98 86 Q110 95 122 86" stroke="#F7D5A3" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  speechBubble: {
    backgroundColor: COLORS.card,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
    alignSelf: 'flex-end',
    marginRight: 16,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  speechText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.ink,
  },
});

