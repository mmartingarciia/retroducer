import type { SpotifySdk } from '../../types/spotify-sdk';

const SCRIPT_URL = 'https://sdk.scdn.co/spotify-player.js';

/** Spotify solo lo ofrece así: un script que avisa cuando terminó de cargar. */
export function loadSpotifySdk(): Promise<SpotifySdk> {
  if (window.Spotify) return Promise.resolve(window.Spotify);

  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    window.onSpotifyWebPlaybackSDKReady = () => resolve(window.Spotify!);
    script.src = SCRIPT_URL;
    script.onerror = () => {
      script.remove();
      reject(new Error('No se pudo cargar el reproductor de Spotify. ¿Hay internet?'));
    };
    document.head.append(script);
  });
}
