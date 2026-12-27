import { TestBed } from '@angular/core/testing';
import type { Track } from '../types/track';
import type { AudioListener, AudioSource } from './audio/audio-source';
import { LocalSource } from './audio/local-source';
import { SpotifySource } from './audio/spotify-source';
import { PlayerService } from './player.service';

class FakeSource implements AudioSource {
  listener!: AudioListener;
  constructor(
    private readonly name: string,
    private readonly log: string[],
  ) {}
  listen(listener: AudioListener) {
    this.listener = listener;
  }
  play(track: Track) {
    this.log.push(`${this.name} ${track.id}`);
  }
  async stop() {
    await Promise.resolve();
    this.log.push(`${this.name} se calla`);
  }
  pause() {}
  resume() {
    this.log.push(`${this.name} sigue`);
  }
  seek() {}
  volume = -1;
  setVolume(volume: number) {
    this.volume = volume;
  }
}

const settle = () => new Promise((resolve) => setTimeout(resolve));
const track = (id: string, source: Track['source']) => ({ id, source, duration: 60 }) as Track;

describe('PlayerService', () => {
  function setup() {
    const log: string[] = [];
    const local = new FakeSource('flac', log);
    const spotify = new FakeSource('spotify', log);
    TestBed.configureTestingModule({
      providers: [
        { provide: LocalSource, useValue: local },
        { provide: SpotifySource, useValue: spotify },
      ],
    });
    return { player: TestBed.inject(PlayerService), local, spotify, log };
  }

  it('arranca con el último volumen, en las dos fuentes', () => {
    expect(setup().player.volume()).toBe(1);
    TestBed.inject(PlayerService).setVolume(0.35);

    TestBed.resetTestingModule();
    const { player, local, spotify } = setup();
    expect([player.volume(), local.volume, spotify.volume]).toEqual([0.35, 0.35, 0.35]);

    player.setVolume(0);
    TestBed.resetTestingModule();
    expect(setup().player.volume()).toBe(0);
  });

  it('mezcla las dos fuentes en una cola, y calla una antes de que suene la otra', async () => {
    const { player, local, spotify, log } = setup();
    player.play([track('1', 'local'), track('2', 'spotify'), track('3', 'local')]);
    await settle();
    local.listener.onEnded();
    await settle();
    spotify.listener.onEnded();
    await settle();
    expect(log).toEqual(['flac 1', 'flac se calla', 'spotify 2', 'spotify se calla', 'flac 3']);
  });

  it('ignora los avisos de la fuente que ya no suena', async () => {
    const { player, local, spotify } = setup();
    player.play([track('1', 'local'), track('2', 'spotify')]);
    player.next();
    await settle();
    spotify.listener.onProgress(7);
    local.listener.onPlaying(false);
    local.listener.onProgress(30);
    expect(player.isPlaying()).toBe(true);
    expect(player.progress()).toBe(7);
  });

  it('si se cambia rápido de tema solo suena el último', async () => {
    const { player, log } = setup();
    player.play([track('1', 'local')]);
    await settle();
    player.play([track('2', 'spotify')]);
    player.play([track('3', 'local')]);
    await settle();
    expect(log.filter((line) => !line.includes('calla'))).toEqual(['flac 1', 'flac 3']);
  });

  it('al sumar temas con la cola terminada, arranca con ellos', async () => {
    const { player, local, log } = setup();
    player.play([track('1', 'local')]);
    await settle();
    local.listener.onEnded();
    player.addToQueue([track('2', 'local')]);
    await settle();
    expect(log).toEqual(['flac 1', 'flac 2']);
  });
});
