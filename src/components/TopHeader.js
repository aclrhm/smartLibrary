import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/colors';

export default function TopHeader({
  title,
  leftIcon = 'sparkles',
  onLeftPress,
  onSearchPress,
  onProfilePress,
  isLocked = false,
}) {
  return (
    <View style={styles.header}>
      <TouchableOpacity style={styles.leftGroup} onPress={onLeftPress} activeOpacity={0.75}>
        <View style={styles.badgeIcon}>
          <Ionicons name={leftIcon} size={16} color={COLORS.amberAccent} />
        </View>
        <Text style={styles.title}>{title}</Text>
      </TouchableOpacity>

      <View style={styles.rightGroup}>
        {onSearchPress && (
          <TouchableOpacity style={styles.iconBtn} onPress={onSearchPress} activeOpacity={0.75}>
            <Ionicons name="search" size={18} color={COLORS.ink} />
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.avatarBtn} onPress={onProfilePress} activeOpacity={0.75}>
          <Ionicons name={isLocked ? 'lock-closed' : 'person'} size={16} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 12,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badgeIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.peachSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.ink,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

