import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PlayerService } from './player.service';
import { RemoteControlService } from './remote-control.service';

interface FakeSource {
  onopen: () => void;
  onmessage: (message: { data: string }) => void;
}

describe('RemoteControlService', () => {
  let source: FakeSource;
  let reports: Record<string, unknown>[];
  const player = {
    currentTrack: signal(null),
    upcoming: signal([]),
    isShuffled: signal(false),
    isPlaying: signal(false),
    progress: signal(0),
    duration: signal(0),
    volume: signal(1),
    error: signal(null),
    next: vi.fn(),
    setVolume: vi.fn(),
  };

  beforeEach(() => {
    reports = [];
    vi.stubGlobal(
      'EventSource',
      class {
        constructor() {
          source = this as unknown as FakeSource;
        }
      },
    );
    vi.stubGlobal('fetch', async (_url: string, { body }: { body: string }) => {
      reports.push(JSON.parse(body));
      return { ok: true };
    });
    TestBed.configureTestingModule({ providers: [{ provide: PlayerService, useValue: player }] });
    TestBed.inject(RemoteControlService).listen();
  });

  afterEach(() => vi.unstubAllGlobals());

  const settle = async () => {
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve));
  };

  it('pasa las órdenes al reproductor e ignora las que no conoce', () => {
    const send = (name: string, ...args: unknown[]) =>
      source.onmessage({ data: JSON.stringify({ name, args }) });
    send('constructor');
    send('next');
    send('setVolume', 0.5);
    expect(player.next).toHaveBeenCalledOnce();
    expect(player.setVolume).toHaveBeenCalledWith(0.5);
  });

  it('avisa todo al conectarse y después solo lo que cambia', async () => {
    await settle();
    expect(reports).toEqual([]);

    source.onopen();
    await settle();
    expect(Object.keys(reports[0])).toHaveLength(8);

    player.volume.set(0.3);
    player.progress.set(0.7); // todavía es el mismo segundo
    await settle();
    player.progress.set(1.2);
    await settle();
    expect(reports.slice(1)).toEqual([{ volume: 0.3 }, { progress: 1 }]);

    source.onopen();
    await settle();
    expect(Object.keys(reports[3])).toHaveLength(8);
  });
});
