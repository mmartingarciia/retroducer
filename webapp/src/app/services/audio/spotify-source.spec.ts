import { TestBed } from '@angular/core/testing';
import type { SpotifyPlayerEvents, SpotifyPlayerState } from '../../types/spotify-sdk';
import type { Track } from '../../types/track';
import { SpotifyApiService } from '../spotify/spotify-api.service';
import { SpotifyAuthService } from '../spotify/spotify-auth.service';
import { SpotifySource } from './spotify-source';

const track = (name: string) =>
  ({ source: 'spotify', id: name, title: name, audioUrl: `spotify:track:${name}` }) as Track;

/** Deja que terminen las promesas pendientes. */
const settle = () => vi.advanceTimersByTimeAsync(0);

describe('SpotifySource', () => {
  let emit: <E extends keyof SpotifyPlayerEvents>(
    event: E,
    payload: SpotifyPlayerEvents[E],
  ) => void;
  const sdk = { pause: vi.fn(), resume: vi.fn(), seek: vi.fn(), setVolume: vi.fn() };
  const api = { startPlayback: vi.fn(), describe: (error: Error) => error.message };
  const listener = {
    onPlaying: vi.fn(),
    onProgress: vi.fn(),
    onDuration: vi.fn(),
    onEnded: vi.fn(),
    onError: vi.fn(),
  };
  let source: SpotifySource;

  const state = (name: string, position: number, paused = false): SpotifyPlayerState => ({
    paused,
    position,
    duration: 60_000,
    track_window: { current_track: { uri: `spotify:track:${name}`, name } },
  });

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    for (const run of [sdk.pause, sdk.resume, sdk.seek, sdk.setVolume, api.startPlayback]) {
      run.mockResolvedValue(undefined);
    }
    const listeners = new Map<string, (payload: never) => void>();
    emit = (event, payload) => listeners.get(event)!(payload as never);
    window.Spotify = {
      Player: class {
        addListener(event: string, callback: (payload: never) => void) {
          listeners.set(event, callback);
        }
        async connect() {
          emit('ready', { device_id: 'esta-ventana' });
          return true;
        }
        async activateElement() {}
        disconnect() {}
        pause = sdk.pause;
        resume = sdk.resume;
        seek = sdk.seek;
        setVolume = sdk.setVolume;
      },
    } as unknown as Window['Spotify'];
    TestBed.configureTestingModule({
      providers: [
        { provide: SpotifyApiService, useValue: api },
        { provide: SpotifyAuthService, useValue: { isConnected: () => true } },
      ],
    });
    source = TestBed.inject(SpotifySource);
    source.listen(listener);
  });

  afterEach(() => {
    delete window.Spotify;
    vi.useRealTimers();
  });

  it('pide el tema en esta ventana y calcula por dónde va', async () => {
    source.play(track('a'));
    await settle();
    expect(api.startPlayback).toHaveBeenCalledWith('esta-ventana', 'spotify:track:a', 0);

    emit('player_state_changed', state('a', 0));
    expect(listener.onPlaying).toHaveBeenLastCalledWith(true);
    await vi.advanceTimersByTimeAsync(2000);
    expect(listener.onProgress).toHaveBeenLastCalledWith(2);
  });

  it('avisa una sola vez que terminó', async () => {
    source.play(track('a'));
    await settle();
    emit('player_state_changed', state('a', 58_000));
    await vi.advanceTimersByTimeAsync(2000);
    emit('player_state_changed', state('a', 0, true));
    emit('player_state_changed', state('a', 0, true));
    expect(listener.onEnded).toHaveBeenCalledOnce();
  });

  it('pausar no es terminar', async () => {
    source.play(track('a'));
    await settle();
    emit('player_state_changed', state('a', 10_000));
    emit('player_state_changed', state('a', 10_500, true));
    expect(listener.onEnded).not.toHaveBeenCalled();
    source.resume();
    expect(sdk.resume).toHaveBeenCalledOnce();
  });

  it('no confunde los avisos del tema anterior con el nuevo', async () => {
    source.play(track('a'));
    await settle();
    emit('player_state_changed', state('a', 5000));
    source.play(track('b'));
    await settle();
    emit('player_state_changed', state('a', 6000));
    emit('player_state_changed', state('b', 0));
    expect(listener.onEnded).not.toHaveBeenCalled();
  });

  it('si se pasa a otra fuente mientras carga, no llega a sonar', async () => {
    source.play(track('a'));
    await settle();
    await source.stop();
    sdk.pause.mockClear();
    emit('player_state_changed', state('a', 0));
    expect(sdk.pause).toHaveBeenCalledOnce();
    expect(listener.onPlaying).not.toHaveBeenCalledWith(true);
  });

  it('si algo falla lo dice, y play vuelve a intentar', async () => {
    api.startPlayback.mockRejectedValueOnce(new Error('sin internet'));
    source.play(track('a'));
    await settle();
    expect(listener.onError).toHaveBeenCalledWith('sin internet');
    source.resume();
    await settle();
    expect(api.startPlayback).toHaveBeenCalledTimes(2);
  });
});
