import type { DeviceState } from '../types/device';

export interface DeviceAlbumStatus {
  icon: string;
  label: string;
  canSend: boolean;
}

/** Cómo está un álbum respecto del dispositivo, y si se puede pasar. */
export function deviceAlbumStatus(state: DeviceState | null, albumId: string): DeviceAlbumStatus {
  const connected = state?.connected ?? false;
  const transfer = state?.transfers.find((t) => t.albumId === albumId);

  if (transfer?.state === 'waiting') {
    return { icon: 'schedule', label: 'En espera', canSend: false };
  }
  if (transfer?.state === 'sending') {
    const label = `Pasando ${transfer.sent} de ${transfer.total}`;
    return { icon: 'sync', label, canSend: false };
  }
  if (state?.albums.some((a) => a.id === albumId)) {
    return { icon: 'check', label: 'En el dispositivo', canSend: false };
  }
  if (transfer?.state === 'failed') {
    return { icon: 'refresh', label: 'Reintentar', canSend: connected };
  }
  return { icon: 'upload', label: 'Pasar al dispositivo', canSend: connected };
}
