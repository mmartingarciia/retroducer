import { TestBed } from '@angular/core/testing';
import type { Track } from '../types/track';
import { RemotePlayer } from './remote-player';

interface FakeEvents {
  readyState: number;
  onmessage: (message: { data: string }) => void;
  onerror: () => void;
}

describe('RemotePlayer', () => {
  let events: FakeEvents[];
  let sent: { name: string; args: unknown[] }[];
  let answer: () => void;
  let player: RemotePlayer;

  beforeEach(() => {
    events = [];
    sent = [];
    vi.stubGlobal(
      'EventSource',
      class {
        static CLOSED = 2;
        readyState = 1;
        close = () => {};
        constructor() {
          events.push(this as unknown as FakeEvents);
        }
      },
    );
    vi.stubGlobal('fetch', (_url: string, { body }: { body: string }) => {
      sent.push(JSON.parse(body));
      return new Promise<void>((resolve) => (answer = resolve));
    });
    player = TestBed.inject(RemotePlayer);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const receive = (state: unknown) => events.at(-1)!.onmessage({ data: JSON.stringify(state) });

  it('muestra lo que avisa la compu y va sumando los cambios', () => {
    receive({ currentTrack: { title: 'Tema' } as Track, volume: 0.4, isPlaying: true });
    const upcoming = player.upcoming();
    receive({ progress: 12 });
    expect(player.currentTrack()?.title).toBe('Tema');
    expect([player.volume(), player.isPlaying(), player.progress()]).toEqual([0.4, true, 12]);
    expect(player.upcoming()).toBe(upcoming);
  });

  it('manda las órdenes en orden, y del volumen solo la última', async () => {
    receive({});
    player.next();
    player.setVolume(0.1);
    player.setVolume(0.2);
    player.setVolume(0.3);
    expect(sent).toHaveLength(1);
    answer();
    await new Promise((resolve) => setTimeout(resolve));
    expect(sent).toEqual([
      { name: 'next', args: [] },
      { name: 'setVolume', args: [0.3] },
    ]);
  });

  it('muestra los cambios de la cola sin esperar a la compu', () => {
    receive({ upcoming: ['a', 'b', 'c', 'd'].map((title) => ({ title }) as Track) });
    const titles = () => player.upcoming().map(({ title }) => title);
    player.removeFromQueue(1);
    expect(titles()).toEqual(['b', 'c', 'd']);
    player.moveInQueue(1, 3);
    expect(titles()).toEqual(['c', 'd', 'b']);
  });

  it('sin la compu avisa y no manda nada', () => {
    expect(player.problem()).toContain('Conectando');
    receive(null);
    expect(player.problem()).toContain('Abrí Retroducer');
    player.togglePlay();
    expect(sent).toEqual([]);
    receive({ volume: 1 });
    expect(player.problem()).toBeNull();
  });

  it('vuelve a conectarse si el navegador se rindió', () => {
    vi.useFakeTimers();
    events[0].onerror();
    vi.advanceTimersByTime(5000);
    expect(events).toHaveLength(1);
    events[0].readyState = 2;
    events[0].onerror();
    vi.advanceTimersByTime(5000);
    expect(events).toHaveLength(2);
  });
});
