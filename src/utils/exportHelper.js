import { Platform, Alert } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

function base64ToUint8Array(base64) {
  const clean = base64.replace(/^data:[^;]+;base64,/, '');
  const binary = globalThis.atob ? globalThis.atob(clean) : '';
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function downloadBase64File(base64Data, filename, mimeType = 'image/webp') {
  const cleanBase64 = base64Data.replace(/^data:[^;]+;base64,/, '');

  if (Platform.OS === 'web') {
    const bytes = base64ToUint8Array(cleanBase64);
    const blob = new Blob([bytes], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  }

  const fileUri = `${FileSystem.cacheDirectory}${filename}`;
  await FileSystem.writeAsStringAsync(fileUri, cleanBase64, {
    encoding: FileSystem.EncodingType.Base64,
  });
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(fileUri, { mimeType, dialogTitle: `Simpan ${filename}` });
    return true;
  }
  Alert.alert('Berhasil Disimpan', `Berkas tersimpan di: ${fileUri}`);
  return true;
}

