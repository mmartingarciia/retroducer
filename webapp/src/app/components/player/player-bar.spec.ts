import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Player } from '../../services/player';
import type { Track } from '../../types/track';
import { IS_NARROW } from '../../utils/is-narrow';
import { PlayerBar } from './player-bar';

describe('PlayerBar', () => {
  function setup(isNarrow: boolean) {
    const track = { id: 'x', title: 'Mañana', artist: 'Grieg', album: 'Peer Gynt' } as Track;
    const player = {
      currentTrack: signal(track),
      upcoming: signal([]),
      isShuffled: signal(false),
      isPlaying: signal(true),
      progress: signal(5),
      duration: signal(60),
      volume: signal(0.5),
      error: signal(null),
      setVolume: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: Player, useValue: player },
        { provide: IS_NARROW, useValue: signal(isNarrow) },
      ],
    });
    // jsdom no sabe abrir diálogos
    HTMLDialogElement.prototype.showModal ??= () => {};
    const showModal = vi
      .spyOn(HTMLDialogElement.prototype, 'showModal')
      .mockImplementation(() => {});
    const fixture = TestBed.createComponent(PlayerBar);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const click = (selector: string) => {
      page.querySelector<HTMLElement>(selector)!.click();
      fixture.detectChanges();
    };
    return { fixture, page, player, showModal, click };
  }

  it('en el celular tocar el tema abre el reproductor grande, y al cerrarlo vuelve la barra', async () => {
    const { fixture, page, showModal, click } = setup(true);
    expect(page.querySelector('app-cassette')).toBeNull();

    click('[aria-haspopup=dialog]');
    await fixture.whenStable();
    expect(showModal).toHaveBeenCalledOnce();
    expect(page.querySelector('dialog app-cassette')).not.toBeNull();

    page.querySelector('dialog')!.dispatchEvent(new Event('close'));
    fixture.detectChanges();
    expect(page.querySelector('dialog')).toBeNull();
    expect(page.querySelector('app-mini-player')).not.toBeNull();
  });

  it('en el celular el parlante despliega el volumen', () => {
    const { page, player, click } = setup(true);
    expect(page.querySelector('input')).toBeNull();
    click('[aria-label=Volumen]');
    const slider = page.querySelector<HTMLInputElement>('input[aria-label=Volumen]')!;
    slider.value = '0.2';
    slider.dispatchEvent(new Event('input'));
    expect(player.setVolume).toHaveBeenCalledWith(0.2);
  });

  it('en la compu tocar afuera cierra la cola', () => {
    const { page, click } = setup(false);
    click('[aria-label=Cola]');
    click('app-queue-panel');
    expect(page.querySelector('app-queue-panel')).not.toBeNull();
    click('.queue-backdrop');
    expect(page.querySelector('app-queue-panel')).toBeNull();
  });

  it('en la compu sigue todo en la barra', () => {
    const { page } = setup(false);
    expect(page.querySelector('app-mini-player')).toBeNull();
    expect(page.querySelector('section app-cassette')).not.toBeNull();
    expect(page.querySelector('section app-volume-slider')).not.toBeNull();
  });
});
