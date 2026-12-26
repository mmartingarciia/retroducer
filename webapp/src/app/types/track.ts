export interface Track {
  id: string;
  filename: string;      // relative path from library root (for audio URL)
  title: string;
  artist: string;
  album: string;
  year: number | null;
  trackNumber: number | null;
  duration: number | null; // seconds
  cover: string | null;    // base64 data URL or null
  // Derived
  audioUrl?: string;
}
