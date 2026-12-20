export function formatBytes(bytes) {
  const num = Number(bytes) || 0;
  if (num < 1024) return `${num} B`;
  const kb = num / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(2)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

export function formatRelativeTime(isoString) {
  if (!isoString) return 'Baru saja';
  const diffMs = Date.now() - new Date(isoString).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 1) return 'Baru saja';
  if (mins < 60) return `Diperbarui ${mins} menit lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  return `${days} hari lalu`;
}

export function formatShortDate(isoString) {
  if (!isoString) return 'Hari ini';
  try {
    return new Date(isoString).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return 'Hari ini';
  }
}

export function getChecklistProgress(blocks = []) {
  let total = 0;
  let done = 0;
  for (const b of blocks) {
    if (b?.type === 'checklist' && Array.isArray(b.items)) {
      total += b.items.length;
      done += b.items.filter((i) => i.checked).length;
    }
  }
  return { total, done };
}

export function getEntrySnippet(blocks = []) {
  for (const b of blocks) {
    if ((b?.type === 'text' || b?.type === 'heading') && b.text) {
      return b.text;
    }
    if (b?.type === 'checklist' && Array.isArray(b.items) && b.items.length) {
      return b.items.map((i) => i.text).join(', ');
    }
  }
  return 'Catatan bergambar WebP tersimpan aman.';
}

