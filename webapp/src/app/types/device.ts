export interface DeviceAlbum {
  id: string; // el mismo que en la biblioteca
  title: string;
  artist: string;
  trackCount: number;
  sizeBytes: number;
}

export interface Transfer {
  albumId: string;
  title: string;
  artist: string;
  state: 'waiting' | 'sending' | 'failed';
  sent: number; // temas ya pasados
  total: number;
  error: string | null;
}

export interface DeviceState {
  connected: boolean;
  freeBytes: number;
  totalBytes: number;
  albums: DeviceAlbum[];
  transfers: Transfer[];
}
