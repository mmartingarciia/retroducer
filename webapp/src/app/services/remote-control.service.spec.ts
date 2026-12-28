import { TestBed } from '@angular/core/testing';
import { PlayerService } from './player.service';
import { RemoteControlService } from './remote-control.service';

describe('RemoteControlService', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('pasa las órdenes al reproductor e ignora las que no conoce', () => {
    const player = { next: vi.fn(), prev: vi.fn(), togglePlay: vi.fn() };
    let source!: { onmessage: (message: { data: string }) => void };
    vi.stubGlobal(
      'EventSource',
      class {
        onmessage = () => {};
        constructor() {
          source = this;
        }
      },
    );
    TestBed.configureTestingModule({ providers: [{ provide: PlayerService, useValue: player }] });
    TestBed.inject(RemoteControlService).listen();

    source.onmessage({ data: 'next' });
    source.onmessage({ data: 'otra' });
    expect([player.next.mock.calls.length, player.prev.mock.calls.length]).toEqual([1, 0]);
    source.onmessage({ data: 'previous' });
    expect(player.prev).toHaveBeenCalledOnce();
    source.onmessage({ data: 'toggle' });
    expect(player.togglePlay).toHaveBeenCalledOnce();
  });
});
