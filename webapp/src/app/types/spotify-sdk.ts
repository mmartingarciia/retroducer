/** Lo que se usa del Web Playback SDK de Spotify. Los tiempos van en milisegundos. */
export interface SpotifyPlayer {
  addListener<E extends keyof SpotifyPlayerEvents>(
    event: E,
    callback: (payload: SpotifyPlayerEvents[E]) => void,
  ): void;
  connect(): Promise<boolean>;
  disconnect(): void;
  activateElement(): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  seek(positionMs: number): Promise<void>;
  setVolume(volume: number): Promise<void>;
}

export interface SpotifyPlayerEvents {
  ready: { device_id: string };
  player_state_changed: SpotifyPlayerState | null;
  autoplay_failed: null;
  initialization_error: { message: string };
  authentication_error: { message: string };
  account_error: { message: string };
  playback_error: { message: string };
}

export interface SpotifyPlayerState {
  paused: boolean;
  position: number;
  duration: number;
  track_window: {
    current_track: { uri: string; name: string; linked_from?: { uri: string | null } } | null;
  };
}

export interface SpotifySdk {
  Player: new (options: {
    name: string;
    volume: number;
    getOAuthToken: (callback: (token: string) => void) => void;
  }) => SpotifyPlayer;
}

declare global {
  interface Window {
    Spotify?: SpotifySdk;
    onSpotifyWebPlaybackSDKReady?: () => void;
  }
}
