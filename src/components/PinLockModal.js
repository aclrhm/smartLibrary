import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/colors';

export default function PinLockModal({
  visible,
  mode = 'unlock', // 'unlock' | 'setup'
  hasExistingPin = false,
  title,
  subtitle,
  onClose,
  onSubmit,
}) {
  const [currentPin, setCurrentPin] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setCurrentPin('');
    setPin('');
    setConfirmPin('');
    setError('');
  };

  const handleConfirm = async () => {
    setError('');
    if (mode === 'setup') {
      if (pin.trim().length < 4) {
        setError('PIN/Kata sandi minimal 4 karakter.');
        return;
      }
      if (pin !== confirmPin) {
        setError('Konfirmasi PIN tidak cocok.');
        return;
      }
    } else if (!pin.trim()) {
      setError('Masukkan PIN atau kata sandi Anda.');
      return;
    }

    setBusy(true);
    try {
      await onSubmit({ currentPin: currentPin.trim(), pin: pin.trim() });
      reset();
    } catch (err) {
      setError(err.message || 'PIN tidak valid');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <Ionicons name="lock-closed" size={22} color={COLORS.peachInk} />
          </View>
          <Text style={styles.title}>
            {title || (mode === 'setup' ? 'Atur Kunci PIN / Sandi' : 'Brankas Jurnal Terkunci')}
          </Text>
          <Text style={styles.subtitle}>
            {subtitle ||
              (mode === 'setup'
                ? 'Diamankan dengan hashing SHA-256 + 16B Salt di Firebase.'
                : 'Masukkan PIN atau kata sandi untuk membuka catatan rahasia.')}
          </Text>

          {mode === 'setup' && hasExistingPin && (
            <TextInput
              style={styles.input}
              placeholder="PIN Saat Ini"
              placeholderTextColor={COLORS.muted}
              secureTextEntry
              value={currentPin}
              onChangeText={setCurrentPin}
            />
          )}

          <TextInput
            style={styles.input}
            placeholder={mode === 'setup' ? 'PIN / Sandi Baru (min 4 karakter)' : 'Masukkan PIN / Sandi'}
            placeholderTextColor={COLORS.muted}
            secureTextEntry
            value={pin}
            onChangeText={setPin}
            autoFocus
          />

          {mode === 'setup' && (
            <TextInput
              style={styles.input}
              placeholder="Ulangi PIN / Sandi Baru"
              placeholderTextColor={COLORS.muted}
              secureTextEntry
              value={confirmPin}
              onChangeText={setConfirmPin}
            />
          )}

          {!!error && <Text style={styles.errorText}>{error}</Text>}

          <View style={styles.actions}>
            {onClose && (
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => {
                  reset();
                  onClose();
                }}
              >
                <Text style={styles.cancelText}>Batal</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.submitBtn} onPress={handleConfirm} disabled={busy}>
              {busy ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.submitText}>{mode === 'setup' ? 'Simpan PIN' : 'Buka Kunci'}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(24,24,27,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.peachSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.ink,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.muted,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 16,
    lineHeight: 18,
  },
  input: {
    width: '100%',
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.ink,
    marginBottom: 10,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 10,
    alignSelf: 'flex-start',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 6,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 99,
    backgroundColor: COLORS.cardSoft,
    alignItems: 'center',
  },
  cancelText: {
    color: COLORS.ink,
    fontWeight: '700',
    fontSize: 14,
  },
  submitBtn: {
    flex: 1.4,
    paddingVertical: 12,
    borderRadius: 99,
    backgroundColor: COLORS.ink,
    alignItems: 'center',
  },
  submitText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});

